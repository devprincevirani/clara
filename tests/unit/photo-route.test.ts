import { describe, expect, it } from "vitest";
import { listRoute } from "@/features/ai/repository";
import type { Database } from "@/lib/prisma-client";

describe("the models that read photos", () => {
  it("leaves out a model that an admin removes at the same moment", async () => {
    const model = { id: "2", modelId: "still-here", testPassed: true, platform: { id: "1" } };
    const db = {
      aiRoute: { findMany: async () => [{ model: null }, { model }] },
    } as unknown as Database;

    expect(await listRoute(db, "READ_LABEL")).toEqual([{ model }]);
  });
});
