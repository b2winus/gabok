"use client";

import { useTransition } from "react";
import { useI18n } from "@/components/I18nProvider";
import { deleteShare } from "./actions";

export default function InboxDelete({ id }: { id: string }) {
  const { t } = useI18n();
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} onClick={() => start(() => deleteShare(id))} className="text-xs text-muted hover:text-red-600">
      {t.inbox.remove}
    </button>
  );
}
