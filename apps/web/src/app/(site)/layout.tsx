import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Play } from "@phosphor-icons/react/dist/ssr";
import { LensBackground } from "@/components/site/lens-background";
import { MobileMenu, SiteNav } from "@/components/site/site-nav";
import { getViewer } from "@/lib/auth-session";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-x-clip">
      <LensBackground src="/assets/bg-wall.webp" />

      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#100c0b]/90 backdrop-blur">
        <div className="relative mx-auto flex h-[64px] w-full max-w-6xl md:h-[76px] items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" aria-label="LastCase — главная">
            <Image src="/assets/logo-wide.webp" alt="LastCase" width={737} height={200} priority className="h-10 w-auto md:h-[50px]" />
          </Link>
          {/* меню знает текущий адрес, а на страницах с [id] он известен только при запросе */}
          <Suspense fallback={<span />}><SiteNav /></Suspense>
          <div className="flex shrink-0 items-center gap-2 sm:gap-5">
            <Suspense fallback={null}><AccountLink /></Suspense>
            <Link href="/cases" className="btn">
              <Play size={15} weight="fill" /> Играть
            </Link>
            <Suspense fallback={null}><AccountMenu /></Suspense>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-white/10 bg-[#100c0b]/90">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-5 text-sm text-[#f4ead8]/75 sm:flex-row sm:items-center sm:gap-10 sm:px-6 sm:py-4">
          <Image src="/assets/logo-wide.webp" alt="" width={737} height={200} className="h-9 w-auto self-start sm:self-auto" />
          <div className="flex gap-6 sm:gap-10">
            <Link href="/#how" className="hover:text-white">Как играть</Link>
            <Link href="/cases" className="hover:text-white">Дела</Link>
            <Link href="/#authors" className="hover:text-white">Для авторов</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

const accountLink = async () => ((await getViewer()) ? { href: "/profile", label: "Профиль" } : { href: "/login", label: "Войти" });

async function AccountLink() {
  const { href, label } = await accountLink();
  return (
    <Link href={href} className="hidden text-sm font-semibold text-[#f4ead8] hover:text-white hover:underline md:block">
      {label}
    </Link>
  );
}

async function AccountMenu() {
  return <MobileMenu account={await accountLink()} />;
}
