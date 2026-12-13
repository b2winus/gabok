import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";

/** 관리자가 주보 파일을 Supabase Storage에 직접 올릴 수 있는 1회용 주소 발급 */
export async function POST(request: Request) {
  const s = await getSession();
  if (!s || s.profile.role !== "admin") {
    return NextResponse.json({ error: "관리자만 올릴 수 있어요." }, { status: 403 });
  }
  const { name } = (await request.json()) as { name: string };
  const ext = (name.split(".").pop() ?? "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
  const day = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });
  const path = `${day}/${crypto.randomUUID()}.${ext}`;
  const { data, error } = await createAdminClient().storage.from("bulletins").createSignedUploadUrl(path);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ path: data.path, token: data.token });
}
