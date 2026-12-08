// Verrät eine Frage ihre Antwort? Jede Übung fragt nach genau einem Ziel, und das Ziel darf in der Frage nicht stehen.
// Geprüft wird die Frage jeder Übung (vor der Antwort) für alle Beispielkarten, alle Fixture-Karten, beide Varianten
// und beide Richtungen von „Bedeutung“. Gute Karten dürfen nichts verraten.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as meaning from "../js/exercises/meaning.js";
import * as cardsEx from "../js/exercises/cards.js";
import * as translate from "../js/exercises/translate.js";
import * as gap from "../js/exercises/gap.js";
import * as choice from "../js/exercises/choice.js";
import * as error from "../js/exercises/error.js";
import { usesExpr } from "../js/core/match.js";
import { answersOf, hasPhrase } from "../js/core/cards.js";
import { stripAccents } from "../js/core/accent.js";
import { viewOf } from "../js/core/variants.js";
import { GOOD } from "./fixtures-cards.mjs";

const ex = JSON.parse(readFileSync(new URL("../data/beispiel-karten.json", import.meta.url), "utf8"));
const ALL = [...ex, ...GOOD];
const PREFS = [{ variant: "es", country: "" }, { variant: "latam", country: "" }, { variant: "latam", country: "mx" }];

const decode = (h) => h.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
// Der spanische Text der Frage: Satz, Bedeutung und Erklärung, nicht die Auswahlmöglichkeiten
const paras = (html, classes) => [...html.matchAll(new RegExp(`<p class="(?:${classes.join("|")})[^"]*">(.*?)</p>`, "g"))].map((m) => decode(m[1]));
const question = (html) => paras(html, ["sentence", "de", "prompt", "term"]).join(" ");

function ask(module, card, prefs, o = {}) {
  const s = { prefs: { ...prefs, ...(o.prefs || {}) }, cards: ALL, result: null, ui: null, queue: [card.id], right: 0, wrong: 0, rerender() {}, next() {}, answer() {}, flipped: false, ...(o.s || {}) };
  const dummy = { addEventListener() {}, focus() {}, value: "", disabled: false };
  const box = { innerHTML: "", querySelector: () => dummy, querySelectorAll: () => [] };
  module.render(box, card, s);
  return box.innerHTML;
}
const expr = (card, prefs) => ({ ...card, term: viewOf(card, prefs).shown.term });

test("Bedeutung Deutsch → Spanisch: die Wendung steht in der Frage nicht (Satz, Bedeutung, Erklärung)", () => {
  for (const c of ALL) for (const prefs of PREFS) {
    const html = ask(meaning, c, prefs, { prefs: { meaningDir: "de-es" } });
    const q = question(html);
    assert.equal(usesExpr(q, expr(c, prefs)), false, `${c.id} ${prefs.variant}/${prefs.country}: „${q}“ verrät „${c.term}“`);
    assert.ok(html.includes('class="blank"'), `${c.id}: die Wendung fehlt als Lücke`);
  }
});
test("Karteikarten Vorderseite: die Wendung steht nicht da", () => {
  for (const c of ALL) for (const prefs of PREFS) {
    const q = question(ask(cardsEx, c, prefs));
    assert.equal(usesExpr(q, expr(c, prefs)), false, `${c.id}: „${q}“`);
  }
});
test("Übersetzen: die Wendung steht in der Frage nicht", () => {
  for (const c of ALL) for (const prefs of PREFS) {
    const q = question(ask(translate, c, prefs));
    assert.equal(usesExpr(q, expr(c, prefs)), false, `${c.id}: „${q}“`);
  }
});
test("Lückentext und Auswahl: das Lückenwort steht in der Frage nicht (Satz, Bedeutung, Erklärung)", () => {
  for (const mod of [gap, choice]) for (const c of ALL) for (const prefs of PREFS) {
    const q = stripAccents(question(ask(mod, c, prefs)));
    const own = [viewOf(c, prefs).shown.answers[0], ...answersOf(c)].filter((a) => [...a].filter((ch) => /\p{L}/u.test(ch)).length >= 4);
    for (const a of own) assert.equal(hasPhrase(q, stripAccents(a)), false, `${c.id}: „${a}“ steht in der Frage „${q}“`);
    assert.ok(/class="blank"/.test(ask(mod, c, prefs)), `${c.id}: der Satz hat die Lücke`);
  }
});
test("Fehlersuche: der Satz hat keine Lücke und genau ein markiertes Wort", () => {
  for (const c of ALL) {
    const html = ask(error, c, PREFS[0], { s: { ui: { id: c.id, wrong: true, word: c.wrong[0], solution: answersOf(c)[0], stage: "judge" } } });
    assert.ok(!html.includes('class="blank"'), c.id);
    assert.match(html, /<mark>/, c.id);
  }
});
test("Bedeutung Spanisch → Deutsch: Wendung und vollständiger Satz stehen da, gefragt ist die deutsche Bedeutung", () => {
  for (const c of ALL) for (const prefs of PREFS) {
    const html = ask(meaning, c, prefs, { prefs: { meaningDir: "es-de" } });
    assert.ok(!html.includes('class="blank"'), c.id);
    assert.ok(decode(html).includes(viewOf(c, prefs).shown.term), `${c.id}: Wendung steht da`);
  }
});
test("nach der Antwort steht die Wendung wieder da, markiert (Bedeutung Deutsch → Spanisch und Karteikarten-Rückseite)", () => {
  for (const c of ALL) {
    const prefs = PREFS[0];
    const done = ask(meaning, c, prefs, { prefs: { meaningDir: "de-es" }, s: { result: { ok: true } } });
    assert.ok(!done.includes('class="blank"'), c.id);
    assert.match(done, /<mark>/, c.id);
    const back = ask(cardsEx, c, prefs, { s: { flipped: true } });
    assert.match(back, /<mark>/, c.id + ": Rückseite markiert die Wendung");
  }
});
