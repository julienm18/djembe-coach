'use strict';
/* Djembé Coach — Micro, jugement des frappes, transport, calibrations */
// ---------- Micro / détection d'attaques (AudioWorklet) ----------
const WORKLET = `
// Détecteur d'attaques. Anti-doubles : juste après une frappe, un nouveau son doit être presque aussi fort
// que la frappe précédente (seuil qui redescend en ~0,3 s) ; la résonance grave du djembé, plus faible, est ignorée.
class Onset extends AudioWorkletProcessor {
  constructor(){ super();
    this.th=.1; this.cool=.1; this.last=-9; this.l1=0; this.l2=0; this.pend=null; this.pk=0; this.blk=0;
    this.a=1-Math.exp(-2*Math.PI*200/sampleRate);
    this.dec=Math.exp(-1/(.01*sampleRate)); this.b=1-Math.exp(-1/(.03*sampleRate));
    this.env=0; this.avg=0; this.armed=true; this.lastPk=0; this.nearW=null; this.near=-9;
    this.port.onmessage=e=>{ if(e.data.th!=null)this.th=e.data.th; if(e.data.cool!=null)this.cool=e.data.cool; if(e.data.split)this.a=1-Math.exp(-2*Math.PI*e.data.split/sampleRate); };
  }
  process(inputs){
    const ch=inputs[0]&&inputs[0][0]; if(!ch) return true;
    for(let i=0;i<ch.length;i++){
      const x=ch[i]; this.l1+=this.a*(x-this.l1); this.l2+=this.a*(this.l1-this.l2);
      const hp=x-this.l2, ax=Math.abs(x); if(ax>this.pk) this.pk=ax;
      const t=currentTime+i/sampleRate;
      const need=Math.max(this.th, this.lastPk*.7*Math.exp(-(t-this.last)/.3));
      if(this.pend){ const p=this.pend; p.lo+=this.l2*this.l2; p.hi+=hp*hp; if(ax>p.pk)p.pk=ax;
        if(++p.n>=sampleRate*.06){ this.port.postMessage({hit:p.t,lo:p.lo,hi:p.hi,pk:p.pk}); this.lastPk=p.pk; this.pend=null; }
        continue; }
      if(ax>need && t-this.last>this.cool){
        this.last=t; this.nearW=null; this.pend={t,lo:0,hi:0,n:0,pk:ax}; continue; }
      // « presque » : le son monte au-dessus de 60 % du seuil mais ne le franchit pas dans les 20 ms
      if(!this.nearW && ax>need*.6 && t-this.last>.25 && t-this.near>.15) this.nearW={t,pk:ax,n:0};
      if(this.nearW){ const w=this.nearW; if(ax>w.pk)w.pk=ax;
        if(++w.n>=sampleRate*.02){ this.port.postMessage({near:w.pk,t:w.t}); this.near=w.t; this.nearW=null; } }
    }
    if(++this.blk>=6){ this.port.postMessage({lvl:this.pk}); this.pk=0; this.blk=0; }
    return true;
  }
}
registerProcessor('onset', Onset);`;

async function toggleMic() {
  if (S.micOn) {
    S.micStream.getTracks().forEach(t => t.stop()); S.micNode.disconnect(); S.micOn = false; $('headphones').hidden = true;
    $('btnMic').classList.remove('on'); $('btnMic').textContent = '🎤 Activer le micro'; return;
  }
  const ctx = ensureCtx();
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, ...(S.micDevice ? { deviceId: { exact: S.micDevice } } : {}) } });
    listMics(stream);
    if (!S.workletLoaded) {
      const url = URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' }));
      await ctx.audioWorklet.addModule(url); S.workletLoaded = true;
    }
    const src = ctx.createMediaStreamSource(stream);
    const node = new AudioWorkletNode(ctx, 'onset');
    node.port.onmessage = e => {
      const d = e.data;
      if (d.lvl != null) { $('meterBar').style.width = Math.min(100, d.lvl / .6 * 100) + '%'; S.wiz?.onLevel?.(d.lvl); return; }
      if (d.near != null) { diagAdd({ t: d.t, pk: d.near, near: true }); return; }
      const ratio = d.lo / (d.lo + d.hi + 1e-12);
      if (ratio < .1 && !S.wiz) { diagAdd({ t: d.hit, pk: d.pk, ratio, kind: 'tone', res: 'clic métronome ignoré' }); return; }
      if (S.wiz?.onHit) { S.wiz.onHit(ratio, d.pk); diagAdd({ t: d.hit, pk: d.pk, ratio, res: 'assistant' }); return; }
      const kind = ratio >= S.bal ? 'bass' : 'tone';
      $('lastKind').textContent = `Dernière frappe : ${kind === 'bass' ? instr().low.toUpperCase() : instr().high.toUpperCase()} (graves ${(ratio*100|0)} %)`;
      const res = onHit(d.hit, S.ignorePitch ? null : kind, true, d.pk);
      diagAdd({ t: d.hit, pk: d.pk, ratio, kind, res });
    };
    src.connect(node);          // pas connecté à la sortie : pas de retour son
    S.micStream = stream; S.micNode = node; S.micOn = true;
    if (!store.hideBanner) $('headphones').hidden = false;
    sendDetector();
    $('btnMic').classList.add('on'); $('btnMic').textContent = '🎤 Micro actif';
  } catch (err) {
    alert('Micro indisponible : ' + err.message + '\nOuvre l’appli via http://localhost (voir README) et autorise le micro.');
  }
}
function sendDetector() { if (S.micNode) S.micNode.port.postMessage({ th: S.th, cool: S.cool / 1000, split: instr().split }); }

