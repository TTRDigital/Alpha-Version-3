// The rendered check for the old WordPress HTML blocks (TTR-6111): every page in content/legacy/html-blocks.json must show each block with its
// tags (a <table> per table, a nested <ul> per list of links, a button per button group) and never a block's words run together in one <p>.
//   node scripts/html-blocks/check.mjs [base, default http://127.0.0.1:3000]
import { readFileSync } from "node:fs";
const base = (process.argv[2] || "http://127.0.0.1:3000").replace(/\/$/, "");
const snap = JSON.parse(readFileSync("content/legacy/html-blocks.json", "utf8"));
const texts = (h) => h.split(/<[^>]+>/).map((t) => t.replace(/&amp;/g, "&").replace(/\s+/g, " ").trim()).filter(Boolean);
let bad = 0;
for (const [path, blocks] of Object.entries(snap)) {
  const html = await (await fetch(base + path)).text();
  const main = html.slice(html.search(/<main[\s>]/), html.lastIndexOf("</main>"));
  const why = [];
  const tables = blocks.filter((b) => /^\s*<table/i.test(b)).length, lists = blocks.filter((b) => /^\s*<ul/i.test(b) && /<ul[\s\S]*<ul/i.test(b)).length;
  if ((main.match(/<table[\s>]/g) || []).length < tables) why.push(`${(main.match(/<table[\s>]/g) || []).length} of ${tables} tables`);
  if (lists && (main.match(/<li[^>]*>(?:(?!<\/li>)[\s\S])*?<ul[\s>]/g) || []).length < lists) why.push("a nested list is flat");
  for (const b of blocks.filter((x) => /wp-block-buttons/.test(x))) { const label = texts(b)[0]; if (!new RegExp(`<button[^>]*>[^<]*${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(main) && !new RegExp(`<a[^>]*class="[^"]*btn[^"]*"[^>]*>[^<]*${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(main)) why.push(`no button "${label}"`); }
  for (const b of blocks.filter((x) => /^\s*<table/i.test(x))) { const t = texts(b); if (new RegExp(`<p>[^<]*${t[0]}[\\s\\S]{0,40}${t[1]}`).test(main.replace(/<\/?span[^>]*>/g, ""))) why.push(`table "${t[0]}" runs together in a paragraph`); }
  console.log(`${why.length ? "FAIL" : "PASS"} ${path}${why.length ? ": " + why.join("; ") : ""}`);
  if (why.length) bad++;
}
console.log(`${Object.keys(snap).length - bad} of ${Object.keys(snap).length} pages pass`);
process.exit(bad ? 1 : 0);
