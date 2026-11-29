import type { QueryResponse } from "@lastcase/shared";

// TODO: заменить на POST /query в services/runner
export async function mockRunQuery(sql: string): Promise<QueryResponse> {
  await new Promise((r) => setTimeout(r, 250 + Math.random() * 300));
  const started = performance.now();

  if (!/^\s*(select|with)\b/i.test(sql)) {
    return {
      columns: [],
      rows: [],
      rowCount: 0,
      truncated: false,
      durationMs: 0,
      error: { code: "FORBIDDEN", message: "Разрешены только SELECT-запросы" },
    };
  }

  return {
    columns: [
      { name: "full_name", type: "text" },
      { name: "room", type: "text" },
      { name: "opened_at", type: "timestamptz" },
    ],
    rows: [
      ["Игорь Блейк", "1208", "2026-03-15 23:05:12"],
      ["Мария Соколова", "1208", "2026-03-15 23:14:40"],
      ["Анна Ривз", "1206", "2026-03-15 22:31:07"],
    ],
    rowCount: 3,
    truncated: false,
    durationMs: Math.round(performance.now() - started) + 12,
    error: null,
  };
}
