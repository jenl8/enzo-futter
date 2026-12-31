"""Erzeugt naehrwerte.js aus drei Nährwertdatenbanken.
python3 scripts/build_naehrwerte.py <sr_legacy/data> <ciqual_2025_complete.json> <waistline_bls_de.json>
USDA SR28 (NUT_DATA.txt), Ciqual 2025 (Anses), BLS 4.0 (Max Rubner-Institut)."""
import json, re, statistics as st, sys
# Name in der Testliste: (Gruppe, Zustand, USDA, Ciqual, BLS)
Z = {
 "Rind": ("Fleisch","roh, mager",["23557"],["6250"],["U202000"]), "Kalb": ("Fleisch","roh, mager",["17090"],["6521"],["U402000"]),
 "Leber (Rind)": ("Leber","roh",["13325"],["40104"],["V531100"]), "Rinderpansen": ("Fleisch","roh, geputzt",["13341"],["40502"],["V551100"]),
 "Pute": ("Fleisch","roh, ohne Haut",["05167"],["36301"],["V481000"]), "Gans": ("Fleisch","roh, ohne Haut",["05148"],["36500"],["V471100"]),
 "Reh": ("Fleisch","roh",["17164"],["14005"],["V221100"]), "Taube": ("Fleisch","roh",["05161"],["36600"],["V494100"]),
 "Lachs": ("Fisch","roh, Zucht",["15236"],["26036"],["T410100"]), "Kabeljau": ("Fisch","roh",["15015"],["26043"],["T204100"]), "Makrele": ("Fisch","roh",["15046"],["26051"],["T107100"]),
 "Sardine": ("Fisch","roh",[],["26065"],["T105100"]), "Seehecht": ("Fisch","roh",[],["26044"],["T209100"]), "Seezunge": ("Fisch","roh",[],[],["T309100"]),
 "Zander": ("Fisch","roh",["15064"],["27024"],["T603100"]), "Garnele": ("Fisch","roh",["15270"],["10021"],["T753100"]),
 "Chicoree": ("Gemüse","roh",["11151"],["20026"],["G101100"]), "Erbse": ("Gemüse","grün, roh",["11304"],["20072"],["G760100"]), "Gurke": ("Gemüse","roh, mit Schale",["11205"],["20019"],["G520100"]),
 "Kürbis": ("Gemüse","roh",["11643"],["20139"],["G581000"]), "Mais": ("Gemüse","Zuckermais, roh",["11167"],[],[]), "Okra": ("Gemüse","roh",["11278"],["58100"],["G530100"]),
 "Pastinake": ("Gemüse","roh",["11298"],["20181"],["G640100"]), "Rote Bete": ("Gemüse","roh",["11080"],["20091"],["G613100"]), "Sellerie": ("Gemüse","Knolle, roh",["11141"],["20055"],[]),
 "Spargel": ("Gemüse","roh",["11011"],["20279"],["G450100"]), "Zucchini": ("Gemüse","roh",["11477"],["20020"],["G582100"]), "Ingwer": ("Kräuter","roh",["11216"],["11074"],["R211200"]),
 "Linse": ("Hülsenfrüchte & Getreide","trocken",["16069"],["20359"],["H725100"]), "Ackerbohne": ("Hülsenfrüchte & Getreide","trocken",["16052"],["20518"],["H750100"]), "Lupine": ("Hülsenfrüchte & Getreide","trocken, nur Süßlupine",["16076"],["20534"],[]),
 "Buchweizen": ("Hülsenfrüchte & Getreide","trocken",["20008"],["9380"],["C322000"]), "Hirse": ("Hülsenfrüchte & Getreide","trocken",["20031"],["9330"],["C332000"]), "Teff": ("Hülsenfrüchte & Getreide","trocken",["20142"],[],[]),
 "Chiasamen": ("Samen","trocken",["12006"],["15047"],[]), "Kürbiskerne": ("Samen","ungesalzen",["12014"],[],["H310100"]), "Sonnenblumenkerne": ("Samen","ungesalzen",["12036"],[],["H430100"]), "Erdnuss": ("Samen","ungesalzen",["16087"],["15001"],[]),
 "Frischkäse": ("Milchprodukte","körnig",["01012"],[],["M711300"]), "Joghurt": ("Milchprodukte","natur, Vollmilch",["01116"],["19593"],["M141300"]), "Kefir": ("Milchprodukte","natur",["01289"],[],["M130300"]), "Kuhmilch": ("Milchprodukte","Vollmilch",["01211"],["19024"],[]),
 "Quark": ("Milchprodukte","mager",[],[],["M713100"]), "Schafsmilch": ("Milchprodukte","",["01109"],[],["M011000"]), "Käse aus Schafsmilch": ("Milchprodukte","Feta",["01019"],["12061"],["M6A6800"]), "Käse aus Ziegenmilch": ("Milchprodukte","Weichkäse",["01159"],[],[]), "Molke": ("Milchprodukte","süß, flüssig",["01114"],[],[]), "Butter": ("Milchprodukte","ungesalzen",["01145"],["16400"],[]),
 "Apfel": ("Obst","roh, mit Schale",["09003"],["13039"],["F110100"]), "Banane": ("Obst","roh",["09040"],["13005"],["F503100"]), "Brombeere": ("Obst","roh",["09042"],["13029"],["F303100"]), "Feige": ("Obst","roh",["09089"],["13012"],["F505100"]), "Granatapfel": ("Obst","Kerne, roh",["09286"],["13018"],["F506100"]),
 "Himbeere": ("Obst","roh",["09302"],["13015"],["F302100"]), "Honigmelone": ("Obst","roh",["09184"],["13742"],["F533100"]), "Lychee": ("Obst","roh, geschält",["09164"],[],["F515100"]), "Physalis": ("Obst","roh",["09138"],[],["F552100"]), "Wassermelone": ("Obst","roh",["09326"],["13036"],["F535100"]), "Hagebutte": ("Obst","roh",["35203"],[],["F402100"]),
 "Olivenöl": ("Öle","",["04053"],["17270"],["Q120000"]), "Rapsöl": ("Öle","",["04582"],["17130"],["Q180000"]), "Leinöl": ("Öle","",["42231"],["17180"],["Q160000"]), "Lachsöl": ("Öle","",["04593"],["17645"],[]), "Hanföl": ("Öle","",[],["17850"],["Q170000"]), "Kürbiskernöl": ("Öle","",[],[],["Q250000"]),
 "Basilikum": ("Kräuter","frisch",["02044"],["11033"],["G061000"]), 
 "Johannisbrot": ("Sonstiges","Carobmehl",["16055"],[],[]),
 "Melasse": ("Sonstiges","",["19304"],["31067"],["S152000"]),
}
# Nährstoff in der Testliste: (Einheit, USDA-Nr., Ciqual-Feld, BLS-Feld, BLS-Faktor)
N = {
 "Biotin (Vitamin B7)": ("µg",None,None,"biotin",1), "Folsäure (Vitamin B9)": ("µg","417","Vitamine B9 ou Folates totaux (µg/100 g)","vitamin-b9",1),
 "Vitamin B5": ("mg","410","Vitamine B5 ou Acide pantothénique (mg/100 g)","pantothenic-acid",1), "Vitamin E": ("mg","323","Vitamine E (mg/100 g)","vitamin-e",1), "Vitamin K": ("µg","430","Vitamine K1 (µg/100 g)","vitamin-k",1),
 "Fe Eisen": ("mg","303","Fer (mg/100 g)","iron",1), "F Fluor": ("µg","313",None,None,1), "Mg Magnesium": ("mg","304","Magnésium (mg/100 g)","magnesium",1), "Mn Mangan": ("mg","315","Manganèse (mg/100 g)","manganese",.01), "P Phosphor": ("mg","305","Phosphore (mg/100 g)","phosphorus",1),
 "L-Isoleucin": ("mg","503",None,None,1), "Vitamin B2": ("mg","405","Vitamine B2 ou Riboflavine (mg/100 g)","vitamin-b2",1), "Se Selen": ("µg","317","Sélénium (µg/100 g)",None,1), "Na Natrium": ("mg","307","Sodium (mg/100 g)",None,1), "L-Tryptophan": ("mg","501",None,None,1),
}
def lade():
    sr = {}
    for l in open(sys.argv[1] + "/NUT_DATA.txt", encoding="latin1"):
        p = l.split("^"); sr.setdefault(p[0].strip("~"), {})[p[1].strip("~")] = float(p[2])
    cq = {}
    for x in json.load(open(sys.argv[2])):
        cq[x["alim_code"]] = x["composition"]
    bls = {x["uniqueId"]: x for x in json.load(open(sys.argv[3]))["foodList"]}
    return sr, cq, bls
