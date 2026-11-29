"use client";

import { useState } from "react";
import { Lightbulb } from "lucide-react";

// TODO: подсказки приходят из API по одной, со штрафом к очкам
export function HintsCard({ total }: { total: number }) {
  const [used, setUsed] = useState(0);
  return (
    <div className="texture-grain flex items-center justify-between gap-3 rounded-xl border border-border bg-panel px-4 py-3">
      <div className="flex items-center gap-3">
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-amber/10 text-amber">
          <Lightbulb size={18} />
        </span>
        <div>
          <div className="text-[13px] font-semibold">Подсказки</div>
          <div className="font-mono text-xs text-muted">
            {used}/{total} · −50 очков
          </div>
        </div>
      </div>
      <button
        disabled={used >= total}
        onClick={() => setUsed((u) => u + 1)}
        className="rounded-lg border border-border px-3 py-1.5 text-xs text-muted transition hover:border-amber/60 hover:text-text disabled:opacity-40"
      >
        Взять
      </button>
    </div>
  );
}
