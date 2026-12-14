import Link from "next/link";
import Hero from "@/components/Hero";
import LoginForm from "./LoginForm";
import LangSwitch from "@/components/LangSwitch";
import { getT } from "@/lib/i18n-server";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" && sp.next.startsWith("/") ? sp.next : "/";
  const mode = sp.mode === "signup" ? "signup" : "login";
  const { t } = await getT();
  return (
    <div className="min-h-screen md:grid md:grid-cols-[1.1fr_1fr]">
      {/* 태블릿·데스크톱: 왼쪽 그림 / 폰: 위쪽 띠 */}
      <aside className="relative isolate flex h-56 flex-col justify-end overflow-hidden px-6 pb-6 text-white md:sticky md:top-0 md:h-screen md:justify-center md:px-12 md:pb-0">
        <div className="absolute inset-0 -z-10">
          <Hero priority position="47% 55%" tall="(min-width: 768px)" tallPosition="50% 70%" />
          <div aria-hidden className="absolute inset-0 hidden bg-gradient-to-b from-[#0b2621]/60 via-transparent to-transparent md:block" />
        </div>
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-black/50 via-black/10 to-transparent md:hidden" />
        <div className="md:-mt-[18vh]">
          <p className="text-[11px] font-semibold tracking-[0.35em] text-[#f3d9a4]">{t.youthDept}</p>
          <h1 className="mt-2 font-serif text-4xl font-extrabold drop-shadow md:text-6xl">{t.appName}</h1>
          <p className="mt-3 hidden max-w-sm font-serif text-lg leading-8 text-white/90 md:block">
            {t.keyVerse}
            <span className="ml-2 font-sans text-xs text-[#f3d9a4]">{t.keyVerseRef}</span>
          </p>
          <Link href="/welcome" className="mt-2 inline-block text-xs text-white/80 underline underline-offset-4 md:mt-5 md:text-sm">
            {t.storyLink}
          </Link>
        </div>
      </aside>
      <main className="mx-auto flex w-full max-w-sm flex-col justify-center px-6 pb-12 md:min-h-screen md:max-w-md md:py-10">
        <div className="mt-6 flex items-center justify-between md:mt-0">
          <p className="text-sm text-muted">{t.tagline}</p>
          <LangSwitch />
        </div>
        <LoginForm next={next} initialMode={mode} />
      </main>
    </div>
  );
}
