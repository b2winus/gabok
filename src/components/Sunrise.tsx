// 창세기 12장: 본토를 떠나 하나님이 보여주실 땅으로 이어지는 길, 그 끝에서 떠오르는 해.
// 산 능선과 길은 정해진 수식으로 그려서 매번 같은 그림이 나와요.

const W = 1200;
const H = 700;
const CX = 600; // 해와 길의 소실점

type Layer = {
  base: number;
  waves: [amp: number, freq: number, phase: number][];
  valley: number; // 가운데(길)로 갈수록 낮아지는 정도
  valleyWidth: number;
  fill: string;
};

const LAYERS: Layer[] = [
  {
    base: 468,
    waves: [
      [20, 0.0062, 1.2],
      [9, 0.019, 0.4],
      [3.5, 0.061, 2.1],
    ],
    valley: 6,
    valleyWidth: 260,
    fill: "#c8ad82",
  },
  {
    base: 500,
    waves: [
      [17, 0.0051, 2.6],
      [8, 0.016, 1.7],
      [3, 0.052, 0.3],
    ],
    valley: 12,
    valleyWidth: 230,
    fill: "#9c9a78",
  },
  {
    base: 534,
    waves: [
      [15, 0.0047, 0.2],
      [7, 0.014, 2.9],
      [2.5, 0.047, 1.1],
    ],
    valley: 16,
    valleyWidth: 210,
    fill: "#6e8469",
  },
  {
    base: 574,
    waves: [
      [18, 0.0041, 1.9],
      [7, 0.012, 0.8],
      [2, 0.04, 2.4],
    ],
    valley: 22,
    valleyWidth: 200,
    fill: "#46695a",
  },
  {
    base: 622,
    waves: [
      [22, 0.0036, 3.1],
      [8, 0.011, 1.4],
    ],
    valley: 30,
    valleyWidth: 210,
    fill: "#2a5045",
  },
];

function ridgeY(l: Layer, x: number) {
  let y = l.base;
  for (const [a, f, p] of l.waves) y -= a * Math.sin(x * f + p);
  y += l.valley * Math.exp(-(((x - CX) / l.valleyWidth) ** 2));
  return y;
}

