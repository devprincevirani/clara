/** Fills the test database with the starting ingredients. */
import { importRecords } from "@/features/ingredients/import-records";
import { loadSeedRecords } from "../../prisma/seed/load";
import updateTables from "../db/global-setup";
import { connectToTestDatabase } from "../db/test-database";

updateTables();
const db = connectToTestDatabase();
await db.ingredient.deleteMany();
await db.unknownIngredient.deleteMany();
await importRecords(db, loadSeedRecords());
await db.$disconnect();
