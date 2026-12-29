"use client";
import Fi from "@/components/Fi";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/components/I18nProvider";
import QuickIcon from "./QuickIcon";

function savePin(k: string) {
  document.cookie = `pin=${k}; path=/; max-age=31536000; samesite=lax`;
}

export default function PinSetting({ items, initial }: { items: { key: string; icon: string; label: string; fi?: string }[]; initial: string }) {
  const { t } = useI18n();
  const q = t.quick;
  const router = useRouter();
  const [pin, setPin] = useState(initial);
  function choose(k: string) {
    setPin(k);
    savePin(k);
    router.refresh();
  }
  const chip = (on: boolean) => `flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm ${on ? "border-accent bg-accent-soft font-semibold text-accent" : "border-line bg-white"}`;
  return (
    <section id="pin" className="card scroll-mt-20 space-y-2">
      <p className="label"><Fi name="thumbtack" size={14} className="mr-1 align-[-0.15em]" />{q.pinTitle}</p>
      <p className="text-sm text-muted">{q.pinHelp}</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {items.map((it) => (
          <button key={it.key} type="button" onClick={() => choose(it.key)} className={chip(pin === it.key)}>
            <QuickIcon item={it} size={20} />{it.label}
          </button>
        ))}
        <button type="button" onClick={() => choose("none")} className={chip(pin === "none")}>✕ {q.pinNone}</button>
      </div>
    </section>
  );
}
