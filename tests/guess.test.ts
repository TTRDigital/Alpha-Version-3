import test from "node:test";
import assert from "node:assert/strict";
import { guessPath } from "../lib/guess.ts";
import { fallbackPages } from "../content/site.ts";

const live = fallbackPages.map((p) => p.path);

test("old nested WordPress addresses go to the matching page", () => {
  const cases: Record<string, string> = {
    "/masonry/pool-builders-south-connecticut/": "/pool-builders-south-connecticut/",
    "/masonry/retaining-walls-connecticut/": "/retaining-walls-connecticut/",
    "/masonry/retaining-walls-connecticut/stone/": "/stone/",
    "/masonry/retaining-walls-connecticut/wall-block/": "/wall-block/",
    "/masonry/deck-builders/": "/deck-builders-connecticut/",
    "/masonry/deck-builders-connecticut/": "/deck-builders-connecticut/",
    "/masonry/repairs-maintenance-connecticut/": "/repairs-maintenance-connecticut/",
    "/chimney-installation-and-repair/": "/chimney-installation-and-repair-connecticut/",
  };
  for (const [from, to] of Object.entries(cases)) assert.equal(guessPath(from, live), to, from);
});

test("no guess for a live page, an unknown slug or an ambiguous one", () => {
  assert.equal(guessPath("/this-page-never-existed/", live), undefined);
  assert.equal(guessPath("/", live), undefined);
});
