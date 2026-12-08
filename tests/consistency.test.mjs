// Stimmigkeit einer Karte: Was gefragt wird, muss zum Satz passen (Lückenwort und Wendung).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { consistency, problemsOf } from "../js/core/consistency.js";
import { termMasked, filledSentence } from "../js/core/question.js";
import { findSpan } from "../js/core/match.js";
import { checkEdit, formValues, createCard, saveEdit } from "../js/core/edit.js";
import { parseCards, summarizeImport } from "../js/core/import.js";
import { createState, allCards } from "../js/core/state.js";
import { GOOD, BAD, SIEMPRE_QUE, QUE_YO, base } from "./fixtures-cards.mjs";
import { key } from "../js/core/match.js";

const ex = JSON.parse(readFileSync(new URL("../data/beispiel-karten.json", import.meta.url), "utf8"));
const prefs = (o = {}) => ({ variant: "es", country: "", ...o });

test("Fundstelle der Wendung im Satz (Zeichenstellen), gebeugt und mit eingeschobenen Wörtern", () => {
  const span = (text, term, extra = {}) => { const s = findSpan(text, { id: "x", term, ...extra }); return s && text.slice(s.start, s.end); };
  assert.equal(span("Puedes usar mi coche siempre que lo devuelvas con el depósito lleno.", "siempre que (Bedingung)"), "siempre que");
  assert.equal(span("Ayer tomó una decisión muy difícil.", "tomar una decisión"), "tomó una decisión");
  assert.equal(span("Hay que tomar, por fin, la decisión.", "tomar una decisión"), "tomar, por fin, la decisión");
  assert.equal(span("Me di cuenta de que era tarde.", "darse cuenta de"), "di cuenta de");
  assert.equal(span("Le pido que justifique las ausencias.", "pedir que"), "pido que");
  assert.equal(span("Hoy se entregan los boletines con las notas.", "el boletín (de notas)"), "boletines");
  assert.equal(span("Nada que ver.", "tomar una decisión"), null);
  assert.equal(span("Tomo el camión.", "coger el autobús", { variants: [{ region: "mx", term: "tomar el camión" }] }), "Tomo el camión");
  assert.equal(span("Hay que decidir ya.", "tomar", { trigger: "decidir" }), "decidir", "auch der Auslöser wird gesucht");
});

test("die gefragte Wendung steht als Lücke im Satz, das Lückenwort eingesetzt (die Karte aus der Fehlermeldung)", () => {
  const m = termMasked(SIEMPRE_QUE, prefs());
  assert.equal(m.before + "____" + m.after, "Puedes usar mi coche ____ lo devuelvas con el depósito lleno.");
  assert.equal(m.term, "siempre que");
  assert.equal(m.kind, "outside", "das Verb liegt außerhalb der Wendung");
  assert.ok(!/siempre/.test(m.before + m.after), "der Auslöser steht nicht mehr da");
  assert.ok(m.text.includes("devuelvas") && !m.text.includes("(devolver)"), "Verb eingesetzt, Infinitiv in Klammern entfällt");
});
test("liegt das Lückenwort in der Wendung, fällt die ganze Wendung weg", () => {
  const f = GOOD.find((c) => c.id === "f02");
  const m = termMasked(f, prefs());
  assert.equal(m.kind, "inside");
  assert.equal(m.before + "____" + m.after, "Tenemos que ____ antes del viernes.");
  const prep = termMasked(GOOD.find((c) => c.id === "f03"), prefs());
  assert.equal(prep.before + "____" + prep.after, "Desde niña ____ ser médica.", "auch bei Verb + Präposition fällt beides weg");
  const refl = termMasked(GOOD.find((c) => c.id === "f07"), prefs());
  assert.equal(refl.before + "____" + refl.after, "Me ____ que era tarde.", "bei Rückbezugsverben (me di cuenta de) bleibt das Fürwort stehen");
});
test("Fassung der eigenen Variante: die Wendung dieser Region wird gefunden und ausgeblendet", () => {
  const x04 = ex.find((c) => c.id === "x04");
  assert.equal(termMasked(x04, prefs({ variant: "latam", country: "mx" })).term, "tomar el autobús", "der Satz enthält die lateinamerikanische Fassung");
  assert.equal(termMasked(x04, prefs()).term, "coger el autobús");
  const noSentence = { ...GOOD[1], sentence: undefined };
  assert.equal(termMasked(noSentence, prefs()), null);
  assert.equal(filledSentence({ sentence: "kein Platz" }, "a"), null);
});
test("wird die Wendung im Satz nicht sicher gefunden, gibt es keinen Satz (nie einen, der die Antwort verrät)", () => {
  assert.equal(termMasked(BAD.wendungFehltImSatz, prefs()), null);
  assert.equal(termMasked(BAD.varianteOhneSatzpassung, prefs({ variant: "latam", country: "mx" })), null);
});

