import type { LanguageModel } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it, vi } from "vitest";
import { limits } from "@/config/limits";
import { readPhoto, type Reader } from "@/features/ai/read-photo";
import { readBytes } from "@/lib/read-bytes";

const photo = { data: new Uint8Array([0xff, 0xd8, 0xff]), mediaType: "image/jpeg" };
const running = () => new AbortController().signal;

function answering(answer: object) {
  return new MockLanguageModelV4({
    doGenerate: async () => ({
      content: [
        {
          type: "text",
          text: JSON.stringify({
            result: "read",
            text: "Sugar, Salt",
            unclear: [],
            cutOff: false,
            ...answer,
          }),
        },
      ],
      finishReason: { unified: "stop", raw: undefined },
      usage: {
        inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
        outputTokens: { total: 1, text: 1, reasoning: undefined },
      },
      warnings: [],
    }),
  });
}

const broken = () =>
  new MockLanguageModelV4({
    doGenerate: async () => {
      throw new Error("broken");
    },
  });

const reader = (model: LanguageModel | null, onFailure = vi.fn()): Reader => ({
  load: async () => model,
  onFailure,
});

describe("readPhoto", () => {
  it("asks only the main model when it works", async () => {
    const backup = answering({ text: "Milk" });
    const answer = await readPhoto(
      [reader(answering({ unclear: ["Salt"], cutOff: true })), reader(backup)],
      photo,
      running(),
    );
    expect(answer).toEqual({
      status: "read",
      text: "Sugar, Salt",
      unclear: ["Salt"],
      cutOff: true,
    });
    expect(backup.doGenerateCalls).toHaveLength(0);
  });

  it("asks the backup when the main model fails or its key is gone", async () => {
    const onFailure = vi.fn();
    const readers = [reader(broken(), onFailure), reader(null), reader(answering({}))];
    expect(await readPhoto(readers, photo, running())).toMatchObject({ status: "read" });
    expect(onFailure).toHaveBeenCalledOnce();
  });

  it("says so when no model can read", async () => {
    expect(await readPhoto([], photo, running())).toEqual({ status: "unavailable" });
    expect(await readPhoto([reader(broken())], photo, running())).toEqual({
      status: "unavailable",
    });
  });

  it.each(["unreadable", "noList"])("passes on '%s' without any text", async (result) => {
    const answer = await readPhoto(
      [reader(answering({ result, text: "a guess" }))],
      photo,
      running(),
    );
    expect(answer).toEqual({ status: result });
  });

  it("treats an empty list as no list", async () => {
    const answer = await readPhoto([reader(answering({ text: " . " }))], photo, running());
    expect(answer).toEqual({ status: "noList" });
  });

  it("cuts an answer that is far too long", async () => {
    const long = answering({ text: "Sugar, ".repeat(5000), unclear: Array(500).fill("x") });
    const answer = await readPhoto([reader(long)], photo, running());
    if (answer.status !== "read") throw new Error("Expected a reading.");
    expect(answer.text.length).toBeLessThanOrEqual(limits.labelText);
    expect(answer.unclear.length).toBeLessThanOrEqual(40);
  });

  it("leaves enough time for the backup when the main model is slow", async () => {
    const onFailure = vi.fn();
    const slow = new MockLanguageModelV4({
      doGenerate: ({ abortSignal }) =>
        new Promise((_, reject) => {
          abortSignal?.addEventListener("abort", () => reject(abortSignal.reason));
        }),
    });
    const readers = [reader(slow, onFailure), reader(answering({}))];
    const answer = await readPhoto(readers, photo, running(), 0.4);
    expect(answer).toMatchObject({ status: "read" });
    expect(onFailure).toHaveBeenCalledOnce();
  });

  it("asks nobody after the shopper has left", async () => {
    const model = answering({});
    await readPhoto([reader(model)], photo, AbortSignal.abort());
    expect(model.doGenerateCalls).toHaveLength(0);
  });
});

describe("readBytes", () => {
  const send = (body: BodyInit) =>
    new Request("http://localhost", { method: "POST", body, duplex: "half" } as RequestInit);

  it("reads a small body and refuses a large one", async () => {
    expect(await readBytes(send("abc"), 3)).toHaveLength(3);
    expect(await readBytes(send("abcd"), 3)).toBeNull();
  });

  it("stops a stream that does not say how long it is", async () => {
    let sent = 0;
    const endless = new ReadableStream({
      pull(controller) {
        sent++;
        controller.enqueue(new Uint8Array(1000));
      },
    });
    expect(await readBytes(send(endless), 5000)).toBeNull();
    expect(sent).toBeLessThan(20);
  });
});
