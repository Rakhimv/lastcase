"use client";

import { useActionState } from "react";
import { saveStageSolutionAction } from "../actions";

type StageSolutionFormProps = {
  caseId: string;
  stageId: string;
  answer: string;
  referenceSql: string;
};

const fieldClass =
  "w-full rounded-md border border-ink-soft/50 bg-white/65 p-3 font-normal";

export function StageSolutionForm({
  caseId,
  stageId,
  answer,
  referenceSql,
}: StageSolutionFormProps) {
  const [message, action, pending] = useActionState(
    saveStageSolutionAction.bind(null, caseId, stageId),
    "",
  );

  return (
    <details className="mt-2">
      <summary className="cursor-pointer font-semibold">
        Решение этапа
      </summary>

      <form action={action} className="mt-3 grid gap-3">
        <label className="grid gap-1 font-semibold">
          Ответ игрока
          <input
            name="answer"
            defaultValue={answer}
            className={fieldClass}
          />
          <span className="text-sm font-normal text-ink-soft">
            Допустимые варианты разделяйте знаком |.
          </span>
        </label>

        <label className="grid gap-1 font-semibold">
          Эталонный SQL-запрос
          <textarea
            name="referenceSql"
            defaultValue={referenceSql}
            rows={4}
            spellCheck={false}
            className={`${fieldClass} font-mono`}
          />
        </label>

        <button type="submit" className="btn min-h-11" disabled={pending}>
          {pending ? "Сохраняем…" : "Сохранить решение"}
        </button>

        <p role="status" className="text-sm text-ink-soft empty:hidden">
          {message}
        </p>
      </form>
    </details>
  );
}