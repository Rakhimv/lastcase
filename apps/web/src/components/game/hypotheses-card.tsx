"use client";

import { useState } from "react";
import { Lightbulb, Plus, Trash } from "@phosphor-icons/react";
import { PaperCard } from "./paper-card";

export type Hypothesis = { id: number; title: string; text: string };

export function HypothesesCard({
  items,
  onAdd,
  onRemove,
}: {
  items: Hypothesis[];
  onAdd: (h: Omit<Hypothesis, "id">) => void;
  onRemove: (id: number) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    onAdd({ title: title.trim(), text: text.trim() });
    setTitle("");
    setText("");
    setAdding(false);
  }

  return (
    <PaperCard
      icon={<Lightbulb size={24} weight="fill" className="text-gold drop-shadow-[0_0_6px_rgba(240,180,41,.6)]" />}
      title="Мои гипотезы"
      className="min-h-[150px] flex-1"
      bodyClass="px-3 pb-3 overflow-auto paper-scroll"
      action={
        <button
          onClick={() => setAdding((a) => !a)}
          className="flex items-center gap-1 rounded-md border border-paper-line bg-white/45 px-2.5 py-1 text-[12.5px] font-semibold hover:bg-white/75"
        >
          <Plus size={13} weight="bold" /> Добавить
        </button>
      }
    >
      {adding && (
        <form onSubmit={save} className="animate-reveal mb-2 space-y-1.5 rounded-md bg-white/50 p-2">
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Подозреваем: …"
            className="w-full rounded border border-paper-line bg-white/70 px-2 py-1 text-[13px] outline-none focus:border-red"
          />
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Почему?"
            rows={2}
            className="w-full resize-none rounded border border-paper-line bg-white/70 px-2 py-1 text-[12.5px] outline-none focus:border-red"
          />
          <div className="flex justify-end gap-2 text-[12px]">
            <button type="button" onClick={() => setAdding(false)} className="px-2 text-ink-soft hover:text-ink">
              Отмена
            </button>
            <button className="btn-red rounded px-3 py-1 font-bold">Сохранить</button>
          </div>
        </form>
      )}

      {items.length === 0 && !adding && (
        <p className="px-1 pt-1 text-[12.5px] text-ink-soft">Записывай версии, чтобы не потерять мысль.</p>
      )}

      <ul className="space-y-2">
        {items.map((h) => (
          <li key={h.id} className="animate-reveal group flex items-start gap-2 rounded-md border border-paper-line bg-white/45 px-3 py-2">
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-bold">{h.title}</div>
              {h.text && <div className="line-clamp-2 text-[12px] text-ink-soft">{h.text}</div>}
            </div>
            <button onClick={() => onRemove(h.id)} className="text-ink-soft opacity-60 transition hover:text-red group-hover:opacity-100" aria-label="Удалить">
              <Trash size={17} />
            </button>
          </li>
        ))}
      </ul>
    </PaperCard>
  );
}
