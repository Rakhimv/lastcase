import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

type AccountCardProps = {
  title: string;
  children: ReactNode;
};

export function AccountCard({ title, children }: AccountCardProps) {
  return (
    <main
      className="grid min-h-svh place-items-center bg-cover bg-center px-4 py-10"
      style={{
        backgroundImage:
          "linear-gradient(90deg, rgb(18 12 8 / 55%), rgb(18 12 8 / 72%)), url('/assets/bg-office.webp')",
      }}
    >
      <div className="w-full max-w-[440px]">
        <Link
          href="/"
          aria-label="LastCase — на главную"
          className="mx-auto mb-6 block w-fit rounded focus-visible:outline-2 focus-visible:outline-white"
        >
          <Image
            src="/assets/logo-wide.webp"
            alt="LastCase"
            width={737}
            height={200}
            className="h-12 w-auto"
          />
        </Link>

        <section className="paper relative px-6 py-8 sm:px-10 sm:py-10">
          <div
            aria-hidden="true"
            className="absolute top-0 left-6 h-1 w-14 bg-red-deep sm:left-10"
          />
          <h1 className="mb-7 text-3xl font-extrabold tracking-tight">
            {title}
          </h1>
          {children}
        </section>
      </div>
    </main>
  );
}