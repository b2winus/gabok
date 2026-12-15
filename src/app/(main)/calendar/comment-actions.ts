"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { atLeast } from "@/lib/types";

export type Comment = { id: string; target: string; user_id: string; body: string; created_at: string; name: string };

/** 댓글은 승인된 회원(새가족 제외) */
async function member() {
  const s = await getSession();
  if (!s || (!s.profile.approved && s.profile.role !== "admin")) return null;
  return atLeast(s.profile, "youth") ? s : null;
}

/** 여러 일정의 댓글을 한 번에 (서버 화면에서 씀) */
export async function commentsFor(targets: string[]): Promise<Record<string, Comment[]>> {
  const out: Record<string, Comment[]> = {};
  if (!targets.length || !(await member())) return out;
  const { data } = await createAdminClient()
    .from("comments")
    .select("id, target, user_id, body, created_at, profiles(name, nickname)")
    .in("target", targets)
    .order("created_at", { ascending: true })
    .limit(500);
  for (const r of (data ?? []) as unknown as (Omit<Comment, "name"> & { profiles: { name: string; nickname: string | null } | null })[]) {
    (out[r.target] ??= []).push({
      id: r.id, target: r.target, user_id: r.user_id, body: r.body, created_at: r.created_at,
      name: r.profiles?.nickname || r.profiles?.name || "",
    });
  }
  return out;
}

export async function addComment(target: string, body: string): Promise<{ error?: string }> {
  const s = await member();
  if (!s) return { error: "회원만 댓글을 달 수 있어요." };
  const text = body.trim().slice(0, 1000);
  if (!text || !target || target.length > 300) return { error: "댓글을 적어 주세요." };
  const { error } = await createAdminClient().from("comments").insert({ target, body: text, user_id: s.userId });
  if (error) return { error: error.message };
  revalidatePath("/calendar");
  return {};
}

/** 자기 댓글, 또는 관리자 */
export async function deleteComment(id: string): Promise<{ error?: string }> {
  const s = await member();
  if (!s) return { error: "회원만 지울 수 있어요." };
  const admin = createAdminClient();
  const { data } = await admin.from("comments").select("user_id").eq("id", id).maybeSingle();
  if (!data) return {};
  if (data.user_id !== s.userId && !atLeast(s.profile, "admin")) return { error: "내가 쓴 댓글만 지울 수 있어요." };
  await admin.from("comments").delete().eq("id", id);
  revalidatePath("/calendar");
  return {};
}

/** 일정별 댓글 수 (월·주 보기에서 💬 표시) */
export async function commentCounts(targets: string[]): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  if (!targets.length || !(await member())) return out;
  const { data } = await createAdminClient().from("comments").select("target").in("target", targets).limit(5000);
  for (const r of data ?? []) out[r.target] = (out[r.target] ?? 0) + 1;
  return out;
}
