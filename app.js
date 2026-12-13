'use strict';

/* واجهة اللعبة: اللوح، الأصوات، الأشكال، تحدي اليوم، تحدي الستين ثانية،
   النجوم، ومشاركة النتيجة كصورة.
   كل حسابات اللوح في engine.js، والملف ده بيتعامل مع الشاشة بس. */

(function () {
  var E = window.MJEngine;
  var AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
  var STORE_PROGRESS = 'mahjong-progress.v1';
  var STORE_SETTINGS = 'mahjong-settings.v1';
  var STORE_DAILY = 'mahjong-daily.v1';
  var KEEP_BEST = 100;

  var THEMES = [
    { id: 'pharaoh', name: 'فرعوني', color: '#0f4741' },
    { id: 'night', name: 'ليلي', color: '#0b1020' },
    { id: 'minimal', name: 'بسيط', color: '#eef1f4' },
    { id: 'sand', name: 'صحراوي', color: '#5a3a22' }
  ];

  var GLYPHS = {
    ankh: '<ellipse cx="12" cy="7.6" rx="3.2" ry="4.2" fill="currentColor" fill-opacity=".14"/><path d="M12 11.8v9.4"/><path d="M6.6 14h10.8"/>',
    eye: '<path d="M3.4 11.4c2.6-4 8.3-4.9 12-1.9 1 .8 1.7 1.8 2.3 2.8-2.9 3.6-8 4.4-11.6 2.1-1.1-.7-2-1.7-2.7-3Z" fill="currentColor" fill-opacity=".12"/><circle cx="9.6" cy="11.2" r="1.6" fill="currentColor" stroke="none"/><path d="M17.8 12.4l3 3.4-2.9.6"/><path d="M9.4 14.6v3.4"/><path d="M5.6 6.2c2.4-1.8 5.8-2.1 8.6-.8"/>',
    scarab: '<ellipse cx="12" cy="13.4" rx="4.2" ry="5.6" fill="currentColor" fill-opacity=".12"/><path d="M9.4 8.2c0-1.8 5.2-1.8 5.2 0"/><path d="M12 8.4v10.6"/><path d="M8 9.6 5 7.6"/><path d="M7.6 12.6 4.2 12.2"/><path d="M8 15.6 5 17.8"/><path d="M16 9.6 19 7.6"/><path d="M16.4 12.6 19.8 12.2"/><path d="M16 15.6 19 17.8"/>',
    lotus: '<path d="M12 4.2c2.4 3.2 2.4 7.4 0 10.8-2.4-3.4-2.4-7.6 0-10.8Z" fill="currentColor" fill-opacity=".14"/><path d="M12 15.2c-3.6-1.7-5.6-4.8-5-8.6 3.1 1.5 5 4.6 5 8.6Z"/><path d="M12 15.2c3.6-1.7 5.6-4.8 5-8.6-3.1 1.5-5 4.6-5 8.6Z"/><path d="M5.2 16.6c2.1 1.5 4.4 2.2 6.8 2.2s4.7-.7 6.8-2.2"/>',
    falcon: '<circle cx="15.4" cy="7" r="2.4" fill="currentColor" fill-opacity=".14"/><path d="M17.6 6.4 21 7.4l-3.2 1"/><path d="M13.2 8.6c-3.2 2.2-4.8 5.3-5.4 8.8"/><path d="M14.6 9c.7 3.3-.4 6.5-2.6 8.6"/><path d="M7.8 17.4h4"/><path d="M7.8 17.4 5.4 20.4"/><path d="M9.4 17.5 7.2 20.5"/><path d="M10.8 11.8c1.6.8 2.6 2 2.8 3.8"/>',
    sun: '<circle cx="12" cy="12" r="4.4" fill="currentColor" fill-opacity=".16"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><path d="M12 2.6v2.4M12 19v2.4M2.6 12H5M19 12h2.4M5.2 5.2l1.7 1.7M17.1 17.1l1.7 1.7M18.8 5.2l-1.7 1.7M6.9 17.1l-1.7 1.7"/>',
    pyramid: '<path d="M12 4 21 19.6H3Z" fill="currentColor" fill-opacity=".14"/><path d="M6.7 15.4h10.6"/><path d="M8.5 12h7"/>',
    was: '<path d="M12 20.6V8.6"/><path d="M9.8 8.6V5h3.6l2.2 1.8-2.2 1.8H9.8"/><path d="M12 20.6 9.4 17.8M12 20.6l2.6-2.8"/><circle cx="12" cy="4.4" r="1" fill="currentColor" stroke="none"/>'
  };

  var SKYLINE = '<svg class="mj-skyline" viewBox="0 0 336 336" preserveAspectRatio="none" aria-hidden="true" focusable="false">'
    + '<circle cx="252" cy="78" r="26"/><path d="M34 302 112 176 190 302Z"/><path d="M150 302 208 210 266 302Z"/>'
    + '<path d="M236 302 274 244 312 302Z"/><path class="mj-horizon" d="M0 302h336"/></svg>';

  function toArabic(value) {
    return String(value).replace(/\d/g, function (digit) { return AR_DIGITS[Number(digit)]; });
  }

  function clockText(ms) {
    var total = Math.max(0, Math.floor(ms / 1000));
    var minutes = Math.floor(total / 60);
    var seconds = total % 60;
    return toArabic(minutes) + ':' + toArabic(seconds < 10 ? '0' + seconds : seconds);
  }

  function glyph(id) {
    return '<svg class="mj-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (GLYPHS[id] || '') + '</svg>';
  }

  function readStore(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function writeStore(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      return false;
    }
  }

  var settings = readStore(STORE_SETTINGS, {});
  settings.theme = THEMES.some(function (theme) { return theme.id === settings.theme; }) ? settings.theme : 'pharaoh';
  settings.sound = settings.sound !== false;
  settings.haptics = settings.haptics !== false;
  settings.challengeBest = Math.max(0, Math.floor(settings.challengeBest) || 0);

  var progress = readStore(STORE_PROGRESS, {});
  progress.level = Math.max(1, Math.min(E.TOTAL_LEVELS, Math.floor(progress.level) || 1));
  progress.finished = Boolean(progress.finished) && progress.level === E.TOTAL_LEVELS;
  progress.best = progress.best && typeof progress.best === 'object' ? progress.best : {};
  progress.stars = progress.stars && typeof progress.stars === 'object' ? progress.stars : {};

  var daily = readStore(STORE_DAILY, {});
  daily.lastDone = typeof daily.lastDone === 'string' ? daily.lastDone : '';
  daily.streak = Math.floor(daily.streak) || 0;

  var el = {
    fact: document.getElementById('fact'),
    board: document.getElementById('board'),
    status: document.getElementById('status'),
    moves: document.getElementById('moves'),
    clock: document.getElementById('clock'),
    restart: document.getElementById('restart'),
    daily: document.getElementById('daily'),
    challenge: document.getElementById('challenge'),
    share: document.getElementById('share'),
    play: document.getElementById('play'),
    win: document.getElementById('win'),
    winTitle: document.getElementById('win-title'),
    winLine: document.getElementById('win-line'),
    again: document.getElementById('again'),
    back: document.getElementById('back'),
    note: document.getElementById('note'),
    install: document.getElementById('install'),
    themes: document.getElementById('themes'),
    sound: document.getElementById('sound'),
    haptics: document.getElementById('haptics')
  };

  var state = {
    mode: 'levels', /* levels أو daily أو challenge */
    level: progress.level,
    resumedFrom: progress.level > 1 ? progress.level : 0,
    runFinished: progress.finished,
    picked: [],
    cleared: [],
    wrong: [],
    moves: 0,
    startedAt: 0,
    finalMs: 0,
    confirmRestart: false,
    stars: 0,
    challengeScore: 0,
    challengeEndsAt: 0,
    challengeDone: false
  };

  var board = null;
  var builtKey = '';
  var wrongTimer = null;
  var advanceTimer = null;
  var confirmTimer = null;
  var clockTimer = null;
  var storageOk = true;
  var audioCtx = null;
  var tileButtons = new Map();

  /* ---------- الأصوات والاهتزاز ---------- */

  function ensureAudio() {
    if (!settings.sound) return null;
    try {
      var Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      if (!audioCtx) audioCtx = new Ctor();
      if (audioCtx.state === 'suspended' && audioCtx.resume) audioCtx.resume();
      return audioCtx;
    } catch (error) {
      return null;
    }
  }

  function tone(ctx, freq, at, dur, type, peak) {
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, at);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(peak, at + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(at);
    osc.stop(at + dur + 0.03);
  }

  function play(kind) {
    var ctx = ensureAudio();
    if (!ctx) return;
    var now = ctx.currentTime + 0.01;
    if (kind === 'pick') {
      tone(ctx, 620, now, 0.08, 'triangle', 0.08);
    } else if (kind === 'match') {
      tone(ctx, 660, now, 0.16, 'sine', 0.16);
      tone(ctx, 990, now + 0.06, 0.22, 'sine', 0.12);
      tone(ctx, 1320, now + 0.06, 0.18, 'triangle', 0.05);
    } else if (kind === 'wrong') {
      tone(ctx, 196, now, 0.14, 'sawtooth', 0.09);
      tone(ctx, 155, now + 0.07, 0.16, 'sawtooth', 0.07);
    } else if (kind === 'level') {
      [523, 659, 784, 1047].forEach(function (freq, index) {
        tone(ctx, freq, now + index * 0.085, 0.3, 'sine', 0.11);
      });
    } else if (kind === 'daily') {
      [523, 659, 784, 1047, 1319].forEach(function (freq, index) {
        tone(ctx, freq, now + index * 0.1, 0.34, 'sine', 0.1);
      });
    }
  }

  function buzz(pattern) {
    if (!settings.haptics) return;
    try {
      if (window.navigator && typeof window.navigator.vibrate === 'function') window.navigator.vibrate(pattern);
    } catch (error) {
      /* الأجهزة اللي ما بتدعمش الاهتزاز */
    }
  }

  /* ---------- الثيمات ---------- */

  function themeById(id) {
    for (var i = 0; i < THEMES.length; i += 1) if (THEMES[i].id === id) return THEMES[i];
    return THEMES[0];
  }

  function applyTheme(id) {
    var theme = themeById(id);
    settings.theme = theme.id;
    document.documentElement.setAttribute('data-theme', theme.id);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme.color);
    if (el.themes) {
      var chips = el.themes.querySelectorAll('button');
      for (var i = 0; i < chips.length; i += 1) {
        var active = chips[i].getAttribute('data-theme') === theme.id;
        chips[i].setAttribute('aria-pressed', String(active));
        chips[i].className = 'mj-chip' + (active ? ' mj-chip-on' : '');
      }
    }
    writeStore(STORE_SETTINGS, settings);
  }

  function buildThemeChips() {
    if (!el.themes) return;
    THEMES.forEach(function (theme) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'mj-chip';
      button.setAttribute('data-theme', theme.id);
      button.setAttribute('aria-pressed', 'false');
      button.textContent = theme.name;
      button.addEventListener('click', function () {
        applyTheme(theme.id);
        play('pick');
      });
      el.themes.appendChild(button);
    });
  }

  function syncSwitches() {
    if (el.sound) {
      el.sound.setAttribute('aria-pressed', String(settings.sound));
      el.sound.className = 'mj-chip mj-chip-icon' + (settings.sound ? ' mj-chip-on' : '');
      el.sound.querySelector('span').textContent = settings.sound ? '🔊' : '🔇';
    }
    if (el.haptics) {
      el.haptics.setAttribute('aria-pressed', String(settings.haptics));
      el.haptics.className = 'mj-chip mj-chip-icon' + (settings.haptics ? ' mj-chip-on' : '');
      el.haptics.querySelector('span').textContent = settings.haptics ? '📳' : '🚫';
    }
  }

  /* ---------- الوقت ---------- */

  function elapsedMs() {
    if (state.finalMs) return state.finalMs;
    if (!state.startedAt) return 0;
    return Date.now() - state.startedAt;
  }

  function paintClock() {
    if (!el.clock) return;
    if (state.mode === 'challenge') {
      var left = state.challengeDone ? 0 : Math.max(0, state.challengeEndsAt - Date.now());
      el.clock.textContent = 'فاضل ' + clockText(left);
      el.clock.className = 'mj-clock' + (!state.challengeDone && left <= 10000 ? ' mj-clock-low' : '');
      if (!state.challengeDone && left <= 0) endChallenge(false);
      return;
    }
    el.clock.className = 'mj-clock';
    el.clock.textContent = 'الوقت ' + clockText(elapsedMs());
  }

  function startClock() {
    state.startedAt = Date.now();
    state.finalMs = 0;
    if (clockTimer) window.clearInterval(clockTimer);
    clockTimer = window.setInterval(paintClock, 250);
    paintClock();
  }

  function stopClock() {
    if (clockTimer) {
      window.clearInterval(clockTimer);
      clockTimer = null;
    }
  }

  /* ---------- الحفظ ---------- */

  function saveProgress() {
    progress.level = state.level;
    progress.finished = state.runFinished;
    if (!writeStore(STORE_PROGRESS, { level: progress.level, finished: progress.finished, best: progress.best, stars: progress.stars })) {
      storageOk = false;
    }
  }

  function saveDaily() {
    writeStore(STORE_DAILY, daily);
  }

  function noteBest(level, ms) {
    var current = progress.best[level];
    if (typeof current !== 'number' || ms < current) {
      progress.best[level] = ms;
      var keys = Object.keys(progress.best);
      if (keys.length > 300) {
        keys.sort(function (a, b) { return Number(a) - Number(b); });
        keys.slice(0, keys.length - KEEP_BEST).forEach(function (key) { delete progress.best[key]; });
      }
    }
    return progress.best[level];
  }

  /* ---------- اللوح ---------- */

  function boardKey() {
    if (state.mode === 'challenge') return 'challenge:' + board.seed;
    return state.mode + ':' + (state.mode === 'daily' ? board.seed : state.level);
  }

  function buildBoardDom() {
    var cells = board.cells.map(function (tile) {
      if (!tile) {
        var gap = document.createElement('div');
        gap.className = 'mj-cell';
        gap.setAttribute('aria-hidden', 'true');
        return gap;
      }
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'mj-tile';
      button.dataset.key = tile.key;
      button.innerHTML = glyph(tile.motif.id);
      return button;
    });
    tileButtons.clear();
    el.board.innerHTML = SKYLINE;
    cells.forEach(function (cell) {
      if (cell.dataset && cell.dataset.key) tileButtons.set(cell.dataset.key, cell);
      el.board.appendChild(cell);
    });
    el.board.dataset.cols = String(board.cols);
    el.board.style.gridTemplateColumns = 'repeat(' + board.cols + ', minmax(0, 1fr))';
    el.board.setAttribute('aria-label', 'لوح ' + board.tiles + ' طوبة');
  }

  function stateOf(tile) {
    if (state.cleared.indexOf(tile.key) !== -1) return 'cleared';
    if (state.wrong.indexOf(tile.key) !== -1) return 'wrong';
    if (state.picked.indexOf(tile.key) !== -1) return 'picked';
    return 'idle';
  }

  function paintBoard() {
    board.cells.forEach(function (tile) {
      if (!tile) return;
      var button = tileButtons.get(tile.key);
      if (!button) return;
      var current = stateOf(tile);
      button.dataset.state = current;
      button.setAttribute('aria-pressed', String(current === 'picked'));
      button.setAttribute('aria-label', current === 'cleared' ? 'طوبة ' + tile.motif.name + ' خلصت' : 'طوبة ' + tile.motif.name);
      button.disabled = current === 'cleared';
    });
  }

  function shapeLine() {
    return board.shape === 'rect' ? '' : ' · شكل ' + E.shapeName(board.shape);
  }

  function dailyStreakLine() {
    var today = E.todayString();
    var done = daily.lastDone === today;
    if (!daily.streak) return 'لسه ما بدأتش السلسلة';
    return 'سلسلة ' + toArabic(daily.streak) + (daily.streak === 1 ? ' يوم' : ' أيام') + (done ? ' · خلصت النهاردة' : '');
  }

  function starsMark(count) {
    var n = Math.max(0, Math.min(3, Math.floor(count) || 0));
    var out = '';
    for (var i = 0; i < 3; i += 1) out += i < n ? '★' : '☆';
    return out;
  }

  function levelStars() {
    return Math.floor(progress.stars[state.level]) || 0;
  }

  function pairWord(count) {
    if (count === 1) return 'زوج واحد';
    if (count === 2) return 'زوجين';
    if (count >= 3 && count <= 10) return toArabic(count) + ' أزواج';
    return toArabic(count) + ' زوج';
  }

  function challengeLine() {
    var best = settings.challengeBest || 0;
    return 'تحدي ٦٠ ثانية · ' + pairWord(state.challengeScore) + (best ? ' · أفضل ' + pairWord(best) : '');
  }

  function render() {
    var levelDone = state.cleared.length === board.tiles && board.tiles > 0;
    var lastLevel = state.mode === 'levels' && state.level === E.TOTAL_LEVELS;
    var finished = levelDone && lastLevel;

    if (builtKey !== boardKey()) {
      builtKey = boardKey();
      buildBoardDom();
    }
    paintBoard();

    if (state.mode === 'challenge') {
      el.fact.textContent = challengeLine();
    } else if (state.mode === 'daily') {
      el.fact.textContent = 'تحدي اليوم · ' + toArabic(board.tiles) + ' طوبة' + shapeLine() + ' · ' + dailyStreakLine();
    } else {
      var earned = levelStars();
      el.fact.textContent = 'المرحلة ' + toArabic(state.level) + ' من ' + toArabic(E.TOTAL_LEVELS) + ' · ' + toArabic(board.tiles) + ' طوبة' + shapeLine() + (earned ? ' · ' + starsMark(earned) : '');
    }

    var winShowing = state.runFinished || (state.mode === 'daily' && levelDone) || (state.mode === 'challenge' && state.challengeDone);
    if (winShowing) {
      el.play.hidden = true;
      el.win.hidden = false;
      if (state.mode === 'challenge') {
        el.winTitle.textContent = state.challengeScore > 0 ? 'خلصت الستين ثانية!' : 'الوقت خلص';
        el.winLine.textContent = 'جمعت ' + pairWord(state.challengeScore) + ' · أفضل نتيجة ' + pairWord(settings.challengeBest || 0);
      } else if (state.mode === 'daily') {
        el.winTitle.textContent = 'تحدي اليوم خلص!';
        el.winLine.textContent = 'خلصته في ' + moveWord(state.moves) + ' و' + clockText(state.finalMs) + ' · ' + dailyStreakLine();
      } else {
        el.winTitle.textContent = 'خلصت الـ' + toArabic(E.TOTAL_LEVELS) + ' مرحلة!';
        el.winLine.textContent = finished
          ? 'آخر مرحلة خلصت في ' + moveWord(state.moves) + ' و' + clockText(state.finalMs) + ' · ' + starsMark(state.stars)
          : 'وصلت لآخر مرحلة وخلصتها.';
      }
      el.back.hidden = state.mode === 'levels';
      el.again.textContent = state.mode === 'challenge' ? 'العب تاني' : 'ابدأ من الأول';
    } else {
      el.play.hidden = false;
      el.win.hidden = true;
      el.status.textContent = levelDone
        ? (state.mode === 'daily' ? 'تحدي اليوم خلص!' : 'المرحلة ' + toArabic(state.level) + ' خلصت في ' + clockText(state.finalMs) + ' · ' + starsMark(state.stars))
        : state.wrong.length
          ? 'مش زوج. جرّب تاني.'
          : state.picked.length
            ? 'دوّر على الطوبة اللي زيها.'
            : state.mode === 'challenge'
              ? 'اجمع أكبر عدد من الأزواج قبل ما الوقت يخلص.'
              : state.mode === 'levels' && state.resumedFrom > 1
                ? 'كمّلت من المرحلة ' + toArabic(state.resumedFrom) + '.'
                : 'دوس على طوبة، وبعدين على اللي زيها.';
      el.moves.textContent = state.mode === 'challenge' ? 'الأزواج ' + toArabic(state.challengeScore) : 'الحركات ' + toArabic(state.moves);
      el.restart.textContent = state.confirmRestart ? 'متأكد؟ دوس تاني' : 'ابدأ من الأول';
      el.daily.textContent = daily.lastDone === E.todayString() ? 'تحدي اليوم ✓' : 'تحدي اليوم';
    }

    el.note.textContent = storageOk ? '' : 'مش قادر يحفظ التقدم على الجهاز ده، التقدم بيضيع لو قفلت الصفحة.';
    paintClock();
  }

  function moveWord(count) {
    if (count === 1) return 'حركة واحدة';
    if (count === 2) return 'حركتين';
    if (count >= 3 && count <= 10) return toArabic(count) + ' حركات';
    return toArabic(count) + ' حركة';
  }

  function clearTimers() {
    if (wrongTimer) { window.clearTimeout(wrongTimer); wrongTimer = null; }
    if (advanceTimer) { window.clearTimeout(advanceTimer); advanceTimer = null; }
  }

  function resetBoardState() {
    clearTimers();
    state.picked = [];
    state.cleared = [];
    state.wrong = [];
    state.moves = 0;
    state.confirmRestart = false;
  }

  function goLevel(level) {
    state.mode = 'levels';
    state.level = level;
    state.resumedFrom = 0;
    state.runFinished = false;
    state.stars = 0;
    resetBoardState();
    board = E.makeBoard(level);
    builtKey = '';
    saveProgress();
    startClock();
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function startDaily() {
    state.mode = 'daily';
    state.runFinished = false;
    state.resumedFrom = 0;
    state.stars = 0;
    resetBoardState();
    board = E.makeDailyBoard(E.todayString());
    builtKey = '';
    startClock();
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* تحدي الستين ثانية: لوح ٤٨ طوبة، والنتيجة عدد الأزواج قبل ما الوقت يخلص. */
  function startChallenge() {
    state.mode = 'challenge';
    state.runFinished = false;
    state.resumedFrom = 0;
    state.stars = 0;
    resetBoardState();
    state.challengeScore = 0;
    state.challengeDone = false;
    board = E.makeChallengeBoard(Date.now());
    builtKey = '';
    state.challengeEndsAt = Date.now() + E.CHALLENGE_SECONDS * 1000;
    startClock();
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function endChallenge(clearedAll) {
    if (state.challengeDone) return;
    state.challengeDone = true;
    state.challengeScore = Math.floor(state.cleared.length / 2);
    stopClock();
    if (state.challengeScore > (settings.challengeBest || 0)) {
      settings.challengeBest = state.challengeScore;
      writeStore(STORE_SETTINGS, settings);
    }
    play(clearedAll ? 'daily' : 'wrong');
    buzz(clearedAll ? [16, 60, 16, 60, 40] : [40, 70, 40]);
    render();
  }

  function restart() {
    if (state.mode === 'daily') {
      startDaily();
      return;
    }
    if (state.mode === 'challenge') {
      startChallenge();
      return;
    }
    goLevel(1);
  }

  function backToLevels() {
    goLevel(progress.level || 1);
  }

  function afterClear() {
    if (state.cleared.length !== board.tiles) return;
    if (state.mode === 'challenge') {
      state.challengeScore = Math.floor(state.cleared.length / 2);
      endChallenge(true);
      return;
    }
    state.finalMs = elapsedMs();
    stopClock();
    if (state.mode === 'daily') {
      var today = E.todayString();
      if (daily.lastDone !== today) {
        var yesterday = E.todayString(new Date(Date.now() - 86400000));
        daily.streak = daily.lastDone === yesterday ? daily.streak + 1 : 1;
        daily.lastDone = today;
      }
      saveDaily();
      play('daily');
      buzz([16, 60, 16, 60, 40]);
      render();
      return;
    }
    var stars = E.starsFor(board.tiles, state.finalMs);
    state.stars = stars;
    if (stars > (Math.floor(progress.stars[state.level]) || 0)) progress.stars[state.level] = stars;
    noteBest(state.level, state.finalMs);
    play('level');
    buzz([14, 50, 14, 50, 30]);
    showStars(stars);
    if (state.level === E.TOTAL_LEVELS) {
      state.runFinished = true;
      saveProgress();
      render();
      return;
    }
    saveProgress();
    render();
    advanceTimer = window.setTimeout(function () {
      advanceTimer = null;
      goLevel(state.level + 1);
    }, 1600);
  }

  function tap(tile) {
    var levelDone = state.cleared.length === board.tiles;
    if (levelDone || state.wrong.length > 0) return;
    if (state.mode === 'challenge' && state.challengeDone) return;
    if (state.cleared.indexOf(tile.key) !== -1) return;

    var already = state.picked.indexOf(tile.key);
    if (already !== -1) {
      state.picked.splice(already, 1);
      play('pick');
      render();
      return;
    }
    if (state.picked.length === 0) {
      state.picked = [tile.key];
      play('pick');
      buzz(10);
      render();
      return;
    }

    var firstKey = state.picked[0];
    var first = board.cells.find(function (entry) { return entry && entry.key === firstKey; });
    if (!first) return;
    state.moves += 1;

    if (first.motif.id === tile.motif.id) {
      var firstButton = tileButtons.get(firstKey);
      var secondButton = tileButtons.get(tile.key);
      state.picked = [];
      state.cleared.push(firstKey, tile.key);
      if (state.mode === 'challenge') state.challengeScore += 1;
      play('match');
      buzz(18);
      render();
      burst(firstButton, first.motif.id);
      burst(secondButton, tile.motif.id);
      afterClear();
      return;
    }

    state.wrong = [firstKey, tile.key];
    play('wrong');
    buzz([26, 40, 26]);
    render();
    wrongTimer = window.setTimeout(function () {
      wrongTimer = null;
      state.wrong = [];
      state.picked = [];
      render();
    }, 620);
  }

  /* ---------- مؤثرات المطابقة ---------- */

  function reducedMotion() {
    try {
      return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (error) {
      return false;
    }
  }

  function burstLayer() {
    var layer = el.board.querySelector('.mj-burst');
    if (layer) return layer;
    layer = document.createElement('div');
    layer.className = 'mj-burst';
    layer.setAttribute('aria-hidden', 'true');
    el.board.appendChild(layer);
    return layer;
  }

  /* شرارات ذهبية حوالين الطوبتين اللي اتطابقوا. الطبقة كلها pointer-events: none
     عشان ما توقفش الضغط على الطوبات اللي تحتها. */
  function burst(button) {
    if (!button || reducedMotion()) return;
    var layer = burstLayer();
    var boardRect = el.board.getBoundingClientRect();
    var rect = button.getBoundingClientRect();
    var cx = rect.left - boardRect.left + rect.width / 2;
    var cy = rect.top - boardRect.top + rect.height / 2;

    var ring = document.createElement('span');
    ring.className = 'mj-ring';
    ring.style.left = cx + 'px';
    ring.style.top = cy + 'px';
    ring.style.setProperty('--mj-ring-size', Math.round(Math.max(rect.width, rect.height) * 2) + 'px');
    layer.appendChild(ring);
    window.setTimeout(function () { if (ring.parentNode) ring.parentNode.removeChild(ring); }, 640);

    for (var i = 0; i < 7; i += 1) {
      var spark = document.createElement('span');
      spark.className = 'mj-spark';
      var angle = (Math.PI * 2 * i) / 7 + (Math.random() - 0.5) * 0.6;
      var distance = 22 + Math.random() * 24;
      spark.style.left = cx + 'px';
      spark.style.top = cy + 'px';
      spark.style.setProperty('--dx', Math.round(Math.cos(angle) * distance) + 'px');
      spark.style.setProperty('--dy', Math.round(Math.sin(angle) * distance) + 'px');
      spark.style.animationDelay = (i * 9) + 'ms';
      layer.appendChild(spark);
      window.setTimeout(function (node) {
        return function () { if (node.parentNode) node.parentNode.removeChild(node); };
      }(spark), 760);
    }

    button.classList.add('mj-tile-pop');
    window.setTimeout(function () { button.classList.remove('mj-tile-pop'); }, 340);
  }

  function showStars(count) {
    if (!count || reducedMotion()) return;
    var flash = document.createElement('div');
    flash.className = 'mj-starflash';
    flash.textContent = starsMark(count);
    flash.setAttribute('aria-hidden', 'true');
    burstLayer().appendChild(flash);
    window.setTimeout(function () { if (flash.parentNode) flash.parentNode.removeChild(flash); }, 1560);
  }

  /* ---------- المشاركة كصورة ---------- */

  function sharePayload() {
    if (state.mode === 'challenge') {
      return {
        headline: 'تحدي ٦٠ ثانية',
        big: toArabic(state.challengeScore),
        caption: 'زوج في ٦٠ ثانية',
        detail: 'أفضل نتيجة ' + pairWord(settings.challengeBest || 0),
        stars: 0
      };
    }
    if (state.mode === 'daily') {
      return {
        headline: 'تحدي اليوم',
        big: clockText(state.finalMs),
        caption: toArabic(board.tiles) + ' طوبة',
        detail: moveWord(state.moves),
        stars: 0
      };
    }
    return {
      headline: 'المرحلة ' + toArabic(state.level) + ' من ' + toArabic(E.TOTAL_LEVELS),
      big: clockText(state.finalMs),
      caption: toArabic(board.tiles) + ' طوبة' + shapeLine(),
      detail: moveWord(state.moves),
      stars: state.stars
    };
  }

  function shareText() {
    if (state.mode === 'challenge') return 'جمعت ' + pairWord(state.challengeScore) + ' في تحدي الستين ثانية في ماهجونج.';
    if (state.mode === 'daily') return 'خلصت تحدي اليوم في ماهجونج في ' + clockText(state.finalMs) + '.';
    return 'خلصت المرحلة ' + toArabic(state.level) + ' في ماهجونج في ' + clockText(state.finalMs) + ' و' + starsMark(state.stars) + '.';
  }

  function drawStar(ctx, cx, cy, outer, inner) {
    ctx.beginPath();
    for (var i = 0; i < 10; i += 1) {
      var radius = i % 2 === 0 ? outer : inner;
      var angle = -Math.PI / 2 + (i * Math.PI) / 5;
      var x = cx + Math.cos(angle) * radius;
      var y = cy + Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function drawShareCard(payload) {
    var canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    var ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return null;

    var css = window.getComputedStyle(document.body);
    var dark = (css.getPropertyValue('--mj-board-2') || '').trim() || '#0f4741';
    var deep = (css.getPropertyValue('--mj-board-3') || '').trim() || '#0a2f2c';
    var gold = (css.getPropertyValue('--mj-gold') || '').trim() || '#d8a93f';
    var light = (css.getPropertyValue('--mj-tile-a') || '').trim() || '#f7ead0';
    var font = '"Segoe UI", "Noto Naskh Arabic", "Noto Sans Arabic", Tahoma, sans-serif';

    var grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, dark);
    grad.addColorStop(1, deep);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = gold;
    ctx.lineWidth = 5;
    ctx.strokeRect(46, 46, canvas.width - 92, canvas.height - 92);

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';

    ctx.fillStyle = light;
    ctx.font = '600 72px ' + font;
    ctx.fillText('ماهجونج', canvas.width / 2, 190);

    ctx.fillStyle = gold;
    ctx.font = '500 46px ' + font;
    ctx.fillText(payload.headline, canvas.width / 2, 292);

    ctx.fillStyle = light;
    ctx.font = '700 190px ' + font;
    ctx.fillText(payload.big, canvas.width / 2, 590);

    ctx.fillStyle = gold;
    ctx.font = '500 44px ' + font;
    ctx.fillText(payload.caption, canvas.width / 2, 690);

    if (payload.stars > 0) {
      var gap = 150;
      var startX = canvas.width / 2 - gap;
      for (var s = 0; s < 3; s += 1) {
        drawStar(ctx, startX + s * gap, 850, 56, 24);
        if (s < payload.stars) {
          ctx.fillStyle = gold;
          ctx.fill();
        } else {
          ctx.strokeStyle = gold;
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      }
    }

    ctx.fillStyle = light;
    ctx.font = '400 40px ' + font;
    ctx.fillText(payload.detail, canvas.width / 2, payload.stars > 0 ? 990 : 850);

    ctx.fillStyle = gold;
    ctx.font = '400 34px ' + font;
    ctx.fillText('instinct-mahjong.github.io', canvas.width / 2, canvas.height - 96);

    return canvas;
  }

  function downloadBlob(blob, name) {
    try {
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = name;
      document.body.appendChild(link);
      link.click();
      window.setTimeout(function () {
        URL.revokeObjectURL(url);
        if (link.parentNode) link.parentNode.removeChild(link);
      }, 4000);
      return true;
    } catch (error) {
      return false;
    }
  }

  function showPreview(dataUrl) {
    if (!dataUrl) return;
    var overlay = document.createElement('div');
    overlay.className = 'mj-share-preview';
    var img = document.createElement('img');
    img.src = dataUrl;
    img.alt = 'نتيجتك في ماهجونج';
    var hint = document.createElement('p');
    hint.className = 'mj-share-hint';
    hint.textContent = 'دوس مطول على الصورة واحفظها، وبعدين ابعتها زي أي صورة.';
    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'mj-share-close';
    close.textContent = 'تمام';
    close.addEventListener('click', function () {
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
    });
    overlay.appendChild(img);
    overlay.appendChild(hint);
    overlay.appendChild(close);
    document.body.appendChild(overlay);
  }

  function shareResult() {
    var payload = sharePayload();
    var canvas = drawShareCard(payload);
    if (!canvas) return;

    var dataUrl = '';
    try { dataUrl = canvas.toDataURL('image/png'); } catch (error) { dataUrl = ''; }

    /* جوّا تطبيق الأندرويد: بنبعت الصورة للجسر اللي بيفتح قائمة المشاركة في الموبايل. */
    var bridge = window.MahjongBridge;
    if (dataUrl && bridge && typeof bridge.shareImage === 'function') {
      try {
        bridge.shareImage(dataUrl.replace(/^data:image\/png;base64,/, ''));
        return;
      } catch (error) {
        /* لو الجسر اتخنق، نكمل بالمتصفح */
      }
    }

    var finish = function (blob) {
      var file = null;
      if (blob) {
        try { file = new File([blob], 'mahjong.png', { type: 'image/png' }); } catch (error) { file = null; }
      }
      if (file && window.navigator && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], text: shareText() }).catch(function () {
          if (!blob || !downloadBlob(blob, 'mahjong.png')) showPreview(dataUrl);
        });
        return;
      }
      if (blob && downloadBlob(blob, 'mahjong.png')) return;
      showPreview(dataUrl);
    };

    if (canvas.toBlob) {
      canvas.toBlob(function (blob) { finish(blob); }, 'image/png');
      return;
    }
    finish(null);
  }

  /* ---------- الأحداث ---------- */

  el.board.addEventListener('click', function (event) {
    var button = event.target.closest('button.mj-tile');
    if (!button || button.disabled) return;
    var key = button.dataset.key;
    var tile = board.cells.find(function (entry) { return entry && entry.key === key; });
    if (tile) tap(tile);
  });

  el.restart.addEventListener('click', function () {
    if (state.confirmRestart) {
      if (confirmTimer) { window.clearTimeout(confirmTimer); confirmTimer = null; }
      restart();
      return;
    }
    state.confirmRestart = true;
    render();
    confirmTimer = window.setTimeout(function () {
      confirmTimer = null;
      state.confirmRestart = false;
      render();
    }, 5000);
  });

  el.daily.addEventListener('click', function () {
    startDaily();
  });

  el.challenge.addEventListener('click', function () {
    startChallenge();
  });

  el.share.addEventListener('click', function () {
    shareResult();
  });

  el.again.addEventListener('click', function () {
    restart();
  });

  el.back.addEventListener('click', function () {
    backToLevels();
  });

  el.sound.addEventListener('click', function () {
    settings.sound = !settings.sound;
    writeStore(STORE_SETTINGS, settings);
    syncSwitches();
    if (settings.sound) play('pick');
  });

  el.haptics.addEventListener('click', function () {
    settings.haptics = !settings.haptics;
    writeStore(STORE_SETTINGS, settings);
    syncSwitches();
    buzz(20);
  });

  /* ---------- التشغيل ---------- */

  buildThemeChips();
  applyTheme(settings.theme);
  syncSwitches();

  if (state.runFinished) {
    board = E.makeBoard(E.TOTAL_LEVELS);
  } else {
    board = E.makeBoard(state.level);
  }
  state.finalMs = 0;
  state.startedAt = Date.now();
  render();
  startClock();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () {
        /* من غير service worker، اللعبة بتشتغل عادي بس محتاجة نت */
      });
    });
  }

  var installPrompt = null;
  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    installPrompt = event;
    el.install.hidden = false;
  });
  el.install.addEventListener('click', function () {
    if (!installPrompt) return;
    installPrompt.prompt();
    Promise.resolve(installPrompt.userChoice).catch(function () { return null; }).then(function () {
      installPrompt = null;
      el.install.hidden = true;
    });
  });
  window.addEventListener('appinstalled', function () {
    installPrompt = null;
    el.install.hidden = true;
  });
}());
