"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { notify } from "@/lib/push";
import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { atLeast } from "@/lib/types";
import { SQUARE_MAX } from "@/lib/square";

/** 광장은 승인된 회원(새가족 제외) 누구나 */
async function member() {
  const s = await getSession();
  if (!s || (!s.profile.approved && s.profile.role !== "admin")) return null;
  return atLeast(s.profile, "youth") ? s : null;
}

const isId = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/.test(v);

/** 맨 위 글의 댓글 수·마지막 활동 시각을 다시 셈 */
async function touchRoot(rootId: string, bump: boolean) {
  const admin = createAdminClient();
  const { count } = await admin.from("square_posts").select("id", { count: "exact", head: true }).eq("root_id", rootId).eq("deleted", false);
  await admin
    .from("square_posts")
    .update({ reply_count: count ?? 0, ...(bump ? { last_at: new Date().toISOString() } : {}) })
    .eq("id", rootId);
}

/** 새 글 (parentId 없음) 또는 댓글·답글 (parentId = 답할 글이나 댓글) */
export async function postSquare(body: string, parentId?: string): Promise<{ error?: string; id?: string }> {
  const s = await member();
  if (!s) return { error: "회원만 광장에 글을 쓸 수 있어요." };
  const text = body.trim();
  if (!text) return { error: "내용을 적어 주세요." };
  if (text.length > SQUARE_MAX) return { error: `${SQUARE_MAX}자까지 쓸 수 있어요.` };
  const admin = createAdminClient();
  let root_id: string | null = null;
  let notifyTo: string[] = [];
  if (parentId) {
    if (!isId(parentId)) return { error: "글을 찾지 못했어요." };
    const { data: parent } = await admin.from("square_posts").select("id, root_id, user_id").eq("id", parentId).maybeSingle();
    if (!parent) return { error: "글이 지워졌어요." };
    root_id = parent.root_id ?? parent.id;
    notifyTo = [parent.user_id as string];
    if (parent.root_id) {
      const { data: root } = await admin.from("square_posts").select("user_id").eq("id", parent.root_id).maybeSingle();
      if (root) notifyTo.push(root.user_id as string);
    }
  }
  const { data, error } = await admin
    .from("square_posts")
    .insert({ body: text, user_id: s.userId, root_id, parent_id: parentId ?? null })
    .select("id")
    .maybeSingle();
  if (error) return { error: error.message.includes("square_posts") ? "광장 표가 아직 없어요. 관리자에게 알려 주세요." : error.message };
  if (root_id) {
    await touchRoot(root_id, true);
    const who = s.profile.nickname || s.profile.name || "회원";
    const rid = root_id;
    after(() =>
      notify(notifyTo.filter((u) => u !== s.userId), "replies", { title: `💬 ${who}님이 답글을 달았어요`, body: text, url: `/community/square/${rid}`, tag: `square-${rid}` }),
    );
  }
  revalidatePath("/community/square");
  return { id: data?.id };
}

/** 자기 글, 또는 관리자. 답글이 달린 글은 "삭제된 글"로 남겨 대화가 끊기지 않게 */
export async function deleteSquare(id: string): Promise<{ error?: string }> {
  const s = await member();
  if (!s || !isId(id)) return { error: "회원만 지울 수 있어요." };
  const admin = createAdminClient();
  const { data } = await admin.from("square_posts").select("id, user_id, root_id").eq("id", id).maybeSingle();
  if (!data) return {};
  if (data.user_id !== s.userId && !atLeast(s.profile, "admin")) return { error: "내가 쓴 글만 지울 수 있어요." };
  const { count } = await admin.from("square_posts").select("id", { count: "exact", head: true }).eq("parent_id", id);
  if (count) await admin.from("square_posts").update({ deleted: true }).eq("id", id);
  else await admin.from("square_posts").delete().eq("id", id);
  if (data.root_id) await touchRoot(data.root_id, false);
  revalidatePath("/community/square");
  return {};
}
