'use strict';
/* Djembé Coach — Programme, défi, badges, partage, coach */
// ---------- (Q) Programme 30 jours + (D) Défi du jour ----------
// Chaque jour : [titre, [[exercice, tempo, % visé], …]]
const PROGRAM = [
  ['Trouver la pulsation', [['n1', 60, 75], ['n1', 70, 75]]],
  ['Premier groove', [['n1', 70, 85], ['n2', 60, 75]]],
  ['Poum-Tchak solide', [['n2', 65, 85], ['n3', 60, 75]]],
  ['Les croches', [['n3', 65, 85], ['n2', 70, 85]]],
  ['Le break', [['n4', 60, 75], ['n3', 70, 85]]],
  ['Le ternaire', [['n5', 60, 75], ['n4', 65, 85]]],
  ['Bilan semaine 1', [['n2', 75, 85], ['n4', 70, 85], ['n5', 65, 85]]],
  ['Contretemps', [['i6', 60, 75], ['n3', 75, 85]]],
  ['Mains séparées', [['i7', 60, 75], ['i6', 65, 85]]],
  ['Groove funky', [['i8', 60, 75], ['i7', 65, 85]]],
  ['Indépendance', [['i9', 60, 75], ['i8', 65, 85]]],
  ['Coups simples', [['r1', 60, 80], ['i9', 65, 85]]],
  ['Double coup', [['r2', 60, 75], ['r1', 70, 85]]],
  ['Bilan semaine 2', [['i6', 75, 85], ['i8', 70, 85], ['r2', 65, 85]]],
  ['Paradiddle', [['r3', 55, 75], ['r1', 75, 85]]],
  ['Rudiments suite', [['r4', 55, 75], ['r3', 60, 85]]],
  ['Accents', [['r5', 55, 75], ['r4', 60, 85]]],
  ['Le flam', [['r6', 55, 75], ['r5', 60, 85]]],
  ['Vers la batterie', [['a10', 60, 75], ['r3', 70, 85]]],
  ['Groove avancé', [['a11', 60, 75], ['a10', 65, 85]]],
  ['Bilan semaine 3', [['a10', 70, 85], ['a11', 65, 85], ['r6', 65, 85]]],
  ['Fills', [['a12', 60, 75], ['a11', 70, 85]]],
  ['Polyrythmie', [['a13', 60, 75], ['a12', 65, 85]]],
  ['Premier pied', [['f1', 55, 75], ['a13', 65, 85]]],
  ['Pied et mains', [['f2', 55, 75], ['f1', 60, 85]]],
  ['Groove 4 membres', [['f3', 55, 75], ['f2', 60, 85]]],
  ['Charleston au pied', [['f4', 55, 75], ['f5', 55, 75]]],
  ['Rythmes du monde', [['t1', 70, 75], ['t2', 70, 75], ['f6', 55, 75]]],
  ['Ensemble africain', [['t3', 75, 75], ['t4', 75, 75], ['f3', 65, 85]]],
  ['🏆 Examen final', [['n4', 85, 85], ['i8', 80, 85], ['r3', 80, 85], ['f3', 70, 85]]],
];
const exName = id => EXERCISES.find(e => e.id === id)?.name || id;
const PG = () => store.prog = store.prog || { t: {}, days: {} };
const dayDone = d => PROGRAM[d][1].every((_, i) => PG().t[`${d}-${i}`]);
const progDay = () => { let d = 0; while (d < PROGRAM.length - 1 && dayDone(d)) d++; return d; };
const ymd = off => { const d = new Date(); d.setDate(d.getDate() + off); return localDay(d); };
function dailyChallenge(day = localDay()) {               // même défi pour tout le monde ce jour-là, parmi tes niveaux ouverts
  let h = 0; for (const c of day) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const open = campPath().slice(0, Math.max(3, campUnlocked()));
  const ex = open[h % open.length], base = ex.bpm || 60;
  return { ex: ex.id, bpm: Math.min(120, base + [0, 5, 10][(h >> 4) % 3]), target: [80, 85, 90][(h >> 8) % 3] };
}
const DL = () => store.daily = store.daily || { streak: 0, best: 0, last: null, done: {} };
function streakNow() { const d = DL(); return d.last === localDay() || d.last === ymd(-1) ? d.streak : 0; }
function goalGo(ex, bpm, tag) { campGo(ex); setBpm(bpm); S.goal = tag; $('dlgProg').open && $('dlgProg').close(); toast(`🎯 Objectif : ${tag.target} % à ${bpm} BPM`, 3500); }
function goalCheck() {                                      // appelé à la fin de chaque séance
  if (S.sessionScores.length < 4) return '';
  const avg = Math.round(S.sessionScores.reduce((a, b) => a + b, 0) / S.sessionScores.length), id = S.ex.id, bpm = S.ex.accel ? (S.reachedBpm || S.bpm) : S.bpm;
  let msg = '';
  const dc = dailyChallenge(), D = DL(), today = localDay();
  if (!D.done[today] && id === dc.ex && bpm >= dc.bpm && avg >= dc.target) {
    D.done[today] = true; D.streak = D.last === ymd(-1) ? D.streak + 1 : 1; D.last = today; D.best = Math.max(D.best, D.streak);
    addXP(50); msg += `<div class="camp-unlock">🔥 <b>Défi du jour réussi !</b> Série : ${D.streak} jour${D.streak > 1 ? 's' : ''} · +50 XP</div>`;
  }
  const d = progDay();
  PROGRAM[d][1].forEach(([e, b, t], i) => {
    const k = `${d}-${i}`;
    if (!PG().t[k] && e === id && bpm >= b && avg >= t) { PG().t[k] = true; msg += `<div class="camp-note">📅 Jour ${d + 1} : objectif « ${esc(exName(e))} » validé ✔</div>`; }
  });
  if (dayDone(d) && !PG().days[d]) { PG().days[d] = today; addXP(30); msg += `<div class="camp-unlock">📅 <b>Jour ${d + 1} terminé !</b> +30 XP${d < PROGRAM.length - 1 ? ` · demain : ${esc(PROGRAM[d + 1][0])}` : ' · programme terminé 🏆'}</div>`; }
  saveStore(); updateProgBtn(); return msg;
}
function renderProg() {
  const dc = dailyChallenge(), D = DL(), done = D.done[localDay()], st = streakNow(), cur = progDay();
  $('progBody').innerHTML = `
    <div class="daily ${done ? 'ok' : ''}"><div><small>🔥 DÉFI DU JOUR · série ${st} j (record ${D.best})</small>
      <b>${esc(exName(dc.ex))}</b><span>${dc.target} % à ${dc.bpm} BPM</span></div>
      ${done ? '<em>✔ Réussi</em>' : `<button class="primary" data-go="${dc.ex}" data-bpm="${dc.bpm}" data-t="${dc.target}">▶ Relever</button>`}</div>
    <h4>📅 Programme 30 jours · jour ${cur + 1}/30</h4>
    <div class="progdays">${PROGRAM.map((_, d) => `<button data-day="${d}" class="${dayDone(d) ? 'done' : d === cur ? 'cur' : d > cur ? 'lock' : ''}" ${d > cur ? 'disabled' : ''}>${dayDone(d) ? '✔' : d + 1}</button>`).join('')}</div>
    <div id="progDay"></div>${renderBadges()}`;
  showDay(cur);
}
function showDay(d) {
  const [title, tasks] = PROGRAM[d];
  $('progDay').innerHTML = `<div class="dayhead">Jour ${d + 1} — <b>${esc(title)}</b></div>` + tasks.map(([e, b, t], i) => {
    const ok = PG().t[`${d}-${i}`];
    return `<div class="task ${ok ? 'ok' : ''}"><span>${ok ? '✔' : '○'} ${esc(exName(e))}<small>${t} % à ${b} BPM</small></span>${ok ? '' : `<button class="small primary" data-go="${e}" data-bpm="${b}" data-t="${t}">▶</button>`}</div>`;
  }).join('') + `<p class="hint">Rejoue l'exercice jusqu'à atteindre le % visé (moyenne de la séance, au moins 4 mesures).</p>`;
  document.querySelectorAll('.progdays button').forEach(b => b.classList.toggle('sel', +b.dataset.day === d));
}
$('progBody').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.day) showDay(+b.dataset.day);
  if (b.dataset.go) goalGo(b.dataset.go, +b.dataset.bpm, { target: +b.dataset.t });
};
function updateProgBtn() { const s = streakNow(); $('btnProg').dataset.n = s ? '🔥' + s : ''; $('btnProg').classList.toggle('due', !DL().done[localDay()]); }
$('btnProg').onclick = () => { renderProg(); $('dlgProg').showModal(); };
$('progClose').onclick = () => $('dlgProg').close();
updateProgBtn();

