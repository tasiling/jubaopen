// 伺服器版的玩家頁不需要遊戲規則和裁判程式（伺服器上有一份）：這支工具找出畫面程式實際用到的部分，其餘不放進網頁。
// 用法：node tools/shake.mjs <src 資料夾> <輸出資料夾> <要瘦身的檔案,…> <其他會放進網頁的檔案,…> [--report]
// 做法：把每個檔案最外層（或整個包住它的 (function(){…})() 裡面）的每一句當成一塊；
//   從「其他檔案提到的名字」出發，一路把用到的那幾塊留下來，沒人用到的拿掉。
//   Room.modes.xxx = {…}（每款遊戲的規則）一律拿掉；X.prototype.y = …、X.y = … 只有 X 留下、而且有人用到 .y 才留。
// 拿掉之後畫面如果少了東西，瀏覽器測試會出現錯誤；確定網頁要用的名字可以加進 KEEP。
import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url";
const require = createRequire(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "server", "package.json"));
const acorn = require("acorn"), walk = require("acorn-walk");
const [SRC, OUT, T, C, ...FLAGS] = process.argv.slice(2);
const targets = T.split(",").filter(Boolean), consumers = C.split(",").filter(Boolean), REPORT = FLAGS.includes("--report");
const KEEP = new Set((FLAGS.find((x) => x.startsWith("--keep=")) || "--keep=").slice(7).split(",").filter(Boolean)); // 一定要留的名字（全域或 X.y 的 y）
// --drop=名字=空殼：一定拿掉的全域名字，網頁上換成寫好的空殼（例如 Room={modes:{}}）
const DROP = new Map((FLAGS.find((x) => x.startsWith("--drop=")) || "--drop=").slice(7).split(";").filter(Boolean).map((x) => { const i = x.indexOf("="); return [x.slice(0, i), x.slice(i + 1)]; }));
// --only=X:a+b：X 的成員（X.prototype.y、X.y）只留網頁真的會呼叫的 a、b，和它們一路用到的；不看其他畫面程式裡剛好同名的屬性
const ONLY = new Map((FLAGS.find((x) => x.startsWith("--only=")) || "--only=").slice(7).split(";").filter(Boolean).map((x) => { const [o, l] = x.split(":"); return [o, new Set(l.split("+"))]; }));
const EXACT = new Set(); ONLY.forEach((v, o) => v.forEach((x) => { if (x[0] === "=") { EXACT.add(o); v.delete(x); v.add(x.slice(1)); } })); // --only=X:=a+b：真的只留 a、b。create、apply、view 這種到處都有的名字，會被誤認成有用到，要用這種寫法
const parse = (s, f) => { try { return acorn.parse(s, { ecmaVersion: 2022, sourceType: "script" }); } catch (e) { throw new Error(f + "：" + e.message); } };

// 一段程式裡「用到的名字」和「用到的屬性名」
function uses(node, src) {
  const ids = new Set(), props = new Set();
  walk.ancestor(node, {
    Identifier(n, st, anc) {
      const p = anc[anc.length - 2];
      if (p && p.type === "MemberExpression" && p.property === n && !p.computed) return; // a.b 的 b
      if (p && p.type === "Property" && p.key === n && !p.computed && !p.shorthand) return; // { b: … } 的 b
      if (p && (p.type === "MethodDefinition" || p.type === "PropertyDefinition") && p.key === n && !p.computed) return;
      if (p && p.type === "LabeledStatement") return;
      ids.add(n.name);
    },
    MemberExpression(n) {
      if (n.object.type === "Identifier" && /^(window|self|globalThis|root)$/.test(n.object.name)) { if (!n.computed) ids.add(n.property.name); else if (n.property.type === "Literal") ids.add(String(n.property.value)); } // window.X 也算用到 X
      if (!n.computed && n.property.type === "Identifier") props.add(n.property.name); else if (n.computed && n.property.type === "Literal" && typeof n.property.value === "string") props.add(n.property.value); },
  });
  return { ids, props };
}
const text = (n, src) => src.slice(n.start, n.end);
const lhs = (e, src) => (e.type === "AssignmentExpression" && e.operator === "=" ? text(e.left, src) : "");

