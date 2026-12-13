"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { ArrowRight, CaretDown, Copy, Database, Graph, Key, LinkSimple, Table, Rows } from "@phosphor-icons/react";
import type { SchemaTable } from "@lastcase/shared";
import { Modal } from "@/components/ui";
import { PaperCard } from "./paper-card";
// граф (xyflow) нужен только в модалке — грузим по требованию
const SchemaGraph = dynamic(() => import("./schema-graph").then((m) => m.SchemaGraph), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-ink-soft">Загружаю схему…</div>,
});

/** Иконка ключа для колонки: PK — золотой ключ, FK — красная ссылка */
function KeyIcon({ c, size = 13 }: { c: SchemaTable["columns"][number]; size?: number }) {
  if (c.name === "id") return <Key size={size} weight="fill" className="text-gold" />;
  if (c.references) return <LinkSimple size={size} weight="bold" className="text-red" />;
  return null;
}

export function SchemaCard({
  schema,
  onOpenFull,
  onInsert,
}: {
  schema: SchemaTable[];
  onOpenFull: () => void;
  onInsert: (sql: string) => void;
}) {
  const [open, setOpen] = useState<string | null>(null);

  return (
    <PaperCard
      icon={<Database size={24} weight="fill" />}
      title="Схема базы"
      className="flex-1"
      bodyClass="px-3 pb-3"
      action={
        <button
          onClick={onOpenFull}
          className="btn btn-sm"
        >
          Открыть <ArrowRight size={13} weight="bold" />
        </button>
      }
    >
      <ul className="space-y-1.5">
        {schema.map((t) => {
          const isOpen = open === t.name;
          return (
            <li key={t.name} className={`overflow-hidden rounded-md border transition ${isOpen ? "border-paper-line bg-white/[.04]" : "border-transparent"}`}>
              <button
                onClick={() => setOpen(isOpen ? null : t.name)}
                onDoubleClick={() => onInsert(`SELECT *\nFROM "${t.name}"\nLIMIT 20;`)}
                title="Двойной клик — вставить в запрос"
                className={`flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-[13.5px] transition ${
                  isOpen ? "font-bold text-red" : "hover:bg-white/5"
                }`}
              >
                <Table size={16} className="shrink-0" />
                <span className="flex-1 truncate font-mono">{t.name}</span>
                <span className="rounded bg-ink/10 px-1.5 text-[10.5px] font-medium text-ink-soft">{t.columns.length}</span>
                <CaretDown size={12} weight="bold" className={`shrink-0 text-ink-soft transition ${isOpen ? "rotate-180" : ""}`} />
              </button>
              <div className="expander" data-open={isOpen}>
                <div>
                <div className="border-t border-paper-line px-2.5 pb-2 pt-1.5">
                  <p className="mb-1 text-[11.5px] text-ink-soft">{t.description}</p>
                  <ul className="font-mono text-[12px]">
                    {t.columns.map((c) => (
                      <li key={c.name} className="flex items-center gap-2 py-[2px]">
                        <span className="grid w-3.5 place-items-center">
                          <KeyIcon c={c} size={12} />
                        </span>
                        <span className="min-w-0 flex-1 truncate">{c.name}</span>
                        <span className="text-[11px] uppercase text-(--code-type)">{c.type}</span>
                      </li>
                    ))}
                  </ul>
                  <button
                    onClick={() => onInsert(`SELECT *\nFROM "${t.name}"\nLIMIT 20;`)}
                    className="btn btn-sm mt-2"
                  >
                    Вставить в запрос
                  </button>
                </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </PaperCard>
  );
}

export function SchemaModal({ open, onClose, schema }: { open: boolean; onClose: () => void; schema: SchemaTable[] }) {
  const [view, setView] = useState<"table" | "graph">("table");
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());

  const toggle = (name: string) =>
    setExpanded((s) => {
      const n = new Set(s);
      if (n.has(name)) n.delete(name);
      else n.add(name);
      return n;
    });

  const tab = (v: typeof view, label: string, Icon: typeof Rows) => (
    <button
      onClick={() => setView(v)}
      className={`flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-sm font-medium transition ${
        view === v ? "bg-red text-white shadow" : "text-ink-soft hover:text-ink"
      }`}
    >
      <Icon size={16} weight={view === v ? "fill" : "regular"} /> {label}
    </button>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      width="max-w-6xl"
      title={
        <span className="flex flex-wrap items-center gap-x-4 gap-y-2">
          Схема базы данных
          <span className="flex rounded-lg border border-paper-line bg-white/[.05] p-0.5 font-sans">
            {tab("table", "Таблицы", Rows)}
            {tab("graph", "Граф", Graph)}
          </span>
        </span>
      }
    >
      {view === "table" ? (
        <div className="paper-scroll max-h-[72vh] space-y-2.5 overflow-auto pr-1">
          {schema.map((t) => {
            const isOpen = expanded.has(t.name);
            return (
              <div key={t.name} className="overflow-hidden rounded-lg border border-paper-line bg-white/[.03]">
                <div className="flex items-center gap-2.5 bg-white/[.05] px-3 py-2.5 sm:px-4">
                  <Table size={18} />
                  <button onClick={() => toggle(t.name)} className="min-w-0 flex-1 text-left font-mono text-[15px] font-bold">
                    {t.name}
                    <span className="block font-sans text-[12px] font-normal text-ink-soft sm:ml-3 sm:inline">{t.description}</span>
                  </button>
                  <button
                    onClick={() => navigator.clipboard.writeText(t.name)}
                    className="rounded p-1 text-ink-soft hover:bg-white/10 hover:text-ink"
                    title="Скопировать имя таблицы"
                  >
                    <Copy size={16} />
                  </button>
                  <button onClick={() => toggle(t.name)} className="rounded p-1 text-ink-soft hover:bg-white/10" aria-label="Развернуть">
                    <CaretDown size={16} weight="bold" className={`transition ${isOpen ? "rotate-180" : ""}`} />
                  </button>
                </div>
                {isOpen && (
                  <table className="animate-reveal w-full text-[14px]">
                    <thead>
                      <tr className="text-left font-mono text-[12.5px]">
                        <th className="px-4 py-2 font-bold">Column</th>
                        <th className="px-4 py-2 font-bold">Type</th>
                        <th className="px-4 py-2 font-bold">Key</th>
                      </tr>
                    </thead>
                    <tbody>
                      {t.columns.map((c) => (
                        <tr key={c.name} className="border-t border-paper-line/70 bg-white/[.02]">
                          <td className="px-4 py-2.5">{c.name}</td>
                          <td className="px-4 py-2.5 font-mono text-[12.5px] uppercase text-(--code-type)">{c.type}</td>
                          <td className="px-4 py-2.5">
                            <span className="flex items-center gap-2 text-[12px] text-ink-soft">
                              <KeyIcon c={c} size={15} />
                              {c.references && <span className="font-mono">→ {c.references}</span>}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="h-[72vh] overflow-hidden rounded-lg border border-paper-line">
          <SchemaGraph schema={schema} />
        </div>
      )}
    </Modal>
  );
}
