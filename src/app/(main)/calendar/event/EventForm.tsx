"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { NEWS_CATEGORIES } from "@/lib/types";
import { parseNotice } from "@/lib/notice-parse";
import { deleteEvent, saveEvent, type EventInput } from "../actions";

export default function EventForm({ initial, id, back }: { initial: EventInput; id?: string; back: "news" | "calendar" }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const set = (patch: Partial<EventInput>) => setV((p) => ({ ...p, ...patch }));
  const [paste, setPaste] = useState("");
  const [filled, setFilled] = useState(false);
  const fill = () => {
    const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });
    const r = parseNotice(paste, today);
    set({
      title: r.title,
      summary: r.summary,
      body: r.body,
      start_date: r.start_date || (back === "calendar" ? v.start_date : ""),
      end_date: r.end_date,
      time: r.time,
      place: r.place || v.place,
      tags: r.tags.join(", "),
    });
    setFilled(true);
  };

  return (
    <form
      className="card space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        setError("");
        start(async () => {
          const r = await saveEvent(v, id);
          if (r.error) return setError(r.error);
          router.push(back === "calendar" && r.date ? `/calendar?view=day&date=${r.date}` : `/news?c=${v.category}`);
        });
      }}
    >
      {!id && (
        <details className="group rounded-xl bg-accent-soft/50 p-3" open>
          <summary className="cursor-pointer list-none text-sm font-semibold text-accent [&::-webkit-details-marker]:hidden">
            📋 카톡 공지 붙여넣고 자동으로 채우기
          </summary>
          <textarea
            className="input mt-2 min-h-32 bg-white"
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
            placeholder={"예) 12/25 11시 성탄축하음악예배 때 \"매일의 잔치\"를 합창하기로 했습니다~\n많은 참여 부탁드려요!\nhttps://youtu.be/…"}
          />
          <button type="button" className="btn mt-2 w-full" disabled={!paste.trim()} onClick={fill}>
            자동으로 채우기
          </button>
          {filled && <p className="mt-2 text-xs text-accent">아래 칸을 채웠어요. 제목·날짜를 확인하고 고친 뒤 올려 주세요.</p>}
        </details>
      )}

      <div>
        <p className="label">분류</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {NEWS_CATEGORIES.map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => set({ category: c.value })}
              className={`rounded-full px-3 py-1.5 text-sm ${v.category === c.value ? "bg-accent text-white" : "bg-paper text-ink/70"}`}
            >
              {c.icon} {c.label}
            </button>
          ))}
        </div>
      </div>

      <label className="block">
        <span className="label">제목</span>
        <input className="input mt-1" required maxLength={200} value={v.title} onChange={(e) => set({ title: e.target.value })} placeholder="예: 가복청년 겨울수련회" />
      </label>

      <label className="block">
        <span className="label">한 줄 요약 (선택)</span>
        <input className="input mt-1" maxLength={300} value={v.summary} onChange={(e) => set({ summary: e.target.value })} placeholder="접힌 상태에서 제목 아래 보이는 한 줄" />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="label">날짜 {back === "news" && "(선택)"}</span>
          <input type="date" className="input mt-1" required={back === "calendar"} value={v.start_date} onChange={(e) => set({ start_date: e.target.value })} />
        </label>
        <label className="block">
          <span className="label">시각 (선택)</span>
          <input type="time" className="input mt-1" disabled={!v.start_date} value={v.time} onChange={(e) => set({ time: e.target.value })} />
        </label>
        {v.start_date && (
          <label className="col-span-2 block">
            <span className="label">마치는 날 (여러 날 행사일 때)</span>
            <input type="date" className="input mt-1" min={v.start_date} value={v.end_date} onChange={(e) => set({ end_date: e.target.value })} />
          </label>
        )}
        <p className="col-span-2 -mt-1 text-xs text-muted">날짜를 넣으면 캘린더에도 함께 표시돼요.</p>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <label className="block">
          <span className="label">장소 (선택)</span>
          <input className="input mt-1" maxLength={200} value={v.place} onChange={(e) => set({ place: e.target.value })} placeholder="예: 교육관 3층" />
        </label>
        <label className="block">
          <span className="label">주소 (지도 연결용, 선택)</span>
          <input className="input mt-1" maxLength={300} value={v.address} onChange={(e) => set({ address: e.target.value })} placeholder="예: 서울 용산구 장문로 68-12" />
        </label>
      </div>

      <label className="block">
        <span className="label">내용 (선택)</span>
        <textarea className="input mt-1 min-h-28" maxLength={5000} value={v.body} onChange={(e) => set({ body: e.target.value })} placeholder="준비물, 회비, 문의처 등" />
      </label>

      <div className="grid gap-3 md:grid-cols-2">
        <label className="block">
          <span className="label">문의 (선택)</span>
          <input className="input mt-1" maxLength={200} value={v.contact} onChange={(e) => set({ contact: e.target.value })} placeholder="예: 홍길동 010-0000-0000" />
        </label>
        <label className="block">
          <span className="label">태그 (선택, 쉼표로)</span>
          <input className="input mt-1" maxLength={200} value={v.tags} onChange={(e) => set({ tags: e.target.value })} placeholder="예: 수련회, 겨울" />
        </label>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex items-center gap-2">
        <button className="btn flex-1" disabled={pending}>{pending ? "저장하는 중…" : id ? "고친 내용 저장" : back === "news" ? "소식 올리기" : "일정 올리기"}</button>
        <button type="button" className="btn-ghost" onClick={() => router.back()}>취소</button>
      </div>
      {id && (
        <button
          type="button"
          disabled={pending}
          className="w-full text-center text-sm text-red-600/80 underline underline-offset-4"
          onClick={() => {
            if (!confirm("이 글을 지울까요?")) return;
            start(async () => {
              const r = await deleteEvent(id);
              if (r.error) return setError(r.error);
              router.push(back === "calendar" && v.start_date ? `/calendar?view=day&date=${v.start_date}` : `/news?c=${v.category}`);
            });
          }}
        >
          지우기
        </button>
      )}
    </form>
  );
}
