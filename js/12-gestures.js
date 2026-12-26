'use strict';
/* Djembé Coach — Schémas des gestes (basse, tonique, claquée). Consultables hors du jeu uniquement. */
// Dessins à l'échelle : peau de 30 cm = 140 unités, main d'environ 18 cm = 84 unités.
const SKIN_HAND = '#d9b48f', HAND_LINE = '#7a5a3e';
// Main droite vue de dessus. ky = hauteur des articulations (base des doigts), open = écart des doigts en degrés
function handTop(ky, open, contact, color) {
  const F = [[-15, 34], [-5, 40], [5, 38], [15, 30]].map(([dx, len], i) => {
    const a = (i - 1.5) * open * Math.PI / 180;
    return { x0: 100 + dx, y0: ky, x1: 100 + dx + Math.sin(a) * len, y1: ky - Math.cos(a) * len };
  });
  const seg = (f, w, c, from = 0) => `<line x1="${(f.x0 + (f.x1 - f.x0) * from).toFixed(1)}" y1="${(f.y0 + (f.y1 - f.y0) * from).toFixed(1)}" x2="${f.x1.toFixed(1)}" y2="${f.y1.toFixed(1)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  const thumb = { x0: 84, y0: ky + 30, x1: 66, y1: ky + 8 };
  const shape = (g, c) => `<line x1="100" y1="${ky + 44}" x2="100" y2="230" stroke="${c}" stroke-width="${26 + g}"/>`
    + `<rect x="${79.5 - g / 2}" y="${ky - 5 - g / 2}" width="${41 + g}" height="${53 + g}" rx="13" fill="${c}"/>`
    + seg(thumb, 10 + g, c) + F.map(f => seg(f, 9 + g, c)).join('');
  let mark = '';
  if (contact === 'palm') mark = `<rect x="83" y="${ky - 2}" width="34" height="44" rx="11" fill="${color}"/>` + F.map(f => seg(f, 5, color)).join('');
  if (contact === 'fingers') mark = F.map(f => seg(f, 6, color)).join('');
  if (contact === 'tips') mark = F.map(f => seg(f, 7, color, .82)).join('');
  return shape(2.5, HAND_LINE) + shape(0, SKIN_HAND) + `<g opacity=".85">${mark}</g>`;
}
function gestTop(g) {
  return `<svg viewBox="0 0 200 215" role="img" aria-label="${g.name}, vue de dessus : ${g.where}">
    <circle cx="100" cy="82" r="77" fill="#5b3a20"/><circle cx="100" cy="82" r="70" fill="#efe3cb"/>
    ${g.zone}${handTop(g.ky, g.open, g.contact, g.color)}</svg>`;
}
// Vue de côté : bord du fût à x = 130, joueur à droite
function gestSide(g) {
  const hand = (w, c) => `<path d="${g.arm}" fill="none" stroke="${c}" stroke-width="${w + 4}" stroke-linecap="round" stroke-linejoin="round"/><path d="${g.fing}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<svg viewBox="0 0 200 84" role="img" aria-label="${g.name}, vue de côté">
    <path d="M0 58H130L118 84H0Z" fill="#5b3a20"/><rect x="0" y="54" width="131" height="5" rx="2" fill="#efe3cb"/>
    ${hand(11, HAND_LINE)}${hand(8.5, SKIN_HAND)}
    <path d="${g.touch}" stroke="${g.color}" stroke-width="4" stroke-linecap="round" fill="none"/>
    <path d="M${g.up} 30V9m-6 7 6-7 6 7" stroke="#35e0d0" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
const GESTES = [
  { id: 'bass', name: 'Basse', snd: 'djBass', color: '#c23ff0', ky: 66, open: 2, contact: 'palm',
    zone: '<circle cx="100" cy="82" r="34" fill="#c23ff0" opacity=".28"/>', where: 'au centre de la peau',
    arm: 'M62 46L100 44L196 24', fing: 'M62 46L26 45', touch: 'M30 52H98', up: 62,
    lane: 'note violette, en bas', how: 'Main à plat, avec la paume. Laisse-la rebondir aussitôt.', sound: 'Grave et rond.', avoid: 'Laisser la main posée : le son s’étouffe.' },
  { id: 'tone', name: 'Tonique', snd: 'djTone', color: '#1f8fe8', ky: 150, open: 0, contact: 'fingers',
    zone: '<path d="M53 134A70 70 0 0 0 147 134L127 112A40 40 0 0 1 73 112Z" fill="#1f8fe8" opacity=".25"/>', where: 'au bord de la peau',
    arm: 'M136 45L160 43L196 34', fing: 'M136 47L84 47', touch: 'M84 53H128', up: 104,
    lane: 'note bleue, en haut', how: 'Doigts serrés et à plat, base des doigts sur le bord. Pouce écarté du fût.', sound: 'Clair, chantant, avec une note nette.', avoid: 'Frapper avec le bout des doigts seulement : le son claque.' },
  { id: 'slap', name: 'Claquée', snd: 'djSlap', color: '#1f8fe8', ky: 150, open: 9, contact: 'tips',
    zone: '<path d="M53 134A70 70 0 0 0 147 134L127 112A40 40 0 0 1 73 112Z" fill="#1f8fe8" opacity=".25"/>', where: 'au bord, comme la tonique',
    arm: 'M136 43L160 41L196 32', fing: 'M136 44Q104 34 84 48', touch: 'M80 53H90', up: 104,
    lane: 'note bleue, en haut', how: 'Main souple, doigts un peu ouverts : le bout des doigts fouette la peau.', sound: 'Sec, aigu, qui claque.', avoid: 'Forcer ou crisper la main : c’est la détente qui fait claquer.' },
];
function gestSelect(id) {
  document.querySelectorAll('#gestTabs button').forEach(b => { b.classList.toggle('primary', b.dataset.g === id); b.setAttribute('aria-pressed', b.dataset.g === id); });
  document.querySelectorAll('.gest').forEach(c => c.classList.toggle('sel', c.dataset.g === id));
}
function openGestes() {
  if (S.running) pauseGame();                                  // jamais par-dessus une partie en cours
  document.querySelectorAll('.gest-snd').forEach(b => { b.disabled = !!S.paused; });
  $('gestPause').hidden = !S.paused;
  gestSelect('bass'); $('dlgGest').showModal(); $('dlgGest').scrollTop = 0;
}
function gestPlay(snd) {
  unlockAudio();
  const prev = S.instrument; S.instrument = 'djembe';          // toujours le son du djembé dans ce guide
  try { const t = S.ctx.currentTime + .08; [0, .5, 1].forEach(d => INSTR[snd](S.ctx, t + d, .85)); } finally { S.instrument = prev; }
}
$('gestTabs').innerHTML = GESTES.map(g => `<button data-g="${g.id}">${g.name}</button>`).join('');
$('gestBody').innerHTML = GESTES.map(g => `<section class="gest" data-g="${g.id}" style="--gc:${g.id === 'bass' ? 'var(--bass)' : 'var(--tone)'}">
  <h4>${g.name} <small>${g.lane}</small></h4>
  <div class="gest-draw">${gestTop(g)}${gestSide(g)}</div>
  <p><b>Où :</b> ${g.where}.</p><p><b>Comment :</b> ${g.how}</p><p><b>Son :</b> ${g.sound}</p><p><b>À éviter :</b> ${g.avoid}</p>
  <button class="gest-snd wide" data-s="${g.snd}">🔊 Écouter le son</button></section>`).join('');
$('gestTabs').onclick = e => { const b = e.target.closest('button'); if (b) gestSelect(b.dataset.g); };
$('gestBody').onclick = e => { const b = e.target.closest('.gest-snd'); if (b && !b.disabled) gestPlay(b.dataset.s); };
$('dlgGest').addEventListener('keydown', e => e.stopPropagation());   // Espace, F et J ne lancent rien derrière la fenêtre
$('btnGest').onclick = openGestes;
$('gestClose').onclick = () => $('dlgGest').close();
