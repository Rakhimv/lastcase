"use client";

import { useActionState } from "react";
import { importTable } from "../publication-actions";
import { MAX_DATASET_BYTES } from "@lastcase/shared";

export function TableForm({ id }: { id: string }) {
  const [message, action, pending] = useActionState(importTable.bind(null, id), "");
  return (
    <form action={action} className="mt-3 grid gap-3">
      <label className="grid gap-1">Имя таблицы в SQL
        <input required name="name" pattern="[a-z][a-z0-9_]{0,62}" placeholder="suspects" className="rounded border p-2" />
      </label>
      <label className="grid gap-1">Файл CSV в UTF-8
        <input type="file" name="file" accept=".csv,text/csv" onChange={event => {
          const input = event.currentTarget;
          input.setCustomValidity((input.files?.[0]?.size ?? 0) > MAX_DATASET_BYTES ? "Выберите файл до 512 КиБ." : "");
        }} />
      </label>
      <label className="grid gap-1">Или введите данные вручную
        <textarea name="csv" rows={4} placeholder={"id,name\n1,Анна\n2,Иван"} className="rounded border p-2 font-mono" />
      </label>
      <label className="grid gap-1">Разделитель CSV
        <select name="delimiter" className="rounded border p-2">
          <option value=",">Запятая</option>
          <option value=";">Точка с запятой</option>
        </select>
      </label>
      <p className="text-sm">В первой строке укажите имена столбцов латиницей. Набор вмещает до 12 таблиц общим объёмом до 512 КиБ. Повторный импорт с тем же именем заменит таблицу.</p>
      <button className="btn" disabled={pending}>{pending ? "Импортируем…" : "Сохранить таблицу"}</button>
      <p role="status" className="text-sm empty:hidden">{message}</p>
    </form>
  );
}
