"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "@/components/I18nProvider";
import { sendShare, shareMembers, type ShareMember } from "@/app/(main)/inbox/actions";

/**
 * 공유 버튼: 누르면 "공유하기…"(기기 공유 창: 카카오톡·문자·인스타그램 등)와
 * "복사"(글 + 링크) 두 가지. 공유 창이 없는 브라우저에서는 복사만.
 * 보내는 내용 = 글 요약 + 앱 링크
 */
export default function ShareButton({ title, text, path, className = "" }: { title: string; text: string; path: string; className?: string }) {
  const { t } = useI18n();
  const [menu, setMenu] = useState(false);
  const [copied, setCopied] = useState(false);
  const url = () => new URL(path, window.location.origin).href;
  const full = () => `${text}\n\n${url()}`;

  const shareTo = async () => {
    try {
      await navigator.share({ title, text, url: url() });
    } catch {
      /* 닫기·취소 */
    }
  };
  const copy = async (what: "link" | "all") => {
    const v = what === "link" ? url() : full();
    try {
      await navigator.clipboard.writeText(v);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = v;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setMenu(false);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <span className="inline-flex">
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setMenu((m) => !m);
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
      {menu && createPortal(<Sheet title={title} text={text} path={path} canShare={!!navigator.share} onClose={() => setMenu(false)} onShare={() => (setMenu(false), shareTo())} onCopy={copy} />, document.body)}
    </span>
  );
}

/** 아래에서 올라오는 공유 시트: 공유하기 / 링크 복사 / 내용 복사 */
function Sheet({
  title,
  text,
  path,
  canShare,
  onClose,
  onShare,
  onCopy,
}: {
  title: string;
  text: string;
  path: string;
  canShare: boolean;
  onClose: () => void;
  onShare: () => void;
  onCopy: (what: "link" | "all") => void;
}) {
  const { t } = useI18n();
  const [people, setPeople] = useState<ShareMember[] | null | undefined>(undefined);
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    let alive = true;
    shareMembers().then((p) => alive && setPeople(p));
    return () => {
      alive = false;
    };
  }, []);
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const shown = (people ?? []).filter((p) => !q.trim() || p.name.toLowerCase().includes(q.trim().toLowerCase()));
  const send = async () => {
    setBusy(true);
    const r = await sendShare({ to: picked, title, body: text, path, note });
    setBusy(false);
    if (r.error) return setMsg(r.error);
    setMsg(t.share.sentTo(r.sent ?? picked.length));
    setPicked([]);
    setNote("");
    setTimeout(onClose, 1200);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  const Item = ({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) => (
    <button type="button" onClick={onClick} className="flex w-20 flex-col items-center gap-2 text-xs text-ink/80">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-paper text-ink transition active:scale-95">{icon}</span>
      {label}
    </button>
  );
  const svg = (d: React.ReactNode) => (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {d}
    </svg>
  );
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/40 md:items-center" onClick={onClose} role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.share.button}
        onClick={(e) => e.stopPropagation()}
        className="gabok-sheet w-full max-w-md rounded-t-3xl bg-white px-5 pt-3 pb-[max(env(safe-area-inset-bottom),1.25rem)] shadow-2xl md:rounded-3xl"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line" />
        <p className="truncate text-center text-sm font-semibold">{title}</p>
        {people !== null && (
          <div className="mt-4">
            <input className="input w-full py-2 text-sm" placeholder={`🔍 ${t.share.search}`} value={q} onChange={(e) => setQ(e.target.value)} />
            <div className="-mx-5 mt-2 flex gap-3 overflow-x-auto px-5 py-1.5 [scrollbar-width:none]">
              {people === undefined && <p className="py-6 text-sm text-muted">…</p>}
              {shown.map((p) => {
                const on = picked.includes(p.id);
                const hue = [...p.name].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
                return (
                  <button key={p.id} type="button" onClick={() => toggle(p.id)} className="flex w-16 shrink-0 flex-col items-center gap-1.5">
                    <span
                      className={`relative flex h-14 w-14 items-center justify-center rounded-full text-lg font-semibold text-white ring-offset-2 transition ${on ? "ring-2 ring-accent" : ""}`}
                      style={{ background: `hsl(${hue} 35% 52%)` }}
                    >
                      {[...p.name][0]}
                      {on && <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-accent text-[11px]">✓</span>}
                    </span>
                    <span className="w-full truncate text-center text-[11px] text-ink/80">{p.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
        {msg && <p className="mt-3 text-center text-sm text-accent">{msg}</p>}
        {picked.length > 0 ? (
          <div className="mt-4 space-y-2">
            <input className="input w-full py-2 text-sm" maxLength={200} placeholder={t.share.note} value={note} onChange={(e) => setNote(e.target.value)} />
            <button type="button" disabled={busy} onClick={send} className="btn w-full">
              {busy ? "…" : t.share.send(picked.length)}
            </button>
          </div>
        ) : (
        <div className="mt-5 flex justify-center gap-4 border-t border-line pt-4">
          {canShare && <Item label={t.share.to} onClick={onShare} icon={svg(<><path d="M12 3v12" /><path d="m7 8 5-5 5 5" /><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></>)} />}
          <Item label={t.share.link} onClick={() => onCopy("link")} icon={svg(<><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" /><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></>)} />
          <Item label={t.share.copy} onClick={() => onCopy("all")} icon={svg(<><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>)} />
        </div>
        )}
        <button type="button" onClick={onClose} className="btn-ghost mt-5 w-full">
          {t.share.close}
        </button>
      </div>
    </div>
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
