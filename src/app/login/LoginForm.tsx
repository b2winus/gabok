"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/components/I18nProvider";
import ProfileFields, { checkProfileForm, emptyProfileForm, type ProfileForm } from "@/components/ProfileFields";


export default function LoginForm({ next, initialMode = "login" }: { next: string; initialMode?: "login" | "signup" }) {
  const router = useRouter();
  const { t } = useI18n();
  const a = t.auth;
  const messages = a.errors;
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
      const problem = checkProfileForm(profile, t);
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
      } else setInfo(a.checkMail);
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
            {m === "login" ? a.login : a.signup}
          </button>
        ))}
      </div>
      <input
        className="input"
        type="email"
        placeholder={a.email}
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <input
        className="input"
        type="password"
        placeholder={a.password}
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
        {busy ? a.wait : mode === "login" ? a.submitLogin : a.submitSignup}
      </button>
      {mode === "signup" && (
        <p className="text-center text-xs text-muted">{a.needApproval}</p>
      )}
    </form>
  );
}
