'use strict';
/* Djembé Coach — Jouer sur un morceau */
// ---------- Jouer sur un morceau : fichier local, tempo (tap / détection), ralenti sans changer la hauteur ----------
S.song = null; S.songBufs = {}; S.songName = ''; S.songBpm = 0; S.songFirst = 0; S.songOn = false; S.songPlaying = false;
const songMsg = t => { $('songMsg').innerHTML = t; };
function songBus() {
  const ctx = ensureCtx();
  if (!S.songBus) { S.songBus = ctx.createGain(); S.songBus.connect(S.out); }
  S.songBus.gain.value = S.songVol; return S.songBus;
}
function songSave() {
  if (!S.songName) return;
  store.songs = store.songs || {}; store.songs[S.songName] = { bpm: S.songBpm, first: S.songFirst }; saveStore();
}
function songReady() { return S.song && S.songBufs[S.songSpeed]; }

// Lecture synchronisée : la 1re mesure notée tombe pile sur le 1er temps du morceau
function songStart(ctx) {
  const buf = S.songBufs[S.songSpeed];
  if (!S.songBpm) { songMsg('⚠️ Indique le tempo du morceau (ou « Détecter »).'); return; }
  if (!buf) { songMsg('⏳ Préparation de la vitesse en cours… réessaie dans un instant.'); return; }
  S.songPrevBpm = S.bpm; S.bpm = S.songBpm * S.songSpeed; syncUI();
  const md = beatsPerMeasure() * 60 / S.bpm, F = S.songFirst / S.songSpeed;
  const Tc = ctx.currentTime + .3; S.nextMeasureTime = Tc;            // mesure de décompte
  const T1 = Tc + md;                                                  // 1re mesure notée = 1er temps du morceau
  let when, off;
  if (F >= md) { when = Tc; off = F - md; } else { when = T1 - F; off = 0; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.connect(songBus()); src.start(when, off);
  S.songSrc = src; S.songEnd = when + buf.duration - off; S.songPlaying = true;
}
function songStop() {
  try { S.songSrc && S.songSrc.stop(); } catch {}
  S.songSrc = null; S.songPlaying = false;
  if (S.songPrevBpm) { S.bpm = S.songPrevBpm; S.songPrevBpm = 0; syncUI(); }
}

// Chargement du fichier (reste sur l'appareil)
$('songFile').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  songMsg('⏳ Chargement…');
  try {
    const ctx = ensureCtx();
    const buf = await ctx.decodeAudioData(await f.arrayBuffer());
    S.song = buf; S.songBufs = { 1: buf }; S.songName = f.name; S.songDef = null;
    const saved = store.songs?.[f.name];
    songMsg(`🎵 <b>${esc(f.name)}</b> · ${Math.floor(buf.duration / 60)} min ${String(Math.round(buf.duration % 60)).padStart(2, '0')}`);
    if (saved) { S.songBpm = saved.bpm; S.songFirst = saved.first; syncSongUI(); songMsg($('songMsg').innerHTML + ' · réglages retrouvés'); }
    else await songDetect();
    S.songOn = true; $('songOn').checked = true;
    if (S.songSpeed !== 1) prepareSpeed(S.songSpeed);
    songMsg($('songMsg').innerHTML + '<br>🥁 Notes générées automatiquement depuis la batterie du morceau : fiables quand la batterie ressort bien, <b>approximatives</b> sur un mix chargé (basse, synthés). En cas de doute : niveau « simple » ou « Exercice choisi ».');
  } catch (err) { songMsg('❌ Fichier illisible : ' + esc(err.message || err)); }
};
function syncSongUI() {
  $('songBpm').value = S.songBpm ? S.songBpm.toFixed(1) : ''; $('songFirst').value = S.songFirst.toFixed(2);
  $('songSpeed').value = String(S.songSpeed); $('songClick').checked = S.songClick; $('songVol').value = S.songVol; $('songOn').checked = S.songOn;
}

