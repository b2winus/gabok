"use client";

import { useTransition } from "react";
import { useI18n } from "@/components/I18nProvider";
import { deleteShare } from "./actions";

export default function InboxDelete({ id, compact = false }: { id: string; compact?: boolean }) {
  const { t } = useI18n();
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} onClick={() => start(() => deleteShare(id))} title={t.inbox.remove} aria-label={t.inbox.remove} className={`shrink-0 text-xs text-muted hover:text-red-600 ${compact ? "px-1 opacity-40 hover:opacity-100" : ""}`}>
      {compact ? "✕" : t.inbox.remove}
    </button>
  );
}
