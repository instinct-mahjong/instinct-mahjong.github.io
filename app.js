'use strict';

/* ماهجونج: ١٠٠٠ مرحلة، اللوح بيكبر من ٨ لـ ٦٠ طوبة وبعدها بيتنوّع. */

const TOTAL_LEVELS = 1000;
const GROWTH_LEVEL = 27; /* المرحلة ٢٧ أول مرحلة بـ ٦٠ طوبة */
const TOP_SIZES = [60, 54, 48, 56, 52, 58];
const STORE_KEY = 'mahjong-progress.v1';
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const toArabic = (value) => String(value).replace(/\d/g, (digit) => AR_DIGITS[Number(digit)]);

const MOTIFS = [
  { id: 'ankh', name: 'عنخ' },
  { id: 'eye', name: 'عين حورس' },
  { id: 'scarab', name: 'جعران' },
  { id: 'lotus', name: 'لوتس' },
  { id: 'falcon', name: 'صقر' },
  { id: 'sun', name: 'قرص الشمس' },
  { id: 'pyramid', name: 'هرم' },
  { id: 'was', name: 'صولجان واس' }
];

const SHAPES = {
  ankh: '<ellipse cx="12" cy="7.4" rx="3.1" ry="4.1"/><path d="M12 11.5V20.5"/><path d="M6.8 13.8h10.4"/>',
  eye: '<path d="M4 11.5C6.5 7.8 12 7.2 15.5 9.6c.9.6 1.5 1.4 2.1 2.3-2.6 3.3-7.1 4.1-10.4 2.3C5.8 13.4 4.7 12.5 4 11.5Z"/><circle cx="10" cy="11.2" r="1.5" fill="currentColor" stroke="none"/><path d="M17.4 12.2l2.8 3-2.6.5"/><path d="M9.6 14.6v3.2"/><path d="M5.6 6.6c2.2-1.6 5.4-2 8-.9"/>',
  scarab: '<ellipse cx="12" cy="13.2" rx="4.3" ry="5.4"/><path d="M9.6 8.3c0-1.6 4.8-1.6 4.8 0"/><path d="M12 8.6v10"/><path d="M7.9 9.4 5.2 7.6"/><path d="M7.6 12.4 4.6 12"/><path d="M7.9 15.4 5.2 17.4"/><path d="M16.1 9.4 18.8 7.6"/><path d="M16.4 12.4 19.4 12"/><path d="M16.1 15.4 18.8 17.4"/>',
  lotus: '<path d="M12 4.5c2.2 3 2.2 7 0 10.4-2.2-3.4-2.2-7.4 0-10.4Z"/><path d="M12 15c-3.4-1.6-5.2-4.6-4.6-8.2 2.9 1.4 4.6 4.4 4.6 8.2Z"/><path d="M12 15c3.4-1.6 5.2-4.6 4.6-8.2-2.9 1.4-4.6 4.4-4.6 8.2Z"/><path d="M5.5 16.4c2 1.4 4.2 2.1 6.5 2.1s4.5-.7 6.5-2.1"/>',
  falcon: '<circle cx="15.5" cy="7" r="2.2"/><path d="M17.6 6.6 20.4 7.6 17.7 8.4"/><path d="M13.5 8.4C10.5 10.5 9 13.5 8.5 17"/><path d="M14.6 8.9c.6 3.1-.4 6.1-2.4 8.1"/><path d="M8.5 17h3.7"/><path d="M8.5 17 6.2 19.9"/><path d="M9.9 17.1 7.8 20"/><path d="M11 11.6c1.5.7 2.4 1.9 2.6 3.5"/><path d="M10.2 17.1V20M12.4 16.6V19.6"/>',
  sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6"/>',
  pyramid: '<path d="M12 4.2 21 19.5H3Z"/><path d="M6.9 15.4h10.2M8.6 12.2h6.8"/>',
  was: '<path d="M12 20.8V8.4"/><path d="M10.1 8.4V5.2h3.2l1.9 1.6-1.9 1.6h-3.2"/><path d="M12 20.8 9.6 18.2M12 20.8l2.4-2.6"/>'
};

const glyph = (id) => '<svg class="mj-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + SHAPES[id] + '</svg>';

