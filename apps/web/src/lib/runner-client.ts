import type { ImportedTable, QueryResponse } from "@lastcase/shared";

/**
 * Клиент services/runner (POST /query). Вызывается только с сервера.
 * Runner сам отдаёт ответ в формате QueryResponse — и при 2xx, и при 4xx.
 */
export async function runOnRunner(
  baseUrl: string,
  caseSlug: string,
  sql: string,
  playerId: string,
  tables?: ImportedTable[],
): Promise<QueryResponse> {
  const fail = (code: string, message: string): QueryResponse => ({
    columns: [], rows: [], rowCount: 0, truncated: false, durationMs: 0, error: { code, message },
  });

  try {
    const res = await fetch(`${baseUrl.replace(/\/$/, "")}/query`, {
      method: "POST",
      // по x-player-id runner считает лимит частоты для каждого игрока отдельно
      headers: { "Content-Type": "application/json", "x-player-id": playerId },
      body: JSON.stringify({ caseSlug, sql, tables }),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    const body = (await res.json().catch(() => null)) as QueryResponse | null;
    if (body && Array.isArray(body.rows)) return body;
    return fail("UNAVAILABLE", `Runner ответил ${res.status}`);
  } catch {
    return fail("UNAVAILABLE", "Runner недоступен. Запущен ли services/runner?");
  }
}
