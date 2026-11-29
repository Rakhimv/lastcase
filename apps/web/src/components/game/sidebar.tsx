"use client";

import Image from "next/image";
import Link from "next/link";
import { Database, Gear, Play, SignOut } from "@phosphor-icons/react";

export function Sidebar({ onOpenSchema, onOpenSettings }: { onOpenSchema: () => void; onOpenSettings: () => void }) {
  const item =
    "flex w-full items-center gap-3.5 rounded-lg px-4 py-3 text-[15px] font-medium text-[#f4ead8]/90 transition hover:bg-white/5 hover:text-white";

  return (
    <aside className="sticky top-0 hidden h-screen w-[200px] shrink-0 flex-col self-start xl:flex">
      <Link href="/cases" className="block px-5 pt-5" aria-label="LastCase — все дела">
        <Image src="/assets/logo.webp" alt="LastCase" width={600} height={421} priority className="h-auto w-full" />
      </Link>

      <nav className="mt-8 flex flex-col gap-1.5 px-3">
        <span className="btn-red flex items-center gap-3.5 rounded-lg px-4 py-3 text-[15px] font-bold">
          <Play size={20} weight="fill" />
          Дело
        </span>
        <button onClick={onOpenSchema} className={item}>
          <Database size={22} weight="fill" />
          База данных
        </button>
        <button onClick={onOpenSettings} className={item}>
          <Gear size={22} weight="fill" />
          Настройки
        </button>
        <Link href="/cases" className={item}>
          <SignOut size={22} weight="bold" />
          Выход
        </Link>
      </nav>

      {/* детектив + стикер */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[420px] overflow-hidden">
        <Image
          src="/assets/detective.webp"
          alt=""
          width={700}
          height={935}
          className="animate-flicker absolute -left-6 bottom-16 w-[230px] opacity-90 [mask-image:linear-gradient(to_bottom,black_70%,transparent)]"
        />
        <div className="paper absolute bottom-6 left-4 w-[150px] -rotate-[8deg] rounded-none px-3 pb-4 pt-5 font-hand text-[26px] font-bold leading-[0.95] text-ink shadow-[4px_8px_14px_rgba(0,0,0,.6)]">
          <span className="absolute -top-2 left-1/2 h-5 w-14 -translate-x-1/2 rotate-3 bg-[#e9dcb8]/80" />
          SQL
          <br />
          раскрывает
          <br />
          <span className="relative">
            правду...
            <svg viewBox="0 0 100 10" preserveAspectRatio="none" className="absolute -bottom-1 left-0 h-2 w-full" aria-hidden>
              <path d="M2 6 C 30 2, 60 9, 98 3" stroke="#e0312b" strokeWidth="3" fill="none" strokeLinecap="round" />
            </svg>
          </span>
        </div>
      </div>
    </aside>
  );
}
