import { generateText, Output, type LanguageModel } from "ai";
import { z } from "zod";
import { compareRules, findRules, reasons } from "@/features/ai/prompts/find-facts";
import { withRules } from "@/features/ai/prompts/with-rules";
import { hardWordsIn } from "@/config/simple-words";
import type { IngredientFact } from "../result";
import { leftOutSign, type Draft, type FactProblem, type ProvenFact } from "./check-fact";
import type { Missed } from "./missed";
import type { Passage } from "./passage";

/** What an admin can change. Both come from the database. */
export type FactPrompts = { find: string; compare: string };

export type Tokens = { inputTokens: number | null; outputTokens: number | null };

const draftsSchema = z.object({
  facts: z.array(
    z.object({
      kind: z.enum(["WHAT", "WHY", "AVOID", "EFFECT", "LIMIT"]),
      text: z.string().describe("The fact in simple English."),
      who: z.string().describe("Only for AVOID: the group of people. Otherwise empty."),
      source: z.string().describe('The sign of the text, for example "T1".'),
      quote: z.string().describe("The exact words of that text that prove the fact."),
    }),
  ),
});

const answersSchema = z.object({
  answers: z.array(
    z.object({
      fact: z.number().int().describe("The number of the fact."),
      sameIngredient: z.boolean(),
      supported: z.boolean(),
    }),
  ),
});

const block = (title: string, text: string) => `${title}\n"""\n${text.replaceAll('"""', '"')}\n"""`;

/** One call of a model that has to answer in a fixed form. */
async function ask<T>(
  model: LanguageModel,
  instructions: string,
  prompt: string,
  schema: z.ZodType<T>,
  stop: AbortSignal,
) {
  const { output, usage } = await generateText({
    model,
    instructions,
    prompt,
    output: Output.object({ schema }),
    maxRetries: 1,
    abortSignal: stop,
  });
  return {
    answer: output as T,
    inputTokens: usage.inputTokens ?? null,
    outputTokens: usage.outputTokens ?? null,
  };
}

/** What happened with the facts that the AI wrote before. */
export type Before = {
  proven: Pick<IngredientFact, "kind" | "who" | "text">[];
  leftOut: { draft: Draft; problem: FactProblem }[];
  missed: Missed[];
};

/** The AI may correct what was left out. What is proven stays as it is. */
function describeBefore({ proven, leftOut, missed }: Before) {
  const say = ({ kind, who, text }: Before["proven"][number]) =>
    `- ${kind}${who ? `, who "${who}"` : ""}: ${text}`;
  return [
    "",
    "You wrote facts before. These are finished, so do not write them again:",
    ...proven.map(say),
    ...(leftOut.length > 0
      ? ["", "These were left out. Write each one again without the problem, or leave it out:"]
      : []),
    ...leftOut.map(({ draft, problem }) => `${say(draft)}\n  Problem: ${reasons[problem]}`),
    ...(missed.length > 0
      ? ["", "You wrote nothing about these sentences. Write a fact when one says something new about the ingredient:"]
      : []),
    ...missed.map(({ sign, sentence }) => `- ${sign}: ${sentence}`),
    "",
    "Write nothing else.",
  ];
}

const wordList = (texts: string[]) => {
  const words = hardWordsIn(texts.join(" "));
  return words.length === 0
    ? []
    : ["", "Word list, what the hard words mean. Use the meaning in a sentence that reads well:", ...words.map(({ word, simple }) => `- ${word}: ${simple}`)];
};

/** The first call: simple sentences, each with the words of its source. */
export async function writeDrafts(
  model: LanguageModel,
  prompt: string,
  names: string[],
  passages: Passage[],
  stop: AbortSignal,
  before?: Before,
) {
  const texts = passages.map(({ source, text, isOnlyAbout }, place) =>
    block(
      `T${place + 1}, ${source.publisher}, ${source.section}${isOnlyAbout ? "" : ", names several things"}:`,
      text,
    ),
  );
  const [name, ...others] = names;
  const { answer, ...tokens } = await ask(
    model,
    withRules(prompt, findRules),
    [
      `Ingredient: ${name}`,
      ...(others.length > 0 ? [`Other names of it: ${others.join("; ")}`] : []),
      "",
      ...texts,
      ...wordList(passages.map(({ text }) => text)),
      ...(before ? describeBefore(before) : []),
    ].join("\n"),
    draftsSchema,
    stop,
  );
  return { drafts: answer.facts satisfies Draft[], ...tokens };
}

/** Letters before and behind the quote that the second call may read. */
const around = 400;

/** The second call: does each sentence really say that? Only a clear yes counts. */
export async function compareFacts(
  model: LanguageModel,
  prompt: string,
  names: string[],
  facts: ProvenFact[],
  stop: AbortSignal,
) {
  const texts = facts.map(({ fact: { kind, who, text, quote }, passage }, place) => {
    // A quote from a list has two pieces, and the last one can stand far behind.
    const pieces = quote.split(leftOutSign);
    const from = passage.text.indexOf(pieces[0]!);
    const last = pieces.at(-1)!;
    const to = passage.text.indexOf(last, from) + last.length;
    const near = passage.text.slice(Math.max(0, from - around), to + around);
    return [
      `Fact ${place + 1} (${kind}): ${who ? `${who}: ` : ""}${text}`,
      `Quote, from the page "${passage.source.section}" of ${passage.source.publisher}: "${quote}"`,
      block("Text around it:", near),
    ].join("\n");
  });
  const { answer, ...tokens } = await ask(
    model,
    withRules(prompt, compareRules),
    [
      `Ingredient: ${names.slice(0, 4).join(", also called ")}`,
      ...texts,
      wordList(facts.map(({ fact }) => fact.quote)).join("\n"),
    ].join("\n\n"),
    answersSchema,
    stop,
  );
  const isProven = facts.map((_, place) => {
    const answers = answer.answers.filter(({ fact }) => fact === place + 1);
    return (
      answers.length > 0 &&
      answers.every(({ sameIngredient, supported }) => sameIngredient && supported)
    );
  });
  return { isProven, ...tokens };
}
