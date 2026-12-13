"use client";

import { useState, useTransition } from "react";
import { setBlockedAction, setRoleAction } from "@/app/(site)/admin/actions";
import type { AdminUser, Role } from "@/lib/admin";

const ROLES: { id: Role; label: string }[] = [
  { id: "player", label: "Только игрок" },
  { id: "author", label: "Автор" },
  { id: "admin", label: "Админ" },
];

export function UserList({ users, selfId }: { users: AdminUser[]; selfId: string }) {
  return (
    <ul className="panel mt-3 divide-y divide-paper-line">
      {users.map((user) => (
        <UserRow key={user.id} user={user} self={user.id === selfId} />
      ))}
    </ul>
  );
}

function UserRow({ user, self }: { user: AdminUser; self: boolean }) {
  const [pending, start] = useTransition();
  const [problem, setProblem] = useState("");
  // выдача админки и блокировка требуют второго нажатия
  const [asking, setAsking] = useState<"admin" | "block" | null>(null);

  const send = (work: () => Promise<string>) => {
    setAsking(null);
    start(async () => setProblem(await work().catch(() => "Нет связи с сервером.")));
  };

  return (
    <li className="p-4 sm:px-5">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <div className="min-w-[220px] flex-1">
          <p className="break-all font-bold">
            {user.email}
            {self && <span className="ml-2 font-normal text-ink-soft">это вы</span>}
            {user.blocked && <span className="ml-2 rounded-full bg-red px-2.5 py-0.5 text-[13px] text-white">Заблокирован</span>}
          </p>
          <p className="mt-1 text-sm text-ink-soft">
            С {user.createdAt}, дел: {user.cases}, опубликовано: {user.published}
          </p>
        </div>
        <select
          aria-label={`Роль ${user.email}`}
          className="field !w-auto"
          value={user.role}
          disabled={self || pending}
          onChange={(event) => {
            const role = event.target.value as Role;
            if (role === "admin") setAsking("admin");
            else send(() => setRoleAction(user.id, role));
          }}
        >
          {ROLES.map((role) => <option key={role.id} value={role.id} className="bg-[#1c1513]">{role.label}</option>)}
        </select>
        <button
          type="button"
          className="btn-ghost min-w-[150px]"
          disabled={self || pending || (user.role === "admin" && !user.blocked)}
          title={user.role === "admin" && !self ? "Сначала смените роль" : undefined}
          onClick={() => (user.blocked ? send(() => setBlockedAction(user.id, false)) : setAsking("block"))}
        >
          {user.blocked ? "Разблокировать" : "Заблокировать"}
        </button>
      </div>
      {asking && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[15px]">
          <span>{asking === "admin" ? "Сделать админом? Он сможет всё то же, что и вы." : "Заблокировать? Вход закроется сразу, опубликованные дела останутся."}</span>
          <button type="button" className="btn btn-sm" onClick={() => send(() => (asking === "admin" ? setRoleAction(user.id, "admin") : setBlockedAction(user.id, true)))}>
            {asking === "admin" ? "Сделать админом" : "Заблокировать"}
          </button>
          <button type="button" autoFocus className="btn-ghost" onClick={() => setAsking(null)}>Отмена</button>
        </div>
      )}
      {problem && <p role="alert" className="mt-2 text-[15px] font-semibold text-[#ff6a5f]">{problem}</p>}
    </li>
  );
}
