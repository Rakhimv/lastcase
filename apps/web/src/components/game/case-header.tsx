import { CalendarBlank, Clock, MapPin } from "@phosphor-icons/react/dist/ssr";
import { Pushpin, Scribble, Stamp, Tape } from "@/components/decor";
import { Difficulty } from "@/components/difficulty";

export function CaseHeader({
  caseNumber,
  title,
  tagline,
  incident,
  difficulty,
  minutes,
}: {
  caseNumber: string;
  title: string;
  tagline: string;
  incident: { date: string; place: string };
  difficulty: number;
  minutes: number;
}) {
  const meta = "flex items-center gap-1.5 whitespace-nowrap";
  return (
    <div className="relative min-w-0 flex-1">
      <Tape className="-left-6 -top-1 z-10 w-32 -rotate-[28deg]" />
      <Pushpin className="-top-3 left-6 z-20 w-14 drop-shadow-[2px_6px_4px_rgba(0,0,0,.35)]" />
      <div className="paper torn flex min-h-[124px] items-stretch rounded-none">
        <div className="flex shrink-0 flex-col justify-center pl-[76px] pr-7">
          <div className="text-[13px] font-bold uppercase tracking-[0.18em] text-red">Дело №{caseNumber}</div>
          <h1 className="mt-1 font-display text-[36px] font-black leading-[1.02] tracking-tight">{title}</h1>
          <Scribble className="mt-0.5 h-3.5 w-[80%]" />
        </div>
        <div className="my-4 border-l-2 border-dashed border-paper-line" />
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-2.5 py-4 pl-6 pr-2">
          <p className="font-hand text-[21px] font-bold leading-[1.15] text-ink/90">{tagline}</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-ink-soft">
            <span className={meta}>
              <CalendarBlank size={14} weight="bold" /> {incident.date}
            </span>
            <span className={meta}>
              <MapPin size={14} weight="fill" className="text-red" /> {incident.place}
            </span>
            <span className={meta}>
              <Clock size={14} weight="bold" /> ~{minutes} мин
            </span>
            <Difficulty level={difficulty} />
          </div>
        </div>
        <div className="hidden w-40 shrink-0 items-center justify-center pr-4 min-[1800px]:flex">
          <Stamp className="-rotate-12 opacity-90">Секретно</Stamp>
        </div>
      </div>
    </div>
  );
}
