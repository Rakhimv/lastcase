import { getMetaPool } from "./meta-db";
import { hashPassword } from "./password";

export async function registerUser(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();

  if (
    normalizedEmail.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
  ) {
    return { ok: false, field: "email", message: "Проверьте почту: нужен адрес вида name@mail.ru." } as const;
  }

  if (password.length < 8 || password.length > 128) {
    return { ok: false, field: "password", message: "Пароль должен быть от 8 до 128 символов." } as const;
  }

  const passwordHash = await hashPassword(password);

  const result = await getMetaPool().query<{ id: string }>(
    `INSERT INTO users (email, password_hash)
     VALUES ($1, $2)
     ON CONFLICT (lower(email)) DO NOTHING
     RETURNING id`,
    [normalizedEmail, passwordHash],
  );

  const user = result.rows[0];
  if (!user) {
    return { ok: false, field: "email", message: "Эта почта уже зарегистрирована. Войдите в аккаунт." } as const;
  }

  return { ok: true, userId: user.id } as const;
}