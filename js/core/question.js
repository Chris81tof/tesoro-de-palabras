// Was die Frage zeigt: Jede Übung fragt nach genau einem Ziel, und dieses Ziel steht nie offen im Text.
//  - Lückentext, Auswahl, Fehlersuche, Texte fragen nach dem Lückenwort (bei Subjuntivo das Verb); die Wendung darf sichtbar sein.
//  - Bedeutung (Deutsch → Spanisch) und die Vorderseite der Karteikarten fragen nach der Wendung: Sie steht im Satz als Lücke,
//    das Lückenwort (bei Subjuntivo das Verb) steht eingesetzt da.
import { findSpan } from "./match.js";
import { viewOf } from "./variants.js";

// Satz mit eingesetzter Lösung; der Infinitiv in Klammern entfällt. gap: Stelle der Lösung im neuen Text.
export function filledSentence(card, answer) {
  const m = /____(\s*\([^)]*\))?/.exec(card.sentence || "");
  if (!m) return null;
  const text = card.sentence.slice(0, m.index) + answer + card.sentence.slice(m.index + m[0].length);
  return { text, gap: { start: m.index, end: m.index + answer.length } };
}

// Der Satz, in dem die ganze Wendung durch eine Lücke ersetzt ist. null, wenn die Wendung im Satz nicht sicher gefunden wird:
// dann zeigt die Übung keinen Satz (lieber keiner als einer, der die Antwort verrät).
//  kind „inside“: das Lückenwort gehört zur Wendung (tomar una decisión); „outside“: es steht außerhalb (Subjuntivo: Auslöser + Verb).
export function termMasked(card, prefs) {
  if (!card.sentence) return null;
  const shown = viewOf(card, prefs).shown;
  const f = filledSentence(card, shown.answers[0]);
  if (!f) return null;
  const span = findSpan(f.text, { id: card.id, term: shown.term, alt: card.alt, variants: card.variants, trigger: card.trigger });
  if (!span) return null;
  return {
    before: f.text.slice(0, span.start), term: f.text.slice(span.start, span.end), after: f.text.slice(span.end),
    text: f.text, span, gap: f.gap, kind: f.gap.start >= span.start && f.gap.start < span.end ? "inside" : "outside"
  };
}
