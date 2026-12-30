import { generateText, Output, type LanguageModel } from "ai";
import { z } from "zod";
import { limits } from "@/config/limits";
import { readLabelInstructions, readLabelRequest } from "./prompts/read-label";

/** The shape the AI must answer in ("structured output"). */
const labelReading = z.object({
  found: z.boolean().describe("True when the photo shows an ingredient list."),
  text: z
    .string()
    .describe("The ingredient list as printed. Empty when there is none."),
});

export type Photo = { data: string | Uint8Array; mediaType: string };

/** Asks a model to copy the ingredient list from a photo. */
export async function readLabel(model: LanguageModel, photo: Photo) {
  const { output, usage } = await generateText({
    model,
    instructions: readLabelInstructions,
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: readLabelRequest },
          { type: "file", ...photo },
        ],
      },
    ],
    output: Output.object({ schema: labelReading }),
    maxRetries: 1,
    abortSignal: AbortSignal.timeout(limits.aiSeconds * 1000),
  });
  return {
    ...output,
    inputTokens: usage.inputTokens ?? null,
    outputTokens: usage.outputTokens ?? null,
  };
}
