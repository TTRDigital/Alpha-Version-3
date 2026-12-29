import { navItem, photo, richText, seo } from "./shared";
import { ba, box, btn, faq, form, gallery, hdg, html, img, list, map, reviews, rt, section, video } from "./blocks";
import { archive, page, photoSwaps, post } from "./documents";
import { siteSettings } from "./siteSettings";
import { contentPage, contentSection } from "./contentPage";
import { pageAddition } from "./pageAddition";

export const schemaTypes = [photo, seo, richText, navItem, hdg, rt, btn, box, list, faq, reviews, img, gallery, ba, form, html, map, video, section, page, contentSection, contentPage, pageAddition, post, archive, photoSwaps, siteSettings];
export const singletonTypes = new Set(["siteSettings"]);