// Détection automatique : enveloppe d'attaques puis recherche fine tempo + phase (peigne)
function onsetEnvelope(buf, maxSec = 90) {
  const sr = buf.sampleRate, n = Math.min(buf.length, sr * maxSec), ds = 4, hop = 128;
  const chs = [...Array(buf.numberOfChannels)].map((_, i) => buf.getChannelData(i));
  const mono = new Float32Array(Math.floor(n / ds));
  for (let i = 0; i < mono.length; i++) { let v = 0; for (const c of chs) v += c[i * ds]; mono[i] = v / chs.length; }
  const fps = sr / ds / hop, env = new Float32Array(Math.floor(mono.length / hop));
  let prev = 0;
  for (let k = 0; k < env.length; k++) {
    let e = 0; for (let i = k * hop; i < (k + 1) * hop; i++) e += mono[i] * mono[i];
    const l = Math.log(1e-6 + e); env[k] = Math.max(0, l - prev); prev = l;
  }
  return { env, fps };
}
function combScore(env, fps, bpm, phase) {
  const L = 60 * fps / bpm; let sc = 0;
  for (let p = phase; p < env.length - 1; p += L) { const i = Math.floor(p), f = p - i; sc += env[i] * (1 - f) + env[i + 1] * f; }
  return sc;
}
function detectTempo(buf) {
  const { env, fps } = onsetEnvelope(buf);
  let best = { sc: -1 };
  for (let bpm = 60; bpm <= 180; bpm += 1) {                 // recherche grossière (préférence douce autour de 110 BPM)
    const L = 60 * fps / bpm, w = Math.exp(-((Math.log2(bpm / 110)) ** 2) / .5);
    for (let ph = 0; ph < L; ph += 1) { const sc = combScore(env, fps, bpm, ph) / (env.length / L) * w; if (sc > best.sc) best = { sc, bpm, ph }; }
  }
  let fine = best;
  for (let bpm = best.bpm - 1.5; bpm <= best.bpm + 1.5; bpm += .05) {   // recherche fine
    const L = 60 * fps / bpm;
    for (let ph = 0; ph < L; ph += .25) { const sc = combScore(env, fps, bpm, ph); if (sc > (fine.raw || -1)) fine = { raw: sc, bpm, ph }; }
  }
  // 1er temps = premier point de la grille où il y a vraiment une attaque (la grille peut commencer dans le silence)
  const L = 60 * fps / fine.bpm, at = p => { let m = 0; for (let i = Math.max(0, Math.floor(p) - 2); i <= Math.min(env.length - 1, Math.floor(p) + 2); i++) m = Math.max(m, env[i]); return m; };
  const vals = []; for (let p = fine.ph; p < env.length - 2; p += L) vals.push(at(p));
  const med = [...vals].sort((a, b) => a - b)[vals.length >> 1] || 0;
  let ph = fine.ph; while (ph + L < env.length && at(ph) < med * .5) ph += L;
  return { bpm: Math.round(fine.bpm * 10) / 10, first: ph / fps };
}
async function songDetect() {
  if (!S.song) { songMsg('Charge d’abord un morceau.'); return; }
  const base = $('songMsg').innerHTML.split('<br>')[0];
  songMsg(base + '<br>🔎 Analyse du tempo…'); await new Promise(r => setTimeout(r, 30));
  const r = detectTempo(S.song);
  S.songBpm = r.bpm; S.songFirst = r.first; syncSongUI(); songSave();
  songMsg(base + `<br>🔎 Tempo estimé <b>${r.bpm} BPM</b>, 1er temps à ${r.first.toFixed(2)} s. Vérifie avec « Écouter » : si c’est le double ou la moitié, corrige le chiffre ; si le « 1 » tombe à côté, tape les temps.`);
}
$('btnSongDetect').onclick = songDetect;

// Écoute + tap tempo : tape sur chaque temps en commençant sur un « 1 »
let preview = null;
$('btnSongPreview').onclick = () => {
  if (preview) { try { preview.src.stop(); } catch {} preview = null; $('btnSongPreview').textContent = '▶ Écouter'; $('btnSongTap').disabled = true; return; }
  if (!S.song) { songMsg('Charge d’abord un morceau.'); return; }
  if (S.running) stop();
  const ctx = ensureCtx(), src = ctx.createBufferSource(); src.buffer = S.song; src.connect(songBus());
  const t0 = ctx.currentTime + .1; src.start(t0);
  preview = { src, t0, taps: [] }; src.onended = () => { if (preview?.src === src) $('btnSongPreview').onclick(); };
  $('btnSongPreview').textContent = '■ Stop'; $('btnSongTap').disabled = false;
};
function songTap() {
  if (!preview) return;
  const pos = S.ctx.currentTime - preview.t0 - S.latency / 1000;
  const T = preview.taps; if (T.length && pos - T[T.length - 1] > 2.5) T.length = 0;   // pause > 2,5 s : on recommence
  T.push(pos);
  if (T.length >= 4) {                                        // régression linéaire : pente = durée d'un temps
    const n = T.length, xs = T.map((_, i) => i), mx = (n - 1) / 2, my = T.reduce((a, b) => a + b) / n;
    const slope = xs.reduce((a, x, i) => a + (x - mx) * (T[i] - my), 0) / xs.reduce((a, x) => a + (x - mx) ** 2, 0);
    S.songBpm = Math.round(600 / slope) / 10; S.songFirst = Math.max(0, my - slope * mx); syncSongUI(); songSave();
    songMsg(`👆 ${n} frappes · <b>${S.songBpm} BPM</b>, 1er temps à ${S.songFirst.toFixed(2)} s`);
  } else songMsg(`👆 Continue à taper sur les temps… (${T.length}/4)`);
}
$('btnSongTap').addEventListener('pointerdown', e => { e.preventDefault(); songTap(); });
addEventListener('keydown', e => { if (e.key.toLowerCase() === 't' && preview && !e.repeat && e.target.tagName !== 'INPUT') songTap(); });

