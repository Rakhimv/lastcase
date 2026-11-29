import { Pushpin, Scribble, Stamp, Tape } from "@/components/decor";

export function CaseHeader({ caseNumber, title, tagline }: { caseNumber: string; title: string; tagline: string }) {
  return (
    <div className="relative min-w-0 flex-1">
      <Tape className="-left-6 -top-1 z-10 w-32 -rotate-[28deg]" />
      <Pushpin className="-top-3 left-6 z-20 w-14 drop-shadow-[2px_6px_4px_rgba(0,0,0,.35)]" />
      <div className="paper torn flex min-h-[118px] items-stretch rounded-none">
        <div className="flex shrink-0 flex-col justify-center pl-[76px] pr-7">
          <div className="text-[13px] font-bold uppercase tracking-[0.18em] text-red">Дело №{caseNumber}</div>
          <h1 className="mt-1 font-display text-[36px] font-black leading-[1.02] tracking-tight">{title}</h1>
          <Scribble className="mt-0.5 h-3.5 w-[80%]" />
        </div>
        <div className="my-4 border-l-2 border-dashed border-paper-line" />
        <p className="flex min-w-0 flex-1 items-center py-4 pl-6 pr-4 font-hand text-[20px] leading-[1.3] text-ink/90">
          {tagline}
        </p>
        <div className="hidden w-40 shrink-0 items-center justify-center pr-4 min-[1800px]:flex">
          <Stamp className="-rotate-12 opacity-90">Секретно</Stamp>
        </div>
      </div>
    </div>
  );
}
