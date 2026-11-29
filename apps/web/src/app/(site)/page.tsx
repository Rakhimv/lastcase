import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function Home() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-24">
      <span className="rounded bg-red-deep px-2 py-0.5 text-xs font-semibold uppercase tracking-wider">
        SQL detective game
      </span>
      <h1 className="mt-6 max-w-3xl text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
        Каждое дело — база данных. Каждая улика — запрос.
      </h1>
      <p className="mt-6 max-w-xl text-muted">
        Читаешь бриф, смотришь схему, пишешь SQL. Улика за уликой выходишь на того, кто это сделал.
      </p>
      <Link
        href="/cases"
        className="mt-10 inline-flex items-center gap-2 rounded-lg bg-red px-5 py-3 font-medium hover:brightness-110"
      >
        Открыть дела <ArrowRight size={18} />
      </Link>
    </div>
  );
}
