"use client";

import { createContext, useContext } from "react";
import { DICTS, nanumDict, type Dict, type Lang } from "@/lib/i18n";

const Ctx = createContext<{ lang: Lang; t: Dict }>({ lang: "ko", t: DICTS.ko });

/** nanum: 나눔터(성도 소그룹) 화면이면 공동체 글귀의 '가족'을 '나눔터'로 */
export function I18nProvider({ lang, nanum = false, children }: { lang: Lang; nanum?: boolean; children: React.ReactNode }) {
  return <Ctx.Provider value={{ lang, t: nanum ? nanumDict(lang) : DICTS[lang] }}>{children}</Ctx.Provider>;
}

export const useI18n = () => useContext(Ctx);
