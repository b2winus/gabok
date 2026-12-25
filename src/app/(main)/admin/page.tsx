import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/format";
import Uploader from "./Uploader";
import ManualPaste from "./ManualPaste";
import { aiEnabled, manualPrompt } from "@/lib/extract";
import { createBlankWeek } from "./actions";

export default async function AdminPage() {
  await requireAdmin();
  const admin = createAdminClient();
  const [{ data: weeks }, { count: pending }] = await Promise.all([
    admin
      .from("weeks")
      .select("id, service_date, service_type, praise, title, status, created_at")
      .order("created_at", { ascending: false })
      .limit(100),
    admin.from("profiles").select("id", { count: "exact", head: true }).eq("approved", false).neq("role", "admin"),
  ]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between px-1 pt-2">
        <h1 className="font-serif text-2xl font-bold">관리</h1>
        <Link href="/admin/members" className="btn-ghost">
          회원 관리{pending ? <span className="rounded-full bg-gold px-1.5 text-xs text-white">{pending}</span> : null}
        </Link>
      </div>

      {aiEnabled() ? (
        <>
          <Uploader />
          <details className="card">
            <summary className="cursor-pointer text-sm text-muted">AI 키 없이 무료로 정리하기 (복사·붙여넣기)</summary>
            <div className="mt-3">
              <ManualPaste prompt={manualPrompt()} />
            </div>
          </details>
        </>
      ) : (
        <section className="card">
          <p className="label">새 주보 올리기 (복사·붙여넣기)</p>
          <div className="mt-2">
            <ManualPaste prompt={manualPrompt()} />
          </div>
        </section>
      )}

      <form action={createBlankWeek} className="text-center">
        <button className="text-sm text-muted underline">파일 없이 직접 입력하기</button>
      </form>

      <section>
        <p className="label px-1">올린 주보</p>
        <ul className="mt-2 space-y-2">
          {(weeks ?? []).map((w) => (
            <li key={w.id}>
              <Link href={`/admin/weeks/${w.id}`} className="card flex items-center justify-between p-4 hover:border-accent/40">
                <div>
                  <p className="text-xs text-muted">
                    {formatDate(w.service_date) || "날짜 미정"} · {w.service_type === "special" ? "✨ 특별예배" : w.service_type === "gathering" ? "🌱 전체모임" : "⛪ 주일예배"}
                    {w.praise ? (w.praise.kind === "afternoon" ? " · 🕑 오후예배" : " · 🎶 찬양예배") : ""}
                  </p>
                  <p className="font-semibold">{w.title || "(제목 없음)"}</p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    w.status === "published" ? "bg-accent-soft text-accent" : "bg-paper text-muted"
                  }`}
                >
                  {w.status === "published" ? "게시됨" : "임시저장"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
