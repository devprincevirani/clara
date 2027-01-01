import { generateText, Output, type LanguageModel } from "ai";
import { z } from "zod";
import { limits } from "@/config/limits";
import { buildInstructions, readLabelRequest } from "./prompts/read-label";

/** The shape the AI must answer in ("structured output"). */
const labelReading = z.object({
  result: z
    .enum(["read", "unreadable", "noList"])
    .describe(
      "read: you copied an ingredient list. unreadable: there is a list, but the photo is too dark, blurred or small. noList: the photo shows no ingredient list.",
    ),
  text: z
    .string()
    .describe("The ingredient list as printed. Empty when there is none."),
  unclear: z
    .array(z.string())
    .describe("Words in the text that were hard to read, as you wrote them."),
  cutOff: z
    .boolean()
    .describe("True when part of the ingredient list is not in the photo."),
});

export type LabelReading = z.infer<typeof labelReading>;
export type Photo = { data: string | Uint8Array; mediaType: string };

/** Asks a model to copy the ingredient list from a photo. */
export async function readLabel(
  model: LanguageModel,
  photo: Photo,
  /** The part that an admin can change. */
  prompt: string,
  /** Stops the request, for example when the shopper leaves. */
  stop?: AbortSignal,
) {
  const timeout = AbortSignal.timeout(limits.aiSeconds * 1000);
  const { output, usage } = await generateText({
    model,
    instructions: buildInstructions(prompt),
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
    abortSignal: stop ? AbortSignal.any([timeout, stop]) : timeout,
  });
  return {
    reading: output,
    inputTokens: usage.inputTokens ?? null,
    outputTokens: usage.outputTokens ?? null,
  };
}
