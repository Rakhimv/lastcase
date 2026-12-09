"use client";

import { useActionState } from "react";
import { createCaseAction, saveCaseTitleAction } from "./actions";

export function CaseTitleForm({ draft }: { draft?: { id: string; title: string } }) {
  const submit = draft ? saveCaseTitleAction.bind(null, draft.id) : createCaseAction;
  const [message, action, pending] = useActionState(submit, "");

  return (
    <form action={action} className="grid gap-4">
      <label className="grid gap-1 text-sm font-semibold">
        Название дела
        <input
          name="title"
          defaultValue={draft?.title}
          required
          placeholder="Например, Ночная смена"
          className="min-h-11 rounded-md border border-ink-soft/50 bg-white/65 px-3 text-base"
        />
      </label>

      <button type="submit" className="btn min-h-11" disabled={pending}>
        {pending ? "Сохраняем…" : draft ? "Сохранить название" : "Создать черновик"}
      </button>

      <p role="status" className="text-sm text-red-deep empty:hidden">
        {message}
      </p>
    </form>
  );
}