// ---------- Jugement des frappes ----------
const WIN = .15;                         // fenêtre max de rattachement (s)
function onHit(rawTime, kind, fromMic, pk) {
  if (S.demo) return;
  if (!S.ctx) return;
  const t = rawTime - S.latency / 1000 - (fromMic ? 0 : 0);
  S.flashes.push({ kind: kind || 'any', at: performance.now() });
  if (S.calib) { calibHit(t); return 'calibration'; }
  if (!S.running) return 'hors exercice';
  let best = null, bd = 1e9;
  const isFoot = kind === 'kick' || kind === 'hhf';
  for (const n of S.notes) {
    if (n.grid || n.result) continue;
    if (!!n.foot !== isFoot || (isFoot && n.type !== kind)) continue;
    if (n.foot && S.feetMode !== 'score') continue;
    const d = Math.abs(t - n.time);
    if (d < bd) { bd = d; best = n; }
  }
  const win = Math.min(WIN, beatDur() / currentSubMin() * .5);
  if (!best || bd > win) { popup('—', '#8b95a3', 'frappe hors temps'); return 'hors temps'; }
  const err = (t - best.time) * 1000, a = Math.abs(err);
  let label, color, score;
  if (a <= 30) { label = 'PARFAIT'; color = '#3dff9a'; score = 100; }
  else if (a <= 55) { label = 'BIEN'; color = '#ffe14d'; score = 75; }
  else if (err < 0) { label = 'TROP TÔT'; color = a > 90 ? '#ff5c5c' : '#ff922b'; score = 30; }
  else { label = 'TROP TARD'; color = a > 90 ? '#ff5c5c' : '#ff922b'; score = 30; }
  let wrong = false;
  if (kind && best.type !== 'any' && kind !== best.type) { wrong = true; score = Math.round(score * .5); }
  best.result = { label, color, err, score, wrong, at: performance.now(), pk: pk || 0 };
  gameHit(best, score, color);
  S.errors.push(err); if (S.errors.length > 8) S.errors.shift();
  popup(label, color, `${err > 0 ? '+' : ''}${err.toFixed(0)} ms${wrong ? ' · mauvais son' : ''}`);
  return `${label} ${err > 0 ? '+' : ''}${err.toFixed(0)} ms${wrong ? ' · mauvais son' : ''}`;
  updateTrend();
}
function currentSubMin() {               // plus petit écart entre notes, en temps
  let m = 1;
  for (const p of S.ex.bars || [currentPattern()]) for (let i = 1; i < p.length; i++) m = Math.min(m, p[i].t - p[i-1].t);
  return 1 / m;
}
function popup() {}   // plus de texte de jugement pendant le jeu : la couleur de la note et le bilan suffisent
function updateTrend() {
  const e = S.errors; if (e.length < 4) { $('hudTrend').textContent = '—'; return; }
  const avg = e.reduce((a, b) => a + b, 0) / e.length, el = $('hudTrend');
  if (avg < -12) { el.textContent = `⏩ Tu presses (${avg.toFixed(0)} ms)`; el.style.color = '#ff922b'; }
  else if (avg > 12) { el.textContent = `⏪ Tu traînes (+${avg.toFixed(0)} ms)`; el.style.color = '#ff922b'; }
  else { el.textContent = `✔ Stable (${avg >= 0 ? '+' : ''}${avg.toFixed(0)})`; el.style.color = '#3ddc84'; }
}

