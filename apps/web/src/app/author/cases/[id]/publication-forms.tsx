"use client";

import Image from "next/image";
import { useActionState } from "react";
import { publishCase, saveCover } from "../publication-actions";

export function CoverForm({ id, preview }: { id: string; preview?: string }) {
  const [message, action, pending] = useActionState(saveCover.bind(null, id), "");
  return (
    <form action={action} className="my-5 grid gap-3">
      {preview && <Image src={preview} alt="Текущая обложка" width={360} height={200}
        unoptimized className="max-h-48 w-full rounded object-contain" />}
      <label className="grid gap-2 font-semibold">
        Обложка дела
        <input type="file" name="cover" accept="image/jpeg,image/png,image/webp" required
          onChange={event => {
            const input = event.currentTarget;
            input.setCustomValidity((input.files?.[0]?.size ?? 0) > 5 * 1024 * 1024 ? "Выберите файл до 5 МБ." : "");
          }} />
        <span className="text-sm font-normal">JPEG, PNG или WebP до 5 МБ</span>
      </label>
      <button className="btn" disabled={pending}>{pending ? "Загружаем…" : "Сохранить обложку"}</button>
      <p role="status" className="text-sm empty:hidden">{message}</p>
    </form>
  );
}

export function PublishForm({ id, datasets, hasTables, previousDataset }: {
  id: string;
  datasets: { slug: string; title: string }[];
  hasTables: boolean;
  previousDataset: string | null;
}) {
  const [message, action, pending] = useActionState(publishCase.bind(null, id), "");
  return (
    <form action={action} className="mt-6 grid gap-3 border-t border-paper-line pt-5">
      {!hasTables && (
        <details className="draft-panel">
          <summary className="font-semibold">Готовые таблицы</summary>
          <label className="mt-3 grid gap-2">Набор данных
            <select name="dataset" required defaultValue={previousDataset ?? ""} className="rounded border p-2">
              <option value="" disabled>Выберите набор</option>
              {datasets.map(dataset => <option key={dataset.slug} value={dataset.slug}>{dataset.title}</option>)}
            </select>
            <span className="text-sm font-normal">Можно также добавить свои таблицы выше.</span>
          </label>
        </details>
      )}
      <p className="text-sm">Сохраните изменения перед публикацией. После проверки решений дело появится в каталоге, и редактирование закроется.</p>
      <button className="btn" disabled={pending}>{pending ? "Проверяем решения…" : "Опубликовать дело"}</button>
      <p role="status" className="text-sm empty:hidden">{message}</p>
    </form>
  );
}
