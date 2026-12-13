"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { CaretRight, Check, FolderSimple, Lock, MagnifyingGlass } from "@phosphor-icons/react";
import { Paperclip, Scribble } from "@/components/decor";
import type { CaseCard } from "@/lib/cases";
import { useLocalState } from "@/lib/use-local-state";

type Level = "easy" | "medium" | "hard";
const LEVELS: { id: Level; many: string; one: string; color: string }[] = [
  { id: "easy", many: "Лёгкие", one: "Лёгкое", color: "#2e9e3f" },
  { id: "medium", many: "Средние", one: "Среднее", color: "#e9a400" },
  { id: "hard", many: "Сложные", one: "Сложное", color: "#d32a26" },
];
const levelOf = (d: number): Level => (d <= 2 ? "easy" : d === 3 ? "medium" : "hard");

export type SoonCase = { title: string; tagline: string; image: string };

export function CaseCatalog({ cases, soon }: { cases: CaseCard[]; soon: SoonCase[] }) {
  const [query, setQuery] = useState("");
  const [levels, setLevels] = useState<Level[]>(["easy", "medium", "hard"]);
  const [topic, setTopic] = useState("");

  const topics = useMemo(() => [...new Set(cases.flatMap((c) => c.topics))], [cases]);
  const q = query.trim().toLowerCase();
  const shown = cases.filter(
    (c) =>
      levels.includes(levelOf(c.difficulty)) &&
      (!topic || (c.topics as string[]).includes(topic)) &&
      (!q || `${c.title} ${c.brief} ${c.tagline}`.toLowerCase().includes(q)),
  );
  const filtered = !!q || !!topic || levels.length < 3;

  return (
    <>
      <div className="panel animate-rise flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4 sm:px-5 [animation-delay:150ms]">
        <label className="flex min-w-56 flex-1 items-center gap-2.5 rounded-lg border border-paper-line bg-black/30 px-3.5 focus-within:border-red">
          <MagnifyingGlass size={20} weight="bold" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Поиск по делам…" className="w-full bg-transparent py-2.5 outline-none placeholder:text-ink-soft" />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 font-bold">Сложность:</span>
          {LEVELS.map((l) => {
            const on = levels.includes(l.id);
            return (
              <button
                key={l.id}
                aria-pressed={on}
                onClick={() => setLevels((s) => (on ? s.filter((x) => x !== l.id) : [...s, l.id]))}
                className={`flex items-center gap-2 rounded-lg border border-paper-line bg-white/[.04] px-3 py-2 text-sm hover:bg-white/10 ${on ? "" : "opacity-55"}`}
              >
                <span className="grid h-5 w-5 place-items-center rounded text-white" style={{ background: on ? l.color : "#4a403a" }}>
                  {on && <Check size={13} weight="bold" />}
                </span>
                {l.many}
              </button>
            );
          })}
        </div>
        <label className="flex items-center gap-3 font-bold">
          SQL-темы:
          <select value={topic} onChange={(e) => setTopic(e.target.value)} className="rounded-lg border border-paper-line bg-[#1c1513] px-3 py-2.5 text-sm font-normal text-ink outline-none focus:border-red">
            <option value="">Все темы</option>
            {topics.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {/* карточки раздаются по очереди после панели фильтров */}
        {shown.map((c, i) => (
          <Card key={c.slug} c={c} delay={dealDelay(i)} />
        ))}
        {!filtered && soon.map((s, i) => <SoonCard key={s.title} s={s} delay={dealDelay(shown.length + i)} />)}
      </div>

      {shown.length === 0 && (
        <div className="panel animate-reveal mx-auto mt-2 w-fit px-8 py-6 text-center">
          <p className="font-bold">Под такие фильтры дел нет.</p>
          <button
            className="btn mt-3"
            onClick={() => {
              setQuery("");
              setTopic("");
              setLevels(["easy", "medium", "hard"]);
            }}
          >
            Сбросить фильтры
          </button>
        </div>
      )}
    </>
  );
}

function Photo({ src, children, muted }: { src?: string; children?: React.ReactNode; muted?: boolean }) {
  return (
    <div className="relative h-fit w-[42%] shrink-0 -rotate-[3deg] bg-[#fbf8f2] p-1.5 shadow-[3px_6px_12px_rgba(0,0,0,.35)]">
      <Paperclip className="-top-4 right-3 z-10 h-11 w-4 rotate-[24deg]" />
      <div className="relative aspect-[5/4] overflow-hidden bg-[#2b2017]">
        {src && <Image src={src} alt="" fill sizes="200px" className={`object-cover ${muted ? "brightness-50 grayscale" : ""}`} />}
      </div>
      {children}
    </div>
  );
}

type SavedProgress = { solved: number };
const NONE: SavedProgress = { solved: 0 };

const dealDelay = (i: number) => `${280 + Math.min(i, 8) * 80}ms`;

function Card({ c, delay }: { c: CaseCard; delay: string }) {
  // тот же ключ, что пишет экран дела
  const [progress] = useLocalState<SavedProgress>(`lastcase:${c.slug}:progress`, NONE);
  const solved = Math.min(progress.solved ?? 0, c.stageCount);
  const closed = solved >= c.stageCount;
  const level = LEVELS.find((l) => l.id === levelOf(c.difficulty))!;

  return (
    <article
      className="panel animate-deal lift group relative flex min-h-[270px] flex-col p-4"
      // закрытое дело — зелёная рамка
      style={{ animationDelay: delay, ...(closed ? { borderColor: "rgba(46,158,91,.7)" } : {}) }}
    >
      <div className="flex gap-4">
        <Photo src={c.coverImage}>
          {closed && (
            <div className="absolute -bottom-3 left-1/2 w-max -translate-x-1/2 -rotate-12 rounded-md border-[3px] border-red bg-[#f6e6cb]/85 px-2 py-0.5 text-center font-display text-[15px] font-black uppercase leading-tight text-red">
              Дело
              <br />
              закрыто
            </div>
          )}
        </Photo>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-sm font-bold">
            <FolderSimple size={22} weight="fill" className="text-red" /> Дело №{c.caseNumber}
          </div>
          <h2 className="mt-0.5 font-display text-[21px] font-semibold leading-tight">{c.title}</h2>
          <Scribble className="h-2 w-[85%]" />
          <p className="mt-2 line-clamp-4 text-[14px] leading-snug">{c.tagline}</p>
        </div>
      </div>

      <div className="mt-auto pt-4">
        {solved > 0 && !closed && (
          <div className="mb-3">
            <div className="mb-1 flex justify-between text-[13px]">
              <span>В процессе</span>
              <b>
                {solved} / {c.stageCount}
              </b>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-red transition-all duration-500" style={{ width: `${(solved / c.stageCount) * 100}%` }} />
            </div>
          </div>
        )}
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-[14px] font-medium">
            <span className="h-3.5 w-3.5 rounded-full" style={{ background: level.color }} /> {level.one}
          </span>
          <Link href={`/case/${c.slug}`} className="btn after:absolute after:inset-0">
            {closed ? "Открыть" : solved > 0 ? "Продолжить" : "Расследовать"} <CaretRight size={15} weight="bold" />
          </Link>
        </div>
      </div>
    </article>
  );
}

function SoonCard({ s, delay }: { s: SoonCase; delay: string }) {
  return (
    <article className="panel animate-deal flex min-h-[270px] flex-col p-4 opacity-90 grayscale-[.75]" style={{ animationDelay: delay }}>
      <div className="flex gap-4">
        <Photo src={s.image} muted>
          <Lock size={46} weight="fill" className="absolute inset-0 m-auto text-[#f4ead8]" />
        </Photo>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-[21px] font-semibold leading-tight">{s.title}</h2>
          <Scribble className="h-2 w-[85%]" />
          <p className="mt-2 text-[14px] leading-snug">{s.tagline}</p>
        </div>
      </div>
      <div className="mt-auto flex justify-end pt-4">
        <button disabled className="btn">
          <Lock size={15} weight="fill" /> Скоро
        </button>
      </div>
    </article>
  );
}
