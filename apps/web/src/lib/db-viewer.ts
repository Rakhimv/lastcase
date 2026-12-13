import type { SchemaTable } from "@lastcase/shared";
import { getMetaPool } from "./meta-db";

/** Просмотр структуры мета-БД для админки. Только чтение: имена таблиц берём из каталога Postgres, а не из адреса */

const ABOUT: Record<string, string> = {
  users: "Учётные записи: почта, роль, хеш пароля и отметка о блокировке",
  auth_sessions: "Входы на сайт. Один вход — одна строка, живёт 7 дней",
  api_tokens: "Токены авторов для подключения помощника через MCP",
  cases: "Авторские дела: фабула, обложка, статус, свои таблицы и снимок опубликованных этапов",
  stages: "Этапы дела: вопрос, ответ, эталонный SQL и улика",
  hints: "Подсказки к этапам по порядку",
};

export type TableColumn = { name: string; type: string; notNull: boolean; default: string | null };
export type TableInfo = {
  name: string;
  about: string;
  columns: TableColumn[];
  constraints: string[];
  indexes: string[];
};

export async function getMetaTables(): Promise<TableInfo[]> {
  const { rows } = await getMetaPool().query<Omit<TableInfo, "about">>(
    `SELECT c.relname AS name,
       (SELECT jsonb_agg(jsonb_build_object('name', a.attname, 'type', format_type(a.atttypid, a.atttypmod),
          'notNull', a.attnotnull, 'default', pg_get_expr(d.adbin, d.adrelid)) ORDER BY a.attnum)
        FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid = a.attrelid AND d.adnum = a.attnum
        WHERE a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped) AS columns,
       ARRAY(SELECT pg_get_constraintdef(k.oid) FROM pg_constraint k
             WHERE k.conrelid = c.oid AND k.contype IN ('p', 'f', 'u', 'c') ORDER BY strpos('pfuc', k.contype::text), k.conname) AS constraints,
       ARRAY(SELECT pg_get_indexdef(i.indexrelid) FROM pg_index i WHERE i.indrelid = c.oid ORDER BY i.indexrelid) AS indexes
     FROM pg_class c WHERE c.relnamespace = 'public'::regnamespace AND c.relkind = 'r'`,
  );
  const order = Object.keys(ABOUT);
  const place = (name: string) => (order.includes(name) ? order.indexOf(name) : order.length);
  return rows
    .map((row) => ({ ...row, about: ABOUT[row.name] ?? "" }))
    .sort((a, b) => place(a.name) - place(b.name) || a.name.localeCompare(b.name));
}

/** Для общей схемы: внешние ключи превращаем в references */
export function toSchema(tables: TableInfo[]): SchemaTable[] {
  return tables.map((table) => {
    const links = new Map(table.constraints.flatMap((def) => {
      const match = /^FOREIGN KEY \((\w+)\) REFERENCES (\w+)\((\w+)\)/.exec(def);
      return match ? [[match[1], `${match[2]}.${match[3]}`] as const] : [];
    }));
    return {
      name: table.name,
      description: table.about,
      columns: table.columns.map((c) => ({ name: c.name, type: shortType(c.type), ...(links.has(c.name) && { references: links.get(c.name) }) })),
    };
  });
}

export const shortType = (type: string) => type.replace("timestamp with time zone", "timestamptz");

// секреты не покидают базу: выражение считает сам Postgres
const MASKED: Record<string, string> = {
  password_hash: "'скрыто'",
  token_hash: "'скрыто'",
  email: "left(email, 2) || '***' || substring(email from '@.*$')",
  cover_webp: "pg_size_pretty(length(cover_webp)::bigint)",
};

// чужие черновики — личное дело автора, админу их не показываем
const OPEN_CASES = "SELECT id FROM cases WHERE status <> 'draft' OR author_id = $1";
const VISIBLE: Record<string, string> = {
  cases: `id IN (${OPEN_CASES})`,
  stages: `case_id IN (${OPEN_CASES})`,
  hints: `stage_id IN (SELECT id FROM stages WHERE case_id IN (${OPEN_CASES}))`,
};

export type TableRows = { columns: string[]; rows: (string | null)[][]; total: number };
export const ROWS_SHOWN = 20;

export async function getMetaRows(table: TableInfo, adminId: string): Promise<TableRows> {
  const id = (name: string) => `"${name.replaceAll('"', '""')}"`;
  const values = table.columns.map((c) => `left((${MASKED[c.name] ?? id(c.name)})::text, 160)`);
  const where = VISIBLE[table.name];
  const { rows } = await getMetaPool().query<string[]>({
    text: `SELECT ${values.join(", ")}, count(*) OVER () FROM ${id(table.name)}
           ${where ? `WHERE ${where}` : ""} ORDER BY 1 LIMIT ${ROWS_SHOWN}`,
    values: where ? [adminId] : [],
    rowMode: "array",
  });
  return {
    columns: table.columns.map((c) => c.name),
    rows: rows.map((row) => row.slice(0, -1)),
    total: Number(rows[0]?.at(-1) ?? 0),
  };
}
