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
  const aw = G.starsForAttempt(att({mode: "KQR", ms: 40000}), []);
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
test("primul mat (15.12.2026): două piese grele +1, o piesă grea +2, damă cu piesă +3, 2 nebuni +5, Nebun + Cal +10", () => {
  const T = new Date(2026, 11, 14, 12).getTime(); // 14.12: matul zilei nu e KBB
  const aw = G.starsForAttempt(att({mode: "KBB", ms: 90000, ts: T}), []);
  assert.deepStrictEqual(aw.map(a => [a.note.split(" –")[0], a.value]), [["Primul mat", 5]]); // 90 s nu e sub pragul Fulger de 90 s
  for (const [mode, v] of [["QB", 3], ["QN", 3], ["KBN", 10], ["KR", 2], ["KQ", 2], ["KRR", 1], ["KQR", 1]])
    assert.strictEqual(G.starsForAttempt(att({mode, ms: 900000}), [])[0].value, v, mode);
  assert.ok(notes(G.starsForAttempt(att({mode: "KBB", ms: 89900}), [])).includes("Fulger"));
  assert.ok(notes(G.starsForAttempt(att({mode: "KBN", ms: 149900}), [])).includes("Fulger"));
  assert.ok(!notes(G.starsForAttempt(att({mode: "KBN", ms: 150000}), [])).includes("Fulger"));
  assert.deepStrictEqual(G.PRAG, {KQ: 25000, KQR: 15000, KRR: 20000, KR: 35000, QB: 30000, QN: 40000, KBB: 90000, KBN: 150000});
});
test("Fulger o singură dată pe tip", () => {
  const h = [att({ms: 15000})];
  assert.ok(!notes(G.starsForAttempt(att({ms: 14000}), h)).includes("Fulger"));
});
/* seriile zilei (29.11.2026) */
const seq = modes => modes.map((m, i) => typeof m === "string" ? att({mode: m, ts: NOW - 10000 + i}) : Object.assign(att({ts: NOW - 10000 + i}), m));
const serieStars = (h, a) => G.starsForAttempt(Object.assign(att({ts: NOW}), a), h).filter(x => /^Seria/.test(x.note)).map(x => [x.note.split(" –")[0], x.value]);
test("seria grea: 5 maturi cu cel puțin 3 tipuri grele → +2", () => {
  assert.deepStrictEqual(serieStars(seq(["KR", "KR", "KQ", "KQ"]), {mode: "KRR"}), [["Seria pieselor grele", 2]]);
  assert.deepStrictEqual(serieStars(seq(["KR", "KR", "KQ", "KQ"]), {mode: "KQ"}), []); // doar 2 tipuri
  assert.deepStrictEqual(serieStars(seq(["KR", "KR", "KR", "KR"]), {mode: "KR"}), []);  // vechea „serie de 5” nu mai dă stea
  // fereastra glisantă: ultimele 5 trebuie să aibă 3 tipuri
  assert.deepStrictEqual(serieStars(seq(["KQ", "KR", "KR", "KR", "KR", "KRR"]), {mode: "KR"}), []);
  assert.deepStrictEqual(serieStars(seq(["KR", "KR", "KR", "KR", "KQ"]), {mode: "KRR"}), [["Seria pieselor grele", 2]]); // 6 maturi, ultimele 5 au 3 tipuri
});
test("seria mixtă (+3) și seria ușoară (+10) cer amândouă tipurile", () => {
  assert.deepStrictEqual(serieStars(seq(["QB", "QB", "QB", "QB"]), {mode: "QN"}), [["Seria mixtă", 3]]);
  assert.deepStrictEqual(serieStars(seq(["QB", "QB", "QB", "QB"]), {mode: "QB"}), []);
  assert.deepStrictEqual(serieStars(seq(["KBN", "KBB", "KBB", "KBB"]), {mode: "KBB"}), [["Seria pieselor ușoare", 10]]);
});
test("un mat din altă serie nu rupe seria; greșeala sau indiciile din seria ei o rup", () => {
  assert.deepStrictEqual(serieStars(seq(["KR", "QB", "KQ", "KBB", "KQ", "KR"]), {mode: "KRR"}), [["Seria pieselor grele", 2]]);
  assert.deepStrictEqual(serieStars(seq(["KR", "KQ", {mode: "KQ", ok: false, result: "pat"}, "KRR", "KQ"]), {mode: "KR"}), []);
  assert.deepStrictEqual(serieStars(seq(["KR", "KQ", {mode: "KQ", hints: true}, "KRR", "KQ"]), {mode: "KR"}), []);
  // greșeala la alt tip de serie nu o rupe
  assert.deepStrictEqual(serieStars(seq(["KR", "KQ", {mode: "QB", ok: false, result: "pierdut"}, "KRR", "KQ"]), {mode: "KR"}), [["Seria pieselor grele", 2]]);
});
test("o serie de fiecare fel pe zi; maturile de ieri nu intră", () => {
  const h = seq(["KR", "KQ", "KRR", "KR", "KQ", "KRR", "KQR", "KR", "KQ"]); // seria grea luată deja la al 5-lea
  assert.deepStrictEqual(serieStars(h, {mode: "KRR"}), []);
  const s = G.serie([...h, att({mode: "KRR", ts: NOW})], "ana", "grele", NOW);
  assert.strictEqual(s.luata, true);
  const ieri = seq(["KR", "KQ", "KRR", "KR"]).map(a => Object.assign(a, {ts: a.ts - DAY}));
  assert.deepStrictEqual(serieStars(ieri, {mode: "KQ"}), []);
  // starea pentru afișare
  assert.deepStrictEqual(G.serie(seq(["KR", "KR", "QB"]), "ana", "grele", NOW), {maturi: 2, tipuri: 1, trebuie: 3, luata: false, luataAcum: false});
  // întrecerile și copiii scriși de mână nu intră
  assert.deepStrictEqual(serieStars(seq(["KR", "KQ", "KRR", "KR"]).map(a => Object.assign(a, {kind: "intrecere"})), {mode: "KQ"}), []);
  assert.deepStrictEqual(serieStars(seq(["KR", "KQ", "KRR", "KR"]), {mode: "KQ", sid: null}), []);
});

