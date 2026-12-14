import Link from "next/link";

export default function Greeting({ name }: { name: string }) {
  return (
    <Link
      href="/welcome"
      className="group relative mb-5 block overflow-hidden rounded-2xl bg-gradient-to-br from-[#0d2b25] via-accent to-[#b8873b] px-5 py-4 text-white shadow-sm md:px-7 md:py-5"
    >
      <span
        aria-hidden
        className="absolute -bottom-10 right-6 h-24 w-24 rounded-full bg-[#f6d89a]/40 blur-2xl"
      />
      <span
        aria-hidden
        className="absolute -bottom-5 right-10 h-10 w-10 rounded-full bg-[#fff1cf]/80"
      />
      <p className="text-xs text-white/75">
        {name ? `${name}님, 환영해요` : "환영해요"}
      </p>
      <p className="mt-1 font-serif text-xl font-extrabold md:text-2xl">
        <span className="text-[#f6d89a]">가</span>라,{" "}
        <span className="text-[#f6d89a]">복</span>이 되라
      </p>
      <p className="mt-1 text-xs text-white/70 group-hover:underline">
        창세기 12:1–3 · 가복 이야기 →
      </p>
    </Link>
  );
}
