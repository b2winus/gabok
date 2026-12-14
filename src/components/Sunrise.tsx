// 창세기 12장: 본토를 떠나 하나님이 보여주실 땅으로 걸어가는 길과 떠오르는 해
const STARS = [
  [90, 60, 1.6], [210, 130, 1.1], [330, 48, 1.4], [450, 150, 1], [520, 70, 1.8], [690, 40, 1.2],
  [780, 140, 1.5], [880, 64, 1], [990, 120, 1.7], [1110, 52, 1.2], [160, 230, 1], [1050, 230, 1.1],
  [380, 250, 0.9], [840, 250, 1], [60, 170, 1.2], [1160, 170, 1],
];

export default function Sunrise({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1200 700"
      preserveAspectRatio="xMidYMax slice"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0d2b25" />
          <stop offset="0.38" stopColor="#1f5a4e" />
          <stop offset="0.6" stopColor="#7d8a5c" />
          <stop offset="0.72" stopColor="#d4a35a" />
          <stop offset="0.8" stopColor="#f3d9a4" />
        </linearGradient>
        <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff3d6" stopOpacity="0.95" />
          <stop offset="0.35" stopColor="#f6d89a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#f6d89a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="road" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f7e6bf" />
          <stop offset="1" stopColor="#e9d3a4" />
        </linearGradient>
      </defs>

      <rect width="1200" height="700" fill="url(#sky)" />

      <g className="gabok-stars" fill="#fff">
        {STARS.map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} style={{ animationDelay: `${(i % 5) * 0.7}s` }} />
        ))}
      </g>

      <g className="gabok-sun">
        <circle cx="600" cy="505" r="300" fill="url(#glow)" />
        <circle cx="600" cy="505" r="62" fill="#fff1cf" />
      </g>

      {/* 새 */}
      <g fill="none" stroke="#1b3f37" strokeWidth="2.5" strokeLinecap="round" opacity="0.55">
        <path d="M770 330 q10 -9 20 0 q10 -9 20 0" />
        <path d="M820 300 q7 -6 14 0 q7 -6 14 0" />
      </g>

      {/* 겹겹의 언덕 */}
      <path d="M0 520 C150 470 260 495 380 480 C470 468 540 500 600 505 C680 498 760 462 880 470 C1000 478 1100 500 1200 488 L1200 700 L0 700Z" fill="#a39a68" />
      <path d="M0 560 C120 520 240 540 360 528 C450 520 520 535 600 540 C700 545 800 515 920 520 C1040 525 1120 548 1200 540 L1200 700 L0 700Z" fill="#3f7462" />
      <path d="M0 610 C140 575 260 600 400 585 C480 577 540 590 600 592 C690 594 800 570 940 578 C1060 585 1140 605 1200 598 L1200 700 L0 700Z" fill="#245247" />

      {/* 해를 향해 굽이치는 길 */}
      <path
        d="M598 506 C590 520 612 532 600 548 C585 568 640 580 626 606 C612 632 540 645 560 700 L760 700 C700 650 690 628 664 604 C640 582 618 566 624 548 C630 530 606 520 602 506Z"
        fill="url(#road)"
        opacity="0.95"
      />
      <path
        d="M600 512 C604 528 610 540 612 552 C614 572 650 588 645 610 C640 636 610 660 660 700"
        fill="none"
        stroke="#c9a56a"
        strokeWidth="2.5"
        strokeDasharray="8 10"
        opacity="0.7"
      />

      <path d="M0 660 C160 640 300 655 440 648 C520 644 560 660 560 700 L0 700Z" fill="#173c34" />
      <path d="M760 700 C770 664 840 650 960 652 C1080 654 1150 640 1200 646 L1200 700Z" fill="#173c34" />

      {/* 길 위를 걷는 사람 */}
      <g fill="#173c34" transform="translate(632 612)">
        <circle cx="0" cy="-27" r="4.2" />
        <path d="M-4 -22 L4 -22 L5 -8 L8 4 L4 4 L1 -6 L-2 4 L-6 4 L-4 -8Z" />
        <path d="M5 -20 L11 -8" stroke="#173c34" strokeWidth="2" strokeLinecap="round" />
        <path d="M11 -30 L11 4" stroke="#173c34" strokeWidth="1.8" strokeLinecap="round" />
      </g>
    </svg>
  );
}
