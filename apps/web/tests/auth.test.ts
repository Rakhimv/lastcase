import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { readMigrations } from "../scripts/migrate.mjs";
import { registerAction } from "@/app/register/actions";
import { loginAction } from "@/app/login/actions";
import { changePasswordAction, logoutAction } from "@/app/(site)/profile/actions";
import { setBlockedAction, setRoleAction } from "@/app/(site)/admin/actions";
import { createAuthSession, getCurrentUser } from "@/lib/auth-session";
import { createToken, getTokenAuthor } from "@/lib/api-tokens";
import { hashPassword } from "@/lib/password";

const db = new PGlite();
const jar = new Map<string, string>();
const email = "author@example.org";
const password = "example-pass";
const state = { email: "", error: "" };
let ip = 0;
let author: string;
let admin: string;
let passwordHash: string;

// PGlite возвращает affectedRows, а pg — rowCount.
vi.mock("@/lib/meta-db", () => ({
  getMetaPool: () => ({
    async query(sql: string, params: unknown[]) {
      const { rows, affectedRows } = await db.query(sql, params);
      return { rows, rowCount: rows.length || affectedRows };
    },
  }),
}));

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": "192.0.2." + ip }),
  cookies: async () => ({
    get: (key: string) => ({ value: jar.get(key) }),
    set: (key: string, value: string) => jar.set(key, value),
    delete: (key: string) => jar.delete(key),
  }),
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => { throw new Error("redirect:" + path); },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

async function sessions() {
  const result = await db.query("SELECT user_id FROM auth_sessions WHERE user_id = $1", [author]);
  return result.rows.length;
}

beforeAll(async () => {
  for (const step of readMigrations()) await db.exec(step.sql);
  passwordHash = await hashPassword(password);
});

beforeEach(async () => {
  jar.clear();
  ip++; // Независимый лимит попыток для каждого теста.
  await db.exec("TRUNCATE users CASCADE");
  const { rows } = await db.query<{ id: string; role: string }>(
    `INSERT INTO users (email, password_hash, role)
     VALUES ($1, $2, 'author'), ('admin@example.org', $2, 'admin')
     RETURNING id, role`, [email, passwordHash],
  );
  author = rows.find(row => row.role === "author")!.id;
  admin = rows.find(row => row.role === "admin")!.id;
});

afterAll(async () => { await db.close(); });

test("регистрация нормализует почту, назначает роль автора и открывает сеанс", async () => {
  const data = form({ email: " New@Example.org ", password, next: "/case/last-commit" });
  await expect(registerAction(state, data)).rejects.toThrow("redirect:/case/last-commit");
  expect(await getCurrentUser()).toMatchObject({ email: "new@example.org", role: "author" });
});

test.each([
  ["invalid", password, "email"],
  ["AUTHOR@example.org", password, "email"],
  ["new@example.org", "1234567", "password"],
  ["new@example.org", "x".repeat(129), "password"],
])("регистрация отклоняет неверные данные, пример %#", async (address, pass, field) => {
  const data = form({ email: address, password: pass });
  expect(await registerAction(state, data)).toMatchObject({ field });
  expect((await db.query("SELECT id FROM users")).rows).toHaveLength(2);
  expect((await db.query("SELECT user_id FROM auth_sessions")).rows).toHaveLength(0);
});

test("вход с верным паролем и выход только из текущего сеанса", async () => {
  await createAuthSession(author);
  const first = jar.get("lc_auth")!;
  await expect(loginAction(state, form({ email, password }))).rejects.toThrow("redirect:/profile");
  expect(await sessions()).toBe(2);
  await expect(logoutAction()).rejects.toThrow("redirect:/login");
  expect(await getCurrentUser()).toBeNull();
  expect(await sessions()).toBe(1);
  jar.set("lc_auth", first);
  expect((await getCurrentUser())?.id).toBe(author);
});

test("неверный пароль не открывает сеанс", async () => {
  expect(await loginAction(state, form({ email, password: "incorrect" }))).toMatchObject({ field: "password" });
  expect(await sessions()).toBe(0);
});

test("после пяти ошибок шестая попытка входа ограничена", async () => {
  const data = form({ email: "unknown@example.org", password });
  for (let i = 0; i < 5; i++) expect((await loginAction(state, data)).field).toBe("email");
  expect((await loginAction(state, data)).error).toContain("Слишком много попыток");
});

test("просроченный сеанс не даёт доступа к профилю", async () => {
  await createAuthSession(author);
  await db.exec("UPDATE auth_sessions SET created_at = created_at - interval '8 days', expires_at = expires_at - interval '8 days'");
  expect(await getCurrentUser()).toBeNull();
});

test("смена пароля завершает все сеансы и разрешает вход только с новым паролем", async () => {
  await createAuthSession(author);
  await createAuthSession(author);
  const next = "another-pass";
  const data = form({ currentPassword: password, newPassword: next, confirmation: next });
  await expect(changePasswordAction("", data)).rejects.toThrow("redirect:/login");
  expect(await sessions()).toBe(0);
  expect((await loginAction(state, form({ email, password }))).field).toBe("password");
  await expect(loginAction(state, form({ email, password: next }))).rejects.toThrow("redirect:/profile");
  expect((await getCurrentUser())?.id).toBe(author);
});

test("автор не может выдать себе права администратора", async () => {
  await createAuthSession(author);
  expect(await setRoleAction(author, "admin")).toContain("Нужна роль");
  expect((await getCurrentUser())?.role).toBe("author");
});

test("администратор не может сменить себе роль или заблокировать себя", async () => {
  await createAuthSession(admin);
  expect(await setRoleAction(admin, "player")).toContain("Свою роль");
  expect(await setBlockedAction(admin, true)).toContain("Себя заблокировать нельзя");
  expect((await getCurrentUser())?.role).toBe("admin");
});

test("смена роли на игрока закрывает доступ по токену MCP", async () => {
  const token = await createToken(author, "Test");
  expect(await getTokenAuthor(token)).toBe(author);
  await createAuthSession(admin);
  expect(await setRoleAction(author, "player")).toBe("");
  expect(await getTokenAuthor(token)).toBeNull();
  expect(await setRoleAction(author, "author")).toBe("");
  expect(await getTokenAuthor(token)).toBe(author);
});

test("блокировка завершает сеансы автора, запрещает вход и доступ по токену", async () => {
  await createAuthSession(author);
  await createAuthSession(author);
  const token = await createToken(author, "Test");
  await createAuthSession(admin);
  expect(await setBlockedAction(author, true)).toBe("");
  expect(await sessions()).toBe(0);
  expect(await getTokenAuthor(token)).toBeNull();
  expect((await loginAction(state, form({ email, password }))).error).toContain("заблокирован");
  expect(await sessions()).toBe(0);
  expect(await setBlockedAction(author, false)).toBe("");
  expect(await sessions()).toBe(0);
  await expect(loginAction(state, form({ email, password }))).rejects.toThrow("redirect:/profile");
  expect((await getCurrentUser())?.id).toBe(author);
});
