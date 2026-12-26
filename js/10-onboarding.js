'use strict';
/* Djembé Coach — Son mobile, mode doigt, calibrage, assistant */
// ---------- Son sur téléphone : déverrouillage au premier toucher, mode silencieux iPhone ----------
function unlockAudio() {
  const ctx = ensureCtx();
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}   // iPhone : joue même en mode silencieux
  try { const b = ctx.createBuffer(1, 1, ctx.sampleRate), src = ctx.createBufferSource(); src.buffer = b; src.connect(ctx.destination); src.start(0); } catch {}
  if (!S.paused && ctx.state !== 'running') ctx.resume();
}
['pointerdown', 'touchend', 'keydown'].forEach(ev => addEventListener(ev, function once() { unlockAudio(); removeEventListener(ev, once, true); }, true));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (S.running) pauseGame(); }
  else if (S.ctx && !S.paused && S.ctx.state !== 'running') S.ctx.resume();
});

// ---------- Pause : l'horloge audio est gelée, donc notes, clic et morceau s'arrêtent et repartent ensemble ----------
const PAUSE = { at: 0, timer: 0, direct: false };
function pauseGame() {
  if (!S.running) return;
  clearTimeout(PAUSE.timer);
  if (!S.paused) { S.paused = true; PAUSE.at = Date.now(); }
  S.ctx.suspend().catch(() => {});
  $('pauseNum').textContent = ''; $('pauseBtns').hidden = false; $('pauseBox').hidden = false;
}
function resumeGame() {                                     // 3 · 2 · 1 puis reprise exactement où on en était
  if (!S.paused || $('pauseBtns').hidden) return;
  closeMenu();
  let n = PAUSE.direct ? 0 : 3;
  $('pauseBtns').hidden = true;
  const step = () => {
    if (!S.paused) return;
    if (n > 0) { $('pauseNum').textContent = n--; PAUSE.timer = setTimeout(step, 600); return; }
    S.ctx.resume().catch(() => {});
    const t0 = Date.now(), check = () => {
      if (!S.paused) return;
      if (S.ctx.state === 'running') { PAUSE.direct = false; endPause(); }
      else if (Date.now() - t0 < 1000) PAUSE.timer = setTimeout(check, 30);
      else { PAUSE.direct = true; pauseGame(); }            // le téléphone exige un toucher : le prochain relance sans décompte
    };
    check();
  };
  step();
}
function endPause() {
  clearTimeout(PAUSE.timer);
  S.paused = false; S.t0 += Date.now() - PAUSE.at; $('pauseBox').hidden = true;
  if (S.ctx.state !== 'running') S.ctx.resume().catch(() => {});
}
$('pauseGo').onclick = resumeGame;
$('pauseStop').onclick = () => stop();

// ---------- Menu (téléphone et tablette) : exercices et réglages à part de l'écran de jeu ----------
function closeMenu() { document.body.classList.remove('menu'); }
$('btnMenu').onclick = () => { if (S.running) pauseGame(); document.body.classList.add('menu'); $('panel').scrollTop = 0; };
$('btnMenuClose').onclick = () => closeMenu();
addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
function showSoundHelp() {
  $('installTitle').textContent = '🔊 Problème de son';
  if ($('dlgInstall').open) return;
  $('installBody').innerHTML = `<p><b>Le son n'a pas démarré.</b></p><ol>
    <li>Monte le <b>volume</b> du téléphone.</li>
    <li>iPhone : désactive le <b>mode silencieux</b> (bouton sur le côté ou Centre de contrôle).</li>
    <li>Touche une fois l'écran puis ▶ JOUER à nouveau.</li>
    <li>Ouvre la page dans <b>Safari</b> ou <b>Chrome</b>, pas dans l'aperçu d'une autre appli.</li></ol>`;
  $('dlgInstall').showModal();
}

// ---------- Jouer en touchant la piste (souris ou doigt) : couloir le plus proche ----------
$('track').addEventListener('pointerdown', e => {
  if (!S.running) return;
  e.preventDefault();
  const y = e.clientY - $('track').getBoundingClientRect().top, L = FX.lanes;
  const cands = [['tone', L.tone], ['bass', L.bass]];
  if (S.ex.feet && S.feetMode === 'score') cands.push(['hhf', L.hhf], ['kick', L.kick]);
  const [kind] = cands.reduce((a, c) => Math.abs(c[1] - y) < Math.abs(a[1] - y) ? c : a);
  if (kind === 'kick' || kind === 'hhf') footTap(kind); else tap(kind);
});


