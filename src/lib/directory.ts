import { createAdminClient } from "@/lib/supabase/server";
import { BAPTISMS, GENDERS, GRADES, GROUP_LABEL, gradeOf, type Family, type Profile } from "@/lib/types";

export const DIR_COLS = ["이름", "별명", "등급", "가족·나눔터", "연락처", "이메일", "생년월일", "성별", "세례", "가입일"] as const;

/** 승인된 회원 명단 (관리자 내려받기용). 가족 → 이름 순 */
export async function directoryRows() {
  const admin = createAdminClient();
  const [{ data }, { data: fams }] = await Promise.all([
    admin.from("profiles").select("*"),
    admin.from("families").select("*").order("sort").order("name"),
  ]);
  const families = (fams ?? []) as Family[];
  const famIdx = new Map(families.map((f, i) => [f.id, i]));
  const famName = new Map(families.map((f) => [f.id, `${f.name} (${GROUP_LABEL[(f as Family & { kind?: "family" | "nanum" }).kind ?? "family"]})`]));
  const label = <T extends string>(list: { value: T; label: string }[], v: T | null) => list.find((x) => x.value === v)?.label ?? "";
  const people = ((data ?? []) as Profile[]).filter((p) => p.approved || p.role === "admin");
  people.sort((a, b) => (famIdx.get(a.family_id ?? "") ?? 999) - (famIdx.get(b.family_id ?? "") ?? 999) || a.name.localeCompare(b.name, "ko"));
  return people.map((p) => [
    p.name,
    p.nickname ?? "",
    label(GRADES, gradeOf(p)),
    p.family_id ? famName.get(p.family_id) ?? "" : "",
    p.phone ?? "",
    p.email ?? "",
    p.birthdate ? p.birthdate.replaceAll("-", ".") : "",
    label(GENDERS, p.gender),
    label(BAPTISMS, p.baptism),
    p.created_at ? p.created_at.slice(0, 10).replaceAll("-", ".") : "",
  ]);
}

export const todayKst = (now = new Date()) => new Date(now.getTime() + 9 * 3600_000).toISOString().slice(0, 10);
