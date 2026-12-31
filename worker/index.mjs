// Liefert die App aus und reicht Fotos geschützt an Claude weiter. Der API-Schlüssel verlässt den Server nie.
import { DurableObject } from "cloudflare:workers";
import Anthropic from "@anthropic-ai/sdk";
import AUFTRAG from "./auftrag.json";
import { pruefeAnfrage, SCHEMA, MAX_BYTES } from "./pruefen.mjs";

const FEHLVERSUCHE = 10; // falsche Codes je Anschluss und Tag

// Zählt pro Tag (UTC). Ein einziges Objekt, dadurch sind die Zähler auch bei gleichzeitigen Anfragen genau.
export class Zaehler extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS z (tag TEXT, k TEXT, n INTEGER, PRIMARY KEY (tag, k))");
  }
  #n(tag, k) { return this.ctx.storage.sql.exec("SELECT n FROM z WHERE tag = ? AND k = ?", tag, k).toArray()[0]?.n ?? 0; }
  stand(tag, k) { return this.#n(tag, k); }
  // Erhöht nur, wenn das Limit noch nicht erreicht ist
  nimm(tag, k, limit) {
    this.ctx.storage.sql.exec("DELETE FROM z WHERE tag <> ?", tag);
    if (this.#n(tag, k) >= limit) return false;
    this.ctx.storage.sql.exec("INSERT INTO z VALUES (?, ?, 1) ON CONFLICT (tag, k) DO UPDATE SET n = n + 1", tag, k);
    return true;
  }
}

const antwort = (body, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });
const fehler = (code, status) => antwort({ code }, status);
const hash = s => crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
const eingerichtet = env => !!(env.ANTHROPIC_API_KEY && env.ZUGANGSCODE);

async function auswerten(req, env) {
  if (req.method !== "POST") return fehler("methode", 405);
  if (!eingerichtet(env)) return fehler("nicht_eingerichtet", 503);
  const tag = new Date().toISOString().slice(0, 10);
  const zaehler = env.ZAEHLER.get(env.ZAEHLER.idFromName("alle"));
  const wer = "ip:" + hex(await hash(tag + (req.headers.get("cf-connecting-ip") || "")));

  if (await zaehler.stand(tag, wer) >= FEHLVERSUCHE) return fehler("gesperrt", 429);
  const [a, b] = await Promise.all([hash(req.headers.get("x-zugang") || ""), hash(encodeURIComponent(env.ZUGANGSCODE.trim()))]);
  if (!crypto.subtle.timingSafeEqual(a, b)) { await zaehler.nimm(tag, wer, FEHLVERSUCHE); return fehler("zugang", 401); }

  if (Number(req.headers.get("content-length") || 0) > MAX_BYTES) return fehler("image_rejected", 413);
  const roh = await req.text();
  const eingabe = pruefeAnfrage(roh);
  if (!eingabe) return fehler("image_rejected", 400);

  const limit = Number.parseInt(env.TAGESLIMIT, 10);
  if (!(await zaehler.nimm(tag, "claude", limit >= 0 ? limit : 30))) return fehler("tageslimit", 429);

  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, baseURL: env.ANTHROPIC_BASE_URL || undefined, maxRetries: 1, timeout: 90_000 });
  const inhalt = eingabe.bild
    ? [{ type: "image", source: { type: "base64", media_type: "image/jpeg", data: eingabe.bild } }, { type: "text", text: "Werte dieses Foto aus." }]
    : [{ type: "text", text: "Text:\n" + eingabe.text }];
  try {
    const r = await client.beta.messages.create({
      model: env.MODELL,
      max_tokens: 16000,
      system: [{ type: "text", text: eingabe.bild ? AUFTRAG.foto : AUFTRAG.text, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: inhalt }],
      output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA } },
      // Lehnt das Modell ab, springt automatisch ein anderes ein (Haiku kennt das nicht)
      ...(env.MODELL.includes("haiku") ? {} : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" }),
    }, { signal: req.signal });
    if (r.stop_reason !== "end_turn") { console.error("Abbruchgrund", r.stop_reason); return fehler("upstream_error", 502); }
    return antwort(JSON.parse(r.content.filter(x => x.type === "text").map(x => x.text).join("")));
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return fehler("rate_limited", 429);
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) { console.error("API-Schlüssel abgelehnt", e.status); return fehler("schluessel", 502); }
    if (e instanceof Anthropic.APIError) { console.error("Claude-Fehler", e.status, e.message); return fehler("upstream_error", 502); }
    console.error("Unerwartet", e?.name, e?.message);
    return fehler("upstream_error", 502);
  }
}

export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url);
    if (pathname === "/api/status") return antwort({ foto: eingerichtet(env) });
    if (pathname === "/api/auswerten") return auswerten(req, env);
    if (pathname.startsWith("/api/")) return fehler("unbekannt", 404);
    return env.ASSETS.fetch(req);
  },
};
