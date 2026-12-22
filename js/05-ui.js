'use strict';
/* Djembé Coach — Piste, effets, interface, installation */
// ---------- Canvas ----------
const cv = $('track'), g = cv.getContext('2d');
function resize() { const r = cv.getBoundingClientRect(), d = devicePixelRatio || 1; cv.width = r.width * d; cv.height = r.height * d; g.setTransform(d, 0, 0, d, 0, 0); }
addEventListener('resize', resize); resize();

// ---------- Effets de jeu (particules, jugement, combo, secousse) ----------
const FX = { parts: [], judge: null, shake: 0, miss: 0, lanes: { tone: 0, bass: 0, any: 0 }, hitX: 0, burst: null };
function spawn(kind, color, n) {
  if (!S.fx) return;
  const y = FX.lanes[kind] || FX.lanes.any;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 160;
    FX.parts.push({ x: FX.hitX, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: 1, color, r: 2 + Math.random() * 3.5 });
  }
  if (FX.parts.length > 400) FX.parts.splice(0, FX.parts.length - 400);
}
let lastFrame = performance.now();

function draw() {
  requestAnimationFrame(draw);
  const W = cv.clientWidth, H = cv.clientHeight, pnow = performance.now(), dt = Math.min(.05, (pnow - lastFrame) / 1000);
  lastFrame = pnow;
  g.clearRect(0, 0, W, H);
  const now = S.ctx ? S.ctx.currentTime - (S.ctx.outputLatency || 0) : 0;
  if (S.running) checkMeasures(S.ctx.currentTime);
  const staff = S.view === 'staff';
  const hitX = staff ? Math.max(W * .18, 210) : Math.max(70, W * .16), pps = Math.max(160, W / 3.2);
  const x = t => hitX + (t - now) * pps;
  const sp = Math.min(22, H / 13), y0 = H * .5 - 2 * sp;
  const feet = !!S.ex.feet;
  let yTone = H * .3, yBass = H * .72, yAny = H * .51, yHhf = 0, yKick = 0;
  if (feet) { yTone = H * .16; yAny = H * .27; yBass = H * .38; yHhf = H * .64; yKick = H * .85; }
  if (staff) { yAny = y0 - sp * .5; yTone = y0 + sp * 1.5; yBass = y0 + sp * 3.5; yKick = yBass; yHhf = y0 + sp * 5; }
  FX.lanes = { tone: yTone, bass: yBass, any: yAny, kick: yKick, hhf: yHhf }; FX.hitX = hitX;
  const laneY = n => n.type === 'kick' ? yKick : n.type === 'hhf' ? yHhf : n.type === 'bass' ? yBass : n.type === 'tone' ? yTone : yAny;

  let pulse = 0;   // lueur à chaque temps
  if (S.running) for (const n of S.notes) if (n.grid && !n.muted && n.time <= now) pulse = Math.max(pulse, 1 - (now - n.time) / .18);
  pulse = Math.max(0, pulse);

  g.save();

  if (staff) drawStaff({ now, x, W, H, hitX, sp, y0, yTone, yBass, yAny });
  else {
    const LANES = [[yTone, '77,179,255'], [yBass, '224,92,255']].concat(feet ? [[yHhf, '53,224,208'], [yKick, '255,154,60']] : []);
    if (feet) { g.fillStyle = '#ffffff0d'; g.fillRect(0, (yBass + yHhf) / 2 - 1, W, 2); }
    for (const [y, c] of LANES) {
      const gr = g.createLinearGradient(0, y - 36, 0, y + 36);
      gr.addColorStop(0, `rgba(${c},0)`); gr.addColorStop(.5, `rgba(${c},${.1 + pulse * .08})`); gr.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = gr; g.fillRect(0, y - 36, W, 72);
      g.strokeStyle = `rgba(${c},.25)`; g.lineWidth = 1; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
    }
    g.font = '700 11px Oxanium,sans-serif'; g.textBaseline = 'middle';
    if (feet) {
      g.font = '700 10px Oxanium,sans-serif';
      g.fillStyle = '#4db3ff'; g.fillText('MAINS · ' + instr().high.toUpperCase(), 10, yTone - 26);
      g.fillStyle = '#35e0d0'; g.fillText(`PIED G · CHARLESTON (C / ←)${S.feetMode === 'score' ? '' : ' · guidé'}`, 10, yHhf - 26);
      g.fillStyle = '#ff9a3c'; g.fillText(`PIED D · GROSSE CAISSE (B / →)${S.feetMode === 'score' ? '' : ' · guidé'}`, 10, yKick - 26);
    } else {
      g.fillStyle = '#4db3ff'; g.fillText(instr().high.toUpperCase() + ' → CAISSE CLAIRE', 10, yTone - 46);
      g.fillStyle = '#e05cff'; g.fillText(instr().low.toUpperCase() + ' → GROSSE CAISSE', 10, yBass + 46);
    }
    for (const n of S.notes) if (n.grid && !n.muted) {
      const X = x(n.time); if (X < -20 || X > W + 20) continue;
      g.strokeStyle = n.strong ? '#f2b84b55' : '#ffffff12'; g.lineWidth = n.strong ? 2 : 1;
      g.beginPath(); g.moveTo(X, 8); g.lineTo(X, H - 8); g.stroke();
    }
    for (const [y, c] of [[yTone, '#4db3ff'], [yBass, '#e05cff']].concat(feet ? [[yHhf, '#35e0d0'], [yKick, '#ff9a3c']] : [])) {   // récepteurs
      g.strokeStyle = c; g.lineWidth = 3; g.shadowColor = c; g.shadowBlur = 6 + pulse * 8;
      g.beginPath(); g.arc(hitX, y, 26 + pulse * 2, 0, 7); g.stroke(); g.shadowBlur = 0;
    }
    S.flashes = S.flashes.filter(f => pnow - f.at < 220);
    for (const f of S.flashes) {
      const a = 1 - (pnow - f.at) / 220, y = laneY({ type: f.kind });
      g.fillStyle = `rgba(255,255,255,${.35 * a})`; g.beginPath(); g.arc(hitX, y, 30 + 30 * (1 - a), 0, 7); g.fill();
    }
    for (const n of S.notes) if (!n.grid) {
      const X = x(n.time); if (X < -40 || X > W + 40) continue;
      if (n.muted && !n.result) continue;
      const y = laneY(n);
      const r = n.type === 'bass' || n.type === 'kick' ? 22 : 18;
      const base = { bass: '#e05cff', tone: '#4db3ff', kick: '#ff9a3c', hhf: '#35e0d0' }[n.type] || '#eef0ff';
      if (n.foot && S.feetMode !== 'score' && X < hitX - 4) continue;   // pied guidé : disparaît après la ligne
      if (n.result) {                       // note jouée : éclate et s'efface ; ratée : reste en rouge pâle
        const age = Math.min(1, (pnow - (n.result.at || 0)) / 350);
        if (age >= 1 && !n.result.miss) continue;
        g.globalAlpha = n.result.miss ? .35 : 1 - age;
        g.fillStyle = n.result.color; g.beginPath(); g.arc(X, y, r * (1 + (n.result.miss ? 0 : age * .8)), 0, 7); g.fill(); g.globalAlpha = 1; continue;
      }
      const near = Math.max(0, 1 - Math.abs(X - hitX) / 120);
      if (n.grace) { g.fillStyle = base + 'aa'; g.beginPath(); g.arc(X - r - 9, y - 8, 8, 0, 7); g.fill(); g.fillStyle = '#05060d'; g.font = '800 9px Oxanium,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n.grace, X - r - 9, y - 7); }
      if (n.type === 'any') { g.strokeStyle = '#ffffff1a'; g.lineWidth = 1; g.beginPath(); g.moveTo(X, yTone); g.lineTo(X, yBass); g.stroke(); }
      const gr = g.createRadialGradient(X - r * .3, y - r * .3, 2, X, y, r + 3);
      gr.addColorStop(0, '#fff'); gr.addColorStop(.35, base); gr.addColorStop(1, base + '88');
      g.shadowColor = base; g.shadowBlur = 8 + near * 22;
      g.fillStyle = gr; g.beginPath(); g.arc(X, y, r + near * 3, 0, 7); g.fill(); g.shadowBlur = 0;
      g.fillStyle = '#05060d'; g.font = `800 ${n.hand.length > 1 ? 11 : 14}px Oxanium,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(n.foot ? n.hand : n.hand.length > 1 ? 'DG' : n.hand, X, y + 1);
      if (!n.foot && n.v >= .95) { g.fillStyle = '#ffdf8e'; g.font = '800 16px Oxanium,sans-serif'; g.fillText('›', X, y - r - 10); }
      g.textAlign = 'left';
    }
  }
  const lg = g.createLinearGradient(hitX - 6, 0, hitX + 6, 0);   // ligne de frappe
  lg.addColorStop(0, 'rgba(242,184,75,0)'); lg.addColorStop(.5, `rgba(255,223,142,${.7 + pulse * .3})`); lg.addColorStop(1, 'rgba(242,184,75,0)');
  g.fillStyle = lg; g.fillRect(hitX - 6, 0, 12, H);

  for (const m of S.measures) if (m.muted) {
    const a = Math.max(0, x(m.start)), b = Math.min(W, x(m.end));
    if (b <= 0 || a >= W) continue;
    g.fillStyle = 'rgba(242,184,75,.07)'; g.fillRect(a, 0, b - a, H);
    g.fillStyle = '#f2b84b'; g.font = '700 14px Oxanium,sans-serif'; g.textAlign = 'center';
    g.fillText('🔇 SILENCE — GARDE LE TEMPO', (a + b) / 2, 20); g.textAlign = 'left';
  }
  FX.parts = FX.parts.filter(p => (p.life -= dt * 2.5) > 0);
  for (const p of FX.parts) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.vx *= .98;
    g.globalAlpha = p.life; g.fillStyle = p.color; g.beginPath(); g.arc(p.x, p.y, p.r * p.life + .5, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
  g.restore();

  if (FX.miss > .02) {   // vignette rouge sur note ratée
    g.strokeStyle = `rgba(255,77,109,${FX.miss * .6})`; g.lineWidth = 3; g.strokeRect(1.5, 1.5, W - 3, H - 3); FX.miss *= .88;
  }
  g.textBaseline = 'middle';
  if (false && S.running && S.combo >= 5) {   // compteur de combo retiré de la piste (reste dans le tableau du haut)
    const hot = S.combo >= 25;
    g.textAlign = 'right'; g.font = `800 ${W < 500 ? 20 : 26}px Oxanium,sans-serif`;
    g.shadowColor = hot ? '#ff6bd5' : '#35e0d0'; g.shadowBlur = 14 + pulse * 10;
    g.fillStyle = hot ? '#ff9be6' : '#7ff5ea'; g.fillText(`${S.combo} COMBO`, W - 12, 24);
    g.font = '700 12px Oxanium,sans-serif'; g.fillStyle = '#ffdf8e'; g.fillText(`MULTIPLICATEUR ×${comboMult()}`, W - 12, 46);
    g.shadowBlur = 0; g.textAlign = 'left';
  }
  if (FX.burst && pnow - FX.burst.at < 1100) {
    const a = (pnow - FX.burst.at) / 1100, s = 1;
    g.save(); g.globalAlpha = 1 - a; g.translate(W - 12, H - 18); g.scale(s, s); g.textAlign = 'right';
    g.font = `800 ${W < 500 ? 16 : 20}px Oxanium,sans-serif`; g.shadowColor = '#ff6bd5'; g.shadowBlur = 30; g.fillStyle = '#ffdf8e';
    g.fillText(FX.burst.text, 0, 0); g.restore(); g.textAlign = 'left';
  }
  if (FX.judge && pnow - FX.judge.at < 700) {
    const a = (pnow - FX.judge.at) / 700, s = 1 + .15 * Math.max(0, 1 - a * 7);
    const px = hitX + 34;
    g.save(); g.globalAlpha = a < .6 ? 1 : 1 - (a - .6) / .4; g.translate(px, 26); g.scale(s, s); g.textAlign = 'center';
    g.font = `800 ${W < 500 ? 20 : 24}px Oxanium,sans-serif`; g.shadowColor = FX.judge.color; g.shadowBlur = 10; g.fillStyle = FX.judge.color;
    g.textAlign = 'left'; g.fillText(FX.judge.label, 0, 0); const lw = g.measureText(FX.judge.label).width; g.shadowBlur = 0;
    g.font = '700 13px Oxanium,sans-serif'; g.fillStyle = '#eef0ff'; g.fillText(FX.judge.detail, lw + 8, 1); g.restore(); g.textAlign = 'left';
  }
  if (S.running && S.loopTarget) {
    g.fillStyle = S.loopDone ? '#3dff9a' : '#f2b84b'; g.font = '700 13px Oxanium,sans-serif'; g.textAlign = 'right';
    g.fillText(S.loopDone ? `🎯 OBJECTIF ${S.loopTarget} BPM ATTEINT` : `🔁 BOUCLE ${S.bpm} → ${S.loopTarget} BPM · ${S.loopClean}/2`, W - 12, H - 14); g.textAlign = 'left';
  }
  const m0 = S.measures.find(m => m.countIn && now < m.end);
  if (S.running && m0) {
    const beat = Math.floor((now - m0.start) / beatDur()) + 1, ph = ((now - m0.start) / beatDur()) % 1;
    if (beat >= 1) {
      g.save(); g.translate(W / 2, H / 2); g.scale(1.4 - ph * .4, 1.4 - ph * .4); g.globalAlpha = 1 - ph * .6;
      g.textAlign = 'center'; g.font = '800 72px Oxanium,sans-serif'; g.shadowColor = '#f2b84b'; g.shadowBlur = 30; g.fillStyle = '#ffdf8e';
      g.fillText(beat, 0, 0); g.restore();
    }
  }
  if (!S.running && !S.calib) {
    g.textAlign = 'center'; g.font = '700 18px Oxanium,sans-serif'; g.fillStyle = '#ffdf8e';
    g.fillText('▶ APPUIE SUR JOUER', W / 2, H / 2 - 8);
    g.font = '500 13px Inter,sans-serif'; g.fillStyle = '#8e93c0'; g.fillText('Puis tape sur la piste, les pads ou F / J', W / 2, H / 2 + 16); g.fillText('Pas besoin de micro ni de casque pour commencer', W / 2, H / 2 + 34); g.textAlign = 'left';
  }
}

// ---------- UI ----------
function renderExList() {
  $('exList').innerHTML = '';
  let grp = null;
  const nb = document.createElement('button'); nb.className = 'wide'; nb.textContent = '✚ Créer mon rythme';
  nb.onclick = () => openEditor(null);
  EXERCISES.forEach(ex => {
    const gname = ex.group || 'Djembé → Batterie';
    if (gname !== grp) { grp = gname; const h = document.createElement('div'); h.className = 'exgroup'; h.textContent = gname; $('exList').appendChild(h); }
    const b = document.createElement('button');
    const best = store.history?.[ex.id]?.best || 0, st = best >= 95 ? 3 : best >= 85 ? 2 : best >= 70 ? 1 : 0;
    b.innerHTML = `${ex.id !== 'free' ? `<span class="stars" title="Meilleur score ${best} %"><b>${'★'.repeat(st)}</b>${'★'.repeat(3 - st)}</span>` : ''}${esc(ex.name)}<small>${esc(ex.desc)}</small>`;
    if (ex.custom) {                                        // rythme perso : bouton modifier
      const e = document.createElement('span'); e.className = 'exedit'; e.textContent = '✎'; e.title = 'Modifier';
      e.onclick = ev => { ev.stopPropagation(); openEditor(ex.custom); }; b.prepend(e);
    }
    if (ex === S.ex) b.classList.add('sel');
    b.onclick = () => { const was = S.running; if (was) stop(); S.ex = ex; autoDunun(ex); if (ex.sig) { S.sig = ex.sig; S.sub = ex.sub; } syncUI(); renderExList(); if (was) start(); };
    $('exList').appendChild(b);
  });
  $('exList').appendChild(nb);
}
// Tempo adaptatif : +2 BPM après 2 mesures réussies (≥ 88 %), −2 BPM après une mesure ratée (< 70 %)
function loopStep(acc) {
  if (acc >= 88) {
    if (++S.loopClean >= 2) {
      S.loopClean = 0;
      if (S.bpm < S.loopTarget) { S.bpm = Math.min(S.loopTarget, S.bpm + 2); popup('+2 BPM', '#3ddc84', `${S.bpm} BPM`); }
      else if (!S.loopDone) { S.loopDone = true; popup('🎯 OBJECTIF', '#3ddc84', `${S.loopTarget} BPM maîtrisé`); }
    }
  } else if (acc < 70) {
    S.loopClean = 0;
    if (S.bpm > 50) { S.bpm = Math.max(50, S.bpm - 2); S.loopDone = false; popup('−2 BPM', '#ff922b', `${S.bpm} BPM`); }
  }
  syncUI();
}
function syncLoopUI() {
  $('loopOn').checked = S.loop.on; $('loopDrop').value = S.loop.drop;
  const n = S.ex.bars ? S.ex.bars.length : 1;
  $('loopBarRow').hidden = n < 2;
  $('loopBar').innerHTML = '<option value="0">Toutes</option>' + Array.from({ length: n }, (_, i) => `<option value="${i + 1}">Mesure ${i + 1}</option>`).join('');
  if (S.loop.bar > n) S.loop.bar = 0;
  $('loopBar').value = S.loop.bar;
  $('loopOpts').classList.toggle('dim', !S.loop.on);
}
function syncUI() {
  syncLoopUI();
  $('bpm').value = S.bpm; $('bpmVal').textContent = Math.round(S.bpm * 10) / 10;
  $('mute').value = S.mute; $('accomp').value = S.accomp; $('accVol').value = S.accVol; $('clickSound').value = S.clickSound; $('voice').checked = S.voice; $('vTrack').classList.toggle('sel', S.view !== 'staff'); $('vStaff').classList.toggle('sel', S.view === 'staff'); $('sig').value = S.sig; $('subdiv').value = S.sub; $('accent').checked = S.accent;
  $('th').value = S.th; $('thVal').textContent = (+S.th).toFixed(2);
  $('meterTh').style.left = Math.min(100, S.th / .6 * 100) + '%';
  $('cool').value = S.cool; $('coolVal').textContent = S.cool;
  $('lat').value = S.latency; $('latVal').textContent = (S.latency > 0 ? '+' : '') + S.latency;
  $('ignorePitch').checked = S.ignorePitch; $('bal').value = S.bal; $('balVal').textContent = (+S.bal).toFixed(2);
  $('vol').value = S.vol; $('hudEx').textContent = S.ex.name; $('fxOn').checked = S.fx;
  const locked = S.ex.id !== 'free'; $('sig').disabled = locked;
}
function setBpm(v) { S.bpm = Math.max(50, Math.min(120, v)); syncUI(); } // pris en compte à la mesure suivante

$('btnStart').onclick = () => S.running ? stop() : start();
$('btnMic').onclick = toggleMic;
$('bpm').oninput = e => setBpm(+e.target.value);
$('bpmMinus').onclick = () => setBpm(S.bpm - 5);
$('bpmPlus').onclick = () => setBpm(S.bpm + 5);
$('sig').onchange = e => { S.sig = e.target.value; };
$('subdiv').onchange = e => { S.sub = +e.target.value; };
const setView = v => { S.view = v; syncUI(); saveSettings(); };
$('vTrack').onclick = () => setView('track');
$('vStaff').onclick = () => setView('staff');
$('clickSound').onchange = e => { S.clickSound = e.target.value; saveSettings(); const c = ensureCtx(); click(c.currentTime + .05, 2); click(c.currentTime + .45, 1); };
$('voice').onchange = e => { S.voice = e.target.checked; saveSettings(); if (S.voice) speakCount(1); };
$('loopOn').onchange = e => { S.loop.on = e.target.checked; syncUI(); saveSettings(); };
$('loopDrop').onchange = e => { S.loop.drop = +e.target.value; saveSettings(); };
$('loopBar').onchange = e => { S.loop.bar = +e.target.value; saveSettings(); };
$('accomp').onchange = e => { S.accomp = e.target.value; saveSettings(); };
$('accVol').oninput = e => { S.accVol = +e.target.value; if (S.accBus) S.accBus.gain.value = S.accVol; saveSettings(); };
$('mute').onchange = e => { S.mute = e.target.value; saveSettings(); };
$('accent').onchange = e => { S.accent = e.target.checked; saveSettings(); };
$('vol').oninput = e => { S.vol = +e.target.value; if (S.master) S.master.gain.value = S.vol; saveSettings(); };
$('th').oninput = e => { S.th = +e.target.value; syncUI(); sendDetector(); saveSettings(); };
$('cool').oninput = e => { S.cool = +e.target.value; syncUI(); sendDetector(); saveSettings(); };
$('lat').oninput = e => { S.latency = +e.target.value; syncUI(); saveSettings(); };
$('ignorePitch').onchange = e => { S.ignorePitch = e.target.checked; saveSettings(); };
$('bal').oninput = e => { S.bal = +e.target.value; syncUI(); saveSettings(); };
$('btnCalib').onclick = startCalibration;
$('sumClose').onclick = () => $('dlgSum').close();
$('sumAgain').onclick = () => { $('dlgSum').close(); start(); };
$('btnAutoTh').onclick = autoThreshold;
$('btnLearn').onclick = learnPitch;
$('lvlYes').onclick = () => { setBpm(Math.min(90, S.bpm + 5)); $('dlgLevel').close(); };
$('lvlNo').onclick = () => $('dlgLevel').close();
$('btnFull').onclick = () => {
  const el = document.documentElement;
  if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  else (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el);
};
document.addEventListener('fullscreenchange', () => setTimeout(resize, 50));

// Tableau de bord
// Courbes de progrès : une valeur par jour (précision moyenne, BPM max)
function lineChart(el, pts, { unit, color, min, max }) {
  const W = el.clientWidth || 560, H = 150, P = { l: 34, r: 10, t: 10, b: 22 };
  if (pts.length < 2) { el.innerHTML = `<p class="hint">Joue au moins 2 jours pour voir la courbe.</p>`; return; }
  const lo = min ?? Math.min(...pts.map(p => p.v)) - 5, hi = max ?? Math.max(...pts.map(p => p.v)) + 5;
  const X = i => P.l + i / (pts.length - 1) * (W - P.l - P.r), Y = v => P.t + (1 - (v - lo) / (hi - lo)) * (H - P.t - P.b);
  const ticks = [lo, (lo + hi) / 2, hi].map(v => Math.round(v));
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(p.v).toFixed(1)}`).join('');
  const short = d => d.slice(8) + '/' + d.slice(5, 7);
  el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    ${ticks.map(t => `<line x1="${P.l}" x2="${W - P.r}" y1="${Y(t)}" y2="${Y(t)}" stroke="#ffffff14"/><text x="${P.l - 6}" y="${Y(t) + 4}" text-anchor="end" fill="#8b95a3" font-size="11">${t}</text>`).join('')}
    <path d="${path}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>
    ${pts.map((p, i) => `<g><circle cx="${X(i)}" cy="${Y(p.v)}" r="4" fill="${color}" stroke="#171b22" stroke-width="2"/><circle cx="${X(i)}" cy="${Y(p.v)}" r="12" fill="transparent"><title>${short(p.d)} : ${p.v} ${unit}</title></circle></g>`).join('')}
    <text x="${P.l}" y="${H - 5}" fill="#8b95a3" font-size="11">${short(pts[0].d)}</text>
    <text x="${W - P.r}" y="${H - 5}" fill="#8b95a3" font-size="11" text-anchor="end">${short(pts[pts.length - 1].d)}</text>
    <text x="${X(pts.length - 1)}" y="${Y(pts[pts.length - 1].v) - 9}" fill="#e7ebf0" font-size="12" font-weight="700" text-anchor="end">${pts[pts.length - 1].v} ${unit}</text>
  </svg>`;
}
function renderProgress() {
  const all = store.sessions || [], f = $('dashEx').value;
  const goal = store.goal || 10, today = localDay();
  const todayMin = all.filter(s => s.d === today).reduce((a, s) => a + s.min, 0);
  const days = new Set(all.map(s => s.d));
  let streak = 0; const d = new Date(); if (!days.has(today)) d.setDate(d.getDate() - 1);
  while (days.has(localDay(d))) { streak++; d.setDate(d.getDate() - 1); }
  $('goalBar').style.width = Math.min(100, todayMin / goal * 100) + '%';
  $('goalTxt').textContent = `${Math.round(todayMin)} / ${goal} min aujourd’hui${todayMin >= goal ? ' ✔' : ''}`;
  $('kStreak').textContent = streak + (streak > 1 ? ' jours' : ' jour');
  $('kDays').textContent = days.size;
  $('kTotal').textContent = Math.round(all.reduce((a, s) => a + s.min, 0)) + ' min';
  const sel = all.filter(s => (f === 'all' ? s.ex !== 'free' : s.ex === f));
  const byDay = [...new Set(sel.map(s => s.d))].sort().slice(-30);
  const accPts = byDay.map(dd => { const g = sel.filter(s => s.d === dd && s.acc != null); return g.length ? { d: dd, v: Math.round(g.reduce((a, s) => a + s.acc, 0) / g.length) } : null; }).filter(Boolean);
  const bpmPts = byDay.map(dd => ({ d: dd, v: Math.max(...sel.filter(s => s.d === dd).map(s => s.bpm)) }));
  lineChart($('chartAcc'), accPts, { unit: '%', color: '#3ddc84', min: 0, max: 100 });
  lineChart($('chartBpm'), bpmPts, { unit: 'BPM', color: '#ffb347' });
}

$('btnDash').onclick = () => {
  const h = store.history || {};
  const keep = $('dashEx').value;
  $('dashEx').innerHTML = '<option value="all">Tous les exercices</option>' + EXERCISES.filter(e => e.id !== 'free').map(e => `<option value="${e.id}">${esc(e.name)}</option>`).join('');
  if (keep) $('dashEx').value = keep;
  $('goalIn').value = store.goal || 10;
  $('dashBody').innerHTML = EXERCISES.filter(e => e.id !== 'free').map(e => {
    const r = h[e.id];
    return `<tr><td>${e.name}</td><td>${r ? r.best + ' %' : '—'}</td><td>${r && r.maxBpm ? r.maxBpm : '—'}</td><td>${r ? r.sessions : 0}</td></tr>`;
  }).join('');
  $('dlgDash').showModal();
  renderProgress();
};
$('dashEx').onchange = renderProgress;

// Export / import de l'historique (fichier JSON). Les réglages (latence, seuil) restent propres à chaque appareil.
$('dashExport').onclick = () => {
  const data = { app: 'djembe-coach', version: 1, exported: new Date().toISOString(),
    history: store.history || {}, sessions: store.sessions || [], goal: store.goal || 10, custom: store.custom || [] };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
  a.download = `djembe-coach-${localDay()}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  $('ioMsg').textContent = `✔ Exporté : ${data.sessions.length} séances.`;
};
$('dashImport').onclick = () => $('importFile').click();
$('importFile').onchange = async e => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (d.app !== 'djembe-coach' || !Array.isArray(d.sessions) || typeof d.history !== 'object') throw new Error('fichier non reconnu');
    mergeHistory(d);
  } catch (err) { $('ioMsg').textContent = '✖ Import impossible : ' + err.message; }
};
function mergeHistory(d) {
  // Fusion sans perte : records = maximum, séances = union sans doublons
  const h = store.history = store.history || {};
  for (const [id, r] of Object.entries(d.history)) {
    if (!r || typeof r !== 'object') continue;
    const cur = h[id] || { best: 0, maxBpm: 0, sessions: 0 };
    h[id] = { best: Math.max(cur.best, +r.best || 0), maxBpm: Math.max(cur.maxBpm, +r.maxBpm || 0), sessions: Math.max(cur.sessions, +r.sessions || 0) };
  }
  const key = s => [s.d, s.ex, s.min, s.acc, s.bpm].join('|');
  const seen = new Set((store.sessions || []).map(key));
  const valid = d.sessions.filter(s => s && /^\d{4}-\d\d-\d\d$/.test(s.d) && typeof s.ex === 'string' && isFinite(s.min));
  const added = valid.filter(s => !seen.has(key(s))).map(s => ({ d: s.d, ex: s.ex, min: +s.min, acc: s.acc == null ? null : +s.acc, bpm: +s.bpm || 0 }));
  store.sessions = (store.sessions || []).concat(added).sort((a, b) => a.d.localeCompare(b.d)).slice(-1000);
  if (!store.goal && d.goal) store.goal = d.goal;
  let nc = 0;                                                  // rythmes perso : ajoutés s'ils n'existent pas déjà
  if (Array.isArray(d.custom)) for (const c of d.custom) {
    if (!c || typeof c.id !== 'string' || !['4/4', '6/8'].includes(c.sig) || !Array.isArray(c.cells)) continue;
    store.custom = store.custom || [];
    if (!store.custom.some(x => x.id === c.id)) { store.custom.push(c); nc++; }
  }
  if (nc) { loadCustom(); renderExList(); }
  saveStore();
  $('ioMsg').textContent = `✔ Importé : ${added.length} séance(s) ajoutée(s), ${valid.length - added.length} déjà présente(s)${nc ? `, ${nc} rythme(s) perso` : ''}.`;
  $('btnDash').onclick();
}
$('goalIn').onchange = e => { store.goal = Math.max(1, Math.min(120, +e.target.value || 10)); saveStore(); renderProgress(); };
$('dashClose').onclick = () => $('dlgDash').close();
$('dashReset').onclick = () => { if (confirm('Effacer tout l’historique ?')) { store.history = {}; store.sessions = []; saveStore(); $('btnDash').onclick(); } };

