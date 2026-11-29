"use client";

import { ArrowsIn, ArrowsOut, CheckCircle, DownloadSimple, MagnifyingGlass, WarningOctagon } from "@phosphor-icons/react";
import type { QueryResponse } from "@lastcase/shared";

export function rowsWord(n: number) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return "строка";
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return "строки";
  return "строк";
}

function downloadCsv(r: QueryResponse) {
  const esc = (v: unknown) => {
    const s = v === null ? "" : String(v);
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [r.columns.map((c) => esc(c.name)).join(","), ...r.rows.map((row) => row.map(esc).join(","))].join("\n");
  const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: "lastcase-result.csv" });
  a.click();
  URL.revokeObjectURL(url);
}

export function ResultsCard({
  result,
  expanded,
  onToggleExpand,
}: {
  result: QueryResponse | null;
  expanded: boolean;
  onToggleExpand: () => void;
}) {
  const ok = result && !result.error;

  return (
    <section className={`paper flex min-h-0 flex-col ${expanded ? "fixed inset-6 z-40" : "relative flex-1"}`}>
      <header className="flex items-center gap-2.5 px-4 pb-2 pt-3">
        {result?.error ? (
          <WarningOctagon size={24} weight="fill" className="text-red" />
        ) : (
          <CheckCircle size={24} weight="fill" className={ok ? "text-green" : "text-ink-soft/50"} />
        )}
        <h2 className="font-display text-[16px] font-extrabold">
          Результат запроса{" "}
          {ok && (
            <span className="font-sans text-[14px] font-normal">
              ({result.rowCount} {rowsWord(result.rowCount)})
            </span>
          )}
        </h2>
        {ok && <span className="text-xs text-ink-soft">· {result.durationMs} мс</span>}
        {ok && result.truncated && <span className="text-xs font-medium text-red">· показаны первые 500</span>}
        <div className="ml-auto flex gap-1.5">
          <button
            disabled={!ok}
            onClick={() => result && downloadCsv(result)}
            className="flex items-center gap-1.5 rounded-md border border-paper-line bg-white/45 px-3 py-1.5 text-[13px] font-medium transition hover:bg-white/75 disabled:opacity-40"
          >
            <DownloadSimple size={16} weight="bold" /> Скачать
          </button>
          <button
            onClick={onToggleExpand}
            className="grid h-8 w-8 place-items-center rounded-md border border-paper-line bg-white/45 hover:bg-white/75"
            aria-label={expanded ? "Свернуть" : "Развернуть"}
          >
            {expanded ? <ArrowsIn size={16} /> : <ArrowsOut size={16} />}
          </button>
        </div>
      </header>

      <div className="paper-scroll mx-3 mb-3 min-h-[180px] flex-1 overflow-auto rounded border border-paper-line bg-white/35">
        {!result && (
          <div className="grid h-full place-items-center p-6 text-center text-sm text-ink-soft">
            <div>
              <MagnifyingGlass size={34} className="mx-auto mb-2 opacity-50" />
              Выполни запрос — здесь появятся строки из базы.
              <div className="mt-1 text-xs">
                <kbd className="rounded border border-paper-line bg-white/60 px-1.5 font-mono">Ctrl</kbd> +{" "}
                <kbd className="rounded border border-paper-line bg-white/60 px-1.5 font-mono">Enter</kbd>
              </div>
            </div>
          </div>
        )}

        {result?.error && (
          <div className="animate-reveal p-4 text-sm">
            <div className="font-mono text-xs text-red">{result.error.code}</div>
            <div className="mt-1 font-medium">{result.error.message}</div>
          </div>
        )}

        {ok && (
          <table key={result.durationMs + result.rowCount} className="animate-reveal w-full border-collapse text-[14px]">
            <thead>
              <tr>
                {result.columns.map((c) => (
                  <th
                    key={c.name}
                    className="sticky top-0 border-b border-r border-paper-line bg-[#e6d8bd] px-3 py-2 text-left font-bold last:border-r-0"
                  >
                    {c.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.rows.map((row, i) => (
                <tr key={i} className="transition-colors hover:bg-red/[.06]">
                  {row.map((cell, j) => (
                    <td key={j} className="whitespace-nowrap border-b border-r border-paper-line/70 px-3 py-[7px] last:border-r-0">
                      {cell === null ? <span className="italic text-ink-soft">NULL</span> : String(cell)}
                    </td>
                  ))}
                </tr>
              ))}
              {result.rowCount === 0 && (
                <tr>
                  <td colSpan={result.columns.length || 1} className="p-4 text-center text-ink-soft">
                    Запрос ничего не нашёл
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
