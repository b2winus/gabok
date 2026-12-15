// public/bible/*/books.json 의 책 이름(벵골어·중국어 등)을 본문 표기 인식용 목록으로 모음
//   node scripts/bible-names.mjs  → src/lib/bible-names.ts
import fs from "node:fs";
import path from "node:path";

const dir = path.join("public", "bible");
const extra = {};
for (const id of fs.readdirSync(dir)) {
  const f = path.join(dir, id, "books.json");
  if (!fs.existsSync(f)) continue;
  for (const [code, name] of Object.entries(JSON.parse(fs.readFileSync(f, "utf8")))) {
    (extra[code] ??= new Set()).add(name.trim());
  }
}
const body = Object.entries(extra)
  .map(([c, s]) => `  ${JSON.stringify(c)}: ${JSON.stringify([...s])},`)
  .join("\n");
fs.writeFileSync(
  "src/lib/bible-names.ts",
  `// scripts/bible-names.mjs 로 만든 파일 (성경 데이터의 책 이름들)\nexport const EXTRA_BOOK_NAMES: Record<string, string[]> = {\n${body}\n};\n`,
);
console.log("src/lib/bible-names.ts");
