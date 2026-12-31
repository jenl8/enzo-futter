# Enzo Futter-Ampel
Mobile Web-App: Lebensmittel oder Zutatenliste eintippen oder fotografieren, Ampel aus der Testliste ablesen.

- `data.js`: Testwerte, erzeugt mit `python3 build_data.py Enzo_Allergie.xlsx befund.pdf` (Test Dez. 2026 vor älterem Test; Mikronährstoffe sind Mängel, keine Unverträglichkeiten)
- `matcher.js`: Synonyme, Wortzerlegung, Gesamturteil. `node test.js` prüft sie.
- `enzo-*.webp`: Comic-Enzo in vier Zuständen, je Urteil im Header
- `app.js`, `app.css`, `index.html`: Oberfläche. Fotoerkennung läuft nur als Claude-Artifact (Capability `sample` mit Bildern).
- `naehrwerte.js`: Nährwerte grüner Lebensmittel, erzeugt mit `build_naehrwerte.py` aus USDA SR28, Ciqual 2025 und BLS 4.0 (MRI, CC BY 4.0). `naehrstoffe.js`: Auswahl, Beispielmengen, Hinweise.
