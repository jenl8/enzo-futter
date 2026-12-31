export const MAX_BYTES = 6_000_000;
export const SCHEMA = {
  type: "object", additionalProperties: false, required: ["name", "vollstaendig", "hinweis", "eintraege"],
  properties: {
    name: { type: "string" }, vollstaendig: { type: "boolean" }, hinweis: { type: "string" },
    eintraege: {
      type: "array",
      items: {
        type: "object", additionalProperties: false, required: ["text", "ids", "anteil", "vermutet"],
        properties: { text: { type: "string" }, ids: { type: "array", items: { type: "integer" } }, anteil: { anyOf: [{ type: "number" }, { type: "null" }] }, vermutet: { type: "boolean" } },
      },
    },
  },
};
// Genau ein JPEG (base64) oder ein kurzer Text, sonst null
export function pruefeAnfrage(roh) {
  if (typeof roh !== "string" || roh.length > MAX_BYTES) return null;
  let d;
  try { d = JSON.parse(roh); } catch { return null; }
  if (typeof d?.bild === "string" && d.text === undefined) return d.bild.startsWith("/9j/") ? { bild: d.bild } : null;
  if (typeof d?.text === "string" && d.bild === undefined && d.text.trim()) return { text: d.text.slice(0, 8000) };
  return null;
}
