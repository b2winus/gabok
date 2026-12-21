"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** 대화 화면을 보고 있는 동안 새 메시지를 가져옴 (8초마다, 화면이 보일 때만) */
export default function AutoRefresh({ every = 8000 }: { every?: number }) {
  const router = useRouter();
  useEffect(() => {
    const tick = () => document.visibilityState === "visible" && router.refresh();
    const id = setInterval(tick, every);
    document.addEventListener("visibilitychange", tick);
    // 처음 열었을 때 맨 아래로
    window.scrollTo({ top: document.body.scrollHeight });
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [router, every]);
  return null;
}
