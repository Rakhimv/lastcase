import { getCaseForReview } from "@/lib/admin";
import { getCurrentUser } from "@/lib/auth-session";
import { getMetaPool } from "@/lib/meta-db";

/** Обложка дела на проверке — только админу */
export async function GET(_request: Request, { params }: RouteContext<"/admin/cases/[id]/cover">) {
  const user = await getCurrentUser();
  const { id } = await params;
  if (user?.role !== "admin" || !(await getCaseForReview(id))) return new Response(null, { status: 404 });
  const { rows: [row] } = await getMetaPool().query<{ cover: Buffer | null }>("SELECT cover_webp AS cover FROM cases WHERE id = $1", [id]);
  if (!row?.cover) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(row.cover), {
    headers: { "Content-Type": "image/webp", "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-cache" },
  });
}
