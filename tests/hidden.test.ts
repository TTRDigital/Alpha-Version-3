/** Hidden pages (lib/hidden.ts, TTR-3340): off the site, content kept, old addresses one hop to a live page. */
import test from "node:test";
import assert from "node:assert/strict";
import { fallbackPages, fallbackSettings } from "../content/site.ts";
import wordpress from "../content/redirects.json" with { type: "json" };
import { guessPath } from "../lib/guess.ts";
import { HIDDEN_PAGES, isHidden, withoutHiddenLinks, withoutHiddenNav } from "../lib/hidden.ts";
import type { NavItem, Section } from "../lib/types.ts";
import { redirects } from "../redirects.ts";

const PACKAGES = "/outdoor-living-packages-connecticut/";
const PATIOS = "/walkway-patio-connecticut/";
const live = fallbackPages.map((p) => p.path).filter((p) => !isHidden(p));

test("the packages page is hidden, however its address is written, and its content is kept", () => {
  for (const href of [PACKAGES, "/outdoor-living-packages-connecticut", `https://www.alphahardscapes.com${PACKAGES}?a=1#top`, PACKAGES.toUpperCase()]) assert.ok(isHidden(href), href);
  for (const href of [PATIOS, "/", "", "#", undefined, `https://example.com${PACKAGES}`, "/og/outdoor-living-packages-connecticut.jpg"]) assert.ok(!isHidden(href), String(href));
  assert.ok(fallbackPages.find((p) => p.path === PACKAGES)?.sections.length, "page kept in content/legacy/site.data.ts");
});

test("no redirect leads to a hidden page or away from its own address; old addresses go to its stand-in", () => {
  for (const [page, standIn] of Object.entries(HIDDEN_PAGES)) {
    assert.ok(live.includes(standIn), `${standIn} is live`);
    assert.ok(!redirects.some((r) => r.source === page), `${page} must answer 404, not redirect`);
    const old = wordpress.filter((r) => r.destination === page);
    assert.ok(old.length, `content/redirects.json keeps the original rows for ${page}`);
    for (const o of old) {
      const id = (o as { query?: Record<string, string> }).query;
      const now = redirects.filter((r) => r.source === o.source && (id ? r.has?.some((h) => id[h.key] === h.value) : !r.has));
      assert.deepEqual(now.map((r) => r.destination), [standIn], JSON.stringify(o));
    }
  }
  for (const r of redirects) assert.ok(!isHidden(r.destination), `${r.source} -> ${r.destination}`);
  assert.equal(guessPath(PACKAGES, live), undefined, "never guessed onto another page");
});

test("the menus lose the item for a hidden page and nothing else", () => {
  const hrefs = (items: NavItem[]): string[] => items.flatMap((i) => [i.href, ...hrefs(i.children || [])]);
  for (const nav of [fallbackSettings.headerNav, fallbackSettings.footerNav]) assert.deepEqual(hrefs(withoutHiddenNav(nav)), hrefs(nav).filter((h) => h !== PACKAGES));
  assert.ok(hrefs(fallbackSettings.headerNav).includes(PACKAGES), "the saved menu is not changed");
});

test("links to a hidden page go, their words stay, and other pages are not changed", () => {
  const text = (v: unknown) => [...JSON.stringify(v).matchAll(/"text":"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]).join("");
  let linked = 0;
  for (const p of fallbackPages.filter((x) => live.includes(x.path))) {
    const out = withoutHiddenLinks(p.sections);
    if (!JSON.stringify(p.sections).includes(PACKAGES)) { assert.deepEqual(out, p.sections, p.path); continue; }
    linked++;
    assert.ok(!JSON.stringify(out).includes(PACKAGES), p.path);
    assert.equal(text(out), text(p.sections), p.path);
    // every mark left on the text still has its link
    const blocks = out.flatMap((s) => s.atoms).flatMap((a) => (a._type === "rt" ? a.body : [])) as { markDefs?: { _key: string }[]; children?: { marks?: string[] }[] }[];
    for (const b of blocks) for (const m of (b.children || []).flatMap((c) => c.marks || [])) assert.ok(["strong", "em", "underline", "code", "strike-through"].includes(m) || b.markDefs?.some((d) => d._key === m), `${p.path}: ${m}`);
  }
  assert.equal(linked, 2, "the two blog posts that link to it");
});

test("a button or card for a hidden page is left out; a list item keeps its words", () => {
  const body = [{ _type: "block", children: [] }];
  const section = {
    _key: "s",
    atoms: [
      { _type: "btn", _key: "a", label: "Packages", href: PACKAGES }, { _type: "btn", _key: "b", label: "Patios", href: PATIOS },
      { _type: "box", _key: "c", title: "Packages", href: `https://alphahardscapes.com${PACKAGES}` }, { _type: "list", _key: "d", items: [{ _key: "e", body, href: PACKAGES }] },
    ],
  } as unknown as Section;
  assert.deepEqual(withoutHiddenLinks([section]), [{ _key: "s", atoms: [section.atoms[1], { _type: "list", _key: "d", items: [{ _key: "e", body }] }] }]);
});
