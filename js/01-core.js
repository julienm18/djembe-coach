'use strict';
/* Djembé Coach — Exercices et sauvegarde */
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
  // --- Défis (hors Campagne) : Survie et lecture à vue
  { id: 'sv1', group: 'Défis', extra: true, survival: true, name: '💀 Survie — Poum-Tchak', desc: '+2 BPM à chaque mesure. Une mesure sous 70 % = une vie perdue. 3 vies : jusqu’où iras-tu ?', sig: '4/4', sub: 1, bpm: 60, accel: { step: 2, max: 200 },
    notes: [{t:0,type:'bass',hand:'D',kit:['bd']},{t:1,type:'tone',hand:'G',kit:['sn']},{t:2,type:'bass',hand:'D',kit:['bd']},{t:3,type:'tone',hand:'G',kit:['sn']}] },
  { id: 'sv2', group: 'Défis', extra: true, survival: true, name: '💀 Survie — Croches', desc: 'Basse sur les temps, Tonique sur les « & ». +2 BPM par mesure, 3 vies', sig: '4/4', sub: 2, bpm: 60, accel: { step: 2, max: 200 },
    notes: [0,1,2,3].flatMap(b => [{ t: b, type: 'bass', hand: 'D', kit: ['bd'] }, { t: b + .5, type: 'tone', hand: 'G', kit: ['sn'] }]) },
  { id: 'lv1', group: 'Défis', extra: true, sight: 1, name: '👁️ Lecture à vue — Noires', desc: '4 mesures tirées au hasard à chaque partie : lis la partition et joue', sig: '4/4', sub: 1, bars: [[{t:0,type:'bass',hand:'D'}]] },
  { id: 'lv2', group: 'Défis', extra: true, sight: 2, name: '👁️ Lecture à vue — Croches', desc: 'Rythmes en croches tirés au hasard, nouveaux à chaque partie', sig: '4/4', sub: 2, bars: [[{t:0,type:'bass',hand:'D'}]] },
  { id: 'lv3', group: 'Défis', extra: true, sight: 3, name: '👁️ Lecture à vue — Doubles croches', desc: 'Le niveau expert : doubles croches au hasard', sig: '4/4', sub: 4, bars: [[{t:0,type:'bass',hand:'D'}]] },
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
const saveSettings = () => { store.settings = { th:S.th, cool:S.cool, latency:S.latency, ignorePitch:S.ignorePitch, bal:S.bal, vol:S.vol, accent:S.accent, loop:S.loop, mute:S.mute, view:S.view, clickSound:S.clickSound, voice:S.voice, accomp:S.accomp, accVol:S.accVol, fx:S.fx, guide:S.guide, guideMic:S.guideMic, djVol:S.djVol, feetMode:S.feetMode, instrument:S.instrument, balBy:S.balBy, songClick:S.songClick, songVol:S.songVol, songSpeed:S.songSpeed, micDevice:S.micDevice, songNotes:S.songNotes, songSig:S.songSig, touch:S.touch, coach:S.coach, simple:S.simple }; saveStore(); };
