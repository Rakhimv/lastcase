"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { approveCaseAction, returnCaseAction } from "@/app/(site)/admin/actions";

export function ReviewActions({ caseId, version, published }: { caseId: string; version: string; published: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [returning, setReturning] = useState(false);
  const [note, setNote] = useState("");
  const [problem, setProblem] = useState("");

  const send = (work: () => Promise<string>) =>
    start(async () => {
      const error = await work().catch(() => "Нет связи с сервером.");
      setProblem(error);
      if (!error) router.push(published ? "/admin?status=published" : "/admin");
    });

  return (
    <div className="mt-5 grid gap-3">
      {returning ? (
        <form
          className="panel grid max-w-2xl gap-3 p-4"
          onSubmit={(event) => {
            event.preventDefault();
            send(() => returnCaseAction(caseId, note));
          }}
        >
          <label className="grid gap-2 font-semibold">
            Что исправить? Это увидит автор
            <textarea className="field min-h-28 font-normal" value={note} maxLength={2000} autoFocus onChange={(event) => setNote(event.target.value)} />
          </label>
          <div className="flex flex-wrap gap-2">
            <button className="btn min-h-11" disabled={pending}>{published ? "Снять с публикации" : "Вернуть автору"}</button>
            <button type="button" className="btn-ghost" onClick={() => setReturning(false)}>Отмена</button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          {published ? (
            <Link href={`/case/${caseId}`} className="btn min-h-11">Открыть как игрок</Link>
          ) : (
            <button type="button" className="btn min-h-11" disabled={pending} onClick={() => send(() => approveCaseAction(caseId, version))}>
              {pending ? "Публикуем…" : "Опубликовать"}
            </button>
          )}
          <button type="button" className="btn-ghost min-h-11" disabled={pending} onClick={() => setReturning(true)}>
            {published ? "Снять с публикации" : "Вернуть автору"}
          </button>
        </div>
      )}
      {problem && <p role="alert" className="font-semibold text-[#ff6a5f]">{problem}</p>}
    </div>
  );
}
