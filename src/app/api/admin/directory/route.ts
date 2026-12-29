import ExcelJS from "exceljs";
import { getViewer } from "@/lib/auth";
import { atLeast } from "@/lib/types";
import { DIR_COLS, directoryRows } from "@/lib/directory";

// 회원 명단 엑셀 — 관리자만
export async function GET() {
  const viewer = await getViewer();
  if (!viewer || !atLeast(viewer.profile, "admin")) return new Response("forbidden", { status: 403 });
  const rows = await directoryRows();
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("회원 명단", { views: [{ state: "frozen", ySplit: 1 }] });
  ws.addRow([...DIR_COLS]);
  rows.forEach((r) => ws.addRow(r));
  ws.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F5A4E" } };
  ws.autoFilter = { from: "A1", to: { row: 1, column: DIR_COLS.length } };
  ws.columns.forEach((c, i) => { c.width = [10, 10, 8, 18, 15, 26, 12, 6, 8, 12][i] ?? 12; });
  const buf = await wb.xlsx.writeBuffer();
  const d = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);
  return new Response(buf as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(`가복청년_회원명단_${d}.xlsx`)}`,
      "Cache-Control": "no-store",
    },
  });
}