// ---------- (E) Badges ----------
const ST = () => store.stats = store.stats || { perfect: 0, sessions: 0, minutes: 0, maxCombo: 0 };
const H = id => store.history?.[id] || { best: 0, maxBpm: 0, sessions: 0 };
const anyH = (pre, f) => Object.entries(store.history || {}).some(([k, v]) => k.startsWith(pre) && f(v));
const BADGES = [
  ['first', '🥁', 'Premier pas', 'Terminer une première séance', s => s.sessions >= 1],
  ['s10', '🎒', 'Assidu', '10 séances', s => s.sessions >= 10],
  ['s50', '🏋️', 'Acharné', '50 séances', s => s.sessions >= 50],
  ['m60', '⏱️', 'Une heure de rythme', '60 minutes de jeu au total', s => s.minutes >= 60],
  ['p100', '🎯', 'Précis', '100 frappes PARFAIT', s => s.perfect >= 100],
  ['p1000', '💎', 'Métronome humain', '1000 frappes PARFAIT', s => s.perfect >= 1000],
  ['c25', '⚡', 'En feu', 'Combo de 25', s => s.maxCombo >= 25],
  ['c50', '🔥', 'Inarrêtable', 'Combo de 50', s => s.maxCombo >= 50],
  ['c100', '🌋', 'Transe', 'Combo de 100', s => s.maxCombo >= 100],
  ['a95', '🌟', 'Virtuose', '95 % de moyenne sur une séance', () => anyH('', v => v.best >= 95)],
  ['bpm100', '🚀', 'Rapide', '85 % ou plus à 100 BPM', () => anyH('', v => v.maxBpm >= 100)],
  ['d3', '📆', 'Régulier', 'Défi du jour 3 jours d’affilée', () => DL().best >= 3],
  ['d7', '🔥', 'Semaine de feu', 'Défi du jour 7 jours d’affilée', () => DL().best >= 7],
  ['d30', '👑', 'Légende', 'Défi du jour 30 jours d’affilée', () => DL().best >= 30],
  ['trad', '🌍', 'Griot', 'Jouer un rythme traditionnel', () => anyH('t', v => v.sessions >= 1)],
  ['rud', '🥢', 'Baguettes d’or', 'Tous les rudiments à 85 %', () => ['r1', 'r2', 'r3', 'r4', 'r5', 'r6'].every(id => H(id).best >= 85)],
  ['feet', '🦶', 'Quatre membres', 'Réussir un exercice 4 membres à 85 %', () => anyH('f', v => v.best >= 85)],
  ['w1', '📅', 'Semaine 1', 'Jours 1 à 7 du programme', () => [0, 1, 2, 3, 4, 5, 6].every(d => dayDone(d))],
  ['prog', '🏆', 'Diplômé', 'Programme 30 jours terminé', () => PROGRAM.every((_, d) => dayDone(d))],
  ['camp', '🗺️', 'Conquérant', 'Toute la Campagne à 2 ★', () => campPath().every(e => campBest(e) >= CAMP_NEED)],
];
const gotBadges = () => store.badges = store.badges || {};
function badgeCheck() {                                     // fin de séance : cumule les stats et débloque les badges
  const s = ST(), L = S.log || [], min = (Date.now() - S.t0) / 60000;
  if (L.length >= 4 || min >= .5) { s.sessions++; s.minutes = +(s.minutes + min).toFixed(1); }
  s.perfect += L.filter(n => n.label === 'PARFAIT').length; s.maxCombo = Math.max(s.maxCombo, S.maxCombo || 0);
  const got = gotBadges(), fresh = BADGES.filter(([id, , , , f]) => !got[id] && f(s));
  fresh.forEach(([id]) => got[id] = localDay());
  saveStore();
  if (fresh.length) toast(`🏅 Badge : ${fresh.map(b => b[1] + ' ' + b[2]).join(' · ')}`, 4000);
  return fresh.map(([, ic, n, d]) => `<div class="camp-unlock">🏅 <b>Nouveau badge : ${ic} ${esc(n)}</b> — ${esc(d)}</div>`).join('');
}
function renderBadges() {
  const got = gotBadges();
  return `<h4>🏅 Badges · ${Object.keys(got).length}/${BADGES.length}</h4><div class="badges">${BADGES.map(([id, ic, n, d]) =>
    `<div class="badge ${got[id] ? 'on' : ''}" title="${esc(d)}"><i>${got[id] ? ic : '🔒'}</i><b>${esc(n)}</b><small>${esc(d)}</small></div>`).join('')}</div>`;
}

