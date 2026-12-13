"use client";

import { useTransition } from "react";
import { BAPTISMS, GENDERS, labelOf, type Profile } from "@/lib/types";
import { removeMember, setMember } from "../actions";

export default function MemberRow({ p, self }: { p: Profile; self: boolean }) {
  const [pending, start] = useTransition();
  const act = (fn: () => Promise<{ error?: string } | { ok: boolean }>) =>
    start(async () => {
      const r = await fn();
      if ("error" in r && r.error) alert(r.error);
    });
  return (
    <li className="card flex flex-wrap items-center gap-2 p-4">
      <div className="min-w-0 flex-1">
        <p className="font-semibold">
          {p.name || "(이름 없음)"}
          {p.nickname && <span className="ml-1 font-normal text-muted">({p.nickname})</span>}{" "}
          {p.role === "admin" && <span className="ml-1 rounded bg-accent-soft px-1.5 text-xs text-accent">관리자</span>}
        </p>
        <p className="mt-0.5 text-sm text-ink/80">
          {[
            labelOf(GENDERS, p.gender),
            p.birthdate ? p.birthdate.replaceAll("-", ".") : "",
            labelOf(BAPTISMS, p.baptism),
          ]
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
      {!p.approved && p.role !== "admin" ? (
        <>
          <button className="btn py-1.5" disabled={pending} onClick={() => act(() => setMember(p.id, { approved: true }))}>승인</button>
          <button className="btn-ghost py-1.5" disabled={pending} onClick={() => confirm(`${p.name} 가입을 거절할까요?`) && act(() => removeMember(p.id))}>거절</button>
        </>
      ) : (
        !self && (
          <>
            <button className="btn-ghost py-1.5 text-xs" disabled={pending} onClick={() => act(() => setMember(p.id, { role: p.role === "admin" ? "member" : "admin" }))}>
              {p.role === "admin" ? "관리자 해제" : "관리자로"}
            </button>
            <button className="btn-ghost py-1.5 text-xs" disabled={pending} onClick={() => confirm(`${p.name} 님을 내보낼까요?`) && act(() => removeMember(p.id))}>내보내기</button>
          </>
        )
      )}
    </li>
  );
}