const SKYLINE = '<svg class="mj-skyline" viewBox="0 0 336 336" preserveAspectRatio="none" aria-hidden="true" focusable="false">'
  + '<circle cx="252" cy="78" r="26"/><path d="M34 302 112 176 190 302Z"/><path d="M150 302 208 210 266 302Z"/>'
  + '<path d="M236 302 274 244 312 302Z"/><path class="mj-horizon" d="M0 302h336"/></svg>';

const SHAPE_KINDS = ['rect', 'pyramid', 'diamond', 'wave', 'hourglass', 'stair'];

function rand(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function seededShuffle(items, seed) {
  let state = Math.floor(Math.abs(seed) * 1000003) % 2147483647;
  if (state <= 0) state += 2147483646;
  const next = () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(next() * (i + 1));
    const swap = items[i];
    items[i] = items[j];
    items[j] = swap;
  }
  return items;
}

function tilesForLevel(level) {
  if (level <= GROWTH_LEVEL) return 8 + 2 * (level - 1);
  return TOP_SIZES[(level - GROWTH_LEVEL - 1) % TOP_SIZES.length];
}

function shapeWeights(shape, rows) {
  const out = [];
  for (let i = 0; i < rows; i += 1) {
    const t = rows === 1 ? 0.5 : i / (rows - 1);
    let weight = 1;
    if (shape === 'pyramid') weight = 0.35 + 0.65 * t;
    else if (shape === 'diamond') weight = 0.15 + 0.85 * Math.sin(Math.PI * t);
    else if (shape === 'wave') weight = 0.7 + 0.3 * Math.cos(3 * Math.PI * t);
    else if (shape === 'hourglass') weight = 0.2 + 0.8 * Math.abs(2 * t - 1);
    else if (shape === 'stair') weight = 0.25 + 0.75 * (Math.floor(t * 3) / 2);
    out.push(weight);
  }
  return out;
}

function rowWidths(tiles, rows, cols, shape) {
  const weights = shapeWeights(shape, rows);
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const widths = weights.map((weight) => Math.max(1, Math.min(cols, Math.round((weight / total) * tiles))));
  let diff = tiles - widths.reduce((sum, width) => sum + width, 0);
  let guard = 0;
  while (diff !== 0 && guard < 600) {
    const index = guard % rows;
    if (diff > 0 && widths[index] < cols) {
      widths[index] += 1;
      diff -= 1;
    } else if (diff < 0 && widths[index] > 1) {
      widths[index] -= 1;
      diff += 1;
    }
    guard += 1;
  }
  return widths;
}

function motifCountForLevel(level) {
  if (level <= 2) return 4;
  const cycle = [8, 8, 6, 8, 4, 8, 6];
  return cycle[(level - 1) % cycle.length];
}

function buildTiles(level, tiles) {
  const pairCount = tiles / 2;
  const pool = MOTIFS.slice(0, Math.max(1, Math.min(MOTIFS.length, motifCountForLevel(level))));
  const out = [];
  for (let pair = 0; pair < pairCount; pair += 1) {
    const motif = pool[pair % pool.length];
    out.push({ key: level + '-' + pair + '-a', motif: motif }, { key: level + '-' + pair + '-b', motif: motif });
  }
  return out;
}

function makeBoard(level) {
  const tiles = tilesForLevel(level);
  const cols = tiles <= 16 ? 4 : tiles <= 26 ? 5 : 6;
  const minRows = Math.ceil(tiles / cols);
  let rows = minRows;
  if (tiles >= 30) {
    const spare = Math.min(10 - minRows, 2);
    if (spare > 0 && rand(level * 3.1) > 0.4) rows = minRows + 1 + Math.floor(rand(level * 5.7) * spare);
  }
  const shape = tiles >= 30 ? SHAPE_KINDS[Math.floor(rand(level * 7.3) * SHAPE_KINDS.length)] : 'rect';
  const widths = rowWidths(tiles, rows, cols, shape);
  const shuffled = seededShuffle(buildTiles(level, tiles), level * 97.13);
  const cells = new Array(rows * cols).fill(null);
  let placed = 0;
  widths.forEach((width, row) => {
    const offset = Math.floor((cols - width) / 2);
    for (let col = 0; col < width; col += 1) {
      cells[row * cols + offset + col] = shuffled[placed];
      placed += 1;
    }
  });
  return { level: level, tiles: tiles, cols: cols, rows: rows, widths: widths, cells: cells };
}

function moveWord(count) {
  if (count === 1) return 'حركة واحدة';
  if (count === 2) return 'حركتين';
  if (count >= 3 && count <= 10) return toArabic(count) + ' حركات';
  return toArabic(count) + ' حركة';
}

