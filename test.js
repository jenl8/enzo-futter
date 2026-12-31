// node test.js
const fs = require("fs"), vm = require("vm");
const c = vm.createContext({}); vm.runInContext(fs.readFileSync(__dirname + "/public/data.js") + "\n" + fs.readFileSync(__dirname + "/public/matcher.js") + fs.readFileSync(__dirname + "/public/naehrwerte.js") + "\n" + fs.readFileSync(__dirname + "/public/naehrstoffe.js") + fs.readFileSync(__dirname + "/public/anteile.js") + ";this.Z=zutaten;this.G=gewichtet;this.NW=NAEHRWERTE;this.MA=MAENGEL;this.QU=quellen;this.VI=vielseitig;this.HI=HINWEIS;this.EH=EINHEIT;this.A=analysiere;this.U=urteil;this.E=EINTRAEGE;this.V=vorschlaege;this.ALIAS=ALIAS;this.N=nachName;this.WORT=WORT;this.VW=VERWANDT;this.SA=SAMMEL", c);
const show = s => c.A(s).map(i => i.ids.length ? i.ids.map(x => c.E[x].name).join("&") : (i.vage ? "~" : "?") + i.text).join("|");
let bad = 0;
const T = (s, u, w) => { const g = show(s), v = c.U(c.A(s)); if (v !== u || (w !== undefined && g !== w)) { bad++; console.log("FEHLER", JSON.stringify(s), "->", v, g, "erwartet", u, w ?? ""); } };
T("Banane", "grün", "Banane"); T("Darf Enzo Bananen essen?", "grün", "Banane"); T("Birne", "rot"); T("Apfel, Birne", "rot", "Apfel|Birne");
T("Hühnerfleisch", "gelb", "Huhn"); T("Lammfleischmehl 20%", "rot", "Lamm"); T("Rinderleber", "grün", "Leber (Rind)"); T("Hühnerherzen", "rot", "Herz (Huhn)");
T("Hühnerei", "rot", "Eigelb&Eiweiß"); T("Erbseneiweiß", "grün", "Erbse"); T("Hühnereiweiß", "rot", "Eiweiß"); T("Mangold", "gelb", "Mangold"); T("Mango", "rot", "Mango");
T("Haselnuss", "unbekannt"); T("Reismehl", "gelb", "Reismehl"); T("Reis", "rot", "Reis"); T("Vollkornreis", "rot", "Reis"); T("Reisprotein", "rot", "Reis");
T("Weizen", "gelb"); T("Weizengluten", "grün"); T("E 300", "gelb", "E300 Ascorbinsäure"); T("E150d", "rot", "E150 Karamell"); T("E471", "unbekannt"); T("Vitamin B 12", "naehr", "Vitamin B12");
T("Vitamin D3", "naehr", "Vitamin D"); T("Vitamin E", "naehr", "Vitamin E"); T("Omega-3", "naehr", "Omega 3"); T("L-Carnitin", "naehr"); T("Rind, Vitamin E, Biotin", "grün"); T("Vitamin E, Zucker", "unbekannt"); T("E282", "grün"); T("E306", "grün"); T("Lysin", "naehr");
T("Schokolade", "gift"); T("Zwiebelpulver", "gift"); T("Muskatnuss", "gift"); T("Weintrauben", "gift"); T("Getreide", "unbekannt", "~Getreide"); T("Rind, Zucker", "offen"); T("Huhn, Zucker", "gelboffen");
T("Rindfleisch (getreidefrei, ohne Weizen)", "grün", "Rind"); T("Sonnen-\nblumenöl", "rot", "Sonnenblumenöl"); T("Eisen(II)sulfat, Zinkoxid", "naehr"); T("Möhren", "rot", "Karotte"); T("Karottentrester", "rot", "Karotte");
T("Kartoffelstärke", "gelb", "Kartoffelstärke"); T("Süßkartoffel", "rot", "Süßkartoffel"); T("Paprika", "grün", "Paprika"); T("Rote Beete", "grün", "Rote Bete"); T("Calciumcarbonat", "grün", "E170 Calciumcarbonat");
T("Natriumchlorid", "naehr", "Na Natrium&Cl Chlorid"); T("Pansen", "grün"); T("Ei", "rot"); T("Reh", "grün"); T("Drehen", "unbekannt"); T("Welche", "unbekannt"); T("Apfelessig", "unbekannt"); T("", "leer"); T("Leber", "unbekannt", "~Leber"); T("Geflügelfett", "unbekannt", "~Geflügelfett"); T("Leber (Schwein)", "rot", "Leber (Schwein)"); T("Hirsch und Lachs", "gelb", "Hirsch|Lachs");
T("Huhn 1,5 %, Karotte 2,3%", "rot", "Huhn|Karotte"); T("Flohsamenschalen", "grün"); T("Crème fraîche", "grün"); T("Kuhmilch", "grün"); T("Käse", "rot"); T("Schweinefleisch","rot","Schwein"); T("Fleisch und tierische Nebenerzeugnisse","unbekannt");
// Jeder Eintrag muss sich selbst finden
for (const e of c.E) { const n = e.name; const r = c.A(/^(Herz|Leber)/.test(n) ? n : n.replace(/\(.*?\)/g, "").replace(/ \/ .*|\/.*|,.*/, "")); if (!r.some(i => i.ids.includes(e.id))) { bad++; console.log("nicht gefunden:", n, show(n)); } }
for (const k in c.ALIAS) if (!c.N.has(k)) console.log("Alias ohne Eintrag:", k);
for (const k of [...c.VW.flat(), ...Object.values(c.SA).flat()]) if (!c.N.has(k)) { bad++; console.log("Name fehlt:", k); }
for (const [a, ids] of c.WORT) if (ids.includes(undefined)) { bad++; console.log("Alias kaputt", a); }
console.log(["Bananne", "Brokoli", "Bana", "Apfelessig", "Rindersalami", "Zucker", "Haselnuss"].map(x => x + ": " + c.V(x).map(e => e.name)).join("\n"));
console.log(show("Zusammensetzung: Lachs (26% getrocknet), Kartoffeln, Erbsen, Geflügelfett, Rübentrockenschnitzel, Bierhefe, Mineralstoffe, Kaliumchlorid, Yucca schidigera Extrakt (0,02%). Zusatzstoffe: Vitamin A (3a672a) 12.000 IE, Vitamin D3, Kupfer(II)-sulfat, Pentahydrat, L-Carnitin 50mg, mit Tocopherolen konserviert. Kann Spuren von Soja enthalten"));
for (const f in c.NW) { const e = c.E[c.N.get(f)]; if (!e || e.neu !== "grün" || e.gift || e.naehr) { bad++; console.log("nicht grün:", f); } }
for (const f in c.HI) if (!c.NW[f]) { bad++; console.log("Hinweis ohne Lebensmittel:", f); }
for (const m of c.MA) if (!c.EH[m.name] || !c.QU(m.name).length) { bad++; console.log("Mangel ohne Quellen:", m.name); }
console.log(c.MA.length + " Mängel;", c.VI().slice(0, 9).map(x => x.f + " " + x.es.length).join(", "));
const GT = (s, soll) => { const z = c.Z(s), g = c.G(z), ist = g && g.mit.map(x => x.e.name + " " + +x.anteil.toFixed(2)).join("|") + " =" + g.wert.toFixed(2); if (ist !== soll) { bad++; console.log("GEWICHT", s, "->", ist, "erwartet", soll); } };
GT("Huhn 50%, Lachs 50%", "Huhn 50|Lachs 50 =4.00"); GT("50 % Lachs, Karotte (0,5 %)", "Lachs 50|Karotte 0.5 =1.09"); GT("Lachs, Huhn", null); GT("Lachs 90%, Schokolade 1%", null);
GT("Fleisch 60 % (Lachs 40 %, Karotte 20 %), Reis 10%", "Karotte 20|Reis 10|Lachs 40 =4.71"); GT("Fleisch 60 % (Lachs 50 %, Karotte 50 %)", "Karotte 30|Lachs 30 =5.50"); GT("Lachs 80%, Karotte 70%", null); GT("Rohprotein 10 %, Feuchte 78 %", null);
GT("Huhn (aus Herzen) 14 %", "Herz (Huhn) 14 =10.00");
const DOSE = "Ente (aus Fleisch, Herzen) 39 %, Forelle 15 %, Huhn (aus Mägen, Lebern) 14 %, Kartoffeln 3 %, Kohlrabi 2 %, Mineralstoffe 0,9 %, Lachsöl 0,5 %";
{ const z = c.Z(DOSE), g = c.G(z); console.log("Dose:", c.U(z), g.wert.toFixed(2), g.summe, g.mit.map(x => x.e.name + " " + x.anteil + "%×" + x.e.wert + "=" + x.beitrag.toFixed(0) + "%").join(", "), "| offen:", g.ohne.map(x => x.i.text + " " + x.i.anteil).join(", ")); }
console.log(bad ? bad + " Fehler" : "alles ok"); process.exitCode = bad ? 1 : 0;
