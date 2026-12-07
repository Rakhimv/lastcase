import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { AccountCard } from "@/components/account-card";
import { getCurrentUser } from "@/lib/auth-session";
import { CaseTitleForm } from "../case-title-form";

export default function NewCasePage() {
  return (
    <AccountCard title="Новое дело">
      <Suspense fallback={<p role="status">Загружаем форму…</p>}>
        <NewCaseForm />
      </Suspense>
    </AccountCard>
  );
}

async function NewCaseForm() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "author" && user.role !== "admin") notFound();

  return <CaseTitleForm />;
}
