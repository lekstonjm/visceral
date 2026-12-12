import { Game } from './game.js';
import { HumanController, endFrame, virtualPress, anyPressed } from './input.js';
import { AIController } from './ai.js';
import { initAudio } from './audio.js';
import { LETTERS, HERO, EPITAPHS } from './letters.js';

const $ = (id) => document.getElementById(id);
let game;
try {
  game = new Game($('view'));
} catch (err) {
  window.__report?.('Impossible de démarrer le rendu 3D : ' + (err?.message || err));
  // un jeu « vide » pour que le menu reste utilisable
  game = { on() {}, update() {}, render() {}, startDuel() {}, fighters: [], gore: { clearAll() {} }, score: [0, 0], cfg: { rounds: 2 } };
}
window.__game = game; // debug

const SAVE_KEY = 'reparations.progress';
const progress = () => +(localStorage.getItem(SAVE_KEY) || 0);
const setProgress = (n) => localStorage.setItem(SAVE_KEY, String(n));

let session = null; // { type:'campaign'|'free'|'versus', letter }

// ------------------------------------------------------------ écrans
function show(id) {
  for (const s of document.querySelectorAll('.screen')) s.classList.toggle('hidden', s.id !== id);
  $('hud').classList.toggle('hidden', id !== null);
  if (id === null) $('hud').classList.remove('hidden');
  updateTouch();
}
let lastScreen = 'title';
function goto(id) {
  if (id !== 'help') lastScreen = id;
  show(id);
}

const isTouch = matchMedia('(pointer: coarse)').matches;
function updateTouch() {
  const inDuel = [...document.querySelectorAll('.screen')].every((s) => s.classList.contains('hidden'));
  $('touch').classList.toggle('hidden', !(isTouch && inDuel));
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-act]');
  if (!b) return;
  initAudio();
  goLandscape();
  const act = b.dataset.act;
  if (act === 'campaign') openLetter(Math.min(progress(), LETTERS.length - 1));
  else if (act === 'free-sword' || act === 'free-pistol') startFree(act === 'free-sword' ? 'sword' : 'pistol');
  else if (act === 'versus') startVersus();
  else if (act === 'help') show('help');
  else if (act === 'back') show(lastScreen === 'letter' && b.closest('#letter') ? 'title' : lastScreen);
  else if (act === 'accept') startLetterDuel();
  else if (act === 'install') installApp();
});

addEventListener('keydown', (e) => {
  if (e.code === 'Escape') {
    game.mode = 'idle';
    for (const f of game.fighters) f.root?.parent?.remove(f.root);
    game.fighters = [];
    game.gore.clearAll();
    goto('title');
  }
});

// ------------------------------------------------------------ lettres
function openLetter(i) {
  const L = LETTERS[i];
  session = { type: 'campaign', index: i, letter: L };
  $('lSeal').textContent = L.seal;
  $('lPlace').textContent = L.place;
  $('lTitle').textContent = L.title;
  $('lBody').textContent = L.body;
  $('lFrom').textContent = '— ' + L.from;
  $('lPs').textContent = L.ps;
  $('lAccept').textContent = L.weapon === 'sword' ? "Accepter — à l'épée" : 'Accepter — aux pistolets';
  goto('letter');
}

function startLetterDuel() {
  const L = session.letter;
  startDuel({
    weapon: L.weapon,
    rounds: L.rounds,
    p1: HERO,
    p2: L.opponent,
    controllers: [new HumanController('solo'), new AIController(L.ai)],
  });
}

function startFree(weapon) {
  const L = LETTERS[Math.floor(Math.random() * LETTERS.length)];
  session = { type: 'free', weapon };
  startDuel({
    weapon,
    rounds: 3,
    p1: HERO,
    p2: { ...L.opponent },
    controllers: [new HumanController('solo'), new AIController(weapon === 'sword' ? LETTERS[2].ai : LETTERS[3].ai)],
  });
}

