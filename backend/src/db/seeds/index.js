// Nagpapatakbo ng mga seed file (.sql) sa src/db/seeds, ayon sa pagkakasunod ng pangalan.
// Ligtas patakbuhin nang paulit-ulit (ang SQL ay "on conflict").
// Patakbuhin: npm run db:seed (o i-paste ang file sa pgAdmin / psql).
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pool, withTransaction } from "../pool.js";

const here = path.dirname(fileURLToPath(import.meta.url));

async function run() {
  const names = (await readdir(here)).filter((f) => f.endsWith(".sql")).sort();

  for (const name of names) {
    const sql = await readFile(path.join(here, name), "utf8");
    await withTransaction((client) => client.query(sql));
    console.log(`seeded ${name}`);
  }
  console.log("seeds done");
}

try {
  await run();
} finally {
  await pool.end();
}
