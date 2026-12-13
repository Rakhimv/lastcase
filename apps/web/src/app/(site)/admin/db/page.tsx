import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { SchemaGraph } from "@/components/game/schema-graph";
import { getCases } from "@/lib/cases";
import { getMetaRows, getMetaTables, ROWS_SHOWN, shortType, toSchema, type TableInfo, type TableRows } from "@/lib/db-viewer";
import { queryDataset } from "@/lib/query-dataset";
import { requireAdmin } from "@/lib/require-admin";

export const metadata: Metadata = { title: "База данных — админка LastCase" };

const META = "lastcase_meta";

type Search = Pick<PageProps<"/admin/db">, "searchParams">;

export default function AdminDbPage({ searchParams }: Search) {
  return (
    <AdminShell current="db">
      <Viewer searchParams={searchParams} />
    </AdminShell>
  );
}

async function Viewer({ searchParams }: Search) {
  const admin = await requireAdmin();
  const params = await searchParams;
  const base = typeof params.base === "string" ? params.base : META;
  const cases = getCases();
  const current = cases.find((c) => c.slug === base);
  if (base !== META && !current) notFound();

  const meta = current ? [] : await getMetaTables();
  const schema = current?.schema ?? toSchema(meta);
  const table = schema.find((t) => t.name === params.table) ?? schema[0];
  if (!table) notFound();
  const info = meta.find((t) => t.name === table.name);
  const data = info ? await getMetaRows(info, admin.id) : await getCaseRows(base, table.name);

  const href = (nextBase: string, name?: string) => `/admin/db?base=${nextBase}${name ? `&table=${name}#table` : ""}`;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <nav aria-label="Базы" className="flex flex-wrap gap-2">
        {[{ slug: META, title: "Платформа" }, ...cases].map((item) => (
          <Link key={item.slug} href={href(item.slug)} aria-current={item.slug === base ? "page" : undefined} className={item.slug === base ? "btn btn-sm" : "btn-ghost"}>
            {item.title}
          </Link>
        ))}
      </nav>

      <p className="max-w-3xl leading-relaxed text-[#f4ead8]/80">
        {current
          ? `Данные дела «${current.title}» лежат в базе cases, в отдельной схеме case_${current.slug}. Их читает игрок своими запросами.`
          : "База lastcase_meta: пользователи, входы и авторские дела. Структура прочитана из каталога PostgreSQL. Хеши скрыты, почта показана частично, чужие черновики не видны."}
      </p>

      <section aria-label="Схема связей" className="h-[440px] overflow-hidden rounded-lg border border-white/10 sm:h-[560px]">
        <SchemaGraph key={base} schema={schema} pageScroll />
      </section>

      <div id="table" className="grid scroll-mt-24 grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="Таблицы" className="panel flex flex-wrap gap-1 p-2 lg:flex-col">
          {schema.map((t) => (
            <Link
              key={t.name}
              href={href(base, t.name)}
              aria-current={t.name === table.name ? "page" : undefined}
              className={`rounded px-3 py-2.5 font-mono text-[14px] ${t.name === table.name ? "bg-red font-bold text-white" : "hover:bg-white/10"}`}
            >
              {t.name}
            </Link>
          ))}
        </nav>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
          <section className="panel p-5">
            <h2 className="font-mono text-xl font-bold">{table.name}</h2>
            {table.description && <p className="mt-1 text-ink-soft">{table.description}</p>}
            <Grid
              columns={info ? ["столбец", "тип", "NOT NULL", "по умолчанию"] : ["столбец", "тип", "ссылается на"]}
              rows={info
                ? info.columns.map((c) => [c.name, shortType(c.type), c.notNull ? "да" : "", c.default ?? ""])
                : table.columns.map((c) => [c.name, c.type, c.references ?? ""])}
            />
            {info && <Rules info={info} />}
          </section>
          <section className="panel p-5">
            <h2 className="text-lg font-bold">Строки</h2>
            <Rows data={data} />
          </section>
        </div>
      </div>
    </div>
  );
}

/** Строки дела идут тем же путём, что и запрос игрока: через Runner или PGlite */
async function getCaseRows(slug: string, table: string): Promise<TableRows | string> {
  const result = await queryDataset(slug, `SELECT t.*, count(*) OVER () AS total FROM "${table}" t LIMIT ${ROWS_SHOWN}`);
  if (result.error) return result.error.message;
  return {
    columns: result.columns.slice(0, -1).map((c) => c.name),
    rows: result.rows.map((row) => row.slice(0, -1).map((cell) => (cell === null ? null : String(cell)))),
    total: Number(result.rows[0]?.at(-1) ?? 0),
  };
}

function Rules({ info }: { info: TableInfo }) {
  return (
    <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-4 text-[14px] xl:grid-cols-2">
      {[{ title: "Ограничения", items: info.constraints }, { title: "Индексы", items: info.indexes }].map(({ title, items }) => (
        <div key={title}>
          <h3 className="text-[15px] font-bold">{title}</h3>
          <ul className="mt-2 grid gap-2 font-mono text-[13px] leading-snug">
            {items.map((item) => <li key={item} className="break-words">{item}</li>)}
          </ul>
        </div>
      ))}
    </div>
  );
}

function Rows({ data }: { data: TableRows | string }) {
  if (typeof data === "string") return <p role="alert" className="mt-2">Не удалось прочитать таблицу: {data}</p>;
  if (!data.total) return <p className="mt-2 text-ink-soft">В таблице пока пусто.</p>;
  return (
    <>
      <p className="mt-1 text-[15px] text-ink-soft">Всего: {data.total}{data.total > data.rows.length && `, показаны ${data.rows.length}`}</p>
      <Grid columns={data.columns} rows={data.rows} />
    </>
  );
}

function Grid({ columns, rows }: { columns: string[]; rows: (string | null)[][] }) {
  return (
    <div className="mt-4 overflow-x-auto" tabIndex={0} role="region" aria-label="Таблица, прокручивается вбок">
      <table className="w-full border-collapse text-left font-mono text-[13px]">
        <thead>
          <tr>{columns.map((name) => <th key={name} className="whitespace-nowrap border-b border-paper-line px-3 py-2 font-bold first:pl-0">{name}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j} className="max-w-[340px] truncate whitespace-nowrap border-b border-paper-line/50 px-3 py-2 first:pl-0" title={cell ?? undefined}>
                  {cell ?? <span className="text-ink-soft">NULL</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
