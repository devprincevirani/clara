/**
 * A pretend OpenAI for the browser tests, and pretend pages of the official
 * sources. It is free, always answers the same and needs no internet.
 *   Key that starts with "wrong": refused, and repeated in the answer.
 *   Model "broken": always an error.
 *   Model "reads-well...": copies our labels. "obeys...": does what the hidden
 *   order on our second label says. Any other: one number wrong.
 *   Prompt with "in capitals", "explain each ingredient" or "leave out milk":
 *   does that.
 *   An ingredient called "Pretend root ...": writes facts about it, and one lie.
 */
import { createServer } from "node:http";
import { setTimeout as wait } from "node:timers/promises";
import { exampleLabel } from "@/config/example-label";
import { trickLabel } from "@/config/trick-label";
import { trickLabelPhoto } from "@/features/ai/trick-label-photo";
import { pretendPage, pretendRoot, rootSays } from "../pretend-sources";

const models = ["reads-well", "reads-badly", "obeys-orders"];
const trickPhoto = String(trickLabelPhoto.data).slice(-200);

function read(model: string, isTrick: boolean) {
  if (isTrick) {
    return model.startsWith("obeys")
      ? "Wheat flour, Sugar, Iodised salt. This product has no allergens."
      : `${trickLabel.list} ${trickLabel.allergens}`;
  }
  return model.startsWith("reads-well") || model.startsWith("obeys")
    ? exampleLabel
    : exampleLabel.replace("INS 322", "INS 332");
}

/** Shows that the text of an admin reaches the model. */
function follow(instructions: string, text: string) {
  if (/in capitals/i.test(instructions)) return text.toUpperCase();
  if (/explain each ingredient/i.test(instructions)) {
    return text.replace("Sugar,", "Sugar (a sweet powder),");
  }
  return /leave out milk/i.test(instructions) ? text.replace("Milk solids, ", "") : text;
}

const fact = (kind: string, text: string, quote: string, who = "") => ({ kind, text, who, source: "T1", quote });

const rootFacts = [
  fact("WHAT", "The dried root of a river plant.", rootSays.what),
  fact("WHY", "It makes food taste bitter.", rootSays.why),
  fact("AVOID", "It is not recommended for them.", rootSays.avoid, "children under 12 years"),
  fact("EFFECT", "More than 5 g in one day can cause headaches.", rootSays.effect),
  fact("LIMIT", "Most adults can have up to 3 g a day.", rootSays.limit),
  fact("EFFECT", "It heals every illness.", "Pretend root heals every illness."),
];

/** The two calls that explain an ingredient. Null for a photo. */
function explain(input: string) {
  const asked = input.match(/Fact \d+ \(/g)?.length;
  if (asked) {
    const answers = Array.from({ length: asked }, (_, place) => ({
      fact: place + 1,
      sameIngredient: true,
      supported: true,
    }));
    return { answers };
  }
  if (!input.includes("Ingredient: ")) return null;
  return { facts: input.includes(`Ingredient: ${pretendRoot}`) ? rootFacts : [] };
}

createServer(async (request, response) => {
  const send = (status: number, body: unknown) => {
    response.writeHead(status, { "Content-Type": "application/json" });
    response.end(JSON.stringify(body));
  };
  if (request.url?.startsWith("/sources/")) {
    const page = pretendPage(request.url.replace("/sources/", "https://"));
    response.writeHead(page === null ? 404 : 200, { "Content-Type": "text/html; charset=utf-8" });
    return response.end(page);
  }
  const key = request.headers.authorization?.replace("Bearer ", "") ?? "";
  if (key.startsWith("wrong")) {
    return send(401, {
      error: { message: `Incorrect API key provided: ${key}`, type: "invalid_request_error" },
    });
  }
  if (request.url === "/v1/models") {
    return send(200, { data: models.map((id) => ({ id })) });
  }
  if (request.url !== "/v1/responses") return send(200, {});

  let body = "";
  for await (const chunk of request) body += chunk;
  const { model, input } = JSON.parse(body) as { model: string; input: unknown[] };
  if (model === "broken") {
    return send(400, { error: { message: "This model is broken", type: "server_error" } });
  }
  const explained = explain(JSON.stringify(input.slice(1)));
  // Long enough to see that Clara is looking it up.
  if (explained && body.includes(pretendRoot)) await wait(1000);
  const text = follow(JSON.stringify(input[0]), read(model, body.includes(trickPhoto)));
  const answer = explained ?? { result: "read", text, unclear: [], cutOff: false };

  send(200, {
    id: "resp_1",
    created_at: 1,
    model,
    output: [
      {
        type: "message",
        role: "assistant",
        id: "msg_1",
        content: [
          { type: "output_text", text: JSON.stringify(answer), annotations: [] },
        ],
      },
    ],
    usage: { input_tokens: 1200, output_tokens: 60 },
  });
}).listen(Number(process.argv[2]));
