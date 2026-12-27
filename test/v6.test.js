/* Schimbările din 27.12.2026: victorii repetate, limita de 50 de maturi, insigne noi, oaspeți, „alt nume”, prezența */
const test = require("node:test");
const assert = require("node:assert");
const G = require("../reguli.js");

const T = new Date(2026, 11, 27, 12).getTime(), MIN = 60000;
let n = 0;
const att = o => Object.assign({id: "y" + n, pid: "ana", sid: "ana", name: "Ana", avatar: "🦊", color: "#f00", group: "g1",
  mode: "KRR", ok: true, result: "mat", ms: 400000, moves: 12, hints: false, ts: T + n++, kind: "antrenament"}, o);
const ent = (pid, o = {}) => Object.assign({pid, sid: pid, name: pid, avatar: "🙂", color: "#000", times: [1000, 1000, 1000], moves: [6, 6, 6], total: 3000 + 100 * n, ok: true, ts: T + n++, result: "mat", poz: 2}, o);
const C = (mode, entries, o = {}) => Object.assign({id: "c", mode, group: "g1", positions: [{}, {}, {}], open: true, ts: T, entries, joined: entries.map(e => ({pid: e.pid, ts: T}))}, o);
const val = (c, a, cs) => G.contestAwards(c, a, cs).map(x => [x.sid, x.value]);
const mk = (ok, bad, o = {}) => [...Array(bad).fill(0).map(() => att({ok: false, result: "pat", ...o})), ...Array(ok).fill(0).map(() => att(o))];