// Bilan de mesure : appelé dans la boucle d'affichage
function checkMeasures(now) {
  if (S.songPlaying && now > S.songEnd) { stop(); return; }
  if (S.demo) { const m = S.measures.find(m => m.idx === 2); if (m && now > m.end + .3) stop(); return; }
  for (const m of S.measures) {
    if (m.done || m.countIn || now < m.end + WIN) continue;
    m.done = true;
    let sum = 0;
    for (const n of m.notes) { if (!n.result) { n.result = { label: 'RATÉ', color: '#ff4d6d', score: 0, miss: true }; gameMiss(); } sum += n.result.score; S.log.push({ pos: n.pos, hand: n.hand, type: n.type, v: n.v, bpm: m.bpm, muted: m.muted, ...n.result }); }
    const acc = m.notes.length ? sum / m.notes.length : 0;
    S.sessionScores.push(acc);
    if (S.ex.survival) survMeasure(acc);
    coachMeasure(m, acc);
    $('hudAcc').textContent = acc.toFixed(0) + ' %';
    $('hudAcc').style.color = acc >= 88 ? '#3ddc84' : acc >= 70 ? '#ffd43b' : '#ff922b';
    if (acc >= 88) { S.streak++; S.maxBpmOk = Math.max(S.maxBpmOk, m.bpm); } else S.streak = 0;
    if (S.loopTarget) loopStep(acc);
    if (!S.ex.survival) $('hudStreak').textContent = Math.min(S.streak, 8) + '/8';
    if (S.streak >= 8 && S.ex.id !== 'free' && !S.songPlaying && !S.ex.accel && !S.loopTarget && S.bpm < 90 && !$('dlgLevel').open) {
      S.streak = 0; if (false) toast(`🔥 8 mesures à ≥ 88 % ! <button class="small primary" onclick="setBpm(${nb}); toast('Tempo : ${nb} BPM à la prochaine mesure')">Passer à ${nb} BPM</button>`, 6000);
    }
  }
  const cur = S.measures.find(m => now >= m.start && now < m.end);
  if (cur) $('hudMeasure').textContent = cur.idx;
  // purge
  const cut = now - 4;
  S.notes = S.notes.filter(n => n.time > cut);
  S.measures = S.measures.filter(m => m.end > cut || !m.done);
}

