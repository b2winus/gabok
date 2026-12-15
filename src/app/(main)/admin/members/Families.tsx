"use client";

import { useState, useTransition } from "react";
import { atLeast, GROUP_LABEL, type Family, type GroupKind, type Profile } from "@/lib/types";
import { deleteFamily, saveFamily } from "../actions";

/** 소그룹 만들기·이름·리더 정하기: 가족(청년) · 나눔터(성도) */
export default function Families({ families, members }: { families: Family[]; members: Profile[] }) {
  return (
    <div className="space-y-6">
      <Groups kind="family" families={families.filter((f) => f.kind !== "nanum")} members={members} />
      <Groups kind="nanum" families={families.filter((f) => f.kind === "nanum")} members={members} />
    </div>
  );
}

function Groups({ kind, families, members }: { kind: GroupKind; families: Family[]; members: Profile[] }) {
  const label = GROUP_LABEL[kind];
  const [pending, start] = useTransition();
  const [name, setName] = useState("");
  const leaders = members.filter((m) => atLeast(m, "leader"));
  const count = (id: string) => members.filter((m) => m.family_id === id).length;
  const run = (fn: () => Promise<{ error?: string } | { ok: boolean }>, after?: () => void) =>
    start(async () => {
      const r = await fn();
      if ("error" in r && r.error) alert(r.error);
      else after?.();
    });

  return (
    <section className={pending ? "opacity-60" : ""}>
      <p className="label px-1">
        {label} {families.length}개 <span className="font-normal normal-case text-muted">· {kind === "nanum" ? "성도 소그룹" : "청년 소그룹"}</span>
      </p>
      <p className="mt-1 px-1 text-xs text-muted">리더 칸에는 리더 이상 등급만 나와요. 회원의 {label}는 아래 회원 목록에서 정해요.</p>
      <ul className="mt-2 grid gap-2 md:grid-cols-2">
        {families.map((f) => (
          <li key={f.id} className="card flex flex-wrap items-center gap-2 p-3">
            <input
              className="input min-w-0 flex-1 py-2 font-semibold"
              defaultValue={f.name}
              onBlur={(e) => e.target.value.trim() !== f.name && run(() => saveFamily({ id: f.id, name: e.target.value, leader_id: f.leader_id }))}
            />
            <select
              className="input w-36 py-2"
              value={f.leader_id ?? ""}
              onChange={(e) => run(() => saveFamily({ id: f.id, name: f.name, leader_id: e.target.value || null }))}
            >
              <option value="">리더 없음</option>
              {leaders.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
            <span className="text-xs text-muted">{count(f.id)}명</span>
            <button
              className="text-xs text-muted underline"
              onClick={() => confirm(`${f.name} ${label}를 지울까요? 속한 사람은 '없음'이 돼요.`) && run(() => deleteFamily(f.id))}
            >
              삭제
            </button>
          </li>
        ))}
      </ul>
      <form
        className="mt-2 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => saveFamily({ name, leader_id: null, kind }), () => setName(""));
        }}
      >
        <input className="input" placeholder={kind === "nanum" ? "새 나눔터 이름 (예: 사랑 나눔터)" : "새 가족 이름 (예: 아브라함 가족)"} value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn shrink-0" disabled={!name.trim()}>
          추가
        </button>
      </form>
    </section>
  );
}
