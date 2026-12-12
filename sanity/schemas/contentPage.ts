import { defineArrayMember, defineField, defineType } from "sanity";

/**
 * A page written by the TTR OS content engine (service, cost, city and guide pages), in the site's new design.
 * Deliberately flat so the engine can write it in one go: a main heading, opening words, a real project photo,
 * a list of sections (heading, text, optional bullets, optional photo, optional cards), questions and a closing
 * call to action. The site turns it into the same layout as its own service pages (lib/content-page.ts).
 */
export const contentPage = defineType({
  name: "contentPage",
  title: "Page (new design)",
  type: "document",
  groups: [{ name: "content", title: "Content", default: true }, { name: "seo", title: "SEO" }],
  fields: [
    defineField({ name: "title", title: "Page name", type: "string", group: "content", description: "Short name, used in the browser tab when there is no title tag and in breadcrumbs.", validation: (r) => r.required() }),
    defineField({
      name: "path",
      title: "Address",
      type: "string",
      group: "content",
      description: "e.g. /patio-installation-cheshire-ct/. Lowercase, starts and ends with a slash.",
      validation: (r) => r.required().regex(/^\/([a-z0-9-]+\/)+$/, { name: "lowercase address with slashes" }),
    }),
    defineField({ name: "h1", title: "Main heading (H1)", type: "string", group: "content", validation: (r) => r.required() }),
    defineField({ name: "intro", title: "Opening words", type: "richText", group: "content", description: "One or two short paragraphs under the banner." }),
    defineField({ name: "heroImage", title: "Banner photo", type: "photo", group: "content", description: "A real Alpha project photo. Leave empty and the site picks a job photo that matches the heading." }),
    defineField({
      name: "sections",
      title: "Sections",
      type: "array",
      group: "content",
      of: [
        defineArrayMember({
          type: "object",
          name: "contentSection",
          title: "Section",
          fields: [
            defineField({ name: "heading", title: "Heading (H2)", type: "string", validation: (r) => r.required() }),
            defineField({ name: "body", title: "Text", type: "richText" }),
            defineField({ name: "bullets", title: "Bullet points (optional)", type: "array", of: [defineArrayMember({ type: "string" })] }),
            defineField({ name: "image", title: "Photo (optional)", type: "photo" }),
            defineField({
              name: "cards",
              title: "Cards (optional, 2 to 6)",
              type: "array",
              of: [
                defineArrayMember({
                  type: "object",
                  name: "contentCard",
                  title: "Card",
                  fields: [
                    defineField({ name: "title", type: "string", validation: (r) => r.required() }),
                    defineField({ name: "text", type: "text", rows: 3 }),
                    defineField({ name: "image", title: "Photo (optional)", type: "photo", description: "Leave empty and the site picks a fitting job photo." }),
                    defineField({ name: "href", title: "Link (optional)", type: "string", description: "A page on this site, e.g. /wall-block/" }),
                  ],
                  preview: { select: { title: "title", subtitle: "text", media: "image" } },
                }),
              ],
            }),
          ],
          preview: { select: { title: "heading" } },
        }),
      ],
    }),
    defineField({
      name: "faqs",
      title: "Questions and answers",
      type: "array",
      group: "content",
      of: [defineArrayMember({ type: "object", name: "contentFaq", fields: [defineField({ name: "question", type: "string", validation: (r) => r.required() }), defineField({ name: "answer", type: "richText" })], preview: { select: { title: "question" } } })],
    }),
    defineField({
      name: "cta",
      title: "Closing call to action",
      type: "object",
      group: "content",
      description: "The last section, with the quote button. Leave empty for the default.",
      fields: [
        defineField({ name: "heading", type: "string" }),
        defineField({ name: "text", type: "text", rows: 3 }),
        defineField({ name: "buttonLabel", title: "Button label", type: "string", description: "Leave empty for the site's quote button label." }),
      ],
    }),
    defineField({ name: "seo", title: "SEO", type: "seo", group: "seo" }),
  ],
  orderings: [{ title: "Address", name: "path", by: [{ field: "path", direction: "asc" }] }],
  preview: { select: { title: "title", subtitle: "path", media: "heroImage" } },
});
