import type { ImportedTable, QueryResponse } from "@lastcase/shared";
import { cookies } from "next/headers";
import { runOnRunner } from "./runner-client";

export async function queryDataset(slug: string, sql: string, tables?: ImportedTable[]): Promise<QueryResponse> {
  if (sql.length > 10_000) {
    return {
      columns: [], rows: [], rowCount: 0, truncated: false, durationMs: 0,
      error: { code: "TOO_LONG", message: "Запрос слишком длинный" },
    };
  }
  // Есть RUNNER_URL — настоящая песочница (services/runner + Postgres в Docker).
  // Нет — dev-песочница на PGlite, чтобы фронт работал без Docker.
  const runnerUrl = process.env.RUNNER_URL;
  if (runnerUrl) return runOnRunner(runnerUrl, slug, sql, await playerId(), tables);
  const { runSandboxQuery } = await import("@/lib/dev-sandbox");
  return runSandboxQuery(slug, sql, tables);
}

/** Анонимный id игрока до появления авторизации — для лимитов runner'а */
async function playerId(): Promise<string> {
  const jar = await cookies();
  let id = jar.get("lc_pid")?.value;
  if (!id) {
    id = crypto.randomUUID();
    jar.set("lc_pid", id, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
  }
  return id;
}
