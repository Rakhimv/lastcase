"use client";

import { useActionState } from "react";
import { addStageAction, saveStageDetailsAction } from "../actions";

const fieldClass =
  "w-full rounded-md border border-ink-soft/50 bg-white/65 p-3 font-normal";

type StageFormProps = {
  caseId: string;
  stage?: { id: string; title: string; question: string };
};

export function StageForm({ caseId, stage }: StageFormProps) {
  const submit = stage
    ? saveStageDetailsAction.bind(null, caseId, stage.id)
    : addStageAction.bind(null, caseId);
  const [message, action, pending] = useActionState(submit, "");

  return (
    <form action={action} className="mt-5 grid gap-4">
      <label className="grid gap-1 font-semibold">
        Название этапа
        <input name="title" defaultValue={stage?.title} required className={fieldClass} />
      </label>

      <label className="grid gap-1 font-semibold">
        Вопрос игроку
        <textarea name="question" defaultValue={stage?.question} rows={3} className={fieldClass} />
      </label>

      <button type="submit" className="btn min-h-11" disabled={pending}>
        {pending ? "Сохраняем…" : stage ? "Сохранить этап" : "Добавить этап"}
      </button>

      <p role="status" className="text-sm text-ink-soft empty:hidden">
        {message}
      </p>
    </form>
  );
}