"use client";

import { useState } from "react";
import { ArrowsOut, Lightbulb, Plus, PushPinSimple, X } from "@phosphor-icons/react";
import { PaperCard } from "./paper-card";

export type Hypothesis = { id: number; title: string; text: string };

export function tiltOf(id: number | string, max = 3) {
  const s = String(id);
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return ((Math.abs(h) % (max * 20)) / 10 - max).toFixed(1);
}

/** Форма новой гипотезы — как записка на линованной бумаге */
export function HypothesisForm({ onSave, onCancel }: { onSave: (h: Omit<Hypothesis, "id">) => void; onCancel: () => void }) {
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim()) return;
        onSave({ title: title.trim(), text: text.trim() });
      }}
      className="animate-pop relative rounded-[2px] bg-[#f3dc8a] px-3 pb-2.5 pt-2 shadow-[3px_6px_12px_rgba(0,0,0,.25)] [background-image:repeating-linear-gradient(transparent,transparent_23px,rgba(120,80,30,.22)_24px)]"
    >
      <input
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Подозреваю…"
        className="w-full bg-transparent font-hand text-[22px] font-bold leading-6 text-ink outline-none placeholder:text-ink/40"
      />
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="почему?"
        rows={2}
        className="w-full resize-none bg-transparent font-hand text-[19px] leading-6 text-ink/85 outline-none placeholder:text-ink/35"
      />
      <div className="mt-1 flex justify-end gap-3 text-[12.5px]">
        <button type="button" onClick={onCancel} className="font-medium text-ink/60 hover:text-ink">
          Отмена
        </button>
        <button disabled={!title.trim()} className="btn-red rounded px-3 py-1 font-bold disabled:opacity-50">
          Приколоть
        </button>
      </div>
    </form>
  );
}

export function HypothesesCard({
  items,
  onAdd,
  onRemove,
  onOpenBoard,
}: {
  items: Hypothesis[];
  onAdd: (h: Omit<Hypothesis, "id">) => void;
  onRemove: (id: number) => void;
  onOpenBoard: () => void;
}) {
  const [adding, setAdding] = useState(false);

  return (
    <PaperCard
      icon={<Lightbulb size={24} weight="fill" className="text-gold drop-shadow-[0_0_6px_rgba(240,180,41,.7)]" />}
      title="Мои гипотезы"
      className="min-h-[170px] flex-1"
      bodyClass="px-3 pb-3 overflow-auto paper-scroll"
      action={
        <div className="flex gap-1.5">
          <button
            onClick={() => setAdding((a) => !a)}
            className="grid h-8 w-8 place-items-center rounded-md border border-paper-line bg-white/45 hover:bg-white/75"
            title="Добавить гипотезу"
            aria-label="Добавить гипотезу"
          >
            <Plus size={15} weight="bold" />
          </button>
          <button
            onClick={onOpenBoard}
            className="grid h-8 w-8 place-items-center rounded-md bg-[#2b2017] text-[#f4ead8] hover:bg-black"
            title="Доска расследования"
            aria-label="Доска расследования"
          >
            <ArrowsOut size={15} weight="bold" />
          </button>
        </div>
      }
    >
      {adding && (
        <div className="mb-3">
          <HypothesisForm
            onSave={(h) => {
              onAdd(h);
              setAdding(false);
            }}
            onCancel={() => setAdding(false)}
          />
        </div>
      )}

      {items.length === 0 && !adding && (
        <button
          onClick={() => setAdding(true)}
          className="w-full rounded-md border-2 border-dashed border-paper-line px-3 py-4 text-center text-[13px] text-ink-soft transition hover:border-red/40 hover:text-ink"
        >
          Записывай версии, чтобы не потерять мысль.
          <span className="mt-0.5 block font-semibold text-red">+ первая гипотеза</span>
        </button>
      )}

      <ul className="space-y-2.5">
        {items.map((h) => (
          <li
            key={h.id}
            className="animate-reveal group relative rounded-[2px] bg-[#f3dc8a] px-3 pb-2 pt-1.5 shadow-[2px_4px_8px_rgba(0,0,0,.22)]"
            style={{ rotate: `${tiltOf(h.id, 1.5)}deg` }}
          >
            <div className="pr-5 font-hand text-[20px] font-bold leading-6">{h.title}</div>
            {h.text && <div className="font-hand text-[17px] leading-5 text-ink/75">{h.text}</div>}
            <button
              onClick={() => onRemove(h.id)}
              className="absolute right-1.5 top-1.5 rounded p-0.5 text-ink/40 opacity-0 transition hover:bg-black/5 hover:text-red group-hover:opacity-100"
              aria-label="Удалить"
            >
              <X size={14} weight="bold" />
            </button>
          </li>
        ))}
      </ul>

      <button
        onClick={onOpenBoard}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-md bg-[#2b2017] px-3 py-2 text-[12.5px] font-semibold text-[#f4ead8] shadow transition hover:bg-black"
      >
        <PushPinSimple size={15} weight="fill" className="text-red" /> Открыть доску расследования
      </button>
    </PaperCard>
  );
}
