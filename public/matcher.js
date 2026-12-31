// Zuordnung von Text zu Einträgen der Liste. Kennt keine KI; die Ampelfarbe kommt immer aus LISTE.
// Für Hunde giftige Lebensmittel: Ergänzung, NICHT Teil der Testliste.
const GIFT = {
  "Zwiebel": "zwiebeln,roestzwiebeln,schalotte,schalotten,zwiebelpulver,fruehlingszwiebel,fruehlingszwiebeln",
  "Knoblauch": "knoblauchpulver,baerlauch", "Lauch / Porree": "lauch,porree,schnittlauch",
  "Weintrauben / Rosinen": "traube,trauben,weintraube,weintrauben,rosine,rosinen,sultaninen,korinthen,traubenkernextrakt",
  "Schokolade / Kakao": "schokolade,kakao,kakaopulver,kakaobutter,kakaomasse,schoko,zartbitterschokolade,vollmilchschokolade",
  "Macadamianuss": "macadamia,macadamianuesse", "Xylit (Birkenzucker, E967)": "xylit,xylitol,birkenzucker,e967",
  "Avocado": "avocados", "Koffein / Kaffee": "kaffee,koffein,guarana,espresso", "Alkohol": "ethanol,wein,bier,rum"
};
// Einträge, die in der Liste stehen, für Hunde aber unabhängig vom Test giftig sind
const GIFT_IN_LISTE = ["Muskatnuss", "Hopfen"];
// Mikronährstoffe: Der Befund misst hier MANGEL, keine Unverträglichkeit. Sie zählen nie gegen ein Futter.
const NAEHR = ["Vitamine", "Mineralstoffe & Spurenelemente", "Aminosäuren", "Fettsäuren"];
const EINTRAEGE = LISTE.map(([kat, name, neu, alt, wert, befund], id) =>
  ({ id, kat, name, neu, alt, wert, befund, naehr: NAEHR.includes(kat), farbe: neu || alt, nurAlt: !neu, gift: GIFT_IN_LISTE.includes(name) }));
for (const name in GIFT) EINTRAEGE.push({ id: EINTRAEGE.length, kat: "Giftig", name, neu: "", alt: "", farbe: "rot", gift: true, extra: true });
const nachName = new Map(EINTRAEGE.map(e => [e.name, e.id]));

const norm = s => s.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/g, "oe");

