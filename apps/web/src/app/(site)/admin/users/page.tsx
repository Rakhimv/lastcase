import type { Metadata } from "next";
import Form from "next/form";
import { AdminShell } from "@/components/admin/admin-shell";
import { UserList } from "@/components/admin/user-list";
import { listUsers } from "@/lib/admin";
import { requireAdmin } from "@/lib/require-admin";

export const metadata: Metadata = { title: "Пользователи — админка LastCase" };

export default function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  return (
    <AdminShell current="users">
      <Users searchParams={searchParams} />
    </AdminShell>
  );
}

async function Users({ searchParams }: Pick<PageProps<"/admin/users">, "searchParams">) {
  const admin = await requireAdmin();
  const { q } = await searchParams;
  const search = typeof q === "string" ? q : "";
  const { users, total } = await listUsers(search);

  return (
    <>
      <Form action="/admin/users" className="panel flex flex-wrap items-center gap-3 p-4">
        <input key={search} name="q" type="search" defaultValue={search} placeholder="Поиск по почте" aria-label="Поиск по почте" className="field min-w-[200px] flex-1" />
        <button className="btn min-h-11">Найти</button>
      </Form>
      <p className="mt-4 text-[15px] text-[#f4ead8]/70">
        {total ? `Найдено: ${total}` : "Никого не нашли."}
        {total > users.length && `, показаны последние ${users.length}. Уточните поиск, чтобы увидеть остальных.`}
      </p>
      {users.length > 0 && <UserList users={users} selfId={admin.id} />}
    </>
  );
}
