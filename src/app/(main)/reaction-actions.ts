"use server";

import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { atLeast } from "@/lib/types";
import { isReaction, isTarget, REACTIONS, type ReactionCount } from "@/lib/reactions";

async function member() {
  const s = await getSession();
  if (!s || (!s.profile.approved && s.profile.role !== "admin")) return null;
  return s;
}

/** 여러 대상의 공감을 한 번에 */
export async function reactionsFor(targets: string[]): Promise<Record<string, ReactionCount[]>> {
  const s = await member();
  const list = [...new Set(targets)].filter(isTarget).slice(0, 300);
  if (!s || !list.length) return {};
  const admin = createAdminClient();
  const { data } = await admin.from("reactions").select("target, user_id, emoji, created_at").in("target", list).order("created_at");
  const rows = data ?? [];
  const ids = [...new Set(rows.map((r) => r.user_id as string))];
  const { data: people } = ids.length ? await admin.from("profiles").select("id, name, nickname").in("id", ids) : { data: [] };
  const nameOf = new Map((people ?? []).map((p) => [p.id as string, (p.nickname || p.name || "") as string]));
  const out: Record<string, ReactionCount[]> = {};
  for (const t of list) {
    const mine = rows.filter((r) => r.target === t);
    out[t] = REACTIONS.map((e) => {
      const of = mine.filter((r) => r.emoji === e);
      return { emoji: e, count: of.length, mine: of.some((r) => r.user_id === s.userId), names: of.map((r) => nameOf.get(r.user_id) ?? "") };
    }).filter((x) => x.count > 0);
  }
  return out;
}

/** 공감 달기/거두기 (같은 이모지를 다시 누르면 취소) */
export async function toggleReaction(target: string, emoji: string): Promise<{ error?: string; list?: ReactionCount[] }> {
  const s = await member();
  if (!s || !atLeast(s.profile, "newcomer")) return { error: "회원만 공감할 수 있어요." };
  if (!isTarget(target) || !isReaction(emoji)) return { error: "잘못된 요청이에요." };
  const admin = createAdminClient();
  const { data: had } = await admin.from("reactions").select("emoji").eq("target", target).eq("user_id", s.userId).eq("emoji", emoji).maybeSingle();
  const res = had
    ? await admin.from("reactions").delete().eq("target", target).eq("user_id", s.userId).eq("emoji", emoji)
    : await admin.from("reactions").insert({ target, user_id: s.userId, emoji });
  if (res.error) return { error: res.error.message.includes("reactions") ? "공감 기능 준비 중이에요." : res.error.message };
  return { list: (await reactionsFor([target]))[target] ?? [] };
}
