// Mengenanteile: Prozentangaben lesen und die Messwerte des Befunds (0 bis 10) damit gewichten.
const PROZENT = /(\d+(?:[.,]\d+)?)\s*%/g;
const prozente = s => [...s.matchAll(PROZENT)].map(m => parseFloat(m[1].replace(",", ".")));
function teile(s) { // an Komma, Semikolon und Zeilenende trennen, aber nicht innerhalb von Klammern
  const out = []; let tiefe = 0, t = "";
  for (let i = 0; i < s.length; i++) {
    const z = s[i];
    if ("([{".includes(z)) tiefe++; else if (")]}".includes(z)) tiefe = Math.max(0, tiefe - 1);
    if (tiefe === 0 && /[,;\n•·|]/.test(z) && !(z === "," && /\d/.test(s[i - 1] || "") && /\d/.test(s[i + 1] || ""))) { out.push(t); t = ""; } else t += z;
  }
  return [...out, t].filter(x => x.trim());
}
// "Huhn (aus Herzen)": Für manche Innereien gibt es eigene Einträge, teils mit anderer Farbe als das Tier
const ORGANE = [["Huhn", /herz/i, "Herz (Huhn)"], ["Huhn", /leber/i, "Leber (Huhn)"], ["Rind", /herz/i, "Herz (Rind)"], ["Rind", /leber/i, "Leber (Rind)"], ["Schwein", /leber/i, "Leber (Schwein)"], ["Rind", /pansen/i, "Rinderpansen"]];
const mitOrganen = (ids, text) => [...new Set([...ids, ...ORGANE.filter(([t, r]) => ids.includes(nachName.get(t)) && r.test(text)).map(o => nachName.get(o[2]))])];
// Wie analysiere(), aber mit "anteil" in Prozent des Produkts, wo er angegeben ist
function zutaten(text) {
  if (!/\d\s*%/.test(text)) return analysiere(text);
  const out = []; let spur = false;
  const dazu = (stueck, anteil) => {
    if (/\bspuren\b/i.test(stueck)) spur = true;
    const neu = analysiere(stueck);
    if (!neu.length) return;
    // Eine Position mit einem Anteil bleibt ein Eintrag: Die Menge gilt für alles zusammen
    const ids = mitOrganen(neu.flatMap(i => i.ids), stueck), mit = neu.filter(i => i.ids.length);
    if (anteil != null && ids.length) {
      out.push({ text: mit.length === 1 ? mit[0].text : mit.map(i => i.text).join(", "), ids, anteil, spur });
      out.push(...neu.filter(i => i.unbekannt).map(i => ({ ...i, spur: spur || i.spur })));
    } else out.push(...neu.map((i, n) => ({ ...i, spur: spur || i.spur, ...(anteil != null && n === 0 ? { anteil } : {}) })));
  };
  const lies = (stuecke, faktor) => {
    for (const s of stuecke) {
      const m = s.match(/^([^(\[{]*)[(\[{](.*)[)\]}]([^)\]}]*)$/s), innen = m ? prozente(m[2]) : [], aussen = m ? prozente(m[1] + " " + m[3]) : prozente(s);
      if (innen.length > 1) { // "Fleisch 60 % (Huhn 40 %, Rind 20 %)"
        const summe = innen.reduce((a, b) => a + b, 0), relativ = aussen.length && summe > aussen[0] + .5;
        const kopf = analysiere(m[1]).filter(i => i.ids.length);
        out.push(...kopf);
        lies(teile(m[2]), relativ ? faktor * aussen[0] / 100 : faktor);
      } else {
        const p = aussen[0] ?? innen[0];
        dazu(s, p == null || p > 100 ? null : p * faktor);
      }
    }
  };
  lies(teile(text.replace(/([a-zäöüß])[-‐]\s*\n\s*([a-zäöüß])/g, "$1$2")), 1);
  const je = new Map();
  for (const i of out) {
    const k = i.ids.length ? i.ids.join() : "?" + kurz(i.text), da = je.get(k);
    if (!da) je.set(k, { ...i }); else if (i.anteil != null) da.anteil = (da.anteil || 0) + i.anteil;
  }
  return [...je.values()];
}
const stufe = w => ["Keine Reaktion", "Leichte Reaktion", "Mittlere Reaktion", "Starke Reaktion"][w < 2.5 ? 0 : w < 5.5 ? 1 : w < 8.5 ? 2 : 3];
// Mittelwert der Messwerte, gewichtet nach Anteil. Nur Zutaten mit Anteil UND Messwert zählen; nichts wird geschätzt.
function gewichtet(items) {
  if (items.some(i => i.ids.some(id => EINTRAEGE[id].gift))) return null; // bei Gift zählt keine Menge
  const mit = [], ohne = [];
  let grenze = null;
  for (const i of items) {
    const e = i.ids.map(id => EINTRAEGE[id]).filter(x => !x.naehr);
    if (i.ids.length && !e.length) continue; // Nährstoffe
    const s = e.filter(x => x.wert != null).sort((a, b) => b.wert - a.wert)[0]; // gemeinsame Position: der stärkste Wert zählt
    if (i.anteil > 0 && s) mit.push({ e: s, i, anteil: i.anteil, last: i.anteil * s.wert });
    else if (!i.grund) ohne.push({ e: e[0], i, hoechstens: i.anteil == null && !i.spur ? grenze : null });
    if (i.anteil > 0) grenze = i.anteil;
  }
  const summe = mit.reduce((a, x) => a + x.anteil, 0), last = mit.reduce((a, x) => a + x.last, 0);
  if (!summe || summe > 101) return null; // über 100 %: Angaben passen nicht zusammen
  for (const x of mit) x.beitrag = last ? x.last / last * 100 : 0;
  mit.sort((a, b) => b.last - a.last || b.anteil - a.anteil);
  return { wert: last / summe, summe: Math.min(100, summe), mit, ohne };
}
