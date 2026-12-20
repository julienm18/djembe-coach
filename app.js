'use strict';
/* Djembé Coach → Batterie — Web Audio, sans dépendance. */

// ---------- Exercices ----------
// t = position dans la mesure, en temps (4/4 : noires ; 6/8 : croches). type : bass | tone | any
const EXERCISES = [
  { id: 'n1', name: 'Niv. 1 — Pulsation régulière', desc: 'Noires, alternance D/G', sig: '4/4', sub: 1,
    notes: [0,1,2,3].map((t,i) => ({ t, type: 'any', hand: i % 2 ? 'G' : 'D' })) },
  { id: 'n2', name: 'Niv. 2 — Groove Poum-Tchak', desc: 'Basse 1 & 3 = grosse caisse, Claquée 2 & 4 = caisse claire', sig: '4/4', sub: 1,
    notes: [{t:0,type:'bass',hand:'D'},{t:1,type:'tone',hand:'G'},{t:2,type:'bass',hand:'D'},{t:3,type:'tone',hand:'G'}] },
  { id: 'n3', name: 'Niv. 3 — Croches régulières', desc: 'Préparation main droite charleston', sig: '4/4', sub: 2,
    notes: [0,.5,1,1.5,2,2.5,3,3.5].map((t,i) => ({ t, type: 'any', hand: i % 2 ? 'G' : 'D' })) },
  { id: 'n4', name: 'Niv. 4 — Transition / Break', desc: '3 temps de groove + 4 coups rapides sur le 4', sig: '4/4', sub: 4,
    notes: [{t:0,type:'bass',hand:'D'},{t:1,type:'tone',hand:'G'},{t:2,type:'bass',hand:'D'},
            ...[3,3.25,3.5,3.75].map((t,i) => ({ t, type: 'tone', hand: i % 2 ? 'G' : 'D' }))] },
  { id: 'n5', name: 'Niv. 5 — Ternaire 6/8', desc: 'Accent (Basse) sur 1 et 4', sig: '6/8', sub: 1,
    notes: [0,1,2,3,4,5].map((t,i) => ({ t, type: (t === 0 || t === 3) ? 'bass' : 'tone', hand: i % 2 ? 'G' : 'D' })) },
  // --- Indépendance des mains (kit = instruments affichés sur la partition : hh charleston, sn caisse claire, bd grosse caisse)
  { id: 'i6', group: 'Indépendance des mains', name: 'Niv. 6 — Pulsation + contretemps', desc: 'D tient les temps (Basse), G répond sur les « & » (Claquée)', sig: '4/4', sub: 2,
    notes: [0,1,2,3].flatMap(b => [{ t: b, type: 'bass', hand: 'D' }, { t: b + .5, type: 'tone', hand: 'G' }]) },
  { id: 'i7', group: 'Indépendance des mains', name: 'Niv. 7 — Charleston + caisse claire', desc: 'D en croches continues, G la rejoint sur 2 et 4 (frappe à 2 mains)', sig: '4/4', sub: 2,
    notes: [0,.5,1,1.5,2,2.5,3,3.5].map(t => (t === 1 || t === 3)
      ? { t, type: 'tone', hand: 'D+G', kit: ['hh', 'sn'] } : { t, type: 'any', hand: 'D', kit: ['hh'] }) },
  { id: 'i8', group: 'Indépendance des mains', name: 'Niv. 8 — Groove rock complet', desc: 'Croches D + Basse sur 1 et 3 + Claquée à 2 mains sur 2 et 4', sig: '4/4', sub: 2,
    notes: [0,.5,1,1.5,2,2.5,3,3.5].map(t => t % 2 === 0 ? { t, type: 'bass', hand: 'D', kit: ['hh', 'bd'] }
      : t % 1 === 0 ? { t, type: 'tone', hand: 'D+G', kit: ['hh', 'sn'] } : { t, type: 'any', hand: 'D', kit: ['hh'] }) },
  { id: 'i9', group: 'Indépendance des mains', name: 'Niv. 9 — Ostinato + syncopes', desc: 'G garde les noires (Basse) sans bouger, D place des syncopes (Claquée)', sig: '4/4', sub: 4,
    notes: [{t:0,type:'bass',hand:'G'},{t:1,type:'bass',hand:'G'},{t:1.5,type:'tone',hand:'D'},{t:2,type:'bass',hand:'G'},
            {t:2.75,type:'tone',hand:'D'},{t:3,type:'bass',hand:'G'},{t:3.5,type:'tone',hand:'D'}] },
  // --- Avancé
  { id: 'a10', group: 'Avancé', name: 'Niv. 10 — Contretemps', desc: 'Frappe uniquement sur les « & », le clic reste sur les temps', sig: '4/4', sub: 1,
    notes: [.5,1.5,2.5,3.5].map((t,i) => ({ t, type: 'tone', hand: i % 2 ? 'G' : 'D' })) },
  { id: 'a11', group: 'Avancé', name: 'Niv. 11 — Fill sur 2 temps', desc: '3 mesures de groove, puis un fill en doubles croches sur 3 et 4', sig: '4/4', sub: 2,
    bars: [0,0,0].map(() => [{t:0,type:'bass',hand:'D'},{t:1,type:'tone',hand:'G'},{t:2,type:'bass',hand:'D'},{t:3,type:'tone',hand:'G'}])
      .concat([[{t:0,type:'bass',hand:'D'},{t:1,type:'tone',hand:'G'},
        ...[0,1,2,3,4,5,6,7].map(i => ({ t: 2 + i / 4, type: i < 4 ? 'tone' : 'bass', hand: i % 2 ? 'G' : 'D', kit: [i < 4 ? 'sn' : 'tom'] }))]]) },
  { id: 'a12', group: 'Avancé', name: 'Niv. 12 — Shuffle', desc: 'Croches ternaires « Poum… ta » : 1er et 3e triolet, Basse sur 1 et 3', sig: '4/4', sub: 3,
    notes: [0,1,2,3].flatMap(b => [{ t: b, type: b % 2 ? 'tone' : 'bass', hand: 'D' }, { t: b + 2/3, type: 'tone', hand: 'G' }]) },
  { id: 'a13', group: 'Avancé', name: 'Niv. 13 — Tempo qui accélère', desc: 'Groove Poum-Tchak, +1 BPM à chaque mesure jusqu’à 120', sig: '4/4', sub: 1, accel: { step: 1, max: 120 },
    notes: [{t:0,type:'bass',hand:'D'},{t:1,type:'tone',hand:'G'},{t:2,type:'bass',hand:'D'},{t:3,type:'tone',hand:'G'}] },
  // --- Rudiments : les gammes du batteur, joués en toniques (= caisse claire). Accents (›) et flams.
  ...(() => {
    const R = 'Rudiments';
    // stick : suite de D/G ; acc : indices accentués ; step : durée d'une note en temps
    const mk = (id, name, desc, stick, step, sig = '4/4', acc = null, extra = {}) => ({ id, group: R, name, desc, sig, sub: sig === '6/8' ? 1 : Math.round(1 / step),
      notes: [...stick].map((h, i) => ({ t: +(i * step).toFixed(3), type: 'tone', hand: h, kit: ['sn'], v: acc ? (acc.includes(i) ? 1 : .6) : .8, ...(extra.flam ? { grace: h === 'D' ? 'G' : 'D' } : {}) })) });
    return [
      mk('r1', 'Rud. 1 — Coups simples', 'Single stroke : D G D G en doubles croches, volume égal partout', 'DGDGDGDGDGDGDGDG', .25),
      mk('r2', 'Rud. 2 — Double coup', 'Double stroke : D D G G, le 2e coup aussi fort que le 1er', 'DDGGDDGGDDGGDDGG', .25),
      mk('r3', 'Rud. 3 — Paradiddle', 'D G D D · G D G G, accent sur le 1er de chaque groupe : la main change de côté toute seule', 'DGDDGDGGDGDDGDGG', .25, '4/4', [0, 4, 8, 12]),
      mk('r4', 'Rud. 4 — Accents sur les temps', 'Coups simples, accent sur chaque temps, notes de passage douces : la base des notes fantômes', 'DGDGDGDGDGDGDGDG', .25, '4/4', [0, 4, 8, 12]),
      mk('r5', 'Rud. 5 — Paradiddle-diddle (6/8)', 'D G D D G G en ternaire, accent sur 1 et 4', 'DGDDGGDGDDGG', .5, '6/8', [0, 6]),
      mk('r6', 'Rud. 6 — Flam', 'Petite note d’appui juste avant la note principale (non notée) : flam droit, flam gauche, sur les temps', 'DGDG', 1, '4/4', null, { flam: true }),
    ];
  })(),
  // --- 4 membres : mains sur le djembé (tonique = charleston, claquée = caisse claire) + pieds (grosse caisse, charleston au pied)
  ...(() => {
    const HH = (t, h = 'D') => ({ t, type: 'tone', hand: h, kit: ['hh'] }), HS = t => ({ t, type: 'tone', hand: 'D+G', kit: ['hh', 'sn'] });
    const K = t => ({ t, type: 'kick' }), P = t => ({ t, type: 'hhf' });
    const eighths = (snare = []) => [0, .5, 1, 1.5, 2, 2.5, 3, 3.5].map(t => snare.includes(t) ? HS(t) : HH(t));
    const G4 = '4 membres (mains + pieds)';
    return [
      { id: 'f1', group: G4, name: '4M 1 — Pied droit sur les temps', desc: 'Grosse caisse au pied sur 1-2-3-4, toniques main droite sur les temps', sig: '4/4', sub: 1,
        notes: [0, 1, 2, 3].map(t => HH(t)), feet: [0, 1, 2, 3].map(K) },
      { id: 'f2', group: G4, name: '4M 2 — Charleston au pied', desc: 'Pied gauche sur 2 et 4, mains en croches D/G', sig: '4/4', sub: 2,
        notes: [0, .5, 1, 1.5, 2, 2.5, 3, 3.5].map((t, i) => HH(t, i % 2 ? 'G' : 'D')), feet: [1, 3].map(P) },
      { id: 'f3', group: G4, name: '4M 3 — Le pas de base', desc: 'Grosse caisse 1 et 3, charleston pied 2 et 4, main droite en croches', sig: '4/4', sub: 2,
        notes: eighths(), feet: [K(0), P(1), K(2), P(3)] },
      { id: 'f4', group: G4, name: '4M 4 — Groove rock complet', desc: 'Croches D + claquée G sur 2 et 4, grosse caisse 1, 3, 3&, charleston pied 2 et 4', sig: '4/4', sub: 2,
        notes: eighths([1, 3]), feet: [K(0), P(1), K(2), K(2.5), P(3)] },
      { id: 'f5', group: G4, name: '4M 5 — Grosse caisse syncopée', desc: 'Même groove, grosse caisse sur 1, 2&, 3 et 4& : les pieds deviennent indépendants', sig: '4/4', sub: 2,
        notes: eighths([1, 3]), feet: [K(0), P(1), K(1.5), K(2), P(3), K(3.5)] },
      { id: 'f6', group: G4, name: '4M 6 — Ternaire 6/8', desc: 'Croches D, claquée sur 4, grosse caisse sur 1, charleston pied sur 4', sig: '6/8', sub: 1,
        notes: [0, 1, 2, 3, 4, 5].map(t => t === 3 ? HS(t) : HH(t)), feet: [K(0), P(3)] },
    ];
  })(),
  // --- Rythmes traditionnels (accompagnements djembé simplifiés pour un seul djembé ;
  //     les versions varient selon les régions et les enseignants).
  // Codage : B = basse (grosse caisse), T = tonique (charleston), S = claquée (caisse claire).
  ...[
    { id: 't1', name: 'Kuku', desc: 'Guinée, rythme de fête · B·TT S·TT · grosse caisse, charleston, caisse claire', sig: '4/4', sub: 2,
      p: 'B.TTS.TT', unit: .5 },
    { id: 't2', name: 'Djole', desc: 'Sierra Leone/Guinée, danse des masques · S·SS TT·· · la claquée devient la caisse claire', sig: '4/4', sub: 2,
      p: 'S.SSTT..', unit: .5 },
    { id: 't3', name: 'Soli (ternaire)', desc: 'Guinée, rythme d’initiation · BTT STT en 6/8 · groove ternaire de batterie', sig: '6/8', sub: 1,
      p: 'BTTSTT', unit: 1 },
    { id: 't4', name: 'Kassa', desc: 'Guinée, rythme des travaux des champs · B·TT B·SS · basse sur 1 et 3 comme un groove rock', sig: '4/4', sub: 2,
      p: 'B.TTB.SS', unit: .5 },
  ].map(r => ({ id: r.id, group: 'Rythmes traditionnels', name: 'Trad. — ' + r.name, desc: r.desc + ' (version simplifiée)', sig: r.sig, sub: r.sub,
    notes: [...r.p].map((c, i) => c === '.' ? null : {
      t: i * r.unit, type: c === 'B' ? 'bass' : 'tone', hand: i % 2 ? 'G' : 'D', kit: [c === 'B' ? 'bd' : c === 'S' ? 'sn' : 'hh'] }).filter(Boolean) })),
  // --- Breaks & fills : 3 mesures de groove, 1 mesure de fill (toniques = caisse claire, basses = toms)
  ...(() => {
    const G = () => [{t:0,type:'bass',hand:'D',kit:['bd']},{t:1,type:'tone',hand:'G',kit:['sn']},{t:2,type:'bass',hand:'D',kit:['bd']},{t:3,type:'tone',hand:'G',kit:['sn']}];
    const R = () => [0,.5,1,1.5,2,2.5,3,3.5].map(t => t % 2 === 0 ? { t, type: 'bass', hand: 'D', kit: ['hh', 'bd'] } : t % 1 === 0 ? { t, type: 'tone', hand: 'D+G', kit: ['hh', 'sn'] } : { t, type: 'any', hand: 'D', kit: ['hh'] });
    const F = (from, step, n, toms = n / 2) => Array.from({ length: n }, (_, i) => ({ t: from + i * step, type: i < n - toms ? 'tone' : 'bass', hand: i % 2 ? 'G' : 'D', kit: [i < n - toms ? 'sn' : 'tom'] }));
    const ex = (id, name, desc, groove, fill, sub) => ({ id, group: 'Breaks & fills', name, desc, sig: '4/4', sub, bars: [groove(), groove(), groove(), fill] });
    return [
      ex('g1', 'Fill 1 — Un temps', '3 mesures Poum-Tchak, puis 4 doubles croches sur le 4e temps', G, [...G().slice(0, 3), ...F(3, .25, 4, 0)], 4),
      ex('g2', 'Fill 2 — Deux temps en croches', 'Fill en croches sur 3 et 4 : 2 claquées puis 2 basses (toms)', G, [...G().slice(0, 2), ...F(2, .5, 4)], 2),
      ex('g3', 'Fill 3 — Mesure entière', 'Toute la 4e mesure en croches : caisse claire puis toms', G, F(0, .5, 8), 2),
      ex('g4', 'Fill 4 — Deux temps en doubles', 'Doubles croches sur 3 et 4, puis retour au groove sans perdre le « 1 »', G, [...G().slice(0, 2), ...F(2, .25, 8)], 4),
      ex('g5', 'Fill 5 — Groove rock + fill', 'Groove rock en croches (3 mesures) puis fill en doubles sur 3 et 4', R, [...R().slice(0, 4), ...F(2, .25, 8)], 4),
      ex('g6', 'Break — Arrêt net', '3 mesures de groove, puis un seul coup sur le 1 et silence : compte dans ta tête !', G, [{ t: 0, type: 'bass', hand: 'D+G', kit: ['bd', 'sn'], v: 1 }], 1),
    ];
  })(),
  { id: 'free', group: 'Libre', name: 'Libre — Métronome', desc: 'Une frappe par subdivision, réglages libres', sig: null, sub: null, notes: null },
];

