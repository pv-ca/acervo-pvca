import { resolve } from "node:path";
import publicCatalog from "../../data/public/catalog.json";
import schema from "../../data/schema/public-catalog.schema.json";
import { validateCatalog, toRuntimeFilm } from "../../scripts/lib/catalog.mjs";
import type { CatalogPreviewFilm } from "./catalog-preview";

const errors = validateCatalog(publicCatalog, schema, resolve("public"));
// An empty catalog is an error, never a site without films.
if (!errors.length && !publicCatalog.length)
  errors.push("data/public/catalog.json is empty.");
if (errors.length)
  throw new Error(`Invalid public catalog:\n${errors.join("\n")}`);
export const catalog: CatalogPreviewFilm[] = publicCatalog.map(toRuntimeFilm);
