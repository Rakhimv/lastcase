"use client";

import { useActionState, useState } from "react";
import { deleteTable, importTable } from "../publication-actions";
import { MAX_DATASET_BYTES, type ImportedTable } from "@lastcase/shared";

function asCsv(table: ImportedTable) {
  const rows = [table.columns.map(column => column.name), ...table.rows];
  return rows.map(row => row.map(value => {
    if (value === null) return row.length === 1 ? '""' : "";
    return /[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
  }).join(",")).join("\n");
}

export function TableForm({ id, table }: { id: string; table?: ImportedTable }) {
  const [message, action, pending] = useActionState(importTable.bind(null, id), "");
  const [csv, setCsv] = useState(() => table ? asCsv(table) : "");
  const [name, setName] = useState(table?.name ?? "");
  return (
    <form action={action} className="mt-3 grid gap-3">
      {table && <input type="hidden" name="originalName" value={table.name} />}
      <label className="grid gap-1">Имя таблицы в SQL
        <input required name="name" value={table ? name : undefined} onChange={table ? event => setName(event.target.value) : undefined} pattern="[a-z][a-z0-9_]{0,62}" placeholder="suspects" className="rounded border p-2" />
      </label>
      {!table && <label className="grid gap-1">Файл CSV в UTF-8
        <input type="file" name="file" accept=".csv,text/csv" onChange={event => {
          const input = event.currentTarget;
          input.setCustomValidity((input.files?.[0]?.size ?? 0) > MAX_DATASET_BYTES ? "Выберите файл до 512 КиБ." : "");
        }} />
      </label>}
      <label className="grid gap-1">{table ? "Столбцы и строки CSV" : "Или введите данные вручную"}
        <textarea name="csv" rows={table ? 6 : 4} value={table ? csv : undefined} onChange={table ? event => setCsv(event.target.value) : undefined} placeholder={"id,name\n1,Анна\n2,Иван"} className="rounded border p-2 font-mono" />
      </label>
      {table ? <input type="hidden" name="delimiter" value="," /> : <label className="grid gap-1">Разделитель CSV
        <select name="delimiter" className="rounded border p-2">
          <option value=",">Запятая</option>
          <option value=";">Точка с запятой</option>
        </select>
      </label>}
      <p className="text-sm">В первой строке укажите имена столбцов латиницей. Набор вмещает до 12 таблиц общим объёмом до 512 КиБ. Повторный импорт с тем же именем заменит таблицу.</p>
      <button className="btn" disabled={pending}>{pending ? "Импортируем…" : "Сохранить таблицу"}</button>
      <p role="status" className="text-sm empty:hidden">{message}</p>
    </form>
  );
}

export function DeleteTableForm({ id, name }: { id: string; name: string }) {
  const [message, action, pending] = useActionState(deleteTable.bind(null, id, name), "");
  return (
    <form action={action} className="mt-3" onSubmit={event => {
      if (!window.confirm(`Удалить таблицу «${name}» и все её строки?`)) event.preventDefault();
    }}>
      <button disabled={pending} className="min-h-11 text-sm text-red-deep underline">Удалить таблицу</button>
      <p role="status" className="text-sm empty:hidden">{message}</p>
    </form>
  );
}
