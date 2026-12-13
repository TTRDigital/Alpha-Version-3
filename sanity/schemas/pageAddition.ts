import { defineArrayMember, defineField, defineType } from "sanity";

/**
 * An addition to one of the site's built-in pages, keyed by its address (TTR OS approved page changes, TTR-3983).
 * The page keeps its own copy; the addition can replace its H1 and the opening words under the banner, and adds
 * sections before the page's closing questions and call to action (lib/content-page.ts applyAddition). Nothing on the
 * live page changes until the addition is published; a signed TTR OS preview shows the draft.
 */
export const pageAddition = defineType({
  name: "pageAddition",
  title: "Page addition",
  type: "document",
  fields: [
    defineField({
      name: "path",
      title: "Page address",
      type: "string",
      description: "The existing page this adds to, e.g. /fire-features-connecticut/. It never creates a page.",
      validation: (r) => r.required().regex(/^\/([a-z0-9-]+\/)+$/, { name: "lowercase address with slashes" }),
    }),
    defineField({ name: "h1", title: "New main heading (optional)", type: "string", description: "Replaces the page's H1 text. Leave empty to keep it." }),
    defineField({ name: "intro", title: "New opening words (optional)", type: "richText", description: "Replaces the opening words under the banner (added there if the page has none)." }),
    defineField({
      name: "firstSentence",
      title: "Change one sentence in the opening words (optional)",
      type: "object",
      description: "The exact text in “From” becomes “To”. If “From” is not found on the page, nothing changes.",
      fields: [defineField({ name: "from", title: "From", type: "text", rows: 2 }), defineField({ name: "to", title: "To", type: "text", rows: 2 })],
    }),
    defineField({ name: "leadSentence", title: "New first sentence (optional)", type: "text", rows: 2, description: "Shown in front of the page's opening words, which stay." }),
    defineField({ name: "sections", title: "Added sections", type: "array", of: [defineArrayMember({ type: "contentSection" })], description: "Shown before the page's questions and closing call to action." }),
  ],
  orderings: [{ title: "Address", name: "path", by: [{ field: "path", direction: "asc" }] }],
  preview: { select: { title: "path", subtitle: "h1" } },
});
