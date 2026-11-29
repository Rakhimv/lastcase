import { Check, Flag } from "lucide-react";
import type { PublicCaseStage } from "@lastcase/shared";
import { Panel } from "./panel";

export function ProgressPanel({ stages, solved }: { stages: PublicCaseStage[]; solved: number }) {
  return (
    <Panel icon={Flag} title="Прогресс дела">
      <ol className="flex h-full items-center">
        {stages.map((s, i) => {
          const done = i < solved;
          const current = i === solved;
          return (
            <li key={s.id} className="relative flex flex-1 flex-col items-center text-center">
              {i > 0 && (
                <span
                  className={`absolute right-1/2 top-3.5 h-0.5 w-full ${
                    done || current ? "bg-green/60" : "bg-border"
                  }`}
                />
              )}
              <span
                className={`relative z-10 grid h-7 w-7 place-items-center rounded-full text-xs font-semibold ${
                  done
                    ? "bg-green text-black"
                    : current
                      ? "bg-blue text-white ring-4 ring-blue/25"
                      : "border border-border bg-panel-2 text-muted"
                }`}
              >
                {done ? <Check size={14} strokeWidth={3} /> : i + 1}
              </span>
              <span
                className={`mt-2 px-1 text-[11px] leading-tight ${
                  done ? "text-green" : current ? "text-text" : "text-muted"
                }`}
              >
                {s.title}
              </span>
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}
