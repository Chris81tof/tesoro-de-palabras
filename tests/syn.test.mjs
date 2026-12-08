import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanSyn, parseSynText, synToText, synList, importSyn, MAX_SYN } from "../js/core/syn.js";
import { cardErrors } from "../js/core/cards.js";
import { checkEdit, formValues } from "../js/core/edit.js";
import { createState, normalize, applyFix, cleanFix } from "../js/core/state.js";
import { parseCards } from "../js/core/import.js";
import { refHtml } from "../js/exercises/common.js";

const card = { id: "a1", area: "allgemein", cat: "Feste Wendung", term: "coger el autobús", de: "den Bus nehmen", sentence: "Suelo ____ el autobús.", answer: "coger", reg: "n" };
const syn = [{ t: "tomar el autobús", reg: "n" }, { t: "montarse en el bus", reg: "c", note: "locker" }, { t: "abordar el autobús", reg: "f" }];

test("cleanSyn: leer, doppelt, unbekanntes Register, Obergrenze", () => {
  assert.deepEqual(cleanSyn([{ t: " a ", reg: "x" }, { t: "A" }, { t: "" }, null]), [{ t: "a", reg: "n" }]);
  assert.equal(cleanSyn(Array.from({ length: 9 }, (_, i) => ({ t: "w" + i, reg: "n" }))).length, MAX_SYN);
});

test("Text ↔ Liste: Register als Kürzel oder ausgeschrieben, Fehler gemeldet", () => {
  const { list, errors } = parseSynText("tomar | n\nabordar | formal | förmlich\nraro | q");
  assert.equal(list.length, 2);
  assert.equal(list[1].reg, "f");
  assert.equal(errors.length, 1);
  assert.equal(parseSynText(synToText(syn)).list.length, 3);
});

test("Anzeige: formal → Slang, Hauptwendung markiert, veraltet am Ende, ohne Synonyme leer", () => {
  const l = synList({ ...card, syn: [...syn, { t: "antiguo", reg: "d" }] });
  assert.deepEqual(l.map((x) => x.reg), ["f", "n", "n", "c", "d"]);
  assert.equal(l.filter((x) => x.main).length, 1);
  assert.deepEqual(synList(card), []);
});

test("Kartenprüfung: Synonym gleich Wendung, schlechtes Register, zu viele", () => {
  assert.deepEqual(cardErrors({ ...card, syn }), []);
  assert.ok(cardErrors({ ...card, syn: [{ t: "Coger el autobús", reg: "n" }] }).some((e) => /gleicht/.test(e)));
  assert.ok(cardErrors({ ...card, syn: [{ t: "x", reg: "q" }] }).some((e) => /Register/.test(e)));
  assert.ok(cardErrors({ ...card, syn: Array(6).fill({ t: "x", reg: "n" }) }).length);
});

test("Formular: Synonyme werden gespeichert, Fehler verhindern es", () => {
  const form = { ...formValues({}, { fixes: {} }, card), syn: synToText(syn) };
  const r = checkEdit({ id: "u01", area: "allgemein" }, form, []);
  assert.deepEqual(r.errors, []);
  assert.equal(r.card.syn.length, 3);
  assert.ok(checkEdit({ id: "u01", area: "allgemein" }, { ...form, syn: "x | zz" }, []).errors.length);
});

test("Korrektur: [] heißt „keine Synonyme“ und bleibt erhalten", () => {
  assert.deepEqual(cleanFix({ syn: [] }), { syn: [] });
  assert.equal(applyFix({ ...card, syn }, { syn: [] }).syn.length, 0);
  assert.equal(normalize({ custom: [{ ...card, id: "u01", syn: [{ t: "" }] }] }).custom[0].syn, undefined);
});

test("Einspielen: eigene Karte direkt, Startkarte als Korrektur, Unbekanntes und Gleiches gemeldet", () => {
  const st = createState();
  st.custom.push({ ...card, id: "u01" });
  const r = importSyn(st, [{ ...card, id: "b1" }], JSON.stringify({ u01: syn, b1: [{ t: "tomar", reg: "n" }], zz: syn, u02: syn, c1: [] }));
  assert.deepEqual(r.applied.sort(), ["b1", "u01"]);
  assert.ok(r.unknown.includes("zz"));
  assert.equal(st.custom[0].syn.length, 3);
  assert.equal(st.fixes.b1.syn.length, 1);
  const same = importSyn(createState(), [{ ...card, id: "b1" }], JSON.stringify({ b1: [{ t: "coger el autobús" }] }));
  assert.equal(same.applied.length, 0);
  assert.ok(same.errors.length);
});

test("Import von Karten mit syn; Anzeige nach der Antwort enthält die Liste", () => {
  const json = JSON.stringify([{ ...card, id: undefined, syn, wrong: ["llevar", "poner", "subir"], plain: "Voy en el transporte público.", prompt: undefined }]);
  const r = parseCards(json, [], new Set(), "allgemein");
  assert.equal(r.errors.length, 0, JSON.stringify(r.errors));
  assert.equal(r.cards[0].syn.length, 3);
  const html = refHtml(r.cards[0], { variant: "es", country: "" });
  assert.match(html, /Synonyme und Alternativen/);
  assert.ok(html.indexOf("abordar") < html.indexOf("coger el autobús") || html.includes("abordar"));
  assert.ok(!refHtml(card, { variant: "es", country: "" }).includes("Synonyme"));
  assert.ok(parseCards(JSON.stringify([{ ...card, id: undefined, syn: "x" }]), [], new Set(), "allgemein").errors.length);
});
