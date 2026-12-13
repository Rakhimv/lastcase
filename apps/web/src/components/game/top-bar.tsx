"use client";

import { Suspense, use, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowCounterClockwise, CaretDown, FolderOpen, ShareNetwork, SignIn, SignOut, Star, Trophy, User } from "@phosphor-icons/react";
import { logoutAction } from "@/app/(site)/profile/actions";
import type { Viewer } from "@/lib/auth-session";

export function TopBar({
  viewer,
  loginHref,
  solved,
  total,
  score,
  favorite,
  onToggleFavorite,
  onShare,
  onReset,
}: {
  viewer: Promise<Viewer | null>;
  loginHref: string;
  solved: number;
  total: number;
  score: number;
  favorite: boolean;
  onToggleFavorite: () => void;
  onShare: () => void;
  onReset: () => void;
}) {
  const pct = total ? Math.round((solved / total) * 100) : 0;
  const iconBtn = "btn-icon !h-11 !w-11 !rounded-full";

  return (
    <div className="flex w-full shrink-0 flex-col items-end gap-2.5 sm:w-[400px]">
      <div className="flex items-center gap-2">
        <button onClick={onShare} className={iconBtn} title="Поделиться делом" aria-label="Поделиться">
          <ShareNetwork size={20} weight="bold" />
        </button>
        <button
          onClick={onToggleFavorite}
          className={iconBtn}
          title={favorite ? "Убрать из избранного" : "В избранное"}
          aria-label="Избранное"
          aria-pressed={favorite}
        >
          <Star size={20} weight={favorite ? "fill" : "bold"} className={favorite ? "text-gold" : ""} />
        </button>
        <Suspense fallback={<span className="h-11 w-28" />}>
          <Account viewer={viewer} loginHref={loginHref} onReset={onReset} />
        </Suspense>
      </div>

      <div className="panel flex h-[64px] w-full items-center gap-4 px-4 sm:gap-5 sm:px-5">
        <div className="flex-1">
          <div className="text-[13px] font-medium text-ink-soft">Прогресс дела:</div>
          <div className="mt-1.5 flex items-center gap-3">
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-gradient-to-r from-red to-[#ff6a55] transition-all duration-700" style={{ width: `${pct}%` }} />
            </div>
            <span className="font-display text-[15px] font-extrabold tabular-nums">
              {solved} / {total}
            </span>
          </div>
        </div>
        <div className="h-10 border-l border-paper-line" />
        <div>
          <div className="text-[13px] font-medium text-ink-soft">Очки:</div>
          <div className="flex items-center gap-1.5 font-display text-xl font-extrabold tabular-nums">
            <Trophy size={20} weight="fill" className="text-gold" />
            {score}
          </div>
        </div>
      </div>
    </div>
  );
}

function Account({ viewer, loginHref, onReset }: { viewer: Promise<Viewer | null>; loginHref: string; onReset: () => void }) {
  const user = use(viewer);
  if (user) return <ProfileChip email={user.email} onReset={onReset} />;
  return (
    <Link href={loginHref} className="btn min-h-11 !rounded-full !px-5">
      <SignIn size={18} weight="bold" /> Войти
    </Link>
  );
}

function ProfileChip({ email, onReset }: { email: string; onReset: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("mousedown", close);
    return () => window.removeEventListener("mousedown", close);
  }, [open]);

  const row = "flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm hover:bg-black/5";

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        title={email}
        className="flex items-center gap-3 rounded-full border border-white/10 bg-black/55 py-1.5 pl-1.5 pr-4 shadow-lg backdrop-blur transition hover:bg-black/70"
      >
        <span className="relative h-10 w-10 overflow-hidden rounded-full ring-2 ring-red/80">
          <Image src="/assets/detective.webp" alt="" fill sizes="40px" className="scale-[2.2] object-cover object-[50%_8%]" />
        </span>
        <span className="max-w-[130px] truncate text-sm font-bold text-white">{email.split("@")[0]}</span>
        <CaretDown size={14} weight="bold" className={`text-white/70 transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="paper animate-reveal absolute right-0 top-[calc(100%+8px)] z-40 w-56 p-1.5">
          <Link href="/profile" className={row}>
            <User size={18} /> Профиль
          </Link>
          <Link href="/cases" className={row}>
            <FolderOpen size={18} /> Все дела
          </Link>
          <button
            className={row}
            onClick={() => {
              setOpen(false);
              onReset();
            }}
          >
            <ArrowCounterClockwise size={18} /> Начать дело заново
          </button>
          <div className="my-1 border-t border-paper-line" />
          <form action={logoutAction}>
            <button className={`${row} text-red`}>
              <SignOut size={18} /> Выйти из аккаунта
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
