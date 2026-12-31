"""Erzeugt data.js: python3 scripts/build_data.py Enzo_Allergie.xlsx befund.pdf  (braucht pdftotext)
Der PDF-Befund (Test 14.12.2026) liefert die Messwerte 0-10 und ist maßgeblich, die Excel den älteren Test."""
import json, re, subprocess, sys, openpyxl
FIX = {"Quiona": "Quinoa", "Kängeru": "Känguru", "Mehlkäfer / Mehlwurf": "Mehlkäfer / Mehlwurm",
       "Creme fraiche": "Crème fraîche", "Rote Beete": "Rote Bete"}
PDFNAME = {"Kalb": "Rind/Kalb", "Rind": "Rind/Kalb", "Lamm": "Schaf/Lamm", "Mehlkäfer / Mehlwurm": "Mehlkäfer/ Mehlwurm (tenebrio molitor)",
           "Chicoree": "Chicorée", "Grüne Bohne": "Grüne Bohnen", "Bulgur": "Bulgur (Weizen)", "Pfeffer": "Pfeffer (schwarz)", "Piment": "Piment/Nelkenpfeffer",
           "Schafsgarbenkraut": "Schafgarbenkraut", "Frischkäse": "Hüttenkäse/Frischkäse", "Käse aus Schafsmilch": "Käse aus Schafmilch"}
key = lambda s: re.sub(r"[^a-zäöüß0-9é]", "", s.lower())
farbe = lambda t: "grün" if t.startswith("Kein") else "rot" if t in ("Mangel", "Starke Reaktion") else "gelb"
pdf, prev = {}, ""
for l in subprocess.run(["pdftotext", "-layout", sys.argv[2], "-"], capture_output=True, text=True, check=True).stdout.splitlines():
    m = re.match(r"^\s*(.*?)\s*\b(\d{1,2}) \((.*(?:Reaktion|Mangel))\)\s*$", l)
    if m: pdf[key(m[1])] = (int(m[2]), m[3])
rows = []
for kat, name, alt, neu in openpyxl.load_workbook(sys.argv[1]).active.iter_rows(min_row=4, max_col=4, values_only=True):
    if not name: continue
    alt, neu = [(v or "").strip().lower() for v in (alt, neu)]
    name = FIX.get(name.strip(), name.strip())
    p = pdf.get(key(PDFNAME.get(name, name)))
    if bool(p) != bool(neu): sys.exit(f"nur in einer Quelle: {name}")
    if p and farbe(p[1]) != neu: print("Excel weicht vom Befund ab:", name, neu, "->", p); neu = farbe(p[1])
    rows.append([kat.strip(), name, neu, alt, *(p or (None, ""))])
with open("public/data.js", "w") as f:
    f.write("// Erzeugt mit build_data.py. Spalten: Kategorie, Produkt, Test Dez. 2026, älterer Test, Messwert 0-10, Befundtext\nconst LISTE = [\n")
    f.write(",\n".join(json.dumps(r, ensure_ascii=False) for r in rows) + "\n];\n")
print(len(rows))
