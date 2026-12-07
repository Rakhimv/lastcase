import Image from "next/image";
import Link from "next/link";
import { Play } from "@phosphor-icons/react/dist/ssr";
import { LensBackground } from "@/components/site/lens-background";
import { SiteNav } from "@/components/site/site-nav";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-x-clip">
      <LensBackground src="/assets/bg-wall.webp" />

      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#100c0b]/90 backdrop-blur">
        <div className="mx-auto flex h-[76px] w-full max-w-6xl items-center justify-between gap-4 px-6">
          <Link href="/" aria-label="LastCase — главная">
            <Image src="/assets/logo-wide.webp" alt="LastCase" width={737} height={200} priority className="h-[50px] w-auto" />
          </Link>
          <SiteNav />
          <div className="flex shrink-0 items-center gap-3 sm:gap-5">
            <Link
              href="/profile"
              className="text-sm font-semibold text-[#f4ead8] hover:text-white hover:underline"
            >
              Аккаунт
            </Link>

            <Link href="/cases" className="btn">
              <Play size={15} weight="fill" /> Играть
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-white/10 bg-[#100c0b]/90">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-10 gap-y-3 px-6 py-4 text-sm text-[#f4ead8]/75">
          <Image src="/assets/logo-wide.webp" alt="" width={737} height={200} className="h-9 w-auto" />
          <Link href="/#how" className="hover:text-white">Как играть</Link>
          <Link href="/cases" className="hover:text-white">Дела</Link>
          <Link href="/#authors" className="hover:text-white">Для авторов</Link>
        </div>
      </footer>
    </div>
  );
}
