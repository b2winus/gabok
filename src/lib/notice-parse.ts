/**
 * 카톡 등에 쓴 공지 글을 붙여넣으면 새 소식 칸(제목·날짜·시각·장소·요약·태그)을 채워 줌.
 * AI 없이 규칙으로만 (무료·즉시). 결과는 사람이 확인하고 고쳐서 올림.
 */
export type ParsedNotice = {
  title: string;
  summary: string;
  body: string;
  start_date: string;
  end_date: string;
  time: string;
  place: string;
  tags: string[];
};

const URL_RE = /https?:\/\/[^\s<>"']+/g;
const pad = (n: number) => String(n).padStart(2, "0");

/** 오늘(YYYY-MM-DD) 기준으로 월·일에 알맞은 연도를 붙임 (두 달 넘게 지난 날짜면 내년) */
function withYear(m: number, d: number, today: string): string {
  if (m < 1 || m > 12 || d < 1 || d > 31) return "";
  let y = Number(today.slice(0, 4));
  const cand = `${y}-${pad(m)}-${pad(d)}`;
  const t = new Date(today + "T00:00:00Z").getTime();
  if (new Date(cand + "T00:00:00Z").getTime() < t - 60 * 86400000) y += 1;
  return `${y}-${pad(m)}-${pad(d)}`;
}

function findDates(s: string, today: string): { start: string; end: string; raw: string[] } {
  const raw: string[] = [];
  let start = "";
  let end = "";
  // 2027.1.15 / 2027-01-15
  const full = s.match(/(20\d{2})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})\s*일?/);
  // 12월 25일 ~ 27일 / 12/25~12/27 / 12.25(수)
  const md = s.match(/(\d{1,2})\s*월\s*(\d{1,2})\s*일|(?<![\d/.])(\d{1,2})\s*[/.]\s*(\d{1,2})(?![\d/.]*\d{3})/);
  if (full) {
    start = `${full[1]}-${pad(+full[2])}-${pad(+full[3])}`;
    raw.push(full[0]);
  } else if (md) {
    const m = Number(md[1] ?? md[3]);
    const d = Number(md[2] ?? md[4]);
    start = withYear(m, d, today);
    if (start) raw.push(md[0]);
  }
  if (start) {
    const after = s.slice(s.indexOf(raw[0]) + raw[0].length);
    const r = after.match(/^\s*(?:\([^)]{1,3}\))?\s*[~\-–]\s*(?:(\d{1,2})\s*[/.월]\s*)?(\d{1,2})\s*일?/);
    if (r) {
      const m = r[1] ? Number(r[1]) : Number(start.slice(5, 7));
      const e = withYear(m, Number(r[2]), today);
      if (e && e > start) {
        end = e.slice(0, 4) < start.slice(0, 4) ? `${Number(e.slice(0, 4)) + 1}${e.slice(4)}` : e;
        raw.push(r[0]);
      }
    }
  }
  if (!start) {
    // 오늘·내일·모레 / (이번|다음) 주 토요일
    const rel = s.match(/(오늘|내일|모레)|(이번\s*주|다음\s*주|담주|이번|다음)?\s*(?:([월화수목금토일])요일|(주일))/);
    if (rel) {
      const base = new Date(today + "T00:00:00Z");
      let add = 0;
      if (rel[1]) add = { 오늘: 0, 내일: 1, 모레: 2 }[rel[1] as "오늘"]!;
      else {
        const want = rel[4] ? 0 : "일월화수목금토".indexOf(rel[3]);
        const now = base.getUTCDay();
        add = (want - now + 7) % 7;
        if (rel[2] && /다음|담/.test(rel[2])) add = 7 - now + want; // 다음 주(주일 시작) 그 요일
      }
      base.setUTCDate(base.getUTCDate() + add);
      start = base.toISOString().slice(0, 10);
      raw.push(rel[0]);
    }
  }
  return { start, end, raw };
}

