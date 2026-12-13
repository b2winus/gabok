"use client";

import { useState, useTransition } from "react";
import { createFromPaste } from "./actions";

export default function ManualPaste({ prompt }: { prompt: string }) {
  const [text, setText] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  return (
    <div className="space-y-3 text-sm">
      <ol className="list-decimal space-y-1 pl-5 text-ink/80">
        <li>아래 버튼으로 요청문을 복사해요.</li>
        <li>
          <a href="https://claude.ai/new" target="_blank" rel="noreferrer" className="font-medium text-accent underline">
            claude.ai
          </a>{" "}
          새 대화에 주보 파일을 올리고 요청문을 붙여넣어 보내요.
        </li>
        <li>답변의 JSON 코드블록을 통째로 복사해 아래 칸에 붙여넣어요.</li>
      </ol>
      <button
        type="button"
        className="btn-ghost w-full"
        onClick={async () => {
          await navigator.clipboard.writeText(prompt);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
      >
        {copied ? "복사했어요 ✓" : "① 요청문 복사"}
      </button>
      <textarea
        className="input min-h-36 font-mono text-xs"
        placeholder='③ 여기에 AI 답변 붙여넣기 ({ "service_date": ... })'
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      {error && <p className="text-red-600">{error}</p>}
      <button
        type="button"
        className="btn w-full"
        disabled={pending || !text.trim()}
        onClick={() =>
          start(async () => {
            setError("");
            const r = await createFromPaste(text);
            if (r?.error) setError(r.error);
          })
        }
      >
        {pending ? "만드는 중…" : "정리된 내용으로 만들기"}
      </button>
    </div>
  );
}