// Weitere Schreibweisen je Eintrag
const ALIAS = {
  "Seealgenmehl": "seealge,seealgen,algenmehl,kelp,ascophyllum nodosum", "Taurin": "",
  "E401 Natriumalginat": "natriumalginat,alginat", "E406 Agar Agar": "agar,agaragar", "E407 Carrageen": "carrageenan",
  "E410 Johannisbrotkernmehl": "johannisbrotkern", "E412 Guarkernmehl": "guar,guarkern,guargummi",
  "E415 Xanthan": "xanthangummi", "E427 Cassia-Gummi": "cassia", "E440 Pektine, Amidiertes Pektin": "pektin,pektine,apfelpektin",
  "E460 Cellulose": "cellulose,zellulose,cellulosepulver", "Flohsamenschale": "flohsamenschalen,flohsamenschalenpulver,psyllium",
  "Lignocellulose": "lignozellulose", "Tapiokastärke": "tapioka,tapiokamehl", "Weizenkleber (Gluten)": "weizenkleber,gluten,weizengluten,seitan",
  "Mais": "maiskorn,polenta", "E170 Calciumcarbonat": "kalziumcarbonat,kalziumkarbonat,calciumkarbonat",
  "E172 Eisenoxid (brauner Farbstoff)": "eisenoxide", "E306 Tocopherole (Vitamin E)": "tocopherol,tocopherole,tocopherolhaltige extrakte,e307,e308,e309",
  "E322 Lecithin": "lecithine,lezithin,sojalecithin,sonnenblumenlecithin", "E392 Rosmarinextrakt": "rosmarinextrakte",
  "E551 Siliciumdioxid (Kieselsäure)": "kieselsaeure,siliziumdioxid", "E621 Mononatriumglutamat (Natriumglutamat)": "natriumglutamat,glutamat,geschmacksverstaerker glutamat",
  "Eierschale (Huhn)": "eierschale,eierschalen,eierschalenpulver,eischale", "Eigelb": "eigelbpulver,dotter,eidotter,huehnereigelb,volleipulver,vollei",
  "Eiweiß": "eiklar,huehnereiweiss,eiweisspulver,eialbumin", "Entenei (im Ganzen)": "enteneier", "Gänseei (im Ganzen)": "gaenseeier", "Wachtelei (im Ganzen)": "wachteleier",
  "E150 Karamell": "zuckerkuloer,zuckercouleur,karamellfarbe", "Omega 3": "omega3,omega 3 fettsaeuren,omega3 fettsaeuren,omega3fettsaeuren,dha,epa",
  "E420 Sorbit": "sorbitol", "E422 Glycerin": "glyzerin,glycerol,pflanzenglycerin,pflanzliches glycerin",
  "(Bach-) Forelle": "forelle,forellen,bachforelle,regenbogenforelle", "Aal": "aale", "Anchovis": "sardelle,sardellen,anchovi", "Garnele": "garnelen,shrimps,shrimp,scampi,gambas,schrimps",
  "Grünlippmuschelpulver": "gruenlippmuschel,gruenlippmuscheln,gruenlippmuschelextrakt,perna canaliculus", "Hering": "heringe", "Kabeljau": "dorsch", "Krabbe": "krabben,krebsfleisch",
  "Lachs": "wildlachs", "Miesmuschel": "miesmuscheln", "Sardine": "sardinen", "Seelachs": "alaska seelachs,koehler", "Seeteufel": "", "Sprotte": "sprotten", "Tintenfisch": "calamari,kalmar,sepia",
  "Thunfisch": "thun,tuna", "Krill": "krillmehl",
  "Blättermagen (Rind)": "blaettermagen", "Ente": "enten", "Gans": "gaense,gaenseklein", "Gelatine/Kollagen": "gelatine,kollagen,collagen,kollagenhydrolysat", "Geweih (Hirsch)": "geweih,hirschgeweih",
  "Hase": "hasen,feldhase", "Herz (Huhn)": "huehnerherz,huehnerherzen,herzen vom huhn,herz vom huhn,gefluegelherzen", "Herz (Rind)": "rinderherz,rinderherzen,rindsherz,herz vom rind",
  "Huhn": "huehner,huehnchen,haehnchen,haenchen,hahn,poulet,chicken", "Kalb": "kaelber", "Känguru": "kaenguruh,kaengeru,kangaroo", "Kaninchen": "stallhase", "Lamm": "laemmer,lamb,schaf,schaffleisch,hammel",
  "Leber (Huhn)": "huehnerleber,haehnchenleber,huhnleber,gefluegelleber,leber vom huhn", "Leber (Rind)": "rinderleber,rindsleber,rindleber,kalbsleber,leber vom rind", "Leber (Schwein)": "schweineleber,schweinsleber,leber vom schwein",
  "Mehlkäfer / Mehlwurm": "mehlkaefer,mehlwurm,mehlwuermer,tenebrio molitor", "Pferd": "pferde,ross", "Pute": "puten,truthahn,truthuhn,turkey", "Rentier": "ren",
  "Rind": "rinder,rinds,beef,ochse,ochsen", "Rinderpansen": "pansen,pansen vom rind,gruener pansen", "Schwarze Soldatenfliege (hermetia illucens)": "schwarze soldatenfliege,soldatenfliege,soldatenfliegenlarven,hermetia illucens,insektenprotein,hermetia",
  "Schwein": "schweine,schweins,pork,speck,schinken", "Strauß": "straussen", "Taube": "tauben", "Wasserbüffel": "bueffel", "Wildschwein": "schwarzwild", "Hirsch": "rotwild,rothirsch", "Ziege": "ziegen,zicklein",
  "Aubergine": "auberginen", "Brokkoli": "broccoli", "Chicoree": "chicoree", "Erbse": "erbsen,markerbsen", "Grüne Bohne": "gruene bohnen,buschbohne,buschbohnen,prinzessbohnen,brechbohnen",
  "Gurke": "gurken,salatgurke", "Karotte": "karotten,moehre,moehren,mohrruebe,mohrrueben,gelbe ruebe", "Kartoffel": "kartoffeln", "Kopfsalat": "", "Kürbis": "kuerbisse,hokkaido,butternut",
  "Linse": "linsen", "Maniok": "cassava,yuca", "Paprika": "paprikaschote,paprikaschoten", "Pastinake": "pastinaken", "Rote Bete": "rote beete,rote rueben,rote ruebe,randen", "Rucola": "rauke",
  "Sellerie": "knollensellerie,staudensellerie", "Süßkartoffel": "suesskartoffeln,batate,bataten", "Tomate": "tomaten,tomatenmark", "Zucchini": "zucchinis,zucchetti", "Topinambur": "",
  "Zuckerrübenschnitzel": "ruebenschnitzel,ruebentrockenschnitzel,zuckerruebe,zuckerrueben,zuckerruebentrockenschnitzel,ruebenfaser,ruebenmelasseschnitzel,zuckerruebenfaser,melasseschnitzel",
  "Chiasamen": "chia", "Flohsamen": "", "Hanfsamen": "hanfsaat", "Hirse": "", "Leinsamen": "leinsaat,leinsamenschrot", "Quinoa": "quiona", "Soja": "sojabohne,sojabohnen,tofu", "Hafer": "", "Teff": "zwerghirse",
  "Sorghumhirse": "sorghum,milo", "Waldstaude (wilder Roggen)": "waldstaude,waldstaudenroggen,wilder roggen", "Kamut": "khorasan",
  "Ragweedpollen (Ambrosia artemisiifolia)": "ragweed,ambrosia", "Ackerbohne": "ackerbohnen,saubohnen,dicke bohnen", "Kichererbse": "kichererbsen,hummus", "Lupine": "lupinen,suesslupine,suesslupinen",
  "Hanf (CBD)": "cbd,hanf,cbd oel", "Luzerne (medicago sativa)": "luzerne,alfalfa", "Pfefferminze": "minze", "Ringelblumenblüte": "ringelblume,ringelblumen,ringelblumenblueten,calendula", "Brennnessel": "brennessel,brennnesseln",
  "Schafsgarbenkraut": "schafgarbe,schafgarbenkraut", "Wacholderbeere": "wacholder,wacholderbeeren", "Yucca schidigera": "yucca,yuccaextrakt", "Zitronenmelisse": "melisse", "Lorbeerblatt": "lorbeer,lorbeerblaetter", "Birkenblatt": "birkenblaetter",
  "Muskatnuss": "muskat,muskatbluete,macis", "Pfeffer": "schwarzer pfeffer", "Kurkuma": "curcuma,gelbwurz,kurkumin", "Passionsblume": "passionsblumenkraut",
  "E200 Sorbinsäure": "", "E202 Kaliumsorbat (Sorbinsäure)": "", "E250 Natriumnitrit (Nitritpökelsalz)": "nitritpoekelsalz", "E220 Schwefeldioxid": "sulfite,sulfit",
  "E320 Butylhydroxyanisol (BHA)": "bha", "E321 Butylhydroxytoluol (BHT)": "bht",
  "Crème fraîche": "creme fraiche", "Joghurt": "jogurt,yoghurt,naturjoghurt", "Käse aus Kuhmilch": "kaese,gouda,emmentaler,cheddar,parmesan,mozzarella,edamer,bergkaese",
  "Käse aus Schafsmilch": "schafskaese,feta,schafkaese,pecorino", "Käse aus Ziegenmilch": "ziegenkaese", "Kuhmilch": "milch,vollmilch,magermilch,milchpulver", "Molke": "molkenpulver,suessmolkenpulver", "Quark": "magerquark", "Sahne": "schlagsahne,rahm", "Schafsmilch": "schafmilch",
  "Ca Calcium": "calcium,kalzium", "Cl Chlorid": "chlorid", "Cu Kupfer": "kupfer", "F Fluor": "fluor,fluorid", "Fe Eisen": "eisen", "J Jod": "jod,iod,jodid,iodid,jodat,iodat", "K Kalium": "kalium", "Mg Magnesium": "magnesium", "Mn Mangan": "mangan",
  "Na Natrium": "natrium", "P Phosphor": "phosphor,phosphat", "Se Selen": "selen,selenit", "Si Silicium": "silicium,silizium", "Zn Zink": "zink",
  "Melasse": "ruebenmelasse,zuckerrohrmelasse,zuckerruebenmelasse", "E330 Citronensäure": "zitronensaeure", "Hefeextrakt": "",
  "Apfel": "aepfel", "Aprikose": "aprikosen,marille,marillen", "Aroniabeere": "aronia,aroniabeeren", "Banane": "bananen", "Birne": "birnen", "Blaubeere": "blaubeeren,heidelbeere,heidelbeeren", "Brombeere": "brombeeren", "Cranberry": "cranberries,cranberrys,moosbeere,moosbeeren,preiselbeere,preiselbeeren",
  "Dattel": "datteln", "Erdbeere": "erdbeeren", "Feige": "feigen", "Granatapfel": "granataepfel,granatapfelkerne", "Hagebutte": "hagebutten", "Himbeere": "himbeeren", "Honigmelone": "honigmelonen,cantaloupe,galiamelone", "Johannisbeere": "johannisbeeren,ribisel", "Kirsche": "kirschen,sauerkirschen,suesskirschen,sauerkirsche",
  "Kaktusfeige": "kaktusfeigen", "Limette": "limetten", "Lychee": "litschi,lychees,litschis", "Mandarine": "mandarinen,clementine,clementinen", "Nektarine": "nektarinen", "Orange": "orangen,apfelsine,apfelsinen", "Passionsfrucht": "maracuja,passionsfruechte", "Pfirsich": "pfirsiche", "Stachelbeere": "stachelbeeren", "Wassermelone": "wassermelonen", "Zitrone": "zitronen", "Ananas": "",
  "Dorschlebertran": "lebertran,dorschleberoel", "Leinöl": "leinsamenoel", "Kürbiskernöl": "", "Kokosöl": "kokosfett,kokosnussoel", "Sonnenblumenöl": "sonnenblumenkernoel", "Distelöl": "safloroel", "Krillöl": "", "Borretschöl": "borretschsamenoel", "Olivenöl": "",
  "FOS (Fructooligosaccharide)": "fos,fructooligosaccharide,fruktooligosaccharide,oligofructose", "Inulin (Chicorée-Wurzel)": "inulin,chicoreewurzel,chicoreeinulin,zichorie,zichorienwurzel,zichorienpulver,zichorieninulin,zichorienextrakt,chicoree inulin", "MOS (Mannanoligosaccharide)": "mos,mannanoligosaccharide,mannan oligosaccharide",
  "Erdnuss": "erdnuesse,erdnussbutter,erdnussmus", "Kokos": "kokosnuss,kokosraspeln,kokosflocken,kokosmilch", "Kürbiskerne": "kuerbiskern", "Sonnenblumenkerne": "sonnenblumenkern", "Bierhefe": "bierhefepulver",
  "Biotin (Vitamin B7)": "biotin,vitamin b7,vitamin h", "Cholin": "cholinchlorid", "Folsäure (Vitamin B9)": "folsaeure,folat,vitamin b9", "Vitamin A": "retinol,retinylacetat", "Vitamin B1": "thiamin,thiaminmononitrat", "Vitamin B12": "cobalamin,cyanocobalamin", "Vitamin B2": "riboflavin",
  "Vitamin B5": "pantothensaeure,calciumpantothenat,calcium d pantothenat,calciumdpantothenat,pantothenat", "Vitamin B6": "pyridoxin,pyridoxinhydrochlorid", "Vitamin C": "", "Vitamin D": "vitamin d3,vitamin d2,cholecalciferol", "Vitamin E": "tocopherylacetat,alphatocopherol,alpha tocopherol,alphatocopherylacetat", "Vitamin K": "vitamin k1,vitamin k3,menadion"
};
// Begriffe, die mehrere Einträge zugleich enthalten
const MEHRFACH = {
  "ei,eier,huehnerei,huehnereier,vollei,volleipulver,eipulver,trockenei,ruehrei,spiegelei,ganzes ei": ["Eigelb", "Eiweiß"],
  "popcorn": ["Mais"], "haferflocken": ["Hafer"]
};
// Sammelbegriffe: nicht entscheidbar, was konkret enthalten ist
const SAMMEL = {
  "gefluegel": ["Huhn", "Pute", "Ente", "Gans"], "leber,lebern": ["Leber (Huhn)", "Leber (Rind)", "Leber (Schwein)"], "herz,herzen": ["Herz (Huhn)", "Herz (Rind)"],
  "getreide,getreidenebenerzeugnisse": ["Weizen", "Reis", "Mais", "Roggen", "Gerste", "Hafer"], "wild": ["Hirsch", "Reh", "Wildschwein", "Hase"],
  "fisch,fische,fischnebenerzeugnisse,weissfisch,meeresfisch": ["Lachs", "Hering", "Kabeljau", "Seelachs"], "fischoel": ["Lachsöl", "Makrelenöl", "Krillöl"],
  "pflanzenoel,pflanzliche oele,pflanzliches oel,oele,oel": ["Sonnenblumenöl", "Rapsöl", "Sojaöl", "Leinöl"], "algen,alge": ["Seealgenmehl", "Spirulina", "Chlorella"],
  "fleisch,tierische nebenerzeugnisse,nebenerzeugnisse,innereien,fette,tierische fette,wurst": ["Huhn", "Rind", "Schwein", "Lamm"], "melone,melonen": ["Honigmelone", "Wassermelone"],
  "magen,maegen,haelse,lunge,lungen,niere,nieren": [], "kohl": ["Blumenkohl", "Brokkoli", "Chinakohl"], "salat": ["Kopfsalat", "Feldsalat", "Endiviensalat", "Rucola"], "bohne,bohnen": ["Grüne Bohne", "Ackerbohne"],
  "obst,fruechte,beeren": [], "gemuese": [], "kraeuter,gewuerze": [], "nuesse": [], "pflanzliche nebenerzeugnisse,pflanzliche eiweissextrakte,mineralstoffe,vitamine,spurenelemente,zusatzstoffe,aroma,aromen,farbstoffe,konservierungsstoffe,antioxidantien,hefe,hefen": []
};
// Ähnliche Einträge mit anderer Farbe: Hinweis statt stiller Entscheidung
const VERWANDT = [["Flohsamenschale", "Flohsamen"],
  ["Weizenkleber (Gluten)", "Weizen"], ["Maisstärke", "Mais"], ["Reismehl", "Reis"], ["Inulin (Chicorée-Wurzel)", "Chicoree"], ["Dorschlebertran", "Kabeljau"],
  ["E410 Johannisbrotkernmehl", "Johannisbrot"], ["Sonnenblumenöl", "Sonnenblumenkerne"], ["Rinderpansen", "Rind"], ["E392 Rosmarinextrakt", "Rosmarin"], ["Hanföl", "Hanf (CBD)"], ["Hanfsamen", "Hanf (CBD)"], ["Fenchelsamen", "Fenchel"], ["Herz (Rind)", "Rind"]];

