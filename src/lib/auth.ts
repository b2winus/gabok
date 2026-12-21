import { cache } from "react";
import { redirect } from "next/navigation";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { atLeast, type Grade, type Profile } from "@/lib/types";

function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/** 로그인한 사용자와 프로필. ADMIN_EMAILS에 있는 사람은 자동으로 관리자·승인 처리. */
// 한 요청 안에서 레이아웃·페이지가 여러 번 불러도 한 번만 조회 (cache)
export const getSession = cache(async (): Promise<{ userId: string; profile: Profile } | null> => {
  const supabase = await createClient();
  // getClaims: 서명 키로 토큰을 바로 확인해서 인증 서버 왕복을 줄임
  const { data: claimsData } = await supabase.auth.getClaims();
  const c = claimsData?.claims;
  if (!c?.sub) return null;
  const user = { id: c.sub, email: (c.email as string | undefined) ?? "", user_metadata: (c.user_metadata ?? {}) as Record<string, unknown> };

  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  let profile = data as Profile | null;

  const shouldBeAdmin = !!user.email && adminEmails().includes(user.email.toLowerCase());
  if (!profile || (shouldBeAdmin && (profile.role !== "admin" || !profile.approved))) {
    const admin = createAdminClient();
    const meta = (user.user_metadata ?? {}) as Record<string, string | undefined>;
    const { data: upserted } = await admin
      .from("profiles")
      .upsert({
        id: user.id,
        email: user.email,
        ...(profile
          ? {}
          : {
              name: meta.name ?? "",
              nickname: meta.nickname ?? "",
              phone: meta.phone ?? "",
              birthdate: meta.birthdate || null,
              gender: meta.gender || null,
              baptism: meta.baptism || null,
            }),
        ...(shouldBeAdmin ? { role: "admin", grade: "admin", approved: true } : {}),
      })
      .select("*")
      .single();
    profile = upserted as Profile;
  }
  return { userId: user.id, profile };
});

/** 둘러보기 화면용: 승인된 회원이면 세션, 아니면(비회원·승인 대기) null. 보내지 않고 그대로 보여 줌 */
export async function getViewer() {
  const s = await getSession();
  if (!s || (!s.profile.approved && s.profile.role !== "admin")) return null;
  return s;
}

/** 승인된 회원만 통과. 아니면 로그인/승인대기 화면으로. */
export async function requireMember() {
  const s = await getSession();
  if (!s) redirect("/login");
  if (!s.profile.approved && s.profile.role !== "admin") redirect("/pending");
  return s;
}

/** 이 등급 이상만 통과 */
export async function requireGrade(g: Grade) {
  const s = await requireMember();
  if (!atLeast(s.profile, g)) redirect("/");
  return s;
}

export async function requireAdmin() {
  const s = await requireMember();
  if (!atLeast(s.profile, "admin")) redirect("/");
  return s;
}
