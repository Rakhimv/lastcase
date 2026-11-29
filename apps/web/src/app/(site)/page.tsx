import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { Pushpin, Scribble } from "@/components/decor";

export default function Home() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <div className="paper torn relative max-w-3xl rounded-none px-12 py-12">
        <Pushpin className="left-6 top-3 h-11 w-9" />
        <div className="font-display text-sm font-extrabold uppercase tracking-[0.25em] text-red">SQL detective game</div>
        <h1 className="mt-4 font-display text-5xl font-black leading-[1.05] tracking-tight sm:text-6xl">
          Каждое дело — база данных.
        </h1>
        <Scribble className="mt-1 h-4 w-80" />
        <p className="mt-6 max-w-xl text-[17px] leading-relaxed">
          Читаешь бриф, смотришь схему, пишешь SQL. Улика за уликой выходишь на того, кто это сделал.
        </p>
        <Link href="/cases" className="btn-red mt-8 inline-flex items-center gap-2 rounded-lg px-6 py-3 font-display font-extrabold">
          Открыть дела <ArrowRight size={18} weight="bold" />
        </Link>
      </div>
    </div>
  );
}
