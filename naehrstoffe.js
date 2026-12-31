// Seite "Nährstoffe": grüne Lebensmittel als Quellen für Enzos Mängel
// Beispielmengen in g, nur um Lebensmittel realistisch zu vergleichen. Keine Fütterungsempfehlung.
const PORTION = { Fleisch: 100, Leber: 20, Fisch: 100, "Gemüse": 50, Obst: 30, "Hülsenfrüchte & Getreide": 20, Samen: 5, Milchprodukte: 50, "Öle": 5, "Kräuter": 2, Sonstiges: 5 };
const PORTION_EXTRA = { Butter: 5, "Käse aus Schafsmilch": 10, "Käse aus Ziegenmilch": 10 };
const HINWEIS = {
  "Leber (Rind)": "Nur kleine Mengen: sehr viel Vitamin A und Kupfer", "Käse aus Schafsmilch": "Sehr salzig, nur kleine Mengen", "Käse aus Ziegenmilch": "Salzig und fett, nur kleine Mengen",
  "Lupine": "Nur Süßlupine, gegart. Bitterlupinen sind giftig", "Ackerbohne": "Nur gegart", "Linse": "Nur gegart", "Buchweizen": "Gegart", "Hirse": "Gegart", "Teff": "Gegart",
  "Erdnuss": "Ungesalzen, ohne Schale, ohne Xylit", "Physalis": "Nur reife Beeren, ohne Hülle", "Hagebutte": "Ohne Kerne und Härchen", "Lachs": "Gegart und ohne Gräten", "Sardine": "Gegart, nicht in Öl oder Salzlake", "Makrele": "Gegart und ohne Gräten, nicht geräuchert", "Kabeljau": "Gegart und ohne Gräten", "Zander": "Gegart und ohne Gräten", "Seehecht": "Gegart und ohne Gräten", "Seezunge": "Gegart und ohne Gräten", "Kürbis": "Nur Speisekürbis",
  "Butter": "Sehr fett", "Melasse": "Besteht vor allem aus Zucker", "Kuhmilch": "Milchzucker kann Durchfall auslösen", "Schafsmilch": "Milchzucker kann Durchfall auslösen", "Rinderpansen": "Werte für geputzten Pansen. Grüner Pansen weicht ab",
  "Chicoree": "Enthält Inulin, das bei Enzo rot ist"
};
const NOTIZ = {
  "F Fluor": "Zu Fluor gibt es kaum Messwerte in Lebensmitteln, und die Mengen sind winzig. Bitte nicht gezielt ergänzen: Zu viel Fluor schadet Knochen und Zähnen.",
  "L-Carnitin": "Carnitin steht in keiner der drei Datenbanken. Die wenigen Werte stammen aus Fachliteratur und wurden über Zusammenfassungen übernommen. Rotes Fleisch liefert klar am meisten.",
  "Biotin (Vitamin B7)": "Biotin steht nur im deutschen Bundeslebensmittelschlüssel. Eine zweite Quelle für alle Werte fehlt.",
  "L-Isoleucin": "Aminosäuren stehen nur in der USDA-Datenbank.", "L-Tryptophan": "Aminosäuren stehen nur in der USDA-Datenbank.",
  "Se Selen": "Der Abstand zwischen genug und zu viel ist bei Selen klein. Nicht zusätzlich als Präparat geben. Werte schwanken stark je nach Herkunft.",
  "Na Natrium": "Nur ein leichter Mangel. Normales Futter enthält meist genug, stark Gesalzenes ist für Hunde ungeeignet.",
  "P Phosphor": "Fleisch und Fisch liefern viel Phosphor, aber kaum Calcium. Beides muss zueinander passen. Bei Nierenproblemen nicht erhöhen.",
  "Fe Eisen": "Eisen aus Fleisch wird deutlich besser aufgenommen als Eisen aus Pflanzen.",
  "Vitamin K": "Vitamin K ist fettlöslich. Einen Teil bilden Darmbakterien selbst."
};
const QUELLE = { U: "USDA", C: "Ciqual", B: "BLS", L: "Fachliteratur" };
const MAENGEL = EINTRAEGE.filter(e => e.naehr && e.farbe !== "grün").sort((a, b) => b.wert - a.wert || a.name.localeCompare(b.name));
const nName = n => n.replace(/^[A-Z][a-z]? (?=[A-Z])/, "").replace(/^(Biotin|Folsäure) .*/, "$1");
const portion = f => PORTION_EXTRA[f] || PORTION[NAEHRWERTE[f].gruppe];
function quellen(n, je100) {
  return Object.keys(NAEHRWERTE).filter(f => NAEHRWERTE[f].werte[n]?.[0] > 0).map(f => {
    const [m, min, max, q] = NAEHRWERTE[f].werte[n], p = portion(f);
    return { f, m, min, max, q, p, menge: je100 ? m : m * p / 100, uneinig: max > 2 * min };
  }).sort((a, b) => b.menge - a.menge);
}
// Lebensmittel, die bei möglichst vielen Mängeln zu den acht besten Quellen (je Beispielmenge) gehören
function vielseitig() {
  const z = {};
  for (const e of MAENGEL) if (e.name !== "F Fluor") for (const x of quellen(e.name).slice(0, 8)) (z[x.f] ??= []).push(e);
  return Object.entries(z).map(([f, es]) => ({ f, es, punkte: es.reduce((s, e) => s + (e.wert > 8 ? 2 : 1), 0) })).sort((a, b) => b.es.length - a.es.length || b.punkte - a.punkte);
}
const zahl = v => v.toLocaleString("de-DE", { maximumFractionDigits: v >= 100 ? 0 : v >= 10 ? 1 : v >= .1 ? 2 : 3 });
