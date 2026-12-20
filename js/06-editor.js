'use strict';
/* Djembé Coach — Éditeur de rythmes et diagnostic */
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
