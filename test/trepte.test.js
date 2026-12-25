/* Pozițiile treptelor (25.12.2026): corecte și cu mat la treapta 1 în cel mult 3 mutări, oricum s-ar apăra regele */
const test = require("node:test");
const assert = require("node:assert");
const S = require("../sah.js");
const N = q => (q.charCodeAt(1) - 49) * 8 + q.charCodeAt(0) - 97, col = s => (S.F(s) + S.R(s)) % 2;
const board = (id, sp) => { const p = sp.match(/../g).map(N), m = S.modeById(id), b = Array(64).fill(null);
  b[p[0]] = {id: "dk", t: "K", c: "b"}; b[p[1]] = {id: "ak", t: "K", c: "w"}; m.pieces.forEach((t, i) => { b[p[i + 2]] = {id: "a" + i, t, c: "w"}; }); return {b, p}; };
for (const id of ["KBB", "KBN"]) test("treptele la " + id, () => {
  for (const tr of [1, 2]) {
    const list = S.TREPTE[id][tr].split(" ");
    assert.strictEqual(new Set(list).size, tr === 1 ? 32 : 16);
    for (const sp of list) {
      const {b, p} = board(id, sp);
      assert.strictEqual(b.filter(Boolean).length, 4, sp);
      assert.ok(!S.inCheck(b, "b") && S.cheb(p[0], p[1]) > 1 && !S.hanging(b, "w").length, sp);
      if (id === "KBB") assert.notStrictEqual(col(p[2]), col(p[3]), sp);
      if (tr === 2) { assert.ok(S.onEdge(p[0]) && !S.CORNERS.includes(p[0]), sp); continue; }
      assert.ok(S.CORNERS.includes(p[0]) && !S.mateIn1(b, "w"), sp);
      if (id === "KBN") assert.strictEqual(col(p[0]), col(p[2]), sp);
      assert.ok(S.forcedMate(b, "w", 3), sp + " fără mat în 3");
    }
  }
});
test("poziția treptei se întoarce și schimbă culoarea, dar rămâne corectă", () => {
  const rng = S.mulberry32(3), cul = new Set(), col0 = new Set();
  for (let i = 0; i < 60; i++) {
    const {b, A} = S.genTreapta(S.modeById(i % 2 ? "KBB" : "KBN"), 1 + (i >> 1) % 2, rng), D = S.opp(A);
    cul.add(A); col0.add(S.kingSq(b, D));
    assert.ok(!S.inCheck(b, D) && !S.hanging(b, A).length && S.legal(b, A).length);
  }
  assert.strictEqual(cul.size, 2); assert.ok(col0.size > 8);
});
