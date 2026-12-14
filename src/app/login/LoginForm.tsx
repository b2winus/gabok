"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import ProfileFields, { checkProfileForm, emptyProfileForm, type ProfileForm } from "@/components/ProfileFields";

const messages: Record<string, string> = {
  "Invalid login credentials": "이메일 또는 비밀번호가 맞지 않아요.",
  "Email not confirmed": "메일함에서 인증 링크를 먼저 눌러 주세요.",
  "User already registered": "이미 가입된 이메일이에요. 로그인해 주세요.",
};

export default function LoginForm({ next, initialMode = "login" }: { next: string; initialMode?: "login" | "signup" }) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [profile, setProfile] = useState<ProfileForm>(emptyProfileForm);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setInfo("");
    const supabase = createClient();
    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setError(messages[error.message] ?? error.message);
      else {
        router.replace(next);
        router.refresh();
      }
    } else {
      const problem = checkProfileForm(profile);
      if (problem) {
        setError(problem);
        setBusy(false);
        return;
      }
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            ...profile,
            name: profile.name.trim(),
            nickname: profile.nickname.trim(),
          },
          emailRedirectTo: `${location.origin}/auth/callback`,
        },
      });
      if (error) setError(messages[error.message] ?? error.message);
      else if (data.session) {
        router.replace("/");
        router.refresh();
      } else setInfo("메일함에서 인증 링크를 눌러 가입을 마쳐 주세요.");
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="card mt-4 space-y-3">
      <div className="grid grid-cols-2 rounded-xl bg-paper p-1 text-sm">
        {(["login", "signup"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`rounded-lg py-2 font-medium ${mode === m ? "bg-white shadow-sm" : "text-muted"}`}
          >
            {m === "login" ? "로그인" : "회원가입"}
          </button>
        ))}
      </div>
      <input
        className="input"
        type="email"
        placeholder="이메일"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <input
        className="input"
        type="password"
        placeholder="비밀번호 (6자 이상)"
        autoComplete={mode === "login" ? "current-password" : "new-password"}
        minLength={6}
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      {mode === "signup" && (
        <div className="border-t border-line pt-3">
          <ProfileFields value={profile} onChange={setProfile} />
        </div>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
      {info && <p className="text-sm text-accent">{info}</p>}
      <button className="btn w-full" disabled={busy}>
        {busy ? "잠시만요…" : mode === "login" ? "로그인" : "가입하기"}
      </button>
      {mode === "signup" && (
        <p className="text-center text-xs text-muted">가입 후 임원 승인이 있어야 볼 수 있어요.</p>
      )}
    </form>
  );
}
