"use client";

import { useState } from "react";
import { loadPassage } from "@/components/BibleRef";
import { parseRef, versesToText } from "@/lib/bible";
import { BIBLE_VERSIONS } from "@/lib/bible-versions";

/** 본문 표기("창 12:1-3")로 성경 데이터에서 본문 내용을 채움 */
export default function PassageFill({ reference, hasText, onFill }: { reference: string; hasText: boolean; onFill: (text: string) => void }) {
  const [vid, setVid] = useState("krv");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const parsed = parseRef(reference);

  const fill = async () => {
    if (!parsed) return;
    if (hasText && !confirm("지금 적힌 본문 내용을 바꿀까요?")) return;
    setBusy(true);
    setMsg("");
    try {
      const v = BIBLE_VERSIONS.find((x) => x.id === vid)!;
      const { verses } = await loadPassage(v, parsed);
      if (!verses.length) setMsg("그 구절을 찾지 못했어요.");
      else onFill(versesToText(verses));
    } catch {
      setMsg("본문을 불러오지 못했어요.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <button type="button" className="btn-ghost" disabled={!parsed || busy} onClick={fill}>
        {busy ? "불러오는 중…" : "📖 본문 불러오기"}
      </button>
      <select className="input w-auto py-1.5 text-sm" value={vid} onChange={(e) => setVid(e.target.value)} aria-label="번역본">
        {BIBLE_VERSIONS.map((v) => (
          <option key={v.id} value={v.id}>
            {v.tab} · {v.name}
          </option>
        ))}
      </select>
      {!parsed && reference.trim() && <span className="text-xs text-muted">본문 표기를 알아보지 못했어요 (예: 요 3:16-21)</span>}
      {msg && <span className="text-xs text-red-600">{msg}</span>}
    </div>
  );
}
