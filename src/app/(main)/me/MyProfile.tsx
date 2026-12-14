"use client";

import { useState, useTransition } from "react";
import ProfileFields, { checkProfileForm, type ProfileForm } from "@/components/ProfileFields";
import type { Profile } from "@/lib/types";
import { updateMyProfile } from "@/app/actions";
import { useI18n } from "@/components/I18nProvider";

export default function MyProfile({ profile }: { profile: Profile }) {
  const [f, setF] = useState<ProfileForm>({
    name: profile.name,
    nickname: profile.nickname ?? "",
    phone: profile.phone ?? "",
    birthdate: profile.birthdate ?? "",
    gender: profile.gender ?? "",
    baptism: profile.baptism ?? "",
  });
  const [msg, setMsg] = useState("");
  const { t } = useI18n();
  const [pending, start] = useTransition();

  return (
    <form
      className="card space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const problem = checkProfileForm(f, t);
        if (problem) return setMsg(problem);
        start(async () => {
          const r = await updateMyProfile(f);
          setMsg("error" in r && r.error ? t.profile.saveFailed + r.error : t.profile.saved);
        });
      }}
    >
      <p className="text-sm text-muted">{profile.email}</p>
      <ProfileFields value={f} onChange={setF} />
      {msg && <p className="text-sm text-accent">{msg}</p>}
      <button className="btn w-full" disabled={pending}>{t.profile.save}</button>
    </form>
  );
}