const contest = entries => ({id: "c1", mode: "KR", group: "g1", positions: [], open: true, ts: NOW, entries});
const ent = (pid, total, ok = true, sid = pid) => ({pid, sid, name: pid, avatar: "🙂", color: "#000", times: [total / 3, total / 3, total / 3], moves: [5, 5, 5], total, ok, ts: NOW});
test("întrecerea: cel mai bun total pe copil, 3-2-1 stele", () => {
  const c = contest([ent("a", 90000), ent("b", 60000), ent("a", 50000), ent("c", 70000), ent("d", 80000), ent("e", 10000, false)]);
  assert.deepStrictEqual(G.contestRanking(c).map(e => e.pid), ["a", "b", "c", "d"]);
  const aw = G.contestAwards(c);
  assert.deepStrictEqual(aw.map(a => [a.sid, a.value, a.rid]), [["a", 3, "mlvI"], ["b", 2, "mlvI"], ["c", 1, "mlvI"]]);
});
test("ultimul participant nu ia stea: 1 copil – nimic, 2 – doar locul 1, 3 – locurile 1 și 2", () => {
  assert.deepStrictEqual(G.contestAwards(contest([ent("a", 9000)])).map(a => a.value), []);
  assert.deepStrictEqual(G.contestAwards(contest([ent("a", 9000), ent("b", 9500)])).map(a => [a.sid, a.value]), [["a", 1]]); // în doi: stelele de duel (25.12.2026)
  assert.deepStrictEqual(G.contestAwards(contest([ent("a", 9000), ent("b", 9500), ent("c", 9900)])).map(a => a.value), [3, 2]);
  assert.deepStrictEqual(G.contestAwards(contest([])), []);
  // participă și cine a pornit, dar n-a terminat (joined), sau a greșit
  const c = contest([ent("a", 9000), ent("b", 9500, false)]); c.joined = [{pid: "a"}, {pid: "b"}, {pid: "c"}];
  assert.strictEqual(G.participanti(c).size, 3);
  assert.strictEqual(G.locuriPremiate(c), 1); // 25.12.2026: „c” n-a terminat, deci nu e adversar real
  assert.deepStrictEqual(G.contestAwards(c).map(a => [a.sid, a.value]), [["a", 1]]); // doar „a” s-a clasat, în doi
  c.faraStele = true;
  assert.deepStrictEqual(G.contestAwards(c), []);
});
test("cel mult 10 întreceri pe zi pentru un elev; întrecerile cu stele se socotesc pe fiecare tip (2 la două piese grele, 3 celelalte)", () => {
  const mk = (o, e) => Object.assign(contest(e || []), {id: Math.random()}, o);
  const list = [mk({joined: [{pid: "a"}]}), mk({}, [ent("a", 9000)]), mk({ts: NOW - DAY, joined: [{pid: "a"}]}), mk({cancelled: true, joined: [{pid: "a"}]})];
  assert.strictEqual(G.intreceriAzi(list, "a", NOW), 2); // ieri și cea anulată nu se numără
  assert.strictEqual(G.MAX_INTRECERI, 10);
  const pr = [mk({open: false, stele: 6}), mk({open: false, stele: 0}), mk({open: false}, [ent("a", 1)]), mk({open: false, group: "g2", stele: 6}), mk({stele: 6}),
    mk({open: false, stele: 6, mode: "QB"})];
  const M = pr[0].mode;
  assert.strictEqual(G.premiateAzi(pr, "g1", M, NOW), 2); // fără stele, altă grupă, încă deschisă, alt tip – nu se numără
  assert.strictEqual(G.premiateAzi(pr, "g1", "QB", NOW), 1);
  assert.deepStrictEqual(["KRR", "KQR", "KR", "KQ", "QB", "QN", "KBB", "KBN"].map(G.limPremiate), [2, 2, 3, 3, 3, 3, 3, 3]);
});
test("întrecerea închisă nu se mai premiază", () => {
  const c = contest([ent("a", 9000)]); c.open = false;
  assert.deepStrictEqual(G.contestAwards(c), []);
});
test("„alt nume” joacă în afara clasamentului: nu ocupă loc și nu e adversar (27.12.2026)", () => {
  const c = contest([ent("n:ion", 1000, true, null), ent("b", 2000), ent("c", 3000)]);
  assert.deepStrictEqual(G.contestAwards(c).map(a => [a.sid, a.value]), [["b", 1]]);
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
