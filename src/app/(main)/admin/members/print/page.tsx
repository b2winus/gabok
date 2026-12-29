import { requireAdmin } from "@/lib/auth";
import { DIR_COLS, directoryRows, todayKst } from "@/lib/directory";
import PrintButton from "./PrintButton";

export const metadata = { title: "회원 명단 · 가복청년" };

export default async function PrintDirectory() {
  await requireAdmin();
  const rows = await directoryRows();
  const d = todayKst().replaceAll("-", ".");
  return (
    <div className="gabok-print space-y-3">
      <div className="flex items-center justify-between gap-2 print:hidden">
        <p className="text-sm text-muted">‘PDF로 저장’을 고르면 PDF 파일로 받을 수 있어요.</p>
        <PrintButton />
      </div>
      <h1 className="font-serif text-xl font-bold">보성교회 가복청년 회원 명단 <span className="text-sm font-normal text-muted">{d} · {rows.length}명</span></h1>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-[11px] leading-5">
          <thead>
            <tr>{DIR_COLS.map((c) => <th key={c} className="whitespace-nowrap border border-line bg-accent-soft px-1.5 py-1 text-left">{c}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="break-inside-avoid">{r.map((v, j) => <td key={j} className="whitespace-nowrap border border-line px-1.5 py-0.5">{v}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[10px] text-muted">개인정보가 담긴 문서예요. 교회 안에서만 쓰고, 다 쓰면 지워 주세요.</p>
    </div>
  );
}
