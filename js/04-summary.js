'use strict';
/* Djembé Coach — Bilan de séance et partition */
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
