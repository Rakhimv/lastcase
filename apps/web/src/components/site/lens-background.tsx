"use client";

import { useEffect, useRef } from "react";

const R = 210; // радиус луча, px
const ZOOM = 1.14; // увеличение под лупой

/**
 * Фон главной: тёмная комната, а под курсором — луч фонарика-лупы,
 * в котором видно детали и они чуть увеличены. Луч догоняет курсор с инерцией.
 * На тач-устройствах луч сам медленно бродит по экрану.
 */
export function LensBackground({ src }: { src: string }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const touch = window.matchMedia("(hover: none)").matches;

    const target = { x: innerWidth * 0.7, y: innerHeight * 0.35 };
    const pos = { ...target };
    let frame = 0;
    let wander = touch;
    const t0 = performance.now();

    const tick = (t: number) => {
      if (wander) {
        const s = (t - t0) / 1000;
        target.x = innerWidth * (0.5 + 0.38 * Math.sin(s * 0.23));
        target.y = innerHeight * (0.45 + 0.3 * Math.sin(s * 0.31 + 1));
      }
      const k = reduce ? 1 : 0.14;
      pos.x += (target.x - pos.x) * k;
      pos.y += (target.y - pos.y) * k;
      el.style.setProperty("--lx", `${pos.x.toFixed(1)}px`);
      el.style.setProperty("--ly", `${pos.y.toFixed(1)}px`);
      frame = requestAnimationFrame(tick);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      wander = false;
      target.x = e.clientX;
      target.y = e.clientY;
      el.dataset.on = "1";
    };
    const onLeave = () => delete el.dataset.on;

    frame = requestAnimationFrame(tick);
    if (touch) el.dataset.on = "1";
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div ref={root} aria-hidden className="lens-bg fixed inset-0 -z-10 overflow-hidden" style={{ "--lr": `${R}px`, "--lz": ZOOM } as React.CSSProperties}>
      {/* тёмная комната */}
      <div className="lens-layer brightness-[.3] saturate-[.7]" style={{ backgroundImage: `url(${src})` }} />
      {/* то, что видно в луче: ярче и чуть крупнее */}
      <div className="lens-lit">
        <div className="lens-layer lens-zoom" style={{ backgroundImage: `url(${src})` }} />
      </div>
      {/* блик и ободок стекла */}
      <div className="lens-ring" />
      {/* виньетка, чтобы края не спорили с контентом */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,.55))]" />
    </div>
  );
}
