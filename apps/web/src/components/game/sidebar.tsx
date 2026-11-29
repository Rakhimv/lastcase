"use client";

import Image from "next/image";
import Link from "next/link";
import { Database, Gear, Play, SignOut } from "@phosphor-icons/react";
import { DustMotes, Tape } from "@/components/decor";

export function Sidebar({ onOpenSchema, onOpenSettings }: { onOpenSchema: () => void; onOpenSettings: () => void }) {
  const item =
    "flex w-full items-center gap-3.5 rounded-lg px-4 py-3 text-[15px] font-medium text-[#f4ead8]/90 transition hover:bg-white/5 hover:text-white";

  return (
    <aside className="sticky top-0 hidden h-screen w-[200px] shrink-0 flex-col self-start overflow-hidden xl:flex">
      {/* сцена: детектив, лампа, книги */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 top-[200px]">
        <Image
          src="/assets/sidebar-scene.webp"
          alt=""
          fill
          sizes="200px"
          className="object-cover object-[60%_100%] [mask-image:linear-gradient(to_bottom,transparent,black_22%,black)]"
        />
        {/* тёплое свечение лампы — дышит и иногда мигает */}
        <div className="animate-glow absolute right-[-30px] top-[38%] h-48 w-48 rounded-full bg-[radial-gradient(circle,rgba(255,190,110,.45),rgba(255,150,60,.12)_45%,transparent_70%)] mix-blend-screen" />
        <DustMotes />
      </div>

      <Link href="/cases" className="relative z-10 block px-5 pt-5" aria-label="LastCase — все дела">
        <Image src="/assets/logo.webp" alt="LastCase" width={600} height={421} priority className="h-auto w-full drop-shadow-[0_6px_18px_rgba(224,49,43,.35)]" />
      </Link>

      <nav className="relative z-10 mt-7 flex flex-col gap-1.5 px-3">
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

      {/* стикер */}
      <div className="absolute bottom-[19%] left-3 z-10 w-[150px] -rotate-[7deg]">
        <Tape className="-left-5 -top-3 w-20 -rotate-[35deg]" />
        <Tape className="-right-6 -top-2 w-20 rotate-[30deg]" />
        <div className="paper rounded-[2px] px-4 pb-5 pt-6 text-center font-hand text-[27px] font-bold leading-[1.02] text-ink shadow-[5px_10px_18px_rgba(0,0,0,.6)] [background-color:#e9d39c]">
          SQL
          <br />
          раскрывает
          <br />
          <span className="relative inline-block">
            правду...
            <svg viewBox="0 0 100 10" preserveAspectRatio="none" className="absolute -bottom-1.5 left-0 h-2.5 w-full" aria-hidden>
              <path d="M2 6 C 30 2, 60 9, 98 3" stroke="#e0312b" strokeWidth="3.4" fill="none" strokeLinecap="round" />
            </svg>
          </span>
        </div>
      </div>
    </aside>
  );
}
