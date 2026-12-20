'use strict';
/* Djembé Coach — XP, Campagne, pieds */
// ---------- Gamification : score, combo, XP, niveaux, rangs ----------
const RANKS = [[1, 'Bois', '#c9a36a'], [5, 'Bronze', '#e0905a'], [10, 'Argent', '#d6dfeb'], [15, 'Or', '#ffcf4d'],
  [20, 'Platine', '#5fe3d0'], [30, 'Diamant', '#7ab8ff'], [40, 'Griot', '#ff6bd5']];
const xpFor = L => 50 * L * (L - 1);                        // XP total pour atteindre le niveau L
const levelOf = xp => { let L = 1; while (xp >= xpFor(L + 1)) L++; return L; };
const rankOf = L => [...RANKS].reverse().find(r => L >= r[0]);
function comboMult() { return 1 + Math.min(3, Math.floor((S.combo || 0) / 10)) * .5; }
function renderPlayer() {
  const xp = store.xp || 0, L = levelOf(xp), [, name, col] = rankOf(L), a = xpFor(L), b = xpFor(L + 1);
  $('plLevel').textContent = L; $('plRank').textContent = `${name} · niv. ${L}`;
  $('player').style.setProperty('--rank', col);
  $('xpFill').style.width = ((xp - a) / (b - a) * 100).toFixed(1) + '%';
  $('xpTxt').textContent = `${xp - a} / ${b - a} XP`;
}
function addXP(n) {
  if (n <= 0) return;
  const before = levelOf(store.xp || 0);
  store.xp = (store.xp || 0) + n; S.sessionXP = (S.sessionXP || 0) + n;
  const after = levelOf(store.xp);
  renderPlayer();
  if (after > before) {
    const [, name, col] = rankOf(after);
    $('luLevel').textContent = after; $('luRank').textContent = `Rang ${name}`;
    saveStore(); toast(`⬆️ Niveau ${after} · Rang ${name}`, 2500);
  }
}
// Petit message discret en haut de la piste : ne bloque jamais le jeu
function toast(html, ms = 3000) {
  const t = $('toast'); t.innerHTML = html; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, ms);
}
function updateGameHud() {
  $('hudScore').textContent = (S.score || 0).toLocaleString('fr-FR');
  $('hudCombo').textContent = S.combo ? `${S.combo} ×${comboMult()}` : '0';
  $('hudCombo').parentElement.classList.toggle('hot', S.combo >= 10);
}
function gameHit(note, score, color) {
  const good = score >= 75;
  if (good) { S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo); } else S.combo = 0;
  const pts = Math.round(score * comboMult());
  S.score += pts; addXP(Math.max(1, Math.round(pts / 10)));
  const kind = note.type === 'any' ? 'any' : note.type;
  spawn(kind, color, score >= 100 ? 12 : score >= 75 ? 6 : 0);
  if ([10, 25, 50, 100, 200].includes(S.combo)) { FX.burst = { text: `🔥 COMBO ${S.combo} !`, at: performance.now() }; spawn(kind, '#ff6bd5', 16); }
  updateGameHud();
}
function gameMiss() {
  S.combo = 0; updateGameHud();
  FX.miss = 1;
}
$('fxOn').onchange = e => { S.fx = e.target.checked; saveSettings(); };
$('headphones').hidden = true;                      // n'apparaît qu'avec le micro (voir toggleMic)
$('bannerClose').onclick = () => { $('headphones').hidden = true; store.hideBanner = true; saveStore(); };
S.score = S.score || 0; S.combo = S.combo || 0;
renderPlayer(); updateGameHud(); syncUI(); renderExList();

