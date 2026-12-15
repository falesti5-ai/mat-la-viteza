/* Schimbările din 15.12.2026: o încercare la întrecere, descalificații, stele după greutate, matul zilei, colecția, apărarea, simetriile */
const test = require("node:test");
const assert = require("node:assert");
const G = require("../reguli.js");
const S = require("../sah.js");

const T = new Date(2026, 11, 15, 12).getTime();
let n = 0;
const att = o => Object.assign({id: "y" + n++, pid: "ana", sid: "ana", name: "Ana", avatar: "🦊", color: "#f00", group: "g1",
  mode: "KQR", ok: true, result: "mat", ms: 400000, moves: 12, hints: false, ts: T + n, kind: "antrenament"}, o);
const val = (aw, start) => (aw.find(a => a.note.startsWith(start)) || {}).value;
const zi = id => { for (let d = 0; d < 8; d++) { const t = T + d * 864e5; if (G.matulZilei(t) === id) return t; } };

test("categoriile (16.12.2026) și valorile tipurilor de mat", () => {
  const m = id => S.MODES.find(x => x.id === id);
  assert.deepStrictEqual(["KRR", "KQR"].map(id => m(id).sub), ["doua", "doua"]);
  assert.deepStrictEqual(["KR", "KQ"].map(id => m(id).sub), ["una", "una"]);
  assert.deepStrictEqual(["QB", "QN", "KBB", "KBN"].map(id => m(id).sub), ["dama", "dama", "usoare", "usoare"]);
  assert.deepStrictEqual(["KBB", "KBN", "KR", "QB"].map(id => m(id).poz), [1, 1, 3, 3]);
  assert.strictEqual(m("KNN").sub, undefined);
  assert.deepStrictEqual(G.COLECTIE.sort(), ["KBB", "KBN", "KQ", "KQR", "KR", "KRR", "QB", "QN"]);
});

test("V1: recordul și Fulger dau stele după greutate", () => {
  for (const [mode, v] of [["KRR", 1], ["KR", 1], ["QB", 2], ["QN", 2], ["KBB", 3], ["KBN", 5]]) {
    const t = G.matulZilei(T) === mode ? T + 864e5 : T;
    const h = [att({mode, pid: "ion", sid: "ion", ms: 500000, ts: t - 5000}), att({mode, ms: 450000, ts: t - 4000})];
    const aw = G.starsForAttempt(att({mode, ms: 1000, ts: t}), h);
    assert.strictEqual(val(aw, "Record nou"), v, mode + " record");
    assert.strictEqual(val(aw, "Fulger"), v, mode + " Fulger");
  }
});

test("V1: locurile la întrecere după greutate (1 poziție la 2 nebuni)", () => {
  const ent = (pid, total) => ({pid, sid: pid, name: pid, avatar: "🙂", color: "#000", times: [total], moves: [9], total, ok: true, ts: T});
  const c = mode => ({id: "c", mode, group: "g1", positions: [{}], open: true, ts: T, entries: ["a", "b", "c", "d"].map((p, i) => ent(p, 1000 * (i + 1)))});
  assert.deepStrictEqual(G.contestAwards(c("KR")).map(a => a.value), [3, 2, 1]);
  assert.deepStrictEqual(G.contestAwards(c("QN")).map(a => a.value), [4, 3, 2]);
  assert.deepStrictEqual(G.contestAwards(c("KBB")).map(a => a.value), [5, 4, 3]);
  assert.ok(G.contestAwards(c("KBB"))[0].note.endsWith("(1 poziție)"));
});

test("V3: matul zilei – rotație prin cele 4 maturi grele, +2 la primul mat al zilei", () => {
  const ids = new Set(); for (let d = 0; d < 4; d++) ids.add(G.matulZilei(T + d * 864e5));
  assert.deepStrictEqual([...ids].sort(), ["KBB", "KBN", "QB", "QN"]);
  const t = zi("QN"), prev = att({mode: "QN", ts: t - 30 * 864e5}); // un mat mai vechi: nu mai e primul mat
  assert.strictEqual(val(G.starsForAttempt(att({mode: "QN", ts: t}), [prev]), "Matul zilei"), 2);
  assert.strictEqual(val(G.starsForAttempt(att({mode: "QN", ts: t + 1000}), [prev, att({mode: "QN", ts: t})]), "Matul zilei"), undefined); // a doua oară azi
  assert.strictEqual(val(G.starsForAttempt(att({mode: "QB", ts: t}), [att({mode: "QB", ts: t - 9e8})]), "Matul zilei"), undefined); // alt tip
  assert.strictEqual(val(G.starsForAttempt(att({mode: "QN", ts: t, hints: true}), []), "Matul zilei"), undefined); // cu indicii
});

