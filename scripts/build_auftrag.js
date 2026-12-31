// Erzeugt worker/auftrag.json aus der Testliste. Nach jeder Änderung an data.js, matcher.js oder auftrag.js: npm run auftrag
const fs = require("fs"), path = require("path"), vm = require("vm");
const p = f => path.join(__dirname, "..", f);
function erzeuge() {
  const c = vm.createContext({});
  vm.runInContext(["data.js", "matcher.js", "auftrag.js"].map(f => fs.readFileSync(p("public/" + f))).join("\n") + ";this.r={foto:auftrag(true),text:auftrag(false)}", c);
  return JSON.stringify(c.r, null, 1) + "\n";
}
module.exports = { erzeuge };
if (require.main === module) fs.writeFileSync(p("worker/auftrag.json"), erzeuge());
