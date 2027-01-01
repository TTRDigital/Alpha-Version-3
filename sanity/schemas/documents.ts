import { defineArrayMember, defineField, defineType } from "sanity";
import { sectionsField } from "./blocks";

const pathField = defineField({
  name: "path",
  title: "Address",
  type: "string",
  description: "The page's address, e.g. /masonry/. Lowercase, starts and ends with a slash. Changing it breaks links and search rankings: ask TTR first.",
  validation: (r) => r.required().regex(/^\/([a-z0-9-]+\/)*$/, { name: "lowercase address with slashes" }),
});

const heroField = defineField({ name: "heroImage", title: "Main photo", type: "photo", description: "Large photo at the top of the page. A real project photo." });

export const page = defineType({
  name: "page",
  title: "Page",
  type: "document",
  groups: [{ name: "content", title: "Content", default: true }, { name: "seo", title: "SEO" }],
  fields: [
    defineField({ name: "title", title: "Page name", type: "string", group: "content", validation: (r) => r.required() }),
    { ...pathField, group: "content" },
    { ...heroField, group: "content" },
    { ...sectionsField, group: "content" },
    defineField({ name: "seo", title: "SEO", type: "seo", group: "seo" }),
  ],
  orderings: [{ title: "Address", name: "path", by: [{ field: "path", direction: "asc" }] }],
  preview: { select: { title: "title", subtitle: "path", media: "heroImage" } },
});

export const post = defineType({
  name: "post",
  title: "Blog post",
  type: "document",
  groups: [{ name: "content", title: "Content", default: true }, { name: "seo", title: "SEO" }],
  fields: [
    defineField({ name: "title", title: "Title (main heading)", type: "string", group: "content", validation: (r) => r.required() }),
    { ...pathField, group: "content", description: "e.g. /blog/my-post/ (older posts live under /uncategorized/)." },
    defineField({ name: "date", title: "Published", type: "datetime", group: "content", validation: (r) => r.required() }),
    defineField({ name: "modified", title: "Last updated", type: "datetime", group: "content" }),
    defineField({ name: "author", type: "string", group: "content", initialValue: "Sebastian Ullrich" }),
    defineField({ name: "authorSlug", title: "Author page", type: "string", group: "content", initialValue: "sebastian", description: "Author page address part: sebastian → /author/sebastian/" }),
    defineField({ name: "categories", type: "array", group: "content", of: [defineArrayMember({ type: "string" })], options: { list: ["blog", "uncategorized"] }, initialValue: ["blog"] }),
    defineField({ name: "excerpt", title: "Summary (for the blog list)", type: "text", rows: 3, group: "content" }),
    { ...heroField, name: "featuredImage", title: "Featured photo", group: "content" },
    { ...sectionsField, group: "content", description: "The post's text. Use Text blocks with Heading 2 and 3 for sub-headings." },
    defineField({ name: "seo", title: "SEO", type: "seo", group: "seo" }),
  ],
  orderings: [{ title: "Newest", name: "date", by: [{ field: "date", direction: "desc" }] }],
  preview: { select: { title: "title", subtitle: "path", media: "featuredImage" } },
});

export const archive = defineType({
  name: "archive",
  title: "Blog list page",
  type: "document",
  description: "The blog index, category pages and author pages. The post list fills in by itself.",
  fields: [
    defineField({ name: "title", type: "string", validation: (r) => r.required() }),
    pathField,
    defineField({ name: "archive", title: "Kind", type: "string", options: { list: ["blog", "category", "author"] }, validation: (r) => r.required() }),
    defineField({ name: "heading", title: "Heading", type: "string" }),
    defineField({ name: "category", title: "Category (category pages)", type: "string" }),
    defineField({ name: "author", title: "Author name (author pages)", type: "string" }),
    defineField({ name: "authorSlug", title: "Author (author pages)", type: "string" }),
    sectionsField,
    defineField({ name: "seo", title: "SEO", type: "seo" }),
  ],
  preview: { select: { title: "title", subtitle: "path" } },
});

/**
 * Photo swaps for one page (TTR-6111): the photos the client replaced from Edit my website on a page whose content is built into the code (home and the
 * service pages). Each swap shows its photo where the built-in photo was; the page's words, layout and SEO never come from here.
 * Written by the editing bar (TTR OS), as a draft that Kia approves. The first draft of each page is seeded with the photos it shows today (seededAt).
 */
export const photoSwaps = defineType({
  name: "photoSwaps",
  title: "Photo swaps",
  type: "document",
  fields: [
    defineField({ name: "path", title: "Page address", type: "string", readOnly: true, validation: (r) => r.required() }),
    defineField({
      name: "swaps", title: "Photos", type: "array",
      of: [defineArrayMember({ type: "object", name: "photoSwap", fields: [
        defineField({ name: "from", title: "Built-in photo", type: "string", readOnly: true }),
        defineField({ name: "image", title: "Photo shown instead", type: "photo" }),
      ], preview: { select: { title: "from", media: "image" } } })],
    }),
    defineField({
      // body words the client changed (lib/text-swaps.ts): never a title, heading, question, review, button, link or SEO field
      name: "textSwaps", title: "Words", type: "array",
      of: [defineArrayMember({ type: "object", name: "textSwap", fields: [
        defineField({ name: "from", title: "Built-in words", type: "text", readOnly: true }),
        defineField({ name: "text", title: "Words shown instead", type: "text", validation: (r) => r.max(4000) }),
      ], preview: { select: { title: "text", subtitle: "from" } } })],
    }),
    // TTR-6281: words Kia approved for a page built in code (lib/page-overrides.ts): its main heading, and new sections in the site's own style
    defineField({ name: "h1", title: "Main heading shown instead", type: "string", validation: (r) => r.max(300) }),
    defineField({
      name: "addedSections", title: "Added sections", type: "array",
      of: [defineArrayMember({ type: "object", name: "addedSection", fields: [
        defineField({ name: "heading", title: "Heading", type: "string", validation: (r) => r.max(300) }),
        defineField({ name: "paragraphs", title: "Paragraphs", type: "array", of: [defineArrayMember({ type: "text" })] }),
        defineField({ name: "after", title: "After the section with this heading (else after the last body text)", type: "string" }),
      ], preview: { select: { title: "heading" } } })],
    }),
    defineField({ name: "seededAt", title: "Seeded", type: "datetime", readOnly: true, hidden: true }),
  ],
  preview: { select: { title: "path" }, prepare: ({ title }) => ({ title: `Photo and word swaps: ${title}` }) },
});
