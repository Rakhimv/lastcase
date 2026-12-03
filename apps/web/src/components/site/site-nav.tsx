"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Главная" },
  { href: "/#how", label: "Как играть" },
  { href: "/cases", label: "Дела" },
  { href: "/#authors", label: "Для авторов" },
];

export function SiteNav() {
  const pathname = usePathname();
  return (
    <nav className="hidden items-center gap-9 text-[15px] text-[#f4ead8]/85 md:flex">
      {LINKS.map((l) => {
        const active = l.href === pathname;
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={`border-b-2 pb-1 hover:text-white ${active ? "border-red font-bold text-white" : "border-transparent"}`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
