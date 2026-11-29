import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function Panel({
  icon: Icon,
  title,
  action,
  children,
  className = "",
  iconClass = "text-muted",
}: {
  icon: LucideIcon;
  title: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  iconClass?: string;
}) {
  return (
    <section
      className={`texture-grain flex flex-col rounded-xl border border-border bg-panel ${className}`}
    >
      <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <h2 className="flex items-center gap-2 text-[13px] font-semibold">
          <Icon size={16} className={iconClass} />
          {title}
        </h2>
        {action}
      </header>
      <div className="flex-1 p-4">{children}</div>
    </section>
  );
}