function startVersus() {
  const weapon = session?.lastVersus === 'sword' ? 'pistol' : 'sword';
  session = { type: 'versus', weapon, lastVersus: weapon };
  startDuel({
    weapon,
    rounds: 3,
    p1: { name: 'Gentleman I', accent: 0xd8cfbd, look: { hat: 'top', mustache: 'thin' } },
    p2: { name: 'Gentleman II', accent: 0x9a1a10, look: { hat: 'bowler', chops: true, mustache: 'handlebar' } },
    controllers: [new HumanController('p1'), new HumanController('p2')],
  });
}

function startDuel(cfg) {
  $('n1').textContent = cfg.p1.name;
  $('n2').textContent = cfg.p2.name;
  game.startDuel(cfg);
  renderPips(game.score, cfg.rounds);
  show(null);
  const pistol = cfg.weapon === 'pistol';
  const keysHint = session.type === 'versus'
    ? pistol
      ? 'J1 : Z/S viser · F tirer   —   J2 : ↑/↓ viser · K tirer'
      : 'J1 : Q/D Z/S · F attaque · G parade   —   J2 : flèches · K attaque · L parade'
    : pistol
      ? 'Z/S : viser haut / milieu / bas · J : tirer quand le temps est écoulé · Échap menu'
      : 'Q/D avancer · Z/S hauteur · J attaque · K parade · Échap menu';
  $('hint').textContent = isTouch ? '' : keysHint;
  // boutons tactiles adaptés à l'arme
  document.querySelector('#touch [data-k=TouchAttack]').textContent = pistol ? 'Feu' : 'Fendre';
  for (const k of ['TouchLeft', 'TouchRight', 'TouchParry'])
    document.querySelector(`#touch [data-k=${k}]`).classList.toggle('hidden', pistol);
}

function renderPips(score, need) {
  for (const [i, el] of [[0, $('s1')], [1, $('s2')]]) {
    el.innerHTML = '';
    for (let k = 0; k < need; k++) {
      const p = document.createElement('i');
      if (k < score[i]) p.className = 'on';
      el.appendChild(p);
    }
  }
}

// ------------------------------------------------------------ annonces
let calloutTimer = 0;
function callout(text, sub = '', blood = false, dur = 1.3) {
  const c = $('callout');
  c.textContent = text;
  c.classList.toggle('blood', blood);
  c.classList.add('on');
  $('sub').textContent = sub;
  clearTimeout(calloutTimer);
  calloutTimer = setTimeout(() => {
    c.classList.remove('on');
    $('sub').textContent = '';
  }, dur * 1000);
}

const KILL_WORDS = {
  sword: ['Amputé', 'Embroché', 'Décapité'],
  pistol: ['En plein cœur', 'En plein cœur', 'En pleine tête'],
};
const MAIM_WORDS = {
  sword: { arm: 'Bras tranché', leg: 'Jambe tranchée' },
  pistol: { arm: 'Bras arraché', leg: 'Genou éclaté' },
};
const fmt = (t) => (t === null || t === undefined ? '—' : t.toFixed(2).replace('.', ',') + ' s');
let pistolSummary = '';

game.on('round', (n) => {
  const w = game.cfg.weapon;
  pistolSummary = '';
  callout(w === 'sword' ? 'En garde' : 'Armez', `Manche ${n}`, false, 1.4);
  renderPips(game.score, game.cfg.rounds);
});
game.on('fight', () => callout('Allez !', '', false, 0.7));
game.on('announce', (target) =>
  callout(fmt(target).replace(' s', ' secondes'), 'Les témoins fixent le temps. Au signal, comptez de tête — puis tirez.', false, 2.5),
);
game.on('count', () => callout('Comptez', '', false, 0.5));
game.on('pistolResult', (pd, winner) => {
  const [a, b] = game.fighters;
  pistolSummary = `Attendu ${fmt(pd.target)} — ${a.name} ${fmt(pd.presses[0])} · ${b.name} ${fmt(pd.presses[1])}`;
  if (!winner) callout('Personne ne tire', 'Les témoins exigent de recommencer.', false, 2.2);
  else callout(fmt(pd.target), pistolSummary, false, 2);
});
game.on('callout', (t) => callout(t, '', false, 0.8));
game.on('hit', (killer, victim, h) => {
  const word = h.fatal ? KILL_WORDS[h.cause][h.band] : MAIM_WORDS[h.cause][h.limb];
  const sub = h.cause === 'pistol' && pistolSummary ? pistolSummary : h.fatal ? `${killer.name} l'emporte` : `${victim.name} tient encore debout… presque`;
  callout(word, sub, true, h.fatal ? 2.4 : 2.8);
  const rf = $('redflash');
  rf.classList.add('on');
  requestAnimationFrame(() => requestAnimationFrame(() => rf.classList.remove('on')));
});
game.on('score', (s) => renderPips(s, game.cfg.rounds));
game.on('over', (winner) => setTimeout(() => endDuel(winner), 400));

