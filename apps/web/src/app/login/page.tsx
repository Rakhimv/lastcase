import { AccountCard } from "@/components/account-card";
import { AccountForm } from "@/components/account-form";
import { loginAction } from "./actions";

export default function LoginPage() {
  return (
    <AccountCard title="Вход в LastCase">
      <AccountForm mode="login" action={loginAction} />
    </AccountCard>
  );
}