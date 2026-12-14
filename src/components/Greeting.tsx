import Link from "next/link";
import Hero from "./Hero";
import type { Dict } from "@/lib/i18n";

export default function Greeting({ name, t }: { name: string; t: Dict }) {
  return (
    <Link
      href="/welcome"
      className="group relative isolate mb-5 block overflow-hidden rounded-2xl px-5 py-4 text-white shadow-sm md:px-7 md:py-6"
    >
      <div className="absolute inset-0 -z-20">
        <Hero position="50% 62%" />
      </div>
      <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0b2621]/85 via-[#0b2621]/45 to-transparent" />
      <p className="text-xs text-white/75">{t.greeting.hello(name)}</p>
      <p className="mt-1 font-serif text-xl font-bold tracking-tight md:text-2xl">
        {t.welcome.heroLines.map((line, i) => (
          <span key={i}>
            {i > 0 && " "}
            {line.map(([text, on], j) => (
              <span key={j} className={on ? "text-[#f6d89a]" : undefined}>
                {text}
              </span>
            ))}
          </span>
        ))}
      </p>
      <p className="mt-1 text-xs text-[#f3d9a4]/85 group-hover:underline">{t.greeting.story}</p>
    </Link>
  );
}
