'use strict';
/* Djembé Coach — Instruments */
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
  $('btnGest').hidden = S.instrument !== 'djembe';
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
