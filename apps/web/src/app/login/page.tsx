import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AccountCard } from "@/components/account-card";
import { AccountForm } from "@/components/account-form";
import { safeNext } from "@/lib/auth-form";
import { getViewer } from "@/lib/auth-session";
import { loginAction } from "./actions";

export const metadata: Metadata = { title: "Вход — LastCase" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AccountCard title="Вход в LastCase">
      <Suspense fallback={<p role="status">Загружаем…</p>}>
        <Login searchParams={searchParams} />
      </Suspense>
    </AccountCard>
  );
}

async function Login({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const next = safeNext((await searchParams).next);
  // уже вошли — форма не нужна
  if (await getViewer()) redirect(next);
  return <AccountForm mode="login" action={loginAction} next={next} />;
}
