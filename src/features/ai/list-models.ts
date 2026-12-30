import { z } from "zod";
import { listRequest, type Connection } from "./connection";
import { explainFailure, problemOfStatus, withoutKey, type AiFailure } from "./problem";

const googleList = z.object({
  models: z.array(
    z.object({
      name: z.string(),
      supportedGenerationMethods: z.array(z.string()).default([]),
    }),
  ),
});
const otherList = z.object({ data: z.array(z.object({ id: z.string() })) });

function readNames(kind: Connection["kind"], answer: unknown) {
  if (kind !== "GOOGLE") return otherList.parse(answer).data.map(({ id }) => id);
  return googleList
    .parse(answer)
    .models.filter((model) =>
      model.supportedGenerationMethods.includes("generateContent"),
    )
    .map(({ name }) => name.replace(/^models\//, ""));
}

/** The models that a key can use. It costs nothing and shows if the key works. */
export async function listModels(
  connection: Connection,
): Promise<{ models: string[] } | AiFailure> {
  const { url, headers, fetch } = listRequest(connection);
  try {
    const response = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    if (!response.ok) {
      const answer = await response.text();
      return {
        problem: problemOfStatus(response.status, answer),
        detail: withoutKey(answer, connection.key),
      };
    }
    return { models: readNames(connection.kind, await response.json()).sort() };
  } catch (error) {
    if (error instanceof z.ZodError || error instanceof SyntaxError) {
      return { problem: "format", detail: null };
    }
    return explainFailure(error, connection.key);
  }
}
