/* Mat la viteză – ecranele. Modul „cerc” (cu Liga Stelelor) sau „acasă” (telefon, fără Ligă). */
(function () {
  const {MODES, modeById, opp, legal, applyM, inCheck, cage, hanging, genPosition, defenderMove, F, R, kingSq, cheb, onEdge, goodCorners, mateIn1,
    symSq, symInv, symBoard, TREPTE, TREAPTA, genTreapta} = Sah;
  const {fmt, zec, maiBun, sameDay, ranking, starsForAttempt, contestRanking, contestDisq, contestAwards, weeklyProgress, weekStart,
    SERII, grupa, serie, participanti, intreceriAzi, premiateAzi, limPremiate, csOf, matulZilei, zileiStele, zileiLuate, ZILEI_TREAPTA, zilnicOf, zilnicLiber, COLECTIE, MAX_INTRECERI,
    totaluri, STAPANIT, poateStapani, stap, treptaLuata, starsForTreapta, MIN_MUTARI, adversari, steleLocuri,
    insignaOf, podiumLimitat, jucat, altNume, clasati, premiiAzi, ziua, starePrezenta, eleviCuNumele} = Reguli;
  const {sfx, confetti, stopConfetti, flash, flyStars, GOLD} = Efecte;
  const KEY = "matLaViteza.v1";
  const NAME = {K: "regele", Q: "dama", R: "turnul", B: "nebunul", N: "calul"};
  /* 16.12.2026: categoriile de maturi (câmpul sub) – varianta A, după piese */
  const GRP = [["doua", "Două piese grele"], ["una", "O piesă grea"], ["dama", "Dama și o piesă ușoară · regele tău stă în colț 🔒"], ["usoare", "Doar piese ușoare"]];
  const ACTIVE = MODES.filter(m => m.grp !== "experiment").map(m => m.id); // tipurile de mat cu timp și stele
  const AVATARS = ["🦊", "🐼", "🦁", "🐯", "🐸", "🦄", "🐲", "🦉", "🐬", "🐧", "🚀", "⚡"];
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const MEDAL = ["🥇", "🥈", "🥉"];

  /* ---------- date ---------- */
  let liga = Liga.citesteLiga(localStorage);
  const MOD = liga ? "cerc" : "acasa";
  document.body.classList.add(MOD);
  let db = {attempts: [], contests: [], awardsLog: []};
  try { const s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s && s.attempts) db = Object.assign(db, s); } catch (e) {}
  let ui = {modes: ["KR"], hints: true, group: null, player: null, lbMode: "KR", lbScope: "today", lbGroup: null,
    homeName: "", homeAvatar: "🦊", cMode: "KR", cGroup: null};
  try { const u = JSON.parse(localStorage.getItem(KEY + ".ui") || "null"); if (u) ui = Object.assign(ui, u); } catch (e) {}
  ui.modes = ui.modes.filter(id => ACTIVE.includes(id)); if (!ui.modes.length) ui.modes = ["KR"];
  if (!ACTIVE.includes(ui.cMode)) ui.cMode = "KR";
  if (!ACTIVE.includes(ui.lbMode) && ui.lbMode !== "toate") ui.lbMode = "KR";
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(db)); localStorage.setItem(KEY + ".ui", JSON.stringify(ui)); }
    catch (e) { alert("Rezultatele nu s-au putut salva în browser."); }
  }
  const refreshLiga = () => { const l = Liga.citesteLiga(localStorage); if (l) liga = l; };
  const groups = () => liga ? liga.groups : [];
  const students = g => liga ? liga.students.filter(s => s.group === g) : [];
  const starsOf = sid => liga && sid ? Liga.stele(liga, sid) : 0;
  const groupName = g => (groups().find(x => x.id === g) || {name: ""}).name;
  if (MOD === "cerc") {
    const ids = groups().map(g => g.id);
    if (!ids.includes(ui.group) && ui.group !== "new") ui.group = ids[0];
    if (!ids.includes(ui.lbGroup)) ui.lbGroup = ids[0];
    if (!ids.includes(ui.cGroup)) ui.cGroup = ids[0];
    if (ui.player && ui.player.sid && !liga.students.some(s => s.id === ui.player.sid)) ui.player = null;
  } else {
    ui.player = ui.homeName ? homePlayer() : null;
  }
  function homePlayer() { return {pid: "n:" + ui.homeName.toLowerCase(), sid: null, name: ui.homeName, avatar: ui.homeAvatar, color: "#6c4cff", group: null}; }
  const openContest = () => db.contests.find(c => c.open) || null;

  /* ---------- piese ---------- */
  const SHAPE = {
    K: `<path d="M22.5 4v7M19 7.5h7" fill="none" stroke-width="2.4"/><circle cx="22.5" cy="15" r="3.6"/>
       <path d="M12.5 31c-5-6-3.5-14 3.5-14.5 3.4-.2 5.6 2.6 6.5 5.5.9-2.9 3.1-5.7 6.5-5.5 7 .5 8.5 8.5 3.5 14.5z"/><path d="M10 38.5h25l-2-7.5H12z"/>`,
    Q: `<circle cx="8" cy="12" r="2.6"/><circle cx="16" cy="9" r="2.6"/><circle cx="22.5" cy="8" r="2.6"/><circle cx="29" cy="9" r="2.6"/><circle cx="37" cy="12" r="2.6"/>
       <path d="M12.5 31L8 14l7.5 9 1-13 6 12 6-12 1 13 7.5-9-4.5 17z"/><path d="M10 38.5h25l-2.5-7.5h-20z"/>`,
    R: `<path d="M9 39h27v-4.5H9z"/><path d="M12.5 34.5l1.5-15h17l1.5 15z"/><path d="M11 15V9h4.5v2.5h4.5V9h5v2.5h4.5V9H34v6l-3 4.5H14z"/>`,
    B: `<path d="M10 38.5h25l-2.5-5h-20z"/><circle cx="22.5" cy="8.3" r="2.9"/>
       <path d="M22.5 11.4c-5.8 4.2-8.8 8.7-8.8 13.2 0 3.6 2 6.3 3.6 8.4h10.4c1.6-2.1 3.6-4.8 3.6-8.4 0-4.5-3-9-8.8-13.2z"/>
       <path d="M25.8 17.2l-5.6 6.6" fill="none" stroke="{IN}" stroke-width="2.2" stroke-linecap="round"/>`,
    N: `<path d="M10.5 38.5h24l-2-5h-20z"/>
       <path d="M14.5 33.5c-.4-5.2 2.2-8.6 6.2-11.8-2.6.9-5.4 1.5-7.6 1-2-.5-3.4-1.9-3.3-3.6.1-1.4 1-2.7 2.3-3.8l6.6-5.8 1-4.2 2.8 2.7c7 .6 12.6 6 12.6 14.6 0 4.3-1 8.3-2.7 10.9z"/>
       <circle cx="18.6" cy="13.6" r="1.3" fill="{IN}" stroke="none"/><path d="M24.6 9.8c4.6 1.6 7.6 6 7.6 12.4" fill="none" stroke="{IN}" stroke-width="1.2"/>`,
  };
  const pieceSVG = (t, c, sz = "88%") => `<svg viewBox="0 0 45 45" width="${sz}" height="${sz}" fill="${c === "w" ? "#fbfbf7" : "#2b2b33"}" stroke="${c === "w" ? "#26262c" : "#0d0d10"}"
    stroke-width="1.6" stroke-linejoin="round">${SHAPE[t].replace(/\{IN\}/g, c === "w" ? "#26262c" : "#c9c9d4")}${c === "b" ? `<path d="M14 35.5h17" stroke="#9a9aa8" stroke-width="1" fill="none"/>` : ""}</svg>`;

  /* iconița tipului de mat: piesele atacantului desenate la fel ca pe tablă */
  const ico = m => `<span class="pic">${m.pieces.map(t => pieceSVG(t, "b", "1.15em")).join("")}</span>`;

  /* ---------- navigare ---------- */
  function renderNav(active) {
    const items = [["start", "🎯 Joacă"], ["lb", "🏆 Clasament"]].concat(MOD === "cerc" ? [["contest", "🏁 Întrecere"]] : []);
    $("#nav").innerHTML = items.map(([id, t]) => `<button data-nav="${id}" class="${id === active ? "on" : ""}">${t}</button>`).join("")
      + `<button data-guide="1" class="ghost">📜 Reguli</button>` + (MOD === "cerc" ? `<button data-qr="1" class="ghost">📱 Acasă</button>` : "");
  }
  /* ---------- ghidul cu regulile și codul QR ---------- */
  function guideHTML() {
    const L = id => modeById(id).label, s = ms => ms / 1000 + " s";
    const cu = n => ACTIVE.filter(id => modeById(id).stele === n).map(L).join(", ");
    const VAL = [...new Set(ACTIVE.map(id => modeById(id).stele))].filter(n => n).sort((a, b) => a - b);
    /* „Rege + Turn, …: 3 / 2 / 1 · Damă + Nebun, …: 4 / 3 / 2” – tipurile grupate după valoare */
    const dupa = f => [...new Set(ACTIVE.map(f))].map(v => `${ACTIVE.filter(id => f(id) === v).map(L).join(", ")}: <b>${v}</b>`).join(" · ");
    const BON = [...new Set(ACTIVE.map(Reguli.bonusOf))].map(n => `<b>+${n}</b>`).join(" / ");
    const game = `<h3>♟️ Cum se joacă</h3><ul>
      <li>Elevul dă mat regelui advers cu piesele alese prin bife: ${ACTIVE.map(L).join(", ")}.</li>
      <li>🔒 La <b>Damă + Nebun</b> și <b>Damă + Cal</b> regele tău stă într-un colț și nu se mișcă: matul se dă doar cu dama și piesa ușoară.</li>
      <li>La <b>Rege + Nebun + Cal</b> matul se poate da doar în colțul de culoarea nebunului.</li>
      <li>🔬 <b>Experimentul cu 2 cai</b> arată de ce cu doi cai matul nu se poate forța (fără timp și fără stele).</li>
      <li>Poziția e nouă la fiecare încercare, iar culoarea pieselor se schimbă la întâmplare. Calculatorul apără regele.</li>
      <li>Contează <b>timpul</b>; mutările se numără și se afișează.</li>
      <li>Încercarea se termină fără mat la: <b>pat</b> (remiză), <b>o piesă pierdută</b>, <b>aceeași poziție repetată de 3 ori</b> (remiză), <b>50 de mutări</b> fără mat sau <b>renunțare</b>.</li>
      <li><b>💡 Cu indicii:</b> se văd „cușca” regelui, piesa în pericol, mutările posibile, <b>pașii matului</b> și avertismentul de repetare.
        <b>Fără indicii</b> nu se arată nici mutările posibile.</li></ul>`;
    const how = `<h3>🧭 Cum se dă matul (aceiași pași apar în indicii)</h3>
      <p class="note"><b>Damă + Nebun / Damă + Cal, regele în colț 🔒</b></p><ol>${STEPS.Q.map(x => `<li>${x}</li>`).join("")}</ol>
      <p class="note"><b>Rege + Nebun + Cal</b></p><ol>${STEPS.BN.map(x => `<li>${x}</li>`).join("")}</ol>`;
    if (MOD !== "cerc") return `<div class="guide">${game}${how}</div>`;
    return `<div class="guide">${game}${how}
      <h3>⭐ Stelele (doar pentru matul fără indicii și doar pentru elevii din Liga Stelelor)</h3>
      <p class="note">Categoriile: ${GRP.map(([g, t]) => `<b>${t.split(" ·")[0]}</b> – ${ACTIVE.filter(id => modeById(id).sub === g).map(L).join(", ")}`).join("; ")}.</p>
      <table><tr><th>Pentru ce</th><th>Stele</th><th>Cât de des</th></tr>
        <tr><td>🏁 Întrecere: locul 1 / 2 / 3<br><span class="note">${dupa(id => csOf(id).join(" / "))}<br>ultimul participant nu ia stea: la 3 elevi – locurile 1 și 2<br><b>a doua oară</b> pe podium în aceeași zi la același tip – jumătate din stele, <b>de la a treia</b> – 1 stea<br><b>doar 2 participanți</b> – numai locul 1, cam jumătate din stele: ${dupa(id => modeById(id).duel)}</span></td><td>${[...new Set(ACTIVE.map(id => csOf(id).join(" / ")))].map(x => `<b>${x}</b>`).join("<br>")}</td>
          <td>pe grupă, pentru fiecare tip de mat: cel mult ${limPremiate("KRR")} întreceri pe zi la „Două piese grele” și ${limPremiate("KR")} la celelalte categorii</td></tr>
        <tr><td>🥇 Primul mat la un tip de mat<br><span class="note">${VAL.map(n => `${cu(n)}: <b>+${n}</b>`).join(" · ")}</span></td><td>${VAL.map(n => `<b>+${n}</b>`).join(" / ")}</td><td>o dată pe tip</td></tr>
        <tr><td>☀️ Primul mat al zilei, fără indicii, în zilele de după primul mat<br><span class="note">${ACTIVE.filter(zilnicOf).map(id => `${L(id)}: <b>+${zilnicOf(id)}</b>`).join(" · ")}<br>se adună cu Matul zilei: de exemplu ${L("KBN")} = ${zilnicOf("KBN")} + ${zileiStele("KBN")} = <b>${zilnicOf("KBN") + zileiStele("KBN")}</b></span></td><td>${[...new Set(ACTIVE.map(zilnicOf))].filter(n => n).sort((a, b) => a - b).map(n => `<b>+${n}</b>`).join(" / ")}</td><td>o dată pe zi, la fiecare tip</td></tr>
        <tr><td>👑 Record nou al grupei la un tip<br><span class="note">${dupa(id => "+" + Reguli.bonusOf(id))}</span></td><td>${BON}</td><td>de fiecare dată</td></tr>
        <tr><td>🪜 Treptele la ${Object.keys(TREPTE).map(L).join(" și ")}, fără indicii<br><span class="note">treapta 1: regele e în colț, mat în cel mult ${TREAPTA[1].lim} mutări · treapta 2: regele e la margine, îl duci în colț și dai mat · treapta 3: matul întreg (rândul „Primul mat”)</span></td><td><b>+${TREAPTA[1].stele}</b> / <b>+${TREAPTA[2].stele}</b></td><td>o dată pe treaptă și tip</td></tr>
        <tr><td>🎓 „Stăpânit” – ${ACTIVE.filter(poateStapani).map(L).join(", ")}: cel puțin ${STAPANIT.maturi} de maturi și cel puțin ${STAPANIT.procent}% reușite din toate încercările fără indicii, de la început<br><span class="note">${[...new Set(ACTIVE.filter(poateStapani).map(insignaOf))].map(v => `${ACTIVE.filter(id => insignaOf(id) === v).map(L).join(", ")}: <b>+${v}</b>`).join(" · ")}<br>insigna rămâne pentru totdeauna, chiar dacă procentul scade; de atunci, la întrecerile de acest tip elevul ia ${STAPANIT.intrecere} stea pe podium, iar la celelalte maturi – toate stelele. Tot ${STAPANIT.intrecere} stea ia și cine are ${STAPANIT.limita} de maturi la acel tip, chiar fără insignă</span></td><td>${[...new Set(ACTIVE.filter(poateStapani).map(insignaOf))].map(v => `<b>+${v}</b>`).join(" / ")}</td><td>o dată pe tip</td></tr>
        <tr><td>💪 Primul mat fără indicii, după ce a exersat cu indicii</td><td><b>+1</b></td><td>o dată pe tip</td></tr>
        ${Object.entries(Reguli.SERII).map(([g, s]) => `<tr><td>🔥 ${s.nume}: 5 maturi la rând cu ${ACTIVE.filter(id => modeById(id).grp === g).map(L).join(", ")},
          ${s.tipuri === 2 ? "cu amândouă tipurile" : `cu cel puțin ${s.tipuri} tipuri diferite`}</td><td><b>+${s.stele}</b></td><td>o dată pe zi</td></tr>`).join("")}
        <tr><td>⚡ Fulger – matul mai repede decât:<br><span class="note">${ACTIVE.map(id => `${L(id)} &lt; ${s(Reguli.PRAG[id])}`).join(" · ")}<br>stele: ${dupa(id => "+" + Reguli.bonusOf(id))}</span></td><td>${BON}</td><td>o dată pe tip</td></tr>
        <tr><td>🌟 Matul zilei – primul mat fără indicii de azi la tipul zilei (prin rotație: ${Reguli.ZILEI.map(L).join(", ")}; azi: <b>${L(matulZilei(Date.now()))}</b>)<br><span class="note">e pentru fiecare elev, cu oricâte încercări. La ${Object.keys(TREPTE).map(L).join(" și ")}: matul întreg +${zileiStele("KBB")}, iar o treaptă +${ZILEI_TREAPTA}; dacă dă apoi și matul întreg, primește diferența (cel mult ${zileiStele("KBB")} pe zi)</span></td><td><b>+${zileiStele("KR")}</b> / <b>+${zileiStele("KBB")}</b></td><td>o dată pe zi, fiecare elev</td></tr>
        <tr><td>👑 Colecția completă – mat fără indicii la toate cele ${COLECTIE.length} tipuri (insigna 👑 pe cartonaș)</td><td><b>+${Reguli.COLECTIE_STELE}</b></td><td>o singură dată</td></tr>
        <tr><td>📈 Cel mai mare progres al săptămânii (Clasament → butonul „+1”)</td><td><b>+1</b></td><td>o dată pe săptămână, pe grupă</td></tr></table>
      <p class="note">🔥 Seriile: un mat din altă serie nu rupe seria. Seria se rupe la pat, remiză, piesă pierdută, renunțare sau joc cu indicii, într-un mat din seria ei. Progresul se vede sub ceas.</p>
      <p class="note">Stelele intră singure în Liga Stelelor, cu motivul „⏱️ Mat la viteză – întrecere” sau „♜ Mat la viteză – realizare” și o notiță (de exemplu „Fulger – Rege + Damă, 0:17.4”).
        Încercările cu indicii apar în clasament cu 💡, dar nu primesc stele. Elevii scriși de mână nu primesc stele.</p>
      <h3>🏁 Întrecerea de duminică</h3><ol>
        <li><b>👥 Prezența</b>, o dată pe zi: „🏁 Întrecere” → „Fă prezența”, cu PIN-ul profesorului; bifați cine a venit, din toate grupele. Absenții apar gri și nu pot juca la întreceri. <b>Fără prezență, întrecerea nu dă stele.</b>
          Cine întârzie se adaugă cu PIN-ul. Când pleacă un elev, apăsați „🚪 A plecat” (fără PIN; stelele lui rămân). După ${Reguli.PAUZA / 60000} de minute fără activitate cartonașul devine 💤 și cere PIN-ul.</li>
        <li>„🏁 Întrecere” → alegeți grupa și tipul de mat → „Începe întrecerea”.</li>
        <li>Toți elevii primesc <b>aceleași poziții</b> (3; la ${ACTIVE.filter(id => modeById(id).poz === 1).map(L).join(" și ")} – una singură), dar <b>întoarse sau oglindite</b> diferit pentru fiecare elev,
          ca să nu le recunoască de pe ecran. Calculatorul se apără exact la fel pentru toți; indiciile sunt oprite.</li>
        <li>Timpul elevului = suma pozițiilor. Pat, repetare de 3 ori, 50 de mutări, piesă pierdută sau renunțare = <b>descalificat</b>: elevul apare în clasament fără loc, cu poziția și motivul.</li>
        <li><b>O singură încercare.</b> Doar la o problemă tehnică profesorul dă încă o șansă: butonul ↺ din clasamentul întrecerii, cu PIN-ul profesorului (același ca la testul „Expediția Regelui”).</li>
        <li><b>Adversar real</b> = a rezolvat o poziție sau a făcut cel puțin ${MIN_MUTARI} mutări, oricum s-a terminat. Cu un singur jucător real, întrecerea nu dă stele.</li>
        <li><b>Oaspeți:</b> elevii din altă grupă se aleg cu „➕ Elev din …”, de pe cartonașul lor. Se numără ca adversari și la limita de întreceri pe zi, dar nu iau stele. „Alt nume” joacă în afara clasamentului.</li>
        <li><b>„Anulează întrecerea”</b> cere PIN-ul profesorului după ce a pornit primul elev. Tot PIN cere și „Șterge rezultatele de azi” din Clasament.</li>
        <li>Un elev participă la cel mult ${Reguli.MAX_INTRECERI} întreceri pe zi (elevii care au ajuns la limită apar gri; încă o întrecere – doar cu PIN-ul profesorului).</li>
        <li>„⭐ Încheie întrecerea” → podium și stelele în Ligă.</li></ol>
      <div class="f5box">⚠️ <b>Atenție la F5 înainte să dați stele de mână!</b><br>
        Dacă Liga Stelelor era deschisă în alt tab în timp ce Mat la viteză a dat stele, apăsați întâi <b>F5</b> în tabul Ligii (o reîncărcați).
        Altfel Liga își salvează datele vechi peste cele noi și <b>stelele date de Mat la viteză se pierd</b>.
        Cel mai sigur: închideți Liga cât timp elevii joacă și deschideți-o după aceea.</div>
      <h3>📱 Pentru acasă</h3><p class="note">Elevii se antrenează pe telefon la <b>${esc(window.QR_URL || "")}</b> (fără stele). Butonul „📱 Acasă” arată codul QR mare, de proiectat.</p></div>`;
  }
  /* pașii matului (în ghid și în indicii) */
  const STEPS = {
    Q: ["<b>Strânge cușca cu dama.</b> Pune dama la o săritură de cal de regele advers: acolo nu o poate ataca, iar cușca se micșorează. Așa îl împingi spre margine.",
        "<b>Adu piesa ușoară.</b> Nebunul sau calul trebuie să apere un câmp lipit de regele advers. Regele tău nu te ajută, deci nu lăsa piesele lângă regele advers!",
        "<b>„Sărutul morții”.</b> Dama se lipește de regele advers, pe câmpul apărat de nebun sau cal: regele nu o poate lua – mat. Atenție la pat!"],
    BN: ["<b>Adună piesele în centru</b> și împinge regele advers la margine cu regele, nebunul și calul.",
         "<b>Află colțul bun:</b> matul se dă doar în colțul de culoarea nebunului (cu indicii e colorat cu auriu).",
         "<b>Mută-l spre colțul bun:</b> dacă regele a fugit în colțul greșit, du-l pe margine spre cel bun – calul face un drum în formă de „W”, nebunul îi taie drumul înapoi.",
         "<b>Matul în colțul bun:</b> regele tău stă în fața regelui advers, iar nebunul și calul dau ultimele șahuri. Ai 50 de mutări."],
  };
  function openGuide() {
    modal(`<div class="res wide guideres"><h1 style="color:var(--accent)">📜 Reguli</h1>${guideHTML()}<div class="btns"><button class="pri" data-act="close">Am înțeles</button></div></div>`);
  }
  function openQR() {
    modal(`<div class="res qrres"><h1 style="color:var(--accent)">📱 Antrenează-te acasă!</h1>
      <p>Deschide camera telefonului și îndreapt-o spre cod.<br>Atinge linkul care apare.</p>
      <div class="qr">${window.QR_SVG || ""}</div><p class="qrurl">${esc(window.QR_URL || "")}</p>
      <div class="btns"><button class="pri" data-act="close">Gata</button></div></div>`);
  }
  function show(id) {
    if (id !== "game" && G && !G.over) { G.over = true; cancelAnimationFrame(timerRaf); }
    if (id !== "game") { document.querySelectorAll(".modal").forEach(m => m.remove()); stopConfetti(); }
    document.querySelectorAll(".scr").forEach(s => s.classList.toggle("on", s.id === id));
    renderNav(id === "game" ? (G && G.kind === "intrecere" ? "contest" : "start") : id);
    refreshLiga();
    if (id === "start") renderStart();
    if (id === "lb") renderLB();
    if (id === "contest") renderContest();
    scrollTo(0, 0);
  }
  $("#nav").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.guide) return openGuide();
    if (b.dataset.qr) return openQR();
    if (b.dataset.nav) show(b.dataset.nav);
  });
  document.querySelector(".logo").addEventListener("click", openGuide);

  /* ---------- start ---------- */
  /* V4 (15.12.2026): tipurile la care elevul a dat mat fără indicii; cine le are pe toate primește insigna 👑 */
  const facute = pid => new Set(practice().filter(a => a.pid === pid && a.ok && !a.hints).map(a => a.mode));
  const colectie = pid => { const f = facute(pid); return COLECTIE.every(id => f.has(id)); };
  const stapanite = pid => ACTIVE.filter(id => poateStapani(id) && stap(practice(), pid, id).are);
  const insigne = pid => { const s = stapanite(pid); return (colectie(pid) ? ` <span title="Colecția completă">👑</span>` : "") + (s.length ? ` <span title="Stăpânit: ${s.map(id => modeById(id).label).join(", ")}">🎓</span>` : ""); };
  function kidCard(s, on, extra = "", cls = "", below = "") {
    return `<button class="kid ${on ? "on" : ""} ${cls}" data-kid="${s.id}">${extra}<div class="av" style="background:${s.color}33">${s.avatar}</div>
      <div class="nm">${esc(s.name)}${insigne(s.id)}</div><div class="st">⭐ ${starsOf(s.id)}</div>${below}</button>`;
  }
  /* câte stele dă primul mat (03.12.2026): până la 3 – stele desenate, mai multe – cifra și o stea (10 ⭐) */
  const steleMat = m => m.stele > 1 ? `<small class="lvl">${m.stele <= 3 ? "⭐".repeat(m.stele) + ` ${m.stele} stele` : `<span class="big">${m.stele}</span> ⭐`}</small>` : "";
  /* butoanele cu tipurile de mat, pe grupe; isOn(id), attr = data-mode / data-cm */
  function modeButtons(isOn, attr, radio = false) {
    return `<div class="modes">${GRP.map(([g, t]) => `<div class="mgrp">${t}</div>` + MODES.filter(m => m.sub === g).map(m =>
      `<button class="mode ${radio ? "radio" : ""} ${isOn(m.id) ? "on" : ""}" data-${attr}="${m.id}"><span class="box">✓</span><span class="ic">${ico(m)}</span>
        <span><b>${m.label}</b>${steleMat(m)}${attr === "mode" && MOD === "cerc" && ui.player && ui.player.sid && poateStapani(m.id) && stap(practice(), ui.player.pid, m.id).are ? `<small class="lvl">🎓 Stăpânit</small>` : ""}${MOD === "cerc" && m.id === matulZilei(Date.now()) ? `<small class="zilei">🌟 Matul zilei · +${zileiStele(m.id)} ⭐</small>` : ""}</span></button>`).join("")).join("")}</div>`;
  }
  /* 25.12.2026: treptele la 2 Nebuni și Nebun + Cal (un clic pornește treapta; treapta 3 = matul întreg) */
  function trepteHTML() {
    const p = ui.player, st = MOD === "cerc";
    const ziua = (id, p) => { const luat = p ? zileiLuate(db.attempts, p.pid, Date.now()) : 0, tot = zileiStele(id);
      return luat >= tot ? "✅ luat azi" : luat ? `matul întreg: încă +${tot - luat} ⭐` : `o treaptă +${ZILEI_TREAPTA} ⭐, matul întreg +${tot} ⭐`; };
    const b = (id, tr, t, n) => { const ok = p && (tr === 3 ? (st ? !zilnicLiber({pid: p.pid, mode: id, ts: Date.now()}, practice()) : facute(p.pid).has(id)) : treptaLuata(db.attempts, p.pid, id, tr));
      return `<button class="${ok ? "ok" : ""}" data-tr="${tr}" data-tm="${id}" ${p ? "" : "disabled"}>${ok ? "✅" : `<b>${tr}</b>`} ${t}${st && !ok ? ` <span>+${n} ⭐</span>` : ""}</button>`; };
    return `<div class="trepte"><b>🪜 Învață pe trepte</b> <span class="note">de la sfârșit spre început${p ? "" : ` · ${st ? "alegeți întâi elevul" : "scrie-ți întâi numele"}`}</span>
      ${Object.keys(TREPTE).map(id => `<div class="trow"><span class="tn">${ico(modeById(id))} ${modeById(id).label}${st && id === matulZilei(Date.now()) ? ` <small class="zilei">🌟 Matul zilei: ${ziua(id, p)}</small>` : ""}</span>${b(id, 1, "Regele în colț", TREAPTA[1].stele)}${b(id, 2, "Regele la margine", TREAPTA[2].stele)}${b(id, 3, "Matul întreg", modeById(id).stele)}</div>`).join("")}</div>`;
  }
  function modesHTML() {
    return `${modeButtons(id => ui.modes.includes(id), "mode")}
      <p class="note" style="margin-top:8px">Dacă bifați mai multe, ele vin la întâmplare. Culoarea pieselor se schimbă singură.</p>
      ${trepteHTML()}
      <button class="switch ${ui.hints ? "on" : ""}" data-act="hints"><span class="tg"></span><span><b>💡 Cu indicii</b><br><span class="note">„cușca” regelui, piesele în pericol și pașii matului${MOD === "cerc" ? " · fără stele" : ""}</span></span></button>
      <button class="expbtn" data-act="exp"><span class="ic">🔬</span><span><b>Experiment: Rege + 2 Cai</b><br><span class="note">De ce cu doi cai matul nu se poate da? Încearcă și vezi! (fără timp și fără stele)</span></span></button>`;
  }
  function renderStart() {
    const sel = ui.player;
    let left;
    if (MOD === "cerc") {
      const tabs = groups().map(g => `<button data-grp="${g.id}" class="${ui.group === g.id ? "on" : ""}">${esc(g.name)}</button>`).join("")
        + `<button data-grp="new" class="${ui.group === "new" ? "on" : ""}">✏️ Alt nume</button>`;
      const body = ui.group === "new"
        ? `<div class="row"><input id="nn" maxlength="30" placeholder="Scrie numele elevului" value="${sel && !sel.sid ? esc(sel.name) : ""}"><button class="small" data-act="nn">OK</button></div>
           <p class="note" style="margin-top:10px">Rezultatul se păstrează, dar stelele se dau doar elevilor din Liga Stelelor.</p>`
        : `<div class="kids">${students(ui.group).map(s => kidCard(s, sel && sel.sid === s.id)).join("") || `<p class="empty">Grupa nu are elevi în Liga Stelelor.</p>`}</div>`;
      left = `<div class="card"><h2>1. Cine joacă acum?</h2><p class="note">Elevii sunt luați din Liga Stelelor.</p><div class="tabs">${tabs}</div>${body}</div>`;
    } else {
      left = `<div class="card"><h2>1. Cum te numești?</h2>
        <div class="row"><input id="nn" maxlength="30" placeholder="Scrie numele tău" value="${esc(ui.homeName)}"><button class="small" data-act="nn">OK</button></div>
        <p class="note" style="margin-top:12px">Alege-ți un avatar:</p>
        <div class="avs">${AVATARS.map(a => `<button data-av="${a}" class="${ui.homeAvatar === a ? "on" : ""}">${a}</button>`).join("")}</div>
        <p class="note" style="margin-top:14px">Antrenează-te acasă! Recordurile tale se păstrează pe acest telefon.</p></div>`;
    }
    $("#start").innerHTML = `<div class="start">${left}
      <div class="card"><h2>2. Ce mat exersăm?</h2>${modesHTML()}
        <div class="who">${sel ? `<span style="font-size:34px">${sel.avatar}</span> Joacă: ${esc(sel.name)}` : `<span class="note">${MOD === "cerc" ? "Alegeți elevul din stânga." : "Scrie-ți numele mai sus."}</span>`}</div>
        ${lipsaHTML(sel)}
        <button class="go" data-act="go" ${sel && ui.modes.length ? "" : "disabled"}>▶ Începe!</button></div></div>`;
  }
  /* V5 (15.12.2026): ce maturi îi lipsesc elevului și câte stele ar primi pentru ele */
  function lipsaHTML(sel) {
    if (MOD !== "cerc" || !sel || !sel.sid) return "";
    const f = facute(sel.pid), lipsa = COLECTIE.filter(id => !f.has(id));
    if (!lipsa.length) return `<p class="lipsa">👑 <b>Colecția completă!</b> Ai dat mat la toate cele ${COLECTIE.length} tipuri.</p>`;
    return `<p class="lipsa">🎯 <b>Îți lipsesc:</b> ${lipsa.map(id => `${modeById(id).label} (+${modeById(id).stele} ⭐)`).join(", ")}<br>
      <span class="note">Toate cele ${COLECTIE.length} = 👑 Colecția completă: încă +${Reguli.COLECTIE_STELE} ⭐</span></p>`;
  }
  function takeName() {
    const v = ($("#nn") || {}).value; if (!v || !v.trim()) return;
    if (MOD === "cerc") ui.player = {pid: "n:" + v.trim().toLowerCase(), sid: null, name: v.trim(), avatar: "🙂", color: "#6c4cff", group: null};
    else { ui.homeName = v.trim(); ui.player = homePlayer(); }
  }
  $("#start").addEventListener("click", e => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.grp) ui.group = t.dataset.grp;
    else if (t.dataset.kid) { const s = liga.students.find(x => x.id === t.dataset.kid); ui.player = {pid: s.id, sid: s.id, name: s.name, avatar: s.avatar, color: s.color, group: s.group}; }
    else if (t.dataset.mode) { const id = t.dataset.mode; ui.modes = ui.modes.includes(id) ? ui.modes.filter(x => x !== id) : [...ui.modes, id]; }
    else if (t.dataset.av) { ui.homeAvatar = t.dataset.av; if (ui.homeName) ui.player = homePlayer(); }
    else if (t.dataset.act === "hints") ui.hints = !ui.hints;
    else if (t.dataset.act === "nn") takeName();
    else if (t.dataset.act === "go") { save(); return startPractice(); }
    else if (t.dataset.act === "exp") { save(); return startExperiment(1); }
    else if (t.dataset.tr) { save(); return startTreapta(t.dataset.tm, +t.dataset.tr); }
    save(); renderStart();
  });
  $("#start").addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "nn") { takeName(); save(); renderStart(); } });

  /* ---------- tabla și jocul ---------- */
  let G = null, timerRaf = null;
  function boardSize() {
    if (innerWidth <= 700) { // telefon: sus timpul, apoi tabla, sub ea indiciile – totul pe un ecran
      const hdr = (document.querySelector("header") || {offsetHeight: 110}).offsetHeight;
      return Math.max(220, Math.min(innerWidth - 40, innerHeight - hdr - 120 - (hintsOn() ? 110 : 20)));
    }
    return Math.max(240, Math.min(innerHeight - 120, innerWidth - 420));
  }
  const hintsOn = () => G && (G.kind === "experiment" || (cuIndicii(G.kind) && ui.hints));
  const cuIndicii = kind => kind === "antrenament" || kind === "treapta";
  function startPractice() {
    const mode = modeById(ui.modes[Math.random() * ui.modes.length | 0]);
    const {b, A} = genPosition(mode);
    beginBoard({b, A, mode, kind: "antrenament", rng: Math.random});
  }
  function startTreapta(id, tr) {
    const mode = modeById(id); if (!ui.player || !TREPTE[id]) return show("start");
    if (tr === 3) { ui.modes = [id]; save(); return startPractice(); }
    const {b, A} = genTreapta(mode, tr);
    beginBoard({b, A, mode, kind: "treapta", treapta: tr, rng: Math.random});
  }
  /* experimentul cu 2 cai: partea 1 – apărare corectă; partea 2 – regele greșește */
  const EXP2 = {b8: "bK", b6: "wK", e6: "wN", f6: "wN"}; // albul: Cd7+ … Ra8?? Cc7#
  function symPos(spec) { // una din cele 8 simetrii ale tablei (pentru regi și cai nu contează)
    const fx = Math.random() < .5, fy = Math.random() < .5, tr = Math.random() < .5, b = Array(64).fill(null);
    let k = 0;
    for (const [n, v] of Object.entries(spec)) {
      let f = n.charCodeAt(0) - 97, r = n.charCodeAt(1) - 49;
      if (tr) [f, r] = [r, f];
      if (fx) f = 7 - f;
      if (fy) r = 7 - r;
      b[r * 8 + f] = {id: v === "bK" ? "dk" : v === "wK" ? "ak" : "a" + k++, t: v[1], c: v[0]};
    }
    return b;
  }
  function startExperiment(part) {
    const mode = modeById("KNN"), p = ui.player || {pid: "exp", name: "Cercetător", color: "#6c4cff", group: null};
    const pos = part === 1 ? genPosition(mode) : {b: symPos(EXP2), A: "w"};
    beginBoard({b: pos.b, A: pos.A, mode, kind: "experiment", part, rng: Math.random, player: Object.assign({}, p, {avatar: "🔬"})});
  }
  function beginBoard(o) {
    stopConfetti(); document.querySelectorAll(".modal").forEach(m => m.remove());
    G = Object.assign(o, {D: opp(o.A), moves: 0, sel: null, last: null, over: true, busy: false, t0: 0, hintsUsed: cuIndicii(o.kind) && ui.hints, seen: new Map()});
    notePos(G.b, G.A);
    show("game");
    const p = G.player || ui.player, m = G.mode;
    const exp = G.kind === "experiment", tr = G.kind === "treapta" ? G.treapta : 0;
    const steps = G.kind === "intrecere"
      ? `<div class="steps">${G.run.n > 1 ? "" : `<span class="on">Poziția unică</span>`}${(G.run.n > 1 ? Array.from({length: G.run.n}, (_, i) => i) : []).map(i => `<span class="${i < G.run.idx ? "ok" : i === G.run.idx ? "on" : ""}">${i < G.run.idx ? "✓ " + fmt(G.run.times[i]) : "Poziția " + (i + 1)}</span>`).join("")}</div>`
      : exp ? `<div class="steps"><span class="${G.part === 1 ? "on" : "ok"}">🔬 Partea 1: apărare corectă</span><span class="${G.part === 2 ? "on" : ""}">Partea 2: regele greșește</span></div>`
      : tr ? `<div class="steps"><span class="on">🪜 Treapta ${tr}: ${tr === 1 ? `mat în cel mult ${TREAPTA[1].lim} mutări` : "du regele în colț și dă mat"}</span></div>` : "";
    $("#game").innerHTML = `<div class="game">
      <div class="boardwrap"><div class="board" id="board"></div></div>
      <div class="side">
        <div class="card player"><div class="av" style="background:${p.color}33">${p.avatar}</div><div><b>${esc(p.name)}</b><span>${ico(m)} ${m.label}${G.kind === "intrecere" ? " · 🏁 întrecere" : ""}</span></div></div>
        ${steps}
        <div class="color ${G.A}">${G.A === "w" ? "⚪ Joci cu ALBELE" : "⚫ Joci cu NEGRELE"}</div>
        <div class="card tcard"><div class="timer" id="timer">0:00.0</div>
          <div class="stats" style="margin-top:10px"><div><b id="mv">0</b><span>mutări${tr ? ` din ${TREAPTA[tr].lim}` : m.id === "KBN" ? " din 50" : exp ? ` din ${G.part === 1 ? 20 : 30}` : ""}</span></div><div><b id="best">–</b><span>${G.kind === "intrecere" ? "timp total" : exp ? "experiment" : tr ? "treapta" : "recordul tău"}</span></div></div>
          <div class="rec" id="rec" style="margin-top:8px"></div>${G.kind === "antrenament" ? `<div class="serie" id="ser"></div><div class="serie" id="stp"></div>` : ""}</div>
        <div class="hintbox" id="hint"></div>
        ${cuIndicii(G.kind) ? `<button class="switch ${ui.hints ? "on" : ""}" data-act="hints"><span class="tg"></span><b>💡 Indicii</b></button>` : ""}
        <button class="giveup" data-act="giveup">${exp ? (G.part === 1 ? "🤔 M-am convins!" : "🏳️ Gata") : "🏳️ Renunț la poziție"}</button>
      </div></div>`;
    if (G.kind === "intrecere") $("#best").textContent = fmt(G.run.times.reduce((a, x) => a + x, 0));
    else if (exp) { $("#best").textContent = "🔬"; $("#rec").textContent = "Aici nu contează timpul – urmărește ce face regele."; }
    else if (tr) { $("#best").textContent = tr + "/3"; $("#rec").textContent = treptaText(p, m.id, tr); }
    else {
      const pb = bestClean(m.id, a => a.pid === p.pid), rec = recordFor(m.id, p.group);
      $("#best").textContent = pb ? fmt(pb.ms) : "–";
      $("#rec").textContent = rec ? `👑 Recordul${MOD === "cerc" ? " grupei" : ""}: ${fmt(rec.ms)} – ${rec.name}` : "👑 Încă nu există record – fii primul!";
      $("#ser").innerHTML = serieHTML(p, m.id); $("#stp").innerHTML = stapHTML(p, m.id);
    }
    document.documentElement.style.setProperty("--bs", boardSize() + "px");
    buildBoard(); render();
    const cd = document.createElement("div"); cd.className = "countdown"; $(".boardwrap").appendChild(cd);
    let n = 3;
    const step = () => {
      if (!G || G.cd !== cd) return;
      if (n === 0) {
        cd.innerHTML = `<span style="font-size:.5em">Start!</span>`; sfx.mate();
        setTimeout(() => { if (G.cd !== cd) return; cd.remove(); G.over = false; G.t0 = performance.now(); render(); tick(); }, 450);
        return;
      }
      cd.innerHTML = `<span>${n}</span>`; sfx.tick(); n--; setTimeout(step, 750);
    };
    G.cd = cd; step();
  }
  /* regula repetării: aceeași poziție (cu același jucător la mutare) de 3 ori = remiză */
  function notePos(b, side) { const k = Sah.posKey(b, side); G.seen.set(k, (G.seen.get(k) || 0) + 1); return G.seen.get(k); }
  const seenCount = (b, side) => G.seen.get(Sah.posKey(b, side)) || 0;
  function tick() { if (!G || G.over) return; $("#timer").textContent = fmt(performance.now() - G.t0); timerRaf = requestAnimationFrame(tick); }
  const disp = s => G.A === "w" ? [F(s), 7 - R(s)] : [7 - F(s), R(s)];
  function buildBoard() {
    let h = "";
    for (let s = 0; s < 64; s++) {
      const [c, r] = disp(s), light = (F(s) + R(s)) % 2 === 1;
      let co = "";
      if (r === 7) co += `<span class="coord f">${"abcdefgh"[F(s)]}</span>`;
      if (c === 0) co += `<span class="coord r">${R(s) + 1}</span>`;
      h += `<div class="sq ${light ? "l" : "d"}" data-s="${s}" style="left:${c * 12.5}%;top:${r * 12.5}%">${co}<span class="dot"></span></div>`;
    }
    $("#board").innerHTML = h;
  }
  function render() {
    const bd = $("#board"), b = G.b;
    const hints = hintsOn() && !G.over;
    // fără indicii nu se arată mutările posibile
    const targets = hints && G.sel != null ? legal(b, G.A).filter(m => m.from === G.sel) : [];
    const cg = hints ? cage(b, G.D) : new Set();
    const hang = hints ? hanging(b, G.A) : [];
    // mutările care ar repeta a treia oară o poziție (remiză)
    const repMove = m => seenCount(applyM(b, m), G.D) >= 2;
    const repNow = hints && (seenCount(b, G.A) >= 2 || legal(b, G.A).some(repMove));
    const gc = hints && G.mode.id === "KBN" ? goodCorners(b, G.A) : [];
    bd.querySelectorAll(".sq").forEach(el => {
      const s = +el.dataset.s, t = targets.find(m => m.to === s);
      el.classList.toggle("sel", s === G.sel);
      el.classList.toggle("tgt", !!t);
      el.classList.toggle("capt", !!(t && t.cap));
      el.classList.toggle("rep", !!(t && repMove(t)));
      el.classList.toggle("last", !!G.last && (G.last.from === s || G.last.to === s));
      el.classList.toggle("cage", cg.has(s) && !b[s]);
      el.classList.toggle("goodc", gc.includes(s));
    });
    const alive = new Set();
    b.forEach((p, s) => {
      if (!p) return; alive.add(p.id);
      let el = bd.querySelector(`.pc[data-id="${p.id}"]`);
      if (!el) { el = document.createElement("div"); el.className = "pc"; el.dataset.id = p.id; el.innerHTML = pieceSVG(p.t, p.c); bd.appendChild(el); }
      const [c, r] = disp(s);
      el.style.left = c * 12.5 + "%"; el.style.top = r * 12.5 + "%";
      el.classList.toggle("check", p.t === "K" && p.c === G.D && inCheck(b, G.D) && !G.over);
      el.classList.toggle("danger", hang.includes(s));
      el.classList.toggle("fix", !!p.fix);
    });
    bd.querySelectorAll(".pc").forEach(el => { if (!alive.has(el.dataset.id) && !el.classList.contains("boom")) el.remove(); });
    $("#mv").textContent = G.moves;
    const hb = $("#hint");
    if (hints) {
      hb.classList.add("on");
      const st = stepHTML(b);
      hb.innerHTML = `Cușca regelui: <span class="big">${cg.size}</span> ${cg.size === 1 ? "câmp" : "câmpuri"}.${st ? "" : " Micșoreaz-o pas cu pas!"}` + st
        + (hang.length ? `<br><span style="color:var(--bad)">⚠️ Atenție! ${NAME[b[hang[0]].t]} poate fi luat de rege!</span>` : "")
        + (repNow ? `<div class="repwarn">🔁 <b>Atenție, repetare!</b> Te învârți pe loc – aceeași poziție a apărut deja de 2 ori.
            Dacă se repetă încă o dată, partida se termină <b>remiză</b> și jocul se oprește. Caută o mutare nouă!
            <small>Mutările care repetă poziția au cercul portocaliu.</small></div>` : "");
    } else hb.classList.remove("on");
  }
  /* pasul matului potrivit poziției de pe tablă */
  function stepHTML(b) {
    const id = G.mode.id, dk = kingSq(b, G.D), box = (n, tot, t) => `<div class="stepbox"><span class="stepn">Pasul ${n}/${tot}</span> ${t}</div>`;
    if (G.kind === "experiment") {
      if (G.part === 1) return `<div class="stepbox">🔬 Încearcă să închizi regele în colț și să-i dai mat cu cei doi cai. Calculatorul se apără corect.${G.moves >= 10 ? " <b>Merge? Dacă te-ai convins, apasă „M-am convins!”.</b>" : ""}</div>`;
      return `<div class="stepbox">🔬 Acum regele <b>greșește</b>: se duce singur spre colț. ${mateIn1(b, G.A) ? "<b>Ai mat dintr-o mutare – găsește-l!</b>" : "Dă-i șah cu un cal când e lângă colț!"}</div>`;
    }
    if (G.kind === "treapta" && mateIn1(b, G.A)) return `<div class="stepbox">🪜 <b>Ai mat dintr-o mutare – găsește-l!</b></div>`;
    if (G.kind === "treapta" && G.treapta === 1) return `<div class="stepbox">🪜 Regele e deja în colț. Ia-i câmpul de scăpare, dar lasă-i o mutare (altfel e pat!), apoi dă șah mat.</div>`;
    if (G.mode.fix) {
      if (mateIn1(b, G.A)) return box(3, 3, STEPS.Q[2] + " <b>Matul e gata – găsește-l!</b>");
      return onEdge(dk) ? box(2, 3, STEPS.Q[1]) : box(1, 3, STEPS.Q[0]);
    }
    if (id === "KBN") {
      const d = Math.min(...goodCorners(b, G.A).map(c => cheb(dk, c)));
      if (!onEdge(dk)) return box(1, 4, STEPS.BN[0] + " " + STEPS.BN[1]);
      return d >= 3 ? box(3, 4, STEPS.BN[2]) : box(4, 4, STEPS.BN[3]);
    }
    return "";
  }
  $("#game").addEventListener("click", e => {
    const t = e.target.closest("button");
    if (t && t.dataset.act === "hints") {
      ui.hints = !ui.hints; if (ui.hints) G.hintsUsed = true; t.classList.toggle("on", ui.hints); save();
      document.documentElement.style.setProperty("--bs", boardSize() + "px"); return render();
    }
    if (t && t.dataset.act === "giveup") { if (G && !G.over) finish(G.kind === "experiment" && G.part === 1 ? "convins" : "renunt"); return; }
    const sq = e.target.closest(".sq"); if (!sq || !G || G.over || G.busy) return;
    const s = +sq.dataset.s, p = G.b[s];
    if (G.sel != null) { const m = legal(G.b, G.A).find(m => m.from === G.sel && m.to === s); if (m) return playerMove(m); }
    G.sel = p && p.c === G.A && !p.fix ? (G.sel === s ? null : s) : null;
    render();
  });
  function playerMove(m) {
    G.b = applyM(G.b, m); G.moves++; G.last = m; G.sel = null;
    const rep = notePos(G.b, G.D);
    sfx.move(); render();
    const dm = legal(G.b, G.D);
    if (dm.length === 0) return finish(inCheck(G.b, G.D) ? "mat" : "pat");
    if (rep >= 3) return finish("repetare");
    if (inCheck(G.b, G.D)) sfx.check();
    if (G.kind === "experiment" && G.moves >= (G.part === 1 ? 20 : 30)) return finish(G.part === 1 ? "convins" : "limita");
    if (G.moves >= (G.kind === "treapta" ? TREAPTA[G.treapta].lim : 50)) return finish("limita");
    G.busy = true;
    const game = G;
    setTimeout(() => {
      if (G !== game || G.over) return;
      const t1 = performance.now();
      const d = G.kind === "intrecere" && G.run.sym ? symDefender() : defenderMove(G.b, G.D, G.rng, {ajuta: G.kind === "experiment" && G.part === 2});
      G.t0 += performance.now() - t1; // cât „se gândește” regele nu intră în timpul elevului
      const capEl = d.cap ? $(`.pc[data-id="${d.cap.id}"]`) : null;
      G.b = applyM(G.b, d); G.last = d; G.busy = false;
      if (capEl) { capEl.classList.add("boom"); setTimeout(() => capEl.remove(), 950); }
      const rep = notePos(G.b, G.A);
      sfx.move(); render();
      if (d.cap) finish("pierdut", d.cap);
      else if (rep >= 3) finish("repetare");
    }, 450);
  }

  /* întrecerea cu poziția întoarsă (15.12.2026): regele „gândește” în poziția neîntoarsă și mutarea se întoarce înapoi –
     astfel apărarea e exact aceeași pentru toți elevii */
  function symDefender() {
    const k = G.run.sym, d0 = defenderMove(symBoard(G.b, symInv(k)), G.D, null);
    const from = symSq(d0.from, k), to = symSq(d0.to, k);
    return legal(G.b, G.D).find(m => m.from === from && m.to === to) || defenderMove(G.b, G.D, null);
  }
  /* ---------- rezultate ---------- */
  const practice = () => db.attempts.filter(a => a.kind !== "intrecere" && a.kind !== "treapta");
  /* insigna 🎓 „Stăpânit”: cât mai are elevul (doar la cerc) */
  function stapHTML(p, mode) {
    if (MOD !== "cerc" || !p || !p.sid) return "";
    const zi = !zilnicOf(mode) ? "" : !zilnicLiber({pid: p.pid, mode, ts: Date.now()}, practice()) ? "✅ Stelele de azi pentru acest mat sunt luate."
      : `☀️ ${facute(p.pid).has(mode) ? `Primul mat de azi: +${zilnicOf(mode)}` : `Primul tău mat la acest tip: +${modeById(mode).stele}`} ⭐`;
    if (!poateStapani(mode)) return zi;
    const s = stap(practice(), p.pid, mode);
    return (zi ? zi + "<br>" : "") + (s.are ? `🎓 <b>Stăpânit!</b> Încearcă maturile mai grele: acolo iei toate stelele.` : `🎓 Stăpânit: <b>${cate(s.reusite, "mat", "maturi")}</b> (minimum ${STAPANIT.maturi}) · <b>${s.pct}%</b> reușite (minimum ${STAPANIT.procent}%)${!zi && s.maiTrebuie <= STAPANIT.maturi ? ` · mai trebuie ${s.maiTrebuie === 1 ? "un mat" : cate(s.maiTrebuie, "mat", "maturi") + " la rând"}` : ""} · +${insignaOf(mode)} ⭐`);
  }
  function treptaText(p, mode, tr) {
    if (MOD !== "cerc" || !p || !p.sid) return "Aici nu contează timpul – contează să dai mat.";
    const now = Date.now(), zi = mode === matulZilei(now) && !zileiLuate(db.attempts, p.pid, now) ? ` 🌟 Matul zilei: +${ZILEI_TREAPTA} ⭐` : "";
    return (treptaLuata(db.attempts, p.pid, mode, tr) ? "✅ Stelele acestei trepte sunt luate." : `Prima dată fără indicii: +${TREAPTA[tr].stele} ⭐`) + zi;
  }
  /* progresul seriei zilei (doar la cerc, pentru elevii din Ligă) */
  function serieHTML(p, mode, rupta = false) {
    const g = grupa(mode), s = SERII[g];
    if (MOD !== "cerc" || !p || !p.sid || !s) return "";
    const st = serie(practice(), p.pid, g, Date.now());
    if (st.luata) return `✅ ${s.nume} de azi e luată (+${s.stele} ⭐)`;
    if (rupta) return `💔 ${s.nume} s-a întrerupt – începe din nou de la 0/5 (+${s.stele} ⭐)`;
    return `🔥 ${s.nume}: <b>${st.maturi}/5</b> maturi · <b>${st.tipuri}</b> din ${st.trebuie} tipuri diferite · +${s.stele} ⭐`;
  }
  function bestClean(mode, f) { return practice().filter(a => a.mode === mode && a.ok && !a.hints && f(a)).sort(maiBun)[0] || null; }
  function recordFor(mode, group) { return bestClean(mode, a => MOD !== "cerc" || a.group === group); }
  const numsHTML = (ms, moves, lblT = "timp") => `<div class="nums"><div><b>${fmt(ms)}</b>${lblT}</div><div><b>${moves}</b>mutări</div></div>`;

  function finish(result, cap) {
    G.over = true; cancelAnimationFrame(timerRaf); G.result = result; G.cap = cap;
    const ms = Math.round(performance.now() - G.t0);
    $("#timer").textContent = fmt(ms);
    render();
    const bd = $("#board");
    if (result === "mat") { const k = $(`.pc[data-id="dk"]`); k && k.classList.add("mated"); sfx.mate(); confetti(G.kind === "intrecere" ? 90 : 160); }
    if (result === "pat" || result === "repetare") { sfx.pat(); flash("grey"); bd.classList.add("pat", "shake"); }
    if (result === "pierdut") { sfx.boom(); flash("red"); bd.classList.add("shake"); }
    if (G.kind === "intrecere") return finishContestPosition(result, ms, cap);
    if (G.kind === "experiment") return finishExperiment(result);
    if (G.kind === "treapta") return finishTreapta(result, ms, cap);

    const p = ui.player, prior = practice();
    const prevRec = recordFor(G.mode.id, p.group), prevPB = bestClean(G.mode.id, a => a.pid === p.pid);
    const att = {id: uid(), pid: p.pid, sid: p.sid, name: p.name, avatar: p.avatar, color: p.color, group: p.group, mode: G.mode.id,
      ok: result === "mat", result, ms, moves: G.moves, hints: G.hintsUsed, ts: Date.now(), kind: "antrenament"};
    db.attempts.push(att); save();
    const btns = `<div class="btns"><button class="pri" data-act="again">🔁 Poziție nouă</button>${MOD === "cerc" ? `<button data-act="other">👤 Alt elev</button>` : ""}<button data-act="lb">🏆 Clasament</button></div>`;
    /* seria zilei: s-a rupt acum? (avea maturi la rând, nu era luată, iar încercarea asta nu e un mat curat) */
    const g0 = grupa(G.mode.id), ser0 = MOD === "cerc" && p.sid && SERII[g0] ? serie(prior, p.pid, g0, att.ts) : null;
    const rupta = !!ser0 && ser0.maturi > 0 && !ser0.luata && (!att.ok || att.hints);
    const serBox = () => { const h = serieHTML(p, G.mode.id, rupta); return h ? `<p class="serie">${h}</p>` : ""; };
    if ($("#ser")) $("#ser").innerHTML = serieHTML(p, G.mode.id); // linia de sub ceas, pentru „Vezi poziția”
    if ($("#stp")) $("#stp").innerHTML = stapHTML(p, G.mode.id);
    if (result !== "mat") return failModal(result, cap, numsHTML(ms, G.moves), btns, 900, serBox());

    let ribbon = "", crown = "";
    if (!att.hints && (!prevRec || zec(ms) < zec(prevRec.ms))) {
      crown = `<div class="crown">👑</div>`;
      ribbon = !prevRec ? `<div class="ribbon">👑 PRIMUL RECORD!<small>${G.mode.label}${MOD === "cerc" ? " · " + esc(groupName(p.group) || "") : ""}</small></div>`
        : prevRec.pid === p.pid ? `<div class="ribbon">👑 RECORD NOU!<small>Ți-ai bătut propriul record (${fmt(prevRec.ms)})</small></div>`
        : `<div class="ribbon">👑 RECORD NOU!<small>L-ai întrecut pe ${esc(prevRec.name)} ${prevRec.avatar} (${fmt(prevRec.ms)})</small></div>`;
      setTimeout(() => { sfx.record(); flash("gold"); confetti(220, GOLD); }, 700);
    } else if (!att.hints && prevRec && zec(ms) === zec(prevRec.ms)) {
      ribbon = prevRec.pid === p.pid ? `<div class="ribbon pb">🤝 Ai egalat recordul!<small>Același timp ca înainte: ${fmt(prevRec.ms)}</small></div>`
        : `<div class="ribbon pb">🤝 Ai egalat recordul${MOD === "cerc" ? " grupei" : ""}!<small>Recordul rămâne al lui ${esc(prevRec.name)} ${prevRec.avatar}, care l-a făcut primul</small></div>`;
    } else if (!att.hints && prevPB && zec(ms) < zec(prevPB.ms)) ribbon = `<div class="ribbon pb">⭐ Record personal!<small>Înainte: ${fmt(prevPB.ms)}</small></div>`;
    else if (!att.hints && prevPB && zec(ms) === zec(prevPB.ms)) ribbon = `<div class="ribbon pb">🤝 Ți-ai egalat recordul personal<small>${fmt(prevPB.ms)}</small></div>`;

    let starsHTML = "", star = null;
    if (MOD === "cerc") {
      const awards = starsForAttempt(att, prior, db.attempts.filter(a => a.kind === "treapta"));
      att.fulger = awards.some(a => a.tip === "fulger"); if (awards.some(a => a.tip === "stapanit")) att.stapanit = true; save();
      if (awards.length) ({starsHTML, star} = daStele(p, awards)); else if (att.hints) starsHTML = `<p class="note">💡 Cu indicii – fără stele. Încearcă și fără indicii!</p>`;
    }
    setTimeout(() => {
      const m = modalV(`<div class="res mat">${crown}<div class="em">🎉</div><h1>MAT!</h1>${ribbon}
        <p>${esc(p.name)} a dat mat cu ${G.A === "w" ? "albele" : "negrele"}${att.hints ? " (cu indicii 💡)" : ""}</p>${numsHTML(ms, G.moves)}${starsHTML}${serBox()}${btns}</div>`);
      if (star) animateStars(m, star.res.inainte, star.awards.reduce((a, x) => a + x.value, 0), 1400);
    }, 900);
  }
  /* scrie stelele în Ligă; întoarce cutia pentru fereastra rezultatului și datele pentru animație */
  function daStele(p, awards) {
    try {
      const r = Liga.scrieStele(localStorage, awards.map(({tip, ...a}) => a)); liga = r.state;
      const star = {awards, res: r.rezultate[0]};
      return {star, starsHTML: `<div class="starsbox"><div class="av" id="sav" style="background:${p.color}33">${p.avatar}</div><div>
        <div class="tot" id="stot">⭐ ${star.res.inainte}</div><ul>${awards.map(a => `<li>⭐ +${a.value} · ${esc(a.note)}</li>`).join("")}</ul></div></div>
        <p class="note f5">Stelele au intrat în Liga Stelelor. Dacă Liga e deschisă în alt tab, apăsați F5 în ea înainte să dați alte stele.</p>`};
    } catch (e) { return {star: null, starsHTML: `<p class="warn">Stelele nu s-au putut scrie în Ligă: ${esc(e.message)}</p>`}; }
  }
  /* ---------- treptele la 2 Nebuni și Nebun + Cal (25.12.2026) ---------- */
  function finishTreapta(result, ms, cap) {
    const p = ui.player, tr = G.treapta, id = G.mode.id;
    const att = {id: uid(), pid: p.pid, sid: p.sid, name: p.name, avatar: p.avatar, color: p.color, group: p.group, mode: id, treapta: tr,
      ok: result === "mat", result, ms, moves: G.moves, hints: G.hintsUsed, ts: Date.now(), kind: "treapta"};
    const awards = MOD === "cerc" ? starsForTreapta(att, db.attempts) : [];
    db.attempts.push(att); save();
    const go = (n, t, pri) => `<button class="${pri ? "pri" : ""}" data-act="tr" data-tr="${n}">${t}</button>`, mat = result === "mat";
    const btns = `<div class="btns">${mat ? go(tr + 1, tr === 1 ? "▶ Treapta 2" : "▶ Treapta 3: matul întreg", true) : ""}${go(tr, "🔁 Altă poziție", !mat)}<button data-act="other">🎯 Înapoi la maturi</button></div>`;
    if (!mat) return failModal(result, cap, numsHTML(ms, G.moves), btns, 900);
    let starsHTML = "", star = null;
    if (awards.length) ({starsHTML, star} = daStele(p, awards));
    else if (MOD === "cerc" && att.hints) starsHTML = `<p class="note">💡 Cu indicii – fără stele. Încearcă și fără indicii!</p>`;
    if ($("#rec")) $("#rec").textContent = treptaText(p, id, tr);
    setTimeout(() => {
      const m = modalV(`<div class="res mat"><div class="em">🪜</div><h1>MAT!</h1><div class="ribbon pb">Treapta ${tr} reușită<small>${G.mode.label} · ${TREAPTA[tr].nume}</small></div>
        <p>${esc(p.name)} a dat mat${att.hints ? " (cu indicii 💡)" : ""}</p>${numsHTML(ms, G.moves)}${starsHTML}${btns}</div>`);
      if (star) animateStars(m, star.res.inainte, star.awards.reduce((a, x) => a + x.value, 0), 1400);
    }, 900);
  }
  /* ---------- experimentul cu 2 cai ---------- */
  /* diagramă mică: câmpuri egale (poziționate ca pe tabla mare) și coordonatele a–h, 1–8 */
  function miniBoard(spec, marks = {}) {
    let h = "";
    for (let r = 7; r >= 0; r--) for (let f = 0; f < 8; f++) {
      const n = "abcdefgh"[f] + (r + 1), v = spec[n], mk = marks[n];
      h += `<div class="msq ${(f + r) % 2 ? "l" : "d"} ${mk || ""}${v ? "" : " solo"}" style="left:${f * 12.5}%;top:${(7 - r) * 12.5}%">${v ? pieceSVG(v[1], v[0]) : ""}${mk === "ok" ? "<i>✅</i>" : mk === "bad" ? "<i>❌</i>" : ""}</div>`;
    }
    return `<div class="minib"><div class="mranks">${[8, 7, 6, 5, 4, 3, 2, 1].map(n => `<span>${n}</span>`).join("")}</div>
      <div class="mini">${h}</div><span></span><div class="mfiles">${[..."abcdefgh"].map(c => `<span>${c}</span>`).join("")}</div></div>`;
  }
  function expHTML() {
    return `<div class="diag"><div>${miniBoard({a8: "bK", c7: "wK", c6: "wN", d5: "wN"}, {a8: "pat"})}
        <p><b>1. Închis de tot = PAT.</b> Negrul e la mutare: regele din a8 nu are niciun câmp liber, dar nu e în șah. Este <b>pat</b>, remiză – nu mai apuci să dai șah cu calul.</p></div>
      <div>${miniBoard({b8: "bK", b6: "wK", d7: "wN", e6: "wN"}, {a8: "bad", c8: "ok"})}
        <p><b>2. Mat doar dacă regele greșește.</b> Calul a dat șah din d7. Dacă regele merge în <b>a8 ❌</b>, Cc7 e mat. Dar regele poate merge în <b>c8 ✅</b> și scapă. Un apărător atent alege mereu c8.</p></div></div>
      <p class="concl">De aceea, <b>cu doi cai matul nu se poate forța</b>: regele scapă de fiecare dată, dacă nu greșește.</p>`;
  }
  function finishExperiment(result) {

    const again = `<div class="btns">${G.part === 1 ? `<button class="pri" data-act="exp2">▶ Partea 2: regele greșește</button>` : `<button class="pri" data-act="exp2">🔁 Încă o dată</button>`}<button data-act="other">🎯 Înapoi la maturi</button></div>`;
    const why = {pat: "A ieșit <b>pat</b> – exact capcana cu doi cai!", repetare: "Poziția s-a repetat de 3 ori – regele se tot învârte și scapă.",
      pierdut: "Regele a luat un cal – acum matul nu mai e posibil deloc.", limita: "Ai făcut 30 de mutări – regele nu a mai greșit."}[result] || "";
    let html;
    if (G.part === 1) html = result === "mat"
      ? `<div class="res wide mat"><div class="em">😲</div><h1>Mat?!</h1><p>Ai găsit o poziție foarte rară în care regele nu mai avea scăpare. De obicei, cu doi cai regele scapă mereu:</p>${expHTML()}${again}</div>`
      : `<div class="res wide"><div class="em">🔬</div><h1 style="color:var(--accent)">Ce s-a întâmplat?</h1>${why ? `<p>${why}</p>` : ""}${expHTML()}${again}</div>`;
    else html = result === "mat"
      ? `<div class="res wide mat"><div class="em">🎉</div><h1>MAT!</h1><p>Bravo! Dar matul a ieșit <b>doar pentru că regele a greșit</b> și a intrat singur în colț.<br>Un apărător atent ar fi scăpat – de aceea, cu doi cai, matul nu se poate forța.</p>${again}</div>`
      : `<div class="res wide"><div class="em">🔬</div><h1 style="color:var(--accent)">Regele a scăpat</h1>${why ? `<p>${why}</p>` : ""}${expHTML()}${again}</div>`;
    setTimeout(() => modal(html), result === "mat" ? 900 : 500);
  }
  function animateStars(m, from, n, delay) {
    const av = m.querySelector("#sav"), tot = m.querySelector("#stot"); if (!av) return;
    flyStars(av, n, j => { tot.innerHTML = `⭐ ${from + j + 1} <span class="plus">+${j + 1}</span>`; }, delay);
  }
  function failModal(result, cap, nums, btns, delay, extra = "") {
    const html = result === "pat"
      ? `<div class="res pat"><div class="zzz">💤</div><div class="em">😮</div><h1>PAT!</h1>
         <p>Regele nu mai are mutări, dar nu este în șah.<br>Este remiză – matul s-a pierdut.<br><b>Lasă-i regelui un câmp liber!</b></p>${extra}${nums}${btns}</div>`
      : result === "repetare"
      ? `<div class="res pat"><div class="zzz">🔁</div><div class="em">🤝</div><h1>REMIZĂ!</h1>
         <p>Aceeași poziție s-a repetat de 3 ori.<br>După regulile șahului, partida se termină remiză – matul s-a pierdut.<br><b>Nu te învârți pe loc: strânge cușca regelui!</b></p>${extra}${nums}${btns}</div>`
      : result === "pierdut"
      ? `<div class="res lost"><div class="em">💥</div><h1>Ai pierdut ${NAME[cap.t]}!</h1>
         <p>Regele a luat piesa neapărată.<br><b>Ține piesele departe de rege sau apără-le cu regele tău.</b></p>${extra}${nums}${btns}</div>`
      : `<div class="res lost"><div class="em">🏳️</div><h1>Încearcă din nou</h1><p>${result === "limita" ? (G.kind === "treapta" && G.treapta === 1 ? `La treapta 1 matul se dă în cel mult ${TREAPTA[1].lim} mutări.` : "Ai făcut 50 de mutări fără mat.") : "Ai renunțat la poziție."}</p>${extra}${nums}${btns}</div>`;
    setTimeout(() => modalV(html), delay);
  }
  function modal(html) {
    const m = document.createElement("div"); m.className = "modal"; m.innerHTML = html; $("#fx").appendChild(m);
    m.addEventListener("click", e => {
      const t = e.target.closest("button"); if (!t || !t.dataset.act) return;
      const act = t.dataset.act;
      if (act === "again") return startPractice();
      if (act === "exp2") return startExperiment(2);
      if (act === "tr") return startTreapta(G.mode.id, +t.dataset.tr);
      if (act === "next") return beginContestPosition(G.run, G.run.idx + 1);
      if (act === "backup") return;
      if (act === "view") return viewPosition(m);
      m.remove();
      if (act === "other") show("start");
      if (act === "lb") show("lb");
      if (act === "contest") show("contest");
    });
    return m;
  }

  /* ---------- „👀 Vezi poziția”: fereastra se ascunde, iar pe tablă se explică de ce s-a terminat (03.12.2026) ---------- */
  function modalV(html) {
    const m = modal(html), b = m.querySelector(".res .btns");
    if (b && G && G.over) b.insertAdjacentHTML("beforebegin", `<button class="viewpos" data-act="view">👀 Vezi poziția</button>`);
    return m;
  }
  const sqName = s => "abcdefgh"[F(s)] + (R(s) + 1);
  const Mare = s => s[0].toUpperCase() + s.slice(1);
  /* piesele (culoarea c) care bat câmpul s, cu regele advers scos de pe tablă (ca să se vadă și câmpurile „din spatele” lui) */
  function batute(b, s, c, fara) {
    const b2 = b.slice(); if (fara != null) b2[fara] = null;
    return b2.map((p, i) => p && p.c === c && i !== s && Sah.attacksFrom(b2, i).includes(s) ? i : -1).filter(i => i >= 0);
  }
  function whyData() {
    const b = G.b, D = G.D, k = Sah.kingSq(b, D), r = G.result, out = {king: null, chk: [], xs: [], text: ""};
    const cul = D === "b" ? "negru" : "alb";
    const lm = G.last && b[G.last.to] ? `Ultima mutare: ${NAME[b[G.last.to].t]} ${sqName(G.last.from)} → ${sqName(G.last.to)} (marcată pe tablă).` : "";
    if (r === "pat" || r === "mat") {
      out.king = k; out.chk = r === "mat" ? batute(b, k, G.A) : [];
      for (let df = -1; df <= 1; df++) for (let dr = -1; dr <= 1; dr++) {
        const f = F(k) + df, rr = R(k) + dr; if ((!df && !dr) || f < 0 || f > 7 || rr < 0 || rr > 7) continue;
        const s = rr * 8 + f, from = batute(b, s, G.A, k);
        if (from.length) out.xs.push({s, from});
      }
      out.text = r === "pat"
        ? `<b>💤 PAT.</b> Regele ${cul} (cercul albastru) <b>nu e în șah</b>, dar toate câmpurile din jurul lui (❌) sunt bătute – nu are nicio mutare. Atinge un ❌ ca să vezi ce piesă îl bate.`
        : `<b>🎉 MAT.</b> Regele ${cul} e <b>în șah</b> (cercul roșu) și toate câmpurile din jurul lui (❌) sunt bătute. Atinge un ❌ ca să vezi ce piesă îl bate.`;
    } else if (r === "pierdut") {
      out.king = G.last ? G.last.to : k; out.lost = true;
      out.text = `<b>💥 Piesă pierdută.</b> Regele ${cul} a luat ${G.cap ? NAME[G.cap.t] : "piesa"} pe ${sqName(out.king)} (cercul roșu): piesa nu era apărată de regele tău sau de altă piesă.`;
    } else if (r === "repetare") out.text = `<b>🔁 Remiză.</b> Aceeași poziție a apărut de 3 ori.`;
    else out.text = r === "limita" ? `<b>Poziția după ${G.moves} mutări.</b>` : "<b>Poziția de la sfârșit.</b>";
    if (r !== "pierdut" && lm) out.text += `<br><small>${lm}</small>`;
    return out;
  }
  function viewPosition(m) {
    const bd = $("#board"); if (!bd || !G) return;
    stopConfetti(); m.style.display = "none";
    const wasPat = bd.classList.contains("pat"); bd.classList.remove("pat", "shake");
    const w = whyData(), pos = s => { const [c, r] = disp(s); return [c * 12.5 + 6.25, r * 12.5 + 6.25]; };
    const box = s => { const [c, r] = disp(s); return `left:${c * 12.5}%;top:${r * 12.5}%`; };
    const arrow = (a, s, cls) => { const [x1, y1] = pos(a), [x2, y2] = pos(s), d = Math.hypot(x2 - x1, y2 - y1), k = (d - 4) / d;
      return `<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x1 + (x2 - x1) * k}" y2="${y1 + (y2 - y1) * k}" marker-end="url(#ah-${cls})"/>`; };
    const ov = document.createElement("div"); ov.className = "why";
    const draw = sel => {
      const xs = w.xs.find(x => x.s === sel);
      ov.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <defs>${["a", "c"].map(c => `<marker id="ah-${c}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto"><path d="M0,0 L10,5 L0,10 z" class="${c}"/></marker>`).join("")}</defs>
          ${w.chk.map(a => arrow(a, w.king, "c")).join("")}${xs ? xs.from.map(a => arrow(a, sel, "a")).join("") : ""}</svg>
        ${w.king != null ? `<div class="mk k ${w.chk.length || w.lost ? "chk" : ""}" style="${box(w.king)}"></div>` : ""}
        ${w.xs.map(x => `<div class="mk x ${x.s === sel ? "on" : ""}" data-s="${x.s}" style="${box(x.s)}"></div>`).join("")}`;
    };
    draw(w.xs.length ? w.xs[0].s : null);
    ov.addEventListener("click", e => { const x = e.target.closest(".mk.x"); if (x) draw(+x.dataset.s); });
    bd.appendChild(ov);
    const bar = document.createElement("div"); bar.className = "viewbar";
    bar.innerHTML = `<div>${w.text}</div><button class="pri" data-act="back">↩ Înapoi</button>`;
    $("#game .side").prepend(bar); bar.scrollIntoView({block: "nearest"});
    bar.querySelector("button").addEventListener("click", () => {
      ov.remove(); bar.remove(); if (wasPat) bd.classList.add("pat"); m.style.display = "";
    });
  }

  /* ---------- întrecerea ---------- */
  /* 15.12.2026: o singură încercare; fiecare elev primește pozițiile întoarse altfel (run.sym); descalificații apar fără loc */
  const MOTIV = {pat: "PAT", repetare: "Repetare de 3 ori", limita: "50 de mutări", pierdut: "Piesă pierdută", renunt: "Renunțare"};
  const nPoz = C => (C.positions || []).length || 3;
  function beginContestPosition(run, idx) {
    const C = db.contests.find(c => c.id === run.cid); if (!C || !C.open) return show("contest");
    run.idx = idx;
    const pos = C.positions[idx];
    beginBoard({b: symBoard(pos.b.map(x => x && {...x}), run.sym || 0), A: pos.A, mode: modeById(C.mode), kind: "intrecere", rng: null, run, player: run.player});
  }
  function finishContestPosition(result, ms, cap) {
    const run = G.run, C = db.contests.find(c => c.id === run.cid);
    run.times.push(ms); run.moves.push(G.moves);
    const back = `<div class="btns"><button class="pri" data-act="contest">🏁 Înapoi la întrecere</button></div>`;
    const entry = ok => ({pid: run.player.pid, sid: run.player.sid, name: run.player.name, avatar: run.player.avatar, color: run.player.color,
      times: run.times.slice(), moves: run.moves.slice(), total: run.times.reduce((a, x) => a + x, 0), ok, ts: Date.now(), ...(run.player.oaspete ? {oaspete: true} : {}),
      result, poz: run.idx, sym: run.sym || 0, cap: cap ? cap.t : null});
    if (result !== "mat") {
      if (C) { C.entries.push(entry(false)); save(); }
      return failModal(result, cap, numsHTML(ms, G.moves), back, 900,
        `<p class="warn">Descalificat la poziția ${run.idx + 1} din ${run.n}. În clasamentul întrecerii apari fără loc, cu motivul.</p>`);
    }
    if (run.idx < run.n - 1) {
      return setTimeout(() => modalV(`<div class="res mat"><div class="em">✅</div><h1>Poziția ${run.idx + 1} din ${run.n}</h1>
        ${numsHTML(ms, G.moves)}<p>Timp total până acum: <b>${fmt(run.times.reduce((a, x) => a + x, 0))}</b></p>
        <div class="btns"><button class="pri" data-act="next">▶ Poziția ${run.idx + 2}</button></div></div>`), 700);
    }
    const e = entry(true);
    if (C) { C.entries.push(e); save(); }
    const rk = C ? clasati(C) : [], place = rk.findIndex(x => x === e) + 1; // „alt nume” – fără loc
    if (place === 1) setTimeout(() => { sfx.record(); flash("gold"); confetti(220, GOLD); }, 700);
    setTimeout(() => modalV(`<div class="res mat">${place === 1 ? `<div class="crown">👑</div>` : ""}<div class="em">🏁</div><h1>Gata!</h1>
      ${place ? `<div class="ribbon ${place > 3 ? "pb" : ""}">${MEDAL[place - 1] || ""} Locul ${place} în întrecere<small>${place === 1 ? "Ești primul!" : "Felicitări!"}</small></div>` : ""}
      <div class="nums"><div><b>${fmt(e.total)}</b>timp total</div><div><b>${e.moves.reduce((a, x) => a + x, 0)}</b>mutări</div></div>
      ${run.n > 1 ? `<p>${e.times.map((t, i) => `Poziția ${i + 1}: ${fmt(t)}`).join(" · ")}</p>` : ""}${back}</div>`), 900);
  }
  /* numele elevului din întrecere (din încercări, din lista celor care au pornit sau din Ligă) */
  function cine(C, pid) {
    const e = C.entries.find(x => x.pid === pid) || (C.joined || []).find(j => j.pid === pid && j.name);
    if (e) return e;
    const s = liga && liga.students.find(x => x.id === pid);
    return s ? s : {name: pid.startsWith("n:") ? pid.slice(2) : pid, avatar: "🙂", color: "#6c4cff"};
  }
  /* motivul descalificării, pe scurt */
  function motiv(e) {
    if (!e) return "<b>Neterminat</b> – a pornit, dar nu are rezultat";
    const poz = e.poz != null ? e.poz : e.times.length - 1;
    const m = e.result === "pierdut" && e.cap ? `Piesă pierdută (${NAME[e.cap]})` : MOTIV[e.result] || "descalificat";
    return `${e.times.slice(0, poz).map(fmt).join(" · ")}${poz ? " · " : ""}<b>❌ Poz. ${poz + 1}: ${m}</b>${e.result ? ` (după ${fmt(e.times[poz])})` : ""}${!jucat(e) ? " · nu se numără ca adversar" : ""}`;
  }
  function renderContest() {
    const now = Date.now();
    let C = openContest();
    /* o întrecere rămasă deschisă din altă zi, în care n-a jucat nimeni, se închide singură */
    if (C && !sameDay(C.ts, now) && !participanti(C).size) { C.open = false; C.cancelled = true; C = null; save(); }
    if (C && !prezentaAzi() && !C.faraPrezenta) { C.faraPrezenta = true; save(); }
    if (!C) {
      const last = db.contests.filter(c => !c.open).sort((a, b) => b.ts - a.ts)[0], m = modeById(ui.cMode);
      $("#contest").innerHTML = `<div class="wrap">${prezBar()}<div class="card"><h2>🏁 Întrecere nouă</h2>
        <p class="note">Toți elevii primesc aceleași poziții (3; la ${ACTIVE.filter(id => modeById(id).poz === 1).map(id => modeById(id).label).join(" și ")} – una singură), întoarse sau oglindite diferit pentru fiecare elev.
          Se adună timpul pozițiilor. Indiciile sunt oprite. <b>Fiecare elev are o singură încercare</b> (la o problemă tehnică – încă o șansă cu PIN-ul profesorului).
          Primii trei primesc stele în Liga Stelelor (ultimul participant nu ia stea; dacă sunt doar 2, ia stele numai locul 1, cam jumătate). Adversar real = a rezolvat o poziție sau a făcut cel puțin ${MIN_MUTARI} mutări. Un elev participă la cel mult ${MAX_INTRECERI} întreceri pe zi.
          Întreceri cu stele pe zi, pe grupă, pentru fiecare tip de mat: ${limPremiate("KRR")} la „Două piese grele”, ${limPremiate("KR")} la celelalte categorii.</p>
        <div class="lbl note"><b>Grupa:</b></div><div class="tabs">${groups().map(g => `<button data-cg="${g.id}" class="${ui.cGroup === g.id ? "on" : ""}">${esc(g.name)}</button>`).join("")}</div>
        <div class="lbl note"><b>Tipul de mat:</b></div>
        ${modeButtons(id => ui.cMode === id, "cm", true)}
        <p class="note">${m.label}: ${m.poz === 1 ? "1 poziție" : `${m.poz || 3} poziții`} · locurile 1 – 2 – 3: <b>${csOf(m.id).join(" – ")}</b> stele (doar 2 participanți: <b>${m.duel}</b>) ·
          azi ${premiateAzi(db.contests, ui.cGroup, m.id, now)} din ${limPremiate(m.id)} întreceri cu stele la acest tip</p>
        ${premiateAzi(db.contests, ui.cGroup, m.id, now) >= limPremiate(m.id) ? `<p class="warn">Întrecere fără stele: azi grupa a avut deja ${limPremiate(m.id)} întreceri cu stele la ${m.label}.</p>` : ""}
        <button class="go" data-act="newc">🏁 Începe întrecerea${prezentaAzi() ? "" : " (fără stele)"}</button></div>
        ${last ? `<div class="card"><h2>Ultima întrecere</h2><p class="note">${new Date(last.ts).toLocaleDateString("ro-RO")} · ${esc(groupName(last.group))} · ${modeById(last.mode).label}</p>${contestTable(last)}</div>` : ""}</div>`;
      return;
    }
    const done = new Map(); contestRanking(C).forEach(e => done.set(e.pid, e));
    const dq = new Map(); contestDisq(C).forEach(d => dq.set(d.pid, d));
    const inC = participanti(C), adv = adversari(C), st = steleLocuri(C), m = modeById(C.mode);
    const prem = contestAwards(C, practice(), db.contests), are = prezentaAzi();
    const kid = (s, oaspete = false) => { const n = intreceriAzi(db.contests, s.id, now), jucat = inC.has(s.id), full = n >= MAX_INTRECERI && !jucat;
      const stare = jucat ? "" : stareP(s.id), lipsa = STARE[stare];
      const mark = done.has(s.id) ? `<span class="done">✓ ${fmt(done.get(s.id).total)}</span>` : dq.has(s.id) ? `<span class="done dq">${dq.get(s.id).e ? "❌" : "⏳"}</span>` : "";
      return kidCard(s, false, mark, lipsa ? "abs" : full ? "full" : jucat ? "jucat" : "",
        `<span class="cnt">${jucat ? "a jucat" : lipsa ? lipsa.scurt : full ? `azi: ${n}/${MAX_INTRECERI} – gata` : `întreceri azi: ${n}/${MAX_INTRECERI}`}</span>${oaspete ? `<span class="cnt">oaspete · fără stele</span>` : lipsa ? "" : podiumLimitat(practice(), s.id, C.mode) ? `<span class="cnt">${stapanite(s.id).includes(C.mode) ? "🎓" : `${STAPANIT.limita}+ maturi:`} ia ${STAPANIT.intrecere} ⭐ pe podium</span>`
          : premiiAzi(db.contests, s.id, C.mode, now) ? `<span class="cnt">azi a mai luat stele aici: ${premiiAzi(db.contests, s.id, C.mode, now) === 1 ? "jumătate" : "1 ⭐"}</span>` : ""}`); };
    /* întâi cei prezenți, apoi absenții și cei plecați (gri) */
    const aici = s => inC.has(s.id) || !STARE[stareP(s.id)], ord = l => [...l.filter(aici), ...l.filter(s => !aici(s))];
    const alte = groups().filter(g => g.id !== C.group && students(g.id).length), og = alte.find(g => g.id === ui.cOasp);
    const oasp = og ? students(og.id).filter(s => !are || aici(s)) : [];
    $("#contest").innerHTML = `<div class="wrap">${prezBar()}
      <div class="card"><div class="lbtop"><h2 style="margin:0">🏁 Întrecere: ${ico(m)} ${m.label} · ${esc(groupName(C.group))}</h2></div>
        <p class="note">Atingeți elevul care joacă acum. ${nPoz(C) === 1 ? "O poziție" : `${nPoz(C)} poziții`}, aceleași pentru toți (întoarse altfel pe tablă). <b>O singură încercare</b>:
          la o problemă tehnică – butonul ↺ din clasament și PIN-ul profesorului. Elevii gri au participat azi la ${MAX_INTRECERI} întreceri: încă una, doar cu PIN-ul profesorului.</p>
        ${C.faraStele ? `<p class="warn">Întrecere fără stele: azi grupa a avut deja ${limPremiate(C.mode)} întreceri cu stele la ${m.label}.</p>` : ""}
        ${C.faraPrezenta ? `<p class="warn">Întrecere fără stele: a început înainte de prezența de azi.${are ? " Anulați-o și începeți alta." : ""}</p>` : ""}
        <div class="kids">${ord(students(C.group)).map(s => kid(s)).join("")}</div>
        <div class="tabs oasp">${alte.map(g => `<button data-oasp="${g.id}" class="${og && og.id === g.id ? "on" : ""}">${og && og.id === g.id ? "▲" : "➕"} Elev din ${esc(g.name)}</button>`).join("")}</div>
        ${og ? `<div class="kids oaspeti">${oasp.map(s => kid(s, true)).join("") || `<p class="empty">Nimeni din ${esc(og.name)} nu e prezent azi.</p>`}</div>` : ""}
        <div class="row" style="margin-top:12px"><input id="cn" maxlength="30" placeholder="Alt nume (în afara clasamentului, fără stele)"><button class="small" data-act="cname">▶ Joacă</button></div></div>
      <div class="card"><h2>Clasamentul întrecerii</h2>${contestTable(C, true)}
        <div class="lbtop" style="margin-top:14px"><button class="small danger" data-act="cancel">Anulează întrecerea</button><span class="sp"></span>
          <button class="award" data-act="award" ${contestRanking(C).length ? "" : "disabled"}>${prem.length ? "⭐ Încheie întrecerea și dă stelele" : "🏁 Încheie întrecerea (fără stele)"}</button></div>
        ${prem.length ? `<p class="prem">Acum ar primi: ${prem.map(a => `<b>${esc(cine(C, a.sid).name)}</b> +${a.value} ⭐${(k => k ? ` <small>(a ${k + 1}-a oară azi)</small>` : "")(premiiAzi(db.contests, a.sid, C.mode, now))}`).join(" · ")}</p>` : ""}
        <p class="note" style="margin-top:8px">Au pornit: ${inC.size} ${inC.size === 1 ? "elev" : "elevi"}, adversari reali: <b>${adv.size}</b>${adv.size < inC.size ? ` (nu se numără cine are sub ${MIN_MUTARI} mutări și nicio poziție rezolvată, cine nu a terminat și „alt nume”)` : ""}. ${C.faraStele || C.faraPrezenta ? "" : adv.size < 2 ? "Stele se dau de la 2 adversari reali." : adv.size === 2 ? "În doi: ia stele doar locul 1, cam jumătate." : adv.size === 3 ? "Iau stele primele 2 locuri (ultimul nu ia stea)." : ""}</p></div></div>`;
  }
  function contestTable(C, live = false) {
    const rk = contestRanking(C), dq = contestDisq(C), an = C.anulate || [];
    if (!rk.length && !dq.length && !an.length) return `<div class="empty">Încă nu a jucat nimeni.</div>`;
    const multi = nPoz(C) > 1;
    const nm = p => `<span class="av" style="background:${p.color}33">${p.avatar}</span>${esc(p.name)}${p.oaspete ? ` <small class="osp">oaspete</small>` : ""}`, cl = clasati(C);
    const re = pid => live ? `<td class="re"><button class="small ghost" data-retry="${esc(pid)}" title="Problemă tehnică – încă o șansă (PIN-ul profesorului)">↺</button></td>` : "";
    const cols = live ? 6 : 5;
    return `<table><tr><th></th><th>Elevul</th><th>Total</th><th>${multi ? "Pozițiile" : "Poziția"}</th><th>Mutări</th>${live ? "<th></th>" : ""}</tr>
      ${rk.map((e, i) => [e, C.premii || live ? cl.indexOf(e) : i]).map(([e, i]) => `<tr><td class="rk">${i < 0 ? "—" : MEDAL[i] || i + 1}</td><td>${nm(e)}</td><td class="t">${fmt(e.total)}</td>
        <td class="sm">${multi ? e.times.map(fmt).join(" · ") : "✓"}</td><td>${e.moves.reduce((a, x) => a + x, 0)}</td>${re(e.pid)}</tr>`).join("")}
      ${dq.length ? `<tr class="sep"><td colspan="${cols}">Descalificați – fără loc</td></tr>` : ""}
      ${dq.map(d => `<tr class="dq"><td class="rk">—</td><td>${nm(cine(C, d.pid))}</td><td class="t">❌ Descalificat</td>
        <td class="sm">${motiv(d.e)}</td><td>${d.e ? d.e.moves.reduce((a, x) => a + x, 0) : ""}</td>${re(d.pid)}</tr>`).join("")}
      ${an.map(a => `<tr class="anul"><td class="rk">↺</td><td>${nm(cine(C, a.pid))}</td><td class="sm">anulată</td><td class="sm" colspan="${cols - 3}">problemă tehnică, încă o șansă cu PIN-ul · ${a.ce}</td></tr>`).join("")}</table>`;
  }
  /* „Încă o șansă – problemă tehnică”: încercarea elevului se anulează și cartonașul lui se poate atinge din nou */
  function incaOSansa(C, pid) {
    const p = cine(C, pid);
    cerePIN(`Încă o șansă: ${p.name}`, () => {
      const ok = contestRanking(C).find(e => e.pid === pid), d = contestDisq(C).find(x => x.pid === pid);
      const ce = ok ? `avea ${fmt(ok.total)}` : d && d.e ? motiv(d.e).replace(/<[^>]+>/g, "") : "neterminat";
      C.entries.forEach(e => { if (e.pid === pid && !e.anulata) { e.anulata = true; e.anulataTs = Date.now(); } });
      C.joined = (C.joined || []).filter(j => j.pid !== pid);
      (C.anulate = C.anulate || []).push({pid, ts: Date.now(), ce});
      save(); renderContest();
      modal(`<div class="res"><div class="em">↺</div><h1>Încă o șansă</h1><p>Încercarea lui ${esc(p.name)} a fost anulată (problemă tehnică).<br>Atingeți acum cartonașul elevului ca să joace din nou.</p>
        <div class="btns"><button class="pri" data-act="close">Bine</button></div></div>`);
    });
  }
  $("#contest").addEventListener("click", e => {
    const t = e.target.closest("button"); if (!t) return;
    const C = openContest();
    if (t.dataset.pz === "deschide") return openPrez();
    if (t.dataset.oasp) { ui.cOasp = ui.cOasp === t.dataset.oasp ? null : t.dataset.oasp; save(); return renderContest(); }
    if (t.dataset.cg) { ui.cGroup = t.dataset.cg; save(); return renderContest(); }
    if (t.dataset.cm) { ui.cMode = t.dataset.cm; save(); return renderContest(); }
    if (t.dataset.act === "newc") {
      const mode = modeById(ui.cMode);
      db.contests.push({id: uid(), mode: mode.id, group: ui.cGroup, positions: Array.from({length: mode.poz || 3}, () => genPosition(mode)), open: true, ts: Date.now(), entries: [], joined: [],
        faraStele: premiateAzi(db.contests, ui.cGroup, mode.id, Date.now()) >= limPremiate(mode.id), ...(prezentaAzi() ? {} : {faraPrezenta: true})});
      ui.cOasp = null; save(); return renderContest();
    }
    if (!C) return;
    if (t.dataset.retry) return incaOSansa(C, t.dataset.retry);
    let player = null;
    if (t.dataset.kid) { const s = liga.students.find(x => x.id === t.dataset.kid); const oaspete = s.group !== C.group; // din altă grupă: joacă sub numele lui, fără stele
      player = {pid: s.id, sid: oaspete ? null : s.id, name: s.name, avatar: s.avatar, color: s.color, group: s.group, ...(oaspete ? {oaspete} : {})}; }
    if (t.dataset.act === "cname") { const v = $("#cn").value.trim(); if (!v) return;
      const el = eleviCuNumele(liga.students, v);
      if (el.length) return modal(`<div class="res"><div class="em">👆</div><h1>Alege cartonașul</h1><p>${el.map(s => `<b>${esc(s.name)}</b> (${esc(groupName(s.group))})`).join(", ")} ${el.length === 1 ? "e" : "sunt"} în listă.<br>Fiecare elev joacă doar de pe cartonașul lui: la grupa lui sau cu „➕ Elev din …”.</p>
        <p class="note">Pentru un musafir cu același prenume scrieți și numele de familie.</p><div class="btns"><button class="pri" data-act="close">Bine</button></div></div>`);
      player = {pid: "n:" + v.toLowerCase(), sid: null, name: v, avatar: "🙂", color: "#6c4cff", group: null}; }
    if (player) {
      /* o singură încercare: cine a pornit deja nu mai joacă (doar cu „Încă o șansă” și PIN-ul profesorului) */
      if (participanti(C).has(player.pid)) return modal(`<div class="res"><div class="em">🔒</div><h1>${esc(player.name)} a jucat deja</h1>
        <p>În întrecere fiecare elev are <b>o singură încercare</b>.<br>Doar la o problemă tehnică profesorul poate da încă o șansă: butonul ↺ din clasamentul întrecerii, cu PIN-ul profesorului.</p>
        <div class="btns"><button class="pri" data-act="close">Bine</button></div></div>`);
      /* 27.12.2026: absent, plecat sau 45 de minute fără activitate – doar cu PIN-ul profesorului */
      const lipsa = !altNume(player.pid) && STARE[stareP(player.pid)];
      if (lipsa) return void cerePIN(`${player.name}: ${lipsa.lung}`, () => { confirmaPrez(player.pid); renderContest(); }, "Dacă elevul e aici, profesorul introduce PIN-ul; apoi atingeți din nou cartonașul.");
      const porneste = () => {
        C.joined = C.joined || [];
        C.joined.push({pid: player.pid, ts: Date.now(), name: player.name, avatar: player.avatar, color: player.color, ...(player.oaspete ? {oaspete: true} : {})});
        C.symN = (C.symN || 0) + 1; save();
        beginContestPosition({cid: C.id, player, idx: 0, times: [], moves: [], n: nPoz(C), sym: (C.symN - 1) % 8}, 0);
      };
      /* cel mult 10 întreceri pe zi; încă una – doar cu PIN-ul profesorului (27.12.2026; înainte: o simplă confirmare) */
      const n = intreceriAzi(db.contests, player.pid, Date.now());
      if (n >= MAX_INTRECERI) return void cerePIN(`${player.name}: ${n} întreceri azi`, porneste, `Limita este de ${MAX_INTRECERI} pe zi. Cu PIN-ul profesorului mai joacă o dată; întrecerea pornește imediat.`);
      return porneste();
    }
    if (t.dataset.act === "cancel") {
      /* 25.12.2026: după ce a pornit cineva, anularea cere PIN-ul (altfel o întrecere pierdută se putea relua) */
      const gata = () => { C.open = false; C.cancelled = true; save(); renderContest(); };
      if (participanti(C).size || C.entries.length) return void cerePIN("Anulează întrecerea", gata);
      if (confirm("Anulați întrecerea fără să dați stele?")) gata();
      return;
    }
    if (t.dataset.act === "award") { t.disabled = true; return awardContest(C); }
  });
  /* ---------- PIN-ul profesorului (15.12.2026): același ca la testul „Expediția Regelui” (aceeași cheie, același browser) ---------- */
  const PINK = "testEvaluare.v1.pin";
  function hashS(str) { let h1 = 0xdeadbeef, h2 = 0x41c6ce57; for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36); }
  const pinHash = p => hashS("sah-ccact:" + p);
  function cerePIN(title, cb, sub = "") {
    const has = !!localStorage.getItem(PINK);
    const m = modal(`<div class="res pinres"><div class="em">🔐</div><h1>${esc(title)}</h1>${sub ? `<p>${sub}</p>` : ""}
      ${has ? `<p>Introduceți PIN-ul profesorului<br><span class="note">(același ca la testul „Expediția Regelui”)</span></p><input type="password" id="pin1" inputmode="numeric" maxlength="8" autocomplete="off">`
        : `<p>Prima folosire pe acest calculator: alegeți un PIN de 4 cifre (elevii nu trebuie să-l știe).<br><span class="note">Același PIN îl va cere și testul „Expediția Regelui”.</span></p>
           <div class="row"><input type="password" id="pin1" inputmode="numeric" maxlength="4" placeholder="PIN nou" autocomplete="off"><input type="password" id="pin2" inputmode="numeric" maxlength="4" placeholder="încă o dată" autocomplete="off"></div>`}
      <p class="warn" id="pine" style="display:none;margin-top:10px"></p>
      <div class="btns"><button class="pri" data-pin="ok">Confirm</button><button data-act="close">Renunț</button></div>
      ${has ? `<p class="note">Ați uitat PIN-ul? Deschideți testul „Expediția Regelui” → „Am uitat PIN-ul” (cu codul de rezervă).</p>` : ""}</div>`);
    const err = t => { const x = m.querySelector("#pine"); x.textContent = t; x.style.display = ""; };
    const go = () => {
      const p = m.querySelector("#pin1").value.trim();
      if (!has) {
        if (!/^\d{4}$/.test(p)) return err("PIN-ul trebuie să aibă exact 4 cifre.");
        if (p !== m.querySelector("#pin2").value.trim()) return err("Cele două PIN-uri nu coincid.");
        localStorage.setItem(PINK, pinHash(p));
      } else if (pinHash(p) !== localStorage.getItem(PINK)) { m.querySelector("#pin1").value = ""; return err("PIN greșit."); }
      m.remove(); cb();
    };
    m.addEventListener("click", e => { if (e.target.closest("[data-pin]")) go(); });
    m.addEventListener("keydown", e => { if (e.key === "Enter") go(); });
    setTimeout(() => m.querySelector("#pin1").focus(), 50);
  }
  /* ---------- prezența (27.12.2026): o dată pe zi, cu PIN-ul profesorului; „A plecat” se apasă fără PIN, revenirea cere PIN ---------- */
  function prezentaAzi() { return (db.prezente || {})[ziua(Date.now())] || null; }
  function stareP(pid) { return starePrezenta(db, liga ? liga.events : [], pid, Date.now()); }
  const STARE = {absent: {scurt: "absent azi", lung: "nu e la prezența de azi"}, plecat: {scurt: "🚪 a plecat", lung: "a plecat de la cerc"}, pauza: {scurt: "💤 fără activitate", lung: `nicio activitate de ${Reguli.PAUZA / 60000} de minute`}};
  function prezBar() {
    const z = prezentaAzi();
    if (!z) return `<div class="prez gol"><span>👥 <b>Prezența de azi nu e făcută.</b> Fără ea, întrecerile nu dau stele.</span><button class="award" data-pz="deschide">👥 Fă prezența (PIN)</button></div>`;
    const n = g => students(g.id).filter(s => z[s.id] && !z[s.id].plecat).length, pl = Object.values(z).filter(r => r.plecat).length;
    return `<div class="prez"><span>👥 <b>Prezenți azi:</b> ${groups().map(g => `${esc(g.name)} – <b>${n(g)}</b>`).join(" · ")}${pl ? ` · plecați: <b>${pl}</b>` : ""}</span><button class="small" data-pz="deschide">🚪 A plecat cineva? · Prezența</button></div>`;
  }
  function scriePrez(z) {
    db.prezente = Object.assign({}, db.prezente, {[ziua(Date.now())]: z});
    const C = openContest(); if (C && C.faraPrezenta && !participanti(C).size) delete C.faraPrezenta; // n-a jucat nimeni încă: întrecerea poate da stele
    save();
  }
  function confirmaPrez(pid) { const z = Object.assign({}, prezentaAzi()), r = z[pid], now = Date.now(); z[pid] = {prima: r ? r.prima : now, ts: now}; scriePrez(z); }
  function openPrez() { refreshLiga(); if (prezentaAzi()) listaPrez(); else cerePIN("Prezența de azi", bifePrez); }
  /* lista celor prezenți: „A plecat” fără PIN, „E aici” cu PIN */
  function listaPrez() {
    const m = modal(""), gata = () => { m.remove(); if ($("#contest").classList.contains("on")) renderContest(); };
    const draw = () => {
      const z = prezentaAzi() || {}, now = Date.now();
      const rand = s => { const st = stareP(s.id), r = z[s.id];
        return `<div class="pzr ${st}"><span class="av" style="background:${s.color}33">${s.avatar}</span><b>${esc(s.name)}</b>
          ${st === "plecat" ? `<small>a plecat la ${Copie.ora(r.plecat)}</small>` : st === "pauza" ? "<small>💤 fără activitate</small>" : ""}
          ${st === "prezent" ? "" : `<button class="small" data-pz="aici" data-id="${s.id}">✔ E aici (PIN)</button>`}${st === "plecat" ? "" : `<button class="small ghost" data-pz="pleaca" data-id="${s.id}">🚪 A plecat</button>`}</div>`; };
      m.innerHTML = `<div class="res wide prezres"><h1 style="color:var(--accent)">👥 Prezența de azi</h1>
        ${groups().map(g => { const l = students(g.id).filter(s => z[s.id]); return `<h3>${esc(g.name)}: ${l.length}</h3>${l.length ? `<div class="pzl">${l.map(rand).join("")}</div>` : `<p class="note">Nimeni.</p>`}`; }).join("")}
        <p class="note">„🚪 A plecat” nu cere PIN; rezultatele și stelele elevului rămân. După ${Reguli.PAUZA / 60000} de minute fără activitate elevul apare cu 💤.</p>
        <div class="btns"><button class="pri" data-pz="gata">Gata</button><button data-pz="modifica">✏️ Adaugă sau scoate elevi (PIN)</button></div></div>`;
    };
    m.addEventListener("click", e => {
      const t = e.target.closest("[data-pz]"); if (!t) return;
      const s = t.dataset.id && liga.students.find(x => x.id === t.dataset.id);
      if (t.dataset.pz === "gata") return gata();
      if (t.dataset.pz === "modifica") return cerePIN("Schimbă prezența", () => { m.remove(); bifePrez(); });
      if (t.dataset.pz === "aici") return cerePIN(`${s.name} e aici`, () => { confirmaPrez(s.id); draw(); });
      if (t.dataset.pz === "pleaca" && confirm(`${s.name} a plecat de la cerc?\n\nRevenirea cere PIN-ul profesorului.`)) {
        const z = Object.assign({}, prezentaAzi()); z[s.id] = Object.assign({}, z[s.id], {plecat: Date.now()}); scriePrez(z); draw();
      }
    });
    draw();
  }
  /* bifele (după PIN): cine e aici acum */
  function bifePrez() {
    const vechi = prezentaAzi() || {}, sel = new Set(Object.keys(vechi).filter(id => !vechi[id].plecat));
    const m = modal(`<div class="res wide prezres"><h1 style="color:var(--accent)">👥 Cine e la cerc?</h1><p>Atingeți elevii care sunt aici acum.</p>
      ${groups().map(g => `<h3>${esc(g.name)}</h3><div class="pzc">${students(g.id).map(s => `<button data-pz="b" data-id="${s.id}"><span class="box">✓</span><span class="av" style="background:${s.color}33">${s.avatar}</span>${esc(s.name)}</button>`).join("")}</div>`).join("")}
      <div class="btns"><button class="pri" data-pz="salveaza"></button><button data-act="close">Renunț</button></div></div>`);
    const draw = () => { m.querySelectorAll("[data-pz=b]").forEach(b => b.classList.toggle("on", sel.has(b.dataset.id)));
      const b = m.querySelector("[data-pz=salveaza]"); b.textContent = `✅ Salvează prezența: ${cate(sel.size, "elev", "elevi")}`; b.disabled = !sel.size; };
    m.addEventListener("click", e => {
      const t = e.target.closest("[data-pz]"); if (!t) return;
      if (t.dataset.pz === "b") { const id = t.dataset.id; if (!sel.delete(id)) sel.add(id); return draw(); }
      const now = Date.now(), z = {};
      for (const [id, r] of Object.entries(vechi)) if (r.plecat && !sel.has(id)) z[id] = r; // cei plecați rămân în listă
      sel.forEach(id => { z[id] = {prima: vechi[id] ? vechi[id].prima : now, ts: now}; });
      scriePrez(z); m.remove(); if ($("#contest").classList.contains("on")) renderContest();
    });
    draw();
  }
  function awardContest(C) {
    if (!C.faraStele && premiateAzi(db.contests, C.group, C.mode, Date.now()) >= limPremiate(C.mode)) C.faraStele = true;
    const awards = contestAwards(C, practice(), db.contests), rk = clasati(C).slice(0, 3);
    C.stele = awards.reduce((s, a) => s + a.value, 0);
    C.premii = Object.fromEntries(awards.map(a => [a.sid, a.value])); // pentru „victorii repetate”
    let res = [], err = "";
    try { const r = Liga.scrieStele(localStorage, awards.map(({tip, ...a}) => a)); liga = r.state; res = r.rezultate; } catch (e) { err = e.message; }
    C.open = false; save();
    const order = [1, 0, 2].filter(i => rk[i]);
    const m = modal(`<div class="res wide"><h1 style="color:var(--gold)">⭐ Premierea ⭐</h1>
      <p>${ico(modeById(C.mode))} ${modeById(C.mode).label} · ${esc(groupName(C.group))} · ${new Date().toLocaleDateString("ro-RO")}</p>
      <div class="podium">${order.map(i => { const e = rk[i], r = res.find(x => x.sid === e.sid); return `<div class="pod p${i + 1}">
        <div class="av" style="background:${e.color}33;animation-delay:${.9 + (2 - i) * .2}s" id="pav${i}">${e.avatar}</div>
        <div class="nm">${esc(e.name)}</div><div class="tm">${fmt(e.total)} · ${e.moves.reduce((a, x) => a + x, 0)} mutări</div>
        <div class="tot" id="ptot${i}">${r ? "⭐ " + r.inainte : `<span class="note">${e.sid ? "fără stele" : e.oaspete ? "oaspete" : "nu e în Ligă"}</span>`}</div>
        <div class="blk" style="animation-delay:${(2 - i) * .2}s">${i + 1}</div></div>`; }).join("")}</div>
      ${err ? `<p class="warn">Stelele nu s-au putut scrie în Ligă: ${esc(err)}</p>` : awards.length ? `<p class="note f5">Stelele au intrat în Liga Stelelor („⏱️ Mat la viteză – întrecere”). Dacă Liga e deschisă în alt tab, apăsați F5 în ea.</p>` : ""}
      ${backupHTML(true)}
      <div class="btns"><button class="pri" data-act="contest">Gata</button></div></div>`);
    sfx.record(); setTimeout(() => confetti(200, GOLD), 900);
    [2, 1, 0].forEach((i, k) => {
      const e = rk[i]; if (!e) return;
      const r = res.find(x => x.sid === e.sid), n = (awards.find(x => x.sid === e.sid) || {value: 0}).value;
      flyStars(m.querySelector("#pav" + i), r ? n : 0, j => { m.querySelector("#ptot" + i).innerHTML = `⭐ ${r.inainte + j + 1} <span class="plus">+${j + 1}</span>`; }, 1800 + k * 1700);
    });
  }

  /* ---------- clasament ---------- */
  function renderLB() {
    const pool = practice().filter(a => MOD !== "cerc" || a.group === ui.lbGroup);
    const toate = ui.lbMode === "toate", rows = toate ? totaluri(pool, ui.lbScope, Date.now()) : ranking(pool, ui.lbMode, ui.lbScope, Date.now(), true);
    const cn = MOD === "cerc" ? "Elevul" : "Numele", cineR = r => `<span class="av" style="background:${r.a.color}33">${r.a.avatar}</span>${esc(r.a.name)}`;
    const maturi = r => `${r.mats}${r.hintMats ? ` <small title="în plus, maturi cu indicii">+${r.hintMats} 💡</small>` : ""}`;
    const pct = r => `<td class="pct ${r.tries < 5 ? "putin" : ""}">${r.pct == null ? "—" : r.pct + "%"}</td>`; // sub 5 încercări procentul e gri: spune puțin
    let html = `<div class="wrap"><div class="card">
      <div class="lbtop"><h2 style="margin:0">🏆 Clasament</h2><span class="sp"></span>
        <div class="tabs" style="margin:0"><button data-scope="today" class="${ui.lbScope === "today" ? "on" : ""}">Azi</button><button data-scope="all" class="${ui.lbScope === "all" ? "on" : ""}">Toate timpurile</button></div></div>
      ${MOD === "cerc" ? `<div class="tabs">${groups().map(g => `<button data-lg="${g.id}" class="${ui.lbGroup === g.id ? "on" : ""}">${esc(g.name)}</button>`).join("")}</div>` : ""}
      <div class="tabs">${ACTIVE.map(modeById).map(m => `<button data-lbm="${m.id}" class="${ui.lbMode === m.id ? "on" : ""}">${ico(m)} ${m.label}</button>`).join("")}<button data-lbm="toate" class="${toate ? "on" : ""}">📊 Toate tipurile</button></div>
      ${!rows.length ? `<div class="empty">Încă nu este nicio încercare ${ui.lbScope === "today" ? "azi " : ""}${toate ? "" : `la „${modeById(ui.lbMode).label}”`}.</div>`
        : toate ? `<table class="lbt"><tr><th></th><th>${cn}</th><th>Maturi</th><th>Încercări</th><th>Reușite</th><th>Tipuri</th></tr>
        ${rows.map((r, i) => `<tr><td class="rk">${i + 1}</td><td>${cineR(r)}</td><td class="t">${maturi(r)}</td><td>${r.tries}</td>${pct(r)}<td>${r.tipuri}/${COLECTIE.length}</td></tr>`).join("")}</table>`
        : `<table class="lbt"><tr><th></th><th>${cn}</th><th>Cel mai bun timp</th><th class="cm">Mutări</th><th>Maturi</th><th>Încercări</th><th>Reușite</th></tr>
        ${rows.map((r, i) => `<tr class="${r.fara ? "fara" : ""}"><td class="rk">${r.fara ? "—" : MEDAL[i] || i + 1}</td><td>${cineR(r)}${!r.fara && r.a.hints ? " 💡" : ""}</td>
          <td class="t">${r.fara ? "încă fără mat" : fmt(r.a.ms)}</td><td class="cm">${r.fara ? "" : r.a.moves}</td><td>${maturi(r)}</td><td>${r.tries}</td>${pct(r)}</tr>`).join("")}</table>`}
      <div class="lbtop" style="margin-top:14px"><span class="note">Încercările cu indicii nu intră în calcul; maturile cu indicii apar separat, cu 💡. Ordinea e după ${toate ? "numărul de maturi" : "cel mai bun timp"}; cu gri – sub 5 încercări.${toate ? " Tipuri = la câte tipuri a dat mat." : ""}</span><span class="sp"></span>
        <button class="small danger" data-act="clear">🗑️ Șterge rezultatele de azi</button></div></div>`;
    if (MOD === "cerc") {
      const wk = weekStart(Date.now()), given = db.awardsLog.find(x => x.type === "progres" && x.group === ui.lbGroup && x.week === wk);
      const prog = weeklyProgress(practice(), ui.lbGroup, Date.now()).slice(0, 5);
      html += `<div class="card"><h2>📈 Progresul săptămânii · ${esc(groupName(ui.lbGroup))}</h2>
        <p class="note">Cât și-a îmbunătățit fiecare recordul personal față de săptămânile trecute (fără indicii).</p>
        ${prog.length ? `<table><tr><th></th><th>Elevul</th><th>Progres</th><th>Tipul</th><th>Înainte → acum</th></tr>${prog.map((x, i) => `<tr><td class="rk">${i + 1}</td>
          <td><span class="av" style="background:${x.color}33">${x.avatar}</span>${esc(x.name)}</td><td class="t">−${Math.round(x.pct * 100)}%</td>
          <td class="sm">${modeById(x.mode).label}</td><td class="sm">${fmt(x.inainte)} → ${fmt(x.acum)}</td></tr>`).join("")}</table>` : `<div class="empty">Încă nu are nimeni un record îmbunătățit săptămâna aceasta.</div>`}
        <div class="lbtop" style="margin-top:14px"><span class="sp"></span>${given ? `<span class="note">✅ Steaua săptămânii a fost dată: ${esc(given.name)}</span>`
          : `<button class="award" data-act="prog" ${prog.length ? "" : "disabled"}>⭐ +1 pentru ${prog.length ? esc(prog[0].name) : "…"}</button>`}</div></div>`;
    }
    /* păstrarea datelor: doar la cerc (cu Liga Stelelor), nu și pe site/telefon */
    if (MOD === "cerc") html += `<div class="card"><h2>💾 Păstrarea rezultatelor</h2>
      <p class="note">Copia de rezervă din Liga Stelelor (⚙️ Setări → 💾 Date) păstrează acum și rezultatele de aici: toate încercările, timpii, recordurile și întrecerile. Puteți salva aceeași copie și de aici.</p>${backupHTML(false)}
      <div class="lbtop" style="margin:12px 0 0"><span class="note" style="margin:0">Tabel cu recordurile fiecărui elev și rezultatele întrecerilor, de deschis în Excel.</span><span class="sp"></span>
        <button class="small" data-act="csv">📊 Recordurile în Excel</button></div></div>`;
    $("#lb").innerHTML = html + "</div>";
  }
  $("#lb").addEventListener("click", e => {
    const t = e.target.closest("button"); if (!t || t.dataset.act === "backup" || t.dataset.act === "csv") return; // le tratează document
    if (t.dataset.scope) ui.lbScope = t.dataset.scope;
    if (t.dataset.lbm) ui.lbMode = t.dataset.lbm;
    if (t.dataset.lg) ui.lbGroup = t.dataset.lg;
    if (t.dataset.act === "clear") {
      /* 26.12.2026: la cerc ștergerea cere PIN-ul (altfel stelele pentru primul mat sau pentru o treaptă se puteau lua din nou); pe telefon nu sunt stele */
      const sterge = () => { db.attempts = db.attempts.filter(a => !sameDay(a.ts, Date.now())); save(); renderLB(); };
      if (MOD === "cerc") return void cerePIN("Șterge rezultatele de azi", sterge);
      if (confirm("Ștergeți rezultatele de antrenament de azi?")) sterge();
      return;
    }
    if (t.dataset.act === "prog") {
      const x = weeklyProgress(practice(), ui.lbGroup, Date.now())[0]; if (!x) return;
      t.disabled = true;
      try {
        const r = Liga.scrieStele(localStorage, [{sid: x.sid, value: 1, rid: "mlvR", note: `Cel mai mare progres al săptămânii – ${modeById(x.mode).label}: ${fmt(x.inainte)} → ${fmt(x.acum)}`}]);
        liga = r.state;
        db.awardsLog.push({type: "progres", group: ui.lbGroup, week: weekStart(Date.now()), sid: x.sid, name: x.name, ts: Date.now()});
        save(); renderLB();
        const m = modal(`<div class="res mat"><div class="em">📈</div><h1>Bravo, ${esc(x.name)}!</h1><p>Cel mai mare progres al săptămânii: −${Math.round(x.pct * 100)}%</p>
          <div class="starsbox"><div class="av" id="sav" style="background:${x.color}33">${x.avatar}</div><div><div class="tot" id="stot">⭐ ${r.rezultate[0].inainte}</div>
          <ul><li>⭐ +1 · Progresul săptămânii</li></ul></div></div><p class="note f5">Dacă Liga e deschisă în alt tab, apăsați F5 în ea.</p>
          <div class="btns"><button class="pri" data-act="lb">Gata</button></div></div>`);
        confetti(); animateStars(m, r.rezultate[0].inainte, 1, 600);
      } catch (err) { alert("Steaua nu s-a putut scrie în Ligă: " + err.message); }
      return;
    }
    save(); renderLB();
  });

  /* ---------- copia de rezervă (aceeași ca în Liga) și tabelul pentru Excel ---------- */
  const cate = (n, unu, multe) => n === 1 ? `1 ${unu}` : `${n}${n % 100 >= 20 || (n && n % 100 === 0) ? " de" : ""} ${multe}`;
  function backupHTML(compact) {
    const n = Copie.noi(localStorage), la = n.la ? `${Copie.zi(n.la)}, ${Copie.ora(n.la)}` : "";
    if (!n.rezultate && !n.stele) return compact ? "" : `<p class="note">✅ Copia de rezervă e la zi (ultima: ${la || "—"}).</p>`;
    const ce = [n.rezultate ? cate(n.rezultate, "rezultat nou", "rezultate noi") + " la Mat la viteză" : "", n.stele ? cate(n.stele, "înregistrare nouă", "înregistrări noi") + " în Ligă" : ""].filter(Boolean).join(" și ");
    return `<div class="bkp"><span>💾 ${la ? `De la ultima copie de rezervă (${la}): <b>${ce}</b>.` : `Încă nu este o copie de rezervă cu rezultatele de la Mat la viteză.`} Nu uitați s-o salvați!</span>
      <button class="small" data-act="backup">💾 Salvează copia acum</button></div>`;
  }
  function saveBackup(btn) {
    const c = Copie.faCopie(localStorage);
    if (!c) return alert("Nu am găsit datele Ligii Stelelor în acest browser.");
    Copie.descarca(c.nume, c.text, "application/json");
    const box = btn && btn.closest(".bkp");
    if (box) box.outerHTML = `<p class="note ok">✅ Copia „${c.nume}” (stelele + ${cate(c.rezultate, "rezultat", "rezultate")} la Mat la viteză) e în Descărcări. Păstrați-o pe stick sau în Google Drive.</p>`;
  }
  document.addEventListener("click", e => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.act === "backup") saveBackup(t);
    if (t.dataset.act === "csv") Copie.descarca(`mat-la-viteza-recorduri-${Copie.ziIso(Date.now())}.csv`, Copie.csv(db, liga), "text/csv;charset=utf-8");
  });
  /* la închiderea paginii: browserul întreabă dacă sunt rezultate fără copie de rezervă */
  addEventListener("beforeunload", e => {
    if (MOD !== "cerc") return;
    const n = Copie.noi(localStorage);
    if (n.rezultate) { e.preventDefault(); e.returnValue = ""; }
  });

  addEventListener("resize", () => { if (G && $("#board")) document.documentElement.style.setProperty("--bs", boardSize() + "px"); });
  addEventListener("storage", e => {
    if (e.key === Liga.KEY) refreshLiga();
    if (e.key === KEY && e.newValue) { // copia încărcată în Liga sau alt tab cu Mat la viteză: recitim rezultatele
      try { const s = JSON.parse(e.newValue); if (s && s.attempts) db = Object.assign({attempts: [], contests: [], awardsLog: []}, s); } catch (err) {}
    }
    if ((e.key === KEY || e.key === Copie.KEYS.copieLa) && $("#lb").classList.contains("on")) renderLB();
  });
  window.__mlv = {get G() { return G; }, get db() { return db; }}; // pentru verificări
  show("start");
})();