// Pads tactiles & clavier (entraînement sans micro, ou test)
const tap = kind => { ensureCtx(); if (!S.micOn) INSTR[kind === 'bass' && !instr().single ? 'djBass' : 'djTone'](S.ctx, S.ctx.currentTime, human(.85)); onHit(S.ctx.currentTime, S.ignorePitch ? null : kind, false); };
const padDown = kind => e => { e.preventDefault(); tap(kind); };
$('padTone').addEventListener('pointerdown', padDown('tone'));
$('padBass').addEventListener('pointerdown', padDown('bass'));
addEventListener('keydown', e => {
  if (e.repeat || e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  const k = e.key.toLowerCase();
  if (k === 'f') tap('bass'); else if (k === 'j') tap('tone');
  else if (k === 'c' || k === 'arrowleft' || k === 'pageup') { e.preventDefault(); footTap('hhf'); }
  else if (k === 'b' || k === 'arrowright' || k === 'pagedown') { e.preventDefault(); footTap('kick'); }
  else if (k === ' ') { e.preventDefault(); S.running ? stop() : start(); }
});

renderExList(); syncUI();
addEventListener('DOMContentLoaded', () => requestAnimationFrame(draw));   // la piste démarre quand tous les fichiers sont chargés

// ---------- Appli installable (PWA) ----------
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
let installEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; $('btnInstall').hidden = false; });
addEventListener('appinstalled', () => { $('btnInstall').hidden = true; installEvt = null; });
const ua = navigator.userAgent, isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isSafariMac = !isIOS && /Safari/.test(ua) && !/Chrome|Chromium|Edg|Firefox/.test(ua);
if (!standalone) $('btnInstall').hidden = false;   // toujours proposé : invite automatique si possible, sinon explications   // pas d'invite automatique : on explique
$('btnInstall').onclick = async () => {
  if (installEvt) { installEvt.prompt(); await installEvt.userChoice; installEvt = null; $('btnInstall').hidden = true; return; }
  const isAndroid = /Android/.test(ua);
  $('installBody').innerHTML = isAndroid
    ? `<p>Sur Android, dans <b>Chrome</b> :</p><ol><li>Touche le menu <b>⋮</b> en haut à droite.</li><li>Choisis <b>Installer l'application</b> (ou <b>Ajouter à l'écran d'accueil</b>).</li><li>Confirme : l'icône apparaît avec tes applis.</li></ol><p class="hint">Samsung Internet : menu ☰ → Ajouter la page à → Écran d'accueil. Firefox : menu ⋮ → Installer.</p>`
    : isIOS
    ? `<p>Sur iPhone / iPad, dans <b>Safari</b> :</p><ol><li>Touche le bouton <b>Partager</b> (carré avec une flèche).</li><li>Choisis <b>Sur l'écran d'accueil</b>.</li><li>Touche <b>Ajouter</b>.</li></ol><p class="hint">Il faut ouvrir la page dans <b>Safari</b> (ou Chrome sur iOS 16.4 et plus, menu Partager). Depuis l'aperçu d'une autre appli (Messenger, Instagram…), ouvre d'abord le lien dans Safari.</p>`
    : `<p>Sur Mac, dans <b>Safari</b> :</p><ol><li>Menu <b>Fichier</b> → <b>Ajouter au Dock…</b></li><li>Clique sur <b>Ajouter</b>.</li></ol><p class="hint">Avec Chrome ou Edge, le bouton Installer ouvre directement l'installation.</p>`;
  $('dlgInstall').showModal();
};
$('installClose').onclick = () => $('dlgInstall').close();
