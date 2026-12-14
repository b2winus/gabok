"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { LANGS, type Lang } from "@/lib/i18n";
import { useI18n } from "./I18nProvider";

function saveLang(v: Lang) {
  document.cookie = `lang=${v}; path=/; max-age=31536000; samesite=lax`;
}

/** 한 · EN · 中 고르기. tone="dark"는 어두운 그림 위에서 */
export default function LangSwitch({ tone = "light", full = false }: { tone?: "light" | "dark"; full?: boolean }) {
  const { lang } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  const pick = (v: Lang) => {
    saveLang(v);
    start(() => router.refresh());
  };
  const dark = tone === "dark";
  return (
    <div
      className={`inline-flex rounded-full p-0.5 text-xs ${dark ? "border border-white/30 bg-white/5 backdrop-blur" : "border border-line bg-white"} ${pending ? "opacity-60" : ""}`}
      role="group"
      aria-label="Language"
    >
      {LANGS.map((l) => (
        <button
          key={l.value}
          type="button"
          onClick={() => pick(l.value)}
          aria-pressed={lang === l.value}
          className={`rounded-full px-2.5 py-1 transition ${
            lang === l.value
              ? dark
                ? "bg-white/90 font-semibold text-[#173c34]"
                : "bg-accent font-semibold text-white"
              : dark
                ? "text-white/80 hover:text-white"
                : "text-muted hover:text-ink"
          }`}
        >
          {full ? l.label : l.short}
        </button>
      ))}
    </div>
  );
}
