"use client";

import { useCallback, useState } from "react";
import { AlertTriangle, CheckCircle2, Download, Loader2, Play, SquareTerminal } from "lucide-react";
import type { QueryResponse, SchemaTable } from "@lastcase/shared";
import { mockRunQuery } from "@/lib/mock-runner";
import { Panel } from "./panel";
import { SqlEditor } from "./sql-editor";

const STARTER = "SELECT full_name, room, opened_at\nFROM keycard_log k\nJOIN guests g ON g.id = k.card_owner_id\nWHERE k.room = '1208'\n  AND opened_at > '2026-03-15 22:00'\nORDER BY opened_at;";

function rowsWord(n: number) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return "строка";
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return "строки";
  return "строк";
}

export function SqlPanel({ schema, onQuery }: { schema: SchemaTable[]; onQuery?: () => void }) {
  const [sqlText, setSqlText] = useState(STARTER);
  const [result, setResult] = useState<QueryResponse | null>(null);
  const [running, setRunning] = useState(false);

  const run = useCallback(async () => {
    if (running || !sqlText.trim()) return;
    setRunning(true);
    try {
      setResult(await mockRunQuery(sqlText));
      onQuery?.();
    } finally {
      setRunning(false);
    }
  }, [running, sqlText, onQuery]);

  return (
    <Panel
      icon={SquareTerminal}
      title="SQL-запрос"
      action={
        <button
          onClick={run}
          disabled={running}
          className="flex items-center gap-2 rounded-lg bg-blue px-3 py-1.5 text-[13px] font-medium text-white transition hover:brightness-110 disabled:opacity-60"
        >
          {running ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} fill="currentColor" />}
          Выполнить
          <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10px]">Ctrl+Enter</kbd>
        </button>
      }
    >
      <div className="-m-4 flex flex-col">
        <div className="border-b border-border bg-[#0d1119]">
          <SqlEditor value={sqlText} onChange={setSqlText} onRun={run} schema={schema} />
        </div>
        <ResultView result={result} />
      </div>
    </Panel>
  );
}

function ResultView({ result }: { result: QueryResponse | null }) {
  if (!result) {
    return (
      <div className="px-4 py-6 text-center text-[13px] text-muted">
        Напиши запрос и нажми <span className="font-mono text-text">Ctrl+Enter</span>
      </div>
    );
  }

  if (result.error) {
    return (
      <div className="animate-reveal flex items-start gap-2 px-4 py-3 text-[13px] text-red">
        <AlertTriangle size={16} className="mt-0.5 shrink-0" />
        <span>
          <span className="font-mono text-xs opacity-70">{result.error.code}</span> · {result.error.message}
        </span>
      </div>
    );
  }

  return (
    <div className="animate-reveal">
      <div className="flex items-center justify-between px-4 py-2.5 text-[13px]">
        <span className="flex items-center gap-2">
          <CheckCircle2 size={15} className="text-green" />
          Результат ({result.rowCount} {rowsWord(result.rowCount)})
          <span className="text-muted">· {result.durationMs} мс</span>
          {result.truncated && <span className="text-amber">· обрезано до 500</span>}
        </span>
        <button className="flex items-center gap-1.5 rounded-md border border-border px-2 py-1 text-xs text-muted hover:text-text">
          <Download size={13} /> Скачать
        </button>
      </div>
      <div className="max-h-56 overflow-auto px-4 pb-4">
        <table className="w-full border-collapse font-mono text-[12.5px]">
          <thead>
            <tr>
              {result.columns.map((c) => (
                <th
                  key={c.name}
                  className="sticky top-0 border border-border bg-panel-2 px-3 py-1.5 text-left font-medium text-muted"
                >
                  {c.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.rows.map((row, i) => (
              <tr key={i} className="hover:bg-white/[.03]">
                {row.map((cell, j) => (
                  <td key={j} className="border border-border px-3 py-1.5">
                    {cell === null ? <span className="italic text-muted">NULL</span> : String(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
