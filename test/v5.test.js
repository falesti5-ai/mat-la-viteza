/* Schimbările din 25.12.2026: adversar real, duelul în doi, insigna „Stăpânit”, treptele (stelele), clasamentul cu procente */
const test = require("node:test");
const assert = require("node:assert");
const G = require("../reguli.js");
const Copie = require("../copie.js");

const T = new Date(2026, 11, 25, 12).getTime();
let n = 0;
const att = o => Object.assign({id: "z" + n, pid: "ana", sid: "ana", name: "Ana", avatar: "🦊", color: "#f00", group: "g1",
  mode: "KRR", ok: true, result: "mat", ms: 400000, moves: 12, hints: false, ts: T + n++, kind: "antrenament"}, o);
const ent = (pid, o = {}) => Object.assign({pid, sid: pid, name: pid, avatar: "🙂", color: "#000", times: [1000, 1000, 1000], moves: [6, 6, 6], total: 3000 + n, ok: true, ts: T + n++, result: "mat", poz: 2}, o);
const C = (mode, entries, o = {}) => Object.assign({id: "c", mode, group: "g1", positions: [{}, {}, {}], open: true, ts: T, entries, joined: entries.map(e => ({pid: e.pid}))}, o);
const val = c => G.contestAwards(c).map(a => [a.sid, a.value]);
const fail = (pid, result, times, moves) => ent(pid, {ok: false, result, times, moves, poz: times.length - 1});

