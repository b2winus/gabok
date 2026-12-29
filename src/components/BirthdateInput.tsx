"use client";
import Fi from "@/components/Fi";

import { useEffect, useRef, useState } from "react";

const pad = (n: number) => String(n).padStart(2, "0");
const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

/** 숫자만 받아 1995.03.14 꼴로 */
function format(raw: string) {
  const d = raw.replace(/\D/g, "").slice(0, 8);
  if (d.length <= 4) return d;
  if (d.length <= 6) return `${d.slice(0, 4)}.${d.slice(4)}`;
  return `${d.slice(0, 4)}.${d.slice(4, 6)}.${d.slice(6)}`;
}
/** 1995.03.14 → 1995-03-14 (올바른 날짜가 아니면 빈 문자열) */
function toIso(text: string) {
  const m = /^(\d{4})\.(\d{2})\.(\d{2})$/.exec(text);
  if (!m) return "";
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const now = new Date().getFullYear();
  if (y < 1900 || y > now || mo < 1 || mo > 12 || d < 1 || d > daysIn(y, mo)) return "";
  return `${m[1]}-${m[2]}-${m[3]}`;
}

/**
 * 생년월일: 숫자로 바로 입력 (19950314 → 1995.03.14), 📅 를 누르면 연도·월을 바로 고르는 달력.
 * value/onChange 는 YYYY-MM-DD (아직 다 안 적었으면 빈 문자열)
 */
export default function BirthdateInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [text, setText] = useState(value ? value.replaceAll("-", ".") : "");
  const [open, setOpen] = useState(false);
  const thisYear = new Date().getFullYear();
  const [y, setY] = useState(value ? Number(value.slice(0, 4)) : 2000);
  const [m, setM] = useState(value ? Number(value.slice(5, 7)) : 1);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const out = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", out);
    return () => document.removeEventListener("pointerdown", out);
  }, [open]);

  const typed = (raw: string) => {
    const f = format(raw);
    setText(f);
    const iso = toIso(f);
    onChange(iso);
    if (iso) {
      setY(Number(iso.slice(0, 4)));
      setM(Number(iso.slice(5, 7)));
    }
  };
  const pick = (d: number) => {
    const iso = `${y}-${pad(m)}-${pad(d)}`;
    setText(iso.replaceAll("-", "."));
    onChange(iso);
    setOpen(false);
  };
  const bad = text.length === 10 && !toIso(text);
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const cells = [...Array(first).fill(0), ...Array.from({ length: daysIn(y, m) }, (_, i) => i + 1)];
  const years = Array.from({ length: thisYear - 1930 + 1 }, (_, i) => thisYear - i);

  return (
    <div ref={box} className="relative">
      <div className="flex gap-2">
        <input
          className={`input flex-1 tracking-wide ${bad ? "border-red-400" : ""}`}
          inputMode="numeric"
          autoComplete="bday"
          placeholder="1995.03.14"
          value={text}
          onChange={(e) => typed(e.target.value)}
        />
        <button type="button" aria-label="달력" onClick={() => setOpen((o) => !o)} className="btn-ghost shrink-0 px-3 text-lg">
          <Fi name="calendar" size={14} className="mr-1 align-[-0.15em]" />        </button>
      </div>
      {bad && <p className="mt-1 text-xs text-red-600">날짜를 다시 확인해 주세요.</p>}
      {open && (
        <div className="absolute right-0 z-40 mt-1 w-72 rounded-2xl border border-line bg-white p-3 shadow-xl">
          <div className="mb-2 grid grid-cols-[1fr_6rem] gap-2">
            <select className="input px-2 py-1.5" value={y} onChange={(e) => setY(Number(e.target.value))}>
              {years.map((v) => (
                <option key={v} value={v}>
                  {v}년
                </option>
              ))}
            </select>
            <select className="input px-2 py-1.5" value={m} onChange={(e) => setM(Number(e.target.value))}>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((v) => (
                <option key={v} value={v}>
                  {v}월
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-7 gap-0.5 text-center text-sm">
            {["일", "월", "화", "수", "목", "금", "토"].map((d, i) => (
              <span key={d} className={`py-1 text-xs ${i === 0 ? "text-red-500" : "text-muted"}`}>
                {d}
              </span>
            ))}
            {cells.map((d, i) =>
              d ? (
                <button
                  key={i}
                  type="button"
                  onClick={() => pick(d)}
                  className={`rounded-lg py-1.5 hover:bg-accent-soft ${value === `${y}-${pad(m)}-${pad(d)}` ? "bg-accent text-white hover:bg-accent" : ""}`}
                >
                  {d}
                </button>
              ) : (
                <span key={i} />
              ),
            )}
          </div>
        </div>
      )}
    </div>
  );
}
