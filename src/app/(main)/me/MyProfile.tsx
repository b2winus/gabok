"use client";

import { useState, useTransition } from "react";
import ProfileFields, { checkProfileForm, type ProfileForm } from "@/components/ProfileFields";
import type { Profile } from "@/lib/types";
import { updateMyProfile } from "@/app/actions";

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
  const [pending, start] = useTransition();

  return (
    <form
      className="card space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const problem = checkProfileForm(f);
        if (problem) return setMsg(problem);
        start(async () => {
          const r = await updateMyProfile(f);
          setMsg("error" in r && r.error ? "저장 실패: " + r.error : "저장했어요.");
        });
      }}
    >
      <p className="text-sm text-muted">{profile.email}</p>
      <ProfileFields value={f} onChange={setF} />
      {msg && <p className="text-sm text-accent">{msg}</p>}
      <button className="btn w-full" disabled={pending}>저장</button>
    </form>
  );
}