test("gute Karten aller Muster: keine Fehler und keine Befunde", () => {
  for (const c of GOOD) assert.deepEqual(consistency(c), { errors: [], findings: [] }, c.id + " " + c.term);
  for (const c of ex) assert.deepEqual(consistency(c), { errors: [], findings: [] }, "Beispielkarte " + c.id);
});
test("sicher falsch (Fehler): Auslöser nicht im Satz, Erklärung verrät die Lösung", () => {
  const t = consistency(BAD.triggerFehltImSatz);
  assert.match(t.errors[0], /Auslöser „siempre que“ steht nicht im Satz/);
  const p = consistency(BAD.erklaerungVerraetLoesung);
  assert.match(p.errors[0], /Erklärung \(prompt\) verrät die Lösung „tomar“/);
  const alt = consistency({ ...BAD.erklaerungVerraetLoesung, prompt: "adoptar una decisión", answer: "tomar|adoptar" });
  assert.match(alt.errors[0], /„adoptar“/, "auch eine weitere richtige Lösung zählt");
  const v = consistency({ ...GOOD[1], variants: [{ region: "mx", term: "agarrar la decisión", answer: "agarrar", example: "x" }], answer: "tomar|agarrar", prompt: "agarrar una opción" });
  assert.match(v.errors[0], /agarrar/, "und die Lösung einer Variante");
  assert.deepEqual(consistency({ ...GOOD[1], prompt: "elegir una opción después de pensar" }).errors, []);
});
test("verdächtig (Befunde): Wendung nicht im Satz, Lücke außerhalb, Auslöser ≠ Wendung, Lücke im Auslöser, Variante passt nicht zum Satz", () => {
  assert.match(consistency(BAD.wendungFehltImSatz).findings[0], /Die Wendung „tomar una decisión“ steht im Satz nicht/);
  assert.match(consistency(BAD.luckeAusserhalbDerWendung).findings[0], /Die Lücke \(„importante“\) liegt nicht in der Wendung/);
  assert.match(consistency(BAD.auslöserNichtAlsWendung).findings[0], /sollte die Wendung \(term\) der Auslöser sein/);
  assert.match(consistency(BAD.luckeImAuslöser).findings[0], /liegt im Auslöser/);
  assert.match(consistency(BAD.varianteOhneSatzpassung).findings[0], /Variante mx: .*tomar/);
  for (const bad of Object.values(BAD)) assert.ok(problemsOf(bad).length > 0, bad.id);
});
test("ohne Satz oder Lösung: nichts zu prüfen", () => {
  assert.deepEqual(consistency({ id: "z", term: "a" }), { errors: [], findings: [] });
  assert.deepEqual(consistency(null), { errors: [], findings: [] });
});

