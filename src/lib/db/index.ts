import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { pool?: Pool; db?: ReturnType<typeof drizzle> };

export function getPool(): Pool {
  if (!globalForDb.pool) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local and set it.");
    globalForDb.pool = new Pool({ connectionString: url, max: 10 });
  }
  return globalForDb.pool;
}

export function getDb() {
  if (!globalForDb.db) globalForDb.db = drizzle(getPool(), { schema });
  return globalForDb.db;
}

export async function dbAvailable(): Promise<boolean> {
  try {
    await getPool().query("SELECT 1");
    return true;
  } catch {
    return false;
  }
}
export { schema };
