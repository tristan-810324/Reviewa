// Nagpapatakbo ng mga migration file (src/db/migrations) na hindi pa nagagawa sa database,
// ayon sa pagkakasunod ng pangalan. Bawat file ay nasa sariling transaction, at naitatala
// sa table na schema_migrations para hindi na ulit tumakbo.
// Patakbuhin: npm run db:migrate
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pool, query, withTransaction } from "./pool.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const migrationsDir = path.join(here, "migrations");

async function migrate() {
  await query(`
    create table if not exists schema_migrations (
      name text primary key,
      applied_at timestamptz not null default now()
    )
  `);

  const done = new Set((await query("select name from schema_migrations")).map((row) => row.name));
  const files = (await readdir(migrationsDir)).filter((f) => f.endsWith(".sql")).sort();

  let applied = 0;
  for (const file of files) {
    if (done.has(file)) continue;
    const sql = await readFile(path.join(migrationsDir, file), "utf8");
    await withTransaction(async (client) => {
      await client.query(sql);
      await client.query("insert into schema_migrations (name) values ($1)", [file]);
    });
    console.log(`applied ${file}`);
    applied++;
  }

  console.log(applied ? `migrations done (${applied} new)` : "migrations up to date");
}

try {
  await migrate();
} finally {
  await pool.end();
}
