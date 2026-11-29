"use client";

import { useState } from "react";
import { ArrowRight, Check, CircleNotch, FlagCheckered, SealCheck } from "@phosphor-icons/react";
import type { PublicCaseStage } from "@lastcase/shared";
import { PaperCard } from "./paper-card";

export function ProgressCard({
  stages,
  solved,
  onAnswer,
  onAccuse,
}: {
  stages: PublicCaseStage[];
  solved: number;
  /** true — верно */
  onAnswer: (stageId: number, answer: string) => Promise<boolean>;
  onAccuse: () => void;
}) {
  const n = stages.length;
  const current = stages[solved];
  const isFinal = solved === n - 1;
  const done = solved >= n;

  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!current || !value.trim() || busy) return;
    setBusy(true);
    const ok = await onAnswer(current.id, value);
    setBusy(false);
    if (ok) setValue("");
    else setShake((s) => s + 1);
  }

  return (
    <PaperCard icon={<FlagCheckered size={26} weight="fill" />} title="Прогресс расследования" className="shrink-0">
      {/* степпер */}
      <ol className="flex items-start px-2">
        {stages.map((s, i) => {
          const isDone = i < solved;
          const isCur = i === solved;
          return (
            <li key={s.id} className="relative flex flex-1 flex-col items-center text-center">
              {i > 0 && (
                <span
                  className={`absolute right-1/2 top-[15px] h-[3px] w-full ${
                    i <= solved ? "bg-red" : "border-t-[3px] border-dotted border-[#c2b498] bg-transparent"
                  }`}
                />
              )}
              <span
                className={`relative z-10 grid h-8 w-8 place-items-center rounded-full font-display text-sm font-extrabold transition-all duration-500 ${
                  isDone
                    ? "bg-red text-white shadow-[0_2px_6px_rgba(224,49,43,.5)]"
                    : isCur
                      ? "bg-[#fbf6ec] text-red ring-[3px] ring-red"
                      : "bg-[#d9ccb4] text-ink"
                }`}
              >
                {isDone ? <Check size={16} weight="bold" /> : i + 1}
              </span>
              <span className={`mt-1.5 px-1 text-[12.5px] leading-tight ${isCur ? "font-bold" : ""}`}>{s.title}</span>
            </li>
          );
        })}
      </ol>

      {/* текущий вопрос */}
      <div className="mt-3 border-t border-paper-line pt-3">
        {done ? (
          <div className="flex items-center gap-2 font-display font-extrabold text-green">
            <SealCheck size={22} weight="fill" /> Дело раскрыто. Отличная работа, детектив.
          </div>
        ) : isFinal ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-[14px]">
              <span className="font-bold">Финал.</span> Улики собраны — пора назвать убийцу.
            </div>
            <button onClick={onAccuse} className="btn-red flex items-center gap-1.5 rounded-md px-3.5 py-2 text-[13px] font-bold">
              Назвать убийцу <ArrowRight size={14} weight="bold" />
            </button>
          </div>
        ) : (
          current && (
            <form onSubmit={submit} className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <div className="min-w-0 flex-1 basis-64 text-[14px]">
                <span className="mr-1.5 rounded bg-red px-1.5 py-px text-[11px] font-bold text-white">Этап {solved + 1}</span>
                {current.question}
              </div>
              <div key={shake} className={`flex gap-2 ${shake ? "animate-shake" : ""}`}>
                <input
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder="Ваш ответ"
                  className="w-48 rounded-md border border-paper-line bg-white/60 px-3 py-1.5 text-[14px] outline-none transition focus:border-red focus:bg-white/80"
                />
                <button
                  disabled={busy || !value.trim()}
                  className="flex items-center gap-1.5 rounded-md border-2 border-red px-3 py-1 text-[13px] font-bold text-red transition hover:bg-red hover:text-white disabled:opacity-50"
                >
                  {busy && <CircleNotch size={14} className="animate-spin" />}
                  Проверить
                </button>
              </div>
            </form>
          )
        )}
      </div>
    </PaperCard>
  );
}