def cqwert(k, feld):
    v = k.get(feld, {}).get("valeur", "-").replace(",", ".").replace(" ", "")
    if v in ("-", ""): return None
    if v == "traces": return 0.0
    return None if v.startswith("<") else float(v)   # "< x" = unter Nachweisgrenze, kein Messwert

# Ergänzende Literaturwerte (Mittel, Minimum, Maximum) je 100 g; über Zusammenfassungen zitiert, nicht aus den Originaltabellen
CARNITIN = {"Kalb": (132.8,132.8,132.8), "Rind": (76.3,65.0,87.5), "Lachs": (5.9,5.8,6.0), "Kabeljau": (1.9,1.8,2.0), "Kuhmilch": (2.9,2.3,3.5)}
rund = lambda v: float(f"{v:.3g}")
def main():
    sr, cq, bls = lade(); out = {}
    for n, (einheit, u, c, l, f) in N.items():
        for food, (g, z, us, cs, ls) in Z.items():
            w = {}
            if u and us and u in sr[us[0]]: w["U"] = sr[us[0]][u] * (1000 if u in ("501", "503") else 1)
            if c and cs and (v := cqwert(cq[cs[0]], c)) is not None: w["C"] = v
            if l and ls and (v := bls[ls[0]]["nutrition"].get(l)) is not None: w["B"] = v * f
            if w: out.setdefault(food, {})[n] = [rund(st.median(w.values())), rund(min(w.values())), rund(max(w.values())), "".join(w)]
    for food, (m, a, b) in CARNITIN.items(): out[food]["L-Carnitin"] = [m, a, b, "L"]
    einheiten = {n: v[0] for n, v in N.items()} | {"L-Carnitin": "mg"}
    with open("public/naehrwerte.js", "w") as fh:
        fh.write("// Erzeugt mit build_naehrwerte.py. Je 100 g: [Median der Quellen, kleinster, größter Wert, Quellen]\n// Quellen: U=USDA SR28, C=Ciqual 2025, B=BLS 4.0, L=Fachliteratur\n")
        fh.write("const EINHEIT = " + json.dumps(einheiten, ensure_ascii=False) + ";\nconst NAEHRWERTE = {\n")
        fh.write(",\n".join(json.dumps(k, ensure_ascii=False) + ": " + json.dumps({"gruppe": Z[k][0], "zustand": Z[k][1], "werte": v}, ensure_ascii=False) for k, v in out.items()) + "\n};\n")
    return out
if __name__ == "__main__": print(len(main()), "Lebensmittel")
