// Karten für die Stimmigkeits- und Verratstests: gute Karten aus allen Mustern und bewusst falsche.
export const base = (o) => ({ area: "allgemein", cat: "Kollokation", reg: "n", ...o });

// Die Karte aus der Fehlermeldung: Subjuntivo-Auslöser mit Klammerzusatz in der Wendung, Lücke auf dem Verb
export const SIEMPRE_QUE = base({
  id: "f01", cat: "Subjuntivo-Auslöser", term: "siempre que (Bedingung)", de: "sofern, vorausgesetzt dass", trigger: "siempre que", mode: "subj",
  sentence: "Puedes usar mi coche siempre que lo ____ (devolver) con el depósito lleno.", answer: "devuelvas",
  wrong: ["devuelves", "devolver", "devolviste"], plain: "Puedes usar mi coche, pero tienes que dejarlo con el depósito lleno."
});

// Feste Wendung aus Auslöser und Verb: Die Wendung enthält den Auslöser und das Verb
export const QUE_YO = base({
  id: "f11", cat: "Subjuntivo-Auslöser", term: "que yo recuerde", de: "soweit ich mich erinnere", trigger: "que yo", mode: "subj",
  sentence: "Que yo ____ (recordar), nadie ha llamado todavía.", answer: "recuerde", wrong: ["recuerdo", "recordaré", "recordé"], plain: "Nadie ha llamado todavía, creo."
});

export const GOOD = [
  SIEMPRE_QUE,
  base({ id: "f02", term: "tomar una decisión", de: "eine Entscheidung treffen", sentence: "Tenemos que ____ una decisión antes del viernes.", answer: "tomar|adoptar", wrong: ["hacer", "poner", "dar"], plain: "Tenemos que decidir antes del viernes." }),
  base({ id: "f03", cat: "Verb + Präposition", term: "soñar con", de: "träumen von", sentence: "Desde niña sueña ____ ser médica.", answer: "con", wrong: ["de", "en", "por"], plain: "Desde niña quiere ser médica." }),
  base({ id: "f04", cat: "Verb + Präposition", term: "depender de", de: "abhängen von", sentence: "Todo depende ____ ti.", answer: "de", wrong: ["en", "con", "por"], plain: "Tú decides todo." }),
  base({ id: "f05", cat: "Sonstiges", term: "el ordenador", de: "der Computer", sentence: "Mi ____ no arranca desde ayer.", answer: "ordenador", wrong: ["orden", "computar", "ordenar"], plain: "Mi aparato no funciona desde ayer." }),
  base({ id: "f06", cat: "Subjuntivo-Auslöser", term: "para que", de: "damit", trigger: "para que", mode: "subj", sentence: "Te lo explico para que lo ____ (entender) bien.", answer: "entiendas", wrong: ["entiendes", "entender", "entendiste"], plain: "Te lo explico con calma." }),
  base({ id: "f07", term: "darse cuenta de", de: "bemerken", sentence: "Me di ____ de que era tarde.", answer: "cuenta", wrong: ["cuento", "cuentas", "cuenten"], plain: "Noté que era tarde." }),
  base({ id: "f08", cat: "Idiom", term: "estar en las nubes", de: "geistesabwesend sein", sentence: "Hoy estás ____ las nubes.", answer: "en", wrong: ["a", "de", "por"], plain: "Hoy no prestas atención." }),
  base({ id: "f09", cat: "Konnektor", term: "a pesar de que", de: "obwohl", sentence: "Salimos a pesar ____ que llovía.", answer: "de", wrong: ["en", "con", "por"], plain: "Salimos aunque llovía." }),
  QUE_YO,
  // Zusätze, Auslassungspunkte und Verschmelzungen (del, al) gehören nicht zum Vergleich
  base({ id: "f12", cat: "Verb + Präposition", term: "estar dispuesto a + infinitivo", de: "bereit sein, etw. zu tun", sentence: "¿Estarías dispuesto ____ viajar mañana?", answer: "a", wrong: ["para", "de", "en"], plain: "¿Quieres viajar mañana?" }),
  base({ id: "f13", cat: "Sonstiges", term: "Un buen ejemplo lo tenemos en …", de: "Ein gutes Beispiel dafür sind …", sentence: "Un buen ejemplo de ello ____ tenemos en la música.", answer: "lo", wrong: ["le", "la", "se"], plain: "La música lo demuestra." }),
  base({ id: "f14", cat: "Feste Wendung", term: "ser la comidilla de", de: "Stadtgespräch sein", sentence: "El escándalo es la ____ del barrio.", answer: "comidilla", wrong: ["comida", "comilona", "comedia"], plain: "Todos hablan del escándalo en el barrio." }),
  base({ id: "f10", term: "echar de menos", de: "vermissen", sentence: "Te voy a ____ de menos.", answer: "echar", wrong: ["tirar", "poner", "dar"], plain: "Voy a sentir tu ausencia." })
];

// Falsch: jeweils mit dem, was die Prüfung melden soll
export const BAD = {
  triggerFehltImSatz: base({ id: "b01", cat: "Subjuntivo-Auslöser", term: "siempre que", de: "sofern", trigger: "siempre que", mode: "subj", sentence: "Puedes usar mi coche si lo ____ (devolver) lleno.", answer: "devuelvas", wrong: ["devuelves", "devolver", "devolviste"] }),
  erklaerungVerraetLoesung: base({ id: "b02", term: "tomar una decisión", de: "eine Entscheidung treffen", prompt: "tomar una opción después de pensar", sentence: "Tenemos que ____ una decisión.", answer: "tomar", wrong: ["hacer", "poner", "dar"] }),
  wendungFehltImSatz: base({ id: "b03", term: "tomar una decisión", de: "eine Entscheidung treffen", sentence: "Hay que ____ pronto una cosa importante.", answer: "decidir", wrong: ["hacer", "poner", "dar"] }),
  luckeAusserhalbDerWendung: base({ id: "b04", term: "tomar una decisión", de: "eine Entscheidung treffen", sentence: "Es muy ____ tomar una decisión.", answer: "importante", wrong: ["difícil", "fácil", "raro"] }),
  auslöserNichtAlsWendung: base({ id: "b05", cat: "Subjuntivo-Auslöser", term: "devolver", de: "zurückgeben", trigger: "siempre que", mode: "subj", sentence: "Puedes usar mi coche siempre que lo ____ (devolver) lleno.", answer: "devuelvas", wrong: ["devuelves", "devolver", "devolviste"] }),
  luckeImAuslöser: base({ id: "b06", cat: "Subjuntivo-Auslöser", term: "siempre que", de: "sofern", trigger: "siempre que", mode: "subj", sentence: "Puedes usar mi coche ____ que lo devuelvas (devolver) lleno.", answer: "siempre", wrong: ["nunca", "tampoco", "quizá"] }),
  varianteOhneSatzpassung: base({ id: "b07", term: "coger el autobús", region: "es", de: "den Bus nehmen", sentence: "Suelo ____ el autobús de las ocho.", answer: "coger|tomar", wrong: ["llevar", "poner", "subir"], variants: [{ region: "mx", term: "tomar el camión", answer: "tomar", example: "Tomo el camión." }] })
};
