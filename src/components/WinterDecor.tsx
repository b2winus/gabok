// 겨울·연말 장식 (12월 1일 ~ 1월 15일, 한국 시간 기준 자동으로 나옴)
export function isWinterSeason(now = new Date()) {
  const k = new Date(now.getTime() + 9 * 3600_000);
  const m = k.getUTCMonth() + 1;
  const d = k.getUTCDate();
  return m === 12 || (m === 1 && d <= 15);
}

// 정해진 값으로 흩뿌림 (서버·브라우저 결과가 같도록)
function rnd(i: number) {
  const x = Math.sin(i * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

const BULB = ["#ffd36e", "#ff7b6b", "#9fe3b0", "#ffe9b0", "#ff9fb5"];

export function WinterHero() {
  const flakes = Array.from({ length: 42 }, (_, i) => ({
    left: rnd(i) * 100,
    size: 3 + rnd(i + 100) * 5,
    dur: 9 + rnd(i + 200) * 10,
    delay: -rnd(i + 300) * 18,
    drift: (rnd(i + 400) - 0.5) * 60,
    op: 0.45 + rnd(i + 500) * 0.5,
  }));
  const bulbs = 15;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* 위쪽 전구 줄 */}
      <svg className="absolute inset-x-0 top-0 h-4 w-full" viewBox="0 0 1000 16" preserveAspectRatio="none">
        <path d="M0,2 Q62,14 125,2 T250,2 T375,2 T500,2 T625,2 T750,2 T875,2 T1000,2" fill="none" stroke="rgba(30,40,35,0.55)" strokeWidth="1.6" />
      </svg>
      {Array.from({ length: bulbs }, (_, i) => {
        const x = (i + 0.5) / bulbs;
        const y = 2 + 10 * Math.abs(Math.sin(x * Math.PI * 4));
        return (
          <span key={i} className="gabok-bulb absolute h-2 w-1.5 rounded-b-full rounded-t-[40%]"
            style={{ left: `${x * 100}%`, top: `${y}px`, background: BULB[i % BULB.length], color: BULB[i % BULB.length], animationDelay: `${(i % 5) * 0.4}s` }} />
        );
      })}
      {/* 눈 */}
      {flakes.map((f, i) => (
        <span key={i} className="gabok-snow absolute -top-4 rounded-full bg-white"
          style={{ left: `${f.left}%`, width: f.size, height: f.size, opacity: f.op, animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s`, ["--drift" as string]: `${f.drift}px` }} />
      ))}
      {/* 아래쪽 쌓인 눈 */}
      <svg className="absolute inset-x-0 bottom-0 h-10 w-full md:h-14" viewBox="0 0 1000 60" preserveAspectRatio="none">
        <path d="M0,38 C80,22 160,30 240,26 C330,20 400,34 500,28 C600,22 680,32 760,26 C850,20 930,30 1000,24 L1000,60 L0,60 Z" fill="#f8f5ef" />
        <path d="M0,44 C120,34 220,42 340,38 C470,33 560,44 700,38 C820,33 910,42 1000,36" fill="none" stroke="#ffffff" strokeWidth="3" opacity="0.9" />
      </svg>
    </div>
  );
}

export function newYearOf(now = new Date()) {
  const k = new Date(now.getTime() + 9 * 3600_000);
  return k.getUTCMonth() === 0 ? k.getUTCFullYear() : k.getUTCFullYear() + 1;
}

export function WinterBadge({ lang, year }: { lang: string; year: number }) {
  const text =
    lang === "en" ? `Merry Christmas & Happy ${year}` : lang === "zh" ? `圣诞快乐 · ${year} 新年快乐` : lang === "bn" ? `শুভ বড়দিন · শুভ নববর্ষ ${year}` : `메리 크리스마스 · ${year} 복된 새해`;
  return (
    <p className="gabok-fade mx-auto mt-6 inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-[#f3d9a4]/40 bg-black/20 px-4 py-1.5 text-xs font-semibold text-[#f6d89a] text-shadow-[0_1px_6px_rgba(0,0,0,0.5)]" style={{ animationDelay: "0.55s" }}>
      <span className="gabok-star">✦</span> {text} <span className="gabok-star" style={{ animationDelay: "1s" }}>✦</span>
    </p>
  );
}