// ---------- Transport ----------
function start() {
  const ctx = ensureCtx();
  if (ctx.state !== 'running') {                       // iPhone / Android : l'audio peut rester en pause → horloge figée, rien ne défile
    unlockAudio();
    if (!start.retry) { start.retry = true; ctx.resume().then(() => { start.retry = false; if (ctx.state === 'running') start(); else showSoundHelp(); }); setTimeout(() => { if (start.retry) { start.retry = false; showSoundHelp(); } }, 1500); }
    return;
  }
  if (S.songOn && S.song && !S.demo && +S.songNotes) { const se = songExercise(); if (se) { S.exPrev = S.ex; S.ex = se; } }
  if (S.ex.sight && !S.demo) { S.ex.bars = sightBars(S.ex.sight); if (S.view !== 'staff') { S.view = 'staff'; saveSettings(); } }
  if (S.ex.survival && !S.demo) { S.bpm = S.ex.bpm; SURV.lives = 3; SURV.bars = 0; const rec = store.surv?.[S.ex.id]; $('hudStreak').textContent = '❤️❤️❤️'; if (false) toast(`💀 Survie · ❤️❤️❤️${rec ? ` · record ${rec.bpm} BPM` : ''}`, 3000); }
  S.sig = S.ex.sig || S.sig; S.sub = S.ex.sub || S.sub; syncUI();
  Object.assign(S, { notes: [], measures: [], measureIdx: 0, errors: [], streak: 0, sessionScores: [], maxBpmOk: 0, popups: [], log: [], t0: Date.now(), clickQ: [], score: 0, combo: 0, maxCombo: 0, sessionXP: 0 });
  updateGameHud();
  S.nextMeasureTime = ctx.currentTime + .15;
  S.loopTarget = 0;
  if (typeof preview !== 'undefined' && preview) $('btnSongPreview').onclick();
  if (S.songOn && S.song && !S.demo) songStart(ctx);
  if (S.loop.on && !S.ex.accel && !S.demo && !S.songPlaying) {                             // mode boucle : on démarre plus lent que l'objectif
    S.loopTarget = S.bpm; S.loopClean = 0; S.loopDone = false;
    S.bpm = Math.max(50, S.bpm - S.loop.drop); syncUI();
  }
  S.running = true; S.bpmStart = S.bpm;
  S.timer = setInterval(scheduler, 25); scheduler();
  $(S.demo ? 'btnListen' : 'btnStart').textContent = '■ Arrêter';
  $('hudStreak').textContent = '0/8'; $('hudAcc').textContent = '—'; $('hudTrend').textContent = '—';
}
function stop() {
  S.running = false; clearInterval(S.timer);
  if (S.loopTarget) { S.bpm = S.loopTarget; S.loopTarget = 0; syncUI(); }
  if (S.songPlaying) songStop();
  else if (S.ex.accel && S.bpmStart) { S.reachedBpm = S.bpm; S.bpm = S.bpmStart; syncUI(); }   // revenir au tempo de départ
  if (S.master) { S.master.gain.setValueAtTime(0, S.ctx.currentTime); S.accBus.gain.setValueAtTime(0, S.ctx.currentTime); setTimeout(() => { S.master.gain.value = S.vol; S.accBus.gain.value = S.accVol; }, 150); }
  $('btnStart').textContent = '▶ JOUER';
  if (S.demo) { S.demo = false; $('btnListen').textContent = '👂 Écouter'; FX.judge = null; return; }
  const unlockedBefore = campUnlocked();
  recordSession();
  S.unlockMsg = goalCheck() + campUnlockMsg(unlockedBefore);
  S.unlockMsg += badgeCheck();
  if (S.log && S.log.length >= 4) addXP(Math.round(S.sessionScores.reduce((a, b) => a + b, 0) / 10));   // bonus de fin de séance
  saveStore();
  showSummary();
  if (S.exPrev) { S.ex = S.exPrev; S.exPrev = null; syncUI(); }
  renderExList();
}
const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function recordSession() {
  const min = (Date.now() - S.t0) / 60000;
  if (S.sessionScores.length >= 1 || min >= .5) {             // journal de toutes les séances (minutes du jour)
    const L = S.log || [];
    store.sessions = (store.sessions || []).concat([{
      d: localDay(), ex: S.ex.id, min: +min.toFixed(2),
      acc: L.length >= 4 ? Math.round(L.reduce((a, n) => a + n.score, 0) / L.length) : null,
      bpm: L.length ? Math.max(...L.map(n => n.bpm)) : S.bpm,
    }]).slice(-1000);
    saveStore();
  }
  if (S.sessionScores.length < 4 || S.ex.id === 'free') return;
  const avg = S.sessionScores.reduce((a, b) => a + b, 0) / S.sessionScores.length;
  const h = store.history = store.history || {};
  const r = h[S.ex.id] = h[S.ex.id] || { best: 0, maxBpm: 0, sessions: 0 };
  r.best = Math.max(r.best, Math.round(avg)); r.maxBpm = Math.max(r.maxBpm, S.maxBpmOk); r.sessions++;
  saveStore();
}

// ---------- Calibration de latence (8 frappes, rejet des valeurs aberrantes) ----------
const CAL_N = 8;
const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m-1] + s[m]) / 2; };
function startCalibration() {
  if (S.running) stop();
  if (S.calib || S.wiz) return;
  const ctx = ensureCtx();
  if (!S.micOn) $('calibMsg').textContent = 'Astuce : active le micro pour calibrer le vrai djembé (sinon touches F/J).';
  const bd = 1, t0 = ctx.currentTime + .3, clicks = [];
  for (let i = 0; i < 4 + CAL_N; i++) { const t = t0 + i * bd; click(t, i < 4 ? 1 : 2); if (i >= 4) clicks.push(t); }
  const saved = S.latency; S.latency = 0;
  S.calib = { clicks, offs: new Map(), saved };
  $('calibMsg').textContent = `4 clics d’écoute… puis TAPE sur les ${CAL_N} clics aigus suivants.`;
  setTimeout(finishCalibration, ((4 + CAL_N) * bd + .8) * 1000);
}
function calibHit(t) {
  const c = S.calib; let bi = -1, best = 1e9;
  c.clicks.forEach((ct, i) => { if (Math.abs(t - ct) < Math.abs(best)) { best = t - ct; bi = i; } });
  if (Math.abs(best) < .6 && !c.offs.has(bi)) {          // une seule frappe retenue par clic
    c.offs.set(bi, best * 1000);
    $('calibMsg').textContent = `Frappe ${c.offs.size}/${CAL_N} : ${best*1000 > 0 ? '+' : ''}${(best*1000).toFixed(0)} ms`;
  }
}
function finishCalibration() {
  const c = S.calib; S.calib = null;
  const all = [...c.offs.values()];
  if (all.length < 5) { S.latency = c.saved; $('calibMsg').textContent = `Calibration échouée (${all.length}/${CAL_N} frappes détectées). Ajuste le seuil et recommence.`; return; }
  const med = median(all), kept = all.filter(v => Math.abs(v - med) <= 25);
  const avg = kept.reduce((a, b) => a + b, 0) / kept.length;
  const spread = Math.sqrt(kept.reduce((a, b) => a + (b - avg) ** 2, 0) / kept.length);
  S.latency = Math.max(-500, Math.min(500, Math.round(avg)));
  $('calibMsg').textContent = `✔ Décalage : ${avg.toFixed(0)} ms (${kept.length} frappes gardées, ${all.length - kept.length} écartées, régularité ±${spread.toFixed(0)} ms)` +
    (spread > 15 ? ' — frappes irrégulières, recommence pour plus de précision.' : '');
  syncUI(); saveSettings();
}

