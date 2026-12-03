"use client";

import Image from "next/image";
import Link from "next/link";
import { Database, Gear, Play, SignOut } from "@phosphor-icons/react";

export function Sidebar({ onOpenSchema, onOpenSettings }: { onOpenSchema: () => void; onOpenSettings: () => void }) {
  const item =
    "flex w-full items-center gap-3.5 rounded-lg px-4 py-3 text-[15px] font-medium text-[#f4ead8]/90 transition-colors duration-200 hover:bg-white/5 hover:text-white";

  return (
    <aside className="sticky top-0 hidden h-screen w-[200px] shrink-0 flex-col self-start xl:flex">
      <Link href="/cases" className="relative z-10 block px-5 pt-5" aria-label="LastCase — все дела">
        <Image src="/assets/logo.webp" alt="LastCase" width={600} height={421} priority className="h-auto w-full" />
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

    </aside>
  );
}
