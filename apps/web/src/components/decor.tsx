import type { CSSProperties } from "react";

/** Красная канцелярская кнопка (фото с тенью). Остриё — в левом нижнем углу картинки */
export function Pushpin({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/assets/pin.webp" alt="" aria-hidden draggable={false} className={`pointer-events-none absolute select-none ${className}`} style={style} />
  );
}

/** Полоска бумажного скотча (фото) */
export function Tape({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/assets/tape.webp"
      alt=""
      aria-hidden
      draggable={false}
      className={`pointer-events-none absolute w-28 select-none opacity-90 drop-shadow-[0_2px_2px_rgba(0,0,0,.25)] ${className}`}
      style={style}
    />
  );
}

/** Пылинки, медленно плывущие в свете лампы */
const MOTES = Array.from({ length: 22 }, (_, i) => ({
  left: (i * 37) % 100,
  top: 20 + ((i * 53) % 75),
  size: 1.5 + (i % 3),
  delay: -((i * 1.7) % 14),
  dur: 12 + (i % 5) * 3,
}));

export function DustMotes({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {MOTES.map((m, i) => (
        <span
          key={i}
          className="animate-mote absolute rounded-full bg-[#ffd9a0]"
          style={{
            left: `${m.left}%`,
            top: `${m.top}%`,
            width: m.size,
            height: m.size,
            animationDelay: `${m.delay}s`,
            animationDuration: `${m.dur}s`,
            boxShadow: "0 0 6px 1px rgba(255,200,130,.6)",
          }}
        />
      ))}
    </div>
  );
}

/** Скрепка */
export function Paperclip({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 24 64" className={`pointer-events-none absolute drop-shadow-[1px_2px_1px_rgba(0,0,0,.4)] ${className}`} style={style} aria-hidden>
      <path
        d="M8 20 V48 a5 5 0 0 0 10 0 V12 a8 8 0 0 0 -16 0 V50 a10 10 0 0 0 20 0 V22"
        fill="none"
        stroke="#b9bec6"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Красный росчерк маркером под заголовком */
export function Scribble({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 18" preserveAspectRatio="none" className={`pointer-events-none ${className}`} aria-hidden>
      <path
        d="M3 12 C 40 4, 90 3, 140 6 S 190 9, 197 5 M 20 15 C 70 10, 130 9, 185 11"
        fill="none"
        stroke="#e0312b"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Резиновый штамп */
export function Stamp({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`pointer-events-none select-none rounded-md border-[3px] border-red/70 px-3 py-1 font-display text-sm font-extrabold uppercase tracking-[0.25em] text-red/70 mix-blend-multiply ${className}`}
    >
      {children}
    </div>
  );
}
