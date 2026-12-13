"use client";

import { BAPTISMS, GENDERS, formatPhone, type Baptism, type Gender } from "@/lib/types";

export type ProfileForm = {
  name: string;
  nickname: string;
  phone: string;
  birthdate: string;
  gender: Gender | "";
  baptism: Baptism | "";
};

export const emptyProfileForm: ProfileForm = {
  name: "",
  nickname: "",
  phone: "",
  birthdate: "",
  gender: "",
  baptism: "",
};

/** 빠진 항목이 있으면 안내 문구, 다 채웠으면 null */
export function checkProfileForm(f: ProfileForm): string | null {
  if (!f.name.trim()) return "이름을 적어 주세요.";
  if (f.phone.replace(/\D/g, "").length < 10) return "연락처(휴대폰 번호)를 확인해 주세요.";
  if (!f.birthdate) return "생년월일을 골라 주세요.";
  if (!f.gender) return "성별을 골라 주세요.";
  if (!f.baptism) return "세례 여부를 골라 주세요.";
  return null;
}

function Choice<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T | "";
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`rounded-full border px-3.5 py-1.5 text-sm transition ${
            value === o.value ? "border-accent bg-accent text-white" : "border-line bg-white text-ink hover:border-accent/50"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export default function ProfileFields({
  value: f,
  onChange,
}: {
  value: ProfileForm;
  onChange: (v: ProfileForm) => void;
}) {
  const set = <K extends keyof ProfileForm>(k: K, v: ProfileForm[K]) => onChange({ ...f, [k]: v });
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <input className="input" placeholder="이름" value={f.name} onChange={(e) => set("name", e.target.value)} />
        <input className="input" placeholder="별명 (선택)" value={f.nickname} onChange={(e) => set("nickname", e.target.value)} />
      </div>
      <input
        className="input"
        type="tel"
        inputMode="numeric"
        placeholder="연락처 010-0000-0000"
        autoComplete="tel"
        value={f.phone}
        onChange={(e) => set("phone", formatPhone(e.target.value))}
      />
      <label className="block">
        <span className="mb-1 block text-xs text-muted">생년월일</span>
        <input
          className="input"
          type="date"
          min="1960-01-01"
          max={new Date().toISOString().slice(0, 10)}
          value={f.birthdate}
          onChange={(e) => set("birthdate", e.target.value)}
        />
      </label>
      <div>
        <span className="mb-1.5 block text-xs text-muted">성별</span>
        <Choice options={GENDERS} value={f.gender} onChange={(v) => set("gender", v)} />
      </div>
      <div>
        <span className="mb-1.5 block text-xs text-muted">세례 여부</span>
        <Choice options={BAPTISMS} value={f.baptism} onChange={(v) => set("baptism", v)} />
      </div>
    </div>
  );
}
