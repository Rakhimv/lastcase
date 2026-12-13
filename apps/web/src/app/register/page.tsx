import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AccountCard } from "@/components/account-card";
import { AccountForm } from "@/components/account-form";
import { safeNext } from "@/lib/auth-form";
import { getViewer } from "@/lib/auth-session";
import { registerAction } from "./actions";

export const metadata: Metadata = { title: "Регистрация — LastCase" };

export default function RegisterPage({ searchParams }: PageProps<"/register">) {
  return (
    <AccountCard title="Регистрация">
      <Suspense fallback={<p role="status">Загружаем…</p>}>
        <Register searchParams={searchParams} />
      </Suspense>
    </AccountCard>
  );
}

async function Register({ searchParams }: Pick<PageProps<"/register">, "searchParams">) {
  const next = safeNext((await searchParams).next);
  // уже вошли — форма не нужна
  if (await getViewer()) redirect(next);
  return <AccountForm mode="register" action={registerAction} next={next} />;
}
