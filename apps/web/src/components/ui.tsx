"use client";

import { useEffect, type ReactNode } from "react";
import { X } from "@phosphor-icons/react";

export function Modal({
  open,
  onClose,
  title,
  children,
  width = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  width?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="animate-fade fixed inset-0 z-50 grid grid-cols-[minmax(0,1fr)] place-items-center overflow-y-auto bg-black/70 p-3 backdrop-blur-[2px] sm:p-4" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal
        // окно не шире экрана: на телефоне содержимое прокручивается внутри
        className={`panel animate-pop relative w-full min-w-0 ${width} max-h-[calc(100dvh-1.5rem)] overflow-y-auto p-4 sm:p-6`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h3 className="font-display text-xl font-extrabold">{title}</h3>
          <button onClick={onClose} className="text-ink-soft hover:text-ink" aria-label="Закрыть">
            <X size={20} weight="bold" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export type ToastKind = "info" | "success" | "error";

export function Toast({ toast }: { toast: { id: number; text: string; kind: ToastKind } | null }) {
  if (!toast) return null;
  const color =
    toast.kind === "success" ? "border-green" : toast.kind === "error" ? "border-red" : "border-gold";
  return (
    <div className="pointer-events-none fixed left-1/2 top-5 z-[60] -translate-x-1/2">
      <div key={toast.id} className={`panel animate-pop border-l-4 ${color} px-5 py-3 text-sm font-medium`}>
        {toast.text}
      </div>
    </div>
  );
}
