const test = require("node:test");
const assert = require("node:assert");
const G = require("../reguli.js");

const DAY = 864e5;
const NOW = new Date(2026, 10, 22, 12, 0).getTime(); // duminică 22.11.2026
let n = 0;
const att = o => Object.assign({id: "x" + n++, pid: "ana", sid: "ana", name: "Ana", avatar: "🦊", color: "#f00", group: "g1",
  mode: "KQ", ok: true, result: "mat", ms: 40000, moves: 12, hints: false, ts: NOW - 1000 + n, kind: "antrenament"}, o);
const notes = aw => aw.map(a => a.note.split(" –")[0].split(",")[0]);

test("încercarea cu indicii nu primește stele", () => {
  assert.deepStrictEqual(G.starsForAttempt(att({hints: true, ms: 1000}), []), []);
});
test("copilul scris de mână (fără sid) nu primește stele", () => {
  assert.deepStrictEqual(G.starsForAttempt(att({sid: null, pid: "n:ion"}), []), []);
});
test("primul mat la un tip", () => {
  const aw = G.starsForAttempt(att({}), []);
  assert.deepStrictEqual(notes(aw), ["Primul mat"]);
  assert.ok(aw.every(a => a.rid === "mlvR" && a.value === 1 && a.sid === "ana"));
});
test("primul mat fără indicii după exersare cu indicii (se dă împreună cu primul mat)", () => {
  const h = [att({hints: true})];
  assert.deepStrictEqual(notes(G.starsForAttempt(att({}), h)).sort(), ["Primul mat", "Primul mat fără indicii"].sort());
});
test("al doilea mat obișnuit nu primește nimic", () => {
  assert.deepStrictEqual(G.starsForAttempt(att({ms: 41000}), [att({})]), []);
});
test("record nou al grupei", () => {
  const h = [att({pid: "mihai", sid: "mihai", ms: 30000}), att({})];
  assert.deepStrictEqual(notes(G.starsForAttempt(att({ms: 29000}), h)), ["Record nou al grupei"]);
  // recordul altei grupe nu contează
  const h2 = [att({pid: "ion", sid: "ion", group: "g2", ms: 10000}), att({})];
  assert.deepStrictEqual(notes(G.starsForAttempt(att({ms: 29000}), h2)), ["Record nou al grupei"]);
  // recordul cu indicii nu contează ca record
  const h3 = [att({pid: "mihai", sid: "mihai", ms: 5000, hints: true}), att({ms: 30000})];
  assert.deepStrictEqual(notes(G.starsForAttempt(att({ms: 29000}), h3)), ["Record nou al grupei"]);
});
test("Fulger: pragul este strict", () => {
  assert.ok(notes(G.starsForAttempt(att({ms: 24999}), [att({})])).includes("Fulger"));
  assert.ok(!notes(G.starsForAttempt(att({ms: 25000}), [att({ms: 25500})])).includes("Fulger"));
  assert.deepStrictEqual([G.PRAG.KQ, G.PRAG.KQR, G.PRAG.KRR, G.PRAG.KR], [25000, 15000, 20000, 35000]);
});
test("Fulger după mărirea pragului: cine a avut 22 s (sub pragul vechi de 20 s nu) primește acum", () => {
  // încercare veche, fără câmpul „fulger”, 22 s la damă: nu luase Fulger
  assert.ok(notes(G.starsForAttempt(att({ms: 23000}), [att({ms: 22000})])).includes("Fulger"));
  // încercare veche de 18 s: luase deja Fulger
  assert.ok(!notes(G.starsForAttempt(att({ms: 17000}), [att({ms: 18000})])).includes("Fulger"));
  // încercare nouă marcată
  assert.ok(!notes(G.starsForAttempt(att({ms: 17000}), [att({ms: 24000, fulger: true})])).includes("Fulger"));
  assert.ok(notes(G.starsForAttempt(att({ms: 17000}), [att({ms: 24000, fulger: false})])).includes("Fulger"));
});
test("primul mat: +2 la damă cu piesă, +3 la 2 nebuni, +10 la Nebun + Cal", () => {
  const aw = G.starsForAttempt(att({mode: "KBB", ms: 90000}), []);
  assert.deepStrictEqual(aw.map(a => [a.note.split(" –")[0], a.value]), [["Primul mat", 3]]); // 90 s nu e sub pragul Fulger de 90 s
  assert.strictEqual(G.starsForAttempt(att({mode: "QB", ms: 90000}), [])[0].value, 2);
  assert.strictEqual(G.starsForAttempt(att({mode: "QN", ms: 90000}), [])[0].value, 2);
  assert.strictEqual(G.starsForAttempt(att({mode: "KBN", ms: 900000}), [])[0].value, 10);
  assert.strictEqual(G.starsForAttempt(att({mode: "KR", ms: 90000}), [])[0].value, 1);
  assert.ok(notes(G.starsForAttempt(att({mode: "KBB", ms: 89900}), [])).includes("Fulger"));
  assert.ok(notes(G.starsForAttempt(att({mode: "KBN", ms: 149900}), [])).includes("Fulger"));
  assert.ok(!notes(G.starsForAttempt(att({mode: "KBN", ms: 150000}), [])).includes("Fulger"));
  assert.deepStrictEqual(G.PRAG, {KQ: 25000, KQR: 15000, KRR: 20000, KR: 35000, QB: 30000, QN: 40000, KBB: 90000, KBN: 150000});
});
test("Fulger o singură dată pe tip", () => {
  const h = [att({ms: 15000})];
  assert.ok(!notes(G.starsForAttempt(att({ms: 14000}), h)).includes("Fulger"));
});
test("serie de 5 maturi la rând, ruptă de o greșeală", () => {
  const h = [att({}), att({ok: false, result: "pat"}), att({}), att({}), att({}), att({})];
  assert.ok(notes(G.starsForAttempt(att({}), h)).includes("Serie de 5 maturi"));
  const h2 = [att({}), att({}), att({}), att({hints: true}), att({})];
  assert.ok(!notes(G.starsForAttempt(att({}), h2)).includes("Serie de 5 maturi"));
  const h9 = Array.from({length: 9}, () => att({}));
  assert.ok(notes(G.starsForAttempt(att({}), h9)).includes("Serie de 5 maturi"));
});

