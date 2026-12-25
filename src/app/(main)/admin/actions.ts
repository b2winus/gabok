"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { allMembers, notify } from "@/lib/push";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import type { Grade, GroupKind, Week } from "@/lib/types";
import { parsePasted } from "@/lib/extract";
import { insertDraftWeek, linkAnnouncements, specialSchemaHint } from "@/lib/weeks";

type WeekInput = Pick<
  Week,
  "service_date" | "service_type" | "service_time" | "praise" | "duties" | "title" | "sermon" | "worship_order" | "announcements" | "prayer_requests" | "notes"
>;

export async function saveWeek(id: string, input: WeekInput, publish?: boolean) {
  const me = await requireAdmin();
  // 처음 게시할 때만 알림
  const { data: before } = publish === true ? await createAdminClient().from("weeks").select("status").eq("id", id).maybeSingle() : { data: null };
  // 저장할 때마다 앞선 주보와 다시 비교 (내용을 고쳤으면 같음/업데이트가 바뀜)
  const announcements = await linkAnnouncements(input.announcements, input.service_date || null, id);
  const { service_time, ...rest } = input;
  const update: Record<string, unknown> = {
    ...rest,
    announcements,
    service_date: input.service_date || null,
  };
  // 특별예배 시각 열(v0.18)은 특별예배를 저장할 때만 씀 (주일예배·전체모임 저장은 예전 그대로)
  if (input.service_type === "special") update.service_time = service_time || "";
  if (publish === true) {
    update.status = "published";
    update.published_at = new Date().toISOString();
  } else if (publish === false) {
    update.status = "draft";
  }
  const { error } = await createAdminClient().from("weeks").update(update).eq("id", id);
  if (error) return { error: specialSchemaHint(error.message) };
  revalidatePath("/", "layout");
  if (publish === true && before && before.status !== "published") {
    const date = input.service_date ? `${Number(input.service_date.slice(5, 7))}월 ${Number(input.service_date.slice(8))}일 ` : "";
    after(async () =>
      notify(await allMembers(me.userId), "news", {
        title: `⛪ ${date}주보가 올라왔어요`,
        body: [input.title, input.sermon?.title].filter(Boolean).join(" · "),
        url: `/weeks/${id}`,
        tag: `week-${id}`,
      }),
    );
  }
  return { ok: true, announcements };
}

export async function createBlankWeek() {
  const s = await requireAdmin();
  const { data, error } = await createAdminClient()
    .from("weeks")
    .insert({ title: "", status: "draft", created_by: s.userId })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  redirect(`/admin/weeks/${data.id}`);
}

export async function deleteWeek(id: string) {
  await requireAdmin();
  const admin = createAdminClient();
  const { data } = await admin.from("weeks").select("source_path").eq("id", id).maybeSingle();
  const paths = (data?.source_path ?? "").split("\n").filter(Boolean);
  if (paths.length) await admin.storage.from("bulletins").remove(paths);
  await admin.from("weeks").delete().eq("id", id);
  revalidatePath("/", "layout");
  redirect("/admin");
}

export async function sourceFileUrl(path: string) {
  await requireAdmin();
  const { data } = await createAdminClient().storage.from("bulletins").createSignedUrl(path, 600);
  return data?.signedUrl ?? null;
}

export async function setMember(
  id: string,
  change: { approved?: boolean; grade?: Grade; family_id?: string | null },
) {
  const s = await requireAdmin();
  if (id === s.userId && change.grade && change.grade !== "admin") return { error: "자기 관리자 권한은 뺄 수 없어요." };
  // 관리자 등급은 role 과 함께 맞춰 둠 (DB 권한 확인에 role 을 씀)
  const update: Record<string, unknown> = { ...change };
  if (change.grade) update.role = change.grade === "admin" ? "admin" : "member";
  const { error } = await createAdminClient().from("profiles").update(update).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/members");
  return { ok: true };
}

export async function saveFamily(input: { id?: string; name: string; leader_id: string | null; kind?: GroupKind }) {
  await requireAdmin();
  const name = input.name.trim();
  if (!name) return { error: "이름을 적어 주세요." };
  const admin = createAdminClient();
  const row = { name, leader_id: input.leader_id || null, ...(input.kind === "nanum" || input.kind === "family" ? { kind: input.kind } : {}) };
  let id = input.id;
  if (id) {
    const { error } = await admin.from("families").update(row).eq("id", id);
    if (error) return { error: error.message };
  } else {
    const { data, error } = await admin.from("families").insert(row).select("id").single();
    if (error) return { error: error.message };
    id = data.id as string;
  }
  // 리더는 자기 가족에 속하게
  if (input.leader_id) await admin.from("profiles").update({ family_id: id }).eq("id", input.leader_id);
  revalidatePath("/admin/members");
  return { ok: true };
}

export async function deleteFamily(id: string) {
  await requireAdmin();
  const { error } = await createAdminClient().from("families").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/members");
  return { ok: true };
}

export async function removeMember(id: string) {
  const s = await requireAdmin();
  if (id === s.userId) return { error: "자기 계정은 지울 수 없어요." };
  const { error } = await createAdminClient().auth.admin.deleteUser(id);
  if (error) return { error: error.message };
  revalidatePath("/admin/members");
  return { ok: true };
}

export async function createFromPaste(text: string) {
  const s = await requireAdmin();
  let id: string;
  try {
    id = await insertDraftWeek(parsePasted(text), s.userId);
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
  redirect(`/admin/weeks/${id}`);
}

export async function parsePastedSermon(text: string) {
  await requireAdmin();
  try {
    return { sermon: parsePasted(text).sermon };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}
