import { User } from "lucide-react";

const PHOTOS = [
  { x: 12, y: 18, r: -6, label: "Гость 1504" },
  { x: 34, y: 52, r: 4, label: "Горничная" },
  { x: 52, y: 12, r: -2, label: "???", unknown: true },
  { x: 72, y: 46, r: 5, label: "Охранник" },
  { x: 88, y: 14, r: -4, label: "Жертва" },
];

const STRINGS: [number, number][] = [
  [0, 2],
  [1, 2],
  [2, 3],
  [2, 4],
];

/** Шапка дела: пробковая доска, полароиды, красные нитки, свет лампы */
export function CaseHero({
  caseNumber,
  title,
  lead,
}: {
  caseNumber: string;
  title: string;
  lead: string;
}) {
  return (
    <section className="relative h-56 overflow-hidden rounded-xl border border-border">
      {/* доска */}
      <div className="texture-cork absolute inset-y-0 right-0 w-[68%]">
        <svg className="absolute inset-0 h-full w-full" aria-hidden>
          {STRINGS.map(([a, b]) => (
            <line
              key={`${a}-${b}`}
              x1={`${PHOTOS[a].x}%`}
              y1={`${PHOTOS[a].y}%`}
              x2={`${PHOTOS[b].x}%`}
              y2={`${PHOTOS[b].y}%`}
              stroke="#c4262b"
              strokeWidth="1.6"
              style={{ filter: "drop-shadow(0 1px 1px rgba(0,0,0,.6))" }}
            />
          ))}
        </svg>

        {PHOTOS.map((p) => (
          <figure
            key={p.label}
            className="texture-paper absolute w-[84px] -translate-x-1/2 p-1.5 pb-4 shadow-[3px_6px_10px_rgba(0,0,0,.5)]"
            style={{ left: `${p.x}%`, top: `${p.y}%`, rotate: `${p.r}deg` }}
          >
            <span className="absolute -top-1.5 left-1/2 z-10 h-3 w-3 -translate-x-1/2 rounded-full bg-[radial-gradient(circle_at_35%_35%,#ff6b6b,#a3161b)] shadow-[0_2px_2px_rgba(0,0,0,.5)]" />
            <div className="grid aspect-square place-items-center bg-gradient-to-b from-[#3a3f4a] to-[#1b1e25]">
              {p.unknown ? (
                <span className="text-3xl font-bold text-white/70">?</span>
              ) : (
                <User size={38} className="text-white/35" strokeWidth={1.5} />
              )}
            </div>
            <figcaption className="absolute inset-x-0 bottom-0.5 text-center font-mono text-[9px] text-[#3b3328]">
              {p.label}
            </figcaption>
          </figure>
        ))}

        {/* стикер и маркер улики */}
        <div className="absolute bottom-4 left-[20%] w-20 rotate-3 bg-[#f1d36b] p-2 font-mono text-[9px] leading-tight text-[#3a2f12] shadow-[2px_4px_6px_rgba(0,0,0,.4)]">
          22:00–23:30
          <br />
          камеры OFF
        </div>
        <div className="absolute bottom-3 right-[30%] grid h-8 w-7 place-items-center bg-amber font-bold text-black [clip-path:polygon(15%_0,85%_0,100%_100%,0_100%)]">
          1
        </div>
      </div>

      {/* свет лампы + затемнение к тексту */}
      <div className="animate-flicker pointer-events-none absolute -top-24 right-[38%] h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(255,200,130,.22),transparent_65%)]" />
      <div className="absolute inset-0 bg-gradient-to-r from-bg via-bg/95 via-40% to-transparent to-65%" />

      <div className="relative flex h-full max-w-[46%] flex-col justify-center gap-3 px-7">
        <span className="w-fit rounded bg-red-deep px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
          Дело №{caseNumber}
        </span>
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        <p className="line-clamp-3 text-sm leading-relaxed text-muted">{lead}</p>
      </div>
    </section>
  );
}
