import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { PUBLIC_BIBLE_PATHS } from "@/lib/bible-versions";

// 성경 본문은 저작권이 자유로운 번역본만 로그인 없이 (ESV·新译本은 회원만)
const PUBLIC_PATHS = ["/login", "/auth", "/welcome", ...PUBLIC_BIBLE_PATHS];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // getClaims: 필요하면 세션을 갱신하고, 토큰은 서명 키로 바로 확인 (매 요청 인증 서버 왕복 X)
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims?.sub ? data.claims : null;

  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC_PATHS.some((p) => path === p || path.startsWith(p + "/"));
  if (!user && !isPublic) {
    if (path.startsWith("/bible/")) return new NextResponse(null, { status: 401 });
    const url = request.nextUrl.clone();
    // 처음 오는 사람은 환영 페이지로, 다른 주소는 로그인 후 돌아오게
    url.pathname = path === "/" ? "/welcome" : "/login";
    url.search = path === "/" ? "" : `?next=${encodeURIComponent(path)}`;
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|pdfjs/|sw\\.js|favicon.ico|icon|apple-icon|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|webp)$).*)",
  ],
};
