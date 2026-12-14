import Link from "next/link";
import Sunrise from "@/components/Sunrise";
import LoginForm from "./LoginForm";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" && sp.next.startsWith("/") ? sp.next : "/";
  const mode = sp.mode === "signup" ? "signup" : "login";
  return (
    <div className="min-h-screen md:grid md:grid-cols-[1.1fr_1fr]">
      {/* 태블릿·데스크톱: 왼쪽 그림 / 폰: 위쪽 띠 */}
      <aside className="relative isolate flex h-56 flex-col justify-end overflow-hidden px-6 pb-6 text-white md:sticky md:top-0 md:h-screen md:justify-center md:px-12 md:pb-0">
        <Sunrise className="absolute inset-0 -z-10 h-full w-full" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-black/50 via-black/10 to-transparent md:hidden" />
        <div className="md:-mt-[18vh]">
          <p className="text-[11px] font-semibold tracking-[0.35em] text-[#f3d9a4]">보성교회 청년부</p>
          <h1 className="mt-2 font-serif text-4xl font-extrabold drop-shadow md:text-6xl">가복청년</h1>
          <p className="mt-3 hidden max-w-sm font-serif text-lg leading-8 text-white/90 md:block">
            “너는 복의 근원이 될지라”
            <span className="ml-2 font-sans text-xs text-[#f3d9a4]">창 12:2</span>
          </p>
          <Link href="/welcome" className="mt-2 inline-block text-xs text-white/80 underline underline-offset-4 md:mt-5 md:text-sm">
            가라, 복이 되라 — 가복 이야기 보기
          </Link>
        </div>
      </aside>
      <main className="mx-auto flex w-full max-w-sm flex-col justify-center px-6 pb-12 md:min-h-screen md:max-w-md md:py-10">
        <p className="mt-6 text-center text-sm text-muted md:mt-0">이번 주 예배와 말씀, 소식</p>
        <LoginForm next={next} initialMode={mode} />
      </main>
    </div>
  );
}
