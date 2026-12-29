"use client";
export default function PrintButton() {
  return <button type="button" className="btn" onClick={() => window.print()}>🖨️ PDF로 저장 · 인쇄</button>;
}
