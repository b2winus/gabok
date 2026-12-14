import type { Metadata } from "next";
import Link from "next/link";
import Sunrise from "@/components/Sunrise";
import { createClient } from "@/lib/supabase/server";
import { GENESIS_12 } from "@/lib/genesis12";
import { CHURCH } from "@/lib/types";

export const metadata: Metadata = {
  title: "가복청년 · 가라, 복이 되라",
  description: "보성교회 가복청년 — 창세기 12:1-3",
};

const STEPS = [
  {
    no: "01",
    word: "가라",
    ref: "창 12:1",
    title: "부르심을 따라 떠나요",
    body: "익숙한 본토와 아비 집을 떠나 하나님이 보여주실 땅으로. 우리의 걸음은 그 부르심에서 시작해요.",
  },
  {
    no: "02",
    word: "복을 주어",
    ref: "창 12:2",
    title: "먼저 복 주시는 하나님",
    body: "길을 떠나는 이에게 하나님은 먼저 약속과 복을 주세요. 우리는 그 은혜 안에서 함께 자라요.",
  },
  {
    no: "03",
    word: "복이 되라",
    ref: "창 12:2-3",
    title: "받은 복을 흘려보내요",
    body: "복은 머무르지 않고 흘러가요. 이웃과 땅의 모든 족속에게 복의 통로가 되는 청년들이 되고 싶어요.",
  },
];

