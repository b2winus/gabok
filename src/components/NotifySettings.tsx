"use client";
import Fi from "./Fi";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/I18nProvider";
import { pushPublicKey, removePushSubscription, savePushSubscription, setNotifyPrefs, testPush } from "@/app/(main)/me/push-actions";

type Prefs = { inbox: boolean; replies: boolean; news: boolean };
type State = "loading" | "unsupported" | "ios-home" | "denied" | "off" | "on";

const b64 = (s: string) => {
  const pad = "=".repeat((4 - (s.length % 4)) % 4);
  const raw = atob((s + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

async function currentSub() {
  const reg = await navigator.serviceWorker.getRegistration("/");
  return reg ? reg.pushManager.getSubscription() : null;
}

/** 이 기기 알림 켜기·끄기 + 종류별 설정 */
export default function NotifySettings({ initial, compact = false }: { initial: Prefs; compact?: boolean }) {
  const { t } = useI18n();
  const n = t.notify;
  const [state, setState] = useState<State>("loading");
  const [prefs, setPrefs] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
      const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone;
      let s: State;
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) s = ios && !standalone ? "ios-home" : "unsupported";
      else if (Notification.permission === "denied") s = "denied";
      else s = (await currentSub()) && Notification.permission === "granted" ? "on" : "off";
      if (alive) setState(s);
    })();
    return () => {
      alive = false;
    };
  }, []);

  const turnOn = async () => {
    setBusy(true);
    setErr("");
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setState(perm === "denied" ? "denied" : "off");
        return;
      }
      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      await navigator.serviceWorker.ready;
      const key = await pushPublicKey();
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) }));
      const j = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
      const r = await savePushSubscription(j);
      if (r.error) throw new Error(r.error);
      setState("on");
    } catch (e) {
      setErr(e instanceof Error ? e.message : n.fail);
    } finally {
      setBusy(false);
    }
  };
  const turnOff = async () => {
    setBusy(true);
    const sub = await currentSub();
    if (sub) {
      await removePushSubscription(sub.endpoint);
      await sub.unsubscribe();
    }
    setState("off");
    setBusy(false);
  };
  const toggle = (k: keyof Prefs) => {
    const next = { ...prefs, [k]: !prefs[k] };
    setPrefs(next);
    setNotifyPrefs(next);
  };

  if (state === "loading") return null;
  if (compact && state === "on") return null;
  return (
    <section className="card space-y-3">
      <p className="label flex items-center gap-1.5"><Fi name="bell" size={14} /> {n.title}</p>
      {state === "ios-home" && <p className="text-sm text-ink/80">{n.iosHome} <a href="/install" className="text-accent underline">📲 설치 방법</a></p>}
      {state === "unsupported" && <p className="text-sm text-muted">{n.unsupported}</p>}
      {state === "denied" && <p className="text-sm text-ink/80">{n.denied}</p>}
      {state === "off" && (
        <>
          <p className="text-sm text-ink/80">{n.offText}</p>
          <button type="button" className="btn w-full" disabled={busy} onClick={turnOn}>
            {busy ? "…" : n.turnOn}
          </button>
        </>
      )}
      {state === "on" && !compact && (
        <>
          <p className="text-sm text-accent">✓ {n.onText}</p>
          <ul className="divide-y divide-line">
            {(["inbox", "replies", "news"] as const).map((k) => (
              <li key={k} className="flex items-center justify-between py-2.5 text-sm">
                <span>{n.kinds[k]}</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={prefs[k]}
                  onClick={() => toggle(k)}
                  className={`relative h-6 w-11 rounded-full transition ${prefs[k] ? "bg-accent" : "bg-line"}`}
                >
                  <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${prefs[k] ? "left-[22px]" : "left-0.5"}`} />
                </button>
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            <button type="button" className="btn-ghost flex-1 text-sm" onClick={() => testPush()}>
              {n.test}
            </button>
            <button type="button" className="btn-ghost flex-1 text-sm" disabled={busy} onClick={turnOff}>
              {n.turnOff}
            </button>
          </div>
        </>
      )}
      {err && <p className="text-xs text-red-600">{err}</p>}
    </section>
  );
}
