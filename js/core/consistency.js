// Stimmt die Karte in sich? Jede Übung fragt nach genau einem Ziel (Lückenwort oder Wendung), und beides muss zum Satz passen.
// Zwei Arten von Meldungen:
//  errors   – sicher falsch, die Karte wird nicht gespeichert oder importiert (z. B. der Auslöser steht gar nicht im Satz)
//  findings – verdächtig, die Karte wird gespeichert, aber markiert (z. B. die Wendung steht im Satz nicht so, wie die App sie findet)
// Die Suche der Wendung im Satz ist ein Stammvergleich (match.js); darum sind unsichere Fälle nur Befunde, keine Fehler.
import { answersOf, hasPhrase } from "./cards.js";
import { stripAccents } from "./accent.js";
import { findSpan, key } from "./match.js";
import { filledSentence } from "./question.js";

const flat = (s) => stripAccents(String(s));
const firstOf = (a) => String(a || "").split("|")[0].trim();
const letters = (s) => [...s].filter((ch) => /\p{L}/u.test(ch)).length;

export function consistency(card) {
  const errors = [];
  const findings = [];
  if (!card || !card.sentence || !answersOf(card).length) return { errors, findings };
  const answer = answersOf(card)[0];
  const f = filledSentence(card, answer);
  if (!f) return { errors, findings };
  const isSubj = !!card.trigger;
  const all = { id: card.id, term: card.term, alt: card.alt, variants: card.variants };
  const span = findSpan(f.text, all);

  // Die Erklärung steht in jeder Frage und darf kein Lösungswort verraten.
  const prompt = flat(card.prompt || "");
  if (prompt) {
    const leaks = [...answersOf(card), ...(card.variants || []).flatMap((v) => String(v.answer || "").split("|"))]
      .map((a) => a.trim()).filter((a) => letters(a) >= 4 && hasPhrase(prompt, flat(a)));
    if (leaks.length) errors.push(`Die spanische Erklärung (prompt) verrät die Lösung „${[...new Set(leaks)][0]}“. Sie steht in jeder Frage.`);
  }

  if (isSubj) {
    const trig = findSpan(f.text, { id: card.id, term: card.trigger });
    const inSentence = trig || hasPhrase(flat(f.text), flat(card.trigger).replace(/\([^)]*\)/g, " ").trim());
    if (!inSentence) errors.push(`Der Auslöser „${card.trigger}“ steht nicht im Satz. Bei Subjuntivo-Karten gehört der Auslöser in den Satz, sonst ist unklar, was gefragt ist.`);
    // Die Wendung ist der Auslöser oder enthält ihn (z. B. „que yo sepa“ mit dem Auslöser „que yo“)
    const tk = key(card.trigger, true), tm = key(card.term, true);
    if (!(tm === tk || hasPhrase(tm, tk))) findings.push(`Bei Subjuntivo-Karten sollte die Wendung (term) der Auslöser sein („${card.trigger}“), sonst fragen Übersetzen und Bedeutung nach etwas anderem.`);
    if (trig && f.gap.start >= trig.start && f.gap.start < trig.end) findings.push(`Das Lückenwort „${answer}“ liegt im Auslöser „${card.trigger}“. Bei Subjuntivo soll die Lücke das konjugierte Verb sein.`);
  } else if (!span) {
    findings.push(`Die Wendung „${card.term}“ steht im Satz nicht (mit der Lösung „${answer}“ eingesetzt: „${f.text}“). Dann ist unklar, was gefragt ist, und Bedeutung und Karteikarten zeigen keinen Satz.`);
  } else if (!(f.gap.start >= span.start && f.gap.start < span.end)) {
    findings.push(`Die Lücke („${answer}“) liegt nicht in der Wendung „${card.term}“. Dann fragen Lückentext und Übersetzen nach Verschiedenem.`);
  }

  // Fassungen anderer Regionen: mit ihrer Lösung muss im Satz eine Fassung der Wendung stehen
  for (const v of card.variants || []) {
    if (v.vulgar || !v.answer || !v.term) continue;
    const fv = filledSentence(card, firstOf(v.answer));
    if (fv && !findSpan(fv.text, all)) findings.push(`Variante ${v.region}: Mit der Lösung „${firstOf(v.answer)}“ steht keine Fassung der Wendung im Satz („${fv.text}“).`);
  }
  return { errors, findings };
}

// Alles, was an einer Karte auffällt, für die Anzeige
export const problemsOf = (card) => { const r = consistency(card); return [...r.errors, ...r.findings]; };
