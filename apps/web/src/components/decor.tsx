import type { CSSProperties } from "react";

/** Красная канцелярская кнопка */
export function Pushpin({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 40 48" className={`pointer-events-none absolute drop-shadow-[2px_4px_3px_rgba(0,0,0,.5)] ${className}`} style={style} aria-hidden>
      <defs>
        <radialGradient id="pin-head" cx="0.35" cy="0.3" r="0.75">
          <stop offset="0" stopColor="#ff8a80" />
          <stop offset="0.45" stopColor="#e53935" />
          <stop offset="1" stopColor="#8e0f0f" />
        </radialGradient>
      </defs>
      <path d="M20 28 L17 46 L20 47 L23 46 Z" fill="#9e9e9e" />
      <ellipse cx="20" cy="27" rx="9" ry="3.5" fill="#a3161b" />
      <path d="M13 16 Q20 30 27 16 Z" fill="#c62828" />
      <circle cx="20" cy="13" r="11" fill="url(#pin-head)" />
      <ellipse cx="16" cy="9" rx="3.5" ry="2.2" fill="white" opacity="0.55" />
    </svg>
  );
}

/** Полоска скотча */
export function Tape({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute block h-7 w-24 bg-[#e9dcb8]/80 shadow-[0_1px_3px_rgba(0,0,0,.25)] [clip-path:polygon(3%_8%,97%_0,100%_88%,95%_100%,4%_94%,0_15%)] ${className}`}
      style={style}
    />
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
