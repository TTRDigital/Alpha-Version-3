import Link from "next/link";
import type { ReactNode } from "react";
import { isPopupLink, parseHtmlBlock, type HtmlNode } from "@/lib/html-block";
import { QuoteButton } from "@/components/forms/QuoteDialog";

/**
 * An old WordPress HTML block (TTR-6111; lib/html-block.ts): a table, a list of links or buttons, drawn as React elements from the allowed tree
 * only (never raw HTML). Tables scroll sideways inside their own box on a phone, the page never does. Buttons use the site's button style;
 * the old quote popup opens the site's quote form.
 */
export function HtmlBlock({ html }: { html: string }) {
  return <>{parseHtmlBlock(html).map((n, i) => draw(n, `h${i}`))}</>;
}

function draw(n: HtmlNode, key: string): ReactNode {
  if (n.t === "text") return n.text;
  if (n.t === "buttons") {
    return (
      <div key={key} className="not-prose my-8 flex flex-wrap justify-center gap-3">
        {n.items.map((b, i) => (!b.href || isPopupLink(b.href) ? (
          <QuoteButton key={i} className="btn-primary">{b.label}</QuoteButton>
        ) : b.href.startsWith("/") ? (
          <Link key={i} href={b.href} className="btn-primary">{b.label}</Link>
        ) : (
          <a key={i} href={b.href} className="btn-primary" rel="noopener noreferrer">{b.label}</a>
        )))}
      </div>
    );
  }
  const kids = n.children.map((c, i) => draw(c, `${key}-${i}`));
  switch (n.tag) {
    case "table": return <div key={key} className="overflow-x-auto"><table className="min-w-[44rem]">{kids}</table></div>;   // a phone scrolls the table in its box, with readable columns
    case "a":
      if (isPopupLink(n.href ?? null)) return <QuoteButton key={key} className="underline underline-offset-[5px]">{kids}</QuoteButton>;
      return n.href!.startsWith("/") ? <Link key={key} href={n.href!}>{kids}</Link> : <a key={key} href={n.href} rel="noopener noreferrer">{kids}</a>;
    case "br": return <br key={key} />;
    default: { const T = n.tag; return <T key={key}>{kids}</T>; }
  }
}
