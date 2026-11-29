"use client";

import { useState } from "react";
import { ChevronRight, Search, X } from "lucide-react";

export function AccuseButton() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [sent, setSent] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="group flex h-16 w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-b from-red to-red-deep text-[15px] font-semibold shadow-[0_8px_30px_-8px_rgba(214,58,58,.6)] transition hover:brightness-110"
      >
        <Search size={20} />
        Назвать виновного
        <ChevronRight size={18} className="transition group-hover:translate-x-1" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            className="animate-reveal w-full max-w-md rounded-xl border border-border bg-panel p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Кто это сделал?</h3>
              <button onClick={() => setOpen(false)} className="text-muted hover:text-text" aria-label="Закрыть">
                <X size={18} />
              </button>
            </div>
            <p className="mt-1 text-[13px] text-muted">
              У тебя 3 попытки. Каждая ошибка — минус очки.
            </p>
            <form
              className="mt-5 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                setSent(true); // TODO: POST /answer
              }}
            >
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Имя подозреваемого"
                className="flex-1 rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-red"
              />
              <button className="rounded-lg bg-red px-4 text-sm font-medium hover:brightness-110">
                Обвинить
              </button>
            </form>
            {sent && (
              <p className="animate-reveal mt-3 text-xs text-amber">
                Проверка ответов появится вместе с API — пока это макет.
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