const contest = entries => ({id: "c1", mode: "KR", group: "g1", positions: [], open: true, ts: NOW, entries});
const ent = (pid, total, ok = true, sid = pid) => ({pid, sid, name: pid, avatar: "🙂", color: "#000", times: [total / 3, total / 3, total / 3], moves: [5, 5, 5], total, ok, ts: NOW});
test("întrecerea: cel mai bun total pe copil, 3-2-1 stele", () => {
  const c = contest([ent("a", 90000), ent("b", 60000), ent("a", 50000), ent("c", 70000), ent("d", 80000), ent("e", 10000, false)]);
  assert.deepStrictEqual(G.contestRanking(c).map(e => e.pid), ["a", "b", "c", "d"]);
  const aw = G.contestAwards(c);
  assert.deepStrictEqual(aw.map(a => [a.sid, a.value, a.rid]), [["a", 3, "mlvI"], ["b", 2, "mlvI"], ["c", 1, "mlvI"]]);
});
test("întrecerea cu mai puțin de 3 copii", () => {
  assert.deepStrictEqual(G.contestAwards(contest([ent("a", 9000)])).map(a => a.value), [3]);
  assert.deepStrictEqual(G.contestAwards(contest([])), []);
});
test("întrecerea închisă nu se mai premiază", () => {
  const c = contest([ent("a", 9000)]); c.open = false;
  assert.deepStrictEqual(G.contestAwards(c), []);
});
test("copilul fără Ligă ocupă locul, dar nu primește stele", () => {
  const c = contest([ent("n:ion", 1000, true, null), ent("b", 2000)]);
  assert.deepStrictEqual(G.contestAwards(c).map(a => [a.sid, a.value]), [["b", 2]]);
});

test("progresul săptămânii", () => {
  const old = NOW - 14 * DAY;
  const list = [
    att({pid: "ana", ms: 60000, ts: old}), att({pid: "ana", ms: 30000, ts: NOW - 3600e3}),          // 50%
    att({pid: "mihai", sid: "mihai", ms: 40000, ts: old}), att({pid: "mihai", sid: "mihai", ms: 36000, ts: NOW - 3600e3}), // 10%
    att({pid: "ion", sid: "ion", ms: 20000, ts: NOW - 3600e3}),                                     // fără record vechi
    att({pid: "dan", sid: "dan", group: "g2", ms: 90000, ts: old}), att({pid: "dan", sid: "dan", group: "g2", ms: 10000, ts: NOW - 3600e3}),
  ];
  const p = G.weeklyProgress(list, "g1", NOW);
  assert.deepStrictEqual(p.map(x => x.pid), ["ana", "mihai"]);
  assert.strictEqual(Math.round(p[0].pct * 100), 50);
});

test("clasamentul de antrenament: cel mai bun timp și numărul de încercări", () => {
  const list = [att({ms: 50000}), att({ms: 30000}), att({ok: false, result: "pat"}), att({pid: "b", ms: 40000}), att({mode: "KR", ms: 1000})];
  const r = G.ranking(list, "KQ", "today", NOW);
  assert.deepStrictEqual(r.map(x => [x.a.pid, x.a.ms, x.tries]), [["ana", 30000, 3], ["b", 40000, 1]]);
});

test("timpii se compară la zecimi, cum se văd pe ecran (27.11.2026)", () => {
  // recordul grupei 0:44.1 (44 180 ms al lui Ion); Ana face 44 120 ms → tot 0:44.1: egal, nu record
  const ion = att({pid: "ion", sid: "ion", name: "Ion", ms: 44180, ts: NOW - 5000});
  const h = [att({ms: 50000, ts: NOW - 9000}), ion];
  assert.ok(!notes(G.starsForAttempt(att({ms: 44120}), h)).includes("Record nou al grupei"));
  assert.ok(notes(G.starsForAttempt(att({ms: 44099}), h)).includes("Record nou al grupei"));
  // la zecimi egale, în clasament e primul cel care a făcut timpul mai devreme
  const rk = G.ranking([...h, att({ms: 44120, ts: NOW})], "KQ", "all", NOW);
  assert.deepStrictEqual(rk.map(r => r.a.pid), ["ion", "ana"]);
  // Fulger la Rege + Damă (25 s): 0:24.9 da, 0:25.0 nu
  const f = ms => notes(G.starsForAttempt(att({ms, mode: "KQ"}), [att({ms: 60000, ts: NOW - 9000})])).includes("Fulger");
  assert.strictEqual(f(24999), true);
  assert.strictEqual(f(25040), false);
});
test("întrecerea: la total egal (la zecimi) câștigă cel cu mai puține mutări", () => {
  const e = (pid, total, moves, ts) => ({pid, sid: pid, name: pid, ok: true, total, times: [total], moves, ts});
  const C = {entries: [e("a", 60150, [10, 10, 10], 1), e("b", 60110, [9, 10, 10], 2), e("c", 59990, [20, 20, 20], 3)]};
  assert.deepStrictEqual(G.contestRanking(C).map(x => x.pid), ["c", "b", "a"]);
});
