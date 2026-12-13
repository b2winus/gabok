"use client";

import { useRef, useState, useTransition } from "react";
import type { Sermon } from "@/lib/types";
import { uploadFiles } from "@/lib/upload-client";
import { parsePastedSermon } from "../../actions";

/** 설교 슬라이드 PDF로 '말씀' 칸 채우기 (AI 자동 또는 붙여넣기) */
export default function SermonFill({
  ai,
  prompt,
  onSermon,
}: {
  ai: boolean;
  prompt: string;
  onSermon: (s: Sermon) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [paste, setPaste] = useState("");
  const [showPaste, setShowPaste] = useState(!ai);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();

  async function fromFile(file: File) {
    setError("");
    try {
      setStatus("슬라이드 올리는 중…");
      const uploaded = await uploadFiles([file]);
      setStatus("AI가 본문과 나눔 질문을 정리하는 중…");
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ files: uploaded, mode: "sermon" }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error);
      onSermon(j.sermon);
      setStatus("채웠어요. 확인하고 저장해 주세요.");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setStatus("");
    }
  }

  return (
    <div className="space-y-2 rounded-xl border border-dashed border-accent/40 bg-accent-soft/40 p-3 text-sm">
      <p className="font-medium text-accent">설교 슬라이드(PDF)로 채우기</p>
      {ai && (
        <>
          <button type="button" className="btn-ghost w-full" disabled={!!status && !error && status.endsWith("…")} onClick={() => inputRef.current?.click()}>
            {status && status.endsWith("…") ? status : "슬라이드 PDF 선택 → AI 정리"}
          </button>
          <input
            ref={inputRef}
            type="file"
            hidden
            accept=".pdf,image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) fromFile(f);
              e.target.value = "";
            }}
          />
          {!showPaste && (
            <button type="button" className="text-xs text-muted underline" onClick={() => setShowPaste(true)}>
              AI 키 없이 붙여넣기로 하기
            </button>
          )}
        </>
      )}
      {showPaste && (
        <div className="space-y-2">
          <p className="text-xs text-muted">요청문 복사 → claude.ai에 슬라이드 PDF와 함께 보내기 → 답변 붙여넣기</p>
          <button
            type="button"
            className="btn-ghost w-full"
            onClick={async () => {
              await navigator.clipboard.writeText(prompt);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
          >
            {copied ? "복사했어요 ✓" : "요청문 복사"}
          </button>
          <textarea className="input min-h-24 font-mono text-xs" placeholder="AI 답변 붙여넣기" value={paste} onChange={(e) => setPaste(e.target.value)} />
          <button
            type="button"
            className="btn w-full"
            disabled={pending || !paste.trim()}
            onClick={() =>
              start(async () => {
                setError("");
                const r = await parsePastedSermon(paste);
                if ("error" in r && r.error) setError(r.error);
                else if ("sermon" in r && r.sermon) {
                  onSermon(r.sermon);
                  setPaste("");
                  setStatus("채웠어요. 확인하고 저장해 주세요.");
                }
              })
            }
          >
            말씀에 넣기
          </button>
        </div>
      )}
      {status && !status.endsWith("…") && <p className="text-accent">{status}</p>}
      {error && <p className="text-red-600">{error}</p>}
    </div>
  );
}
