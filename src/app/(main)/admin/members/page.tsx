import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { GRADES, gradeOf, type Family, type Profile } from "@/lib/types";
import MemberRow from "./MemberRow";
import Families from "./Families";

export default async function MembersPage({ searchParams }: PageProps<"/admin/members">) {
  const { userId } = await requireAdmin();
  const sp = await searchParams;
  const filter = typeof sp.g === "string" ? sp.g : "";
  const admin = createAdminClient();
  const [{ data }, { data: fams }] = await Promise.all([
    admin.from("profiles").select("*").order("created_at", { ascending: false }),
    admin.from("families").select("*").order("sort").order("name"),
  ]);
  const all = (data ?? []) as Profile[];
  const families = (fams ?? []) as Family[];
  const waiting = all.filter((p) => !p.approved && p.role !== "admin");
  const members = all.filter((p) => p.approved || p.role === "admin");
  const shown = filter ? members.filter((p) => gradeOf(p) === filter) : members;
  const count = (g: string) => members.filter((p) => gradeOf(p) === g).length;

  return (
    <div className="space-y-6">
      <Link href="/admin" className="text-sm text-muted">← 관리</Link>
      <h1 className="px-1 font-serif text-2xl font-bold">회원 관리</h1>

      <div className="card space-y-1 text-sm leading-6 text-ink/80">
        <p className="label">등급별 권한</p>
        <p><b className="text-accent">관리자</b> 모든 화면과 회원·주보 관리</p>
        <p><b className="text-accent">임원</b> 임원 공지 쓰기·보기, 임원끼리 연락</p>
        <p><b className="text-accent">리더</b> 맡은 가족원에게 전화·문자</p>
        <p><b className="text-accent">청년</b> 가족에 편성, 캘린더·공동체 보기</p>
        <p><b className="text-accent">새가족</b> 이번 주·소식·주보만 보기</p>
      </div>

      <section>
        <p className="label px-1">승인 대기 {waiting.length}명</p>
        <ul className="mt-2 space-y-2">
          {waiting.map((p) => (
            <MemberRow key={p.id} p={p} self={p.id === userId} families={families} />
          ))}
          {!waiting.length && <li className="card p-4 text-sm text-muted">대기 중인 사람이 없어요.</li>}
        </ul>
      </section>

      <Families families={families} members={members} />

      <section>
        <p className="label px-1">회원 {members.length}명</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Link href="/admin/members" className={`rounded-full border px-3 py-1 text-sm ${!filter ? "border-accent bg-accent text-white" : "border-line bg-white"}`}>
            전체
          </Link>
          {GRADES.map((g) => (
            <Link
              key={g.value}
              href={`/admin/members?g=${g.value}`}
              className={`rounded-full border px-3 py-1 text-sm ${filter === g.value ? "border-accent bg-accent text-white" : "border-line bg-white"}`}
            >
              {g.label} {count(g.value)}
            </Link>
          ))}
        </div>
        <ul className="mt-3 grid gap-2 md:grid-cols-2">
          {shown.map((p) => (
            <MemberRow key={p.id} p={p} self={p.id === userId} families={families} />
          ))}
        </ul>
      </section>
    </div>
  );
}