const files = {}, units = [];
for (const f of targets) {
  const src = fs.readFileSync(path.join(SRC, f), "utf8"), comments = [], ast = acorn.parse(src, { ecmaVersion: 2022, sourceType: "script", onComment: (b, t, s, e) => comments.push([s, e]) });
  // 整個檔案包在一個立即執行的函式裡：往裡面看，名字只在這個檔案裡有效
  let wrap = null, call = null;
  const main = ast.body.filter((n) => !(n.type === "ExpressionStatement" && n.directive));
  if (main.length === 1 && main[0].type === "ExpressionStatement" && main[0].expression.type === "CallExpression" && /FunctionExpression$/.test(main[0].expression.callee.type)) { call = main[0].expression; wrap = call.callee; }
  const list = [];
  const add = (n, guard) => {
    const u = { f, n, start: n.start, end: n.end, local: !!wrap, defs: [], owner: null, prop: null, kind: "stmt", keep: false, guard };
    if (n.type === "FunctionDeclaration" || n.type === "ClassDeclaration") { u.kind = "decl"; u.defs = [n.id.name]; }
    else if (n.type === "VariableDeclaration") { u.kind = "decl"; u.defs = n.declarations.map((d) => d.id.name).filter(Boolean); }
    else if (n.type === "ExpressionStatement" && n.directive) u.kind = "directive";
    else if (n.type === "ExpressionStatement") {
      const l = lhs(n.expression, src); let m;
      if (/^Room\.modes\.[\w$]+$/.test(l)) u.kind = "mode";
      else if ((m = /^(?:window|self|globalThis|root)\.([\w$]+)$/.exec(l))) { u.kind = "export"; u.defs = [m[1]]; u.global = true; }
      else if ((m = /^([\w$]+)\.prototype\.([\w$]+)$/.exec(l)) || (m = /^([\w$]+)\.([\w$]+)$/.exec(l))) { u.kind = "member"; u.owner = m[1]; u.prop = m[2]; }
      else if (/^module\.exports/.test(l)) u.kind = "node";
    }
    else if (n.type === "IfStatement") {
      const t = text(n.test, src);
      if (/typeof module\b/.test(t) && !/typeof window\b/.test(t)) u.kind = "node"; // 只給測試（node）用的匯出
      else if (/^typeof window !== "undefined"$/.test(t) && !n.alternate) { const b = n.consequent.type === "BlockStatement" ? n.consequent.body : [n.consequent]; b.forEach((x) => add(x, n)); return; }
    }
    u.use = uses(n, src); list.push(u); units.push(u);
  };
  (wrap ? wrap.body.body : ast.body).forEach((n) => add(n, null));
  // 包住整個檔案的函式被呼叫時帶的參數（例如把引擎的小工具傳進去）：裡面有東西留下來，這些參數提到的名字也要在
  const args = call ? call.arguments.map((a, i) => ({ f, a, param: wrap.params[i] && wrap.params[i].name, use: uses(a, src), done: false })) : [];
  files[f] = { src, ast, wrap, list, comments, args };
}
// 其他檔案用到的名字、屬性名
const need = new Set(KEEP), props = new Set(KEEP), modeNeed = {}; // modeNeed：畫面寫到的 Room.modes.某遊戲.某資料
for (const f of consumers) {
  let s = fs.readFileSync(path.join(SRC, f), "utf8");
  if (f.endsWith(".html")) s = [...s.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1].replace("/*@@SCRIPTS*/", "")).join("\n;\n");
  const tree = parse(s, f), u = uses(tree, s); u.ids.forEach((x) => need.add(x)); u.props.forEach((x) => props.add(x));
  walk.simple(tree, { MemberExpression(n) { const m = /^Room\.modes\.([\w$]+)\.([\w$]+)$/.exec(s.slice(n.start, n.end)); if (m) (modeNeed[m[1]] = modeNeed[m[1]] || new Set()).add(m[2]); } });
}
DROP.forEach((v, x) => need.delete(x));
const tprops = new Set(); // 留下來的規則檔自己用到的屬性名
// 從用到的名字出發，把需要的每一塊標起來
const defG = {}, defL = {};
for (const u of units) for (const d of u.defs) ((u.local && !u.global ? (defL[u.f] = defL[u.f] || {}) : defG)[d] = (u.local && !u.global ? defL[u.f] : defG)[d] || []).push(u);
const queue = [];
const mark = (u, why) => { if (u.keep || u.kind === "mode" || u.kind === "node") return; u.keep = true; u.why = why; queue.push(u); };
const want = (name, from) => {
  const loc = from && defL[from.f] && defL[from.f][name];
  if (loc) return loc.forEach((u) => mark(u, from.f)); // 檔案裡自己有同名的：用的是它，不是全域那個
  if (DROP.has(name)) return;
  (defG[name] || []).forEach((u) => mark(u, from ? from.f : "網頁"));
};
for (const u of units) {
  if (u.kind !== "mode") continue;
  const src = files[u.f].src, e = u.n.expression, name = /^Room\.modes\.([\w$]+)$/.exec(text(e.left, src))[1], ask = modeNeed[name];
  if (!ask || e.right.type !== "ObjectExpression") continue;
  const keepP = e.right.properties.filter((p) => p.type === "Property" && !p.computed && ask.has(p.key.name || p.key.value) && !/Function/.test(p.value.type)); // 函式是規則，只在伺服器上
  if (!keepP.length) continue;
  u.kind = "modeData"; u.replace = "Room.modes." + name + " = { " + keepP.map((p) => text(p, src)).join(", ") + " };";
  const ids = new Set(["Room"]), pr = new Set(); keepP.forEach((p) => { const x = uses(p.value, src); x.ids.forEach((i) => ids.add(i)); x.props.forEach((i) => pr.add(i)); }); u.use = { ids, props: pr };
  mark(u, "畫面用到 " + [...ask].join("、"));
}
need.forEach((x) => want(x, null));
units.filter((u) => u.kind === "directive").forEach((u) => mark(u, ""));
let changed = true;
while (changed) {
  changed = false;
  while (queue.length) { const u = queue.pop(); u.use.ids.forEach((x) => want(x, u)); u.use.props.forEach((x) => { props.add(x); tprops.add(x); }); changed = true; }
  for (const u of units) {
    if (u.keep) continue;
    const has = (name) => ((u.local && defL[u.f] && defL[u.f][name]) || defG[name] || []).some((d) => d.keep);
    if (u.kind === "member" && has(u.owner) && (ONLY.has(u.owner) ? ONLY.get(u.owner).has(u.prop) || (!EXACT.has(u.owner) && tprops.has(u.prop)) : props.has(u.prop))) mark(u, "." + u.prop);
    // 其他句子（例如幫某張表補資料的迴圈）：它碰到的東西有留下來，它就留
    else if (u.kind === "stmt" && [...u.use.ids].some(has)) mark(u, "init");
  }
  for (const f of targets) for (const A of files[f].args) {
    if (A.done || !A.param || !files[f].list.some((u) => u.keep && u.use.ids.has(A.param))) continue; // 留下來的部分有用到這個參數，傳進來的東西才要在
    A.done = true; changed = true; A.use.ids.forEach((x) => { if (!DROP.has(x)) (defG[x] || []).forEach((u) => mark(u, f + " 的參數")); });
  }
}
// 寫出瘦身後的檔案：拿掉的那幾塊換成空白（行數不變，出錯時行號還對得上）
fs.mkdirSync(OUT, { recursive: true });
const rep = {};
for (const f of targets) {
  const { src, list, comments, wrap } = files[f]; let out = src;
  const empty = wrap && !list.some((u) => u.keep && u.kind !== "directive"); // 包在函式裡的檔案一塊都不留：整個檔案拿掉
  const cut = list.filter((u) => !u.keep).sort((a, b) => b.start - a.start);
  const kept = list.filter((u) => u.keep).map((u) => [u.start, u.end]);
  // 同一個 if (typeof window…) 裡的句子全部拿掉時，整個 if 一起拿掉
  const guards = new Map(); list.forEach((u) => { if (u.guard) guards.set(u.guard, (guards.get(u.guard) !== false) && !u.keep); });
  const spans = cut.filter((u) => !(u.guard && guards.get(u.guard))).map((u) => [u.start, u.end]).concat([...guards].filter(([, all]) => all).map(([g]) => [g.start, g.end]))
    .concat(comments.filter(([s, e]) => !kept.some(([a, b]) => s >= a && e <= b))) // 說明規則的註解也不留
    .filter(([s, e], i, L) => !L.some(([a, b], j) => j !== i && a <= s && b >= e && (a < s || b > e || j < i))).sort((a, b) => b[0] - a[0]);
  const swap = list.filter((u) => u.keep && u.replace).map((u) => [u.start, u.end, u.replace])
    .concat(files[f].args.filter((A) => !A.done).map((A) => [A.a.start, A.a.end, "0"])); // 沒用到的參數不用傳（原本的寫法在瀏覽器裡會去找不存在的東西）
  for (const [a, b, t] of spans.filter(([s, e]) => !swap.some(([x, y]) => s >= x && e <= y)).concat(swap).sort((x, y) => y[0] - x[0])) out = out.slice(0, a) + (t != null ? t : out.slice(a, b).replace(/[^\n]/g, "")) + out.slice(b);
  if (empty) out = "";
  out = out.replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n");
  for (const [name, stub] of DROP) if (list.some((u) => u.defs.includes(name) && !u.local)) out += "\nvar " + name + " = " + stub + ";\n";
  parse(out, f + "（瘦身後）");
  fs.mkdirSync(path.dirname(path.join(OUT, f)), { recursive: true }); fs.writeFileSync(path.join(OUT, f), out);
  rep[f] = { before: src.length, after: out.length, kept: list.filter((u) => u.keep && u.kind !== "directive").map((u) => (u.kind === "member" ? u.owner + "." + u.prop : u.kind === "modeData" ? u.replace.slice(0, 60) : u.defs.join(",") || u.kind) + (REPORT ? "←" + u.why : "")) };
}
fs.writeFileSync(path.join(OUT, "shake-report.json"), JSON.stringify(rep, null, 1));
const tb = Object.values(rep).reduce((a, r) => a + r.before, 0), ta = Object.values(rep).reduce((a, r) => a + r.after, 0);
console.log("規則與裁判程式：" + (tb / 1024 | 0) + " KB → 網頁只留 " + (ta / 1024 | 0) + " KB");
if (REPORT) for (const [f, r] of Object.entries(rep)) console.log(f.padEnd(20), String(r.before / 1024 | 0).padStart(4) + " → " + String(r.after / 1024 | 0).padStart(4) + " KB  ", r.kept.join(" ").slice(0, 1500));
