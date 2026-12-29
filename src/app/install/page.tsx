import Link from "next/link";
import InstallTabs from "./InstallTabs";

export const metadata = { title: "앱처럼 설치하기 · 가복청년" };

export default function InstallPage() {
  return (
    <main className="mx-auto max-w-xl space-y-4 px-4 pb-16 pt-6">
      <Link href="/" className="text-sm text-muted">‹ 홈으로</Link>
      <h1 className="font-serif text-2xl font-bold">📲 가복청년, 앱처럼 설치하기</h1>
      <p className="text-sm text-ink/80">
        앱스토어에서 받지 않아도, 홈 화면(바탕화면)에 아이콘을 만들어 두면 앱처럼 바로 열려요.
        주소창 없이 전체 화면으로 열리고, 알림도 받을 수 있어요.
      </p>
      <InstallTabs />
      <section className="card space-y-2 text-sm">
        <p className="label">자주 묻는 것</p>
        <p><b>설치하면 용량을 많이 차지하나요?</b><br />아니요. 웹사이트 바로가기라서 거의 차지하지 않아요.</p>
        <p><b>업데이트는 어떻게 하나요?</b><br />따로 할 필요 없어요. 열 때마다 최신 버전이 나와요. 이상하면 앱을 완전히 닫고 다시 열어 주세요.</p>
        <p><b>지우고 싶어요.</b><br />다른 앱처럼 아이콘을 길게 눌러 삭제하면 돼요. PC는 앱 창 오른쪽 위 ⋯ 메뉴 → 제거.</p>
        <p><b>알림을 받고 싶어요.</b><br />설치한 아이콘으로 앱을 연 뒤 <Link href="/me" className="text-accent underline">내 정보</Link> → 🔔 알림에서 켜 주세요. 아이폰은 꼭 홈 화면 아이콘으로 열어야 알림을 켤 수 있어요.</p>
      </section>
    </main>
  );
}
