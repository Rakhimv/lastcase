"use client";

import { useActionState } from "react";
import { evidenceIconLabels } from "@/lib/evidence-icon-labels";
import { saveStageEvidenceAction } from "../actions";

type StageEvidenceFormProps = {
  caseId: string;
  stageId: string;
  title: string;
  description: string;
  icon: string | null;
  image: string | null;
};

const fieldClass =
  "w-full rounded-md border border-ink-soft/50 bg-white/65 p-3 font-normal";

export function StageEvidenceForm(props: StageEvidenceFormProps) {
  const [message, action, pending] = useActionState(
    saveStageEvidenceAction.bind(null, props.caseId, props.stageId),
    "",
  );

  return (
    <details className="mt-3">
      <summary className="cursor-pointer font-semibold">Улика за решение</summary>

      <form action={action} className="mt-3 grid gap-3">
        <label className="grid gap-1 font-semibold">
          Название улики
          <input name="title" defaultValue={props.title} className={fieldClass} />
        </label>

        <label className="grid gap-1 font-semibold">
          Описание
          <textarea
            name="description"
            defaultValue={props.description}
            rows={3}
            className={fieldClass}
          />
        </label>

        <label className="grid gap-1 font-semibold">
          Иконка
          <select name="icon" defaultValue={props.icon ?? ""} className={fieldClass}>
            <option value="">Без иконки</option>
            {Object.entries(evidenceIconLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>

        <label className="grid gap-1 font-semibold">
          Ссылка на изображение (необязательно)
          <input name="image" defaultValue={props.image ?? ""} className={fieldClass} />
        </label>

        <button type="submit" className="btn min-h-11" disabled={pending}>
          {pending ? "Сохраняем…" : "Сохранить улику"}
        </button>

        <p role="status" className="text-sm text-ink-soft empty:hidden">
          {message}
        </p>
      </form>
    </details>
  );
}