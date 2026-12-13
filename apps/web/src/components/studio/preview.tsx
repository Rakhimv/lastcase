"use client";

import Image from "next/image";
import { Lightbulb, LockKey } from "@phosphor-icons/react";
import type { SchemaTable } from "@lastcase/shared";
import { EVIDENCE_ICONS } from "@/components/game/evidence-icon";
import type { Draft, DraftStage } from "@/lib/draft-types";

const Empty = ({ children }: { children: string }) => <span className="italic opacity-50">{children}</span>;

/** Карточка дела: обложка, название, фабула */
export function CasePreview({ draft, coverUrl, hideBrief }: { draft: Draft; coverUrl: string | null; hideBrief?: boolean }) {
  return (
    <div className="paper overflow-hidden">
      <div className="relative aspect-[16/10] bg-[#2b2017]">
        {coverUrl ? (
          <Image src={coverUrl} alt="" fill unoptimized sizes="340px" className="object-cover" />
        ) : (
          <span className="absolute inset-0 grid place-items-center text-sm text-[#f0e2c6]/50">Без обложки</span>
        )}
      </div>
      <div className="p-4">
        <h3 className="break-words text-lg font-bold leading-tight">{draft.title || <Empty>Название</Empty>}</h3>
        {!hideBrief && <p className="mt-2 line-clamp-[9] whitespace-pre-line break-words text-[13.5px] leading-relaxed">{draft.brief || <Empty>Здесь будет фабула</Empty>}</p>}
      </div>
    </div>
  );
}

/** Вопрос и улика глазами игрока */
export function StagePreview({ stage }: { stage: DraftStage }) {
  const Icon = EVIDENCE_ICONS[stage.evidenceIcon ?? "report"];
  // пока ссылку набирают, она не годится для картинки
  const image = stage.evidenceImage && /^(https?:\/\/[^/\s]+\.[^/\s]+\/\S+|\/(?!\/)\S+)$/i.test(stage.evidenceImage) ? stage.evidenceImage : null;
  const hints = stage.hints.filter((h) => h.trim()).length;
  return (
    <div className="grid gap-3">
      <div className="paper p-4">
        <div className="text-[13px] font-bold text-red-deep">Вопрос {stage.position}</div>
        <p className="mt-1.5 whitespace-pre-line break-words text-[14.5px] leading-relaxed">{stage.question || <Empty>Здесь будет вопрос</Empty>}</p>
        <div className="mt-3 flex items-center gap-2 border-t border-paper-line pt-3 text-[12.5px] text-ink-soft">
          <Lightbulb size={16} weight="fill" /> Подсказок: {hints}
        </div>
      </div>
      <div className="flex items-center gap-2 px-1 text-[12.5px] text-ink-soft">
        <LockKey size={15} /> Откроется после верного ответа
      </div>
      <div className="paper flex gap-3 p-3">
        <span className="relative grid h-[72px] w-[72px] shrink-0 place-items-center overflow-hidden rounded bg-[#2b2017] text-[#f0e2c6]">
          {image ? <Image src={image} alt="" fill unoptimized sizes="72px" className="object-cover" /> : <Icon size={34} weight="duotone" />}
        </span>
        <div className="min-w-0 break-words">
          <div className="text-[14px] font-bold leading-tight">{stage.evidenceTitle || <Empty>Улика</Empty>}</div>
          <p className="mt-1 text-[12.5px] leading-snug">{stage.evidenceDescription || <Empty>Описание улики</Empty>}</p>
        </div>
      </div>
    </div>
  );
}

export function SchemaPreview({ schema }: { schema: SchemaTable[] }) {
  if (!schema.length) return <p className="text-[13px] text-ink-soft">Таблиц пока нет.</p>;
  return (
    <ul className="grid gap-2">
      {schema.map((table, i) => (
        <li key={i}>
          <details className="rounded-lg border border-paper-line bg-black/20 px-3 py-2" open={schema.length <= 4}>
            <summary className="font-mono text-[13px] font-bold">{table.name}</summary>
            <ul className="mt-1.5 grid gap-0.5 font-mono text-[12px] text-ink-soft">
              {table.columns.map((c, j) => (
                <li key={j} className="flex justify-between gap-3"><span className="text-ink/85">{c.name}</span>{c.type}</li>
              ))}
            </ul>
          </details>
        </li>
      ))}
    </ul>
  );
}
