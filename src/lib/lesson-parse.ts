/**
 * 다른 곳(블로그·노션·카톡·워드)에서 쓴 교육 글을 붙여넣으면 배움터 칸을 채워 줌.
 * AI 없이 규칙으로만 (무료·즉시). 결과는 사람이 확인하고 고쳐서 올림.
 */
import { parseRef } from "./bible";
import type { LessonCategory } from "./learn";

export type ParsedLesson = {
  category: LessonCategory;
  title: string;
  summary: string;
  body: string;
  refs: string;
};

const URL_RE = /https?:\/\/[^\s<>"']+/g;

/** 마크다운·노션·워드에서 딸려 오는 꾸밈 기호를 걷어내고 읽기 좋게 */
export function cleanText(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/ /g, " ")
    .replace(/[​﻿]/g, "")
    .split("\n")
    .map((l) =>
      l
        .replace(/\s+$/g, "")
        .replace(/^\s{0,3}#{1,6}\s+/, "■ ") // 마크다운 제목 → ■
        .replace(/^\s*[-*+•▪◦●○]\s+/, "• ") // 글머리표 통일
        .replace(/\*\*(.+?)\*\*/g, "$1")
        .replace(/__(.+?)__/g, "$1")
        .replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, "$1$2")
        .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, "$1 $2") // [글](주소) → 글 주소
        .replace(/^>\s?/, "")
        .replace(/^\s*(---+|\*\*\*+|___+)\s*$/, ""),
    )
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// "창세기 12:1-3", "요 3:16", "시편 23편", "롬 8장 28-39절", "Genesis 12:1-3"
const REF_RE =
  /(?:[1-3]\s?)?(?:[가-힣]{1,7}|[A-Z][a-z]{1,15}(?:\s(?:of\s)?[A-Z][a-z]+)?)\.?\s?\d{1,3}(?:\s?[:：]\s?\d{1,3}(?:\s?[-~–]\s?\d{1,3}(?:[:：]\d{1,3})?)?(?:\s?,\s?\d{1,3}(?:[-~–]\d{1,3})?)*|\s?장(?:\s?\d{1,3}(?:\s?[-~–]\s?\d{1,3})?\s?절)?|\s?편)/g;