test("victorii repetate: toate stelele, jumătate (rotunjit în sus), apoi 1; pe tip, pe zi și pe elev", () => {
  const luat = (pid, o = {}) => C("QN", [], {open: false, premii: {[pid]: 4}, ...o}), c = (m = "QN") => C(m, [ent("ana"), ent("b"), ent("c"), ent("d")]);
  assert.deepStrictEqual(val(c(), [], []), [["ana", 4], ["b", 3], ["c", 2]]);
  assert.deepStrictEqual(val(c(), [], [luat("ana")]), [["ana", 2], ["b", 3], ["c", 2]]);
  assert.deepStrictEqual(val(c(), [], [luat("ana"), luat("ana")]), [["ana", 1], ["b", 3], ["c", 2]]);
  assert.deepStrictEqual(val(c(), [], [luat("ana"), luat("ana"), luat("ana"), luat("b")]), [["ana", 1], ["b", 2], ["c", 2]]);
  for (const x of [luat("ana", {mode: "KQ"}), luat("ana", {ts: T - 864e5}), luat("ana", {cancelled: true}), luat("ana", {premii: {ana: 0}}), luat("ana", {premii: undefined})])
    assert.strictEqual(val(c(), [], [x])[0][1], 4);
  assert.deepStrictEqual([1, 2, 3, 4, 5].map(v => [0, 1, 2, 3].map(k => G.repetat(v, k))), [[1, 1, 1, 1], [2, 1, 1, 1], [3, 2, 1, 1], [4, 2, 1, 1], [5, 3, 1, 1]]);
  assert.ok(G.contestAwards(c(), [], [luat("ana")])[0].note.endsWith("· a 2-a oară azi"));
});
test("insigna: +2 la două piese grele, +3 la o piesă grea, +4 la damă + piesă ușoară", () => {
  for (const [m, v] of [["KRR", 2], ["KQR", 2], ["KR", 3], ["KQ", 3], ["QB", 4], ["QN", 4]])
    assert.deepStrictEqual(G.starsForAttempt(att({mode: m}), mk(19, 0, {mode: m})).filter(a => a.tip === "stapanit").map(a => a.value), [v], m);
  assert.deepStrictEqual(["KBB", "KBN"].map(G.poateStapani), [false, false]);
});
test("insigna rămâne sub 80%, iar 50 de maturi limitează podiumul la 1 stea și fără insignă", () => {
  const c = () => C("QN", [ent("ana"), ent("b"), ent("c")]), q = {mode: "QN"};
  const cade = [...mk(20, 0, q), ...mk(0, 60, q)];
  assert.strictEqual(G.stap(cade, "ana", "QN").are, true); assert.strictEqual(val(c(), cade)[0][1], 1);
  const slab = k => mk(k, 60, q); // sub 80% tot timpul
  assert.strictEqual(G.stap(slab(50), "ana", "QN").are, false);
  assert.deepStrictEqual([val(c(), slab(49))[0][1], val(c(), slab(50))[0][1]], [4, 1]);
  assert.strictEqual(val(C("KBB", [ent("ana"), ent("b"), ent("c")]), mk(60, 60, {mode: "KBB"}))[0][1], 5); // la piese ușoare nu e limită
});
test("oaspetele din altă grupă e adversar și ocupă locul, dar nu ia stele; „alt nume” joacă în afara clasamentului", () => {
  assert.deepStrictEqual(val(C("QN", [ent("pavel", {sid: null, oaspete: true}), ent("ana"), ent("b")])), [["ana", 3]]);
  assert.deepStrictEqual(val(C("QN", [ent("ana"), ent("pavel", {sid: null, oaspete: true})])), [["ana", 2]]);
  assert.deepStrictEqual(val(C("QN", [ent("ana"), ent("n:profesor", {sid: null})])), []);
  assert.deepStrictEqual(val(C("QN", [ent("n:profesor", {sid: null}), ent("ana"), ent("b")])), [["ana", 2]]); // locul 1 dintre elevi, în doi
  // limita pe zi: și întrecerile jucate ca oaspete
  assert.strictEqual(G.intreceriAzi([C("QN", [ent("ana")]), C("QN", [ent("ana", {sid: null, oaspete: true})], {group: "g2"})], "ana", T), 2);
});
test("fără prezență întrecerea nu dă stele", () => {
  assert.deepStrictEqual(val(C("QN", [ent("ana"), ent("b"), ent("c")], {faraPrezenta: true})), []);
});
test("prezența: fara, absent, plecat, pauza după 45 de minute, prezent", () => {
  const db = (z, o = {}) => Object.assign({attempts: [], contests: [], prezente: z ? {[G.ziua(T)]: z} : undefined}, o), s = (d, min, ev = []) => G.starePrezenta(d, ev, "ana", T + min * MIN);
  const aici = {ana: {prima: T, ts: T}};
  assert.strictEqual(s(db(null), 1), "fara");
  assert.strictEqual(s({attempts: [], contests: [], prezente: {[G.ziua(T - 864e5)]: aici}}, 1), "fara"); // prezența de ieri nu e bună azi
  assert.strictEqual(s(db({ion: {ts: T}}), 1), "absent");
  assert.strictEqual(s(db({ana: {ts: T, plecat: T + MIN}}), 2), "plecat");
  assert.deepStrictEqual([s(db(aici), 45), s(db(aici), 46)], ["prezent", "pauza"]);
  const a = min => att({ts: T + min * MIN}), ev = (min, rid = "ans") => ({sid: "ana", rid, ts: T + min * MIN});
  assert.strictEqual(s(db(aici, {attempts: [a(40), a(80)]}), 120), "prezent");
  assert.strictEqual(s(db(aici, {attempts: [a(50)]}), 51), "pauza");                 // un joc după pauză nu o anulează
  assert.strictEqual(s(db(aici), 60, [ev(55)]), "prezent");                          // steaua dată de profesor – da
  assert.strictEqual(s(db(aici), 60, [ev(55, "mlvI")]), "pauza");                    // stelele aplicației – nu
  assert.strictEqual(s(db({ana: {prima: T, ts: T + 60 * MIN}}), 61), "prezent");     // confirmat cu PIN
  assert.strictEqual(s(db(aici, {contests: [C("QN", [], {joined: [{pid: "ana", ts: T + 30 * MIN}]})]}), 70), "prezent");
});
test("numele scris de mână: se recunoaște elevul din listă", () => {
  const e = ["Ana Călin", "Ion Pîslaru", "Ana Rusu"].map((name, id) => ({id, name})), k = v => G.eleviCuNumele(e, v).map(x => x.id);
  assert.deepStrictEqual([k("ANA"), k("ana calin"), k("Pislaru ion"), k("Ana Munteanu"), k("PROFESOR"), k("  "), k("12")], [[0, 2], [0], [1], [], [], [], []]);
});
