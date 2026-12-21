"use client";

import { useEffect, useRef, useState } from "react";
import { reactionsFor, toggleReaction } from "@/app/(main)/reaction-actions";
import { REACTIONS, type ReactionCount } from "@/lib/reactions";

// 한 화면에 공감 칸이 많아도 서버에는 한 번만 묻도록 모아서 보냄
let queue: { target: string; done: (l: ReactionCount[]) => void }[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
function load(target: string) {
  return new Promise<ReactionCount[]>((done) => {
    queue.push({ target, done });
    if (!timer)
      timer = setTimeout(async () => {
        const batch = queue;
        queue = [];
        timer = null;
        const res = await reactionsFor(batch.map((b) => b.target)).catch(() => ({}) as Record<string, ReactionCount[]>);
        for (const b of batch) b.done(res[b.target] ?? []);
      }, 30);
  });
}

function Picker({ onPick, onClose, align = "left" }: { onPick: (e: string) => void; onClose: () => void; align?: "left" | "right" }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const out = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && onClose();
    document.addEventListener("pointerdown", out);
    return () => document.removeEventListener("pointerdown", out);
  }, [onClose]);
  return (
    <div ref={ref} className={`absolute bottom-full z-30 mb-1 flex gap-0.5 rounded-full border border-line bg-white p-1 shadow-lg ${align === "right" ? "right-0" : "left-0"}`}>
      {REACTIONS.map((e) => (
        <button key={e} type="button" onClick={() => onPick(e)} className="flex h-9 w-9 items-center justify-center rounded-full text-xl transition hover:scale-125 hover:bg-paper active:scale-110">
          {e}
        </button>
      ))}
    </div>
  );
}

/**
 * 공감 이모지. children 을 주면 그 위를 길게 누르거나(휴대폰) 오른쪽 클릭하면 고르는 창이 뜸 (카톡처럼).
 * children 없이 쓰면 공감 칩과 ☺ 버튼만.
 */
export default function Reactions({ target, children, align = "left", button = !children }: { target: string; children?: React.ReactNode; align?: "left" | "right"; button?: boolean }) {
  const [list, setList] = useState<ReactionCount[]>([]);
  const [open, setOpen] = useState(false);
  const press = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    let alive = true;
    load(target).then((l) => alive && setList(l));
    return () => {
      alive = false;
    };
  }, [target]);

  const pick = async (e: string) => {
    setOpen(false);
    // 먼저 화면에 반영하고 서버 결과로 맞춤
    setList((l) => {
      const has = l.find((x) => x.emoji === e);
      if (has) return l.map((x) => (x.emoji === e ? { ...x, mine: !x.mine, count: x.count + (x.mine ? -1 : 1) } : x)).filter((x) => x.count > 0);
      return [...l, { emoji: e, count: 1, mine: true, names: [] }].sort((a, b) => REACTIONS.indexOf(a.emoji as never) - REACTIONS.indexOf(b.emoji as never));
    });
    const r = await toggleReaction(target, e).catch(() => ({ list: undefined }));
    // 비회원이거나 실패하면 원래대로
    setList(r.list ?? (await reactionsFor([target]).catch(() => ({}) as Record<string, ReactionCount[]>))[target] ?? []);
  };
  const start = () => {
    press.current = setTimeout(() => {
      setOpen(true);
      navigator.vibrate?.(15);
    }, 450);
  };
  const cancel = () => press.current && clearTimeout(press.current);

  const chips = (list.length > 0 || button) && (
    <span className={`relative mt-1 flex flex-wrap items-center gap-1 ${align === "right" ? "justify-end" : ""}`}>
      {list.map((x) => (
        <button
          key={x.emoji}
          type="button"
          title={x.names.filter(Boolean).join(", ")}
          onClick={() => pick(x.emoji)}
          className={`flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-xs ${x.mine ? "border-accent/50 bg-accent-soft text-accent" : "border-line bg-white text-ink/70"}`}
        >
          <span className="text-sm leading-none">{x.emoji}</span>
          {x.count}
        </button>
      ))}
      {button && (
        <button type="button" aria-label="공감" onClick={() => setOpen((o) => !o)} className="flex h-6 items-center rounded-full border border-line bg-white px-1.5 text-xs text-muted hover:text-ink">
          ☺<span className="ml-0.5">+</span>
        </button>
      )}
      {open && !children && <Picker onPick={pick} onClose={() => setOpen(false)} align={align} />}
    </span>
  );

  if (!children) return chips || null;
  return (
    <div className={`relative flex flex-col ${align === "right" ? "items-end" : "items-start"}`}>
      <div
        className="relative select-none [-webkit-touch-callout:none] md:select-text"
        onPointerDown={start}
        onPointerUp={cancel}
        onPointerLeave={cancel}
        onPointerMove={cancel}
        onContextMenu={(e) => {
          e.preventDefault();
          setOpen(true);
        }}
      >
        {children}
        {open && <Picker onPick={pick} onClose={() => setOpen(false)} align={align} />}
      </div>
      {chips}
    </div>
  );
}
