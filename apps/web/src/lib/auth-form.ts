/** Состояние формы входа и регистрации: что не так, в каком поле и какую почту вернуть */
export type AuthFormState = {
  error: string;
  field?: "email" | "password";
  email: string;
};

/** Куда вернуть после входа. Только адреса нашего сайта, чтобы ссылкой на вход нельзя было увести на чужой */
export function safeNext(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/")) return "/profile";
  const base = "http://lastcase.invalid";
  const url = URL.canParse(value, base) ? new URL(value, base) : null;
  if (url?.origin !== base || url.pathname.startsWith("//")) return "/profile";
  return url.pathname + url.search;
}

export const SERVER_ERROR = "Сервер не отвечает. Попробуйте ещё раз через минуту.";
