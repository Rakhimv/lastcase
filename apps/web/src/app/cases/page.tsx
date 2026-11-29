import Link from "next/link";
import { Difficulty } from "@/components/difficulty";
import { mockCases } from "@/lib/mock-cases";

export default function CasesPage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <h1 className="font-display text-4xl uppercase tracking-wide">Дела</h1>
      <ul className="mt-10 divide-y divide-line border-y border-line">
        {mockCases.map((c) => (
          <li key={c.slug}>
            <Link
              href={`/case/${c.slug}`}
              className="group grid grid-cols-[6rem_1fr_auto] items-baseline gap-6 py-6"
            >
              <span className="text-xs uppercase tracking-widest text-ink-soft">#{c.caseNumber}</span>
              <span>
                <span className="font-display text-2xl uppercase group-hover:text-red">{c.title}</span>
                <span className="mt-2 block text-xs uppercase tracking-widest text-ink-soft">
                  {c.topics.join(" · ")} · ~{c.estimatedMinutes} мин
                </span>
              </span>
              <Difficulty level={c.difficulty} />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
