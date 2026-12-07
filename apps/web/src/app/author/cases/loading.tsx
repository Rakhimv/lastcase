import { AccountCard } from "@/components/account-card";

export default function Loading() {
  return (
    <AccountCard title="Мастерская">
      <p role="status" className="text-ink-soft">
        Загружаем черновик…
      </p>
    </AccountCard>
  );
}