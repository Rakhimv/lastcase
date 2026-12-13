import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "./auth-session";

/** Для страниц админки: чужим они отвечают 404, будто их нет */
export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "admin") notFound();
  return user;
}
