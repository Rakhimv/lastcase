"use client";

import { useState } from "react";
import type { PublicCaseStage } from "@lastcase/shared";
import { EvidenceBoard } from "./evidence-board";

// TODO: убрать, когда прогресс будет приходить из сессии игрока
export function EvidenceBoardDemo({ stages }: { stages: PublicCaseStage[] }) {
  const [solved, setSolved] = useState(0);
  return (
    <div className="space-y-3">
      <EvidenceBoard stages={stages} solved={solved} />
      <div className="flex gap-3 text-xs uppercase tracking-widest">
        <button
          onClick={() => setSolved((s) => Math.min(s + 1, stages.length))}
          className="border border-ink px-3 py-1.5 hover:bg-ink hover:text-paper"
        >
          Демо: решить этап
        </button>
        <button onClick={() => setSolved(0)} className="px-3 py-1.5 text-ink-soft hover:text-ink">
          Сброс
        </button>
      </div>
    </div>
  );
}
