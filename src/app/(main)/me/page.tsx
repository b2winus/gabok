import { requireMember } from "@/lib/auth";
import { signOut } from "@/app/actions";
import MyProfile from "./MyProfile";
import MapLink, { ResetMapApp } from "@/components/MapLink";
import { CHURCH } from "@/lib/types";

export default async function MePage() {
  const { profile } = await requireMember();
  return (
    <div className="space-y-4">
      <h1 className="px-1 pt-2 font-serif text-2xl font-bold">내 정보</h1>
      <MyProfile profile={profile} />
      <section className="card space-y-2">
        <p className="label">오시는 길</p>
        <p className="text-sm">{CHURCH.name} · {CHURCH.address}</p>
        <MapLink place={CHURCH.name} address={`${CHURCH.address} ${CHURCH.name}`} className="btn-ghost w-full" />
        <div className="text-center"><ResetMapApp /></div>
      </section>
      <form action={signOut} className="text-center">
        <button className="text-sm text-muted underline">로그아웃</button>
      </form>
    </div>
  );
}