// ---------- (C) Calibrage complet guidé : silence → 4 graves → 4 aigus, règle seuil + équilibre ----------
function cancelWiz() {                                      // calibrage interrompu : on rend le micro au jeu et on remet le seuil
  if (!S.wiz) return;
  if (S.wiz.th0 != null) { S.th = S.wiz.th0; sendDetector(); }
  S.wiz = null;
}
function calibAll(say, done) {
  if (S.running) stop();
  if (S.wiz) return;
  if (!S.micOn) { say('⚠ Active d’abord le micro.'); return; }
  const noise = [], bass = [], tone = [], N = 4, I = instr(), th0 = S.th;
  const w1 = S.wiz = { onLevel: l => noise.push(l) };
  say('🤫 Silence total pendant 3 secondes…');
  setTimeout(() => {
    if (S.wiz !== w1) return;                                              // assistant fermé entre-temps
    const nMax = Math.max(...noise, .002);
    S.th = Math.max(.01, Math.min(.6, nMax * 2.5)); sendDetector();          // seuil bas provisoire pour tout capter
    const need = I.single ? 2 * N : N;
    const step = () => say(bass.length < need
      ? `🟣 Frappe ${I.single ? 'normalement' : 'des sons GRAVES (' + I.low + ')'} : <b>${bass.length}/${need}</b>`
      : `🔵 Frappe des sons AIGUS (${I.high}) : <b>${tone.length}/${N}</b>`);
    step();
    const finish = () => {
      S.wiz = null;
      const all = [...bass, ...tone], pk = median(all.map(x => x.pk));
      S.th = Math.round(Math.max(.01, Math.min(.6, Math.max(nMax * 2.5, pk * .35))) * 100) / 100;
      let txt = `✔ Seuil réglé à ${S.th.toFixed(2)} (bruit ${nMax.toFixed(3)}, frappe ${pk.toFixed(2)}).`;
      if (!I.single) {
        const mb = median(bass.map(x => x.r)), mt = median(tone.map(x => x.r));
        if (mb - mt < .08) { S.ignorePitch = true; txt += ' Graves et aigus trop proches : l’appli comptera toutes les frappes sans les distinguer (essaie de rapprocher le micro du bas de l’instrument).'; }
        else { S.ignorePitch = false; S.bal = Math.max(.3, Math.min(.85, Math.round((mb + mt) / 2 * 100) / 100)); txt += ` Grave / aigu bien distingués (${(mb*100|0)} % / ${(mt*100|0)} %).`; }
      }
      syncUI(); sendDetector(); saveSettings(); say(txt); done?.(true);
    };
    const w2 = S.wiz = { th0, onHit: (r, pk) => {
      const toBass = bass.length < need; (toBass ? bass : tone).push({ r, pk });
      S.flashes.push({ kind: toBass ? 'bass' : 'tone', at: performance.now() }); navigator.vibrate?.(20);
      if (bass.length >= need && (I.single || tone.length >= N)) finish(); else step();
    } };
    setTimeout(() => { if (S.wiz === w2) { S.wiz = null; S.th = th0; sendDetector(); say('✖ Pas assez de frappes entendues. Rapproche le micro (30–50 cm) et recommence.'); done?.(false); } }, 30000);
  }, 3000);
}
$('btnCalibAll').onclick = () => calibAll(t => $('calibAllMsg').innerHTML = t);

// ---------- (B) Mode doigt : grandes zones à taper + vibration ----------
function applyTouch() { document.body.classList.toggle('touchmode', !!S.touch); $('touchMode').checked = !!S.touch; }
S.touch = store.settings?.touch ?? (matchMedia('(pointer:coarse)').matches);
$('touchMode').onchange = e => { S.touch = e.target.checked; saveSettings(); applyTouch(); };
applyTouch();
['padTone', 'padBass', 'padHhf', 'padKick'].forEach(id => $(id).addEventListener('pointerdown', () => navigator.vibrate?.(15)));
$('track').addEventListener('pointerdown', () => { if (S.running) navigator.vibrate?.(15); });

