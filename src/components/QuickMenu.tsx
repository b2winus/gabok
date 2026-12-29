"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import type { QuickItem } from "@/lib/quick";
import QuickIcon from "./QuickIcon";

/** 머리글의 ☰ 바로가기: 자주 쓰는 기능을 한 번에 */
export default function QuickMenu({ items, label, pinLabel }: { items: QuickItem[]; label: string; pinLabel: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [open]);
  return (
    <div ref={box} className="relative shrink-0">
      <button type="button" aria-label={label} aria-expanded={open} onClick={() => setOpen((v) => !v)}
        className={`flex h-9 w-9 items-center justify-center rounded-full border bg-white text-ink/70 hover:border-accent/40 ${open ? "border-accent text-accent" : "border-line"}`}>
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
          <circle cx="5" cy="5" r="2" /><circle cx="12" cy="5" r="2" /><circle cx="19" cy="5" r="2" />
          <circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" />
          <circle cx="5" cy="19" r="2" /><circle cx="12" cy="19" r="2" /><circle cx="19" cy="19" r="2" />
        </svg>
      </button>
      {open && (
        <div className="absolute right-0 top-11 z-30 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-line bg-white p-2 shadow-xl">
          <p className="px-2 pb-1 pt-1 text-xs font-semibold text-muted">{label}</p>
          <div className="grid grid-cols-3 gap-1">
            {items.map((it) => {
              const inner = (
                <>
                  <QuickIcon item={it} size={30} />
                  <span className="mt-1.5 text-xs leading-tight">{it.label}</span>
                </>
              );
              const cls = "flex min-h-[4.5rem] flex-col items-center justify-center rounded-xl px-1 py-2 text-center hover:bg-paper active:bg-accent-soft";
              return it.external ? (
                <a key={it.href} href={it.href} target="_blank" rel="noopener noreferrer" className={cls} onClick={() => setOpen(false)}>{inner}</a>
              ) : (
                <Link key={it.href} href={it.href} className={cls} onClick={() => setOpen(false)}>{inner}</Link>
              );
            })}
          </div>
          <Link href="/me#pin" onClick={() => setOpen(false)} className="mt-1 block rounded-xl px-2 py-2 text-center text-xs text-muted hover:bg-paper">📌 {pinLabel}</Link>
        </div>
      )}
    </div>
  );
}
