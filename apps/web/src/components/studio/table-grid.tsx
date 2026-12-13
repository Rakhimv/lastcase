"use client";

import { useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import { CaretLeft, CaretRight, Plus, X } from "@phosphor-icons/react";
import type { ImportedTable } from "@lastcase/shared";
import { rowsWord } from "@/components/game/results-card";
import { isSqlName } from "@/lib/sql-name";

const PAGE = 50;

/** Таблица как в Excel: клетки правятся на месте, вставка из буфера раскладывается по клеткам */
export function TableGrid({ table, onChange }: { table: ImportedTable; onChange: (table: ImportedTable) => void }) {
  const [page, setPage] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const { columns, rows } = table;
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const current = Math.min(page, pages - 1);
  const start = current * PAGE;

  const names = columns.map((c) => c.name);
  const badName = (name: string) => !isSqlName(name) || names.filter((n) => n === name).length > 1;

  const setRows = (next: (string | null)[][]) => onChange({ ...table, rows: next });
  const setCell = (r: number, c: number, value: string) =>
    setRows(rows.map((row, i) => (i === r ? row.map((cell, j) => (j === c ? value || null : cell)) : row)));

  const focusCell = (r: number, c: number) =>
    requestAnimationFrame(() => root.current?.querySelector<HTMLInputElement>(`[data-cell="${r}:${c}"]`)?.focus());

  const addRow = () => {
    setRows([...rows, columns.map(() => null)]);
    setPage(Math.floor(rows.length / PAGE));
    focusCell(rows.length, 0);
  };

  const addColumn = () => {
    let n = columns.length + 1;
    while (names.includes(`col_${n}`)) n++;
    onChange({ ...table, columns: [...columns, { name: `col_${n}`, type: "text" }], rows: rows.map((row) => [...row, null]) });
  };

  const removeColumn = (c: number) =>
    onChange({ ...table, columns: columns.filter((_, i) => i !== c), rows: rows.map((row) => row.filter((_, i) => i !== c)) });

  const onKey = (e: KeyboardEvent, r: number, c: number) => {
    if (e.key === "ArrowUp" && r > start) focusCell(r - 1, c);
    else if (e.key === "ArrowDown" || e.key === "Enter") {
      if (r + 1 < Math.min(rows.length, start + PAGE)) focusCell(r + 1, c);
      else if (e.key === "Enter" && r === rows.length - 1) addRow();
    } else return;
    e.preventDefault();
  };

  const onPaste = (e: ClipboardEvent, r: number, c: number) => {
    const text = e.clipboardData.getData("text/plain").replace(/\r/g, "").replace(/\n$/, "");
    if (!/[\t\n]/.test(text)) return;
    e.preventDefault();
    const block = text.split("\n").map((line) => line.split("\t"));
    const next = rows.map((row) => [...row]);
    block.forEach((line, i) => {
      const row = (next[r + i] ??= columns.map(() => null));
      line.forEach((value, j) => {
        if (c + j < columns.length) row[c + j] = value || null;
      });
    });
    setRows(next);
  };

  return (
    <div ref={root}>
      <div className="paper-scroll max-h-[56vh] overflow-auto rounded-lg border border-paper-line bg-black/25">
        <table className="w-full border-collapse text-[13.5px]">
          <thead className="sticky top-0 z-10 bg-[#2a211e]">
            <tr>
              <th className="min-w-10 border-b border-r border-paper-line" />
              {columns.map((column, c) => (
                <th key={c} className="min-w-[130px] border-b border-r border-paper-line p-0 text-left font-normal">
                  <div className="flex items-center">
                    <input
                      value={column.name}
                      aria-label={`Имя столбца ${c + 1}`}
                      aria-invalid={badName(column.name)}
                      spellCheck={false}
                      className="grid-cell font-mono font-bold aria-[invalid=true]:text-red"
                      onChange={(e) => onChange({ ...table, columns: columns.map((col, i) => (i === c ? { ...col, name: e.target.value.toLowerCase() } : col)) })}
                    />
                    <span className="px-1 font-mono text-[11px] text-ink-soft" title={column.type === "numeric" ? "Число" : "Текст"}>
                      {column.type === "numeric" ? "123" : "abc"}
                    </span>
                    {columns.length > 1 && (
                      <button type="button" onClick={() => removeColumn(c)} aria-label={`Удалить столбец ${column.name}`} title="Удалить столбец" className="p-2 text-ink-soft hover:text-red">
                        <X size={13} weight="bold" />
                      </button>
                    )}
                  </div>
                </th>
              ))}
              <th className="w-full border-b border-paper-line px-1 text-left">
                <button type="button" onClick={addColumn} className="btn-ghost whitespace-nowrap"><Plus size={14} weight="bold" /> Столбец</button>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(start, start + PAGE).map((row, i) => {
              const r = start + i;
              return (
                <tr key={r} className="group hover:bg-white/[.03]">
                  <td className="border-b border-r border-paper-line/60 text-center text-[11px] tabular-nums text-ink-soft">{r + 1}</td>
                  {row.map((cell, c) => (
                    <td key={c} className="border-b border-r border-paper-line/60 p-0">
                      <input
                        data-cell={`${r}:${c}`}
                        value={cell ?? ""}
                        placeholder="NULL"
                        aria-label={`${columns[c].name}, строка ${r + 1}`}
                        className="grid-cell"
                        onChange={(e) => setCell(r, c, e.target.value)}
                        onKeyDown={(e) => onKey(e, r, c)}
                        onPaste={(e) => onPaste(e, r, c)}
                      />
                    </td>
                  ))}
                  <td className="border-b border-paper-line/60">
                    <button type="button" onClick={() => setRows(rows.filter((_, j) => j !== r))} aria-label={`Удалить строку ${r + 1}`} title="Удалить строку"
                      className="p-2 text-ink-soft opacity-40 hover:text-red focus:opacity-100 group-hover:opacity-100">
                      <X size={13} weight="bold" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3 text-[13px] text-ink-soft">
        <button type="button" onClick={addRow} className="btn-ghost"><Plus size={14} weight="bold" /> Строка</button>
        <span>{rows.length} {rowsWord(rows.length)}</span>
        {pages > 1 && (
          <span className="ml-auto flex items-center gap-1">
            <button type="button" disabled={!current} onClick={() => setPage(current - 1)} className="btn-ghost" aria-label="Предыдущие строки"><CaretLeft size={15} /></button>
            {start + 1}–{Math.min(rows.length, start + PAGE)}
            <button type="button" disabled={current === pages - 1} onClick={() => setPage(current + 1)} className="btn-ghost" aria-label="Следующие строки"><CaretRight size={15} /></button>
          </span>
        )}
      </div>
      {names.some(badName) && <p role="alert" className="mt-2 text-[13px] text-red">Имена столбцов: латинские строчные буквы, цифры и подчёркивание, без повторов. Пока не исправите, таблица не сохранится.</p>}
    </div>
  );
}
