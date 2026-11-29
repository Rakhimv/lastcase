import { Pushpin, Scribble, Stamp, Tape } from "@/components/decor";

export function CaseHeader({ caseNumber, title, lead }: { caseNumber: string; title: string; lead: string }) {
  return (
    <div className="relative min-w-0 flex-1">
      <Tape className="-left-3 -top-2 z-10 -rotate-[22deg]" />
      <Pushpin className="left-[18px] top-[2px] z-20 h-11 w-9" />
      <div className="paper torn flex min-h-[118px] items-stretch rounded-none">
        <div className="flex shrink-0 flex-col justify-center pl-16 pr-7">
          <div className="font-display text-xl font-extrabold leading-none">Дело №{caseNumber}</div>
          <h1 className="mt-1 font-display text-[54px] font-black leading-[1.02] tracking-tight">{title}</h1>
          <Scribble className="-mt-1 h-3.5 w-[85%]" />
        </div>
        <div className="my-4 border-l-2 border-dashed border-paper-line" />
        <p className="flex max-w-[440px] items-center py-4 pl-6 pr-6 text-[15px] leading-snug">{lead}</p>
      </div>
      <Stamp className="absolute bottom-5 right-8 -rotate-12 opacity-90">Секретно</Stamp>
    </div>
  );
}
