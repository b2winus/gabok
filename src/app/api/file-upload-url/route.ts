import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { atLeast } from "@/lib/types";
import { FILE_BUCKET, FILE_MAX_BYTES } from "@/lib/learn";

/** 배움터 PDF(비공개)를 Supabase Storage에 바로 올릴 수 있는 1회용 주소 (임원급 이상) */
export async function POST(request: Request) {
  const s = await getSession();
  if (!s || (!s.profile.approved && s.profile.role !== "admin") || !atLeast(s.profile, "officer")) {
    return NextResponse.json({ error: "임원·부장·교역자·관리자만 파일을 올릴 수 있어요." }, { status: 403 });
  }
  const { name, size } = (await request.json()) as { name?: string; size?: number };
  if (!/\.pdf$/i.test(name ?? "")) return NextResponse.json({ error: "PDF 파일만 올릴 수 있어요." }, { status: 400 });
  if (typeof size === "number" && size > FILE_MAX_BYTES) {
    return NextResponse.json({ error: "50MB보다 큰 파일은 올릴 수 없어요. 나눠서 올리거나 줄여 주세요." }, { status: 400 });
  }
  const month = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" }).slice(0, 7);
  const path = `${month}/${crypto.randomUUID()}.pdf`;
  const { data, error } = await createAdminClient().storage.from(FILE_BUCKET).createSignedUploadUrl(path);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ path: data.path, token: data.token, url: `/api/file/${data.path}` });
}
