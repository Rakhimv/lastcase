import { BarChart3, Database, FolderOpen, Settings } from "lucide-react";
import { Logo } from "@/components/logo";

const NAV = [
  { icon: FolderOpen, label: "Дело", active: true },
  { icon: BarChart3, label: "Прогресс" },
  { icon: Database, label: "База данных" },
  { icon: Settings, label: "Настройки" },
];

export function Sidebar() {
  return (
    <aside className="relative hidden w-56 shrink-0 flex-col overflow-hidden border-r border-border bg-panel lg:flex">
      <div className="px-5 py-5">
        <Logo />
      </div>
      <nav className="flex flex-col gap-1 px-3">
        {NAV.map(({ icon: Icon, label, active }) => (
          <button
            key={label}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
              active
                ? "bg-red/15 font-medium text-text shadow-[inset_3px_0_0_var(--red)]"
                : "text-muted hover:bg-panel-2 hover:text-text"
            }`}
          >
            <Icon size={17} className={active ? "text-red" : ""} />
            {label}
          </button>
        ))}
      </nav>
      <NoirCity />
    </aside>
  );
}

/** Ночной город с фонарём и силуэтом детектива */
function NoirCity() {
  return (
    <svg
      viewBox="0 0 224 300"
      className="pointer-events-none absolute bottom-0 left-0 w-full"
      aria-hidden
    >
      <defs>
        <radialGradient id="lamp" cx="0.72" cy="0.38" r="0.45">
          <stop offset="0" stopColor="#ffcf8a" stopOpacity="0.35" />
          <stop offset="1" stopColor="#ffcf8a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="fog" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#11151e" stopOpacity="1" />
          <stop offset="0.35" stopColor="#11151e" stopOpacity="0" />
          <stop offset="1" stopColor="#0a0d13" stopOpacity="0.9" />
        </linearGradient>
      </defs>
      {/* дальние дома */}
      <g fill="#1a2030">
        <rect x="0" y="120" width="34" height="180" />
        <rect x="30" y="90" width="26" height="210" />
        <rect x="40" y="70" width="6" height="22" />
        <rect x="56" y="140" width="40" height="160" />
        <rect x="96" y="105" width="30" height="195" />
        <polygon points="96,105 111,80 126,105" />
        <rect x="126" y="150" width="44" height="150" />
        <rect x="170" y="115" width="54" height="185" />
      </g>
      {/* окна */}
      <g fill="#e3b04b" opacity="0.55">
        <rect x="8" y="140" width="4" height="6" />
        <rect x="36" y="110" width="4" height="6" />
        <rect x="44" y="150" width="4" height="6" />
        <rect x="104" y="130" width="4" height="6" />
        <rect x="112" y="170" width="4" height="6" />
        <rect x="180" y="135" width="4" height="6" />
        <rect x="200" y="160" width="4" height="6" />
        <rect x="140" y="175" width="4" height="6" />
      </g>
      <rect width="224" height="300" fill="url(#lamp)" className="animate-flicker" />
      {/* фонарь */}
      <g fill="#05070b">
        <rect x="160" y="128" width="3" height="172" />
        <path d="M152 124 h19 l-3 -8 h-13 z" />
      </g>
      <circle cx="161.5" cy="127" r="3" fill="#ffd99a" className="animate-flicker" />
      {/* детектив: шляпа + плащ */}
      <g fill="#05070b">
        <ellipse cx="88" cy="196" rx="19" ry="3.5" />
        <path d="M78 196 q0 -16 10 -16 q10 0 10 16 z" />
        <circle cx="88" cy="203" r="8" />
        <path d="M70 300 L74 228 Q76 212 88 210 Q100 212 102 228 L108 300 Z" />
        <path d="M80 214 L88 236 L96 214 Z" fill="#141a26" />
      </g>
      <rect width="224" height="300" fill="url(#fog)" />
    </svg>
  );
}