test("adversar real: renunțarea înainte de 5 mutări și „neterminat” nu se numără; greșeala rapidă se numără", () => {
  assert.deepStrictEqual(val(C("QN", [ent("a"), fail("b", "renunt", [2100], [0])])), []);                 // singur de fapt
  assert.deepStrictEqual(val(C("QN", [ent("a"), fail("b", "renunt", [9000], [4])])), []);
  assert.deepStrictEqual(val(C("QN", [ent("a"), fail("b", "renunt", [9000], [5])])), [["a", 2]]);
  assert.deepStrictEqual(val(C("QN", [ent("a"), fail("b", "renunt", [25000, 2000], [9, 0])])), [["a", 2]]); // a rezolvat o poziție
  assert.deepStrictEqual(val(C("QN", [ent("a"), fail("b", "pierdut", [4000], [1])])), [["a", 2]]);         // începător
  const neterminat = C("QN", [ent("a")]); neterminat.joined.push({pid: "b"});
  assert.deepStrictEqual(val(neterminat), []);
  // al treilea care renunță imediat nu mai aduce stele locului 2
  assert.deepStrictEqual(val(C("KRR", [ent("a"), ent("b"), fail("c", "renunt", [100], [0])])), [["a", 1]]);
});
test("duelul în doi: 1 la piese grele, 2 la damă + piesă ușoară, 3 la piese ușoare; de la 3 – ca înainte", () => {
  for (const [m, v] of [["KRR", 1], ["KQR", 1], ["KR", 1], ["KQ", 1], ["QB", 2], ["QN", 2], ["KBB", 3], ["KBN", 3]])
    assert.deepStrictEqual(val(C(m, [ent("a"), ent("b")])), [["a", v]], m);
  assert.deepStrictEqual(val(C("KQ", [ent("a"), ent("b"), ent("c")])), [["a", 3], ["b", 2]]);
  assert.deepStrictEqual(val(C("KQ", [ent("a"), ent("b"), ent("c"), ent("d")])), [["a", 3], ["b", 2], ["c", 1]]);
  assert.deepStrictEqual(val(C("KQ", [ent("a"), ent("b"), ent("c")], {faraStele: true})), []);
});
test("insigna 🎓: 20 din ultimele 25 fără indicii, doar la două piese grele; +2 o singură dată; rămâne", () => {
  const mk = (ok, bad, o = {}) => [...Array(bad).fill(0).map(() => att({ok: false, result: "pat", ...o})), ...Array(ok).fill(0).map(() => att(o))];
  assert.strictEqual(G.stap(mk(19, 0), "ana", "KRR").are, false);
  assert.strictEqual(G.stap(mk(20, 0), "ana", "KRR").are, true);
  assert.strictEqual(G.stap(mk(20, 40), "ana", "KRR").are, true);            // greșelile vechi nu mai contează
  assert.strictEqual(G.stap(mk(30, 0, {hints: true}), "ana", "KRR").are, false);
  assert.strictEqual(G.stap(mk(30, 0, {mode: "KR"}), "ana", "KR").are, false);
  const des = []; for (let i = 0; i < 60; i++) des.push(att(i % 4 ? {} : {ok: false, result: "pat"})); // 75%
  assert.strictEqual(G.stap(des, "ana", "KRR").are, false);
  assert.strictEqual(G.stap([...mk(20, 0), ...mk(0, 25)], "ana", "KRR").are, true);
  const h = mk(19, 3), st = (a, hh) => G.starsForAttempt(a, hh).filter(x => x.tip === "stapanit").map(x => x.value);
  const a20 = att({}); assert.deepStrictEqual(st(a20, h), [2]);
  assert.deepStrictEqual(st(att({}), [...h, Object.assign(a20, {stapanit: true})]), []);
  assert.deepStrictEqual(st(att({}), mk(25, 0)), [2]); // îndeplinea condiția dinainte de regulă: +2 la următorul mat
  // la întrecere: 1 stea la tipul stăpânit, celelalte tipuri neschimbate
  const c4 = m => C(m, [ent("ana"), ent("b"), ent("c"), ent("d")]);
  assert.deepStrictEqual(G.contestAwards(c4("KRR"), mk(20, 0)).map(a => a.value), [1, 2, 1]);
  assert.deepStrictEqual(G.contestAwards(c4("KQ"), mk(20, 0)).map(a => a.value), [3, 2, 1]);
});
test("treptele: +1 și +2 o singură dată, fără indicii; nu intră în recorduri, serii, insignă și tabel", () => {
  const tr = (treapta, o = {}) => att({kind: "treapta", treapta, mode: "KBB", ...o}), v = (a, h) => G.starsForTreapta(a, h).map(x => x.value);
  assert.deepStrictEqual([v(tr(1), []), v(tr(2), [])], [[1], [2]]);
  assert.deepStrictEqual(v(tr(1), [tr(1)]), []);
  assert.deepStrictEqual(v(tr(1), [tr(2), tr(1, {mode: "KBN"}), tr(1, {hints: true}), tr(1, {pid: "ion"}), tr(1, {ok: false})]), [1]);
  assert.deepStrictEqual([v(tr(1, {hints: true}), []), v(tr(1, {ok: false}), []), v(tr(1, {sid: null}), [])], [[], [], []]);
  assert.strictEqual(G.serie([tr(1), tr(2)], "ana", "usoare", T).maturi, 0);
  const csv = Copie.csv({attempts: [tr(1)], contests: []}, null, T);
  assert.ok(!csv.includes("2 Nebuni"), "treptele nu intră în tabelul pentru Excel");
});
test("clasamentul: maturi, procent, elevii fără mat la sfârșit; totalul pe toate tipurile", () => {
  const h = [att({ms: 9000}), att({ok: false}), att({ms: 8000, hints: true}), att({pid: "b", ms: 7000}), ...[1, 2].map(() => att({pid: "c", ok: false})), att({pid: "c", mode: "KQ"})];
  const r = G.ranking(h, "KRR", "all", T, true);
  assert.deepStrictEqual(r.map(x => [x.a.pid, x.mats, x.hintMats, x.tries, x.pct, !!x.fara]), [["b", 1, 0, 1, 100, false], ["ana", 2, 1, 3, 67, false], ["c", 0, 0, 2, 0, true]]);
  assert.strictEqual(G.ranking(h, "KRR", "all", T).length, 2);
  assert.deepStrictEqual(G.totaluri(h, "all", T).map(x => [x.a.pid, x.mats, x.tries, x.pct, x.tipuri]), [["ana", 2, 3, 67, 1], ["b", 1, 1, 100, 1], ["c", 1, 3, 33, 1]]);
});
