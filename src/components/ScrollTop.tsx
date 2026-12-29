"use client";
import { useEffect, useState } from "react";

/** 긴 화면에서 맨 위로 */
export default function ScrollTop({ label }: { label: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > 900);
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  if (!show) return null;
  return (
    <button type="button" aria-label={label} onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className="fixed bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] right-4 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white/95 text-lg text-accent shadow-lg md:bottom-6">
      ↑
    </button>
  );
}
