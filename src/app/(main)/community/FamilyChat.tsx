"use client";
import Fi from "@/components/Fi";

import Reactions from "@/components/Reactions";

import EmojiButton from "@/components/EmojiButton";

import RichText from "@/components/Embeds";
import { useEffect, useRef, useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/components/I18nProvider";
import { LOCALE } from "@/lib/i18n";
import type { FamilyMessage } from "@/lib/types";
import { deleteFamilyMessage, olderFamilyMessages, sendFamilyMessage } from "./actions";

const kstDay = (iso: string) => new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });

/** 가족 그룹 채팅방 (Supabase Realtime 으로 새 메시지를 바로 받음) */
export default function FamilyChat({
  familyId,
  userId,
  names,
  initial,
  hasMore: hasMoreInitial,
}: {
  familyId: string;
  userId: string;
  names: Record<string, string>;
  initial: FamilyMessage[];
  hasMore: boolean;
}) {
  const { t, lang } = useI18n();
  const c = t.community;
  const [msgs, setMsgs] = useState(initial);
  const [hasMore, setHasMore] = useState(hasMoreInitial);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const box = useRef<HTMLDivElement>(null);
  const stick = useRef(true);

  const add = (list: FamilyMessage[]) =>
    setMsgs((prev) => {
      const seen = new Set(prev.map((m) => m.id));
      return [...prev, ...list.filter((m) => !seen.has(m.id))].sort((a, b) => a.created_at.localeCompare(b.created_at));
    });

  useEffect(() => {
    const supabase = createClient();
    const ch = supabase
      .channel(`family-chat-${familyId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "family_messages", filter: `family_id=eq.${familyId}` },
        (payload) => add([payload.new as FamilyMessage]),
      )
      .subscribe();
    return () => void supabase.removeChannel(ch);
  }, [familyId]);

  useEffect(() => {
    if (stick.current && box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [msgs]);

  const send = () => {
    const body = text.trim();
    if (!body) return;
    setText("");
    stick.current = true;
    start(async () => {
      const r = await sendFamilyMessage(familyId, body);
      if ("error" in r && r.error) {
        setError(r.error);
        setText(body);
      } else if ("message" in r && r.message) {
        setError("");
        add([r.message]);
      }
    });
  };

  const time = (iso: string) =>
    new Date(iso).toLocaleTimeString(LOCALE[lang], { timeZone: "Asia/Seoul", hour: "numeric", minute: "2-digit" });
  const day = (iso: string) =>
    new Date(iso).toLocaleDateString(LOCALE[lang], { timeZone: "Asia/Seoul", month: "long", day: "numeric", weekday: "short" });

  return (
    <section className="card flex flex-col p-0">
      <div className="border-b border-line px-5 py-3">
        <p className="label"><Fi name="comment-dots" size={14} className="mr-1 align-[-0.15em]" />{c.chat}</p>
        <p className="mt-0.5 text-xs text-muted"><Fi name="lock" size={14} className="mr-1 align-[-0.15em]" />{c.chatPrivate}</p>
      </div>
      <div
        ref={box}
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
        }}
        className="h-[26rem] space-y-1.5 overflow-y-auto bg-paper/60 px-3 py-3"
      >
        {hasMore && (
          <button
            type="button"
            className="mx-auto block text-xs text-muted underline"
            onClick={async () => {
              stick.current = false;
              const older = await olderFamilyMessages(familyId, msgs[0]?.created_at ?? new Date().toISOString());
              if (older.length < 50) setHasMore(false);
              add(older);
            }}
          >
            {c.older}
          </button>
        )}
        {!msgs.length && <p className="pt-10 text-center text-sm text-muted">{c.noChat}</p>}
        {msgs.map((m, i) => {
          const mine = m.author_id === userId;
          const prev = msgs[i - 1];
          const newDay = !prev || kstDay(prev.created_at) !== kstDay(m.created_at);
          const sameAuthor = !newDay && prev?.author_id === m.author_id;
          return (
            <div key={m.id}>
              {newDay && (
                <p className="my-2 text-center text-[11px] text-muted">
                  <span className="rounded-full bg-white px-2.5 py-0.5">{day(m.created_at)}</span>
                </p>
              )}
              <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] ${mine ? "items-end text-right" : ""}`}>
                  {!mine && !sameAuthor && <p className="mb-0.5 ml-1 text-xs text-muted">{(m.author_id && names[m.author_id]) || "?"}</p>}
                  <div className={`flex items-end gap-1.5 ${mine ? "flex-row-reverse" : ""}`}>
                    <Reactions target={`fchat|${m.id}`} align={mine ? "right" : "left"}>
                    <p
                      className={`whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-left text-[15px] leading-6 ${
                        mine ? "rounded-br-md bg-accent text-white" : "rounded-bl-md bg-white text-ink"
                      }`}
                    >
                      <RichText text={m.body} linkClass={mine ? "text-white" : "text-accent"} />
                    </p>
                    </Reactions>
                    <span className="shrink-0 pb-0.5 text-[10px] text-muted">
                      {time(m.created_at)}
                      {mine && (
                        <button
                          type="button"
                          aria-label={c.remove}
                          className="ml-1 opacity-60 hover:opacity-100"
                          onClick={() =>
                            confirm(c.confirmDelete) &&
                            start(async () => {
                              const r = await deleteFamilyMessage(m.id);
                              if (!("error" in r && r.error)) setMsgs((p) => p.filter((x) => x.id !== m.id));
                            })
                          }
                        >
                          ×
                        </button>
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <form
        className="flex items-end gap-2 border-t border-line p-3"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <EmojiButton onPick={(e) => setText((x) => x + e)} />
        <textarea
          rows={1}
          className="input max-h-32 min-h-10 flex-1 resize-none py-2"
          placeholder={c.chatPh}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send();
            }
          }}
        />
        <button className="btn shrink-0 px-4 py-2" disabled={pending || !text.trim()}>
          {c.send}
        </button>
      </form>
      {error && <p className="px-4 pb-3 text-sm text-red-600">{error}</p>}
    </section>
  );
}