// ---------- Campagne : parcours de niveaux à débloquer (2 ★ = 85 % pour passer au suivant) ----------
const CAMP_NEED = 85;
const campPath = () => EXERCISES.filter(e => e.id !== 'free' && !e.custom && !e.extra);
const campBest = e => store.history?.[e.id]?.best || 0;
const campStars = b => b >= 95 ? 3 : b >= 85 ? 2 : b >= 70 ? 1 : 0;
function campUnlocked() {            // nombre de niveaux ouverts
  const p = campPath(); let n = 1;
  while (n < p.length && campBest(p[n - 1]) >= CAMP_NEED) n++;
  return n;
}
function campUnlockMsg(before) {
  const p = campPath(), after = campUnlocked();
  if (after <= before) {
    const i = p.findIndex(e => e.id === S.ex.id);
    if (i === after - 1 && i < p.length - 1) return `<div class="camp-note">🗺️ Campagne : atteins <b>${CAMP_NEED} %</b> (2 ★) pour débloquer <b>${esc(p[i + 1].name)}</b>.</div>`;
    return '';
  }
  const nx = p[after - 1];
  return `<div class="camp-unlock">🔓 <b>Niveau débloqué !</b> ${esc(nx.name)}<button class="small primary" onclick="campGo('${nx.id}')">Y aller ▶</button></div>`;
}
function campGo(id) {
  const ex = EXERCISES.find(e => e.id === id); if (!ex) return;
  if (S.running) stop();
  S.ex = ex; autoDunun(ex); S.sig = ex.sig; S.sub = ex.sub; if (ex.bpm) S.bpm = ex.bpm;
  ['dlgCamp', 'dlgSum'].forEach(d => $(d).open && $(d).close());
  syncUI(); renderExList(); saveSettings();
  document.querySelector('.stage').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function renderCamp() {
  const p = campPath(), open = campUnlocked();
  let html = '', grp = null, stars = 0;
  p.forEach((e, i) => {
    const b = campBest(e), st = campStars(b), locked = i >= open, cur = i === open - 1;
    stars += st;
    const gname = e.group || 'Djembé → Batterie';
    if (gname !== grp) { grp = gname; html += `<div class="camp-ch">Chapitre · ${esc(grp)}</div>`; }
    html += `<button class="camp-node${locked ? ' locked' : ''}${cur ? ' cur' : ''}${st >= 2 ? ' done' : ''}" ${locked ? 'disabled' : `onclick="campGo('${e.id}')"`}>
      <span class="camp-dot">${locked ? '🔒' : cur ? '⚔️' : i + 1}</span>
      <span class="camp-txt"><b>${esc(e.name)}</b><small>${locked ? 'Verrouillé · 2 ★ au niveau précédent' : cur ? `Mission en cours · meilleur score ${b} %` : `Meilleur score ${b} %`}</small></span>
      <span class="stars"><b>${'★'.repeat(st)}</b>${'★'.repeat(3 - st)}</span></button>`;
  });
  $('campBody').innerHTML = html;
  $('campStat').textContent = `${Math.min(open, p.length)} / ${p.length} niveaux ouverts · ${stars} / ${p.length * 3} ★`;
  $('campFill').style.width = (stars / (p.length * 3) * 100).toFixed(1) + '%';
  const cur = p[Math.min(open, p.length) - 1];
  $('campNext').onclick = () => campGo(cur.id);
  $('campNext').textContent = '▶ Jouer la mission';
}
$('btnCamp').onclick = () => { renderCamp(); $('dlgCamp').showModal(); setTimeout(() => document.querySelector('.camp-node.cur')?.scrollIntoView({ block: 'center' }), 50); };
$('campClose').onclick = () => $('dlgCamp').close();

// ---------- Djembé : écoute, piste guide, réglages ----------
function autoDunun(ex) {           // rythmes traditionnels : l'accompagnement passe à l'ensemble dunun (si un accompagnement est actif)
  if (ex.group === 'Rythmes traditionnels' && S.accomp !== '0' && S.accomp !== 'dunun') { S.accomp = 'dunun'; $('accomp').value = 'dunun'; saveSettings(); }
}
$('btnListen').onclick = () => {
  if (S.running) { stop(); return; }
  S.demo = true; start();
};
$('guide').value = S.guide; $('guideMic').checked = S.guideMic; $('djVol').value = S.djVol;
$('guide').onchange = e => { S.guide = e.target.value; saveSettings(); };
$('guideMic').onchange = e => { S.guideMic = e.target.checked; saveSettings(); };
$('djVol').oninput = e => { S.djVol = +e.target.value; if (S.djBus) S.djBus.gain.value = S.djVol; saveSettings(); };

// ---------- Mode 4 membres : pieds ----------
function footTap(kind) {
  ensureCtx();
  if (!S.micOn || S.guideMic) INSTR[kind === 'kick' ? 'footKick' : 'footHat'](S.ctx, S.ctx.currentTime, human(.85));
  if (S.feetMode === 'score') onHit(S.ctx.currentTime, kind, false);   // mode guidé : le pad joue juste le son
}
$('padHhf').addEventListener('pointerdown', e => { e.preventDefault(); footTap('hhf'); });
$('padKick').addEventListener('pointerdown', e => { e.preventDefault(); footTap('kick'); });
function syncFeet() { $('feetPads').hidden = !S.ex.feet; $('feetPads').classList.toggle('guided', S.feetMode !== 'score'); $('feetMode').value = S.feetMode; }
$('feetMode').onchange = e => { S.feetMode = e.target.value; saveSettings(); syncFeet(); };
const _syncUI = syncUI; syncUI = function () { _syncUI(); syncFeet(); };
syncFeet();