test("Formular: sichere Fehler verhindern das Speichern, Befunde werden mitgeliefert", () => {
  const form = (c, extra = {}) => ({ ...formValues({}, createState(), c), ...extra });
  const bad = checkEdit({ id: "", area: "allgemein" }, form(BAD.triggerFehltImSatz), []);
  assert.ok(bad.errors.some((m) => /Auslöser „siempre que“ steht nicht im Satz/.test(m)));
  const s = createState();
  const r = createCard(s, [], [], form(BAD.luckeAusserhalbDerWendung));
  assert.equal(r.ok, true, "Befund: gespeichert");
  assert.match(r.findings[0], /Lücke/);
  assert.equal(s.custom.length, 1);
  const blocked = createCard(s, [], [], form(BAD.erklaerungVerraetLoesung));
  assert.match(blocked.errors.join(" "), /verrät die Lösung/);
  assert.equal(s.custom.length, 1, "bei Fehlern wird nichts gespeichert");
  const edit = saveEdit(s, [], {}, allCards([], [], s), "u01", form(BAD.luckeAusserhalbDerWendung, { sentence: "Es muy ____ tomar una decisión." }));
  assert.equal(edit.ok, true);
  assert.ok(edit.findings.length > 0, "auch beim Bearbeiten");
});
test("Import: sicher falsche Karten werden abgelehnt, verdächtige übernommen und gemeldet", () => {
  const json = (cards) => JSON.stringify(cards.map((c) => { const { id, area, ...rest } = c; return rest; }));
  const r = parseCards(json([GOOD[0], BAD.triggerFehltImSatz, BAD.luckeAusserhalbDerWendung, BAD.erklaerungVerraetLoesung]), [], [], "allgemein");
  assert.deepEqual(r.cards.map((c) => c.term), ["siempre que (Bedingung)", "tomar una decisión"], "die Karte aus der Fehlermeldung ist gültig, die mit Lücke außerhalb wird übernommen");
  assert.equal(r.errors.length, 2);
  assert.match(r.errors[0].messages.join(" "), /Auslöser „siempre que“ steht nicht im Satz/);
  assert.match(r.errors[1].messages.join(" "), /Erklärung \(prompt\) verrät die Lösung/);
  assert.ok(r.warnings.some((w) => /Karte 3 „tomar una decisión“: Die Lücke/.test(w)));
  assert.ok(summarizeImport(r).some((l) => /Die Lücke \(„importante“\)/.test(l)), "Hinweis steht in der Meldung");
});

test("Vergleichsform: Grammatikzusatz, Auslassungspunkte, Klammern und Platzhalter gehören nicht zur Wendung", () => {
  assert.equal(key("estar dispuesto a + infinitivo"), "estar dispuesto a");
  assert.equal(key("los que + subjuntivo (antecedente desconocido)"), "que", "Artikel fallen weg, der Zusatz auch");
  assert.equal(key("Un buen ejemplo lo tenemos en …"), "buen ejemplo lo tenemos en", "Artikel und Auslassungspunkte fallen weg");
  assert.equal(key("Un buen ejemplo lo tenemos en ..."), "buen ejemplo lo tenemos en");
  assert.equal(key("siempre que (Bedingung)"), "siempre que");
  assert.equal(key("dejar a alguien sin algo"), "dejar a sin");
  assert.equal(key("Tomar una decisión", true), "tomar decisión", "mit Akzenten bleiben sie stehen: " + key("Elección", true));
  assert.equal(key("+"), "", "ein einzelnes Plus ist keine Wendung");
});
test("de + el = del und a + el = al zählen als Wort der Wendung", () => {
  const span = (text, term) => { const s = findSpan(text, { id: "x", term }); return s && text.slice(s.start, s.end); };
  assert.equal(span("El escándalo es la comidilla del barrio.", "ser la comidilla de"), "es la comidilla del");
  assert.equal(span("Fuimos al médico ayer.", "ir a"), "Fuimos al");
  assert.equal(span("Habla del tiempo.", "hablar de"), "Habla del");
  assert.equal(span("Habla de tiempo.", "hablar del"), null, "umgekehrt nicht: del in der Wendung verlangt del");
});
test("Wendung mit Auslöser und Verb: kein Befund, die Lücke liegt im Verb und nicht im Auslöser", () => {
  assert.deepEqual(consistency(QUE_YO), { errors: [], findings: [] });
  const m = termMasked(QUE_YO, prefs());
  assert.equal(m.before + "____" + m.after, "____ , nadie ha llamado todavía.".replace(" ,", ","), "die ganze Wendung „que yo recuerde“ fällt weg");
  // Der Auslöser darf in der Wendung stehen, aber die Lücke nicht im Auslöser
  const inTrigger = { ...QUE_YO, term: "que yo", sentence: "____ yo recuerde (recordar), nadie ha llamado.", answer: "Que" };
  assert.ok(consistency(inTrigger).findings.some((f) => /liegt im Auslöser/.test(f)));
});
test("Subjuntivo-Karte, deren term nur das Verb ist, wird gemeldet (die Wendung ist der Auslöser)", () => {
  const bad = { ...SIEMPRE_QUE, term: "devolvamos", trigger: "siempre que" };
  assert.ok(consistency(bad).findings.some((f) => /sollte die Wendung \(term\) der Auslöser sein/.test(f)));
  assert.deepEqual(consistency({ ...SIEMPRE_QUE, term: "siempre que + subjuntivo" }).findings, [], "Grammatikzusatz in der Wendung ist in Ordnung");
});
