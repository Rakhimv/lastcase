"use client";

import { useState, useTransition } from "react";
import { ArrowRight, CheckCircle, CircleNotch, Database, Play, WarningOctagon } from "@phosphor-icons/react";
import type { QueryResponse } from "@lastcase/shared";
import { runQuery } from "@/app/(game)/case/[slug]/actions";

const SQL = "SELECT full_name, position\nFROM employees\nWHERE position = 'Стажёр'\nLIMIT 3;";

/** Пример на лендинге: настоящий запрос к базе дела */
export function QueryDemo({ slug }: { slug: string }) {
  const [result, setResult] = useState<QueryResponse | null>(null);
  const [running, start] = useTransition();
  const kw = "text-[#ee7bff]";
  const id = "text-[#4cc2ff]";

  return (
    <div className="grid items-center gap-5 md:grid-cols-[1fr_auto_1fr]">
      <div className="overflow-hidden rounded-lg bg-editor shadow-[0_10px_22px_-8px_rgba(0,0,0,.7)]">
        <div className="flex items-center gap-2.5 bg-editor-head px-4 py-2.5 text-white">
          <Database size={20} weight="fill" />
          <span className="whitespace-nowrap font-display text-[15px] font-bold">SQL-запрос</span>
          <button onClick={() => start(async () => setResult(await runQuery(slug, SQL)))} disabled={running} className="btn ml-auto">
            {running ? <CircleNotch size={14} weight="bold" className="animate-spin" /> : <Play size={14} weight="fill" />}
            Выполнить
          </button>
        </div>
        <pre className="overflow-x-auto px-5 py-4 font-mono text-[14px] leading-[1.75] text-[#e6e6e6]">
          <span className={kw}>SELECT</span> <span className={id}>full_name</span>, <span className={id}>position</span>
          {"\n"}
          <span className={kw}>FROM</span> <span className={id}>employees</span>
          {"\n"}
          <span className={kw}>WHERE</span> <span className={id}>position</span> = <span className="text-[#a6f06a]">&apos;Стажёр&apos;</span>
          {"\n"}
          <span className={kw}>LIMIT</span> <span className="text-[#ff8a1f]">3</span>;
        </pre>
      </div>

      <ArrowRight size={30} weight="bold" className="mx-auto hidden md:block" />

      <div className="min-h-[150px] rounded-lg border border-paper-line bg-black/30 p-3.5" aria-live="polite">
        {!result && <p className="grid min-h-[120px] place-items-center text-sm text-ink-soft">Нажмите «Выполнить»: запрос уйдёт в базу дела.</p>}
        {result?.error && (
          <p className="animate-reveal flex items-start gap-2 text-sm">
            <WarningOctagon size={20} weight="fill" className="shrink-0 text-red" /> {result.error.message}
          </p>
        )}
        {result && !result.error && (
          <div className="animate-reveal">
            <div className="mb-2 flex items-center gap-2 text-[15px] font-bold">
              <CheckCircle size={20} weight="fill" className="text-green" /> Результат запроса
              <span className="font-normal text-ink-soft">· {result.durationMs} мс</span>
            </div>
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr>
                  {result.columns.map((c) => (
                    <th key={c.name} className="border border-paper-line bg-[#2a211e] px-3 py-1.5 text-left">{c.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.rows.map((r, i) => (
                  <tr key={i}>
                    {r.map((v, j) => (
                      <td key={j} className="border border-paper-line px-3 py-1.5">{String(v ?? "NULL")}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
