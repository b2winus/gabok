"use client";
import Fi from "@/components/Fi";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "@/components/I18nProvider";
import { bibleUrl, parseRef, pickVerses, type BibleRefParsed, type Verse } from "@/lib/bible";
import { BIBLE_VERSIONS, versionFor, type BibleVersionInfo } from "@/lib/bible-versions";

// 책 데이터는 한 번 받으면 기억 (같은 책을 다시 열 때 바로)
const bookCache = new Map<string, Promise<string[][]>>();
const namesCache = new Map<string, Promise<Record<string, string>>>();

export class BibleFetchError extends Error {
  constructor(public status: number) {
    super(String(status));
  }
}

function cached<T>(cache: Map<string, Promise<T>>, url: string): Promise<T> {
  let p = cache.get(url);
  if (!p) {
    p = fetch(url).then((r) => {
      if (!r.ok) throw new BibleFetchError(r.status);
      return r.json() as Promise<T>;
    });
    p.catch(() => cache.delete(url));
    cache.set(url, p);
  }
  return p;
}

/** 번역본에서 구절들 받기 */
export async function loadPassage(version: BibleVersionInfo, ref: BibleRefParsed): Promise<{ verses: Verse[]; bookName: string }> {
  const [chapters, names] = await Promise.all([
    cached(bookCache, `/bible/${version.id}/${ref.book}.json`),
    cached(namesCache, `/bible/${version.id}/books.json`),
  ]);
  return { verses: pickVerses(chapters, ref.spans), bookName: names[ref.book] ?? "" };
}

function spanLabel(ref: BibleRefParsed): string {
  return ref.spans
    .map((x) =>
      x.v1 === 0
        ? x.c1 === x.c2
          ? `${x.c1}`
          : `${x.c1}-${x.c2}`
        : x.c1 === x.c2
          ? `${x.c1}:${x.v1}${x.v2 !== x.v1 ? `-${x.v2}` : ""}`
          : `${x.c1}:${x.v1}-${x.c2}:${x.v2}`,
    )
    .join(", ");
}

const TAB_KEY = "bibleTab";

/** 성경 본문 표기. 누르면 앱 안에서 본문이 열리고 한국어·English·中文·বাংলা 로 바꿔 볼 수 있음 */
export default function BibleRef({ reference, className = "" }: { reference: string; className?: string }) {
  const parsed = parseRef(reference);
  const [open, setOpen] = useState(false);
  if (!parsed) return <span className={className}>{reference}</span>;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`${className} cursor-pointer hover:opacity-85`}>
        {reference}
        <span aria-hidden className="ml-1 text-[0.8em] opacity-80">
          <Fi name="book-alt" size={14} className="mr-1 align-[-0.15em]" />        </span>
      </button>
      {open && <BibleSheet reference={reference} parsed={parsed} onClose={() => setOpen(false)} />}
    </>
  );
}

function BibleSheet({ reference, parsed, onClose }: { reference: string; parsed: BibleRefParsed; onClose: () => void }) {
  const { lang, t } = useI18n();
  const [vid, setVid] = useState(() => {
    const saved = window.localStorage.getItem(TAB_KEY);
    return BIBLE_VERSIONS.some((v) => v.id === saved) ? saved! : versionFor(lang).id;
  });
  const version = BIBLE_VERSIONS.find((v) => v.id === vid) ?? BIBLE_VERSIONS[0];
  const [state, setState] = useState<{ key: string; verses?: Verse[]; bookName?: string; error?: "login" | "fail" }>({ key: "" });
  const key = `${vid}|${reference}`;

  useEffect(() => {
    let alive = true;
    loadPassage(version, parsed)
      .then((r) => alive && setState({ key, ...r }))
      .catch((e) => alive && setState({ key, error: e instanceof BibleFetchError && e.status === 401 ? "login" : "fail" }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const pick = (id: string) => {
    setVid(id);
    window.localStorage.setItem(TAB_KEY, id);
  };

  const loading = state.key !== key;
  const verses = loading ? undefined : state.verses;
  const multiChap = verses ? new Set(verses.map((x) => x.c)).size > 1 : false;
  const title = !loading && state.bookName ? `${state.bookName} ${spanLabel(parsed)}` : reference;
  const siteUrl = version.lang === "ko" ? bibleUrl(reference) : null;

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 md:items-center md:p-6" onClick={onClose} role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85dvh] w-full flex-col rounded-t-3xl bg-white text-left text-ink shadow-2xl md:max-w-2xl md:rounded-3xl"
      >
        <div className="flex shrink-0 items-center gap-3 border-b border-line px-5 pb-3 pt-4">
          <h2 className="flex-1 font-serif text-lg font-bold leading-snug tracking-normal">{title}</h2>
          <button type="button" onClick={onClose} aria-label={t.bible.close} className="rounded-full px-2 text-2xl leading-none text-muted hover:text-ink">
            ×
          </button>
        </div>
        <div className="flex shrink-0 gap-1.5 overflow-x-auto px-5 py-3" role="tablist">
          {BIBLE_VERSIONS.map((v) => (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={v.id === vid}
              onClick={() => pick(v.id)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold tracking-normal transition ${
                v.id === vid ? "bg-accent text-white" : "bg-accent-soft/60 text-ink/70 hover:bg-accent-soft"
              }`}
            >
              {v.tab}
            </button>
          ))}
        </div>
        <div lang={version.lang} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4 font-serif text-[17px] font-normal leading-8 tracking-normal">
          {loading ? (
            <p className="py-10 text-center font-sans text-sm text-muted">{t.bible.loading}</p>
          ) : state.error ? (
            <p className="py-10 text-center font-sans text-sm text-muted">{state.error === "login" ? t.bible.loginNeeded : t.bible.failed}</p>
          ) : verses && verses.length ? (
            <div className="space-y-2.5">
              {verses.map((x) => (
                <p key={`${x.c}:${x.v}`}>
                  <sup className="mr-1.5 font-sans text-xs font-bold text-accent">{multiChap ? `${x.c}:${x.v}` : x.v}</sup>
                  {x.text}
                </p>
              ))}
            </div>
          ) : (
            <p className="py-10 text-center font-sans text-sm text-muted">{t.bible.notFound}</p>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-t border-line px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-xs font-normal tracking-normal text-muted">
          <span className="font-semibold">{version.name}</span>
          {version.notice && <span>{version.notice}</span>}
          {siteUrl && (
            <a href={siteUrl} target="_blank" rel="noopener noreferrer" className="ml-auto underline-offset-2 hover:underline">
              {t.bible.openSite} ↗
            </a>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
