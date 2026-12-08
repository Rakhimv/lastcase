import { readFile } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { QUERY_ROW_LIMIT, withImportedTables, type ImportedTable, type CellValue, type QueryResponse } from "@lastcase/shared";

/**
 * DEV-песочница: Postgres (PGlite, WASM) прямо в процессе Next.
 * Повторяет контракт services/runner, чтобы фронт работал без Docker.
 * TODO: когда runner готов — заменить runSandboxQuery на POST /query.
 */

const g = globalThis as unknown as { __lcSandboxes?: Map<string, Promise<PGlite>> };
const dbs = (g.__lcSandboxes ??= new Map());

const CASES_DIR = path.join(process.cwd(), "..", "..", "cases");

function getDb(slug: string): Promise<PGlite> {
  if (!/^[a-z0-9-]+$/.test(slug)) throw new Error("bad slug");
  let db = dbs.get(slug);
  if (!db) {
    db = (async () => {
      const seed = await readFile(path.join(CASES_DIR, slug, "seed.sql"), "utf8");
      const pg = new PGlite();
      await pg.exec(seed);
      return pg;
    })();
    dbs.set(slug, db);
    db.catch(() => dbs.delete(slug));
  }
  return db;
}

// OID -> имя типа Postgres
const TYPE_NAMES: Record<number, string> = {
  16: "bool", 20: "int8", 21: "int2", 23: "int4", 25: "text", 700: "float4", 701: "float8",
  1043: "varchar", 1082: "date", 1114: "timestamp", 1184: "timestamptz", 1700: "numeric",
};

// даты и большие числа отдаём как есть, текстом — без сдвига часовых поясов
const RAW = (v: string) => v;
const PARSERS = { 20: RAW, 1082: RAW, 1114: RAW, 1184: RAW, 1700: RAW };

const FORBIDDEN = /\b(pg_sleep|pg_read_file|pg_ls_dir|dblink|lo_import|lo_export|copy|set_config)\b|\bpg_catalog\b|\binformation_schema\b/i;

let importedDb: PGlite | undefined;

export async function runSandboxQuery(slug: string, sql: string, tables?: ImportedTable[]): Promise<QueryResponse> {
  const empty = { columns: [], rows: [], rowCount: 0, truncated: false };
  const started = performance.now();

  const text = sql.trim().replace(/;\s*$/, "");
  if (!/^(select|with)\b/i.test(text)) {
    return { ...empty, durationMs: 0, error: { code: "FORBIDDEN", message: "Разрешены только SELECT-запросы" } };
  }
  if (FORBIDDEN.test(text)) {
    return { ...empty, durationMs: 0, error: { code: "FORBIDDEN", message: "Эта функция в песочнице запрещена" } };
  }

  const db = tables ? (importedDb ??= new PGlite()) : await getDb(slug);
  try {
    let result!: QueryResponse;
    await db.transaction(async (tx) => {
      await tx.exec("SET TRANSACTION READ ONLY");
      // query() — extended protocol: несколько стейтментов через «;» не пройдут
      const query = tables ? withImportedTables(text, tables) : { text, values: [] };
      const res = await tx.query<unknown[]>(query.text, query.values, { rowMode: "array", parsers: PARSERS });
      const rows = res.rows.map((r) =>
        r.map((v): CellValue => (v === null || ["string", "number", "boolean"].includes(typeof v) ? (v as CellValue) : JSON.stringify(v))),
      );
      result = {
        columns: res.fields.map((f) => ({ name: f.name, type: TYPE_NAMES[f.dataTypeID] ?? String(f.dataTypeID) })),
        rows: rows.slice(0, QUERY_ROW_LIMIT),
        rowCount: rows.length,
        truncated: rows.length > QUERY_ROW_LIMIT,
        durationMs: Math.round(performance.now() - started),
        error: null,
      };
      await tx.rollback();
    });
    return result;
  } catch (e) {
    const err = e as { code?: string; message?: string; position?: string };
    return {
      ...empty,
      durationMs: Math.round(performance.now() - started),
      error: {
        code: err.code ?? "ERROR",
        message: err.message ?? "Ошибка выполнения",
        position: err.position ? Number(err.position) : undefined,
      },
    };
  }
}
