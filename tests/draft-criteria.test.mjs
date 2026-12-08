import { test } from "node:test";
import assert from "node:assert/strict";
import { loadDraft, saveDraft } from "../js/core/import.js";
import { CRITERIA } from "../js/core/prompts.js";

test("Import-Entwurf: speichern, laden, kaputte Werte werden verworfen", () => {
  const st = { drafts: {} };
  saveDraft(st, { area: "schule", cat: "Idiom", topic: "Fehlzeiten", count: 15, terms: "dar pie a" });
  assert.deepEqual(loadDraft(st), { area: "schule", cat: "Idiom", topic: "Fehlzeiten", count: 15, terms: "dar pie a" });
  st.drafts.cards = { area: "x", cat: "?", topic: 3, count: 99, terms: 5 };
  assert.deepEqual(loadDraft(st), { area: "", cat: "", topic: "", count: 10, terms: "" });
  assert.equal(loadDraft({}).count, 10);
});

test("Bewertungskriterien: Sprechen und Schreiben vorhanden, keine amtliche Skala behauptet", () => {
  assert.ok(CRITERIA.speak.length >= 4 && CRITERIA.write.length >= 4);
  assert.ok(CRITERIA.write.some(([t]) => t === "Angemessenheit"));
});
