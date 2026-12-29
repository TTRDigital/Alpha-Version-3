"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { pageKey } from "@/lib/seo-overrides";

/** Shows its children except on the listed pages. For the blocks in the layout, which can't know the page's address on the server. */
export function UnlessReplaced({ pages, children }: { pages: string[]; children: ReactNode }) {
  return pages.includes(pageKey(usePathname() || "/")) ? null : children;
}
