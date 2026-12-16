"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { unreadCount } from "@/app/(main)/inbox/actions";

/** 받은 소식함 안 읽은 수. 화면을 옮길 때마다 다시 셈 (머리줄은 화면을 옮겨도 그대로라서) */
export default function InboxBadge({ initial }: { initial: number }) {
  const [n, setN] = useState(initial);
  const path = usePathname();
  useEffect(() => {
    let alive = true;
    unreadCount().then((c) => alive && setN(c));
    return () => {
      alive = false;
    };
  }, [path]);
  if (!n) return null;
  return (
    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
      {n > 9 ? "9+" : n}
    </span>
  );
}
