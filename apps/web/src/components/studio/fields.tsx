"use client";

import { useState, type ReactNode } from "react";
import { Trash } from "@phosphor-icons/react";

/** Блок студии: заголовок, короткое пояснение, содержимое */
export function Block({ title, note, action, children }: { title: string; note?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="panel p-4 sm:p-5">
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[16px] font-bold">{title}</h3>
          {note && <p className="mt-0.5 text-[13px] leading-snug text-ink-soft">{note}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

export function Field({ label, note, children }: { label: string; note?: ReactNode; children: ReactNode }) {
  return (
    <label className="grid gap-1.5">
      <span className="text-[13px] font-semibold text-ink">{label}</span>
      {children}
      {note && <span className="text-[12.5px] leading-snug text-ink-soft">{note}</span>}
    </label>
  );
}

/** Удаление в два нажатия: без системных окон, но и не случайно */
export function DeleteButton({ label, question, onDelete }: { label: string; question: string; onDelete: () => void }) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className="btn-ghost" title={label}>
        <Trash size={16} /> {label}
      </button>
    );
  }
  return (
    <span className="animate-fade inline-flex flex-wrap items-center gap-2 text-[13px]">
      {question}
      <button type="button" className="btn btn-sm" onClick={() => { setAsking(false); onDelete(); }}>Удалить</button>
      <button type="button" autoFocus className="btn-ghost" onClick={() => setAsking(false)}>Отмена</button>
    </span>
  );
}
