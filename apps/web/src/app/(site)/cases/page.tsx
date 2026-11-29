import Link from "next/link";
import { Clock } from "lucide-react";
import { Difficulty } from "@/components/difficulty";
import { mockCases } from "@/lib/mock-cases";

export default function CasesPage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <h1 className="text-3xl font-bold tracking-tight">Дела</h1>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {mockCases.map((c) => (
          <Link
            key={c.slug}
            href={`/case/${c.slug}`}
            className="texture-grain group rounded-xl border border-border bg-panel p-5 transition hover:border-red/50"
          >
            <div className="flex items-center justify-between">
              <span className="rounded bg-red-deep px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
                Дело №{c.caseNumber}
              </span>
              <Difficulty level={c.difficulty} />
            </div>
            <h2 className="mt-4 text-xl font-semibold group-hover:text-red">{c.title}</h2>
            <p className="mt-2 line-clamp-2 text-sm text-muted">{c.brief}</p>
            <div className="mt-4 flex items-center gap-3 font-mono text-xs text-muted">
              <span>{c.topics.join(" · ")}</span>
              <span className="flex items-center gap-1">
                <Clock size={12} /> ~{c.estimatedMinutes} мин
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
