'use strict';
/* Djembé Coach — Moteur audio, accompagnement, sons du djembé */
// ---------- Audio ----------
function ensureCtx() {
  if (S.ctx) { if (S.ctx.state !== 'running' && S.ctx.state !== 'closed') S.ctx.resume(); return S.ctx; }
  const ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
  S.ctx = ctx;
  S.out = ctx.createDynamicsCompressor();                       // limiteur : évite la saturation quand morceau + djembé + clic s'additionnent
  S.out.threshold.value = -4; S.out.knee.value = 2; S.out.ratio.value = 20; S.out.attack.value = .002; S.out.release.value = .12;
  S.out.connect(ctx.destination);
  S.master = ctx.createGain(); S.master.gain.value = S.vol; S.master.connect(S.out);
  S.accBus = ctx.createGain(); S.accBus.gain.value = S.accVol; S.accBus.connect(S.out);   // accompagnement
  S.djBus = ctx.createGain(); S.djBus.gain.value = S.djVol; S.djBus.connect(S.out);       // djembé (guide, écoute, pads)
  return ctx;
}
// Sons de clic synthétisés (aucun fichier audio). level : 2 = accent mesure, 1 = temps, 0 = subdivision
let noiseBuf = null;
function noise(ctx) {
  if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate * .5, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const n = ctx.createBufferSource(); n.buffer = noiseBuf; return n;
}
function env(ctx, time, peak, decay) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, time); g.gain.linearRampToValueAtTime(peak, time + .001);
  g.gain.exponentialRampToValueAtTime(.0001, time + decay); g.connect(S.master); return g;
}
function osc(ctx, type, freq, time, dur, dest) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; o.connect(dest); o.start(time); o.stop(time + dur); return o; }
const CLICKS = {
  bip(ctx, t, l) { osc(ctx, 'sine', [800, 1100, 1760][l], t, .06, env(ctx, t, [.3, .6, 1][l], .045)); },
  bois(ctx, t, l) {                                   // wood-block : sinus court + attaque bruitée filtrée
    const g = env(ctx, t, [.35, .7, 1][l], .07);
    osc(ctx, 'sine', [1250, 1500, 1900][l], t, .09, g);
    const n = noise(ctx), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2500; f.Q.value = 4;
    n.connect(f).connect(env(ctx, t, [.2, .35, .5][l], .012)); n.start(t); n.stop(t + .02);
  },
  cloche(ctx, t, l) {                                 // cowbell : deux carrés désaccordés passés dans un passe-bande
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 1.5;
    f.connect(env(ctx, t, [.25, .45, .7][l], l === 2 ? .35 : .2));
    const k = l === 2 ? 1.12 : 1; osc(ctx, 'square', 540 * k, t, .4, f); osc(ctx, 'square', 800 * k, t, .4, f);
  },
  charleston(ctx, t, l) {                             // hi-hat : bruit passe-haut, ouvert sur l'accent
    const n = noise(ctx), f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000;
    n.connect(f).connect(env(ctx, t, [.35, .6, .9][l], l === 2 ? .25 : .05)); n.start(t); n.stop(t + .3);
  },
  none() {},
  clave(ctx, t, l) { osc(ctx, 'triangle', [2000, 2500, 3200][l], t, .05, env(ctx, t, [.4, .7, 1][l], .03)); },
};
// ---------- Accompagnement : batterie et basse synthétisées ----------
const INSTR = {
  kick(ctx, t) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.connect(g).connect(S.accBus);
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(45, t + .12);
    g.gain.setValueAtTime(1, t); g.gain.exponentialRampToValueAtTime(.001, t + .3); o.start(t); o.stop(t + .32);
  },
  snare(ctx, t) {
    const n = noise(ctx), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = .8;
    n.connect(f).connect(g).connect(S.accBus); g.gain.setValueAtTime(.55, t); g.gain.exponentialRampToValueAtTime(.001, t + .18); n.start(t); n.stop(t + .2);
    const o = ctx.createOscillator(), g2 = ctx.createGain(); o.frequency.value = 190; o.connect(g2).connect(S.accBus);
    g2.gain.setValueAtTime(.4, t); g2.gain.exponentialRampToValueAtTime(.001, t + .1); o.start(t); o.stop(t + .12);
  },
  hat(ctx, t, open) {
    const n = noise(ctx), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'highpass'; f.frequency.value = 7500;
    n.connect(f).connect(g).connect(S.accBus); g.gain.setValueAtTime(.22, t); g.gain.exponentialRampToValueAtTime(.001, t + (open ? .2 : .045)); n.start(t); n.stop(t + .25);
  },
  bass(ctx, t, f) {
    const o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = f;
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(220, t + .25);
    o.connect(lp).connect(g).connect(S.accBus); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.45, t + .01);
    g.gain.exponentialRampToValueAtTime(.001, t + .45); o.start(t); o.stop(t + .5);
  },
};
// ---------- Sons du djembé et des dunun (synthèse : membrane = sinus à hauteur qui retombe + attaque bruitée) ----------
function drumHit(ctx, t, bus, { f0, f1, dec, peak, noiseF, noiseQ = 1, noiseAmt = 0, noiseDec = .03, partials = [], vel = 1 }) {
  // timbre selon la force : frappe forte = plus brillante, plus d'attaque, plus longue ; douce = ronde et courte
  noiseAmt *= .35 + .9 * vel; noiseF *= .7 + .5 * vel; dec *= .8 + .3 * vel; f0 *= .97 + .05 * vel;
  partials = partials.map(([r, a, d]) => [r, a * (.4 + .8 * vel), d * (.8 + .3 * vel)]);
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine';
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dec * .5);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + .002); g.gain.exponentialRampToValueAtTime(.0001, t + dec);
  o.connect(g).connect(bus); o.start(t); o.stop(t + dec + .02);
  for (const [r, a, d] of partials) {                       // harmoniques inharmoniques de la peau
    const p = ctx.createOscillator(), pg = ctx.createGain(); p.frequency.value = f1 * r;
    pg.gain.setValueAtTime(0, t); pg.gain.linearRampToValueAtTime(peak * a, t + .002); pg.gain.exponentialRampToValueAtTime(.0001, t + d);
    p.connect(pg).connect(bus); p.start(t); p.stop(t + d + .02);
  }
  if (noiseAmt) {
    const n = noise(ctx), f = ctx.createBiquadFilter(), ng = ctx.createGain(); f.type = 'bandpass'; f.frequency.value = noiseF; f.Q.value = noiseQ;
    ng.gain.setValueAtTime(noiseAmt * peak, t); ng.gain.exponentialRampToValueAtTime(.0001, t + noiseDec);
    n.connect(f).connect(ng).connect(bus); n.start(t); n.stop(t + noiseDec + .02);
  }
}
Object.assign(INSTR, {
  // djembé (v = volume 0..1)
  djBass(ctx, t, v = 1) { const P = instr().snd; if (P) return playProfile(ctx, t, v, P.bass || P.tone); drumHit(ctx, t, S.djBus, { vel: v, f0: 110, f1: 68, dec: .42, peak: .95 * (.25 + .75 * v), noiseF: 300, noiseAmt: .5, noiseDec: .03, partials: [[1.6, .2, .15]] }); },
  djTone(ctx, t, v = 1) { const P = instr().snd; if (P) return playProfile(ctx, t, v, P.tone || P.tone); drumHit(ctx, t, S.djBus, { vel: v, f0: 380, f1: 330, dec: .2, peak: .55 * (.25 + .75 * v), noiseF: 1200, noiseQ: 1.2, noiseAmt: .6, noiseDec: .025, partials: [[1.59, .45, .12], [2.14, .2, .07]] }); },
  djSlap(ctx, t, v = 1) { const P = instr().snd; if (P) return playProfile(ctx, t, v, P.slap || P.tone); drumHit(ctx, t, S.djBus, { vel: v, f0: 520, f1: 450, dec: .07, peak: .35 * (.25 + .75 * v), noiseF: 2600, noiseQ: .9, noiseAmt: 2.2, noiseDec: .07, partials: [[2.3, .4, .04], [3.1, .3, .03]] }); },
  // pieds : grosse caisse (pédale) et charleston fermé au pied (« chick »)
  footKick(ctx, t, v = 1) { drumHit(ctx, t, S.djBus, { vel: v, f0: 140, f1: 52, dec: .32, peak: .8 * (.3 + .7 * v), noiseF: 3000, noiseQ: 1.5, noiseAmt: .25, noiseDec: .012 }); },
  footHat(ctx, t, v = 1) {
    const n = noise(ctx), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 1.8;
    g.gain.setValueAtTime(.32 * (.3 + .7 * v), t); g.gain.exponentialRampToValueAtTime(.0001, t + .045); n.connect(f).connect(g).connect(S.djBus); n.start(t); n.stop(t + .06);
  },
  // ensemble traditionnel (sur le bus d'accompagnement)
  dundun(ctx, t) { drumHit(ctx, t, S.accBus, { f0: 95, f1: 55, dec: .5, peak: .9, noiseF: 200, noiseAmt: .4, noiseDec: .04 }); },
  sangban(ctx, t) { drumHit(ctx, t, S.accBus, { f0: 130, f1: 88, dec: .38, peak: .7, noiseF: 300, noiseAmt: .35, noiseDec: .03 }); },
  kenkeni(ctx, t) { drumHit(ctx, t, S.accBus, { f0: 180, f1: 135, dec: .25, peak: .55, noiseF: 500, noiseAmt: .3, noiseDec: .02 }); },
  bell(ctx, t) {                                            // cloche de dunun : deux partiels métalliques
    const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'bandpass'; f.frequency.value = 2300; f.Q.value = 3;
    g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.0001, t + .18); f.connect(g).connect(S.accBus);
    osc(ctx, 'square', 1180, t, .2, f); osc(ctx, 'square', 1730, t, .2, f);
  },
});
// Accompagnements de dunun simplifiés (o = frappe, x = cloche, . = silence ; une case = une croche)
const DUNUN = {
  t1: { dundun: 'o..o....', sangban: '....o.o.', kenkeni: '.o.o.o.o', bell: 'x.x.x.x.' },   // Kuku
  t2: { dundun: 'o.....o.', sangban: '..o.o...', kenkeni: 'o.o.o.o.', bell: 'x.xx.xx.' },   // Djole
  t3: { dundun: 'o.....', sangban: '...o.o', kenkeni: '.o.o.o', bell: 'x.xx.x' },           // Soli (6/8)
  t4: { dundun: 'o...o...', sangban: '..o...o.', kenkeni: '.o.o.o.o', bell: 'x.x.x.x.' },   // Kassa
  '4/4': { dundun: 'o...o...', sangban: '..o...o.', kenkeni: '.o.o.o.o', bell: 'x.x.x.x.' },
  '6/8': { dundun: 'o..o..', sangban: '.o..o.', kenkeni: '..o..o', bell: 'x.xx.x' },
};
function queueDunun(t0, bd) {
  const pat = DUNUN[S.ex.id] || DUNUN[S.sig] || DUNUN['4/4'], step = S.sig === '6/8' ? bd : bd / 2;
  for (const [inst, str] of Object.entries(pat)) [...str].forEach((c, i) => { if (c !== '.') S.clickQ.push({ t: t0 + i * step, inst }); });
}
// Piste guide : volume selon la mesure (s'efface progressivement en mode « fade »)
function guideGain(idx) {
  if (S.demo) return 1;
  if (S.guide === '0' || (S.micOn && !S.guideMic)) return 0;   // le micro entendrait le guide sans casque
  if (S.guide === 'on') return .8;
  return [.8, .8, .8, .8, .5, .5, .5, .5, .25, .25, .25, .25][idx - 1] || 0;
}
// Force de chaque note (0..1) : p.v si défini, sinon temps 1 = accent, temps = normal, contretemps = plus doux
function noteVel(p) {
  if (p.v != null) return p.v;
  const onBeat = S.sig === '6/8' ? p.t % 3 === 0 : Number.isInteger(p.t);
  let v = p.t === 0 ? 1 : onBeat ? .8 : .62;
  if (S.ex.group === 'Rythmes traditionnels' && (p.kit || []).includes('sn')) v = Math.max(v, .95);   // claquées accentuées
  return v;
}
const human = v => Math.min(1, Math.max(.15, v * (1 + (Math.random() - .5) * .14)));   // légère variation naturelle
const djInst = p => p.type === 'bass' ? 'djBass' : (p.kit || []).includes('sn') && p.type !== 'bass' && S.ex.group === 'Rythmes traditionnels' ? 'djSlap' : 'djTone';

