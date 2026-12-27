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
  /* antrenamentul propriu-zis: fără întreceri și fără trepte (acestea au stelele lor) */
  const antren = a => a.kind !== "intrecere" && a.kind !== "treapta";
  const label = id => (Sah.modeById(id) || {label: id}).label;
  /* 15.12.2026 (V1 «stele după greutate»): stelele pentru record și Fulger și stelele locurilor la întrecere depind de tipul de mat */
  const bonusOf = id => (Sah.modeById(id) || {}).bonus || 1;
  const csOf = id => (Sah.modeById(id) || {}).cs || CONTEST_STARS;
  /* V3 «Matul zilei»: în fiecare zi, prin rotație, unul dintre 6 tipuri; fiecare elev ia stelele o dată pe zi, la primul mat curat de acest tip.
     26.12.2026 (varianta B): au intrat și Rege + Turn, Rege + Damă; la 2 Nebuni și Nebun + Cal ziua dă 4 stele la matul întreg și 2 la o treaptă
     (dacă elevul a luat deja cele 2 la treaptă, matul întreg completează până la 4) */
  const ZILEI = ["KR", "QB", "KBB", "KQ", "QN", "KBN"], ZILEI_TREAPTA = 2;
  const zileiStele = id => (Sah.modeById(id) || {}).sub === "usoare" ? 4 : 2;
  const matulZilei = now => { const d = new Date(now); return ZILEI[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) % ZILEI.length]; };
  /* câte stele a luat azi elevul din Matul zilei; attempts: antrenamentele și treptele */
  function zileiLuate(attempts, pid, now) {
    const id = matulZilei(now), azi = attempts.filter(a => a.pid === pid && a.mode === id && a.kind !== "intrecere" && clean(a) && sameDay(a.ts, now));
    return azi.some(a => a.kind !== "treapta") ? zileiStele(id) : azi.length ? ZILEI_TREAPTA : 0;
  }
  /* V4 «Colecția completă»: mat fără indicii la toate cele 8 tipuri – +20 (26.12.2026; înainte +5), o singură dată */
  const COLECTIE = Sah.MODES.filter(m => m.sub).map(m => m.id), COLECTIE_STELE = 20;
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

  /* clasamentul de antrenament: cel mai bun timp al fiecărui elev + câte maturi, câte încercări și procentul –
     toate fără încercările cu indicii (26.12.2026); hintMats = maturile cu indicii, separat. pct = null dacă a încercat doar cu indicii.
     cuToti (25.12.2026): la sfârșit și elevii care au încercat, dar n-au dat încă mat (fara: true) */
  const procent = (mats, tries) => tries ? Math.round(100 * mats / tries) : null;
  const numara = (r, a) => { if (a.hints) { if (a.ok) r.hintMats++; } else { r.tries++; if (a.ok) r.mats++; } };
  function ranking(attempts, mode, scope, now, cuToti = false) {
    const by = new Map();
    for (const a of attempts) {
      if (a.mode !== mode || (scope === "today" && !sameDay(a.ts, now))) continue;
      const r = by.get(a.pid) || {a: null, tries: 0, mats: 0, hintMats: 0}; r.ult = a;
      numara(r, a);
      if (a.ok && (!r.a || maiBun(a, r.a) < 0)) r.a = a;
      by.set(a.pid, r);
    }
    const all = [...by.values()]; all.forEach(r => { r.pct = procent(r.mats, r.tries); });
    return all.filter(r => r.a).sort((x, y) => maiBun(x.a, y.a))
      .concat(cuToti ? all.filter(r => !r.a).map(r => Object.assign(r, {a: r.ult, fara: true})).sort((x, y) => y.tries - x.tries) : []);
  }
  /* 25.12.2026: „Toate tipurile” – totalul fiecărui elev; tipuri = la câte tipuri are cel puțin un mat fără indicii */
  function totaluri(attempts, scope, now) {
    const by = new Map();
    for (const a of attempts) {
      if (!COLECTIE.includes(a.mode) || (scope === "today" && !sameDay(a.ts, now))) continue;
      const r = by.get(a.pid) || {tries: 0, mats: 0, hintMats: 0, t: new Set()}; r.a = a;
      numara(r, a); if (clean(a)) r.t.add(a.mode);
      by.set(a.pid, r);
    }
    return [...by.values()].map(r => Object.assign(r, {tipuri: r.t.size, pct: procent(r.mats, r.tries)}))
      .sort((x, y) => y.mats - x.mats || y.pct - x.pct || y.tries - x.tries);
  }
  /* 27.12.2026: insigna și la o piesă grea (+3), și la damă + piesă ușoară (+4) – câmpul insigna.
     limita: cine are 50 de maturi la un tip ia pe podium tot 1 stea, chiar fără insignă (altfel ar putea pierde intenționat, ca să nu ajungă la 80%).
     insigna 🎓 „Stăpânit”: cel puțin 20 de maturi și cel puțin 80% reușite din TOATE încercările fără indicii,
     de la început (26.12.2026; înainte: ultimele 25). Odată câștigată, rămâne. stap(...) → {are, reusite, total, pct, maiTrebuie – maturi la rând} */
  const STAPANIT = {maturi: 20, procent: 80, intrecere: 1, limita: 50};
  const insignaOf = id => (Sah.modeById(id) || {}).insigna || 0, poateStapani = id => insignaOf(id) > 0;
  function stap(attempts, pid, mode) {
    const x = poateStapani(mode) ? attempts.filter(a => a.pid === pid && a.mode === mode && antren(a) && !a.hints).sort((p, q) => p.ts - q.ts).map(a => a.ok ? 1 : 0) : [];
    let s = 0, are = false;
    x.forEach((v, i) => { s += v; if (s >= STAPANIT.maturi && s * 100 >= STAPANIT.procent * (i + 1)) are = true; });
    const n = x.length, P = STAPANIT.procent;
    return {are, reusite: s, total: n, pct: n ? Math.floor(100 * s / n) : 0, maiTrebuie: are ? 0 : Math.max(STAPANIT.maturi - s, Math.ceil((P * n - 100 * s) / (100 - P)))};
  }
  /* ia elevul doar 1 stea pe podium la acest tip? (are insigna sau cel puțin 50 de maturi fără indicii) */
  function podiumLimitat(attempts, pid, mode) { const s = stap(attempts, pid, mode); return s.are || s.reusite >= STAPANIT.limita; }
  /* 25.12.2026: treptele la 2 Nebuni și Nebun + Cal – fiecare treaptă dă stele o singură dată, fără indicii */
  const treptaLuata = (attempts, pid, mode, tr) => attempts.some(a => a.kind === "treapta" && a.pid === pid && a.mode === mode && a.treapta === tr && clean(a));
  function starsForTreapta(att, attempts) {
    if (!clean(att) || !att.sid) return [];
    const T = Sah.TREAPTA[att.treapta], out = [];
    if (!treptaLuata(attempts, att.pid, att.mode, att.treapta)) out.push({sid: att.sid, value: T.stele, rid: "mlvR", note: `Treapta ${att.treapta} – ${label(att.mode)} (${T.nume})`});
    if (att.mode === matulZilei(att.ts) && !zileiLuate(attempts, att.pid, att.ts))
      out.push({sid: att.sid, value: ZILEI_TREAPTA, rid: "mlvR", note: `Matul zilei 🌟 – ${label(att.mode)}, treapta ${att.treapta}`, tip: "zilei"});
    return out;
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
    const s = SERII[g], azi = attempts.filter(a => a.pid === pid && antren(a) && grupa(a.mode) === g && sameDay(a.ts, now)).sort((x, y) => x.ts - y.ts);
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

  /* 26.12.2026: la o piesă grea (+1) și la piese ușoare (+5 / +10) primul mat fără indicii al zilei dă stele în fiecare zi
     (în ziua primului mat din viață se dau doar stelele pentru primul mat). Se adună cu Matul zilei. */
  const zilnicOf = id => (Sah.modeById(id) || {}).zilnic || 0;
  const zilnicLiber = (att, attempts) => !!zilnicOf(att.mode) && !attempts.some(a => a.pid === att.pid && a.mode === att.mode && antren(a) && clean(a) && sameDay(a.ts, att.ts));
  /* stelele pentru o încercare de antrenament; history = încercările anterioare; trepte = treptele (pentru Matul zilei) */
  function starsForAttempt(att, history, trepte = []) {
    if (!clean(att) || !att.sid) return [];
    const out = [], L = label(att.mode), give = (note, value = 1, tip) => out.push({sid: att.sid, value, rid: "mlvR", note, tip});
    const firstStars = (Sah.modeById(att.mode) || {stele: 1}).stele;
    const mine = history.filter(a => a.pid === att.pid);
    const mineMode = mine.filter(a => a.mode === att.mode);
    if (!mineMode.some(clean)) {
      give(`Primul mat – ${L}`, firstStars);
      if (mineMode.some(a => a.ok && a.hints)) give(`Primul mat fără indicii – ${L}`);
    } else if (zilnicLiber(att, mineMode)) give(`Primul mat de azi – ${L}`, zilnicOf(att.mode), "zilnic");
    const rec = best(history, a => clean(a) && a.mode === att.mode && a.group === att.group);
    if (rec && zec(att.ms) < zec(rec.ms)) give(`Record nou al grupei – ${L}, ${fmt(att.ms)}`, bonusOf(att.mode));
    if (!mineMode.some(a => a.stapanit) && stap([...history, att], att.pid, att.mode).are) give(`Stăpânit 🎓 – ${L}`, insignaOf(att.mode), "stapanit");
    const g = grupa(att.mode), s = SERII[g];
    if (s) { const st = serie([...history, att], att.pid, g, att.ts); if (st.luataAcum) give(`${s.nume} – 5 maturi, ${st.tipuri} tipuri`, s.stele, "serie"); }
    if (zec(att.ms) < PRAG[att.mode] / 100 && !mineMode.some(hadFulger)) give(`Fulger – ${L}, ${fmt(att.ms)}`, bonusOf(att.mode), "fulger");
    if (att.mode === matulZilei(att.ts)) {
      const luat = zileiLuate([...mineMode, ...trepte], att.pid, att.ts), rest = zileiStele(att.mode) - luat;
      if (rest > 0) give(`Matul zilei 🌟 – ${L}${luat ? `, completare la ${zileiStele(att.mode)}` : ""}`, rest, "zilei");
    }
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
  /* 25.12.2026: adversar real = a jucat cu adevărat. Se numără cine a rezolvat o poziție sau a făcut cel puțin 5 mutări, oricum s-a terminat
     (27.12.2026: nici piesa pierdută sau patul din primele mutări nu se numără – așa se făceau adversari de formă).
     „Alt nume” (scris de mână, pid „n:…”) joacă în afara clasamentului: nu e adversar și nu ocupă loc. */
  const MIN_MUTARI = 5;
  const jucat = e => e.ok || (e.poz != null ? e.poz : e.times.length - 1) > 0 || e.moves.reduce((s, x) => s + x, 0) >= MIN_MUTARI;
  const altNume = pid => String(pid).startsWith("n:");
  const adversari = C => new Set(valid(C).filter(e => jucat(e) && !altNume(e.pid)).map(e => e.pid));
  const clasati = C => contestRanking(C).filter(e => !altNume(e.pid));
  /* stelele locurilor: ultimul nu ia niciodată stea (1 elev – niciuna, 2 – doar locul 1, cu stelele de duel, 3 – locurile 1 și 2, 4+ – 3-2-1) */
  function steleLocuri(C) {
    const n = adversari(C).size, m = Sah.modeById(C.mode) || {};
    return C.faraStele || C.faraPrezenta || n < 2 ? [] : n === 2 ? [m.duel || 1] : csOf(C.mode).slice(0, Math.min(3, n - 1));
  }
  const locuriPremiate = C => steleLocuri(C).length;
  /* la câte întreceri a participat copilul în ziua lui now */
  const intreceriAzi = (contests, pid, now) => contests.filter(c => !c.cancelled && sameDay(c.ts, now) && participanti(c).has(pid)).length;
  /* 15.12.2026: un elev – cel mult 10 întreceri pe zi; întreceri cu stele pe zi, pe grupă, socotite separat pentru fiecare tip de mat:
     2 la „Două piese grele”, 3 la celelalte categorii (câmpul lim) */
  const MAX_INTRECERI = 10;
  const limPremiate = mode => (Sah.modeById(mode) || {}).lim || 2;
  /* câte întreceri cu stele a avut grupa la tipul mode în ziua lui now (cele vechi, fără câmpul „stele”: încheiate, cu cineva clasat) */
  const premiateAzi = (contests, group, mode, now) => contests.filter(c => !c.open && !c.cancelled && c.group === group && c.mode === mode && sameDay(c.ts, now)
    && ("stele" in c ? c.stele > 0 : c.entries.some(e => e.ok))).length;
  /* 27.12.2026 „victorii repetate”: a câta oară ia azi elevul stele la întrecerile de acest tip (0 = prima). C.premii = {pid: stele}, scris la încheiere */
  const premiiAzi = (contests, pid, mode, now) => contests.filter(c => !c.open && !c.cancelled && c.mode === mode && sameDay(c.ts, now) && c.premii && c.premii[pid] > 0).length;
  const repetat = (v, k) => !k ? v : k === 1 ? Math.ceil(v / 2) : Math.min(v, 1);
  /* attempts: antrenamentele, pentru insigna 🎓 și pentru limita de 50 de maturi (1 stea pe podium); contests: toate întrecerile, pentru premiile repetate */
  function contestAwards(contest, attempts = [], contests = []) {
    if (!contest.open) return [];
    const cs = steleLocuri(contest), n = (contest.positions || []).length || 3;
    return clasati(contest).slice(0, cs.length).map((e, i) => {
      if (!e.sid) return null; // oaspete din altă grupă: ocupă locul, dar nu ia stele
      const k = premiiAzi(contests, e.pid, contest.mode, contest.ts), v = repetat(cs[i], k);
      return {sid: e.sid, value: podiumLimitat(attempts, e.pid, contest.mode) ? Math.min(v, STAPANIT.intrecere) : v, rid: "mlvI",
        note: `Locul ${i + 1} – ${label(contest.mode)}, ${fmt(e.total)} (${n === 1 ? "1 poziție" : n + " poziții"})${k ? ` · a ${k + 1}-a oară azi` : ""}`};
    }).filter(Boolean);
  }

  /* ---------- prezența (27.12.2026) ----------
     db.prezente = {"2026-12-27": {idElev: {prima, ts, plecat}}}; prima = când a fost bifat, ts = ultima confirmare cu PIN-ul, plecat = când a plecat.
     Starea: „fara” (azi nu s-a făcut prezența), „absent”, „plecat”, „pauza” (45 de minute fără activitate), „prezent”.
     Ce urmează după o pauză mai lungă nu o anulează (altcineva ar putea juca în numele lui): doar o stea dată în Ligă de profesor sau PIN-ul. */
  const PAUZA = 45 * 60000;
  const ziua = ts => { const d = new Date(ts), p = n => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
  function activitate(db, events, pid, now) {
    const out = [], pune = (ts, sigur) => { if (ts <= now && sameDay(ts, now)) out.push({ts, sigur}); };
    for (const a of db.attempts) if (a.pid === pid) pune(a.ts);
    for (const c of db.contests) {
      for (const j of c.joined || []) if (j.pid === pid) pune(j.ts || c.ts);
      for (const e of c.entries) if (e.pid === pid) pune(e.ts);
    }
    for (const e of events || []) if (e.sid === pid && !/^mlv/.test(e.rid)) pune(e.ts, true);
    return out.sort((x, y) => x.ts - y.ts);
  }
  function starePrezenta(db, events, pid, now = Date.now()) {
    const z = (db.prezente || {})[ziua(now)]; if (!z) return "fara";
    const r = z[pid]; if (!r) return "absent"; if (r.plecat) return "plecat";
    let ult = r.ts;
    for (const a of activitate(db, events, pid, now)) if (a.ts > ult && (a.sigur || a.ts - ult <= PAUZA)) ult = a.ts;
    return now - ult > PAUZA ? "pauza" : "prezent";
  }
  /* elevii din listă care se potrivesc cu numele scris de mână: toate cuvintele scrise sunt în numele elevului (fără diacritice și majuscule) */
  const cuvinte = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^a-z]+/).filter(Boolean);
  const eleviCuNumele = (elevi, nume) => { const w = cuvinte(nume); return w.length ? elevi.filter(s => { const n = cuvinte(s.name); return w.every(x => n.includes(x)); }) : []; };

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

  const api = {PRAG, CONTEST_STARS, SERII, MAX_INTRECERI, ZILEI, ZILEI_TREAPTA, zileiStele, zileiLuate, COLECTIE, COLECTIE_STELE, fmt, zec, maiBun, sameDay, weekStart, ranking, grupa, serie,
    procent, totaluri, STAPANIT, insignaOf, poateStapani, podiumLimitat, stap, treptaLuata, starsForTreapta, MIN_MUTARI, jucat, altNume, clasati, adversari, steleLocuri, premiiAzi, repetat, PAUZA, ziua, starePrezenta, eleviCuNumele,
    zilnicOf, zilnicLiber, starsForAttempt, bonusOf, csOf, matulZilei, limPremiate, contestRanking, contestDisq, contestAwards, participanti, locuriPremiate, intreceriAzi, premiateAzi, weeklyProgress};
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Reguli = api;
})(this);