/** 글 속의 성경 구절을 찾아 "창 12:1-3; 히 11:8" 꼴로 (최대 10개, 중복 제거) */
export function findRefs(text: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const m of text.matchAll(REF_RE)) {
    let s = m[0].trim();
    // "말씀은 창세기 12:1" 처럼 앞말이 붙은 경우: 뒤쪽 낱말부터 줄여 가며 책 이름을 찾음
    let p = parseRef(s);
    if (!p) {
      const words = s.split(/\s+/);
      for (let i = 1; i < words.length && !p; i++) {
        const t = words.slice(i).join(" ");
        p = parseRef(t);
        if (p) s = t;
      }
    }
    if (!p) continue;
    const key = `${p.book}|${JSON.stringify(p.spans)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s.replace(/\s+/g, " "));
    if (out.length >= 10) break;
  }
  return out;
}

const KEYWORDS: Record<LessonCategory, RegExp[]> = {
  video: [/youtu\.?be|youtube\.com|vimeo\.com/i, /영상|동영상|시청|바이블\s?프로젝트|bible\s?project/i],
  background: [/배경|역사|시대|문화|지리|고고학|지도|제국|왕조|풍습|관습|당시|도시|족장|포로기|메소포타미아|애굽|이집트|바벨론|페르시아|로마|헬라|유대|사본|번역사/],
  faith: [/신앙|믿음|구원|은혜|칭의|성화|교리|신조|요리문답|사도신경|삼위일체|성령|기도|예배|성례|세례|성찬|제자|십자가|부활|복음|죄|회개|교회론|종말/],
  bible: [/개관|구조|흐름|요약|한눈에|저자|기록\s?(연대|목적)|주제|각\s?장|권별|오경|복음서|서신|선지서|시가서|역사서|창세기|출애굽기|레위기|민수기|신명기|마태|마가|누가|요한|로마서|사도행전|계시록/],
  etc: [],
};

/** 키워드 점수로 주제 고르기 (영상 주소가 있고 글이 짧으면 추천 영상) */
export function guessCategory(text: string): LessonCategory {
  const urls = text.match(URL_RE) ?? [];
  const words = text.replace(URL_RE, "").trim().length;
  if (urls.some((u) => /youtu\.?be|youtube\.com|vimeo\.com/i.test(u)) && words < 400) return "video";
  const score = (c: LessonCategory) =>
    KEYWORDS[c].reduce((n, re) => n + (text.match(new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g"))?.length ?? 0), 0);
  const ranked = (["background", "faith", "bible", "video"] as LessonCategory[])
    .map((c) => [c, score(c)] as const)
    .sort((a, b) => b[1] - a[1]);
  return ranked[0][1] > 0 ? ranked[0][0] : "etc";
}

/** 첫 문장(또는 첫 줄)을 한 줄 소개로 */
function firstSentence(body: string): string {
  const para = body
    .split("\n")
    .map((l) => l.replace(/^■\s|^•\s/, "").trim())
    .find((l) => l && !URL_RE.test(l) && l.replace(URL_RE, "").trim().length > 8);
  URL_RE.lastIndex = 0;
  if (!para) return "";
  const m = para.match(/^(.{8,140}?[.!?。]|.{8,140}?(?:요|다|죠|까)\.?)(\s|$)/);
  const s = (m ? m[1] : para).trim();
  return s.length > 140 ? s.slice(0, 138) + "…" : s;
}

export function parseLesson(raw: string): ParsedLesson {
  const text = cleanText(raw);
  const lines = text.split("\n");
  // 내용은 마크다운을 그대로 둠 (보기 화면이 마크다운을 해석해서 보여 줌)
  const mdLines = raw.replace(/\r\n?/g, "\n").replace(/\u00a0/g, " ").replace(/[\u200b\ufeff]/g, "").replace(/^\s*\n/, "").trimEnd().split("\n");
  let mdRest = mdLines.join("\n").trim();
  // 제목: 첫 줄이 짧으면 (60자 이하, 주소 아님) 제목으로
  let title = "";
  let rest = text;
  const first = (lines[0] ?? "").replace(/^■\s/, "").replace(/^\[|\]$/g, "").trim();
  const firstText = first.replace(URL_RE, " ").replace(/\s+/g, " ").trim();
  const firstUrls = first.match(URL_RE) ?? [];
  if (firstText && firstText.length <= 60) {
    // 첫 줄이 짧으면 제목. 그 줄에 있던 주소(영상 등)는 내용 맨 앞으로
    title = firstText;
    rest = [...firstUrls, lines.slice(1).join("\n").trim()].filter(Boolean).join("\n\n");
    mdRest = [...firstUrls, mdLines.slice(1).join("\n").trim()].filter(Boolean).join("\n\n");
  } else {
    title = firstText.slice(0, 40) + (firstText.length > 40 ? "…" : "");
  }
  // "제목:" / "본문:" 같은 머리 줄
  const label = (name: string) => {
    const re = new RegExp(`^\\s*(?:${name})\\s*[:：]\\s*(.+)$`, "m");
    const m = rest.match(re);
    if (m) {
      rest = rest.replace(re, "").trim();
      mdRest = mdRest.replace(new RegExp(`^\\s*(?:[*_#>-]+\\s*)*(?:${name})\\s*[:：].*$`, "m"), "").trim();
    }
    return m?.[1].trim() ?? "";
  };
  const t2 = label("제목");
  if (t2) title = t2;
  const refLine = label("본문|성경\\s?본문|말씀|관련\\s?본문|Scripture|Text");
  const refs = [...new Set([...findRefs(refLine), ...findRefs(title + "\n" + rest)])].slice(0, 10);
  return {
    category: guessCategory(title + "\n" + rest),
    title: title.slice(0, 200),
    summary: firstSentence(rest),
    body: mdRest.replace(/\n{3,}/g, "\n\n").slice(0, 20000),
    refs: refs.join("; "),
  };
}
