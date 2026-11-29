import type { ReactNode } from "react";

export function PaperCard({
  icon,
  title,
  action,
  children,
  className = "",
  bodyClass = "px-4 pb-4",
}: {
  icon: ReactNode;
  title: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClass?: string;
}) {
  return (
    <section className={`paper relative flex min-h-0 flex-col ${className}`}>
      <header className="flex items-center justify-between gap-3 px-4 pb-2.5 pt-3.5">
        <h2 className="flex items-center gap-2.5 whitespace-nowrap font-display text-[17px] font-extrabold tracking-tight">
          {icon}
          {title}
        </h2>
        {action}
      </header>
      <div className={`min-h-0 flex-1 ${bodyClass}`}>{children}</div>
    </section>
  );
}
