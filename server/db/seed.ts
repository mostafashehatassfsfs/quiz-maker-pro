import "dotenv/config";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { query } from "./pool.js";
import { runMigrations } from "./schema.js";
import { plansRepo } from "./repositories.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const TABLE_MAP: Record<string, string> = {
  teachers: "teachers", students: "students", classes: "classes",
  sections: "class_sections", categories: "categories", subcategories: "subcategories",
  quizzes: "quizzes", attempts: "attempts",
  pendingRegistrations: "pending_registrations",
  leaderboard: "leaderboard_entries", plans: "plans", sources: "sources",
};

async function migrateFromJson() {
  const jsonPath = path.join(__dirname, "../../../db.json");
  if (!fs.existsSync(jsonPath)) { console.log("No db.json found."); return; }

  console.log("Migrating from db.json...");
  const db = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));

  for (const [key, rows] of Object.entries(db)) {
    const table = TABLE_MAP[key];
    if (!table || !Array.isArray(rows) || rows.length === 0) continue;

    for (const row of rows) {
      const cols = Object.keys(row);
      const vals = Object.values(row);
      try {
        await query(
          `INSERT INTO "${table}" (${cols.map(c => `"${c}"`).join(",")})
           VALUES (${cols.map((_, i) => `$${i + 1}`).join(",")}) ON CONFLICT DO NOTHING`,
          vals
        );
      } catch (err: any) {
        console.warn(`Skipping row in ${table}: ${err.message}`);
      }
    }
    console.log(`  ${rows.length} rows → ${table}`);
  }
  console.log("Migration complete.");
}

async function main() {
  await runMigrations();
  await plansRepo.seed();
  await migrateFromJson();
  process.exit(0);
}

main().catch((err) => { console.error(err); process.exit(1); });
