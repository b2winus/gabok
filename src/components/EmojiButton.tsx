"use client";

import { useEffect, useRef, useState } from "react";

const SETS: { label: string; list: string[] }[] = [
  { label: "😊", list: "😀 😃 😄 😁 😆 😅 🤣 😂 🙂 😉 😊 😇 🥰 😍 🤩 😘 😋 😜 🤗 🤭 🤔 😐 😏 😌 😴 😮 😲 🥺 😢 😭 😤 😡 🥳 😎 🤓 🙃 😳 😬 🫡 🫶".split(" ") },
  { label: "👍", list: "👍 👎 👏 🙌 🙏 🤝 👋 ✌️ 🤞 👌 💪 ✋ 🫰 👀 🙋 🙇 🤷 💁 🏃 🙆".split(" ") },
  { label: "❤️", list: "❤️ 🧡 💛 💚 💙 💜 🤍 🖤 💕 💖 💗 💝 💯 ✨ 🌟 ⭐ 🔥 🎉 🎊 🎁".split(" ") },
  { label: "✝️", list: "✝️ ⛪ 📖 🕊️ 🙏 🎶 🎵 🌱 🌿 🌸 🌻 ☀️ 🌈 🍞 🍇 🍰 ☕ 🍚 🎂 🎄".split(" ") },
];

/** 입력칸 옆 이모티콘 고르기. 고른 것을 글에 넣어 줌 (여러 번 고를 수 있음) */
export default function EmojiButton({ onPick, up = true }: { onPick: (e: string) => void; up?: boolean }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const out = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", out);
    return () => document.removeEventListener("pointerdown", out);
  }, [open]);
  return (
    <span ref={ref} className="relative shrink-0">
      <button type="button" aria-label="이모티콘" onClick={() => setOpen((o) => !o)} className={`flex h-10 w-10 items-center justify-center rounded-xl text-xl transition hover:bg-paper ${open ? "bg-paper" : ""}`}>
        😊
      </button>
      {open && (
        <div className={`absolute left-0 z-40 w-72 rounded-2xl border border-line bg-white p-2 shadow-xl ${up ? "bottom-full mb-1" : "top-full mt-1"}`}>
          <div className="mb-1 flex gap-1 border-b border-line pb-1">
            {SETS.map((s, i) => (
              <button key={s.label} type="button" onClick={() => setTab(i)} className={`rounded-lg px-2 py-1 text-lg ${tab === i ? "bg-accent-soft" : ""}`}>
                {s.label}
              </button>
            ))}
          </div>
          <div className="grid max-h-48 grid-cols-8 gap-0.5 overflow-y-auto">
            {SETS[tab].list.map((e) => (
              <button key={e} type="button" onClick={() => onPick(e)} className="flex h-8 w-8 items-center justify-center rounded-lg text-xl hover:bg-paper active:scale-110">
                {e}
              </button>
            ))}
          </div>
        </div>
      )}
    </span>
  );
}
