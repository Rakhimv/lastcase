"use client";

import { useState } from "react";
import { ArrowRight, CaretDown, Database, Key, LinkSimple, Table } from "@phosphor-icons/react";
import type { SchemaTable } from "@lastcase/shared";
import { Modal } from "@/components/ui";
import { PaperCard } from "./paper-card";

export function SchemaCard({
  schema,
  onOpenFull,
  onInsert,
}: {
  schema: SchemaTable[];
  onOpenFull: () => void;
  onInsert: (sql: string) => void;
}) {
  const [selected, setSelected] = useState(schema[0]?.name);
  const table = schema.find((t) => t.name === selected);

  return (
    <PaperCard
      icon={<Database size={24} weight="fill" />}
      title="Схема базы"
      action={
        <button
          onClick={onOpenFull}
          className="flex items-center gap-1.5 whitespace-nowrap rounded-md border border-paper-line bg-white/40 px-2.5 py-1 text-[12px] font-medium hover:bg-white/70"
        >
          Открыть схему <ArrowRight size={13} weight="bold" />
        </button>
      }
    >
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2 text-[13px]">
        <div>
          <div className="flex items-center gap-1 font-medium">
            <CaretDown size={12} weight="bold" />
            <Table size={15} /> public
          </div>
          <ul className="ml-[7px] mt-1 border-l border-dotted border-ink-soft/50 pl-2">
            {schema.map((t) => (
              <li key={t.name}>
                <button
                  onClick={() => setSelected(t.name)}
                  onDoubleClick={() => onInsert(`SELECT *\nFROM ${t.name}\nLIMIT 20;`)}
                  title="Двойной клик — вставить в запрос"
                  className={`flex w-full items-center gap-1.5 rounded px-1.5 py-[3px] text-left transition ${
                    t.name === selected ? "bg-red/10 font-semibold text-red" : "hover:bg-black/5"
                  }`}
                >
                  <Table size={14} className="shrink-0" />
                  <span className="truncate">{t.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        {table && (
          <div key={table.name} className="paper-light animate-reveal min-w-0 rounded-md p-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-bold">{table.name}</span>
              <span className="rounded bg-ink/10 px-1.5 py-px text-[10px] font-medium">{table.columns.length} колонок</span>
            </div>
            <p className="mt-0.5 text-[11.5px] text-ink-soft">{table.description}</p>
            <ul className="mt-2 space-y-0.5 font-mono text-[11px]">
              {table.columns.map((c) => (
                <li key={c.name} className="flex items-center gap-1 truncate">
                  {c.name === "id" ? (
                    <Key size={11} weight="fill" className="shrink-0 text-gold" />
                  ) : c.references ? (
                    <LinkSimple size={11} weight="bold" className="shrink-0 text-red" />
                  ) : (
                    <span className="w-[11px] shrink-0" />
                  )}
                  <span className="truncate">{c.name}</span>
                </li>
              ))}
            </ul>
            <button
              onClick={() => onInsert(`SELECT *\nFROM ${table.name}\nLIMIT 20;`)}
              className="mt-2 text-[11px] font-semibold text-red hover:underline"
            >
              В запрос →
            </button>
          </div>
        )}
      </div>
    </PaperCard>
  );
}

export function SchemaModal({ open, onClose, schema }: { open: boolean; onClose: () => void; schema: SchemaTable[] }) {
  return (
    <Modal open={open} onClose={onClose} title="Схема базы данных" width="max-w-4xl">
      <div className="paper-scroll grid max-h-[70vh] gap-3 overflow-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
        {schema.map((t) => (
          <div key={t.name} className="paper-light rounded-md border border-paper-line p-3">
            <div className="flex items-center gap-1.5 font-bold">
              <Table size={16} /> {t.name}
            </div>
            <p className="text-xs text-ink-soft">{t.description}</p>
            <table className="mt-2 w-full font-mono text-[12px]">
              <tbody>
                {t.columns.map((c) => (
                  <tr key={c.name} className="border-t border-paper-line/60">
                    <td className="py-1 pr-2">
                      <span className="inline-flex items-center gap-1">
                        {c.name === "id" && <Key size={11} weight="fill" className="text-gold" />}
                        {c.name}
                      </span>
                    </td>
                    <td className="py-1 text-ink-soft">{c.type}</td>
                    <td className="py-1 text-right text-[10.5px] text-red">{c.references && `→ ${c.references}`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </Modal>
  );
}
