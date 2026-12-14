"use client";

import { useLinkStatus } from "next/link";

/** <Link> 안에 넣으면, 누른 뒤 페이지가 올 때까지 작은 표시가 돌아감 */
export default function PendingMark({ className = "" }: { className?: string }) {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute inset-0 rounded-[inherit] bg-accent/15 transition-opacity ${pending ? "animate-pulse opacity-100" : "opacity-0"} ${className}`}
    />
  );
}
