import { getDb } from "@/db";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

const startedAt = Date.now();

export async function GET() {
  const base = {
    service: "elevora",
    version: process.env.npm_package_version ?? "0.1.0",
    environment: process.env.NODE_ENV ?? "development",
    uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
    timestamp: new Date().toISOString(),
  };

  try {
    const result = await getDb().execute(sql`select 1 as ok`);
    const databaseOk = Number(result.rows[0]?.ok) === 1;
    return Response.json(
      { ok: databaseOk, ...base, database: databaseOk ? "connected" : "error" },
      {
        status: databaseOk ? 200 : 503,
        headers: { "Cache-Control": "no-store" },
      },
    );
  } catch {
    return Response.json(
      { ok: false, ...base, database: "unavailable" },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }
}
