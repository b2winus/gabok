import { requireMember } from "@/lib/auth";
import { signOut } from "@/app/actions";
import MyProfile from "./MyProfile";
import MapLink, { ResetMapApp } from "@/components/MapLink";
import LangSwitch from "@/components/LangSwitch";
import { gradeOf } from "@/lib/types";
import { getT } from "@/lib/i18n-server";
import NotifySettings from "@/components/NotifySettings";
import { prefsOf } from "@/lib/push";

export default async function MePage() {
  const { profile } = await requireMember();
  const { t } = await getT();
  return (
    <div className="space-y-4">
      <h1 className="px-1 pt-2 font-serif text-2xl font-bold">
        {t.me.title}
        <span className="ml-2 rounded-full bg-accent-soft px-2.5 py-0.5 align-middle font-sans text-xs font-semibold text-accent">
          {t.grades[gradeOf(profile)]}
        </span>
      </h1>
      <MyProfile profile={profile} />
      <NotifySettings initial={prefsOf((profile as unknown as { notify?: unknown }).notify)} />
      <section className="card flex items-center justify-between gap-3">
        <p className="label">{t.lang.title}</p>
        <LangSwitch full />
      </section>
      <section className="card space-y-2">
        <p className="label">{t.me.directions}</p>
        <p className="text-sm">{t.church} · {t.churchAddress}</p>
        <MapLink place="보성교회" address="서울 용산구 장문로 68-12 보성교회" className="btn-ghost w-full" />
        <div className="text-center"><ResetMapApp /></div>
      </section>
      <form action={signOut} className="text-center">
        <button className="text-sm text-muted underline">{t.me.logout}</button>
      </form>
    </div>
  );
}
