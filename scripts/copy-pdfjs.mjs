// PDF 보기(pdf.js)에 필요한 worker·글꼴·cmap 파일을 public/pdfjs 로 복사 (npm install 후 자동 실행)
import { cpSync, existsSync, mkdirSync } from "node:fs";

const src = "node_modules/pdfjs-dist";
if (existsSync(src)) {
  mkdirSync("public/pdfjs", { recursive: true });
  cpSync(`${src}/legacy/build/pdf.worker.min.mjs`, "public/pdfjs/pdf.worker.min.mjs");
  for (const d of ["cmaps", "standard_fonts", "wasm", "iccs"]) cpSync(`${src}/${d}`, `public/pdfjs/${d}`, { recursive: true });
}
