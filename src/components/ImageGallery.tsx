"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

/** 공지 사진: 한 장이면 크게, 여러 장이면 격자. 누르면 화면 가득 보기 (좌우로 넘기기) */
export default function ImageGallery({ images }: { images: string[] }) {
  const [open, setOpen] = useState<number | null>(null);
  if (!images.length) return null;
  return (
    <>
      <div className={images.length === 1 ? "mt-2" : "mt-2 grid grid-cols-2 gap-1.5 md:grid-cols-3"}>
        {images.map((src, i) => (
          <button key={`${i}-${src}`} type="button" onClick={() => setOpen(i)} className="block overflow-hidden rounded-xl bg-paper">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt=""
              loading="lazy"
              className={images.length === 1 ? "max-h-[28rem] w-full object-contain" : "aspect-square w-full object-cover"}
            />
          </button>
        ))}
      </div>
      {open !== null && <Viewer images={images} start={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function Viewer({ images, start, onClose }: { images: string[]; start: number; onClose: () => void }) {
  const [i, setI] = useState(start);
  const [x0, setX0] = useState<number | null>(null);
  const go = (d: number) => setI((p) => (p + d + images.length) % images.length);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setI((p) => (p + 1) % images.length);
      if (e.key === "ArrowLeft") setI((p) => (p - 1 + images.length) % images.length);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [images.length, onClose]);
  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90"
      onClick={onClose}
      onTouchStart={(e) => setX0(e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (x0 === null) return;
        const dx = e.changedTouches[0].clientX - x0;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
        setX0(null);
      }}
      role="dialog"
      aria-modal="true"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={images[i]} alt="" className="max-h-full max-w-full object-contain" onClick={(e) => e.stopPropagation()} />
      <button type="button" onClick={onClose} aria-label="닫기" className="absolute right-3 top-3 rounded-full bg-black/40 px-3 py-1 text-2xl text-white">
        ×
      </button>
      {images.length > 1 && (
        <>
          <button type="button" aria-label="이전" onClick={(e) => (e.stopPropagation(), go(-1))} className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/40 px-3 py-2 text-2xl text-white">
            ‹
          </button>
          <button type="button" aria-label="다음" onClick={(e) => (e.stopPropagation(), go(1))} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/40 px-3 py-2 text-2xl text-white">
            ›
          </button>
          <p className="absolute bottom-4 left-1/2 -translate-x-1/2 text-sm text-white/80">
            {i + 1} / {images.length}
          </p>
        </>
      )}
    </div>,
    document.body,
  );
}
