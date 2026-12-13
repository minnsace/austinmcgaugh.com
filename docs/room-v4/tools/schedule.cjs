// Offline deterministic audit. Exercise the same decision, approach and
// transit code as the live scene, omitting only mesh binding and posing.
const ts = require("typescript"),
  fs = require("node:fs"),
  path = require("node:path");
const source = (name) =>
  fs.readFileSync(path.join("sites/austin/src/scripts", name + ".ts"), "utf8");
const compile = (text) =>
  ts.transpile(text, {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.CommonJS,
  });
function moduleOf(name) {
  const exp = {};
  new Function("exports", "require", compile(source(name)))(exp, require);
  return exp;
}
const nav = moduleOf("room-navigation"),
  { sun } = moduleOf("kc");
const THREE = require("three");
let src = source("mia");
function cut(a, b) {
  const i = src.indexOf(a),
    j = src.indexOf(b, i);
  if (i < 0 || j < 0) throw Error("Scheduler changed, review harness");
  return src.slice(i, j);
}
const harness = [
  cut("type XYZ", "export function resident"),
  "function simulate(root, camera, start){const Vector3=THREE.Vector3; const counts={},times={};",
  cut("let time", "if (import.meta.env.DEV)"),
  cut("let lastEye", "function update("),
  "const thermal=false,dt=0.5;for(let n=0;n<172800;n++){const twilight=sun(start+n*500).twilight;",
  cut("time += dt;", "const yaw = step"),
  "if (!travel && act==='knock' && age>1 && fall<0)fall=time;const key=travel?'transit':act; counts[key]=(counts[key]||0)+dt;times[place]=(times[place]||0)+dt;}",
  "return {day:new Date(start).toISOString(),restPercent:+(Object.entries(counts).reduce((v,[a,t])=>v+(resting(a)?t:0),0)/864).toFixed(2),seconds:counts,byDestination:times}}",
].join("\n");
const math = Object.create(Math);
let seed = 12;
math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const simulate = new Function(
  "exports",
  "THREE",
  "Math",
  "routeTo",
  "clearLine",
  "canStand",
  "sun",
  compile(harness) + ";return simulate",
)({}, THREE, math, nav.routeTo, nav.clearLine, nav.canStand, sun);
const days = [12, 6, 3, 9].map((month) =>
  simulate(
    new THREE.Group(),
    new THREE.Vector3(-0.8, 1.7, 3.89),
    Date.UTC(2026, month - 1, 12, 6),
  ),
);
console.log(JSON.stringify(days, null, 2));
if (days.some((day) => Math.abs(day.restPercent - 70) > 5))
  process.exitCode = 1;
