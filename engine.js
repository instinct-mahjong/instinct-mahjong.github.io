'use strict';

/* منطق اللعبة الصافي: العوالم، مجموعات الرموز، شكل المرحلة، خلط الطوبات،
   النجوم، الإنجازات، تحدي اليوم، تحدي الستين ثانية، ولعب اتنين على موبايل واحد.
   الملف ده ما بيلمسش الشاشة خالص عشان ينفع نختبره لوحده. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MJEngine = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  var LEVELS_PER_WORLD = 10000; /* ١٠٠٠٠ مرحلة في كل عالم */
  var MIN_TILES = 8;
  var MAX_TILES = 72;
  var GROWTH_LEVEL = 10; /* أول ١٠ مراحل بتكبر طوبتين كل مرحلة: ٨ → ٢٦ طوبة */
  var EASY_TILES = MIN_TILES + 2 * (GROWTH_LEVEL - 1);
  var DUO_LEVELS = 5; /* سلسلة لعب الاتنين: ٥ مراحل بس */
  var DAILY_TILES = 36;
  var CHALLENGE_SECONDS = 60;
  var CHALLENGE_TILES = 48;

  /* ---------- العوالم ---------- */

  var WORLDS = [
    {
      id: 'pharaoh',
      name: 'العالم الفرعوني',
      short: 'فرعوني',
      theme: 'pharaoh',
      tileSet: 'hiero',
      levels: LEVELS_PER_WORLD,
      offset: 0,
      pace: 0.92,
      blurb: 'المعابد والهرم، من أول لوح صغير لحد لوح ٧٢ طوبة.'
    },
    {
      id: 'desert',
      name: 'عالم الصحرا',
      short: 'صحراوي',
      theme: 'sand',
      tileSet: 'desert',
      levels: LEVELS_PER_WORLD,
      offset: 100000,
      pace: 0.86,
      blurb: 'كثبان ونخل، واللوح بيكبر أسرع من باقي العوالم.'
    },
    {
      id: 'nile',
      name: 'عالم النيل',
      short: 'نيلي',
      theme: 'nile',
      tileSet: 'nile',
      levels: LEVELS_PER_WORLD,
      offset: 200000,
      pace: 0.95,
      blurb: 'ميه وخضرة ومراكب، بموجة في كل لوح.'
    }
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

  var DAILY_SHAPES = ['pyramid', 'temple', 'turtle', 'diamond', 'hourglass', 'wave', 'stair'];

  /* ---------- مجموعات الرموز ---------- */

  var TILE_SETS = {
    hiero: {
      id: 'hiero',
      name: 'هيروغليفي',
      motifs: [
        { id: 'ankh', name: 'عنخ', path: '<ellipse cx="12" cy="7.6" rx="3.2" ry="4.2" fill="currentColor" fill-opacity=".14"/><path d="M12 11.8v9.4"/><path d="M6.6 14h10.8"/>' },
        { id: 'eye', name: 'عين حورس', path: '<path d="M3.4 11.4c2.6-4 8.3-4.9 12-1.9 1 .8 1.7 1.8 2.3 2.8-2.9 3.6-8 4.4-11.6 2.1-1.1-.7-2-1.7-2.7-3Z" fill="currentColor" fill-opacity=".12"/><circle cx="9.6" cy="11.2" r="1.6" fill="currentColor" stroke="none"/><path d="M17.8 12.4l3 3.4-2.9.6"/><path d="M9.4 14.6v3.4"/><path d="M5.6 6.2c2.4-1.8 5.8-2.1 8.6-.8"/>' },
        { id: 'scarab', name: 'جعران', path: '<ellipse cx="12" cy="13.4" rx="4.2" ry="5.6" fill="currentColor" fill-opacity=".12"/><path d="M9.4 8.2c0-1.8 5.2-1.8 5.2 0"/><path d="M12 8.4v10.6"/><path d="M8 9.6 5 7.6"/><path d="M7.6 12.6 4.2 12.2"/><path d="M8 15.6 5 17.8"/><path d="M16 9.6 19 7.6"/><path d="M16.4 12.6 19.8 12.2"/><path d="M16 15.6 19 17.8"/>' },
        { id: 'lotus', name: 'لوتس', path: '<path d="M12 4.2c2.4 3.2 2.4 7.4 0 10.8-2.4-3.4-2.4-7.6 0-10.8Z" fill="currentColor" fill-opacity=".14"/><path d="M12 15.2c-3.6-1.7-5.6-4.8-5-8.6 3.1 1.5 5 4.6 5 8.6Z"/><path d="M12 15.2c3.6-1.7 5.6-4.8 5-8.6-3.1 1.5-5 4.6-5 8.6Z"/><path d="M5.2 16.6c2.1 1.5 4.4 2.2 6.8 2.2s4.7-.7 6.8-2.2"/>' },
        { id: 'falcon', name: 'صقر', path: '<circle cx="15.4" cy="7" r="2.4" fill="currentColor" fill-opacity=".14"/><path d="M17.6 6.4 21 7.4l-3.2 1"/><path d="M13.2 8.6c-3.2 2.2-4.8 5.3-5.4 8.8"/><path d="M14.6 9c.7 3.3-.4 6.5-2.6 8.6"/><path d="M7.8 17.4h4"/><path d="M7.8 17.4 5.4 20.4"/><path d="M9.4 17.5 7.2 20.5"/><path d="M10.8 11.8c1.6.8 2.6 2 2.8 3.8"/>' },
        { id: 'sun', name: 'قرص الشمس', path: '<circle cx="12" cy="12" r="4.4" fill="currentColor" fill-opacity=".16"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><path d="M12 2.6v2.4M12 19v2.4M2.6 12H5M19 12h2.4M5.2 5.2l1.7 1.7M17.1 17.1l1.7 1.7M18.8 5.2l-1.7 1.7M6.9 17.1l-1.7 1.7"/>' },
        { id: 'pyramid', name: 'هرم', path: '<path d="M12 4 21 19.6H3Z" fill="currentColor" fill-opacity=".14"/><path d="M6.7 15.4h10.6"/><path d="M8.5 12h7"/>' },
        { id: 'was', name: 'صولجان واس', path: '<path d="M12 20.6V8.6"/><path d="M9.8 8.6V5h3.6l2.2 1.8-2.2 1.8H9.8"/><path d="M12 20.6 9.4 17.8M12 20.6l2.6-2.8"/><circle cx="12" cy="4.4" r="1" fill="currentColor" stroke="none"/>' }
      ]
    },
    desert: {
      id: 'desert',
      name: 'صحراوي',
      motifs: [
        { id: 'd-camel', name: 'جمل', path: '<path d="M5 18.4c.3-2.6 1.6-4.6 3.4-6.1 1-.9 2.2-1.3 3.4-1.3 1.5 0 2.7.6 3.7 1.7l1.6-1.9 1.1 2.6c.6.4 1 1 1.2 1.7l.4 3.3"/><circle cx="6.1" cy="11.6" r="1.7" fill="currentColor" fill-opacity=".16"/><path d="M6.1 13.3V18.4"/><path d="M12.4 18.4v-3.9"/><path d="M15.8 18.4v-3.6"/><path d="M5 18.4h4.6"/><path d="M11 18.4h2.6"/><path d="M15 18.4h3"/>' },
        { id: 'd-palm', name: 'نخلة', path: '<path d="M12 20.6V9.4"/><path d="M12 9.4c-2.6-1.6-5.4-1.5-7.6.4"/><path d="M12 9.4c2.6-1.6 5.4-1.5 7.6.4"/><path d="M12 9.4c-1.4-2.4-1.2-4.6.4-6.4"/><path d="M12 9.4c1.6-1.9 3.6-2.6 6-2.2"/><path d="M12 9.4c-1.9-.9-3.9-.9-6 .2"/><circle cx="12.4" cy="9.8" r="1.3" fill="currentColor" fill-opacity=".2"/>' },
        { id: 'd-dune', name: 'كثيب', path: '<path d="M2.6 17.8c3.6-4.6 6.6-6.6 9-6.6 2.6 0 4.4 2.2 5.4 4.4 1 2.2 2.4 2.2 4.4 2.2"/><path d="M2.6 20.6h18.8"/><path d="M8.4 12.6c.8-.9 1.8-1.4 3-1.4"/>' },
        { id: 'd-sun', name: 'شمس', path: '<circle cx="12" cy="10.4" r="4" fill="currentColor" fill-opacity=".16"/><path d="M12 2.8v1.8M12 16.2v1.8M3.6 10.4h1.8M18.6 10.4h1.8M5.8 4.2l1.3 1.3M16.9 15.3l1.3 1.3M18.2 4.2l-1.3 1.3M7.1 15.3l-1.3 1.3"/><path d="M6 20.6h12"/>' },
        { id: 'd-jar', name: 'جرة', path: '<path d="M9.4 4.6h5.2"/><path d="M9.8 4.6c0 2.2-2.2 3.6-2.2 6.8 0 3.6 1.6 5.6 4.4 5.6s4.4-2 4.4-5.6c0-3.2-2.2-4.6-2.2-6.8" fill="currentColor" fill-opacity=".12"/><path d="M7.6 20.6h8.8"/><path d="M12 17v3.6"/>' },
        { id: 'd-tent', name: 'خيمة', path: '<path d="M12 4.6 21 18.6H3Z" fill="currentColor" fill-opacity=".12"/><path d="M12 4.6v14"/><path d="M8.6 18.6 12 12.4l3.4 6.2"/><path d="M2.4 20.6h19.2"/>' },
        { id: 'd-scorpion', name: 'عقرب', path: '<path d="M7.4 8.6c2 1.4 3.4 3 4.2 5.2.7 1.9 2 3.1 4 3.6 1.7.4 3-.3 3.6-2"/><path d="M19.2 15.4c.9-.6 1.2-1.6.9-2.8"/><path d="M8.2 8.2 5.6 6.2"/><path d="M7.8 9.8 4.6 9.2"/><path d="M8.6 11.2 6 12.6"/><path d="M12.6 15.2 10.4 17"/><path d="M14.6 16.6 13 18.8"/>' },
        { id: 'd-star', name: 'نجمة', path: '<path d="M12 3.4l2.6 5.4 5.8.8-4.2 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.6 9.6l5.8-.8Z" fill="currentColor" fill-opacity=".14"/>' }
      ]
    },
    nile: {
      id: 'nile',
      name: 'نيلي',
      motifs: [
        { id: 'n-fish', name: 'سمكة', path: '<path d="M3.4 12.6c2.6-3.2 5.6-4.8 9-4.8s6.4 1.6 8.2 4.8c-1.8 3.2-4.8 4.8-8.2 4.8s-6.4-1.6-9-4.8Z" fill="currentColor" fill-opacity=".12"/><circle cx="8.2" cy="11.6" r="1" fill="currentColor" stroke="none"/><path d="M12.6 8v9"/><path d="M15.6 9.4v6"/>' },
        { id: 'n-boat', name: 'مركب', path: '<path d="M3.4 14.6h17.2c-1.4 3-4.4 4.6-8.6 4.6s-7.2-1.6-8.6-4.6Z" fill="currentColor" fill-opacity=".14"/><path d="M12 14.6V3.8"/><path d="M12 4.6c3.4 1.6 5.6 4 6.6 7.2H12"/><path d="M12 6.6c-2.4 1.2-4 3-4.6 5.4H12"/>' },
        { id: 'n-reed', name: 'بردي', path: '<path d="M12 20.6V9.2"/><path d="M12 9.2c-2.2-2-2.6-4.6-1.2-7.4 1.8 2.4 2.2 4.8 1.2 7.4Z" fill="currentColor" fill-opacity=".14"/><path d="M12 12.4c-2.6-.4-4.4-1.8-5.4-4.2 2.6.2 4.4 1.4 5.4 4.2Z"/><path d="M12 15.6c2.6-.4 4.4-1.8 5.4-4.2-2.6.2-4.4 1.4-5.4 4.2Z"/>' },
        { id: 'n-water', name: 'موجة', path: '<path d="M2.6 10.4c1.6-2 3.2-2 4.8 0s3.2 2 4.8 0 3.2-2 4.8 0 3.2 2 4.4.6"/><path d="M2.6 15.4c1.6-2 3.2-2 4.8 0s3.2 2 4.8 0 3.2-2 4.8 0 3.2 2 4.4.6"/><path d="M2.6 20.4c1.6-2 3.2-2 4.8 0s3.2 2 4.8 0 3.2-2 4.8 0 3.2 2 4.4.6"/>' },
        { id: 'n-heron', name: 'بلشون', path: '<circle cx="16.4" cy="6.4" r="1.9" fill="currentColor" fill-opacity=".14"/><path d="M18.2 6.2 21.4 5l-2.8 2.2"/><path d="M15.6 8.2c-1.8 1.8-2.4 4-1.8 6.6.4 1.9.2 3.4-.8 4.6"/><path d="M12.8 19.4h-4"/><path d="M12.8 19.4 10 22"/><path d="M13 19.4 15.4 22"/><path d="M13.8 12.6c1.6 1.4 2.4 3 2.4 4.8"/>' },
        { id: 'n-croc', name: 'تمساح', path: '<path d="M2.6 12.6c3-1.6 6-2 9-1.2l6 1.8c1.4.4 2.4 1.2 3 2.4-2 .6-4 .4-6-.6"/><path d="M2.6 12.6 1 11.4"/><path d="M5.6 12.2v2"/><path d="M8.6 12.2v2"/><path d="M11.6 12.8v2"/><path d="M14.6 13.8v1.8"/><circle cx="4" cy="12" r=".9" fill="currentColor" stroke="none"/>' },
        { id: 'n-ibis', name: 'أبو منجل', path: '<path d="M6.4 20.6c.6-3.4 2-5.8 4.2-7.2 1.6-1 2.8-2.2 3.6-3.8"/><path d="M14.2 9.6c.8-2 2.2-3.2 4.2-3.6l2.6-.4-2.2 2.6c-.6.8-1.6 1.2-2.6 1.2"/><circle cx="14.6" cy="7" r="1.4" fill="currentColor" fill-opacity=".16"/><path d="M6.4 20.6h4"/><path d="M10.4 20.6 8 22.4"/><path d="M10.4 20.6l2.4 1.8"/>' },
        { id: 'n-papyrus', name: 'زهرة البردي', path: '<path d="M12 21V11"/><path d="M12 11c-3.4-.6-5.4-2.6-6-6 3.4.2 5.6 2.2 6 6Z" fill="currentColor" fill-opacity=".14"/><path d="M12 11c3.4-.6 5.4-2.6 6-6-3.4.2-5.6 2.2-6 6Z" fill="currentColor" fill-opacity=".14"/><path d="M12 8.2V2.6"/><path d="M9 18.4h6"/>' }
      ]
    }
  };

  TILE_SETS.mahjong = { id: 'mahjong', name: 'ماهجونج أصلي', motifs: MAHJONG_FACES };

  var TILE_SET_ORDER = ['hiero', 'mahjong', 'desert', 'nile'];

  /* ---------- الإنجازات ---------- */

  /* كل إنجاز بيقيس حاجة من تقدم اللاعب، وجايزته بتفتح ثيم أو مجموعة رموز. */
  var ACHIEVEMENTS = [
    { id: 'first3', title: 'أول تلاتة', desc: 'خلّص ٣ مراحل', metric: 'levelsDone', goal: 3, reward: { type: 'theme', id: 'night' } },
    { id: 'stars10', title: 'عشر نجوم', desc: 'اجمع ١٠ نجوم', metric: 'stars', goal: 10, reward: { type: 'tileset', id: 'desert' } },
    { id: 'three3', title: 'تلات مراحل بثلاث نجوم', desc: 'خلّص ٣ مراحل بثلاث نجوم', metric: 'threeStars', goal: 3, reward: { type: 'theme', id: 'minimal' } },
    { id: 'desert3', title: 'دخلت الصحرا', desc: 'خلّص ٣ مراحل في عالم الصحرا', metric: 'desertLevels', goal: 3, reward: { type: 'theme', id: 'sand' } },
    { id: 'nile3', title: 'نزلت النيل', desc: 'خلّص ٣ مراحل في عالم النيل', metric: 'nileLevels', goal: 3, reward: { type: 'tileset', id: 'nile' } },
    { id: 'stars25', title: 'خمسة وعشرين نجمة', desc: 'اجمع ٢٥ نجمة', metric: 'stars', goal: 25, reward: { type: 'theme', id: 'papyrus' } },
    { id: 'challenge8', title: 'تمانية في الدقيقة', desc: 'اعمل ٨ أزواج في تحدي الستين ثانية', metric: 'challengeBest', goal: 8, reward: { type: 'theme', id: 'nile' } },
    { id: 'levels100', title: 'مية مرحلة', desc: 'خلّص ١٠٠ مرحلة', metric: 'levelsDone', goal: 100, reward: { type: 'badge', id: 'bronze' } },
    { id: 'levels500', title: 'خمسمية مرحلة', desc: 'خلّص ٥٠٠ مرحلة', metric: 'levelsDone', goal: 500, reward: { type: 'badge', id: 'silver' } },
    { id: 'levels1000', title: 'ألف مرحلة', desc: 'خلّص ١٠٠٠ مرحلة', metric: 'levelsDone', goal: 1000, reward: { type: 'badge', id: 'gold' } },
    { id: 'levels3000', title: 'تلات آلاف مرحلة', desc: 'خلّص ٣٠٠٠ مرحلة', metric: 'levelsDone', goal: 3000, reward: { type: 'badge', id: 'legend' } },
    { id: 'stars300', title: '٣٠٠ نجمة', desc: 'اجمع ٣٠٠ نجمة', metric: 'stars', goal: 300, reward: { type: 'badge', id: 'star300' } },
    { id: 'stars1000', title: 'ألف نجمة', desc: 'اجمع ١٠٠٠ نجمة', metric: 'stars', goal: 1000, reward: { type: 'badge', id: 'star1000' } }
  ];

  var BADGES = {
    bronze: 'برونزية',
    silver: 'فضية',
    gold: 'ذهبية',
    legend: 'أسطورية',
    star300: 'نجمة فضية',
    star1000: 'نجمة دهبية'
  };

  /* الثيمات: pharaoh مفتوح من الأول، والباقي بيتفتح بالإنجازات. */
  var THEMES = [
    { id: 'pharaoh', name: 'فرعوني', color: '#0f4741', free: true },
    { id: 'night', name: 'ليلي', color: '#0b1020' },
    { id: 'minimal', name: 'بسيط', color: '#eef1f4' },
    { id: 'sand', name: 'صحراوي', color: '#5a3a22' },
    { id: 'nile', name: 'نيلي', color: '#123f52' },
    { id: 'papyrus', name: 'بردية', color: '#f0e2c4' }
  ];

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

  function worldById(id) {
    for (var i = 0; i < WORLDS.length; i += 1) if (WORLDS[i].id === id) return WORLDS[i];
    return WORLDS[0];
  }

  function tileSetById(id) {
    return TILE_SETS[id] || TILE_SETS.hiero;
  }

  function themeById(id) {
    for (var i = 0; i < THEMES.length; i += 1) if (THEMES[i].id === id) return THEMES[i];
    return THEMES[0];
  }

  /* ---------- حجم اللوح وشكله ---------- */

  /* ---------- سلم الصعوبة ---------- */

  /* المرحلة بقت رقم من ١ لـ ١٠٠٠٠، والصعوبة بتزيد مع الرقم. */
  function clampLevel(level) {
    var n = Math.floor(level) || 1;
    if (n < 1) n = 1;
    if (n > LEVELS_PER_WORLD) n = LEVELS_PER_WORLD;
    return n;
  }

  /* صعوبة المرحلة من ٠ (أسهل) لـ ١ (أصعب مرحلة).
     بتزيد بسرعة في الأول (كل مرحلة فرق)، وبعد كده بتفضل تزيد شوية شوية
     لحد آخر مرحلة، عشان ما تحسّش إن اللعبة وقفت عند حد. */
  function difficulty(level) {
    return Math.log(clampLevel(level)) / Math.log(LEVELS_PER_WORLD);
  }

  /* حجم اللوح: أول ١٠ مراحل ٨ و١٠ و١٢... لـ ٢٦ طوبة، وبعد كده بيكبر
     بالتدريج لحد ٧٢ طوبة في آخر مرحلة. كل عالم له سرعة تكبير. */
  function tilesForLevel(level, worldId) {
    var world = worldById(worldId);
    var n = clampLevel(level);
    if (n <= GROWTH_LEVEL) return MIN_TILES + 2 * (n - 1);
    var floorD = difficulty(GROWTH_LEVEL);
    var t = (difficulty(n) - floorD) / (1 - floorD);
    if (t < 0) t = 0;
    if (t > 1) t = 1;
    var exponent = world.pace || 0.92;
    var size = EASY_TILES + (MAX_TILES - EASY_TILES) * Math.pow(t, exponent);
    size = Math.round(size / 2) * 2;
    if (size > MAX_TILES) size = MAX_TILES;
    if (size < EASY_TILES) size = EASY_TILES;
    return size;
  }

  /* أشكال اللوحات من الأسهل للأصعب، وكل عالم بترتيب مختلف. */
  var SHAPE_LADDER = {
    pharaoh: ['rect', 'diamond', 'stair', 'wave', 'temple', 'turtle', 'pyramid', 'hourglass'],
    desert: ['rect', 'stair', 'wave', 'diamond', 'temple', 'hourglass', 'turtle', 'pyramid'],
    nile: ['rect', 'diamond', 'wave', 'turtle', 'stair', 'temple', 'hourglass', 'pyramid']
  };

  /* كل ما تتقدم، أشكال أكتر بتدخل اللعب. المستطيل البسيط بيختفي بعد نص العالم. */
  function shapeForLevel(level, worldId) {
    var world = worldById(worldId);
    var ladder = SHAPE_LADDER[world.id] || SHAPE_LADDER.pharaoh;
    var d = difficulty(level);
    var skip = d > 0.5 ? 1 : 0;
    var count = 1 + Math.floor(d * ladder.length) + skip;
    if (count > ladder.length) count = ladder.length;
    var pool = ladder.slice(skip, Math.max(skip + 1, count));
    if (!pool.length) pool = [ladder[ladder.length - 1]];
    return pool[(clampLevel(level) - 1) % pool.length];
  }

  /* عدد الرموز المختلفة على اللوح: ٤ في الأول (سهل تلاقي الزوج) و٨ في الآخر. */
  function motifCountForLevel(level) {
    var d = difficulty(level);
    var count = 8 + Math.floor(d * 9);
    if (count < 8) count = 8;
    if (count > 16) count = 16;
    return count;
  }


  function shapeName(shape) {
    return SHAPE_NAMES[shape] || SHAPE_NAMES.rect;
  }

  function buildTiles(seed, tiles, tileSetId, motifCount) {
    /* نفس أوجه اللوح العمودي (facesFor) عشان كل الأنماط تطلع بنفس الرسم */
    var faces = facesFor(tileSetId);
    var pairCount = tiles / 2;
    var wanted = typeof motifCount === 'number' && motifCount > 0 ? motifCount : faces.length;
    var pool = faces.slice(0, Math.max(1, Math.min(faces.length, Math.floor(wanted))));
    var out = [];
    for (var pair = 0; pair < pairCount; pair += 1) {
      var motif = pool[pair % pool.length];
      out.push({ key: seed + '-' + pair + '-a', motif: motif }, { key: seed + '-' + pair + '-b', motif: motif });
    }
    return out;
  }

  /* ---------- اللوح: شبكة منتظمة ---------- */

  /* كل اللوحات شبكة مربعة منتظمة: نفس مقاس الطوبة في كل المراحل، الأعمدة
     والصفوف متراصة، والفراغات متساوية. الشكل بيتحدد بالخانات اللي بتتعبى
     بس، مش بإزاحة الصف. الأعمدة دايمًا زوجية عشان كل صف يتوسّط بفرق زوجي
     والطوبات تفضل على نفس الأعمدة من فوق لتحت. */
  function colsFor(tiles) {
    if (tiles <= 16) return 4;
    return 6; /* أقصى عدد أعمدة ٦ عشان الطوبات تفضل كبيرة على الموبايل */
  }

  /* نسبة عرض كل صف من عرض اللوح، لكل شكل. */
  var SHAPE_PROFILE = {
    rect: function () { return 1; },
    pyramid: function (i, rows) { return (i + 1) / rows; },
    diamond: function (i, rows) {
      var mid = (rows - 1) / 2;
      return 1 - Math.abs(i - mid) / (mid + 0.5);
    },
    hourglass: function (i, rows) {
      var mid = (rows - 1) / 2;
      return 0.45 + 0.55 * Math.abs(i - mid) / (mid + 0.5);
    },
    temple: function (i, rows) {
      if (rows <= 2) return 1;
      var step = Math.floor(i / Math.max(1, Math.ceil(rows / 4)));
      return [0.5, 0.75, 1, 1][Math.min(3, step)];
    },
    turtle: function (i, rows) {
      if (rows <= 3) return 1;
      if (i === 0 || i === rows - 1) return 0.5;
      return 1;
    },
    wave: function (i, rows) {
      return 0.75 + 0.25 * Math.cos((i / Math.max(1, rows - 1)) * Math.PI * 2);
    },
    stair: function (i, rows) { return 0.5 + 0.5 * ((i + 1) / rows); }
  };

  /* عرض كل صف بالطوبات: أعداد زوجية، وكل صف بيتوسّط في اللوح بفرق زوجي،
     ومجموع الصفوف بيساوي عدد الطوبات بالظبط. */
  function rowWidths(shape, tiles, cols) {
    var rows = Math.max(1, Math.ceil(tiles / cols));
    /* لو الشبكة مليانة بالظبط مفيش مكان لشكل، فبنزوّد صف عشان الشكل يبان. */
    if (shape !== 'rect' && rows * cols === tiles) rows += 1;
    var widths = [];
    var i;
    if (shape === 'rect') {
      var left = tiles;
      for (i = 0; i < rows; i += 1) {
        var take = Math.min(cols, left);
        if (take % 2 !== 0) take -= 1;
        if (take < 2) take = 2;
        widths.push(take);
        left -= take;
      }
      return left === 0 ? widths : null;
    }
    var profile = SHAPE_PROFILE[shape] || SHAPE_PROFILE.rect;
    for (i = 0; i < rows; i += 1) {
      var w = Math.round((profile(i, rows) * cols) / 2) * 2;
      if (w < 2) w = 2;
      if (w > cols) w = cols;
      widths.push(w);
    }
    var sum = widths.reduce(function (total, value) { return total + value; }, 0);
    var guard = 0;
    while (sum < tiles && guard < 6000) {
      var bestGrow = -1;
      var bestScore = -1;
      for (i = 0; i < rows; i += 1) {
        if (widths[i] + 2 > cols) continue;
        var score = (widths[i] / cols) * 10 - Math.abs(i - (rows - 1) / 2);
        if (score > bestScore) { bestScore = score; bestGrow = i; }
      }
      if (bestGrow < 0) break;
      widths[bestGrow] += 2;
      sum += 2;
      guard += 1;
    }
    while (sum > tiles && guard < 12000) {
      var bestShrink = -1;
      var shrinkScore = -1;
      for (i = 0; i < rows; i += 1) {
        if (widths[i] - 2 < 2) continue;
        var score2 = widths[i] - Math.abs(i - (rows - 1) / 2) * 0.1;
        if (score2 > shrinkScore) { shrinkScore = score2; bestShrink = i; }
      }
      if (bestShrink < 0) break;
      widths[bestShrink] -= 2;
      sum -= 2;
      guard += 1;
    }
    if (sum !== tiles) return null;
    return widths;
  }

  function rectBoard(seed, tiles, cols, tileSetId, motifCount) {
    var widths = rowWidths('rect', tiles, cols);
    return placeRows(seed, tiles, 'rect', tileSetId, motifCount, widths, cols);
  }

  /* بيحط الطوبات في الخانات: كل صف بيبدأ من عمود ثابت ومتوسّط بفرق زوجي،
     فالطوبات بتبقى متراصة في أعمدة وصفوف. */
  /* كل لوح في اللعبة بقى بيطلع بنفس شكل اللوح الطبقي: خانات بإحداثيات
     نص-طوبة (x, y, z) زي اللوح العمودي، فالرسم واحد لكل الأنماط.
     قبل كده كان بيرجع شبكة مسطّحة (cols × rows) والواجهة كانت بترسمها
     بجريد CSS قديم، وده اللي كان بيخلي الطوب يتراص في عمود واحد على
     الموبايل بعد ما الواجهة الجديدة بقت full-bleed. */
  function placeRows(seed, tiles, shape, tileSetId, motifCount, widths, cols) {
    var rows = widths.length;
    var grid = new Array(rows * cols).fill(null);
    var shuffled = seededShuffle(buildTiles(seed, tiles, tileSetId, motifCount), seed * 97.13);
    var index = 0;
    var r;
    var c;
    for (r = 0; r < rows; r += 1) {
      var width = widths[r];
      var start = shape === 'rect' ? 0 : (cols - width) / 2;
      for (c = 0; c < width; c += 1) {
        grid[r * cols + start + c] = shuffled[index];
        index += 1;
      }
    }
    var cells = [];
    for (r = 0; r < rows; r += 1) {
      for (c = 0; c < cols; c += 1) {
        var tile = grid[r * cols + c];
        if (!tile) continue;
        cells.push({ key: tile.key, motif: tile.motif, x: c * 2, y: r * 2, z: 0 });
      }
    }
    return {
      layered: true,
      seed: seed,
      level: seed,
      tiles: cells.length,
      cols: cols,
      rows: rows,
      cells: cells,
      shape: shape,
      tileSet: tileSetId,
      sizeX: cols * 2,
      sizeY: rows * 2
    };
  }

  function makeBoardFrom(seed, tiles, shape, tileSetId, opts) {
    var options = opts || {};
    var motifs = typeof options.motifs === 'number' ? Math.floor(options.motifs) : 8;
    var cols = colsFor(tiles);
    var widths = rowWidths(shape, tiles, cols);
    if (!widths) {
      shape = 'rect';
      cols = colsFor(tiles);
      widths = rowWidths('rect', tiles, cols);
    }
    var board = placeRows(seed, tiles, shape, tileSetId, motifs, widths, cols);
    board.difficulty = typeof options.difficulty === 'number' ? options.difficulty : 0;
    board.motifs = motifs;
    return board;
  }


  /* ---------- اللوح الكلاسيكي: طبقات ---------- */
  /* الطوبات على شبكة نص-طوبة (كل طوبة ٢×٢ وحدة)، الطبقات فوق بعض بإزاحة
     نص طوبة، والقاعدة الكلاسيكية: الطوبة بتلعب بس لو مفيش حاجة فوقها
     وفيه جنب منها فاضي. */

  /* شكل السلحفاة الكلاسيكي (١٤٤ طوبة، ٥ طبقات) بإحداثيات نص-طوبة:
     [الطبقة، الصف y، أول عمود x، العدد]. ده نفس التخطيط المنشور في
     تطبيقات الماهجونج المعروفة: قاعدة ٨٧ طوبة + ٣٦ + ١٦ + ٤ + ١. */
  var TURTLE_RUNS = [
    /* القاعدة: ٨ صفوف بعرض ١٢، ٨، ١٠، ١٢، ١٢، ١٠، ٨، ١٢ */
    [0, 0, 2, 12],
    [0, 2, 6, 8],
    [0, 4, 4, 10],
    [0, 6, 2, 12],
    [0, 8, 2, 12],
    [0, 10, 4, 10],
    [0, 12, 6, 8],
    [0, 14, 2, 12],
    /* الرأس والذيل: طوبة على الشمال واتنين على اليمين بين الصفين ٣ و٤ */
    [0, 7, 0, 1],
    [0, 7, 26, 2],
    /* الطبقة الأولى: ٦×٦ */
    [1, 2, 8, 6],
    [1, 4, 8, 6],
    [1, 6, 8, 6],
    [1, 8, 8, 6],
    [1, 10, 8, 6],
    [1, 12, 8, 6],
    /* الطبقة التانية: ٤×٤ */
    [2, 4, 10, 4],
    [2, 6, 10, 4],
    [2, 8, 10, 4],
    [2, 10, 10, 4],
    /* الطبقة التالتة: ٢×٢ */
    [3, 6, 12, 2],
    [3, 8, 12, 2],
    /* القمة: طوبة واحدة في النص */
    [4, 7, 13, 1]
  ];


  /* ---------- أوجه الطوبات: رموز فرعونية واضحة ---------- */
  /* كل وجه جوه مربع ٢٤×٢٤، شكل مليان غامق + لمسة ذهبي، بنفس سماكة الخط،
     عشان يتقري من بعيد على ٢٦ لـ ٥٧ بكسل. */

  /* ---------- أوجه الطوبات: رسومات ملونة مسطحة ---------- */
  /* زي المرجع: رسمة كبيرة ماليّة اللون على وش أبيض، من غير خطوط حبر ولا
     ذهبي مونوكروم. كل وش بلون مختلف وشكل مختلف، عشان يتقري في لمحة على
     ٤٠ لـ ٦٠ بكسل. كلهم جوه مربع ٢٤×٢٤. */

  var C = {
    gold: '#f0b429', amber: '#e08b1b', red: '#d93b2f', rose: '#c62f4e',
    orange: '#ef7d1c', sand: '#c08a45', olive: '#8a9a2a', green: '#3f9e42',
    turq: '#17b0a0', teal: '#0f7f74', sky: '#4aa3e8', blue: '#2b62b8',
    indigo: '#3a4fa0', violet: '#7d4fc0', pink: '#e878a8', magenta: '#c02a63',
    brown: '#8c4a2f', slate: '#5f7d97', ink: '#2f333a', cream: '#fff6e2',
    lemon: '#eec81c', leaf: '#2f8f3c'
  };

  /* ألوان مجموعة الماهجونج (الدواير والبمبو) */
  var FACE_INK = '#2f8f3c';
  var FACE_GOLD = '#d93b2f';
  function gg(d) { return '<path d="' + d + '" fill="' + FACE_GOLD + '"/>'; }

  function fp(d, c) { return '<path d="' + d + '" fill="' + c + '"/>'; }
  function fc(cx, cy, r, c) { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + c + '"/>'; }
  function fe(cx, cy, rx, ry, c) { return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + c + '"/>'; }
  function fr(x, y, w, h, rx, c) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + rx + '" fill="' + c + '"/>'; }
  function ring(d, c) { return '<path fill-rule="evenodd" d="' + d + '" fill="' + c + '"/>'; }
  function fs(d) { return '<path d="' + d + '" fill="none" stroke="#1d2126" stroke-width="0.55" stroke-linejoin="round" stroke-linecap="round"/>'; }

  var PHARAOH_FACES = [
    {
      id: 'eye', name: 'عين حورس',
      path: fp('M2.4 9.6 C7.4 4.4 16.6 4.4 21.6 9.6 L21.6 12.4 C16.6 7.8 7.4 7.8 2.4 12.4 Z', '#1f4a93')
        + fp('M3 14.6 C8 8.4 16 8.4 21 14.6 C16 20.4 8 20.4 3 14.6 Z', '#f7ecd6')
        + fs('M3 14.6 C8 8.4 16 8.4 21 14.6 C16 20.4 8 20.4 3 14.6 Z')
        + fc(12, 4.6, 3.2, '#2b62b8')
        + fc(12, 13.6, 3.5, '#22262b')
        + fc(13, 12.4, 1.2, '#ffffff')
        + fp('M12.2 17.8 L15.4 17.8 L15.4 21 C17.6 21 18.6 23 17 23.8 C15.6 24.4 14 23.4 14.4 22 L16 22.4 C16.4 23 17.2 22.4 16.6 21.8 C16 21.4 14.6 21.4 13.6 21.4 L12.2 21.4 Z', '#f0b429')
        + fp('M2.4 9.6 C7.4 4.4 16.6 4.4 21.6 9.6 L21.6 10.6 C16.6 5.6 7.4 5.6 2.4 10.6 Z', '#3a74cf')
    },
    {
      id: 'scarab', name: 'جعران مجنّح',
      path: fp('M2 10.4 C5.4 7.6 9 8.6 11 11.4 L11 14.4 C8.6 12 5.6 11.4 2.4 13.4 Z', '#2b62b8')
        + fp('M22 10.4 C18.6 7.6 15 8.6 13 11.4 L13 14.4 C15.4 12 18.4 11.4 21.6 13.4 Z', '#2b62b8')
        + fp('M3.4 14.4 C6.4 12.6 9 13.6 11 15.6 L11 17.4 C8.8 15.8 6.2 15.4 3.8 16.8 Z', '#1f4a93')
        + fp('M20.6 14.4 C17.6 12.6 15 13.6 13 15.6 L13 17.4 C15.2 15.8 17.8 15.4 20.2 16.8 Z', '#1f4a93')
        + fe(12, 13.6, 4.4, 5.6, '#17b0a0')
        + fe(12, 13.6, 2.4, 4.4, '#22c9b6')
        + fs('M7.6 13.6 C7.6 9.6 9.4 7 12 7 C14.6 7 16.4 9.6 16.4 13.6 C16.4 17.6 14.6 20.6 12 20.6 C9.4 20.6 7.6 17.6 7.6 13.6 Z')
        + fc(12, 5.8, 2.4, '#22262b')
        + fp('M10.6 3.4 L12 1.8 L13.4 3.4 L12 4.6 Z', '#f0b429')
        + fr(11.2, 9.6, 1.6, 8, 0.8, '#0f7f74')
        + fc(12, 16.4, 1.2, '#f0b429')
    },
    {
      id: 'lotus', name: 'لوتس',
      path: fp('M12 3 C15.4 6.6 16.2 11 12 15.4 C7.8 11 8.6 6.6 12 3 Z', '#e878a8')
        + fp('M10.4 14.6 C5.6 14 2.4 10.6 2.6 5.4 C7.4 7.2 10 10.4 10.4 14.6 Z', '#d9558c')
        + fp('M13.6 14.6 C18.4 14 21.6 10.6 21.4 5.4 C16.6 7.2 14 10.4 13.6 14.6 Z', '#d9558c')
        + fp('M11.6 15.4 C8.6 17 7 19.4 6.8 21.6 C10.2 20.8 12 18.8 12.4 16.2 Z', '#2f8f3c')
        + fp('M12.4 15.4 C15.4 17 17 19.4 17.2 21.6 C13.8 20.8 12 18.8 11.6 16.2 Z', '#2f8f3c')
        + fs('M12 3 C15.4 6.6 16.2 11 12 15.4 C7.8 11 8.6 6.6 12 3 Z')
        + fp('M12 4.6 C13.6 7.6 14 10.6 12 13.4 L12 5.6 Z', '#f3a8c6')
        + fr(11.2, 15, 1.6, 7.4, 0.8, '#2f8f3c')
        + fc(12, 15.4, 1.5, '#f0b429')
    },
    {
      id: 'pyramid', name: 'هرم الجيزة',
      path: fp('M12 2.6 L21.4 20.4 L2.6 20.4 Z', '#e8cf9f')
        + fp('M12 2.6 L12 20.4 L2.6 20.4 Z', '#c9a86a')
        + fp('M12 2.6 L21.4 20.4 L15.6 20.4 L12 10.4 Z', '#b9945a')
        + fp('M12 2.6 L14.2 6.8 L9.8 6.8 Z', '#f7e8bf')
        + fs('M12 2.6 L21.4 20.4 L2.6 20.4 Z')
        + fr(2.2, 20.4, 19.6, 1.8, 0.5, '#8a6a3a')
        + fp('M17.4 12.4 C18.6 13.8 19.2 15.4 19.4 17 L21.2 20.4 L18.6 20.4 C18.4 17.6 18 14.8 17.4 12.4 Z', '#a8c8e8')
    },
    {
      id: 'falcon', name: 'حورس',
      path: fp('M6.6 21.4 L6.6 12.6 C6.6 9.2 8 6.6 10.2 5.2 C11.4 4.4 12.6 4 13.6 3.4 L13.6 6.2 C15.6 6.6 17 8.2 17.6 10.4 L21.6 11.2 C22.6 11.4 22.6 12.8 21.6 13 L17.8 13.6 C17 15.6 15.4 16.8 13.4 17 L13.4 21.4 Z', '#b4552f')
        + fp('M13.4 17 C15.4 16.8 17 15.6 17.8 13.6 L21.6 13 C22.6 12.8 22.6 11.4 21.6 11.2 L17.6 10.4 C17.2 9 16.4 7.8 15.2 7 C15.8 8.4 16 10 15.8 11.6 L15.4 17 Z', '#e08b1b')
        + fp('M10.4 6.2 C12.4 5.2 14.6 5.4 16.2 6.6 C14.8 7 13.4 7.6 12.2 8.4 C11.4 7.6 10.8 6.8 10.4 6.2 Z', '#f0b429')
        + fc(12.6, 9.4, 1.6, '#f7ecd6')
        + fc(12.8, 9.4, 0.9, '#22262b')
        + fp('M10.2 5.2 C9 6.4 8.4 7.6 8.2 9 C9.4 8.4 10.6 8 11.8 7.8 C11.2 6.8 10.6 5.9 10.2 5.2 Z', '#8c3f22')
        + fp('M6.6 13.6 L13.4 13.6 L13.4 16.4 L6.6 16.4 Z', '#f0b429')
        + fp('M6.6 16.8 L13.4 16.8 L13.4 18.6 L6.6 18.6 Z', '#17b0a0')
        + fp('M13.4 4.6 L15.4 2.2 L16.4 4.8 L14.6 6.2 Z', '#b4552f')
        + fs('M6.6 21.4 L6.6 12.6 C6.6 9.2 8 6.6 10.2 5.2 C11.4 4.4 12.6 4 13.6 3.4 L13.6 6.2 C15.6 6.6 17 8.2 17.6 10.4 L21.6 11.2 C22.6 11.4 22.6 12.8 21.6 13 L17.8 13.6 C17 15.6 15.4 16.8 13.4 17 L13.4 21.4 Z')
    },
    {
      id: 'jackal', name: 'أنوبيس',
      path: fp('M7.4 21.6 L7.4 12.6 C7.4 9.6 8.4 7.4 10 5.8 L8.4 1.6 L13 5.6 L14.6 5.4 L16.6 1.4 L16.6 6.4 C18 8 18.6 10 18.6 12.6 L18.6 21.6 Z', '#22262b')
        + fp('M9.6 8.6 L10.6 12.4 L8.8 12.4 Z', '#3a3f46')
        + fp('M18.6 9.4 L22.4 10.6 L22.4 12.6 L18.6 12.6 Z', '#22262b')
        + fp('M19 10.4 L21.8 11 L21.8 11.8 L19 11.8 Z', '#f0b429')
        + fc(10.8, 8.8, 1.1, '#f0b429')
        + fc(10.8, 8.8, 0.5, '#22262b')
        + fp('M16.6 14.4 L21 18.4 L21 21.6 L16.6 21.6 Z', '#f0b429')
        + fp('M16.6 15.8 L20.4 19 L20.4 20 L16.6 20 Z', '#17b0a0')
        + fs('M7.4 21.6 L7.4 12.6 C7.4 9.6 8.4 7.4 10 5.8 L8.4 1.6 L13 5.6 L14.6 5.4 L16.6 1.4 L16.6 6.4 C18 8 18.6 10 18.6 12.6 L18.6 21.6 Z')
        + fr(9.2, 21.6, 2, 1.6, 0.4, '#f0b429') + fr(14.4, 21.6, 2, 1.6, 0.4, '#f0b429')
    },
    {
      id: 'shen', name: 'نفرتيتي',
      path: fr(7.4, 1.6, 9.2, 8.4, 0.8, '#2b62b8')
        + fr(7.4, 1.6, 9.2, 2, 0.8, '#1f4a93')
        + fr(6.6, 9.2, 10.8, 2, 0.6, '#f0b429')
        + fp('M9.2 11.4 C9.2 9.6 10.4 8.4 12 8.4 C13.6 8.4 14.8 9.6 14.8 11.4 L14.8 17.6 C14.8 19.4 13.6 20.6 12 20.6 C10.4 20.6 9.2 19.4 9.2 17.6 Z', '#c97a4a')
        + fp('M9.2 13.4 L14.8 13.4 L14.8 15 L9.2 15 Z', '#f0b429')
        + fc(10.8, 12, 0.8, '#22262b') + fc(13.2, 12, 0.8, '#22262b')
        + fp('M11 16.6 L13 16.6 L13 18 L11 18 Z', '#8c3f22')
        + fp('M8.6 20.8 L15.4 20.8 L15.4 22.6 L8.6 22.6 Z', '#2b62b8')
        + fp('M12 1.6 L16.6 1.6 L16.6 9.8 L12 9.8 Z', '#3a74cf')
        + fs('M7.4 1.6 L16.6 1.6 L16.6 9.2 L17.4 9.2 L17.4 11.2 L9.2 11.2 L9.2 17.6 C9.2 19.4 10.4 20.6 12 20.6 C13.6 20.6 14.8 19.4 14.8 17.6 L14.8 11.2 L6.6 11.2 L6.6 9.2 L7.4 9.2 Z')
    },
    {
      id: 'star', name: 'قناع توت',
      path: fp('M12 2.4 C17 2.4 19.6 6.2 19.6 10.6 L19.6 15.6 C19.6 19.4 16.6 22.4 12 22.4 C7.4 22.4 4.4 19.4 4.4 15.6 L4.4 10.6 C4.4 6.2 7 2.4 12 2.4 Z', '#f0b429')
        + fp('M12 2.4 C17 2.4 19.6 6.2 19.6 10.6 L19.6 12 L12 12 Z', '#ffd76a')
        + fr(4.4, 6.6, 15.2, 1.2, 0.4, '#1f4a93')
        + fr(4.4, 9.2, 15.2, 1.2, 0.4, '#1f4a93')
        + fr(4.4, 11.8, 15.2, 1.2, 0.4, '#1f4a93')
        + fp('M8.6 12.6 C10 11.8 14 11.8 15.4 12.6 C14 13.6 10 13.6 8.6 12.6 Z', '#22262b')
        + fc(10.2, 14.6, 1.2, '#22262b') + fc(13.8, 14.6, 1.2, '#22262b')
        + fp('M10.6 16.6 L13.4 16.6 L13.4 18 L10.6 18 Z', '#c9871a')
        + fp('M9.2 19 C10.4 18.2 13.6 18.2 14.8 19 C13.6 20 10.4 20 9.2 19 Z', '#8c4a2f')
        + fr(10.8, 20, 2.4, 3.2, 0.6, '#1f4a93')
        + fp('M4.4 16.4 C5.6 15.4 7 14.8 8.4 14.6 L8.4 22.4 L6 22.4 C5 22.4 4.4 21.6 4.4 20.4 Z', '#f0b429')
        + fp('M19.6 16.4 C18.4 15.4 17 14.8 15.6 14.6 L15.6 22.4 L18 22.4 C19 22.4 19.6 21.6 19.6 20.4 Z', '#f0b429')
        + fs('M12 2.4 C17 2.4 19.6 6.2 19.6 10.6 L19.6 15.6 C19.6 19.4 16.6 22.4 12 22.4 C7.4 22.4 4.4 19.4 4.4 15.6 L4.4 10.6 C4.4 6.2 7 2.4 12 2.4 Z')
    },
    {
      id: 'ankh', name: 'عنخ',
      path: fp('M12 1.6 C15.8 1.6 18.6 4.8 18.6 8.8 C18.6 12.8 15.8 16 12 16 C8.2 16 5.4 12.8 5.4 8.8 C5.4 4.8 8.2 1.6 12 1.6 Z M12 4.6 C9.8 4.6 8.2 6.4 8.2 8.8 C8.2 11.2 9.8 13 12 13 C14.2 13 15.8 11.2 15.8 8.8 C15.8 6.4 14.2 4.6 12 4.6 Z', '#f0b429')
        + fr(10, 15.4, 4, 8, 1.2, '#f0b429')
        + fr(4.2, 16.6, 15.6, 3.6, 1.2, '#f0b429')
        + fp('M12 2.6 C13.4 2.6 14.4 3.2 15.2 4.2 C13.8 3.8 12.8 3.8 11.6 4.2 C10.6 4.6 9.8 5.4 9.4 6.4 C9.2 4.6 10.4 2.6 12 2.6 Z', '#ffd76a')
        + fr(11, 16.2, 2, 6.4, 0.8, '#ffd76a')
        + fr(5.4, 17.2, 13.2, 1.2, 0.5, '#ffd76a')
        + fp('M9.2 18.8 L14.8 18.8 L14.8 19.8 L9.2 19.8 Z', '#1f4a93')
        + fp('M12 5.8 C13.6 5.8 14.8 7 14.8 8.8 C14.8 10.6 13.6 11.8 12 11.8 Z', '#1f4a93')
        + fs('M12 1.6 C15.8 1.6 18.6 4.8 18.6 8.8 C18.6 12.8 15.8 16 12 16 C8.2 16 5.4 12.8 5.4 8.8 C5.4 4.8 8.2 1.6 12 1.6 Z M12 4.6 C9.8 4.6 8.2 6.4 8.2 8.8 C8.2 11.2 9.8 13 12 13 C14.2 13 15.8 11.2 15.8 8.8 C15.8 6.4 14.2 4.6 12 4.6 Z')
    },
    {
      id: 'cobra', name: 'كوبرا ملكية',
      path: fp('M12 21.6 C8 21.6 5.2 19 5.2 15.4 C5.2 13 6.6 11.6 8.2 10.6 C9.4 9.8 10.2 9 10.2 7.6 L13.8 7.6 C13.8 9.4 14.6 10.4 15.8 11.4 C17.4 12.6 18.8 14 18.8 15.4 C18.8 19 16 21.6 12 21.6 Z', '#b4552f')
        + fp('M12 7.6 C10 7.6 8.4 6 8.4 4 C8.4 2 10 1.6 12 1.6 C14 1.6 15.6 2 15.6 4 C15.6 6 14 7.6 12 7.6 Z', '#f0b429')
        + fc(10.4, 4.2, 1, '#22262b') + fc(13.6, 4.2, 1, '#22262b')
        + fr(11.2, 8.4, 1.6, 4.6, 0.8, '#f0b429')
        + fp('M8.6 12 C9.8 11.2 11 11 12 11 C13 11 14.2 11.2 15.4 12 C14.2 13.4 9.8 13.4 8.6 12 Z', '#f0b429')
        + fp('M9.4 14.4 C10.4 14 11.2 14 12 14 C12.8 14 13.6 14 14.6 14.4 C13.6 15.4 10.4 15.4 9.4 14.4 Z', '#1f4a93')
        + fp('M10 16.6 C10.8 16.2 11.4 16.2 12 16.2 C12.6 16.2 13.2 16.2 14 16.6 C13.2 17.4 10.8 17.4 10 16.6 Z', '#1f4a93')
        + fp('M6.4 14.4 C7.4 13.6 8.4 13.2 9.4 13 C9 15 9.6 17 11 18.6 C8.4 18 6.6 16.4 6.4 14.4 Z', '#d1784c')
        + fp('M4.6 19.4 C6.2 19 8 19.4 9.4 20.4 L8.2 21.8 C7 21 5.8 20.4 4.6 20.2 Z', '#8c3f22')
        + fs('M12 21.6 C8 21.6 5.2 19 5.2 15.4 C5.2 13 6.6 11.6 8.2 10.6 C9.4 9.8 10.2 9 10.2 7.6 L13.8 7.6 C13.8 9.4 14.6 10.4 15.8 11.4 C17.4 12.6 18.8 14 18.8 15.4 C18.8 19 16 21.6 12 21.6 Z')
    },
    {
      id: 'sun', name: 'قرص الشمس',
      path: fp('M1.6 9.4 C5.6 6.2 9.6 5.4 12 8.4 L12 11.4 C9.4 8.8 5.8 8.6 2.4 11.4 Z', '#2b62b8')
        + fp('M22.4 9.4 C18.4 6.2 14.4 5.4 12 8.4 L12 11.4 C14.6 8.8 18.2 8.6 21.6 11.4 Z', '#2b62b8')
        + fp('M2.4 12.6 C5.8 10.4 9.4 10.6 12 12.6 L12 15 C9.6 13.2 6 13 3.2 14.8 Z', '#1f4a93')
        + fp('M21.6 12.6 C18.2 10.4 14.6 10.6 12 12.6 L12 15 C14.4 13.2 18 13 20.8 14.8 Z', '#1f4a93')
        + fc(12, 11, 5.6, '#e08b1b')
        + fc(12, 11, 4.4, '#f0b429')
        + fc(11.2, 10.2, 1.6, '#ffd76a')
        + fp('M10.4 16.6 L13.6 16.6 L13.6 21.4 L10.4 21.4 Z', '#17b0a0')
        + fp('M8.6 21.4 L15.4 21.4 L15.4 23 L8.6 23 Z', '#f0b429')
        + fs('M1.6 9.4 C5.6 6.2 9.6 5.4 12 8.4 L12 15 C9.6 13.2 6 13 3.2 14.8 Z')
        + fs('M22.4 9.4 C18.4 6.2 14.4 5.4 12 8.4 L12 15 C14.4 13.2 18 13 20.8 14.8 Z')
    },
    {
      id: 'obelisk', name: 'مسلة',
      path: fp('M12 1.4 L14.8 6.4 L13.6 21.4 L10.4 21.4 L9.2 6.4 Z', '#9aa2a8')
        + fp('M12 1.4 L12 21.4 L10.4 21.4 L9.2 6.4 Z', '#6f777d')
        + fp('M12 1.4 L14.8 6.4 L12 6.4 Z', '#f0b429')
        + fr(8, 21.4, 8, 1.8, 0.5, '#6b2f19')
        + fr(10.6, 8.4, 2.6, 1.2, 0.3, '#f0b429') + fr(10.6, 11.4, 2.6, 1.2, 0.3, '#f0b429')
        + fr(10.6, 14.4, 2.6, 1.2, 0.3, '#f0b429') + fr(10.6, 17.4, 2.6, 1.2, 0.3, '#f0b429')
        + fp('M13.6 21.4 L14.4 6.4 L12 6.4 L12 21.4 Z', '#7a381e')
        + fs('M12 1.4 L14.8 6.4 L13.6 21.4 L10.4 21.4 L9.2 6.4 Z')
    },
    {
      id: 'djed', name: 'عمود جد',
      path: fr(7.4, 2.4, 9.2, 3.2, 0.6, '#3a4fa0')
        + fr(6.4, 6.4, 11.2, 3.2, 0.6, '#3a4fa0')
        + fr(7.4, 10.4, 9.2, 3.2, 0.6, '#3a4fa0')
        + fr(8.8, 14.4, 6.4, 7.6, 0.8, '#3a4fa0')
        + fr(7.4, 2.4, 9.2, 1.2, 0.4, '#f0b429')
        + fr(6.4, 6.4, 11.2, 1.2, 0.4, '#f0b429')
        + fr(7.4, 10.4, 9.2, 1.2, 0.4, '#f0b429')
        + fr(8.8, 14.4, 2.2, 7.6, 0.6, '#5a70c8')
        + fr(11, 16.4, 2.2, 4, 0.4, '#f0b429')
        + fp('M8.8 20.4 L15.2 20.4 L15.2 22 L8.8 22 Z', '#2a3a80')
        + fs('M7.4 2.4 L16.6 2.4 L16.6 5.6 L17.6 5.6 L17.6 9.6 L16.6 9.6 L16.6 13.6 L15.2 13.6 L15.2 22 L8.8 22 L8.8 13.6 L7.4 13.6 L7.4 9.6 L6.4 9.6 L6.4 5.6 L7.4 5.6 Z')
    },
    {
      id: 'feather', name: 'ريشة ماعت',
      path: fp('M12.6 1.8 C16.6 5.4 18.2 10 16.6 15 C15.6 18.2 14.2 20.6 12.6 22.4 L10.6 22.4 C9.4 19.8 8.2 17 7.4 14 C6.2 9.2 8.2 5 12.6 1.8 Z', '#17b0a0')
        + fp('M12.6 1.8 C13.4 7.4 13.6 13.6 12.8 21.4 L11.4 21.4 C11 13.6 11.6 7.4 12.6 1.8 Z', '#f7ecd6')
        + fp('M12.4 1.8 C9.4 5.2 8 9 8.2 13.4 C9 12.2 9.8 11 10.6 9.6 C10.4 7 11 4 12.4 1.8 Z', '#22c9b6')
        + fp('M13.2 3.4 C15.4 6.6 16.4 10 15.8 13.8 C14.8 12.4 14 11.2 13.4 9.8 C13.6 7.6 13.6 5.4 13.2 3.4 Z', '#0f7f74')
        + fr(11.4, 18.4, 1.2, 4, 0.4, '#f0b429')
        + fs('M12.6 1.8 C16.6 5.4 18.2 10 16.6 15 C15.6 18.2 14.2 20.6 12.6 22.4 L10.6 22.4 C9.4 19.8 8.2 17 7.4 14 C6.2 9.2 8.2 5 12.6 1.8 Z')
    },
    {
      id: 'bee', name: 'نحلة ملكية',
      path: fe(6.4, 7.4, 4.2, 2.6, '#cfe4f7') + fe(12.4, 5.4, 4.2, 2.6, '#cfe4f7')
        + fe(13.4, 13.4, 6.4, 4.6, '#f0b429')
        + fc(7.4, 12.4, 3, '#22262b')
        + fr(10.4, 9.2, 2, 8, 0.6, '#22262b')
        + fr(14.2, 9.2, 2, 8, 0.6, '#22262b')
        + fp('M11.4 17.4 L16.4 17.4 L14 21.4 Z', '#22262b')
        + fc(9.6, 10, 1, '#22262b')
        + fp('M9.2 8.8 C9.2 6.6 10.2 5.6 11.6 5.6 C10.6 6.6 10.2 7.6 10.2 8.8 Z', '#f7ecd6')
        + fp('M18.4 11 C20 11 21 12 21 13.6 C21 15.2 20 16.2 18.4 16.2 Z', '#e08b1b')
        + fs('M7.4 9.4 C8.4 8.2 9.6 7.8 11 8 C12.4 8.2 13.4 9 13.8 10.2 C15.6 10 17.2 10.6 18.2 12 C19.4 13.6 19.2 16 17.8 17.4 C16.6 18.6 14.8 19 13 18.4 C11.4 17.9 10 16.8 9.2 15.4 C8.4 14 8.2 12.4 8.8 11.2 C8.4 10.6 7.8 10 7.4 9.4 Z')
    },
    {
      id: 'papyrus', name: 'بردي',
      path: fp('M12 22 L12 11.4', 'none')
        + fr(11.2, 10.6, 1.6, 11.4, 0.6, '#2f8f3c')
        + fp('M12 11.4 C9 11.4 6.4 9.6 5.6 6.8 C8.6 7 11 8.6 12 11.4 Z', '#3f9e42')
        + fp('M12 11.4 C15 11.4 17.6 9.6 18.4 6.8 C15.4 7 13 8.6 12 11.4 Z', '#3f9e42')
        + fp('M12 8.6 C10.2 7.6 9.2 5.8 9.4 3.4 C11.4 4.6 12 6.4 12 8.6 Z', '#2f8f3c')
        + fp('M12 8.6 C13.8 7.6 14.8 5.8 14.6 3.4 C12.6 4.6 12 6.4 12 8.6 Z', '#2f8f3c')
        + fr(10.6, 13.4, 2.8, 1.4, 0.4, '#f0b429')
        + fr(10.6, 16.4, 2.8, 1.4, 0.4, '#f0b429')
        + fp('M8.4 20.4 C9.8 19.6 14.2 19.6 15.6 20.4 C14.2 21.4 9.8 21.4 8.4 20.4 Z', '#8c4a2f')
        + fs('M12 11.4 C9 11.4 6.4 9.6 5.6 6.8 C8.6 7 11 8.6 12 11.4 C13 8.6 15.4 7 18.4 6.8 C17.6 9.6 15 11.4 12 11.4 Z')
    }
  ];;;;

  /* ---------- أوجه الماهجونج الحقيقية: دواير وبمبو ---------- */
  /* نفس الفكرة: أشكال مليانة وتخينة، والفرق بينها بالعدد والشكل، مش بالتفاصيل. */

  var DOT_LAYOUTS = {
    1: [[12, 12, 6.6]],
    2: [[12, 6.8, 3.6], [12, 17.2, 3.6]],
    3: [[6.6, 6.2, 3.3], [12, 12, 3.3], [17.4, 17.8, 3.3]],
    4: [[7.2, 7.2, 3.5], [16.8, 7.2, 3.5], [7.2, 16.8, 3.5], [16.8, 16.8, 3.5]],
    5: [[6.8, 6.8, 3.1], [17.2, 6.8, 3.1], [12, 12, 3.1], [6.8, 17.2, 3.1], [17.2, 17.2, 3.1]],
    6: [[7.4, 5.6, 2.9], [16.6, 5.6, 2.9], [7.4, 12, 2.9], [16.6, 12, 2.9], [7.4, 18.4, 2.9], [16.6, 18.4, 2.9]],
    7: [[7, 4.8, 2.7], [17, 4.8, 2.7], [7, 10.4, 2.7], [17, 10.4, 2.7], [7, 16, 2.7], [17, 16, 2.7], [12, 21.2, 2.7]],
    8: [[7.4, 4.4, 2.6], [16.6, 4.4, 2.6], [7.4, 9.4, 2.6], [16.6, 9.4, 2.6], [7.4, 14.6, 2.6], [16.6, 14.6, 2.6], [7.4, 19.6, 2.6], [16.6, 19.6, 2.6]],
    9: [[6.4, 6.4, 2.6], [12, 6.4, 2.6], [17.6, 6.4, 2.6], [6.4, 12, 2.6], [12, 12, 2.6], [17.6, 12, 2.6], [6.4, 17.6, 2.6], [12, 17.6, 2.6], [17.6, 17.6, 2.6]]
  };

  function dotsFace(count) {
    var spots = DOT_LAYOUTS[count] || DOT_LAYOUTS[1];
    var out = '';
    for (var i = 0; i < spots.length; i += 1) {
      out += '<circle cx="' + spots[i][0] + '" cy="' + spots[i][1] + '" r="' + spots[i][2] + '" fill="' + FACE_INK + '"/>';
      out += '<circle cx="' + spots[i][0] + '" cy="' + spots[i][1] + '" r="' + (spots[i][2] * 0.62).toFixed(2) + '" fill="none" stroke="' + FACE_GOLD + '" stroke-width="' + Math.max(0.7, spots[i][2] * 0.28).toFixed(2) + '"/>';
      out += '<circle cx="' + spots[i][0] + '" cy="' + spots[i][1] + '" r="' + (spots[i][2] * 0.22).toFixed(2) + '" fill="' + FACE_GOLD + '"/>';
    }
    return out;
  }

  function bambooFace(count) {
    if (count === 1) {
      return '<rect x="9.4" y="2.6" width="5.2" height="18.8" rx="2.6" fill="' + FACE_INK + '"/>'
        + gg('M9.4 8.6 L14.6 8.6 L14.6 9.8 L9.4 9.8 Z')
        + gg('M9.4 14.2 L14.6 14.2 L14.6 15.4 L9.4 15.4 Z');
    }
    var rows = Math.ceil(count / 3);
    var perRow = Math.ceil(count / rows);
    var rowH = 20.4 / rows;
    var stickH = rowH - 2.6;
    var stickW = Math.min(4.4, 17.6 / perRow - 1.4);
    var out = '';
    var placed = 0;
    for (var r = 0; r < rows; r += 1) {
      var inRow = Math.min(perRow, count - placed);
      var rowW = inRow * stickW + (inRow - 1) * 1.4;
      var x0 = 12 - rowW / 2;
      var y = 1.8 + r * rowH;
      for (var c = 0; c < inRow; c += 1) {
        var x = x0 + c * (stickW + 1.4);
        out += '<rect x="' + x.toFixed(2) + '" y="' + y.toFixed(2) + '" width="' + stickW.toFixed(2) + '" height="' + stickH.toFixed(2) + '" rx="' + (stickW / 2).toFixed(2) + '" fill="' + FACE_INK + '"/>';
        out += gg('M' + x.toFixed(2) + ' ' + (y + stickH / 2).toFixed(2) + ' h' + stickW.toFixed(2) + ' v1.4 h-' + stickW.toFixed(2) + ' Z');
        placed += 1;
      }
    }
    return out;
  }

  /* ---------- اتجاه B: فلات حديث ----------
     نفس الأشكال، بس كل شكل بياخد خط أسود سميك وألوان مسطحة مشبعة.
     التحويل بيحصل مرة واحدة وقت التحميل، مش مع كل رسم للوح. */
  function flatBoost(hex, k) {
    var h = (hex || '').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (h.length !== 6) return hex;
    var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    function ch(v) { v = Math.max(0, Math.min(255, Math.round(l + (v - l) * k))); return ('0' + v.toString(16)).slice(-2); }
    return '#' + ch(r) + ch(g) + ch(b);
  }

  function flatFace(path) {
    if (!path || typeof DOMParser === 'undefined') return path;
    var doc;
    try {
      doc = new DOMParser().parseFromString('<svg xmlns="http://www.w3.org/2000/svg">' + path + '</svg>', 'image/svg+xml');
    } catch (e) {
      return path;
    }
    var svg = doc.documentElement;
    if (!svg) return path;
    var kids = [].slice.call(svg.children);
    for (var i = 0; i < kids.length; i += 1) {
      var el = kids[i];
      var fill = el.getAttribute('fill');
      var hasFill = !!fill && fill !== 'none';
      if (hasFill) el.setAttribute('fill', flatBoost(fill, 1.25));
      el.setAttribute('stroke', '#12161b');
      el.setAttribute('stroke-width', hasFill ? '0.95' : '0.85');
      el.setAttribute('stroke-linejoin', 'round');
      el.setAttribute('stroke-linecap', 'round');
      if (!hasFill) el.setAttribute('fill', 'none');
    }
    return svg.innerHTML;
  }

  for (var fi = 0; fi < PHARAOH_FACES.length; fi += 1) {
    PHARAOH_FACES[fi].path = flatFace(PHARAOH_FACES[fi].path);
  }

  var MAHJONG_FACES = [];
  (function () {
    var dotNames = ['', 'دائرة واحدة', 'دويرتين', 'تلات دواير', 'أربع دواير', 'خمس دواير', 'ست دواير', 'سبع دواير', 'تمن دواير', 'تسع دواير'];
    for (var d = 1; d <= 9; d += 1) MAHJONG_FACES.push({ id: 'dot' + d, name: dotNames[d], path: dotsFace(d) });
    for (var b = 1; b <= 7; b += 1) MAHJONG_FACES.push({ id: 'bam' + b, name: 'بمبو ' + b, path: bambooFace(b) });
  }());

  function facesFor(setId) {
    return setId === 'mahjong' ? MAHJONG_FACES : PHARAOH_FACES;
  }

  /* ١٦ رمز: أول ٨ بياخدوا ١٠ نسخ والباقي ٨ نسخ = ١٤٤ طوبة */
  function classicTiles(seed, setId) {
    var numeric = seedNumber(seed);
    var faces = facesFor(setId);
    var pool = [];
    for (var i = 0; i < faces.length; i += 1) {
      var face = faces[i];
      var copies = i < 8 ? 10 : 8;
      for (var c = 0; c < copies; c += 1) pool.push(face);
    }
    var order = seededShuffle(pool, numeric);
    return order.map(function (item, index) {
      return { key: numeric + '-' + index + '-a', motif: item };
    });
  }

  /* مقارنة الأوجه (المجموعات اختيارية لو حبينا نضيف أوراق بونس بعدين) */
  function sameFace(a, b) {
    if (!a || !b) return false;
    if (a.id === b.id) return true;
    return Boolean(a.group && a.group === b.group);
  }

  function classicSlots() {
    var slots = [];
    for (var r = 0; r < TURTLE_RUNS.length; r += 1) {
      var run = TURTLE_RUNS[r];
      for (var i = 0; i < run[3]; i += 1) {
        slots.push({ x: run[2] + i * 2, y: run[1], z: run[0] });
      }
    }
    return slots;
  }

  function seedNumber(seed) {
    if (typeof seed === 'number') return seed;
    var text = String(seed);
    var h = 0;
    for (var i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) % 2147483647;
    return h;
  }

  function makeClassicBoard(seed, tileSetId, motifCount, layoutId) {
    /* لو طالبين تخطيط عمودي، بنبني لوح من التخطيطات العمودية */
    if (layoutId && layoutId !== 'turtle') return makePortraitBoard(seed, tileSetId, motifCount, layoutId);
    var slots = classicSlots();
    var tiles = slots.length;                     /* ١٤٤ */
    var numeric = seedNumber(seed);
    /* أوجه الماهجونج الحقيقية بتتوزع على خانات السلحفاة */
    var order = classicTiles(numeric, tileSetId);
    var cells = [];
    var maxX = 0;
    var maxY = 0;
    for (var i = 0; i < slots.length; i += 1) {
      var slot = slots[i];
      var tile = order[i];
      cells.push({
        key: tile.key,
        motif: tile.motif,
        x: slot.x,
        y: slot.y,
        z: slot.z
      });
      if (slot.x + 2 > maxX) maxX = slot.x + 2;
      if (slot.y + 2 > maxY) maxY = slot.y + 2;
    }
    return {
      layered: true,
      seed: seed,
      cells: cells,
      tiles: tiles,
      sizeX: maxX,
      sizeY: maxY,
      motifCount: motifCount || 36,
      difficulty: 3
    };
  }

  /* ---------- لوحات عمودية: أطول من عرضها ---------- */
  /* السلحفاة عرضها ضعف طولها تقريبًا، فعلى شاشة الموبايل الطويلة بتسيب
     تلثين الشاشة فاضي تحت وفوق. اللوحات دي ٦ طوبات عرض و١٢ صف طول، بنفس
     شبكة نص-طوبة ونفس طبقات السلحفاة، فالطوبة تبقى كبيرة واللوح ياخد الشاشة.
     كل تخطيط ١٤٤ طوبة بالظبط: [الطبقة، أول صف، عدد الصفوف، أول عمود، العدد]. */

  var PORTRAIT_LAYOUTS = [
    {
      id: 'tower',
      name: 'البرج',
      segs: [
        [0, 0, 2, 2, 4],    /* القاعدة: ٤×٢ فوق */
        [0, 4, 8, 0, 6],    /* ٦×٨ في النص */
        [0, 20, 2, 2, 4],   /* ٤×٢ تحت = ٦٤ */
        [1, 2, 10, 2, 4],   /* ٤×١٠ = ٤٠ */
        [2, 6, 6, 2, 4],    /* ٤×٦ = ٢٤ */
        [3, 8, 4, 2, 4]     /* ٤×٤ = ١٦ */
      ]
    },
    {
      id: 'gate',
      name: 'البوابة',
      segs: [
        [0, 0, 4, 0, 2],    /* القايمة الشمال ٢×٤ */
        [0, 0, 4, 8, 2],    /* القايمة اليمين ٢×٤ */
        [0, 8, 8, 0, 6],    /* الجسم ٦×٨ = ٤٨ */
        [1, 8, 8, 2, 4],    /* ٤×٨ = ٣٢ */
        [2, 10, 6, 2, 4],   /* ٤×٦ = ٢٤ */
        [3, 12, 4, 2, 4],   /* ٤×٤ = ١٦ */
        [4, 14, 2, 2, 4]    /* ٤×٢ = ٨ */
      ]
    },
    {
      id: 'columns',
      name: 'العمودين',
      segs: [
        [0, 0, 12, 0, 2],   /* العمود الشمال ٢×١٢ */
        [0, 0, 12, 8, 2],   /* العمود اليمين ٢×١٢ */
        [1, 2, 10, 2, 4],   /* الكوبري ٤×١٠ */
        [2, 4, 8, 2, 4],    /* ٤×٨ */
        [3, 6, 6, 2, 2],    /* ٢×٦ شمال */
        [4, 6, 6, 6, 2]     /* ٢×٦ يمين */
      ]
    }
  ];

  function portraitLayoutById(id) {
    for (var i = 0; i < PORTRAIT_LAYOUTS.length; i += 1) {
      if (PORTRAIT_LAYOUTS[i].id === id) return PORTRAIT_LAYOUTS[i];
    }
    return null;
  }

  /* التخطيط بيتغيّر مع المرحلة، ونفس المرحلة دايمًا بنفس التخطيط. */
  function portraitLayoutForLevel(level) {
    var n = clampLevel(level);
    return PORTRAIT_LAYOUTS[(n - 1) % PORTRAIT_LAYOUTS.length];
  }

  function portraitSlots(layout) {
    var slots = [];
    for (var i = 0; i < layout.segs.length; i += 1) {
      var seg = layout.segs[i];
      for (var r = 0; r < seg[2]; r += 1) {
        for (var c = 0; c < seg[4]; c += 1) {
          slots.push({ x: seg[3] + c * 2, y: seg[1] + r * 2, z: seg[0] });
        }
      }
    }
    return slots;
  }

  /* الطوبة حرة وسط الطوبات اللي لسه موجودة؟ نفس قاعدة اللعب بالظبط. */
  function freeInSet(set, cell) {
    var i;
    for (i = 0; i < set.length; i += 1) {
      var above = set[i];
      if (above === cell) continue;
      if (above.z > cell.z && Math.abs(above.x - cell.x) < 2 && Math.abs(above.y - cell.y) < 2) return false;
    }
    var left = false;
    var right = false;
    for (i = 0; i < set.length; i += 1) {
      var peer = set[i];
      if (peer === cell || peer.z !== cell.z) continue;
      if (Math.abs(peer.y - cell.y) >= 2) continue;
      if (peer.x === cell.x - 2) left = true;
      else if (peer.x === cell.x + 2) right = true;
    }
    return !(left && right);
  }

  /* توزيع الأوجه بطريقة بتضمن إن اللوح بيتحل: بنشيل زوجين من الطوبات الحرة
     واحد ورا التاني لحد ما اللوح يفضى، وكل زوج بنفس الوش. ترتيب الشيل نفسه
     هو حل اللوح، فأي لوح بيطلع من هنا مضمون إنه بيتحل. */
  function dealSolvable(slots, numeric, pool) {
    var total = Math.floor(slots.length / 2);
    var pairs = [];
    var p;
    for (p = 0; p < total; p += 1) pairs.push(pool[p % pool.length]);
    pairs = seededShuffle(pairs, numeric * 7.31 + 3.7);
    var remaining = slots.slice();
    var cells = [];
    var pairIndex = 0;
    while (remaining.length > 0) {
      var free = [];
      for (var i = 0; i < remaining.length; i += 1) {
        if (freeInSet(remaining, remaining[i])) free.push(i);
      }
      if (free.length < 2) return null;
      var pickA = Math.floor(rand(numeric + pairIndex * 13.7) * free.length) % free.length;
      var a = free[pickA];
      var rest = free.filter(function (index) { return index !== a; });
      var pickB = Math.floor(rand(numeric + pairIndex * 29.3 + 5.5) * rest.length) % rest.length;
      var b = rest[pickB];
      var face = pairs[pairIndex];
      var base = numeric + '-' + pairIndex;
      cells.push({ key: base + '-a', motif: face, x: remaining[a].x, y: remaining[a].y, z: remaining[a].z });
      cells.push({ key: base + '-b', motif: face, x: remaining[b].x, y: remaining[b].y, z: remaining[b].z });
      var hi = Math.max(a, b);
      var lo = Math.min(a, b);
      remaining.splice(hi, 1);
      remaining.splice(lo, 1);
      pairIndex += 1;
    }
    return cells;
  }

  function makePortraitBoard(seed, tileSetId, motifCount, layoutId) {
    var layout = portraitLayoutById(layoutId) || portraitLayoutForLevel(seedNumber(seed) % PORTRAIT_LAYOUTS.length + 1);
    var slots = portraitSlots(layout);
    /* أوجه اللعب هي الأوجه التخينة (facesFor)، مش الرموز الرفيعة القديمة
       اللي في TILE_SETS، وإلا اللوح يطلع بأشكال باهتة مش بتتقري. */
    var faces = facesFor(tileSetId);
    var wanted = typeof motifCount === 'number' && motifCount > 0 ? motifCount : faces.length;
    var pool = faces.slice(0, Math.max(1, Math.min(faces.length, Math.floor(wanted))));
    var numeric = seedNumber(seed);
    var cells = null;
    for (var attempt = 0; attempt < 40 && !cells; attempt += 1) {
      cells = dealSolvable(slots, numeric + attempt * 7919, pool);
    }
    if (!cells) return makeClassicBoard(seed, tileSetId, motifCount);
    var maxX = 0;
    var maxY = 0;
    for (var i = 0; i < cells.length; i += 1) {
      if (cells[i].x + 2 > maxX) maxX = cells[i].x + 2;
      if (cells[i].y + 2 > maxY) maxY = cells[i].y + 2;
    }
    return {
      layered: true,
      seed: seed,
      cells: cells,
      tiles: cells.length,
      sizeX: maxX,
      sizeY: maxY,
      motifCount: pool.length,
      difficulty: 3,
      layout: layout.id,
      layoutName: layout.name
    };
  }

  /* الطوبة حرة؟ مفيش فوقها حاجة، وفيه جنب (يمين أو شمال) فاضي. */
  function tileFree(board, cell, cleared) {
    var cells = board.cells;
    for (var i = 0; i < cells.length; i += 1) {
      var other = cells[i];
      if (other.key === cell.key) continue;
      if (cleared && cleared.indexOf(other.key) !== -1) continue;
      /* فوقها: طبقة أعلى وأي تداخل */
      if (other.z > cell.z && Math.abs(other.x - cell.x) < 2 && Math.abs(other.y - cell.y) < 2) {
        return false;
      }
    }
    var leftBlocked = false;
    var rightBlocked = false;
    for (var j = 0; j < cells.length; j += 1) {
      var peer = cells[j];
      if (peer.key === cell.key) continue;
      if (cleared && cleared.indexOf(peer.key) !== -1) continue;
      if (peer.z !== cell.z) continue;
      if (Math.abs(peer.y - cell.y) >= 2) continue;
      if (peer.x === cell.x - 2) leftBlocked = true;
      if (peer.x === cell.x + 2) rightBlocked = true;
    }
    return !(leftBlocked && rightBlocked);
  }

  function makeBoard(level, worldId) {
    var world = worldById(worldId);
    var n = clampLevel(level);
    var count = tilesForLevel(n, world.id);
    var shape = shapeForLevel(n, world.id);
    return makeBoardFrom(world.offset + n, count, shape, world.tileSet, {
      motifs: motifCountForLevel(n),
      difficulty: difficulty(n)
    });
  }

  /* نجوم المرحلة: ٣ لو خلصتها بسرعة، ٢ لو في وقت متوسط، ١ لو أخدت وقتك.
     في المراحل العميقة الوقت المسموح بيضيق شوية. */
  function parMs(tiles, d) {
    var tight = 1 - 0.2 * Math.max(0, Math.min(1, Number(d) || 0));
    return {
      three: Math.round((3000 + tiles * 1400) * tight),
      two: Math.round((6000 + tiles * 2600) * tight)
    };
  }

  function starsFor(tiles, ms, d) {
    var par = parMs(tiles, d);
    if (typeof ms !== 'number' || !isFinite(ms) || ms <= 0) return 1;
    if (ms <= par.three) return 3;
    if (ms <= par.two) return 2;
    return 1;
  }

  /* تحدي الستين ثانية: لوح جديد كل مرة، والنتيجة عدد الأزواج اللي خلصتها. */
  function makeChallengeBoard(seed, tileSetId) {
    var s = Math.abs(Math.floor(seed || 0)) % 997;
    var shapes = ['rect', 'diamond', 'pyramid', 'temple', 'wave'];
    return makeBoardFrom(300000 + s, CHALLENGE_TILES, shapes[s % shapes.length], tileSetId || 'hiero');
  }

  /* تحدي اليوم: نفس اللوح طول اليوم، وبيتغيّر كل يوم. */
  function dayIndex(dateStr) {
    var parts = String(dateStr).split('-');
    return Math.floor(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])) / 86400000);
  }

  function makeDailyBoard(dateStr) {
    var idx = dayIndex(dateStr);
    var shape = DAILY_SHAPES[((idx % DAILY_SHAPES.length) + DAILY_SHAPES.length) % DAILY_SHAPES.length];
    return makeBoardFrom(700000 + idx, DAILY_TILES, shape, 'hiero');
  }

  function todayString(now) {
    var d = now || new Date();
    var month = String(d.getMonth() + 1);
    var day = String(d.getDate());
    if (month.length < 2) month = '0' + month;
    if (day.length < 2) day = '0' + day;
    return d.getFullYear() + '-' + month + '-' + day;
  }

  /* ---------- الإنجازات: قياس التقدم ---------- */

  /* progress هنا الشكل اللي بيتحفظ: { worlds: { id: { level, stars: {}, best: {} } }, ... } */
  function metrics(progress, extras) {
    var worlds = (progress && progress.worlds) || {};
    var stars = 0;
    var threeStars = 0;
    var levelsDone = 0;
    var desertLevels = 0;
    var nileLevels = 0;
    Object.keys(worlds).forEach(function (id) {
      var w = worlds[id] || {};
      var done = Math.max(0, (w.level || 1) - 1);
      if (w.finished) done = worldById(id).levels;
      levelsDone += done;
      if (id === 'desert') desertLevels = done;
      if (id === 'nile') nileLevels = done;
      var starsMap = w.stars || {};
      Object.keys(starsMap).forEach(function (key) {
        var n = Math.floor(starsMap[key]) || 0;
        stars += n;
        if (n === 3) threeStars += 1;
      });
    });
    var extra = extras || {};
    return {
      stars: stars,
      threeStars: threeStars,
      levelsDone: levelsDone,
      desertLevels: desertLevels,
      nileLevels: nileLevels,
      dailyStreak: Math.floor(extra.dailyStreak) || 0,
      challengeBest: Math.floor(extra.challengeBest) || 0
    };
  }

  function achievementStatus(progress, extras, unlocked) {
    var m = metrics(progress, extras);
    var have = unlocked || {};
    return ACHIEVEMENTS.map(function (item) {
      var value = m[item.metric] || 0;
      return {
        id: item.id,
        title: item.title,
        desc: item.desc,
        reward: item.reward,
        goal: item.goal,
        value: Math.min(value, item.goal),
        done: value >= item.goal,
        unlocked: Boolean(have[item.id])
      };
    });
  }

  /* الإنجازات اللي اتحققت ولسه ما اتسجلتش. */
  function freshAchievements(progress, extras, unlocked) {
    return achievementStatus(progress, extras, unlocked).filter(function (item) {
      return item.done && !item.unlocked;
    });
  }

  function unlockedThemes(progress, extras, unlocked) {
    var free = THEMES.filter(function (t) { return t.free; }).map(function (t) { return t.id; });
    var fromAch = [];
    ACHIEVEMENTS.forEach(function (a) {
      if (unlocked && unlocked[a.id] && a.reward.type === 'theme') fromAch.push(a.reward.id);
    });
    return free.concat(fromAch.filter(function (id) { return free.indexOf(id) === -1; }));
  }

  function unlockedTileSets(progress, extras, unlocked) {
    var base = ['hiero', 'mahjong'];
    var fromAch = [];
    ACHIEVEMENTS.forEach(function (a) {
      if (unlocked && unlocked[a.id] && a.reward.type === 'tileset') fromAch.push(a.reward.id);
    });
    return base.concat(fromAch.filter(function (id) { return base.indexOf(id) === -1; }));
  }

  return {
    WORLDS: WORLDS,
    makeClassicBoard: makeClassicBoard,
    PORTRAIT_LAYOUTS: PORTRAIT_LAYOUTS,
    dealSolvable: dealSolvable,
    freeInSet: freeInSet,
    portraitLayoutById: portraitLayoutById,
    portraitLayoutForLevel: portraitLayoutForLevel,
    makePortraitBoard: makePortraitBoard,
    sameFace: sameFace,
    PHARAOH_FACES: PHARAOH_FACES,
    MAHJONG_FACES: MAHJONG_FACES,
    facesFor: facesFor,
    tileFree: tileFree,
    LEVELS_PER_WORLD: LEVELS_PER_WORLD,
    MIN_TILES: MIN_TILES,
    MAX_TILES: MAX_TILES,
    DUO_LEVELS: DUO_LEVELS,
    BADGES: BADGES,
    difficulty: difficulty,
    clampLevel: clampLevel,
    THEMES: THEMES,
    TILE_SETS: TILE_SETS,
    TILE_SET_ORDER: TILE_SET_ORDER,
    ACHIEVEMENTS: ACHIEVEMENTS,
    GROWTH_LEVEL: GROWTH_LEVEL,
    DAILY_TILES: DAILY_TILES,
    CHALLENGE_SECONDS: CHALLENGE_SECONDS,
    CHALLENGE_TILES: CHALLENGE_TILES,
    DAILY_SHAPES: DAILY_SHAPES,
    worldById: worldById,
    themeById: themeById,
    tileSetById: tileSetById,
    tilesForLevel: tilesForLevel,
    shapeForLevel: shapeForLevel,
    shapeName: shapeName,
    motifCountForLevel: motifCountForLevel,
    makeBoard: makeBoard,
    makeBoardFrom: makeBoardFrom,
    makeDailyBoard: makeDailyBoard,
    makeChallengeBoard: makeChallengeBoard,
    parMs: parMs,
    starsFor: starsFor,
    dayIndex: dayIndex,
    todayString: todayString,
    metrics: metrics,
    achievementStatus: achievementStatus,
    freshAchievements: freshAchievements,
    unlockedThemes: unlockedThemes,
    unlockedTileSets: unlockedTileSets,
    rand: rand
  };
}));
