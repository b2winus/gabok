import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";
import MemberRow from "./MemberRow";

export default async function MembersPage() {
  const { userId } = await requireAdmin();
  const { data } = await createAdminClient().from("profiles").select("*").order("created_at", { ascending: false });
  const all = (data ?? []) as Profile[];
  const waiting = all.filter((p) => !p.approved && p.role !== "admin");
  const members = all.filter((p) => p.approved || p.role === "admin");
  return (
    <div className="space-y-5">
      <Link href="/admin" className="text-sm text-muted">← 관리</Link>
      <h1 className="px-1 font-serif text-2xl font-bold">회원 관리</h1>
      <section>
        <p className="label px-1">승인 대기 {waiting.length}명</p>
        <ul className="mt-2 space-y-2">
          {waiting.map((p) => <MemberRow key={p.id} p={p} self={p.id === userId} />)}
          {!waiting.length && <li className="card p-4 text-sm text-muted">대기 중인 사람이 없어요.</li>}
        </ul>
      </section>
      <section>
        <p className="label px-1">회원 {members.length}명</p>
        <ul className="mt-2 space-y-2">
          {members.map((p) => <MemberRow key={p.id} p={p} self={p.id === userId} />)}
        </ul>
      </section>
    </div>
  );
}
