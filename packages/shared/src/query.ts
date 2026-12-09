/**
 * Контракт runner'а (services/runner).
 * Меняем только через PR, который видели оба.
 */

/** POST /query */
export interface QueryRequest {
  tables?: import("./custom-tables").ImportedTable[];
  caseSlug: string;
  sql: string;
}

export type CellValue = string | number | boolean | null;

export interface QueryColumn {
  name: string;
  /** Имя типа Postgres: text, int4, timestamptz, ... */
  type: string;
}

export interface QueryError {
  /** SQLSTATE Postgres или свой код: FORBIDDEN, TIMEOUT, RATE_LIMIT, PARSE */
  code: string;
  message: string;
  /** Позиция в SQL (1-based), если Postgres её вернул */
  position?: number;
}

export interface QueryResponse {
  columns: QueryColumn[];
  rows: CellValue[][];
  rowCount: number;
  /** true, если строк было больше лимита (500) и ответ обрезан */
  truncated: boolean;
  durationMs: number;
  error: QueryError | null;
}

export const QUERY_ROW_LIMIT = 500;
