import pg from "pg";

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error("");
  console.error("❌ DATABASE_URL غير موجود");
  console.error("");
  console.error("شغل PostgreSQL أولاً:");
  console.error("  docker compose up -d postgres");
  console.error("");
  console.error("أو استخدم Railway PostgreSQL وحط الرابط في .env:");
  console.error('  echo "DATABASE_URL=postgresql://..." > .env');
  console.error("");
  process.exit(1);
}

const pool = new pg.Pool({
  connectionString: DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on("error", (err) => {
  console.error("Unexpected pool error:", err);
});

function sanitize(sql: string): string {
  return sql.replace(/\s+/g, " ").trim().slice(0, 120);
}

export async function query<T = any>(text: string, params?: any[]): Promise<pg.QueryResult<T>> {
  const start = Date.now();
  const result = await pool.query(text, params);
  const ms = Date.now() - start;
  if (ms > 200) console.warn(`SLOW (${ms}ms): ${sanitize(text)}`);
  return result;
}

export async function transaction<T>(fn: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export default pool;
