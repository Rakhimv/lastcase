"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

/** отступ от краёв окна в развёрнутом виде — совпадает с inset-6 */
const GAP = 24;

/** Блок, который плавно разворачивается на весь экран; на его месте остаётся пустой слот той же высоты */
export function Expandable({ expanded, className = "", children }: { expanded: boolean; className?: string; children: ReactNode }) {
  const slot = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const was = useRef(expanded);
  const [height, setHeight] = useState<number>();

  useLayoutEffect(() => {
    if (was.current === expanded) return;
    was.current = expanded;
    const s = slot.current!;
    const el = box.current!;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const frame = (top: number, left: number, width: number, h: number) => ({
      position: "fixed",
      zIndex: 40,
      top: `${top}px`,
      left: `${left}px`,
      width: `${width}px`,
      height: `${h}px`,
    });
    const r = s.getBoundingClientRect();
    const small = frame(r.top, r.left, r.width, r.height);
    const view = document.documentElement;
    const full = frame(GAP, GAP, view.clientWidth - GAP * 2, view.clientHeight - GAP * 2);
    const anim = el.animate(expanded ? [small, full] : [full, small], { duration: 280, easing: "cubic-bezier(.2,.8,.2,1)" });
    return () => anim.cancel();
  }, [expanded]);

  // высоту запоминаем, пока блок ещё свёрнут
  useLayoutEffect(() => {
    if (expanded) return;
    const ro = new ResizeObserver(() => setHeight(box.current!.offsetHeight));
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, [expanded]);

  return (
    <div ref={slot} className={`flex flex-col ${className}`} style={expanded ? { minHeight: height } : undefined}>
      <div ref={box} className={expanded ? "fixed inset-6 z-40 flex flex-col" : "flex flex-1 flex-col"}>
        {children}
      </div>
    </div>
  );
}
