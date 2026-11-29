"use client";

import { useEffect, useState } from "react";
import { Clock, Settings, Trophy } from "lucide-react";

function useStopwatch() {
  const [sec, setSec] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(Math.floor(sec / 3600))}:${p(Math.floor(sec / 60) % 60)}:${p(sec % 60)}`;
}

export function Topbar({ score }: { score: number }) {
  const time = useStopwatch();
  return (
    <div className="flex items-center justify-end gap-3">
      <div className="flex items-center gap-2 rounded-lg border border-border bg-panel px-3 py-1.5 text-sm">
        <Trophy size={15} className="text-amber" />
        <span className="text-muted">Очки:</span>
        <span className="font-mono font-semibold">{score}</span>
      </div>
      <div className="flex items-center gap-2 rounded-lg border border-border bg-panel px-3 py-1.5 text-sm">
        <Clock size={15} className="text-muted" />
        <span className="font-mono tabular-nums">{time}</span>
      </div>
      <button className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-panel hover:text-text" aria-label="Настройки">
        <Settings size={17} />
      </button>
      <div className="grid h-9 w-9 place-items-center rounded-full bg-panel-2 text-xs font-semibold">
        ДЕ
      </div>
    </div>
  );
}
