"use client";

import { ArrowsIn, ArrowsOut, CircleNotch, Lightbulb, Play } from "@phosphor-icons/react";
import type { SchemaTable } from "@lastcase/shared";
import { Expandable } from "./expandable";
import { SqlEditor } from "./sql-editor";
import { SqlTabBar, type SqlTabs } from "./sql-tabs";

export function SqlCard({
  value,
  onChange,
  tabs,
  onTabsChange,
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
  tabs: SqlTabs;
  onTabsChange: (t: SqlTabs) => void;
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
    <Expandable expanded={expanded}>
    <section
      className={`flex flex-col overflow-hidden rounded-lg border border-white/[.07] bg-editor shadow-[0_14px_30px_-8px_rgba(0,0,0,.7)] ${
        expanded ? "flex-1" : "relative h-[240px]"
      }`}
    >
      <header className="flex h-[52px] shrink-0 items-center gap-3 bg-editor-head pl-0 pr-3">
        <SqlTabBar tabs={tabs} onChange={onTabsChange} />
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <button
            onClick={onRun}
            disabled={running}
            title="Выполнить (Ctrl+Enter)"
            className="btn"
          >
            {running ? <CircleNotch size={15} weight="bold" className="animate-spin" /> : <Play size={15} weight="fill" />}
            Выполнить
          </button>
          <button
            onClick={onHint}
            disabled={hintsLeft <= 0}
            title={hintsLeft > 0 ? `Осталось подсказок: ${hintsLeft} · −50 очков` : "Подсказок больше нет"}
            className="btn"
          >
            Подсказка
          </button>
          <button
            onClick={onToggleExpand}
            className="btn-icon"
            aria-label={expanded ? "Свернуть" : "Развернуть"}
          >
            {expanded ? <ArrowsIn size={20} /> : <ArrowsOut size={20} />}
          </button>
        </div>
      </header>

      <div className="min-h-0 flex-1">
        <SqlEditor key={tabs.active} value={value} onChange={onChange} onRun={onRun} schema={schema} fontSize={fontSize} />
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
    </Expandable>
  );
}
