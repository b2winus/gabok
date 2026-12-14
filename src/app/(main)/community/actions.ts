"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { atLeast, type FamilyMessage, type FamilyPostKind, type PrayerScope } from "@/lib/types";
import { canChatFamily, canEditMeetings, canViewFamily } from "@/lib/family";

async function officer() {
  const s = await getSession();
  if (!s || !atLeast(s.profile, "officer")) throw new Error("임원만 할 수 있어요.");
  return s;
}

export async function postOfficerNotice(input: { title: string; body: string; pinned: boolean }) {
  const s = await officer();
  const title = input.title.trim();
  if (!title) return { error: "제목을 적어 주세요." };
  const { error } = await createAdminClient()
    .from("officer_notices")
    .insert({ title, body: input.body.trim(), pinned: input.pinned, author_id: s.userId });
  if (error) return { error: error.message };
  revalidatePath("/community");
  return { ok: true };
}

export async function deleteOfficerNotice(id: string) {
  const s = await officer();
  const admin = createAdminClient();
  const { data } = await admin.from("officer_notices").select("author_id").eq("id", id).maybeSingle();
  if (data && data.author_id !== s.userId && !atLeast(s.profile, "admin")) return { error: "쓴 사람이나 관리자만 지울 수 있어요." };
  const { error } = await admin.from("officer_notices").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/community");
  return { ok: true };
}

// ── 가족모임 · 말씀 묵상 · 기도제목 ─────────────────────────────

export type FamilyPostInput = {
  kind: FamilyPostKind;
  title: string;
  body: string;
  passage: string;
  meet_date: string;
  place: string;
};

async function familyAccess(familyId: string) {
  const s = await getSession();
  if (!s || (!s.profile.approved && s.profile.role !== "admin")) throw new Error("로그인해 주세요.");
  const { data: f } = await createAdminClient().from("families").select("id, leader_id").eq("id", familyId).maybeSingle();
  if (!f) throw new Error("가족을 찾지 못했어요.");
  const w = { userId: s.userId, profile: s.profile };
  return { s, view: canViewFamily(w, f), editMeetings: canEditMeetings(w, f) };
}

function clean(input: FamilyPostInput) {
  return {
    title: input.title.trim().slice(0, 200),
    body: input.body.trim().slice(0, 5000),
    passage: input.passage.trim().slice(0, 200),
    meet_date: /^\d{4}-\d{2}-\d{2}$/.test(input.meet_date) ? input.meet_date : null,
    place: input.place.trim().slice(0, 200),
  };
}