// Grille d'accords (une par mesure) : La m – Ré m – Mi – La m (fréquences de basse)
const PROG = [55, 73.42, 82.41, 55];
function queueAccomp(t0, bd, beats, idx) {
  const q = (t, inst, f) => S.clickQ.push({ t, inst, f });
  if (S.accomp === 'dunun') return queueDunun(t0, bd);
  const root = PROG[(idx - 1) % PROG.length], drums = S.accomp !== 'bass', bassOn = S.accomp !== 'drums';
  if (S.sig === '6/8') {                                    // 6/8 : caisse claire sur 4, basse sur 1 et 4
    for (let b = 0; b < 6; b++) { if (drums) q(t0 + b * bd, 'hat', 0); }
    if (drums) { q(t0, 'kick'); q(t0 + 3 * bd, 'snare'); q(t0 + 5 * bd, 'kick'); }
    if (bassOn) { q(t0, 'bass', root); q(t0 + 3 * bd, 'bass', root * 1.5); }
    return;
  }
  const swing = S.ex.sub === 3;                             // shuffle : croches ternaires
  for (let b = 0; b < beats; b++) {
    const off = b + (swing ? 2 / 3 : .5);
    if (drums) { q(t0 + b * bd, 'hat', 0); q(t0 + off * bd, 'hat', b === 3); }
    if (bassOn) { q(t0 + b * bd, 'bass', b === 2 ? root * 1.5 : root); if (b === 3) q(t0 + off * bd, 'bass', root * 2); }
  }
  if (drums) { q(t0, 'kick'); q(t0 + 2 * bd, 'kick'); q(t0 + 2.5 * bd, 'kick'); q(t0 + bd, 'snare'); q(t0 + 3 * bd, 'snare'); }
}

