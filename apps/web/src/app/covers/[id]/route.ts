import { caseIdPattern } from "@/lib/published-cases";
import { getMetaPool } from "@/lib/meta-db";

export async function GET(_request: Request, { params }: RouteContext<"/covers/[id]">) {
  const { id } = await params;
  if (!caseIdPattern.test(id)) return new Response(null, { status: 404 });
  const { rows: [row] } = await getMetaPool().query<{ cover_webp: Buffer }>(
    `SELECT cover_webp FROM cases WHERE id = $1 AND status = 'published'
     AND cover_webp IS NOT NULL`, [id],
  );
  if (!row) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(row.cover_webp), {
    headers: { "Content-Type": "image/webp", "X-Content-Type-Options": "nosniff" },
  });
}
