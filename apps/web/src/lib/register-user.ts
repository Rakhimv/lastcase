import { getMetaPool } from "./meta-db";
import { hashPassword } from "./password";

export async function registerUser(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();

  if (
    normalizedEmail.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
  ) {
    return { ok: false, message: "Введите корректный email." } as const;
  }

  if (password.length < 15 || password.length > 128) {
    return { ok: false, message: "Введите пароль длиной от 15 до 128 символов." } as const;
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
    return { ok: false, message: "Этот email уже зарегистрирован." } as const;
  }

  return { ok: true, userId: user.id } as const;
}