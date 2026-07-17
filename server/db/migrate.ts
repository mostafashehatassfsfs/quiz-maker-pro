import "dotenv/config";
import { runMigrations } from "./schema.js";
import { plansRepo } from "./repositories.js";

async function main() {
  await runMigrations();
  await plansRepo.seed();
  console.log("Migration complete.");
  process.exit(0);
}

main().catch((err) => { console.error(err); process.exit(1); });
