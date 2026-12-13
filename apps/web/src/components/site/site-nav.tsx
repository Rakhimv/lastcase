"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const LINKS = [
  { href: "/", label: "Главная" },
  { href: "/#how", label: "Как играть" },
  { href: "/cases", label: "Дела" },
  { href: "/#authors", label: "Для авторов" },
];

// якоря главной, за которыми следим при прокрутке
const ANCHORS = ["how", "authors"];

/** Какой якорь сейчас на экране: последний, чей верх выше середины окна */
function useActiveAnchor(enabled: boolean) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.45;
      let current: string | null = null;
      for (const id of ANCHORS) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top < line) current = id;
      }
      // в самом низу страницы подсвечиваем последний якорь
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = ANCHORS.at(-1)!;
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [enabled]);
  // вне главной якорей нет — значение игнорируем
  return enabled ? active : null;
}

export function SiteNav() {
  const pathname = usePathname();
  const anchor = useActiveAnchor(pathname === "/");
  const current = pathname === "/" && anchor ? `/#${anchor}` : pathname;

  return (
    <nav className="hidden items-center gap-9 text-[15px] text-[#f4ead8]/85 md:flex">
      {LINKS.map((l) => {
        const active = l.href === current;
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={`border-b-2 pb-1 transition-colors duration-200 hover:text-white ${active ? "border-red text-white" : "border-transparent"}`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Меню для телефона: кнопка-бургер и выпадающий список разделов */
export function MobileMenu({ account }: { account: { href: string; label: string } }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  // перешли на другую страницу — закрываем меню
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  return (
    <div className="md:hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        className="btn-icon !h-10 !w-10 !rounded-full"
        aria-label={open ? "Закрыть меню" : "Открыть меню"}
        aria-expanded={open}
      >
        <span className="relative block h-3 w-4">
          <i className={`absolute left-0 h-0.5 w-4 rounded bg-current transition-all duration-200 ${open ? "top-[5px] rotate-45" : "top-0"}`} />
          <i className={`absolute left-0 top-[5px] h-0.5 w-4 rounded bg-current transition-opacity duration-200 ${open ? "opacity-0" : ""}`} />
          <i className={`absolute left-0 h-0.5 w-4 rounded bg-current transition-all duration-200 ${open ? "top-[5px] -rotate-45" : "top-[10px]"}`} />
        </span>
      </button>
      {open && (
        <nav className="animate-fade absolute inset-x-0 top-full border-b border-white/10 bg-[#100c0b]/95 px-6 py-3 backdrop-blur">
          {[...LINKS, account].map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="block border-b border-white/5 py-3 text-[16px] text-[#f4ead8]/90 last:border-0"
            >
              {l.label}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
