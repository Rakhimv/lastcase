"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import * as admin from "@/lib/admin";
import { getCurrentUser } from "@/lib/auth-session";
import { DraftError } from "@/lib/case-drafts";

/** Пустая строка — получилось, иначе текст ошибки */
async function asAdmin(work: (adminId: string) => Promise<void>): Promise<string> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") return "Нужна роль админа.";
  try {
    await work(user.id);
    return "";
  } catch (error) {
    if (error instanceof DraftError) return error.message;
    console.error(error);
    return "Не получилось. Попробуйте ещё раз.";
  }
}

function refreshCase(caseId: string) {
  revalidatePath("/admin", "layout");
  revalidatePath("/author/cases");
  revalidatePath("/cases");
  revalidatePath(`/case/${caseId}`);
}

export async function setRoleAction(userId: string, role: admin.Role) {
  return asAdmin(async (adminId) => {
    await admin.setRole(adminId, userId, role);
    revalidatePath("/admin/users");
  });
}

export async function setBlockedAction(userId: string, blocked: boolean) {
  return asAdmin(async (adminId) => {
    await admin.setBlocked(adminId, userId, blocked);
    revalidatePath("/admin/users");
  });
}

export async function approveCaseAction(caseId: string, version: string) {
  return asAdmin(async () => {
    await admin.approveCase(caseId, version);
    refreshCase(caseId);
  });
}

export async function returnCaseAction(caseId: string, note: string) {
  return asAdmin(async () => {
    await admin.returnCase(caseId, note);
    refreshCase(caseId);
  });
}
