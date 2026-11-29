import { FileText, Target } from "lucide-react";
import { Panel } from "./panel";

export function BriefPanel({ brief, goal }: { brief: string; goal: string }) {
  return (
    <Panel icon={FileText} title="Бриф">
      <div className="flex h-full flex-col justify-between gap-5">
        <p className="text-[13px] leading-relaxed text-[#c5cbd8]">{brief}</p>
        <div className="flex items-start gap-3 rounded-lg border border-red/25 bg-red/[.07] p-3">
          <Target size={18} className="mt-0.5 shrink-0 text-red" />
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-red">Цель</div>
            <div className="text-[13px]">{goal}</div>
          </div>
        </div>
      </div>
    </Panel>
  );
}
