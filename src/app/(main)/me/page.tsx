import { requireMember } from "@/lib/auth";
import { signOut } from "@/app/actions";
import MyProfile from "./MyProfile";
import MapLink, { ResetMapApp } from "@/components/MapLink";
import LangSwitch from "@/components/LangSwitch";
import { gradeOf } from "@/lib/types";
import { getT } from "@/lib/i18n-server";
import NotifySettings from "@/components/NotifySettings";
import { prefsOf } from "@/lib/push";
import FontSettings from "@/components/FontSettings";
import Fi from "@/components/Fi";
import PinSetting from "@/components/PinSetting";
import { pinnedItem, quickItems } from "@/lib/quick";
import Link from "next/link";
import { cookies } from "next/headers";
import { pickFamily, pickSize } from "@/lib/display";

export default async function MePage() {
  const { profile } = await requireMember();
  const { t } = await getT();
  const c = await cookies();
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
      <PinSetting items={quickItems(profile, t).filter((i) => i.key !== "me").map(({ key, icon, label, fi }) => ({ key, icon, label, fi }))} initial={c.get("pin")?.value === "none" ? "none" : pinnedItem(quickItems(profile, t), c.get("pin")?.value)?.key ?? "finance"} />
      <FontSettings initial={{ ff: pickFamily(c.get("ff")?.value), fs: pickSize(c.get("fs")?.value) }} />
      <a href="https://forms.gle/dXnJJoxknDtPZNgSA" target="_blank" rel="noopener noreferrer" className="card flex items-center justify-between gap-3 hover:bg-paper">
        <span><span className="label flex items-center gap-1.5"><Fi name="receipt" size={14} /> 재정청구서 올리기</span><span className="text-sm text-muted">영수증과 함께 구글폼으로 청구해요 (새 창)</span></span>
        <span className="text-muted">↗</span>
      </a>
      <Link href="/?guide=1" className="card flex items-center justify-between gap-3 hover:bg-paper">
        <span><span className="label flex items-center gap-1.5"><Fi name="interrogation" size={14} /> 사용법 다시 보기</span><span className="text-sm text-muted">처음 가입했을 때 나온 안내를 다시 봐요</span></span>
        <span className="text-muted">›</span>
      </Link>
      <Link href="/install" className="card flex items-center justify-between gap-3 hover:bg-paper">
        <span><span className="label flex items-center gap-1.5"><Fi name="mobile-notch" size={14} /> 앱처럼 설치하기</span><span className="text-sm text-muted">아이폰 · 안드로이드 · PC 바로가기 만드는 법</span></span>
        <span className="text-muted">›</span>
      </Link>
      <section className="card flex items-center justify-between gap-3">
        <p className="label">{t.lang.title}</p>
        <LangSwitch full />
      </section>
      <section id="map" className="card scroll-mt-20 space-y-2">
        <p className="label">{t.me.directions}</p>
        <p className="text-sm">{t.church} · {t.churchAddress}</p>
        <MapLink place="보성교회" address="서울 용산구 장문로 68-12 보성교회" className="btn-ghost w-full" />
        <div className="text-center"><ResetMapApp /></div>
      </section>
      <p className="text-center text-[11px] text-muted">
        Icons: <a href="https://www.flaticon.com/uicons" target="_blank" rel="noopener noreferrer" className="underline">Uicons by Flaticon</a>
      </p>
      <form action={signOut} className="text-center">
        <button className="text-sm text-muted underline">{t.me.logout}</button>
      </form>
    </div>
  );
}
