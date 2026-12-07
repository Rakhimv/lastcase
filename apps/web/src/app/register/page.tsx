import { AccountCard } from "@/components/account-card";
import { AccountForm } from "@/components/account-form";
import { registerAction } from "./actions";

export default function RegisterPage() {
  return (
    <AccountCard title="Регистрация">
      <AccountForm mode="register" action={registerAction} />
    </AccountCard>
  );
}