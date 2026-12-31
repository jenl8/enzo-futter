# Enzo Futter-Ampel

Mobile Web-App: Lebensmittel oder Zutatenliste eintippen oder fotografieren und die Ampel aus Enzos Testliste ablesen. Die Farbe kommt immer aus der Liste, nie von der KI.

## Aufbau
- `public/`: die App. `data.js` Testwerte, `matcher.js` Zuordnung und Urteil, `naehrwerte.js` und `naehrstoffe.js` Nährstoffseite, `auftrag.js` Anweisung an Claude, `app.js` Oberfläche
- `public/anteile.js`: liest Prozentangaben und gewichtet die Messwerte nach Anteil. Rot bleibt rot, unabhängig von der Menge
- `worker/`: Cloudflare Worker. Liefert die App aus und schickt Fotos an Claude, geschützt durch Zugangscode und Tageslimit
- `scripts/`: erzeugt Daten aus Excel, Befund und Nährwertdatenbanken (USDA SR28, Ciqual 2025, BLS 4.0 des Max Rubner-Instituts, CC BY 4.0)

Nach Änderungen an `data.js`, `matcher.js` oder `auftrag.js`: `npm run auftrag`. Tests: `npm test`.

## Einrichten
1. Auf https://platform.claude.com ein Konto mit Guthaben anlegen, ein monatliches Ausgabenlimit setzen und einen API-Schlüssel erstellen.
2. Auf https://dash.cloudflare.com unter Workers dieses Repository verbinden. Name `enzo-futter`, Deploy-Befehl `npx wrangler deploy`, Build-Befehl leer.
3. Beim Worker unter Settings > Variables & Secrets zwei Einträge vom Typ Secret anlegen:
   - `ANTHROPIC_API_KEY`: der Schlüssel
   - `ZUGANGSCODE`: frei wählbar, mindestens 12 Zeichen, nur Buchstaben und Ziffern
4. App unter der angezeigten `workers.dev`-Adresse öffnen.

Schlüssel und Code gehören nie in dieses öffentliche Repository.

**Teilen:** `https://ADRESSE/#zugang-CODE` trägt den Code beim Öffnen automatisch ein.

**Einstellen:** `MODELL` und `TAGESLIMIT` (Auswertungen pro Tag für alle zusammen) stehen in `wrangler.jsonc`.

Fotos und Texte zur Auswertung gehen an Anthropic. Der Worker speichert sie nicht.
