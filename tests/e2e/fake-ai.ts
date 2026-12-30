/**
 * A pretend OpenAI for the browser tests. It is free, always answers the same
 * and needs no internet.
 *   Key that starts with "wrong": refused, and repeated in the answer.
 *   Model "broken": always an error.
 *   Model "reads-well...": copies the sample label. Any other: one number wrong.
 */
import { createServer } from "node:http";
import { exampleLabel } from "@/config/example-label";

const models = ["reads-well", "reads-badly"];

createServer(async (request, response) => {
  const send = (status: number, body: unknown) => {
    response.writeHead(status, { "Content-Type": "application/json" });
    response.end(JSON.stringify(body));
  };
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
  const { model } = JSON.parse(body) as { model: string };
  if (model === "broken") {
    return send(400, { error: { message: "This model is broken", type: "server_error" } });
  }
  const text =
    model.startsWith("reads-well")
      ? exampleLabel
      : exampleLabel.replace("INS 322", "INS 332");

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
          { type: "output_text", text: JSON.stringify({ result: "read", text, unclear: [], cutOff: false }), annotations: [] },
        ],
      },
    ],
    usage: { input_tokens: 1200, output_tokens: 60 },
  });
}).listen(Number(process.argv[2]));
