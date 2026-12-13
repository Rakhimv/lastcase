import { getCurrentUser } from "@/lib/auth-session";
import { getCover } from "@/lib/case-drafts";

/** Обложка черновика — видна только автору. Опубликованные отдаёт /covers/[id] */
export async function GET(_request: Request, { params }: RouteContext<"/author/cases/[id]/cover">) {
  const user = await getCurrentUser();
  const cover = user && (await getCover(user.id, (await params).id));
  if (!cover) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(cover), {
    headers: { "Content-Type": "image/webp", "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-cache" },
  });
}