test("V4: colecția completă +5, o singură dată", () => {
  const altele = G.COLECTIE.filter(id => id !== "KBN").map(mode => att({mode, ts: T - 9e8}));
  assert.strictEqual(val(G.starsForAttempt(att({mode: "KBN"}), altele), "Colecția completă"), 5);
  assert.strictEqual(val(G.starsForAttempt(att({mode: "KBN"}), [...altele, att({mode: "KBN", ts: T - 9e8})]), "Colecția completă"), undefined);
  assert.strictEqual(val(G.starsForAttempt(att({mode: "KQR"}), altele.filter(a => a.mode !== "KQR")), "Colecția completă"), undefined); // îi lipsește încă KBN
});

test("întrecerea: descalificații fără loc, ordonați după cât au ajuns; încercările anulate nu contează", () => {
  const e = (pid, times, ok, o = {}) => Object.assign({pid, sid: pid, name: pid, avatar: "🙂", color: "#000", times, moves: times.map(() => 5),
    total: times.reduce((a, x) => a + x, 0), ok, ts: T + n++, result: ok ? "mat" : "pat", poz: times.length - 1}, o);
  const C = {id: "c", mode: "KQR", group: "g1", positions: [{}, {}, {}], open: true, ts: T, joined: ["a", "b", "c", "d", "x", "z"].map(pid => ({pid})), entries: [
    e("a", [1000, 1000, 1000], true), e("b", [900, 5000], false), e("c", [700], false), e("d", [800, 800, 300], false, {result: "repetare"}),
    e("z", [100, 100, 100], true, {anulata: true})]};
  assert.deepStrictEqual(G.contestRanking(C).map(x => x.pid), ["a"]);
  assert.deepStrictEqual(G.contestDisq(C).map(d => [d.pid, d.rezolvate]), [["d", 2], ["b", 1], ["c", 0], ["x", -1], ["z", -1]]);
  assert.strictEqual(G.contestDisq(C).find(d => d.pid === "x").e, null); // a pornit, fără rezultat – „Neterminat”
  assert.strictEqual(G.locuriPremiate(C), 3); // descalificații se socotesc participanți
  // după „Încă o șansă”, elevul z nu mai e participant până nu joacă din nou
  C.joined = C.joined.filter(j => j.pid !== "z");
  assert.ok(!G.participanti(C).has("z"));
});

test("simetriile: poziția întoarsă are același număr de mutări și apărarea e aceeași", () => {
  const rng = S.mulberry32(99);
  for (const id of ["KQR", "KR", "QB", "KBN"]) {
    const {b, A} = S.genPosition(S.MODES.find(m => m.id === id), rng), D = S.opp(A);
    const d0 = S.defenderMove(b, D, null);
    for (let k = 0; k < 8; k++) {
      const bk = S.symBoard(b, k);
      assert.strictEqual(S.legal(bk, A).length, S.legal(b, A).length, id + " " + k);
      assert.strictEqual(S.cage(bk, D).size, S.cage(b, D).size);
      // așa face întrecerea: regele gândește în poziția neîntoarsă, mutarea se întoarce
      const d = S.defenderMove(S.symBoard(bk, S.symInv(k)), D, null);
      assert.deepStrictEqual([S.symSq(d.from, k), S.symSq(d.to, k)], [S.symSq(d0.from, k), S.symSq(d0.to, k)]);
    }
  }
});

test("apărarea (15.12.2026): regele merge spre turnul neapărat și evită matul în 2", () => {
  const sq = n => (n.charCodeAt(1) - 49) * 8 + n.charCodeAt(0) - 97;
  const board = spec => { const b = Array(64).fill(null); let k = 0;
    for (const [s, v] of Object.entries(spec)) b[sq(s)] = {id: v === "bK" ? "dk" : v === "wK" ? "ak" : "a" + k++, t: v[1], c: v[0]}; return b; };
  // regele negru în centru; turnurile albe neapărate pe h8 și a7, regele alb departe: negrul se apropie de cel mai apropiat
  const b = board({d4: "bK", h1: "wK", h8: "wR", a7: "wR"});
  const m = S.defenderMove(b, "b", null), dist = s => Math.min(S.cheb(s, sq("h8")), S.cheb(s, sq("a7")));
  assert.ok(dist(m.to) < dist(sq("d4")), "spre turnul neapărat: " + m.to);
  // dacă are de ales, nu intră în matul în 2
  const rng = S.mulberry32(5);
  for (let i = 0; i < 60; i++) {
    const {b: p, A} = S.genPosition(S.MODES.find(x => x.id === "KQR"), rng), D = S.opp(A);
    const ms = S.legal(p, D).filter(x => !x.cap);
    if (!ms.some(x => !S.forcedMate(S.applyM(p, x), A, 2))) continue;
    const d = S.defenderMove(p, D, null);
    if (!d.cap) assert.ok(!S.forcedMate(S.applyM(p, d), A, 2));
  }
});
