"use client";

import { useState } from "react";
import { ChevronDown, Database, KeyRound, Link2, Table2 } from "lucide-react";
import type { SchemaTable } from "@lastcase/shared";
import { Panel } from "./panel";

export function SchemaPanel({ schema }: { schema: SchemaTable[] }) {
  const [selected, setSelected] = useState(schema[0]?.name);
  const table = schema.find((t) => t.name === selected);

  return (
    <Panel icon={Database} title="Схема базы">
      <div className="grid grid-cols-[minmax(0,11rem)_1fr] gap-4">
        <div className="font-mono text-[12.5px]">
          <div className="flex items-center gap-1 text-muted">
            <ChevronDown size={13} /> case
          </div>
          <ul className="ml-2 mt-1 border-l border-border pl-2">
            {schema.map((t) => (
              <li key={t.name}>
                <button
                  onClick={() => setSelected(t.name)}
                  className={`flex w-full items-center gap-2 rounded px-1.5 py-1 text-left ${
                    t.name === selected ? "bg-blue/15 text-text" : "text-muted hover:text-text"
                  }`}
                >
                  <Table2 size={13} className="shrink-0" />
                  <span className="truncate">{t.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        {table && (
          <div key={table.name} className="animate-reveal min-w-0 border-l border-border pl-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[13px] font-semibold">{table.name}</span>
              <span className="whitespace-nowrap rounded bg-panel-2 px-1.5 py-0.5 text-[10px] text-muted">
                {table.columns.length} колонок
              </span>
            </div>
            <p className="mt-1 text-xs text-muted">{table.description}</p>
            <ul className="mt-3 space-y-1 font-mono text-[12px]">
              {table.columns.map((c) => (
                <li key={c.name} className="flex items-center gap-2">
                  {c.name === "id" ? (
                    <KeyRound size={12} className="text-amber" />
                  ) : c.references ? (
                    <Link2 size={12} className="text-blue" />
                  ) : (
                    <span className="w-3" />
                  )}
                  <span>{c.name}</span>
                  <span className="text-muted">{c.type}</span>
                  {c.references && <span className="truncate text-[11px] text-blue/80">→ {c.references}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Panel>
  );
}
