"use client";

import { useActionState, useState } from "react";
import { saveCaseBriefAction } from "../actions";

type BriefFormProps = {
  caseId: string;
  initialBrief: string;
};

export function BriefForm({ caseId, initialBrief }: BriefFormProps) {
  const [brief, setBrief] = useState(initialBrief);
  const [message, action, pending] = useActionState(
    saveCaseBriefAction.bind(null, caseId),
    "",
  );

  return (
    <form action={action} className="grid gap-4">
      <label className="grid gap-2 font-semibold">
        Фабула
        <textarea
          name="brief"
          rows={7}
          value={brief}
          onChange={(event) => setBrief(event.target.value)}
          placeholder="Что произошло и с чего начинается расследование?"
          className="w-full rounded-md border border-ink-soft/50 bg-white/65 p-3 font-normal"
        />
      </label>

      <button type="submit" className="btn min-h-11" disabled={pending}>
        {pending ? "Сохраняем…" : "Сохранить"}
      </button>

      <p role="status" className="text-sm text-ink-soft empty:hidden">
        {message}
      </p>
    </form>
  );
}