const $ = id => document.getElementById(id);
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const S = {               // état global
  ex: EXERCISES[0], mute: '0', bpm: 60, sig: '4/4', sub: 1, accent: true, vol: .7,
  th: .10, cool: 100, latency: 0, ignorePitch: false, bal: .55,
  running: false, ctx: null, master: null, micNode: null, micOn: false,
  nextMeasureTime: 0, measureIdx: 0, notes: [], measures: [], timer: null,
  loop: { on: false, bar: 0, drop: 10 }, fx: true, guide: '0', guideMic: false, feetMode: 'guide', songClick: false, songVol: .8, songSpeed: 1, micDevice: '', songNotes: '2', songSig: '4/4', instrument: 'djembe', balBy: {}, djVol: .8, view: 'track', accomp: '0', accVol: .6, clickSound: 'bip', voice: false, errors: [], streak: 0, sessionScores: [], maxBpmOk: 0, popups: [], flashes: [], log: [], t0: 0,
  calib: null, levelOffered: false,
};

// ---------- Persistance ----------
const LS = 'djembeCoach.v1';
const loadStore = () => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch { return {}; } };
let store = loadStore();
const saveStore = () => localStorage.setItem(LS, JSON.stringify(store));
if (store.settings) Object.assign(S, store.settings);
const saveSettings = () => { store.settings = { th:S.th, cool:S.cool, latency:S.latency, ignorePitch:S.ignorePitch, bal:S.bal, vol:S.vol, accent:S.accent, loop:S.loop, mute:S.mute, view:S.view, clickSound:S.clickSound, voice:S.voice, accomp:S.accomp, accVol:S.accVol, fx:S.fx, guide:S.guide, guideMic:S.guideMic, djVol:S.djVol, feetMode:S.feetMode, instrument:S.instrument, balBy:S.balBy, songClick:S.songClick, songVol:S.songVol, songSpeed:S.songSpeed, micDevice:S.micDevice, songNotes:S.songNotes, songSig:S.songSig, touch:S.touch, coach:S.coach }; saveStore(); };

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
function popup(label, color, detail) { FX.judge = { label, color, detail, at: performance.now() }; }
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
    coachMeasure(m, acc);
    $('hudAcc').textContent = acc.toFixed(0) + ' %';
    $('hudAcc').style.color = acc >= 88 ? '#3ddc84' : acc >= 70 ? '#ffd43b' : '#ff922b';
    if (acc >= 88) { S.streak++; S.maxBpmOk = Math.max(S.maxBpmOk, m.bpm); } else S.streak = 0;
    if (S.loopTarget) loopStep(acc);
    $('hudStreak').textContent = Math.min(S.streak, 8) + '/8';
    if (S.streak >= 8 && S.ex.id !== 'free' && !S.songPlaying && !S.ex.accel && !S.loopTarget && S.bpm < 90 && !$('dlgLevel').open) {
      S.streak = 0; const nb = Math.min(90, S.bpm + 5); toast(`🔥 8 mesures à ≥ 88 % ! <button class="small primary" onclick="setBpm(${nb}); toast('Tempo : ${nb} BPM à la prochaine mesure')">Passer à ${nb} BPM</button>`, 6000);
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

// ---------- Bilan de fin de séance ----------
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(v => (v - m) ** 2))); };
const fmtMs = v => (v > 0 ? '+' : '') + v.toFixed(0) + ' ms';
function posName(p) {
  if (S.sig === '6/8') return 'Croche ' + (Math.round(p) + 1);
  const b = Math.floor(p + 1e-6) + 1, f = Math.round((p - Math.floor(p + 1e-6)) * 4);
  return ['Temps ' + b, b + ' e', b + ' &', b + ' a'][f];
}
function showSummary() {
  const L = S.log || [];
  if (L.length < 4) return;
  const hits = L.filter(n => !n.miss), errs = hits.map(n => n.err);
  const acc = mean(L.map(n => n.score));
  const cnt = k => L.filter(n => n.label === k).length;
  const mins = Math.max(1, Math.round((Date.now() - S.t0) / 60000));
  const avg = mean(errs), spread = sd(errs);

  // Répartition
  const cats = [['PARFAIT', '#3ddc84'], ['BIEN', '#ffd43b'], ['TROP TÔT', '#ff922b'], ['TROP TARD', '#ff922b'], ['RATÉ', '#ff5c5c']];
  const dist = cats.map(([k, c]) => { const v = cnt(k); return `<div class="bar"><span>${k}</span><i style="width:${v / L.length * 100}%;background:${c}"></i><b>${v}</b></div>`; }).join('');

  // Histogramme des écarts (-120..+120 ms par 20 ms)
  const bins = Array(13).fill(0);
  errs.forEach(e => bins[Math.max(0, Math.min(12, Math.round(e / 20) + 6))]++);
  const bmax = Math.max(1, ...bins);
  const histo = `<div class="histo">${bins.map((v, i) => {
    const c = Math.abs(i - 6) <= 1 ? '#3ddc84' : Math.abs(i - 6) <= 2 ? '#ffd43b' : '#ff922b';
    return `<div title="${(i - 6) * 20} ms : ${v}"><i style="height:${v / bmax * 100}%;background:${c}"></i></div>`;
  }).join('')}</div><div class="histo-lbl"><span>← en avance</span><span>0</span><span>en retard →</span></div>`;

  // Par position dans la mesure
  const positions = [...new Set(L.map(n => n.pos))].sort((a, b) => a - b);
  const byPos = positions.map(p => {
    const g = L.filter(n => n.pos === p), e = g.filter(n => !n.miss).map(n => n.err);
    return { p, acc: mean(g.map(n => n.score)), err: mean(e), n: e.length };
  });
  const posRows = byPos.map(r => `<tr><td>${posName(r.p)}</td><td>${r.acc.toFixed(0)} %</td><td>${r.n ? fmtMs(r.err) : '—'}</td></tr>`).join('');

  // Mains
  const hand = h => { const g = L.filter(n => n.hand === h); return { acc: mean(g.map(n => n.score)), err: mean(g.filter(n => !n.miss).map(n => n.err)), n: g.length }; };
  const D = hand('D'), G = hand('G'), PD = hand('PD'), PG = hand('PG');
  const grp = f => { const g = L.filter(f), e = g.filter(n => !n.miss).map(n => n.err); return { acc: mean(g.map(n => n.score)), err: mean(e), sd: sd(e), n: g.length }; };
  const withC = grp(n => !n.muted), noC = grp(n => n.muted);
  const wrong = L.filter(n => n.wrong).length;

  // Conseils
  const tips = [];
  if (avg < -12) tips.push(`Tu <b>presses</b> en moyenne (${fmtMs(avg)}) : détends-toi et laisse venir le clic.`);
  else if (avg > 12) tips.push(`Tu <b>traînes</b> en moyenne (${fmtMs(avg)}) : anticipe un peu le geste.`);
  if (spread > 35) tips.push(`Régularité faible (±${spread.toFixed(0)} ms) : baisse le tempo de 5 BPM pour stabiliser.`);
  const worst = byPos.filter(r => r.n >= 2).sort((a, b) => Math.abs(b.err) - Math.abs(a.err))[0];
  if (worst && Math.abs(worst.err) > 20) tips.push(`Point faible : <b>${posName(worst.p)}</b>, toujours ${worst.err < 0 ? 'en avance' : 'en retard'} (${fmtMs(worst.err)}).`);
  if (D.n >= 4 && G.n >= 4 && Math.abs(D.acc - G.acc) > 10) {
    const weak = D.acc < G.acc ? 'droite' : 'gauche';
    tips.push(`Main <b>${weak}</b> moins précise (${Math.min(D.acc, G.acc).toFixed(0)} % contre ${Math.max(D.acc, G.acc).toFixed(0)} %) : travaille-la seule quelques minutes.`);
  }
  if (wrong > L.length * .2) tips.push(`${wrong} frappes avec le mauvais son : vérifie Basse/Tonique, ou relance l’apprentissage.`);
  if (cnt('RATÉ') > L.length * .2) tips.push(`${cnt('RATÉ')} notes ratées : si tu as bien joué, baisse le seuil du micro.`);
  if (noC.n >= 4) {
    const drift = noC.err - withC.err;
    if (Math.abs(drift) > 15) tips.push(`Sans clic, tu <b>${drift < 0 ? 'accélères' : 'ralentis'}</b> (${fmtMs(noC.err)} contre ${fmtMs(withC.err)} avec clic) : compte les temps dans ta tête.`);
    else if (noC.acc >= 80) tips.push(`Tempo intérieur solide : ${noC.acc.toFixed(0)} % sans clic. Essaie un réglage avec plus de silence.`);
  }
  // --- Force des frappes (micro uniquement ; mesure relative, en dB, comparée au même type de son) ---
  let forceHtml = '';
  const F = L.filter(n => n.pk > 0 && !n.miss);
  if (F.length >= 8) {
    const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1), sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))); };
    const db = n => 20 * Math.log10(n.pk), tm = {};
    for (const ty of ['bass', 'tone', 'any']) tm[ty] = mean(F.filter(n => n.type === ty).map(db));
    const R = F.map(n => ({ ...n, d: db(n) - tm[n.type] }));
    const normal = R.filter(n => n.v > .7 && n.v < .95), reg = sd((normal.length >= 4 ? normal : R).map(n => n.d));
    const accN = R.filter(n => n.v >= .95), oth = R.filter(n => n.v < .95);
    const accDiff = accN.length >= 2 && oth.length >= 4 ? mean(accN.map(n => n.d)) - mean(oth.map(n => n.d)) : null;
    const Dd = R.filter(n => n.hand === 'D'), Gd = R.filter(n => n.hand === 'G');
    const hDiff = Dd.length >= 4 && Gd.length >= 4 ? mean(Dd.map(n => n.d)) - mean(Gd.map(n => n.d)) : null;
    const regTxt = reg < 2.5 ? '✅ Très régulière' : reg < 4.5 ? '🟡 Correcte' : '🟠 Irrégulière';
    if (reg >= 4.5) tips.push(`Force <b>irrégulière</b> (±${reg.toFixed(1)} dB) : frappe toujours depuis la même hauteur et laisse la main rebondir.`);
    let accTxt = '—';
    if (accDiff != null) {
      accTxt = accDiff >= 3 ? `✅ Bien marqués (+${accDiff.toFixed(1)} dB)` : accDiff >= 1 ? `🟡 Peu marqués (+${accDiff.toFixed(1)} dB)` : `🟠 Absents (${accDiff >= 0 ? '+' : ''}${accDiff.toFixed(1)} dB)`;
      if (accDiff < 3) tips.push(`Les <b>accents</b> (marqués ›) ne ressortent pas assez : lève la main plus haut sur ces notes, joue les autres plus bas. À la batterie, c'est ce qui fait sonner un groove.`);
    }
    let handTxt = '—';
    if (hDiff != null) {
      handTxt = Math.abs(hDiff) < 1.5 ? '✅ Équilibrées' : `Main ${hDiff > 0 ? 'gauche' : 'droite'} plus faible (−${Math.abs(hDiff).toFixed(1)} dB)`;
      if (Math.abs(hDiff) >= 2.5) tips.push(`Ta main <b>${hDiff > 0 ? 'gauche' : 'droite'}</b> frappe moins fort (−${Math.abs(hDiff).toFixed(1)} dB) : fais quelques minutes avec cette main seule, à volume égal.`);
    }
    forceHtml = `<h4>Force des frappes</h4>
    <table><tbody><tr><td>Régularité</td><td>${regTxt} · ±${reg.toFixed(1)} dB</td></tr><tr><td>Accents</td><td>${accTxt}</td></tr><tr><td>Main D / G</td><td>${handTxt}</td></tr></tbody></table>
    <p class="hint">Mesure relative au micro : garde-le à la même place pendant la séance.</p>`;
  }
  if (PD.n >= 4 && D.n >= 4 && PD.acc < D.acc - 12) tips.push(`Ton <b>pied droit</b> est moins précis que tes mains (${PD.acc.toFixed(0)} % contre ${D.acc.toFixed(0)} %) : joue les pieds seuls quelques mesures, en comptant à voix haute.`);
  if (PG.n >= 4 && PG.acc < 70) tips.push(`<b>Charleston au pied</b> à ${PG.acc.toFixed(0)} % : pose le talon et frappe avec la pointe, sans lever toute la jambe.`);
  if (acc >= 88 && !tips.length) tips.push('Excellente séance ! Monte de 5 BPM ou passe au niveau suivant.');
  if (!tips.length) tips.push('Bonne base : rejoue cet exercice pour enchaîner 8 mesures à ≥ 88 %.');

  $('sumBody').innerHTML = `
    <div class="sum-kpi">
      <div><b style="color:${acc >= 88 ? '#3ddc84' : acc >= 70 ? '#ffd43b' : '#ff922b'}">${acc.toFixed(0)} %</b><span>précision</span></div>
      <div><b>${errs.length ? fmtMs(avg) : '—'}</b><span>écart moyen</span></div>
      <div><b>±${spread.toFixed(0)} ms</b><span>régularité</span></div>
      <div><b>${S.sessionScores.length}</b><span>mesures · ${mins} min</span></div>
    </div>
    <p class="sum-sub">${S.ex.name} · ${(b => b.length > 3 ? b[0] + ' → ' + b[b.length - 1] : b.join(' → '))([...new Set(L.map(n => n.bpm))])} BPM</p>
    ${S.unlockMsg || ''}
    <div class="sumxp">⚡ <b>+${S.sessionXP} XP</b> · Score <b>${S.score}</b> · Combo max <b>${S.maxCombo}</b></div>
    <h4>Conseils</h4><ul class="tips">${tips.map(t => `<li>${t}</li>`).join('')}</ul>
    <h4>Répartition</h4>${dist}
    <h4>Écarts au clic</h4>${histo}
    <h4>Par position dans la mesure</h4>
    <table><thead><tr><th>Position</th><th>Précision</th><th>Écart moyen</th></tr></thead><tbody>${posRows}</tbody></table>
    ${noC.n ? `<h4>Avec clic / sans clic</h4>
    <table><thead><tr><th></th><th>Précision</th><th>Écart moyen</th><th>Régularité</th></tr></thead><tbody>
      <tr><td>🔊 Avec clic</td><td>${withC.acc.toFixed(0)} %</td><td>${fmtMs(withC.err)}</td><td>±${withC.sd.toFixed(0)} ms</td></tr>
      <tr><td>🔇 Sans clic</td><td>${noC.acc.toFixed(0)} %</td><td>${fmtMs(noC.err)}</td><td>±${noC.sd.toFixed(0)} ms</td></tr>
    </tbody></table>` : ''}
    <h4>Main droite / gauche</h4>
    <table><tbody>
      <tr><td>Droite (D)</td><td>${D.n ? D.acc.toFixed(0) + ' %' : '—'}</td><td>${D.n ? fmtMs(D.err) : '—'}</td></tr>
      <tr><td>Gauche (G)</td><td>${G.n ? G.acc.toFixed(0) + ' %' : '—'}</td><td>${G.n ? fmtMs(G.err) : '—'}</td></tr>
      ${PD.n ? `<tr><td>Pied droit (grosse caisse)</td><td>${PD.acc.toFixed(0)} %</td><td>${fmtMs(PD.err)}</td></tr>` : ''}
      ${PG.n ? `<tr><td>Pied gauche (charleston)</td><td>${PG.acc.toFixed(0)} %</td><td>${fmtMs(PG.err)}</td></tr>` : ''}
    </tbody></table>${forceHtml}`;
  $('dlgSum').showModal();
}

