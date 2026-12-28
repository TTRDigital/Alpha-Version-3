/** GROQ queries. Images are projected to the Img shape the components use. */
const IMG = `{"src": asset->url, "alt": coalesce(alt, ""), "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height, hotspot, caption}`;

const SECTIONS = `sections[]{_key, atoms[]{..., _type == "img" => {"image": image${IMG}}, _type == "gallery" => {"images": images[]${IMG}}, _type == "box" => {"image": image${IMG}}, _type == "ba" => {"items": items[]{_key, caption, "before": before${IMG}, "after": after${IMG}}}}}`;

const SEO = `"seo": {"title": seo.title, "description": seo.description, "canonical": seo.canonical, "robots": seo.robots, "ogTitle": seo.ogTitle, "ogDescription": seo.ogDescription, "ogImage": seo.ogImage.asset->url}`;

export const PAGE_FIELDS = `_id, "kind": select(_type == "archive" => "archive", _type), title, path, ${SEO}, "heroImage": heroImage${IMG}, "featuredImage": featuredImage${IMG}, date, modified, author, authorSlug, categories, excerpt, archive, heading, category, ${SECTIONS}`;

export const PAGE_QUERY = `*[_type in ["page", "post", "archive"] && path == $path] | order(_updatedAt desc)[0]{${PAGE_FIELDS}}`;

/** A page the TTR OS content engine wrote (sanity/schemas/contentPage.ts), newest first. lib/content-page.ts maps it. */
export const CONTENT_PAGE_QUERY = `*[_type == "contentPage" && path == $path] | order(_updatedAt desc)[0]{
  _id, title, path, h1, intro, "heroImage": heroImage${IMG},
  sections[]{_key, heading, body, bullets, "image": image${IMG}, cards[]{_key, title, text, href, "image": image${IMG}}},
  faqs[]{_key, question, answer}, cta{heading, text, buttonLabel}, ${SEO}
}`;

/** The addition to a built-in page (sanity/schemas/pageAddition.ts), newest first. lib/content-page.ts applies it. */
export const PAGE_ADDITION_QUERY = `*[_type == "pageAddition" && path == $path] | order(_updatedAt desc)[0]{
  _id, path, h1, intro, firstSentence{from, to}, leadSentence, sections[]{_key, heading, body, bullets, "image": image${IMG}, cards[]{_key, title, text, href, "image": image${IMG}}}
}`;

/**
 * Light list of every page (for routing, the sitemap and blog lists). Engine pages count as pages, and those under
 * /blog/ as posts of the "blog" category, so that a new article joins the blog lists. They carry no date: `created`
 * only puts them in order and is never shown, since a draft can wait for days before it goes live. Only documents
 * the site can render: the dataset still holds the old Elementor tree (no sections), which must never reach the
 * sitemap or the blog lists as empty pages. Engine pages come first: at an address that an older document has too, theirs opens.
 * With a signed preview link open, an article that is still a draft stays a page: the link shows its one article, never
 * the others that wait for approval.
 */
const ENGINE_ARTICLE = `_type == "contentPage" && string::startsWith(path, "/blog/") && path != "/blog/" && !(coalesce(_originalId, _id) in path("drafts.**"))`;
export const ALL_PAGES_QUERY = `*[_type in ["page", "contentPage", "post", "archive"] && defined(path) && (_type == "contentPage" || count(sections) > 0)] | order(select(_type == "contentPage" => 0, 1) asc, _id asc){_id, "kind": select(_type == "archive" => "archive", ${ENGINE_ARTICLE} => "post", _type == "contentPage" => "page", _type), title, path, "seo": {"robots": seo.robots}, date, modified, author, authorSlug, "categories": select(${ENGINE_ARTICLE} => ["blog"], categories), "created": select(${ENGINE_ARTICLE} => _createdAt), excerpt, "featuredImage": featuredImage${IMG}, "heroImage": heroImage${IMG}}`;

export const SETTINGS_QUERY = `*[_type == "siteSettings"][0]{
  businessName, phone, phoneE164, email, locality, region, postalCode, hours[]{days, opens, closes}, areaServed, socials[]{label, href},
  headerNav[]{label, href, children[]{label, href, children[]{label, href}}}, headerCta, footerNav[]{label, href, children[]{label, href}},
  popupHeading, forms[]{formKey, name, redirect, tag, button, fields[]{id, type, label, placeholder, required, options, text}},
  "heroVideoUrl": heroVideo.asset->url, "heroPoster": heroPoster${IMG}, "logo": logo${IMG}, "logoLight": logoLight${IMG}, "defaultOgImage": defaultOgImage.asset->url, authors[]{slug, name, role, bio}
}`;