// ---------- (A) Assistant de premier lancement ----------
const WZ = { step: 0, kind: null };
function wzShow(html) { $('wzBody').innerHTML = html; }
function wzStep(n) {
  WZ.step = n; $('wzDots').innerHTML = [0, 1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('');
  if (n === 0) wzShow(`<h3>👋 Bienvenue !</h3><p>Djembé Coach t'apprend le rythme, du djembé vers la batterie. <b>Tu joues sur quoi ?</b></p>
    <div class="wzgrid">${Object.entries(INSTRUMENTS).map(([k, I]) => `<button data-i="${k}">${I.name}</button>`).join('')}
    <button data-i="screen" class="primary">👆 Juste l'écran (doigts / clavier)</button></div>`);
  if (n === 1) wzShow(`<h3>🔊 Test du son</h3><p>Monte le volume${isIOS ? ' et coupe le <b>mode silencieux</b> de l’iPhone' : ''}, puis touche le bouton.</p>
    <button id="wzPlay" class="big">🔊 Jouer un rythme</button>
    <div class="wzrow"><button id="wzHeard" class="primary">✔ J'entends</button><button id="wzNot">✖ Je n'entends rien</button></div><div id="wzTip" class="hint"></div>`);
  if (n === 2 && WZ.kind === 'screen') wzShow(`<h3>👆 Jouer au doigt</h3><ul class="wzlist">
    <li>Tape sur le <b>haut</b> de la piste (ou le pad bleu, touche <b>J</b>) pour la <b>Tonique</b> 🔵.</li>
    <li>Tape sur le <b>bas</b> (ou le pad violet, touche <b>F</b>) pour la <b>Basse</b> 🟣.</li>
    <li>Frappe quand la note touche la <b>ligne dorée</b>.</li></ul>
    <p class="hint">Grandes zones de jeu activées. Tu pourras brancher le micro plus tard (section 🎤).</p><button id="wzNext" class="big primary">Suivant</button>`);
  if (n === 2 && WZ.kind !== 'screen') wzShow(`<h3>🎤 Réglage du micro</h3><p>Pose ton téléphone ou ordinateur à <b>30–50 cm</b> de l'instrument. L'appli va régler seule la sensibilité.</p>
    <button id="wzMic" class="big primary">🎤 Activer le micro et calibrer</button><div id="wzMsg" class="wzmsg"></div>
    <p class="hint">Sans casque, l'appli ignore le clic. Un casque filaire ou Bluetooth aide si le clic est fort.</p><button id="wzSkip" class="small">Passer (régler plus tard)</button>`);
  if (n === 3) wzShow(`<h3>🚀 C'est parti !</h3><p>Premier exercice : <b>Niv. 1 — Pulsation régulière</b>.</p><ul class="wzlist">
    <li><b>👂 Écouter</b> : l'appli joue l'exercice pour toi.</li><li><b>▶ JOUER</b> : 1 mesure de décompte, puis à toi.</li><li><b>🗺️ Campagne</b> : débloque les niveaux suivants.</li></ul>
    ${S.instrument === 'djembe' ? '<button id="wzGest" class="big">🖐️ Voir les gestes</button>' : ''}<button id="wzGo" class="big primary">▶ Commencer</button>`);
}
$('wzBody').onclick = async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.i) {
    WZ.kind = b.dataset.i; unlockAudio();
    if (WZ.kind !== 'screen') { $('instrument').value = WZ.kind; $('instrument').onchange({ target: $('instrument') }); }
    S.touch = WZ.kind === 'screen' || S.touch; saveSettings(); applyTouch();
    wzStep(1);
  }
  if (b.id === 'wzPlay') { unlockAudio(); const c = S.ctx, t = c.currentTime + .1; [0, .3, .6, .75, .9].forEach((d, i) => INSTR[i % 3 === 0 ? 'djBass' : 'djTone'](c, t + d, .9)); }
  if (b.id === 'wzHeard') wzStep(2);
  if (b.id === 'wzNot') $('wzTip').innerHTML = `Vérifie : volume monté${isIOS ? ', mode silencieux coupé' : ''}, page ouverte dans <b>Safari ou Chrome</b> (pas dans Messenger / Instagram). Puis retouche 🔊. <button id="wzHeard2" class="small">Continuer quand même</button>`;
  if (b.id === 'wzHeard2' || b.id === 'wzNext' || b.id === 'wzSkip') { cancelWiz(); wzStep(3); }
  if (b.id === 'wzMic') {
    b.disabled = true; if (!S.micOn) await toggleMic();
    if (!S.micOn) { $('wzMsg').innerHTML = '✖ Micro refusé ou indisponible. Autorise le micro dans le navigateur, ou passe cette étape.'; b.disabled = false; return; }
    calibAll(t => $('wzMsg').innerHTML = t, ok => { b.disabled = false; b.textContent = ok ? '🔁 Recalibrer' : '🔁 Réessayer'; if (ok) $('wzMsg').insertAdjacentHTML('beforeend', '<br><button id="wzNext" class="big primary">Suivant</button>'); });
  }
  if (b.id === 'wzGest') openGestes();
  if (b.id === 'wzGo') { store.welcomed = true; saveStore(); $('dlgWelcome').close(); campGo('n1'); }
};
$('wzClose').onclick = () => { store.welcomed = true; saveStore(); cancelWiz(); $('dlgWelcome').close(); };
$('btnHelp').onclick = () => { wzStep(0); $('dlgWelcome').showModal(); };
if (!store.welcomed && !(store.history && Object.keys(store.history).length)) { wzStep(0); $('dlgWelcome').showModal(); }

// ---------- Mode Simple / Expert : le mode Simple masque les réglages avancés ----------
function applyMode() {
  document.body.classList.toggle('simple', !!S.simple);
  $('modeSimple').classList.toggle('primary', !!S.simple); $('modeExpert').classList.toggle('primary', !S.simple);
}
S.simple = store.settings?.simple ?? true;
$('modeSimple').onclick = () => { S.simple = true; saveSettings(); applyMode(); };
$('modeExpert').onclick = () => { S.simple = false; saveSettings(); applyMode(); };
applyMode();
