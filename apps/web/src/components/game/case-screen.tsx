import type { Evidence, PublicCase } from "@lastcase/shared";
import { AccuseButton } from "./accuse-button";
import { BriefPanel } from "./brief-panel";
import { CaseHero } from "./case-hero";
import { EvidencePanel } from "./evidence-panel";
import { HintsCard } from "./hints-card";
import { ProgressPanel } from "./progress-panel";
import { SchemaPanel } from "./schema-panel";
import { Sidebar } from "./sidebar";
import { SqlPanel } from "./sql-panel";
import { Topbar } from "./topbar";

export function CaseScreen({
  data,
  found,
  score,
}: {
  data: PublicCase;
  found: Evidence[];
  score: number;
}) {
  const lead = data.brief.split(". ").slice(0, 2).join(". ") + ".";

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="min-w-0 flex-1 p-5">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-4">
          <Topbar score={score} />
          <CaseHero caseNumber={data.caseNumber} title={data.title} lead={lead} />

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1.15fr)]">
            <BriefPanel brief={data.brief} goal={data.goal} />
            <SqlPanel schema={data.schema} />
            <EvidencePanel stages={data.stages} found={found} />
          </div>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1.4fr)_minmax(0,1.15fr)]">
            <SchemaPanel schema={data.schema} />
            <ProgressPanel stages={data.stages} solved={found.length} />
            <div className="flex flex-col justify-between gap-4">
              <HintsCard total={data.stages[found.length]?.hintCount ?? 0} />
              <AccuseButton />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
