"use client";

/** Sanity Studio, embedded at /studio. */
import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { visionTool } from "@sanity/vision";
import { apiVersion, dataset, projectId, studioBasePath } from "./sanity/env";
import { schemaTypes, singletonTypes } from "./sanity/schemas";
import { structure } from "./sanity/structure";

export default defineConfig({
  name: "alpha-hardscapes",
  title: "Alpha Hardscapes",
  basePath: studioBasePath,
  projectId: projectId || "placeholder",
  dataset,
  plugins: [structureTool({ structure }), visionTool({ defaultApiVersion: apiVersion })],
  schema: {
    types: schemaTypes,
    templates: (templates) => templates.filter(({ schemaType }) => !singletonTypes.has(schemaType)),
  },
  document: {
    actions: (input, context) => {
      if (singletonTypes.has(context.schemaType)) return input.filter(({ action }) => action && ["publish", "discardChanges", "restore"].includes(action));
      // Only an Administrator (TTR) can delete a page or post: a deleted page breaks its address and its Google ranking.
      const isAdmin = context.currentUser?.roles?.some((r) => r.name === "administrator");
      return isAdmin ? input : input.filter(({ action }) => action !== "delete");
    },
  },
});
