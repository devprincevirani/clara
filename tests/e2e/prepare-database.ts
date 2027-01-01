/** Fills the test database: ingredients, two staff members and a pretend AI. */
import * as ai from "@/features/ai/repository";
import { importRecords } from "@/features/ingredients/import-records";
import { saveStaff } from "@/features/staff/save-staff";
import { createVault } from "@/lib/vault";
import { loadSeedRecords } from "../../prisma/seed/load";
import updateTables from "../db/global-setup";
import { connectToTestDatabase } from "../db/test-database";
import { admin, reviewer } from "./staff-accounts";

updateTables();
const db = connectToTestDatabase();
await db.ingredient.deleteMany();
await db.unknownIngredient.deleteMany();
await db.aiPlatform.deleteMany();
await db.rateLimit.deleteMany();
await db.attemptCount.deleteMany();
await db.appSettings.deleteMany();
await db.photoReading.deleteMany();
await db.user.deleteMany();
await importRecords(db, loadSeedRecords());
await saveStaff(db, admin);
await saveStaff(db, reviewer);

// The main model always fails, so every photo test also tests the backup.
const platformId = await ai.addPlatform(db, createVault(process.env.ENCRYPTION_KEY!), {
  name: "Pretend AI for photos",
  kind: "OPENAI",
  baseUrl: null,
  key: "pretend-key-for-photos",
});
for (const name of ["broken", "reads-well"]) {
  const model = await ai.addModel(db, platformId, name);
  await ai.saveTest(db, model.id, {
    passed: true,
    ms: 1,
    inputTokens: 1,
    outputTokens: 1,
  });
  await ai.startUsing(db, "READ_LABEL", model.id);
}
await db.$disconnect();
