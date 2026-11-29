"use client";

import { useEffect, useRef, useState } from "react";
import type { PublicCaseStage } from "@lastcase/shared";

const TILTS = [-3, 2, -1.5, 3, -2, 1.5, -2.5];
/** Расстояние от верха карточки до центра булавки, px */
const PIN_OFFSET = 9;

/** Точка булавки этапа i в процентах от размера доски */
function pinPosition(i: number, n: number) {
  return { x: ((i + 0.5) / n) * 100, y: i % 2 === 0 ? 22 : 52 };
}

/**
 * Доска улик: решённый этап = карточка на доске + красная нитка к предыдущей.
 * Все этапы решены → штамп CASE CLOSED.
 * Текст карточек берётся из этапов, так что доска подходит под любой сюжет.
 */
export function EvidenceBoard({
  stages,
  solved,
}: {
  stages: PublicCaseStage[];
  /** Сколько этапов решено (по порядку) */
  solved: number;
}) {
  const n = stages.length;
  const closed = n > 0 && solved >= n;

  // нитки рисуем в реальных пикселях, чтобы линия не искажалась
  const boardRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = boardRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) =>
      setSize({ w: e.contentRect.width, h: e.contentRect.height }),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const px = (p: { x: number; y: number }) => ({ x: (p.x / 100) * size.w, y: (p.y / 100) * size.h });

  return (
    <div
      ref={boardRef}
      className="relative aspect-[16/7] w-full overflow-hidden border border-line bg-paper-2"
    >
      {stages.map((s, i) => {
        const p = pinPosition(i, n);
        const isSolved = i < solved;
        return (
          <div
            key={s.id}
            className="absolute w-[18%] min-w-28"
            style={{ left: `${p.x}%`, top: `${p.y}%`, transform: `translate(-50%, -${PIN_OFFSET}px)` }}
          >
            {isSolved ? (
              <div
                className="animate-pin relative bg-paper px-3 pb-3 pt-5 shadow-[2px_3px_0_rgba(0,0,0,.15)]"
                style={{ ["--tilt" as string]: `${TILTS[i % TILTS.length]}deg` }}
              >
                <div className="text-[10px] uppercase tracking-widest text-ink-soft">
                  Улика {String(i + 1).padStart(2, "0")}
                </div>
                <div className="font-display text-base uppercase leading-tight">{s.title}</div>
              </div>
            ) : (
              <div className="flex h-16 items-center justify-center border border-dashed border-line text-ink-soft">
                ?
              </div>
            )}
          </div>
        );
      })}

      {/* нитки поверх карточек, от булавки к булавке */}
      {size.w > 0 && (
        <svg
          className="pointer-events-none absolute inset-0"
          width={size.w}
          height={size.h}
          aria-hidden
        >
          {stages.slice(1, solved).map((s, k) => {
            const a = px(pinPosition(k, n));
            const b = px(pinPosition(k + 1, n));
            return (
              <line
                key={s.id}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                pathLength={1}
                strokeDasharray="1 1"
                style={{ ["--len" as string]: 1 }}
                className="animate-thread stroke-red"
                strokeWidth={1.5}
              />
            );
          })}
          {stages.slice(0, solved).map((s, i) => {
            const p = px(pinPosition(i, n));
            return <circle key={s.id} cx={p.x} cy={p.y} r={5} className="animate-pin fill-red" />;
          })}
        </svg>
      )}

      {closed && (
        <div className="animate-stamp absolute left-1/2 top-1/2 border-4 border-red px-6 py-2 font-display text-4xl uppercase tracking-[0.2em] text-red sm:text-6xl">
          Case closed
        </div>
      )}
    </div>
  );
}
