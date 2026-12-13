"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { CaretRight, FolderSimple } from "@phosphor-icons/react";
import { Paperclip, Stamp } from "@/components/decor";
import type { CaseCard } from "@/lib/cases";

type Saved = { solved: number; queries: number };

/** Звание растёт с числом раскрытых дел */
const RANKS = [
  { from: 0, title: "Стажёр" },
  { from: 1, title: "Сыщик" },
  { from: 3, title: "Детектив" },
  { from: 5, title: "Инспектор" },
];

const SEPARATOR = "\n";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function parse(raw: string | undefined): Saved {
  try {
    const value = JSON.parse(raw || "{}");
    return { solved: Number(value?.solved) || 0, queries: Number(value?.queries) || 0 };
  } catch {
    return { solved: 0, queries: 0 };
  }
}

/** Прогресс по всем делам сразу; ключи те же, что пишет экран дела */
function useProgress(cases: CaseCard[]) {
  const raw = useSyncExternalStore(
    subscribe,
    () => cases.map((c) => localStorage.getItem(`lastcase:${c.slug}:progress`) ?? "").join(SEPARATOR),
    () => "",
  );
  const saved = raw.split(SEPARATOR);
  return cases.map((c, i) => {
    const { solved, queries } = parse(saved[i]);
    return { c, queries, solved: Math.min(solved, c.stageCount), closed: c.stageCount > 0 && solved >= c.stageCount };
  });
}

type Props = {
  email: string;
  badge: string;
  since: string;
  cases: CaseCard[];
  /** Смена пароля и выход */
  account: ReactNode;
  /** Вход в мастерскую — только авторам */
  children: ReactNode;
};

export function ProfileDesk({ email, badge, since, cases, account, children }: Props) {
  const progress = useProgress(cases);
  const closed = progress.filter((p) => p.closed);
  // ближе к развязке — выше
  const active = progress
    .filter((p) => !p.closed && (p.solved > 0 || p.queries > 0))
    .sort((a, b) => b.solved / b.c.stageCount - a.solved / a.c.stageCount);
  const queries = progress.reduce((sum, p) => sum + p.queries, 0);

  const rank = RANKS.findLast((r) => closed.length >= r.from)!;
  const next = RANKS[RANKS.indexOf(rank) + 1];

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[380px_minmax(0,1fr)] lg:gap-12">
      <div className="grid gap-3">
        <section className="paper animate-rise relative p-6 lg:-rotate-1">
          <Paperclip className="-top-5 right-8 h-16 w-6 rotate-6" />
          <h1 className="text-2xl font-extrabold leading-tight">
            Удостоверение
            <br />
            детектива
          </h1>
          <div className="mt-5 flex gap-5">
            <div className="relative h-40 w-32 shrink-0 overflow-hidden border-[5px] border-[#fbf8f2] bg-[#cfc0a4] shadow-[2px_4px_10px_rgba(0,0,0,.35)]">
              <Image src="/assets/detective.webp" alt="" fill sizes="128px" className="object-cover object-top" />
            </div>
            <dl className="grid min-w-0 content-start gap-3 text-[15px]">
              <Line label="Номер">{badge}</Line>
              <Line label="На службе с">{since}</Line>
            </dl>
          </div>
          <dl className="mt-5 border-t border-paper-line pt-4">
            <Line label="Почта">
              <span className="break-all">{email}</span>
            </Line>
          </dl>
          <Stamp className="mt-5 w-fit -rotate-3">{rank.title}</Stamp>
          {next && (
            <p className="mt-3 text-sm text-ink-soft">
              До звания «{next.title}» осталось раскрыть: {next.from - closed.length}
            </p>
          )}
        </section>
        {account}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
        <dl className="panel animate-rise grid grid-cols-3 divide-x divide-paper-line py-5 text-center">
          <Stat label="Раскрыто" value={closed.length} />
          <Stat label="В работе" value={active.length} />
          <Stat label="Запросов" value={queries} />
        </dl>

        {children}

        <section className="panel animate-rise p-5 sm:p-6">
          <h2 className="text-2xl font-bold">Мои расследования</h2>
          {active.length + closed.length > 0 ? (
            <ul className="mt-3 divide-y divide-paper-line">
              {[...active, ...closed].map((p, i) => (
                <CaseRow key={p.c.slug} {...p} main={i === 0 && !p.closed} />
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-ink-soft">Вы ещё не начали ни одного дела.</p>
          )}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
            <Link href="/cases" className={active.length ? "btn-ghost" : "btn"}>
              Выбрать дело
            </Link>
            <p className="text-sm text-ink-soft">Прогресс хранится в этом браузере.</p>
          </div>
        </section>
      </div>
    </div>
  );
}

function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-ink-soft">{label}</dt>
      <dd className="font-bold">{children}</dd>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col-reverse px-2">
      <dt className="text-sm text-ink-soft">{label}</dt>
      <dd className="text-4xl font-bold tabular-nums">{value}</dd>
    </div>
  );
}

function CaseRow({ c, solved, closed, main }: { c: CaseCard; solved: number; closed: boolean; main: boolean }) {
  return (
    <li className="flex items-center gap-4 py-4">
      <div className="relative hidden h-16 w-20 shrink-0 place-items-center overflow-hidden rounded bg-black/40 sm:grid">
        {c.coverImage ? (
          <Image src={c.coverImage} alt="" fill sizes="80px" className="object-cover" />
        ) : (
          <FolderSimple size={30} weight="fill" className="text-red" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-bold">{c.title}</h3>
        {closed ? (
          <p className="mt-1 text-sm font-semibold text-[#6fce95]">Дело раскрыто</p>
        ) : (
          <>
            <p className="mt-1 text-sm text-ink-soft">
              Этапы: {solved} из {c.stageCount}
            </p>
            <div className="mt-2 h-1.5 max-w-xs overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-red" style={{ width: `${(solved / c.stageCount) * 100}%` }} />
            </div>
          </>
        )}
      </div>
      <Link href={`/case/${c.slug}`} className={`shrink-0 ${main ? "btn" : "btn-ghost"}`}>
        {closed ? "Открыть" : "Продолжить"} <CaretRight size={14} weight="bold" />
      </Link>
    </li>
  );
}
