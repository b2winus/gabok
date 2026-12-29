"use client";
import Fi from "@/components/Fi";

import { useState } from "react";
import { useI18n } from "./I18nProvider";

type App = { id: "naver" | "kakao" | "tmap" | "google" | "apple"; os?: "ios" | "android" };

const APPS: App[] = [
  { id: "naver" },
  { id: "kakao" },
  { id: "tmap" },
  { id: "google" },
  { id: "apple", os: "ios" },
];

const KEY = "gabok.mapApp";

function platform(): "ios" | "android" | "other" {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && "ontouchend" in document)) return "ios";
  if (/Android/.test(ua)) return "android";
  return "other";
}

/** 앱 스킴을 열고, 앱이 없어서 화면이 그대로면 웹 지도로 */
function openWithFallback(appUrl: string, webUrl: string) {
  let left = false;
  const onHide = () => {
    if (document.hidden) left = true;
  };
  document.addEventListener("visibilitychange", onHide);
  window.location.href = appUrl;
  setTimeout(() => {
    document.removeEventListener("visibilitychange", onHide);
    if (!left && !document.hidden) window.location.href = webUrl;
  }, 1600);
}

/** 안드로이드: intent:// 를 쓰면 앱이 없을 때 자동으로 웹 주소로 감 */
function androidIntent(scheme: string, rest: string, pkg: string, webUrl: string) {
  return `intent://${rest}#Intent;scheme=${scheme};package=${pkg};S.browser_fallback_url=${encodeURIComponent(webUrl)};end`;
}

export function openMap(appId: string, query: string) {
  const q = encodeURIComponent(query);
  const os = platform();
  const appname = encodeURIComponent(location.hostname);
  switch (appId) {
    case "naver": {
      const web = `https://map.naver.com/p/search/${q}`;
      if (os === "android") location.href = androidIntent("nmap", `search?query=${q}&appname=${appname}`, "com.nhn.android.nmap", web);
      else if (os === "ios") openWithFallback(`nmap://search?query=${q}&appname=${appname}`, web);
      else window.open(web, "_blank");
      break;
    }
    case "kakao": {
      const web = `https://map.kakao.com/link/search/${q}`;
      if (os === "android") location.href = androidIntent("kakaomap", `search?q=${q}`, "net.daum.android.map", web);
      else if (os === "ios") openWithFallback(`kakaomap://search?q=${q}`, web);
      else window.open(web, "_blank");
      break;
    }
    case "tmap": {
      // 티맵이 없으면 네이버 웹 지도로
      const store = `https://map.naver.com/p/search/${q}`;
      if (os === "android") location.href = androidIntent("tmap", `search?name=${q}`, "com.skt.tmap.ku", store);
      else if (os === "ios") openWithFallback(`tmap://search?name=${q}`, store);
      else window.open(`https://map.naver.com/p/search/${q}`, "_blank");
      break;
    }
    case "apple":
      location.href = `https://maps.apple.com/?q=${q}`;
      break;
    default: // 구글 지도: 설치돼 있으면 앱이 링크를 받아서 열림
      if (os === "other") window.open(`https://www.google.com/maps/search/?api=1&query=${q}`, "_blank");
      else location.href = `https://www.google.com/maps/search/?api=1&query=${q}`;
  }
}

/** 📍 장소 버튼 → 지도 앱 고르기 */
export default function MapLink({ place, address, className }: { place: string; address?: string; className?: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [remember, setRemember] = useState(false);
  const [apps, setApps] = useState<App[]>(APPS);
  const query = address || place;

  function click() {
    const saved = localStorage.getItem(KEY);
    if (saved) return openMap(saved, query);
    const os = platform();
    setApps(APPS.filter((a) => !a.os || a.os === os));
    setOpen(true);
  }

  function choose(id: string) {
    if (remember) localStorage.setItem(KEY, id);
    setOpen(false);
    openMap(id, query);
  }

  return (
    <>
      <button
        type="button"
        onClick={click}
        className={className ?? "rounded-full bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-800 hover:bg-sky-100"}
      >
        <Fi name="marker" size={14} className="mr-1 align-[-0.15em]" />{place || address}
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/30" onClick={() => setOpen(false)}>
          <div
            className="w-full max-w-md rounded-t-2xl bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="font-semibold"><Fi name="marker" size={14} className="mr-1 align-[-0.15em]" />{place}</p>
            {address && address !== place && <p className="text-sm text-muted">{address}</p>}
            <p className="mt-3 text-xs text-muted">{t.map.ask}</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {apps.map((a) => (
                <button key={a.id} type="button" className="btn-ghost" onClick={() => choose(a.id)}>
                  {t.map.apps[a.id]}
                </button>
              ))}
            </div>
            <label className="mt-3 flex items-center gap-2 text-sm text-muted">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              {t.map.remember}
            </label>
            <button
              type="button"
              className="mt-2 w-full py-2 text-sm text-muted"
              onClick={() => {
                navigator.clipboard?.writeText(query);
                setOpen(false);
              }}
            >
              {t.map.copy}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

/** 내 정보 화면에서 기억한 지도 앱 지우기 */
export function ResetMapApp() {
  const [done, setDone] = useState(false);
  const { t } = useI18n();
  return (
    <button
      type="button"
      className="text-sm text-muted underline"
      onClick={() => {
        localStorage.removeItem(KEY);
        setDone(true);
      }}
    >
      {done ? t.map.resetDone : t.map.reset}
    </button>
  );
}
