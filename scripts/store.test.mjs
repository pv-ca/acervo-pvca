import test from "node:test";
import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  allRecords,
  publicRecords,
  saveManual,
  seedDatabase,
} from "./lib/database.mjs";
import { atomicJson, readDatabase, updateDatabase } from "./lib/store.mjs";

const film = (n) => ({
  id: `PVCA-00000${n}`,
  slug: `film-${n}`,
  title: `Film ${n}`,
  year: 2000,
  tmdb_id: n,
  directors: ["MICHAEL CIMINO"],
  countries: ["Japan"],
  genres: ["Drama"],
  original_languages: ["ja"],
  localized_metadata: {
    "pt-BR": { countries: ["Japão"] },
    en: { countries: ["Japan"] },
  },
  copies: [],
  selections: [],
});
function site(records) {
  const root = mkdtempSync(join(tmpdir(), "pvca-store-"));
  mkdirSync(join(root, "data/public"), { recursive: true });
  const file = join(root, "data/public/catalog.json");
  const publish = (value) => writeFileSync(file, JSON.stringify(value));
  publish(records);
  // The published file has the field order the database exports, as on the real site.
  const db = seedDatabase(records);
  publish(allRecords(db));
  atomicJson(join(root, ".local-admin/database.json"), db);
  return { root, publish, read: () => JSON.parse(readFileSync(file)) };
}
const rowOf = (db, slug) =>
  Object.values(db.films).find((row) => row.fields.slug === slug);

test("a film removed from the published catalog stays out after another save", () => {
  const { root, publish, read } = site([film(1), film(2)]);
  const [first, second] = read();
  try {
    publish([first]);
    updateDatabase(root, (db) =>
      saveManual(db, { ...film(1), title: "New title" }, true)
    );
    assert.deepEqual(
      read().map((record) => record.slug),
      ["film-1"]
    );
    // Nothing is lost: it is kept as a private draft.
    assert.equal(rowOf(readDatabase(root), "film-2").published, false);
    // Published again, unchanged: it is public again.
    publish([read()[0], second]);
    assert.equal(publicRecords(readDatabase(root)).length, 2);
  } finally {
    rmSync(root, { recursive: true });
  }
});
test("reading the published catalog back locks nothing and keeps localized metadata", () => {
  const { root, publish } = site([film(1)]);
  try {
    const updated = {
      ...film(1),
      title: "Published elsewhere",
      countries: ["France"],
      localized_metadata: {
        "pt-BR": { countries: ["França"] },
        en: { countries: ["France"] },
      },
    };
    publish([updated]);
    const db = readDatabase(root);
    assert.deepEqual(rowOf(db, "film-1").locks, []);
    assert.deepEqual(allRecords(db)[0], updated);
  } finally {
    rmSync(root, { recursive: true });
  }
});
test("a manual save locks what changed, not empty fields that stay empty", () => {
  const { root } = site([film(1)]);
  try {
    const db = saveManual(
      readDatabase(root),
      { ...film(1), title: "Mine", synopsis: null, runtime_minutes: null },
      true
    );
    assert.deepEqual(rowOf(db, "film-1").locks, ["title"]);
  } finally {
    rmSync(root, { recursive: true });
  }
});
test("the capitalization of a name can be corrected in one film", () => {
  const { root } = site([film(1), film(2)]);
  try {
    const db = saveManual(
      readDatabase(root),
      { ...film(1), directors: ["Michael Cimino"] },
      true
    );
    assert.deepEqual(
      allRecords(db).map((record) => record.directors[0]),
      ["Michael Cimino", "MICHAEL CIMINO"]
    );
  } finally {
    rmSync(root, { recursive: true });
  }
});
test("saving a ficha without changes writes nothing", () => {
  const { root, read } = site([film(1)]);
  try {
    const before = readDatabase(root).revision;
    updateDatabase(root, (db) => saveManual(db, read()[0], true));
    assert.equal(readDatabase(root).revision, before);
    assert.ok(!existsSync(join(root, ".local-admin/backups")));
  } finally {
    rmSync(root, { recursive: true });
  }
});
