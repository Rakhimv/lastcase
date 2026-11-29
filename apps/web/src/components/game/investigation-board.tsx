"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  ChatCircleText,
  ClipboardText,
  CurrencyRub,
  DoorOpen,
  IdentificationBadge,
  LinkSimple,
  Plus,
  Trash,
  X,
  type Icon,
} from "@phosphor-icons/react";
import type { Evidence } from "@lastcase/shared";
import { DustMotes, Pushpin } from "@/components/decor";
import { useLocalState } from "@/lib/use-local-state";
import { HypothesisForm, tiltOf, type Hypothesis } from "./hypotheses-card";

const ICONS: Icon[] = [IdentificationBadge, DoorOpen, ChatCircleText, CurrencyRub, ClipboardText];
const CARD_W = 190;
/** Точка булавки относительно левого верхнего угла карточки */
const PIN = { x: CARD_W / 2, y: 4 };

type Pos = { x: number; y: number };
type BoardState = { pos: Record<string, Pos>; links: [string, string][] };
const EMPTY: BoardState = { pos: {}, links: [] };

type Item =
  | { id: string; kind: "evidence"; e: Evidence; n: number }
  | { id: string; kind: "note"; h: Hypothesis };

export function InvestigationBoard({
  storageKey,
  evidence,
  hypotheses,
  onAddHypothesis,
  onRemoveHypothesis,
  onClose,
}: {
  storageKey: string;
  /** Улики по индексам этапов (дыры — нерешённые) */
  evidence: Evidence[];
  hypotheses: Hypothesis[];
  onAddHypothesis: (h: Omit<Hypothesis, "id">) => void;
  onRemoveHypothesis: (id: number) => void;
  onClose: () => void;
}) {
  const [board, setBoard] = useLocalState<BoardState>(storageKey, EMPTY);
  const [drag, setDrag] = useState<{ id: string; dx: number; dy: number; x: number; y: number } | null>(null);
  const [linking, setLinking] = useState(false);
  const [from, setFrom] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const areaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (from) setFrom(null);
      else if (linking) setLinking(false);
      else onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [from, linking, onClose]);

  const items: Item[] = [
    ...evidence.flatMap((e, n) => (e ? [{ id: `e${n}`, kind: "evidence" as const, e, n }] : [])),
    ...hypotheses.map((h) => ({ id: `h${h.id}`, kind: "note" as const, h })),
  ];

  const defaultPos = (it: Item, i: number): Pos =>
    it.kind === "evidence"
      ? { x: 70 + it.n * 235, y: 70 + (it.n % 2) * 70 }
      : { x: 110 + (i % 5) * 230, y: 400 + (i % 2) * 50 };

  const posOf = (it: Item, i: number): Pos =>
    drag?.id === it.id ? { x: drag.x, y: drag.y } : (board.pos[it.id] ?? defaultPos(it, i));

  const ids = new Set(items.map((i) => i.id));
  const links = board.links.filter(([a, b]) => ids.has(a) && ids.has(b));
  const posById = new Map(items.map((it, i) => [it.id, posOf(it, i)]));

  function onPointerDown(e: React.PointerEvent, it: Item, p: Pos) {
    if ((e.target as HTMLElement).closest("button")) return;
    if (linking) {
      if (!from) setFrom(it.id);
      else if (from !== it.id) {
        const exists = links.some(([a, b]) => (a === from && b === it.id) || (a === it.id && b === from));
        if (!exists) setBoard((s) => ({ ...s, links: [...s.links, [from, it.id]] }));
        setFrom(null);
      }
      return;
    }
    e.preventDefault();
    setDrag({ id: it.id, dx: e.clientX - p.x, dy: e.clientY - p.y, x: p.x, y: p.y });
  }

  // перемещение слушаем на window: курсор может уйти с карточки
  const dragging = drag !== null;
  const dragRef = useRef(drag);
  useEffect(() => {
    dragRef.current = drag;
  }, [drag]);
  useEffect(() => {
    if (!dragging) return;
    const move = (e: PointerEvent) => {
      const r = areaRef.current?.getBoundingClientRect();
      const maxX = (r?.width ?? 2000) - CARD_W;
      const maxY = (r?.height ?? 2000) - 120;
      setDrag((d) =>
        d && {
          ...d,
          x: Math.max(0, Math.min(maxX, e.clientX - d.dx)),
          y: Math.max(0, Math.min(maxY, e.clientY - d.dy)),
        },
      );
    };
    const up = () => {
      const d = dragRef.current;
      if (d) setBoard((s) => ({ ...s, pos: { ...s.pos, [d.id]: { x: d.x, y: d.y } } }));
      setDrag(null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [dragging, setBoard]);

  const removeLink = (a: string, b: string) =>
    setBoard((s) => ({ ...s, links: s.links.filter(([x, y]) => !(x === a && y === b)) }));

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black">
      {/* стена */}
      <div className="absolute inset-0 bg-[url('/assets/cork.webp')] bg-[length:380px] brightness-[.62] saturate-[.85]" />
      <div className="animate-glow pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(255,200,130,.28),transparent_65%)]" />
      <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_180px_60px_rgba(0,0,0,.85)]" />
      <DustMotes className="opacity-70" />

      {/* панель */}
      <div className="relative z-20 flex items-center gap-3 border-b border-white/10 bg-black/55 px-5 py-3 text-[#f4ead8] backdrop-blur">
        <h2 className="font-display text-xl font-black">Доска расследования</h2>
        <span className="hidden text-[13px] text-white/55 lg:block">
          {linking
            ? from
              ? "Теперь кликни вторую карточку"
              : "Кликни карточку, от которой тянуть нитку"
            : "Перетаскивай карточки · двойной клик по нитке — убрать"}
        </span>
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={() => setAdding((a) => !a)}
            className="flex items-center gap-1.5 rounded-lg bg-[#f3dc8a] px-3 py-2 text-[13px] font-bold text-ink hover:brightness-105"
          >
            <Plus size={15} weight="bold" /> Записка
          </button>
          <button
            onClick={() => {
              setLinking((l) => !l);
              setFrom(null);
            }}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-bold transition ${
              linking ? "btn-red" : "bg-white/10 hover:bg-white/20"
            }`}
          >
            <LinkSimple size={15} weight="bold" /> Нитка
          </button>
          {links.length > 0 && (
            <button
              onClick={() => setBoard((s) => ({ ...s, links: [] }))}
              className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-[13px] hover:bg-white/20"
              title="Убрать все нитки"
            >
              <Trash size={15} /> Нитки
            </button>
          )}
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-lg bg-white/10 hover:bg-white/20" aria-label="Закрыть">
            <X size={18} weight="bold" />
          </button>
        </div>
      </div>

      {adding && (
        <div className="absolute right-5 top-20 z-30 w-72">
          <HypothesisForm
            onSave={(h) => {
              onAddHypothesis(h);
              setAdding(false);
            }}
            onCancel={() => setAdding(false)}
          />
        </div>
      )}

      {/* поле */}
      <div
        ref={areaRef}
        className={`relative z-10 flex-1 overflow-hidden ${linking ? "cursor-crosshair" : ""}`}
      >
        {items.length === 0 && (
          <div className="absolute inset-0 grid place-items-center text-center font-hand text-3xl text-[#f4ead8]/70">
            Доска пуста. Найди первую улику или приколи записку.
          </div>
        )}

        {items.map((it, i) => {
          const p = posOf(it, i);
          const active = from === it.id;
          const tilt = tiltOf(it.id, 3);
          return (
            <div
              key={it.id}
              onPointerDown={(e) => onPointerDown(e, it, p)}
              className={`group absolute touch-none select-none ${drag?.id === it.id ? "z-30 cursor-grabbing" : "z-10 cursor-grab"} ${
                linking ? "!cursor-pointer" : ""
              }`}
              style={{ left: p.x, top: p.y, width: CARD_W }}
            >
              <div
                className={`relative transition-[transform,box-shadow] duration-150 ${active ? "ring-4 ring-red/70" : ""} ${
                  drag?.id === it.id ? "scale-[1.04] shadow-[12px_24px_30px_rgba(0,0,0,.6)]" : "shadow-[5px_10px_16px_rgba(0,0,0,.55)]"
                }`}
                style={{ rotate: drag?.id === it.id ? "0deg" : `${tilt}deg` }}
              >
                {it.kind === "evidence" ? <EvidencePolaroid e={it.e} n={it.n} /> : <StickyNote h={it.h} onRemove={() => onRemoveHypothesis(it.h.id)} />}
              </div>
              <Pushpin className="-top-4 left-[82px] z-20 w-9" />
            </div>
          );
        })}

        {/* нитки поверх карточек, от булавки к булавке, с провисанием */}
        <svg className="pointer-events-none absolute inset-0 z-20 h-full w-full">
          <defs>
            <filter id="thread-shadow" x="-10%" y="-10%" width="120%" height="140%">
              <feDropShadow dx="1.5" dy="3" stdDeviation="1.5" floodColor="#000" floodOpacity=".55" />
            </filter>
          </defs>
          {links.map(([a, b]) => {
            const pa = posById.get(a)!;
            const pb = posById.get(b)!;
            const ax = pa.x + PIN.x, ay = pa.y + PIN.y, bx = pb.x + PIN.x, by = pb.y + PIN.y;
            const sag = Math.min(90, Math.hypot(bx - ax, by - ay) * 0.12);
            const d = `M${ax},${ay} Q${(ax + bx) / 2},${Math.max(ay, by) + sag} ${bx},${by}`;
            return (
              <g key={`${a}-${b}`}>
                <path d={d} stroke="#c4161c" strokeWidth={2.4} fill="none" filter="url(#thread-shadow)" />
                <path
                  d={d}
                  stroke="transparent"
                  strokeWidth={14}
                  fill="none"
                  className="pointer-events-auto cursor-pointer"
                  onDoubleClick={() => removeLink(a, b)}
                >
                  <title>Двойной клик — убрать нитку</title>
                </path>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

function EvidencePolaroid({ e, n }: { e: Evidence; n: number }) {
  const Ico = ICONS[n % ICONS.length];
  return (
    <div className="bg-[#f7f2e6] p-2 pb-3">
      <div className="relative grid aspect-[4/3] place-items-center overflow-hidden bg-[#2b2017] text-[#f0e2c6]">
        {e.image ? (
          <Image src={e.image} alt="" fill sizes="190px" className="pointer-events-none object-cover sepia-[.3]" />
        ) : (
          <Ico size={54} weight="duotone" />
        )}
        <span className="absolute left-1.5 top-1.5 rounded-sm bg-red px-1.5 text-[10px] font-bold text-white">#{n + 1}</span>
      </div>
      <div className="mt-1.5 font-hand text-[21px] font-bold leading-6 text-ink">{e.title}</div>
      <div className="text-[11.5px] leading-snug text-ink-soft">{e.description}</div>
    </div>
  );
}

function StickyNote({ h, onRemove }: { h: Hypothesis; onRemove: () => void }) {
  return (
    <div className="min-h-[120px] bg-[#f3dc8a] px-3.5 pb-3 pt-5 [background-image:linear-gradient(180deg,rgba(0,0,0,.05),transparent_30%)]">
      <div className="font-hand text-[23px] font-bold leading-6 text-ink">{h.title}</div>
      {h.text && <div className="mt-1 font-hand text-[19px] leading-5 text-ink/75">{h.text}</div>}
      <button
        onClick={onRemove}
        className="absolute bottom-1.5 right-1.5 rounded p-1 text-ink/40 opacity-0 transition hover:text-red group-hover:opacity-100"
        aria-label="Удалить записку"
      >
        <Trash size={15} />
      </button>
    </div>
  );
}
