"use client";

import { useActionState } from "react";
import { addHintAction } from "../actions";

type StageHintsProps = {
  caseId: string;
  stageId: string;
  hints: string[];
};

export function StageHints({ caseId, stageId, hints }: StageHintsProps) {
  const [message, action, pending] = useActionState(
    addHintAction.bind(null, caseId, stageId),
    "",
  );

  return (
    <details className="mt-3">
      <summary className="cursor-pointer font-semibold">
        Подсказки ({hints.length})
      </summary>

      {hints.length > 0 && (
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          {hints.map((hint, index) => (
            <li key={index} className="whitespace-pre-wrap text-sm">
              {hint}
            </li>
          ))}
        </ol>
      )}

      <form action={action} className="mt-3 grid gap-3">
        <label className="grid gap-1 font-semibold">
          Новая подсказка
          <textarea
            name="body"
            required
            rows={2}
            className="w-full rounded-md border border-ink-soft/50 bg-white/65 p-3 font-normal"
          />
        </label>

        <button type="submit" className="btn min-h-11" disabled={pending}>
          {pending ? "Добавляем…" : "Добавить подсказку"}
        </button>

        <p role="status" className="text-sm text-ink-soft empty:hidden">
          {message}
        </p>
      </form>
    </details>
  );
}