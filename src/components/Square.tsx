"use client";
import Fi from "@/components/Fi";

import Reactions from "@/components/Reactions";

import EmojiButton from "@/components/EmojiButton";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/I18nProvider";
import RichText from "@/components/Embeds";
import { LOCALE, type Lang } from "@/lib/i18n";
import { SQUARE_MAX, type SquareView } from "@/lib/square";
import { deleteSquare, postSquare } from "@/app/(main)/community/square/actions";

/** "방금", "5분 전", "3일 전" … 일주일 넘으면 날짜 */
export function ago(iso: string, lang: Lang) {
  const sec = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(LOCALE[lang], { numeric: "auto" });
  if (sec < 60) return rtf.format(0, "second");
  if (sec < 3600) return rtf.format(-Math.floor(sec / 60), "minute");
  if (sec < 86400) return rtf.format(-Math.floor(sec / 3600), "hour");
  if (sec < 604800) return rtf.format(-Math.floor(sec / 86400), "day");
  return new Date(iso).toLocaleDateString(LOCALE[lang], { timeZone: "Asia/Seoul", month: "short", day: "numeric" });
}

function Ago({ iso }: { iso: string }) {
  const { lang } = useI18n();
  return (
    <time dateTime={iso} suppressHydrationWarning>
      {ago(iso, lang)}
    </time>
  );
}

