'use strict';

/* منطق اللعبة الصافي: حجم اللوح، شكل المرحلة، خلط الطوبات، تحدي اليوم.
   الملف ده ما بيلمسش الشاشة خالص عشان ينفع نختبره لوحده. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MJEngine = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  var TOTAL_LEVELS = 1000;
  var GROWTH_LEVEL = 27; /* المرحلة ٢٧ أول مرحلة بـ ٦٠ طوبة */
  var TOP_SIZES = [60, 54, 48, 56, 52, 58];
  var DAILY_TILES = 36;
  var CHALLENGE_SECONDS = 60;
  var CHALLENGE_TILES = 48;

  var MOTIFS = [
    { id: 'ankh', name: 'عنخ' },
    { id: 'eye', name: 'عين حورس' },
    { id: 'scarab', name: 'جعران' },
    { id: 'lotus', name: 'لوتس' },
    { id: 'falcon', name: 'صقر' },
    { id: 'sun', name: 'قرص الشمس' },
    { id: 'pyramid', name: 'هرم' },
    { id: 'was', name: 'صولجان واس' }
  ];

  var SHAPE_NAMES = {
    rect: 'مستطيل',
    pyramid: 'هرم',
    diamond: 'معيّن',
    hourglass: 'ساعة رملية',
    wave: 'موجة',
    stair: 'سلم',
    turtle: 'سلحفاة',
    temple: 'معبد'
  };

  /* كل شكل بيظهر بترتيب ثابت، فكل الأشكال بتوصل في الـ١٠٠٠ مرحلة. */
  var SHAPE_ORDER = ['pyramid', 'turtle', 'temple', 'diamond', 'hourglass', 'wave', 'stair', 'rect'];
  var DAILY_SHAPES = ['pyramid', 'temple', 'turtle', 'diamond', 'hourglass', 'wave', 'stair'];

  function rand(seed) {
    var x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  function seededShuffle(items, seed) {
    var state = Math.floor(Math.abs(seed) * 1000003) % 2147483647;
    if (state <= 0) state += 2147483646;
    var next = function () {
      state = (state * 16807) % 2147483647;
      return state / 2147483647;
    };
    for (var i = items.length - 1; i > 0; i -= 1) {
      var j = Math.floor(next() * (i + 1));
      var swap = items[i];
      items[i] = items[j];
      items[j] = swap;
    }
    return items;
  }

  function tilesForLevel(level) {
    if (level <= GROWTH_LEVEL) return 8 + 2 * (level - 1);
    return TOP_SIZES[(level - GROWTH_LEVEL - 1) % TOP_SIZES.length];
  }

  function shapeForLevel(level) {
    if (tilesForLevel(level) < 30) return 'rect';
    return SHAPE_ORDER[(level - GROWTH_LEVEL) % SHAPE_ORDER.length];
  }

  function shapeName(shape) {
    return SHAPE_NAMES[shape] || SHAPE_NAMES.rect;
  }

  function motifCountForLevel(level) {
    if (level <= 2) return 4;
    var cycle = [8, 8, 6, 8, 4, 8, 6];
    return cycle[(level - 1) % cycle.length];
  }

  function buildTiles(seed, tiles) {
    var pairCount = tiles / 2;
    var pool = MOTIFS.slice(0, Math.max(1, Math.min(MOTIFS.length, motifCountForLevel(seed))));
    var out = [];
    for (var pair = 0; pair < pairCount; pair += 1) {
      var motif = pool[pair % pool.length];
      out.push({ key: seed + '-' + pair + '-a', motif: motif }, { key: seed + '-' + pair + '-b', motif: motif });
    }
    return out;
  }

  /* درجة كل خانة: الأقل معناها الخانة بتتاخد الأول، فالشكل بيترسم من الداخل للبرة. */
  function cellScore(shape, row, col, rows, cols) {
    var u = cols === 1 ? 0.5 : col / (cols - 1);
    var v = rows === 1 ? 0.5 : row / (rows - 1);
    var du = Math.abs(u - 0.5);
    var dv = Math.abs(v - 0.5);
    var tie = du * 0.012; /* عشان الطوبات تتشال من الجناب بالتساوي */
    if (shape === 'pyramid') return (1 - v) * 1.05 + du * 2.0 + tie;
    if (shape === 'diamond') return dv * 0.95 + du * 1.25 + tie;
    if (shape === 'hourglass') return du * 1.15 + (1 - dv) * 0.85 + tie;
    if (shape === 'wave') {
      var line = 0.5 + 0.34 * Math.sin((v - 0.5) * Math.PI * 2.4);
      return Math.abs(v - 0.5) * 0.30 + Math.abs(u - line) * 1.7 + tie;
    }
    if (shape === 'stair') return Math.abs(u - v) * 1.5 + v * 0.25 + tie;
    if (shape === 'turtle') {
      var body = Math.pow((u - 0.5) / 0.48, 2) + Math.pow((v - 0.60) / 0.44, 2);
      var score = body + tie;
      if (v < 0.16 && du < 0.16) score -= 1.9; /* الراس */
      if (v > 0.90 && du > 0.34) score -= 0.9; /* الارجل */
      return score;
    }
    if (shape === 'temple') {
      /* معبد مدرج: أربع درجات، عريضة تحت وضيقة فوق */
      var half = [0.5, 0.375, 0.25, 0.125];
      var step = Math.min(3, Math.floor((1 - v) * 4));
      var inside = du <= half[step] + 1e-9;
      return (inside ? 0 : 10) + v * 0.2 + tie;
    }
    return v * 2 + u * 0.25;
  }

  function colsFor(tiles, shape) {
    if (tiles <= 16) return 4;
    if (tiles <= 26) return 5;
    if (tiles <= 40) return 6;
    return shape === 'rect' ? 6 : 8;
  }

  /* المستطيل: صفوف كاملة، وآخر صف ناقص في النص. */
  function rectBoard(seed, tiles, cols) {
    var rows = Math.ceil(tiles / cols);
    var cells = new Array(rows * cols).fill(null);
    var shuffled = seededShuffle(buildTiles(seed, tiles), seed * 97.13);
    var placed = 0;
    for (var row = 0; row < rows; row += 1) {
      var width = Math.min(cols, tiles - placed);
      var offset = Math.floor((cols - width) / 2);
      for (var col = 0; col < width; col += 1) {
        cells[row * cols + offset + col] = shuffled[placed];
        placed += 1;
      }
    }
    return { seed: seed, level: seed, tiles: tiles, cols: cols, rows: rows, cells: cells, shape: 'rect' };
  }

  /* المعبد المدرج بيرسم صفوف بعرض ثابت لكل درجة، وبعدين بنظبّط العدد بالطوبات الزيادة أو الناقصة. */
  var TEMPLE_STEPS = [0.5, 0.375, 0.25, 0.125];

  function countInStep(half, cols) {
    var n = 0;
    for (var col = 0; col < cols; col += 1) {
      var u = cols === 1 ? 0.5 : col / (cols - 1);
      if (Math.abs(u - 0.5) <= half + 1e-9) n += 1;
    }
    return n;
  }

  function templeRows(tiles, cols) {
    var startRows = Math.ceil(tiles / cols);
    var best = null;
    for (var rows = startRows; rows <= Math.min(14, startRows + 6); rows += 1) {
      var halves = [];
      for (var row = 0; row < rows; row += 1) {
        var v = rows === 1 ? 0.5 : row / (rows - 1);
        var step = Math.min(3, Math.floor((1 - v) * 4));
        halves.push(TEMPLE_STEPS[step]);
      }
      var count = halves.reduce(function (sum, half) { return sum + countInStep(half, cols); }, 0);
      if (!best || Math.abs(count - tiles) < Math.abs(best.count - tiles)) {
        best = { rows: rows, halves: halves, count: count };
      }
    }
    var halves2 = best.halves.slice();
    var diff = best.count - tiles;
    var index = 0;
    while (diff > 0 && index < halves2.length * 8) {
      var row = index % halves2.length;
      var width = countInStep(halves2[row], cols);
      if (width > 2) {
        halves2[row] = TEMPLE_STEPS.reduce(function (pick, half) {
          return countInStep(half, cols) === width - 2 ? half : pick;
        }, 0.125);
        if (countInStep(halves2[row], cols) !== width - 2) halves2[row] = 0;
        diff -= 2;
      }
      index += 1;
    }
    index = 0;
    while (diff < 0 && index < halves2.length * 8) {
      var rowUp = index % halves2.length;
      var widthUp = countInStep(halves2[rowUp], cols);
      if (widthUp < cols) {
        halves2[rowUp] = TEMPLE_STEPS.reduce(function (pick, half) {
          return countInStep(half, cols) === widthUp + 2 ? half : pick;
        }, 0.5);
        diff += 2;
      }
      index += 1;
    }
    return { rows: best.rows, halves: halves2 };
  }

  function templeCells(tiles, cols) {
    var plan = templeRows(tiles, cols);
    var out = [];
    for (var row = 0; row < plan.rows; row += 1) {
      for (var col = 0; col < cols; col += 1) {
        var u = cols === 1 ? 0.5 : col / (cols - 1);
        if (Math.abs(u - 0.5) <= plan.halves[row] + 1e-9) out.push({ row: row, col: col });
      }
    }
    return { rows: plan.rows, chosen: out };
  }

  function makeBoardFrom(seed, tiles, shape) {
    var cols = colsFor(tiles, shape);
    if (shape === 'rect') return rectBoard(seed, tiles, cols);
    var minRows = Math.ceil(tiles / cols);
    var rows = Math.min(14, minRows + 3);
    var chosen;
    if (shape === 'temple') {
      var plan = templeCells(tiles, cols);
      rows = plan.rows;
      chosen = plan.chosen.slice(0, tiles);
    } else {
      var list = [];
      for (var row = 0; row < rows; row += 1) {
        for (var col = 0; col < cols; col += 1) {
          list.push({
            row: row,
            col: col,
            score: cellScore(shape, row, col, rows, cols),
            tie: rand(seed * 1.7 + row * 13.1 + col * 5.3)
          });
        }
      }
      list.sort(function (a, b) {
        if (a.score !== b.score) return a.score - b.score;
        return a.tie - b.tie;
      });
      chosen = list.slice(0, tiles);
    }
    chosen.sort(function (a, b) { return a.row - b.row || a.col - b.col; });
    var cells = new Array(rows * cols).fill(null);
    var shuffled = seededShuffle(buildTiles(seed, tiles), seed * 97.13);
    for (var i = 0; i < chosen.length; i += 1) {
      cells[chosen[i].row * cols + chosen[i].col] = shuffled[i];
    }
    return { seed: seed, level: seed, tiles: tiles, cols: cols, rows: rows, cells: cells, shape: shape };
  }

  function makeBoard(level) {
    return makeBoardFrom(level, tilesForLevel(level), shapeForLevel(level));
  }

  /* نجوم المرحلة: ٣ لو خلصتها بسرعة، ٢ لو في وقت متوسط، ١ لو أخدت وقتك.
     الوقت بيزيد مع عدد الطوبات عشان المراحل الكبيرة ما تبقاش ظلم. */
  function parMs(tiles) {
    return { three: 3000 + tiles * 1400, two: 6000 + tiles * 2600 };
  }

  function starsFor(tiles, ms) {
    var par = parMs(tiles);
    if (typeof ms !== 'number' || !isFinite(ms) || ms <= 0) return 1;
    if (ms <= par.three) return 3;
    if (ms <= par.two) return 2;
    return 1;
  }

  /* تحدي الستين ثانية: لوح جديد كل مرة، والنتيجة عدد الأزواج اللي خلصتها. */
  function makeChallengeBoard(seed) {
    var s = Math.abs(Math.floor(seed || 0)) % 997;
    var shapes = ['rect', 'diamond', 'pyramid', 'temple', 'wave'];
    return makeBoardFrom(300000 + s, CHALLENGE_TILES, shapes[s % shapes.length]);
  }

  /* تحدي اليوم: نفس اللوح طول اليوم، وبيتغيّر كل يوم. */
  function dayIndex(dateStr) {
    var parts = String(dateStr).split('-');
    return Math.floor(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])) / 86400000);
  }

  function makeDailyBoard(dateStr) {
    var idx = dayIndex(dateStr);
    var shape = DAILY_SHAPES[((idx % DAILY_SHAPES.length) + DAILY_SHAPES.length) % DAILY_SHAPES.length];
    return makeBoardFrom(700000 + idx, DAILY_TILES, shape);
  }

  function todayString(now) {
    var d = now || new Date();
    var month = String(d.getMonth() + 1);
    var day = String(d.getDate());
    if (month.length < 2) month = '0' + month;
    if (day.length < 2) day = '0' + day;
    return d.getFullYear() + '-' + month + '-' + day;
  }

  return {
    TOTAL_LEVELS: TOTAL_LEVELS,
    GROWTH_LEVEL: GROWTH_LEVEL,
    TOP_SIZES: TOP_SIZES,
    MOTIFS: MOTIFS,
    SHAPE_ORDER: SHAPE_ORDER,
    DAILY_SHAPES: DAILY_SHAPES,
    DAILY_TILES: DAILY_TILES,
    CHALLENGE_SECONDS: CHALLENGE_SECONDS,
    CHALLENGE_TILES: CHALLENGE_TILES,
    parMs: parMs,
    starsFor: starsFor,
    makeChallengeBoard: makeChallengeBoard,
    tilesForLevel: tilesForLevel,
    shapeForLevel: shapeForLevel,
    shapeName: shapeName,
    motifCountForLevel: motifCountForLevel,
    makeBoard: makeBoard,
    makeBoardFrom: makeBoardFrom,
    makeDailyBoard: makeDailyBoard,
    dayIndex: dayIndex,
    todayString: todayString,
    rand: rand
  };
}));
