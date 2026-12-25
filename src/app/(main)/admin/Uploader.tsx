"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { uploadFiles } from "@/lib/upload-client";
import { SERVICE_TYPES, koTime, type ServiceType } from "@/lib/types";

export default function Uploader() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [hint, setHint] = useState("");
  const [serviceType, setServiceType] = useState<ServiceType | "">("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);

  function addFiles(list: FileList | null) {
    if (!list) return;
    setFiles((prev) => [...prev, ...Array.from(list)].slice(0, 10));
  }

  async function run() {
    if (!files.length) return;
    setBusy(true);
    setError("");
    try {
      const uploaded = await uploadFiles(files, (i) => setStatus(`파일 올리는 중… (${i + 1}/${files.length})`));
      setStatus("AI가 내용을 정리하는 중… (30초~1분)");
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ files: uploaded, hint, serviceType: serviceType || undefined }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error);
      router.push(`/admin/weeks/${j.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
      setStatus("");
    }
  }

  return (
    <section className="card space-y-3">
      <div>
        <p className="label">새 주보 올리기</p>
        <p className="mt-1 text-sm text-muted">
          주보, 광고, 설교 슬라이드(PDF)를 함께 올리면 AI가 예배 순서·말씀·광고로 정리해요. 확인하고 고친 뒤 게시하면 돼요.
        </p>
      </div>
      <div>
        <p className="mb-1.5 text-xs text-muted">어떤 예배 자료인가요?</p>
        <div className="flex flex-wrap gap-1.5">
          {[{ value: "" as const, label: "AI가 알아서", time: "" }, ...SERVICE_TYPES].map((o) => (
            <button
              key={o.value}
              type="button"
              onClick={() => setServiceType(o.value)}
              className={`rounded-full border px-3.5 py-1.5 text-sm ${serviceType === o.value ? "border-accent bg-accent text-white" : "border-line bg-white"}`}
            >
              {o.label}
              {o.value && <span className="ml-1 text-xs opacity-70">{o.value === "special" ? "주중" : koTime(o.time)}</span>}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-muted">주일예배 주보에 실린 오후예배(청년찬양예배)와 봉사자·대표기도 명단은 따로 정리돼요. 성탄절처럼 주일이 아닌 날 드리는 예배는 특별예배로 올려 주세요.</p>
      </div>
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          addFiles(e.dataTransfer.files);
        }}
        className={`cursor-pointer rounded-xl border-2 border-dashed p-6 text-center text-sm transition ${
          drag ? "border-accent bg-accent-soft" : "border-line bg-paper hover:border-accent/50"
        }`}
      >
        <p className="font-medium">여기를 눌러 파일 선택 (또는 끌어다 놓기)</p>
        <p className="mt-1 text-xs text-muted">PDF · 사진(JPG/PNG) · Word(.docx) · 텍스트 — 여러 개 가능</p>
        <input
          ref={inputRef}
          type="file"
          multiple
          hidden
          accept=".pdf,.docx,.txt,.md,image/jpeg,image/png,image/webp,image/gif"
          onChange={(e) => addFiles(e.target.files)}
        />
      </div>
      {files.length > 0 && (
        <ul className="space-y-1 text-sm">
          {files.map((f, i) => (
            <li key={i} className="flex items-center justify-between rounded-lg bg-paper px-3 py-1.5">
              <span className="truncate">{f.name}</span>
              {!busy && (
                <button className="text-muted" onClick={() => setFiles(files.filter((_, j) => j !== i))}>
                  ✕
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <input
        className="input"
        placeholder="메모 (선택) 예: 1월 3일 신년예배, 광고만 정리해줘"
        value={hint}
        onChange={(e) => setHint(e.target.value)}
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button className="btn w-full" onClick={run} disabled={busy || !files.length}>
        {busy ? status : "AI로 정리하기"}
      </button>
    </section>
  );
}
