"use client";
import { useEffect, useState } from "react";

type Tab = "ios" | "android" | "pc";
const STEPS: Record<Tab, { title: string; note?: string; steps: string[]; tips: string[] }> = {
  ios: {
    title: "아이폰 · 아이패드",
    note: "꼭 Safari(사파리)로 열어 주세요. 카카오톡 안에서 열렸다면 오른쪽 아래 ⋯ 또는 나침반 아이콘 → 'Safari로 열기'를 먼저 눌러요.",
    steps: [
      "Safari에서 gabok.vercel.app 에 들어가요.",
      "화면 아래(아이패드는 위) 가운데의 공유 버튼 ⬆️(네모에서 화살표가 나오는 모양)을 눌러요. iOS 26은 주소창 옆 ⋯ 버튼 → 공유를 눌러요.",
      "메뉴를 위로 올려 '홈 화면에 추가'를 찾아 눌러요. 안 보이면 맨 아래 '작업 편집'에서 추가할 수 있어요.",
      "이름이 '가복청년'으로 되어 있는지 보고, '웹 앱으로 열기'가 보이면 켜 둔 채로 오른쪽 위 '추가'를 눌러요.",
      "홈 화면에 생긴 가복청년 아이콘을 눌러 열어요. 이제부터는 이 아이콘으로 들어오면 돼요.",
    ],
    tips: ["알림은 홈 화면 아이콘으로 연 앱에서만 켤 수 있어요 (iOS 16.4 이상).", "Chrome 앱에서도 공유 ⬆️ → '홈 화면에 추가'가 되지만, Safari가 가장 확실해요."],
  },
  android: {
    title: "안드로이드 (갤럭시 등)",
    note: "Chrome(크롬)이나 삼성 인터넷으로 열어 주세요. 카카오톡 안에서 열렸다면 오른쪽 위 ⋮ → '다른 브라우저로 열기'를 눌러요.",
    steps: [
      "Chrome에서 gabok.vercel.app 에 들어가요.",
      "화면 아래에 '앱 설치' 안내가 뜨면 바로 '설치'를 누르면 끝이에요.",
      "안 뜨면 오른쪽 위 ⋮(점 세 개) → '앱 설치' 또는 '홈 화면에 추가' → '설치'를 눌러요.",
      "삼성 인터넷은 아래 ≡ 메뉴 → '현재 페이지 추가' → '홈 화면'을 눌러요.",
      "홈 화면(또는 앱 목록)에 생긴 가복청년 아이콘으로 열어요.",
    ],
    tips: ["처음 열 때 알림 허용을 물으면 '허용'을 눌러 주세요.", "아이콘이 앱 목록에만 있으면 길게 눌러 홈 화면으로 끌어 놓으면 돼요."],
  },
  pc: {
    title: "PC (윈도우 · 맥)",
    note: "Chrome(크롬)이나 Microsoft Edge(엣지)를 써 주세요. 맥 Safari도 돼요.",
    steps: [
      "Chrome 또는 Edge에서 gabok.vercel.app 에 들어가요.",
      "주소창 오른쪽 끝의 설치 아이콘(모니터에 ↓ 화살표 모양)을 눌러요.",
      "아이콘이 안 보이면 Chrome: 오른쪽 위 ⋮ → '전송, 저장, 공유' → '페이지를 앱으로 설치…' (예전 버전은 '가복청년 설치…'). Edge: ⋯ → '앱' → '이 사이트를 앱으로 설치'.",
      "'설치'를 누르면 따로 창이 열려요. 시작 메뉴·작업 표시줄(맥은 Launchpad·Dock)에 아이콘이 생겨요.",
      "맥 Safari: 메뉴 막대 '파일' → 'Dock에 추가…' → '추가'.",
    ],
    tips: ["작업 표시줄에 고정해 두면 클릭 한 번에 열려요 (아이콘 오른쪽 클릭 → 작업 표시줄에 고정).", "PC에서도 내 정보 → 🔔 알림을 켜면 새 소식 알림이 와요."],
  },
};

export default function InstallTabs() {
  const [tab, setTab] = useState<Tab>("ios");
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    // 기기에 맞는 탭을 고르는 건 브라우저에서만 알 수 있음
    const ua = navigator.userAgent;
    const next: Tab = /android/i.test(ua) ? "android" :  (!/iphone|ipad|ipod/i.test(ua) && !(navigator.maxTouchPoints > 1 && /mac/i.test(ua))) ? "pc" : "ios";
    const inst = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
    const id = setTimeout(() => { setTab(next); setInstalled(inst); }, 0);
    return () => clearTimeout(id);
  }, []);
  const s = STEPS[tab];
  return (
    <div className="space-y-3">
      {installed && <p className="rounded-xl bg-accent-soft px-3 py-2 text-sm font-semibold text-accent">✅ 지금 설치된 앱으로 보고 계세요.</p>}
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-white p-1 ring-1 ring-line">
        {(Object.keys(STEPS) as Tab[]).map((k) => (
          <button key={k} type="button" onClick={() => setTab(k)}
            className={`rounded-lg px-2 py-2 text-sm ${tab === k ? "bg-accent font-semibold text-white" : "text-ink/70"}`}>
            {k === "ios" ? "아이폰" : k === "android" ? "안드로이드" : "PC"}
          </button>
        ))}
      </div>
      <section className="card space-y-3">
        <p className="font-serif text-lg font-bold">{s.title}</p>
        {s.note && <p className="rounded-xl bg-paper px-3 py-2 text-sm">⚠️ {s.note}</p>}
        <ol className="space-y-2.5">
          {s.steps.map((x, i) => (
            <li key={i} className="flex gap-3 text-[0.95rem]">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-white">{i + 1}</span>
              <span>{x}</span>
            </li>
          ))}
        </ol>
        <ul className="space-y-1 border-t border-line pt-2 text-sm text-muted">
          {s.tips.map((x, i) => <li key={i}>💡 {x}</li>)}
        </ul>
      </section>
    </div>
  );
}