export async function saveFamilyPost(familyId: string, input: FamilyPostInput, id?: string) {
  const kind = input.kind;
  if (kind !== "meeting" && kind !== "notice") return { error: "종류가 올바르지 않아요." };
  const a = await familyAccess(familyId);
  if (!a.editMeetings) return { error: "가족모임·가족 공지는 리더·임원·관리자만 올릴 수 있어요." };
  const v = clean(input);
  if (!v.title && !v.body) return { error: "내용을 적어 주세요." };
  const admin = createAdminClient();
  if (id) {
    const { data: old } = await admin.from("family_posts").select("author_id, family_id, kind").eq("id", id).maybeSingle();
    if (!old || old.family_id !== familyId || old.kind !== kind) return { error: "글을 찾지 못했어요." };
    const { error } = await admin.from("family_posts").update({ ...v, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) return { error: error.message };
  } else {
    const { error } = await admin.from("family_posts").insert({ ...v, kind, family_id: familyId, author_id: a.s.userId });
    if (error) return { error: error.message };
  }
  revalidatePath("/community");
  return { ok: true };
}

export async function deleteFamilyPost(id: string) {
  const admin = createAdminClient();
  const { data: post } = await admin.from("family_posts").select("author_id, family_id").eq("id", id).maybeSingle();
  if (!post) return { ok: true };
  const a = await familyAccess(post.family_id);
  // 쓴 사람, 또는 그 가족의 리더·임원·관리자
  if (post.author_id !== a.s.userId && !a.editMeetings) return { error: "지울 수 없는 글이에요." };
  const { error } = await admin.from("family_posts").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/community");
  return { ok: true };
}

// ── 가족 그룹 채팅 ─────────────────────────────────────────────

export async function sendFamilyMessage(familyId: string, text: string) {
  const body = text.trim().slice(0, 2000);
  if (!body) return { error: "" };
  const s = await getSession();
  if (!s || (!s.profile.approved && s.profile.role !== "admin")) return { error: "로그인해 주세요." };
  const admin = createAdminClient();
  const { data: f } = await admin.from("families").select("id, leader_id").eq("id", familyId).maybeSingle();
  if (!f || !canChatFamily({ userId: s.userId, profile: s.profile }, f)) return { error: "우리 가족 채팅방에만 쓸 수 있어요." };
  const { data, error } = await admin
    .from("family_messages")
    .insert({ family_id: familyId, author_id: s.userId, body })
    .select("*")
    .single();
  if (error) return { error: error.message };
  return { ok: true, message: data as FamilyMessage };
}

export async function deleteFamilyMessage(id: string) {
  const s = await getSession();
  if (!s) return { error: "로그인해 주세요." };
  const admin = createAdminClient();
  const { data: m } = await admin.from("family_messages").select("author_id").eq("id", id).maybeSingle();
  if (!m) return { ok: true };
  if (m.author_id !== s.userId && !atLeast(s.profile, "admin")) return { error: "내 메시지만 지울 수 있어요." };
  const { error } = await admin.from("family_messages").delete().eq("id", id);
  if (error) return { error: error.message };
  return { ok: true };
}

/** 이전 메시지 더 보기 */
export async function olderFamilyMessages(familyId: string, before: string) {
  const s = await getSession();
  if (!s) return [];
  const admin = createAdminClient();
  const { data: f } = await admin.from("families").select("id, leader_id").eq("id", familyId).maybeSingle();
  if (!f || !canChatFamily({ userId: s.userId, profile: s.profile }, f)) return [];
  const { data } = await admin
    .from("family_messages")
    .select("*")
    .eq("family_id", familyId)
    .lt("created_at", before)
    .order("created_at", { ascending: false })
    .limit(50);
  return ((data ?? []) as FamilyMessage[]).reverse();
}

// ── 기도제목 (한 사람 / 우리 가족 / 가복청년 전체) ─────────────────

export async function savePrayer(input: { scope: PrayerScope; body: string; recipient_id: string | null }, id?: string) {
  const s = await getSession();
  if (!s || (!s.profile.approved && s.profile.role !== "admin") || !atLeast(s.profile, "youth")) return { error: "로그인해 주세요." };
  const body = input.body.trim().slice(0, 3000);
  if (!body) return { error: "기도제목을 적어 주세요." };
  const scope = input.scope;
  if (scope !== "person" && scope !== "family" && scope !== "all") return { error: "공개 범위를 골라 주세요." };
  const admin = createAdminClient();
  const row: Record<string, unknown> = { scope, body, family_id: null, recipient_id: null };
  if (scope === "family") {
    if (!s.profile.family_id) return { error: "가족이 정해지면 가족에게 나눌 수 있어요." };
    row.family_id = s.profile.family_id;
  }
  if (scope === "person") {
    if (!input.recipient_id || input.recipient_id === s.userId) return { error: "나눌 사람을 골라 주세요." };
    const { data: r } = await admin.from("profiles").select("id").eq("id", input.recipient_id).maybeSingle();
    if (!r) return { error: "나눌 사람을 찾지 못했어요." };
    row.recipient_id = input.recipient_id;
  }
  if (id) {
    const { data: old } = await admin.from("prayers").select("author_id").eq("id", id).maybeSingle();
    if (!old || old.author_id !== s.userId) return { error: "내 기도제목만 고칠 수 있어요." };
    const { error } = await admin.from("prayers").update({ ...row, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) return { error: error.message };
  } else {
    const { error } = await admin.from("prayers").insert({ ...row, author_id: s.userId });
    if (error) return { error: error.message };
  }
  revalidatePath("/community");
  return { ok: true };
}

export async function deletePrayer(id: string) {
  const s = await getSession();
  if (!s) return { error: "로그인해 주세요." };
  const admin = createAdminClient();
  const { data: p } = await admin.from("prayers").select("author_id, scope").eq("id", id).maybeSingle();
  if (!p) return { ok: true };
  // 쓴 사람, 또는 공개된 글은 관리자도 정리 가능 (한 사람에게 나눈 글은 쓴 사람만)
  if (p.author_id !== s.userId && !(p.scope !== "person" && atLeast(s.profile, "admin"))) return { error: "지울 수 없는 글이에요." };
  const { error } = await admin.from("prayers").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/community");
  return { ok: true };
}
