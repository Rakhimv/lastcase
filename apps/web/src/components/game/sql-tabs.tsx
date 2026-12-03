"use client";

import { Plus, TerminalWindow, X } from "@phosphor-icons/react";

export type SqlTabs = { active: number; list: { id: number; sql: string }[] };

const MAX_TABS = 5;
/** с этого числа вкладок неактивные показываем номером, чтобы всё помещалось без прокрутки */
const COMPACT_FROM = 3;

export function SqlTabBar({ tabs, onChange }: { tabs: SqlTabs; onChange: (t: SqlTabs) => void }) {
  function add() {
    const id = Math.max(...tabs.list.map((t) => t.id)) + 1;
    onChange({ active: id, list: [...tabs.list, { id, sql: "" }] });
  }

  function close(id: number) {
    const i = tabs.list.findIndex((t) => t.id === id);
    const list = tabs.list.filter((t) => t.id !== id);
    // закрыли активную — переходим на соседнюю
    const active = id === tabs.active ? list[Math.max(0, i - 1)].id : tabs.active;
    onChange({ active, list });
  }

  const compact = tabs.list.length >= COMPACT_FROM;

  return (
    <div className="flex min-w-0 items-end self-stretch overflow-hidden pt-1.5">
      {tabs.list.map((t, i) => {
        const on = t.id === tabs.active;
        const name = i === 0 ? "SQL-запрос" : `Запрос ${t.id}`;
        const short = compact && !on;
        return (
          <div key={t.id} className={`relative flex h-full min-w-0 items-center ${on ? "z-10 text-white" : "text-white/55 hover:text-white"}`}>
            <div className={`flex h-full min-w-0 items-center rounded-tl-lg ${on ? "bg-editor" : ""}`}>
              <button
                onClick={() => onChange({ ...tabs, active: t.id })}
                aria-pressed={on}
                aria-label={name}
                title={name}
                className="flex h-full min-w-0 items-center gap-2 whitespace-nowrap pl-3 pr-1 font-display text-[14px] font-bold"
              >
                {!compact && <TerminalWindow size={19} className="shrink-0" />}
                <span className="truncate">{short ? i + 1 : name}</span>
              </button>
              {tabs.list.length > 1 && on && (
                <button
                  onClick={() => close(t.id)}
                  className="shrink-0 rounded p-0.5 text-white/35 hover:bg-white/10 hover:text-white"
                  aria-label={`Закрыть: ${name}`}
                >
                  <X size={11} weight="bold" />
                </button>
              )}
            </div>
            {/* скошенный правый край, как на макете */}
            <svg viewBox="0 0 28 40" preserveAspectRatio="none" className={`h-full w-4 shrink-0 ${on ? "fill-editor" : "fill-transparent"}`} aria-hidden>
              <path d="M0 0 C 14 0, 13 40, 28 40 L 0 40 Z" />
            </svg>
          </div>
        );
      })}
      {tabs.list.length < MAX_TABS && (
        <button onClick={add} className="mb-2.5 shrink-0 rounded p-1.5 text-white/55 hover:bg-white/10 hover:text-white" title="Новая вкладка" aria-label="Новая вкладка">
          <Plus size={15} weight="bold" />
        </button>
      )}
    </div>
  );
}
