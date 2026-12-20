import type { CatalogPreviewFilm } from "./catalog-preview";
import { catalog } from "./catalog";
import { editorial } from "./editorial";
import { recentEntries } from "../../scripts/lib/editorial.mjs";
export const featuredFilm = catalog.find(
  (film) => film.slug === editorial.featuredSlug
);
export const featuredNote =
  editorial.featuredNote ?? featuredFilm?.collectionNote;
export const recentFilms: CatalogPreviewFilm[] = recentEntries(
  catalog,
  editorial.recentLimit
);