const el = {
  fact: document.getElementById('fact'),
  board: document.getElementById('board'),
  status: document.getElementById('status'),
  moves: document.getElementById('moves'),
  restart: document.getElementById('restart'),
  play: document.getElementById('play'),
  win: document.getElementById('win'),
  winTitle: document.getElementById('win-title'),
  winLine: document.getElementById('win-line'),
  again: document.getElementById('again'),
  note: document.getElementById('note'),
  install: document.getElementById('install')
};

const state = {
  level: 1,
  runFinished: false,
  resumedFrom: 0,
  picked: [],
  cleared: [],
  wrong: [],
  moves: 0,
  confirmRestart: false
};

let board = makeBoard(1);
let builtLevel = 0;
let wrongTimer = null;
let advanceTimer = null;
let confirmTimer = null;
let storageOk = true;

function loadProgress() {
  let raw = null;
  try {
    raw = window.localStorage.getItem(STORE_KEY);
  } catch (error) {
    storageOk = false;
    return;
  }
  if (!raw) return;
  try {
    const saved = JSON.parse(raw);
    const level = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(saved.level) || 1));
    state.level = level;
    state.runFinished = Boolean(saved.finished) && level === TOTAL_LEVELS;
    if (level > 1) state.resumedFrom = level;
  } catch (error) {
    storageOk = false;
  }
}

function saveProgress() {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify({ level: state.level, finished: state.runFinished }));
  } catch (error) {
    storageOk = false;
  }
}

function stateOf(tile) {
  if (state.cleared.indexOf(tile.key) !== -1) return 'cleared';
  if (state.wrong.indexOf(tile.key) !== -1) return 'wrong';
  if (state.picked.indexOf(tile.key) !== -1) return 'picked';
  return 'idle';
}

/* الطوبات بتتبني مرة واحدة لكل مرحلة، وبعدها بنغيّر حالتها بس، عشان الدوسة السريعة ما تضيعش. */
const tileButtons = new Map();

function buildBoardDom() {
  const cells = board.cells.map((tile) => {
    if (!tile) {
      const gap = document.createElement('div');
      gap.className = 'mj-cell';
      gap.setAttribute('aria-hidden', 'true');
      return gap;
    }
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'mj-tile';
    button.dataset.key = tile.key;
    button.innerHTML = glyph(tile.motif.id);
    return button;
  });
  tileButtons.clear();
  el.board.innerHTML = SKYLINE;
  cells.forEach((cell) => {
    if (cell.dataset && cell.dataset.key) tileButtons.set(cell.dataset.key, cell);
    el.board.appendChild(cell);
  });
  el.board.dataset.cols = String(board.cols);
  el.board.style.gridTemplateColumns = 'repeat(' + board.cols + ', minmax(0, 1fr))';
  el.board.setAttribute('aria-label', 'لوح المرحلة ' + toArabic(state.level) + '، ' + toArabic(board.tiles) + ' طوبة');
}

function paintBoard() {
  board.cells.forEach((tile) => {
    if (!tile) return;
    const button = tileButtons.get(tile.key);
    if (!button) return;
    const current = stateOf(tile);
    button.dataset.state = current;
    button.setAttribute('aria-pressed', String(current === 'picked'));
    button.setAttribute('aria-label', current === 'cleared' ? 'طوبة ' + tile.motif.name + ' خلصت' : 'طوبة ' + tile.motif.name);
    button.disabled = current === 'cleared';
  });
}

