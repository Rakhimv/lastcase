import Image from "next/image";
import Link from "next/link";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="relative isolate flex min-h-screen flex-col">
      <div className="fixed inset-0 -z-10">
        <Image src="/assets/bg-office.webp" alt="" fill priority sizes="100vw" className="scale-105 object-cover blur-[2px] brightness-110" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_60%_40%,rgba(40,24,12,.1),rgba(12,7,3,.7)_80%)]" />
      </div>
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
        <Link href="/">
          <Image src="/assets/logo.webp" alt="LastCase" width={600} height={421} priority className="h-14 w-auto" />
        </Link>
        <nav className="text-[15px] font-medium text-[#f4ead8]/85">
          <Link href="/cases" className="hover:text-white">
            Дела
          </Link>
        </nav>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
