"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { notify } from "@/lib/push";
import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { atLeast } from "@/lib/types";

export type ShareMember = { id: string; name: string };

/** 보내기는 승인된 회원(새가족 제외) */
async function sender() {
  const s = await getSession();
  if (!s || (!s.profile.approved && s.profile.role !== "admin")) return null;
  return atLeast(s.profile, "youth") ? s : null;
}

/** 공유 창에 띄울 회원 목록: 최근에 보낸 사람 먼저, 그다음 이름순. 보낼 수 없으면 null */
export async function shareMembers(): Promise<ShareMember[] | null> {
  const s = await sender();
  if (!s) return null;
  const admin = createAdminClient();
  const [{ data: people }, { data: recent }] = await Promise.all([
    admin.from("profiles").select("id, name, nickname").eq("approved", true).neq("id", s.userId).limit(1000),
    admin.from("shares").select("to_id").eq("from_id", s.userId).order("created_at", { ascending: false }).limit(50),
  ]);
  const order = new Map<string, number>();
  for (const r of recent ?? []) if (!order.has(r.to_id)) order.set(r.to_id, order.size);
  return (people ?? [])
    .filter((p) => p.name || p.nickname)
    .map((p) => ({ id: p.id as string, name: (p.nickname ? `${p.name} (${p.nickname})` : p.name) as string }))
    .sort((a, b) => (order.get(a.id) ?? 999) - (order.get(b.id) ?? 999) || a.name.localeCompare(b.name, "ko"));
}

export async function sendShare(input: { to: string[]; title: string; body: string; path: string; note: string }): Promise<{ error?: string; sent?: number }> {
  const s = await sender();
  if (!s) return { error: "회원만 보낼 수 있어요." };
  const to = [...new Set(input.to)].filter((x) => isId(x) && x !== s.userId).slice(0, 30);
  if (!to.length) return { error: "받을 사람을 골라 주세요." };
  const path = input.path.trim();
  if (!path.startsWith("/") || path.startsWith("//") || path.length > 300) return { error: "링크가 올바르지 않아요." };
  const admin = createAdminClient();
  const { data: ok } = await admin.from("profiles").select("id").in("id", to).eq("approved", true);
  const rows = (ok ?? []).map((p) => ({
    from_id: s.userId,
    to_id: p.id,
    title: input.title.trim().slice(0, 200),
    body: input.body.trim().slice(0, 2000),
    path,
    note: input.note.trim().slice(0, 200),
  }));
  if (!rows.length) return { error: "받을 사람을 찾지 못했어요." };
  const { error } = await admin.from("shares").insert(rows);
  if (error) return { error: error.message.includes("shares") ? "받은 소식함 표가 아직 없어요. 관리자에게 알려 주세요." : error.message };
  const from = s.profile.nickname || s.profile.name || "회원";
  after(() =>
    notify(rows.map((r) => r.to_id as string), "inbox", {
      title: `📥 ${from}님이 보냈어요`,
      body: [rows[0].note, rows[0].title].filter(Boolean).join(" · "),
      url: rows.length === 1 ? `/inbox/${s.userId}` : "/inbox",
      tag: `dm-${s.userId}`,
    }),
  );
  return { sent: rows.length };
}

/** 받은 공유는 받은 사람이, 메시지는 보낸 사람이 지울 수 있음 */
export async function deleteShare(id: string): Promise<void> {
  const s = await getSession();
  if (!s || !/^[0-9a-f-]{36}$/.test(id)) return;
  const admin = createAdminClient();
  const { data } = await admin.from("shares").select("from_id, to_id, path").eq("id", id).maybeSingle();
  if (!data) return;
  const mine = data.path ? data.to_id === s.userId || data.from_id === s.userId : data.from_id === s.userId;
  if (!mine) return;
  await admin.from("shares").delete().eq("id", id);
  revalidatePath("/inbox", "layout");
}

const MSG_MAX = 1000;
const isId = (x: string) => /^[0-9a-f-]{36}$/.test(x);

/** 1:1 메시지 보내기 */
export async function sendMessage(to: string, text: string): Promise<{ error?: string; ok?: boolean }> {
  const s = await sender();
  if (!s) return { error: "회원만 메시지를 보낼 수 있어요." };
  const body = text.trim();
  if (!body) return { error: "내용을 적어 주세요." };
  if (body.length > MSG_MAX) return { error: `${MSG_MAX}자까지 쓸 수 있어요.` };
  if (!isId(to) || to === s.userId) return { error: "받을 사람을 찾지 못했어요." };
  const admin = createAdminClient();
  const { data: p } = await admin.from("profiles").select("id").eq("id", to).eq("approved", true).maybeSingle();
  if (!p) return { error: "받을 사람을 찾지 못했어요." };
  const { error } = await admin.from("shares").insert({ from_id: s.userId, to_id: to, body, path: "" });
  if (error) return { error: error.message.includes("path") ? "메시지 기능 준비 중이에요. 관리자에게 알려 주세요." : error.message };
  const from = s.profile.nickname || s.profile.name || "회원";
  after(() =>
    notify([to], "inbox", {
      title: `💬 ${from}`,
      body: body.length > 120 ? body.slice(0, 120) + "…" : body,
      url: `/inbox/${s.userId}`,
      tag: `dm-${s.userId}`,
    }),
  );
  revalidatePath(`/inbox/${to}`);
  return { ok: true };
}

/** 머리줄 받은 소식함 배지 */
export async function unreadCount(): Promise<number> {
  const s = await getSession();
  if (!s) return 0;
  const { count } = await createAdminClient().from("shares").select("id", { count: "exact", head: true }).eq("to_id", s.userId).is("read_at", null);
  return count ?? 0;
}
