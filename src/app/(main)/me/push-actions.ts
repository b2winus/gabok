"use server";

import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { NOTIFY_KINDS, prefsOf, vapid, type NotifyPrefs } from "@/lib/push";

export async function pushPublicKey(): Promise<string> {
  return (await vapid()).publicKey;
}

/** 이 기기의 알림 구독 저장 */
export async function savePushSubscription(sub: { endpoint: string; keys: { p256dh: string; auth: string } }): Promise<{ error?: string }> {
  const s = await getSession();
  if (!s) return { error: "로그인해 주세요." };
  if (!/^https:\/\//.test(sub.endpoint) || !sub.keys?.p256dh || !sub.keys?.auth) return { error: "알림을 켜지 못했어요." };
  const { error } = await createAdminClient()
    .from("push_subscriptions")
    .upsert({ endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth, user_id: s.userId }, { onConflict: "endpoint" });
  return error ? { error: error.message } : {};
}

export async function removePushSubscription(endpoint: string): Promise<void> {
  const s = await getSession();
  if (!s) return;
  await createAdminClient().from("push_subscriptions").delete().eq("endpoint", endpoint).eq("user_id", s.userId);
}

export async function myNotifyPrefs(): Promise<NotifyPrefs> {
  const s = await getSession();
  return prefsOf(s?.profile && (s.profile as unknown as { notify?: unknown }).notify);
}

export async function setNotifyPrefs(p: NotifyPrefs): Promise<void> {
  const s = await getSession();
  if (!s) return;
  const clean = Object.fromEntries(NOTIFY_KINDS.map((k) => [k, !!p[k]]));
  await createAdminClient().from("profiles").update({ notify: clean }).eq("id", s.userId);
}

/** 알림이 잘 오는지 나에게 시험 알림 */
export async function testPush(): Promise<void> {
  const s = await getSession();
  if (!s) return;
  const { notify } = await import("@/lib/push");
  await notify([s.userId], "inbox", { title: "가복청년", body: "알림이 잘 와요! 🔔", url: "/inbox", tag: "test" });
}
