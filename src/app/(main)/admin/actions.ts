"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import type { Week } from "@/lib/types";
import { parsePasted } from "@/lib/extract";
import { insertDraftWeek } from "@/lib/weeks";

type WeekInput = Pick<
  Week,
  "service_date" | "title" | "sermon" | "worship_order" | "announcements" | "prayer_requests" | "notes"
>;

export async function saveWeek(id: string, input: WeekInput, publish?: boolean) {
  await requireAdmin();
  const update: Record<string, unknown> = {
    ...input,
    service_date: input.service_date || null,
  };
  if (publish === true) {
    update.status = "published";
    update.published_at = new Date().toISOString();
  } else if (publish === false) {
    update.status = "draft";
  }
  const { error } = await createAdminClient().from("weeks").update(update).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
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

export async function setMember(id: string, change: { approved?: boolean; role?: "member" | "admin" }) {
  const s = await requireAdmin();
  if (id === s.userId && change.role === "member") return { error: "자기 관리자 권한은 뺄 수 없어요." };
  const { error } = await createAdminClient().from("profiles").update(change).eq("id", id);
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
