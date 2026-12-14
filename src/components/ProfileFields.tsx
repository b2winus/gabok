"use client";

import { BAPTISMS, GENDERS, formatPhone, type Baptism, type Gender } from "@/lib/types";
import type { Dict } from "@/lib/i18n";
import { useI18n } from "./I18nProvider";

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
export function checkProfileForm(f: ProfileForm, t: Dict): string | null {
  const n = t.profile.need;
  if (!f.name.trim()) return n.name;
  if (f.phone.replace(/\D/g, "").length < 10) return n.phone;
  if (!f.birthdate) return n.birthdate;
  if (!f.gender) return n.gender;
  if (!f.baptism) return n.baptism;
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
  const { t } = useI18n();
  const p = t.profile;
  const set = <K extends keyof ProfileForm>(k: K, v: ProfileForm[K]) => onChange({ ...f, [k]: v });
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <input className="input" placeholder={p.name} value={f.name} onChange={(e) => set("name", e.target.value)} />
        <input className="input" placeholder={p.nickname} value={f.nickname} onChange={(e) => set("nickname", e.target.value)} />
      </div>
      <input
        className="input"
        type="tel"
        inputMode="numeric"
        placeholder={p.phone}
        autoComplete="tel"
        value={f.phone}
        onChange={(e) => set("phone", formatPhone(e.target.value))}
      />
      <label className="block">
        <span className="mb-1 block text-xs text-muted">{p.birthdate}</span>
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
        <span className="mb-1.5 block text-xs text-muted">{p.gender}</span>
        <Choice options={GENDERS.map((g) => ({ ...g, label: t.genders[g.value] }))} value={f.gender} onChange={(v) => set("gender", v)} />
      </div>
      <div>
        <span className="mb-1.5 block text-xs text-muted">{p.baptism}</span>
        <Choice options={BAPTISMS.map((b) => ({ ...b, label: t.baptisms[b.value] }))} value={f.baptism} onChange={(v) => set("baptism", v)} />
      </div>
    </div>
  );
}