function click(time, level) { (CLICKS[S.clickSound] || CLICKS.bip)(S.ctx, time, level); }

// Voix pour le décompte (synthèse vocale du navigateur, déclenchée un peu en avance pour compenser sa latence)
function speakCount(n) {
  if (!('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(String(n)); u.lang = 'fr-FR'; u.rate = 1.6; u.volume = S.vol;
  speechSynthesis.speak(u);
}

const beatsPerMeasure = () => S.sig === '6/8' ? 6 : 4;
const beatDur = () => 60 / S.bpm;        // 6/8 : le BPM compte les croches

function currentPattern(idx = 1) {
  if (S.ex.bars) return S.ex.bars[S.loop.on && S.loop.bar ? Math.min(S.loop.bar, S.ex.bars.length) - 1 : (idx - 1) % S.ex.bars.length];   // motif sur plusieurs mesures
  if (S.ex.id !== 'free') return S.ex.notes;
  const n = beatsPerMeasure() * S.sub, out = [];
  for (let i = 0; i < n; i++) out.push({ t: i / S.sub, type: 'any', hand: i % 2 ? 'G' : 'D' });
  return out;
}

// Planificateur à anticipation (pattern « A Tale of Two Clocks »)
const LOOKAHEAD = .12;   // clics confiés à l'audio 120 ms à l'avance
const VIS_AHEAD = 4;     // cibles préparées 4 s à l'avance pour remplir toute la piste
function scheduler() {
  const ctx = S.ctx;
  while (S.nextMeasureTime < ctx.currentTime + VIS_AHEAD) scheduleMeasure(S.nextMeasureTime);
  const lim = ctx.currentTime + LOOKAHEAD;
  while (S.clickQ.length && S.clickQ[0].t < lim) {
    const c = S.clickQ.shift();
    if (c.t > ctx.currentTime - .02) { if (c.inst) INSTR[c.inst](ctx, c.t, c.f); else click(c.t, c.lvl); }    // on saute un clic déjà passé (onglet en arrière-plan)
    if (c.say && S.voice) setTimeout(() => S.running && speakCount(c.say), Math.max(0, (c.t - ctx.currentTime - .12) * 1000));
  }
}
function scheduleMeasure(t0) {
  const idx = S.measureIdx++;
  if (S.ex.accel && idx > 1 && !S.songPlaying) { S.bpm = Math.min(S.ex.accel.max, S.bpm + S.ex.accel.step); syncUI(); }  // accélération auto
  const bd = beatDur(), bpm = beatsPerMeasure();
  const countIn = idx === 0;
  const [on, off] = S.mute.split(':').map(Number);          // ex. 3:1 = 3 mesures avec clic, 1 muette
  const muted = !countIn && off > 0 && (idx - 1) % (on + off) >= on;
  // clics
  for (let b = 0; b < bpm; b++) for (let s = 0; s < S.sub; s++) {
    const t = t0 + (b + s / S.sub) * bd;
    const strong = S.sig === '6/8' ? (b === 0 || b === 3) : b === 0;
    const lvl = s > 0 ? 0 : (S.accent && b === 0) ? 2 : (S.sig === '6/8' && S.accent && strong) ? 1.5 : 1;
    if (!muted && !(S.songPlaying && !countIn && !S.songClick)) S.clickQ.push({ t, lvl: lvl === 1.5 ? 1 : lvl, say: countIn && s === 0 ? b + 1 : 0 });
    if (s === 0) S.notes.push({ grid: true, time: t, strong: b === 0, measure: idx, muted });
  }
  if (!countIn && !muted && S.accomp !== '0' && !S.songPlaying) queueAccomp(t0, bd, bpm, idx);
  S.clickQ.sort((a, b) => a.t - b.t);
  const m = { idx, start: t0, end: t0 + bpm * bd, bpm: S.bpm, countIn, muted, notes: [] };
  const pat = currentPattern(idx);
  if (!countIn) pat.forEach((p, i) => {
    const dur = (i + 1 < pat.length ? pat[i + 1].t : bpm) - p.t;
    const n = { time: t0 + p.t * bd, type: p.type, hand: p.hand, measure: idx, result: null, pos: p.t, muted, dur, sig: S.sig, kit: p.kit, v: noteVel(p), grace: p.grace };
    m.notes.push(n); S.notes.push(n);
    const gv = muted ? 0 : guideGain(idx);
    if (gv > 0) S.clickQ.push({ t: n.time, inst: djInst(p), f: gv * human(n.v) });
    if (gv > 0 && p.grace) S.clickQ.push({ t: n.time - .03, inst: 'djTone', f: gv * .35 });
  });
  S.clickQ.sort((a, b) => a.t - b.t);
  if (!countIn && S.ex.feet) for (const p of S.ex.feet) {           // pieds : notés (pédales / touches) ou guidés (joués par l'appli)
    const n = { time: t0 + p.t * bd, type: p.type, foot: true, hand: p.type === 'kick' ? 'PD' : 'PG', measure: idx, result: null, pos: p.t, muted, dur: 1, sig: S.sig, kit: [p.type === 'kick' ? 'bd' : 'hf'], v: p.t === 0 ? 1 : .8 };
    S.notes.push(n);
    if (S.feetMode === 'score') m.notes.push(n);
    else if (!muted && (!S.micOn || S.guideMic)) S.clickQ.push({ t: n.time, inst: p.type === 'kick' ? 'footKick' : 'footHat', f: human(.75) });
  }
  S.clickQ.sort((a, b) => a.t - b.t);
  S.measures.push(m);
  S.nextMeasureTime = m.end;
}
