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
