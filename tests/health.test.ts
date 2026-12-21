import { beforeEach, describe, expect, it, vi } from "vitest";

const execute = vi.fn();

vi.mock("@/db", () => ({
  getDb: () => ({ execute }),
}));

import { GET } from "@/app/api/health/route";

describe("health endpoint", () => {
  beforeEach(() => {
    execute.mockReset();
  });

  it("returns ok when PostgreSQL responds", async () => {
    execute.mockResolvedValue({ rows: [{ ok: 1 }] });
    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.service).toBe("elevora");
    expect(body.database).toBe("connected");
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("returns 503 when the database is unavailable", async () => {
    execute.mockRejectedValue(new Error("down"));
    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body.ok).toBe(false);
    expect(body.database).toBe("unavailable");
  });
});