const WORT = new Map(), VAGE = new Map();
const kurz = s => norm(s).replace(/-/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const setze = (a, ids) => { a = kurz(a); if (a && !WORT.has(a)) WORT.set(a, ids); };
for (const k in MEHRFACH) for (const a of k.split(",")) setze(a, MEHRFACH[k].map(n => nachName.get(n)));
for (const e of EINTRAEGE) {
  const w = [/^(Herz|Leber) /.test(e.name) ? "" : e.name.replace(/\(.*?\)/g, "")];
  const nr = e.name.match(/^E(\d{3})\s+(.*)/);
  if (nr) w[0] = nr[2].replace(/\(.*?\)/g, ""), w.push("E" + nr[1]);
  if (e.name.startsWith("L-")) w.push(e.name.slice(2));
  if (/pollen/.test(e.name)) { const lat = e.name.match(/\((\w+ \w+)\)/); if (lat) w.push(lat[1]); }
  const al = (e.extra ? GIFT : ALIAS)[e.name];
  if (al) w.push(...al.split(","));
  w.forEach(a => setze(a, [e.id]));
}
for (const k in SAMMEL) for (const a of k.split(",")) if (!WORT.has(a)) VAGE.set(a, SAMMEL[k].map(n => nachName.get(n)));

const KLEBER = ("fleischmehl fleischbruehe fleisch bruehe mehl protein proteine eiweiss hydrolysat isolat konzentrat pulver flocken trester mark saft extrakt blaetter blatt kraut wurzel pueree " +
  "fett schmalz talg kleie keime keimlinge griess gries graupen schrot vollkorn korn koerner fasern faser stuecke stueckchen filet filets brust keule hals mus getrocknet trocken frisch gekocht roh bio gemahlen gehackt hackfleisch " +
  "chips blueten bluete frucht staerke malz sulfat oxid chelat carbonat gluconat citrat heptahydrat monohydrat pentahydrat di tri mono " +
  "brot nudeln muskelfleisch haut karkassen knorpel sehne sehnen ohren rohes frisches").split(" ").sort((a, b) => b.length - a.length);
const FUGE = ["en", "er", "es", "n", "s", "e"];
const KEINE = new Set(["rinde", "reise", "rinden", "herzen", "hasel", "weine", "biere"]);
const FUELL = new Set(("und oder mit aus vom von der die das den dem des im in ein eine einen etwas enthaelt enthalten darf kann er sie enzo essen fressen haben geben ist sind auch zu zum zur fuer davon mind mindestens ca max kg mg g ml l iu ie je pro prozent " +
  "zutaten zutat zusammensetzung zusatzstoffe ernaehrungsphysiologische analytische bestandteile inhaltsstoffe rohprotein rohfett rohasche rohfaser rohfasern feuchtigkeit feuchte wasser gehalt anteil spuren spur " +
  "frisch frische frischer frisches getrocknet getrocknete getrockneter getrocknetes gemahlen gekocht gekochte gekochtes roh rohe rohes bio gehackt pueriert hydrolysiert hydrolysiertes teilweise fein kaltgepresst kaltgepresstes natuerlich natuerliche natuerliches natives nativ reif reife " +
  "pulver mehl extrakt saft fleisch protein oel als vitamin wie hat ich wir bitte mal heute rot rote roter gruen gruene gelb gelbe sulfat oxid pentahydrat monohydrat heptahydrat konserviert konservierter").split(" "));

function zerlege(w, tiefe = 0, hatte = false) { // Kompositum vollständig in Listenbegriff + bekannte Bestandteile zerlegen
  if (!w) return hatte ? [] : null;
  if (tiefe > 5) return null;
  const alias = () => {
    for (let n = w.length; n >= 3; n--) {
      const ids = WORT.get(w.slice(0, n));
      if (!ids) continue;
      const rest = w.slice(n);
      for (const f of ["", ...FUGE]) if (rest.startsWith(f)) { const r = zerlege(rest.slice(f.length), tiefe + 1, true); if (r) return [...ids, ...r]; }
    }
    return null;
  };
  const kleber = () => { for (const k of KLEBER) if (w.startsWith(k)) { const r = zerlege(w.slice(k.length), tiefe + 1, hatte); if (r) return r; } return null; };
  return hatte ? kleber() || alias() : alias() || kleber();
}
const KENNUNG = /^\d[a-z]\d+[a-z]*$/; // Futtermittel-Zulassungsnummern, stehen immer neben dem Namen
const MASS = /^\d+([.,]\d+)?(%|g|mg|kg|ml|l|ie|iu|µg|mcg|kcal|cm|x)?$/;

function pruefeWort(w) {
  if (WORT.has(w)) return { ids: WORT.get(w) };
  if (VAGE.has(w)) return { vage: VAGE.get(w) };
  const e = w.match(/^(e\d{3})[a-z]+$/);
  if (e && WORT.has(e[1])) return { ids: WORT.get(e[1]) };
  if (KEINE.has(w) || w.length < 4 || FUELL.has(w)) return null;
  const ids = zerlege(w);
  if (ids) return { ids: [...new Set(ids)] };
  for (const [a, v] of VAGE) if (a.length > 4 && w.startsWith(a) && KLEBER.includes(w.slice(a.length))) return { vage: v };
  return null;
}

// Text -> [{text, ids, vage?, unbekannt?, spur?}]
function analysiere(text) {
  const t = text.replace(/­/g, "").replace(/([a-zäöüß])[-‐]\s*\n\s*([a-zäöüß])/g, "$1$2").replace(/[‐‑–]/g, "-")
    
    .replace(/\b(Herz|Leber)\s*\((Huhn|Rind|Schwein)\)/gi, "$1 vom $2")
    .replace(/[^\s,;:]*(zusatzstoffe|mineralstoffe|vitamine|spurenelemente|konservierungsstoffe|antioxidantien|farbstoffe|bestandteile)\b[^,;:\n]{0,30}:/gi, ",")
    .replace(/\bE[\s-]+(\d{3,4}[a-z]?)\b/gi, "E$1").replace(/\b(Vitamin\s+[BDK])\s+(\d{1,2})\b/gi, "$1$2").replace(/\bOmega[\s-]+3\b/gi, "Omega3")
    .replace(/(\d)[.,](\d)/g, "$1$2").replace(/\s-\s/g, " , ");
  const out = [], dazu = i => {
    const key = i.ids.join() + (i.ids.length ? "" : kurz(i.text));
    const da = out.find(o => o.key === key);
    if (!da) out.push({ ...i, key });
  };
  let spur = false;
  for (const teil of t.split(/[,;\n•·|()\[\]{}:+\/!?*]|\.(?=\s|$)|\s(?:und|oder|sowie|&)\s/i)) {
    const roh = teil.trim().split(/\s+/).filter(Boolean);
    if (/\bspuren\b/i.test(teil)) spur = true;
    let offen = [], nein = false;
    const leeren = () => { if (offen.length) dazu({ text: offen.join(" "), ids: [], unbekannt: true, spur }); offen = []; };
    for (let i = 0; i < roh.length;) {
      if (/^(ohne|kein|keine|keinen|frei)$/i.test(roh[i])) { leeren(); nein = true; i++; continue; }
      let r = null, n = Math.min(4, roh.length - i);
      for (; n > 1; n--) { const p = kurz(roh.slice(i, i + n).join(" ")); if (!p.includes(" ")) continue; if (WORT.has(p)) { r = { ids: WORT.get(p) }; break; } if (VAGE.has(p)) { r = { vage: VAGE.get(p) }; break; } }
      const w = kurz(roh[i]);
      if (!r) { n = 1; r = pruefeWort(w); }
      const txt = roh.slice(i, i + n).join(" ").replace(/^[^\wÄÖÜäöü]+|[^\wÄÖÜäöüß]+$/g, "");
      i += n;
      if (nein || /.frei(e[snmr]?)?$/.test(w)) continue;
      if (r) { leeren(); dazu(r.ids ? { text: txt, ids: r.ids, spur } : { text: txt, ids: [], vage: r.vage, spur }); }
      else if (w && !FUELL.has(w) && !MASS.test(w) && !KENNUNG.test(w) && (w.length > 2)) offen.push(txt);
      else leeren();
    }
    leeren();
  }
  return out;
}

function abstand(a, b) {
  let v = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(n[j - 1] + 1, v[j] + 1, v[j - 1] + (a[i - 1] !== b[j - 1])); v = n; }
  return v[b.length];
}
function vorschlaege(text) {
  const w = kurz(text), f = new Map();
  if (w.length < 3) return [];
  for (const [a, ids] of WORT) {
    if (ids.length !== 1) continue;
    let p = 9;
    if (/^hasel/.test(w)) continue;
    if (a.startsWith(w) && a.length - w.length < 7) p = 1 + (a.length - w.length) / 20;
    else if (a.length > 3 && (w.startsWith(a) || w.endsWith(a))) p = 2 - a.length / 50;
    else if (w.length > 3 && Math.abs(a.length - w.length) < 3) { const d = abstand(a, w); if (d <= (w.length > 7 ? 2 : 1)) p = d / 2; }
    if (p < 9 && p < (f.get(ids[0]) ?? 9)) f.set(ids[0], p);
  }
  return [...f].sort((a, b) => a[1] - b[1]).slice(0, 3).map(([id]) => EINTRAEGE[id]);
}

// Gesamturteil: der schlechteste Eintrag zählt; Ungeklärtes verhindert Grün.
function urteil(items) {
  if (!items.length) return "leer";
  const e = items.flatMap(i => i.ids.map(id => EINTRAEGE[id])).filter(x => !x.naehr), offen = items.some(i => !i.ids.length);
  if (e.some(x => x.gift)) return "gift";
  if (e.some(x => x.farbe === "rot")) return "rot";
  if (e.some(x => x.farbe === "gelb")) return offen ? "gelboffen" : "gelb";
  if (offen) return e.length ? "offen" : "unbekannt";
  return e.length ? "grün" : "naehr";
}
function hinweis(id) {
  for (const p of VERWANDT) {
    const i = p.indexOf(EINTRAEGE[id].name);
    if (i < 0) continue;
    const o = EINTRAEGE[nachName.get(p[1 - i])];
    if (o && o.farbe !== EINTRAEGE[id].farbe) return o;
  }
  return null;
}