// ---------- Vue partition de batterie ----------
// Notation standard : charleston = croix au-dessus de la portée, caisse claire = 3e interligne, grosse caisse = 1er interligne.
function drawStaff({ now, x, W, H, hitX, sp, y0, yTone, yBass, yAny }) {
  const ink = '#e7ebf0';
  g.fillStyle = '#f4efe3'; g.globalAlpha = .04; g.fillRect(0, y0 - sp * 4, W, sp * 11); g.globalAlpha = 1;
  // lignes de portée
  g.strokeStyle = '#c9d1db88'; g.lineWidth = 1;
  for (let i = 0; i < 5; i++) { const y = y0 + i * sp; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  // barres de mesure + numéros de temps
  g.font = '600 11px -apple-system,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const n of S.notes) if (n.grid && !n.muted) {
    const X = x(n.time); if (X < -20 || X > W + 20) continue;
    if (n.strong) { g.strokeStyle = ink; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X - sp * .9, y0); g.lineTo(X - sp * .9, y0 + 4 * sp); g.stroke(); }
    const m = S.measures.find(mm => mm.idx === n.measure);
    const beat = m ? Math.round((n.time - m.start) / (60 / m.bpm)) + 1 : '';
    g.fillStyle = '#8b95a3'; g.fillText(beat, X, y0 - sp * 4.2);
  }
  // clé de percussion + signature (fixes, à gauche)
  const BOX = 150;                                          // zone fixe : clé, signature, instruments
  g.fillStyle = '#0a0d11'; g.fillRect(0, y0 - sp * 2, BOX, sp * 8);
  g.strokeStyle = '#c9d1db88'; g.lineWidth = 1;
  for (let i = 0; i < 5; i++) { const y = y0 + i * sp; g.beginPath(); g.moveTo(0, y); g.lineTo(BOX, y); g.stroke(); }
  g.fillStyle = ink; g.fillRect(8, y0 + sp, 4, sp * 2); g.fillRect(15, y0 + sp, 4, sp * 2);
  const [num, den] = S.sig.split('/');
  g.font = `800 ${sp * 2}px Georgia,serif`; g.fillText(num, 40, y0 + sp); g.fillText(den, 40, y0 + sp * 3);
  // noms des instruments
  g.textAlign = 'right'; g.font = '600 12px -apple-system,sans-serif';
  g.fillStyle = '#c9d1db'; g.fillText('Charleston ✕', BOX - 6, yAny);
  g.fillStyle = '#4dabf7'; g.fillText('Caisse claire', BOX - 6, yTone);
  g.fillStyle = '#da77f2'; g.fillText('Grosse caisse', BOX - 6, yBass);
  if (S.ex.feet) { g.fillStyle = '#35e0d0'; g.fillText('Charleston pied ✕', BOX - 6, y0 + sp * 5); }
  g.textAlign = 'left';

  // notes visibles, groupées pour les ligatures
  const vis = S.notes.filter(n => !n.grid && !(n.muted && !n.result)).filter(n => { const X = x(n.time); return X > BOX + 8 && X < W + 40; });
  const stemTop = y0 - sp * 2.6, groups = new Map();
  const beams = n => n.sig === '6/8' ? (n.dur <= .5 ? 2 : 1) : (n.dur >= 1 ? 0 : n.dur >= .3 ? 1 : 2);
  for (const n of vis) {
    const X = x(n.time);
    const kit = n.kit || [n.type === 'bass' ? 'bd' : n.type === 'tone' ? 'sn' : 'hh'];
    const KY = { hh: yAny, sn: yTone, tom: (yTone + yBass) / 2, bd: yBass, hf: y0 + sp * 5 }, KC = { hh: ink, sn: '#4dabf7', tom: '#b197fc', bd: '#da77f2', hf: '#35e0d0' };
    let y = 0;
    for (const k of kit) {                                    // une tête par instrument joué ensemble
      const ky = KY[k], col = n.result ? n.result.color : KC[k]; y = Math.max(y, ky);
      g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 2;
      if (k === 'hh' || k === 'hf') { const r = sp * .45; g.beginPath(); g.moveTo(X - r, ky - r); g.lineTo(X + r, ky + r); g.moveTo(X + r, ky - r); g.lineTo(X - r, ky + r); g.stroke(); }
      else { g.save(); g.translate(X, ky); g.rotate(-.35); g.beginPath(); g.ellipse(0, 0, sp * .62, sp * .42, 0, 0, 7); g.fill(); g.restore(); }
    }
    if (n.foot) {                                             // pieds : hampe vers le bas, nom du pied
      g.strokeStyle = n.result ? n.result.color : '#8e93c0'; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(X - sp * .55, y + sp * .15); g.lineTo(X - sp * .55, y0 + sp * 7); g.stroke();
      g.fillStyle = n.type === 'kick' ? '#ff9a3c' : '#35e0d0'; g.font = '700 11px -apple-system,sans-serif'; g.textAlign = 'center';
      g.fillText(n.hand, X, y0 + sp * 7.8); g.textAlign = 'left';
      continue;
    }
    if (n.grace) {                                            // flam : petite note d'appui barrée
      const gx = X - sp * 1.3, gy = yTone; g.fillStyle = ink; g.strokeStyle = ink; g.lineWidth = 1.2;
      g.save(); g.translate(gx, gy); g.rotate(-.35); g.beginPath(); g.ellipse(0, 0, sp * .38, sp * .26, 0, 0, 7); g.fill(); g.restore();
      g.beginPath(); g.moveTo(gx + sp * .35, gy); g.lineTo(gx + sp * .35, gy - sp * 2); g.moveTo(gx - sp * .1, gy - sp * .9); g.lineTo(gx + sp * .8, gy - sp * 1.6); g.stroke();
    }
    g.strokeStyle = n.result ? n.result.color : ink;
    // hampe vers le haut, depuis la tête la plus basse
    g.lineWidth = 1.6; g.beginPath(); g.moveTo(X + sp * .55, y - sp * .15); g.lineTo(X + sp * .55, stemTop); g.stroke();
    // main sous la portée
    g.fillStyle = n.hand === 'D' ? '#ffb347' : n.hand === 'G' ? '#8b95a3' : '#3ddc84'; g.font = '700 12px -apple-system,sans-serif'; g.textAlign = 'center';
    g.fillText(n.hand, X, y0 + sp * 6.2);
    if (n.v >= .95 && S.ex.group === 'Rudiments') { g.fillStyle = '#ffdf8e'; g.font = `800 ${sp}px Georgia,serif`; g.fillText('>', X, stemTop - sp * .9); }
    g.textAlign = 'left';
    const k = n.measure + ':' + (n.sig === '6/8' ? Math.floor(n.pos / 3) : Math.floor(n.pos));
    if (!groups.has(k)) groups.set(k, []); groups.get(k).push(n);
  }
  // ligatures (ou crochets pour une note isolée)
  g.fillStyle = ink;
  for (const grp of groups.values()) {
    const nb = Math.max(...grp.map(beams)); if (!nb) continue;
    const xs = grp.map(n => x(n.time) + sp * .55);
    for (let b = 0; b < nb; b++) {
      const y = stemTop + b * sp * .55;
      if (grp.length > 1) g.fillRect(xs[0], y, xs[xs.length - 1] - xs[0] + 1.6, sp * .35);
      else { g.strokeStyle = ink; g.lineWidth = 2; g.beginPath(); g.moveTo(xs[0], y); g.quadraticCurveTo(xs[0] + sp, y + sp * .6, xs[0] + sp * .6, y + sp * 1.6); g.stroke(); }
    }
  }
}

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
  if (S.running && S.combo >= 5) {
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

renderExList(); syncUI(); requestAnimationFrame(draw);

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

// ---------- Éditeur de rythmes ----------
const ROWS = [{ type: 'tone', label: 'Tonique / Claquée', cls: 'tone' }, { type: 'any', label: 'Frappe libre (charleston)', cls: 'any' }, { type: 'bass', label: 'Basse', cls: 'bass' }];
const RES = { '4/4': [[2, 'Croches'], [4, 'Doubles croches'], [3, 'Triolets']], '6/8': [[1, 'Croches'], [2, 'Doubles croches']] };
let ED = null;   // rythme en cours d'édition : { id, name, sig, res, nbars, cells: [ {type, hand} | null ] }

function customToExercise(c) {
  const steps = beatsPerMeasureOf(c.sig) * c.res, bars = [];
  for (let b = 0; b < c.nbars; b++) {
    const notes = [];
    for (let i = 0; i < steps; i++) { const x = c.cells[b * steps + i]; if (x) notes.push({ t: i / c.res, type: x.type, hand: x.hand }); }
    bars.push(notes);
  }
  const n = c.cells.filter(Boolean).length;
  return { id: c.id, group: 'Mes rythmes', name: c.name, desc: `${c.sig} · ${c.nbars} mesure${c.nbars > 1 ? 's' : ''} · ${n} frappes`, sig: c.sig, sub: 1, bars, custom: c };
}
function beatsPerMeasureOf(sig) { return sig === '6/8' ? 6 : 4; }
function loadCustom() {
  for (let i = EXERCISES.length - 1; i >= 0; i--) if (EXERCISES[i].custom) EXERCISES.splice(i, 1);
  const at = EXERCISES.findIndex(e => e.id === 'free');
  EXERCISES.splice(at, 0, ...(store.custom || []).map(customToExercise));
}

function openEditor(c) {
  ED = c ? JSON.parse(JSON.stringify(c)) : { id: 'c' + Date.now().toString(36), name: 'Mon rythme', sig: '4/4', res: 2, nbars: 1, cells: [] };
  $('edName').value = ED.name; $('edSig').value = ED.sig; $('edBars').value = ED.nbars;
  $('edDelete').hidden = !c; $('edMsg').textContent = '';
  fillRes(); drawGrid(); $('dlgEditor').showModal();
}
function fillRes() {
  $('edRes').innerHTML = RES[ED.sig].map(([v, l]) => `<option value="${v}">${l}</option>`).join('');
  if (!RES[ED.sig].some(([v]) => v === ED.res)) ED.res = RES[ED.sig][0][0];
  $('edRes').value = ED.res;
}
function resizeCells() { const n = beatsPerMeasureOf(ED.sig) * ED.res * ED.nbars; ED.cells = Array.from({ length: n }, (_, i) => ED.cells[i] || null); }
function drawGrid() {
  resizeCells();
  const per = beatsPerMeasureOf(ED.sig) * ED.res, n = per * ED.nbars;
  const g = $('edGrid'); g.style.setProperty('--cols', n);
  let h = '<div class="edlbl"></div>';
  for (let i = 0; i < n; i++) {
    const k = i % per, beat = Math.floor(k / ED.res) + 1, sub = k % ED.res;
    const lab = sub === 0 ? beat : ED.res === 2 ? '&' : ED.res === 3 ? '·' : ['', 'e', '&', 'a'][sub];
    h += `<div class="edhead${sub === 0 ? ' beat' : ''}${k === 0 && i ? ' bar' : ''}">${lab}</div>`;
  }
  for (const r of ROWS) {
    h += `<div class="edlbl ${r.cls}">${r.label}</div>`;
    for (let i = 0; i < n; i++) {
      const c = ED.cells[i], on = c && c.type === r.type, k = i % per;
      h += `<button class="edcell ${r.cls}${on ? ' on' : ''}${k % ED.res === 0 ? ' beat' : ''}${k === 0 && i ? ' bar' : ''}" data-i="${i}" data-t="${r.type}" aria-label="${r.label} pas ${i + 1}">${on ? c.hand : ''}</button>`;
    }
  }
  g.innerHTML = h;
}
$('edGrid').onclick = e => {
  const b = e.target.closest('.edcell'); if (!b) return;
  const i = +b.dataset.i, t = b.dataset.t, c = ED.cells[i];
  // vide → D → G → vide ; une seule frappe par pas (le micro n'entend qu'un son à la fois)
  if (!c || c.type !== t) ED.cells[i] = { type: t, hand: (c && c.type !== t) ? c.hand : (i % 2 ? 'G' : 'D') };
  else if (c.hand === 'D') c.hand = 'G'; else if (c.hand === 'G') c.hand = 'D+G'; else ED.cells[i] = null;
  drawGrid();
};
$('edSig').onchange = e => { ED.sig = e.target.value; ED.cells = []; fillRes(); drawGrid(); };
$('edRes').onchange = e => {                                    // garde les frappes qui tombent encore sur la grille
  const old = ED.res, nr = +e.target.value, per0 = beatsPerMeasureOf(ED.sig) * old, per1 = beatsPerMeasureOf(ED.sig) * nr, cells = [];
  ED.cells.forEach((c, i) => { if (!c) return; const bar = Math.floor(i / per0), pos = (i % per0) / old * nr; if (Number.isInteger(Math.round(pos * 1000) / 1000)) cells[bar * per1 + Math.round(pos)] = c; });
  ED.res = nr; ED.cells = cells; drawGrid();
};
$('edBars').onchange = e => { ED.nbars = +e.target.value; drawGrid(); };
$('edClear').onclick = () => { ED.cells = []; drawGrid(); };
$('edCancel').onclick = () => $('dlgEditor').close();
$('edSave').onclick = () => {
  ED.name = $('edName').value.trim().slice(0, 40) || 'Mon rythme';
  const n = ED.cells.filter(Boolean).length;
  if (n < 2) { $('edMsg').textContent = 'Place au moins 2 frappes dans la grille.'; return; }
  const list = store.custom = store.custom || [], i = list.findIndex(c => c.id === ED.id);
  if (i >= 0) list[i] = ED; else list.push(ED);
  saveStore(); loadCustom();
  const was = S.running; if (was) stop();
  S.ex = EXERCISES.find(e => e.id === ED.id); S.sig = S.ex.sig; S.sub = S.ex.sub;
  syncUI(); renderExList(); $('dlgEditor').close();
};
$('edDelete').onclick = () => {
  if (!confirm(`Supprimer « ${ED.name} » ?`)) return;
  store.custom = (store.custom || []).filter(c => c.id !== ED.id); saveStore();
  if (S.ex.id === ED.id) { if (S.running) stop(); S.ex = EXERCISES[0]; }
  loadCustom(); syncUI(); renderExList(); $('dlgEditor').close();
};
loadCustom(); renderExList();

// ---------- Mode diagnostic ----------
// Journal de tout ce que le micro capte : frappes, frappes « presque » détectées, doubles détections.
S.diag = [];
const DOUBLE_MS = 150;
function diagAdd(e) {
  e.clic = e.res === 'clic métronome ignoré';
  const prev = [...S.diag].reverse().find(x => !x.near && !x.clic);
  if (!e.near && prev) e.gap = (e.t - prev.t) * 1000;
  if (e.clic) delete e.gap;
  e.double = !e.near && !e.clic && e.gap != null && e.gap < DOUBLE_MS;
  S.diag.push(e); if (S.diag.length > 300) S.diag.shift();
  if ($('diag').open) renderDiag();
}
function diagStats() {
  const hits = S.diag.filter(e => !e.near && !e.clic), near = S.diag.filter(e => e.near), clics = S.diag.filter(e => e.clic);
  const pct = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length * 100) : null;
  const bass = hits.filter(e => e.kind === 'bass'), tone = hits.filter(e => e.kind === 'tone');
  const tips = [];
  const dbl = hits.filter(e => e.double).length;
  if (clics.length >= 3) tips.push(`Le micro entend le clic du métronome (${clics.length} fois, ignoré) : mets un casque ou baisse le volume du clic.`);
  if (dbl >= 2 && dbl > hits.length * .1) tips.push(`${dbl} doubles détections (moins de ${DOUBLE_MS} ms d’écart) : augmente le temps mort (actuellement ${S.cool} ms) ou le seuil.`);
  if (near.length >= 3 && near.length > hits.length * .2) tips.push(`${near.length} frappes juste sous le seuil : baisse le seuil (actuellement ${(+S.th).toFixed(2)}) si ce sont de vraies frappes.`);
  const pks = hits.map(e => e.pk).sort((a, b) => a - b);
  if (pks.length >= 5 && pks[Math.floor(pks.length * .2)] > S.th * 4) tips.push('Tes frappes dépassent largement le seuil : tu peux le monter pour ignorer les bruits de la pièce.');
  if (bass.length >= 3 && tone.length >= 3) {
    const mb = pct(bass.map(e => e.ratio)), mt = pct(tone.map(e => e.ratio));
    if (mb - mt < 15) tips.push(`Basses (${mb} % graves) et toniques (${mt} %) proches : relance « Apprendre Basse / Tonique » ou coche « Ignorer la hauteur ».`);
  } else if (hits.length >= 6 && (!bass.length || !tone.length)) tips.push(`Toutes les frappes sont classées « ${bass.length ? 'Basse' : 'Tonique'} » : ajuste le curseur Équilibre Basse/Aigu (${S.bal}).`);
  const out = hits.filter(e => e.res === 'hors temps').length;
  if (out >= 3 && out > hits.length * .2) tips.push(`${out} frappes hors temps : bruit capté (clic dans le micro ? mets un casque) ou latence à recalibrer.`);
  if (!tips.length && hits.length >= 8) tips.push('✔ Détection saine : rien d’anormal.');
  return { hits: hits.length, near: near.length, clics: clics.length, dbl, mb: pct(bass.map(e => e.ratio)), mt: pct(tone.map(e => e.ratio)), tips };
}
function renderDiag() {
  const st = diagStats(), t0 = S.diag[0]?.t || 0;
  $('diagStats').innerHTML = `<b>${st.hits}</b> frappes · <b>${st.near}</b> presque · <b>${st.dbl}</b> doubles · <b>${st.clics}</b> clics captés · graves moyens : basse <b>${st.mb ?? '—'} %</b>, tonique <b>${st.mt ?? '—'} %</b>`;
  $('diagTips').innerHTML = st.tips.map(t => `<li>${esc(t)}</li>`).join('') || '<li>Frappe quelques coups pour voir le diagnostic.</li>';
  $('diagBody').innerHTML = S.diag.slice(-14).reverse().map(e => `<tr class="${e.near ? 'near' : e.double ? 'dbl' : ''}">
    <td>${((e.t - t0)).toFixed(2)} s</td><td>${e.pk.toFixed(2)}</td>
    <td>${e.near ? '—' : Math.round(e.ratio * 100) + ' %'}</td>
    <td>${e.near ? 'sous le seuil' : e.clic ? 'clic' : e.kind === 'bass' ? 'Basse' : 'Tonique'}</td>
    <td>${e.gap != null ? Math.round(e.gap) + ' ms' : '—'}${e.double ? ' ⚠' : ''}</td>
    <td>${esc(e.res || '')}</td></tr>`).join('');
}
$('diag').addEventListener('toggle', () => $('diag').open && renderDiag());
$('diagClear').onclick = () => { S.diag = []; renderDiag(); };
$('diagCopy').onclick = async () => {
  const st = diagStats(), t0 = S.diag[0]?.t || 0;
  const txt = [`Diagnostic Djembé Coach — ${new Date().toLocaleString('fr-FR')}`,
    `Réglages : seuil ${(+S.th).toFixed(2)}, temps mort ${S.cool} ms, équilibre ${S.bal}, latence ${S.latency} ms, hauteur ${S.ignorePitch ? 'ignorée' : 'utilisée'}`,
    `Frappes ${st.hits}, presque ${st.near}, doubles ${st.dbl}, graves basse ${st.mb ?? '—'} %, tonique ${st.mt ?? '—'} %`,
    ...st.tips.map(t => '- ' + t), '', 'temps;volume;graves;son;écart;résultat',
    ...S.diag.map(e => [(e.t - t0).toFixed(3), e.pk.toFixed(3), e.near ? '' : Math.round(e.ratio * 100), e.near ? 'sous seuil' : e.kind, e.gap != null ? Math.round(e.gap) : '', e.res || ''].join(';'))].join('\n');
  // Le texte reste aussi affiché dans une zone sélectionnable, au cas où le navigateur refuse la copie.
  const ta = $('diagText'); ta.hidden = false; ta.value = txt; ta.focus(); ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch {}
  if (!ok) try { await navigator.clipboard.writeText(txt); ok = true; } catch {}
  $('diagMsg').textContent = ok ? `✔ Rapport copié (${S.diag.length} lignes) : colle-le dans la conversation avec Claude.`
    : '⚠ Copie automatique refusée : le texte est sélectionné ci-dessus, fais Cmd+C.';
};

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
const campPath = () => EXERCISES.filter(e => e.id !== 'free' && !e.custom);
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

