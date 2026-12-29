import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { routing } from "@/i18n/routing";

type Messages = { [key: string]: string | Messages };

const folder = new URL("../../messages/", import.meta.url);

function load(locale: string): Messages {
  return JSON.parse(readFileSync(new URL(`${locale}.json`, folder), "utf8"));
}

/** Turns nested messages into a flat list, for example ["home.title", "Know..."]. */
function flatten(messages: Messages, prefix = ""): [string, string][] {
  return Object.entries(messages).flatMap(([key, value]) =>
    typeof value === "string"
      ? [[`${prefix}${key}`, value] as [string, string]]
      : flatten(value, `${prefix}${key}.`),
  );
}

/** Clara explains ingredients. It never gives a verdict on a product. */
const verdictWords =
  /\b(safe|unsafe|good|bad|healthy|unhealthy|harmful|toxic|dangerous)\b/i;

describe("interface text", () => {
  it("never uses a verdict word", () => {
    const found = flatten(load("en")).filter(([, text]) =>
      verdictWords.test(text),
    );
    expect(found).toEqual([]);
  });

  it("has one file for each language", () => {
    const files = readdirSync(folder).map((file) => file.replace(".json", ""));
    expect(files.sort()).toEqual([...routing.locales].sort());
  });

  it.each([...routing.locales])("has every message in %s", (locale) => {
    const keys = (messages: Messages) =>
      flatten(messages)
        .map(([key]) => key)
        .sort();
    expect(keys(load(locale))).toEqual(keys(load(routing.defaultLocale)));
  });

  it.each([...routing.locales])("has no empty message in %s", (locale) => {
    const empty = flatten(load(locale)).filter(([, text]) => !text.trim());
    expect(empty).toEqual([]);
  });
});
