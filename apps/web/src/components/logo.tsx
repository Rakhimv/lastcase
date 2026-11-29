import Link from "next/link";
import { Fingerprint } from "lucide-react";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <span className="grid h-9 w-9 place-items-center rounded-lg bg-red/15 text-red">
        <Fingerprint size={20} />
      </span>
      <span className="leading-tight">
        <span className="block text-[15px] font-bold tracking-tight">
          Last<span className="text-red">Case</span>
        </span>
        <span className="block text-[11px] text-muted">SQL. Раскрой дело.</span>
      </span>
    </Link>
  );
}