// Ralenti sans changer la hauteur : WSOLA (fenêtres qui se recouvrent, recalées sur la forme d'onde)
async function stretch(buf, speed, onProgress) {
  const ctx = ensureCtx(), L = buf.length, N = 2048, Hs = N / 2, Ha = Hs * speed, tol = 512;
  const outLen = Math.floor(L / speed), chs = [...Array(buf.numberOfChannels)].map((_, i) => buf.getChannelData(i));
  const out = ctx.createBuffer(chs.length, outLen + N, buf.sampleRate), outs = chs.map((_, i) => out.getChannelData(i));
  const mono = new Float32Array(L); for (const c of chs) for (let i = 0; i < L; i++) mono[i] += c[i];
  const win = new Float32Array(N); for (let i = 0; i < N; i++) win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / N);
  const frames = Math.ceil(outLen / Hs); let prev = 0;
  const corr = (a, b, step) => { let s = 0; for (let i = 0; i < N; i += step) s += mono[a + i] * mono[b + i]; return s; };
  for (let k = 0; k < frames; k++) {
    let best = Math.min(L - N - 1, Math.round(k * Ha));
    if (k > 0 && best > tol && best < L - N - tol - 1) {
      const nat = Math.min(L - N - 1, prev + Hs); let bs = -Infinity, c = best;
      for (let d = -tol; d <= tol; d += 8) { const v = corr(best + d, nat, 8); if (v > bs) { bs = v; c = best + d; } }
      let b2 = c; bs = -Infinity;
      for (let d = -8; d <= 8; d++) { const v = corr(c + d, nat, 4); if (v > bs) { bs = v; b2 = c + d; } }
      best = b2;
    }
    if (best < 0) best = 0;
    const o = k * Hs;
    for (let ch = 0; ch < chs.length; ch++) { const src = chs[ch], dst = outs[ch]; for (let i = 0; i < N && o + i < dst.length; i++) dst[o + i] += src[best + i] * win[i]; }
    prev = best;
    if (k % 300 === 0) { onProgress && onProgress(k / frames); await new Promise(r => setTimeout(r, 0)); }
  }
  return out;
}
async function prepareSpeed(sp) {
  if (!S.song || S.songBufs[sp]) return;
  const job = S.songJob = {};
  const buf = await stretch(S.song, sp, p => job === S.songJob && songMsg(`⏳ Préparation à ${Math.round(sp * 100)} % : ${Math.round(p * 100)} %`));
  if (job !== S.songJob) return;
  S.songBufs[sp] = buf; songMsg(`✅ Vitesse ${Math.round(sp * 100)} % prête (hauteur conservée) · tempo joué ${Math.round(S.songBpm * sp * 10) / 10} BPM`);
}

// Réglages
$('songOn').onchange = e => { S.songOn = e.target.checked; if (S.songOn && !S.song) songMsg('Charge un fichier audio pour commencer.'); };
$('songBpm').onchange = e => { S.songBpm = Math.max(40, Math.min(240, +e.target.value || 0)); songSave(); };
$('songFirst').onchange = e => { S.songFirst = Math.max(0, +e.target.value || 0); songSave(); };
$('songSpeed').onchange = e => { S.songSpeed = +e.target.value; saveSettings(); prepareSpeed(S.songSpeed); };
$('songClick').onchange = e => { S.songClick = e.target.checked; saveSettings(); };
$('songVol').oninput = e => { S.songVol = +e.target.value; if (S.songBus) S.songBus.gain.value = S.songVol; saveSettings(); };
syncSongUI();