export default async function WelcomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const cta = user
    ? { href: "/", label: "이번 주 예배 보기" }
    : { href: "/login", label: "시작하기" };

  return (
    <div className="min-h-screen bg-paper">
      {/* 히어로 */}
      <section className="relative isolate flex min-h-[92svh] flex-col overflow-hidden text-white md:min-h-[80vh]">
        <Sunrise className="absolute inset-0 -z-10 h-full w-full" />
        <div className="mx-auto w-full max-w-5xl px-6 pt-[max(1.5rem,env(safe-area-inset-top))] md:px-10">
          <div className="flex items-center justify-between py-2 text-sm">
            <span className="font-serif font-bold tracking-wide">가복청년</span>
            <Link
              href={cta.href}
              className="rounded-full border border-white/40 px-3.5 py-1.5 text-xs backdrop-blur hover:bg-white/10"
            >
              {user ? "들어가기" : "로그인"}
            </Link>
          </div>
        </div>
        <div className="mx-auto w-full max-w-5xl flex-1 px-6 pt-[9vh] text-center md:px-10 md:pt-[10vh]">
          <p className="gabok-fade flex items-center justify-center gap-3 text-[11px] font-semibold tracking-[0.4em] text-[#f3d9a4]">
            <span className="h-px w-8 bg-gradient-to-r from-transparent to-[#f3d9a4]/70" />
            {CHURCH.name} 청년부
            <span className="h-px w-8 bg-gradient-to-l from-transparent to-[#f3d9a4]/70" />
          </p>
          <h1
            className="gabok-fade mt-6 font-serif text-[3rem] font-bold leading-[1.2] tracking-tight drop-shadow-[0_2px_18px_rgba(0,0,0,0.3)] md:text-[4.5rem]"
            style={{ animationDelay: "0.2s" }}
          >
            <span className="text-[#f6d89a]">가</span>라,
            <br />
            <span className="text-[#f6d89a]">복</span>이 되라
          </h1>
          <p
            className="gabok-fade mt-5 font-serif text-sm tracking-[0.2em] text-[#f3d9a4]/90"
            style={{ animationDelay: "0.35s" }}
          >
            창세기 12:1–3
          </p>
          <p
            className="gabok-fade mx-auto mt-5 max-w-md text-[15px] leading-7 text-white/85 md:text-lg md:leading-8"
            style={{ animationDelay: "0.45s" }}
          >
            부르심을 따라 걸어가고, 받은 복을 흘려보내는
            <br className="hidden sm:block" /> 보성교회 가복청년에 오신 걸
            환영해요.
          </p>
          <div
            className="gabok-fade mt-8 flex justify-center gap-2"
            style={{ animationDelay: "0.7s" }}
          >
            <Link
              href={cta.href}
              className="rounded-full bg-[#f6d89a] px-6 py-3 text-sm font-bold text-[#173c34] shadow-[0_8px_24px_-8px_rgba(246,216,154,0.7)] transition hover:bg-[#fbe5b5]"
            >
              {cta.label}
            </Link>
            <a
              href="#word"
              className="rounded-full border border-white/35 bg-white/5 px-6 py-3 text-sm font-semibold backdrop-blur transition hover:bg-white/15"
            >
              말씀 보기
            </a>
          </div>
        </div>
      </section>

      {/* 이름의 뜻 */}
      <section className="mx-auto max-w-3xl px-6 py-16 text-center md:py-24">
        <p className="label">가복의 시작</p>
        <h2 className="mt-3 font-serif text-2xl font-bold leading-snug md:text-3xl">
          “<span className="text-accent">가</span>라”의 가, “
          <span className="text-accent">복</span>이 되라”의 복
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-[15px] leading-8 text-ink/80 md:text-base md:leading-8">
          하나님은 아브람을 불러 익숙한 곳을 떠나게 하시고, 그를 통해 땅의 모든
          족속이 복을 얻게 하셨어요. 가복청년은 이 부르심 위에 서 있는
          공동체예요.
        </p>
      </section>

      {/* 말씀 */}
      <section id="word" className="scroll-mt-6 px-4 md:px-10">
        <div className="relative mx-auto max-w-3xl overflow-hidden rounded-3xl bg-gradient-to-b from-[#173f36] to-[#1f5a4e] px-7 py-14 text-white shadow-xl md:px-14 md:py-16">
          <span
            aria-hidden
            className="pointer-events-none absolute inset-3 rounded-[1.25rem] border border-[#f3d9a4]/20 md:inset-4"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute -bottom-24 left-1/2 h-48 w-[36rem] -translate-x-1/2 rounded-full bg-[#f6d89a]/15 blur-3xl"
          />
          <p className="text-center text-[11px] font-semibold tracking-[0.3em] text-[#f3d9a4]">
            창세기 12:1–3
          </p>
          <p aria-hidden className="mt-3 text-center text-[#f3d9a4]/60">
            ✦
          </p>
          <div className="mx-auto mt-8 max-w-2xl space-y-5 font-serif text-[17px] leading-9 md:text-xl md:leading-10">
            {GENESIS_12.map((l) => (
              <p key={l.v}>
                <sup className="mr-1.5 font-sans text-xs font-bold text-[#f3d9a4]">
                  {l.v}
                </sup>
                {l.text}
              </p>
            ))}
          </div>
          <p className="mt-8 text-center text-xs text-white/50">개역한글</p>
        </div>
      </section>

      {/* 세 걸음 */}
      <section className="mx-auto max-w-5xl px-6 py-16 md:px-10 md:py-24">
        <p className="label text-center">세 걸음</p>
        <h2 className="mt-3 text-center font-serif text-2xl font-bold md:text-3xl">
          우리가 걸어가는 길
        </h2>
        <ol className="relative mt-10 grid gap-5 md:grid-cols-3 md:gap-6">
          <span
            aria-hidden
            className="absolute bottom-4 left-7 top-4 w-px bg-gradient-to-b from-gold/10 via-gold/50 to-gold/10 md:bottom-auto md:left-[16%] md:right-[16%] md:top-7 md:h-px md:w-auto md:bg-gradient-to-r"
          />
          {STEPS.map((s) => (
            <li
              key={s.no}
              className="relative flex gap-4 md:flex-col md:items-center md:text-center"
            >
              <span className="relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-gold/50 bg-paper font-serif text-base font-bold tracking-wider text-accent ring-4 ring-paper">
                {s.no}
              </span>
              <div className="flex-1 rounded-2xl border border-line bg-white/70 p-5 md:w-full md:p-6">
                <p className="font-serif text-xl font-extrabold text-accent">
                  {s.word}
                </p>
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
          <p className="font-serif text-xl font-bold md:text-2xl">
            이번 주 예배와 말씀, 소식을 함께 나눠요
          </p>
          <p className="mt-2 text-sm text-muted">
            매주 주일 · {CHURCH.address}
          </p>
          <Link href={cta.href} className="btn mt-6 px-6 py-3">
            {cta.label}
          </Link>
        </div>
        <p className="mt-10 text-center text-xs text-muted">
          © {CHURCH.name} 가복청년
        </p>
      </section>
    </div>
  );
}
