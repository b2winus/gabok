"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { NEWS_CATEGORIES } from "@/lib/types";
import { deleteEvent, saveEvent, type EventInput } from "../actions";

export default function EventForm({ initial, id }: { initial: EventInput; id?: string }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const set = (patch: Partial<EventInput>) => setV((p) => ({ ...p, ...patch }));

  return (
    <form
      className="card space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        setError("");
        start(async () => {
          const r = await saveEvent(v, id);
          if (r.error) return setError(r.error);
          router.push(`/calendar?view=day&date=${r.date}`);
        });
      }}
    >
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

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="label">날짜</span>
          <input type="date" className="input mt-1" required value={v.start_date} onChange={(e) => set({ start_date: e.target.value })} />
        </label>
        <label className="block">
          <span className="label">시각 (선택)</span>
          <input type="time" className="input mt-1" value={v.time} onChange={(e) => set({ time: e.target.value })} />
        </label>
        <label className="col-span-2 block">
          <span className="label">마치는 날 (여러 날 행사일 때)</span>
          <input type="date" className="input mt-1" min={v.start_date} value={v.end_date} onChange={(e) => set({ end_date: e.target.value })} />
        </label>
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

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex items-center gap-2">
        <button className="btn flex-1" disabled={pending}>{pending ? "저장하는 중…" : id ? "고친 내용 저장" : "일정 올리기"}</button>
        <button type="button" className="btn-ghost" onClick={() => router.back()}>취소</button>
      </div>
      {id && (
        <button
          type="button"
          disabled={pending}
          className="w-full text-center text-sm text-red-600/80 underline underline-offset-4"
          onClick={() => {
            if (!confirm("이 일정을 지울까요?")) return;
            start(async () => {
              const r = await deleteEvent(id);
              if (r.error) return setError(r.error);
              router.push(`/calendar?view=day&date=${v.start_date}`);
            });
          }}
        >
          일정 지우기
        </button>
      )}
    </form>
  );
}
