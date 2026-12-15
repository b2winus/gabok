import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { FILE_BUCKET } from "@/lib/learn";

/**
 * 배움터 PDF (비공개 버킷 lesson-files). 승인된 회원만, 1시간짜리 서명 주소로 넘겨줌.
 * 주소: /api/file/<YYYY-MM>/<uuid>.pdf  (?download=이름.pdf 이면 내려받기, ?json=1 이면 서명 주소를 JSON으로 —
 * 앱 안 PDF 보기가 조각(range)으로 바로 받게)
 */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/file/[...path]">) {
  const s = await getSession();
  if (!s || (!s.profile.approved && s.profile.role !== "admin")) return new NextResponse(null, { status: 401 });
  const { path } = await ctx.params;
  const key = path.join("/");
  if (!/^\d{4}-\d{2}\/[0-9a-f-]{36}\.pdf$/.test(key)) return new NextResponse(null, { status: 404 });
  const download = req.nextUrl.searchParams.get("download");
  const { data, error } = await createAdminClient()
    .storage.from(FILE_BUCKET)
    .createSignedUrl(key, 3600, download ? { download: download.slice(0, 120) } : undefined);
  if (error || !data) return new NextResponse(null, { status: 404 });
  if (req.nextUrl.searchParams.has("json")) return NextResponse.json({ url: data.signedUrl }, { headers: { "Cache-Control": "private, no-store" } });
  return NextResponse.redirect(data.signedUrl, { status: 302, headers: { "Cache-Control": "private, max-age=3000" } });
}
