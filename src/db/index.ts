import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "./schema";
import { Pool } from "pg";

type Database = NodePgDatabase<typeof schema>;

const globalForDb = globalThis as typeof globalThis & {
  __elevoraPool?: Pool;
  __elevoraDb?: Database;
};

/**
 * Lazily create the PostgreSQL pool.
 *
 * The Phase 01 website is fully static, so importing this module must not
 * require DATABASE_URL. The connection is only created when a server route
 * actually queries the database (currently the platform healthcheck).
 */
export function getPool(): Pool {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required for database access");
  }

  if (!globalForDb.__elevoraPool) {
    globalForDb.__elevoraPool = new Pool({ connectionString: databaseUrl });
  }

  return globalForDb.__elevoraPool;
}

export function getDb(): Database {
  if (!globalForDb.__elevoraDb) {
    globalForDb.__elevoraDb = drizzle(getPool(), { schema });
  }

  return globalForDb.__elevoraDb;
}