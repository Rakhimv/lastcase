"use client";

import { useState } from "react";
import Image from "next/image";
import {
  CaretRight,
  ChatCircleText,
  ClipboardText,
  CurrencyRub,
  DoorOpen,
  IdentificationBadge,
  Lock,
  PuzzlePiece,
  type Icon,
} from "@phosphor-icons/react";
import type { Evidence, PublicCaseStage } from "@lastcase/shared";
import { Modal } from "@/components/ui";
import { PaperCard } from "./paper-card";

const ICONS: Icon[] = [IdentificationBadge, DoorOpen, ChatCircleText, CurrencyRub, ClipboardText];

function Thumb({ e, i, size }: { e: Evidence; i: number; size: number }) {
  const Ico = ICONS[i % ICONS.length];
  return e.image ? (
    <span className="relative shrink-0 overflow-hidden rounded bg-black/20 shadow-inner" style={{ width: size, height: size }}>
      <Image src={e.image} alt="" fill sizes={`${size}px`} className="object-cover" />
    </span>
  ) : (
    <span className="grid shrink-0 place-items-center rounded bg-[#2b2017] text-[#f0e2c6]" style={{ width: size, height: size }}>
      <Ico size={size * 0.48} weight="duotone" />
    </span>
  );
}

export function EvidenceCard({ stages, found }: { stages: PublicCaseStage[]; found: Evidence[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const opened = open !== null ? found[open] : null;

  return (
    <PaperCard
      icon={<PuzzlePiece size={26} weight="fill" className="text-red" />}
      title={
        <>
          Улики <span className="tabular-nums">({found.filter(Boolean).length} / {stages.length})</span>
        </>
      }
      bodyClass="px-3 pb-3"
    >
      <ul className="flex flex-col gap-2">
        {stages.map((s, i) => {
          const e = found[i];
          if (e) {
            const latest = i === found.length - 1;
            return (
              <li key={s.id} className={latest ? "animate-pop" : ""}>
                <button
                  onClick={() => setOpen(i)}
                  className={`group flex w-full items-center gap-3 rounded-md p-2 text-left transition ${
                    latest
                      ? "border-2 border-red bg-[#fffaf1] shadow-[0_4px_12px_rgba(224,49,43,.18)]"
                      : "border border-paper-line bg-white/45 hover:bg-white/70"
                  }`}
                >
                  <Thumb e={e} i={i} size={latest ? 72 : 44} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-[14px] font-extrabold leading-tight">{e.title}</span>
                    <span className={`mt-0.5 block text-[12px] leading-snug text-ink-soft ${latest ? "" : "line-clamp-1"}`}>
                      {e.description}
                    </span>
                  </span>
                  <CaretRight size={18} weight="bold" className="shrink-0 transition group-hover:translate-x-0.5" />
                </button>
              </li>
            );
          }
          return (
            <li key={s.id} className="flex items-center gap-3 rounded-md bg-[#8a6c45]/[.12] px-3 py-2.5 text-[13.5px]">
              <Lock size={22} weight="fill" className="shrink-0 text-[#3d3026]" />
              <span className="text-ink/80">{s.title}</span>
            </li>
          );
        })}
      </ul>

      <Modal open={!!opened} onClose={() => setOpen(null)} title={opened?.title}>
        {opened && open !== null && (
          <div className="flex gap-4">
            <Thumb e={opened} i={open} size={120} />
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-red">Улика №{open + 1}</div>
              <p className="mt-1 text-[15px] leading-relaxed">{opened.description}</p>
            </div>
          </div>
        )}
      </Modal>
    </PaperCard>
  );
}
