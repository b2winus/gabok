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