// ---------- (J) Partager son score en image ----------
async function shareCard() {
  const L = S.log || [], acc = L.length ? Math.round(mean(L.map(n => n.score))) : 0;
  const c = document.createElement('canvas'); c.width = c.height = 1080; const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 0, 1080); bg.addColorStop(0, '#1a1440'); bg.addColorStop(1, '#07080f'); g.fillStyle = bg; g.fillRect(0, 0, 1080, 1080);
  g.strokeStyle = '#f2b84b'; g.lineWidth = 6; g.strokeRect(40, 40, 1000, 1000);
  g.textAlign = 'center'; const T = (txt, y, font, col) => { g.font = font; g.fillStyle = col; g.fillText(txt, 540, y); };
  T('🥁 DJEMBÉ COACH', 150, '800 54px Oxanium, sans-serif', '#ffdf8e');
  T(S.ex.name.replace(/^🎧 /, ''), 260, '600 46px Inter, sans-serif', '#ffffff');
  T(acc + ' %', 470, '800 200px Oxanium, sans-serif', acc >= 85 ? '#3ddc84' : acc >= 70 ? '#ffd43b' : '#ff922b');
  T('★'.repeat(campStars(acc)) + '☆'.repeat(3 - campStars(acc)), 580, '700 90px sans-serif', '#f2b84b');
  const [, rank] = rankOf(levelOf(store.xp || 0));
  T(`${S.bpm} BPM · combo ${S.maxCombo || 0} · rang ${rank}`, 700, '600 42px Inter, sans-serif', '#c8cbe8');
  const st = streakNow(); if (st) T(`🔥 ${st} jour${st > 1 ? 's' : ''} d'affilée`, 790, '700 48px Inter, sans-serif', '#ffb36b');
  T(`🏅 ${Object.keys(gotBadges()).length} badges`, 870, '600 40px Inter, sans-serif', '#c8cbe8');
  T('julienm18.github.io/djembe-coach', 990, '500 34px Inter, sans-serif', '#8e93c0');
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const file = new File([blob], 'djembe-coach-score.png', { type: 'image/png' });
  const text = `J'ai fait ${acc} % sur « ${S.ex.name} » 🥁 Essaie Djembé Coach : https://julienm18.github.io/djembe-coach/`;
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
  try { await navigator.clipboard.writeText(text); toast('📥 Image enregistrée · texte copié, colle-le avec l’image', 4000); } catch { toast('📥 Image enregistrée', 3000); }
}
$('sumShare').onclick = shareCard;

