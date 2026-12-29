"use client";
import { useState } from "react";
import Link from "next/link";
import Fi from "@/components/Fi";
import InstallTabs from "@/app/install/InstallTabs";

/** 다시 안 뜨게: 쿠키 onb=1 (10년) */
function markSeen() {
  document.cookie = "onb=1; path=/; max-age=315360000; samesite=lax";
}

const TOUR: { fi: string; title: string; body: string }[] = [
  { fi: "home", title: "홈", body: "이번 주 주보(예배 순서·설교 본문·광고)와 최근 설교 영상이 맨 먼저 보여요. 위쪽 탭으로 주일예배·가복청년을 바꿔 볼 수 있어요." },
  { fi: "megaphone", title: "소식", body: "가복청년 공지, 교회 소식, 이주민 사역부, 고엘뱅크 소식을 모아 봐요. 검색도 돼요." },
  { fi: "calendar", title: "일정", body: "예배·행사·생일을 달력으로 봐요. 날짜를 누르면 그날 일정과 댓글이 나와요." },
  { fi: "users-alt", title: "공동체", body: "우리 가족(소그룹) 공지·단체 대화·기도제목, 그리고 광장과 배움터가 있어요." },
  { fi: "apps", title: "바로가기", body: "오른쪽 위 버튼을 누르면 재정청구·메시지·일정 같은 기능으로 바로 가요. ✎ 편집으로 메뉴를 고를 수 있어요." },
  { fi: "bell", title: "알림·내 정보", body: "이름 칩을 누르면 내 정보예요. 알림 켜기, 글꼴·크기, 언어를 바꿀 수 있어요." },
];

export default function Onboarding({ name }: { name: string }) {
  const [open, setOpen] = useState(true);
  const [step, setStep] = useState(0);
  if (!open) return null;
  const close = () => { markSeen(); setOpen(false); };
  const last = step === 2;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 p-0 md:items-center md:p-4" role="dialog" aria-modal="true">
      <div className="flex max-h-[88dvh] w-full max-w-lg flex-col rounded-t-3xl bg-white shadow-xl md:rounded-3xl">
        <div className="flex shrink-0 items-center justify-between px-5 pt-4">
          <div className="flex gap-1.5">
            {[0, 1, 2].map((i) => <span key={i} className={`h-1.5 w-6 rounded-full ${i <= step ? "bg-accent" : "bg-ink/15"}`} />)}
          </div>
          <button onClick={close} className="text-sm text-muted">건너뛰기</button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {step === 0 && (
            <div className="space-y-3 text-center">
              <p className="text-4xl">👋</p>
              <h2 className="font-serif text-xl font-bold">{name ? `${name}님, 환영해요!` : "환영해요!"}</h2>
              <p className="text-sm text-ink/80">가복청년 웹앱에 오신 걸 환영해요. 주보, 소식, 일정, 공동체를 한곳에서 볼 수 있어요. 1분이면 둘러볼 수 있어요.</p>
            </div>
          )}
          {step === 1 && (
            <div className="space-y-3">
              <h2 className="font-serif text-lg font-bold">이렇게 쓰면 돼요</h2>
              <ul className="space-y-2.5">
                {TOUR.map((x) => (
                  <li key={x.title} className="flex gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent"><Fi name={x.fi} size={16} /></span>
                    <span className="text-sm"><b>{x.title}</b><br /><span className="text-ink/75">{x.body}</span></span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {step === 2 && (
            <div className="space-y-3">
              <h2 className="font-serif text-lg font-bold">앱처럼 설치해 두세요</h2>
              <p className="text-sm text-ink/80">홈 화면에 아이콘을 만들어 두면 앱처럼 바로 열리고 알림도 받을 수 있어요.</p>
              <InstallTabs />
              <p className="text-xs text-muted">이 안내는 <Link href="/install" className="underline" onClick={close}>앱 설치 안내</Link>와 내 정보에서 언제든 다시 볼 수 있어요.</p>
            </div>
          )}
        </div>
        <div className="flex shrink-0 gap-2 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2">
          {step > 0 && <button onClick={() => setStep(step - 1)} className="btn-ghost flex-1">이전</button>}
          <button onClick={() => (last ? close() : setStep(step + 1))} className="btn flex-1">{last ? "시작하기" : "다음"}</button>
        </div>
      </div>
    </div>
  );
}