function mix(a: string, b: string, t: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `#${pa
    .map((v, i) =>
      Math.round(v + (pb[i] - v) * t)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

function ridgeLine(l: Layer) {
  const pts: string[] = [];
  for (let x = -10; x <= W + 10; x += 6)
    pts.push(`${x} ${ridgeY(l, x).toFixed(1)}`);
  return `M${pts.join(" L")}`;
}

function ridgePath(l: Layer) {
  const pts: string[] = [];
  for (let x = -10; x <= W + 10; x += 6)
    pts.push(`${x} ${ridgeY(l, x).toFixed(1)}`);
  return `M${pts.join(" L")} L${W + 10} ${H} L-10 ${H}Z`;
}

// 원근이 들어간 길: 멀수록 가늘고, 부드럽게 굽이침
const ROAD_TOP = ridgeY(LAYERS[2], CX) + 1;
function roadAt(t: number) {
  const y = ROAD_TOP + (H + 20 - ROAD_TOP) * t;
  const x = CX + 40 * Math.sin(t * 3.8) * t ** 0.8 - 14 * t ** 2;
  const w = 1.5 + 330 * t ** 2.3;
  return { x, y, w };
}
function roadPath() {
  const left: string[] = [];
  const right: string[] = [];
  for (let i = 0; i <= 60; i++) {
    const { x, y, w } = roadAt(i / 60);
    left.push(`${(x - w / 2).toFixed(1)} ${y.toFixed(1)}`);
    right.unshift(`${(x + w / 2).toFixed(1)} ${y.toFixed(1)}`);
  }
  return `M${left.join(" L")} L${right.join(" L")}Z`;
}
function roadEdge(side: -1 | 1) {
  const pts: string[] = [];
  for (let i = 4; i <= 60; i++) {
    const { x, y, w } = roadAt(i / 60);
    pts.push(`${(x + (side * w) / 2).toFixed(1)} ${y.toFixed(1)}`);
  }
  return `M${pts.join(" L")}`;
}

// 앞 언덕 위의 올리브 나무 몇 그루
const TREES: [x: number, s: number][] = [
  [352, 0.75],
  [392, 0.5],
  [418, 0.38],
  [808, 0.62],
  [842, 0.45],
  [886, 0.8],
  [180, 1],
  [1040, 0.95],
];
function Tree({ x, s }: { x: number; s: number }) {
  const y = ridgeY(LAYERS[4], x) + 2;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="#21463c">
      <path d="M-1.6 0 L-1 -14 L1 -14 L1.8 0Z" />
      <ellipse cx="-5" cy="-17" rx="9" ry="6" />
      <ellipse cx="5" cy="-19" rx="9.5" ry="6.5" />
      <ellipse cx="0" cy="-24" rx="8" ry="6" />
    </g>
  );
}

// 길 위의 여행자: 망토, 짐, 지팡이를 든 옆모습 실루엣 (발끝이 원점, 키 약 100)
function TravelerShape({ color }: { color: string }) {
  return (
    <g fill={color} stroke={color} strokeLinecap="round" strokeLinejoin="round">
      <path d="M14.5 -103 L25 1" strokeWidth="1.6" fill="none" />
      <path d="M-1 -28 L-6 -13 L-13.5 -1.5" strokeWidth="4.6" fill="none" />
      <path d="M4 -28 L9.5 -13.5 L11.5 -1" strokeWidth="4.6" fill="none" />
      <path d="M-16.5 -0.2 L-11 -3.2 L-9.6 -1 Z" strokeWidth="1.6" />
      <path d="M10 0 L16.5 0.2 L16 -1.6 L11.5 -3 Z" strokeWidth="1.4" />
      <path stroke="none" d="M-7.5 -62 C-9.5 -50 -11 -38 -12.5 -24 C-9 -22 -6 -23.6 -3 -21.6 C1 -23 6 -21 12.5 -23 C11.5 -36 10.5 -48 9.6 -62Z" />
      <path stroke="none" d="M-3 -82 C-10 -78 -14 -66 -16 -54 C-18 -42 -21 -32 -26 -23 C-22 -24.5 -19 -24 -17 -22 C-15.5 -24 -13 -25 -10.5 -24 C-10 -40 -7 -58 -2 -72Z" />
      <path stroke="none" d="M-5 -80 C0 -83 7 -82 10.5 -78 C12 -72 11.5 -66 10.5 -60 L-8 -60 C-8.5 -68 -7.5 -75 -5 -80Z" />
      <path
        stroke="none"
        transform="translate(3 -80) scale(0.8) translate(-3 80)"
        d="M0.5 -97.5 C6 -99.5 11.5 -96 12 -90 C12.4 -87.6 13.4 -86.4 13.6 -85.4 C13.8 -84.8 13.2 -84.4 12.4 -84.4 C12.4 -82.6 11.6 -80.8 9.6 -79.6 L4 -78.4 C0 -77.6 -4.4 -78.6 -6.4 -81 C-7.6 -87 -5.4 -95 0.5 -97.5Z"
      />
      <path stroke="none" d="M-1 -92 C-6 -90 -8 -84 -8.5 -77 C-6 -78 -3 -79 0 -80Z" />
      <path d="M5 -76 L11 -66 L16.4 -65" strokeWidth="3.6" fill="none" />
      <ellipse cx="-8.5" cy="-72" rx="6.4" ry="7.6" transform="rotate(-12 -8.5 -72)" stroke="none" />
    </g>
  );
}

function Traveler() {
  const t = 0.47;
  const { x, y } = roadAt(t);
  const s = 0.46;
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      {/* 해를 등진 긴 그림자 */}
      <path d="M-5 0 C-4 14 2 40 8 66 L22 66 C12 40 6 14 5 0Z" fill="#0b2621" opacity="0.28" filter="url(#sr-soft)" />
      <g transform={`scale(${-s} ${s}) rotate(4)`}>
        {/* 역광 테두리 */}
        <g opacity="0.75">
          <g transform="translate(0.6 -0.6)">
            <TravelerShape color="#ffe1a3" />
          </g>
        </g>
        <TravelerShape color="#13312a" />
      </g>
    </g>
  );
}

const STARS: [number, number, number][] = [
  [84, 58, 1.1],
  [212, 122, 0.7],
  [318, 40, 0.9],
  [452, 140, 0.6],
  [508, 66, 1.2],
  [702, 36, 0.8],
  [792, 128, 1],
  [884, 58, 0.6],
  [996, 108, 1.1],
  [1118, 46, 0.8],
  [154, 208, 0.6],
  [1058, 214, 0.7],
  [392, 236, 0.5],
  [846, 232, 0.6],
  [56, 160, 0.8],
  [1164, 162, 0.7],
  [610, 96, 0.5],
  [270, 300, 0.5],
];

const RAYS = Array.from({ length: 13 }, (_, i) => 198 + i * 11.8);

export default function Sunrise({ className = "" }: { className?: string }) {
  const sunY = ROAD_TOP - 34;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMax slice"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sr-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b2621" />
          <stop offset="0.3" stopColor="#163f37" />
          <stop offset="0.5" stopColor="#2f5f52" />
          <stop offset="0.6" stopColor="#7b8664" />
          <stop offset="0.68" stopColor="#d09d5a" />
          <stop offset="0.74" stopColor="#f0cf94" />
        </linearGradient>
        <radialGradient id="sr-halo" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff6e0" stopOpacity="0.9" />
          <stop offset="0.18" stopColor="#fbe2ad" stopOpacity="0.55" />
          <stop offset="0.5" stopColor="#f0c27a" stopOpacity="0.18" />
          <stop offset="1" stopColor="#f0c27a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="sr-sun" cx="0.5" cy="0.45" r="0.55">
          <stop offset="0" stopColor="#fffaf0" />
          <stop offset="0.7" stopColor="#fff0cc" />
          <stop offset="1" stopColor="#f9dfa6" />
        </radialGradient>
        <radialGradient
          id="sr-ray"
          cx="0"
          cy="0"
          r="1"
          gradientUnits="userSpaceOnUse"
          gradientTransform={`translate(${CX} ${sunY}) scale(760)`}
        >
          <stop offset="0" stopColor="#fff3d4" stopOpacity="0.075" />
          <stop offset="1" stopColor="#fff3d4" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sr-road" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6e2b6" stopOpacity="0.55" />
          <stop offset="0.35" stopColor="#efd9ab" />
          <stop offset="1" stopColor="#d9bf8a" />
        </linearGradient>
        <linearGradient id="sr-cloud" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f7dcaa" stopOpacity="0" />
          <stop offset="1" stopColor="#f7dcaa" stopOpacity="0.55" />
        </linearGradient>
        {LAYERS.map((l, i) => (
          <linearGradient key={i} id={`sr-l${i}`} x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0"
              stopColor={mix(l.fill, "#f3d29a", 0.28 - i * 0.04)}
            />
            <stop offset="0.35" stopColor={l.fill} />
            <stop offset="1" stopColor={mix(l.fill, "#0b2621", 0.25)} />
          </linearGradient>
        ))}
        <linearGradient id="sr-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b2621" stopOpacity="0" />
          <stop offset="1" stopColor="#0b2621" stopOpacity="0.55" />
        </linearGradient>
      </defs>

      <rect width={W} height={H} fill="url(#sr-sky)" />

      <g className="gabok-stars" fill="#fff8e7">
        {STARS.map(([x, y, r], i) => (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={r}
            style={{ animationDelay: `${(i % 6) * 0.6}s` }}
          />
        ))}
      </g>

      {/* 빛줄기 */}
      <g className="gabok-sun">
        {RAYS.map((deg, i) => {
          const a1 = ((deg - 1.6) * Math.PI) / 180;
          const a2 = ((deg + 1.6) * Math.PI) / 180;
          const r = 900;
          return (
            <path
              key={i}
              d={`M${CX} ${sunY} L${(CX + r * Math.cos(a1)).toFixed(1)} ${(sunY + r * Math.sin(a1)).toFixed(1)} L${(CX + r * Math.cos(a2)).toFixed(1)} ${(sunY + r * Math.sin(a2)).toFixed(1)}Z`}
              fill="url(#sr-ray)"
              opacity={i % 2 ? 0.6 : 1}
            />
          );
        })}
        <circle cx={CX} cy={sunY} r="340" fill="url(#sr-halo)" />
        <circle cx={CX} cy={sunY} r="54" fill="url(#sr-sun)" />
      </g>

      {/* 엷은 구름 띠 */}
      <filter id="sr-soft" x="-10%" y="-200%" width="120%" height="500%">
        <feGaussianBlur stdDeviation="2.5" />
      </filter>
      <g filter="url(#sr-soft)" opacity="0.8">
        <path
          d="M250 402 C330 392 470 390 560 398 C470 404 340 408 250 402Z"
          fill="url(#sr-cloud)"
        />
        <path
          d="M660 386 C760 374 900 376 990 386 C890 392 760 394 660 386Z"
          fill="url(#sr-cloud)"
        />
        <path
          d="M120 350 C200 343 300 343 360 349 C290 354 190 355 120 350Z"
          fill="url(#sr-cloud)"
          opacity="0.6"
        />
        <path
          d="M820 328 C900 321 1010 322 1080 328 C1000 333 890 334 820 328Z"
          fill="url(#sr-cloud)"
          opacity="0.5"
        />
      </g>

      {/* 새 세 마리 */}
      <g fill="none" stroke="#173d35" strokeLinecap="round" opacity="0.6">
        <path d="M742 318 q6 -5 12 0 q6 -5 12 0" strokeWidth="1.6" />
        <path d="M774 300 q4.5 -4 9 0 q4.5 -4 9 0" strokeWidth="1.3" />
        <path d="M722 296 q3.5 -3 7 0 q3.5 -3 7 0" strokeWidth="1.1" />
      </g>

      {/* 겹겹의 능선 (멀수록 옅게) */}
      {LAYERS.slice(0, 3).map((l, i) => (
        <g key={i}>
          <path d={ridgePath(l)} fill={`url(#sr-l${i})`} />
          <path
            d={ridgeLine(l)}
            fill="none"
            stroke="#fbe3b0"
            strokeWidth={1.4 - i * 0.3}
            opacity={0.55 - i * 0.15}
          />
        </g>
      ))}

      {/* 길 */}
      <path d={roadPath()} fill="url(#sr-road)" />
      <path
        d={roadEdge(-1)}
        fill="none"
        stroke="#fff4d8"
        strokeWidth="1.2"
        opacity="0.45"
      />
      <path
        d={roadEdge(1)}
        fill="none"
        stroke="#b99a62"
        strokeWidth="1.2"
        opacity="0.5"
      />

      {/* 가까운 언덕: 길 양옆만 덮도록 가운데를 비움 */}
      {LAYERS.slice(3).map((l, i) => (
        <g key={i} mask="url(#sr-road-cut)">
          <path d={ridgePath(l)} fill={`url(#sr-l${i + 3})`} />
          <path
            d={ridgeLine(l)}
            fill="none"
            stroke="#e9cf98"
            strokeWidth="1"
            opacity={0.22 - i * 0.08}
          />
        </g>
      ))}
      <mask
        id="sr-road-cut"
        maskUnits="userSpaceOnUse"
        x="0"
        y="0"
        width={W}
        height={H}
      >
        <rect width={W} height={H} fill="#fff" />
        <path d={roadPath()} fill="#000" />
      </mask>

      <Traveler />

      {TREES.map(([x, s]) => (
        <Tree key={x} x={x} s={s} />
      ))}

      <rect y={H - 160} width={W} height="160" fill="url(#sr-shade)" />
    </svg>
  );
}
