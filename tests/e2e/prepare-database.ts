/** Fills the test database with the starting ingredients and two staff members. */
import { importRecords } from "@/features/ingredients/import-records";
import { saveStaff } from "@/features/staff/save-staff";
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
await db.user.deleteMany();
await importRecords(db, loadSeedRecords());
await saveStaff(db, admin);
await saveStaff(db, reviewer);
await db.$disconnect();