// ---------- Instruments : même méthode (grave / aigu), sons, noms et réglage de détection propres ----------
const INSTRUMENTS = {
  djembe:   { name: 'Djembé', low: 'Basse', high: 'Tonique / Claquée', split: 200 },
  cajon:    { name: 'Cajón', low: 'Basse (centre)', high: 'Claquée (bord)', split: 180,
    snd: { bass: { f0: 130, f1: 72, dec: .26, peak: .9, noiseF: 450, noiseAmt: .9, noiseDec: .04 },
           tone: { f0: 420, f1: 380, dec: .06, peak: .3, noiseF: 3200, noiseQ: .7, noiseAmt: 2.6, noiseDec: .13 } } },          // timbre du bord : bruit = cordes de snare
  darbouka: { name: 'Darbouka', low: 'Doum', high: 'Tek / Ka', split: 260,
    snd: { bass: { f0: 170, f1: 95, dec: .5, peak: .85, noiseF: 600, noiseAmt: .3, noiseDec: .02, partials: [[1.5, .25, .3]] },
           tone: { f0: 950, f1: 880, dec: .06, peak: .35, noiseF: 5500, noiseQ: 1.2, noiseAmt: 1.8, noiseDec: .035, partials: [[1.7, .3, .04]] } } },
  congas:   { name: 'Congas', low: 'Basse (paume)', high: 'Ouvert / Claqué', split: 220,
    snd: { bass: { f0: 120, f1: 82, dec: .22, peak: .85, noiseF: 350, noiseAmt: .5, noiseDec: .03 },
           tone: { f0: 280, f1: 255, dec: .38, peak: .6, noiseF: 1400, noiseAmt: .5, noiseDec: .02, partials: [[1.52, .4, .25], [2.3, .15, .12]] },
           slap: { f0: 600, f1: 520, dec: .06, peak: .3, noiseF: 2800, noiseQ: .9, noiseAmt: 2.2, noiseDec: .06 } } },
  pad:      { name: 'Pad d’entraînement', low: 'Frappe', high: 'Frappe', split: 200, single: true,
    snd: { tone: { f0: 900, f1: 700, dec: .03, peak: .3, noiseF: 2400, noiseQ: .8, noiseAmt: 1.6, noiseDec: .025 } } },
  drums:    { name: 'Batterie (kit)', low: 'Grosse caisse', high: 'Caisse claire / Charleston', split: 150,
    snd: { bass: { f0: 140, f1: 50, dec: .35, peak: .95, noiseF: 3000, noiseQ: 1.5, noiseAmt: .25, noiseDec: .012 },
           tone: { f0: 200, f1: 185, dec: .12, peak: .4, noiseF: 1900, noiseQ: .7, noiseAmt: 2.4, noiseDec: .17 } } },
};
function instr() { return INSTRUMENTS[S.instrument] || INSTRUMENTS.djembe; }
function playProfile(ctx, t, v, P) { drumHit(ctx, t, S.djBus, { ...P, vel: v, peak: P.peak * (.25 + .75 * v) }); }
function applyInstrument() {
  const I = instr();
  $('padTone').firstChild.textContent = I.single ? 'FRAPPE' : I.high.split(' ')[0].toUpperCase();
  $('padBass').firstChild.textContent = I.single ? 'FRAPPE' : I.low.split(' ')[0].toUpperCase();
  $('instrument').value = S.instrument;
  $('instrHint').innerHTML = I.single ? 'Un seul son : la hauteur est ignorée, seul le placement est noté.'
    : `Son grave = <b>${esc(I.low)}</b> (→ grosse caisse) · son aigu = <b>${esc(I.high)}</b> (→ caisse claire). Dans les exercices, « Basse » = grave et « Tonique » = aigu.`;
  sendDetector();
}
$('instrument').onchange = e => {
  S.balBy = S.balBy || {}; S.balBy[S.instrument] = S.bal;
  S.instrument = e.target.value;
  const I = instr();
  S.bal = S.balBy[S.instrument] ?? .55; $('bal').value = S.bal; $('balVal').textContent = S.bal.toFixed(2);
  if (I.single) S.ignorePitch = true; else if (S.ignoreBy?.[S.instrument] == null) S.ignorePitch = false;
  $('ignorePitch').checked = S.ignorePitch;
  saveSettings(); applyInstrument();
  $('learnMsg').textContent = I.single ? '' : `Nouvel instrument : relance « Apprendre » pour régler la séparation ${I.low} / ${I.high}.`;
};
applyInstrument();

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

