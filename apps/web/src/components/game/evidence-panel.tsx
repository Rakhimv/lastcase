import { FileSearch, Lock, Search } from "lucide-react";
import type { Evidence, PublicCaseStage } from "@lastcase/shared";
import { Panel } from "./panel";

export function EvidencePanel({
  stages,
  found,
}: {
  stages: PublicCaseStage[];
  /** Улики решённых этапов, по порядку */
  found: Evidence[];
}) {
  return (
    <Panel
      icon={Search}
      iconClass="text-amber"
      title={
        <>
          Найденные улики{" "}
          <span className="font-mono text-muted">
            ({found.length}/{stages.length})
          </span>
        </>
      }
    >
      <ul className="flex flex-col gap-2">
        {stages.map((s, i) => {
          const e = found[i];
          if (e) {
            const latest = i === found.length - 1;
            return (
              <li
                key={s.id}
                className={`animate-reveal flex gap-3 rounded-lg border p-3 ${
                  latest ? "border-amber/70 bg-amber/[.06]" : "border-border bg-panel-2"
                }`}
              >
                <span className="texture-paper grid h-11 w-11 shrink-0 place-items-center rounded text-[#3b3328]">
                  <FileSearch size={20} />
                </span>
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold">{e.title}</div>
                  <div className="text-xs leading-snug text-muted">{e.description}</div>
                </div>
              </li>
            );
          }
          return (
            <li key={s.id} className="flex items-center gap-3 px-3 py-2 text-[13px] text-muted">
              <Lock size={14} className="shrink-0" />
              <span>
                Улика {i + 1} <span className="text-[#5d6678]">· {s.title}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
