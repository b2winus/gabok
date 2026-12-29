"use client";
import { useState } from "react";
import { useI18n } from "@/components/I18nProvider";
import { FONT_FAMILIES, FONT_SIZES, type FontFamily, type FontSize } from "@/lib/display";

const L = {
  ko: { title: "화면 글꼴", font: "글꼴", size: "글자 크기", sample: "가라, 복이 되라 — 이번 주 말씀과 소식", fam: { sans: "기본 고딕", gothic: "나눔고딕", serif: "명조", system: "휴대폰 기본" }, sz: { s: "작게", m: "보통", l: "크게", xl: "아주 크게" } },
  en: { title: "Display font", font: "Font", size: "Text size", sample: "Go, and be a blessing — this week", fam: { sans: "Default", gothic: "Nanum Gothic", serif: "Serif", system: "Device default" }, sz: { s: "Small", m: "Normal", l: "Large", xl: "Extra large" } },
  zh: { title: "显示字体", font: "字体", size: "字号", sample: "你要离开本地，叫别人得福", fam: { sans: "默认", gothic: "Nanum Gothic", serif: "宋体风格", system: "设备默认" }, sz: { s: "小", m: "标准", l: "大", xl: "特大" } },
  bn: { title: "ফন্ট", font: "ফন্ট", size: "লেখার আকার", sample: "যাও, আশীর্বাদ হও", fam: { sans: "ডিফল্ট", gothic: "Nanum Gothic", serif: "সেরিফ", system: "ডিভাইস" }, sz: { s: "ছোট", m: "সাধারণ", l: "বড়", xl: "অনেক বড়" } },
};

export default function FontSettings({ initial }: { initial: { ff: FontFamily; fs: FontSize } }) {
  const { lang } = useI18n();
  const t = L[lang as keyof typeof L] ?? L.ko;
  const [ff, setFf] = useState<FontFamily>(initial.ff);
  const [fs, setFs] = useState<FontSize>(initial.fs);
  function save(name: "ff" | "fs", v: string) {
    document.cookie = `${name}=${v}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.dataset[name] = v;
  }
  const chip = (on: boolean) => `rounded-xl border px-3 py-2 text-sm ${on ? "border-accent bg-accent-soft font-semibold text-accent" : "border-line bg-white"}`;
  return (
    <section id="font" className="card scroll-mt-20 space-y-3">
      <p className="label">{t.title}</p>
      <div>
        <p className="mb-1.5 text-sm text-muted">{t.font}</p>
        <div className="grid grid-cols-2 gap-2">
          {FONT_FAMILIES.map((f) => (
            <button key={f} type="button" onClick={() => { setFf(f); save("ff", f); }} className={chip(ff === f)}
              style={{ fontFamily: f === "serif" ? "var(--font-serif)" : f === "gothic" ? "var(--font-nanumgothic), var(--font-sans)" : f === "system" ? "system-ui, sans-serif" : "var(--font-sans)" }}>
              {t.fam[f]}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-1.5 text-sm text-muted">{t.size}</p>
        <div className="grid grid-cols-4 gap-2">
          {FONT_SIZES.map((s, i) => (
            <button key={s} type="button" onClick={() => { setFs(s); save("fs", s); }} className={chip(fs === s)}>
              <span style={{ fontSize: `${0.8 + i * 0.12}rem` }}>가</span>
              <span className="block text-[11px]">{t.sz[s]}</span>
            </button>
          ))}
        </div>
      </div>
      <p className="rounded-xl bg-paper px-3 py-2 text-ink/80">{t.sample}</p>
    </section>
  );
}