// ---------- Son sur téléphone : déverrouillage au premier toucher, mode silencieux iPhone ----------
function unlockAudio() {
  const ctx = ensureCtx();
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}   // iPhone : joue même en mode silencieux
  try { const b = ctx.createBuffer(1, 1, ctx.sampleRate), src = ctx.createBufferSource(); src.buffer = b; src.connect(ctx.destination); src.start(0); } catch {}
  if (ctx.state !== 'running') ctx.resume();
}
['pointerdown', 'touchend', 'keydown'].forEach(ev => addEventListener(ev, function once() { unlockAudio(); removeEventListener(ev, once, true); }, true));
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.ctx && S.ctx.state !== 'running') S.ctx.resume(); });
function showSoundHelp() {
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
function calibAll(say, done) {
  if (S.running) stop();
  if (!S.micOn) { say('⚠ Active d’abord le micro.'); return; }
  const noise = [], bass = [], tone = [], N = 4, I = instr();
  S.wiz = { onLevel: l => noise.push(l) };
  say('🤫 Silence total pendant 3 secondes…');
  setTimeout(() => {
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
    S.wiz = { onHit: (r, pk) => {
      const toBass = bass.length < need; (toBass ? bass : tone).push({ r, pk });
      S.flashes.push({ kind: toBass ? 'bass' : 'tone', at: performance.now() }); navigator.vibrate?.(20);
      if (bass.length >= need && (I.single || tone.length >= N)) finish(); else step();
    } };
    setTimeout(() => { if (S.wiz?.onHit) { S.wiz = null; say('✖ Pas assez de frappes entendues. Rapproche le micro (30–50 cm) et recommence.'); done?.(false); } }, 30000);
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
    <button id="wzGo" class="big primary">▶ Commencer</button>`);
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
  if (b.id === 'wzHeard2' || b.id === 'wzNext' || b.id === 'wzSkip') wzStep(3);
  if (b.id === 'wzMic') {
    b.disabled = true; if (!S.micOn) await toggleMic();
    if (!S.micOn) { $('wzMsg').innerHTML = '✖ Micro refusé ou indisponible. Autorise le micro dans le navigateur, ou passe cette étape.'; b.disabled = false; return; }
    calibAll(t => $('wzMsg').innerHTML = t, ok => { b.disabled = false; b.textContent = ok ? '🔁 Recalibrer' : '🔁 Réessayer'; if (ok) $('wzMsg').insertAdjacentHTML('beforeend', '<br><button id="wzNext" class="big primary">Suivant</button>'); });
  }
  if (b.id === 'wzGo') { store.welcomed = true; saveStore(); $('dlgWelcome').close(); campGo('n1'); }
};
$('wzClose').onclick = () => { store.welcomed = true; saveStore(); if (S.wiz) S.wiz = null; $('dlgWelcome').close(); };
$('btnHelp').onclick = () => { wzStep(0); $('dlgWelcome').showModal(); };
if (!store.welcomed && !(store.history && Object.keys(store.history).length)) { wzStep(0); $('dlgWelcome').showModal(); }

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

