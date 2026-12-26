import test from "node:test";
import assert from "node:assert/strict";
import { pageFixes, withPageFixes } from "../content/page-fixes.ts";
import { fallbackPages } from "../content/site.ts";
import type { Section } from "../lib/types.ts";

const sectionsAt = (path: string) => {
  const p = fallbackPages.find((x) => x.path === path);
  assert.ok(p, `no page ${path}`);
  return p.sections;
};
const fixed = Object.keys(pageFixes).map((path) => ({ path, before: JSON.stringify(sectionsAt(path)), after: JSON.stringify(withPageFixes(path, sectionsAt(path))) }));
const inJson = (s: string) => JSON.stringify(s).slice(1, -1);

test("every correction finds its text, and only the new one is left", () => {
  for (const { path, before, after } of fixed) {
    const { text = {}, drop = [], empty = [] } = pageFixes[path];
    for (const [was, now] of Object.entries(text)) {
      assert.ok(before.includes(inJson(was)), `${path}: not found: ${was}`);
      assert.ok(!after.includes(inJson(was)), `${path}: still there: ${was}`);
      assert.ok(after.includes(inJson(now)), `${path}: new text missing: ${now}`);
    }
    for (const was of [...drop, ...empty]) {
      assert.ok(before.includes(inJson(was)), `${path}: not found: ${was}`);
      assert.ok(!after.includes(inJson(was)), `${path}: still there: ${was}`);
    }
  }
});

test("only the paver repair page asks about paver repair, and no page has a heading with nothing under it", () => {
  for (const p of fallbackPages.filter((x) => x.kind === "page")) {
    const sections = withPageFixes(p.path, p.sections);
    if (p.path !== "/repairs-maintenance-connecticut/") assert.doesNotMatch(JSON.stringify(sections), /paver repair project/, p.path);
    // The first section can be the main heading alone: the page's banner
    for (const s of sections.slice(1)) assert.ok(s.atoms.some((a) => a._type !== "hdg"), `${p.path}: nothing under ${JSON.stringify(s.atoms)}`);
  }
});

test("links go to the reviews page, and a number calls the number it shows", () => {
  const paths = new Set(fallbackPages.map((p) => p.path));
  for (const path of ["/landing-page/", "/optin/"]) {
    const button = withPageFixes(path, sectionsAt(path)).flatMap((s) => s.atoms).find((a) => a._type === "btn" && a.label === "Client Reviews");
    assert.ok(button?._type === "btn" && button.href === "/reviews/" && paths.has(button.href), path);
  }
  const { before, after } = fixed.find((x) => x.path === "/masonry/walkway-patio-masonry-optin/")!;
  assert.match(before, /tel:\+14752276896/);
  assert.doesNotMatch(after, /tel:\+14752276896/);
});

test("words changed in the Studio, and a heading that has photos, stay as they are", () => {
  const own = [
    { _key: "a", atoms: [{ _type: "box", _key: "b", title: "Increase Home Value", text: "Our own words." }] },
    { _key: "c", atoms: [{ _type: "hdg", _key: "d", level: 2, text: "Featured Pool Projects" }, { _type: "gallery", _key: "e", images: [] }] },
  ] as Section[];
  assert.deepEqual(withPageFixes("/pool-builders-south-connecticut/", own), own);
  const home = sectionsAt("/");
  assert.equal(withPageFixes("/", home), home);
});
