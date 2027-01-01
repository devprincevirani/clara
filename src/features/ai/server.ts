import "server-only";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { keyVault } from "@/lib/key-vault";
import { createModel, type Connection } from "./connection";
import { loadConnection } from "./repository";
import { testModel } from "./test-model";

function withAddress(connection: Connection): Connection {
  return connection.kind === "OPENAI"
    ? { ...connection, baseUrl: env.OPENAI_BASE_URL ?? null }
    : connection;
}

/** Loads a platform with its unlocked key, ready to call. */
export async function connect(platformId: string) {
  const connection = await loadConnection(db, keyVault, platformId);
  return connection && withAddress(connection);
}

export function runTest(connection: Connection, modelId: string, prompt: string) {
  return testModel(createModel(withAddress(connection), modelId), connection.key, prompt);
}
