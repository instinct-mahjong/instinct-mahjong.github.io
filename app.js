'use strict';

/* واجهة اللعبة: العوالم، اللوح، الأصوات، الشخصية المصرية، النجوم، الإنجازات،
   نتايج اللاعب، تحدي اليوم، تحدي الستين ثانية، ولعب اتنين على موبايل واحد.
   كل حسابات اللوح في engine.js، والملف ده بيتعامل مع الشاشة بس. */

(function () {
  var E = window.MJEngine;
  var AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
  var STORE_SAVE = 'mahjong-save.v2';
  var RESULTS_ROWS = 40;
  var STORE_PROGRESS_V1 = 'mahjong-progress.v1';
  var STORE_SETTINGS = 'mahjong-settings.v1';
  var STORE_DAILY = 'mahjong-daily.v1';
  var KEEP_BEST = 2000;
  var SITE_VERSION = '1.27';

  var el = {
    fact: document.getElementById('fact'),
    board: document.getElementById('board'),
    status: document.getElementById('status'),
    hudText: document.getElementById('hud-text'),
    moves: document.getElementById('moves'),
    clock: document.getElementById('clock'),
    restart: document.getElementById('restart'),
    daily: document.getElementById('daily'),
    challenge: document.getElementById('challenge'),
    duoBtn: document.getElementById('duo-btn'),
    achievementsBtn: document.getElementById('achievements-btn'),
    resultsBtn: document.getElementById('results-btn'),
    undo: document.getElementById('undo'),
    hint: document.getElementById('hint'),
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
    worlds: document.getElementById('worlds'),
    tileSets: document.getElementById('tilesets'),
    layouts: document.getElementById('layouts'),
    views: document.getElementById('views'),
    sound: document.getElementById('sound'),
    haptics: document.getElementById('haptics'),
    voice: document.getElementById('voice'),
    photoBtn: document.getElementById('photo-btn'),
    photoBox: document.getElementById('photo-box'),
    photoImg: document.getElementById('photo-img'),
    photoRemove: document.getElementById('photo-remove'),
    photoInput: document.getElementById('photo-input'),
    legend: document.getElementById('legend'),
    duo: document.getElementById('duo'),
    duoA: document.getElementById('duo-a'),
    duoB: document.getElementById('duo-b'),
    character: document.getElementById('character'),
    bubble: document.getElementById('bubble'),
    modal: document.getElementById('modal'),
    modalTitle: document.getElementById('modal-title'),
    modalBody: document.getElementById('modal-body'),
    modalClose: document.getElementById('modal-close'),
    toast: document.getElementById('toast'),
    version: document.getElementById('version'),
    rotateHint: document.getElementById('rotate-hint'),
    rotateHintClose: document.getElementById('rotate-hint-x'),
    sheet: document.getElementById('sheet'),
    sheetBody: document.getElementById('sheet-body'),
    sheetX: document.getElementById('sheet-x'),
    sheetBtn: document.getElementById('sheet-btn'),
    backBtn: document.getElementById('back-btn'),
    scoreNum: document.getElementById('score-num'),
    tray: document.getElementById('tray'),
    shuffle: document.getElementById('shuffle'),
    hintBadge: document.getElementById('hint-badge'),
    intro: document.getElementById('intro'),
    introKicker: document.getElementById('intro-kicker'),
    introTitle: document.getElementById('intro-title'),
    introSub: document.getElementById('intro-sub'),
    combo: document.getElementById('combo'),
    comboNum: document.getElementById('combo-num'),
    react: document.getElementById('react'),
    music: document.getElementById('music'),
    show: document.getElementById('show'),
    showWord: document.getElementById('show-word'),
    wordGlyph: document.getElementById('word-glyph'),
    wordLatin: document.getElementById('word-latin'),
    wordAr: document.getElementById('word-ar'),
    wordMean: document.getElementById('word-mean'),
    showBrand: document.getElementById('show-brand'),
    showLine: document.getElementById('show-line'),
    showSkip: document.getElementById('show-skip'),
    introBtn: document.getElementById('intro-btn'),
    undoBadge: document.getElementById('undo-badge'),
    fitBtn: document.getElementById('fit-btn'),
    top: document.querySelector('.mj-top'),
    rowExtra: document.getElementById('row-extra'),
    rowMore: document.getElementById('row-more')
  };

  function toArabic(value) {
    return String(value).replace(/\d/g, function (digit) { return AR_DIGITS[Number(digit)]; });
  }

  function clockText(ms) {
    var total = Math.max(0, Math.floor(ms / 1000));
    var minutes = Math.floor(total / 60);
    var seconds = total % 60;
    return toArabic(minutes) + ':' + toArabic(seconds < 10 ? '0' + seconds : seconds);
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

  /* ---------- الحفظ والترحيل ---------- */

  function emptyWorld() {
    return { level: 1, stars: {}, best: {}, finished: false };
  }

  function normaliseSave(raw) {
    var save = { v: 2, worlds: {}, achievements: {} };
    var worlds = (raw && raw.worlds) || {};
    E.WORLDS.forEach(function (world) {
      var source = worlds[world.id] || {};
      var entry = emptyWorld();
      entry.level = Math.max(1, Math.min(world.levels, Math.floor(source.level) || 1));
      entry.stars = source.stars && typeof source.stars === 'object' ? source.stars : {};
      entry.best = source.best && typeof source.best === 'object' ? source.best : {};
      /* finished كان معناه "خلصت العالم" وقت ما كان ٥ مراحل بس؛ بنتأكد إنه فعلاً
         وصل لآخر مرحلة، عشان تقدم قديم ما يفتحش إنجازات غلط. */
      entry.finished = Boolean(source.finished) && entry.level >= world.levels;
      save.worlds[world.id] = entry;
    });
    save.achievements = raw && raw.achievements && typeof raw.achievements === 'object' ? raw.achievements : {};
    return save;
  }

  /* ترحيل تقدّم v1: مستواه الحالي بيبقى في العالم الفرعوني زي ما هو. */
  function migrateFromV1() {
    var old = readStore(STORE_PROGRESS_V1, null);
    if (!old) return null;
    var save = normaliseSave({});
    var level = Math.max(1, Math.min(E.TOTAL_LEVELS_V1 || 1000, Math.floor(old.level) || 1));
    save.worlds.pharaoh.level = Math.max(1, Math.min(E.worldById('pharaoh').levels, level));
    save.worlds.pharaoh.stars = old.stars && typeof old.stars === 'object' ? old.stars : {};
    save.worlds.pharaoh.best = old.best && typeof old.best === 'object' ? old.best : {};
    save.worlds.pharaoh.finished = Boolean(old.finished) && save.worlds.pharaoh.level >= E.worldById('pharaoh').levels;
    return save;
  }

  var stored = readStore(STORE_SAVE, null);
  var save = stored ? normaliseSave(stored) : (migrateFromV1() || normaliseSave({}));

  /* لو سجل النسخة القديمة (v1) فيه تقدم أكبر من اللي محفوظ، بنرجّعه.
     السجل القديم ما بيتمسحش، فده بيشتغل مرة واحدة بس وبيبقى آمن لو اتكرر. */
  function restoreFromV1() {
    var old = readStore(STORE_PROGRESS_V1, null);
    if (!old) return false;
    var changed = false;
    var pharaoh = worldState('pharaoh');
    var oldLevel = Math.max(1, Math.min(E.LEVELS_PER_WORLD, Math.floor(old.level) || 1));
    if (oldLevel > pharaoh.level) {
      pharaoh.level = oldLevel;
      changed = true;
    }
    ['stars', 'best'].forEach(function (key) {
      var source = old[key];
      if (!source || typeof source !== 'object') return;
      Object.keys(source).forEach(function (level) {
        var value = Math.floor(source[level]) || 0;
        if (!value) return;
        if (key === 'best') {
          var current = pharaoh.best[level];
          if (typeof current !== 'number' || value < current) { pharaoh.best[level] = value; changed = true; }
        } else if (value > (Math.floor(pharaoh.stars[level]) || 0)) {
          pharaoh.stars[level] = value;
          changed = true;
        }
      });
    });
    return changed;
  }

  var settings = readStore(STORE_SETTINGS, {});
  settings.sound = settings.sound !== false;
  settings.haptics = settings.haptics !== false;
  settings.voice = settings.voice !== false;
  settings.challengeBest = Math.max(0, Math.floor(settings.challengeBest) || 0);
  settings.photo = typeof settings.photo === 'string' && settings.photo.indexOf('data:image/') === 0 ? settings.photo : '';
  settings.theme = E.themeById(settings.theme).id;
  settings.tileSet = settings.tileSet && settings.tileSet !== 'auto' && E.TILE_SETS[settings.tileSet] ? settings.tileSet : 'auto';
  settings.world = E.worldById(settings.world).id;
  settings.layout = settings.layout === 'turtle' || settings.layout === 'portrait' ? settings.layout : 'auto';
  settings.view = settings.view === '3d' ? '3d' : '2d';
  settings.music = settings.music !== false;
  settings.introSeen = settings.introSeen === true;

  var daily = readStore(STORE_DAILY, {});
  daily.lastDone = typeof daily.lastDone === 'string' ? daily.lastDone : '';
  daily.streak = Math.floor(daily.streak) || 0;

  function worldState(id) {
    return save.worlds[id] || (save.worlds[id] = emptyWorld());
  }

  function persist() {
    if (!writeStore(STORE_SAVE, save)) storageOk = false;
  }

  function persistSettings() {
    writeStore(STORE_SETTINGS, settings);
  }

  var storageOk = true;

  /* ---------- الحالة ---------- */

  var state = {
    mode: 'levels', /* levels أو daily أو challenge أو duo */
    world: settings.world,
    level: worldState(settings.world).level,
    resumedFrom: 0,
    picked: [],
    cleared: [],
    history: [],
    hint: [],
    wrong: [],
    moves: 0,
    startedAt: 0,
    finalMs: 0,
    confirmRestart: false,
    tray: [],
    combo: 0,
    lastClearAt: 0,
    hintLeft: 99,
    undoLeft: 99,
    stars: 0,
    challengeScore: 0,
    challengeEndsAt: 0,
    challengeDone: false,
    duoTurn: 0,
    duoLevel: 1,
    duoScores: [0, 0],
    duoDone: false
  };

  var board = null;
  var builtKey = '';
  var wrongTimer = null;
  var advanceTimer = null;
  var confirmTimer = null;
  var clockTimer = null;
  var audioCtx = null;
  var tileButtons = new Map();
  var voiceAudio = null;
  var bubbleTimer = null;
  var lastSpeak = { id: '', at: 0 };

  /* ---------- الأصوات ---------- */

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
      /* كل تتابع بيرفع النغمة نص درجة، فالسلسلة بتبقى مسموعة */
      var lift = Math.pow(2, Math.min(7, (state.combo || 1) - 1) / 12);
      tone(ctx, 660 * lift, now, 0.16, 'sine', 0.16);
      tone(ctx, 990 * lift, now + 0.06, 0.22, 'sine', 0.12);
      tone(ctx, 1320 * lift, now + 0.06, 0.18, 'triangle', 0.05);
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

  /* ---------- v1.23: مزيكا خفيفة، تتابع، وكلام الشخصية ---------- */

  /* مزيكا هادية من غير ملفات صوت: أربيجيو على مقام خماسي، بتوته واطية
     عشان متغلبش صوت الشخصية ولا أصوات اللعب. */
  var music = { timer: null, gain: null, step: 0 };
  var PENTA = [0, 3, 5, 7, 10, 12, 15, 12, 10, 7, 5, 3];
  var musicStarted = false;

  function musicNode(ctx) {
    if (!music.gain) {
      music.gain = ctx.createGain();
      music.gain.gain.value = 0.055;
      music.gain.connect(ctx.destination);
    }
    return music.gain;
  }

  function musicTick() {
    if (!settings.music || !audioCtx || document.hidden) return;
    var ctx = audioCtx;
    var out = musicNode(ctx);
    var now = ctx.currentTime + 0.02;
    var freq = 261.63 * Math.pow(2, PENTA[music.step % PENTA.length] / 12);
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.55, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);
    osc.connect(g);
    g.connect(out);
    osc.start(now);
    osc.stop(now + 1.6);
    if (music.step % 4 === 0) {
      var bass = ctx.createOscillator();
      var bg = ctx.createGain();
      bass.type = 'sine';
      bass.frequency.setValueAtTime(freq / 2, now);
      bg.gain.setValueAtTime(0.0001, now);
      bg.gain.linearRampToValueAtTime(0.35, now + 0.12);
      bg.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);
      bass.connect(bg);
      bg.connect(out);
      bass.start(now);
      bass.stop(now + 2.3);
    }
    music.step += 1;
  }

  function musicStart() {
    if (!settings.music || musicStarted) return;
    var ctx = ensureAudio();
    if (!ctx) return;
    musicNode(ctx);
    musicStarted = true;
    if (music.timer) window.clearInterval(music.timer);
    music.timer = window.setInterval(musicTick, 1450);
    musicTick();
  }

  function musicStop() {
    if (music.timer) { window.clearInterval(music.timer); music.timer = null; }
    musicStarted = false;
  }

  /* المزيكا بتوطى لما الشخصية تتكلم أو صوت اللعب يشتغل */
  function musicDuck(on) {
    if (!music.gain || !audioCtx) return;
    try {
      var t = audioCtx.currentTime;
      music.gain.gain.cancelScheduledValues(t);
      music.gain.gain.linearRampToValueAtTime(on ? 0.012 : 0.055, t + 0.25);
    } catch (error) { /* مش مشكلة لو فشلت */ }
  }

  /* سطر قصير للشخصية فوق الدوك */
  var reactTimer = null;
  var lastReact = '';

  function reactLine(text, options) {
    if (!el.react || !text) return;
    if (el.combo && !el.combo.hidden) return;
    var opts = options || {};
    if (!opts.force && text === lastReact) return;
    lastReact = text;
    el.react.textContent = text;
    if (el.toast) {
      el.toast.classList.remove('mj-toast-on');
      el.toast.hidden = true;
    }
    el.react.hidden = false;
    el.react.classList.add('mj-react-on');
    if (reactTimer) window.clearTimeout(reactTimer);
    reactTimer = window.setTimeout(function () {
      reactTimer = null;
      if (el.react) el.react.classList.remove('mj-react-on');
    }, 2600);
  }

  var PICK_LINES = ['يلا بينا', 'دور على التاني', 'حلو كده', 'كمّل'];
  var MATCH_LINES = ['جامد!', 'تمام كده', 'إيدك خفيفة', 'كده بالظبط'];
  var WRONG_LINES = ['لأ مش دي', 'بص على اللوح تاني', 'مش زوج'];
  var COMBO_LINES = ['تتابع!', 'ماشي كده!', 'نار!', 'متوقفش!'];
  var lineCursor = 0;

  function nextLine(list) {
    lineCursor += 1;
    return list[lineCursor % list.length];
  }

  /* ---------- شارة التتابع ---------- */

  var comboTimer = null;

  function paintCombo() {
    if (!el.combo) return;
    if (state.combo >= 2) {
      el.combo.hidden = false;
      el.comboNum.textContent = '×' + toArabic(state.combo) + ' ' + (state.combo >= 4 ? 'تتابع نار' : 'تتابع');
      el.combo.style.animation = 'none';
      void el.combo.offsetWidth;
      el.combo.style.animation = '';
    } else {
      el.combo.hidden = true;
    }
  }

  function bumpCombo() {
    var now = Date.now();
    state.combo = (now - state.lastClearAt <= 3500) ? state.combo + 1 : 1;
    state.lastClearAt = now;
    paintCombo();
    if (comboTimer) window.clearTimeout(comboTimer);
    comboTimer = window.setTimeout(function () {
      comboTimer = null;
      state.combo = 0;
      if (el.combo) el.combo.hidden = true;
    }, 3600);
    return state.combo;
  }

  /* ---------- عداد النتيجة بيعد لفوق ---------- */

  var scoreShown = 0;
  var scoreRaf = null;

  function paintScore(target) {
    if (!el.scoreNum) return;
    if (reducedMotion() || !window.requestAnimationFrame) {
      scoreShown = target;
      el.scoreNum.textContent = toArabic(target);
      return;
    }
    if (scoreShown === target) { el.scoreNum.textContent = toArabic(target); return; }
    if (scoreRaf) window.cancelAnimationFrame(scoreRaf);
    var from = scoreShown;
    var started = 0;
    var step = function (now) {
      if (!started) started = now;
      var p = Math.min(1, (now - started) / 420);
      var eased = 1 - Math.pow(1 - p, 3);
      scoreShown = Math.round(from + (target - from) * eased);
      el.scoreNum.textContent = toArabic(scoreShown);
      if (p < 1) scoreRaf = window.requestAnimationFrame(step);
      else { scoreShown = target; el.scoreNum.textContent = toArabic(target); scoreRaf = null; }
    };
    scoreRaf = window.requestAnimationFrame(step);
  }

  /* ---------- وميض وشرارات ---------- */

  function flashBoard() {
    if (!el.board || reducedMotion()) return;
    var flash = document.createElement('div');
    flash.className = 'mj-flash';
    flash.setAttribute('aria-hidden', 'true');
    el.board.appendChild(flash);
    window.setTimeout(function () { if (flash.parentNode) flash.parentNode.removeChild(flash); }, 380);
  }

  function celebrate() {
    if (!el.board || reducedMotion()) return;
    var party = document.createElement('div');
    party.className = 'mj-party';
    party.setAttribute('aria-hidden', 'true');
    var colors = ['#f6bb35', '#35b04a', '#ffffff', '#e878a8', '#4aa3e8', '#d93b2f'];
    for (var i = 0; i < 24; i += 1) {
      var bit = document.createElement('span');
      bit.className = 'mj-sparklet';
      bit.style.left = (12 + Math.random() * 76) + '%';
      bit.style.top = (46 + Math.random() * 18) + '%';
      bit.style.background = colors[i % colors.length];
      bit.style.setProperty('--dx', Math.round((Math.random() - 0.5) * 220) + 'px');
      bit.style.setProperty('--dy', Math.round(-120 - Math.random() * 180) + 'px');
      bit.style.setProperty('--rot', Math.round(Math.random() * 540 - 270) + 'deg');
      bit.style.animationDelay = Math.round(Math.random() * 180) + 'ms';
      party.appendChild(bit);
    }
    el.board.appendChild(party);
    window.setTimeout(function () { if (party.parentNode) party.parentNode.removeChild(party); }, 1500);
  }

  /* ---------- بداية المرحلة: كارت صغير + نزول الطوب ---------- */

  function introKickerText() {
    if (state.mode === 'challenge') return 'تحدي ٦٠ ثانية';
    if (state.mode === 'daily') return 'تحدي اليوم';
    if (state.mode === 'duo') return 'اتنين على الموبايل';
    var world = E.worldById(state.world);
    return world ? world.name : 'ماهجونج';
  }

  function introTitleText() {
    if (state.mode === 'challenge') return 'يلا نعد';
    if (state.mode === 'daily') return 'تحدي النهاردة';
    if (state.mode === 'duo') return 'دور ' + toArabic(state.duoTurn + 1);
    return 'المرحلة ' + toArabic(state.level);
  }

  function showIntro() {
    if (!el.intro) return;
    el.introKicker.textContent = introKickerText();
    el.introTitle.textContent = introTitleText();
    el.introSub.textContent = board
      ? (toArabic(board.tiles) + ' طوبة' + (board.layoutName ? ' · ' + board.layoutName : ''))
      : '';
    el.intro.hidden = false;
    el.intro.style.animation = 'none';
    void el.intro.offsetWidth;
    el.intro.style.animation = '';
    window.setTimeout(function () { if (el.intro) el.intro.hidden = true; }, 1550);
  }

  function dealIn() {
    if (!zoomLayer || reducedMotion()) return;
    zoomLayer.classList.add('mj-deal');
    var tiles = zoomLayer.querySelectorAll('.mj-tile-3d');
    for (var i = 0; i < tiles.length; i += 1) {
      var row = Math.floor(i / 6);
      tiles[i].style.setProperty('--d', Math.min(560, row * 26 + (i % 6) * 8) + 'ms');
    }
    window.setTimeout(function () {
      if (!zoomLayer) return;
      zoomLayer.classList.remove('mj-deal');
      for (var j = 0; j < tiles.length; j += 1) tiles[j].style.removeProperty('--d');
    }, 1100);
  }

  /* ---------- الشخصية المصرية ---------- */

  /* كل سطر له ملف صوت متسجّل في ./voice/. لو الصوت مقفول، الكلام يظهر مكتوب بس. */
  var LINES = {
    start: 'يلا بينا، ابدأ من أول طوبة.',
    good: 'جامد! كمّل كده.',
    oops: 'معلش، بص على اللوح تاني.',
    perfect: 'تلات نجوم! إيدك سريعة.',
    levelDone: 'خلصتها. اللي بعدها أحلى.',
    achievement: 'إنجاز جديد، وفتحتلك حاجة.',
    challengeEnd: 'الستين ثانية خلصوا.',
    duo: 'دور التاني.',
    duoEnd: 'خلصتوا. شوف مين كسب.',
    worldDone: 'خلصت العالم كله!',
    idle: 'خد وقتك، أنا هنا.'
  };

  function showBubble(text) {
    if (!el.bubble) return;
    el.bubble.textContent = text;
    /* الشخصية مش على شاشة اللعب، كلامها بيظهر في سطر قصير فوق الدوك */
    reactLine(text);
    el.bubble.classList.add('mj-bubble-on');
    if (bubbleTimer) window.clearTimeout(bubbleTimer);
    bubbleTimer = window.setTimeout(function () {
      bubbleTimer = null;
      if (el.bubble) el.bubble.classList.remove('mj-bubble-on');
    }, 4200);
  }

  /* لو ملف الصوت مش موجود أو المتصفح رفض يشغله، بنستخدم صوت الجهاز العربي. */
  function speakWithDevice(text) {
    try {
      if (!settings.voice || !settings.sound) return;
      if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== 'function') return;
      var utterance = new window.SpeechSynthesisUtterance(text);
      utterance.lang = 'ar-EG';
      utterance.rate = 1;
      utterance.pitch = 0.95;
      var voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
      for (var i = 0; i < voices.length; i += 1) {
        if (voices[i].lang && voices[i].lang.indexOf('ar') === 0) { utterance.voice = voices[i]; break; }
      }
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    } catch (error) {
      /* الكلام مكتوب في الفقاعة على أي حال */
    }
  }

  function speak(id, options) {
    var text = LINES[id];
    if (!text) return;
    var opts = options || {};
    var now = Date.now();
    if (!opts.force && lastSpeak.id === id && now - lastSpeak.at < 8000) return;
    lastSpeak = { id: id, at: now };
    showBubble(text);
    if (!settings.voice || !settings.sound) return;
    try {
      if (!voiceAudio) {
        voiceAudio = new Audio();
        voiceAudio.addEventListener('play', function () { musicDuck(true); });
        voiceAudio.addEventListener('ended', function () { musicDuck(false); });
        voiceAudio.addEventListener('pause', function () { musicDuck(false); });
      }
      voiceAudio.onerror = function () { speakWithDevice(text); };
      voiceAudio.pause();
      voiceAudio.currentTime = 0;
      var recorded = window.MJ_VOICE && window.MJ_VOICE[id];
      voiceAudio.src = recorded ? recorded : './' + id + '.mp3';
      var attempt = voiceAudio.play();
      if (attempt && typeof attempt.catch === 'function') attempt.catch(function () { speakWithDevice(text); });
    } catch (error) {
      speakWithDevice(text);
    }
  }

  /* ---------- الثيمات ومجموعات الرموز ---------- */

  function unlockedThemes() {
    return E.unlockedThemes(save, { dailyStreak: daily.streak, challengeBest: settings.challengeBest }, save.achievements);
  }

  function unlockedTileSets() {
    return E.unlockedTileSets(save, { dailyStreak: daily.streak, challengeBest: settings.challengeBest }, save.achievements);
  }

  function activeTheme() {
    var unlocked = unlockedThemes();
    if (unlocked.indexOf(settings.theme) === -1) settings.theme = 'pharaoh';
    return settings.theme;
  }

  /* "auto" معناها إن كل عالم بيرسم برموزه؛ ولو اللاعب اختار مجموعة فتحها، بتتستخدم في كل حاجة. */
  function activeTileSet() {
    if (settings.tileSet !== 'auto') {
      if (unlockedTileSets().indexOf(settings.tileSet) !== -1) return settings.tileSet;
      settings.tileSet = 'auto';
    }
    return E.worldById(state.world).tileSet;
  }

  /* ---------- تخطيط اللوح: عمودي في الشاشة الطويلة، السلحفاة في العرضية ---------- */

  function portraitNow() {
    return window.innerHeight > window.innerWidth;
  }

  /* التخطيط اللي اللوح بيتبني بيه دلوقتي. «تلقائي» بيختار العمودي في
     الوضع الطولي والسلحفاة في العرضي، والتخطيط العمودي بيتغيّر مع المرحلة. */
  function activeLayoutId() {
    if (settings.layout === 'turtle') return 'turtle';
    if (settings.layout === 'portrait') return E.portraitLayoutForLevel(state.level).id;
    if (!portraitNow()) return 'turtle';
    return E.portraitLayoutForLevel(state.level).id;
  }

  function classicBoard() {
    return E.makeClassicBoard('classic-' + Date.now(), settings.tileSet, E.motifCountForLevel(state.level), activeLayoutId());
  }

  function applyTheme() {
    var theme = E.themeById(activeTheme());
    document.documentElement.setAttribute('data-theme', theme.id);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme.color);
    persistSettings();
  }

  /* يعيد بناء اللوح الحالي بنفس المرحلة بعد تغيير الرموز. */
  function reloadBoard() {
    if (state.mode === 'challenge') { startChallenge(); return; }
    if (state.mode === 'duo') { startDuo(); return; }
    if (state.mode === 'daily') { startDaily(); return; }
    resetBoardState();
    /* في الوضع الكلاسيكي اللوح هو السلحفاة نفسها، فتغيير الرموز بيعيد بناءها
       بالرموز الجديدة بدل ما يقلب اللعب للوح تاني */
    board = state.mode === 'classic'
      ? classicBoard()
      : E.makeBoard(state.level, state.world);
    builtKey = '';
    startClock();
    render();
  }

  function buildChips() {
    if (el.themes) {
      el.themes.innerHTML = '';
      var unlocked = unlockedThemes();
      E.THEMES.forEach(function (theme) {
        var locked = unlocked.indexOf(theme.id) === -1;
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'mj-chip' + (settings.theme === theme.id ? ' mj-chip-on' : '') + (locked ? ' mj-chip-locked' : '');
        button.setAttribute('data-theme', theme.id);
        button.setAttribute('aria-pressed', String(settings.theme === theme.id));
        button.textContent = locked ? theme.name + ' 🔒' : theme.name;
        button.addEventListener('click', function () {
          if (locked) {
            openAchievements();
            return;
          }
          settings.theme = theme.id;
          applyTheme();
          buildChips();
          play('pick');
        });
        el.themes.appendChild(button);
      });
    }

    if (el.tileSets) {
      el.tileSets.innerHTML = '';
      var unlockedSets = unlockedTileSets();
      var options = [{ id: 'auto', name: 'تلقائي' }].concat(E.TILE_SET_ORDER.map(function (id) { return { id: id, name: E.TILE_SETS[id].name }; }));
      options.forEach(function (option) {
        var locked = option.id !== 'auto' && unlockedSets.indexOf(option.id) === -1;
        var chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'mj-chip' + (settings.tileSet === option.id ? ' mj-chip-on' : '') + (locked ? ' mj-chip-locked' : '');
        chip.setAttribute('data-tileset', option.id);
        chip.textContent = locked ? option.name + ' 🔒' : option.name;
        chip.addEventListener('click', function () {
          if (locked) { openAchievements(); return; }
          settings.tileSet = option.id;
          persistSettings();
          buildChips();
          reloadBoard();
          play('pick');
        });
        el.tileSets.appendChild(chip);
      });
    }

    if (el.views) {
      el.views.innerHTML = '';
      [{ id: '3d', name: '3D' }, { id: '2d', name: '2D' }].forEach(function (option) {
        var chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'mj-chip' + (settings.view === option.id ? ' mj-chip-on' : '');
        chip.setAttribute('data-view', option.id);
        chip.textContent = option.name;
        chip.addEventListener('click', function () {
          settings.view = option.id;
          persistSettings();
          buildChips();
          if (board && board.layered) { buildLayeredDom(); paintLayered(); }
          play('pick');
        });
        el.views.appendChild(chip);
      });
    }

    if (el.layouts) {
      el.layouts.innerHTML = '';
      var layoutOptions = [
        { id: 'auto', name: 'تلقائي' },
        { id: 'portrait', name: 'عمودي' },
        { id: 'turtle', name: 'السلحفاة' }
      ];
      layoutOptions.forEach(function (option) {
        var chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'mj-chip' + (settings.layout === option.id ? ' mj-chip-on' : '');
        chip.setAttribute('data-layout', option.id);
        chip.textContent = option.name;
        chip.addEventListener('click', function () {
          settings.layout = option.id;
          persistSettings();
          buildChips();
          if (state.mode === 'classic') { reloadBoard(); }
          play('pick');
        });
        el.layouts.appendChild(chip);
      });
    }

    if (el.worlds) {
      el.worlds.innerHTML = '';
      E.WORLDS.forEach(function (world) {
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'mj-world' + (state.world === world.id && state.mode === 'levels' ? ' mj-world-on' : '');
        button.setAttribute('data-world', world.id);
        var done = Math.max(0, worldState(world.id).level - 1);
        var stars = 0;
        var map = worldState(world.id).stars || {};
        Object.keys(map).forEach(function (key) { stars += Math.floor(map[key]) || 0; });
        button.innerHTML = '<span class="mj-world-name">' + world.name + '</span>'
          + '<span class="mj-world-meta">' + toArabic(done) + ' من ' + toArabic(world.levels) + ' · ' + toArabic(stars) + ' ★</span>';
        button.addEventListener('click', function () {
          if (state.mode !== 'levels' || state.world !== world.id) goWorld(world.id);
        });
        el.worlds.appendChild(button);
      });
    }
  }

  function updateTileSetChips() {
    if (!el.legend) return;
    var set = E.tileSetById(board ? board.tileSet : activeTileSet());
    el.legend.textContent = 'الرموز (' + set.name + '): ' + set.motifs.map(function (m) { return m.name; }).join('، ') + '.';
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
    el.clock.textContent = clockText(elapsedMs());
    paintHud();
  }

  /* ---------- سطر الحالة الرفيع فوق اللوح ---------- */

  function hudWorldLabel() {
    if (state.mode === 'challenge') return 'تحدي ٦٠ ثانية';
    if (state.mode === 'daily') return 'تحدي اليوم';
    if (state.mode === 'duo') return 'اتنين · مرحلة ' + toArabic(state.duoLevel);
    var world = E.worldById(state.world);
    return world.short + ' · مرحلة ' + toArabic(state.level);
  }

  function scoreNow() {
    var pairs = Math.floor(state.cleared.length / 2);
    if (state.mode === 'challenge') return 40 + state.challengeScore * 10;
    return 40 + pairs * 10;
  }

  function paintTray() {
    if (!el.tray) return;
    var slots = '';
    for (var i = 0; i < 4; i += 1) {
      var face = state.tray[i];
      slots += '<span class="mj-tray-slot">' + (face
        ? '<svg viewBox="0 0 24 24" aria-hidden="true">' + face.path + '</svg>'
        : '') + '</span>';
    }
    el.tray.innerHTML = slots;
  }

  function paintHud() {
    paintScore(scoreNow());
    if (el.hintBadge) el.hintBadge.textContent = toArabic(state.hintLeft);
    if (el.undoBadge) el.undoBadge.textContent = toArabic(state.undoLeft);
    paintTray();
    if (!el.hudText) return;
    var parts = [hudWorldLabel(), 'IQ ' + toArabic(scoreNow())];
    if (state.mode === 'challenge') {
      parts.push('فاضل ' + clockText(state.challengeDone ? 0 : Math.max(0, state.challengeEndsAt - Date.now())));
      parts.push('الأزواج ' + toArabic(state.challengeScore));
    } else {
      parts.push(clockText(elapsedMs()));
      parts.push('الحركات ' + toArabic(state.moves));
      if (board) parts.push(toArabic(board.tiles - state.cleared.length) + ' طوبة');
    }
    el.hudText.textContent = parts.join(' · ');
  }

  var lastSay = '';

  /* ميل اللوح في وضع ٣D: الطرف البعيد فوق والطرف القريب تحت */
  var VIEW_TILT = 14;
  var VIEW_FIT = 0.97;

  /* رسالة قصيرة تظهر لحظة وتختفي، مش سطر دائم على الشاشة */
  function say(text) {
    if (el.status) el.status.textContent = text;
    if (!text || text === lastSay) return;
    lastSay = text;
    toast(text);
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

  function noteBest(worldId, level, ms) {
    var entry = worldState(worldId);
    var current = entry.best[level];
    if (typeof current !== 'number' || ms < current) {
      entry.best[level] = ms;
      var keys = Object.keys(entry.best);
      if (keys.length > KEEP_BEST) {
        keys.sort(function (a, b) { return Number(a) - Number(b); });
        keys.slice(0, keys.length - KEEP_BEST).forEach(function (key) { delete entry.best[key]; });
      }
    }
    return entry.best[level];
  }

  function noteStars(worldId, level, stars) {
    var entry = worldState(worldId);
    if (stars > (Math.floor(entry.stars[level]) || 0)) entry.stars[level] = stars;
  }

  /* ---------- الإنجازات ---------- */

  function extras() {
    return { dailyStreak: daily.streak, challengeBest: settings.challengeBest };
  }

  function rewardName(reward) {
    if (!reward) return '';
    if (reward.type === 'theme') return 'ثيم ' + E.themeById(reward.id).name;
    if (reward.type === 'tileset') return 'رموز ' + E.tileSetById(reward.id).name;
    return 'شارة ' + (E.BADGES[reward.id] || reward.id);
  }

  function checkAchievements() {
    var fresh = E.freshAchievements(save, extras(), save.achievements);
    if (!fresh.length) return;
    fresh.forEach(function (item) {
      save.achievements[item.id] = new Date().toISOString();
    });
    persist();
    buildChips();
    var names = fresh.map(function (item) {
      return item.title + ' → ' + rewardName(item.reward);
    });
    toast('إنجاز جديد: ' + names.join(' · '));
    speak('achievement', { force: true });
  }

  function openAchievements() {
    var list = E.achievementStatus(save, extras(), save.achievements);
    var html = '<ul class="mj-list">';
    list.forEach(function (item) {
      var rewardLabel = rewardName(item.reward);
      var pct = Math.round((item.value / item.goal) * 100);
      html += '<li class="mj-list-item' + (item.unlocked ? ' mj-list-done' : '') + '">'
        + '<div class="mj-list-head"><span>' + (item.unlocked ? '✓ ' : '') + item.title + '</span><span class="mj-list-reward">' + rewardLabel + '</span></div>'
        + '<div class="mj-list-desc">' + item.desc + ' · ' + toArabic(item.value) + '/' + toArabic(item.goal) + '</div>'
        + '<div class="mj-bar"><span style="width:' + pct + '%"></span></div>'
        + '</li>';
    });
    html += '</ul>';
    openModal('الإنجازات', html);
  }

  /* ---------- نتايج اللاعب ---------- */

  function openResults() {
    var world = E.worldById(state.world);
    var entry = worldState(world.id);
    var levels = Object.keys(entry.stars).map(Number).sort(function (a, b) { return a - b; });
    var totalStars = 0;
    levels.forEach(function (level) { totalStars += Math.floor(entry.stars[level]) || 0; });
    var pct = world.levels ? Math.round((levels.length / world.levels) * 100) : 0;
    var avg = levels.length ? Math.round((totalStars / levels.length) * 10) / 10 : 0;
    var html = '<p class="mj-modal-line">' + world.name + ' · ' + toArabic(levels.length) + ' مرحلة خلصتها من ' + toArabic(world.levels) + ' · ' + toArabic(pct) + '٪ · ' + toArabic(totalStars) + ' نجمة'
      + (levels.length ? ' · معدل ' + toArabic(avg) + ' نجمة للمرحلة' : '') + '</p>';
    if (!levels.length) {
      html += '<p class="mj-modal-line">لسه ما خلصتش مرحلة في العالم ده. ابدأ وارجع هنا تشوف أحسن أوقاتك.</p>';
    } else {
      /* المراحل بقت بالآلاف، فبنجيب آخر ٤٠ مرحلة بس عشان الشاشة تفضل خفيفة. */
      var recent = levels.slice(-RESULTS_ROWS).reverse();
      html += '<div class="mj-table"><div class="mj-table-head"><span>المرحلة</span><span>النجوم</span><span>أحسن وقت</span></div>';
      recent.forEach(function (level) {
        var stars = Math.floor(entry.stars[level]) || 0;
        var best = entry.best[level];
        html += '<div class="mj-table-row"><span>' + toArabic(level) + '</span><span class="mj-stars-cell">' + starsMark(stars) + '</span><span>' + (typeof best === 'number' ? clockText(best) : '—') + '</span></div>';
      });
      html += '</div>';
      if (levels.length > recent.length) {
        html += '<p class="mj-modal-line mj-modal-dim">بتبص على آخر ' + toArabic(recent.length) + ' مرحلة من ' + toArabic(levels.length) + '. الباقي متسجل على الموبايل.</p>';
      }
    }
    var others = E.WORLDS.filter(function (w) { return w.id !== world.id; }).map(function (w) {
      var e2 = worldState(w.id);
      var count = Object.keys(e2.stars).length;
      return w.name + ': ' + toArabic(count) + ' مرحلة';
    }).join(' · ');
    html += '<p class="mj-modal-line mj-modal-dim">' + others + '</p>';
    openModal('نتايجي', html);
  }

  function openModal(title, html) {
    if (!el.modal) return;
    el.modalTitle.textContent = title;
    el.modalBody.innerHTML = html;
    el.modal.hidden = false;
  }

  function closeModal() {
    if (el.modal) el.modal.hidden = true;
  }

  function toast(text) {
    if (!el.toast) return;
    if (el.combo && !el.combo.hidden) return;
    if (el.react) {
      el.react.classList.remove('mj-react-on');
      el.react.hidden = true;
      if (reactTimer) { window.clearTimeout(reactTimer); reactTimer = null; }
    }
    el.toast.textContent = text;
    el.toast.hidden = false;
    el.toast.classList.add('mj-toast-on');
    window.setTimeout(function () {
      if (el.toast) {
        el.toast.classList.remove('mj-toast-on');
        el.toast.hidden = true;
      }
    }, 3600);
  }

  /* ---------- اللوح ---------- */

  function starsMark(count) {
    var n = Math.max(0, Math.min(3, Math.floor(count) || 0));
    var out = '';
    for (var i = 0; i < 3; i += 1) out += i < n ? '★' : '☆';
    return out;
  }

  function glyph(motif) {
    return '<svg class="mj-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (motif.path || '') + '</svg>';
  }

  var SKYLINE = '<svg class="mj-skyline" viewBox="0 0 336 336" preserveAspectRatio="none" aria-hidden="true" focusable="false">'
    + '<circle cx="252" cy="78" r="26"/><path d="M34 302 112 176 190 302Z"/><path d="M150 302 208 210 266 302Z"/>'
    + '<path d="M236 302 274 244 312 302Z"/><path class="mj-horizon" d="M0 302h336"/></svg>';

  function boardKey() {
    if (state.mode === 'classic') return 'classic:' + board.seed;
    if (state.mode === 'challenge') return 'challenge:' + board.seed;
    if (state.mode === 'duo') return 'duo:' + state.world + ':' + state.duoLevel + ':' + board.seed;
    if (state.mode === 'daily') return 'daily:' + board.seed;
    return 'levels:' + state.world + ':' + state.level;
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
      button.innerHTML = glyph(tile.motif);
      return button;
    });
    tileButtons.clear();
    el.board.innerHTML = SKYLINE;
    cells.forEach(function (cell) {
      if (cell.dataset && cell.dataset.key) tileButtons.set(cell.dataset.key, cell);
      el.board.appendChild(cell);
    });
    el.board.dataset.cols = String(board.cols);
    var gap = board.cols >= 8 ? 6 : 7;
    var pad = board.cols >= 8 ? 10 : 11;
    var avail = (el.board.parentElement && el.board.parentElement.clientWidth) || window.innerWidth;
    var cell = Math.floor((avail - 40 - 2 * pad - (board.cols - 1) * gap) / board.cols);
    if (cell > 44) cell = 44;
    if (cell < 24) cell = 24;
    el.board.style.setProperty('--mj-cell', cell + 'px');
    el.board.style.width = (board.cols * cell + (board.cols - 1) * gap + 2 * pad) + 'px';
    el.board.style.gridTemplateColumns = 'repeat(' + board.cols + ', var(--mj-cell))';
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
      button.dataset.hint = state.hint.indexOf(tile.key) !== -1 ? '1' : '0';
      button.setAttribute('aria-pressed', String(current === 'picked'));
      button.setAttribute('aria-label', current === 'cleared' ? 'طوبة ' + tile.motif.name + ' خلصت' : 'طوبة ' + tile.motif.name);
      button.disabled = current === 'cleared';
    });
    if (el.undo) el.undo.disabled = !canUndo();
  }

  function shapeLine() {
    return board.shape === 'rect' ? '' : ' · شكل ' + E.shapeName(board.shape);
  }

  /* وصف سريع لصعوبة المرحلة، عشان اللاعب يحس إنه بيتقدم فعلاً. */
  function levelBand(level) {
    var d = E.difficulty(level);
    if (d < 0.2) return 'سهل';
    if (d < 0.45) return 'متوسط';
    if (d < 0.7) return 'صعب';
    if (d < 0.9) return 'صعب جدًا';
    return 'وحشي';
  }

  function dailyStreakLine() {
    var today = E.todayString();
    var done = daily.lastDone === today;
    if (!daily.streak) return 'لسه ما بدأتش السلسلة';
    return 'سلسلة ' + toArabic(daily.streak) + (daily.streak === 1 ? ' يوم' : ' أيام') + (done ? ' · خلصت النهاردة' : '');
  }

  function moveWord(count) {
    if (count === 1) return 'حركة واحدة';
    if (count === 2) return 'حركتين';
    if (count >= 3 && count <= 10) return toArabic(count) + ' حركات';
    return toArabic(count) + ' حركة';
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

  function paintDuo() {
    if (!el.duo) return;
    if (state.mode !== 'duo') {
      el.duo.hidden = true;
      return;
    }
    el.duo.hidden = false;
    el.duoA.textContent = 'لاعب ١ · ' + pairWord(state.duoScores[0]);
    el.duoB.textContent = 'لاعب ٢ · ' + pairWord(state.duoScores[1]);
    el.duoA.className = 'mj-duo-player' + (state.duoTurn === 0 && !state.duoDone ? ' mj-duo-on' : '');
    el.duoB.className = 'mj-duo-player' + (state.duoTurn === 1 && !state.duoDone ? ' mj-duo-on' : '');
  }

  /* أي لوح جاي من المحرك لازم يترسم بالراسم الطبقي. لو وصل لوح مش طبقي
     لأي سبب، بنحوّله هنا بدل ما يترسم بجريد CSS قديم. */
  function ensureLayered(target) {
    if (!target || target.layered) return target;
    var cells = [];
    var maxX = 0;
    var maxY = 0;
    var cols = target.cols || 1;
    (target.cells || []).forEach(function (tile, index) {
      if (!tile) return;
      var x = (index % cols) * 2;
      var y = Math.floor(index / cols) * 2;
      cells.push({ key: tile.key, motif: tile.motif, x: x, y: y, z: 0 });
      if (x + 2 > maxX) maxX = x + 2;
      if (y + 2 > maxY) maxY = y + 2;
    });
    target.cells = cells;
    target.tiles = cells.length;
    target.sizeX = maxX || 2;
    target.sizeY = maxY || 2;
    target.layered = true;
    return target;
  }

  function render() {
    board = ensureLayered(board);
    if (board && board.layered) { renderLayered(); return; }
    var levelDone = state.cleared.length === board.tiles && board.tiles > 0;
    var world = E.worldById(state.world);
    var entry = worldState(world.id);
    var lastLevel = state.mode === 'levels' && state.level === world.levels;

    if (builtKey !== boardKey()) {
      builtKey = boardKey();
      buildBoardDom();
    }
    paintBoard();
    paintDuo();

    if (state.mode === 'challenge') {
      el.fact.textContent = challengeLine();
    } else if (state.mode === 'duo') {
      el.fact.textContent = 'اتنين على الموبايل · المرحلة ' + toArabic(state.duoLevel) + ' من ' + toArabic(E.DUO_LEVELS) + ' · ' + toArabic(board.tiles) + ' طوبة' + shapeLine();
    } else if (state.mode === 'daily') {
      el.fact.textContent = 'تحدي اليوم · ' + toArabic(board.tiles) + ' طوبة' + shapeLine() + ' · ' + dailyStreakLine();
    } else {
      var earned = Math.floor(entry.stars[state.level]) || 0;
      el.fact.textContent = world.name + ' · المرحلة ' + toArabic(state.level) + ' من ' + toArabic(world.levels) + ' · ' + toArabic(board.tiles) + ' طوبة' + shapeLine() + ' · ' + levelBand(state.level) + (earned ? ' · ' + starsMark(earned) : '');
    }

    var winShowing = (state.mode === 'daily' && levelDone)
      || (state.mode === 'challenge' && state.challengeDone)
      || (state.mode === 'duo' && state.duoDone)
      || (state.mode === 'levels' && levelDone && lastLevel);

    if (winShowing) {
      el.play.hidden = true;
      el.win.hidden = false;
      if (!state.partyDone) {
        state.partyDone = true;
        celebrate();
        play(state.mode === 'duo' ? 'level' : 'daily');
      }
      if (state.mode === 'duo') {
        var a = state.duoScores[0];
        var b = state.duoScores[1];
        el.winTitle.textContent = a === b ? 'تعادل!' : (a > b ? 'لاعب ١ كسب!' : 'لاعب ٢ كسب!');
        el.winLine.textContent = 'لاعب ١: ' + pairWord(a) + ' · لاعب ٢: ' + pairWord(b);
      } else if (state.mode === 'challenge') {
        el.winTitle.textContent = state.challengeScore > 0 ? 'خلصت الستين ثانية!' : 'الوقت خلص';
        el.winLine.textContent = 'جمعت ' + pairWord(state.challengeScore) + ' · أفضل نتيجة ' + pairWord(settings.challengeBest || 0);
      } else if (state.mode === 'daily') {
        el.winTitle.textContent = 'تحدي اليوم خلص!';
        el.winLine.textContent = 'خلصته في ' + moveWord(state.moves) + ' و' + clockText(state.finalMs) + ' · ' + dailyStreakLine();
      } else {
        el.winTitle.textContent = 'خلصت ' + world.name + ' كله!';
        el.winLine.textContent = 'آخر مرحلة خلصت في ' + moveWord(state.moves) + ' و' + clockText(state.finalMs) + ' · ' + starsMark(state.stars);
      }
      el.back.hidden = state.mode === 'levels';
      el.again.textContent = state.mode === 'duo' ? 'العبة تانية' : (state.mode === 'challenge' ? 'العب تاني' : 'ابدأ من الأول');
    } else {
      el.play.hidden = false;
      el.win.hidden = true;
      say(levelDone
        ? (state.mode === 'daily' ? 'تحدي اليوم خلص!' : 'المرحلة ' + toArabic(state.level) + ' خلصت في ' + clockText(state.finalMs) + ' · ' + starsMark(state.stars))
        : state.wrong.length
          ? 'مش زوج. جرّب تاني.'
          : state.picked.length
            ? 'دوّر على الطوبة اللي زيها.'
            : state.mode === 'challenge'
              ? 'اجمع أكبر عدد من الأزواج قبل ما الوقت يخلص.'
              : state.mode === 'duo'
                ? 'دور لاعب ' + toArabic(state.duoTurn + 1) + ': دوس على طوبة وبعدين على اللي زيها.'
                : state.mode === 'levels' && state.resumedFrom > 1
                  ? 'كمّلت من المرحلة ' + toArabic(state.resumedFrom) + '.'
                  : 'دوس على طوبة، وبعدين على اللي زيها.');
      el.moves.textContent = state.mode === 'challenge' ? 'الأزواج ' + toArabic(state.challengeScore) : 'الحركات ' + toArabic(state.moves);
      el.restart.classList.toggle('mj-confirm', !!state.confirmRestart);
      el.daily.textContent = daily.lastDone === E.todayString() ? 'تحدي اليوم ✓' : 'تحدي اليوم';
    }

    el.note.textContent = storageOk ? '' : 'مش قادر يحفظ التقدم على الجهاز ده، التقدم بيضيع لو قفلت الصفحة.';
    paintClock();
    paintHud();
    updateTileSetChips();
  }

  function clearTimers() {
    if (wrongTimer) { window.clearTimeout(wrongTimer); wrongTimer = null; }
    if (advanceTimer) { window.clearTimeout(advanceTimer); advanceTimer = null; }
  }

  function resetBoardState() {
    clearTimers();
    state.picked = [];
    state.cleared = [];
    state.history = [];
    state.hint = [];
    state.wrong = [];
    state.moves = 0;
    state.confirmRestart = false;
    state.tray = [];
    state.partyDone = false;
    state.combo = 0;
    state.lastClearAt = 0;
    state.hintLeft = 99;
    state.undoLeft = 99;
    state.stars = 0;
    state.duoDone = false;
  }

  function goWorld(worldId) {
    state.mode = 'levels';
    state.world = worldId;
    settings.world = worldId;
    state.level = worldState(worldId).level;
    state.resumedFrom = 0;
    resetBoardState();
    board = E.makeBoard(state.level, worldId);
    builtKey = '';
    persistSettings();
    persist();
    buildChips();
    startClock();
    render();
    speak('start');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function goLevel(level) {
    state.mode = 'levels';
    state.level = level;
    worldState(state.world).level = level;
    state.resumedFrom = 0;
    resetBoardState();
    board = E.makeBoard(level, state.world);
    builtKey = '';
    persist();
    startClock();
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function startDaily() {
    state.mode = 'daily';
    state.resumedFrom = 0;
    resetBoardState();
    board = E.makeDailyBoard(E.todayString());
    builtKey = '';
    startClock();
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function startChallenge() {
    state.mode = 'challenge';
    state.resumedFrom = 0;
    resetBoardState();
    state.challengeScore = 0;
    state.challengeDone = false;
    board = E.makeChallengeBoard(Date.now(), activeTileSet());
    builtKey = '';
    state.challengeEndsAt = Date.now() + E.CHALLENGE_SECONDS * 1000;
    startClock();
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* لعب اتنين على موبايل واحد: بيلعبوا الخمس مراحل بالتبادل، واللي يعمل زوج بيكمل دوره. */
  function startDuo() {
    state.mode = 'duo';
    state.resumedFrom = 0;
    resetBoardState();
    state.duoTurn = 0;
    state.duoLevel = 1;
    state.duoScores = [0, 0];
    state.duoDone = false;
    board = E.makeBoard(1, state.world);
    builtKey = '';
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
      persistSettings();
    }
    play(clearedAll ? 'daily' : 'wrong');
    buzz(clearedAll ? [16, 60, 16, 60, 40] : [40, 70, 40]);
    render();
    speak('challengeEnd');
    checkAchievements();
  }

  function restart() {
    if (state.mode === 'classic') { startClassic(); return; }
    if (state.mode === 'daily') { startDaily(); return; }
    if (state.mode === 'challenge') { startChallenge(); return; }
    if (state.mode === 'duo') { startDuo(); return; }
    goLevel(state.level);
  }

  /* خلط الطوبات اللي فاضلة: نفس الخانات، أوجه جديدة، وبنفس الطريقة اللي
     بتضمن إن اللوح لسه بيتحل (نفس توزيع اللوح الأصلي). */
  function shuffleBoard() {
    if (!board || !board.layered) { toast('الخلط في اللوح الكبير بس'); return; }
    var remaining = board.cells.filter(function (cell) { return state.cleared.indexOf(cell.key) === -1; });
    if (remaining.length < 4) { toast('مفيش طوبات تتخلط'); return; }
    var slots = remaining.map(function (cell) { return { x: cell.x, y: cell.y, z: cell.z }; });
    var counts = {};
    var motifs = {};
    remaining.forEach(function (cell) {
      var id = cell.motif.group || cell.motif.id;
      counts[id] = (counts[id] || 0) + 1;
      motifs[id] = cell.motif;
    });
    var pool = [];
    Object.keys(counts).forEach(function (id) {
      for (var i = 0; i < Math.floor(counts[id] / 2); i += 1) pool.push(motifs[id]);
    });
    if (!pool.length) { toast('مفيش طوبات تتخلط'); return; }
    var seed = Math.floor(Math.random() * 100000) + 1;
    var cells = null;
    for (var attempt = 0; attempt < 40 && !cells; attempt += 1) {
      cells = E.dealSolvable(slots, seed + attempt * 7919, pool);
    }
    if (!cells) { toast('مش قادر أخلط اللوح ده'); return; }
    cells.forEach(function (cell, index) { cell.key = 'sh' + seed + '-' + index; });
    board.cells = cells;
    board.tiles = cells.length;
    state.cleared = [];
    state.picked = [];
    state.history = [];
    state.wrong = [];
    state.hint = [];
    state.tray = [];
    state.moves += 1;
    builtKey = '';
    play('pick');
    toast('خلطت الطوبات');
    render();
  }

  function backToLevels() {
    goLevel(worldState(state.world).level || 1);
  }

  function afterClear() {
    if (state.cleared.length !== board.tiles) return;
    if (state.mode === 'challenge') {
      state.challengeScore = Math.floor(state.cleared.length / 2);
      endChallenge(true);
      return;
    }
    if (state.mode === 'duo') {
      var duoWorld = E.worldById(state.world);
      play('level');
      buzz([16, 60, 16, 60, 40]);
      if (state.duoLevel >= E.DUO_LEVELS) {
        state.duoDone = true;
        stopClock();
        render();
        speak('duoEnd');
        return;
      }
      state.duoLevel += 1;
      state.cleared = [];
      state.picked = [];
      board = E.makeBoard(state.duoLevel, state.world);
      builtKey = '';
      render();
      speak('duo', { force: true });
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
      writeStore(STORE_DAILY, daily);
      play('daily');
      buzz([16, 60, 16, 60, 40]);
      render();
      speak('levelDone');
      checkAchievements();
      return;
    }
    var world = E.worldById(state.world);
    var stars = E.starsFor(board.tiles, state.finalMs, board.difficulty);
    state.stars = stars;
    noteStars(state.world, state.level, stars);
    noteBest(state.world, state.level, state.finalMs);
    play('level');
    buzz([14, 50, 14, 50, 30]);
    showStars(stars);
    speak(stars === 3 ? 'perfect' : 'levelDone');
    if (state.level >= world.levels) {
      worldState(state.world).finished = true;
      persist();
      render();
      checkAchievements();
      speak('worldDone', { force: true });
      return;
    }
    worldState(state.world).level = state.level + 1;
    persist();
    render();
    checkAchievements();
    advanceTimer = window.setTimeout(function () {
      advanceTimer = null;
      goLevel(state.level + 1);
    }, 1600);
  }

  function tap(tile) {
    var levelDone = state.cleared.length === board.tiles;
    if (levelDone) return;
    /* الطوبة الغلط كانت بتقفل اللوح لحد ما تختفي، فأي ضغطة في الوقت ده
       كانت بتضيع. بقى الضغط الجديد بيشيل التحذير ويكمّل عادي. */
    if (state.wrong.length > 0) state.wrong = [];
    if (state.mode === 'challenge' && state.challengeDone) return;
    if (state.mode === 'duo' && state.duoDone) return;
    if (state.cleared.indexOf(tile.key) !== -1) return;
    if (board.layered && !E.tileFree(board, tile, state.cleared)) {
      toast('الطوبة دي مش فاضية — فك اللي فوقها أو اللي جانبها');
      return;
    }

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
      reactLine(nextLine(PICK_LINES));
      render();
      return;
    }

    var firstKey = state.picked[0];
    var first = board.cells.find(function (entry) { return entry && entry.key === firstKey; });
    if (!first) return;
    state.moves += 1;

    if (E.sameFace(first.motif, tile.motif)) {
      var firstButton = tileButtons.get(firstKey);
      var secondButton = tileButtons.get(tile.key);
      state.picked = [];
      state.hint = [];
      state.cleared.push(firstKey, tile.key);
      state.history.push([firstKey, tile.key]);
      state.tray.unshift(tile.motif);
      if (state.tray.length > 4) state.tray.length = 4;
      if (state.mode === 'challenge') state.challengeScore += 1;
      if (state.mode === 'duo') state.duoScores[state.duoTurn] += 1;
      var combo = bumpCombo();
      play('match');
      buzz(combo >= 3 ? [14, 40, 22] : 18);
      flashBoard();
      if (combo >= 3) {
        if (el.react) { el.react.classList.remove('mj-react-on'); el.react.hidden = true; }
        if (el.toast) { el.toast.classList.remove('mj-toast-on'); el.toast.hidden = true; }
        if (combo === 3 || combo === 6) speak('good');
      } else {
        reactLine(nextLine(MATCH_LINES));
      }
      render();
      burst(firstButton);
      burst(secondButton);
      afterClear();
      return;
    }

    state.wrong = [firstKey, tile.key];
    state.combo = 0;
    paintCombo();
    play('wrong');
    buzz([26, 40, 26]);
    reactLine(nextLine(WRONG_LINES));
    if (state.mode === 'duo') {
      state.duoTurn = state.duoTurn === 0 ? 1 : 0;
    }
    render();
    wrongTimer = window.setTimeout(function () {
      wrongTimer = null;
      state.wrong = [];
      state.picked = [];
      render();
      if (state.mode === 'duo') speak('duo');
    }, 620);
  }

  /* ---------- تراجع وتلميح ---------- */

  /* التراجع مسموح في المراحل واللعب الجماعي بس، مش في التحديات الموقوتة. */
  function canUndo() {
    if (state.mode === 'daily' || state.mode === 'challenge') return false;
    if (!state.history.length) return false;
    return state.cleared.length < board.tiles;
  }

  function undoMove() {
    if (state.mode === 'daily' || state.mode === 'challenge') {
      toast('مفيش تراجع في التحدي');
      return;
    }
    if (!state.history.length) {
      toast('مفيش حركة تتراجع');
      return;
    }
    var pair = state.history.pop();
    state.cleared = state.cleared.filter(function (key) {
      return pair.indexOf(key) === -1;
    });
    state.picked = [];
    state.wrong = [];
    state.hint = [];
    state.moves = Math.max(0, state.moves - 1);
    if (state.tray.length) state.tray.shift();
    if (state.mode === 'duo') {
      var turn = state.duoTurn;
      state.duoScores[turn] = Math.max(0, state.duoScores[turn] - 1);
    }
    if (state.undoLeft > 0) state.undoLeft -= 1;
    play('pick');
    render();
  }

  /* أول زوج متاح على اللوح. */
  function findPair() {
    var byMotif = {};
    board.cells.forEach(function (cell) {
      if (!cell) return;
      if (state.cleared.indexOf(cell.key) !== -1) return;
      if (board.layered && !E.tileFree(board, cell, state.cleared)) return;
      var id = cell.motif.group ? 'group:' + cell.motif.group : 'face:' + cell.motif.id;
      if (!byMotif[id]) byMotif[id] = [];
      byMotif[id].push(cell.key);
    });
    var keys = Object.keys(byMotif);
    for (var i = 0; i < keys.length; i += 1) {
      if (byMotif[keys[i]].length >= 2) return [byMotif[keys[i]][0], byMotif[keys[i]][1]];
    }
    return null;
  }

  function showHint() {
    if (state.cleared.length >= board.tiles) return;
    if (state.hintLeft > 0) state.hintLeft -= 1;
    var pair = findPair();
    if (!pair) {
      toast('مفيش زوج متاح — ابدأ من الأول');
      return;
    }
    state.hint = pair;
    render();
    window.setTimeout(function () {
      state.hint = [];
      render();
    }, 1800);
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
    if (state.mode === 'duo') {
      return {
        headline: 'اتنين على الموبايل',
        big: toArabic(state.duoScores[0]) + ' - ' + toArabic(state.duoScores[1]),
        caption: 'لاعب ١ ولاعب ٢',
        detail: state.duoScores[0] === state.duoScores[1] ? 'تعادل' : (state.duoScores[0] > state.duoScores[1] ? 'لاعب ١ كسب' : 'لاعب ٢ كسب'),
        stars: 0
      };
    }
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
    var world = E.worldById(state.world);
    return {
      headline: world.name + ' · المرحلة ' + toArabic(state.level),
      big: clockText(state.finalMs),
      caption: toArabic(board.tiles) + ' طوبة' + shapeLine(),
      detail: moveWord(state.moves),
      stars: state.stars
    };
  }

  function shareText() {
    if (state.mode === 'duo') return 'لعبنا ماهجونج اتنين على موبايل واحد: ' + toArabic(state.duoScores[0]) + ' - ' + toArabic(state.duoScores[1]) + '.';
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

  function drawShareCard(payload, photoImg) {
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
    ctx.font = '700 180px ' + font;
    ctx.fillText(payload.big, canvas.width / 2, 580);

    ctx.fillStyle = gold;
    ctx.font = '500 44px ' + font;
    ctx.fillText(payload.caption, canvas.width / 2, 680);

    if (payload.stars > 0) {
      var gap = 150;
      var startX = canvas.width / 2 - gap;
      for (var s = 0; s < 3; s += 1) {
        drawStar(ctx, startX + s * gap, 840, 56, 24);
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
    ctx.fillText(payload.detail, canvas.width / 2, payload.stars > 0 ? 980 : 850);

    if (photoImg) {
      try {
        var size = 168;
        var cx = canvas.width - 150;
        var cy = 150;
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(photoImg, cx - size / 2, cy - size / 2, size, size);
        ctx.restore();
        ctx.beginPath();
        ctx.arc(cx, cy, size / 2 + 5, 0, Math.PI * 2);
        ctx.strokeStyle = gold;
        ctx.lineWidth = 4;
        ctx.stroke();
      } catch (error) {
        /* من غير صورة، الكارت بيكمل عادي */
      }
    }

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
    withPhoto(function (photoImg) {
      var canvas = drawShareCard(payload, photoImg);
      if (canvas) shareCanvas(canvas);
    });
  }

  function shareCanvas(canvas) {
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

  /* الاختيار بقى على pointerup نفسه، مش مستني click.
     على أندرويد الـclick ممكن يتأخر أو يتلغي لو الإصبع اتحرك شوية أو لو
     المتصفح افتكر إن اللمسة بداية دبل تاتش، وده كان سبب إن أول ضغطة
     بتروح هدر. المسار الجديد بيختار على طول لما الإصبع يتشال، والـclick
     بيفضل شغال للموس والكيبورد بس مع منع التكرار. */
  var lastPress = { key: '', at: 0 };
  var pressStart = null;

  function pressTile(button) {
    if (!button) return false;
    var key = button.dataset.key;
    if (!key) return false;
    var tile = board.cells.find(function (entry) { return entry && entry.key === key; });
    if (!tile) return false;
    lastPress = { key: key, at: Date.now() };
    tap(tile);
    return true;
  }

  function tileAtPoint(x, y) {
    var hit = document.elementFromPoint(x, y);
    if (!hit || !hit.closest) return null;
    return hit.closest('button.mj-tile');
  }

  if (window.PointerEvent) {
    el.board.addEventListener('pointerdown', function (event) {
      if (event.pointerType === 'mouse') return;
      pressStart = { id: event.pointerId, x: event.clientX, y: event.clientY, at: Date.now() };
    }, { passive: true });

    el.board.addEventListener('pointerup', function (event) {
      if (event.pointerType === 'mouse') return;
      if (!pressStart || pressStart.id !== event.pointerId) return;
      var dx = event.clientX - pressStart.x;
      var dy = event.clientY - pressStart.y;
      var drift = Math.sqrt(dx * dx + dy * dy);
      var held = Date.now() - pressStart.at;
      pressStart = null;
      if (drift > 14 || held > 900) return;
      pressTile(tileAtPoint(event.clientX, event.clientY));
    }, { passive: true });

    el.board.addEventListener('pointercancel', function () { pressStart = null; }, { passive: true });
  }

  el.board.addEventListener('click', function (event) {
    if (!event.target.closest) return;
    var button = event.target.closest('button.mj-tile');
    if (!button) return;
    /* لو اللمسة اتعالجت خلاص على pointerup، منعملش الحركة مرتين */
    if (button.dataset.key === lastPress.key && Date.now() - lastPress.at < 900) return;
    if (suppressClick) return;
    pressTile(button);
  });

  if (el.shuffle) el.shuffle.addEventListener('click', function () { shuffleBoard(); });
  if (el.backBtn) el.backBtn.addEventListener('click', function () { backToLevels(); });
  if (el.undo) el.undo.addEventListener('click', function () { undoMove(); });
  if (el.hint) el.hint.addEventListener('click', function () { showHint(); });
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

  el.daily.addEventListener('click', function () { startDaily(); });
  el.challenge.addEventListener('click', function () { startChallenge(); });
  el.duoBtn.addEventListener('click', function () { startDuo(); });
  el.achievementsBtn.addEventListener('click', function () { openAchievements(); });
  el.resultsBtn.addEventListener('click', function () { openResults(); });
  el.share.addEventListener('click', function () { shareResult(); });
  el.again.addEventListener('click', function () { restart(); });
  el.back.addEventListener('click', function () { backToLevels(); });
  if (el.modalClose) el.modalClose.addEventListener('click', function () { closeModal(); });
  if (el.modal) el.modal.addEventListener('click', function (event) { if (event.target === el.modal) closeModal(); });

  el.sound.addEventListener('click', function () {
    settings.sound = !settings.sound;
    persistSettings();
    syncSwitches();
    if (settings.sound) { play('pick'); musicStart(); } else { musicStop(); }
  });

  if (el.music) {
    el.music.addEventListener('click', function () {
      settings.music = !settings.music;
      persistSettings();
      syncSwitches();
      if (settings.music) musicStart(); else musicStop();
    });
  }

  /* المزيكا بتبدأ من أول لمسة (المتصفح بيمنع الصوت قبل كده) */
  var kickMusic = function () {
    if (settings.sound && settings.music) musicStart();
    window.removeEventListener('pointerdown', kickMusic);
    window.removeEventListener('touchstart', kickMusic);
  };
  window.addEventListener('pointerdown', kickMusic);
  window.addEventListener('touchstart', kickMusic);

  el.haptics.addEventListener('click', function () {
    settings.haptics = !settings.haptics;
    persistSettings();
    syncSwitches();
    buzz(20);
  });

  if (el.photoBtn) el.photoBtn.addEventListener('click', function () { pickPhoto(); });
  if (el.photoImg) el.photoImg.addEventListener('click', function () { pickPhoto(); });
  if (el.photoRemove) {
    el.photoRemove.addEventListener('click', function (event) {
      if (event && event.stopPropagation) event.stopPropagation();
      removePhoto();
    });
  }
  if (el.photoInput) {
    el.photoInput.addEventListener('change', function () {
      var file = el.photoInput.files && el.photoInput.files[0];
      if (file) handlePhotoFile(file);
    });
  }

  if (el.voice) {
    el.voice.addEventListener('click', function () {
      settings.voice = !settings.voice;
      persistSettings();
      syncSwitches();
      if (settings.voice) speak('start', { force: true });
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
    if (el.music) {
      el.music.setAttribute('aria-pressed', String(settings.music));
      el.music.className = 'mj-chip mj-chip-icon' + (settings.music ? ' mj-chip-on' : '');
      el.music.querySelector('span').textContent = settings.music ? '🎵' : '🔕';
    }
    if (el.voice) {
      el.voice.setAttribute('aria-pressed', String(settings.voice));
      el.voice.className = 'mj-chip mj-chip-icon' + (settings.voice ? ' mj-chip-on' : '');
      el.voice.querySelector('span').textContent = settings.voice ? '🗣️' : '🤐';
    }
  }

  /* ---------- رقم الإصدار الظاهر ---------- */

  /* بيوري رقم نسخة الموقع، ورقم نسخة التطبيق لو اللعبة شغالة جوّا الـAPK. */
  function paintVersion() {
    if (!el.version) return;
    var text = 'نسخة اللعبة ' + toArabic(SITE_VERSION);
    try {
      if (window.MahjongBridge && typeof window.MahjongBridge.appVersion === 'function') {
        text += ' · تطبيق ' + toArabic(window.MahjongBridge.appVersion());
      } else {
        text += ' · من المتصفح';
      }
    } catch (error) {
      text += ' · من المتصفح';
    }
    el.version.textContent = text;
  }

  /* ---------- الصورة الشخصية ---------- */

  function paintPhoto() {
    var has = Boolean(settings.photo);
    if (el.photoBox) el.photoBox.hidden = !has;
    if (el.photoBtn) el.photoBtn.hidden = has;
    if (has && el.photoImg) el.photoImg.src = settings.photo;
  }

  function pickPhoto() {
    if (!el.photoInput) return;
    try {
      el.photoInput.value = '';
      el.photoInput.click();
    } catch (error) {
      toast('مش قادر يفتح صور الموبايل');
    }
  }

  /* نصغّر الصورة قبل الحفظ، عشان ما تاخدش مساحة كبيرة على الموبايل. */
  function shrinkPhoto(dataUrl, done) {
    var settled = false;
    var finish = function (value) {
      if (settled) return;
      settled = true;
      done(value);
    };
    try {
      var image = new Image();
      image.onload = function () {
        try {
          var max = 512;
          var width = image.width || max;
          var height = image.height || max;
          var scale = Math.min(1, max / Math.max(width, height));
          var outW = Math.max(1, Math.round(width * scale));
          var outH = Math.max(1, Math.round(height * scale));
          var canvas = document.createElement('canvas');
          canvas.width = outW;
          canvas.height = outH;
          var ctx = canvas.getContext && canvas.getContext('2d');
          if (!ctx) { finish(dataUrl); return; }
          ctx.drawImage(image, 0, 0, outW, outH);
          var shrunk = canvas.toDataURL('image/jpeg', 0.82);
          finish(shrunk && shrunk.indexOf('data:image/') === 0 ? shrunk : dataUrl);
        } catch (error) {
          finish(dataUrl);
        }
      };
      image.onerror = function () { finish(dataUrl); };
      image.src = dataUrl;
      window.setTimeout(function () { finish(dataUrl); }, 2500);
    } catch (error) {
      finish(dataUrl);
    }
  }

  function handlePhotoFile(file) {
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      toast('الصورة كبيرة أوي، اختار صورة أصغر من ١٥ ميجا');
      return;
    }
    try {
      var reader = new FileReader();
      reader.onload = function () {
        var raw = String(reader.result || '');
        if (raw.indexOf('data:image/') !== 0) {
          toast('الملف ده مش صورة');
          return;
        }
        shrinkPhoto(raw, function (dataUrl) {
          settings.photo = dataUrl;
          persistSettings();
          paintPhoto();
          toast('صورتك بقت في اللعبة');
          speak('good');
        });
      };
      reader.onerror = function () { toast('مش قادر أقرا الصورة'); };
      reader.readAsDataURL(file);
    } catch (error) {
      toast('مش قادر أقرا الصورة');
    }
  }

  function removePhoto() {
    settings.photo = '';
    persistSettings();
    paintPhoto();
    toast('شيلنا صورتك من اللعبة');
  }

  /* بنجهّز الصورة قبل رسم كارت المشاركة. */
  function withPhoto(done) {
    if (!settings.photo) { done(null); return; }
    var settled = false;
    var finish = function (value) {
      if (settled) return;
      settled = true;
      done(value);
    };
    try {
      var image = new Image();
      image.onload = function () { finish(image); };
      image.onerror = function () { finish(null); };
      image.src = settings.photo;
      window.setTimeout(function () { finish(null); }, 1500);
    } catch (error) {
      finish(null);
    }
  }

  /* ---------- اللوح الكلاسيكي ---------- */

  var view = { scale: 1, tx: 0, ty: 0 };
  var zoomLayer = null;
  var suppressClick = false;

  function applyView() {
    if (!zoomLayer) return;
    var tilt = '';
    var fit = 1;
    if (settings.view === '3d') {
      /* الميل بيكبّر الصفوف القريبة، فبنصغّر اللوح شوية عشان يفضل كله على الشاشة */
      tilt = ' rotateX(' + VIEW_TILT + 'deg)';
      fit = VIEW_FIT;
    }
    zoomLayer.style.transform = 'translate(' + view.tx + 'px,' + view.ty + 'px) scale(' + (view.scale * fit) + ')' + tilt;
  }

  function clampView() {
    if (!el.board || !zoomLayer) return;
    var bw = el.board.clientWidth;
    var bh = el.board.clientHeight;
    var sw = zoomLayer.offsetWidth * view.scale;
    var sh = zoomLayer.offsetHeight * view.scale;
    if (sw <= bw) view.tx = (bw - sw) / 2;
    else view.tx = Math.min(0, Math.max(bw - sw, view.tx));
    if (sh <= bh) view.ty = (bh - sh) / 2;
    else view.ty = Math.min(0, Math.max(bh - sh, view.ty));
  }

  function zoomAround(factor, px, py) {
    var next = Math.max(1, Math.min(3, view.scale * factor));
    if (next === view.scale) return;
    var bx = px - (el.board.getBoundingClientRect ? el.board.getBoundingClientRect().left : 0);
    var by = py - (el.board.getBoundingClientRect ? el.board.getBoundingClientRect().top : 0);
    var ratio = next / view.scale;
    view.tx = bx - (bx - view.tx) * ratio;
    view.ty = by - (by - view.ty) * ratio;
    view.scale = next;
    clampView();
    applyView();
  }

  function resetView() {
    view.scale = 1;
    view.tx = 0;
    view.ty = 0;
    clampView();
    applyView();
  }

  /* اللمس: إصبع واحد = سحب، إصبعين = تكبير، ضغطة قصيرة = اختيار طوبة،
     دبل تاتش = تكبير/تصغير. */
  function installGestures() {
    if (!el.board || el.board.dataset.gestures === '1') return;
    el.board.dataset.gestures = '1';
    var startX = 0, startY = 0, startTx = 0, startTy = 0, startDist = 0, startScale = 1;
    var moved = false;

    function distance(touches) {
      var dx = touches[0].clientX - touches[1].clientX;
      var dy = touches[0].clientY - touches[1].clientY;
      return Math.sqrt(dx * dx + dy * dy);
    }

    el.board.addEventListener('touchstart', function (event) {
      if (!board || !board.layered) return;
      if (event.touches.length === 1) {
        startX = event.touches[0].clientX;
        startY = event.touches[0].clientY;
        startTx = view.tx;
        startTy = view.ty;
        moved = false;
      } else if (event.touches.length === 2) {
        startDist = distance(event.touches);
        startScale = view.scale;
        moved = true;
      }
    }, { passive: true });

    el.board.addEventListener('touchmove', function (event) {
      if (!board || !board.layered) return;
      if (event.touches.length === 1 && view.scale > 1.01) {
        var dx = event.touches[0].clientX - startX;
        var dy = event.touches[0].clientY - startY;
        if (Math.abs(dx) > 14 || Math.abs(dy) > 14) moved = true;
        view.tx = startTx + dx;
        view.ty = startTy + dy;
        clampView();
        applyView();
      } else if (event.touches.length === 2) {
        var dist = distance(event.touches);
        if (startDist > 0) {
          var factor = dist / startDist;
          var next = Math.max(1, Math.min(3, startScale * factor));
          var mid = {
            x: (event.touches[0].clientX + event.touches[1].clientX) / 2,
            y: (event.touches[0].clientY + event.touches[1].clientY) / 2
          };
          zoomAround(next / view.scale, mid.x, mid.y);
        }
        moved = true;
        event.preventDefault();
      }
    }, { passive: false });

    el.board.addEventListener('touchend', function (event) {
      if (!board || !board.layered) return;
      if (moved) {
        suppressClick = true;
        window.setTimeout(function () { suppressClick = false; }, 60);
        return;
      }
      /* مفيش زوم بالدبل تاتش: لمسة الطوبة بتختار وخلاص، والتكبير بإصبعين
         أو من «ملء اللوح» في القائمة. الدبل تاتش كان بيزوّم اللوح من غير
         ما اللاعب يقصد، لأن دور واحد = لمستين ورا بعض. */
    }, { passive: true });
  }

  function startClassic() {
    state.mode = 'classic';
    state.resumedFrom = 0;
    resetBoardState();
    board = classicBoard();
    builtKey = '';
    render();
    startClock();
  }

  /* ---------- الدوران: إعادة رصف اللوح من غير ما اللعبة تبدأ من الأول ---------- */

  /* ---------- الوضع الأفقي: الشرائح بتتحول لشيت فوق اللوح ---------- */

  var sheetMoved = false;
  var sheetHome = [];

  function moveIntoSHeet() {
    if (sheetMoved || !el.sheetBody) return;
    var nodes = [el.top, el.rowExtra, el.rowMore].filter(Boolean);
    sheetHome = nodes.map(function (node) {
      return { node: node, parent: node.parentNode, next: node.nextSibling };
    });
    nodes.forEach(function (node) { el.sheetBody.appendChild(node); });
    sheetMoved = true;
  }

  function restoreFromSheet() {
    if (el.sheet) el.sheet.hidden = true;
    if (!sheetMoved) return;
    sheetHome.forEach(function (entry) {
      if (entry.parent) entry.parent.insertBefore(entry.node, entry.next);
    });
    sheetHome = [];
    sheetMoved = false;
  }

  /* مفيش حاجة بتتنقل بين الاتجاهين خلاص: الشيت ثابت في الصفحة */
  function applyOrientationLayout() {
    if (el.sheet) el.sheet.hidden = true;
  }

  function openSheet() {
    if (!el.sheet) return;
    el.sheet.hidden = false;
    if (el.sheetX) el.sheetX.focus();
  }

  function closeSheet() {
    if (!el.sheet) return;
    el.sheet.hidden = true;
  }

  function fitBoard() {
    view.scale = 1;
    view.tx = 0;
    view.ty = 0;
    clampView();
    applyView();
    resetView();
  }

  /* ⤢ بينقّل بين «اللوح كله» و«الطوبة بمقاس صباع» */
  function toggleZoom() {
    if (!zoomLayer) return;
    if (view.scale > 1.05) { fitBoard(); return; }
    var bw = el.board.clientWidth || window.innerWidth;
    var bh = el.board.clientHeight || (window.innerHeight - 46);
    var tile = parseFloat(el.board.style.getPropertyValue('--mj-tile')) || 26;
    var next = Math.max(1.3, Math.min(3, 46 / tile));
    next = Math.round(next * 20) / 20;
    view.scale = next;
    view.tx = (bw - zoomLayer.offsetWidth * next) / 2;
    view.ty = (bh - zoomLayer.offsetHeight * next) / 2;
    clampView();
    applyView();
  }

  function wireSheet() {
    if (el.fitBtn) el.fitBtn.addEventListener('click', toggleZoom);
    if (el.sheetBtn) el.sheetBtn.addEventListener('click', openSheet);
    if (el.sheetX) el.sheetX.addEventListener('click', closeSheet);
    if (el.sheet) {
      el.sheet.addEventListener('click', function (event) {
        if (event.target === el.sheet) closeSheet();
      });
    }
    /* أي حاجة في الشيت بتتعمل، الشيت بيقفل ونرجع للوح */
    if (el.sheetBody) {
      el.sheetBody.addEventListener('click', function (event) {
        var target = event.target;
        if (target && target.closest && target.closest('.mj-btn, .mj-chip')) {
          window.setTimeout(closeSheet, 60);
        }
      });
    }
  }

  var relayoutTimer = null;

  function relayoutBoard() {
    applyOrientationLayout();
    if (!board || !board.layered) return;
    /* لو التخطيط «تلقائي» واللاعب لسه ما لعبش، اللوح بيتبني من جديد
       بالتخطيط اللي يناسب الاتجاه الجديد بدل ما يفضل زي ما هو */
    if (settings.layout === 'auto' && state.mode === 'classic' && !state.cleared.length && !state.moves) {
      var want = activeLayoutId();
      if ((board.layout || 'turtle') !== want) {
        reloadBoard();
        return;
      }
    }
    buildLayeredDom();
    paintLayered();
    resetView();
    paintRotateHint();
  }

  function scheduleRelayout(delay) {
    if (relayoutTimer) window.clearTimeout(relayoutTimer);
    relayoutTimer = window.setTimeout(relayoutBoard, delay);
  }

  function paintRotateHint() {
    if (!el.rotateHint) return;
    var portrait = window.innerHeight > window.innerWidth;
    el.rotateHint.hidden = !portrait || settings.rotateHint === true;
  }

  function watchOrientation() {
    window.addEventListener('resize', function () { scheduleRelayout(160); });
    window.addEventListener('orientationchange', function () { scheduleRelayout(280); });
    if (el.rotateHintClose) {
      el.rotateHintClose.addEventListener('click', function () {
        settings.rotateHint = true;
        persistSettings();
        paintRotateHint();
      });
    }
    paintRotateHint();
  }

  function buildLayeredDom() {
    tileButtons.clear();
    el.board.innerHTML = '';
    el.board.classList.add('mj-layered');
    el.board.classList.toggle('mj-view-3d', settings.view === '3d');
    view.scale = 1;
    view.tx = 0;
    view.ty = 0;
    zoomLayer = document.createElement('div');
    zoomLayer.className = 'mj-zoom';
    el.board.appendChild(zoomLayer);
    /* اللوح بعرض الشاشة كله، والطوبة بتتحسب من أوسع صف كامل
       (بما فيه الراس والذيل) زائد هامش صغير على كل ناحية، فمفيش طوبة تتقطع */
    var tilesAcross = board.sizeX / 2;
    var tilesDown = board.sizeY / 2;
    /* اللوح بياخد الشاشة كلها تحت الشريط الرفيع، والطوبة بتتحسب على قد
       اللي الشاشة بتديه: أوسع صف كامل × أطول عمود، من غير هوامش جنب */
    /* المقاس الحقيقي للشاشة وقت الرسم: clientWidth/Height بتاعة اللوح،
       ولو طلعت صفر (أول رسم قبل ما الصفحة تستقر) بناخد الـvisualViewport
       أو الشباك. ده اللي بيخلي اللوح يتظبط على أي مقاس عرض/خط. */
    var vv = window.visualViewport;
    var boardW = el.board.clientWidth || Math.round((vv && vv.width) || window.innerWidth);
    var availH = el.board.clientHeight || Math.round((vv && vv.height) || window.innerHeight) - 112 - 86;
    if (!(boardW > 0)) boardW = window.innerWidth;
    if (!(availH > 0)) availH = window.innerHeight - 198;
    var edge = 2;
    var byWidth = Math.floor((boardW - 2 * edge) / tilesAcross);
    var byHeight = Math.floor((availH - 2 * edge) / tilesDown);
    var tile = Math.min(byWidth, byHeight);
    if (tile < 12) tile = 12;
    /* سقف لمقاس الطوبة: اللوحات الصغيرة (٨ طوبات مثلاً) كانت هتطلع
       طوبات عملاقة تملأ الشاشة، فبنحدّها وبنوسّط اللوح */
    if (tile > 84) tile = 84;
    var half = tile / 2;
    var face = tile;
    var contentW = Math.round(tilesAcross * tile);
    var contentH = Math.round(tilesDown * tile);
    el.board.style.setProperty('--mj-tile', tile + 'px');
    zoomLayer.style.left = '0px';
    zoomLayer.style.top = '0px';
    zoomLayer.style.width = contentW + 'px';
    zoomLayer.style.height = contentH + 'px';
    /* اللوح بيفتح كله على الشاشة طول ما الطوبة مقاسها معقول، ولو الشاشة
       ضيقة على السلحفاة بيفتح مزوّم لحد ما الطوبة تبقى ٤٠ بكسل، وزرار ⤢
       بيرجّع اللوح كله في لمسة */
    view.scale = 1;
    view.tx = 0;
    view.ty = 0;
    clampView();
    applyView();

    board.cells.forEach(function (cell) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'mj-tile mj-tile-3d';
      button.style.left = Math.round(cell.x * half) + 'px';
      button.style.top = Math.round(cell.y * half) + 'px';
      button.style.width = face + 'px';
      button.style.height = face + 'px';
      button.style.zIndex = String(cell.z * 100 + Math.round(cell.y));
      button.style.setProperty('--z', String(cell.z));
      button.dataset.key = cell.key;
      button.dataset.layer = String(cell.z);
      button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
        cell.motif.path + '</svg>';
      button.setAttribute('aria-label', 'طوبة ' + cell.motif.name);
      zoomLayer.appendChild(button);
      tileButtons.set(cell.key, button);
    });
  }

  function paintLayered() {
    board.cells.forEach(function (cell) {
      var button = tileButtons.get(cell.key);
      if (!button) return;
      var stateName = stateOf(cell);
      var free = E.tileFree(board, cell, state.cleared);
      button.dataset.state = stateName;
      button.dataset.free = free ? '1' : '0';
      button.dataset.hint = state.hint.indexOf(cell.key) !== -1 ? '1' : '0';
      button.disabled = stateName === 'cleared';
    });
  }

  function renderLayered() {
    var fresh = builtKey !== boardKey();
    if (fresh) {
      builtKey = boardKey();
      tileButtons.clear();
      buildLayeredDom();
      installGestures();
    }
    paintLayered();
    if (fresh) {
      dealIn();
      showIntro();
    }
    var done = state.cleared.length === board.tiles && board.tiles > 0;
    el.play.hidden = done;
    el.win.hidden = !done;
    if (done) {
      el.winTitle.textContent = 'خلصت اللوح الكلاسيكي';
      el.winLine.textContent = toArabic(board.tiles) + ' طوبة في ' + toArabic(state.moves) + ' حركة';
      if (!state.partyDone) {
        state.partyDone = true;
        celebrate();
        play('level');
        speak('levelDone');
      }
    }
    var left = board.tiles - state.cleared.length;
    say(left > 0
      ? 'فاضل ' + toArabic(left) + ' طوبة'
      : 'خلصت');
    el.moves.textContent = 'الحركات ' + toArabic(state.moves);
    paintClock();
    paintHud();
    if (el.undo) el.undo.disabled = !canUndo();
  }

  /* ---------- التشغيل ---------- */

  applyTheme();
  buildChips();
  syncSwitches();
  paintPhoto();
  paintVersion();
  watchOrientation();
  wireSheet();
  /* رصفة تانية بعد ما الصفحة تستقر، عشان اللوح يتقاس على مقاسات نهائية */
  window.setTimeout(relayoutBoard, 260);

  if (restoreFromV1()) persist();
  state.level = worldState(state.world).level;
  state.resumedFrom = state.level > 1 ? state.level : 0;
  state.mode = 'classic';
  board = classicBoard();
  state.finalMs = 0;
  state.startedAt = Date.now();
  render();
  startClock();
  persist();
  checkAchievements();

  /* ---------- v1.23: مقدمة أول تشغيل ---------- */
  var showTimers = [];
  var showPlaying = false;

  function clearShowTimers() {
    showTimers.forEach(function (t) { window.clearTimeout(t); });
    showTimers = [];
  }

  function showBeat(text) {
    if (!el.showLine) return;
    el.showLine.classList.add('mj-show-fade');
    showTimers.push(window.setTimeout(function () {
      el.showLine.textContent = text;
      el.showLine.classList.remove('mj-show-fade');
    }, 220));
  }

  function finishShow(seen) {
    if (!showPlaying) return;
    showPlaying = false;
    clearShowTimers();
    if (el.show) {
      /* لازم تختفي في نفس اللحظة: أي تأخير بياكل أول لمسة على الطوب */
      el.show.classList.remove('mj-show-on');
      el.show.hidden = true;
    }
    if (seen) {
      settings.introSeen = true;
      persistSettings();
    }
    if (settings.music) musicStart();
  }


  /* v1.23: كلمات فرعونية حقيقية مع معناها بالعربي */
  var WORD_DEFS = '<defs><linearGradient id="mjGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset="0.45" stop-color="#f0b429"/><stop offset="1" stop-color="#c9871a"/></linearGradient></defs>';
  var WORDS = [
    {
      ar: 'عنخ', latin: 'ꜥnḫ', mean: 'الحياة',
      glyph: '<path d="M36 6c11.6 0 21 9.2 21 20.5S47.6 47 36 47 15 37.8 15 26.5 24.4 6 36 6zm0 8.6c-6.7 0-12.1 5.3-12.1 11.9S29.3 38.4 36 38.4s12.1-5.3 12.1-11.9S42.7 14.6 36 14.6z" fill="url(#mjGold)"/><rect x="10" y="45" width="52" height="10" rx="5" fill="url(#mjGold)"/><path d="M30 54h12v44c0 3.3-2.7 6-6 6s-6-2.7-6-6z" fill="url(#mjGold)"/>'
    },
    {
      ar: 'ماعت', latin: 'mꜣꜥt', mean: 'العدل',
      glyph: '<path d="M41 6c11 12 15 30 10 46-3 10-9 18-10 28-1 8 0 15 2 22h-9c-3-7-4-15-3-23 2-12 8-21 10-32 3-16 0-31 0-41z" fill="url(#mjGold)"/><path d="M41 10c-6 6-11 11-16 14M43 24c-7 6-13 10-19 13M44 39c-8 6-15 10-21 12M40 55c-6 5-12 9-17 11" stroke="#8a5c10" stroke-width="2.3" stroke-linecap="round" opacity="0.4"/><path d="M38 90c0 4 2 7 5 9" stroke="#8a5c10" stroke-width="2.6" stroke-linecap="round" opacity="0.5"/>'
    },
    {
      ar: 'حتب', latin: 'ḥtp', mean: 'السلام',
      glyph: '<path d="M23 74c0-16 6-26 13-26s13 10 13 26z" fill="url(#mjGold)"/><rect x="7" y="72" width="58" height="9" rx="4" fill="url(#mjGold)"/><rect x="16" y="81" width="9" height="16" rx="3" fill="url(#mjGold)"/><rect x="47" y="81" width="9" height="16" rx="3" fill="url(#mjGold)"/><path d="M26 52c2-4 5-6 10-6" stroke="#8a5c10" stroke-width="2.4" stroke-linecap="round" opacity="0.35"/>'
    },
    {
      ar: 'وجات', latin: 'wḏꜣt', mean: 'العافية',
      glyph: '<path d="M12 34c14-11 34-11 48 0" stroke="url(#mjGold)" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M12 56c11-11 33-11 44 0-11 12-33 12-44 0z" fill="url(#mjGold)"/><circle cx="34" cy="56" r="7" fill="#0b0b0b"/><path d="M18 64v20c0 7 11 7 11 0" stroke="url(#mjGold)" stroke-width="5.5" stroke-linecap="round" fill="none"/><path d="M50 66l8 18" stroke="url(#mjGold)" stroke-width="5.5" stroke-linecap="round" fill="none"/>'
    },
    {
      ar: 'نفر', latin: 'nfr', mean: 'الجمال',
      glyph: '<rect x="33" y="8" width="7" height="28" rx="3.5" fill="url(#mjGold)"/><rect x="33" y="4" width="7" height="6" rx="3" fill="url(#mjGold)"/><path d="M16 34h40v13c0 21-9 34-20 34s-20-13-20-34z" fill="url(#mjGold)"/><path d="M22 34h28v5H22z" fill="#8a5c10" opacity="0.3"/><path d="M26 46v30M36 46v30M46 46v30" stroke="#8a5c10" stroke-width="2.2" opacity="0.3"/>'
    },
    {
      ar: 'إيب', latin: 'jb', mean: 'القلب',
      glyph: '<rect x="14" y="36" width="44" height="10" rx="5" fill="url(#mjGold)"/><path d="M18 46h36v14c0 14-8 24-18 24s-18-10-18-24z" fill="url(#mjGold)"/><path d="M14 44c-7 3-7 13 0 16" stroke="url(#mjGold)" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M58 44c7 3 7 13 0 16" stroke="url(#mjGold)" stroke-width="5" stroke-linecap="round" fill="none"/>'
    },
    {
      ar: 'رع', latin: 'rꜥ', mean: 'الشمس',
      glyph: '<circle cx="36" cy="54" r="26" fill="url(#mjGold)"/><circle cx="36" cy="54" r="5" fill="#0b0b0b"/>'
    }
  ];

  function paintWord(word) {
    if (!word) return;
    if (el.wordGlyph) el.wordGlyph.innerHTML = WORD_DEFS + word.glyph;
    if (el.wordLatin) el.wordLatin.textContent = word.latin;
    if (el.wordAr) el.wordAr.textContent = word.ar;
    if (el.wordMean) el.wordMean.textContent = word.mean;
  }

  function pickWord() {
    var pool = WORDS.filter(function (w) { return w.ar !== settings.lastWord; });
    if (!pool.length) pool = WORDS;
    var word = pool[Math.floor(Math.random() * pool.length)];
    settings.lastWord = word.ar;
    persistSettings();
    return word;
  }

  function playShow() {
    if (!el.show || showPlaying) return;
    showPlaying = true;
    var firstTime = !settings.introSeen;
    paintWord(pickWord());
    el.show.hidden = false;
    if (el.showLine) el.showLine.textContent = 'أنا حورس، حارس اللوح.';
    if (el.showWord) el.showWord.classList.remove('mj-on');
    if (el.showBrand) el.showBrand.classList.remove('mj-on');
    window.requestAnimationFrame(function () {
      if (el.showWord) el.showWord.classList.add('mj-on');
    });
    if (!firstTime) {
      showTimers.push(window.setTimeout(function () { finishShow(false); }, 2400));
      return;
    }
    showTimers.push(window.setTimeout(function () {
      if (settings.voice) speak('start');
    }, 1400));
    showTimers.push(window.setTimeout(function () {
      if (el.showWord) el.showWord.classList.remove('mj-on');
      if (el.showBrand) el.showBrand.classList.add('mj-on');
    }, 3500));
    showTimers.push(window.setTimeout(function () {
      showBeat('شيل الطوبتين اللي زي بعض، وافتح الطبقات.');
    }, 4300));
    showTimers.push(window.setTimeout(function () {
      showBeat('يلا بينا... اللوح مستنيك.');
    }, 5900));
    showTimers.push(window.setTimeout(function () { finishShow(true); }, 7900));
  }

  if (el.show) {
    el.show.addEventListener('click', function () { finishShow(true); });
    if (el.showSkip) {
      el.showSkip.addEventListener('click', function (event) {
        event.stopPropagation();
        finishShow(true);
      });
    }
  }
  if (el.introBtn) {
    el.introBtn.addEventListener('click', function () {
      closeSheet();
      playShow();
    });
  }

  window.setTimeout(function () { if (!showPlaying) speak('idle'); }, 6000);

  playShow();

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
