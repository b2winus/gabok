"use client";
import Fi from "@/components/Fi";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "@/components/I18nProvider";
import { fileSize, type LessonFile } from "@/lib/learn";

type PdfDoc = import("pdfjs-dist").PDFDocumentProxy;

/** 배움터 첨부 PDF 목록. "펼쳐 보기"를 누르면 앱 안에서 만화처럼 한 장씩 (또는 세로로) 봄 */
export default function PdfFiles({ files }: { files: LessonFile[] }) {
  const { t } = useI18n();
  const [open, setOpen] = useState<LessonFile | null>(null);
  if (!files?.length) return null;
  return (
    <div className="space-y-2">
      <p className="text-xs text-muted">{t.learn.files}</p>
      {files.map((f) => (
        <div key={f.url} className="flex items-center gap-3 rounded-2xl border border-line bg-paper/60 p-3">
          <button type="button" onClick={() => setOpen(f)} className="flex h-12 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-xl shadow-sm" aria-label={t.learn.read}>
            <Fi name="file-pdf" size={14} className="mr-1 align-[-0.15em]" />          </button>
          <div className="min-w-0 flex-1">
            <button type="button" onClick={() => setOpen(f)} className="line-clamp-2 text-left font-semibold leading-snug">
              {f.name.replace(/\.pdf$/i, "")}
            </button>
            <p className="text-xs text-muted">
              PDF · {fileSize(f.size)} ·{" "}
              <a href={`${f.url}?download=${encodeURIComponent(f.name)}`} className="underline underline-offset-2">
                {t.learn.download}
              </a>
            </p>
          </div>
          <button type="button" onClick={() => setOpen(f)} className="btn shrink-0 px-3 py-1.5 text-sm">
            {t.learn.read}
          </button>
        </div>
      ))}
      {open && <PdfViewer file={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

/** 그린 페이지 그림 (blob 주소). iOS는 캔버스 메모리가 작아서 캔버스는 하나만 쓰고 그림으로 바꿔 둠 */
type Pages = Record<number, string>;
const KEEP = 10;

function PdfViewer({ file, onClose }: { file: LessonFile; onClose: () => void }) {
  const { t } = useI18n();
  const storeKey = `pdfpage:${file.url}`;
  const [doc, setDoc] = useState<PdfDoc | null>(null);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(false);
  const [page, setPage] = useState(1);
  const [mode, setMode] = useState<"flip" | "scroll">("flip");
  const [zoom, setZoom] = useState(false);
  const [pages, setPages] = useState<Pages>({});
  const [ratio, setRatio] = useState(1.414);
  const pagesRef = useRef<Pages>({});
  const order = useRef<number[]>([]);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const busy = useRef(new Set<number>());
  const x0 = useRef<number | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const n = doc?.numPages ?? 0;

  // 불러오기: 서명 주소를 먼저 받아 pdf.js가 저장소에서 바로 조각으로 받게 함
  useEffect(() => {
    let alive = true;
    let task: { destroy: () => Promise<void> } | null = null;
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
        const res = await fetch(`${file.url}?json=1`);
        if (!res.ok) throw new Error(String(res.status));
        const { url } = (await res.json()) as { url: string };
        const t2 = pdfjs.getDocument({
          url,
          rangeChunkSize: 1 << 20,
          cMapUrl: "/pdfjs/cmaps/",
          cMapPacked: true,
          standardFontDataUrl: "/pdfjs/standard_fonts/",
          wasmUrl: "/pdfjs/wasm/",
          iccUrl: "/pdfjs/iccs/",
        });
        task = t2;
        t2.onProgress = ({ loaded: l, total }: { loaded: number; total: number }) => {
          if (alive) setProgress(Math.min(99, Math.round((l / (total || file.size || l || 1)) * 100)));
        };
        const loaded = await t2.promise;
        if (!alive) return;
        const first = await loaded.getPage(1);
        const v = first.getViewport({ scale: 1 });
        setRatio(v.height / v.width);
        const saved = Number(localStorage.getItem(storeKey));
        setPage(saved >= 1 && saved <= loaded.numPages ? saved : 1);
        setDoc(loaded);
      } catch (e) {
        console.warn("PDF 열기 실패", e);
        if (alive) setFailed(true);
      }
    })();
    return () => {
      alive = false;
      task?.destroy();
      for (const u of Object.values(pagesRef.current)) URL.revokeObjectURL(u);
      pagesRef.current = {};
    };
  }, [file.url, file.size, storeKey]);

  /** 한 페이지를 그림으로 그림 (차례대로 하나씩) */
  const render = useCallback(
    (p: number) => {
      if (!doc || p < 1 || p > doc.numPages || pagesRef.current[p] || busy.current.has(p)) return;
      busy.current.add(p);
      queue.current = queue.current.then(async () => {
        try {
          const pg = await doc.getPage(p);
          const base = pg.getViewport({ scale: 1 });
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const want = Math.min(2000, Math.round(Math.max(window.innerWidth, 480) * dpr * 1.5));
          const viewport = pg.getViewport({ scale: want / base.width });
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(viewport.width);
          canvas.height = Math.round(viewport.height);
          await pg.render({ canvas, viewport, background: "#fff" }).promise;
          const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.9));
          canvas.width = canvas.height = 0;
          pg.cleanup();
          if (!blob) return;
          const next = { ...pagesRef.current, [p]: URL.createObjectURL(blob) };
          order.current = [...order.current.filter((x) => x !== p), p];
          while (order.current.length > KEEP) {
            const old = order.current.shift()!;
            URL.revokeObjectURL(next[old]);
            delete next[old];
          }
          pagesRef.current = next;
          setPages(next);
        } catch {
          /* 이 페이지만 건너뜀 */
        } finally {
          busy.current.delete(p);
        }
      });
    },
    [doc],
  );

  // 넘겨보기: 지금 장과 앞뒤 장을 미리 그림
  useEffect(() => {
    if (!doc) return;
    localStorage.setItem(storeKey, String(page));
    if (mode === "flip") {
      render(page);
      render(page + 1);
      render(page - 1);
    }
  }, [doc, page, mode, render, storeKey]);

  const go = useCallback((d: number) => setPage((p) => Math.min(Math.max(1, p + d), n || 1)), [n]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (mode !== "flip") return;
      if (e.key === "ArrowRight" || e.key === " ") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [go, mode, onClose]);

  // 세로로 보기: 화면 가까이 온 장만 그리고, 보고 있는 장 번호를 따라감
  useEffect(() => {
    if (!doc || mode !== "scroll" || !scroller.current) return;
    const root = scroller.current;
    const near = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && render(Number((e.target as HTMLElement).dataset.p))),
      { root, rootMargin: "150% 0px" },
    );
    const seen = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setPage(Number((e.target as HTMLElement).dataset.p))),
      { root, rootMargin: "-45% 0px -45% 0px" },
    );
    const els = root.querySelectorAll<HTMLElement>("[data-p]");
    els.forEach((el) => (near.observe(el), seen.observe(el)));
    root.querySelector<HTMLElement>(`[data-p="${page}"]`)?.scrollIntoView();
    return () => (near.disconnect(), seen.disconnect());
    // 모드를 바꿀 때만 다시 붙임 (page는 일부러 뺌)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc, mode, render]);

  const src = pages[page];

  return createPortal(
    <div className="fixed inset-0 z-[70] flex flex-col bg-neutral-900 text-white" role="dialog" aria-modal="true">
      <div className="flex shrink-0 items-center gap-2 px-3 pb-2 pt-[max(env(safe-area-inset-top),0.5rem)] text-sm">
        <button type="button" onClick={onClose} aria-label="닫기" className="rounded-full px-2 py-1 text-xl leading-none hover:bg-white/10">
          ✕
        </button>
        <p className="min-w-0 flex-1 truncate font-medium">{file.name.replace(/\.pdf$/i, "")}</p>
        {n > 0 && (
          <>
            {mode === "flip" && (
              <button type="button" onClick={() => setZoom((z) => !z)} className={`rounded-full px-2.5 py-1 ${zoom ? "bg-white text-neutral-900" : "bg-white/10"}`}>
                <Fi name="search" size={14} className="mr-1 align-[-0.15em]" />{t.learn.zoom}
              </button>
            )}
            <button
              type="button"
              onClick={() => (setZoom(false), setMode((m) => (m === "flip" ? "scroll" : "flip")))}
              className="rounded-full bg-white/10 px-2.5 py-1"
            >
              {mode === "flip" ? `↕ ${t.learn.scroll}` : `↔ ${t.learn.flip}`}
            </button>
          </>
        )}
        <a href={`${file.url}?download=${encodeURIComponent(file.name)}`} className="rounded-full bg-white/10 px-2.5 py-1">
          ⬇
        </a>
      </div>

      {failed ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
          <p>{t.learn.fail}</p>
          <a href={`${file.url}?download=${encodeURIComponent(file.name)}`} className="btn">
            {t.learn.download}
          </a>
        </div>
      ) : !doc ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3">
          <div className="h-1.5 w-48 overflow-hidden rounded-full bg-white/15">
            <div className="h-full bg-white transition-[width]" style={{ width: `${Math.max(progress, 4)}%` }} />
          </div>
          <p className="text-sm text-white/70">
            {t.learn.loading}… {progress > 0 ? `${progress}%` : ""}
          </p>
        </div>
      ) : mode === "flip" ? (
        <div
          className={`relative min-h-0 flex-1 ${zoom ? "overflow-auto" : "overflow-hidden"}`}
          onTouchStart={(e) => (x0.current = e.touches.length === 1 ? e.touches[0].clientX : null)}
          onTouchEnd={(e) => {
            if (zoom || x0.current === null) return;
            const dx = e.changedTouches[0].clientX - x0.current;
            if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
            x0.current = null;
          }}
          onClick={(e) => {
            if (zoom) return;
            const r = e.currentTarget.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width;
            if (x < 0.3) go(-1);
            else if (x > 0.7) go(1);
          }}
          onDoubleClick={() => setZoom((z) => !z)}
        >
          {src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={page}
              src={src}
              alt={`${page}`}
              draggable={false}
              className={zoom ? "mx-auto block w-[200%] max-w-none md:w-[150%]" : "absolute inset-0 m-auto h-full w-full select-none object-contain"}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-white/50">…</div>
          )}
        </div>
      ) : (
        <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto max-w-3xl space-y-2 px-1 py-2">
            {Array.from({ length: n }, (_, i) => i + 1).map((p) => (
              <div key={p} data-p={p} className="relative w-full bg-white/5" style={{ aspectRatio: `1 / ${ratio}` }}>
                {pages[p] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={pages[p]} alt={`${p}`} className="h-full w-full object-contain" />
                ) : (
                  <span className="absolute inset-0 flex items-center justify-center text-white/40">{p}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {n > 0 && (
        <div className="flex shrink-0 items-center justify-center gap-4 px-3 pt-2 pb-[max(env(safe-area-inset-bottom),0.75rem)] text-sm">
          {mode === "flip" && (
            <button type="button" onClick={() => go(-1)} disabled={page <= 1} className="rounded-full bg-white/10 px-4 py-1.5 disabled:opacity-30">
              ‹
            </button>
          )}
          <span className="tabular-nums text-white/80">
            {page} / {n}
          </span>
          {mode === "flip" && (
            <button type="button" onClick={() => go(1)} disabled={page >= n} className="rounded-full bg-white/10 px-4 py-1.5 disabled:opacity-30">
              ›
            </button>
          )}
        </div>
      )}
    </div>,
    document.body,
  );
}
