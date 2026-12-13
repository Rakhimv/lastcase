"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useState } from "react";
import { PencilSimple, Play, Plus } from "@phosphor-icons/react";
import { createCaseAction, deleteCaseAction } from "@/app/author/cases/actions";
import type { CaseSummary } from "@/lib/case-drafts";
import { DeleteButton } from "./fields";

const STATUS = {
  draft: { label: "Черновик", className: "bg-black/75 text-[#f4ead8]" },
  review: { label: "На проверке", className: "bg-gold text-black" },
  published: { label: "Опубликовано", className: "bg-green text-white" },
};

export function CaseList({ cases }: { cases: CaseSummary[] }) {
  const [message, create, creating] = useActionState(createCaseAction, "");
  const [problem, setProblem] = useState("");

  const remove = async (id: string) => {
    const result = await deleteCaseAction(id).catch(() => null);
    setProblem(result?.ok ? "" : (result?.error ?? "Нет связи с сервером"));
  };

  return (
    <>
      <form action={create} className="panel mt-7 flex flex-wrap items-end gap-3 p-4 sm:p-5">
        <label className="grid min-w-[220px] flex-1 gap-1.5">
          <span className="text-[13px] font-semibold">Новое дело</span>
          <input name="title" required maxLength={200} placeholder="Название, например «Ночная смена»" className="field" />
        </label>
        <button className="btn min-h-11" disabled={creating}><Plus size={16} weight="bold" /> {creating ? "Создаём…" : "Создать"}</button>
        {message && <p role="alert" className="w-full text-[13px] text-red">{message}</p>}
      </form>

      {problem && <p role="alert" className="mt-4 text-sm text-red">{problem}</p>}
      {cases.length ? (
        <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cases.map((item) => {
            const published = item.status === "published";
            const draft = item.status === "draft";
            return (
              <li key={item.id} className="panel flex flex-col overflow-hidden">
                <Link href={`/author/cases/${item.id}`} tabIndex={-1} aria-hidden className="relative block aspect-[16/8] bg-black/35">
                  {item.hasCover ? (
                    <Image src={`/author/cases/${item.id}/cover?v=${encodeURIComponent(item.version)}`} alt="" fill unoptimized sizes="380px" className="object-cover" />
                  ) : (
                    <Image src="/assets/logo-mark.webp" alt="" width={64} height={64} className="absolute inset-0 m-auto h-14 w-auto opacity-30 grayscale" />
                  )}
                  <span className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[12px] font-semibold ${STATUS[item.status].className}`}>
                    {STATUS[item.status].label}
                  </span>
                </Link>
                <div className="flex flex-1 flex-col p-4">
                  <h2 className="break-words text-[17px] font-bold leading-tight">{item.title}</h2>
                  <p className="mt-1.5 line-clamp-2 text-[13.5px] text-ink-soft">{item.brief || "Фабула ещё не написана"}</p>
                  <p className="mt-2 text-[12.5px] text-ink-soft">Этапов: {item.stages}</p>
                  {draft && item.reviewNote && <p className="mt-2 text-[13px] text-gold">Админ вернул дело. Причина — внутри</p>}
                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                    <Link href={`/author/cases/${item.id}`} className="btn"><PencilSimple size={15} weight="bold" /> {draft ? "Продолжить" : "Управлять"}</Link>
                    {published && <Link href={`/case/${item.id}`} className="btn-ghost"><Play size={14} weight="fill" /> Играть</Link>}
                    {draft && (
                      <DeleteButton label="Удалить" question="Удалить навсегда?" onDelete={() => remove(item.id)} />
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-8 text-center text-[#f4ead8]/60">Дел пока нет. Придумайте название, и откроется студия.</p>
      )}
    </>
  );
}
