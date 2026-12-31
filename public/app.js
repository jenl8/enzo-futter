{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const WAS = { rot: "Nicht geben", gelb: "Selten", "grün": "Immer ok" };
const ENZO = { rot: "unwohl", gift: "vergiftet", gelb: "verstimmt", gelboffen: "verstimmt", offen: "verstimmt", unbekannt: "verstimmt" }; // sonst glücklich
let foto = null;      // {items, name, hinweis} aus der Claude-Auswertung, sonst zählt der Text
let sample = null, bildOk = false, ctl = null, filter = "alle", tab = "pruefen", naehr = MAENGEL[0].name, je100 = false, alleQ = false, bildUrl = null;

let verlauf = [];
try { verlauf = JSON.parse(localStorage.getItem("enzo-verlauf")) || []; } catch {}
function merke(t) {
  t = t.trim(); if (t.length < 3) return;
  verlauf = [t, ...verlauf.filter(v => v !== t)].slice(0, 6);
  try { localStorage.setItem("enzo-verlauf", JSON.stringify(verlauf)); } catch {}
}

const marke = (f, t) => `<span class="m ${f}">${t}</span>`;
function eintragZeile(e, i) {
  const info = [];
  if (e.naehr) {
    const mangel = e.farbe !== "grün";
    info.push(`${e.befund} (${e.wert} von 10)`);
    if (mangel) info.push("Keine Unverträglichkeit. Als Zutat willkommen, extra ergänzen nur nach Rücksprache mit dem Tierarzt");
    if (i?.text && kurz(i.text) !== kurz(e.name)) info.push("Erkannt aus: " + i.text);
    return `<li class="i">${marke(mangel ? "mangel" : "kein", mangel ? "Mangel" : "Nährstoff")}<div><b>${esc(e.name)}</b>${info.map(t => `<small>${esc(t)}</small>`).join("")}${mangel ? `<div class="zeile"><button class="c" data-naehr="${esc(e.name)}">Grüne Quellen</button></div>` : ""}</div></li>`;
  }
  if (e.gift) info.push(e.extra ? "Für Hunde giftig (nicht aus der Testliste)" : `Für Hunde giftig, trotz Testwert ${e.farbe}`);
  else info.push(WAS[e.farbe] + (e.kat ? " · " + e.kat : ""));
  if (e.befund) info.push(`${e.befund} (${e.wert} von 10)`);
  if (e.nurAlt && !e.extra) info.push("Nur im älteren Test, 2026 nicht getestet");
  else if (e.alt && e.alt !== e.neu) info.push("Älterer Test: " + e.alt);
  if (i) {
    if (i.text && kurz(i.text) !== kurz(e.name)) info.push("Erkannt aus: " + i.text);
    if (i.anteil) info.push(`Anteil ${zahl(i.anteil)} %`);
    if (i.spur) info.push("Nur als mögliche Spur angegeben");
    if (i.vermutet) info.push("Vermutlich enthalten, nicht sicher erkennbar");
    const h = hinweis(e.id); if (h) info.push(`Verwandter Eintrag ${h.name}: ${h.farbe}`);
  }
  return `<li class="i">${marke(e.gift ? "rot" : e.farbe, e.gift ? "Giftig" : e.farbe[0].toUpperCase() + e.farbe.slice(1))}<div><b>${esc(e.name)}</b>${info.map(t => `<small>${esc(t)}</small>`).join("")}</div></li>`;
}
function offenZeile(i) {
  const v = i.vage || [], s = i.vage ? [] : vorschlaege(i.text);
  const grund = i.grund || (i.vage ? "Sammelbegriff. Es bleibt offen, was genau drin ist." : "Nicht in der Testliste gefunden.");
  return `<li class="i">${marke("", "Offen")}<div><b>${esc(i.text)}</b><small>${esc(grund)}</small>` +
    (v.length ? `<small>Möglich: ${v.map(id => esc(EINTRAEGE[id].name + " (" + EINTRAEGE[id].farbe + ")")).join(", ")}</small>` : "") +
    (s.length ? `<div class="zeile">${s.map(e => `<button class="c" data-alt="${esc(i.text)}" data-neu="${esc(e.name)}">${esc(e.name)}?</button>`).join("")}</div>` : "") + `</div></li>`;
}

function zeige() {
  const text = $("text").value, items = foto ? foto.items : zutaten(text), u = urteil(items);
  const je = new Map();
  for (const i of items) for (const id of i.ids) {
    const da = je.get(id);
    if (!da) je.set(id, { e: EINTRAEGE[id], i: { ...i } }); else if (i.anteil != null) da.i.anteil = (da.i.anteil || 0) + i.anteil;
  }
  const alle = [...je.values()], gw = gewichtet(items);
  const offen = items.filter(i => !i.ids.length), futter = alle.filter(x => !x.e.naehr), namen = f => futter.filter(x => f(x.e)).sort((a, b) => (b.i.anteil || 0) - (a.i.anteil || 0)).map(x => x.e.name + (x.i.anteil ? ` (${zahl(x.i.anteil)} %)` : "")).join(", ");
  const n = offen.length + (offen.length === 1 ? " Angabe" : " Angaben") + " ungeklärt";
  const mangel = alle.filter(x => x.e.naehr && x.e.farbe !== "grün").map(x => x.e.name).join(", ");
  const [t, g] = {
    leer: ["Verträgt Enzo das?", "Eintippen oder fotografieren."],
    gift: ["Giftig, nicht geben", namen(e => e.gift)],
    rot: ["Nicht geben", "Rot: " + namen(e => e.farbe === "rot")],
    gelb: ["Nur selten geben", "Gelb: " + namen(e => e.farbe === "gelb")],
    gelboffen: ["Höchstens selten", n + ". Gelb: " + namen(e => e.farbe === "gelb")],
    "grün": ["Darf Enzo haben", futter.length > 1 ? `Alle ${futter.length} getesteten Futterzutaten sind grün.` : namen(() => true) + " ist grün."],
    offen: ["Noch unklar", n + ", der Rest ist grün."],
    unbekannt: ["Nicht getestet", "Dazu gibt es keinen eindeutigen Testwert."],
    naehr: mangel ? ["Hier fehlt Enzo etwas", "Laut Befund Mangel, keine Unverträglichkeit: " + mangel] : ["Kein Mangel", "Nährstoff. Der Befund zeigt keinen Mangel."]
  }[u];
  $("feld").className = u; $("titel").textContent = t; $("grund").textContent = g.length > 150 ? g.slice(0, 147) + "…" : g;
  for (const b of $("enzo").children) b.hidden = b.dataset.z !== (ENZO[u] || "gluecklich");
  const rang = x => x.e.naehr ? (x.e.farbe === "grün" ? 6 : 5) : x.e.gift ? 0 : { rot: 1, gelb: 3, "grün": 4 }[x.e.farbe];
  zeigeGewicht(gw);
  const ord = (a, b) => rang(a) - rang(b) || (b.i.anteil || 0) - (a.i.anteil || 0);
  $("items").innerHTML = alle.filter(x => rang(x) < 2).sort(ord).map(x => eintragZeile(x.e, x.i)).join("") +
    offen.map(offenZeile).join("") + alle.filter(x => rang(x) > 2).sort(ord).map(x => eintragZeile(x.e, x.i)).join("");
  $("ki").hidden = !sample || !!foto || !offen.length || !!ctl;
  $("leeren").hidden = !text && !foto;
  $("tipp").hidden = !!text;
  $("zuletzt").innerHTML = u === "leer" && verlauf.length ? `<h2>Zuletzt geprüft</h2><div class="zeile">${verlauf.map(v => `<button class="c" data-text="${esc(v)}">${esc(v.length > 40 ? v.slice(0, 38) + "…" : v)}</button>`).join("")}</div>` : "";
  if (foto) $("status").textContent = [foto.name && "Erkannt: " + foto.name, foto.hinweis].filter(Boolean).join(". ");
}
function zeigeGewicht(g) {
  $("gewicht").hidden = !g; if (!g) return;
  const offen = g.ohne.map(x => (x.e?.name || x.i.text) + (x.i.anteil ? ` (${zahl(x.i.anteil)} %)` : x.hoechstens ? ` (vermutlich höchstens ${zahl(x.hoechstens)} %)` : ""));
  $("gewicht").innerHTML = `<h2>Nach Anteil gewichtet</h2><p class="g">${zahl(Math.round(g.wert * 10) / 10)} von 10</p><p><b>${stufe(g.wert)}</b> im Durchschnitt, berechnet aus ${zahl(Math.round(g.summe * 10) / 10)} % des Produkts</p><ul>` +
    g.mit.map(x => `<li class="q"><div class="z"><b>${esc(x.e.name)}</b><span>${x.e.wert} von 10</span></div><div class="bar"><i class="${x.e.farbe}" style="width:${x.beitrag}%"></i></div><small>${zahl(x.anteil)} % Anteil, macht ${Math.round(x.beitrag)} % der Belastung aus</small></li>`).join("") + "</ul>" +
    (offen.length ? `<p class="info">Nicht eingerechnet: ${esc(offen.join(", "))}.</p>` : "") +
    (g.summe < 50 ? `<p class="info"><b>Weniger als die Hälfte des Produkts ist bekannt, der Wert sagt wenig aus.</b></p>` : "") +
    `<p class="info">Der Wert vergleicht Futter untereinander. Er ist keine gemessene Wahrscheinlichkeit, und auch kleine Mengen können Beschwerden auslösen. Rot bleibt deshalb rot.</p>`;
}
function neuerText(t) { abbrechen(); foto = null; $("text").value = t; $("bild").hidden = true; $("status").textContent = ""; zeige(); }
function abbrechen() { offeneFrage = null; $("zugangsform").hidden = true; ctl?.abort(); ctl = null; $("stopp").hidden = true; }

const FEHLER = {
  not_granted: "Ohne deine Erlaubnis kann Claude hier nichts auswerten. Der Textcheck funktioniert trotzdem.",
  rate_limited: "Gerade zu viele Anfragen oder dein Claude-Limit ist erreicht. Bitte später noch einmal versuchen.",
  session_expired: "Bitte neu bei Claude anmelden.", image_rejected: "Dieses Bild lässt sich nicht lesen. Bitte ein anderes Foto (JPEG oder PNG) nehmen.",
  zugang_fehlt: "Bitte zuerst den Zugangscode eingeben.", zugang: "Dieser Zugangscode stimmt nicht.",
  gesperrt: "Zu viele falsche Zugangscodes. Bitte morgen wieder versuchen.",
  tageslimit: "Für heute sind alle Auswertungen verbraucht. Der Textcheck funktioniert weiter.",
  nicht_eingerichtet: "Die Fotoerkennung ist noch nicht eingerichtet.", schluessel: "Die Fotoerkennung ist falsch eingerichtet (API-Schlüssel).",
  images_unavailable: "Fotos lassen sich in dieser Ansicht nicht auswerten. Bitte die Zutaten eintippen."
};
// Zugang zu Claude: in der Claude-App direkt, auf der Webseite über den eigenen Server (worker/)
async function alsJpeg(datei) {
  try {
    const b = await createImageBitmap(datei), f = Math.min(1, 1568 / Math.max(b.width, b.height)), c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(b.width * f)); c.height = Math.max(1, Math.round(b.height * f));
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", .85).split(",")[1];
  } catch { throw { code: "image_rejected" }; }
}
const speicher = { lies: k => { try { return localStorage.getItem(k) || ""; } catch { return ""; } }, setze: (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch {} } };
let zugang = speicher.lies("enzo-zugang"), offeneFrage = null;
const ueberClaude = s => (text, bild, signal) => s.json(auftrag(!!bild) + (bild ? "" : "\n\nText:\n" + text.slice(0, 8000)), { signal, ...(bild ? { images: [bild] } : {}) });
async function ueberServer(text, bild, signal) {
  if (!zugang) throw { code: "zugang_fehlt" };
  const body = JSON.stringify(bild ? { bild: await alsJpeg(bild) } : { text });
  const r = await fetch("api/auswerten", { method: "POST", headers: { "content-type": "application/json", "x-zugang": encodeURIComponent(zugang) }, body, signal });
  const d = await r.json().catch(() => null);
  if (!r.ok) throw { code: d?.code || "upstream_error" };
  return d;
}
async function frageClaude(text, bild) {
  abbrechen();
  const c = ctl = new AbortController();
  foto = null; if (bild) $("text").value = "";
  zeige();
  $("status").textContent = bild ? "Claude schaut sich das Foto an …" : "Claude ordnet die Zutaten zu …"; $("stopp").hidden = false;
  try {
    const r = await sample(text, bild, c.signal);
    if (ctl !== c) return;
    if (!r || !Array.isArray(r.eintraege)) throw { code: "invalid_json" };
    const items = [];
    for (const x of r.eintraege) {
      const t = String(x?.text ?? "").trim(); if (!t) continue;
      // Gegenprobe: der lokale Abgleich ergänzt, was Claude nicht zugeordnet hat
      const lokal = analysiere(t), ids = (Array.isArray(x.ids) ? x.ids : []).filter(i => Number.isInteger(i) && EINTRAEGE[i]);
      const alle = mitOrganen([...ids, ...lokal.flatMap(l => l.ids)], t);
      items.push({ text: t, ids: alle, vage: alle.length ? undefined : lokal.find(l => l.vage)?.vage, vermutet: x.vermutet === true, ...(Number.isFinite(x.anteil) && x.anteil > 0 && x.anteil <= 100 ? { anteil: x.anteil } : {}) });
    }
    if (!items.length) { $("status").textContent = "Kein Lebensmittel erkannt. Bitte näher ran oder eintippen."; return; }
    if (r.vollstaendig !== true) items.push({ text: "Nicht alles erkannt", ids: [], vage: [], grund: "Das Bild oder der Text war nicht vollständig lesbar. Bitte selbst nachsehen." });
    if (items.some(i => i.vermutet)) items.push({ text: "Weitere Zutaten möglich", ids: [], vage: [], grund: "Claude hat Zutaten nur vermutet. Sicher ist erst die Zutatenliste." });
    foto = { items, name: String(r.name ?? "").slice(0, 80), hinweis: String(r.hinweis ?? "").slice(0, 200) };
    if (bild) $("text").value = items.filter(i => !i.grund).map(i => i.text + (i.anteil && !/%/.test(i.text) ? ` ${String(i.anteil).replace(".", ",")} %` : "")).join(", ");
    merke($("text").value);
  } catch (e) {
    if (ctl !== c) return;
    if (["not_granted", "sampling_disabled", "not_declared", "capability_disabled"].includes(e?.code)) { sample = null; $("foto").hidden = true; }
    if (["zugang", "zugang_fehlt"].includes(e?.code)) {
      zugang = ""; speicher.setze("enzo-zugang", ""); offeneFrage = { text, bild }; $("zugangsform").hidden = false; $("zugang").focus();
    }
    $("status").textContent = FEHLER[e?.code] || "Die Auswertung hat nicht geklappt. Bitte noch einmal versuchen oder eintippen.";
  } finally {
    if (ctl === c) { ctl = null; $("stopp").hidden = true; zeige(); if (foto && bild) scrollTo({ top: 0, behavior: "smooth" }); }
  }
}
function bildGewaehlt(ev) {
  const f = ev.target.files[0]; ev.target.value = "";
  if (!f) return;
  if (!sample || !bildOk) { $("status").textContent = FEHLER.images_unavailable; return; }
  if (bildUrl) URL.revokeObjectURL(bildUrl);
  $("bild").src = bildUrl = URL.createObjectURL(f); $("bild").hidden = false;
  frageClaude(null, f);
}

