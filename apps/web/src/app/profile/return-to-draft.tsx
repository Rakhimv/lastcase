"use client";

import { useActionState } from "react";
import { returnToDraft } from "../author/cases/publication-actions";

export function ReturnToDraft({ id, title }: { id: string; title: string }) {
  const [message, action, pending] = useActionState(returnToDraft.bind(null, id), "");
  return (
    <form action={action} onSubmit={event => {
      if (!window.confirm(`Вернуть «${title}» на доработку? Дело будет скрыто от игроков до повторной публикации.`)) {
        event.preventDefault();
      }
    }}>
      <button disabled={pending} className="min-h-11 text-sm underline underline-offset-4 hover:text-red-deep">
        {pending ? "Возвращаем…" : "Вернуть на доработку"}
      </button>
      <p role="status" className="text-sm text-red-deep empty:hidden">{message}</p>
    </form>
  );
}
