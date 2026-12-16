"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/I18nProvider";

/**
 * 공유 버튼: 폰에서는 기기 공유 창(카카오톡·문자·인스타그램 등)을 띄우고,
 * 공유 창이 없는 컴퓨터에서는 복사·문자·이메일·페이스북·X 메뉴를 보여 줌.
 * 보내는 내용 = 글 요약 + 앱 링크
 */
export default function ShareButton({ title, text, path, className = "" }: { title: string; text: string; path: string; className?: string }) {
  const { t } = useI18n();
  const [menu, setMenu] = useState(false);
  const [copied, setCopied] = useState(false);
  const url = () => new URL(path, window.location.origin).href;
  const full = () => `${text}\n\n${url()}`;

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url: url() });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    setMenu(true);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(full());
    } catch {
      const ta = document.createElement("textarea");
      ta.value = full();
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const enc = encodeURIComponent;
  return (
    <span className="relative inline-flex">
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          share();
        }}
        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs text-muted hover:bg-paper hover:text-accent ${className}`}
        aria-label={t.share.button}
      >
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M12 3v12" />
          <path d="m7 8 5-5 5 5" />
          <path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
        </svg>
        {copied ? t.share.copied : t.share.button}
      </button>
      {menu && (
        <>
          <span className="fixed inset-0 z-40" onClick={() => setMenu(false)} aria-hidden />
          <span className="absolute right-0 top-full z-50 mt-1 flex w-44 flex-col overflow-hidden rounded-xl border border-line bg-white py-1 text-sm shadow-lg">
            <button type="button" className="px-3 py-2 text-left hover:bg-paper" onClick={() => (copy(), setMenu(false))}>
              📋 {t.share.copy}
            </button>
            <a className="px-3 py-2 hover:bg-paper" href={`sms:?&body=${enc(full())}`} onClick={() => setMenu(false)}>
              💬 {t.share.sms}
            </a>
            <a className="px-3 py-2 hover:bg-paper" href={`mailto:?subject=${enc(title)}&body=${enc(full())}`} onClick={() => setMenu(false)}>
              ✉️ {t.share.email}
            </a>
            <a className="px-3 py-2 hover:bg-paper" target="_blank" rel="noopener noreferrer" href={`https://www.facebook.com/sharer/sharer.php?u=${enc(url())}`} onClick={() => setMenu(false)}>
              📘 Facebook
            </a>
            <a className="px-3 py-2 hover:bg-paper" target="_blank" rel="noopener noreferrer" href={`https://x.com/intent/post?text=${enc(full())}`} onClick={() => setMenu(false)}>
              𝕏 X
            </a>
          </span>
        </>
      )}
    </span>
  );
}

/** 공유 링크(#a3 같은 주소)로 들어오면 그 공지를 펼치고 그 자리로 */
export function OpenFromHash() {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    const el = document.getElementById(id);
    if (!el) return;
    el.querySelector("details")?.setAttribute("open", "");
    el.scrollIntoView({ block: "start" });
    el.classList.add("ring-2", "ring-gold/60", "rounded-xl");
    const timer = setTimeout(() => el.classList.remove("ring-2", "ring-gold/60"), 2500);
    return () => clearTimeout(timer);
  }, []);
  return null;
}