const FILTER = { alle: ["Alle", () => true], rot: ["Rot", e => !e.naehr && e.farbe === "rot"], gelb: ["Gelb", e => !e.naehr && e.farbe === "gelb"], "grün": ["Grün", e => !e.naehr && e.farbe === "grün"], mangel: ["Mangel", e => e.naehr && e.farbe !== "grün"], neu: ["Verändert", e => e.alt && e.neu && e.alt !== e.neu] };
function zeigeListe() {
  const q = kurz($("suche").value), basis = EINTRAEGE.filter(e => !e.extra);
  const treffer = basis.filter(e => FILTER[filter][1](e) && (!q || kurz(e.name + " " + e.kat).includes(q) || [...WORT].some(([a, ids]) => q.length > 2 && a.startsWith(q) && ids.includes(e.id))));
  $("filter").innerHTML = Object.entries(FILTER).map(([k, [t, f]]) => `<button class="c" data-f="${k}" aria-pressed="${k === filter}">${t} ${basis.filter(f).length}</button>`).join("");
  $("zahl").textContent = treffer.length ? treffer.length + " Einträge" : "Kein Treffer. Dieses Produkt wurde nicht getestet.";
  const k = Map.groupBy ? Map.groupBy(treffer, e => e.kat) : treffer.reduce((m, e) => m.set(e.kat, [...(m.get(e.kat) || []), e]), new Map());
  $("tab").innerHTML = [...k].map(([n, es]) => `<h2 class="kat">${esc(n)}</h2><ul>${es.map(e => eintragZeile({ ...e, kat: "" })).join("")}</ul>`).join("");
}
function zeigeNaehr() {
  const e = MAENGEL.find(x => x.name === naehr), q = quellen(naehr, je100), max = q[0]?.menge || 1, eh = EINHEIT[naehr];
  $("nwahl").innerHTML = MAENGEL.map(x => `<button class="c" data-naehr="${esc(x.name)}" aria-pressed="${x === e}">${esc(nName(x.name))}</button>`).join("");
  $("ntitel").textContent = `${nName(naehr)}: ${e.befund} (${e.wert} von 10)`;
  $("nnotiz").textContent = NOTIZ[naehr] || "";
  $("jeportion").setAttribute("aria-pressed", !je100); $("je100").setAttribute("aria-pressed", je100);
  $("nliste").innerHTML = q.slice(0, alleQ ? 99 : 8).map(x => {
    const n = NAEHRWERTE[x.f], qs = [...x.q].map(k => QUELLE[k]).join(", ");
    const sp = x.max > x.min ? `, Spanne ${zahl(x.min)} bis ${zahl(x.max)}` : "";
    return `<li class="q"><div class="z"><b>${esc(x.f)}</b><span>${zahl(x.menge)} ${eh}</span></div><div class="bar"><i style="width:${Math.max(1, x.menge / max * 100)}%"></i></div>` +
      `${je100 ? (sp ? `<small>${sp.slice(2)}</small>` : "") : `<small>in ${x.p} g. Je 100 g: ${zahl(x.m)} ${eh}${sp}</small>`}<small>${esc([n.zustand, qs].filter(Boolean).join(" · "))}${x.uneinig ? " · Quellen weichen stark ab" : x.q.length < 2 ? " · nur eine Quelle" : ""}</small>` +
      (HINWEIS[x.f] ? `<small class="w">${esc(HINWEIS[x.f])}</small>` : "") + "</li>";
  }).join("");
  $("nmehr").hidden = q.length <= 8; $("nmehr").textContent = alleQ ? "Weniger anzeigen" : `Alle ${q.length} anzeigen`;
  $("nviel").innerHTML = vielseitig().slice(0, 8).map(x => `<li class="q"><div class="z"><b>${esc(x.f)}</b><span>${x.es.length} von ${MAENGEL.length}</span></div><small>${esc(x.es.map(y => nName(y.name)).join(", "))}</small>${HINWEIS[x.f] ? `<small class="w">${esc(HINWEIS[x.f])}</small>` : ""}</li>`).join("");
}
function zeigeTab(t) {
  tab = t; for (const id of ["pruefen", "naehrstoffe", "liste"]) $(id).hidden = id !== t;
  document.querySelectorAll("nav button").forEach(b => b.dataset.tab === t ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  if (t === "liste") zeigeListe(); if (t === "naehrstoffe") zeigeNaehr(); scrollTo(0, 0);
}

$("text").addEventListener("input", () => { abbrechen(); foto = null; $("status").textContent = ""; $("bild").hidden = true; zeige(); });
$("text").addEventListener("change", () => merke($("text").value));
$("leeren").onclick = () => { merke($("text").value); neuerText(""); $("text").focus(); };
$("ki").onclick = () => frageClaude($("text").value, null);
$("stopp").onclick = () => { abbrechen(); $("status").textContent = "Abgebrochen."; zeige(); };
$("zugangsform").onsubmit = e => {
  e.preventDefault();
  const v = $("zugang").value.trim(), f = offeneFrage; if (!v) return;
  zugang = v; speicher.setze("enzo-zugang", v); $("zugang").value = "";
  if (f) frageClaude(f.text, f.bild);
};
$("kamera").onchange = $("galerie").onchange = bildGewaehlt;
$("zuletzt").onclick = e => { const b = e.target.closest("[data-text]"); if (b) neuerText(b.dataset.text); };
$("items").onclick = e => {
  const b = e.target.closest("[data-neu]"); if (!b) return;
  if (foto) { // nur diesen Eintrag ersetzen, die übrige Auswertung bleibt
    const i = foto.items.find(x => !x.ids.length && x.text === b.dataset.alt); if (i) { i.ids = [nachName.get(b.dataset.neu)]; zeige(); }
  } else {
    const t = $("text").value, p = t.indexOf(b.dataset.alt);
    neuerText(p < 0 ? t + ", " + b.dataset.neu : t.slice(0, p) + b.dataset.neu + t.slice(p + b.dataset.alt.length));
  }
};
document.addEventListener("click", e => {
  const b = e.target.closest("[data-naehr]"); if (!b) return;
  naehr = b.dataset.naehr; alleQ = false;
  if (tab === "naehrstoffe") { zeigeNaehr(); [...$("nwahl").children].find(x => x.dataset.naehr === naehr)?.focus({ preventScroll: true }); }
  else { zeigeTab("naehrstoffe"); $("ntitel").scrollIntoView(); }
});
$("jeportion").onclick = () => { je100 = false; zeigeNaehr(); };
$("je100").onclick = () => { je100 = true; zeigeNaehr(); };
$("nmehr").onclick = () => { alleQ = !alleQ; zeigeNaehr(); };
$("suche").oninput = zeigeListe;
$("filter").onclick = e => { const b = e.target.closest("[data-f]"); if (b) { filter = b.dataset.f; zeigeListe(); } };
document.querySelector("nav").onclick = e => { const b = e.target.closest("[data-tab]"); if (b) zeigeTab(b.dataset.tab); };

const ohneFoto = () => { $("foto").hidden = true; $("tipp").textContent = "Fotos lassen sich hier nicht auswerten. Der Textcheck funktioniert überall."; };
if (window.claude?.use) claude.use("sample").then(async s => {
  if (!s) return ohneFoto();
  sample = ueberClaude(s); bildOk = !!(await s.limits().catch(() => null))?.images;
  if (!bildOk) ohneFoto();
  zeige();
}, ohneFoto);
else {
  // Teil-Link mit Code: https://…/#zugang-CODE. Der Teil nach # wird nie an einen Server geschickt.
  const m = location.hash.match(/^#zugang-(.+)$/);
  if (m) { try { zugang = decodeURIComponent(m[1]); speicher.setze("enzo-zugang", zugang); } catch {} history.replaceState(null, "", location.pathname + location.search); }
  (location.protocol.startsWith("http") ? fetch("api/status").then(r => r.ok ? r.json() : null) : Promise.resolve()).then(d => {
    if (!d?.foto) return ohneFoto();
    sample = ueberServer; bildOk = true; zeige();
  }).catch(ohneFoto);
}

const start = d => { if (d?.text) $("text").value = d.text; if (d?.foto) foto = d.foto; zeige(); if (MAENGEL.some(x => x.name === d?.naehr)) naehr = d.naehr; if (["liste", "naehrstoffe"].includes(d?.tab)) zeigeTab(d.tab); };
window.claude?.hot?.snapshot?.(() => ({ text: $("text").value, foto, tab, naehr }));
if (window.claude?.hot?.ready) claude.hot.ready(start); else start(window.claude?.hot?.data);
}
