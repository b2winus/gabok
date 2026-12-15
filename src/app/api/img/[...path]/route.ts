import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";

/**
 * 공지·소식 사진 (비공개 버킷 post-images). 승인된 회원만,
 * 1시간짜리 서명 주소로 넘겨줌. 사진 주소: /api/img/<YYYY-MM>/<uuid>.jpg
 */
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/img/[...path]">) {
  const s = await getSession();
  if (!s || (!s.profile.approved && s.profile.role !== "admin")) return new NextResponse(null, { status: 401 });
  const { path } = await ctx.params;
  const key = path.join("/");
  if (!/^\d{4}-\d{2}\/[0-9a-f-]{36}\.(jpg|png|webp|gif)$/.test(key)) return new NextResponse(null, { status: 404 });
  const { data, error } = await createAdminClient().storage.from("post-images").createSignedUrl(key, 3600);
  if (error || !data) return new NextResponse(null, { status: 404 });
  return NextResponse.redirect(data.signedUrl, { status: 302, headers: { "Cache-Control": "private, max-age=3000" } });
}
