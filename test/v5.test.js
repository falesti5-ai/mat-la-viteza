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

test("adversar real: o poziție rezolvată sau cel puțin 5 mutări, oricum s-a terminat (27.12.2026)", () => {
  assert.deepStrictEqual(val(C("QN", [ent("a"), fail("b", "renunt", [2100], [0])])), []);                 // singur de fapt
  assert.deepStrictEqual(val(C("QN", [ent("a"), fail("b", "renunt", [9000], [4])])), []);
  assert.deepStrictEqual(val(C("QN", [ent("a"), fail("b", "renunt", [9000], [5])])), [["a", 2]]);
  assert.deepStrictEqual(val(C("QN", [ent("a"), fail("b", "renunt", [25000, 2000], [9, 0])])), [["a", 2]]); // a rezolvat o poziție
  assert.deepStrictEqual(val(C("QN", [ent("a"), fail("b", "pierdut", [2500], [1])])), []);                 // adversar de formă
  assert.deepStrictEqual(val(C("QN", [ent("a"), fail("b", "pat", [4000], [4])])), []);
  assert.deepStrictEqual(val(C("QN", [ent("a"), fail("b", "pierdut", [9000], [5])])), [["a", 2]]);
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
test("insigna 🎓: cel puțin 20 de maturi și 80% din toate încercările fără indicii, de la început; +2 o singură dată; rămâne", () => {
  const mk = (ok, bad, o = {}) => [...Array(bad).fill(0).map(() => att({ok: false, result: "pat", ...o})), ...Array(ok).fill(0).map(() => att(o))];
  const s = (h, m = "KRR") => G.stap(h, "ana", m);
  assert.deepStrictEqual([s(mk(19, 0)).are, s(mk(20, 0)).are, s(mk(20, 5)).are, s(mk(20, 6)).are, s(mk(23, 6)).are, s(mk(24, 6)).are], [false, true, true, false, false, true]);
  assert.strictEqual(s(mk(27, 7)).are, false);  // 79%: greșelile de la început se numără
  assert.strictEqual(s(mk(28, 7)).are, true);
  assert.strictEqual(s(mk(30, 0, {hints: true})).are, false);
  assert.strictEqual(s([...mk(0, 30, {hints: true}), ...mk(20, 0)]).are, true); // cele cu indicii nu strică procentul
  for (const m of ["KR", "KQ", "QB", "QN"]) assert.strictEqual(s(mk(30, 0, {mode: m}), m).are, true, m); // 27.12.2026
  for (const m of ["KBB", "KBN"]) assert.strictEqual(s(mk(30, 0, {mode: m}), m).are, false, m);
  assert.strictEqual(s([...mk(20, 0), ...mk(0, 25)]).are, true);  // odată câștigată, rămâne
  // „mai trebuie”: după atâtea maturi la rând, exact atunci se ia insigna
  for (const [ok, bad] of [[27, 7], [13, 3], [14, 4], [31, 22], [0, 0]]) {
    const h = mk(ok, bad), k = s(h).maiTrebuie;
    assert.strictEqual(s([...h, ...mk(k - 1, 0)]).are, false, ok + "/" + bad); assert.strictEqual(s([...h, ...mk(k, 0)]).are, true, ok + "/" + bad);
  }
  const h = mk(19, 3), st = (a, hh) => G.starsForAttempt(a, hh).filter(x => x.tip === "stapanit").map(x => x.value);
  const a20 = att({}); assert.deepStrictEqual(st(a20, h), [2]);
  assert.deepStrictEqual(st(att({}), [...h, Object.assign(a20, {stapanit: true})]), []);
  // insigna e pe fiecare tip: cine o are la 2 turnuri ia +2 și la Damă + Turn, când îndeplinește condițiile acolo
  const doua = [...mk(20, 0).map((x, i) => i === 19 ? {...x, stapanit: true} : x), ...mk(19, 4, {mode: "KQR"})];
  assert.deepStrictEqual(st(att({mode: "KQR"}), doua), [2]);
  assert.deepStrictEqual([s(doua).are, s(doua, "KQR").are], [true, false]);
  // la întrecere: 1 stea la tipul stăpânit, celelalte tipuri neschimbate
  const c4 = m => C(m, [ent("ana"), ent("b"), ent("c"), ent("d")]);
  assert.deepStrictEqual(G.contestAwards(c4("KRR"), mk(20, 0)).map(a => a.value), [1, 2, 1]);
  assert.deepStrictEqual(G.contestAwards(c4("KQ"), mk(20, 0)).map(a => a.value), [3, 2, 1]);
});
test("Matul zilei, varianta B: 6 tipuri; +2, iar la piese ușoare +4 la matul întreg și +2 la o treaptă, cel mult 4 pe zi, pentru fiecare elev", () => {
  const zi = id => { for (let d = 0; ; d++) if (G.matulZilei(T + d * 864e5) === id) return T + d * 864e5; };
  assert.deepStrictEqual([0, 1, 2, 3, 4, 5].map(d => G.matulZilei(T + d * 864e5)).sort(), ["KBB", "KBN", "KQ", "KR", "QB", "QN"]);
  const z = aw => aw.filter(a => a.note.startsWith("Matul zilei")).map(a => a.value);
  for (const [id, v] of [["KR", 2], ["KQ", 2], ["QB", 2], ["QN", 2], ["KBB", 4], ["KBN", 4]]) assert.deepStrictEqual(z(G.starsForAttempt(att({mode: id, ts: zi(id)}), [])), [v], id);
  for (const id of ["KBB", "KBN"]) {
    const t = zi(id), tr = (n, o = {}) => att({mode: id, kind: "treapta", treapta: n, ts: t, ...o}), m = (o = {}) => att({mode: id, ts: t + 9, ...o});
    const val = aw => aw.map(a => a.value);
    assert.deepStrictEqual(val(G.starsForTreapta(tr(1), [])), [2, 2]);                              // treapta + ziua = 4
    assert.deepStrictEqual(val(G.starsForTreapta(tr(1), [tr(1, {ts: t - 864e5 * 6})])), [2]);       // treapta luată în altă zi
    assert.deepStrictEqual(val(G.starsForTreapta(tr(2), [tr(1)])), [4]);                            // a doua treaptă azi: doar treapta
    assert.deepStrictEqual(z(G.starsForAttempt(m(), [], [tr(1), tr(2)])), [2]);                     // completare până la 4
    assert.deepStrictEqual(z(G.starsForAttempt(m(), [m()], [tr(1)])), []);
    assert.deepStrictEqual(z(G.starsForTreapta(tr(1), [m()])), []);                                 // după matul întreg ziua e luată
    assert.deepStrictEqual(z(G.starsForAttempt(m(), [m({pid: "ion"})], [tr(1, {pid: "ion"})])), [4]); // e pentru fiecare elev
    assert.deepStrictEqual(z(G.starsForAttempt(m(), [m({ok: false})], [tr(1, {hints: true}), tr(1, {ok: false})])), [4]);
    assert.deepStrictEqual(val(G.starsForTreapta(tr(1, {ts: t + 864e5}), [])), [2]);                // altă zi: doar treapta
  }
});
test("treptele: +2 și +4 (27.12.2026) o singură dată, fără indicii; nu intră în recorduri, serii, insignă și tabel", () => {
  const T1 = [0, 1, 2].map(d => T + d * 864e5).find(x => !["KBB", "KBN"].includes(G.matulZilei(x))); // o zi fără Matul zilei la piese ușoare
  const tr = (treapta, o = {}) => att({kind: "treapta", treapta, mode: "KBB", ts: T1, ...o}), v = (a, h) => G.starsForTreapta(a, h).map(x => x.value);
  assert.deepStrictEqual([v(tr(1), []), v(tr(2), [])], [[2], [4]]);
  assert.deepStrictEqual(v(tr(1), [tr(1)]), []);
  assert.deepStrictEqual(v(tr(1), [tr(2), tr(1, {mode: "KBN"}), tr(1, {hints: true}), tr(1, {pid: "ion"}), tr(1, {ok: false})]), [2]);
  assert.deepStrictEqual([v(tr(1, {hints: true}), []), v(tr(1, {ok: false}), []), v(tr(1, {sid: null}), [])], [[], [], []]);
  assert.strictEqual(G.serie([tr(1), tr(2)], "ana", "usoare", T).maturi, 0);
  const csv = Copie.csv({attempts: [tr(1)], contests: []}, null, T);
  assert.ok(!csv.includes("2 Nebuni"), "treptele nu intră în tabelul pentru Excel");
});
test("clasamentul: maturi, procent, elevii fără mat la sfârșit; totalul pe toate tipurile", () => {
  const h = [att({ms: 9000}), att({ok: false}), att({ms: 8000, hints: true}), att({pid: "b", ms: 7000}), ...[1, 2].map(() => att({pid: "c", ok: false})), att({pid: "c", mode: "KQ"})];
  const r = G.ranking(h, "KRR", "all", T, true);
  assert.deepStrictEqual(r.map(x => [x.a.pid, x.mats, x.hintMats, x.tries, x.pct, !!x.fara]), [["b", 1, 0, 1, 100, false], ["ana", 1, 1, 2, 50, false], ["c", 0, 0, 2, 0, true]]); // indiciile nu intră în calcul (26.12.2026)
  const doar = G.ranking([att({hints: true}), att({hints: true, ok: false})], "KRR", "all", T, true)[0];
  assert.deepStrictEqual([doar.mats, doar.hintMats, doar.tries, doar.pct], [0, 1, 0, null]); // a încercat doar cu indicii
  assert.strictEqual(G.ranking(h, "KRR", "all", T).length, 2);
  assert.deepStrictEqual(G.totaluri(h, "all", T).map(x => [x.a.pid, x.mats, x.tries, x.pct, x.tipuri]), [["b", 1, 1, 100, 1], ["ana", 1, 2, 50, 1], ["c", 1, 3, 33, 1]]);
});
test("primul mat al zilei (26.12.2026): o piesă grea +1, 2 nebuni +5, nebun + cal +10, în fiecare zi; se adună cu Matul zilei", () => {
  const D = 864e5, azi = aw => aw.filter(a => a.tip === "zilnic").map(a => a.value), suma = aw => aw.filter(a => /^(Primul mat|Matul zilei)/.test(a.note)).reduce((s, a) => s + a.value, 0);
  const cand = (id, da) => { for (let d = 10; ; d++) if ((G.matulZilei(T + d * D) === id) === da) return T + d * D; };
  for (const [id, prim, zi] of [["KR", 2, 1], ["KQ", 2, 1], ["KBB", 5, 5], ["KBN", 10, 10]]) {
    const t = cand(id, false), vechi = att({mode: id, ts: t - 5 * D, ms: 1000}), m = o => att({mode: id, ts: t, ...o});
    assert.strictEqual(suma(G.starsForAttempt(m(), [])), prim, id + " primul mat din viață: o singură dată stelele");
    assert.deepStrictEqual(azi(G.starsForAttempt(m(), [vechi])), [zi], id);
    assert.deepStrictEqual(azi(G.starsForAttempt(m({ts: t + 9}), [vechi, m()])), [], id + " a doua oară azi");
    assert.deepStrictEqual(azi(G.starsForAttempt(m({ts: t + 9}), [vechi, m({ok: false}), m({hints: true}), m({pid: "ion"})])), [zi], id);
    assert.deepStrictEqual(azi(G.starsForAttempt(m({hints: true}), [vechi])), []);
    const z = cand(id, true); // ziua lui
    assert.strictEqual(suma(G.starsForAttempt(att({mode: id, ts: z}), [att({mode: id, ts: z - 5 * D, ms: 1000})])), zi + G.zileiStele(id), id + " + Matul zilei");
  }
  for (const id of ["KRR", "KQR", "QB", "QN"]) assert.deepStrictEqual(azi(G.starsForAttempt(att({mode: id, ts: T}), [att({mode: id, ts: T - 5 * D})])), [], id);
  // o treaptă reușită azi nu blochează stelele matului întreg
  const t = cand("KBB", false); assert.strictEqual(G.zilnicLiber({pid: "ana", mode: "KBB", ts: t}, [att({mode: "KBB", kind: "treapta", treapta: 1, ts: t})]), true);
});
