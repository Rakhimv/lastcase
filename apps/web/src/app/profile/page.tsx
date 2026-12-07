import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth-session";
import { logoutAction } from "./actions";

async function ProfileDetails() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
  <>
    <p>Вы вошли как {user.email}</p>

    <form action={logoutAction} className="mt-6">
      <button
        type="submit"
        className="rounded border px-4 py-2"
      >
        Выйти
      </button>
    </form>
  </>
);
}

export default function ProfilePage() {
  return (
    <main className="mx-auto max-w-md px-6 py-16">
      <h1 className="mb-6 text-3xl font-bold">Мой профиль</h1>

      <Suspense fallback={<p>Проверяем сессию…</p>}>
        <ProfileDetails />
      </Suspense>
    </main>
  );
}