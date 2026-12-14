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

  var TILE_SET_ORDER = ['hiero', 'desert', 'nile'];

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
    var count = 4 + Math.floor(d * 5);
    if (count < 4) count = 4;
    if (count > 8) count = 8;
    return count;
  }

  /* في المراحل العميقة اللوح بيتفضّى من النص، فبتدور على الطوبات على الحواف. */
  function hollowForLevel(level) {
    var d = difficulty(level);
    if (d <= 0.55) return 0;
    return Math.min(0.6, (d - 0.55) * 1.35);
  }

  function shapeName(shape) {
    return SHAPE_NAMES[shape] || SHAPE_NAMES.rect;
  }

  function buildTiles(seed, tiles, tileSetId, motifCount) {
    var set = tileSetById(tileSetId);
    var pairCount = tiles / 2;
    var wanted = typeof motifCount === 'number' && motifCount > 0 ? motifCount : set.motifs.length;
    var pool = set.motifs.slice(0, Math.max(1, Math.min(set.motifs.length, Math.floor(wanted))));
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
    var tie = du * 0.012;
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
      if (v < 0.16 && du < 0.16) score -= 1.9;
      if (v > 0.90 && du > 0.34) score -= 0.9;
      return score;
    }
    if (shape === 'temple') {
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
    if (tiles <= 54) return shape === 'rect' ? 6 : 7;
    return 8;
  }

  function rectBoard(seed, tiles, cols, tileSetId, motifCount) {
    var rows = Math.ceil(tiles / cols);
    var cells = new Array(rows * cols).fill(null);
    var shuffled = seededShuffle(buildTiles(seed, tiles, tileSetId, motifCount), seed * 97.13);
    var placed = 0;
    for (var row = 0; row < rows; row += 1) {
      var width = Math.min(cols, tiles - placed);
      var offset = Math.floor((cols - width) / 2);
      for (var col = 0; col < width; col += 1) {
        cells[row * cols + offset + col] = shuffled[placed];
        placed += 1;
      }
    }
    return { seed: seed, level: seed, tiles: tiles, cols: cols, rows: rows, cells: cells, shape: 'rect', tileSet: tileSetId };
  }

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
    for (var rows = startRows; rows <= Math.min(12, startRows + 4); rows += 1) {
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
      var row2 = index % halves2.length;
      var width = countInStep(halves2[row2], cols);
      if (width > 2) {
        halves2[row2] = TEMPLE_STEPS.reduce(function (pick, half) {
          return countInStep(half, cols) === width - 2 ? half : pick;
        }, 0.125);
        if (countInStep(halves2[row2], cols) !== width - 2) halves2[row2] = 0;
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

  function makeBoardFrom(seed, tiles, shape, tileSetId, opts) {
    var options = opts || {};
    var motifs = typeof options.motifs === 'number' ? Math.floor(options.motifs) : 8;
    var hollow = Math.max(0, Math.min(0.6, Number(options.hollow) || 0));
    var cols = colsFor(tiles, shape);
    if (shape === 'rect') return finishBoard(rectBoard(seed, tiles, cols, tileSetId, motifs), options);
    var minRows = Math.ceil(tiles / cols);
    var rows = Math.min(12, minRows + 2);
    var chosen;
    if (shape === 'temple') {
      var plan = templeCells(tiles, cols);
      rows = plan.rows;
      chosen = plan.chosen.slice(0, tiles);
    } else {
      var list = [];
      for (var row = 0; row < rows; row += 1) {
        for (var col = 0; col < cols; col += 1) {
          var uu = cols === 1 ? 0.5 : col / (cols - 1);
          var vv = rows === 1 ? 0.5 : row / (rows - 1);
          var radius = Math.sqrt((uu - 0.5) * (uu - 0.5) + (vv - 0.5) * (vv - 0.5));
          list.push({
            row: row,
            col: col,
            score: cellScore(shape, row, col, rows, cols) - hollow * radius,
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
    if (chosen.length !== tiles) {
      /* لو الشكل ما قدرش يستوعب العدد المطلوب بالظبط، نرجع للمستطيل. */
      return finishBoard(rectBoard(seed, tiles, colsFor(tiles, 'rect'), tileSetId, motifs), options);
    }
    chosen.sort(function (a, b) { return a.row - b.row || a.col - b.col; });
    var cells = new Array(rows * cols).fill(null);
    var shuffled = seededShuffle(buildTiles(seed, tiles, tileSetId, motifs), seed * 97.13);
    for (var i = 0; i < chosen.length; i += 1) {
      cells[chosen[i].row * cols + chosen[i].col] = shuffled[i];
    }
    return finishBoard({ seed: seed, level: seed, tiles: tiles, cols: cols, rows: rows, cells: cells, shape: shape, tileSet: tileSetId }, options);
  }

  /* بيحط على اللوح بيانات الصعوبة اللي الشاشة بتستخدمها في النجوم. */
  function finishBoard(board, options) {
    board.difficulty = typeof options.difficulty === 'number' ? options.difficulty : 0;
    board.motifs = typeof options.motifs === 'number' ? Math.floor(options.motifs) : 8;
    return board;
  }

  function makeBoard(level, worldId) {
    var world = worldById(worldId);
    var n = clampLevel(level);
    var count = tilesForLevel(n, world.id);
    var shape = shapeForLevel(n, world.id);
    return makeBoardFrom(world.offset + n, count, shape, world.tileSet, {
      motifs: motifCountForLevel(n),
      hollow: hollowForLevel(n),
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
    var base = ['hiero'];
    var fromAch = [];
    ACHIEVEMENTS.forEach(function (a) {
      if (unlocked && unlocked[a.id] && a.reward.type === 'tileset') fromAch.push(a.reward.id);
    });
    return base.concat(fromAch.filter(function (id) { return base.indexOf(id) === -1; }));
  }

  return {
    WORLDS: WORLDS,
    LEVELS_PER_WORLD: LEVELS_PER_WORLD,
    MIN_TILES: MIN_TILES,
    MAX_TILES: MAX_TILES,
    DUO_LEVELS: DUO_LEVELS,
    BADGES: BADGES,
    difficulty: difficulty,
    clampLevel: clampLevel,
    hollowForLevel: hollowForLevel,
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
