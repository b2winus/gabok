/** 배움터 (교육 글) */
export const LESSON_CATEGORIES = ["bible", "background", "faith", "video", "etc"] as const;
export type LessonCategory = (typeof LESSON_CATEGORIES)[number];
export const isLessonCategory = (v: unknown): v is LessonCategory =>
  typeof v === "string" && (LESSON_CATEGORIES as readonly string[]).includes(v);
export const LESSON_ICONS: Record<LessonCategory, string> = {
  bible: "📖",
  background: "🏛️",
  faith: "🌱",
  video: "🎬",
  etc: "✏️",
};

export type Lesson = {
  id: string;
  category: LessonCategory;
  title: string;
  summary: string;
  body: string;
  /** 관련 본문, 세미콜론으로 구분 (예: "창 12:1-3; 히 11:8") */
  refs: string;
  images: string[];
  files: LessonFile[];
  author_id: string | null;
  created_at: string;
  updated_at: string | null;
};

export const splitRefs = (refs: string) =>
  refs
    .split(/[;\n]+/)
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 10);

export const lessonTarget = (id: string) => `lesson|${id}`;

/** 배움터 첨부 PDF (만화·자료) */
export type LessonFile = { url: string; name: string; size: number };
export const FILE_BUCKET = "lesson-files";
export const FILE_MAX_BYTES = 50 * 1024 * 1024;
export const MAX_FILES = 5;
export const isFileUrl = (u: unknown): u is string => typeof u === "string" && /^\/api\/file\/\d{4}-\d{2}\/[0-9a-f-]{36}\.pdf$/.test(u);
export const cleanFiles = (v: unknown): LessonFile[] =>
  (Array.isArray(v) ? v : [])
    .filter((f): f is LessonFile => !!f && isFileUrl(f.url))
    .map((f) => ({ url: f.url, name: String(f.name ?? "자료.pdf").slice(0, 120), size: Math.max(0, Number(f.size) || 0) }))
    .slice(0, MAX_FILES);
export const fileSize = (b: number) => (b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)}MB` : `${Math.max(1, Math.round(b / 1024))}KB`);
