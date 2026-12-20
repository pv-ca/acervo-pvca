import type { CatalogPreviewFilm } from "./catalog-preview";
import { catalog } from "./catalog";
import { catalogCopy, hasPtBr } from "../lib/catalog";
import { isUhd } from "../../scripts/lib/catalog.mjs";
import { editorial } from "./editorial";
import {
  validateEditorial,
  manualSelectionFilms,
} from "../../scripts/lib/editorial.mjs";
const errors = validateEditorial(editorial, catalog);
if (errors.length) throw new Error(errors.join("\n"));
export const selections = editorial.selections.map((selection) => ({
  ...selection,
  films:
    selection.rule === "manual"
      ? (manualSelectionFilms(selection, catalog) as CatalogPreviewFilm[])
      : catalog.filter((film) => {
          if (selection.rule === "pt-br") return hasPtBr(film);
          if (selection.rule === "4k")
            return isUhd(catalogCopy(film)?.resolution);
          return false;
        }),
}));
