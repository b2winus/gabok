"use client";
import Fi from "@/components/Fi";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { fileSize, FILE_MAX_BYTES, LESSON_CATEGORIES, LESSON_ICONS, MAX_FILES } from "@/lib/learn";
import { useI18n } from "@/components/I18nProvider";
import { uploadImages, uploadPdfs } from "@/lib/upload-client";
import { parseLesson } from "@/lib/lesson-parse";
import Markdown from "@/components/Markdown";
import { deleteLesson, saveLesson, type LessonInput } from "../actions";

/** 배움터 글 쓰기·고치기 (관리 화면이라 한국어만) */
export default function LessonForm({ initial, id }: { initial: LessonInput; id?: string }) {
  const router = useRouter();
  const { t } = useI18n();
  const [v, setV] = useState(initial);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState("");
  const [pending, start] = useTransition();
  const set = (patch: Partial<LessonInput>) => setV((p) => ({ ...p, ...patch }));
  const [paste, setPaste] = useState("");
  const [filled, setFilled] = useState(false);
  const [preview, setPreview] = useState(false);
  const fill = () => {
    const r = parseLesson(paste);
    set({ category: r.category, title: r.title, summary: r.summary, body: r.body, refs: r.refs });
    setFilled(true);
  };

  const addPhotos = async (files: FileList | null) => {
    const list = [...(files ?? [])].filter((f) => f.type.startsWith("image/")).slice(0, 10 - v.images.length);
    if (!list.length) return;
    setError("");
    try {
      const urls = await uploadImages(list, (i) => setUploading(`사진 올리는 중… (${i + 1}/${list.length})`));
      setV((p) => ({ ...p, images: [...p.images, ...urls].slice(0, 10) }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "사진을 올리지 못했어요.");
    } finally {
      setUploading("");
    }
  };

  const addPdfs = async (files: FileList | null) => {
    const all = [...(files ?? [])].filter((f) => f.type === "application/pdf" || /\.pdf$/i.test(f.name));
    const big = all.filter((f) => f.size > FILE_MAX_BYTES);
    const list = all.filter((f) => f.size <= FILE_MAX_BYTES).slice(0, MAX_FILES - v.files.length);
    setError(big.length ? `50MB보다 큰 파일은 올릴 수 없어요: ${big.map((f) => f.name).join(", ")}` : all.length ? "" : "PDF 파일만 올릴 수 있어요.");
    if (!list.length) return;
    try {
      const done = await uploadPdfs(list, (i) => setUploading(`PDF 올리는 중… (${i + 1}/${list.length}) 큰 파일은 잠시 걸려요`));
      setV((p) => ({ ...p, files: [...p.files, ...done].slice(0, MAX_FILES) }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "파일을 올리지 못했어요.");
    } finally {
      setUploading("");
    }
  };

  return (
    <form
      className="card space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        setError("");
        start(async () => {
          const r = await saveLesson(v, id);
          if (r.error) return setError(r.error);
          router.push(r.id ? `/community/learn/${r.id}` : "/community/learn");
        });
      }}
    >
      {!id && (
        <details className="rounded-xl bg-accent-soft/50 p-3" open>
          <summary className="cursor-pointer list-none text-sm font-semibold text-accent [&::-webkit-details-marker]:hidden">
            <Fi name="clipboard" size={14} className="mr-1 align-[-0.15em]" />다른 곳에 쓴 글 붙여넣고 자동으로 정리하기
          </summary>
          <textarea
            className="input mt-2 min-h-40 bg-white"
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
            placeholder={"블로그·노션·카톡·워드에 쓴 글을 통째로 붙여넣으세요.\n첫 줄은 제목, 첫 문장은 한 줄 소개가 되고, 글 속 성경 구절과 주제를 찾아 채워요."}
          />
          <button type="button" className="btn mt-2 w-full" disabled={!paste.trim()} onClick={fill}>
            자동으로 정리하기
          </button>
          {filled && <p className="mt-2 text-xs text-accent">아래 칸을 채웠어요. 주제·제목·관련 본문을 확인하고 고친 뒤 올려 주세요.</p>}
        </details>
      )}

      <div>
        <p className="label">주제</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {LESSON_CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => set({ category: c })}
              className={`rounded-full px-3 py-1.5 text-sm ${v.category === c ? "bg-accent text-white" : "bg-paper text-ink/70"}`}
            >
              {LESSON_ICONS[c]} {t.learn.cats[c]}
            </button>
          ))}
        </div>
      </div>

      <label className="block">
        <span className="label">제목</span>
        <input className="input mt-1" required maxLength={200} value={v.title} onChange={(e) => set({ title: e.target.value })} placeholder="예: 한눈에 보는 창세기" />
      </label>

      <label className="block">
        <span className="label">한 줄 소개 (선택)</span>
        <input className="input mt-1" maxLength={300} value={v.summary} onChange={(e) => set({ summary: e.target.value })} placeholder="목록에서 제목 아래 보이는 한 줄" />
      </label>

      <label className="block">
        <span className="label">관련 본문 (선택, 세미콜론으로 구분)</span>
        <input className="input mt-1" maxLength={500} value={v.refs} onChange={(e) => set({ refs: e.target.value })} placeholder="예: 창 12:1-3; 히 11:8-10" />
        <span className="mt-1 block text-xs text-muted">누르면 바로 성경 본문이 열려요.</span>
      </label>

      <div>
        <div className="flex items-center justify-between">
          <span className="label">내용</span>
          <div className="flex rounded-full bg-paper p-0.5 text-xs">
            {(["write", "preview"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setPreview(m === "preview")}
                className={`rounded-full px-3 py-1 ${preview === (m === "preview") ? "bg-white font-semibold text-ink shadow-sm" : "text-muted"}`}
              >
                {m === "write" ? "쓰기" : "미리보기"}
              </button>
            ))}
          </div>
        </div>
        {preview ? (
          <div className="mt-1 min-h-64 rounded-xl border border-line bg-white p-4">
            {v.body.trim() ? <Markdown text={v.body} /> : <p className="text-sm text-muted">아직 내용이 없어요.</p>}
          </div>
        ) : (
          <textarea
            className="input mt-1 min-h-64"
            maxLength={20000}
            value={v.body}
            onChange={(e) => set({ body: e.target.value })}
            placeholder={"배경 설명, 요약, 나눔 질문 등\n유튜브·구글 드라이브 링크를 넣으면 그 자리에 바로 보여요."}
          />
        )}
        <span className="mt-1 block text-xs text-muted">마크다운도 돼요: # 제목, **굵게**, - 목록, 1. 번호, &gt; 인용, 표. ‘미리보기’로 확인해 보세요.</span>
      </div>

      <div>
        <p className="label">사진·그림 (선택, 10장까지)</p>
        <div className="mt-1.5 grid grid-cols-3 gap-2 md:grid-cols-5">
          {v.images.map((src, i) => (
            <div key={`${i}-${src}`} className="relative overflow-hidden rounded-xl bg-paper">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="aspect-square w-full object-cover" />
              <button
                type="button"
                aria-label="사진 빼기"
                onClick={() => set({ images: v.images.filter((x) => x !== src) })}
                className="absolute right-1 top-1 rounded-full bg-black/60 px-2 text-sm text-white"
              >
                ×
              </button>
            </div>
          ))}
          {v.images.length < 10 && (
            <label className={`flex aspect-square cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-line text-sm text-muted hover:bg-paper ${uploading ? "pointer-events-none opacity-60" : ""}`}>
              <span className="text-2xl">📷</span>
              <span>{uploading ? "올리는 중…" : "사진 추가"}</span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={(e) => {
                  addPhotos(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
          )}
        </div>
        {uploading && <p className="mt-1 text-xs text-accent">{uploading}</p>}
      </div>

      <div>
        <p className="label">PDF 자료 (선택, {MAX_FILES}개까지 · 파일당 50MB)</p>
        <p className="mt-0.5 text-xs text-muted">만화·교재·도표 등. 회원은 앱 안에서 한 장씩 넘겨 보거나 내려받을 수 있어요.</p>
        <div className="mt-1.5 space-y-1.5">
          {v.files.map((f) => (
            <div key={f.url} className="flex items-center gap-2 rounded-xl bg-paper px-3 py-2 text-sm">
              <span>📄</span>
              <span className="min-w-0 flex-1 truncate">{f.name}</span>
              <span className="text-xs text-muted">{fileSize(f.size)}</span>
              <button type="button" aria-label="파일 빼기" onClick={() => set({ files: v.files.filter((x) => x.url !== f.url) })} className="px-1 text-muted">
                ×
              </button>
            </div>
          ))}
          {v.files.length < MAX_FILES && (
            <label className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-line py-3 text-sm text-muted hover:bg-paper ${uploading ? "pointer-events-none opacity-60" : ""}`}>
              <span className="text-lg">📎</span>
              <span>{uploading ? "올리는 중…" : "PDF 파일 첨부"}</span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                multiple
                className="sr-only"
                onChange={(e) => {
                  addPdfs(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
          )}
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex items-center gap-2">
        <button className="btn flex-1" disabled={pending || !!uploading}>
          {pending ? "저장하는 중…" : id ? "고친 내용 저장" : "배움터에 올리기"}
        </button>
        <button type="button" className="btn-ghost" onClick={() => router.back()}>
          취소
        </button>
      </div>
      {id && (
        <button
          type="button"
          disabled={pending}
          className="w-full text-center text-sm text-red-600/80 underline underline-offset-4"
          onClick={() => {
            if (!confirm("이 글을 지울까요? 댓글도 함께 지워져요.")) return;
            start(async () => {
              const r = await deleteLesson(id);
              if (r.error) return setError(r.error);
              router.push(`/community/learn?c=${v.category}`);
            });
          }}
        >
          지우기
        </button>
      )}
    </form>
  );
}
