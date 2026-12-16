import "server-only";
import * as webpush from "web-push";
import { createAdminClient } from "@/lib/supabase/server";

/** 알림 종류: 받은 소식(회원이 보내 줌) · 광장 답글 · 새 소식/주보 */
export type NotifyKind = "inbox" | "replies" | "news";
export const NOTIFY_KINDS: NotifyKind[] = ["inbox", "replies", "news"];
export type NotifyPrefs = Record<NotifyKind, boolean>;
export const prefsOf = (v: unknown): NotifyPrefs => {
  const o = (v && typeof v === "object" ? v : {}) as Partial<NotifyPrefs>;
  return { inbox: o.inbox !== false, replies: o.replies !== false, news: o.news !== false };
};

type Vapid = { publicKey: string; privateKey: string };
let cached: Vapid | null = null;

/** VAPID 키: 처음 한 번 서버가 만들어 app_config에 저장 (사람이 비밀 키를 다룰 필요 없음) */
export async function vapid(): Promise<Vapid> {
  if (cached) return cached;
  const admin = createAdminClient();
  const read = async () => (await admin.from("app_config").select("value").eq("key", "vapid").maybeSingle()).data?.value as Vapid | undefined;
  let v = await read();
  if (!v) {
    const k = webpush.generateVAPIDKeys();
    await admin.from("app_config").insert({ key: "vapid", value: k });
    v = (await read()) ?? k; // 동시에 만들었으면 먼저 저장된 것을 씀
  }
  cached = v;
  return v;
}

/**
 * 회원들에게 푸시 알림. 그 종류를 끈 사람은 빼고, 없어진 구독(404/410)은 지움.
 * 실패해도 본래 작업에는 영향 없음.
 */
export async function notify(userIds: string[], kind: NotifyKind, msg: { title: string; body: string; url: string; tag?: string }) {
  try {
    const ids = [...new Set(userIds)].filter(Boolean);
    if (!ids.length) return;
    const admin = createAdminClient();
    const { data: people } = await admin.from("profiles").select("id, notify").in("id", ids);
    const allowed = (people ?? []).filter((p) => prefsOf(p.notify)[kind]).map((p) => p.id as string);
    if (!allowed.length) return;
    const { data: subs } = await admin.from("push_subscriptions").select("endpoint, p256dh, auth").in("user_id", allowed);
    if (!subs?.length) return;
    const v = await vapid();
    webpush.setVapidDetails("https://gabok.vercel.app", v.publicKey, v.privateKey);
    const payload = JSON.stringify({ title: msg.title, body: msg.body.slice(0, 180), url: msg.url, tag: msg.tag });
    const gone: string[] = [];
    await Promise.all(
      subs.map((s) =>
        webpush
          .sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 60 * 60 * 24 })
          .catch((e: { statusCode?: number }) => {
            if (e?.statusCode === 404 || e?.statusCode === 410) gone.push(s.endpoint);
          }),
      ),
    );
    if (gone.length) await admin.from("push_subscriptions").delete().in("endpoint", gone);
  } catch (e) {
    console.warn("push failed", e);
  }
}

/** 새 소식·주보 알림 대상: 승인된 회원 전체 (보낸 사람 빼고) */
export async function allMembers(except?: string): Promise<string[]> {
  const { data } = await createAdminClient().from("profiles").select("id").eq("approved", true).limit(2000);
  return (data ?? []).map((p) => p.id as string).filter((id) => id !== except);
}
