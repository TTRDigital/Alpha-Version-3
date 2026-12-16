import test from "node:test";
import assert from "node:assert/strict";
import { galleryTabOf } from "../lib/galleryTabs.ts";
import { fallbackPages } from "../content/site.ts";

const CDN = "https://cdn.sanity.io/images/abc12345/production/0f3a9c-1600x1200.jpg";

test("built-in photos sort by their file name, as before", () => {
  assert.equal(galleryTabOf({ src: "/images/gallery/paver-patio-cheshire.jpg" }), "Patios");
  assert.equal(galleryTabOf({ src: "/images/gallery/fire-pit-bluestone.jpg" }), "Fire Pits");
});

test("a Sanity photo (hashed address) sorts by its original file name", () => {
  assert.equal(galleryTabOf({ src: CDN, name: "retaining-wall-hamden.jpg" }), "Retaining Walls");
  assert.equal(galleryTabOf({ src: CDN, name: "IMG_4821.jpg" }), undefined);
});

test("the filter chosen in the Studio wins, and an unknown one is ignored", () => {
  assert.equal(galleryTabOf({ src: CDN, name: "IMG_4821.jpg", filter: "Stairs" }), "Stairs");
  assert.equal(galleryTabOf({ src: CDN, name: "front-walkway.jpg", filter: "Nope" }), "Paths");
});

test("the gallery page keeps every tab it shows today", () => {
  const gallery = fallbackPages.flatMap((p) => p.sections.flatMap((s) => s.atoms)).filter((a) => a._type === "gallery" && "large" in a && a.large);
  const tabs = new Set(gallery.flatMap((a) => ("images" in a ? a.images : []).map((im) => galleryTabOf(im))).filter(Boolean));
  assert.ok(tabs.size >= 5, `expected the gallery's filter tabs, got ${[...tabs].join(", ")}`);
});
