import type { Lang } from "./i18n";

/** 앱 안에서 보여주는 성경 번역본 (언어마다 하나). 본문: public/bible/<id>/<책코드>.json */
export type BibleVersionInfo = {
  id: string;
  lang: Lang;
  /** 탭 이름 */
  tab: string;
  /** 번역본 이름 */
  name: string;
  /** 저작권·출처 표시 */
  notice?: string;
  /** true면 로그인한 회원만 받을 수 있음 (proxy가 막음) */
  membersOnly?: boolean;
};

export const BIBLE_VERSIONS: BibleVersionInfo[] = [
  { id: "krv", lang: "ko", tab: "한국어", name: "개역한글" },
  { id: "esv", lang: "en", tab: "English", name: "English Standard Version (ESV)", notice: "ESV® Bible © 2001 by Crossway", membersOnly: true },
  { id: "cnv", lang: "zh", tab: "中文", name: "新译本 (CNV)", notice: "© 环球圣经公会", membersOnly: true },
  { id: "irv", lang: "bn", tab: "বাংলা", name: "Indian Revised Version (IRV)", notice: "IRV Bengali · CC BY-SA 4.0" },
];

/** 로그인 없이 받을 수 있는 본문 경로 (proxy PUBLIC_PATHS 에 더함) */
export const PUBLIC_BIBLE_PATHS = BIBLE_VERSIONS.filter((v) => !v.membersOnly).map((v) => `/bible/${v.id}`);

export const versionFor = (lang: Lang) => BIBLE_VERSIONS.find((v) => v.lang === lang) ?? BIBLE_VERSIONS[0];
