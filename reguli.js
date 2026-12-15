/* Mat la viteză – clasamente și reguli pentru stele (fără DOM). */
(function (root) {
  const Sah = typeof module !== "undefined" && module.exports ? require("./sah.js") : root.Sah;
  /* pragurile „Fulger” (ms). 23.11.2026: +5 s la cele 4 maturi cu piese grele.
     26.11.2026: Damă + Nebun 30 s și Damă + Cal 40 s (regele în colț), Nebun + Cal 2 min. Experimentul cu 2 cai nu are prag. */
  const PRAG = {KQ: 25000, KQR: 15000, KRR: 20000, KR: 35000, QB: 30000, QN: 40000, KBB: 90000, KBN: 150000};
  const PRAG_V1 = {KQ: 20000, KQR: 10000, KRR: 15000, KR: 30000}; // pragurile vechi, pentru încercările de dinainte
  /* a primit deja Fulger la încercarea a? (încercările noi au câmpul „fulger”; cele vechi se judecă după pragul vechi) */
  const hadFulger = a => "fulger" in a ? a.fulger === true : clean(a) && a.ms < (PRAG_V1[a.mode] || 0);
  const CONTEST_STARS = [3, 2, 1];
  const label = id => (Sah.modeById(id) || {label: id}).label;
  /* 15.12.2026 (V1 «stele după greutate»): stelele pentru record și Fulger și stelele locurilor la întrecere depind de tipul de mat */
  const bonusOf = id => (Sah.modeById(id) || {}).bonus || 1;
  const csOf = id => (Sah.modeById(id) || {}).cs || CONTEST_STARS;
  /* V3 «Matul zilei»: în fiecare zi, prin rotație, unul dintre cele 4 maturi grele; primul mat curat de acest tip în ziua aceea: +2 */
  const ZILEI = ["QB", "QN", "KBB", "KBN"], ZILEI_STELE = 2;
  const matulZilei = now => { const d = new Date(now); return ZILEI[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) % ZILEI.length]; };
  /* V4 «Colecția completă»: mat fără indicii la toate cele 8 tipuri – +5, o singură dată */
  const COLECTIE = Sah.MODES.filter(m => m.sub).map(m => m.id), COLECTIE_STELE = 5;
  const fmt = ms => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}.${Math.floor(ms / 100) % 10}`;
  const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
  const clean = a => a.ok && !a.hints;
  /* 27.11.2026: timpii se compară la zecimi de secundă, cum se văd pe ecran (0:44.1).
     La zecimi egale e mai sus cel care a făcut timpul primul. */
  const zec = ms => Math.floor(ms / 100);
  const maiBun = (x, y) => zec(x.ms) - zec(y.ms) || x.ts - y.ts;
  function weekStart(now) {
    const d = new Date(now); d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // luni
    return d.getTime();
  }

  /* clasamentul de antrenament: cel mai bun timp al fiecărui copil + numărul de încercări */
  function ranking(attempts, mode, scope, now) {
    const by = new Map();
    for (const a of attempts) {
      if (a.mode !== mode || (scope === "today" && !sameDay(a.ts, now))) continue;
      const r = by.get(a.pid) || {a: null, tries: 0}; r.tries++;
      if (a.ok && (!r.a || maiBun(a, r.a) < 0)) r.a = a;
      by.set(a.pid, r);
    }
    return [...by.values()].filter(r => r.a).sort((x, y) => maiBun(x.a, y.a));
  }
  function best(attempts, f) { return attempts.filter(f).sort(maiBun)[0] || null; }

  /* 29.11.2026: seriile zilei (înlocuiesc „Serie de 5 maturi” la orice tip, fără limită).
     5 maturi la rând din aceeași serie, cu cel puțin `tipuri` tipuri diferite printre ele; cel mult o serie de fiecare fel pe zi.
     Un mat din altă serie nu rupe seria. Seria se rupe la pat, remiză, piesă pierdută, renunțare sau joc cu indicii, într-un mat din seria ei. */
  const SERII = {
    grele: {nume: "Seria pieselor grele", stele: 2, tipuri: 3},
    mixt: {nume: "Seria mixtă", stele: 3, tipuri: 2},
    usoare: {nume: "Seria pieselor ușoare", stele: 10, tipuri: 2}};
  const grupa = id => (Sah.modeById(id) || {}).grp;
  /* starea seriei g pentru copilul pid în ziua lui now: câte maturi la rând (max 5), câte tipuri, dacă e luată azi */
  function serie(attempts, pid, g, now) {
    const s = SERII[g], azi = attempts.filter(a => a.pid === pid && a.kind !== "intrecere" && grupa(a.mode) === g && sameDay(a.ts, now)).sort((x, y) => x.ts - y.ts);
    let run = [], luata = false, luataAcum = false;
    for (const a of azi) {
      if (!clean(a)) { run = []; continue; }
      run.push(a);
      const last = run.slice(-5), tip = new Set(last.map(x => x.mode)).size;
      if (!luata && last.length === 5 && tip >= s.tipuri) { luata = true; luataAcum = a === azi[azi.length - 1]; }
    }
    const last = run.slice(-5);
    return {maturi: last.length, tipuri: new Set(last.map(x => x.mode)).size, trebuie: s.tipuri, luata, luataAcum};
  }

  /* stelele pentru o încercare de antrenament; history = încercările anterioare */
  function starsForAttempt(att, history) {
    if (!clean(att) || !att.sid) return [];
    const out = [], L = label(att.mode), give = (note, value = 1, tip) => out.push({sid: att.sid, value, rid: "mlvR", note, tip});
    const firstStars = (Sah.modeById(att.mode) || {stele: 1}).stele;
    const mine = history.filter(a => a.pid === att.pid);
    const mineMode = mine.filter(a => a.mode === att.mode);
    if (!mineMode.some(clean)) {
      give(`Primul mat – ${L}`, firstStars);
      if (mineMode.some(a => a.ok && a.hints)) give(`Primul mat fără indicii – ${L}`);
    }
    const rec = best(history, a => clean(a) && a.mode === att.mode && a.group === att.group);
    if (rec && zec(att.ms) < zec(rec.ms)) give(`Record nou al grupei – ${L}, ${fmt(att.ms)}`, bonusOf(att.mode));
    const g = grupa(att.mode), s = SERII[g];
    if (s) { const st = serie([...history, att], att.pid, g, att.ts); if (st.luataAcum) give(`${s.nume} – 5 maturi, ${st.tipuri} tipuri`, s.stele, "serie"); }
    if (zec(att.ms) < PRAG[att.mode] / 100 && !mineMode.some(hadFulger)) give(`Fulger – ${L}, ${fmt(att.ms)}`, bonusOf(att.mode), "fulger");
    if (att.mode === matulZilei(att.ts) && !mineMode.some(a => clean(a) && sameDay(a.ts, att.ts) && a.kind !== "intrecere"))
      give(`Matul zilei 🌟 – ${L}`, ZILEI_STELE, "zilei");
    const had = new Set(mine.filter(clean).map(a => a.mode));
    if (COLECTIE.includes(att.mode) && !COLECTIE.every(id => had.has(id)) && COLECTIE.every(id => had.has(id) || id === att.mode))
      give(`Colecția completă 👑 – mat la toate cele ${COLECTIE.length} tipuri`, COLECTIE_STELE, "colectie");
    return out;
  }

  /* întrecerea: cel mai bun total reușit al fiecărui elev (15.12.2026: o singură încercare; cele anulate cu PIN-ul nu contează) */
  const valid = contest => contest.entries.filter(e => !e.anulata);
  function contestRanking(contest) {
    const by = new Map();
    const mut = e => e.moves.reduce((s, x) => s + x, 0);
    const cmp = (x, y) => zec(x.total) - zec(y.total) || mut(x) - mut(y) || x.ts - y.ts; // la total egal: mai puține mutări, apoi primul
    for (const e of valid(contest)) if (e.ok && (!by.has(e.pid) || cmp(e, by.get(e.pid)) < 0)) by.set(e.pid, e);
    return [...by.values()].sort(cmp);
  }
  /* descalificații (15.12.2026): fără loc; mai sus cine a ajuns mai departe, apoi timpul pozițiilor rezolvate.
     {e: ultima încercare nereușită sau null (a pornit, dar nu are rezultat – „Neterminat”), pid, rezolvate, timp} */
  function contestDisq(contest) {
    const ok = new Set(contestRanking(contest).map(e => e.pid)), by = new Map();
    for (const e of valid(contest)) if (!ok.has(e.pid) && (!by.has(e.pid) || e.ts > by.get(e.pid).ts)) by.set(e.pid, e);
    const out = [...by.values()].map(e => ({e, pid: e.pid, rezolvate: Math.max(0, e.times.length - 1), timp: e.times.slice(0, -1).reduce((a, x) => a + x, 0)}));
    for (const j of contest.joined || []) if (!ok.has(j.pid) && !by.has(j.pid) && !out.some(x => x.pid === j.pid)) out.push({e: null, pid: j.pid, rezolvate: -1, timp: 0});
    return out.sort((x, y) => y.rezolvate - x.rezolvate || x.timp - y.timp);
  }
  /* 29.11.2026: cine a participat = a pornit întrecerea (C.joined), chiar dacă n-a terminat */
  const participanti = C => new Set([...(C.joined || []).map(j => j.pid), ...valid(C).map(e => e.pid)]);
  /* câte locuri primesc stele: ultimul nu ia niciodată stea (1 copil – niciuna, 2 – doar locul 1, 3 – locurile 1 și 2, 4+ – 3-2-1) */
  const locuriPremiate = C => C.faraStele ? 0 : Math.max(0, Math.min(3, participanti(C).size - 1));
  /* la câte întreceri a participat copilul în ziua lui now */
  const intreceriAzi = (contests, pid, now) => contests.filter(c => !c.cancelled && sameDay(c.ts, now) && participanti(c).has(pid)).length;
  /* 15.12.2026: un elev – cel mult 10 întreceri pe zi; întreceri cu stele pe zi, pe grupă, socotite separat pentru fiecare tip de mat:
     2 la „Două piese grele”, 3 la celelalte categorii (câmpul lim) */
  const MAX_INTRECERI = 10;
  const limPremiate = mode => (Sah.modeById(mode) || {}).lim || 2;
  /* câte întreceri cu stele a avut grupa la tipul mode în ziua lui now (cele vechi, fără câmpul „stele”: încheiate, cu cineva clasat) */
  const premiateAzi = (contests, group, mode, now) => contests.filter(c => !c.open && !c.cancelled && c.group === group && c.mode === mode && sameDay(c.ts, now)
    && ("stele" in c ? c.stele > 0 : c.entries.some(e => e.ok))).length;
  function contestAwards(contest) {
    if (!contest.open) return [];
    const cs = csOf(contest.mode), n = (contest.positions || []).length || 3;
    return contestRanking(contest).slice(0, locuriPremiate(contest)).map((e, i) => e.sid
      ? {sid: e.sid, value: cs[i], rid: "mlvI", note: `Locul ${i + 1} – ${label(contest.mode)}, ${fmt(e.total)} (${n === 1 ? "1 poziție" : n + " poziții"})`}
      : null).filter(Boolean);
  }

  /* progresul săptămânii: recordul de dinainte de luni vs. recordul din săptămâna curentă */
  function weeklyProgress(attempts, group, now) {
    const ws = weekStart(now), res = new Map();
    const pool = attempts.filter(a => clean(a) && a.group === group && a.sid);
    for (const pid of new Set(pool.map(a => a.pid))) {
      for (const mode of Object.keys(PRAG)) {
        const old = best(pool, a => a.pid === pid && a.mode === mode && a.ts < ws);
        const neu = best(pool, a => a.pid === pid && a.mode === mode && a.ts >= ws && a.ts <= now);
        if (!old || !neu || zec(neu.ms) >= zec(old.ms)) continue;
        const pct = (old.ms - neu.ms) / old.ms;
        if (!res.has(pid) || pct > res.get(pid).pct) res.set(pid, {pid, sid: neu.sid, name: neu.name, avatar: neu.avatar, color: neu.color, mode, pct, inainte: old.ms, acum: neu.ms});
      }
    }
    return [...res.values()].sort((x, y) => y.pct - x.pct);
  }

  const api = {PRAG, CONTEST_STARS, SERII, MAX_INTRECERI, ZILEI, ZILEI_STELE, COLECTIE, COLECTIE_STELE, fmt, zec, maiBun, sameDay, weekStart, ranking, grupa, serie,
    starsForAttempt, bonusOf, csOf, matulZilei, limPremiate, contestRanking, contestDisq, contestAwards, participanti, locuriPremiate, intreceriAzi, premiateAzi, weeklyProgress};
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Reguli = api;
})(this);