function findTime(s: string): { time: string; raw: string } {
  const hm = s.match(/(오전|오후|저녁|밤|새벽|낮)?\s*(\d{1,2})\s*:\s*(\d{2})/);
  const ko = s.match(/(오전|오후|저녁|밤|새벽|낮)?\s*(\d{1,2})\s*시\s*(?:(\d{1,2})\s*분|(반))?/);
  const m = hm ?? ko;
  if (!m) return { time: "", raw: "" };
  let h = Number(m[2]);
  const min = m[3] ? Number(m[3]) : m[4] ? 30 : 0;
  const ap = m[1];
  if ((ap === "오후" || ap === "저녁" || ap === "밤" || ap === "낮") && h < 12) h += 12;
  else if (!ap && !hm && h >= 1 && h <= 7) h += 12; // "2시 모임"은 보통 오후
  if (h > 23 || min > 59) return { time: "", raw: "" };
  return { time: `${pad(h)}:${pad(min)}`, raw: m[0] };
}

const PLACE_RE = /(본당|대예배실|소예배실|비전홀|친교실|식당|교육관(?:\s*\d+\s*층)?|\d+\s*층\s*\S*실|[가-힣A-Za-z]+(?:수양관|기도원|수련원|캠프|센터|공원|교회))/;

const TAG_WORDS: [RegExp, string][] = [
  [/성탄|크리스마스/, "성탄"], [/합창|찬양|성가/, "찬양"], [/수련회/, "수련회"], [/예배/, "예배"], [/기도/, "기도"],
  [/봉사/, "봉사"], [/모집|신청/, "신청"], [/회의/, "회의"], [/선교|아웃리치/, "선교"], [/연습/, "연습"],
];

/** 첫 문장에서 날짜·시각·말끝을 덜어 내 제목으로 */
function makeTitle(line: string, drop: string[]): string {
  let t = line;
  for (const d of drop) if (d) t = t.replace(d, " ");
  t = t
    .replace(URL_RE, " ")
    .replace(/\s*\([월화수목금토일]\)\s*/g, " ")
    .replace(/(하기로|할\s*예정이|하려고|하게)?\s*(했습니다|했어요|합니다|해요|하겠습니다|입니다|이에요|예요|있습니다|있어요|됩니다|돼요|할게요|합시다|받습니다|받아요|부탁드립니다|부탁드려요)[\s~!.?😆🙏❤️💕✨🎄🎉]*$/u, "")
    .replace(/([”"」』])\s*(을|를|이|가|은|는)\s/g, "$1 ")
    .replace(/\s때\s/g, " ")
    .replace(/^[\s,·:\-~]+|[\s,·:\-~!.]+$/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  if (t.length > 40) t = t.slice(0, 40).replace(/\s\S*$/, "") + "…";
  return t;
}

export function parseNotice(text: string, today: string): ParsedNotice {
  const body = text.trim();
  const lines = body.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  const plain = lines.filter((l) => !/^https?:\/\//.test(l));
  const first = plain[0] ?? "";
  const { start, end, raw } = findDates(body, today);
  const { time, raw: timeRaw } = findTime(body.replace(URL_RE, " "));
  const place = body.replace(URL_RE, " ").match(PLACE_RE)?.[1] ?? "";
  const hashtags = [...body.matchAll(/#([가-힣A-Za-z0-9_]{1,20})/g)].map((m) => m[1]);
  const tags = [...new Set([...hashtags, ...TAG_WORDS.filter(([re]) => re.test(body)).map(([, t]) => t)])].slice(0, 6);
  const summary = (plain[1] ?? "").replace(URL_RE, "").trim().slice(0, 80);
  return {
    title: makeTitle(first, [...raw, timeRaw]) || first.slice(0, 40),
    summary,
    body,
    start_date: start,
    end_date: end,
    time: start ? time : "",
    place,
    tags,
  };
}
