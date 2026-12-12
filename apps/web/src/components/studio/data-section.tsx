"use client";

import { useState } from "react";
import { CheckCircle, ClipboardText, FileCsv, Plus, Table } from "@phosphor-icons/react";
import { MAX_DATASET_BYTES } from "@lastcase/shared";
import type { Dataset } from "@/lib/draft-types";
import { isSqlName, toSqlName } from "@/lib/sql-name";
import { Block, DeleteButton, Field } from "./fields";
import { TableGrid } from "./table-grid";
import type { DraftStore } from "./use-draft";

/** Excel в России сохраняет CSV в windows-1251 — читаем и его */
async function readCsv(file: File): Promise<string> {
  const bytes = await file.arrayBuffer();
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1251").decode(bytes);
  }
}

export function DataSection({ store, datasets }: { store: DraftStore; datasets: Dataset[] }) {
  const { draft, updateCase, updateTable, importTable, deleteTable } = store;
  const [selected, setSelected] = useState(0);
  const [pasting, setPasting] = useState(false);
  const [pasted, setPasted] = useState("");
  const [problem, setProblem] = useState("");
  const [loading, setLoading] = useState(false);

  const index = Math.min(selected, draft.tables.length - 1);
  const table = draft.tables[index];

  const freeName = (base: string) => {
    let name = base;
    for (let n = 2; draft.tables.some((t) => t.name === name); n++) name = `${base.slice(0, 58)}_${n}`;
    return name;
  };

  const add = async (base: string, csv: string) => {
    setProblem("");
    if (new Blob([csv]).size > MAX_DATASET_BYTES) return setProblem("Таблица больше 512 КиБ. Уменьшите число строк.");
    setLoading(true);
    const place = await importTable(freeName(base), csv);
    setLoading(false);
    if (place === null) return;
    setSelected(place);
    setPasting(false);
    setPasted("");
  };

  const adders = (
    <div className="flex flex-wrap gap-2">
      <button type="button" disabled={loading} className="btn-ghost" onClick={() => add("new_table", "id,name\n1,")}>
        <Plus size={15} weight="bold" /> Пустая
      </button>
      <label className="btn-ghost focus-within:outline-2">
        <FileCsv size={16} /> Файл CSV
        <input type="file" accept=".csv,.tsv,.txt,text/csv" className="sr-only" disabled={loading}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) await add(toSqlName(file.name.replace(/\.\w+$/, ""), "new_table"), await readCsv(file));
          }} />
      </label>
      <button type="button" disabled={loading} className="btn-ghost" aria-expanded={pasting} onClick={() => setPasting(!pasting)}>
        <ClipboardText size={16} /> Вставить из Excel
      </button>
    </div>
  );

  return (
    <>
      <Block title="Таблицы дела" note="В них игрок ищет улики. До 12 таблиц, всего до 512 КиБ. Тип столбца определяется сам." action={adders}>
        {pasting && (
          <div className="animate-reveal mb-4 grid gap-3 rounded-lg border border-paper-line bg-black/20 p-4">
            <Field label="Скопируйте диапазон из Excel или Google Таблиц и вставьте сюда" note="Первая строка — названия столбцов. Русские названия станут латиницей.">
              <textarea autoFocus className="field min-h-[120px] font-mono text-[13px]" value={pasted} onChange={(e) => setPasted(e.target.value)} />
            </Field>
            <button type="button" className="btn justify-self-start" disabled={!pasted.trim() || loading} onClick={() => add("new_table", pasted)}>
              {loading ? "Добавляем…" : "Добавить таблицу"}
            </button>
          </div>
        )}
        {(problem || store.state === "error") && <p role="alert" className="mb-3 text-[13px] text-red">{problem || store.error}</p>}

        {table ? (
          <>
            <div role="tablist" className="paper-scroll mb-4 flex gap-1.5 overflow-x-auto pb-1">
              {draft.tables.map((t, i) => (
                <button key={i} type="button" role="tab" aria-selected={i === index} onClick={() => setSelected(i)}
                  className="flex shrink-0 items-center gap-2 rounded-md border border-paper-line px-3 py-1.5 font-mono text-[13px] text-ink-soft hover:text-ink aria-selected:border-red aria-selected:bg-red/15 aria-selected:text-ink">
                  <Table size={15} /> {t.name || "без имени"}
                </button>
              ))}
            </div>
            <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
              <Field label="Имя таблицы в SQL">
                <input className="field w-64 max-w-full font-mono aria-[invalid=true]:border-red" spellCheck={false} value={table.name} aria-invalid={!isSqlName(table.name)}
                  onChange={(e) => updateTable(index, { ...table, name: e.target.value.toLowerCase() })} />
              </Field>
              <DeleteButton key={index} label="Удалить таблицу" question={`Удалить ${table.name} со всеми строками?`}
                onDelete={async () => { if (await deleteTable(index)) setSelected(0); }} />
            </div>
            <TableGrid key={index} table={table} onChange={(t) => updateTable(index, t)} />
          </>
        ) : (
          <p className="rounded-lg border border-dashed border-paper-line p-6 text-center text-sm text-ink-soft">
            Своих таблиц пока нет. Добавьте первую или возьмите готовый набор ниже.
          </p>
        )}
      </Block>

      {!table && (
        <Block title="Готовый набор" note="База одного из наших дел. Сюжет и этапы придумаете свои.">
          <div className="grid gap-3 sm:grid-cols-2">
            {datasets.map((set) => {
              const active = draft.datasetSlug === set.slug;
              return (
                <button key={set.slug} type="button" aria-pressed={active} onClick={() => updateCase({ datasetSlug: active ? null : set.slug })}
                  className={`rounded-lg border p-4 text-left ${active ? "border-red bg-red/10" : "border-paper-line bg-black/20 hover:border-ink-soft"}`}>
                  <span className="flex items-center justify-between gap-2 font-semibold">
                    {set.title} {active && <CheckCircle size={20} weight="fill" className="text-red" />}
                  </span>
                  <span className="mt-1.5 block font-mono text-[12px] leading-relaxed text-ink-soft">{set.schema.map((t) => t.name).join(", ")}</span>
                </button>
              );
            })}
          </div>
        </Block>
      )}
    </>
  );
}