// ---------- Assistant : seuil automatique ----------
function needMic(msgEl) {
  if (S.micOn) return true;
  $(msgEl).textContent = '⚠ Active d’abord le micro.'; return false;
}
function autoThreshold() {
  if (S.running) stop();
  if (S.wiz || S.calib || !needMic('autoThMsg')) return;
  const msg = $('autoThMsg'), noise = [], peaks = [];
  S.wiz = { onLevel: l => noise.push(l) };
  msg.textContent = '🤫 Silence total pendant 3 s…';
  setTimeout(() => {
    S.wiz = { onLevel: l => peaks.push(l) };
    msg.textContent = '🥁 Maintenant, 6 à 8 frappes NORMALES (toniques et basses), 5 s…';
    setTimeout(() => {
      S.wiz = null;
      const nMax = Math.max(...noise, .002);
      const top = peaks.sort((a, b) => b - a).slice(0, 6);
      const hit = top.length ? median(top) : 0;
      if (hit < nMax * 2) { msg.textContent = '✖ Frappes trop faibles par rapport au bruit. Rapproche le micro et recommence.'; return; }
      // entre le bruit (×2.5) et 35 % d'une frappe typique
      S.th = Math.max(.01, Math.min(.6, Math.max(nMax * 2.5, hit * .35)));
      S.th = Math.round(S.th * 100) / 100;
      msg.textContent = `✔ Bruit ${nMax.toFixed(3)} · frappe ${hit.toFixed(2)} → seuil ${S.th.toFixed(2)}`;
      syncUI(); sendDetector(); saveSettings();
    }, 5000);
  }, 3000);
}

// ---------- Assistant : apprentissage Basse / Tonique ----------
function learnPitch() {
  if (S.running) stop();
  if (S.wiz || S.calib || !needMic('learnMsg')) return;
  const msg = $('learnMsg'), bass = [], tone = [], N = 4;
  const step = () => {
    if (bass.length < N) msg.textContent = `🟣 Joue des sons graves (${instr().low}) : ${bass.length}/${N}`;
    else if (tone.length < N) msg.textContent = `🔵 Joue des sons aigus (${instr().high}) : ${tone.length}/${N}`;
  };
  const finish = () => {
    S.wiz = null;
    const mb = median(bass), mt = median(tone);
    if (mb - mt < .08) {
      msg.textContent = `✖ Sons trop proches (basse ${(mb*100|0)} % graves, tonique ${(mt*100|0)} %). Active « Ignorer la hauteur » ou change le micro de place.`;
      return;
    }
    S.bal = Math.round((mb + mt) / 2 * 100) / 100;
    S.bal = Math.max(.3, Math.min(.85, S.bal));
    msg.textContent = `✔ Basse ${(mb*100|0)} % graves · Tonique ${(mt*100|0)} % → équilibre ${S.bal.toFixed(2)}`;
    syncUI(); saveSettings();
  };
  S.wiz = { onHit: ratio => {
    if (bass.length < N) bass.push(ratio); else tone.push(ratio);
    S.flashes.push({ kind: tone.length ? 'tone' : 'bass', at: performance.now() });
    if (tone.length >= N) finish(); else step();
  } };
  step();
  setTimeout(() => { if (S.wiz && S.wiz.onHit) { S.wiz = null; msg.textContent = '✖ Temps écoulé (20 s). Vérifie le seuil et recommence.'; } }, 20000);
}