export function Avatar({ name, small = false }: { name: string; small?: boolean }) {
  const hue = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-full font-semibold text-white ${small ? "h-7 w-7 text-xs" : "h-9 w-9 text-sm"}`}
      style={{ background: `hsl(${hue} 35% 52%)` }}
    >
      {[...name][0] ?? "?"}
    </span>
  );
}

/** 글·댓글 쓰는 칸 (500자 카운터) */
export function Composer({
  parentId,
  placeholder,
  autoFocus = false,
  compact = false,
  onDone,
  onCancel,
}: {
  parentId?: string;
  placeholder: string;
  autoFocus?: boolean;
  compact?: boolean;
  onDone?: () => void;
  onCancel?: () => void;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const left = SQUARE_MAX - text.length;
  return (
    <form
      className="space-y-1.5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        start(async () => {
          setErr("");
          const r = await postSquare(text, parentId);
          if (r.error) return setErr(r.error);
          setText("");
          onDone?.();
          router.refresh();
        });
      }}
    >
      <textarea
        className={`input w-full resize-none ${compact ? "min-h-16 py-2 text-sm" : "min-h-24"}`}
        maxLength={SQUARE_MAX}
        autoFocus={autoFocus}
        placeholder={placeholder}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="flex items-center gap-2">
        <EmojiButton onPick={(e) => setText((x) => (x + e).slice(0, SQUARE_MAX))} up={false} />
        <span className={`text-xs tabular-nums ${left < 30 ? "text-red-600" : "text-muted"}`}>
          {text.length}/{SQUARE_MAX}
        </span>
        {err && <span className="text-xs text-red-600">{err}</span>}
        <span className="flex-1" />
        {onCancel && (
          <button type="button" onClick={onCancel} className="text-sm text-muted">
            {t.square.cancel}
          </button>
        )}
        <button className={`btn ${compact ? "py-1.5 text-sm" : ""}`} disabled={pending || !text.trim()}>
          {pending ? "…" : t.square.post}
        </button>
      </div>
    </form>
  );
}

function Body({ p }: { p: SquareView }) {
  const { t } = useI18n();
  if (p.deleted) return <p className="text-sm italic text-muted">{t.square.deleted}</p>;
  return (
    <Reactions target={`square|${p.id}`} button>
      <p className="whitespace-pre-line break-words leading-7">
        <RichText text={p.body} />
      </p>
    </Reactions>
  );
}

function DeleteButton({ id, after }: { id: string; after?: () => void }) {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      className="text-xs text-muted hover:text-red-600"
      onClick={() =>
        confirm(t.square.confirmDelete) &&
        start(async () => {
          const r = await deleteSquare(id);
          if (r.error) alert(r.error);
          after?.();
          router.refresh();
        })
      }
    >
      {t.square.remove}
    </button>
  );
}

/** 광장 목록의 글 한 개 */
export function PostCard({ p }: { p: SquareView }) {
  const { t } = useI18n();
  return (
    <Link href={`/community/square/${p.id}`} className="card block space-y-2 transition hover:shadow-md">
      <div className="flex items-center gap-2.5">
        <Avatar name={p.name} />
        <div className="min-w-0">
          <p className="text-sm font-semibold leading-tight">{p.name}</p>
          <p className="text-xs text-muted"><Ago iso={p.created_at} /></p>
        </div>
      </div>
      {p.deleted ? <p className="text-sm italic text-muted">{t.square.deleted}</p> : <p className="line-clamp-6 whitespace-pre-line break-words leading-7">{p.body}</p>}
      <p className="text-sm text-accent">
        <Fi name="comment-dots" size={14} className="mr-1 align-[-0.15em]" />{t.square.replies(p.reply_count)}
        {p.reply_count > 0 && <span className="ml-2 text-xs text-muted">· <Ago iso={p.last_at} /></span>}
      </p>
    </Link>
  );
}

/** 글 한 개와 그 아래 댓글 스레드 (댓글에 댓글, 들여쓰기는 3단까지) */
export function Thread({ root, replies, me, isAdmin }: { root: SquareView; replies: SquareView[]; me: string; isAdmin: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const kids = useMemo(() => {
    const m = new Map<string, SquareView[]>();
    for (const r of replies) {
      const k = r.parent_id ?? root.id;
      m.set(k, [...(m.get(k) ?? []), r]);
    }
    return m;
  }, [replies, root.id]);
  const byId = useMemo(() => new Map([root, ...replies].map((r) => [r.id, r])), [root, replies]);
  const [replyTo, setReplyTo] = useState<string | null>(null);

  const node = (r: SquareView, depth: number): React.ReactNode => {
    const children = kids.get(r.id) ?? [];
    const parent = r.parent_id ? byId.get(r.parent_id) : null;
    // 3단보다 깊으면 더 들여쓰지 않고 "@이름"으로 누구에게 단 답글인지 표시
    const flat = depth > 3;
    return (
      <li key={r.id} className={depth > 1 && !flat ? "mt-3 border-l-2 border-line pl-3" : "mt-3"}>
        <div className="flex gap-2.5">
          <Avatar name={r.name} small />
          <div className="min-w-0 flex-1">
            <p className="flex items-baseline gap-2 text-sm">
              <span className="font-semibold">{r.name}</span>
              <span className="text-xs text-muted"><Ago iso={r.created_at} /></span>
            </p>
            {flat && parent && !parent.deleted && <p className="text-xs text-accent">@{parent.name}</p>}
            <div className="text-[15px]">
              <Body p={r} />
            </div>
            {!r.deleted && (
              <div className="mt-1 flex gap-3">
                <button type="button" onClick={() => setReplyTo(replyTo === r.id ? null : r.id)} className="text-xs font-medium text-accent">
                  ↳ {t.square.reply}
                </button>
                {(r.user_id === me || isAdmin) && <DeleteButton id={r.id} />}
              </div>
            )}
            {replyTo === r.id && (
              <div className="mt-2">
                <Composer parentId={r.id} compact autoFocus placeholder={`@${r.name} ${t.square.replyPlaceholder}`} onDone={() => setReplyTo(null)} onCancel={() => setReplyTo(null)} />
              </div>
            )}
          </div>
        </div>
        {children.length > 0 && (
          <ul className={flat || depth >= 3 ? "" : "ml-3.5"}>{children.map((c) => node(c, depth + 1))}</ul>
        )}
      </li>
    );
  };

  const top = kids.get(root.id) ?? [];
  return (
    <div className="space-y-4">
      <article className="card space-y-3">
        <div className="flex items-center gap-2.5">
          <Avatar name={root.name} />
          <div className="min-w-0 flex-1">
            <p className="font-semibold leading-tight">{root.name}</p>
            <p className="text-xs text-muted"><Ago iso={root.created_at} /></p>
          </div>
          {!root.deleted && (root.user_id === me || isAdmin) && <DeleteButton id={root.id} after={() => replies.length === 0 && router.push("/community/square")} />}
        </div>
        <div className="text-base">
          <Body p={root} />
        </div>
      </article>

      <section className="card">
        <p className="label"><Fi name="comment-dots" size={14} className="mr-1 align-[-0.15em]" />{t.square.replies(replies.filter((r) => !r.deleted).length)}</p>
        {top.length > 0 && <ul className="-mt-1 mb-4">{top.map((r) => node(r, 1))}</ul>}
        <div className={top.length ? "border-t border-line pt-3" : "mt-3"}>
          <Composer parentId={root.id} compact placeholder={t.square.replyPlaceholder} />
        </div>
      </section>
    </div>
  );
}
