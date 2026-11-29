"use client";

import { ArrowsIn, ArrowsOut, CircleNotch, Lightbulb, Play, TerminalWindow, Trophy } from "@phosphor-icons/react";
import type { SchemaTable } from "@lastcase/shared";
import { SqlEditor } from "./sql-editor";

export function SqlCard({
  value,
  onChange,
  onRun,
  running,
  schema,
  fontSize,
  onHint,
  hintsLeft,
  hint,
  expanded,
  onToggleExpand,
}: {
  value: string;
  onChange: (v: string) => void;
  onRun: () => void;
  running: boolean;
  schema: SchemaTable[];
  fontSize: number;
  onHint: () => void;
  hintsLeft: number;
  hint: { text: string; n: number; total: number } | null;
  expanded: boolean;
  onToggleExpand: () => void;
}) {
  return (
    <section
      className={`flex flex-col overflow-hidden rounded-lg border border-white/[.07] bg-editor shadow-[0_14px_30px_-8px_rgba(0,0,0,.7)] ${
        expanded ? "fixed inset-6 z-40" : "relative h-[230px]"
      }`}
    >
      <header className="flex items-center gap-3 border-b border-white/[.06] bg-editor-head px-4 py-2.5">
        <TerminalWindow size={24} className="text-white/85" />
        <h2 className="font-display text-[17px] font-bold text-white">SQL-запрос</h2>
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={onRun}
            disabled={running}
            title="Выполнить (Ctrl+Enter)"
            className="btn-red flex items-center gap-2 rounded-md px-4 py-2 text-[13.5px] font-bold disabled:opacity-70"
          >
            {running ? <CircleNotch size={15} weight="bold" className="animate-spin" /> : <Play size={15} weight="fill" />}
            Выполнить
          </button>
          <button
            onClick={onHint}
            disabled={hintsLeft <= 0}
            title={hintsLeft > 0 ? `Осталось подсказок: ${hintsLeft} · −50 очков` : "Подсказок больше нет"}
            className="flex items-center gap-2 rounded-md bg-[#3a3d44] px-4 py-2 text-[13.5px] font-semibold text-white transition hover:bg-[#464a52] disabled:opacity-40"
          >
            <Trophy size={16} weight="fill" className="text-gold" />
            Подсказка
          </button>
          <button
            onClick={onToggleExpand}
            className="grid h-9 w-9 place-items-center rounded-md text-white/70 transition hover:bg-white/10 hover:text-white"
            aria-label={expanded ? "Свернуть" : "Развернуть"}
          >
            {expanded ? <ArrowsIn size={20} /> : <ArrowsOut size={20} />}
          </button>
        </div>
      </header>

      <div className="min-h-0 flex-1">
        <SqlEditor value={value} onChange={onChange} onRun={onRun} schema={schema} fontSize={fontSize} />
      </div>

      {hint && (
        <div key={hint.n} className="animate-reveal flex items-start gap-2.5 border-t border-gold/25 bg-gold/10 px-4 py-2.5 text-[13px] text-[#f6e3b0]">
          <Lightbulb size={18} weight="fill" className="mt-px shrink-0 text-gold" />
          <span>
            <b className="text-gold">
              Подсказка {hint.n}/{hint.total}:
            </b>{" "}
            {hint.text}
          </span>
        </div>
      )}
    </section>
  );
}
