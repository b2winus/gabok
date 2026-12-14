/**
 * 성경 본문 표기(예: "창세기 12:1-3", "요 3:16", "시편 23편") → 대한성서공회 성경 읽기 주소
 * https://www.bskorea.or.kr/bible/korbibReadpage.php?version=GAE&book=gen&chap=12&sec=1
 */

// [코드, 이름·약어들...]  (대한성서공회 book 코드)
const BOOKS: [string, ...string[]][] = [
  ["gen", "창세기", "창", "Genesis", "Gen", "创世记"], ["exo", "출애굽기", "출", "Exodus", "Exod"], ["lev", "레위기", "레", "Leviticus"],
  ["num", "민수기", "민", "Numbers"], ["deu", "신명기", "신", "Deuteronomy", "Deut"], ["jos", "여호수아", "수", "Joshua"],
  ["jdg", "사사기", "삿", "Judges"], ["rut", "룻기", "룻", "Ruth"], ["1sa", "사무엘상", "삼상", "1 Samuel"], ["2sa", "사무엘하", "삼하", "2 Samuel"],
  ["1ki", "열왕기상", "왕상", "1 Kings"], ["2ki", "열왕기하", "왕하", "2 Kings"], ["1ch", "역대상", "대상", "1 Chronicles"],
  ["2ch", "역대하", "대하", "2 Chronicles"], ["ezr", "에스라", "스", "Ezra"], ["neh", "느헤미야", "느", "Nehemiah"],
  ["est", "에스더", "에", "Esther"], ["job", "욥기", "욥", "Job"], ["psa", "시편", "시", "Psalms", "Psalm", "Ps"],
  ["pro", "잠언", "잠", "Proverbs", "Prov"], ["ecc", "전도서", "전", "Ecclesiastes"], ["sng", "아가", "아", "Song of Songs", "Song of Solomon"],
  ["isa", "이사야", "사", "Isaiah"], ["jer", "예레미야", "렘", "Jeremiah"], ["lam", "예레미야애가", "애가", "애", "Lamentations"],
  ["ezk", "에스겔", "겔", "Ezekiel"], ["dan", "다니엘", "단", "Daniel"], ["hos", "호세아", "호", "Hosea"], ["jol", "요엘", "욜", "Joel"],
  ["amo", "아모스", "암", "Amos"], ["oba", "오바댜", "옵", "Obadiah"], ["jnh", "요나", "욘", "Jonah"], ["mic", "미가", "미", "Micah"],
  ["nam", "나훔", "나", "Nahum"], ["hab", "하박국", "합", "Habakkuk"], ["zep", "스바냐", "습", "Zephaniah"], ["hag", "학개", "학", "Haggai"],
  ["zec", "스가랴", "슥", "Zechariah"], ["mal", "말라기", "말", "Malachi"],
  ["mat", "마태복음", "마태", "마", "Matthew", "Matt"], ["mrk", "마가복음", "마가", "막", "Mark"], ["luk", "누가복음", "누가", "눅", "Luke"],
  ["jhn", "요한복음", "요", "John"], ["act", "사도행전", "행", "Acts"], ["rom", "로마서", "롬", "Romans", "Rom"],
  ["1co", "고린도전서", "고전", "1 Corinthians"], ["2co", "고린도후서", "고후", "2 Corinthians"], ["gal", "갈라디아서", "갈", "Galatians"],
  ["eph", "에베소서", "엡", "Ephesians"], ["php", "빌립보서", "빌", "Philippians"], ["col", "골로새서", "골", "Colossians"],
  ["1th", "데살로니가전서", "살전", "1 Thessalonians"], ["2th", "데살로니가후서", "살후", "2 Thessalonians"],
  ["1ti", "디모데전서", "딤전", "1 Timothy"], ["2ti", "디모데후서", "딤후", "2 Timothy"], ["tit", "디도서", "딛", "Titus"],
  ["phm", "빌레몬서", "몬", "Philemon"], ["heb", "히브리서", "히", "Hebrews"], ["jas", "야고보서", "약", "James"],
  ["1pe", "베드로전서", "벧전", "1 Peter"], ["2pe", "베드로후서", "벧후", "2 Peter"], ["1jn", "요한일서", "요한1서", "요일", "1 John"],
  ["2jn", "요한이서", "요한2서", "요이", "2 John"], ["3jn", "요한삼서", "요한3서", "요삼", "3 John"], ["jud", "유다서", "유", "Jude"],
  ["rev", "요한계시록", "계시록", "계", "Revelation"],
];

// 긴 이름부터 맞춰 봄 (예: "요한1서"가 "요"보다 먼저)
const NAMES = BOOKS.flatMap(([code, ...names]) => names.map((n) => [n.replace(/\s/g, "").toLowerCase(), code] as const)).sort(
  (a, b) => b[0].length - a[0].length,
);

export type BibleVersion = "GAE" | "HAN" | "SAENEW" | "CEV";

export function bibleUrl(reference: string, version: BibleVersion = "GAE"): string | null {
  const s = reference.replace(/\s/g, "").replace(/^[(\[]/, "").toLowerCase();
  const hit = NAMES.find(([n]) => s.startsWith(n));
  if (!hit) return null;
  const rest = s.slice(hit[0].length);
  const m = rest.match(/^(\d{1,3})(?:[:장편](\d{1,3}))?/);
  if (!m) return null;
  const chap = Number(m[1]);
  const sec = m[2] ? Number(m[2]) : 1;
  if (!chap) return null;
  return `https://www.bskorea.or.kr/bible/korbibReadpage.php?version=${version}&book=${hit[1]}&chap=${chap}&sec=${sec}`;
}
