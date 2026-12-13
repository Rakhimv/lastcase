/** Состояние формы входа и регистрации: что не так, в каком поле и какую почту вернуть */
export type AuthFormState = {
  error: string;
  field?: "email" | "password";
  email: string;
};

export const SERVER_ERROR = "Сервер не отвечает. Попробуйте ещё раз через минуту.";
