// 성경 JSON(66권 배열: {abbrev, name, chapters: string[][]})을 책별 파일로 나눔
//   node scripts/split-bible.mjs <입력.json> <번역본id>
// → public/bible/<id>/<책코드>.json (장별 절 배열), public/bible/<id>/books.json (책 이름)
import fs from "node:fs";
import path from "node:path";

const CODES = "gen exo lev num deu jos jdg rut 1sa 2sa 1ki 2ki 1ch 2ch ezr neh est job psa pro ecc sng isa jer lam ezk dan hos jol amo oba jnh mic nam hab zep hag zec mal mat mrk luk jhn act rom 1co 2co gal eph php col 1th 2th 1ti 2ti tit phm heb jas 1pe 2pe 1jn 2jn 3jn jud rev".split(" ");

const [input, id] = process.argv.slice(2);
if (!input || !id) throw new Error("usage: node scripts/split-bible.mjs <input.json> <id>");
const data = JSON.parse(fs.readFileSync(input, "utf8").replace(/^﻿/, ""));
if (data.length !== 66) throw new Error(`66권이 아니에요: ${data.length}`);
const out = path.join("public", "bible", id);
fs.mkdirSync(out, { recursive: true });
const names = {};
data.forEach((b, i) => {
  const chapters = b.chapters.map((c) => c.map((v) => String(v ?? "").replace(/\s+/g, " ").trim()));
  fs.writeFileSync(path.join(out, `${CODES[i]}.json`), JSON.stringify(chapters));
  names[CODES[i]] = b.name;
});
fs.writeFileSync(path.join(out, "books.json"), JSON.stringify(names));
console.log(`${id}: 66권 → ${out}`);
