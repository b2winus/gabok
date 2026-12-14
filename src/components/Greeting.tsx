import Link from "next/link";
import Sunrise from "./Sunrise";

export default function Greeting({ name }: { name: string }) {
  return (
    <Link
      href="/welcome"
      className="group relative isolate mb-5 block overflow-hidden rounded-2xl px-5 py-4 text-white shadow-sm md:px-7 md:py-6"
    >
      <Sunrise className="absolute inset-0 -z-20 h-full w-full" />
      <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0b2621]/85 via-[#0b2621]/45 to-transparent" />
      <p className="text-xs text-white/75">{name ? `${name}님, 환영해요` : "환영해요"}</p>
      <p className="mt-1 font-serif text-xl font-bold tracking-tight md:text-2xl">
        <span className="text-[#f6d89a]">가</span>라, <span className="text-[#f6d89a]">복</span>이 되라
      </p>
      <p className="mt-1 text-xs text-[#f3d9a4]/85 group-hover:underline">창세기 12:1–3 · 가복 이야기 →</p>
    </Link>
  );
}
