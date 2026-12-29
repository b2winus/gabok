import type { Metadata } from "next";
import Link from "next/link";
import Hero from "@/components/Hero";
import BibleRef from "@/components/BibleRef";
import LangSwitch from "@/components/LangSwitch";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n-server";
import { WinterBadge, WinterHero, isWinterSeason, newYearOf } from "@/components/WinterDecor";

export const metadata: Metadata = {
  title: "가복청년 · 가라, 복이 되라",
  description: "보성교회 가복청년 — 창세기 12:1-3",
};

type Seg = [string, boolean?];
const segs = (list: Seg[], hl: string) =>
  list.map(([text, on], i) => (
    <span key={i} className={on ? hl : undefined}>
      {text}
    </span>
  ));

export default async function WelcomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { t, lang } = await getT();
  const winter = isWinterSeason();
  const w = t.welcome;
  const cta = user ? { href: "/", label: w.seeThisWeek } : { href: "/login", label: w.start };

  return (
    <div className="min-h-screen bg-paper">
      {/* 히어로 */}
      <section className="relative isolate flex min-h-[92svh] flex-col overflow-hidden text-white md:min-h-[100svh]">
        <div className="absolute inset-0 -z-10 [transform:translateZ(0)]">
          <Hero priority position="47% 60%" tall="(max-width: 767px), (orientation: portrait)" tallPosition="50% 55%" />
          {/* 위쪽 하늘에 글씨가 잘 보이도록 */}
          <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-[#0b2621]/75 via-[#0b2621]/35 to-transparent" />
          {winter && <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-[#1a2f4a]/35 to-transparent mix-blend-multiply" />}
        </div>
        {winter && <WinterHero />}
        <div className="mx-auto w-full max-w-5xl px-6 pt-[max(1.5rem,env(safe-area-inset-top))] md:px-10">
          <div className="flex items-center justify-between gap-2 py-2 text-sm">
            <span className="font-serif font-bold tracking-wide">{t.appName}</span>
            <div className="flex items-center gap-2">
              <LangSwitch tone="dark" />
              <Link
                href={cta.href}
                className="rounded-full border border-white/40 bg-black/15 px-3.5 py-1.5 text-xs hover:bg-white/10"
              >
                {user ? w.enter : w.login}
              </Link>
            </div>
          </div>
        </div>
        <div className="mx-auto w-full max-w-5xl flex-1 px-6 pt-[8vh] text-center md:px-10 md:pt-[5vh]">
          <p className="gabok-fade flex items-center justify-center gap-3 text-[11px] font-semibold tracking-[0.3em] text-[#f3d9a4]">
            <span className="h-px w-8 bg-gradient-to-r from-transparent to-[#f3d9a4]/70" />
            {t.youthDept}
            <span className="h-px w-8 bg-gradient-to-l from-transparent to-[#f3d9a4]/70" />
          </p>
          <h1
            className="gabok-fade mt-6 font-serif text-[3rem] font-bold leading-[1.2] tracking-tight text-shadow-[0_2px_18px_rgba(0,0,0,0.3)] md:text-[4.5rem]"
            style={{ animationDelay: "0.2s" }}
          >
            {w.heroLines.map((line, i) => (
              <span key={i} className="block">
                {segs(line, "text-[#f6d89a]")}
              </span>
            ))}
          </h1>
          <p className="gabok-fade mt-5 font-serif text-sm tracking-[0.2em] text-[#f3d9a4] text-shadow-[0_1px_6px_rgba(0,0,0,0.55)]" style={{ animationDelay: "0.35s" }}>
            {w.reference}
          </p>
          <p
            className="gabok-fade mx-auto mt-5 max-w-md text-[15px] leading-7 text-white/90 text-shadow-[0_1px_8px_rgba(0,0,0,0.5)] md:max-w-xl md:text-lg md:leading-8"
            style={{ animationDelay: "0.45s" }}
          >
            {w.intro.map((line, i) => (
              <span key={i} className="block text-balance">
                {line.split("|").map((part, j) => (
                  <span key={j}>
                    {j > 0 && " "}
                    <span className="inline-block">{part}</span>
                  </span>
                ))}
              </span>
            ))}
          </p>
          {winter && <WinterBadge lang={lang} year={newYearOf()} />}
          <div className="gabok-fade mt-8 flex justify-center gap-2" style={{ animationDelay: "0.7s" }}>
            <Link
              href={cta.href}
              className="rounded-full bg-[#f6d89a] px-6 py-3 text-sm font-bold text-[#173c34] shadow-[0_8px_24px_-8px_rgba(246,216,154,0.7)] transition hover:bg-[#fbe5b5]"
            >
              {cta.label}
            </Link>
            <a
              href="#word"
              className="rounded-full border border-white/35 bg-black/15 px-6 py-3 text-sm font-semibold transition hover:bg-white/15"
            >
              {w.readWord}
            </a>
          </div>
        </div>
      </section>

      {/* 이름의 뜻 */}
      <section className="mx-auto max-w-3xl px-6 py-16 text-center md:py-24">
        <p className="label">{w.originLabel}</p>
        <h2 className="mt-3 font-serif text-2xl font-bold leading-snug md:text-3xl">{segs(w.originTitle, "text-accent")}</h2>
        <p className="mx-auto mt-5 max-w-xl text-[15px] leading-8 text-ink/80 md:text-base">{w.originBody}</p>
      </section>

      {/* 말씀 */}
      <section id="word" className="scroll-mt-6 px-4 md:px-10">
        <div className="relative mx-auto max-w-3xl overflow-hidden rounded-3xl bg-gradient-to-b from-[#173f36] to-[#1f5a4e] px-7 py-14 text-white shadow-xl md:px-14 md:py-16">
          <span aria-hidden className="pointer-events-none absolute inset-3 rounded-[1.25rem] border border-[#f3d9a4]/20 md:inset-4" />
          <span
            aria-hidden
            className="pointer-events-none absolute -bottom-24 left-1/2 h-48 w-[36rem] -translate-x-1/2 rounded-full bg-[#f6d89a]/15 blur-3xl"
          />
          <p className="text-center text-[11px] font-semibold tracking-[0.3em] text-[#f3d9a4]">
            <BibleRef reference={w.reference} className="underline-offset-4 hover:underline" />
          </p>
          <p aria-hidden className="mt-3 text-center text-[#f3d9a4]/60">
            {winter ? "❄ ✦ ❄" : "✦"}
          </p>
          <div className="mx-auto mt-8 max-w-2xl space-y-5 font-serif text-[17px] leading-9 md:text-xl md:leading-10">
            {t.verses.map((text, i) => (
              <p key={i}>
                <sup className="mr-1.5 font-sans text-xs font-bold text-[#f3d9a4]">{i + 1}</sup>
                {text}
              </p>
            ))}
          </div>
          <p className="mt-8 text-center text-xs text-white/50">{w.version}</p>
        </div>
      </section>

      {/* 세 걸음 */}
      <section className="mx-auto max-w-5xl px-6 py-16 md:px-10 md:py-24">
        <p className="label text-center">{w.stepsLabel}</p>
        <h2 className="mt-3 text-center font-serif text-2xl font-bold md:text-3xl">{w.stepsTitle}</h2>
        <ol className="relative mt-10 grid gap-5 md:grid-cols-3 md:gap-6">
          <span
            aria-hidden
            className="absolute bottom-4 left-7 top-4 w-px bg-gradient-to-b from-gold/10 via-gold/50 to-gold/10 md:bottom-auto md:left-[16%] md:right-[16%] md:top-7 md:h-px md:w-auto md:bg-gradient-to-r"
          />
          {w.steps.map((s, i) => (
            <li key={i} className="relative flex gap-4 md:flex-col md:items-center md:text-center">
              <span className="relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-gold/50 bg-paper font-serif text-base font-bold tracking-wider text-accent ring-4 ring-paper">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="flex-1 rounded-2xl border border-line bg-white/70 p-5 md:w-full md:p-6">
                <p className="font-serif text-xl font-extrabold text-accent">{s.word}</p>
                <p className="mt-0.5 text-xs text-gold">{s.ref}</p>
                <h3 className="mt-3 font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-7 text-ink/75">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* 마무리 */}
      <section className="px-4 pb-16 md:px-10 md:pb-24">
        <div className="mx-auto max-w-3xl rounded-3xl border border-line bg-white px-6 py-10 text-center md:py-14">
          <p className="font-serif text-xl font-bold md:text-2xl">{w.closing}</p>
          <p className="mt-2 text-sm text-muted">
            {w.everySunday} · {t.churchAddress}
          </p>
          <Link href={cta.href} className="btn mt-6 px-6 py-3">
            {cta.label}
          </Link>
        </div>
        <p className="mt-10 text-center text-xs text-muted">
          © {t.church} · {t.appName}
        </p>
      </section>
    </div>
  );
}
