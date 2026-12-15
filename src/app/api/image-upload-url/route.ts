import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { atLeast } from "@/lib/types";

const IMAGE_BUCKET = "post-images";
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };

/** 공지·소식 사진을 Supabase Storage에 바로 올릴 수 있는 1회용 주소 (임원급 이상) */
export async function POST(request: Request) {
  const s = await getSession();
  if (!s || (!s.profile.approved && s.profile.role !== "admin") || !atLeast(s.profile, "officer")) {
    return NextResponse.json({ error: "임원·부장·교역자·관리자만 사진을 올릴 수 있어요." }, { status: 403 });
  }
  const { type } = (await request.json()) as { type: string };
  const ext = EXT[type];
  if (!ext) return NextResponse.json({ error: "사진 파일(jpg, png, webp, gif)만 올릴 수 있어요." }, { status: 400 });
  const month = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" }).slice(0, 7);
  const path = `${month}/${crypto.randomUUID()}.${ext}`;
  const admin = createAdminClient();
  const { data, error } = await admin.storage.from(IMAGE_BUCKET).createSignedUploadUrl(path);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const url = admin.storage.from(IMAGE_BUCKET).getPublicUrl(data.path).data.publicUrl;
  return NextResponse.json({ path: data.path, token: data.token, url });
}
