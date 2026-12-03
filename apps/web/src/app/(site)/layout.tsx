import Image from "next/image";
import Link from "next/link";
import { Play } from "@phosphor-icons/react/dist/ssr";
import { SiteNav } from "@/components/site/site-nav";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-x-clip">
      <div className="fixed inset-0 -z-10">
        <Image src="/assets/bg-office.webp" alt="" fill priority sizes="100vw" className="scale-105 object-cover blur-[2px] brightness-110" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_60%_30%,rgba(40,24,12,.1),rgba(12,7,3,.7)_80%)]" />
      </div>

      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#17100b]/90 backdrop-blur">
        <div className="mx-auto flex h-[68px] w-full max-w-6xl items-center justify-between gap-4 px-6">
          <Link href="/" aria-label="LastCase — главная">
            <Image src="/assets/logo.webp" alt="LastCase" width={600} height={421} priority className="h-[54px] w-auto" />
          </Link>
          <SiteNav />
          <Link href="/cases" className="btn">
            <Play size={15} weight="fill" /> Играть
          </Link>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-white/10 bg-[#17100b]/90">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-10 gap-y-3 px-6 py-4 text-sm text-[#f4ead8]/75">
          <Image src="/assets/logo.webp" alt="" width={600} height={421} className="h-10 w-auto" />
          <Link href="/#how" className="hover:text-white">Как играть</Link>
          <Link href="/cases" className="hover:text-white">Дела</Link>
          <Link href="/#authors" className="hover:text-white">Для авторов</Link>
        </div>
      </footer>
    </div>
  );
}
