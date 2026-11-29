import Link from "next/link";

export default function Home() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-20">
      <p className="text-xs uppercase tracking-[0.3em] text-red">SQL detective game</p>
      <h1 className="mt-4 max-w-3xl font-display text-5xl uppercase leading-[1.05] sm:text-7xl">
        Каждое дело — база данных.
        <br />
        Каждая улика — запрос.
      </h1>
      <p className="mt-8 max-w-xl text-ink-soft">
        Читаешь бриф, смотришь схему, пишешь SQL. Улика за уликой выходишь на того, кто это
        сделал.
      </p>

      <pre className="mt-10 max-w-xl border-l-2 border-red bg-paper-2 px-5 py-4 text-sm leading-relaxed">
        <span className="text-ink-soft">-- кто открыл номер 1208 после 22:00?</span>
        {"\n"}SELECT guest_id, opened_at{"\n"}FROM keycard_log{"\n"}WHERE room = &apos;1208&apos;
        {"\n"}  AND opened_at &gt; &apos;2026-03-15 22:00&apos;;
      </pre>

      <Link
        href="/cases"
        className="mt-10 inline-block border-2 border-ink px-6 py-3 font-display uppercase tracking-[0.2em] hover:bg-ink hover:text-paper"
      >
        Открыть дела →
      </Link>
    </div>
  );
}
