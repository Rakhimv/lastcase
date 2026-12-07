"use client";

import { useActionState, useState } from "react";
import { deleteDraftAction } from "./actions";

export function DeleteDraft({ id, title }: { id: string; title: string }) {
  const [confirming, setConfirming] = useState(false);
  const [message, action, pending] = useActionState(deleteDraftAction.bind(null, id), "");

  if (!confirming) {
    return (
      <button type="button" aria-label={`Удалить черновик «${title}»`}
        title="Удалить черновик" onClick={() => setConfirming(true)}
        className="min-h-11 min-w-11 rounded text-2xl text-red-deep hover:bg-red-deep/10">
        ×
      </button>
    );
  }

  return (
    <form action={action} className="grid gap-2 text-sm">
      <p>Удалить черновик «{title}» вместе со всеми этапами?</p>
      <div className="flex gap-4">
        <button type="button" autoFocus disabled={pending} className="min-h-11 underline"
          onClick={() => setConfirming(false)}>Отмена</button>
        <button type="submit" disabled={pending} className="min-h-11 font-semibold text-red-deep">
          {pending ? "Удаляем…" : "Удалить"}
        </button>
      </div>
      <p role="status" className="text-red-deep empty:hidden">{message}</p>
    </form>
  );
}
