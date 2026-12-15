"use client";

import { useTransition } from "react";
import { BAPTISMS, GENDERS, GRADES, GROUP_LABEL, gradeOf, labelOf, type Family, type Grade, type Profile } from "@/lib/types";
import { removeMember, setMember } from "../actions";

export default function MemberRow({ p, self, families }: { p: Profile; self: boolean; families: Family[] }) {
  const [pending, start] = useTransition();
  const act = (fn: () => Promise<{ error?: string } | { ok: boolean }>) =>
    start(async () => {
      const r = await fn();
      if ("error" in r && r.error) alert(r.error);
    });
  const grade = gradeOf(p);
  const waiting = !p.approved && p.role !== "admin";
  return (
    <li className={`card space-y-3 p-4 ${pending ? "opacity-60" : ""}`}>
      <div className="flex flex-wrap items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="font-semibold">
            {p.name || "(이름 없음)"}
            {p.nickname && <span className="ml-1 font-normal text-muted">({p.nickname})</span>}
            <span className="ml-1.5 rounded bg-accent-soft px-1.5 py-0.5 align-middle text-xs text-accent">{labelOf(GRADES, grade)}</span>
          </p>
          <p className="mt-0.5 text-sm text-ink/80">
            {[labelOf(GENDERS, p.gender), p.birthdate ? p.birthdate.replaceAll("-", ".") : "", labelOf(BAPTISMS, p.baptism)]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <p className="truncate text-xs text-muted">
            {p.phone && (
              <a href={`tel:${p.phone}`} className="mr-2 underline">
                {p.phone}
              </a>
            )}
            {p.email}
          </p>
        </div>
        {waiting ? (
          <div className="flex gap-2">
            <button className="btn py-1.5" disabled={pending} onClick={() => act(() => setMember(p.id, { approved: true }))}>
              승인
            </button>
            <button
              className="btn-ghost py-1.5"
              disabled={pending}
              onClick={() => confirm(`${p.name} 가입을 거절할까요?`) && act(() => removeMember(p.id))}
            >
              거절
            </button>
          </div>
        ) : (
          !self && (
            <button
              className="text-xs text-muted underline"
              disabled={pending}
              onClick={() => confirm(`${p.name} 님을 내보낼까요?`) && act(() => removeMember(p.id))}
            >
              내보내기
            </button>
          )
        )}
      </div>
      {!waiting && (
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="mb-1 block text-xs text-muted">등급</span>
            <select
              className="input py-2"
              value={grade}
              disabled={pending || self}
              onChange={(e) => act(() => setMember(p.id, { grade: e.target.value as Grade }))}
            >
              {GRADES.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-muted">{grade === "member" ? "나눔터" : "가족"}</span>
            <select
              className="input py-2"
              value={p.family_id ?? ""}
              disabled={pending}
              onChange={(e) => act(() => setMember(p.id, { family_id: e.target.value || null }))}
            >
              <option value="">— 없음</option>
              {/* 성도는 나눔터를, 청년은 가족을 먼저 */}
              {(grade === "member" ? (["nanum", "family"] as const) : (["family", "nanum"] as const)).map((k) => {
                const list = families.filter((f) => (f.kind ?? "family") === k);
                return list.length ? (
                  <optgroup key={k} label={GROUP_LABEL[k]}>
                    {list.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </optgroup>
                ) : null;
              })}
            </select>
          </label>
        </div>
      )}
    </li>
  );
}