// ---------- Choix du micro + alerte casque Bluetooth (qui passe en qualité « téléphone » quand on utilise son micro) ----------
const BT = /airpods|bluetooth|headset|hands-?free|mains libres|buds|bose|sony|jbl|beats|wh-|wf-|casque/i;
async function listMics(stream) {
  const devs = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput');
  const cur = stream?.getAudioTracks()[0]?.getSettings().deviceId || S.micDevice;
  $('micDevice').innerHTML = devs.map((d, i) => `<option value="${esc(d.deviceId)}">${esc(d.label || 'Micro ' + (i + 1))}</option>`).join('');
  if (cur) $('micDevice').value = cur;
  const label = devs.find(d => d.deviceId === $('micDevice').value)?.label || '';
  $('micWarn').hidden = !BT.test(label);
}
$('micDevice').onchange = async e => {
  S.micDevice = e.target.value; saveSettings();
  if (S.micOn) { await toggleMic(); await toggleMic(); } else listMics();
};
navigator.mediaDevices?.enumerateDevices && listMics();

// ---------- Morceaux de l'appli : compositions originales générées (libres de droits), tempo et 1er temps exacts ----------
const midiF = m => 440 * 2 ** ((m - 69) / 12);
const CHORD = { M: [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], M7: [0, 4, 7, 11] };
const chordNotes = ([root, q]) => CHORD[q].map(i => root + i);
Object.assign(INSTR, {
  pad(ctx, t, notes, dur) {                                 // nappe d'accords douce
    const lp = ctx.createBiquadFilter(), g = ctx.createGain(); lp.type = 'lowpass'; lp.frequency.value = 1600;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .08); g.gain.setValueAtTime(.05, t + dur - .1); g.gain.linearRampToValueAtTime(0, t + dur);
    lp.connect(g).connect(S.accBus);
    for (const m of notes) for (const d of [-4, 4]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = midiF(m); o.detune.value = d; o.connect(lp); o.start(t); o.stop(t + dur + .05); }
  },
  stab(ctx, t, notes, dur = .14) {                          // accord court (skank reggae, funk)
    const bp = ctx.createBiquadFilter(), g = ctx.createGain(); bp.type = 'bandpass'; bp.frequency.value = 1200; bp.Q.value = .8;
    g.gain.setValueAtTime(.18, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); bp.connect(g).connect(S.accBus);
    for (const m of notes) { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = midiF(m + 12); o.connect(bp); o.start(t); o.stop(t + dur + .02); }
  },
  pluck(ctx, t, m) {                                        // petite mélodie
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = midiF(m);
    g.gain.setValueAtTime(.16, t); g.gain.exponentialRampToValueAtTime(.001, t + .35); o.connect(g).connect(S.accBus); o.start(t); o.stop(t + .4);
  },
  crash(ctx, t) {
    const n = noise(ctx), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'highpass'; f.frequency.value = 5000;
    g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.001, t + 1.4); n.loop = true; n.connect(f).connect(g).connect(S.accBus); n.start(t); n.stop(t + 1.5);
  },
});
// Motifs en doubles croches (4/4 : 16 cases, 6/8 : 12 cases). k = grosse caisse, s = caisse claire, g = note fantôme, h = charleston, o = ouvert
const SONGS = [
  { id: 'rock', name: 'Route 100 — rock droit', sig: '4/4', bpm: 100, ex: 'n2', key: 57,
    drums: { k: 'x.......x.x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
    prog: [[[57, 'm'], [53, 'M'], [48, 'M'], [55, 'M']], [[53, 'M'], [48, 'M'], [55, 'M'], [57, 'm']]], bassRh: 'x.x.x.x.x.x.x.x.', style: 'pad' },
  { id: 'funk', name: 'Cuivre Chaud — funk', sig: '4/4', bpm: 96, ex: 'i8', key: 52,
    drums: { k: 'x..x..x...x..x..', s: '....x..g.g..x..g', h: 'xxxxxxxxxxxxxxxx' },
    prog: [[[52, 'm7'], [52, 'm7'], [57, '7'], [57, '7']], [[50, 'M7'], [52, 'm7'], [55, 'M'], [57, '7']]], bassRh: 'x..x..x.x.x..x..', style: 'stab', stabRh: '..x...x...x.x...' },
  { id: 'reggae', name: 'Soleil Lent — reggae one drop', sig: '4/4', bpm: 76, ex: 'n3', key: 55,
    drums: { k: '........x.......', s: '........x.......', h: 'x.x.x.x.x.x.x.x.' },
    prog: [[[55, 'M'], [55, 'M'], [48, 'M'], [50, 'M']], [[52, 'm'], [48, 'M'], [50, 'M'], [55, 'M']]], bassRh: 'x.....x.x...x...', style: 'stab', stabRh: '..x...x...x...x.' },
  { id: 'afro', name: 'Savane — afro 6/8', sig: '6/8', bpm: 110, ex: 't3', key: 50,
    drums: { k: 'x.....x.....', s: '......x.....', h: 'x.x.x.x.x.x.' }, bell: 'x.x.xx.x.x.x', dunun: true,
    prog: [[[50, 'm'], [50, 'm'], [48, 'M'], [48, 'M']], [[53, 'M'], [48, 'M'], [50, 'm'], [50, 'm']]], bassRh: 'x.....x.x...', style: 'pad' },
  { id: 'kuku', name: 'Grand Marché — ensemble Kuku', sig: '4/4', bpm: 110, ex: 't1', key: 57, trad: 't1',
    drums: { k: '', s: '', h: '' }, prog: [[[57, 'm'], [57, 'm'], [55, 'M'], [57, 'm']]], bassRh: '', style: 'pluck' },
  { id: 'ballade', name: 'Fin de Journée — ballade', sig: '4/4', bpm: 72, ex: 'n1', key: 48,
    drums: { k: 'x.........x.....', s: '........x.......', h: 'x...x...x...x...' },
    prog: [[[48, 'M'], [55, 'M'], [57, 'm'], [53, 'M']]], bassRh: 'x.......x.......', style: 'pad' },
];
// Structure : intro 4 mesures (rythme seul), A 8, B 8, break 1, A 8, B 8, final
function songPlan(def) {
  const P = [];
  const sec = (name, bars, o = {}) => { for (let i = 0; i < bars; i++) P.push({ name, i, ...o }); };
  sec('intro', 4, { noHarm: true }); sec('A', 8, { prog: 0 }); sec('B', 8, { prog: 1, lead: true }); sec('break', 1, { fill: true });
  sec('A', 8, { prog: 0 }); sec('B', 8, { prog: 1, lead: true }); sec('fin', 1, { end: true });
  return P;
}
function songBar(off, def, p, bi, tb, ctx) {
  const { bar, steps, st, rnd } = ctx;
      const t0 = tb, progs = def.prog[p.prog ?? 0] || def.prog[0], ch = progs[bi % progs.length], notes = chordNotes(ch);
      if (p.end) { INSTR.kick(off, t0); INSTR.crash(off, t0); INSTR.bass(off, t0, midiF(ch[0] - 24)); if (!p.noHarm) INSTR.pad(off, t0, notes, bar * 1.5); return; }
      if (p.fill) { for (let i = 0; i < steps; i++) if (i % 2 === 0 || i >= steps / 2) INSTR.snare(off, t0 + i * st); INSTR.kick(off, t0); return; }
      if (p.i === 0 && p.name !== 'intro') INSTR.crash(off, t0);
      for (let i = 0; i < steps; i++) {
        const t = t0 + i * st;
        if (def.drums.k[i] === 'x') INSTR.kick(off, t);
        if (def.drums.s[i] === 'x') INSTR.snare(off, t);
        if (def.drums.s[i] === 'g' && rnd() < .8) { const g0 = S.accBus; S.accBus = off.createGain(); S.accBus.gain.value = .25; S.accBus.connect(g0); INSTR.snare(off, t); S.accBus = g0; }
        if (def.drums.h[i] === 'x') INSTR.hat(off, t, p.name === 'B' && i === steps - 2);
        if (def.bell && def.bell[i] === 'x') INSTR.bell(off, t);
        if (!p.noHarm && def.bassRh[i] === 'x') INSTR.bass(off, t, midiF(ch[0] - 24 + (i >= steps / 2 && rnd() < .3 ? 7 : 0)));
        if (!p.noHarm && def.style === 'stab' && def.stabRh[i] === 'x') INSTR.stab(off, t, notes);
        if (p.lead && def.style !== 'stab' && i % 4 === 2 && rnd() < .6) INSTR.pluck(off, t, notes[Math.floor(rnd() * notes.length)] + 12);
      }
      if (def.trad) {                                      // ensemble traditionnel : dunun + cloche + djembé d'accompagnement
        const pat = DUNUN[def.trad], s8 = bar / 8;
        for (const [inst, str] of Object.entries(pat)) [...str].forEach((c, i) => { if (c !== '.') INSTR[inst](off, t0 + i * s8); });
        if (!p.noHarm) [...'B.TTS.TT'].forEach((c, i) => { if (c !== '.') INSTR[c === 'B' ? 'djBass' : c === 'S' ? 'djSlap' : 'djTone'](off, t0 + i * s8, human(.7)); });
        if (p.lead) for (let i = 0; i < 8; i += 2) if (rnd() < .7) INSTR.pluck(off, t0 + i * s8, notes[Math.floor(rnd() * notes.length)] + 12);
      }
      if (!p.noHarm && def.style === 'pad') INSTR.pad(off, t0, notes, bar);
}
// Rendu par tranches de 2 mesures (sinon le temps de calcul explose avec la longueur), puis assemblage
async function renderSong(def, onProgress) {
  const sr = S.ctx.sampleRate, bd = 60 / def.bpm, beats = def.sig === '6/8' ? 6 : 4, bar = beats * bd, steps = def.sig === '6/8' ? 12 : 16, st = bar / steps;
  const plan = songPlan(def), lead = .1, tail = 1.6, dur = lead + plan.length * bar + tail;
  const L = Math.ceil(sr * dur), outL = new Float32Array(L), outR = new Float32Array(L);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const CH = 2, jobs = [], saved = { master: S.master, accBus: S.accBus, djBus: S.djBus };
  for (let c0 = 0; c0 < plan.length; c0 += CH) {
    const start = lead + c0 * bar, len = Math.min(CH, plan.length - c0) * bar + tail;
    const off = new OfflineAudioContext(2, Math.ceil(sr * len), sr);
    const bus = v => { const g = off.createGain(); g.gain.value = v; g.connect(off.destination); return g; };
    S.master = bus(1); S.accBus = bus(.9); S.djBus = bus(.9);
    try { for (let k = c0; k < Math.min(c0 + CH, plan.length); k++) songBar(off, def, plan[k], k, (k - c0) * bar, { bar, steps, st, rnd }); }
    finally { Object.assign(S, saved); }
    jobs.push({ off, o: Math.round(start * sr) });
  }
  let done = 0;                                            // rendu en parallèle (un fil audio par tranche)
  await Promise.all(jobs.map(async j => {
    const r = await j.off.startRendering(), a = r.getChannelData(0), b = r.getChannelData(1);
    for (let i = 0; i < a.length && j.o + i < L; i++) { outL[j.o + i] += a[i]; outR[j.o + i] += b[i]; }
    onProgress && onProgress(++done / jobs.length);
  }));
  let pk = 0; for (let i = 0; i < L; i++) pk = Math.max(pk, Math.abs(outL[i]), Math.abs(outR[i]));
  if (pk > .9) { const k = .9 / pk; for (let i = 0; i < L; i++) { outL[i] *= k; outR[i] *= k; } }   // normalisation
  const buf = S.ctx.createBuffer(2, L, sr); buf.copyToChannel(outL, 0); buf.copyToChannel(outR, 1);
  return { buf, first: lead };
}
$('songLib').innerHTML = '<option value="">— Choisir un morceau —</option>' + SONGS.map(d => `<option value="${d.id}">${esc(d.name)} · ${d.bpm} BPM${d.sig === '6/8' ? ' (6/8)' : ''}</option>`).join('');
$('btnSongLib').onclick = async () => {
  const def = SONGS.find(d => d.id === $('songLib').value); if (!def) { songMsg('Choisis un morceau dans la liste.'); return; }
  ensureCtx(); songMsg('⏳ Création du morceau…'); await new Promise(r => setTimeout(r, 20));
  S.libCache = S.libCache || {};
  const { buf, first } = S.libCache[def.id] || (S.libCache[def.id] = await renderSong(def, p => songMsg(`⏳ Création du morceau… ${Math.round(p * 100)} %`)));
  S.song = buf; S.songBufs = { 1: buf }; S.songName = '★ ' + def.name; S.songBpm = def.bpm; S.songFirst = first;
  S.songOn = true; S.songDef = def; campGo(def.ex); syncSongUI();
  if (S.songSpeed !== 1) prepareSpeed(S.songSpeed);
  const ex = EXERCISES.find(e => e.id === def.ex);
  songMsg(`🎵 <b>${esc(def.name)}</b> · ${Math.floor(buf.duration / 60)} min ${String(Math.round(buf.duration % 60)).padStart(2, '0')} · intro 4 mesures, couplet, refrain, break, reprise<br>Notes : <b>${+S.songNotes ? 'rythme du morceau' : esc(ex ? ex.name : '')}</b>. Appuie sur ▶ JOUER.`);
};
// ---------- Notes générées depuis le morceau : grosse caisse → Basse, caisse claire → Tonique ----------
// Niveaux : 1 = temps seulement, 2 = croches, 3 = doubles croches
const SONG_LEVELS = { 1: 'Simple (sur les temps)', 2: 'Normal (croches)', 3: 'Complet (doubles croches)' };
function keepSlot(i, steps, lvl, sig) {             // i = case en doubles croches
  if (lvl >= 3) return true;
  if (sig === '6/8') return lvl === 1 ? i % 2 === 0 && (i / 2) % 3 === 0 : i % 2 === 0;
  return lvl === 1 ? i % 4 === 0 : i % 2 === 0;
}
function barToNotes(hits, steps, lvl, sig) {        // hits[i] = 'bass' | 'tone' | null
  const out = []; let alt = 0;
  for (let i = 0; i < steps; i++) {
    if (!hits[i] || !keepSlot(i, steps, lvl, sig)) continue;
    out.push({ t: sig === '6/8' ? i / 2 : i / 4, type: hits[i], hand: alt++ % 2 ? 'G' : 'D', kit: [hits[i] === 'bass' ? 'bd' : 'sn'] });
  }
  return out;
}
// Morceaux de l'appli : on connaît la partition de batterie exacte
function songBarsFromDef(def, lvl) {
  const steps = def.sig === '6/8' ? 12 : 16;
  return songPlan(def).map(p => {
    const hits = Array(steps).fill(null);
    if (p.end) hits[0] = 'bass';
    else if (p.fill) { for (let i = 0; i < steps; i++) if (i % 2 === 0 || i >= steps / 2) hits[i] = 'tone'; hits[0] = 'bass'; }
    else if (def.trad) { [...'B.TTS.TT'].forEach((c, i) => { if (c !== '.' && !p.noHarm) hits[i * 2] = c === 'B' ? 'bass' : 'tone'; }); if (p.noHarm) [0, 6, 8, 12].forEach(i => hits[i] = i % 8 ? 'tone' : 'bass'); }
    else for (let i = 0; i < steps; i++) { if (def.drums.k[i] === 'x') hits[i] = 'bass'; else if (def.drums.s[i] === 'x') hits[i] = 'tone'; }
    if (def.trad && !p.noHarm && lvl >= 3) {}      // Kuku : déjà en croches
    const n = barToNotes(hits, steps, lvl, def.sig);
    return n.length ? n : [{ t: 0, type: 'bass', hand: 'D', kit: ['bd'] }];
  });
}
// Fichiers : analyse en deux bandes (graves < 150 Hz = grosse caisse ; médiums = caisse claire), calée sur la grille du tempo
function songBarsFromAudio(buf, bpm, first, sig, lvl) {
  const sr = buf.sampleRate, ds = 2, fs = sr / ds, hop = 64, fps = fs / hop;
  const chs = [...Array(buf.numberOfChannels)].map((_, i) => buf.getChannelData(i));
  const n = Math.floor(buf.length / ds), aL = 1 - Math.exp(-2 * Math.PI * 150 / fs), aH = 1 - Math.exp(-2 * Math.PI * 5000 / fs), aM = 1 - Math.exp(-2 * Math.PI * 1500 / fs);
  const F = Math.floor(n / hop), eLo = new Float32Array(F), eHi = new Float32Array(F);
  let l1 = 0, l2 = 0, h1 = 0, m1 = 0;
  for (let i = 0; i < n; i++) {
    let x = 0; for (const c of chs) x += c[i * ds]; x /= chs.length;
    l1 += aL * (x - l1); l2 += aL * (l1 - l2); h1 += aH * (x - h1); m1 += aM * (x - m1);
    const lo = l2, hi = h1 - m1, k = (i / hop) | 0;   // hi = 1,5–5 kHz : claquement de la caisse claire (basse et nappes en dessous, charleston au-dessus)
    if (k < F) { eLo[k] += lo * lo; eHi[k] += hi * hi; }
  }
  // énergie lissée sur ~23 ms, puis montée par rapport à la fenêtre précédente (= attaque)
  const smooth = e => { const o = new Float32Array(e.length); let acc = 0; for (let k = 0; k < e.length; k++) { acc += e[k] - (k >= 8 ? e[k - 8] : 0); o[k] = acc; } return o; };
  const flux = e0 => { const e = smooth(e0), o = new Float32Array(e.length); for (let k = 8; k < e.length; k++) o[k] = Math.max(0, Math.log(1e-7 + e[k]) - Math.log(1e-7 + e[k - 8])); return o; };
  const eAll = eLo.map((v, k) => v + eHi[k]), oAll = flux(eAll), oLo = flux(eLo), oHi = flux(eHi);
  const beats = sig === '6/8' ? 6 : 4, steps = sig === '6/8' ? 12 : 16, bd = 60 / bpm, bar = beats * bd, st = bar / steps;
  const nBars = Math.max(1, Math.floor((buf.duration - first) / bar));
  const win = Math.max(1, Math.round(st * .4 * fps)), post = Math.round(.05 * fps);
  const slots = [];
  for (let b = 0; b < nBars; b++) for (let i = 0; i < steps; i++) {
    const c = Math.round((first + b * bar + i * st) * fps); let m = 0, at = c, ml = 0, mh = 0;
    for (let k = c - win; k <= c + win; k++) if (k > 0 && k < oAll.length) { if (oAll[k] > m) { m = oAll[k]; at = k; } ml = Math.max(ml, oLo[k]); mh = Math.max(mh, oHi[k]); }
    let lo = 0, al = 0; for (let k = at; k < Math.min(eAll.length, at + post); k++) { lo += eLo[k]; al += eAll[k]; }
    slots.push({ on: m, ml, mh, r: al ? lo / al : 0 });                       // r = part de graves juste après l'attaque
  }
  const th = key => { const v = slots.map(x => x[key]).sort((x, y) => x - y); return Math.max(v[Math.floor(v.length * .6)] * 1.4, v[Math.floor(v.length * .97)] * .3); };
  const tL = th('ml'), tH = th('mh');
  slots.forEach(x => x.hit = x.ml > tL || x.mh > tH);            // frappe présente dans l'une des deux bandes
  // séparation grave / médium : seuil d'Otsu sur la part de graves des frappes retenues
  const rs = slots.filter(x => x.hit).map(x => x.r).sort((x, y) => x - y);
  let split = .5, bestV = -1;
  for (let i = 1; i < rs.length; i++) {
    const a = rs.slice(0, i), c = rs.slice(i), ma = a.reduce((x, y) => x + y) / a.length, mc = c.reduce((x, y) => x + y) / c.length;
    const v = a.length * c.length * (ma - mc) ** 2; if (v > bestV) { bestV = v; split = (rs[i - 1] + rs[i]) / 2; }
  }
  if (rs.length < 4 || rs[rs.length - 1] - rs[0] < .15) split = .5;
  const bars = [];
  for (let b = 0; b < nBars; b++) {
    const hits = Array(steps).fill(null);
    for (let i = 0; i < steps; i++) {
      const x = slots[b * steps + i], nl = x.ml / tL, nh = x.mh / tH;
      if (!x.hit) continue;
      hits[i] = nl >= nh * 1.1 ? 'bass' : 'tone';               // bande dont l'attaque ressort le plus
    }
    const notes = barToNotes(hits, steps, lvl, sig);
    bars.push(notes.length ? notes : [{ t: 0, type: 'any', hand: 'D' }]);   // mesure calme : on garde au moins le 1er temps
  }
  return bars;
}
function songExercise() {
  const lvl = +S.songNotes; if (!lvl) return null;
  const key = `${S.songName}|${lvl}|${S.songBpm}|${S.songFirst}|${S.songSig}`;
  if (S.songExKey === key) return S.songEx;
  const sig = S.songDef ? S.songDef.sig : S.songSig;
  const bars = S.songDef ? songBarsFromDef(S.songDef, lvl) : songBarsFromAudio(S.song, S.songBpm, S.songFirst, sig, lvl);
  S.songExKey = key;
  S.songEx = { id: 'song', group: 'Morceau', name: '🎧 ' + S.songName.replace(/^★ /, ''), desc: 'Rythme du morceau · ' + SONG_LEVELS[lvl], sig, sub: sig === '6/8' ? 1 : lvl >= 3 ? 4 : 2, bars };
  return S.songEx;
}
$('songNotes').value = S.songNotes; $('songSig').value = S.songSig;
$('songNotes').onchange = e => { S.songNotes = e.target.value; saveSettings(); };
$('songSig').onchange = e => { S.songSig = e.target.value; saveSettings(); };
