// Koneksyon sa PostgreSQL. Ang pool ang humahawak ng ilang koneksyon nang sabay.
import pg from "pg";
import { config } from "../config.js";

export const pool = new pg.Pool({ connectionString: config.databaseUrl });

// Nagpapatakbo ng isang SQL query at ibinabalik ang mga row.
export async function query(text, params = []) {
  const result = await pool.query(text, params);
  return result.rows;
}

// Pinapatakbo ang maraming query bilang isang buo: kung may mali, walang nasa-save.
// Ang fn ay tumatanggap ng "client" at dapat gamitin ang client.query().
export async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query("begin");
    const result = await fn(client);
    await client.query("commit");
    return result;
  } catch (err) {
    await client.query("rollback");
    throw err;
  } finally {
    client.release();
  }
}
