import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** 이메일 인증 링크를 누르면 여기로 돌아와 로그인 처리 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";
  if (code) {
    const supabase = await createClient();
    await supabase.auth.exchangeCodeForSession(code);
  }
  return NextResponse.redirect(`${origin}${next.startsWith("/") ? next : "/"}`);
}
