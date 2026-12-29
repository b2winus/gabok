"use client";
import Fi from "@/components/Fi";
export default function PrintButton() {
  return <button type="button" className="btn" onClick={() => window.print()}><Fi name="print" size={14} className="mr-1 align-[-0.15em]" />PDF로 저장 · 인쇄</button>;
}