function endDuel(winner) {
  const row = $('rRow');
  row.innerHTML = '';
  const btn = (label, fn, primary) => {
    const b = document.createElement('button');
    b.textContent = label;
    if (primary) b.className = 'primary';
    b.onclick = () => {
      initAudio();
      fn();
    };
    row.appendChild(b);
  };
  if (session.type === 'campaign') {
    const L = session.letter;
    if (winner === 0) {
      const next = session.index + 1;
      setProgress(Math.max(progress(), next));
      $('rTitle').textContent = 'Honneur réparé';
      $('rBody').textContent = L.win;
      if (next < LETTERS.length) btn('Ouvrir le courrier suivant', () => openLetter(next), true);
      else {
        $('rBody').textContent = L.win + '\n\n— Fin. Pour l\'instant. —';
        btn('Relire le courrier depuis le début', () => {
          setProgress(0);
          openLetter(0);
        }, true);
      }
      btn('Menu', () => goto('title'));
    } else {
      $('rTitle').textContent = 'Le médecin secoue la tête';
      $('rBody').textContent = EPITAPHS[(Math.random() * EPITAPHS.length) | 0];
      btn('Exiger une revanche', () => startLetterDuel(), true);
      btn('Menu', () => goto('title'));
    }
  } else {
    const name = game.fighters[winner].name;
    $('rTitle').textContent = `${name} l'emporte`;
    $('rBody').textContent = "Les témoins consignent l'affaire. Le cocher attend, impassible.";
    btn('Encore', () => (session.type === 'versus' ? startVersus() : startFree(session.weapon)), true);
    btn('Menu', () => goto('title'));
  }
  goto('result');
}

// ------------------------------------------------------------ paysage
function goLandscape() {
  if (!isTouch) return;
  const el = document.documentElement;
  const lock = () => screen.orientation?.lock?.('landscape').catch(() => {});
  if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen({ navigationUI: 'hide' }).then(lock).catch(() => {});
  else lock();
}

// ------------------------------------------------------------ tactile
for (const b of document.querySelectorAll('#touch button')) {
  const k = b.dataset.k;
  const on = (e) => {
    e.preventDefault();
    initAudio();
    b.classList.add('down');
    virtualPress(k, true);
  };
  const off = (e) => {
    e.preventDefault();
    b.classList.remove('down');
    virtualPress(k, false);
  };
  b.addEventListener('pointerdown', on);
  b.addEventListener('pointerup', off);
  b.addEventListener('pointercancel', off);
  b.addEventListener('pointerleave', off);
}

// ------------------------------------------------------------ grain de pellicule
const grain = $('grain');
const gctx = grain.getContext('2d');
grain.width = 256;
grain.height = 256;
const gimg = gctx.createImageData(256, 256);
function drawGrain() {
  const d = gimg.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = (Math.random() * 255) | 0;
    d[i] = d[i + 1] = d[i + 2] = v;
    d[i + 3] = 255;
  }
  gctx.putImageData(gimg, 0, 0);
}

// ------------------------------------------------------------ PWA
let deferredPrompt = null;
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  $('installBtn').classList.remove('hidden');
});
async function installApp() {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  $('installBtn').classList.add('hidden');
}
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}

// ------------------------------------------------------------ boucle
let last = performance.now();
let frame = 0;
function loop(now) {
  const dt = (now - last) / 1000;
  last = now;
  if (anyPressed(['Enter']) && !$('title').classList.contains('hidden')) {
    initAudio();
    openLetter(Math.min(progress(), LETTERS.length - 1));
  }
  game.update(dt);
  game.render();
  endFrame();
  if (frame++ % 3 === 0) drawGrain();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
goto('title');