// ---------- (P) Coach vocal : un conseil court de temps en temps, d'après les dernières mesures ----------
S.coach = store.settings?.coach ?? true;
$('coach').checked = S.coach;
$('coach').onchange = e => { S.coach = e.target.checked; saveSettings(); if (S.coach) coachSay('Coach activé'); };
const COACH = { last: -9, lastMsg: '', hist: [] };
function coachSay(txt) {
  toast('🗣️ ' + txt, 2000);
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(txt); u.lang = 'fr-FR'; u.rate = 1.15; u.volume = Math.min(1, S.vol * 1.2);
  speechSynthesis.speak(u);
}
function coachMeasure(m, acc) {
  if (!S.coach || S.demo) return;
  if (m.idx <= 1) { COACH.last = -9; COACH.lastMsg = ''; COACH.hist = []; }
  COACH.hist.push({ acc, notes: m.notes.filter(n => !n.muted) }); if (COACH.hist.length > 4) COACH.hist.shift();
  if (m.idx - COACH.last < 3 || COACH.hist.length < 2) return;     // au plus un conseil toutes les 3 mesures
  const notes = COACH.hist.slice(-2).flatMap(h => h.notes), hits = notes.filter(n => n.result && !n.result.miss);
  const errs = hits.map(n => n.result.err), avgErr = errs.length ? errs.reduce((a, b) => a + b, 0) / errs.length : 0;
  const miss = notes.filter(n => n.result?.miss).length / Math.max(1, notes.length);
  const wrong = hits.filter(n => n.result.wrong).length / Math.max(1, hits.length);
  const handAcc = h => { const x = COACH.hist.flatMap(k => k.notes).filter(n => n.hand === h && n.result); return x.length >= 3 ? x.reduce((a, n) => a + n.result.score, 0) / x.length : null; };
  const dAcc = handAcc('D'), gAcc = handAcc('G'), recent = COACH.hist.slice(-2).map(h => h.acc);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  let msg = null;
  if (miss > .4) msg = pick(['Respire, concentre-toi sur le clic', 'Simplifie : vise juste les temps forts', 'Écoute bien le clic, ne force pas']);
  else if (avgErr > 28) msg = pick(['Un peu en retard, anticipe', 'Tu traînes un peu, pousse le tempo']);
  else if (avgErr < -28) msg = pick(['Un peu en avance, patience', 'Tu te précipites, attends le clic']);
  else if (wrong > .3) msg = 'Attention, basse et tonique inversées';
  else if (dAcc != null && gAcc != null && gAcc < dAcc - 20) msg = 'Main gauche plus régulière';
  else if (dAcc != null && gAcc != null && dAcc < gAcc - 20) msg = 'Main droite plus régulière';
  else if (recent.every(a => a >= 95)) msg = pick(['Excellent, garde ce groove', 'Parfait, continue comme ça', 'Super régulier, bravo']);
  else if (recent.every(a => a >= 85) && COACH.lastMsg && !/bravo|Excellent|Parfait|mieux/.test(COACH.lastMsg)) msg = 'C’est beaucoup mieux';
  if (!msg || (msg === COACH.lastMsg && m.idx - COACH.last < 8)) return;
  COACH.last = m.idx; COACH.lastMsg = msg; coachSay(msg);
}

