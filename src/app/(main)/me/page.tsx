import { requireMember } from "@/lib/auth";
import { signOut } from "@/app/actions";
import MyProfile from "./MyProfile";

export default async function MePage() {
  const { profile } = await requireMember();
  return (
    <div className="space-y-4">
      <h1 className="px-1 pt-2 font-serif text-2xl font-bold">내 정보</h1>
      <MyProfile profile={profile} />
      <form action={signOut} className="text-center">
        <button className="text-sm text-muted underline">로그아웃</button>
      </form>
    </div>
  );
}