function render() {
  const levelDone = state.cleared.length === board.tiles && board.tiles > 0;
  const lastLevel = state.level === TOTAL_LEVELS;
  const finished = levelDone && lastLevel;

  el.fact.textContent = 'المرحلة ' + toArabic(state.level) + ' من ' + toArabic(TOTAL_LEVELS) + '، ' + toArabic(board.tiles) + ' طوبة';
  if (builtLevel !== state.level) {
    builtLevel = state.level;
    buildBoardDom();
  }
  paintBoard();

  if (state.runFinished) {
    el.play.hidden = true;
    el.win.hidden = false;
    el.winTitle.textContent = 'خلصت الـ' + toArabic(TOTAL_LEVELS) + ' مرحلة!';
    el.winLine.textContent = finished
      ? 'آخر مرحلة خلصت في ' + moveWord(state.moves) + '.'
      : 'وصلت لآخر مرحلة وخلصتها.';
  } else {
    el.play.hidden = false;
    el.win.hidden = true;
    el.status.textContent = levelDone
      ? 'المرحلة ' + toArabic(state.level) + ' خلصت!'
      : state.wrong.length
        ? 'مش زوج. جرّب تاني.'
        : state.picked.length
          ? 'دوّر على الطوبة اللي زيها.'
          : state.resumedFrom > 1
            ? 'كمّلت من المرحلة ' + toArabic(state.resumedFrom) + '.'
            : 'دوس على طوبة، وبعدين على اللي زيها.';
    el.moves.textContent = 'الحركات ' + toArabic(state.moves);
    el.restart.textContent = state.confirmRestart ? 'متأكد؟ دوس تاني' : 'ابدأ من الأول';
  }

  el.note.textContent = storageOk ? '' : 'مش قادر يحفظ التقدم على الجهاز ده، التقدم بيضيع لو قفلت الصفحة.';
}

function clearBoardState() {
  if (wrongTimer) { window.clearTimeout(wrongTimer); wrongTimer = null; }
  if (advanceTimer) { window.clearTimeout(advanceTimer); advanceTimer = null; }
  state.picked = [];
  state.cleared = [];
  state.wrong = [];
  state.moves = 0;
}

function goLevel(level) {
  state.level = level;
  state.resumedFrom = 0;
  state.confirmRestart = false;
  clearBoardState();
  board = makeBoard(level);
  saveProgress();
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function restart() {
  state.runFinished = false;
  goLevel(1);
}

function afterClear() {
  if (state.cleared.length !== board.tiles) return;
  if (state.level === TOTAL_LEVELS) {
    state.runFinished = true;
    saveProgress();
    render();
    return;
  }
  render();
  advanceTimer = window.setTimeout(() => {
    advanceTimer = null;
    goLevel(state.level + 1);
  }, 1100);
}

function tap(tile) {
  const levelDone = state.cleared.length === board.tiles;
  if (levelDone || state.wrong.length > 0) return;
  if (state.cleared.indexOf(tile.key) !== -1) return;

  const already = state.picked.indexOf(tile.key);
  if (already !== -1) {
    state.picked.splice(already, 1);
    render();
    return;
  }
  if (state.picked.length === 0) {
    state.picked = [tile.key];
    render();
    return;
  }

  const firstKey = state.picked[0];
  const first = board.cells.find((entry) => entry && entry.key === firstKey);
  if (!first) return;
  state.moves += 1;

  if (first.motif.id === tile.motif.id) {
    state.picked = [];
    state.cleared.push(firstKey, tile.key);
    render();
    afterClear();
    return;
  }

  state.wrong = [firstKey, tile.key];
  render();
  wrongTimer = window.setTimeout(() => {
    wrongTimer = null;
    state.wrong = [];
    state.picked = [];
    render();
  }, 620);
}

el.board.addEventListener('click', (event) => {
  const button = event.target.closest('button.mj-tile');
  if (!button || button.disabled) return;
  const key = button.dataset.key;
  const tile = board.cells.find((entry) => entry && entry.key === key);
  if (tile) tap(tile);
});

el.restart.addEventListener('click', () => {
  if (state.confirmRestart) {
    if (confirmTimer) { window.clearTimeout(confirmTimer); confirmTimer = null; }
    restart();
    return;
  }
  state.confirmRestart = true;
  render();
  confirmTimer = window.setTimeout(() => {
    confirmTimer = null;
    state.confirmRestart = false;
    render();
  }, 5000);
});

el.again.addEventListener('click', () => {
  restart();
});

loadProgress();
board = makeBoard(state.level);
render();

/* تسجيل الـ service worker عشان اللعبة تفتح من غير نت. */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      /* من غير service worker، اللعبة بتشتغل عادي بس محتاجة نت */
    });
  });
}

/* زرار التثبيت لما المتصفح يسمح بيه. */
let installPrompt = null;
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installPrompt = event;
  el.install.hidden = false;
});
el.install.addEventListener('click', async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  try {
    await installPrompt.userChoice;
  } catch (error) {
    /* المستخدم قفل النافذة */
  }
  installPrompt = null;
  el.install.hidden = true;
});
window.addEventListener('appinstalled', () => {
  installPrompt = null;
  el.install.hidden = true;
});