// ---------- (N) Mode Survie : le tempo monte, 3 vies ----------
const SURV = { lives: 3, bars: 0 };
function survMeasure(acc) {
  SURV.bars++;
  if (acc < 70) {
    SURV.lives--;
    if (SURV.lives > 0) { toast(`💔 Vie perdue · ${'❤️'.repeat(SURV.lives)} restante${SURV.lives > 1 ? 's' : ''}`, 1800); return; }
    const bpm = S.bpm, bars = SURV.bars, rec = store.surv = store.surv || {}, old = rec[S.ex.id] || { bpm: 0, bars: 0 }, best = bpm > old.bpm;
    if (best) rec[S.ex.id] = { bpm, bars };
    saveStore();
    setTimeout(() => { stop(); toast(`💀 Fin de partie : <b>${bpm} BPM</b> · ${bars} mesures${best ? ' · 🏆 nouveau record !' : ` · record ${old.bpm} BPM`}`, 6000); }, 0);
  } else if (SURV.bars % 5 === 0) toast(`⚡ ${S.bpm} BPM · ${'❤️'.repeat(SURV.lives)}`, 1500);
}

// ---------- (I) Lecture à vue : 4 mesures tirées au hasard ----------
function sightBars(level) {
  const step = level === 1 ? 1 : level === 2 ? .5 : .25, p = [0, .85, .65, .55][level];
  return [0, 1, 2, 3].map(() => {
    const out = []; let h = 0;
    for (let t = 0; t < 4; t += step) {
      const strong = t % 1 === 0;
      if (t > 0 && Math.random() > (strong ? Math.max(p, .7) : p)) continue;
      const type = Math.random() < (strong && t % 2 === 0 ? .65 : .3) ? 'bass' : 'tone';
      out.push({ t, type, hand: h++ % 2 ? 'G' : 'D', kit: [type === 'bass' ? 'bd' : 'sn'] });
    }
    return out;
  });
}
