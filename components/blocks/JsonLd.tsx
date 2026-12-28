import { overrideFor, overrideSchema, pagesWithSchema } from "@/lib/seo-overrides";
import { UnlessReplaced } from "@/components/blocks/UnlessReplaced";

type Data = object | object[];

/** Pages whose structured data comes from seo/overrides.json. */
const replaced = pagesWithSchema();

function Block({ data }: { data: Data }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

/** Renders JSON-LD structured data the site makes itself. It stays off a page whose data comes from seo/overrides.json (PageJsonLd), so nothing is listed twice. */
export function JsonLd({ data }: { data: Data }) {
  const block = <Block data={data} />;
  return replaced.length ? <UnlessReplaced pages={replaced}>{block}</UnlessReplaced> : block;
}

/** The page's structured data from seo/overrides.json, if it has any there. Every page prints this once. */
export function PageJsonLd({ path }: { path: string }) {
  const data = overrideSchema(overrideFor(path));
  return data ? <Block data={data} /> : null;
}
