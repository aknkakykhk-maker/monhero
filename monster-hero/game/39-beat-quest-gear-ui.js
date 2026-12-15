const BQG_INK = '#2b1a10';
const BQG_MATS = Object.freeze({
  wood: {
    a: '#cf9152',
    b: '#8f5d2c',
    m: '#ecd9a8'
  },
  iron: {
    a: '#cdd6e6',
    b: '#8794ae',
    m: '#f2c44c'
  },
  gold: {
    a: '#f7cb48',
    b: '#d6951a',
    m: '#fff3b8'
  },
  silver: {
    a: '#e8edf6',
    b: '#a7b3ca',
    m: '#ffffff'
  },
  leaf: {
    a: '#72c76e',
    b: '#3f9150',
    m: '#fff2c9'
  },
  red: {
    a: '#ea5a51',
    b: '#b3332f',
    m: '#f7cb48'
  },
  dark: {
    a: '#51456e',
    b: '#2e2644',
    m: '#f2c44c'
  },
  sky: {
    a: '#93d6ff',
    b: '#4d9fe2',
    m: '#ffffff'
  },
  bone: {
    a: '#f5f0e5',
    b: '#cdc4b1',
    m: '#f2c44c'
  },
  stone: {
    a: '#adb2bf',
    b: '#787e90',
    m: '#ecd9a8'
  },
  leather: {
    a: '#bd7c42',
    b: '#885326',
    m: '#f2c44c'
  },
  pink: {
    a: '#ffb5c9',
    b: '#ee7c9e',
    m: '#fff3b8'
  },
  orange: {
    a: '#ffa24a',
    b: '#de711b',
    m: '#fff3b8'
  },
  violet: {
    a: '#b993ff',
    b: '#7c54d6',
    m: '#f2c44c'
  }
});
const BQG_ACCENTS = Object.freeze({
  green: '#58b45a',
  red: '#e5483f',
  blue: '#3f78e0',
  gold: '#f2c44c',
  violet: '#a66bff',
  sky: '#59b9ff',
  white: '#ffffff',
  pink: '#ff8fb0',
  dark: '#2b1a10'
});
const bqP = (d, f, o) => ({
  t: 'p',
  d,
  f,
  ...(o || {})
});
const bqC = (cx, cy, r, f, o) => ({
  t: 'c',
  cx,
  cy,
  r,
  f,
  ...(o || {})
});
const bqR = (x, y, w, h, rx, f, o) => ({
  t: 'r',
  x,
  y,
  w,
  h,
  rx,
  f,
  ...(o || {})
});
const bqL = (d, f, w, o) => ({
  t: 'l',
  d,
  f,
  w,
  ...(o || {})
});
const bqH = (d, o) => ({
  t: 'h',
  d,
  ...(o || {})
});
const bqRing = (cx, cy, r1, r2) => `M${cx} ${cy - r1}a${r1} ${r1} 0 1 0 .01 0ZM${cx} ${cy - r2}a${r2} ${r2} 0 1 0 .01 0Z`;
const bqStar = (cx, cy, r1, r2, n = 5) => {
  let d = '';
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? r2 : r1,
      a = Math.PI * i / n - Math.PI / 2;
    d += `${i ? 'L' : 'M'}${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
  }
  return `${d}Z`;
};
const BQG_ROT = 'rotate(40 32 32)';
const BQG_FORMS = Object.freeze({
  sword: {
    rot: 1,
    s: [bqP('M32 2L39 11V41H25V11Z', 'a'), bqH('M29.5 13V38'), bqR(17, 40, 30, 6, 3, 'c'), bqR(28.5, 46, 7, 10, 2, 'b'), bqC(32, 59, 4, 'm')]
  },
  dagger: {
    rot: 1,
    s: [bqP('M32 8C41 17 41 30 37 41H27C27 29 27 17 32 8Z', 'a'), bqH('M31 16C30 24 30 32 30.5 38'), bqR(21, 40, 22, 5, 2.5, 'm'), bqR(28.5, 45, 7, 11, 2, 'b'), bqC(32, 58, 3.5, 'c')]
  },
  axe: {
    rot: 1,
    s: [bqR(29.5, 8, 5, 52, 2.5, 'b'), bqP('M34 9C49 6 58 18 55 33C47 28 41 28 34 31Z', 'a'), bqH('M38 13C46 12 51 18 51 26'), bqR(27.5, 13, 9, 5, 2, 'c'), bqR(27.5, 23, 9, 5, 2, 'c')]
  },
  mallet: {
    rot: 1,
    s: [bqR(29.5, 22, 5, 40, 2.5, 'b'), bqR(11, 5, 42, 21, 7, 'a'), bqR(17, 5, 6, 21, 0, 'c'), bqR(41, 5, 6, 21, 0, 'c'), bqH('M26 10H38')]
  },
  fork: {
    rot: 1,
    s: [bqR(30, 24, 4, 38, 2, 'b'), bqP('M21 3V16C21 26 43 26 43 16V3H37V15C37 20 27 20 27 15V3Z', 'a'), bqH('M24 5V15'), bqR(26.5, 24, 11, 5, 2, 'c')]
  },
  rod: {
    rot: 1,
    s: [bqR(29.5, 12, 5, 40, 2.5, 'a'), bqH('M31 18V46'), bqC(32, 9, 7.5, 'm'), bqL('M27 10H37', 'k', 1.5, {
      bare: 1
    }), bqC(32, 55, 7.5, 'm'), bqL('M27 56H37', 'k', 1.5, {
      bare: 1
    })]
  },
  sticks: {
    s: [bqR(29, 8, 6, 46, 3, 'a', {
      tr: 'rotate(28 32 32)'
    }), bqR(29, 8, 6, 46, 3, 'a', {
      tr: 'rotate(-28 32 32)'
    }), bqC(42.3, 12.6, 6, 'c'), bqC(21.7, 12.6, 6, 'c'), bqH('M40.5 10.5a3 3 0 0 1 3 0')]
  },
  bow: {
    s: [bqL('M22 6Q56 32 22 58', 'a', 6), bqL('M22 6V58', 'm', 1.5, {
      bare: 1
    }), bqL('M8 32H44', 'b', 3), bqP('M42 25L57 32L42 39Z', 'c'), bqL('M37 26.5Q39.5 32 37 37.5', 'c', 7)]
  },
  gauntlet: {
    s: [bqR(19, 45, 28, 14, 4, 'b'), bqP('M18 22C18 12 26 7 35 7C45 7 51 14 51 24V38H18Z', 'a'), bqP('M18 26C11 26 9 33 13 38H18Z', 'a'), bqC(25, 18, 3.2, 'm'), bqC(33.5, 15, 3.2, 'm'), bqC(42, 17.5, 3.2, 'm'), bqR(15, 36, 38, 10, 3, 'c'), bqH('M24 28H44')]
  },
  pouch: {
    s: [bqL('M32 15C22 0 42 0 32 15', 'c', 2.5), bqP('M20 16H44L48 56Q32 61 16 56Z', 'a'), bqR(18.5, 14, 27, 7, 3, 'b'), bqR(26, 27, 12, 21, 2.5, 'm'), bqC(32, 17.5, 3, 'c'), bqH('M21 26L19.5 50')]
  },
  kite: {
    s: [bqP('M32 4L55 12V30C55 45 44 55 32 60C20 55 9 45 9 30V12Z', 'a'), bqP('M32 13L47 18V30C47 40 40 47 32 51C24 47 17 40 17 30V18Z', 'b'), bqC(32, 30, 6.5, 'c'), bqH('M14 16L30 10')]
  },
  round: {
    s: [bqC(32, 32, 27, 'a'), bqC(32, 32, 19, 'b'), bqC(32, 32, 7, 'c'), bqC(32, 9.5, 2.2, 'm'), bqC(32, 54.5, 2.2, 'm'), bqC(9.5, 32, 2.2, 'm'), bqC(54.5, 32, 2.2, 'm'), bqH('M13 22A22 22 0 0 1 24 12')]
  },
  flower: {
    s: [bqL('M32 36V60', 'g', 4), bqP('M32 52C24 52 18 46 18 42C26 42 32 46 32 52Z', 'g'), bqP('M32 54C40 54 46 48 46 44C38 44 32 48 32 54Z', 'g'), ...[0, 1, 2, 3, 4].map(i => bqC(32 + 11.5 * Math.sin(i * 2 * Math.PI / 5), 24 - 11.5 * Math.cos(i * 2 * Math.PI / 5), 9, 'a')), bqC(32, 24, 7, 'c')]
  },
  bell: {
    s: [bqL('M32 3V14', 'c', 3), bqR(27.5, 12, 9, 7, 2.5, 'm'), bqC(32, 37, 21, 'a'), bqL('M17 41H47', 'k', 3, {
      bare: 1
    }), bqC(32, 48, 3.2, 'k', {
      flat: 1
    }), bqH('M17 29A16 16 0 0 1 28 19')]
  },
  pendant: {
    s: [bqL('M12 5Q32 32 52 5', 'm', 2.5), bqC(32, 39, 19, 'a'), bqL('M32 39m-9 0a9 9 0 1 1 9 9a5.5 5.5 0 1 1 -5.5 -5.5', 'c', 3, {
      bare: 1
    }), bqH('M19 31A15 15 0 0 1 27 24')]
  },
  moon: {
    s: [bqP('M41 5A27 27 0 1 0 56 45A21 21 0 1 1 41 5Z', 'a'), bqC(43, 29, 6.5, 'c'), bqH('M14 24A20 20 0 0 1 24 12'), bqP(bqStar(52, 14, 5, 2, 4), 'm')]
  },
  acorn: {
    s: [bqL('M32 6L20 26M32 6L44 26M32 6V40', 'c', 2.5), ...[[20, 30], [44, 30], [32, 44]].flatMap(([x, y]) => [bqP(`M${x - 8} ${y}C${x - 8} ${y + 15} ${x + 8} ${y + 15} ${x + 8} ${y}Z`, 'a'), bqP(`M${x - 10} ${y + 1}A10 8 0 0 1 ${x + 10} ${y + 1}Z`, 'b')])]
  },
  feathers: {
    s: [bqP('M32 4C43 15 43 38 32 52C21 38 21 15 32 4Z', 'a', {
      tr: 'rotate(-22 32 52)'
    }), bqP('M32 4C43 15 43 38 32 52C21 38 21 15 32 4Z', 'a', {
      tr: 'rotate(22 32 52)'
    }), bqL('M32 52L20 12', 'b', 1.5, {
      bare: 1
    }), bqL('M32 52L44 12', 'b', 1.5, {
      bare: 1
    }), bqC(32, 53, 6, 'c')]
  },
  vest: {
    s: [bqP('M18 7H26Q32 16 38 7H46L55 20L48 27V57H16V27L9 20Z', 'a'), bqR(16, 44, 32, 6, 0, 'b'), bqR(27.5, 42.5, 9, 9, 2, 'm'), bqH('M21 28V40')]
  },
  ring: {
    s: [bqP(bqRing(32, 41, 18, 11), 'm', {
      even: 1
    }), bqR(22, 4, 20, 20, 5, 'c'), bqC(28, 10, 1.8, 'w', {
      flat: 1
    }), bqC(36, 18, 1.8, 'w', {
      flat: 1
    }), bqC(32, 14, 1.8, 'w', {
      flat: 1
    })]
  },
  horn: {
    s: [bqP('M7 45C7 26 26 11 57 7C53 28 40 49 20 55Z', 'a'), bqP('M7 45C11 40 20 44 20 55C13 55 7 51 7 45Z', 'b'), bqL('M35 15C41 22 45 30 45 39', 'm', 4), bqH('M14 36C20 26 30 19 40 15')]
  },
  mask: {
    s: [bqP('M14 17L5 2L25 10Z', 'c'), bqP('M50 17L59 2L39 10Z', 'c'), bqP('M9 14H55V32C55 49 43 58 32 61C21 58 9 49 9 32Z', 'a'), bqP('M15 28Q22 23 28 30Q22 34 15 28Z', 'k', {
      flat: 1
    }), bqP('M49 28Q42 23 36 30Q42 34 49 28Z', 'k', {
      flat: 1
    }), bqL('M32 38V49', 'c', 3, {
      bare: 1
    }), bqL('M19 42L24 46M45 42L40 46', 'c', 2.5, {
      bare: 1
    })]
  },
  ribbon: {
    s: [bqP('M28 30L17 59L32 49Z', 'b'), bqP('M36 30L47 59L32 49Z', 'b'), bqP('M32 26L5 9V43Z', 'a'), bqP('M32 26L59 9V43Z', 'a'), bqR(25, 19, 14, 14, 4.5, 'c'), bqH('M9 16V34'), bqH('M55 16V34')]
  },
  earring: {
    s: [...[19, 45].flatMap(x => [bqP(bqRing(x, 13, 10.5, 5), 'm', {
      even: 1
    }), bqP(`M${x} 24C${x + 10} 37 ${x + 8} 53 ${x} 53C${x - 8} 53 ${x - 10} 37 ${x} 24Z`, 'a'), bqH(`M${x - 3} 34C${x - 4.5} 40 ${x - 4} 45 ${x - 2} 48`)])]
  },
  crown: {
    s: [bqP('M7 52V20L20 34L30 9L40 30L45 25L52 38L43 44L48 52Z', 'a'), bqR(7, 45, 38, 8, 2, 'b'), bqC(22, 49, 3.5, 'c'), bqC(30, 12, 3, 'c'), bqH('M11 28V42')]
  },
  wreath: {
    s: [bqP(bqRing(32, 34, 24, 15), 'g', {
      even: 1
    }), ...[0, 1, 2, 3, 4, 5].flatMap(i => {
      const x = 32 + 19.5 * Math.sin(i * Math.PI / 3),
        y = 34 - 19.5 * Math.cos(i * Math.PI / 3);
      return [bqC(x, y, 7, i % 2 ? 'c' : 'a'), bqC(x, y, 2.5, 'm', {
        flat: 1
      })];
    })]
  },
  scarf: {
    s: [bqP('M36 22C50 30 52 44 59 52L46 58C42 46 36 38 29 28Z', 'b'), bqP('M8 14C22 7 42 7 56 14L51 30C40 23 24 23 13 30Z', 'a'), bqL('M17 18C27 14 37 14 47 18', 'c', 2.5, {
      bare: 1
    }), bqL('M44 40L52 37', 'c', 2.5, {
      bare: 1
    })]
  },
  bangle: {
    s: [bqP(bqRing(32, 32, 26, 16), 'a', {
      even: 1
    }), bqL('M13 22A22 22 0 0 1 24 12', 'w', 2.5, {
      bare: 1,
      op: 0.5
    }), bqC(32, 11, 3.5, 'c'), bqC(11, 32, 3.5, 'c'), bqC(53, 32, 3.5, 'c'), bqC(32, 53, 3.5, 'c')]
  },
  brooch: {
    s: [bqP(bqStar(32, 33, 28, 12), 'a'), bqC(32, 34, 8, 'c'), bqH('M29 31a4 4 0 0 1 4 -2')]
  },
  twinbell: {
    s: [...[[19, -12], [45, 12]].flatMap(([x, r]) => [bqR(x - 3, 4, 6, 26, 3, 'b', {
      tr: `rotate(${r} ${x} 36)`
    }), bqP(`M${x - 11} 42C${x - 11} 24 ${x + 11} 24 ${x + 11} 42L${x + 14} 49H${x - 14}Z`, 'a', {
      tr: `rotate(${r} ${x} 36)`
    }), bqC(x, 52, 3.5, 'c', {
      tr: `rotate(${r} ${x} 36)`
    })])]
  },
  notestaff: {
    rot: 1,
    s: [bqR(30, 20, 4, 42, 2, 'b'), bqP(bqRing(32, 13, 12, 6), 'a', {
      even: 1
    }), bqC(32, 13, 3.6, 'c'), bqR(27, 26, 10, 5, 2, 'm')]
  },
  wing: {
    s: [bqP('M55 5C30 5 9 22 7 47L16 57C22 50 30 51 34 45C41 43 45 37 46 31C53 25 57 16 55 5Z', 'a'), bqL('M16 56C24 40 36 24 51 9', 'b', 2.5, {
      bare: 1
    }), bqL('M34 45C36 38 40 31 46 31M24 50C27 44 31 41 34 45', 'b', 1.5, {
      bare: 1
    }), bqH('M14 40C18 26 30 14 46 9')]
  },
  baton: {
    rot: 1,
    s: [bqR(29.5, 8, 5, 38, 2.5, 'a'), bqP('M32 40C41 43 43 57 32 62C21 57 23 43 32 40Z', 'b'), bqH('M28.5 47C27.5 51 28.5 55 30.5 57'), bqP(bqStar(32, 8, 9, 3.8), 'c')]
  },
  glass: {
    s: [bqP('M16 12H48C48 24 36 28 36 32C36 36 48 40 48 52H16C16 40 28 36 28 32C28 28 16 24 16 12Z', 'w'), bqP('M20 13H44C44 20 38 24 34 27H30C26 24 20 20 20 13Z', 'c', {
      flat: 1
    }), bqC(32, 37, 1.6, 'c', {
      flat: 1
    }), bqC(32, 43, 1.6, 'c', {
      flat: 1
    }), bqR(11, 5, 42, 8, 3, 'a'), bqR(11, 51, 42, 8, 3, 'a')]
  },
  metronome: {
    s: [bqP('M24 5H40L51 55H13Z', 'a'), bqP('M27 12H37L44 47H20Z', 'm'), bqL('M32 47L41 14', 'k', 2.5, {
      bare: 1
    }), bqR(35, 22, 8, 6, 2, 'c', {
      tr: 'rotate(15 39 25)'
    }), bqR(10, 52, 44, 8, 3, 'b')]
  },
  bookmark: {
    s: [bqL('M32 44V60', 'c', 3.5), bqP('M19 4H45V52L32 43L19 52Z', 'a'), bqL('M24 14H40M24 20H40M24 26H40', 'b', 1.5, {
      bare: 1
    }), bqC(29, 35, 3.2, 'k', {
      flat: 1
    }), bqL('M32 35V26', 'k', 2, {
      bare: 1
    })]
  },
  leafflute: {
    s: [bqP('M7 41C13 18 40 7 59 9C55 31 36 51 14 51Z', 'a'), bqL('M12 47C26 32 40 20 56 12', 'b', 2.5, {
      bare: 1
    }), bqC(12, 45, 6.5, 'b'), bqH('M16 32C22 22 32 16 44 13')]
  },
  drum: {
    s: [bqP('M11 22V44A21 9 0 0 0 53 44V22Z', 'a'), bqL('M11 30L20 46L29 32L38 48L46 32L53 44', 'c', 2.5, {
      bare: 1
    }), bqP('M11 22A21 9 0 0 0 53 22A21 9 0 0 0 11 22Z', 'm'), bqH('M20 21A14 5 0 0 1 34 17')]
  },
  castanet: {
    s: [bqP('M9 37C9 57 55 57 55 37Z', 'b', {
      tr: 'rotate(8 32 37)'
    }), bqP('M9 31C9 9 55 9 55 31Z', 'a', {
      tr: 'rotate(-10 32 31)'
    }), bqC(32, 16, 4, 'c', {
      tr: 'rotate(-10 32 31)'
    }), bqH('M16 24C20 16 28 13 36 13', {
      tr: 'rotate(-10 32 31)'
    })]
  }
});
const BEAT_QUEST_GEAR_LOOKS = Object.freeze({
  plain_sword: ['sword', 'wood', 'green'],
  combo_gauntlet: ['gauntlet', 'leather', 'red'],
  drum_stick: ['sticks', 'wood', 'red'],
  string_bow: ['bow', 'wood', 'violet'],
  village_mallet: ['mallet', 'wood', 'white'],
  stone_axe: ['axe', 'stone', 'green'],
  iron_sword: ['sword', 'iron', 'blue'],
  hunter_dagger: ['dagger', 'iron', 'red'],
  fork_spear: ['fork', 'silver', 'sky'],
  bell_rod: ['rod', 'red', 'gold'],
  plain_charm: ['pouch', 'leaf', 'white'],
  heavy_shield: ['kite', 'iron', 'gold'],
  heal_flower: ['flower', 'bone', 'gold'],
  bell_charm: ['bell', 'gold', 'red'],
  stone_pendant: ['pendant', 'stone', 'sky'],
  moon_charm: ['moon', 'silver', 'blue'],
  wood_shield: ['round', 'wood', 'green'],
  acorn_charm: ['acorn', 'wood', 'red'],
  feather_charm: ['feathers', 'bone', 'sky'],
  leather_vest: ['vest', 'leather', 'gold'],
  gamble_ring: ['ring', 'gold', 'red'],
  mu_horn: ['horn', 'dark', 'violet'],
  cursed_mask: ['mask', 'bone', 'violet'],
  ribbon: ['ribbon', 'red', 'gold'],
  earring: ['earring', 'sky', 'gold'],
  crown_shard: ['crown', 'gold', 'red'],
  flower_crown: ['wreath', 'pink', 'white'],
  traveler_scarf: ['scarf', 'orange', 'white'],
  wood_bangle: ['bangle', 'wood', 'green'],
  star_brooch: ['brooch', 'gold', 'blue'],
  twin_bell: ['twinbell', 'gold', 'red'],
  hold_staff: ['notestaff', 'wood', 'blue'],
  flick_wing: ['wing', 'sky', 'white'],
  conductor_baton: ['baton', 'silver', 'gold'],
  reverse_glass: ['glass', 'gold', 'violet'],
  metronome: ['metronome', 'wood', 'red'],
  score_mark: ['bookmark', 'bone', 'red'],
  grass_flute: ['leafflute', 'leaf', 'gold'],
  small_drum: ['drum', 'red', 'gold'],
  castanet: ['castanet', 'red', 'blue']
});
const bqgShape = (sh, i, pal) => {
  const fill = sh.f === 'k' ? BQG_INK : sh.f === 'w' ? '#f7f4ec' : sh.f === 'g' ? '#58b45a' : pal[sh.f] || pal.a;
  const line = sh.flat ? {} : {
    stroke: BQG_INK,
    strokeWidth: 2.6,
    strokeLinejoin: 'round'
  };
  const tr = sh.tr ? {
    transform: sh.tr
  } : {};
  if (sh.t === 'p') return React.createElement("path", _extends({
    key: i,
    d: sh.d,
    fill: fill
  }, sh.even ? {
    fillRule: 'evenodd'
  } : {}, line, tr));
  if (sh.t === 'c') return React.createElement("circle", _extends({
    key: i,
    cx: sh.cx,
    cy: sh.cy,
    r: sh.r,
    fill: fill
  }, line, tr));
  if (sh.t === 'r') return React.createElement("rect", _extends({
    key: i,
    x: sh.x,
    y: sh.y,
    width: sh.w,
    height: sh.h,
    rx: sh.rx,
    fill: fill
  }, line, tr));
  if (sh.t === 'h') return React.createElement("path", _extends({
    key: i,
    d: sh.d,
    fill: "none",
    stroke: "#fff",
    strokeOpacity: ".55",
    strokeWidth: "2.4",
    strokeLinecap: "round"
  }, tr));
  return React.createElement("g", _extends({
    key: i
  }, tr, {
    fill: "none",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  }), sh.bare ? null : React.createElement("path", {
    d: sh.d,
    stroke: BQG_INK,
    strokeWidth: sh.w + 4
  }), React.createElement("path", _extends({
    d: sh.d,
    stroke: fill,
    strokeWidth: sh.w
  }, sh.op ? {
    strokeOpacity: sh.op
  } : {})));
};
const BeatQuestGearIcon = ({
  baseId,
  look: lookIn = null,
  className = '',
  style
}) => {
  const look = lookIn || BEAT_QUEST_GEAR_LOOKS[baseId] || ['pouch', 'stone', 'white'];
  const form = BQG_FORMS[look[0]] || BQG_FORMS.pouch;
  const pal = {
    ...(BQG_MATS[look[1]] || BQG_MATS.stone),
    c: BQG_ACCENTS[look[2]] || BQG_ACCENTS.gold
  };
  return React.createElement("svg", {
    className: className,
    style: style,
    viewBox: "-2 -2 68 68",
    "aria-hidden": "true",
    focusable: "false"
  }, React.createElement("g", {
    transform: form.rot ? BQG_ROT : undefined
  }, form.s.map((sh, i) => bqgShape(sh, i, pal))));
};
const BQG_WEAPON_FORM_LOOK = Object.freeze({
  sword: 'sword',
  dagger: 'dagger',
  stick: 'sticks',
  bell: 'bell',
  staff: 'rod',
  bow: 'bow',
  gauntlet: 'gauntlet',
  spear: 'fork',
  flute: 'leafflute',
  axe: 'axe',
  fan: 'wing',
  whip: 'ribbon',
  baton: 'baton',
  claw: 'gauntlet',
  hammer: 'mallet',
  katana: 'sword',
  chakram: 'bangle',
  greatsword: 'sword',
  tome: 'bookmark',
  scythe: 'axe'
});
const BQG_WEAPON_RARITY_LOOK = Object.freeze({
  N: ['wood', 'green'],
  U: ['iron', 'blue'],
  R: ['silver', 'violet'],
  L: ['gold', 'red']
});
const bqgWeaponLook = w => [BQG_WEAPON_FORM_LOOK[w.form] || 'sword', ...(BQG_WEAPON_RARITY_LOOK[w.rarity] || BQG_WEAPON_RARITY_LOOK.N)];
const BQG_WEAPON_ART = Object.freeze({
  sword: Object.freeze({
    N: 'images/beat-quest-weapons/sword-N.webp',
    U: 'images/beat-quest-weapons/sword-U.webp',
    R: 'images/beat-quest-weapons/sword-R.webp',
    L: 'images/beat-quest-weapons/sword-L.webp'
  }),
  dagger: Object.freeze({
    N: 'images/beat-quest-weapons/dagger-N.webp',
    U: 'images/beat-quest-weapons/dagger-U.webp',
    R: 'images/beat-quest-weapons/dagger-R.webp',
    L: 'images/beat-quest-weapons/dagger-L.webp'
  }),
  stick: Object.freeze({
    N: 'images/beat-quest-weapons/stick-N.webp',
    U: 'images/beat-quest-weapons/stick-U.webp',
    R: 'images/beat-quest-weapons/stick-R.webp',
    L: 'images/beat-quest-weapons/stick-L.webp'
  }),
  bell: Object.freeze({
    N: 'images/beat-quest-weapons/bell-N.webp',
    U: 'images/beat-quest-weapons/bell-U.webp',
    R: 'images/beat-quest-weapons/bell-R.webp',
    L: 'images/beat-quest-weapons/bell-L.webp'
  }),
  staff: Object.freeze({
    N: 'images/beat-quest-weapons/staff-N.webp',
    U: 'images/beat-quest-weapons/staff-U.webp',
    R: 'images/beat-quest-weapons/staff-R.webp',
    L: 'images/beat-quest-weapons/staff-L.webp'
  }),
  bow: Object.freeze({
    N: 'images/beat-quest-weapons/bow-N.webp',
    U: 'images/beat-quest-weapons/bow-U.webp',
    R: 'images/beat-quest-weapons/bow-R.webp',
    L: 'images/beat-quest-weapons/bow-L.webp'
  }),
  gauntlet: Object.freeze({
    N: 'images/beat-quest-weapons/gauntlet-N.webp',
    U: 'images/beat-quest-weapons/gauntlet-U.webp',
    R: 'images/beat-quest-weapons/gauntlet-R.webp',
    L: 'images/beat-quest-weapons/gauntlet-L.webp'
  }),
  spear: Object.freeze({
    N: 'images/beat-quest-weapons/spear-N.webp',
    U: 'images/beat-quest-weapons/spear-U.webp',
    R: 'images/beat-quest-weapons/spear-R.webp',
    L: 'images/beat-quest-weapons/spear-L.webp'
  }),
  flute: Object.freeze({
    N: 'images/beat-quest-weapons/flute-N.webp',
    U: 'images/beat-quest-weapons/flute-U.webp',
    R: 'images/beat-quest-weapons/flute-R.webp',
    L: 'images/beat-quest-weapons/flute-L.webp'
  }),
  axe: Object.freeze({
    N: 'images/beat-quest-weapons/axe-N.webp',
    U: 'images/beat-quest-weapons/axe-U.webp',
    R: 'images/beat-quest-weapons/axe-R.webp',
    L: 'images/beat-quest-weapons/axe-L.webp'
  }),
  fan: Object.freeze({
    N: 'images/beat-quest-weapons/fan-N.webp',
    U: 'images/beat-quest-weapons/fan-U.webp',
    R: 'images/beat-quest-weapons/fan-R.webp',
    L: 'images/beat-quest-weapons/fan-L.webp'
  }),
  whip: Object.freeze({
    N: 'images/beat-quest-weapons/whip-N.webp',
    U: 'images/beat-quest-weapons/whip-U.webp',
    R: 'images/beat-quest-weapons/whip-R.webp',
    L: 'images/beat-quest-weapons/whip-L.webp'
  }),
  baton: Object.freeze({
    N: 'images/beat-quest-weapons/baton-N.webp',
    U: 'images/beat-quest-weapons/baton-U.webp',
    R: 'images/beat-quest-weapons/baton-R.webp',
    L: 'images/beat-quest-weapons/baton-L.webp'
  }),
  claw: Object.freeze({
    N: 'images/beat-quest-weapons/claw-N.webp',
    U: 'images/beat-quest-weapons/claw-U.webp',
    R: 'images/beat-quest-weapons/claw-R.webp',
    L: 'images/beat-quest-weapons/claw-L.webp'
  }),
  hammer: Object.freeze({
    N: 'images/beat-quest-weapons/hammer-N.webp',
    U: 'images/beat-quest-weapons/hammer-U.webp',
    R: 'images/beat-quest-weapons/hammer-R.webp',
    L: 'images/beat-quest-weapons/hammer-L.webp'
  }),
  katana: Object.freeze({
    N: 'images/beat-quest-weapons/katana-N.webp',
    U: 'images/beat-quest-weapons/katana-U.webp',
    R: 'images/beat-quest-weapons/katana-R.webp',
    L: 'images/beat-quest-weapons/katana-L.webp'
  }),
  chakram: Object.freeze({
    N: 'images/beat-quest-weapons/chakram-N.webp',
    U: 'images/beat-quest-weapons/chakram-U.webp',
    R: 'images/beat-quest-weapons/chakram-R.webp',
    L: 'images/beat-quest-weapons/chakram-L.webp'
  }),
  greatsword: Object.freeze({
    N: 'images/beat-quest-weapons/greatsword-N.webp',
    U: 'images/beat-quest-weapons/greatsword-U.webp',
    R: 'images/beat-quest-weapons/greatsword-R.webp',
    L: 'images/beat-quest-weapons/greatsword-L.webp'
  }),
  tome: Object.freeze({
    N: 'images/beat-quest-weapons/tome-N.webp',
    U: 'images/beat-quest-weapons/tome-U.webp',
    R: 'images/beat-quest-weapons/tome-R.webp',
    L: 'images/beat-quest-weapons/tome-L.webp'
  }),
  scythe: Object.freeze({
    N: 'images/beat-quest-weapons/scythe-N.webp',
    U: 'images/beat-quest-weapons/scythe-U.webp',
    R: 'images/beat-quest-weapons/scythe-R.webp',
    L: 'images/beat-quest-weapons/scythe-L.webp'
  })
});
const bqgWeaponArt = w => {
  const a = w && BQG_WEAPON_ART[w.form];
  return a ? a[w.rarity] || a.N : '';
};
const BeatQuestWeaponArt = ({
  w
}) => {
  const src = bqgWeaponArt(w);
  const [bad, setBad] = React.useState(false);
  React.useEffect(() => {
    setBad(false);
  }, [src]);
  if (!src || bad) return React.createElement(BeatQuestGearIcon, {
    look: bqgWeaponLook(w)
  });
  return React.createElement("img", {
    className: "wart",
    src: src,
    alt: "",
    draggable: false,
    decoding: "async",
    onError: () => setBad(true)
  });
};
const BQG_W_RANK = Object.freeze({
  L: 4,
  R: 3,
  U: 2,
  N: 1
});
const bqgWeaponsSorted = ws => ws.slice().sort((a, b) => (BQG_W_RANK[b.rarity] || 0) - (BQG_W_RANK[a.rarity] || 0) || (b.star || 0) - (a.star || 0) || (b.plus || 0) - (a.plus || 0) || String(a.sp).localeCompare(String(b.sp)));
const BeatQuestWeaponTile = ({
  w,
  on = false,
  who = false,
  dim = false,
  onClick,
  ...rest
}) => React.createElement("button", _extends({
  type: "button"
}, rest, {
  className: `mhqg-tile r${w.rarity}${dim ? ' dim' : ''}`,
  "aria-pressed": on,
  "aria-label": beatQuestWeaponName(w),
  onClick: onClick
}), React.createElement(BeatQuestWeaponArt, {
  w: w
}), who ? React.createElement("img", {
  className: "own sp",
  src: beatQuestFaceSrc(w.sp),
  alt: "",
  draggable: false
}) : null, w.plus ? React.createElement("i", {
  className: "pl num"
}, "+", w.plus) : null, w.star > 1 ? React.createElement("i", {
  className: "st num"
}, "★", w.star) : null, w.lock ? BQG_LOCK : null);
const BEAT_QUEST_GEAR_CSS = `
.mhqg{--rc:#e2e8f0;--g:16px;position:relative;display:flex;flex-direction:column;height:100%;min-height:0;color:#eef2ff;background:#0b1024;font-weight:700}
.mhqg .num{font-variant-numeric:tabular-nums}
.mhqg-hd{padding:8px var(--g) 0;flex:none}
.mhqg .rN{--rc:#e2e8f0}.mhqg .rU{--rc:#60a5fa}.mhqg .rR{--rc:#c084fc}.mhqg .rL{--rc:#fb923c}
.mhqg-who{display:flex;gap:6px;padding:0 var(--g) 6px;flex:none}
.mhqg-who button{flex:1;min-width:0;min-height:52px;display:flex;align-items:center;gap:6px;padding:0 8px;border:1px solid #343e66;border-radius:12px;background:#161d38;color:inherit;font-size:13px;font-weight:900;text-align:left;overflow:hidden}
.mhqg-who button[aria-pressed="true"]{border:2px solid #fde047;background:#060914;box-shadow:inset 0 2px 0 #000}
.mhqg-who img{width:36px;height:36px;border-radius:999px;background:#1b2340;object-fit:cover;flex:none}
.mhqg-who span{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.25}
.mhqg-who small{display:block;font-size:10px;font-weight:700;color:#9aa6c8}
.mhqg-hero{flex:1 1 0;min-height:100px;position:relative;margin:0 var(--g);border:1px solid #343e66;border-radius:16px;overflow:hidden;background:#0a0f20}
.mhqg-hero.short{min-height:0}
.mhqg-hero .bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:brightness(.45) saturate(.8)}
.mhqg-hero .mon{position:absolute;left:0;bottom:0;width:100%;height:92%;display:flex;align-items:flex-end;justify-content:center}
.mhqg-hero .mon img,.mhqg-hero .mon canvas{max-width:100%;max-height:100%;object-fit:contain;object-position:center bottom}
.mhqg-hero .type{position:absolute;right:8px;top:8px;height:32px;padding:0 10px;line-height:32px;border-radius:8px;background:rgba(5,7,15,.8);border:1px solid #343e66;font-size:11px;white-space:nowrap}
.mhqg-hero .type b{font-size:13px;font-weight:900;margin-left:6px}
.mhqg-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;padding:6px var(--g) 0;flex:none}
.mhqg-stats div{border:1px solid #343e66;border-radius:12px;background:#161d38;padding:3px 0 2px;text-align:center;white-space:nowrap}
.mhqg-stats span{display:block;font-size:10px;color:#9aa6c8;line-height:13px}
.mhqg-stats b{display:block;font-size:20px;font-weight:900;line-height:24px}
.mhqg-stats em{display:block;font-style:normal;font-size:11px;line-height:13px;height:13px}
.mhqg .up{color:#fde047}.mhqg .down{color:#f87171}
.mhqg-slots{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;padding:8px var(--g) 0;flex:none}
.mhqg-slots figure{margin:0;min-width:0}
.mhqg-slots figcaption{font-size:10px;color:#9aa6c8;text-align:center;line-height:14px;height:14px;white-space:nowrap}
.mhqg-slots p{margin:2px 0 0;font-size:11px;text-align:center;height:16px;line-height:16px;white-space:nowrap;overflow:hidden;color:var(--rc)}
.mhqg-slots figure.set .mhqg-tile{box-shadow:0 0 0 2px #facc15}
.mhqg-slots .pv,.mhqg-subs .pv{display:block;font-size:10px;font-weight:900;line-height:14px;height:14px;text-align:center;color:#fde047;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhqg-slots.five{gap:6px 8px}
.mhqg-subs{grid-column:2/5;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;padding-left:8px;border-left:2px solid #343e66}
.mhqg-subs figure{margin:0;min-width:0}
.mhqg-subs figcaption{font-size:10px;color:#9aa6c8;text-align:center;line-height:14px;height:14px;white-space:nowrap}
.mhqg-subs .mhqg-tile{width:74%;margin:0 auto}
.mhqg-subs p{margin:2px 0 0;font-size:10px;text-align:center;height:16px;line-height:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--rc)}
.mhqg-set{grid-column:1/-1;display:flex;justify-content:center;gap:12px;padding-top:4px;border-top:2px solid #343e66;font-size:11px;line-height:16px;color:#9aa6c8;white-space:nowrap}
.mhqg-set:has(.on){border-top-color:#facc15}
.mhqg-set span.on{color:#fde047}
.mhqg-d .nm .set{display:flex;flex-direction:column;margin-top:4px;color:#fde047;line-height:16px}
.mhqg-d .nm .set b{font-size:12px;line-height:16px;color:#fde047}.mhqg-d .nm .set em{font-style:normal}
.mhqg-d .nm .set small{font-size:11px;color:#cbd5e1}
.mhqg-tile{position:relative;display:block;width:100%;aspect-ratio:1;padding:0;border:2px solid var(--rc);border-radius:12px;background:#0d1228;box-shadow:0 3px 0 #05070f;color:inherit;-webkit-tap-highlight-color:transparent}
.mhqg-tile:active{transform:translateY(2px);box-shadow:0 1px 0 #05070f}
.mhqg-tile.rU{background:#0c1730}.mhqg-tile.rR{background:#1a1133}.mhqg-tile.rL{background:#2a1708}
.mhqg-tile.rL::before{content:'';position:absolute;inset:0;border-radius:10px;background:repeating-conic-gradient(from 0deg at 50% 55%,rgba(251,146,60,.2) 0 12deg,transparent 12deg 30deg)}
.mhqg-tile > svg:not(.lk){position:absolute;left:11%;top:9%;width:78%;height:78%}
.mhqg-tile > img.wart{position:absolute;left:8%;top:6%;width:84%;height:84%;object-fit:contain;pointer-events:none}
.mhqg-tile[aria-pressed="true"]{outline:3px solid #fde047;outline-offset:1px}
.mhqg-tile.dim{opacity:.4}
.mhqg-tile .own{position:absolute;left:2px;bottom:2px;width:20px;height:20px;border-radius:999px;border:1px solid #fff;background:#1b2340;object-fit:cover}
.mhqg-tile .own.sp{width:24px;height:24px;border-radius:8px;border-color:#e8bc62}
.mhqg-tile .cmp{position:absolute;right:2px;bottom:2px;font-style:normal;font-size:11px;font-weight:900;line-height:14px;padding:0 3px;border-radius:6px;background:rgba(5,7,15,.85)}
.mhqg-tile .lk{position:absolute;left:50%;bottom:2px;width:14px;height:14px;margin-left:-7px}
.mhqg-tile .dot{position:absolute;left:-5px;top:-5px;width:12px;height:12px;border-radius:999px;background:#ef4444;border:2px solid #0b1024}
.mhqg-tile.empty{border:1px solid #343e66;background:#10162c;box-shadow:none}
.mhqg-tile.empty::after{content:'+';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:900;color:#9aa6c8}
.mhqg-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;padding:10px var(--g);align-content:start}
.mhqg-ft{display:flex;gap:8px;padding:8px var(--g) calc(8px + var(--mh-sa-bottom,0px));flex:none;border-top:1px solid #343e66;background:#10162c;margin-top:8px}
.mhqg-ft > *{flex:1;min-width:0}
.mhqg-pick{flex:none;margin-top:8px;border-top:2px solid #e8bc62;background:#161d38;padding-bottom:var(--mh-sa-bottom,0px)}
.mhqg-pick .tools{display:flex;align-items:center;gap:8px;padding:8px var(--g) 0;white-space:nowrap}
.mhqg-pick .tools b{font-size:16px;font-weight:900;flex:1}
.mhqg-now{margin:6px var(--g) 0;padding:6px 10px;border:1px solid #343e66;border-radius:12px;background:#10162c;min-height:62px}
.mhqg-now b{display:block;font-size:13px;font-weight:900;line-height:18px;color:var(--rc);white-space:nowrap}
.mhqg-now span{display:block;font-size:11px;line-height:16px;min-height:16px}
.mhqg-now .cost{color:#fca5a5}
.mhqg-pick .mhqg-grid{max-height:calc((100vw - var(--g)*2 - 24px)/2 + 30px);max-height:min(calc((100vw - var(--g)*2 - 24px)/2 + 30px),200px);overflow-y:auto}
.mhqg-none{padding:16px var(--g);font-size:11px;color:#9aa6c8;text-align:center}
.mhqg-tabs{display:flex;gap:4px;padding:0 var(--g);flex:none;border-bottom:1px solid #343e66}
.mhqg-tabs button{position:relative;flex:1;min-width:0;min-height:44px;padding:0;border:1px solid #343e66;border-bottom:0;border-radius:12px 12px 0 0;background:#10162c;color:#9aa6c8;font-size:11px;font-weight:700;white-space:nowrap}
.mhqg-tabs button[aria-pressed="true"]{background:#161d38;color:#eef2ff;border-top:3px solid #e8bc62}
.mhqg-tabs small{font-size:10px;margin-left:3px;color:#9aa6c8}
.mhqg-tabs i{position:absolute;right:2px;top:2px;min-width:16px;height:16px;border-radius:999px;background:#dc2626;color:#fff;font-style:normal;font-size:10px;line-height:16px;text-align:center}
.mhqg-quick{display:flex;align-items:center;gap:8px;padding:8px var(--g) 0;background:#161d38;flex:none}
.mhqg .mhg-chip{min-width:44px;justify-content:center}
.mhqg-quick .mhg-seg > button{flex:0 0 auto;padding:0 10px}
.mhqg-quick .cnt{font-size:13px;white-space:nowrap}
.mhqg-list{flex:1;min-height:0;overflow-y:auto;background:#161d38;padding-bottom:var(--mh-sa-bottom,0px)}
.mhqg-d{--rc:#e2e8f0;color:#eef2ff;font-weight:700}
.mhqg-d.rU{--rc:#60a5fa}.mhqg-d.rR{--rc:#c084fc}.mhqg-d.rL{--rc:#fb923c}
.mhqg-d .top{display:flex;gap:10px;align-items:center}
.mhqg-d .top .mhqg-tile{width:72px;flex:none}
.mhqg-d .nm{min-width:0;flex:1}
.mhqg-d .nm b{display:block;font-size:16px;font-weight:900;line-height:1.3;color:var(--rc);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhqg-d .nm span{display:block;font-size:11px;color:#9aa6c8;white-space:nowrap;line-height:16px}
.mhqg-d .ops{display:flex;flex-direction:column;gap:10px}
.mhqg-d .ops .on{border:2px solid #fde047;color:#fde047}
.mhqg-d .tbl{margin-top:8px;border:1px solid #343e66;border-radius:12px;overflow:hidden;background:#10162c}
.mhqg-d .tbl div{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr) minmax(0,1.2fr);align-items:center;min-height:26px;padding:0 8px;font-size:13px;white-space:nowrap;border-top:1px solid #232b4a}
.mhqg-d .tbl div:first-child{border-top:0;min-height:22px;font-size:10px;color:#9aa6c8;background:#0a0f20}
.mhqg-d .tbl span{text-align:right;overflow:hidden;text-overflow:ellipsis}
.mhqg-d .tbl span:first-child{text-align:left;font-size:11px;color:#9aa6c8}
.mhqg-d .tbl em{font-style:normal;font-size:11px;margin-left:3px}
.mhqg-d .insc{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px}
.mhqg-d .insc i{font-style:normal;font-size:11px;color:#9aa6c8;width:100%;line-height:14px}
.mhqg-d .insc span{font-size:11px;line-height:24px;height:24px;padding:0 8px;border:1px solid var(--rc);border-radius:8px;background:#10162c;white-space:nowrap}
.mhqg-d .insc span.none{border-color:#343e66;color:#9aa6c8;min-width:44px;text-align:center}
.mhqg-d .fx{margin-top:8px;padding:8px 10px;border:1px solid var(--rc);border-radius:12px;background:#10162c;font-size:13px}
.mhqg-d .fx p{display:flex;gap:6px;margin:0;line-height:20px}
.mhqg-d .fx i{font-style:normal;font-size:11px;flex:none;width:50px;color:#9aa6c8;white-space:nowrap}
.mhqg-d .fx .cost{color:#fca5a5}
.mhqg-d .fx.cur{border-color:#343e66}
.mhqg-d .foot2{display:flex;gap:8px;width:100%}
.mhqg-d .foot2 > *{flex:1;min-width:0}
.mhqg-quick .tools{margin-left:auto;display:flex;gap:6px;align-items:center}
.mhqg .mhg-chip.on{border:2px solid #fde047;color:#fde047}
.mhqg-active{display:flex;gap:6px;align-items:center;padding:8px var(--g) 0;background:#161d38;flex:none;white-space:nowrap;overflow:hidden}
.mhqg-active .x{color:#9aa6c8;margin-left:3px}
.mhqg-active .cnt{margin-left:auto;font-size:11px;color:#9aa6c8}
.mhqg-f h4{margin:0 0 6px;font-size:11px;font-weight:700;color:#9aa6c8;line-height:16px}
.mhqg-f .cs{display:flex;flex-wrap:wrap;gap:12px 6px;margin-bottom:14px}
.mhqg-f .rc{border-color:var(--rc);color:var(--rc)}
.mhqg-f .mhg-chip[aria-pressed="true"]{border:2px solid #fde047;background:#060914;box-shadow:inset 0 2px 0 #000}
.mhqg-tabs.two button{line-height:14px}
.mhqg-tabs.two small{display:block;margin:0;line-height:12px}
.mhqg-bar{height:6px;border-radius:3px;background:#05070f;overflow:hidden;margin:0 var(--g) 8px;flex:none}
.mhqg-bar i{display:block;height:100%;background:#e8bc62}
.mhqg-grid.g5{grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
.mhqg-cx{min-width:0}
.mhqg-cx p{margin:1px 0 0;font-size:10px;line-height:14px;height:14px;text-align:center;white-space:nowrap;overflow:hidden;color:#9aa6c8}
.mhqg-tile.unk{border:1px solid #343e66;background:#10162c;box-shadow:none}
.mhqg-tile.unk > svg{filter:brightness(0);opacity:.5}
.mhqg-tile.unk::after{content:'？';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:900;color:#9aa6c8}
.mhqg-tile .got{position:absolute;right:2px;top:2px;font-style:normal;font-size:11px;font-weight:900;line-height:14px;padding:0 3px;border-radius:6px;background:rgba(5,7,15,.85);color:#fff}
.mhqg-hint{display:flex;gap:10px;align-items:center;padding:8px var(--g) calc(8px + var(--mh-sa-bottom,0px));border-top:1px solid #343e66;background:#10162c;flex:none;min-height:62px}
.mhqg-hint .mhqg-tile{width:44px;flex:none}
.mhqg-hint div{min-width:0}
.mhqg-hint b{display:block;font-size:13px;font-weight:900;line-height:18px;color:var(--rc);white-space:nowrap}
.mhqg-hint span{display:block;font-size:11px;line-height:16px;color:#9aa6c8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhqg-tile .pl{position:absolute;right:2px;top:2px;font-style:normal;font-size:11px;font-weight:900;line-height:14px;padding:0 3px;border-radius:6px;background:rgba(5,7,15,.85);color:#fff}
.mhqg-tile .chk{position:absolute;inset:0;border-radius:10px;background:rgba(127,29,29,.6);display:flex;align-items:center;justify-content:center;font-style:normal;font-size:20px;font-weight:900;color:#fff}
.mhqg .shard{width:20px;height:20px;flex:none}
.mhqg-mat{display:inline-flex;align-items:center;gap:4px;font-size:13px;white-space:nowrap}
.mhqg-ft.two{align-items:center;margin-top:0}
.mhqg-ft.two > *{flex:0 0 auto}
.mhqg-ft.two .gain{flex:1 1 auto;display:flex;align-items:center;gap:4px;font-size:13px;white-space:nowrap}
.mhqg-ft.two .gain b{font-size:20px;font-weight:900;color:#fde047}
.mhqg-quick .note{margin-left:auto;font-size:11px;color:#9aa6c8;white-space:nowrap}
.mhqg-forge{flex:1;min-height:0;display:flex;flex-direction:column;gap:8px;padding:8px var(--g) 0;background:#161d38;overflow:hidden}
.mhqg-stage{flex:1 1 0;min-height:110px;position:relative;border:1px solid #343e66;border-radius:16px;background:#0a0f20;overflow:hidden}
.mhqg-stage::before{content:'';position:absolute;left:14%;right:14%;bottom:9%;height:16%;border-radius:50%;background:#1c2444}
.mhqg-stage > svg{position:absolute;left:0;right:0;margin:0 auto;top:17%;height:72%;width:auto;max-width:80%}
.mhqg-stage > svg.pop{animation:mhqgPop .45s ease-out}
.mhqg-stage .cap{position:absolute;left:0;right:0;top:6px;margin:0;text-align:center;font-size:13px;white-space:nowrap}
.mhqg-stage .cap b{color:var(--rc);font-weight:900;margin-right:6px}.mhqg-stage .cap span{color:#9aa6c8;font-size:11px}
.mhqg-stage .res{position:absolute;right:10px;bottom:10px;font-style:normal;font-size:20px;font-weight:900;padding:2px 12px;border-radius:8px;border:2px solid;transform:rotate(-6deg);background:rgba(5,7,15,.85)}
.mhqg-stage .res.ok{color:#fde047;border-color:#fde047}.mhqg-stage .res.fail{color:#9aa6c8;border-color:#55618a}
@keyframes mhqgPop{0%{transform:scale(1)}40%{transform:scale(1.14)}100%{transform:scale(1)}}
@media (prefers-reduced-motion:reduce){.mhqg-stage > svg.pop{animation:none}}
.mhqg-step{display:flex;align-items:baseline;justify-content:center;gap:10px;font-size:20px;font-weight:900;white-space:nowrap;line-height:1.3;flex:none}
.mhqg-step small{font-size:13px;color:#9aa6c8}.mhqg-step .to{color:#fde047}
.mhqg-step span.to:not(.num){font-size:13px}
.mhqg-rows{border:1px solid #343e66;border-radius:12px;background:#10162c;overflow:hidden;flex:none}
.mhqg-rows div{display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:28px;padding:0 10px;font-size:13px;white-space:nowrap;border-top:1px solid #232b4a}
.mhqg-rows div:first-child{border-top:0}
.mhqg-rows span{font-size:11px;color:#9aa6c8}.mhqg-rows em{font-style:normal}
.mhqg-rate{display:flex;align-items:center;gap:10px;padding:6px 10px;border:2px solid #fde047;border-radius:12px;background:rgba(42,36,10,.35);flex:none}
.mhqg-rate b{font-size:24px;font-weight:900;line-height:1.2;color:#fde047}
.mhqg-rate span{font-size:11px;color:#9aa6c8;white-space:nowrap}
.mhqg-rate p{margin:0 0 0 auto;font-size:11px;text-align:right;white-space:nowrap;line-height:1.4}
.mhqg-mats{display:flex;gap:8px;flex:none}
.mhqg-mats > div{flex:1;min-width:0;display:flex;align-items:center;gap:6px;min-height:44px;padding:0 10px;border:1px solid #343e66;border-radius:12px;background:#10162c;font-size:13px;white-space:nowrap}
.mhqg-mats .shard{width:28px;height:28px}
.mhqg-mats small{display:block;font-size:10px;color:#9aa6c8;line-height:1.2}
.mhqg-mats small b{color:#eef2ff}.mhqg-mats small b.down{color:#f87171}
.mhqg-mats small.wk{color:#7dd3fc;overflow:hidden;text-overflow:ellipsis}
.mhqg-mats > div > span{min-width:0}
.mhqg-warn{margin:0;font-size:11px;color:#fca5a5;text-align:center;white-space:nowrap;flex:none}
.mhqg-tile .st{position:absolute;left:2px;top:2px;font-style:normal;font-size:11px;font-weight:900;line-height:14px;padding:0 3px;border-radius:6px;background:rgba(5,7,15,.85);color:#fb923c}
.mhqg-stage.lit{background:repeating-conic-gradient(from 0deg at 50% 55%,rgba(253,224,71,.14) 0 10deg,transparent 10deg 30deg),#0a0f20}
.mhqg-pair{display:grid;grid-template-columns:64px minmax(0,1fr);gap:10px;align-items:center;flex:none}
.mhqg-pair small{display:block;font-size:10px;color:#9aa6c8;line-height:14px}
.mhqg-pair b{display:block;font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhqg-pair .cost{display:block;font-size:11px;color:#fca5a5}
.mhqg-boxes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr)) 20px minmax(0,1fr);gap:8px;align-items:center;flex:none}
.mhqg-boxes .arrow{text-align:center;color:#9aa6c8;font-size:16px}
.mhqg-boxes .mhqg-tile.empty::after{content:''}
.mhqg-boxes > .mhqg-tile > svg{position:absolute;left:11%;top:9%;width:78%;height:78%}
.mhqg-line{display:flex;align-items:center;gap:8px;flex:none;white-space:nowrap}
.mhqg-line small{font-size:11px;color:#9aa6c8;flex:none;width:92px}
.mhqg-line .mhg-seg > button{flex:0 0 auto;padding:0 10px}
.mhqg-list.inner{border:1px solid #343e66;border-radius:12px;background:#10162c;flex:1 1 0;min-height:60px;padding-bottom:0}
.mhqg-forge .mhqg-grid{padding:8px}
.mhqg-list.inner.fit{flex:0 1 auto;max-height:42%}
.mhqg-recv{flex:none;text-align:center}
.mhqg-recv small{display:block;font-size:10px;color:#9aa6c8;line-height:14px}
.mhqg-recv .mhqg-chips{justify-content:center}
@media (max-width:340px){.mhqg-line small{width:auto}.mhqg-forge{gap:6px}}
.mhqg-chips{display:flex;flex-wrap:wrap;gap:4px;margin:3px 0 0}
.mhqg-chips span,.mhqg-chips button{font-size:11px;font-weight:700;line-height:24px;height:24px;padding:0 6px;border:1px solid #55618a;border-radius:8px;background:#10162c;color:#eef2ff;white-space:nowrap;position:relative}
.mhqg-chips button{height:44px;line-height:42px;min-width:44px;padding:0 10px;font-size:13px;box-shadow:0 2px 0 #05070f}
.mhqg-chips button[aria-pressed="true"]{border:2px solid #fde047;color:#fde047;background:#060914;box-shadow:inset 0 2px 0 #000}
.mhqg-chips button:disabled{color:#6b7694;border-color:#2a3350;box-shadow:none}
.mhqg-chips .hot{border:2px solid #fde047;color:#fde047}
.mhqg-chips .none{color:#9aa6c8;border-color:#343e66;min-width:36px;text-align:center}
.mhqg-note{margin:0;font-size:11px;color:#9aa6c8;text-align:center;white-space:nowrap;flex:none}
.mhqg-rows.pick button{display:flex;justify-content:space-between;align-items:center;gap:8px;width:100%;min-height:44px;padding:0 10px;border:0;border-top:1px solid #232b4a;background:none;color:inherit;font-size:13px;font-weight:700;white-space:nowrap}
.mhqg-rows.pick button:first-child{border-top:0}
.mhqg-rows.pick button[aria-pressed="true"]{background:#060914;outline:2px solid #fde047;outline-offset:-2px}
.mhqg-rows.pick button.hot b{color:#fde047}
.mhqg-tabs button{letter-spacing:-.3px}
@media (max-width:340px){.mhqg-rate b{font-size:20px}}
@media (max-width:340px){.mhqg-grid.g5{grid-template-columns:repeat(4,minmax(0,1fr))}}
.mhqg-hero .awk{position:absolute;left:8px;top:8px;height:32px;display:flex;align-items:center;gap:5px;padding:0 10px;margin:0;border-radius:8px;background:rgba(5,7,15,.8);border:1px solid #343e66;font-size:11px;white-space:nowrap}
.mhqg-hero .awk i{width:9px;height:9px;transform:rotate(45deg);border:1px solid #9aa6c8;background:none}
.mhqg-hero .awk i.on{background:#fde047;border-color:#fde047}
.mhqg-hero .go{position:absolute;right:8px;bottom:8px}
.mhqg-hero.a1 .mon > *,.mhqg-hero.a2 .mon > *{filter:drop-shadow(0 0 2px #fde047) drop-shadow(0 0 7px rgba(253,224,71,.75))}
.mhqg-hero.a2 .bg{filter:brightness(.6) saturate(1)}
.mhqg-hero.a2::after{content:'';position:absolute;inset:0;pointer-events:none;background:repeating-conic-gradient(from 0deg at 50% 60%,rgba(253,224,71,.16) 0 10deg,transparent 10deg 30deg)}
.mhqg-hero.a2 .mon,.mhqg-hero.a2 .awk,.mhqg-hero.a2 .type,.mhqg-hero.a2 .go,.mhqg-hero.a2 .res{z-index:1}
.mhqg-hero .mon.pop{animation:mhqgPop .45s ease-out}
.mhqg-hero .res{position:absolute;right:10px;bottom:10px;font-style:normal;font-size:20px;font-weight:900;padding:2px 12px;border-radius:8px;border:2px solid #fde047;color:#fde047;transform:rotate(-6deg);background:rgba(5,7,15,.85)}
.mhqg-awake{display:flex;flex-direction:column;gap:8px;padding:8px var(--g) 0;flex:none}
@media (max-width:340px){.mhqg{--g:10px}.mhqg-who button{min-height:48px;font-size:11px;padding:0 6px;gap:4px}.mhqg-who img{width:30px;height:30px}.mhqg-stats b{font-size:16px;line-height:20px}.mhqg-slots p{font-size:10px;letter-spacing:-.5px}.mhqg-d .top .mhqg-tile{width:60px}}
`;
const BEAT_QUEST_GEAR_WIDE_CSS = `
/* 上の帯で隊員・種類を切り替え、下の帯で確定する。残りの高さを絵と持ち物に使う。 */
[data-beat-quest-gear].mhqg{--g:12px;display:grid;grid-template-columns:39% minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;overflow-y:auto}
.mhqg .mhqg-hd{grid-area:1/1;padding-top:4px}
.mhqg .mhqg-who,.mhqg .mhqg-tabs{grid-area:1/2;align-self:center;padding:0 var(--g) 0 0}
.mhqg .mhqg-who button{min-height:46px}
.mhqg .mhqg-hero{grid-area:2/1/4/2;min-height:0;margin-bottom:calc(10px + var(--mh-sa-bottom,0px))}
.mhqg .mhqg-ft{grid-area:3/2;margin-top:0}
.mhqg[data-beat-quest-gear="loadout"]{grid-template-rows:auto auto minmax(0,1fr) auto}
.mhqg .mhqg-stats{grid-area:2/2;padding:0 var(--g) 0 0}
.mhqg .mhqg-slots{grid-area:3/2;align-self:center;padding:4px var(--g) 4px 0}
.mhqg .mhqg-slots .mhqg-tile{max-width:106px;margin:auto}
.mhqg .mhqg-slots.five{grid-template-columns:repeat(5,minmax(0,1fr));gap:4px 6px}
.mhqg .mhqg-slots.five .mhqg-tile{max-width:84px}
.mhqg .mhqg-slots.five p{font-size:10px}
.mhqg > .mhqg-subs{grid-area:4/1;align-self:end;border-left:0;border-top:2px solid #343e66;margin:0 var(--g) calc(6px + var(--mh-sa-bottom,0px));padding:2px 0 0}
.mhqg > .mhqg-subs .mhqg-tile{width:54px}
.mhqg[data-beat-quest-gear="loadout"]:has(> .mhqg-subs) .mhqg-ft{align-self:end}
.mhqg .mhqg-slots .mhqg-subs{grid-column:1/-1;grid-template-columns:repeat(3,minmax(0,1fr));border-left:0;border-top:2px solid #343e66;padding:2px 0 0}
.mhqg .mhqg-slots .mhqg-subs .mhqg-tile{width:46px}
.mhqg[data-beat-quest-gear="loadout"]:has(> .mhqg-subs) .mhqg-hero{grid-row:2/4;margin-bottom:4px}
.mhqg[data-beat-quest-gear="loadout"] .mhqg-hero{grid-row:2/5}
.mhqg[data-beat-quest-gear="loadout"] .mhqg-ft{grid-row:4}
.mhqg[data-beat-quest-gear="loadout"]:has(.mhqg-pick){grid-template-columns:43% minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto auto}
.mhqg .mhqg-hero.short[data-beat-quest-gear-hero]{grid-row:2;margin-bottom:4px}
.mhqg:has(.mhqg-pick) .mhqg-stats{grid-area:3/1;padding-inline:var(--g)}
.mhqg:has(.mhqg-pick) .mhqg-slots{grid-area:4/1;padding-inline:var(--g)}
.mhqg .mhqg-pick{grid-area:2/2/5/3;display:flex;flex-direction:column;min-height:0;margin:0}
.mhqg .mhqg-pick .mhqg-grid{min-height:0;max-height:none;overflow-y:auto}
.mhqg .mhqg-awake{grid-area:2/2;overflow-y:auto;padding:4px var(--g) 4px 0}
.mhqg .mhqg-grid,.mhqg .mhqg-grid.g5{grid-template-columns:repeat(auto-fill,minmax(76px,1fr))}
.mhqg[data-beat-quest-gear="inv"]{grid-template-rows:auto auto minmax(0,1fr) auto}
.mhqg .mhqg-quick{grid-area:2/1/3/3;padding-block:2px}
.mhqg:has(.mhqg-active) .mhqg-quick{grid-column:1;padding-right:4px;gap:4px}
.mhqg .mhqg-active{grid-area:2/2;padding:2px;overflow-x:auto}
.mhqg .mhqg-active button{flex:none}
.mhqg[data-beat-quest-gear="inv"] .mhqg-list{grid-area:3/1/4/3}
.mhqg[data-beat-quest-gear="inv"] .mhqg-ft{grid-area:4/1/5/3;justify-content:center}
.mhqg[data-beat-quest-gear="codex"]{grid-template-rows:auto auto minmax(0,1fr)}
.mhqg .mhqg-bar{grid-area:2/1/3/3}
.mhqg[data-beat-quest-gear="codex"] .mhqg-list{grid-area:3/1/4/3;margin-right:23%}
.mhqg .mhqg-hint{grid-area:3/2;justify-self:end;width:37%;flex-direction:column;justify-content:center;text-align:center}
.mhqg .mhqg-hint .mhqg-tile{width:110px;max-width:100%}
.mhqg .mhqg-forge{grid-area:2/1/3/3;display:grid;grid-template-columns:38% minmax(0,1fr);grid-auto-rows:auto;row-gap:0;padding-block:4px;overflow-y:auto}
.mhqg .mhqg-forge>*{grid-column:2;margin-block:3px;align-self:center}
.mhqg .mhqg-forge .mhqg-stage{grid-area:1/1/12/2;min-height:172px;align-self:stretch}
.mhqg .mhqg-forge .mhqg-list.inner{min-height:84px;max-height:110px}
.mhqg[data-beat-quest-gear="forge"] .mhqg-ft,.mhqg[data-beat-quest-gear="fuse"] .mhqg-ft{grid-column:1/-1}
.mhqg[data-beat-quest-gear="fuse"] .mhqg-forge{grid-template-columns:42% minmax(0,1fr);grid-template-rows:minmax(90px,1fr) auto auto}
.mhqg[data-beat-quest-gear="fuse"] .mhqg-stage{grid-area:1/1;min-height:0}
.mhqg .mhqg-boxes{grid-area:2/1/4/2;align-self:center}
.mhqg[data-beat-quest-gear="fuse"] .mhqg-list.inner{grid-area:1/2;max-height:none;align-self:stretch}
:is([data-beat-quest-gear-filter],[data-beat-quest-gear-detail]) .mh-msheet-box{max-width:790px}
.mh-msheet-bd .mhqg-f{display:grid;grid-template-columns:84px 1fr;align-items:center}
.mh-msheet-bd .mhqg-d{display:grid;grid-template-columns:1fr 1fr;gap:6px 14px;align-items:center}
.mh-msheet-bd .mhqg-d .top{grid-area:1/1/4/2}
.mh-msheet-bd .mhqg-d .top .mhqg-tile{width:112px}
.mh-msheet-bd .mhqg-d :is(.tbl,.insc,.fx){margin-top:0}
/* 器を回しても、疑似要素の外側に頼らずボタン本体で44pxを取る。 */
.mhqg .mhg-chip{height:44px}
.mhqg .mhg-chip::before{inset:0}
.mhqg .mhqg-grid.g5{grid-template-columns:repeat(10,minmax(0,1fr));gap:4px;padding:4px}
.mhqg .mhqg-cx .mhqg-tile{width:50px;margin:auto}
.mhqg .mhqg-cx p{white-space:normal;height:auto;overflow-wrap:anywhere}
.mhqg[data-beat-quest-gear="codex"] .mhqg-list{margin-right:20%}
.mhqg[data-beat-quest-gear="codex"] .mhqg-hint{width:32%}
`;
const useBqgWide = () => {
  const read = () => typeof orientationIsLandscape === 'function' && orientationIsLandscape();
  const [wide, setWide] = React.useState(read);
  React.useEffect(() => {
    const refresh = () => setWide(read());
    const off = typeof RHYTHM_VIEW_ROTATION !== 'undefined' ? RHYTHM_VIEW_ROTATION.subscribe(refresh) : null;
    const media = window.matchMedia && window.matchMedia('(orientation: landscape)');
    if (media && media.addEventListener) media.addEventListener('change', refresh);
    window.addEventListener('resize', refresh);
    refresh();
    return () => {
      if (off) off();
      if (media && media.removeEventListener) media.removeEventListener('change', refresh);
      window.removeEventListener('resize', refresh);
    };
  }, []);
  return wide;
};
const BeatQuestGearStyle = () => {
  const wide = useBqgWide();
  return React.createElement("style", null, BEAT_QUEST_GEAR_CSS, wide ? BEAT_QUEST_GEAR_WIDE_CSS : null);
};
const BQG_LOCK = React.createElement("svg", {
  className: "lk",
  viewBox: "0 0 14 14",
  "aria-hidden": "true"
}, React.createElement("rect", {
  x: "2",
  y: "6",
  width: "10",
  height: "7",
  rx: "1.5",
  fill: "#fde047",
  stroke: "#05070f"
}), React.createElement("path", {
  d: "M4.5 6V4a2.5 2.5 0 0 1 5 0V6",
  fill: "none",
  stroke: "#fde047",
  strokeWidth: "1.6"
}));
const BQG_SHARD = React.createElement("svg", {
  className: "shard",
  viewBox: "0 0 28 28",
  "aria-hidden": "true"
}, React.createElement("polygon", {
  points: "14,2 24,12 14,26 4,12",
  fill: "#93c5fd",
  stroke: "#05070f",
  strokeWidth: "1.5"
}), React.createElement("polygon", {
  points: "14,2 14,26 4,12",
  fill: "#dbeafe"
}));
const BQG_STONE = React.createElement("svg", {
  className: "shard",
  viewBox: "0 0 28 28",
  "aria-hidden": "true"
}, React.createElement("polygon", {
  points: "14,2 25,8 25,20 14,26 3,20 3,8",
  fill: "#f0abfc",
  stroke: "#05070f",
  strokeWidth: "1.5"
}), React.createElement("polygon", {
  points: "14,8 20,11 20,17 14,20 8,17 8,11",
  fill: "#fdf4ff"
}));
const BQG_SOUL = React.createElement("svg", {
  className: "shard",
  viewBox: "0 0 28 28",
  "aria-hidden": "true"
}, React.createElement("path", {
  d: "M14 2C19 8 24 11 24 17a10 10 0 0 1-20 0c0-4 3-6 4-10 2 2 3 3 3 5 1-3 2-6 3-10Z",
  fill: "#fde047",
  stroke: "#05070f",
  strokeWidth: "1.5",
  strokeLinejoin: "round"
}), React.createElement("path", {
  d: "M14 13c2 2 4 4 4 6a4 4 0 0 1-8 0c0-2 2-4 4-6Z",
  fill: "#fff7cc"
}));
const BQG_KEEPER = React.createElement("svg", {
  className: "shard",
  viewBox: "0 0 28 28",
  "aria-hidden": "true"
}, React.createElement("path", {
  d: "M14 2 25 6V14C25 20 20 24 14 26 8 24 3 20 3 14V6Z",
  fill: "#6ee7b7",
  stroke: "#05070f",
  strokeWidth: "1.5",
  strokeLinejoin: "round"
}), React.createElement("path", {
  d: "M14 7 20 9V14C20 17 17 20 14 21Z",
  fill: "#d1fae5"
}));
const BQG_BOX = React.createElement("svg", {
  viewBox: "-2 -2 68 68",
  "aria-hidden": "true"
}, React.createElement("g", {
  stroke: "#2b1a10",
  strokeWidth: "2.6",
  strokeLinejoin: "round"
}, React.createElement("rect", {
  x: "9",
  y: "24",
  width: "46",
  height: "32",
  rx: "4",
  fill: "#f5f0e5"
}), React.createElement("path", {
  d: "M6 12H58V26H6Z",
  fill: "var(--rc)"
}), React.createElement("rect", {
  x: "27",
  y: "19",
  width: "10",
  height: "14",
  rx: "3",
  fill: "#2b1a10"
})), React.createElement("path", {
  d: "M12 16H30",
  stroke: "#fff",
  strokeOpacity: ".55",
  strokeWidth: "2.4",
  strokeLinecap: "round"
}));
const BQG_NUM_FX = Object.freeze([['atk', '攻撃'], ['hp', '体力'], ['guardUp', '防御'], ['holdUp', '長押し'], ['flickUp', 'フリック'], ['outerUp', '外側レーン'], ['marvUp', 'MARVELOUS'], ['fullUp', 'フルコンボ'], ['greatUp', 'GREAT 救い']]);
const bqgPct = v => Math.round((Number(v) || 0) * 100);
const bqgCmp = (it, curIt) => {
  const a = beatQuestItemFx(it),
    c = curIt ? beatQuestItemFx(curIt) : {};
  for (const [k] of BQG_NUM_FX) {
    const d = bqgPct(a[k]) - bqgPct(c[k]);
    if (d) return d;
  }
  return 0;
};
const BeatQuestGearTile = ({
  it,
  on = false,
  owner = '',
  cmp = 0,
  isNew = false,
  dim = false,
  chk = false,
  onClick,
  ...rest
}) => {
  const b = BEAT_QUEST_GEAR_BY_ID[it.base];
  return React.createElement("button", _extends({
    type: "button"
  }, rest, {
    className: `mhqg-tile r${b.rarity}${dim ? ' dim' : ''}`,
    "aria-pressed": on,
    "aria-label": b.name,
    onClick: onClick
  }), React.createElement(BeatQuestGearIcon, {
    baseId: b.id
  }), owner ? React.createElement("img", {
    className: "own",
    src: beatQuestFaceSrc(owner),
    alt: "",
    draggable: false
  }) : null, cmp ? React.createElement("i", {
    className: `cmp num ${cmp > 0 ? 'up' : 'down'}`
  }, cmp > 0 ? '▲' : '▼', Math.abs(cmp)) : null, it.plus ? React.createElement("i", {
    className: "pl num"
  }, "+", it.plus) : null, it.star > 1 ? React.createElement("i", {
    className: "st num"
  }, "★", it.star) : null, it.lock ? BQG_LOCK : null, isNew ? React.createElement("i", {
    className: "dot"
  }) : null, chk ? React.createElement("i", {
    className: "chk"
  }, "✓") : null);
};
const bqgSetsOn5 = (mine5, byUid) => {
  const got = {};
  for (const u of Object.values(mine5 || {})) {
    const it = byUid.get(u);
    const b = it && BEAT_QUEST_GEAR_BY_ID[it.base];
    if (b && b.set && BEAT_QUEST_SET_BY_ID[b.set]) (got[b.set] = got[b.set] || new Set()).add(b.id);
  }
  return BEAT_QUEST_SETS.filter(x => got[x.id]).map(x => ({
    id: x.id,
    name: x.name,
    n: got[x.id].size,
    max: x.bases.length
  }));
};
const bqgStatsOf = (m, fx) => {
  const s = beatQuestStatsWithFx(beatQuestMemberStats(m), fx || {});
  return {
    lv: s.lv,
    atk: s.atk,
    def: s.def,
    hp: s.hp,
    speed: s.spd
  };
};
const BQG_CODEX_EXTRA = Object.freeze({
  weapon: {
    drum_stick: '太鼓のばち',
    string_bow: '弦の弓',
    village_mallet: '村の木槌',
    stone_axe: '石の斧',
    iron_sword: '鉄の剣',
    hunter_dagger: '狩人の短剣',
    fork_spear: '音叉の槍',
    bell_rod: '鈴の棍'
  },
  charm: {
    bell_charm: '鈴のお守り',
    stone_pendant: '石の胸飾り',
    moon_charm: '月のお守り',
    wood_shield: '木の盾',
    acorn_charm: 'どんぐり',
    feather_charm: '羽根のお守り',
    leather_vest: '皮の胸当て'
  },
  deco: {
    ribbon: 'リボン',
    earring: '耳飾り',
    crown_shard: '王冠のかけら',
    flower_crown: '花の冠',
    traveler_scarf: 'スカーフ',
    wood_bangle: '木の腕輪',
    star_brooch: '星のブローチ'
  },
  inst: {
    conductor_baton: 'タクト',
    reverse_glass: '逆さの砂時計',
    metronome: 'メトロノーム',
    score_mark: '譜面の栞',
    grass_flute: '草笛',
    small_drum: '小さな太鼓',
    castanet: 'カスタネット'
  }
});
const BQG_CODEX = Object.freeze(Object.keys(BEAT_QUEST_GEAR_LOOKS).map(id => {
  const b = BEAT_QUEST_GEAR_BY_ID[id];
  if (b) return {
    id,
    slot: b.slot,
    name: b.name,
    rarity: b.rarity
  };
  const slot = Object.keys(BQG_CODEX_EXTRA).find(k => BQG_CODEX_EXTRA[k][id]);
  return slot ? {
    id,
    slot,
    name: BQG_CODEX_EXTRA[slot][id],
    rarity: 'N'
  } : null;
}).filter(Boolean));
const BQG_FILTER_NONE = Object.freeze({
  rar: [],
  insc: [],
  free: false,
  fresh: false,
  open: false
});
const bqgFilterCount = f => (f.rar.length ? 1 : 0) + (f.insc.length ? 1 : 0) + (f.free ? 1 : 0) + (f.fresh ? 1 : 0) + (f.open ? 1 : 0);
const bqgFilterHit = (f, it, worn, seen) => (!f.rar.length || f.rar.includes(BEAT_QUEST_GEAR_BY_ID[it.base].rarity)) && (!f.insc.length || (it.insc || []).some(x => f.insc.includes(x.id))) && (!f.free || !worn.has(it.uid)) && (!f.fresh || !seen.has(it.uid)) && (!f.open || !it.lock);
const BQG_FILTER_FLAGS = Object.freeze([['free', '付けていない物'], ['fresh', '新着'], ['open', '鍵なし']]);
const BeatQuestGearFilter = ({
  value,
  count,
  onApply,
  onClose
}) => {
  const [f, setF] = React.useState(value);
  const tog = id => setF({
    ...f,
    rar: f.rar.includes(id) ? f.rar.filter(x => x !== id) : [...f.rar, id]
  });
  return React.createElement(ModalSheet, {
    title: "絞り込み",
    onClose: onClose,
    dataProps: {
      'data-beat-quest-gear-filter': ''
    },
    footer: React.createElement("div", {
      className: "mhqg-d foot2"
    }, React.createElement(ModalSheetButton, {
      "data-beat-quest-gear-filter-clear": true,
      onClick: () => setF(BQG_FILTER_NONE)
    }, "全部外す"), React.createElement(ModalSheetButton, {
      kind: "go",
      "data-beat-quest-gear-filter-go": true,
      onClick: () => {
        onApply(f);
        onClose();
      }
    }, count(f), "個を見る"))
  }, React.createElement(BeatQuestGearStyle, null), React.createElement("div", {
    className: "mhqg mhqg-f",
    style: {
      height: 'auto',
      background: 'none'
    }
  }, React.createElement("h4", null, "レア度"), React.createElement("div", {
    className: "cs"
  }, BEAT_QUEST_RARITIES.map(r => React.createElement(ChipButton, {
    key: r.id,
    "data-beat-quest-gear-filter-rar": r.id,
    className: `rc r${r.id}`,
    "aria-pressed": f.rar.includes(r.id),
    onClick: () => tog(r.id)
  }, r.name))), React.createElement("h4", null, "刻印"), React.createElement("div", {
    className: "cs"
  }, BEAT_QUEST_INSCS.filter(x => x.live).map(x => React.createElement(ChipButton, {
    key: x.id,
    "data-beat-quest-gear-filter-insc": x.id,
    "aria-pressed": f.insc.includes(x.id),
    onClick: () => setF({
      ...f,
      insc: f.insc.includes(x.id) ? f.insc.filter(y => y !== x.id) : [...f.insc, x.id]
    })
  }, x.name))), React.createElement("h4", null, "そのほか"), React.createElement("div", {
    className: "cs",
    style: {
      marginBottom: 0
    }
  }, BQG_FILTER_FLAGS.map(([k, label]) => React.createElement(ChipButton, {
    key: k,
    "data-beat-quest-gear-filter-flag": k,
    "aria-pressed": !!f[k],
    onClick: () => setF({
      ...f,
      [k]: !f[k]
    })
  }, label)))));
};
const BeatQuestGearCodex = ({
  st,
  onBack
}) => {
  const [tab, setTab] = React.useState('all');
  const [sel, setSel] = React.useState('');
  const got = beatQuestCodexGot(st.codex, st.gear);
  const inTab = id => BQG_CODEX.filter(c => id === 'all' || c.slot === id);
  const list = inTab(tab),
    total = BQG_CODEX.length,
    have = BQG_CODEX.filter(c => got.has(c.id)).length;
  const cur = BQG_CODEX.find(c => c.id === sel) || null,
    curGot = cur && got.has(cur.id),
    curBase = cur ? BEAT_QUEST_GEAR_BY_ID[cur.id] : null;
  const slotName = id => (BEAT_QUEST_GEAR_SLOTS.find(x => x.id === id) || {}).name || '';
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-beat-quest-gear": "codex",
    className: "mhqg"
  }, React.createElement(BeatQuestGearStyle, null), React.createElement("div", {
    className: "mhqg-hd"
  }, React.createElement(ScreenHead, {
    title: "図鑑",
    onBack: onBack,
    backLabel: "持ち物へ",
    compact: true,
    right: React.createElement("span", {
      className: "num",
      style: {
        fontSize: 13,
        whiteSpace: 'nowrap'
      }
    }, React.createElement("b", {
      style: {
        fontSize: 20,
        fontWeight: 900
      }
    }, have), "/", total)
  })), React.createElement("div", {
    className: "mhqg-bar"
  }, React.createElement("i", {
    style: {
      width: `${Math.round(have / total * 100)}%`
    }
  })), React.createElement("div", {
    className: "mhqg-tabs two",
    "data-beat-quest-gear-codex-tabs": true
  }, [{
    id: 'all',
    name: '全部'
  }, ...BEAT_QUEST_GEAR_SLOTS].map(g => React.createElement("button", {
    key: g.id,
    type: "button",
    "aria-pressed": tab === g.id,
    onClick: () => setTab(g.id)
  }, g.name, React.createElement("small", {
    className: "num"
  }, inTab(g.id).filter(c => got.has(c.id)).length, "/", inTab(g.id).length)))), React.createElement("div", {
    className: "mhqg-list"
  }, React.createElement("div", {
    className: "mhqg-grid g5"
  }, list.map(c => {
    const ok = got.has(c.id),
      n = st.codex.got[c.id] || 0;
    return React.createElement("div", {
      key: c.id,
      className: "mhqg-cx"
    }, React.createElement("button", {
      type: "button",
      "data-beat-quest-gear-codex-item": c.id,
      className: `mhqg-tile ${ok ? `r${c.rarity}` : 'unk'}`,
      "aria-pressed": sel === c.id,
      "aria-label": ok ? c.name : 'まだ拾っていない装備',
      onClick: () => setSel(c.id)
    }, React.createElement(BeatQuestGearIcon, {
      baseId: c.id
    }), ok && n > 1 ? React.createElement("i", {
      className: "got num"
    }, "×", n) : null), React.createElement("p", null, ok ? c.name : '？？？'));
  }))), React.createElement("div", {
    className: `mhqg-hint${cur && curGot ? ` r${cur.rarity}` : ''}`,
    "data-beat-quest-gear-codex-hint": true
  }, cur ? React.createElement(React.Fragment, null, React.createElement("span", {
    className: `mhqg-tile ${curGot ? `r${cur.rarity}` : 'unk'}`,
    style: {
      display: 'block'
    }
  }, React.createElement(BeatQuestGearIcon, {
    baseId: cur.id
  })), React.createElement("div", null, React.createElement("b", null, curGot ? cur.name : '？？？'), React.createElement("span", null, slotName(cur.slot), "・", curGot && curBase ? curBase.gain : '第1章の落とし物で出る'))) : React.createElement("div", null, React.createElement("b", null, "第1章"), React.createElement("span", null, have, "種類を拾った(全部で", total, "種類)"))));
};
const BQG_SORT_ITEMS = Object.freeze([{
  id: 'new',
  label: '新しい順'
}, {
  id: 'rarity',
  label: 'レア度'
}, {
  id: 'power',
  label: '強さ'
}]);
const bqgSorted = (items, sort) => {
  const list = items.map((it, i) => ({
    it,
    i,
    b: BEAT_QUEST_GEAR_BY_ID[it.base]
  }));
  if (sort === 'rarity') list.sort((x, y) => BEAT_QUEST_RARITY_RANK[y.b.rarity] - BEAT_QUEST_RARITY_RANK[x.b.rarity] || y.i - x.i);else if (sort === 'power') list.sort((x, y) => beatQuestItemScore(y.it) - beatQuestItemScore(x.it) || y.i - x.i);else list.sort((x, y) => y.i - x.i);
  return list.map(x => x.it);
};
const BeatQuestGearDetail = ({
  st,
  it,
  m,
  onClose,
  onForge = null
}) => {
  const [sure, setSure] = React.useState(false);
  const b = BEAT_QUEST_GEAR_BY_ID[it.base],
    r = BEAT_QUEST_RARITY_BY_ID[b.rarity],
    slot = BEAT_QUEST_GEAR_SLOTS.find(x => x.id === b.slot);
  const key = beatQuestMemberKey(m),
    name = m.name || beatQuestMonName(m.sp);
  const mine = st.loadout && st.loadout[key] || {};
  const curIt = st.gear.items.find(x => x.uid === mine[b.slot]);
  const cur = curIt && curIt.uid !== it.uid ? BEAT_QUEST_GEAR_BY_ID[curIt.base] : null;
  const worn = mine[b.slot] === it.uid;
  const ownerKey = Object.keys(st.loadout || {}).find(k => Object.values(st.loadout[k]).includes(it.uid));
  const owner = ownerKey ? st.party.members.find(x => beatQuestMemberKey(x) === ownerKey) : null;
  const fxB = beatQuestItemFx(it),
    fxC = cur ? beatQuestItemFx(curIt) : {};
  const rows = BQG_NUM_FX.filter(([k]) => fxB[k] || fxC[k]);
  const pct = v => v ? `${v > 0 ? '+' : '−'}${Math.abs(v)}%` : '—';
  const setDef = b.set ? BEAT_QUEST_SET_BY_ID[b.set] : null;
  const setCount = lo => {
    const x = setDef ? beatQuestSetsOn(lo, st.gear, key).find(y => y.id === setDef.id) : null;
    return x ? x.n : 0;
  };
  const setNow = setCount(st.loadout),
    setAfter = setDef ? setCount({
      ...(st.loadout || {}),
      [key]: {
        ...mine,
        [b.slot]: it.uid
      }
    }) : 0;
  return React.createElement(ModalSheet, {
    title: "装備の詳細",
    onClose: onClose,
    dataProps: {
      'data-beat-quest-gear-detail': b.id
    },
    footer: React.createElement("div", {
      className: `mhqg-d foot2`
    }, React.createElement(ModalSheetButton, {
      back: true,
      onClick: onClose
    }, "閉じる"), React.createElement(ModalSheetButton, {
      kind: "go",
      "data-beat-quest-gear-equip": true,
      onClick: () => {
        void beatQuestEquip(key, b.slot, worn ? null : it.uid);
        onClose();
      }
    }, worn ? '外す' : `${name}に付ける`))
  }, React.createElement(BeatQuestGearStyle, null), React.createElement("div", {
    className: `mhqg mhqg-d r${b.rarity}`,
    style: {
      height: 'auto',
      background: 'none'
    }
  }, React.createElement("div", {
    className: "top"
  }, React.createElement(BeatQuestGearTile, {
    it: {
      ...it,
      lock: false
    }
  }), React.createElement("div", {
    className: "nm"
  }, React.createElement("b", null, beatQuestItemName(it)), React.createElement("span", null, r.name, "・", slot ? slot.name : '', it.star > 1 ? `・★${it.star}` : '', it.plus ? `・+${it.plus}` : '', it.lb ? '・限界突破' : ''), React.createElement("span", null, owner ? `${owner.name || beatQuestMonName(owner.sp)}が装備中` : '誰も付けていない'), setDef ? React.createElement("span", {
    className: "set",
    "data-beat-quest-gear-set-row": setDef.id
  }, React.createElement("b", null, setDef.name, " ", React.createElement("em", {
    className: "num"
  }, setNow, "/", setDef.bases.length, setAfter !== setNow ? ` → ${setAfter}` : '')), React.createElement("small", null, "2つ ", setDef.twoShort), React.createElement("small", null, "3つ ", setDef.threeShort)) : null), React.createElement("div", {
    className: "ops"
  }, onForge ? React.createElement(ChipButton, {
    "data-beat-quest-gear-forge-open": true,
    onClick: () => {
      onClose();
      onForge(it.uid);
    }
  }, "鍛冶場") : null, React.createElement(ChipButton, {
    "data-beat-quest-gear-lock": true,
    className: it.lock ? 'on' : '',
    "aria-pressed": !!it.lock,
    onClick: () => void beatQuestSetGearLock(it.uid, !it.lock)
  }, "鍵"), !owner && !it.lock ? React.createElement(ChipButton, {
    "data-beat-quest-gear-discard": true,
    onClick: () => {
      if (!sure) {
        setSure(true);
        return;
      }
      void beatQuestDiscardGear(it.uid);
      onClose();
    }
  }, sure ? '本当に分解' : '分解') : null)), rows.length ? React.createElement("div", {
    className: "tbl"
  }, React.createElement("div", null, React.createElement("span", null, name, "では"), React.createElement("span", null, "今の物"), React.createElement("span", null, "この装備")), rows.map(([k, label]) => {
    const a = bqgPct(fxC[k]),
      z = bqgPct(fxB[k]),
      d = z - a;
    return React.createElement("div", {
      key: k
    }, React.createElement("span", null, label), React.createElement("span", {
      className: "num"
    }, pct(a)), React.createElement("span", {
      className: "num"
    }, pct(z), d ? React.createElement("em", {
      className: d > 0 ? 'up' : 'down'
    }, d > 0 ? '▲' : '▼', Math.abs(d)) : null));
  })) : null, React.createElement("div", {
    className: "insc",
    "data-beat-quest-gear-insc": true
  }, React.createElement("i", null, "刻印"), Array.from({
    length: BEAT_QUEST_INSC_SLOTS + (it.lb ? 1 : 0)
  }, (_, i) => {
    const x = (it.insc || [])[i],
      d = x && BEAT_QUEST_INSC_BY_ID[x.id];
    return d ? React.createElement("span", {
      key: i,
      className: "num"
    }, d.name, " +", x.v, "%") : React.createElement("span", {
      key: i,
      className: "none"
    }, "—");
  })), React.createElement("div", {
    className: "fx"
  }, React.createElement("p", null, React.createElement("i", null, "力"), React.createElement("span", null, b.gain)), React.createElement("p", null, React.createElement("i", null, "引き換え"), React.createElement("span", {
    className: "cost"
  }, b.cost || '—'))), cur ? React.createElement("div", {
    className: "fx cur"
  }, React.createElement("p", null, React.createElement("i", null, "今の物"), React.createElement("span", null, cur.name)), React.createElement("p", null, React.createElement("i", null, "力"), React.createElement("span", null, cur.gain)), React.createElement("p", null, React.createElement("i", null, "引き換え"), React.createElement("span", {
    className: "cost"
  }, cur.cost || '—'))) : null));
};
const BeatQuestGearForge = ({
  st,
  it,
  onBack
}) => {
  const b = BEAT_QUEST_GEAR_BY_ID[it.base],
    r = BEAT_QUEST_RARITY_BY_ID[b.rarity];
  const plus = it.plus || 0,
    max = plus >= BEAT_QUEST_FORGE.plusMax,
    can = beatQuestCanEnhance(it);
  const cost = max ? 0 : BEAT_QUEST_FORGE.cost[plus],
    rate = max ? 0 : BEAT_QUEST_FORGE.rate[plus],
    lack = st.mats.shard < cost;
  const now = beatQuestItemFx(it),
    next = beatQuestItemFx({
      ...it,
      plus: plus + 1
    });
  const rows = BQG_NUM_FX.filter(([k]) => now[k] > 0);
  const flash = st.forge && st.forge.uid === it.uid ? st.forge : null;
  const [shown, setShown] = React.useState(0);
  React.useEffect(() => {
    setShown(st.forge && st.forge.n || 0);
  }, []);
  const hold = React.useRef(0);
  const stop = () => {
    if (hold.current) {
      clearInterval(hold.current);
      hold.current = 0;
    }
  };
  React.useEffect(() => stop, []);
  const ok = can && !max && !lack;
  const live = React.useRef({});
  live.current = {
    ok,
    plus
  };
  const press = () => {
    if (!ok) return;
    void beatQuestEnhanceGear(it.uid);
    if (plus < 4) {
      stop();
      hold.current = setInterval(() => {
        const c = live.current;
        if (!c.ok || c.plus >= 5) {
          stop();
          return;
        }
        void beatQuestEnhanceGear(it.uid);
      }, 420);
    }
  };
  const result = flash && flash.n > shown ? flash.result : '';
  const [mode, setMode] = React.useState('plus');
  const star = it.star || 1,
    starMax = star >= BEAT_QUEST_FORGE.starMax,
    ecost = beatQuestEvolveCost(it);
  const evNext = beatQuestItemFx({
    ...it,
    plus: 0,
    star: star + 1
  });
  const evOk = can && !starMax && plus >= BEAT_QUEST_FORGE.plusMax && ecost && st.mats.stone >= ecost.stone && st.mats.shard >= ecost.shard;
  const fodder = beatQuestLimitFodder(st.gear, st.loadout, it.uid);
  const stamp = {
    ok: '成功',
    fail: '失敗',
    evolve: '進化',
    limit: '突破',
    inherit: '継承',
    reroll: '作り直し'
  }[result] || '';
  const insc = it.insc || [],
    slotsN = beatQuestInscSlots(it),
    free = insc.length < slotsN;
  const donors = beatQuestInheritDonors(st.gear, st.loadout, it.uid);
  const [donorUid, setDonorUid] = React.useState(''),
    [giveId, setGiveId] = React.useState(''),
    [reId, setReId] = React.useState(''),
    [reSure, setReSure] = React.useState(false);
  const donor = donors.find(x => x.uid === donorUid) || null;
  const give = donor && donor.insc.find(x => x.id === giveId) ? giveId : '';
  const giveOk = x => free && !insc.some(y => y.id === x.id);
  const inhCost = donor ? beatQuestRerollCost(donor) : 0,
    inhOk = !!give && giveOk({
      id: give
    }) && st.mats.shard >= inhCost;
  const reCost = beatQuestRerollCost(it),
    rePick = insc.some(x => x.id === reId) ? reId : '',
    reOk = !!rePick && st.mats.shard >= reCost;
  const inscChip = (x, o = {}) => {
    const d = BEAT_QUEST_INSC_BY_ID[x.id];
    return React.createElement("span", {
      key: x.id,
      className: `num${o.hot ? ' hot' : ''}`
    }, d ? d.name : '', " +", x.v, "%");
  };
  const mat = (icon, name, have, need) => React.createElement("div", null, icon, React.createElement("span", null, name, React.createElement("small", {
    className: "num"
  }, React.createElement("b", {
    className: have < need ? 'down' : ''
  }, have.toLocaleString()), " / ", need)));
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-beat-quest-gear": "forge",
    className: `mhqg r${b.rarity}`
  }, React.createElement(BeatQuestGearStyle, null), React.createElement("div", {
    className: "mhqg-hd"
  }, React.createElement(ScreenHead, {
    title: "鍛冶場",
    onBack: onBack,
    backLabel: "持ち物へ",
    compact: true,
    right: React.createElement("span", {
      className: "mhqg-mat",
      "data-beat-quest-gear-shard": true
    }, mode === 'star' ? React.createElement(React.Fragment, null, BQG_STONE, React.createElement("b", {
      className: "num"
    }, st.mats.stone.toLocaleString())) : null, BQG_SHARD, React.createElement("b", {
      className: "num"
    }, st.mats.shard.toLocaleString()))
  })), React.createElement("div", {
    className: "mhqg-tabs",
    "data-beat-quest-gear-forge-tabs": true
  }, [['plus', '強化'], ['star', '進化'], ['limit', '限界突破'], ['inherit', '継承'], ['reroll', '作り直し']].map(([id, name]) => React.createElement("button", {
    key: id,
    type: "button",
    "data-beat-quest-gear-forge-tab": id,
    "aria-pressed": mode === id,
    onClick: () => {
      stop();
      setMode(id);
    }
  }, name))), React.createElement("div", {
    className: "mhqg-forge"
  }, React.createElement("div", {
    className: `mhqg-stage${star > 1 ? ' lit' : ''}`,
    "data-beat-quest-gear-stage": true
  }, React.createElement("p", {
    className: "cap"
  }, React.createElement("b", null, beatQuestItemName(it)), React.createElement("span", null, r.name, star > 1 ? `・★${star}` : '')), React.createElement(BeatQuestGearIcon, {
    baseId: b.id,
    className: result && result !== 'fail' ? 'pop' : '',
    key: flash ? flash.n : 0
  }), stamp ? React.createElement("i", {
    className: `res ${result === 'fail' ? 'fail' : 'ok'}`,
    "data-beat-quest-gear-result": result
  }, stamp) : null), mode === 'plus' ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mhqg-step"
  }, React.createElement("small", null, "強化"), React.createElement("span", {
    className: "num"
  }, "+", plus), !can ? null : max ? React.createElement("span", {
    className: "to"
  }, "これ以上は鍛えられない") : React.createElement(React.Fragment, null, React.createElement("span", null, "▶"), React.createElement("span", {
    className: "to num"
  }, "+", plus + 1))), React.createElement("div", {
    className: "mhqg-rows"
  }, rows.length ? rows.map(([k, label]) => React.createElement("div", {
    key: k
  }, React.createElement("span", null, label), React.createElement("b", {
    className: "num"
  }, "+", bqgPct(now[k]), "%", max ? null : React.createElement("em", {
    className: "up"
  }, " ▶ +", bqgPct(next[k]), "%")))) : React.createElement("div", null, React.createElement("span", null, "伸びる数字"), React.createElement("b", null, "なし"))), !can ? React.createElement("p", {
    className: "mhqg-warn"
  }, "この装備は、鍛えて伸びる数字を持っていない") : max ? null : React.createElement("div", {
    className: "mhqg-rate"
  }, React.createElement("span", null, "成功率"), React.createElement("b", {
    className: "num"
  }, rate >= 1 ? '必ず' : `${Math.round(rate * 100)}%`), React.createElement("p", null, rate >= 1 ? '失敗しない' : React.createElement(React.Fragment, null, "失敗しても失うのは", React.createElement("br", null), "かけら ", cost, " だけ"))), can && !max ? React.createElement("div", {
    className: "mhqg-mats"
  }, mat(BQG_SHARD, 'かけら', st.mats.shard, cost)) : null, can && !max && lack ? React.createElement("p", {
    className: "mhqg-warn"
  }, "かけらが ", cost - st.mats.shard, " 足りない(装備を分解するともらえる)") : null) : mode === 'star' ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mhqg-step"
  }, React.createElement("small", null, "進化"), React.createElement("span", {
    className: "num"
  }, "★", star), !can ? null : starMax ? React.createElement("span", {
    className: "to"
  }, "これ以上は進化しない") : React.createElement(React.Fragment, null, React.createElement("span", null, "▶"), React.createElement("span", {
    className: "to num"
  }, "★", star + 1))), React.createElement("div", {
    className: "mhqg-rows"
  }, can && !starMax ? React.createElement(React.Fragment, null, rows.map(([k, label]) => React.createElement("div", {
    key: k
  }, React.createElement("span", null, label, "(+0 の時)"), React.createElement("b", {
    className: "num"
  }, "+", bqgPct(beatQuestItemFx({
    ...it,
    plus: 0
  })[k]), "%", React.createElement("em", {
    className: "up"
  }, " ▶ +", bqgPct(evNext[k]), "%")))), React.createElement("div", null, React.createElement("span", null, "強化"), React.createElement("b", {
    className: "num"
  }, "+", plus, React.createElement("em", null, " ▶ +0(鍛え直せる)")))) : React.createElement("div", null, React.createElement("span", null, "伸びる数字"), React.createElement("b", null, can ? `★${star} が上限` : 'なし'))), can && !starMax && ecost ? React.createElement("div", {
    className: "mhqg-mats"
  }, mat(BQG_STONE, '進化の石', st.mats.stone, ecost.stone), mat(BQG_SHARD, 'かけら', st.mats.shard, ecost.shard)) : null, !can ? React.createElement("p", {
    className: "mhqg-warn"
  }, "この装備は、進化で伸びる数字を持っていない") : starMax ? null : plus < BEAT_QUEST_FORGE.plusMax ? React.createElement("p", {
    className: "mhqg-warn"
  }, "+", BEAT_QUEST_FORGE.plusMax, " まで鍛えると進化できる(いま +", plus, ")") : !evOk ? React.createElement("p", {
    className: "mhqg-warn"
  }, "素材が足りない(進化の石はボスが落とす)") : null) : mode === 'limit' ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mhqg-step"
  }, React.createElement("small", null, "限界突破"), it.lb ? React.createElement("span", {
    className: "to"
  }, "済み") : React.createElement(React.Fragment, null, React.createElement("span", null, "まだ"), React.createElement("span", null, "▶"), React.createElement("span", {
    className: "to"
  }, "済み"))), React.createElement("div", {
    className: "mhqg-rows"
  }, React.createElement("div", null, React.createElement("span", null, "刻印の枠"), React.createElement("b", {
    className: "num"
  }, it.lb ? '+1' : React.createElement(React.Fragment, null, "+0", React.createElement("em", {
    className: "up"
  }, " ▶ +1"))))), it.lb ? null : fodder ? React.createElement("div", {
    className: "mhqg-pair",
    "data-beat-quest-gear-fodder": true
  }, React.createElement(BeatQuestGearTile, {
    it: {
      ...fodder,
      lock: false
    }
  }), React.createElement("div", null, React.createElement("small", null, "重ねる装備(同じ物・1回だけ)"), React.createElement("b", null, beatQuestItemName(fodder), fodder.plus ? ` +${fodder.plus}` : ''), React.createElement("span", {
    className: "cost"
  }, "重ねた装備は消える"))) : React.createElement("p", {
    className: "mhqg-warn"
  }, "同じ装備がもう1つ要る(付けていない・鍵なしの物)")) : mode === 'inherit' ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mhqg-recv",
    "data-beat-quest-gear-inherit-to": true
  }, React.createElement("small", null, "受ける装備の刻印(空き枠 ", slotsN - insc.length, ")"), React.createElement("p", {
    className: "mhqg-chips"
  }, insc.map(x => inscChip(x, {
    hot: result === 'inherit' && flash.made === x.id
  })), give && giveOk({
    id: give
  }) ? inscChip(donor.insc.find(x => x.id === give), {
    hot: true
  }) : null, Array.from({
    length: Math.max(0, slotsN - insc.length - (give && giveOk({
      id: give
    }) ? 1 : 0))
  }, (_, i) => React.createElement("span", {
    key: `e${i}`,
    className: "none"
  }, "—")))), !free ? React.createElement("p", {
    className: "mhqg-warn"
  }, "刻印の空き枠が無い(限界突破で1つ増える)") : donor ? React.createElement("div", {
    className: "mhqg-pair",
    "data-beat-quest-gear-inherit-from": true
  }, React.createElement(BeatQuestGearTile, {
    it: donor,
    onClick: () => {
      setDonorUid('');
      setGiveId('');
    }
  }), React.createElement("div", null, React.createElement("small", null, "渡す装備 ・ 移す刻印を選ぶ"), React.createElement("b", null, beatQuestItemName(donor)), React.createElement("p", {
    className: "mhqg-chips"
  }, donor.insc.map(x => {
    const d = BEAT_QUEST_INSC_BY_ID[x.id];
    return React.createElement("button", {
      key: x.id,
      type: "button",
      "data-beat-quest-gear-inherit-insc": x.id,
      "aria-pressed": give === x.id,
      disabled: !giveOk(x),
      onClick: () => setGiveId(x.id),
      className: "num"
    }, d ? d.name : '', " +", x.v, "%");
  })))) : React.createElement("p", {
    className: "mhqg-note"
  }, "渡す装備を選ぶ(刻印を持つ・付けていない・鍵なしの物)"), free && donor ? React.createElement("p", {
    className: "mhqg-warn"
  }, "渡す装備「", beatQuestItemName(donor), "」は消える") : null, free && donor ? React.createElement("div", {
    className: "mhqg-mats"
  }, mat(BQG_SHARD, 'かけら', st.mats.shard, inhCost)) : null, free ? React.createElement("div", {
    className: "mhqg-list inner fit"
  }, donors.length ? React.createElement("div", {
    className: "mhqg-grid"
  }, donors.map(x => React.createElement(BeatQuestGearTile, {
    key: x.uid,
    "data-beat-quest-gear-uid": x.uid,
    it: x,
    on: donorUid === x.uid,
    onClick: () => {
      setDonorUid(x.uid);
      setGiveId('');
    }
  }))) : React.createElement("p", {
    className: "mhqg-none"
  }, "渡せる装備が無い")) : null) : React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mhqg-step"
  }, React.createElement("small", null, "作り直し"), React.createElement("span", {
    className: "to"
  }, rePick ? `${BEAT_QUEST_INSC_BY_ID[rePick].name} を別の刻印へ` : '刻印を1つ選ぶ')), insc.length ? React.createElement("div", {
    className: "mhqg-rows pick",
    "data-beat-quest-gear-reroll-rows": true
  }, insc.map(x => {
    const d = BEAT_QUEST_INSC_BY_ID[x.id];
    return React.createElement("button", {
      key: x.id,
      type: "button",
      "data-beat-quest-gear-reroll-insc": x.id,
      "aria-pressed": rePick === x.id,
      className: result === 'reroll' && flash.made === x.id ? 'hot' : '',
      onClick: () => {
        setReId(x.id);
        setReSure(false);
      }
    }, React.createElement("span", null, d ? d.name : ''), React.createElement("b", {
      className: "num"
    }, "+", x.v, "%"));
  })) : React.createElement("p", {
    className: "mhqg-warn"
  }, "この装備は刻印を持っていない"), insc.length ? React.createElement("div", {
    className: "mhqg-mats"
  }, mat(BQG_SHARD, 'かけら', st.mats.shard, reCost)) : null, rePick ? React.createElement("p", {
    className: "mhqg-warn"
  }, "選んだ刻印は消え、別の種類が付く(前には戻せない)") : null)), React.createElement("div", {
    className: "mhqg-ft"
  }, mode === 'plus' ? React.createElement(PlateButton, {
    "data-beat-quest-gear-enhance": true,
    disabled: !ok,
    onPointerDown: press,
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    onKeyDown: e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (ok) void beatQuestEnhanceGear(it.uid);
      }
    }
  }, "鍛える") : mode === 'star' ? React.createElement(PlateButton, {
    "data-beat-quest-gear-evolve": true,
    disabled: !evOk,
    onClick: () => void beatQuestEvolveGear(it.uid)
  }, "進化する") : mode === 'limit' ? React.createElement(PlateButton, {
    "data-beat-quest-gear-limit": true,
    disabled: !!it.lb || !fodder,
    onClick: () => void beatQuestLimitGear(it.uid)
  }, "限界突破する") : mode === 'inherit' ? React.createElement(PlateButton, {
    "data-beat-quest-gear-inherit": true,
    disabled: !inhOk,
    onClick: () => {
      void beatQuestInheritGear(donor.uid, give, it.uid);
      setDonorUid('');
      setGiveId('');
    }
  }, "継承する") : React.createElement(PlateButton, {
    "data-beat-quest-gear-reroll": true,
    disabled: !reOk,
    onClick: () => {
      if (!reSure) {
        setReSure(true);
        return;
      }
      void beatQuestRerollGear(it.uid, rePick);
      setReId('');
      setReSure(false);
    }
  }, reSure ? '本当に作り直す' : '作り直す')));
};
const BeatQuestGearFuse = ({
  st,
  onBack
}) => {
  const need = BEAT_QUEST_FORGE.fuseNeed;
  const [rar, setRar] = React.useState('N');
  const slots = beatQuestFuseSlots(rar);
  const [slot, setSlot] = React.useState(slots[0] || '');
  const [picks, setPicks] = React.useState([]);
  const [shown, setShown] = React.useState(0);
  React.useEffect(() => {
    setShown(st.forge && st.forge.n || 0);
  }, []);
  const worn = new Set(Object.values(st.loadout || {}).flatMap(v => Object.values(v)));
  const pool = st.gear.items.filter(it => it.rarity === rar && !it.lock && !worn.has(it.uid));
  const byUid = new Map(st.gear.items.map(it => [it.uid, it]));
  const chosen = picks.map(u => byUid.get(u)).filter(Boolean);
  const up = BEAT_QUEST_FORGE.fuseUp[rar],
    upR = BEAT_QUEST_RARITY_BY_ID[up];
  const made = st.forge && st.forge.result === 'fuse' && st.forge.n > shown && !chosen.length ? byUid.get(st.forge.uid) : null;
  const pickRar = id => {
    setRar(id);
    setPicks([]);
    const sl = beatQuestFuseSlots(id);
    setSlot(sl[0] || '');
  };
  const toggle = it => setPicks(picks.includes(it.uid) ? picks.filter(u => u !== it.uid) : picks.length < need ? [...picks, it.uid] : picks);
  const auto = () => {
    const cnt = {};
    pool.forEach(it => {
      cnt[it.base] = (cnt[it.base] || 0) + 1;
    });
    setPicks([...pool].filter(it => !it.plus && !(it.star > 1) && !it.lb).sort((a, c) => cnt[c.base] - cnt[a.base]).slice(0, need).map(it => it.uid));
  };
  const ok = chosen.length === need && !!slot && slots.includes(slot);
  const slotName = id => (BEAT_QUEST_GEAR_SLOTS.find(x => x.id === id) || {}).name || '';
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-beat-quest-gear": "fuse",
    className: "mhqg"
  }, React.createElement(BeatQuestGearStyle, null), React.createElement("div", {
    className: "mhqg-hd"
  }, React.createElement(ScreenHead, {
    title: "合成",
    onBack: onBack,
    backLabel: "持ち物へ",
    compact: true
  })), React.createElement("div", {
    className: "mhqg-forge"
  }, React.createElement("div", {
    className: `mhqg-stage r${made ? made.rarity : up}`,
    "data-beat-quest-gear-stage": true
  }, React.createElement("p", {
    className: "cap"
  }, React.createElement("b", null, made ? beatQuestItemName(made) : `${upR ? upR.name : ''}の箱`), React.createElement("span", null, made ? 'できた' : slotName(slot))), made ? React.createElement(BeatQuestGearIcon, {
    baseId: made.base,
    className: "pop",
    key: st.forge.n
  }) : BQG_BOX), React.createElement("div", {
    className: "mhqg-boxes",
    "data-beat-quest-gear-fuse-boxes": true
  }, Array.from({
    length: need
  }, (_, i) => chosen[i] ? React.createElement(BeatQuestGearTile, {
    key: i,
    it: {
      ...chosen[i],
      lock: false
    },
    onClick: () => toggle(chosen[i])
  }) : React.createElement("span", {
    key: i,
    className: "mhqg-tile empty"
  })), React.createElement("span", {
    className: "arrow"
  }, "▶"), React.createElement("span", {
    className: `mhqg-tile r${up}`,
    style: {
      display: 'block'
    }
  }, BQG_BOX)), React.createElement("div", {
    className: "mhqg-line"
  }, React.createElement("small", null, "入れるレア度"), React.createElement(SegSwitch, {
    "data-beat-quest-gear-fuse-rar": true,
    items: Object.keys(BEAT_QUEST_FORGE.fuseUp).map(id => ({
      id,
      label: BEAT_QUEST_RARITY_BY_ID[id].name
    })),
    value: rar,
    onChange: pickRar
  })), React.createElement("div", {
    className: "mhqg-line"
  }, React.createElement("small", null, "できる物の部位"), React.createElement(SegSwitch, {
    "data-beat-quest-gear-fuse-slot": true,
    items: slots.map(id => ({
      id,
      label: slotName(id)
    })),
    value: slot,
    onChange: setSlot
  })), React.createElement("div", {
    className: "mhqg-list inner"
  }, pool.length ? React.createElement("div", {
    className: "mhqg-grid"
  }, pool.map(it => React.createElement(BeatQuestGearTile, {
    key: it.uid,
    "data-beat-quest-gear-uid": it.uid,
    it: it,
    dim: !picks.includes(it.uid) && picks.length >= need,
    chk: picks.includes(it.uid),
    onClick: () => toggle(it)
  }))) : React.createElement("p", {
    className: "mhqg-none"
  }, "入れられる装備が無い(付けている物・鍵のある物は入れられない)"))), React.createElement("div", {
    className: "mhqg-ft two"
  }, React.createElement(PlateButton, {
    thin: true,
    "data-beat-quest-gear-fuse-auto": true,
    disabled: pool.length < need,
    onClick: auto
  }, "おまかせ"), React.createElement(PlateButton, {
    "data-beat-quest-gear-fuse-go": true,
    disabled: !ok,
    style: {
      flex: '1 1 auto'
    },
    onClick: () => {
      void beatQuestFuseGear(picks, slot);
      setPicks([]);
    }
  }, "合成する")));
};
const BeatQuestAwakePips = ({
  aw
}) => React.createElement("p", {
  className: "awk",
  "data-beat-quest-awake-pips": aw
}, "覚醒", Array.from({
  length: BEAT_QUEST_AWAKE_MAX
}, (_, i) => React.createElement("i", {
  key: i,
  className: i < aw ? 'on' : ''
})));
const BeatQuestMonArt = ({
  m
}) => {
  return React.createElement(BeatQuestBody, {
    m: m,
    size: 300,
    style: {
      maxWidth: '100%',
      maxHeight: '100%',
      objectFit: 'contain'
    }
  });
};
const BeatQuestAwakeScreen = ({
  st,
  m,
  who,
  onBack
}) => {
  const key = beatQuestMemberKey(m),
    c = beatQuestAwakenCheck(st.party, st.mats, key);
  const sp = beatQuestSpeciesOf(m.sp) || BEAT_QUEST_SPECIES.Mocchi,
    el = BEAT_QUEST_ELEMENTS[sp.el] || {};
  const [sure, setSure] = React.useState(false);
  const [shown, setShown] = React.useState(0);
  React.useEffect(() => {
    setShown(st.awake && st.awake.n || 0);
  }, []);
  const done = !!(st.awake && st.awake.key === key && st.awake.n > shown);
  const now = beatQuestMemberStats({
      ...m,
      aw: c.aw
    }),
    next = c.cost ? beatQuestMemberStats({
      ...m,
      aw: c.aw + 1
    }) : null;
  const pct = aw => Math.round(BEAT_QUEST_AWAKE.up * aw * 100);
  const go = () => {
    if (!c.ok) return;
    if (!sure) {
      setSure(true);
      return;
    }
    setSure(false);
    void beatQuestAwakenMember(key);
  };
  const wk = beatQuestNormalizeWeekly(st.weekly, beatQuestWeekKey());
  const left = k => Math.max(0, BEAT_QUEST_AWAKE_WEEKLY[k] - wk[k]);
  const mat = (icon, name, have, need, k, from) => React.createElement("div", null, icon, React.createElement("span", null, name, React.createElement("small", {
    className: "num"
  }, React.createElement("b", {
    className: have < need ? 'down' : ''
  }, have.toLocaleString()), " / ", need), React.createElement("small", {
    className: "wk",
    "data-beat-quest-awake-week": k
  }, left(k) > 0 ? `今週あと${left(k)}(${from})` : '今週の分は受け取り済み')));
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-beat-quest-gear": "awake",
    className: "mhqg"
  }, React.createElement(BeatQuestGearStyle, null), React.createElement("div", {
    className: "mhqg-hd"
  }, React.createElement(ScreenHead, {
    title: "覚醒",
    onBack: onBack,
    backLabel: "装備へ",
    compact: true
  })), who, React.createElement("div", {
    className: `mhqg-hero a${c.aw}`,
    "data-beat-quest-awake-hero": c.aw
  }, React.createElement("img", {
    className: "bg",
    src: "images/story-bg/forest_night.jpg",
    alt: "",
    draggable: false
  }), React.createElement("div", {
    className: `mon${done ? ' pop' : ''}`,
    key: done ? st.awake.n : 0
  }, React.createElement(BeatQuestMonArt, {
    m: m
  })), React.createElement(BeatQuestAwakePips, {
    aw: c.aw
  }), React.createElement("p", {
    className: "type"
  }, el.label || '', React.createElement("b", {
    className: "num"
  }, "Lv.", c.lv)), done ? React.createElement("i", {
    className: "res",
    "data-beat-quest-awake-result": true
  }, "覚醒") : null), React.createElement("div", {
    className: "mhqg-awake"
  }, React.createElement("div", {
    className: "mhqg-step",
    "data-beat-quest-awake-step": true
  }, React.createElement("small", null, "全部の能力"), React.createElement("span", {
    className: "num"
  }, "+", pct(c.aw), "%"), c.cost ? React.createElement(React.Fragment, null, React.createElement("span", null, "▶"), React.createElement("span", {
    className: "to num"
  }, "+", pct(c.aw + 1), "%")) : React.createElement("span", {
    className: "to"
  }, "これ以上は覚醒しない")), React.createElement("div", {
    className: "mhqg-rows"
  }, React.createElement("div", null, React.createElement("span", null, "今の Lv"), React.createElement("b", {
    className: "num"
  }, c.cost ? `${c.lv}(覚醒は Lv${c.need} から)` : c.lv)), React.createElement("div", null, React.createElement("span", null, "攻撃"), React.createElement("b", {
    className: "num"
  }, now.atk.toLocaleString(), next ? React.createElement("em", {
    className: "up"
  }, " ▶ ", next.atk.toLocaleString()) : null)), React.createElement("div", null, React.createElement("span", null, "体力"), React.createElement("b", {
    className: "num"
  }, now.hp.toLocaleString(), next ? React.createElement("em", {
    className: "up"
  }, " ▶ ", next.hp.toLocaleString()) : null))), c.cost ? React.createElement("div", {
    className: "mhqg-mats",
    "data-beat-quest-awake-mats": true
  }, mat(BQG_SOUL, '覚醒の魂', st.mats.soul, c.cost.soul, 'soul', 'ボス'), mat(BQG_KEEPER, '番人の石', st.mats.keeper, c.cost.keeper, 'keeper', '回廊')) : null, React.createElement("p", {
    className: c.why === 'lv' || c.why === 'mats' ? 'mhqg-warn' : 'mhqg-note',
    "data-beat-quest-awake-why": c.why
  }, c.why === 'max' ? '覚醒の段はここまで' : c.why === 'lv' ? `Lv.${c.need} になると覚醒できる` : c.why === 'mats' ? '素材が足りない(魂は今週のボス・石は無限回廊の20階)' : sure ? '素材は戻らない。もう一度押すと覚醒する' : '素材を使って全部の能力を上げる')), React.createElement("div", {
    className: "mhqg-ft"
  }, React.createElement(PlateButton, {
    "data-beat-quest-awake-go": true,
    disabled: !c.ok,
    onClick: go
  }, sure && c.ok ? '本当に覚醒する' : '覚醒する')));
};
const BeatQuestGearScreen = ({
  st,
  onBack
}) => {
  const [slot, setSlot] = React.useState(0);
  const [view, setView] = React.useState('loadout');
  const [pick, setPick] = React.useState('');
  const [tab, setTab] = React.useState('all');
  const [detail, setDetail] = React.useState('');
  const [filter, setFilter] = React.useState(BQG_FILTER_NONE);
  const [filterOpen, setFilterOpen] = React.useState(false);
  const [forge, setForge] = React.useState('');
  const [salv, setSalv] = React.useState(null);
  const [salvSure, setSalvSure] = React.useState(false);
  const [diff, setDiff] = React.useState(null);
  const wide = useBqgWide();
  const party = st.party,
    m = party.members[slot] || party.members[0],
    key = beatQuestMemberKey(m);
  const gc = typeof BEAT_GEAR_COMMON !== 'undefined' ? BEAT_GEAR_COMMON.get() : null;
  const slotDefs = gc ? BEAT_GEAR_SLOTS : BEAT_QUEST_GEAR_SLOTS;
  const loQ = gc ? beatGearQuestLoadoutOf(gc) : st.loadout || {};
  const mine = loQ[key] || {};
  const mineAll = gc ? (gc.loadout.quest || {})[key] || {} : mine;
  const gcByUid = gc ? new Map(gc.gear.items.map(it => [it.uid, it])) : null;
  const byUid = new Map(st.gear.items.map(it => [it.uid, it]));
  const slotOf = it => gc ? beatGearSlotOf({
    ...it,
    from: 'quest'
  }) : BEAT_QUEST_GEAR_BY_ID[it.base].slot;
  const eq = beatQuestMemberEquipFx({
    gear: st.gear,
    loadout: st.loadout,
    weapons: st.weapons,
    wield: st.wield,
    sub: st.wsub,
    ...(gc ? {
      common: gc
    } : {})
  }, key, m.sp);
  const fx = eq.fx,
    stats = bqgStatsOf(m, fx);
  const seen = new Set(st.ui.seen);
  const ownerSp = uid => {
    const k = Object.keys(loQ).find(x => Object.values(loQ[x]).includes(uid));
    const mm = k ? party.members.find(x => beatQuestMemberKey(x) === k) : null;
    return mm ? mm.sp : '';
  };
  const curBaseOf = slotId => {
    const it = byUid.get(mine[slotId]);
    return it ? BEAT_QUEST_GEAR_BY_ID[it.base] : null;
  };
  const before = React.useRef(null);
  React.useEffect(() => {
    if (!before.current || before.current.key !== key) return;
    const p = before.current.stats;
    before.current = null;
    setDiff({
      atk: stats.atk - p.atk,
      def: stats.def - p.def,
      hp: stats.hp - p.hp,
      speed: stats.speed - p.speed
    });
  }, [st.loadout]);
  const equip = uid => {
    before.current = {
      key,
      stats
    };
    if (pick === 'weapon' && eq.wpn) void beatQuestWield(key, null);
    void (gc ? beatQuestEquip5(key, pick, uid) : beatQuestEquip(key, pick, uid));
    if (uid) void beatQuestUiPatch({
      seen: [uid]
    });
  };
  const myW = (st.weapons && st.weapons.items || []).filter(w => w.sp === m.sp);
  const wieldTo = uid => {
    before.current = {
      key,
      stats
    };
    void beatQuestWield(key, uid);
  };
  const subIdx = /^sub[0-2]$/.test(pick) ? Number(pick.slice(3)) : -1;
  const subCur = subIdx >= 0 ? eq.subs[subIdx] || null : null;
  const subTo = (uid, flow) => {
    before.current = {
      key,
      stats
    };
    void beatQuestWieldSub(key, subIdx, uid, flow);
  };
  const pickSlot = id => {
    setDiff(null);
    setPick(pick === id ? '' : id);
  };
  const who = React.createElement("div", {
    className: "mhqg-who",
    "data-beat-quest-gear-who": true
  }, party.members.map((x, i) => React.createElement("button", {
    key: i,
    type: "button",
    "aria-pressed": i === slot,
    onClick: () => {
      setSlot(i);
      setDiff(null);
    }
  }, React.createElement(BeatQuestFace, {
    m: x
  }), React.createElement("span", null, x.name || beatQuestMonName(x.sp), React.createElement("small", {
    className: "num"
  }, "Lv.", beatQuestLevelOf(x.exp, x.aw).lv)))));
  const detailIt = detail ? byUid.get(detail) : null;
  const detailNode = detailIt ? React.createElement(BeatQuestGearDetail, {
    st: st,
    it: detailIt,
    m: m,
    onClose: () => setDetail(''),
    onForge: view === 'inv' ? uid => {
      setForge(uid);
      setView('forge');
    } : null
  }) : null;
  if (view === 'forge' && byUid.get(forge)) return React.createElement(BeatQuestGearForge, {
    st: st,
    it: byUid.get(forge),
    onBack: () => setView('inv')
  });
  if (view === 'fuse') return React.createElement(BeatQuestGearFuse, {
    st: st,
    onBack: () => setView('inv')
  });
  if (view === 'codex') return React.createElement(BeatQuestGearCodex, {
    st: st,
    onBack: () => setView('inv')
  });
  if (view === 'awake') return React.createElement(BeatQuestAwakeScreen, {
    key: key,
    st: st,
    m: m,
    who: who,
    onBack: () => setView('loadout')
  });
  if (view === 'inv') {
    const newIn = id => st.gear.items.filter(it => !seen.has(it.uid) && (id === 'all' || slotOf(it) === id)).length;
    const allW = gc ? st.weapons && st.weapons.items || [] : [];
    const cntIn = id => st.gear.items.filter(it => id === 'all' || slotOf(it) === id).length + (id === 'weapon' ? allW.length : 0);
    const worn = new Set(Object.values(loQ).flatMap(v => Object.values(v)));
    const inTab = it => tab === 'all' || slotOf(it) === tab;
    const hitCount = f => st.gear.items.filter(it => inTab(it) && bqgFilterHit(f, it, worn, seen)).length;
    const list = bqgSorted(st.gear.items.filter(it => inTab(it) && bqgFilterHit(filter, it, worn, seen)), st.ui.sort);
    const fCount = bqgFilterCount(filter);
    const canSalv = it => !it.lock && !worn.has(it.uid);
    const salvList = salv ? st.gear.items.filter(it => salv.has(it.uid) && canSalv(it)) : [];
    const salvGain = salvList.reduce((a, it) => a + beatQuestSalvageGain(it), 0),
      salvRare = salvList.some(it => it.rarity === 'R' || it.rarity === 'L');
    const salvPick = ids => {
      setSalvSure(false);
      setSalv(new Set(st.gear.items.filter(it => canSalv(it) && !it.plus && ids.includes(it.rarity)).map(it => it.uid)));
    };
    const salvToggle = it => {
      if (!canSalv(it)) return;
      const n = new Set(salv);
      if (n.has(it.uid)) n.delete(it.uid);else n.add(it.uid);
      setSalvSure(false);
      setSalv(n);
    };
    const salvGo = () => {
      if (salvRare && !salvSure) {
        setSalvSure(true);
        return;
      }
      void beatQuestSalvageGear(salvList.map(it => it.uid));
      setSalv(null);
      setSalvSure(false);
    };
    const leave = () => {
      void beatQuestUiPatch({
        seen: st.gear.items.map(it => it.uid)
      });
      setView('loadout');
    };
    return React.createElement("div", {
      "data-mh-screen": true,
      "data-beat-quest-gear": "inv",
      className: "mhqg"
    }, React.createElement(BeatQuestGearStyle, null), React.createElement("div", {
      className: "mhqg-hd"
    }, React.createElement(ScreenHead, {
      title: salv ? 'まとめて分解' : '持ち物',
      onBack: salv ? () => {
        setSalv(null);
        setSalvSure(false);
      } : leave,
      backLabel: salv ? '持ち物へ' : '装備へ',
      compact: true,
      right: salv ? null : React.createElement(ChipButton, {
        "data-beat-quest-gear-codex-open": true,
        onClick: () => setView('codex')
      }, "図鑑")
    })), React.createElement("div", {
      className: "mhqg-tabs",
      "data-beat-quest-gear-tabs": true
    }, [{
      id: 'all',
      name: '全部'
    }, ...slotDefs].map(g => {
      const n = newIn(g.id);
      return React.createElement("button", {
        key: g.id,
        type: "button",
        "aria-pressed": tab === g.id,
        onClick: () => setTab(g.id)
      }, g.name, React.createElement("small", {
        className: "num"
      }, cntIn(g.id)), n ? React.createElement("i", {
        className: "num"
      }, n) : null);
    })), salv ? React.createElement("div", {
      className: "mhqg-quick",
      "data-beat-quest-gear-salv-quick": true
    }, React.createElement(ChipButton, {
      "data-beat-quest-gear-salv-n": true,
      onClick: () => salvPick(['N'])
    }, "ふつう全部"), React.createElement(ChipButton, {
      "data-beat-quest-gear-salv-u": true,
      onClick: () => salvPick(['N', 'U'])
    }, "レア以下"), React.createElement("span", {
      className: "note"
    }, "鍵と装備中は残る")) : React.createElement(React.Fragment, null, React.createElement("div", {
      className: "mhqg-quick"
    }, React.createElement(SegSwitch, {
      "data-beat-quest-gear-sort": true,
      items: BQG_SORT_ITEMS,
      value: st.ui.sort,
      onChange: id => void beatQuestUiPatch({
        sort: id
      })
    }), React.createElement("div", {
      className: "tools"
    }, React.createElement("span", {
      className: "cnt num"
    }, st.gear.items.length, "/", BEAT_QUEST_GEAR_MAX), React.createElement(ChipButton, {
      "data-beat-quest-gear-filter-open": true,
      className: fCount ? 'on' : '',
      onClick: () => setFilterOpen(true)
    }, "絞り込み", fCount ? ` ${fCount}` : ''))), fCount ? React.createElement("div", {
      className: "mhqg-active",
      "data-beat-quest-gear-filter-active": true
    }, filter.insc.length ? React.createElement(ChipButton, {
      onClick: () => setFilter({
        ...filter,
        insc: []
      })
    }, BEAT_QUEST_INSCS.filter(x => filter.insc.includes(x.id)).map(x => x.name).join('・'), React.createElement("span", {
      className: "x"
    }, "✕")) : null, filter.rar.length ? React.createElement(ChipButton, {
      onClick: () => setFilter({
        ...filter,
        rar: []
      })
    }, BEAT_QUEST_RARITIES.filter(r => filter.rar.includes(r.id)).map(r => r.name).join('・'), React.createElement("span", {
      className: "x"
    }, "✕")) : null, BQG_FILTER_FLAGS.filter(([k]) => filter[k]).map(([k, label]) => React.createElement(ChipButton, {
      key: k,
      onClick: () => setFilter({
        ...filter,
        [k]: false
      })
    }, label, React.createElement("span", {
      className: "x"
    }, "✕"))), React.createElement("span", {
      className: "cnt num"
    }, list.length, "個")) : null), React.createElement("div", {
      className: "mhqg-list"
    }, tab === 'weapon' && allW.length && !salv ? React.createElement("div", {
      className: "mhqg-grid",
      "data-beat-quest-gear-inv-weapons": true
    }, bqgWeaponsSorted(allW).map(w => {
      const at = party.members.findIndex(x => x.sp === w.sp);
      return React.createElement(BeatQuestWeaponTile, {
        key: w.uid,
        "data-beat-quest-gear-inv-weapon": w.uid,
        w: w,
        who: true,
        dim: at < 0,
        on: !!eq.wpn && eq.wpn.uid === w.uid,
        onClick: () => {
          if (at < 0) return;
          void beatQuestUiPatch({
            seen: st.gear.items.map(it => it.uid)
          });
          setSlot(at);
          setDiff(null);
          setPick('weapon');
          setView('loadout');
        }
      });
    })) : null, tab === 'weapon' && allW.length && !salv ? React.createElement("p", {
      className: "mhqg-none",
      "data-beat-quest-gear-inv-weapon-note": true
    }, "押すと、そのモンスターの武器の枠へ(暗いのは隊にいないモンスター)") : null, list.length ? React.createElement("div", {
      className: "mhqg-grid"
    }, list.map(it => React.createElement(BeatQuestGearTile, {
      key: it.uid,
      "data-beat-quest-gear-item": it.base,
      "data-beat-quest-gear-uid": it.uid,
      it: it,
      owner: ownerSp(it.uid),
      cmp: salv || mine[slotOf(it)] === it.uid ? 0 : bqgCmp(it, byUid.get(mine[slotOf(it)])),
      isNew: !salv && !seen.has(it.uid),
      dim: !!salv && !canSalv(it),
      chk: !!salv && salv.has(it.uid) && canSalv(it),
      onClick: () => {
        if (salv) {
          salvToggle(it);
          return;
        }
        setDetail(it.uid);
        void beatQuestUiPatch({
          seen: [it.uid]
        });
      }
    }))) : tab === 'weapon' && allW.length ? null : React.createElement("p", {
      className: "mhqg-none"
    }, fCount ? '当てはまる装備が無い' : 'まだ無い。クエストの落とし物で手に入る')), salv ? React.createElement("div", {
      className: "mhqg-ft two",
      "data-beat-quest-gear-salv-ft": true
    }, React.createElement("span", {
      className: "gain"
    }, React.createElement("span", {
      className: "num"
    }, salvList.length, "個"), " ▶ ", BQG_SHARD, React.createElement("b", {
      className: "num"
    }, "+", salvGain)), React.createElement(PlateButton, {
      tone: "danger",
      "data-beat-quest-gear-salv-go": true,
      disabled: !salvList.length,
      onClick: salvGo
    }, salvSure ? '本当に分解する' : '分解する')) : React.createElement("div", {
      className: "mhqg-ft two"
    }, React.createElement("span", {
      className: "gain",
      "data-beat-quest-gear-shard": true
    }, BQG_SHARD, React.createElement("b", {
      className: "num"
    }, st.mats.shard.toLocaleString())), React.createElement(PlateButton, {
      thin: true,
      "data-beat-quest-gear-fuse-open": true,
      disabled: !st.gear.items.length,
      onClick: () => setView('fuse')
    }, "合成"), React.createElement(PlateButton, {
      thin: true,
      "data-beat-quest-gear-salv-open": true,
      disabled: !st.gear.items.length,
      onClick: () => {
        setSalv(new Set());
        setSalvSure(false);
      }
    }, "まとめて分解")), filterOpen ? React.createElement(BeatQuestGearFilter, {
      value: filter,
      count: hitCount,
      onApply: setFilter,
      onClose: () => setFilterOpen(false)
    }) : null, detailNode);
  }
  const pickSlotDef = slotDefs.find(g => g.id === pick);
  const pickItems = pick ? bqgSorted(st.gear.items.filter(it => slotOf(it) === pick), 'power') : [];
  const pickCur = pick ? curBaseOf(pick) : null;
  const setsOn = gc ? bqgSetsOn5(mine, byUid) : beatQuestSetsOn(st.loadout, st.gear, key);
  const subsNode = gc ? React.createElement("div", {
    className: "mhqg-subs",
    "data-beat-quest-gear-subs": true
  }, Array.from({
    length: BEAT_QUEST_SUB.max
  }, (_, i) => {
    const x = eq.subs[i];
    const t = x ? beatQuestSubTech(x.w, x.s) : null;
    return React.createElement("figure", {
      key: i,
      className: x ? `r${x.w.rarity}` : ''
    }, React.createElement("figcaption", null, "サブ", i + 1), x ? React.createElement(BeatQuestWeaponTile, {
      "data-beat-quest-gear-sub": i,
      w: x.w,
      on: pick === `sub${i}`,
      onClick: () => pickSlot(`sub${i}`)
    }) : React.createElement("button", {
      type: "button",
      className: "mhqg-tile empty",
      "data-beat-quest-gear-sub": i,
      "aria-pressed": pick === `sub${i}`,
      "aria-label": `サブ${i + 1}を選ぶ`,
      onClick: () => pickSlot(`sub${i}`)
    }), React.createElement("p", null, x ? beatQuestWeaponName(x.w) : 'なし'), React.createElement("b", {
      className: "pv"
    }, t ? `${x.s === 'u' ? '②' : '①'}${t.name}` : ''));
  })) : null;
  const subsAside = !!(subsNode && wide && !pick);
  const dnum = (v, unit = '') => diff && v ? React.createElement("em", {
    className: `num ${v > 0 ? 'up' : 'down'}`
  }, v > 0 ? '▲' : '▼', Math.abs(v), unit) : React.createElement("em", null);
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-beat-quest-gear": "loadout",
    className: "mhqg"
  }, React.createElement(BeatQuestGearStyle, null), React.createElement("div", {
    className: "mhqg-hd"
  }, React.createElement(ScreenHead, {
    title: "装備",
    onBack: onBack,
    backLabel: "クエストへ",
    compact: true,
    right: React.createElement(ChipButton, {
      "data-beat-quest-gear-inv-open": true,
      onClick: () => {
        setPick('');
        setDiff(null);
        setView('inv');
      }
    }, "持ち物 ", st.gear.items.length, "/", BEAT_QUEST_GEAR_MAX)
  })), who, React.createElement("div", {
    className: `mhqg-hero${pick ? ' short' : ''} a${m.aw || 0}`,
    "data-beat-quest-gear-hero": true
  }, React.createElement("img", {
    className: "bg",
    src: "images/story-bg/forest_night.jpg",
    alt: "",
    draggable: false
  }), React.createElement("div", {
    className: "mon"
  }, React.createElement(BeatQuestBody, {
    m: m,
    size: 300,
    style: {
      maxWidth: '100%',
      maxHeight: '100%',
      objectFit: 'contain'
    }
  })), React.createElement("p", {
    className: "type"
  }, (BEAT_QUEST_ELEMENTS[beatQuestMemberStats(m).el] || {}).label || '', React.createElement("b", {
    className: "num"
  }, "Lv.", stats.lv)), pick ? null : React.createElement(BeatQuestAwakePips, {
    aw: m.aw || 0
  }), pick ? null : React.createElement(ChipButton, {
    className: "go",
    "data-beat-quest-awake-open": true,
    onClick: () => {
      setDiff(null);
      setView('awake');
    }
  }, "覚醒")), React.createElement("div", {
    className: "mhqg-stats",
    "data-beat-quest-gear-stats": true
  }, React.createElement("div", null, React.createElement("span", null, "攻撃"), React.createElement("b", {
    className: "num"
  }, stats.atk.toLocaleString()), dnum(diff && diff.atk)), React.createElement("div", null, React.createElement("span", null, "防御"), React.createElement("b", {
    className: "num"
  }, stats.def.toLocaleString()), dnum(diff && diff.def)), React.createElement("div", null, React.createElement("span", null, "体力"), React.createElement("b", {
    className: "num"
  }, stats.hp.toLocaleString()), dnum(diff && diff.hp)), React.createElement("div", null, React.createElement("span", null, "素早さ"), React.createElement("b", {
    className: "num"
  }, stats.speed), dnum(diff && diff.speed))), React.createElement("div", {
    className: `mhqg-slots${gc ? ' five' : ''}`,
    "data-beat-quest-gear-slots": true
  }, slotDefs.map(g => {
    const it = byUid.get(mine[g.id]);
    const b = it ? BEAT_QUEST_GEAR_BY_ID[it.base] : null;
    const lit = !!(b && b.set && setsOn.some(x => x.id === b.set && x.n >= 2));
    const wpn = g.id === 'weapon' ? eq.wpn : null;
    const dIt = gc && !it && !wpn ? gcByUid.get(mineAll[g.id]) : null;
    const db = dIt ? beatGearBaseOf(dIt) : null;
    const pv = gc && g.id !== 'weapon' && it ? beatGearPassiveOf({
      ...it,
      from: 'quest'
    }) : null;
    const rar = wpn ? wpn.rarity : b ? b.rarity : dIt ? dIt.rarity : '';
    return React.createElement(React.Fragment, {
      key: g.id
    }, React.createElement("figure", {
      className: `${rar ? `r${rar}` : ''}${lit && !wpn ? ' set' : ''}`
    }, React.createElement("figcaption", null, g.name), wpn ? React.createElement(BeatQuestWeaponTile, {
      "data-beat-quest-gear-slot": g.id,
      "data-beat-quest-gear-wield": wpn.uid,
      w: wpn,
      on: pick === g.id,
      onClick: () => pickSlot(g.id)
    }) : it ? React.createElement(BeatQuestGearTile, {
      "data-beat-quest-gear-slot": g.id,
      it: it,
      on: pick === g.id,
      onClick: () => pickSlot(g.id)
    }) : dIt ? React.createElement("button", {
      type: "button",
      "data-beat-quest-gear-slot": g.id,
      className: `mhqg-tile r${dIt.rarity}`,
      "aria-pressed": pick === g.id,
      "aria-label": db ? db.name : g.name,
      onClick: () => pickSlot(g.id)
    }, React.createElement(BeatQuestGearIcon, {
      baseId: ""
    })) : React.createElement("button", {
      type: "button",
      "data-beat-quest-gear-slot": g.id,
      className: "mhqg-tile empty",
      "aria-pressed": pick === g.id,
      "aria-label": `${g.name}を選ぶ`,
      onClick: () => pickSlot(g.id)
    }), React.createElement("p", null, wpn ? beatQuestWeaponName(wpn) : b ? b.name : db ? db.name : 'なし'), gc ? React.createElement("b", {
      className: "pv",
      "data-beat-quest-gear-passive": pv ? pv.id : ''
    }, wpn ? '武器' : pv ? pv.name : '') : null), g.id === 'weapon' && !wide ? subsNode : null);
  }), wide && pick && subsNode ? subsNode : null, setsOn.length ? React.createElement("div", {
    className: "mhqg-set",
    "data-beat-quest-gear-set": true
  }, setsOn.map(x => React.createElement("span", {
    key: x.id,
    className: x.n >= 2 ? 'on' : ''
  }, x.name, " ", React.createElement("b", {
    className: "num"
  }, x.n, "/", x.max)))) : null), subsAside ? subsNode : null, subIdx >= 0 ? React.createElement("div", {
    className: "mhqg-pick",
    "data-beat-quest-gear-pick": pick
  }, React.createElement("div", {
    className: "tools"
  }, React.createElement("b", null, "サブ", subIdx + 1, "を選ぶ"), subCur ? React.createElement(ChipButton, {
    "data-beat-quest-gear-sub-off": true,
    onClick: () => subTo(null, 'n')
  }, "外す") : null, React.createElement(ChipButton, {
    onClick: () => {
      setPick('');
      setDiff(null);
    }
  }, "たたむ")), subCur ? React.createElement("div", {
    className: `mhqg-now r${subCur.w.rarity}`,
    "data-beat-quest-gear-sub-now": true
  }, React.createElement("b", null, beatQuestWeaponName(subCur.w)), React.createElement(SegSwitch, {
    "data-beat-quest-gear-sub-flow": true,
    items: BEAT_QUEST_SUB.slots.map(f => {
      const t = beatQuestWeaponTechOf(subCur.w, f);
      return {
        id: f,
        label: `${f === 'u' ? '②' : '①'}${t ? t.name : ''}`
      };
    }),
    value: subCur.s,
    onChange: f => subTo(subCur.w.uid, f)
  })) : React.createElement("div", {
    className: "mhqg-now"
  }, React.createElement("b", null, "なし"), React.createElement("span", null, "サブのわざは①か②から1つ")), myW.filter(w => !eq.wpn || w.uid !== eq.wpn.uid).length ? React.createElement("div", {
    className: "mhqg-grid"
  }, myW.filter(w => !eq.wpn || w.uid !== eq.wpn.uid).map(w => React.createElement(BeatQuestWeaponTile, {
    key: w.uid,
    "data-beat-quest-gear-weapon": w.uid,
    w: w,
    on: !!subCur && subCur.w.uid === w.uid,
    onClick: () => subTo(w.uid, subCur ? subCur.s : 'n')
  }))) : React.createElement("p", {
    className: "mhqg-none"
  }, "このモンスターの武器はまだ無い。クエストの落とし物で手に入る")) : pick && pickSlotDef ? React.createElement("div", {
    className: "mhqg-pick",
    "data-beat-quest-gear-pick": pick
  }, React.createElement("div", {
    className: "tools"
  }, React.createElement("b", null, pickSlotDef.name, "を選ぶ"), pick === 'weapon' && eq.wpn ? React.createElement(ChipButton, {
    "data-beat-quest-gear-unwield": true,
    onClick: () => wieldTo(null)
  }, "外す") : mine[pick] ? React.createElement(ChipButton, {
    "data-beat-quest-gear-off": true,
    onClick: () => equip(null)
  }, "外す") : null, React.createElement(ChipButton, {
    onClick: () => {
      setPick('');
      setDiff(null);
    }
  }, "たたむ")), pick === 'weapon' && eq.wpn ? React.createElement("div", {
    className: `mhqg-now r${eq.wpn.rarity}`
  }, React.createElement("b", null, beatQuestWeaponName(eq.wpn)), React.createElement("span", null, beatQuestWeaponTechs(eq.wpn).map(t => t.name).join('・'))) : React.createElement("div", {
    className: `mhqg-now${pickCur ? ` r${pickCur.rarity}` : ''}`
  }, React.createElement("b", null, pickCur ? pickCur.name : 'なし'), React.createElement("span", null, pickCur ? pickCur.gain : '—'), React.createElement("span", {
    className: "cost"
  }, pickCur && pickCur.cost ? pickCur.cost : '')), pick === 'weapon' && gc && myW.length ? React.createElement("div", {
    className: "mhqg-grid",
    "data-beat-quest-gear-wield-list": true
  }, myW.map(w => React.createElement(BeatQuestWeaponTile, {
    key: w.uid,
    "data-beat-quest-gear-weapon": w.uid,
    w: w,
    on: !!eq.wpn && eq.wpn.uid === w.uid,
    onClick: () => wieldTo(w.uid)
  }))) : null, pickItems.length ? React.createElement("div", {
    className: "mhqg-grid"
  }, pickItems.map(it => React.createElement(BeatQuestGearTile, {
    key: it.uid,
    "data-beat-quest-gear-item": it.base,
    it: it,
    on: mine[pick] === it.uid && !(pick === 'weapon' && eq.wpn),
    owner: ownerSp(it.uid) === m.sp && mine[pick] === it.uid ? '' : ownerSp(it.uid),
    cmp: mine[pick] === it.uid ? 0 : bqgCmp(it, byUid.get(mine[pick])),
    isNew: !seen.has(it.uid),
    onClick: () => equip(it.uid)
  }))) : React.createElement("p", {
    className: "mhqg-none"
  }, "この枠の装備はまだ無い。クエストの落とし物で手に入る")) : React.createElement("div", {
    className: "mhqg-ft"
  }, React.createElement(PlateButton, {
    "data-beat-quest-gear-auto": true,
    disabled: !st.gear.items.length,
    onClick: () => {
      before.current = {
        key,
        stats
      };
      void (gc ? beatQuestEquipAuto5(key) : beatQuestEquipAuto(key));
    }
  }, "おすすめで付ける")), detailNode);
};
const BEAT_GEAR_COMMON_KEY = 'mh_gear_common_v1';
const BEAT_GEAR_COMMON_LOADOUT_KEY = 'mh_gear_common_loadout_v1';
const BEAT_GEAR_COMMON_CODEX_KEY = 'mh_gear_common_book_v1';
const BEAT_GEAR_COMMON_MIGRATED_KEY = 'mh_gear_common_migrated_v1';
const BEAT_GEAR_OLD_KEYS = Object.freeze({
  dGear: 'mh_rhythm_dungeon_gear_v1',
  dLoadout: 'mh_rhythm_dungeon_loadout_v1',
  dCodex: 'mh_rhythm_dungeon_collection_v1',
  dRun: 'mh_rhythm_dungeon_run_v1',
  qGear: 'mh_beat_quest_gear_v1',
  qLoadout: 'mh_beat_quest_loadout_v1',
  qCodex: 'mh_beat_quest_gear_book_v1',
  qMats: 'mh_beat_quest_mats_v1'
});
const beatGearCommonOn = () => typeof beatQuestOpen === 'function' && beatQuestOpen() === true;
const BEAT_GEAR_SLOTS = Object.freeze([Object.freeze({
  id: 'weapon',
  name: '武器',
  battle: true,
  play: false
}), Object.freeze({
  id: 'arm',
  name: '腕',
  battle: true,
  play: true
}), Object.freeze({
  id: 'chest',
  name: '胸',
  battle: true,
  play: true
}), Object.freeze({
  id: 'charm',
  name: 'お守り',
  battle: true,
  play: true
}), Object.freeze({
  id: 'inst',
  name: '楽器',
  battle: true,
  play: false
})]);
const BEAT_GEAR_SLOT_IDS = Object.freeze(BEAT_GEAR_SLOTS.map(s => s.id));
const BEAT_GEAR_PLAY_SLOTS = Object.freeze(['arm', 'chest', 'charm']);
const BEAT_GEAR_QUEST_SLOT_MOVE = Object.freeze({
  gamble_ring: 'arm',
  mu_horn: 'charm',
  cursed_mask: 'chest',
  heavy_shield: 'chest',
  stone_pendant: 'chest',
  plain_sword: 'arm',
  combo_gauntlet: 'arm',
  drum_stick: 'arm'
});
const BEAT_GEAR_RARITIES = Object.freeze([Object.freeze({
  id: 'N',
  name: 'ふつう',
  color: '#e2e8f0'
}), Object.freeze({
  id: 'U',
  name: 'レア',
  color: '#60a5fa'
}), Object.freeze({
  id: 'R',
  name: 'エピック',
  color: '#c084fc'
}), Object.freeze({
  id: 'L',
  name: '伝説',
  color: '#fb923c'
})]);
const BEAT_GEAR_RARITY_BY_ID = Object.freeze(Object.fromEntries(BEAT_GEAR_RARITIES.map(r => [r.id, r])));
const BEAT_GEAR_RARITY_IDX = Object.freeze({
  N: 0,
  U: 1,
  R: 2,
  L: 3
});
const BEAT_GEAR_BAG_MAX = 120;
const BEAT_GEAR_PLUS_MAX = 10;
const BEAT_GEAR_MAT_MAX = 9999999;
const BEAT_GEAR_UID_RE = /^[\w-]{1,40}$/;
const beatGearBaseOf = it => {
  if (!it) return null;
  if (it.from === 'dungeon') return typeof RHYTHM_DUNGEON_GEAR_BY_ID !== 'undefined' ? RHYTHM_DUNGEON_GEAR_BY_ID[it.base] || null : null;
  if (it.from === 'quest') return typeof BEAT_QUEST_GEAR_BY_ID !== 'undefined' ? BEAT_QUEST_GEAR_BY_ID[it.base] || null : null;
  return null;
};
const beatGearSlotOf = it => {
  const b = beatGearBaseOf(it);
  if (!b) return null;
  if (it.from === 'quest') return BEAT_GEAR_QUEST_SLOT_MOVE[b.id] || b.slot;
  return b.slot;
};
const BEAT_GEAR_BATTLE_FACE = Object.freeze({
  arm: Object.freeze({
    fx: 'atk',
    label: '攻撃',
    v: Object.freeze([4, 6, 8, 10])
  }),
  chest: Object.freeze({
    fx: 'hp',
    label: '体力',
    v: Object.freeze([6, 8, 10, 14])
  }),
  charm: Object.freeze({
    fx: 'guardUp',
    label: '守り',
    v: Object.freeze([3, 4, 6, 8])
  })
});
const BEAT_GEAR_PLAY_FACE = Object.freeze({
  arm: Object.freeze({
    fx: 'score',
    v: Object.freeze([1, 1, 2, 3]),
    label: v => `点数 +${v}%`
  }),
  chest: Object.freeze({
    fx: 'life',
    v: Object.freeze([30, 45, 60, 80]),
    label: v => `最大ライフ +${v}`
  }),
  charm: Object.freeze({
    fx: 'heal',
    v: Object.freeze([10, 15, 20, 30]),
    label: v => `階ごとに回復 +${v}`
  })
});
const beatGearPlayPlusMul = plus => 1 + 0.05 * Math.max(0, Math.min(BEAT_GEAR_PLUS_MAX, Math.floor(Number(plus) || 0)));
const beatGearBattlePlusMul = plus => 1 + 0.08 * Math.max(0, Math.min(BEAT_GEAR_PLUS_MAX, Math.floor(Number(plus) || 0)));
const BEAT_GEAR_PLAY_SCALE = Object.freeze(['life', 'drop', 'claw', 'marvHeal', 'chainHeal']);
const beatGearBattleFx = it => {
  const b = beatGearBaseOf(it);
  if (!b) return {};
  if (it.from === 'quest') return typeof beatQuestItemFx === 'function' ? beatQuestItemFx(it) : {};
  const face = BEAT_GEAR_BATTLE_FACE[beatGearSlotOf(it)];
  if (!face) return {};
  const v = face.v[BEAT_GEAR_RARITY_IDX[it.rarity] || 0];
  return {
    [face.fx]: Math.round(v / 100 * beatGearBattlePlusMul(it.plus) * 1000) / 1000
  };
};
const beatGearCommonFx = (c, memberKey, noWeapon = false) => {
  const fx = {};
  const slots = c && c.loadout && c.loadout.quest && c.loadout.quest[memberKey] ? c.loadout.quest[memberKey] : {};
  const byUid = new Map((c && c.gear && Array.isArray(c.gear.items) ? c.gear.items : []).map(it => [it.uid, it]));
  const sum = typeof BEAT_QUEST_FX_SUM_KEYS !== 'undefined' ? BEAT_QUEST_FX_SUM_KEYS : ['atk', 'hp', 'guardUp'];
  const add = (k, v) => {
    fx[k] = sum.includes(k) ? (fx[k] || 0) + v : v;
  };
  const sets = {};
  for (const id of BEAT_GEAR_SLOT_IDS) {
    if (id === 'weapon' && noWeapon) continue;
    const it = byUid.get(slots[id]);
    if (!it || beatGearSlotOf(it) !== id) continue;
    for (const [k, v] of Object.entries(beatGearBattleFx(it))) add(k, v);
    const b = it.from === 'quest' && typeof BEAT_QUEST_GEAR_BY_ID === 'object' ? BEAT_QUEST_GEAR_BY_ID[it.base] : null;
    if (b && b.set) (sets[b.set] = sets[b.set] || new Set()).add(b.id);
  }
  if (typeof BEAT_QUEST_SET_BY_ID === 'object') for (const [sid, got] of Object.entries(sets)) {
    const d = BEAT_QUEST_SET_BY_ID[sid];
    if (!d) continue;
    if (got.size >= 2) for (const [k, v] of Object.entries(d.two)) add(k, v);
    if (got.size >= 3) for (const [k, v] of Object.entries(d.three)) add(k, v);
  }
  return fx;
};
const BEAT_GEAR_PASSIVES = Object.freeze([Object.freeze({
  id: 'streak',
  fx: 'streak',
  name: '連撃'
}), Object.freeze({
  id: 'gamble',
  fx: 'gamble',
  name: '賭け'
}), Object.freeze({
  id: 'guard',
  fx: 'guardUp',
  name: '守り'
}), Object.freeze({
  id: 'curse',
  fx: 'drop',
  name: '呪い'
}), Object.freeze({
  id: 'heal',
  fx: 'healer',
  name: '癒し'
}), Object.freeze({
  id: 'guts',
  fx: 'gutsUp',
  name: 'ガッツ'
}), Object.freeze({
  id: 'count',
  fx: 'outer',
  name: '成績の数え方'
}), Object.freeze({
  id: 'count',
  fx: 'hold',
  name: '成績の数え方'
}), Object.freeze({
  id: 'count',
  fx: 'flick',
  name: '成績の数え方'
})]);
const beatGearPassiveOf = it => {
  if (!it || it.from !== 'quest' || beatGearSlotOf(it) === 'weapon') return null;
  const b = typeof BEAT_QUEST_GEAR_BY_ID === 'object' ? BEAT_QUEST_GEAR_BY_ID[it.base] : null;
  if (!b || !b.fx) return null;
  const p = BEAT_GEAR_PASSIVES.find(x => Number.isFinite(b.fx[x.fx]) && b.fx[x.fx] > 0);
  if (!p) return null;
  return {
    id: p.id,
    name: p.name,
    text: `${b.gain}${b.cost ? `・${b.cost}` : ''}`
  };
};
const beatGearQuestLoadoutOf = c => {
  const byUid = new Map((c && c.gear && Array.isArray(c.gear.items) ? c.gear.items : []).map(it => [it.uid, it]));
  const out = {};
  for (const [k, v] of Object.entries(c && c.loadout && c.loadout.quest || {})) {
    const slots = Object.fromEntries(Object.entries(v || {}).filter(([, u]) => byUid.get(u) && byUid.get(u).from === 'quest'));
    if (Object.keys(slots).length) out[k] = slots;
  }
  return out;
};
const beatGearQuestEquip5 = (c, memberKey, slot, uid) => {
  const lo = {};
  for (const [k, v] of Object.entries(beatGearQuestLoadoutOf(c))) {
    const slots = Object.fromEntries(Object.entries(v).filter(([s, u]) => !(uid && u === uid) && !(k === memberKey && s === slot)));
    if (Object.keys(slots).length) lo[k] = slots;
  }
  if (uid) lo[memberKey] = {
    ...(lo[memberKey] || {}),
    [slot]: uid
  };
  return lo;
};
const beatGearQuestAuto5 = (c, memberKey) => {
  const lo = beatGearQuestLoadoutOf(c);
  const items = (c && c.gear && Array.isArray(c.gear.items) ? c.gear.items : []).filter(it => it.from === 'quest');
  const byUid = new Map(items.map(it => [it.uid, it]));
  const others = new Set(Object.entries(lo).filter(([k]) => k !== memberKey).flatMap(([, v]) => Object.values(v)));
  const score = it => typeof beatQuestItemScore === 'function' ? beatQuestItemScore(it) : 0;
  const mine = {
    ...(lo[memberKey] || {})
  };
  for (const s of BEAT_GEAR_SLOT_IDS) {
    const cur = byUid.get(mine[s]);
    let best = cur || null,
      bs = cur ? score(cur) : -1;
    for (const it of items) {
      if (others.has(it.uid) || beatGearSlotOf(it) !== s) continue;
      const sc = score(it);
      if (sc > bs) {
        best = it;
        bs = sc;
      }
    }
    if (best) mine[s] = best.uid;
  }
  return {
    ...lo,
    [memberKey]: mine
  };
};
const beatGearPlayFx = it => {
  const b = beatGearBaseOf(it);
  if (!b) return {};
  const out = {};
  if (it.from === 'dungeon') {
    const up = beatGearPlayPlusMul(it.plus);
    for (const [k, v] of Object.entries(b.fx)) out[k] = (out[k] || 0) + (BEAT_GEAR_PLAY_SCALE.includes(k) ? Math.round(v * up) : v);
    const AF = typeof RHYTHM_DUNGEON_AFFIX_BY_K !== 'undefined' ? RHYTHM_DUNGEON_AFFIX_BY_K : {};
    for (const a of Array.isArray(it.affixes) ? it.affixes : []) if (a && AF[a.k] && Number.isFinite(Number(a.v))) out[a.k] = (out[a.k] || 0) + Number(a.v);
    return out;
  }
  const face = BEAT_GEAR_PLAY_FACE[beatGearSlotOf(it)];
  if (!face) return out;
  out[face.fx] = Math.round(face.v[BEAT_GEAR_RARITY_IDX[it.rarity] || 0] * beatGearPlayPlusMul(it.plus));
  return out;
};
const BEAT_GEAR_PLAY_CAP = Object.freeze({
  life: 390,
  heal: 90,
  score: 9,
  boss: 60
});
const BEAT_GEAR_PLAY_KEYS = Object.freeze(['life', 'heal', 'score', 'boss', 'curse', 'drop', 'shield', 'coverHalf', 'heavyImmune', 'claw', 'marvHeal', 'zanBoss', 'reflect', 'crown', 'extraDoor', 'chainHeal']);
const beatGearPlayStats = items => {
  const out = Object.fromEntries(BEAT_GEAR_PLAY_KEYS.map(k => [k, 0]));
  for (const it of Array.isArray(items) ? items : []) {
    if (!BEAT_GEAR_PLAY_SLOTS.includes(beatGearSlotOf(it))) continue;
    for (const [k, v] of Object.entries(beatGearPlayFx(it))) if (k in out && Number.isFinite(v)) out[k] += v;
  }
  for (const [k, cap] of Object.entries(BEAT_GEAR_PLAY_CAP)) out[k] = Math.min(cap, out[k]);
  return out;
};
const beatGearNormalizeItem = raw => {
  if (!raw || typeof raw !== 'object' || typeof raw.uid !== 'string' || !BEAT_GEAR_UID_RE.test(raw.uid)) return null;
  const it = {
    uid: raw.uid,
    base: raw.base,
    from: raw.from
  };
  const b = beatGearBaseOf(it);
  if (!b) return null;
  const plus = Number.isFinite(Number(raw.plus)) ? Math.max(0, Math.min(BEAT_GEAR_PLUS_MAX, Math.floor(Number(raw.plus)))) : 0;
  const lock = raw.lock === true ? {
    lock: true
  } : {};
  const fresh = raw.isNew === true ? {
    isNew: true
  } : {};
  if (it.from === 'dungeon') {
    const one = typeof rhythmDungeonNormalizeItem === 'function' ? rhythmDungeonNormalizeItem({
      ...raw,
      plus: 0
    }) : null;
    if (!one) return null;
    return {
      uid: one.uid,
      base: one.base,
      from: 'dungeon',
      rarity: one.rarity,
      ...(plus ? {
        plus
      } : {}),
      affixes: one.affixes,
      ...(one.floor ? {
        floor: one.floor
      } : {}),
      ...lock,
      ...fresh
    };
  }
  const q = typeof beatQuestNormalizeGear === 'function' ? beatQuestNormalizeGear({
    items: [{
      ...raw
    }]
  }).items[0] : null;
  if (!q) return null;
  const {
    lock: _l,
    ...rest
  } = q;
  return {
    ...rest,
    from: 'quest',
    ...lock,
    ...fresh
  };
};
const beatGearMatNum = v => Number.isFinite(Number(v)) ? Math.max(0, Math.min(BEAT_GEAR_MAT_MAX, Math.floor(Number(v)))) : 0;
const beatGearNormalize = raw => {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const seen = new Set(),
    items = [];
  for (const x of Array.isArray(src.items) ? src.items : []) {
    const n = beatGearNormalizeItem(x);
    if (n && !seen.has(n.uid)) {
      seen.add(n.uid);
      items.push(n);
      if (items.length >= BEAT_GEAR_BAG_MAX) break;
    }
  }
  const m = src.mats && typeof src.mats === 'object' ? src.mats : {};
  return {
    v: 1,
    items,
    mats: {
      shard: beatGearMatNum(m.shard),
      stone: beatGearMatNum(m.stone),
      soul: beatGearMatNum(m.soul),
      keeper: beatGearMatNum(m.keeper)
    }
  };
};
const beatGearNormalizeLoadout = (raw, gear) => {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const byUid = new Map((gear && Array.isArray(gear.items) ? gear.items : []).map(it => [it.uid, it]));
  const fits = (uid, slot) => {
    const it = byUid.get(uid);
    return !!it && beatGearSlotOf(it) === slot;
  };
  const dungeon = {};
  const d = src.dungeon && typeof src.dungeon === 'object' ? src.dungeon : {};
  for (const s of BEAT_GEAR_PLAY_SLOTS) if (typeof d[s] === 'string' && fits(d[s], s)) dungeon[s] = d[s];
  const quest = {},
    used = new Set();
  const q = src.quest && typeof src.quest === 'object' && !Array.isArray(src.quest) ? src.quest : {};
  for (const [k, v] of Object.entries(q)) {
    const keyOk = typeof beatQuestKeyOk === 'function' ? beatQuestKeyOk(k) : typeof k === 'string' && k.length <= 80;
    if (!keyOk || !v || typeof v !== 'object') continue;
    const slots = {};
    for (const s of BEAT_GEAR_SLOT_IDS) if (typeof v[s] === 'string' && !used.has(v[s]) && fits(v[s], s)) {
      slots[s] = v[s];
      used.add(v[s]);
    }
    for (const s of BEAT_GEAR_SLOT_IDS) {
      const u = v[s];
      if (typeof u !== 'string' || used.has(u) || !byUid.get(u)) continue;
      const to = beatGearSlotOf(byUid.get(u));
      if (to && to !== s && !slots[to]) {
        slots[to] = u;
        used.add(u);
      }
    }
    const ordered = Object.fromEntries(BEAT_GEAR_SLOT_IDS.filter(s => slots[s]).map(s => [s, slots[s]]));
    if (Object.keys(ordered).length) quest[k] = ordered;
  }
  return {
    dungeon,
    quest
  };
};
const beatGearCodexKey = it => it && (it.from === 'dungeon' || it.from === 'quest') ? `${it.from === 'dungeon' ? 'd' : 'q'}:${it.base}` : '';
const beatGearNormalizeCodex = (raw, gear = null) => {
  const seen = {};
  const src = raw && typeof raw === 'object' && raw.seen && typeof raw.seen === 'object' && !Array.isArray(raw.seen) ? raw.seen : {};
  for (const [k, v] of Object.entries(src)) {
    const m = /^([dq]):([A-Za-z0-9_]{1,40})$/.exec(k);
    const n = Number(v);
    if (!m || !Number.isFinite(n) || n < 1) continue;
    seen[k] = Math.min(99999, Math.floor(n));
    if (Object.keys(seen).length >= 800) break;
  }
  for (const it of gear && Array.isArray(gear.items) ? gear.items : []) {
    const k = beatGearCodexKey(it);
    if (k && !seen[k]) seen[k] = 1;
  }
  return {
    seen
  };
};
const beatGearMigrateValues = old => {
  const o = old && typeof old === 'object' ? old : {};
  const dG = typeof rhythmDungeonNormalizeGear === 'function' ? rhythmDungeonNormalizeGear(o.dGear) : {
    items: [],
    shards: 0
  };
  const dL = typeof rhythmDungeonNormalizeLoadout === 'function' ? rhythmDungeonNormalizeLoadout(o.dLoadout, dG) : {};
  const qG = typeof beatQuestNormalizeGear === 'function' ? beatQuestNormalizeGear(o.qGear) : {
    items: []
  };
  const qL = typeof beatQuestNormalizeLoadout === 'function' ? beatQuestNormalizeLoadout(o.qLoadout, qG) : {};
  const qM = typeof beatQuestNormalizeMats === 'function' ? beatQuestNormalizeMats(o.qMats) : {
    shard: 0,
    stone: 0,
    soul: 0,
    keeper: 0
  };
  const items = [],
    taken = new Set();
  for (const it of dG.items) {
    const {
      plus,
      ...rest
    } = it;
    items.push({
      ...rest,
      from: 'dungeon',
      ...(plus ? {
        plus: Math.min(BEAT_GEAR_PLUS_MAX, plus * 2)
      } : {})
    });
    taken.add(it.uid);
  }
  const rename = {};
  for (const it of qG.items) {
    let uid = it.uid;
    if (taken.has(uid)) {
      uid = `${uid.slice(0, 39)}q`;
      let n = 0;
      while (taken.has(uid)) uid = `${it.uid.slice(0, 36)}q${(n++).toString(36)}`.slice(0, 40);
      rename[it.uid] = uid;
    }
    taken.add(uid);
    items.push({
      ...it,
      uid,
      from: 'quest'
    });
  }
  const gear = beatGearNormalize({
    items,
    mats: {
      shard: dG.shards + qM.shard,
      stone: qM.stone,
      soul: qM.soul,
      keeper: qM.keeper
    }
  });
  const quest = {};
  for (const [k, v] of Object.entries(qL)) {
    const slots = {};
    for (const s of ['weapon', 'charm', 'deco', 'inst']) {
      const u = v[s];
      if (!u) continue;
      const uid = rename[u] || u;
      const it = gear.items.find(x => x.uid === uid);
      const to = it && beatGearSlotOf(it);
      if (to && !slots[to]) slots[to] = uid;
    }
    if (Object.keys(slots).length) quest[k] = slots;
  }
  const loadout = beatGearNormalizeLoadout({
    dungeon: {
      ...dL
    },
    quest
  }, gear);
  const seen = {};
  const dC = typeof rhythmDungeonNormalizeCodex === 'function' ? rhythmDungeonNormalizeCodex(o.dCodex, dG) : {
    seen: {}
  };
  const qC = typeof beatQuestNormalizeCodex === 'function' ? beatQuestNormalizeCodex(o.qCodex) : {
    got: {}
  };
  for (const [k, n] of Object.entries(dC.seen || {})) seen[`d:${k}`] = n;
  for (const [k, n] of Object.entries(qC.got || {})) if (typeof BEAT_QUEST_GEAR_BY_ID === 'undefined' || BEAT_QUEST_GEAR_BY_ID[k]) seen[`q:${k}`] = n;
  const codex = beatGearNormalizeCodex({
    seen
  }, gear);
  return {
    gear,
    loadout,
    codex
  };
};
const beatGearMigrate = async (io, now = Date.now()) => {
  try {
    const mark = await io.get(BEAT_GEAR_COMMON_MIGRATED_KEY, null);
    if (mark && typeof mark === 'object' && mark.v === 1) return 'done';
    const K = BEAT_GEAR_OLD_KEYS;
    const run = await io.get(K.dRun, null);
    if (run && typeof run === 'object' && !run.ended && run.v2) return 'later';
    const old = {};
    for (const [name, key] of Object.entries(K)) if (name !== 'dRun') old[name] = await io.get(key, null);
    const next = beatGearMigrateValues(old);
    for (const [k, v] of [[BEAT_GEAR_COMMON_KEY, next.gear], [BEAT_GEAR_COMMON_LOADOUT_KEY, next.loadout], [BEAT_GEAR_COMMON_CODEX_KEY, next.codex]]) {
      if ((await io.set(k, v)) === false) return 'fail';
    }
    const t = Number.isFinite(Number(now)) ? Number(now) : 0;
    if ((await io.set(BEAT_GEAR_COMMON_MIGRATED_KEY, {
      v: 1,
      at: t,
      d: next.gear.items.filter(x => x.from === 'dungeon').length,
      q: next.gear.items.filter(x => x.from === 'quest').length
    })) === false) return 'fail';
    return 'copied';
  } catch (_) {
    return 'fail';
  }
};
const beatGearViewUids = view => new Set((view && view.gear && Array.isArray(view.gear.items) ? view.gear.items : []).map(it => it.uid));
const beatGearOwnItems = (c, from) => c.gear.items.filter(it => it.from === from);
const beatGearQuestView = c => {
  const gear = beatQuestNormalizeGear({
    items: beatGearOwnItems(c, 'quest').map(({
      from: _f,
      isNew: _n,
      ...rest
    }) => rest)
  });
  const raw = {};
  for (const [k, v] of Object.entries(c.loadout.quest)) {
    const slots = {};
    for (const uid of Object.values(v)) {
      const it = gear.items.find(x => x.uid === uid);
      const b = it && BEAT_QUEST_GEAR_BY_ID[it.base];
      if (b && !slots[b.slot]) slots[b.slot] = uid;
    }
    raw[k] = slots;
  }
  const got = {};
  for (const [k, n] of Object.entries(c.codex.seen)) if (k.startsWith('q:')) got[k.slice(2)] = n;
  return {
    gear,
    loadout: beatQuestNormalizeLoadout(raw, gear),
    codex: beatQuestNormalizeCodex({
      got
    }),
    mats: beatQuestNormalizeMats(c.mats)
  };
};
const beatGearQuestApply = (c, before, patch) => {
  let items = c.gear.items;
  if ('gear' in patch) {
    const shown = beatGearViewUids(before);
    const old = new Map(items.map(it => [it.uid, it]));
    const next = (patch.gear && Array.isArray(patch.gear.items) ? patch.gear.items : []).map(it => ({
      ...it,
      from: 'quest',
      ...(old.get(it.uid) && old.get(it.uid).isNew ? {
        isNew: true
      } : {})
    }));
    const nextUids = new Set(next.map(it => it.uid));
    items = [...items.filter(it => !nextUids.has(it.uid) && !(it.from === 'quest' && shown.has(it.uid))), ...next];
  }
  let mats = c.mats;
  if ('mats' in patch) {
    const b = before && before.mats ? before.mats : {};
    const p = patch.mats || {};
    mats = Object.fromEntries(['shard', 'stone', 'soul', 'keeper'].map(k => [k, beatGearMatNum((c.mats[k] || 0) + (beatGearMatNum(p[k]) - beatGearMatNum(b[k])))]));
  }
  const gear = beatGearNormalize({
    items,
    mats
  });
  let quest = c.loadout.quest;
  if ('loadout' in patch || 'gear' in patch) {
    const lo = 'loadout' in patch ? patch.loadout || {} : before ? before.loadout : {};
    const byUid = new Map(gear.items.map(it => [it.uid, it]));
    quest = {};
    for (const [k, v] of Object.entries(c.loadout.quest)) {
      const keep = Object.fromEntries(Object.entries(v).filter(([, u]) => byUid.get(u) && byUid.get(u).from === 'dungeon'));
      if (Object.keys(keep).length) quest[k] = keep;
    }
    for (const [k, v] of Object.entries(lo && typeof lo === 'object' ? lo : {})) {
      const slots = {
        ...(quest[k] || {})
      };
      for (const u of Object.values(v || {})) {
        const it = byUid.get(u);
        const to = it && it.from === 'quest' ? beatGearSlotOf(it) : null;
        if (to) slots[to] = u;
      }
      if (Object.keys(slots).length) quest[k] = slots;
    }
  }
  const loadout = beatGearNormalizeLoadout({
    dungeon: c.loadout.dungeon,
    quest
  }, gear);
  let codex = c.codex;
  if ('codex' in patch) {
    const seen = Object.fromEntries(Object.entries(c.codex.seen).filter(([k]) => !k.startsWith('q:')));
    for (const [k, n] of Object.entries(patch.codex && patch.codex.got || {})) seen[`q:${k}`] = n;
    codex = {
      seen
    };
  }
  return {
    gear,
    loadout,
    codex: beatGearNormalizeCodex(codex, gear)
  };
};
const beatGearDungeonView = c => {
  const gear = rhythmDungeonNormalizeGear({
    items: beatGearOwnItems(c, 'dungeon').map(({
      from: _f,
      plus,
      ...rest
    }) => ({
      ...rest,
      plus: Math.floor((plus || 0) / 2)
    })),
    shards: c.mats.shard
  });
  const seen = {};
  for (const [k, n] of Object.entries(c.codex.seen)) if (k.startsWith('d:')) seen[k.slice(2)] = n;
  return {
    gear,
    loadout: rhythmDungeonNormalizeLoadout(c.loadout.dungeon, gear),
    codex: rhythmDungeonNormalizeCodex({
      seen
    }, gear)
  };
};
const beatGearDungeonApply = (c, before, patch) => {
  let items = c.gear.items;
  let mats = c.mats;
  if ('gear' in patch) {
    const shown = beatGearViewUids(before);
    const old = new Map(items.map(it => [it.uid, it]));
    const bPlus = new Map((before && before.gear ? before.gear.items : []).map(it => [it.uid, it.plus || 0]));
    const next = (patch.gear && Array.isArray(patch.gear.items) ? patch.gear.items : []).map(it => {
      const o = old.get(it.uid);
      const p = Math.max(0, Math.floor(Number(it.plus) || 0));
      const plus = o && o.from === 'dungeon' && bPlus.has(it.uid) && bPlus.get(it.uid) === p ? o.plus || 0 : Math.min(BEAT_GEAR_PLUS_MAX, p * 2);
      const {
        plus: _p,
        isNew,
        ...rest
      } = it;
      return {
        ...rest,
        from: 'dungeon',
        ...(plus ? {
          plus
        } : {}),
        ...(isNew === true ? {
          isNew: true
        } : {})
      };
    });
    const nextUids = new Set(next.map(it => it.uid));
    items = [...items.filter(it => !nextUids.has(it.uid) && !(it.from === 'dungeon' && shown.has(it.uid))), ...next];
    const bs = before && before.gear ? Number(before.gear.shards) || 0 : 0;
    mats = {
      ...mats,
      shard: beatGearMatNum((mats.shard || 0) + ((Number(patch.gear && patch.gear.shards) || 0) - bs))
    };
  }
  const gear = beatGearNormalize({
    items,
    mats
  });
  let dungeon = c.loadout.dungeon;
  if ('loadout' in patch || 'gear' in patch) {
    const lo = 'loadout' in patch ? patch.loadout || {} : before ? before.loadout : {};
    const byUid = new Map(gear.items.map(it => [it.uid, it]));
    dungeon = Object.fromEntries(Object.entries(c.loadout.dungeon).filter(([, u]) => byUid.get(u) && byUid.get(u).from === 'quest'));
    for (const s of BEAT_GEAR_PLAY_SLOTS) if (typeof lo[s] === 'string' && byUid.get(lo[s]) && byUid.get(lo[s]).from === 'dungeon') dungeon[s] = lo[s];
  }
  const loadout = beatGearNormalizeLoadout({
    dungeon,
    quest: c.loadout.quest
  }, gear);
  let codex = c.codex;
  if ('codex' in patch) {
    const seen = Object.fromEntries(Object.entries(c.codex.seen).filter(([k]) => !k.startsWith('d:')));
    for (const [k, n] of Object.entries(patch.codex && patch.codex.seen || {})) seen[`d:${k}`] = n;
    codex = {
      seen
    };
  }
  return {
    gear,
    loadout,
    codex: beatGearNormalizeCodex(codex, gear)
  };
};
const BEAT_QUEST_WEAPONS_KEY = 'mh_beat_quest_weapons_v1';
const BEAT_QUEST_WIELD_KEY = 'mh_beat_quest_wield_v1';
const BEAT_QUEST_WEAPON_BAG_MAX = 120;
const BEAT_QUEST_WEAPON_STAGE_MAX = 9;
const BEAT_QUEST_WEAPON_ROLE_LV_MAX = 5;
const BEAT_QUEST_WEAPON_FORMS = Object.freeze([Object.freeze({
  id: 'sword',
  name: '剣',
  n: 1,
  u: 1,
  freq: 'common',
  f: Object.freeze({
    name: '切り返し',
    habit: 'sure',
    role: 'sure'
  })
}), Object.freeze({
  id: 'dagger',
  name: '短剣',
  n: 2,
  u: 1,
  freq: 'common',
  f: Object.freeze({
    name: '二段突き',
    habit: 'eco',
    role: 'eco'
  })
}), Object.freeze({
  id: 'stick',
  name: 'ばち',
  n: 1,
  u: 2,
  freq: 'common',
  f: Object.freeze({
    name: '連打',
    habit: 'eco',
    role: 'tap'
  })
}), Object.freeze({
  id: 'bell',
  name: '鈴',
  n: 2,
  u: 2,
  freq: 'common',
  f: Object.freeze({
    name: '鈴の音',
    habit: 'eco',
    role: 'guts'
  })
}), Object.freeze({
  id: 'staff',
  name: '杖',
  n: 3,
  u: 2,
  freq: 'common',
  f: Object.freeze({
    name: '癒しの光',
    habit: 'sure',
    role: 'heal'
  })
}), Object.freeze({
  id: 'bow',
  name: '弓',
  n: 3,
  u: 3,
  freq: 'common',
  f: Object.freeze({
    name: '狙い撃ち',
    habit: 'sure',
    role: 'outer'
  })
}), Object.freeze({
  id: 'gauntlet',
  name: '手甲',
  n: 4,
  u: 3,
  freq: 'normal',
  f: Object.freeze({
    name: '連撃',
    habit: 'crit',
    role: 'streak'
  })
}), Object.freeze({
  id: 'spear',
  name: '槍',
  n: 4,
  u: 4,
  freq: 'normal',
  f: Object.freeze({
    name: '突進',
    habit: 'crit',
    role: 'first'
  })
}), Object.freeze({
  id: 'flute',
  name: '笛',
  n: 5,
  u: 4,
  freq: 'normal',
  f: Object.freeze({
    name: '調べ',
    habit: 'sure',
    role: 'hold'
  })
}), Object.freeze({
  id: 'axe',
  name: '斧',
  n: 5,
  u: 5,
  freq: 'normal',
  f: Object.freeze({
    name: '叩き割り',
    habit: 'heavy',
    role: 'heavy'
  })
}), Object.freeze({
  id: 'fan',
  name: '扇',
  n: 6,
  u: 5,
  freq: 'normal',
  f: Object.freeze({
    name: '風払い',
    habit: 'sure',
    role: 'all'
  })
}), Object.freeze({
  id: 'whip',
  name: '鞭',
  n: 6,
  u: 6,
  freq: 'normal',
  f: Object.freeze({
    name: '絡め取り',
    habit: 'drain',
    role: 'stall'
  })
}), Object.freeze({
  id: 'baton',
  name: 'タクト',
  n: 7,
  u: 6,
  freq: 'rare',
  f: Object.freeze({
    name: '指揮',
    habit: 'sure',
    role: 'cheer'
  })
}), Object.freeze({
  id: 'claw',
  name: '爪',
  n: 7,
  u: 7,
  freq: 'rare',
  f: Object.freeze({
    name: '引き裂き',
    habit: 'crit',
    role: 'crit'
  })
}), Object.freeze({
  id: 'hammer',
  name: '大槌',
  n: 8,
  u: 7,
  freq: 'rare',
  f: Object.freeze({
    name: '地鳴り',
    habit: 'heavy',
    role: 'all'
  })
}), Object.freeze({
  id: 'katana',
  name: '刀',
  n: 8,
  u: 8,
  freq: 'rare',
  f: Object.freeze({
    name: '居合',
    habit: 'crit',
    role: 'flick'
  })
}), Object.freeze({
  id: 'chakram',
  name: '投げ輪',
  n: 9,
  u: 8,
  freq: 'rare',
  f: Object.freeze({
    name: '返し刃',
    habit: 'heavy',
    role: 'twice'
  })
}), Object.freeze({
  id: 'greatsword',
  name: '大剣',
  n: 9,
  u: 9,
  freq: 'vrare',
  f: Object.freeze({
    name: '断ち切り',
    habit: 'heavy',
    role: 'heavy'
  })
}), Object.freeze({
  id: 'tome',
  name: '魔導書',
  n: 7,
  u: 9,
  freq: 'vrare',
  f: Object.freeze({
    name: '詠唱',
    habit: 'heavy',
    role: 'element'
  })
}), Object.freeze({
  id: 'scythe',
  name: '鎌',
  n: 9,
  u: 7,
  freq: 'vrare',
  f: Object.freeze({
    name: '刈り取り',
    habit: 'drain',
    role: 'drain'
  })
})]);
const BEAT_QUEST_WEAPON_FORM_BY_ID = Object.freeze(Object.fromEntries(BEAT_QUEST_WEAPON_FORMS.map(f => [f.id, f])));
const BEAT_QUEST_WEAPON_FREQ_W = Object.freeze({
  common: 10,
  normal: 5,
  rare: 2,
  vrare: 1
});
const BEAT_QUEST_WEAPON_EXTRAS = Object.freeze([Object.freeze({
  id: 'el',
  name: '属性の一撃',
  habit: 'heavy',
  role: 'element'
}), Object.freeze({
  id: 'all',
  name: '総攻撃',
  habit: 'sure',
  role: 'all'
}), Object.freeze({
  id: 'guts',
  name: '気合いの拍',
  habit: 'eco',
  role: 'guts'
}), Object.freeze({
  id: 'guard',
  name: '守りの構え',
  habit: 'sure',
  role: 'guard'
})]);
const BEAT_QUEST_WEAPON_EXTRA_BY_ID = Object.freeze(Object.fromEntries(BEAT_QUEST_WEAPON_EXTRAS.map(x => [x.id, x])));
const BEAT_QUEST_WEAPON_RARITY = Object.freeze({
  N: Object.freeze({
    atk: 0.06,
    slots: Object.freeze(['n', 'u']),
    off: -2,
    cap: 0,
    add: 2,
    insc: Object.freeze([0, 1]),
    w: 55
  }),
  U: Object.freeze({
    atk: 0.10,
    slots: Object.freeze(['n', 'u', 'f']),
    off: -1,
    cap: 1,
    add: 1,
    insc: Object.freeze([1, 2]),
    w: 30
  }),
  R: Object.freeze({
    atk: 0.14,
    slots: Object.freeze(['n', 'u', 'f', 'x']),
    off: 0,
    cap: 2,
    add: 0,
    insc: Object.freeze([2, 3]),
    w: 12
  }),
  L: Object.freeze({
    atk: 0.18,
    slots: Object.freeze(['n', 'u', 'f', 'x', 'L']),
    off: 0,
    cap: 3,
    add: 0,
    insc: Object.freeze([3, 3]),
    w: 3
  })
});
const BEAT_QUEST_WEAPON_SLOTS = Object.freeze(['n', 'u', 'f', 'x', 'L']);
const BEAT_QUEST_WEAPON_SLOT_NAME = Object.freeze({
  n: '通常',
  u: '固有',
  f: '形の技',
  x: '添えの技',
  L: '伝説の技'
});
const beatQuestWeaponDanOf = (flow, stage) => {
  const s = Math.max(1, Math.min(BEAT_QUEST_WEAPON_STAGE_MAX, Math.floor(Number(stage)) || 1));
  return flow === 'u' || flow === 'L' ? s <= 3 ? 3 : s <= 6 ? 4 : 5 : Math.min(5, Math.ceil(s / 2));
};
const BEAT_QUEST_WEAPON_DAN_POWER = Object.freeze([0, 8, 14, 24, 36, 53]);
const BEAT_QUEST_WEAPON_DAN_GUTS = Object.freeze([0, 14, 20, 26, 34, 44]);
const beatQuestWeaponFirstStageOf = (flow, dan) => {
  for (let s = 1; s <= BEAT_QUEST_WEAPON_STAGE_MAX; s++) if (beatQuestWeaponDanOf(flow, s) === dan) return s;
  return 1;
};
const beatQuestWeaponPowerOf = (flow, stage) => {
  const dan = beatQuestWeaponDanOf(flow, stage);
  const up = Math.max(0, Math.floor(Number(stage) || 1) - beatQuestWeaponFirstStageOf(flow, dan));
  return Math.round(BEAT_QUEST_WEAPON_DAN_POWER[dan] * (1 + 0.1 * up));
};
const beatQuestWeaponStarsOf = dan => dan <= 1 ? 1 : dan <= 3 ? 2 : 3;
const beatQuestWeaponNamesOf = sp => {
  const n = typeof HERO_ATK_NAMES === 'object' && HERO_ATK_NAMES && Array.isArray(HERO_ATK_NAMES[sp]) ? HERO_ATK_NAMES[sp] : null;
  const m = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[sp] : null;
  const u = m && m.unique && Array.isArray(m.unique.names) ? m.unique.names : null;
  return n && n.length >= 9 && u && u.length >= 9 ? {
    n,
    u
  } : null;
};
const beatQuestWeaponSpecies = () => typeof HERO_ATK_NAMES === 'object' && HERO_ATK_NAMES ? Object.keys(HERO_ATK_NAMES).filter(sp => !!beatQuestWeaponNamesOf(sp)) : [];
const beatQuestWeaponMonName = sp => {
  const m = typeof beatQuestMonOf === 'function' ? beatQuestMonOf(sp) : typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[sp] : null;
  return m && m.name || sp;
};
const beatQuestWeaponName = w => {
  const f = w && BEAT_QUEST_WEAPON_FORM_BY_ID[w.form];
  return f ? `${beatQuestWeaponMonName(w.sp)}の${f.name}` : '';
};
const beatQuestWeaponClampStage = s => Math.max(1, Math.min(BEAT_QUEST_WEAPON_STAGE_MAX, Math.floor(Number(s)) || 1));
const beatQuestWeaponStartStage = (form, rarity, slot) => {
  const f = BEAT_QUEST_WEAPON_FORM_BY_ID[form],
    R = BEAT_QUEST_WEAPON_RARITY[rarity];
  if (!f || !R) return 1;
  if (slot === 'L') return beatQuestWeaponClampStage(f.u + 1);
  return beatQuestWeaponClampStage((slot === 'u' ? f.u : f.n) + R.off);
};
const beatQuestWeaponCapStage = (w, slot) => {
  if (slot === 'f' || slot === 'x') return BEAT_QUEST_WEAPON_ROLE_LV_MAX;
  const f = w && BEAT_QUEST_WEAPON_FORM_BY_ID[w.form],
    R = w && BEAT_QUEST_WEAPON_RARITY[w.rarity];
  if (!f || !R) return 1;
  const star = Math.max(0, Math.min(2, (Math.floor(Number(w.star)) || 1) - 1));
  if (slot === 'L') return beatQuestWeaponClampStage(f.u + 1 + R.cap + star);
  return beatQuestWeaponClampStage((slot === 'u' ? f.u : f.n) + R.cap + star);
};
const beatQuestMasteryGain = (rate, full = false) => {
  const r = Math.max(0, Math.min(1, Number(rate) || 0));
  const g = r < 0.6 ? 0 : r < 0.8 ? 1 : r < 0.9 ? 2 : r < 0.95 ? 3 : 4;
  return g + (g > 0 && full === true ? 1 : 0);
};
const beatQuestMasteryNeed = stage => 20 * Math.max(1, Math.floor(Number(stage)) || 1);
const beatQuestWeaponAddMastery = (w0, slot, gain) => {
  const g = Math.max(0, Math.floor(Number(gain)) || 0);
  if (!w0 || !Array.isArray(w0.techs) || !g) return {
    weapon: w0,
    up: null
  };
  const w = {
    ...w0,
    techs: w0.techs.map(t => ({
      ...t
    }))
  };
  const t = w.techs.find(x => x.slot === slot);
  if (!t) return {
    weapon: w0,
    up: null
  };
  const role = slot === 'f' || slot === 'x';
  const cap = beatQuestWeaponCapStage(w, slot);
  let lv = role ? t.lv || 0 : t.stage,
    m = (t.mastery || 0) + g;
  const from = lv;
  while (lv < cap && m >= beatQuestMasteryNeed(role ? lv + 1 : lv)) {
    m -= beatQuestMasteryNeed(role ? lv + 1 : lv);
    lv += 1;
  }
  if (lv >= cap) m = 0;
  if (role) t.lv = lv;else {
    if (!Number.isFinite(t.pick) || t.pick >= t.stage) t.pick = lv;
    t.stage = lv;
  }
  t.mastery = m;
  return {
    weapon: w,
    up: lv > from ? {
      slot,
      from,
      to: lv
    } : null
  };
};
const beatQuestWeaponPick = (w0, slot, stage) => {
  if (!w0 || !Array.isArray(w0.techs) || slot === 'f' || slot === 'x') return w0;
  const t0 = w0.techs.find(x => x.slot === slot);
  if (!t0) return w0;
  const lo = beatQuestWeaponStartStage(w0.form, w0.rarity, slot);
  const s = Math.max(lo, Math.min(t0.stage, Math.floor(Number(stage)) || t0.stage));
  return {
    ...w0,
    techs: w0.techs.map(t => t.slot === slot ? {
      ...t,
      pick: s
    } : t)
  };
};
const BEAT_QUEST_WEAPON_TECH_RE = /^wq:([\w-]{1,40}):(n|u|f|x|L)$/;
const beatQuestWeaponTechId = (uid, slot) => `wq:${uid}:${slot}`;
const BEAT_QUEST_WEAPON_NAME_PRE = Object.freeze(['超炎', '超蒼炎', '超', '大', 'メガ', 'ギガ', 'テラ', 'コズミック', 'コズミッグ', 'ビッグ', 'ダブル', 'トリプル', 'ドリル']);
const beatQuestWeaponStem = n => {
  for (const p of BEAT_QUEST_WEAPON_NAME_PRE) if (n.startsWith(p) && n.length > p.length + 1) return n.slice(p.length);
  return n;
};
const BEAT_QUEST_WEAPON_RANKS = {};
const beatQuestWeaponRankOf = (sp, flow, stage) => {
  const s = beatQuestWeaponClampStage(stage);
  const names = beatQuestWeaponNamesOf(sp);
  if (!names) return beatQuestWeaponDanOf(flow, s);
  if (!BEAT_QUEST_WEAPON_RANKS[sp]) {
    const rows = [...names.n.slice(0, 9).map((n, i) => ['n', i + 1, n]), ...names.u.slice(0, 9).map((n, i) => ['u', i + 1, n])];
    const rk = rows.map(([f2, s2]) => beatQuestWeaponDanOf(f2, s2)),
      fam = {};
    rows.forEach(([,, n], i) => {
      const k = beatQuestWeaponStem(n);
      (fam[k] = fam[k] || []).push(i);
    });
    for (let loop = 0, moved = true; moved && loop < 20; loop++) {
      moved = false;
      for (const list of Object.values(fam)) for (let j = 1; j < list.length; j++) {
        const a = list[j - 1],
          b = list[j];
        if (rk[b] <= rk[a] && rk[a] < 5) {
          rk[b] = rk[a] + 1;
          moved = true;
        }
      }
      for (const o of [0, 9]) for (let i = o + 1; i < o + 9; i++) if (rk[i] < rk[i - 1]) {
        rk[i] = rk[i - 1];
        moved = true;
      }
    }
    BEAT_QUEST_WEAPON_RANKS[sp] = rk;
  }
  return BEAT_QUEST_WEAPON_RANKS[sp][(flow === 'n' ? 0 : 9) + s - 1];
};
const beatQuestWeaponTechOf = (w, slot) => {
  if (!w || !Array.isArray(w.techs)) return null;
  const t = w.techs.find(x => x.slot === slot);
  if (!t) return null;
  const f = BEAT_QUEST_WEAPON_FORM_BY_ID[w.form];
  const names = beatQuestWeaponNamesOf(w.sp);
  if (!f || !names) return null;
  const id = beatQuestWeaponTechId(w.uid, slot);
  if (slot === 'n' || slot === 'u' || slot === 'L') {
    const flow = slot === 'n' ? 'n' : 'u';
    const s = beatQuestWeaponClampStage(Number.isFinite(t.pick) ? t.pick : t.stage);
    const dan = beatQuestWeaponRankOf(w.sp, flow, s),
      dan0 = beatQuestWeaponDanOf(flow, s);
    return {
      id,
      name: (flow === 'n' ? names.n : names.u)[s - 1],
      kind: flow === 'n' ? 'pow' : 'wise',
      dist: [1],
      power: Math.round(beatQuestWeaponPowerOf(flow, s) * (slot === 'L' ? 1.1 : 1)),
      guts: BEAT_QUEST_WEAPON_DAN_GUTS[dan0],
      rank: dan,
      habit: flow === 'n' ? f.f.habit : 'crit',
      dan,
      stars: beatQuestWeaponStarsOf(dan),
      slot,
      stage: s,
      from: 'weapon',
      sp: w.sp,
      rarity: w.rarity,
      fxMastery: Math.max(0, Math.min(5, s - beatQuestWeaponStartStage(w.form, w.rarity, slot)))
    };
  }
  const nt = slot === 'f' && typeof BEAT_QUEST_NEW_TECHS === 'object' && Array.isArray(BEAT_QUEST_NEW_TECHS[w.sp]) && BEAT_QUEST_NEW_TECHS[w.sp][0];
  const base = nt ? {
    name: nt[0],
    habit: f.f.habit,
    role: BEAT_QUEST_ROLE_OF_SORT[nt[1]] || f.f.role
  } : slot === 'f' ? f.f : BEAT_QUEST_WEAPON_EXTRA_BY_ID[t.id];
  if (!base) return null;
  const dan = Math.max(1, Math.min(5, beatQuestWeaponDanOf('n', f.n)));
  const lv = Math.max(0, Math.min(BEAT_QUEST_WEAPON_ROLE_LV_MAX, Math.floor(Number(t.lv)) || 0));
  return {
    id,
    name: base.name,
    kind: base.role === 'all' ? 'wise' : 'pow',
    dist: base.role === 'all' ? [3] : [1],
    power: Math.round(BEAT_QUEST_WEAPON_DAN_POWER[dan] * 1.05 * (1 + 0.05 * lv)),
    guts: BEAT_QUEST_WEAPON_DAN_GUTS[dan],
    rank: dan,
    habit: base.habit,
    role: base.role,
    dan,
    stars: beatQuestWeaponStarsOf(dan),
    slot,
    lv,
    from: 'weapon',
    sp: w.sp,
    rarity: w.rarity,
    fxMastery: lv
  };
};
const beatQuestWeaponTechs = w => w && Array.isArray(w.techs) ? BEAT_QUEST_WEAPON_SLOTS.map(s => beatQuestWeaponTechOf(w, s)).filter(Boolean) : [];
const beatQuestWeaponFx = w => {
  const R = w && BEAT_QUEST_WEAPON_RARITY[w.rarity];
  if (!R) return {};
  const F = typeof BEAT_QUEST_FORGE === 'object' && BEAT_QUEST_FORGE ? BEAT_QUEST_FORGE : {
    stepUp: 0.08,
    starUp: 0.3,
    plusMax: 10
  };
  const plus = Math.max(0, Math.min(F.plusMax, Math.floor(Number(w.plus)) || 0)),
    star = Math.max(1, Math.min(3, Math.floor(Number(w.star)) || 1));
  return {
    atk: Math.round(R.atk * (1 + F.stepUp * plus) * (1 + F.starUp * (star - 1)) * 1000) / 1000
  };
};
const beatQuestWeaponPickW = (list, rnd) => {
  const sum = list.reduce((n, x) => n + x.w, 0);
  let r = rnd() * sum;
  for (const x of list) {
    r -= x.w;
    if (r < 0) return x.v;
  }
  return list[list.length - 1].v;
};
const beatQuestWeaponRollForm = (rnd = Math.random, freqs = null) => beatQuestWeaponPickW(BEAT_QUEST_WEAPON_FORMS.filter(f => !freqs || freqs.includes(f.freq)).map(f => ({
  v: f.id,
  w: BEAT_QUEST_WEAPON_FREQ_W[f.freq]
})), rnd);
const beatQuestWeaponRollRarity = (rnd = Math.random, min = 'N') => {
  const lo = ['N', 'U', 'R', 'L'].indexOf(min);
  return beatQuestWeaponPickW(['N', 'U', 'R', 'L'].filter((_, i) => i >= Math.max(0, lo)).map(id => ({
    v: id,
    w: BEAT_QUEST_WEAPON_RARITY[id].w
  })), rnd);
};
const beatQuestWeaponMake = ({
  uid,
  sp,
  form,
  rarity
}, rnd = Math.random) => {
  const R = BEAT_QUEST_WEAPON_RARITY[rarity];
  if (!R || !BEAT_QUEST_WEAPON_FORM_BY_ID[form] || !beatQuestWeaponNamesOf(sp)) return null;
  const techs = R.slots.map(slot => {
    if (slot === 'f') return {
      slot,
      lv: 0,
      mastery: 0
    };
    if (slot === 'x') return {
      slot,
      id: BEAT_QUEST_WEAPON_EXTRAS[Math.floor(rnd() * BEAT_QUEST_WEAPON_EXTRAS.length) % BEAT_QUEST_WEAPON_EXTRAS.length].id,
      lv: 0,
      mastery: 0
    };
    const s = beatQuestWeaponStartStage(form, rarity, slot);
    return {
      slot,
      stage: s,
      pick: s,
      mastery: 0
    };
  });
  return {
    uid: String(uid),
    sp,
    form,
    rarity,
    plus: 0,
    star: 1,
    insc: [],
    lock: false,
    isNew: true,
    techs
  };
};
const BEAT_QUEST_WEAPON_DROP = Object.freeze({
  minion: Object.freeze({
    rate: 0.2,
    forms: Object.freeze(['common', 'normal']),
    min: 'N'
  }),
  elite: Object.freeze({
    rate: 0.5,
    forms: Object.freeze(['common', 'normal']),
    min: 'N'
  }),
  mimic: Object.freeze({
    rate: 0.5,
    forms: null,
    min: 'U'
  }),
  boss: Object.freeze({
    rate: 1,
    forms: null,
    min: 'U'
  })
});
const BEAT_QUEST_WEAPON_DROP_RE = /^w:([A-Za-z0-9_]{1,30}):([a-z]{1,12}):(N|U|R|L)(?::([a-z]{1,8}))?$/;
const beatQuestWeaponDropOf = id => {
  const m = typeof id === 'string' ? BEAT_QUEST_WEAPON_DROP_RE.exec(id) : null;
  if (!m) return null;
  const [, sp, form, rarity, x] = m;
  if (!BEAT_QUEST_WEAPON_FORM_BY_ID[form] || !beatQuestWeaponNamesOf(sp)) return null;
  if (x && !BEAT_QUEST_WEAPON_EXTRA_BY_ID[x]) return null;
  return {
    sp,
    form,
    rarity,
    x: x || ''
  };
};
const beatQuestIsWeaponDrop = id => !!beatQuestWeaponDropOf(id);
const BEAT_QUEST_WEAPON_WEEK_FIRST_MIN = 'R';
const beatQuestWeaponDropRoll = ({
  foe,
  won,
  weekFirst = false
}, rnd = Math.random) => {
  const D = foe && BEAT_QUEST_WEAPON_DROP[foe.kind];
  const sps = beatQuestWeaponSpecies();
  if (!won || !D || !sps.length) return '';
  if (D.rate < 1 && rnd() >= D.rate) return '';
  const sp = sps[Math.floor(rnd() * sps.length) % sps.length];
  const first = !!weekFirst && foe.kind === 'boss';
  const form = beatQuestWeaponRollForm(rnd, D.forms),
    rarity = beatQuestWeaponRollRarity(rnd, first ? BEAT_QUEST_WEAPON_WEEK_FIRST_MIN : D.min);
  const x = BEAT_QUEST_WEAPON_RARITY[rarity].slots.includes('x') ? BEAT_QUEST_WEAPON_EXTRAS[Math.floor(rnd() * BEAT_QUEST_WEAPON_EXTRAS.length) % BEAT_QUEST_WEAPON_EXTRAS.length].id : '';
  return `w:${sp}:${form}:${rarity}${x ? `:${x}` : ''}`;
};
const beatQuestWeaponFromDrop = (id, uid = 'drop') => {
  const d = beatQuestWeaponDropOf(id);
  if (!d) return null;
  const w = beatQuestWeaponMake({
    uid,
    sp: d.sp,
    form: d.form,
    rarity: d.rarity
  }, () => 0);
  if (!w) return null;
  return d.x ? {
    ...w,
    techs: w.techs.map(t => t.slot === 'x' ? {
      ...t,
      id: d.x
    } : t)
  } : w;
};
const beatQuestWeaponNum = (v, lo, hi, d) => Number.isFinite(Number(v)) && v !== null && v !== '' && typeof v !== 'boolean' ? Math.max(lo, Math.min(hi, Math.floor(Number(v)))) : d;
const beatQuestNormalizeWeapon = raw => {
  if (!raw || typeof raw !== 'object') return null;
  const uid = typeof raw.uid === 'string' && /^[\w-]{1,40}$/.test(raw.uid) ? raw.uid : null;
  const sp = typeof raw.sp === 'string' && beatQuestWeaponNamesOf(raw.sp) ? raw.sp : null;
  const form = typeof raw.form === 'string' && BEAT_QUEST_WEAPON_FORM_BY_ID[raw.form] ? raw.form : null;
  const rarity = typeof raw.rarity === 'string' && BEAT_QUEST_WEAPON_RARITY[raw.rarity] ? raw.rarity : null;
  if (!uid || !sp || !form || !rarity) return null;
  const w = {
    uid,
    sp,
    form,
    rarity,
    plus: beatQuestWeaponNum(raw.plus, 0, 10, 0),
    star: beatQuestWeaponNum(raw.star, 1, 3, 1),
    insc: Array.isArray(raw.insc) ? typeof beatQuestNormalizeInsc === 'function' ? beatQuestNormalizeInsc(raw.insc) : [] : [],
    lock: raw.lock === true,
    isNew: raw.isNew === true,
    techs: []
  };
  const R = BEAT_QUEST_WEAPON_RARITY[rarity],
    seen = new Set();
  const allowed = new Set([...R.slots, ...(R.add >= 1 ? ['x'] : []), ...(R.add >= 2 ? ['f'] : [])]);
  for (const t of Array.isArray(raw.techs) ? raw.techs : []) {
    if (!t || typeof t !== 'object' || !allowed.has(t.slot) || seen.has(t.slot)) continue;
    if (t.slot === 'x' && !BEAT_QUEST_WEAPON_EXTRA_BY_ID[t.id]) continue;
    seen.add(t.slot);
    if (t.slot === 'f' || t.slot === 'x') {
      const lv = beatQuestWeaponNum(t.lv, 0, BEAT_QUEST_WEAPON_ROLE_LV_MAX, 0);
      w.techs.push({
        slot: t.slot,
        ...(t.slot === 'x' ? {
          id: t.id
        } : {}),
        lv,
        mastery: lv >= BEAT_QUEST_WEAPON_ROLE_LV_MAX ? 0 : beatQuestWeaponNum(t.mastery, 0, 9999, 0)
      });
      continue;
    }
    const lo = beatQuestWeaponStartStage(form, rarity, t.slot),
      cap = beatQuestWeaponCapStage(w, t.slot);
    const stage = Math.max(lo, Math.min(cap, beatQuestWeaponNum(t.stage, 1, 9, lo)));
    const pick = Math.max(lo, Math.min(stage, beatQuestWeaponNum(t.pick, 1, 9, stage)));
    w.techs.push({
      slot: t.slot,
      stage,
      pick,
      mastery: stage >= cap ? 0 : beatQuestWeaponNum(t.mastery, 0, 9999, 0)
    });
  }
  for (const slot of R.slots) if (!seen.has(slot) && slot !== 'f' && slot !== 'x') {
    const s = beatQuestWeaponStartStage(form, rarity, slot);
    w.techs.push({
      slot,
      stage: s,
      pick: s,
      mastery: 0
    });
  }
  w.techs.sort((a, b) => BEAT_QUEST_WEAPON_SLOTS.indexOf(a.slot) - BEAT_QUEST_WEAPON_SLOTS.indexOf(b.slot));
  return w;
};
const BEAT_QUEST_PLAIN_WEAPON = Object.freeze({
  start: 1,
  cap: 3
});
const beatQuestNormalizePlainMastery = raw => {
  const stage = beatQuestWeaponNum(raw && raw.stage, BEAT_QUEST_PLAIN_WEAPON.start, BEAT_QUEST_PLAIN_WEAPON.cap, BEAT_QUEST_PLAIN_WEAPON.start);
  return {
    stage,
    pick: Math.max(1, Math.min(stage, beatQuestWeaponNum(raw && raw.pick, 1, 9, stage))),
    mastery: stage >= BEAT_QUEST_PLAIN_WEAPON.cap ? 0 : beatQuestWeaponNum(raw && raw.mastery, 0, 9999, 0)
  };
};
const beatQuestNormalizeWeapons = raw => {
  const src = raw && typeof raw === 'object' ? raw : {};
  const items = [],
    seen = new Set();
  for (const x of Array.isArray(src.items) ? src.items : []) {
    const w = beatQuestNormalizeWeapon(x);
    if (w && !seen.has(w.uid) && items.length < BEAT_QUEST_WEAPON_BAG_MAX) {
      seen.add(w.uid);
      items.push(w);
    }
  }
  const scores = {};
  if (src.scores && typeof src.scores === 'object') for (const [k, v] of Object.entries(src.scores)) if ((BEAT_QUEST_WEAPON_FORM_BY_ID[k] || BEAT_QUEST_WEAPON_EXTRA_BY_ID[k]) && beatQuestWeaponNum(v, 0, 9999, 0) > 0) scores[k] = beatQuestWeaponNum(v, 0, 9999, 0);
  const plain = {};
  if (src.plain && typeof src.plain === 'object') for (const [k, v] of Object.entries(src.plain)) if (/^[\w-]{1,40}$/.test(k) && v && typeof v === 'object') plain[k] = beatQuestNormalizePlainMastery(v);
  return {
    v: 1,
    items,
    scores,
    plain
  };
};
const beatQuestNormalizeWield = (raw, weapons, spOf = null) => {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  const byUid = new Map((weapons && weapons.items || []).map(w => [w.uid, w]));
  for (const [k, uid] of Object.entries(raw)) {
    if (typeof k !== 'string' || !k || k.length > 70 || typeof uid !== 'string') continue;
    const w = byUid.get(uid);
    if (!w) continue;
    const sp = typeof spOf === 'function' ? spOf(k) : null;
    if (sp && sp !== w.sp) continue;
    out[k] = uid;
  }
  const used = new Set();
  for (const k of Object.keys(out)) {
    if (used.has(out[k])) delete out[k];else used.add(out[k]);
  }
  return out;
};
const beatQuestWieldOf = (wield, weapons, memberKey, sp) => {
  const uid = wield && typeof wield === 'object' ? wield[memberKey] : null;
  if (!uid) return null;
  const w = (weapons && weapons.items || []).find(x => x.uid === uid) || null;
  return w && (!sp || w.sp === sp) ? w : null;
};
const BEAT_QUEST_WIELD_SUB_KEY = 'mh_beat_quest_wield_sub_v1';
const BEAT_QUEST_SUB = Object.freeze({
  max: 3,
  stat: 0.3,
  slots: Object.freeze(['n', 'u'])
});
const beatQuestNormalizeWieldSub = (raw, weapons, wield = {}, spOf = null) => {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const byUid = new Map((weapons && weapons.items || []).map(w => [w.uid, w]));
  const used = new Set(Object.values(wield && typeof wield === 'object' ? wield : {}).filter(u => typeof u === 'string'));
  for (const [k, list] of Object.entries(raw)) {
    if (typeof k !== 'string' || !k || k.length > 70 || !Array.isArray(list)) continue;
    const sp = typeof spOf === 'function' ? spOf(k) : null;
    const main = wield && typeof wield[k] === 'string' ? byUid.get(wield[k]) : null;
    const mine = [];
    for (const x of list) {
      if (mine.length >= BEAT_QUEST_SUB.max || !x || typeof x !== 'object' || typeof x.u !== 'string') continue;
      const w = byUid.get(x.u);
      if (!w || used.has(w.uid)) continue;
      if (sp && sp !== w.sp || main && main.sp !== w.sp) continue;
      used.add(w.uid);
      mine.push({
        u: w.uid,
        s: BEAT_QUEST_SUB.slots.includes(x.s) ? x.s : 'n'
      });
    }
    if (mine.length) out[k] = mine;
  }
  return out;
};
const beatQuestSubOf = (sub, weapons, memberKey, sp) => {
  const list = sub && typeof sub === 'object' && Array.isArray(sub[memberKey]) ? sub[memberKey] : [];
  const byUid = new Map((weapons && weapons.items || []).map(w => [w.uid, w]));
  return list.slice(0, BEAT_QUEST_SUB.max).map(x => ({
    w: x && byUid.get(x.u),
    s: x && BEAT_QUEST_SUB.slots.includes(x.s) ? x.s : 'n'
  })).filter(x => x.w && (!sp || x.w.sp === sp));
};
const beatQuestSubTech = (w, s) => {
  const t = beatQuestWeaponTechOf(w, s);
  return t ? {
    ...t,
    sub: true
  } : null;
};
const beatQuestSubSumKey = k => typeof BEAT_QUEST_FX_SUM_KEYS !== 'undefined' ? BEAT_QUEST_FX_SUM_KEYS.includes(k) : k === 'atk' || k === 'hp' || k === 'guardUp';
const beatQuestSubFx = subs => {
  const out = {};
  for (const x of subs) for (const [k, v] of Object.entries(beatQuestWeaponFx(x.w))) if (Number.isFinite(v) && beatQuestSubSumKey(k)) out[k] = (out[k] || 0) + v * BEAT_QUEST_SUB.stat;
  for (const k of Object.keys(out)) out[k] = Math.round(out[k] * 1000) / 1000;
  return out;
};
const beatQuestWeaponState = (wRaw, wieldRaw, subRaw, party, readOk = true) => {
  const weapons = beatQuestNormalizeWeapons(wRaw);
  const members = party && Array.isArray(party.members) ? party.members : [];
  const spOf = k => {
    const m = members.find(x => beatQuestMemberKey(x) === k);
    return m ? m.sp : null;
  };
  const wield = beatQuestNormalizeWield(wieldRaw, weapons, spOf);
  const got = new Set(weapons.items.map(w => w.uid));
  const wkeep = wRaw && Array.isArray(wRaw.items) ? wRaw.items.filter(x => x && typeof x === 'object' && !(typeof x.uid === 'string' && got.has(x.uid))).slice(0, BEAT_QUEST_WEAPON_BAG_MAX) : [];
  const shape = v => v === null || v === undefined || typeof v === 'object' && !Array.isArray(v);
  const wok = readOk === true && shape(wRaw) && shape(wieldRaw) && shape(subRaw) && !(wRaw && wRaw.items !== undefined && !Array.isArray(wRaw.items));
  return {
    weapons,
    wield,
    wsub: beatQuestNormalizeWieldSub(subRaw, weapons, wield, spOf),
    wkeep,
    wok
  };
};
const beatQuestWeaponsForSave = (weapons, wkeep) => ({
  ...weapons,
  items: [...(weapons && weapons.items || []), ...(Array.isArray(wkeep) ? wkeep : [])]
});
const beatQuestWieldApply = (wield, sub, key, uid) => {
  const nw = Object.fromEntries(Object.entries(wield || {}).filter(([k, u]) => k !== key && u !== uid));
  if (uid) nw[key] = uid;
  const ns = {};
  for (const [k, list] of Object.entries(sub || {})) {
    const l = (list || []).filter(x => x && x.u !== uid);
    if (l.length) ns[k] = l;
  }
  return {
    wield: nw,
    sub: ns
  };
};
const beatQuestSubApply = (wield, sub, key, i, uid, s) => {
  const nw = Object.fromEntries(Object.entries(wield || {}).filter(([k, u]) => !(uid && u === uid && k !== key)));
  if (uid && nw[key] === uid) return null;
  const ns = {};
  for (const [k, list] of Object.entries(sub || {})) {
    const l = (list || []).filter(x => x && !(uid && x.u === uid && !(k === key)));
    if (l.length) ns[k] = l;
  }
  const mine = [...(ns[key] || [])];
  const idx = Math.max(0, Math.min(BEAT_QUEST_SUB.max - 1, Math.floor(Number(i)) || 0));
  const flow = BEAT_QUEST_SUB.slots.includes(s) ? s : 'n';
  const j = uid ? mine.findIndex(x => x.u === uid) : -1;
  if (j >= 0) mine[j] = {
    u: uid,
    s: flow
  };else if (uid) {
    if (idx < mine.length) mine[idx] = {
      u: uid,
      s: flow
    };else mine.push({
      u: uid,
      s: flow
    });
  } else mine.splice(idx, 1);
  if (mine.length) ns[key] = mine.slice(0, BEAT_QUEST_SUB.max);else delete ns[key];
  return {
    wield: nw,
    sub: ns
  };
};
const beatQuestWeaponsAddFromLog = (weapons, logs) => {
  let items = weapons && weapons.items || [];
  const ups = [];
  for (const x of Array.isArray(logs) ? logs : []) {
    if (!x || x.k !== 'ally' && x.k !== 'heal' || typeof x.id !== 'string') continue;
    const mm = BEAT_QUEST_WEAPON_TECH_RE.exec(x.id);
    if (!mm) continue;
    const gain = beatQuestMasteryGain((Number(x.rate) || 0) / 100, x.full === true);
    if (!gain) continue;
    const i = items.findIndex(w => w.uid === mm[1]);
    if (i < 0) continue;
    const r = beatQuestWeaponAddMastery(items[i], mm[2], gain);
    if (r.weapon !== items[i]) {
      items = items.map((w, j) => j === i ? r.weapon : w);
      if (r.up) ups.push({
        uid: mm[1],
        ...r.up
      });
    }
  }
  return {
    weapons: items === (weapons && weapons.items || []) ? weapons : {
      ...weapons,
      items
    },
    ups
  };
};
const BEAT_QUEST_STARTER_KEY = 'mh_beat_quest_starter_v1';
const BEAT_QUEST_STARTER_MATES = Object.freeze(['Tiger', 'Suezo', 'Mocchi']);
const BEAT_QUEST_FEW_MUL = Object.freeze({
  1: 0.45,
  2: 0.7
});
const beatQuestStarterChoices = () => {
  const ids = typeof BEAT_QUEST_SPECIES_IDS !== 'undefined' ? BEAT_QUEST_SPECIES_IDS : [];
  const wp = typeof beatQuestWeaponSpecies === 'function' ? new Set(beatQuestWeaponSpecies()) : null;
  return ids.filter(sp => !wp || wp.has(sp));
};
const beatQuestStarterElOf = sp => {
  const s = typeof beatQuestSpeciesOf === 'function' ? beatQuestSpeciesOf(sp) : null;
  return s ? s.el : '';
};
const beatQuestStarterMatesOf = pick => {
  const el = beatQuestStarterElOf(pick);
  return BEAT_QUEST_STARTER_MATES.filter(sp => sp !== pick && beatQuestStarterElOf(sp) !== el).slice(0, 2);
};
const beatQuestNormalizeStarter = raw => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || raw.v !== 1 || typeof raw.pick !== 'string') return null;
  if (!beatQuestStarterChoices().includes(raw.pick)) return null;
  const got = new Set(Array.isArray(raw.joined) ? raw.joined.filter(x => typeof x === 'string') : []);
  const mates = beatQuestStarterMatesOf(raw.pick);
  const joined = [];
  for (const sp of mates) {
    if (!got.has(sp)) break;
    joined.push(sp);
  }
  return {
    v: 1,
    pick: raw.pick,
    joined
  };
};
const beatQuestStarterLocked = st => !!st && st.joined.length < 2;
const beatQuestStarterJoinFor = (st, no) => {
  if (!st) return [];
  const need = Math.max(0, Math.min(2, Math.floor(Number(no) || 0) - 1));
  return beatQuestStarterMatesOf(st.pick).slice(st.joined.length, need);
};
const beatQuestFieldParty = (party, st) => {
  if (!party || !beatQuestStarterLocked(st)) return party;
  const ok = new Set([st.pick, ...st.joined]);
  const members = party.members.filter(m => !m.from && ok.has(m.sp));
  return members.length ? {
    ...party,
    members
  } : party;
};
const beatQuestStarterParty = (party, pick) => {
  const bank = {
    ...(party && party.bank || {})
  };
  (party && party.members || []).forEach(m => {
    const k = typeof beatQuestMemberKey === 'function' ? beatQuestMemberKey(m) : m.sp;
    const v = Number(m.exp) || 0;
    if (k && v > (Number(bank[k]) || 0)) bank[k] = v;
  });
  const raw = {
    ...(party || {}),
    bank,
    members: [pick, ...beatQuestStarterMatesOf(pick)].map(sp => ({
      sp,
      exp: Number(bank[sp]) || 0
    }))
  };
  return typeof beatQuestNormalizeParty === 'function' ? beatQuestNormalizeParty(raw) : raw;
};
const beatQuestStarterCast = () => {
  const st = typeof BEAT_QUEST_STORE !== 'undefined' ? BEAT_QUEST_STORE.get().starter : null;
  const nm = sp => typeof beatQuestMonName === 'function' ? beatQuestMonName(sp) : sp;
  if (!st) return {
    has: false,
    pickSp: '',
    pick: '相棒',
    j1: '仲間',
    j2: '仲間',
    rest: BEAT_QUEST_STARTER_MATES.map(nm).join('と')
  };
  const mates = beatQuestStarterMatesOf(st.pick);
  return {
    has: true,
    pickSp: st.pick,
    pick: nm(st.pick),
    j1: nm(mates[0]),
    j2: nm(mates[1]),
    rest: BEAT_QUEST_STARTER_MATES.filter(sp => sp !== st.pick).map(nm).join('と')
  };
};
const beatQuestStarterLineOk = (l, c) => {
  const n = l && l.need;
  if (!n) return true;
  return n === 'pick' ? c.has : n === 'noPick' ? !c.has : n === 'pickPixie' ? c.pickSp === 'Pixie' : n === 'notPickPixie' ? c.pickSp !== 'Pixie' : true;
};
const beatQuestStarterFill = (s, c) => typeof s === 'string' ? s.replace(/\{(pick|j1|j2|rest)\}/g, (_, k) => c[k]) : s;
const beatQuestStarterApply = lines => {
  const c = beatQuestStarterCast();
  return (Array.isArray(lines) ? lines : []).filter(l => beatQuestStarterLineOk(l, c)).map(l => l && (/\{(pick|j1|j2|rest)\}/.test(l.t || '') || /\{(pick|j1|j2|rest)\}/.test(l.fxText || '')) ? {
    ...l,
    t: beatQuestStarterFill(l.t, c),
    fxText: beatQuestStarterFill(l.fxText, c)
  } : l);
};
const BEAT_QUEST_STARTER_ASK = (() => {
  let cb = null;
  const ls = new Set();
  return {
    get: () => cb,
    set: f => {
      cb = f;
      ls.forEach(fn => fn(cb));
    },
    subscribe: fn => {
      ls.add(fn);
      return () => ls.delete(fn);
    }
  };
})();
const beatQuestStarterAsk = onPick => BEAT_QUEST_STARTER_ASK.set(onPick);
const BEAT_QUEST_STARTER_CSS = `
.mhbqs{position:fixed;inset:0;z-index:90;display:flex;flex-direction:column;background:#0b0a14;color:#fff;padding:calc(var(--mh-sa-top,0px) + 12px) 12px 0}
.mhbqs-bg{position:absolute;inset:0;background:url(images/story-bg/bq_castle_hall.jpg) center/cover;filter:brightness(.3) saturate(.5);pointer-events:none}
.mhbqs>*{position:relative}
.mhbqs-hd{display:flex;align-items:center;gap:8px}
.mhbqs-hd img{width:44px;height:44px;border-radius:50%;border:2px solid #fde68a;background:#2a2340;flex:none}
.mhbqs-hd p{flex:1;background:#fffdf5;color:#2b2536;border-radius:12px;padding:7px 10px;font-size:13px;line-height:1.45;margin:0}
.mhbqs-hd p i{display:block;font-style:normal;font-size:10px;color:#a16207;font-weight:700}
.mhbqs h2{font-size:19px;font-weight:900;letter-spacing:.12em;text-align:center;margin:10px 0 8px}
.mhbqs-list{flex:1;min-height:0;overflow-y:auto;margin-top:8px;padding-bottom:8px}
.mhbqs-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
.mhbqs-card{position:relative;border-radius:12px;background:rgba(22,20,42,.9);border:2px solid rgba(255,255,255,.12);padding:4px 4px 6px;text-align:center;color:#fff}
.mhbqs-card .art{width:100%;aspect-ratio:1;display:block;object-fit:contain}
.mhbqs-card b{display:block;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhbqs-card .el{position:absolute;top:5px;left:5px}
.mhbqs-card[aria-pressed="true"]{border-color:#fde047;background:rgba(60,48,12,.92)}
.mhbqs-card[aria-pressed="true"] b{color:#fde047}
.mhbqs-ft{margin:0 -12px;padding:10px 12px calc(var(--mh-sa-bottom,0px) + 14px);background:rgba(12,11,24,.97);border-top:1px solid rgba(255,255,255,.14)}
.mhbqs-sel{display:flex;align-items:center;gap:10px;min-height:58px}
.mhbqs-sel .art{width:58px;height:58px;flex:none}
.mhbqs-sel .t{flex:1;min-width:0}
.mhbqs-sel .n{display:flex;align-items:center;gap:6px;font-size:17px;font-weight:800}
.mhbqs-sel .n small{font-size:11px;font-weight:400;color:#cbd5e1;margin-left:auto;white-space:nowrap}
.mhbqs-sel .none{font-size:13px;color:#a8a3c4}
.mhbqs-ft .mhg-plate{width:100%;margin-top:10px}
@media (max-height:600px){.mhbqs-hd img{width:36px;height:36px}.mhbqs h2{font-size:16px;margin:6px 0}.mhbqs-sel .art{width:46px;height:46px}.mhbqs-ft{padding-top:8px}}
`;
const BeatQuestStarterHost = () => {
  const [box, setBox] = React.useState(() => ({
    cb: BEAT_QUEST_STARTER_ASK.get()
  }));
  React.useEffect(() => BEAT_QUEST_STARTER_ASK.subscribe(f => setBox({
    cb: f
  })), []);
  const cb = box.cb;
  return cb ? React.createElement(BeatQuestStarterPick, {
    onPick: sp => {
      BEAT_QUEST_STARTER_ASK.set(null);
      cb(sp);
    }
  }) : null;
};
const BeatQuestStarterPick = ({
  onPick
}) => {
  const [el, setEl] = React.useState('all');
  const [sel, setSel] = React.useState('');
  const listRef = React.useRef(null);
  const choices = beatQuestStarterChoices();
  const shown = choices.filter(sp => el === 'all' || beatQuestStarterElOf(sp) === el);
  const chooseEl = v => {
    setEl(v);
    try {
      if (listRef.current) listRef.current.scrollTop = 0;
    } catch (_) {}
  };
  const sp = sel ? beatQuestSpeciesOf(sel) : null;
  const stats = sel ? beatQuestStatsAtLv(sel, 1) : null;
  return React.createElement("div", {
    "data-beat-quest-starter": true,
    className: "mhbqs",
    role: "dialog",
    "aria-label": "相棒を選ぶ"
  }, React.createElement("style", null, BEAT_QUEST_STARTER_CSS), React.createElement("div", {
    className: "mhbqs-bg",
    "aria-hidden": "true"
  }), React.createElement("div", {
    className: "mhbqs-hd"
  }, React.createElement("img", {
    src: "images/story-guests/takt_face.png",
    alt: "",
    draggable: false
  }), React.createElement("p", null, React.createElement("i", null, "タクト"), "いっしょに行く1体を、好きに選んでください")), React.createElement("h2", null, "相棒を選ぶ"), React.createElement(SegSwitch, {
    "data-beat-quest-starter-el": true,
    items: beatQuestPickElItems(),
    value: el,
    onChange: chooseEl,
    style: {
      display: 'flex',
      width: '100%'
    }
  }), React.createElement("div", {
    ref: listRef,
    className: "mhbqs-list"
  }, React.createElement("div", {
    className: "mhbqs-grid"
  }, shown.map(x => React.createElement("button", {
    key: x,
    type: "button",
    "data-beat-quest-starter-card": x,
    className: "mhbqs-card",
    "aria-pressed": sel === x,
    onClick: () => setSel(x)
  }, React.createElement("span", {
    className: "el"
  }, React.createElement(BeatQuestElementIcon, {
    el: beatQuestStarterElOf(x),
    size: 16
  })), React.createElement(BeatQuestBody, {
    m: {
      sp: x
    },
    size: 200,
    className: "art"
  }), React.createElement("b", null, beatQuestMonName(x)))))), React.createElement("div", {
    className: "mhbqs-ft"
  }, React.createElement("div", {
    "data-beat-quest-starter-sel": true,
    className: "mhbqs-sel"
  }, sp ? React.createElement(BeatQuestBody, {
    m: {
      sp: sel
    },
    size: 120,
    className: "art"
  }) : null, sp ? React.createElement("div", {
    className: "t"
  }, React.createElement("div", {
    className: "n"
  }, React.createElement(BeatQuestElementIcon, {
    el: sp.el,
    size: 18
  }), beatQuestMonName(sel), React.createElement("small", null, "必殺 ", sp.skillName)), React.createElement(BeatQuestStatRow, {
    s: stats
  })) : React.createElement("p", {
    className: "none"
  }, "まだ選んでいません")), React.createElement(PlateButton, {
    "data-beat-quest-starter-go": true,
    disabled: !sel,
    onClick: () => {
      if (sel) onPick(sel);
    }
  }, "この相棒と行く")));
};
const BEAT_QUEST_RESET_KEYS = Object.freeze(['mh_beat_quest_party_v1', 'mh_beat_quest_best_v1', 'mh_beat_quest_story_v1', 'mh_beat_quest_tutorial_v1', 'mh_beat_quest_starter_v1', 'mh_beat_quest_weapons_v1', 'mh_beat_quest_wield_v1', 'mh_beat_quest_wield_sub_v1', 'mh_beat_quest_gear_v1', 'mh_beat_quest_loadout_v1', 'mh_beat_quest_gear_book_v1', 'mh_beat_quest_mats_v1', 'mh_beat_quest_ui_v1', 'mh_beat_quest_weekly_v1', 'mh_beat_quest_tx_v1']);
const beatQuestResetSave = async () => {
  let ok = true;
  for (const k of BEAT_QUEST_RESET_KEYS) {
    try {
      if ((await storeSet(k, null)) === false) ok = false;
    } catch (_) {
      ok = false;
    }
    try {
      if (typeof window !== 'undefined' && window.localStorage) window.localStorage.removeItem(k);
    } catch (_) {}
  }
  return ok;
};
const BeatQuestResetDebug = () => {
  const [busy, setBusy] = React.useState(false);
  const run = async () => {
    if (busy) return;
    if (!window.confirm('ビートクエストのセーブ(隊・経験値・物語の進み・武器・熟練・案内の見た印・相棒など)を消します。共通の装備・ダンジョン・無限回廊・ランキングは消えません。よろしいですか？')) return;
    setBusy(true);
    const ok = await beatQuestResetSave();
    window.alert(ok ? 'ビートクエストのセーブを消しました。読み込み直します' : '一部を消せませんでした。読み込み直します');
    try {
      window.location.reload();
    } catch (_) {
      setBusy(false);
    }
  };
  return React.createElement("section", {
    "data-debug-beat-quest-reset": true,
    className: "mb-3 rounded-2xl border border-amber-400/50 bg-amber-950/25 p-3"
  }, React.createElement("h3", {
    className: "text-xs font-black text-amber-200"
  }, "ビートクエスト"), React.createElement("button", {
    type: "button",
    "data-debug-beat-quest-reset-go": true,
    disabled: busy,
    onClick: run,
    className: "mt-2 w-full min-h-[44px] rounded-xl border-2 border-amber-400/60 bg-amber-900/40 text-sm font-black text-amber-100"
  }, "ビートクエストのセーブを消す"));
};
const MULTI_STAMP_KEY = 'mh_multi_stamps_v1';
const MULTI_STAMP_PREFS_KEY = 'mh_multi_stamp_prefs_v1';
const MULTI_STAMP_SEND_GAP_MS = 2000;
const MULTI_STAMP_SAME_MAX = 3;
const MULTI_STAMP_RECV_GAP_MS = 2000;
const MULTI_STAMP_SLOT_BASE = 8;
const MULTI_STAMP_SLOT_STEP = 4;
const MULTI_STAMP_SLOT_BUY_MAX = 2;
const MULTI_STAMP_CUSTOM_ID = 'x';
const MULTI_STAMP_CUSTOM_MAX = 10;
const MULTI_STAMP_WORD_CLAMP = Object.freeze({
  display: '-webkit-box',
  WebkitBoxOrient: 'vertical',
  WebkitLineClamp: 2,
  overflow: 'hidden',
  overflowWrap: 'anywhere',
  wordBreak: 'break-all',
  lineHeight: 1.15
});
const multiStampCleanText = v => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MULTI_STAMP_CUSTOM_MAX);
const MULTI_STAMP_ASSISTANT_IDS = Object.freeze(['mua', 'kiki', 'momosuke', 'dra', 'atsu', 'kyuko', 'sorashido', 'erubin']);
const MULTI_STAMP_EXPRESSIONS = Object.freeze(['happy', 'excited', 'wink', 'surprise', 'troubled', 'crying', 'angry', 'normal']);
const MULTI_STAMP_START_EXPRESSION = 'happy';
const MULTI_STAMP_WORDS = Object.freeze([{
  id: 'w01',
  pack: 'base',
  text: 'よろしく！'
}, {
  id: 'w02',
  pack: 'base',
  text: 'ナイス！'
}, {
  id: 'w03',
  pack: 'base',
  text: 'すごい！'
}, {
  id: 'w04',
  pack: 'base',
  text: 'ありがとう！'
}, {
  id: 'w05',
  pack: 'base',
  text: '待って！'
}, {
  id: 'w06',
  pack: 'base',
  text: 'ドンマイ…'
}, {
  id: 'w07',
  pack: 'base',
  text: 'もう1回！'
}, {
  id: 'w08',
  pack: 'base',
  text: 'またね！'
}, {
  id: 'g01',
  pack: 'greet',
  text: 'おつかれ！'
}, {
  id: 'g02',
  pack: 'greet',
  text: 'GG！'
}, {
  id: 'g03',
  pack: 'greet',
  text: 'がんばろ！'
}, {
  id: 'g04',
  pack: 'greet',
  text: '準備OK！'
}, {
  id: 'g05',
  pack: 'greet',
  text: 'はじめまして！'
}, {
  id: 'g06',
  pack: 'greet',
  text: 'おかえり！'
}, {
  id: 'g07',
  pack: 'greet',
  text: 'ただいま！'
}, {
  id: 'g08',
  pack: 'greet',
  text: 'おはよう！'
}, {
  id: 'g09',
  pack: 'greet',
  text: 'おやすみ！'
}, {
  id: 'g10',
  pack: 'greet',
  text: 'ごめんね！'
}, {
  id: 'f01',
  pack: 'feel',
  text: '天才！'
}, {
  id: 'f02',
  pack: 'feel',
  text: 'くやしい！'
}, {
  id: 'f03',
  pack: 'feel',
  text: '強すぎ！'
}, {
  id: 'f04',
  pack: 'feel',
  text: 'ほっとした…'
}, {
  id: 'f05',
  pack: 'feel',
  text: 'うれしい！'
}, {
  id: 'f06',
  pack: 'feel',
  text: 'びっくり！'
}, {
  id: 'f07',
  pack: 'feel',
  text: 'やったー！'
}, {
  id: 'f08',
  pack: 'feel',
  text: 'たのしい！'
}, {
  id: 'f09',
  pack: 'feel',
  text: 'えっ…'
}, {
  id: 'f10',
  pack: 'feel',
  text: 'さすが！'
}, {
  id: 'b01',
  pack: 'beat',
  text: 'いい曲！'
}, {
  id: 'b02',
  pack: 'beat',
  text: 'FC！'
}, {
  id: 'b03',
  pack: 'beat',
  text: 'もう1曲！'
}, {
  id: 'b04',
  pack: 'beat',
  text: '次いこう！'
}, {
  id: 'b05',
  pack: 'beat',
  text: 'この曲好き！'
}, {
  id: 'b06',
  pack: 'beat',
  text: 'むずかしい…'
}, {
  id: 'b07',
  pack: 'beat',
  text: 'HELLいく？'
}, {
  id: 'b08',
  pack: 'beat',
  text: 'おまかせで！'
}, {
  id: 'b09',
  pack: 'beat',
  text: 'ノーツ多い！'
}, {
  id: 'b10',
  pack: 'beat',
  text: 'ノリノリ！'
}, {
  id: 'c01',
  pack: 'card',
  text: '考え中…'
}, {
  id: 'c02',
  pack: 'card',
  text: 'いい手！'
}, {
  id: 'c03',
  pack: 'card',
  text: '引きが強い！'
}, {
  id: 'c04',
  pack: 'card',
  text: '逆転だ！'
}, {
  id: 'c05',
  pack: 'card',
  text: '守りが固い！'
}, {
  id: 'c06',
  pack: 'card',
  text: '切り札！'
}, {
  id: 'c07',
  pack: 'card',
  text: 'もう1戦！'
}, {
  id: 'c08',
  pack: 'card',
  text: '計算どおり！'
}, {
  id: 'c09',
  pack: 'card',
  text: 'あぶなかった…'
}, {
  id: 'c10',
  pack: 'card',
  text: 'ナイス判断！'
}]);
const MULTI_STAMP_WORD_PACKS = Object.freeze([{
  pack: 'greet',
  name: 'あいさつ'
}, {
  pack: 'feel',
  name: '気持ち'
}, {
  pack: 'beat',
  name: 'モンヒロビート'
}, {
  pack: 'card',
  name: 'MFバトルカード'
}]);
const MULTI_STAMP_MONSTER_SETS = Object.freeze([['Mocchi', 'Suezo', 'Golem', 'Tiger', 'Ham'], ['Pixie', 'Mia', 'Pandora', 'Monol', 'Oboro'], ['Plant', 'Zan', 'Eiki', 'KenshiMocchi', 'Mitarashi'], ['Ark', 'Iblis', 'Snegurochka', 'Undine', 'Yaobikuni'], ['Yggdrasil', 'MelWhip', 'Melody', 'Kuromy', 'Ghost'], ['Spooky', 'Illumine', 'Dreamy', 'Kyubi', 'Orihime']]);
const MULTI_STAMP_PRICE = Object.freeze({
  face: 400,
  faceAllPer: 300,
  monster: 400,
  words: 300,
  slot: 600
});
const multiStampAssistant = id => (typeof ASSISTANTS !== 'undefined' && Array.isArray(ASSISTANTS) ? ASSISTANTS.find(a => a && a.id === id) : null) || null;
const multiStampMonster = id => {
  try {
    const m = ALL_PLAYER_MONSTERS[id];
    return m && (m.faceIconUrl || m.iconUrl) ? m : null;
  } catch (_) {
    return null;
  }
};
const multiStampFaceSrc = fid => {
  const s = String(fid || '');
  let m = /^a\.([a-z]+)\.([a-z]+)$/.exec(s);
  if (m) {
    const who = multiStampAssistant(m[1]);
    if (!who || !who.imagePrefix || !who.imageDir || !MULTI_STAMP_EXPRESSIONS.includes(m[2]) || !MULTI_STAMP_ASSISTANT_IDS.includes(m[1])) return null;
    return `${who.imageDir}/face/${who.imagePrefix}_${m[2]}.PNG`;
  }
  m = /^m\.([A-Za-z]+)$/.exec(s);
  if (m && MULTI_STAMP_MONSTER_SETS.some(set => set.includes(m[1]))) {
    const mon = multiStampMonster(m[1]);
    return mon ? mon.faceIconUrl || mon.iconUrl : null;
  }
  return null;
};
const multiStampFaceName = fid => {
  const s = String(fid || '');
  const a = /^a\.([a-z]+)\./.exec(s);
  if (a) {
    const who = multiStampAssistant(a[1]);
    return who ? who.name : '';
  }
  const m = /^m\.([A-Za-z]+)$/.exec(s);
  if (m) {
    const mon = multiStampMonster(m[1]);
    return mon ? mon.name : '';
  }
  return '';
};
const multiStampWord = wid => MULTI_STAMP_WORDS.find(w => w.id === wid) || null;
const multiStampCleanFace = v => typeof v === 'string' && v.length <= 40 && multiStampFaceSrc(v) ? v : null;
const multiStampCleanWord = v => typeof v === 'string' && (v === MULTI_STAMP_CUSTOM_ID || multiStampWord(v)) ? v : null;
const MULTI_STAMP_SHOP_OFFERS = Object.freeze([...MULTI_STAMP_ASSISTANT_IDS.map(id => ({
  id: `stamp_face_${id}`,
  kind: 'stamp',
  group: 'face',
  assistantId: id
})), {
  id: 'stamp_face_all',
  kind: 'stamp',
  group: 'faceAll'
}, ...MULTI_STAMP_MONSTER_SETS.map((set, i) => ({
  id: `stamp_mon_${i + 1}`,
  kind: 'stamp',
  group: 'monster',
  monsters: set
})), ...MULTI_STAMP_WORD_PACKS.map(p => ({
  id: `stamp_words_${p.pack}`,
  kind: 'stamp',
  group: 'words',
  pack: p.pack
})), {
  id: 'stamp_slot',
  kind: 'stamp',
  group: 'slot'
}]);
const multiStampOffer = id => MULTI_STAMP_SHOP_OFFERS.find(o => o.id === id) || null;
const multiStampDefaultSlots = () => MULTI_STAMP_ASSISTANT_IDS.map((id, i) => ({
  f: `a.${id}.${MULTI_STAMP_START_EXPRESSION}`,
  w: MULTI_STAMP_WORDS[i].id
}));
const multiStampOwnsFace = (owned, fid) => {
  const s = String(fid || '');
  const a = /^a\.([a-z]+)\.([a-z]+)$/.exec(s);
  if (a) return MULTI_STAMP_ASSISTANT_IDS.includes(a[1]) && MULTI_STAMP_EXPRESSIONS.includes(a[2]) && (a[2] === MULTI_STAMP_START_EXPRESSION || owned.includes(`stamp_face_${a[1]}`));
  const m = /^m\.([A-Za-z]+)$/.exec(s);
  if (m) return MULTI_STAMP_MONSTER_SETS.some((set, i) => set.includes(m[1]) && owned.includes(`stamp_mon_${i + 1}`)) && !!multiStampMonster(m[1]);
  return false;
};
const multiStampOwnsWord = (owned, wid) => {
  if (wid === MULTI_STAMP_CUSTOM_ID) return true;
  const w = multiStampWord(wid);
  return !!w && (w.pack === 'base' || owned.includes(`stamp_words_${w.pack}`));
};
const multiStampSlotClean = x => x.w === MULTI_STAMP_CUSTOM_ID ? {
  f: x.f,
  w: x.w,
  t: multiStampCleanText(x.t)
} : {
  f: x.f,
  w: x.w
};
const multiStampSlotLabel = x => x ? x.w === MULTI_STAMP_CUSTOM_ID ? multiStampCleanText(x.t) : (multiStampWord(x.w) || {}).text || '' : '';
const multiStampSlotKey = x => `${x.f}|${x.w}${x.w === MULTI_STAMP_CUSTOM_ID ? `|${multiStampCleanText(x.t)}` : ''}`;
const multiStampSlotMax = owned => MULTI_STAMP_SLOT_BASE + MULTI_STAMP_SLOT_STEP * Math.min(MULTI_STAMP_SLOT_BUY_MAX, owned.filter(x => x === 'stamp_slot').length);
const normalizeMultiStamps = raw => {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : null;
  const owned = (o && Array.isArray(o.owned) ? o.owned : []).filter(x => typeof x === 'string' && multiStampOffer(x) && x !== 'stamp_face_all').slice(0, 60);
  const ownedClean = [...new Set(owned.filter(x => x !== 'stamp_slot')), ...owned.filter(x => x === 'stamp_slot').slice(0, MULTI_STAMP_SLOT_BUY_MAX)];
  const max = multiStampSlotMax(ownedClean);
  const slots = o && Array.isArray(o.slots) ? o.slots.slice(0, max).map(x => x && typeof x === 'object' && multiStampOwnsFace(ownedClean, x.f) && multiStampOwnsWord(ownedClean, x.w) && (x.w !== MULTI_STAMP_CUSTOM_ID || multiStampCleanText(x.t)) ? multiStampSlotClean(x) : null) : multiStampDefaultSlots();
  while (slots.length < max) slots.push(null);
  return {
    owned: ownedClean,
    slots
  };
};
const multiStampToStore = st => ({
  v: 1,
  owned: st.owned.slice(),
  slots: st.slots.map(x => x ? multiStampSlotClean(x) : null)
});
const normalizeMultiStampPrefs = v => ({
  pic: !(v && typeof v === 'object' && v.pic === false)
});
const multiStampOfferCost = (offer, st) => {
  if (!offer) return null;
  const owned = st.owned;
  if (offer.group === 'faceAll') {
    const miss = MULTI_STAMP_ASSISTANT_IDS.filter(id => !owned.includes(`stamp_face_${id}`)).length;
    return miss > 0 ? miss * MULTI_STAMP_PRICE.faceAllPer : null;
  }
  if (offer.group === 'slot') return owned.filter(x => x === 'stamp_slot').length < MULTI_STAMP_SLOT_BUY_MAX ? MULTI_STAMP_PRICE.slot : null;
  if (owned.includes(offer.id)) return null;
  if (offer.group === 'monster' && !offer.monsters.some(id => multiStampMonster(id))) return null;
  return offer.group === 'face' ? MULTI_STAMP_PRICE.face : offer.group === 'monster' ? MULTI_STAMP_PRICE.monster : offer.group === 'words' ? MULTI_STAMP_PRICE.words : null;
};
const multiStampApplyOffer = (offer, st) => {
  const add = offer.group === 'faceAll' ? MULTI_STAMP_ASSISTANT_IDS.map(id => `stamp_face_${id}`).filter(id => !st.owned.includes(id)) : [offer.id];
  return normalizeMultiStamps({
    owned: [...st.owned, ...add],
    slots: st.slots
  });
};
const multiStampOfferLabel = offer => {
  if (!offer) return {
    name: '',
    desc: ''
  };
  if (offer.group === 'face') {
    const who = multiStampAssistant(offer.assistantId);
    return {
      name: `${who ? who.name : ''}の表情`,
      desc: '顔が7つ増えます'
    };
  }
  if (offer.group === 'faceAll') return {
    name: '助手みんなの表情',
    desc: '8人ぶんまとめて(持っていない人の分だけ)'
  };
  if (offer.group === 'monster') {
    const names = offer.monsters.map(id => multiStampMonster(id)).filter(Boolean).map(m => m.name);
    return {
      name: `${names[0] || ''}たちの顔`,
      desc: names.join('・')
    };
  }
  if (offer.group === 'words') {
    const p = MULTI_STAMP_WORD_PACKS.find(x => x.pack === offer.pack);
    const ws = MULTI_STAMP_WORDS.filter(w => w.pack === offer.pack);
    return {
      name: `言葉「${p ? p.name : ''}」`,
      desc: `${ws.slice(0, 2).map(w => w.text).join('・')}ほか${ws.length - 2}語`
    };
  }
  if (offer.group === 'slot') return {
    name: 'よく使う枠+4',
    desc: `最大${MULTI_STAMP_SLOT_BASE + MULTI_STAMP_SLOT_STEP * MULTI_STAMP_SLOT_BUY_MAX}枠まで`
  };
  return {
    name: '',
    desc: ''
  };
};
const multiStampOfferIcons = offer => {
  if (!offer) return [];
  if (offer.group === 'face') return ['wink', 'surprise', 'crying'].map(e => multiStampFaceSrc(`a.${offer.assistantId}.${e}`)).filter(Boolean);
  if (offer.group === 'faceAll') return ['mua', 'kiki', 'dra'].map(id => multiStampFaceSrc(`a.${id}.wink`)).filter(Boolean);
  if (offer.group === 'monster') return offer.monsters.slice(0, 3).map(id => multiStampFaceSrc(`m.${id}`)).filter(Boolean);
  return [];
};
const MULTI_STAMP = (() => {
  const listeners = new Set();
  let st = normalizeMultiStamps(null);
  let prefs = normalizeMultiStampPrefs(null);
  let loaded = false;
  let sentAt = 0;
  let lastKey = '';
  let sameCount = 0;
  const recvAt = new Map();
  const emit = () => listeners.forEach(fn => {
    try {
      fn(st);
    } catch (_) {}
  });
  const load = () => {
    if (loaded || typeof storeGet !== 'function') return;
    loaded = true;
    Promise.all([storeGet(MULTI_STAMP_KEY, null, false), storeGet(MULTI_STAMP_PREFS_KEY, null, false)]).then(([raw, p]) => {
      st = normalizeMultiStamps(raw);
      prefs = normalizeMultiStampPrefs(p);
      emit();
    }).catch(() => {});
  };
  return {
    get: () => {
      load();
      return st;
    },
    prefs: () => {
      load();
      return prefs;
    },
    subscribe: fn => {
      load();
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    reload: () => {
      loaded = false;
      load();
    },
    replace: next => {
      st = normalizeMultiStamps(multiStampToStore(next));
      emit();
    },
    setSlot: (i, slot) => {
      if (!Number.isInteger(i) || i < 0 || i >= st.slots.length) return false;
      if (slot && !(multiStampOwnsFace(st.owned, slot.f) && multiStampOwnsWord(st.owned, slot.w) && (slot.w !== MULTI_STAMP_CUSTOM_ID || multiStampCleanText(slot.t)))) return false;
      const slots = st.slots.slice();
      slots[i] = slot ? multiStampSlotClean(slot) : null;
      st = {
        ...st,
        slots
      };
      try {
        void storeSet(MULTI_STAMP_KEY, multiStampToStore(st), false);
      } catch (_) {}
      emit();
      return true;
    },
    move: (i, d) => {
      const j = i + d;
      if (!Number.isInteger(i) || j < 0 || j >= st.slots.length || i < 0 || i >= st.slots.length) return false;
      const slots = st.slots.slice();
      [slots[i], slots[j]] = [slots[j], slots[i]];
      st = {
        ...st,
        slots
      };
      try {
        void storeSet(MULTI_STAMP_KEY, multiStampToStore(st), false);
      } catch (_) {}
      emit();
      return true;
    },
    setPic: on => {
      prefs = {
        pic: !!on
      };
      try {
        void storeSet(MULTI_STAMP_PREFS_KEY, prefs, false);
      } catch (_) {}
      emit();
    },
    check: slot => {
      if (!slot || !multiStampOwnsFace(st.owned, slot.f) || !multiStampOwnsWord(st.owned, slot.w) || slot.w === MULTI_STAMP_CUSTOM_ID && !multiStampCleanText(slot.t)) return {
        ok: false,
        why: ''
      };
      if (Date.now() - sentAt < MULTI_STAMP_SEND_GAP_MS) return {
        ok: false,
        why: '少しあけてから送ってね'
      };
      if (lastKey === multiStampSlotKey(slot) && sameCount >= MULTI_STAMP_SAME_MAX) return {
        ok: false,
        why: '同じスタンプは続けて3回までです'
      };
      return {
        ok: true,
        why: ''
      };
    },
    sent: slot => {
      const k = multiStampSlotKey(slot);
      sameCount = k === lastKey ? sameCount + 1 : 1;
      lastKey = k;
      sentAt = Date.now();
    },
    accept: who => {
      const k = String(who || '');
      const now = Date.now();
      if (now - (recvAt.get(k) || 0) < MULTI_STAMP_RECV_GAP_MS) return false;
      recvAt.set(k, now);
      if (recvAt.size > 50) recvAt.clear();
      return true;
    }
  };
})();
const multiStampExchange = async offerLike => {
  const offer = multiStampOffer(offerLike && offerLike.id);
  if (!offer) return {
    ok: false,
    reason: 'unknown'
  };
  const beforePoints = await loadRhythmEventPoints();
  const stored = await storeGet(MULTI_STAMP_KEY, null, false);
  const cur = normalizeMultiStamps(stored);
  const cost = multiStampOfferCost(offer, cur);
  if (cost === null) return {
    ok: false,
    reason: 'owned'
  };
  if (!(beforePoints >= cost)) return {
    ok: false,
    reason: 'points'
  };
  const next = multiStampApplyOffer(offer, cur);
  const nextPoints = beforePoints - cost;
  const saved = await saveStoredValuesOrRollback([{
    key: RHYTHM_EVENT_POINTS_KEY,
    before: beforePoints,
    next: nextPoints
  }, {
    key: MULTI_STAMP_KEY,
    before: stored,
    next: multiStampToStore(next)
  }], storeGet, storeSet);
  if (!saved) return {
    ok: false,
    reason: 'save'
  };
  MULTI_STAMP.replace(next);
  return {
    ok: true,
    eventPoints: nextPoints,
    cost
  };
};
const useMultiStamp = () => {
  const [, setTick] = React.useState(0);
  React.useEffect(() => MULTI_STAMP.subscribe(() => setTick(n => n + 1)), []);
  return MULTI_STAMP.get();
};
function MultiStampView({
  f,
  w,
  text = '',
  size = 64,
  className = '',
  forcePic = false
}) {
  const word = multiStampWord(w);
  const label = word ? word.text : text;
  const src = forcePic || MULTI_STAMP.prefs().pic ? multiStampFaceSrc(f) : null;
  if (!src) return React.createElement("span", {
    "data-multi-stamp-text": true,
    className: className
  }, label);
  return React.createElement("span", {
    "data-multi-stamp": `${f}|${w}`,
    className: `inline-flex flex-col items-center rounded-2xl bg-white p-1 text-slate-900 shadow ${className}`,
    style: {
      width: size + 8
    }
  }, React.createElement("img", {
    src: src,
    alt: "",
    draggable: false,
    loading: "lazy",
    decoding: "async",
    className: "block rounded-xl object-cover",
    style: {
      width: size,
      height: size
    }
  }), React.createElement("b", {
    "data-multi-stamp-word-text": true,
    className: "mt-0.5 block max-w-full text-center text-[11px] font-black leading-tight",
    style: MULTI_STAMP_WORD_CLAMP
  }, label));
}
const MULTI_STAMP_COLS = Object.freeze({
  4: 'grid-cols-4',
  5: 'grid-cols-5',
  6: 'grid-cols-6',
  8: 'grid-cols-8'
});
function MultiStampPalette({
  onSend,
  onEdit = null,
  cols = 4,
  wide = false,
  className = ''
}) {
  const st = useMultiStamp();
  const [flash, setFlash] = React.useState(null);
  const [why, setWhy] = React.useState('');
  const press = (slot, i) => {
    const r = MULTI_STAMP.check(slot);
    if (!r.ok) {
      setWhy(r.why);
      setFlash({
        i,
        ok: false
      });
      return;
    }
    const ok = onSend({
      f: slot.f,
      w: slot.w,
      text: multiStampSlotLabel(slot)
    }) !== false;
    if (ok) MULTI_STAMP.sent(slot);
    setWhy(ok ? '' : 'いまは送れません');
    setFlash({
      i,
      ok
    });
  };
  React.useEffect(() => {
    if (!flash) return undefined;
    const t = setTimeout(() => setFlash(null), 900);
    return () => clearTimeout(t);
  }, [flash]);
  const list = st.slots.map((s, i) => ({
    s,
    i
  })).filter(x => x.s);
  return React.createElement("div", {
    "data-multi-stamp-palette": true,
    className: className
  }, React.createElement("div", {
    className: `grid gap-1.5 ${MULTI_STAMP_COLS[cols] || 'grid-cols-4'} ${wide ? 'landscape:grid-cols-8 [[data-mh-view-rotation=true]_&]:grid-cols-8' : ''}`
  }, list.map(({
    s,
    i
  }) => {
    const label = multiStampSlotLabel(s);
    const src = multiStampFaceSrc(s.f);
    const hit = flash && flash.i === i;
    return React.createElement("button", {
      key: i,
      type: "button",
      "data-multi-stamp-send": i,
      onClick: () => press(s, i),
      className: `relative min-w-0 rounded-xl border p-1 text-center active:scale-95 ${hit ? flash.ok ? 'border-emerald-300 bg-emerald-500/20' : 'border-amber-300 bg-amber-500/15' : 'border-white/15 bg-white/10'}`
    }, src && React.createElement("img", {
      src: src,
      alt: "",
      draggable: false,
      loading: "lazy",
      decoding: "async",
      className: "mx-auto block aspect-square w-full rounded-lg object-cover"
    }), React.createElement("b", {
      "data-multi-stamp-word-text": true,
      className: "mt-0.5 block text-[11px] font-black leading-tight text-white",
      style: MULTI_STAMP_WORD_CLAMP
    }, hit && flash.ok ? '✓ 送信' : label));
  }), onEdit && React.createElement("button", {
    type: "button",
    "data-multi-stamp-edit-open": true,
    onClick: onEdit,
    className: "flex min-h-[64px] min-w-0 flex-col items-center justify-center rounded-xl border border-dashed border-cyan-300/60 bg-cyan-500/10 text-[11px] font-black text-cyan-100 active:scale-95"
  }, React.createElement("span", {
    className: "text-lg leading-none"
  }, "✏️"), React.createElement("span", {
    className: "mt-1 whitespace-nowrap"
  }, "並べる・作る"))), why && React.createElement("p", {
    "data-multi-stamp-why": true,
    className: "mt-1 text-[11px] font-black text-amber-300"
  }, why));
}
function MultiStampEditor({
  onClose,
  onShop = null
}) {
  const st = useMultiStamp();
  const prefs = MULTI_STAMP.prefs();
  const [sel, setSel] = React.useState(0);
  const cur = st.slots[sel] || null;
  const [tab, setTab] = React.useState(() => cur && /^m\./.test(cur.f) ? 'monster' : 'assistant');
  const [who, setWho] = React.useState(() => {
    const a = cur && /^a\.([a-z]+)\./.exec(cur.f);
    return a ? a[1] : MULTI_STAMP_ASSISTANT_IDS[0];
  });
  const [face, setFace] = React.useState(cur ? cur.f : `a.${MULTI_STAMP_ASSISTANT_IDS[0]}.${MULTI_STAMP_START_EXPRESSION}`);
  const [word, setWord] = React.useState(cur ? cur.w : MULTI_STAMP_WORDS[0].id);
  const [freeText, setFreeText] = React.useState(cur && cur.w === MULTI_STAMP_CUSTOM_ID ? multiStampCleanText(cur.t) : '');
  const [lockNote, setLockNote] = React.useState('');
  const pickSlot = i => {
    setSel(i);
    setLockNote('');
    const s = st.slots[i];
    if (s) {
      setFace(s.f);
      setWord(s.w);
      if (s.w === MULTI_STAMP_CUSTOM_ID) setFreeText(multiStampCleanText(s.t));
      const a = /^a\.([a-z]+)\./.exec(s.f);
      if (a) {
        setTab('assistant');
        setWho(a[1]);
      } else setTab('monster');
    }
  };
  const faces = tab === 'assistant' ? MULTI_STAMP_EXPRESSIONS.map(e => `a.${who}.${e}`) : MULTI_STAMP_MONSTER_SETS.flat().filter(id => multiStampMonster(id)).map(id => `m.${id}`);
  const lockedBuy = what => setLockNote(`${what}は、ビートP交換所の「スタンプ」で買えます`);
  const canPut = multiStampOwnsFace(st.owned, face) && multiStampOwnsWord(st.owned, word) && (word !== MULTI_STAMP_CUSTOM_ID || !!multiStampCleanText(freeText));
  const max = st.slots.length;
  return React.createElement("div", {
    "data-multi-stamp-editor": true,
    className: "fixed inset-0 z-[80] flex items-end justify-center bg-black/60 landscape:items-center",
    onClick: onClose
  }, React.createElement("div", {
    className: "flex max-h-[96dvh] [[data-mh-view-rotation=true]_&]:max-h-[94vw] w-full max-w-[880px] flex-col overflow-hidden rounded-t-2xl border-t-2 border-cyan-400 bg-slate-950 text-white landscape:rounded-2xl landscape:border-2",
    style: {
      paddingBottom: 'max(8px, var(--mh-sa-bottom))'
    },
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    className: "flex shrink-0 items-center gap-2 px-3 pb-1 pt-2"
  }, React.createElement("b", {
    className: "flex-1 text-[15px] text-cyan-100"
  }, "😊 マイスタンプ"), onShop && React.createElement("button", {
    type: "button",
    "data-multi-stamp-shop": true,
    onClick: onShop,
    className: "min-h-[36px] rounded-xl bg-slate-800 px-2.5 text-[12px] font-black text-amber-100"
  }, "🛒 買い足す"), React.createElement("button", {
    type: "button",
    "data-multi-stamp-editor-close": true,
    onClick: onClose,
    className: "min-h-[36px] rounded-xl bg-slate-800 px-2.5 text-[12px] font-black text-slate-200"
  }, "✕ 閉じる")), React.createElement("div", {
    className: "flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-3 landscape:flex-row landscape:overflow-hidden"
  }, React.createElement("div", {
    "data-multi-stamp-editor-left": true,
    className: "flex min-w-0 flex-col gap-2 landscape:min-h-0 landscape:w-[46%] landscape:shrink-0 landscape:overflow-y-auto"
  }, React.createElement("section", {
    className: "rounded-xl border border-slate-700 bg-slate-900 p-2"
  }, React.createElement("p", {
    className: "mb-1.5 flex items-center gap-1 text-[12px] font-black"
  }, "⭐ よく使う", React.createElement("small", {
    className: "text-[11px] text-slate-400"
  }, "(並べた順にチャットへ出ます・", st.slots.filter(Boolean).length, "/", max, "枠)")), React.createElement("div", {
    className: "grid grid-cols-4 gap-1.5 landscape:grid-cols-5"
  }, st.slots.map((s, i) => React.createElement("button", {
    key: i,
    type: "button",
    "data-multi-stamp-slot": i,
    "aria-pressed": sel === i,
    onClick: () => pickSlot(i),
    className: `relative min-w-0 rounded-xl border p-1 text-center ${sel === i ? 'border-cyan-300 bg-cyan-500/15 ring-2 ring-cyan-300/40' : s ? 'border-white/15 bg-white/10' : 'border-dashed border-slate-600 bg-transparent'}`
  }, React.createElement("span", {
    className: "absolute left-1 top-0.5 text-[10px] font-black text-cyan-200"
  }, i + 1), s ? React.createElement(React.Fragment, null, React.createElement("img", {
    src: multiStampFaceSrc(s.f) || undefined,
    alt: "",
    draggable: false,
    loading: "lazy",
    decoding: "async",
    className: "mx-auto block aspect-square w-full rounded-lg object-cover"
  }), React.createElement("b", {
    "data-multi-stamp-word-text": true,
    className: "mt-0.5 block text-[10.5px] font-black leading-tight",
    style: MULTI_STAMP_WORD_CLAMP
  }, multiStampSlotLabel(s))) : React.createElement("span", {
    className: "flex aspect-[4/5] items-center justify-center text-xl text-slate-500"
  }, "＋")))), React.createElement("div", {
    className: "mt-1.5 flex gap-1.5"
  }, React.createElement("button", {
    type: "button",
    "data-multi-stamp-move": "-1",
    disabled: sel <= 0,
    onClick: () => {
      if (MULTI_STAMP.move(sel, -1)) setSel(sel - 1);
    },
    className: "min-h-[36px] flex-1 rounded-lg bg-slate-800 text-[12px] font-black disabled:opacity-40"
  }, "◀ 前へ"), React.createElement("button", {
    type: "button",
    "data-multi-stamp-move": "1",
    disabled: sel >= max - 1,
    onClick: () => {
      if (MULTI_STAMP.move(sel, 1)) setSel(sel + 1);
    },
    className: "min-h-[36px] flex-1 rounded-lg bg-slate-800 text-[12px] font-black disabled:opacity-40"
  }, "後ろへ ▶"), React.createElement("button", {
    type: "button",
    "data-multi-stamp-clear": true,
    disabled: !cur,
    onClick: () => MULTI_STAMP.setSlot(sel, null),
    className: "min-h-[36px] flex-1 rounded-lg bg-slate-800 text-[12px] font-black text-rose-200 disabled:opacity-40"
  }, "外す"))), React.createElement("section", {
    "data-multi-stamp-preview": true,
    className: "flex items-center gap-2.5 rounded-xl border border-slate-700 bg-slate-900 p-2 landscape:order-first"
  }, React.createElement(MultiStampView, {
    f: face,
    w: word,
    text: multiStampCleanText(freeText),
    size: 76,
    forcePic: true
  }), React.createElement("div", {
    className: "flex min-w-0 flex-1 flex-col gap-1.5"
  }, React.createElement("button", {
    type: "button",
    "data-multi-stamp-put": true,
    disabled: !canPut,
    onClick: () => MULTI_STAMP.setSlot(sel, {
      f: face,
      w: word,
      t: freeText
    }),
    className: "min-h-[44px] rounded-xl bg-gradient-to-b from-cyan-500 to-cyan-700 px-2 text-[13px] font-black disabled:opacity-40"
  }, "⭐ ", sel + 1, "番に入れる"), lockNote && React.createElement("p", {
    "data-multi-stamp-lock-note": true,
    className: "text-[11px] font-black leading-snug text-amber-200",
    style: {
      wordBreak: 'keep-all',
      overflowWrap: 'anywhere'
    }
  }, "🔒 ", lockNote))), React.createElement("button", {
    type: "button",
    "data-multi-stamp-pic": true,
    "aria-pressed": prefs.pic,
    onClick: () => MULTI_STAMP.setPic(!prefs.pic),
    className: `min-h-[38px] rounded-xl px-2 text-[12px] font-black ${prefs.pic ? 'bg-emerald-600 text-white' : 'border border-white/15 bg-slate-800 text-slate-300'}`
  }, "届いたスタンプを絵で出す ", prefs.pic ? 'ON' : 'OFF(言葉だけ)')), React.createElement("section", {
    "data-multi-stamp-editor-right": true,
    className: "min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-900 p-2 landscape:min-h-0 landscape:overflow-y-auto"
  }, React.createElement("p", {
    className: "mb-1.5 text-[12px] font-black"
  }, "✏️ ", sel + 1, "番を作る:顔 × 言葉"), React.createElement("div", {
    className: "mb-1.5 grid grid-cols-2 gap-1"
  }, [['assistant', '助手'], ['monster', 'モンスター']].map(([k, label]) => React.createElement("button", {
    key: k,
    type: "button",
    "data-multi-stamp-tab": k,
    "aria-pressed": tab === k,
    onClick: () => setTab(k),
    className: `min-h-[34px] rounded-lg text-[12px] font-black ${tab === k ? 'bg-cyan-600 text-white' : 'bg-slate-800 text-slate-400'}`
  }, label))), tab === 'assistant' && React.createElement("div", {
    className: "mb-1.5 grid grid-cols-8 gap-1"
  }, MULTI_STAMP_ASSISTANT_IDS.map(id => React.createElement("button", {
    key: id,
    type: "button",
    "data-multi-stamp-who": id,
    "aria-pressed": who === id,
    "aria-label": multiStampFaceName(`a.${id}.normal`),
    onClick: () => setWho(id),
    className: `min-w-0 rounded-lg p-0.5 ${who === id ? 'bg-cyan-600' : 'bg-slate-800'}`
  }, React.createElement("img", {
    src: multiStampFaceSrc(`a.${id}.${MULTI_STAMP_START_EXPRESSION}`) || undefined,
    alt: "",
    draggable: false,
    loading: "lazy",
    decoding: "async",
    className: "mx-auto block aspect-square w-full rounded-full object-cover"
  })))), React.createElement("div", {
    className: "mb-2 grid grid-cols-8 gap-1"
  }, faces.map(fid => {
    const own = multiStampOwnsFace(st.owned, fid);
    return React.createElement("button", {
      key: fid,
      type: "button",
      "data-multi-stamp-face": fid,
      "aria-pressed": face === fid,
      onClick: () => {
        if (own) {
          setFace(fid);
          setLockNote('');
        } else lockedBuy(tab === 'assistant' ? 'この表情' : 'このモンスターの顔');
      },
      className: `relative min-w-0 rounded-lg border ${face === fid ? 'border-cyan-300 ring-2 ring-cyan-300/40' : 'border-white/10'} bg-white/5`
    }, React.createElement("img", {
      src: multiStampFaceSrc(fid) || undefined,
      alt: "",
      draggable: false,
      loading: "lazy",
      decoding: "async",
      className: `block aspect-square w-full rounded-lg object-cover ${own ? '' : 'opacity-30'}`
    }), !own && React.createElement("span", {
      "aria-hidden": "true",
      className: "absolute right-0.5 top-0 text-[11px]"
    }, "🔒"));
  })), React.createElement("div", {
    "data-multi-stamp-free": true,
    className: `mb-2 rounded-xl border p-2 ${word === MULTI_STAMP_CUSTOM_ID ? 'border-cyan-300 bg-cyan-500/10' : 'border-slate-700'}`
  }, React.createElement("label", {
    htmlFor: "multi-stamp-free-input",
    className: "mb-1 block text-[12px] font-black text-cyan-100"
  }, "✏️ 自分で文字を打つ", React.createElement("small", {
    className: "ml-1 text-[11px] text-slate-400"
  }, "(全角", MULTI_STAMP_CUSTOM_MAX, "文字まで・1行)")), React.createElement("input", {
    id: "multi-stamp-free-input",
    "data-multi-stamp-free-input": true,
    value: freeText,
    maxLength: MULTI_STAMP_CUSTOM_MAX,
    autoComplete: "off",
    enterKeyHint: "done",
    onFocus: () => setWord(MULTI_STAMP_CUSTOM_ID),
    onChange: e => {
      setFreeText(e.target.value.replace(/[\u0000-\u001f\u007f-\u009f]/g, '').slice(0, MULTI_STAMP_CUSTOM_MAX));
      setWord(MULTI_STAMP_CUSTOM_ID);
      setLockNote('');
    },
    placeholder: "例:いくぞ！",
    className: "min-h-[44px] w-full min-w-0 rounded-xl border border-white/20 bg-slate-950 px-3 text-base font-bold text-white"
  })), React.createElement("div", {
    className: "flex flex-wrap gap-1.5"
  }, MULTI_STAMP_WORDS.map(wd => {
    const own = multiStampOwnsWord(st.owned, wd.id);
    return React.createElement("button", {
      key: wd.id,
      type: "button",
      "data-multi-stamp-word": wd.id,
      "aria-pressed": word === wd.id,
      onClick: () => {
        if (own) {
          setWord(wd.id);
          setLockNote('');
        } else lockedBuy('この言葉');
      },
      className: `min-h-[34px] whitespace-nowrap rounded-full px-2.5 text-[12px] font-black ${word === wd.id ? 'bg-cyan-600 text-white' : own ? 'bg-slate-800 text-slate-100' : 'bg-slate-800/60 text-slate-500'}`
    }, own ? '' : '🔒', wd.text);
  }))))));
}
function MultiStampShopList({
  points = 0,
  busy = false,
  disabled = false,
  openSheet,
  onExchange,
  onZoomIcon = null
}) {
  const st = useMultiStamp();
  const [edit, setEdit] = React.useState(false);
  return React.createElement(React.Fragment, null, React.createElement("button", {
    type: "button",
    "data-multi-stamp-shop-edit": true,
    onClick: () => setEdit(true),
    className: "col-span-full min-h-[44px] rounded-xl border border-cyan-300/50 bg-cyan-500/15 px-3 text-[13px] font-black text-cyan-100 active:scale-95"
  }, "😊 マイスタンプを開く(並べる・作る)"), React.createElement("p", {
    "data-multi-stamp-shop-note": true,
    className: "col-span-full -mt-1 text-[11px] font-bold leading-snug text-slate-300",
    style: {
      wordBreak: 'keep-all',
      overflowWrap: 'anywhere'
    }
  }, "顔と言葉を組み合わせて、マルチのチャットで送れます。買った顔・言葉は、相手が持っていなくても絵で見えます"), MULTI_STAMP_SHOP_OFFERS.map(offer => {
    const cost = multiStampOfferCost(offer, st);
    if (offer.group === 'monster' && !offer.monsters.some(id => multiStampMonster(id))) return null;
    const label = multiStampOfferLabel(offer);
    const icons = multiStampOfferIcons(offer);
    const owned = cost === null;
    const shownCost = owned ? offer.group === 'faceAll' ? MULTI_STAMP_PRICE.faceAllPer * MULTI_STAMP_ASSISTANT_IDS.length : offer.group === 'slot' ? MULTI_STAMP_PRICE.slot : offer.group === 'face' ? MULTI_STAMP_PRICE.face : offer.group === 'monster' ? MULTI_STAMP_PRICE.monster : MULTI_STAMP_PRICE.words : cost;
    const item = {
      id: offer.id,
      name: label.name,
      emoji: offer.group === 'slot' ? '⭐' : offer.group === 'words' ? '💬' : '😊',
      icon: icons[0] || undefined,
      type: 'stamp',
      currency: 'beatPoint',
      cost: shownCost,
      desc: label.desc
    };
    return React.createElement(MarketProductCard, {
      key: offer.id,
      dataAttrs: {
        'data-multi-stamp-offer': offer.id
      },
      item: item,
      owned: owned,
      comingSoon: false,
      canBuy: !owned && points >= shownCost && !busy,
      disabled: disabled,
      onZoom: () => onZoomIcon && icons[0] && onZoomIcon(item),
      onBuy: () => openSheet({
        item,
        confirm: () => onExchange ? onExchange(offer, 1) : false
      }),
      middle: React.createElement("span", {
        "data-multi-stamp-offer-desc": true,
        className: "block px-1 text-center text-[10px] font-bold leading-tight text-slate-300",
        style: typeof JA_WRAP_STYLE !== 'undefined' ? JA_WRAP_STYLE : undefined
      }, typeof jaWrap === 'function' ? jaWrap(label.desc) : label.desc)
    });
  }), edit && React.createElement(MultiStampEditor, {
    onClose: () => setEdit(false)
  }));
}
const raidRhythmClampTier = (adapter, tierIndex) => Math.min(Math.max(Math.floor(Number(tierIndex) || 0), 0), Math.max(0, (adapter && adapter.tierCount || 1) - 1));
const raidRhythmDamageOf = (adapter, result, difficulty) => adapter && typeof adapter.damageOf === 'function' ? adapter.damageOf(result, difficulty) : raidJackRhythmDamageOf(result, difficulty);
const raidRhythmBannerOf = (adapter, tierIndex) => adapter ? {
  icon: adapter.icon || '🎃',
  tierName: adapter.tierAt(raidRhythmClampTier(adapter, tierIndex)).name
} : null;
const raidRhythmLifeInfo = async (adapter, tierIndex, eventId) => {
  try {
    const totals = await Promise.race([adapter.fetchTotals(eventId), new Promise(resolve => setTimeout(() => resolve(null), 4000))]);
    const tierDef = adapter.tierAt(tierIndex);
    const done = totals ? adapter.doneOf(totals, tierIndex) : 0;
    const pumpkin = adapter.infiniteAt(totals, tierIndex);
    return {
      lifeBefore: totals ? pumpkin ? tierDef.hp : Math.max(0, tierDef.hp - done) : null,
      pumpkin
    };
  } catch (e) {
    return null;
  }
};
const raidRhythmBeginRun = async (adapter, tierIndex, nowMs = Date.now()) => {
  let hitId = null;
  let eventId = adapter.eventId;
  if (typeof adapter.begin === 'function') {
    let t = null;
    try {
      t = await adapter.begin();
    } catch (e) {
      t = null;
    }
    if (!t || t.ok !== true || typeof t.hitId !== 'string' || !t.hitId) return {
      run: null,
      reason: 'none'
    };
    hitId = t.hitId;
    if (typeof t.eventId === 'string' && t.eventId) eventId = t.eventId;
  } else {
    const used = await adapter.useCount(nowMs);
    if (used !== 'ok') return {
      run: null,
      reason: used === 'none' ? 'none' : 'saveFailed'
    };
    hitId = raidJackMakeHitId();
  }
  const run = {
    adapter,
    tierIndex: raidRhythmClampTier(adapter, tierIndex),
    hitId,
    eventId,
    finished: false,
    completing: false,
    promise: null,
    lifePromise: null
  };
  run.lifePromise = raidRhythmLifeInfo(adapter, run.tierIndex, eventId);
  return {
    run,
    reason: 'ok'
  };
};
const raidRhythmFxOf = (run, info, result, difficulty) => {
  const adapter = run.adapter;
  const tier = adapter.tierAt(run.tierIndex);
  return {
    key: `${run.hitId}`,
    tierIndex: run.tierIndex,
    tierName: info && info.pumpkin ? adapter.infiniteName : tier.name,
    score: Math.max(0, Math.floor(Number(result && result.score) || 0)),
    damage: raidRhythmDamageOf(adapter, result, difficulty),
    assist: !!(result && result.assist === true),
    lifeBefore: info && Number.isFinite(info.lifeBefore) ? info.lifeBefore : null,
    max: tier.hp,
    pumpkin: !!(info && info.pumpkin),
    bossImg: info && info.pumpkin && adapter.afterBossImg ? adapter.afterBossImg : adapter.bossImg || null
  };
};
const raidRhythmFinish = async (run, result, song, difficulty) => {
  if (!run || run.finished) return null;
  run.finished = true;
  const adapter = run.adapter;
  const tier = adapter.tierAt(run.tierIndex);
  const score = Math.max(0, Math.floor(Number(result && result.score) || 0));
  const assist = !!(result && result.assist === true);
  const damage = raidRhythmDamageOf(adapter, result, difficulty);
  if (typeof adapter.addDamage === 'function') {
    const detail = {
      songName: song && song.displayName || '',
      difficultyName: difficulty && difficulty.id || '',
      score,
      assist
    };
    let res = null;
    try {
      res = await adapter.addDamage({
        source: 'rhythm',
        kind: 'a',
        tierIndex: run.tierIndex,
        damage,
        hitId: run.hitId,
        eventId: run.eventId,
        detail,
        log: {
          score
        }
      });
    } catch (e) {
      res = null;
    }
    return {
      tierIndex: run.tierIndex,
      tierName: tier.name,
      damage,
      defeated: false,
      outcome: 'error',
      detail,
      ...(res || {}),
      way: 'rhythm',
      songName: detail.songName,
      difficultyName: detail.difficultyName,
      score,
      assist,
      eventId: run.eventId,
      eventKey: adapter.key
    };
  }
  let startLife = null;
  let pumpkin = false;
  try {
    const totals = await Promise.race([adapter.fetchTotals(run.eventId), new Promise(resolve => setTimeout(() => resolve(null), 4000))]);
    const done = totals ? adapter.doneOf(totals, run.tierIndex) : 0;
    if (totals && tier.hp - done > 0) startLife = tier.hp - done;
    pumpkin = adapter.infiniteAt(totals, run.tierIndex);
  } catch (e) {
    startLife = null;
  }
  const defeated = !pumpkin && damage > 0 && startLife !== null && damage >= startLife;
  const hit = {
    hitId: run.hitId,
    kind: 'a',
    tier: run.tierIndex + 1,
    damage,
    defeated,
    source: 'rhythm'
  };
  let outcome = 'error';
  let opened = false;
  const isDebugRun = run.eventId !== adapter.liveEventId;
  try {
    if (damage <= 0) outcome = 'sent';else if (isDebugRun) {
      const breederId = await ensureBreederId();
      outcome = await sbSendRaidJackHit(hit, breederId, run.eventId);
    } else {
      const sent = await adapter.submit(run, hit, tier, defeated);
      outcome = sent.outcome;
      opened = !!sent.opened;
    }
    if (RELEASE_FLAGS.battleLog === true && !isDebugRun && damage > 0) {
      try {
        void sbSendRaidBattleLog(buildRaidBattleLogRow({
          score,
          raid: {
            event: run.eventId,
            kind: 'a',
            tier: run.tierIndex + 1,
            source: 'rhythm',
            damage,
            defeated
          }
        }));
      } catch {}
    }
  } catch (error) {
    outcome = 'error';
  }
  return {
    way: 'rhythm',
    songName: song && song.displayName || '',
    difficultyName: difficulty && difficulty.id || '',
    score,
    assist,
    kind: 'a',
    tierIndex: run.tierIndex,
    tierName: pumpkin ? adapter.infiniteName : tier.name,
    reason: defeated ? 'defeated' : 'rhythm',
    damage,
    defeated,
    turns: 0,
    levelUps: 0,
    growths: 0,
    outcome,
    opened,
    eventId: run.eventId,
    quickAward: null,
    lifeLeft: Math.max(0, (startLife !== null ? startLife : tier.hp) - damage),
    lifeBefore: startLife,
    lifeMax: tier.hp,
    pumpkin,
    eventKey: adapter.key
  };
};
const raidRhythmGiveUpResult = (run, adapter, tierIndex) => {
  const tier = adapter.tierAt(tierIndex);
  if (typeof adapter.openResult === 'function') {
    return {
      way: 'rhythm',
      damage: 0,
      tierIndex,
      tierName: tier.name,
      outcome: 'sent',
      reason: 'giveup',
      defeated: false,
      detail: {
        songName: '',
        difficultyName: '',
        score: 0,
        assist: false
      },
      eventId: run ? run.eventId : adapter.eventId,
      eventKey: adapter.key
    };
  }
  return {
    way: 'rhythm',
    songName: '',
    difficultyName: '',
    score: 0,
    assist: false,
    kind: 'a',
    tierIndex,
    tierName: tier.name,
    reason: 'giveup',
    damage: 0,
    defeated: false,
    turns: 0,
    levelUps: 0,
    growths: 0,
    outcome: 'sent',
    opened: false,
    eventId: run ? run.eventId : adapter.eventId,
    quickAward: null,
    lifeLeft: tier.hp,
    eventKey: adapter.key
  };
};
const raidJackRhythmAdapter = ctx => ({
  key: 'jack',
  eventId: raidJackSafeEventId(ctx.eventId),
  liveEventId: RAID_JACK_EVENT.id,
  screen: 'RAID_JACK',
  icon: '🎃',
  bossImg: null,
  tierCount: RAID_JACK_A_TIERS.length,
  tierAt: i => raidJackTierAt('a', i),
  infiniteName: RAID_JACK_PUMPKIN.name,
  fetchTotals: () => sbFetchRaidJackTierTotals(ctx.eventId),
  doneOf: (totals, i) => totals && totals.a && totals.a[i + 1] ? Number(totals.a[i + 1].total) || 0 : 0,
  infiniteAt: (totals, i) => i === RAID_JACK_A_TIERS.length - 1 && raidJackBossDown(totals),
  useCount: async nowMs => {
    if (ctx.debugForce && !ctx.realRules) return 'ok';
    const state = await raidJackLoadState();
    const side = state.a;
    const today = raidJackDayKey(nowMs);
    if (side.day !== today) {
      side.day = today;
      side.used = 0;
      side.extra = 0;
    }
    if (raidJackRemaining(side, nowMs) <= 0) return 'none';
    side.used += 1;
    if (!(await raidJackSaveState(state))) return 'saveFailed';
    return 'ok';
  },
  submit: async (run, hit, tier, defeated) => {
    let next = await raidJackLoadState();
    const side = next.a;
    const before = raidJackUnlockedCount('a', side.defeated);
    if (defeated && !side.defeated.includes(tier.id)) side.defeated = [...side.defeated, tier.id];
    const opened = raidJackUnlockedCount('a', side.defeated) > before;
    const breederId = await ensureBreederId();
    const sent = await raidJackSubmitHit(next, hit, breederId, run.eventId);
    next = sent.state;
    await raidJackSaveState(next);
    return {
      outcome: sent.outcome,
      opened
    };
  }
});
const raidXmasRhythmAdapter = ctx => {
  const ev = ctx.event || {};
  const tiers = Array.isArray(ctx.tiers) ? ctx.tiers : [];
  const last = Math.max(0, tiers.length - 1);
  return {
    key: 'xmas',
    eventId: typeof ev.id === 'string' ? ev.id : '',
    liveEventId: typeof ev.id === 'string' ? ev.id : '',
    screen: ctx.screen || 'RAID_JACK',
    icon: '🎄',
    bossImg: ctx.bossImg || null,
    afterBossImg: ctx.afterBossImg || (typeof RAID_XMAS_SANTA_IMG !== 'undefined' ? RAID_XMAS_SANTA_IMG : null),
    tierCount: tiers.length || 1,
    tierAt: i => (typeof ctx.tierAt === 'function' ? ctx.tierAt(i) : tiers[i]) || {
      id: '',
      name: '',
      hp: 0
    },
    infiniteName: ctx.infiniteName || '',
    fetchTotals: eventId => sbFetchRaidJackTierTotals(eventId || ev.id),
    doneOf: (totals, i) => totals && totals.a && totals.a[i + 1] ? Number(totals.a[i + 1].total) || 0 : 0,
    infiniteAt: (totals, i) => i === last && !!totals && (typeof ctx.bossDown === 'function' ? !!ctx.bossDown(totals) : !!ctx.infiniteName && !!totals.a && !!totals.a[last + 1] && (Number(totals.a[last + 1].total) || 0) >= (Number((tiers[last] || {}).hp) || Infinity)),
    damageOf: typeof ctx.damageOf === 'function' ? ctx.damageOf : undefined,
    begin: ctx.useTry,
    addDamage: ctx.addDamage,
    openResult: ctx.openResult
  };
};
const RAID_RHYTHM_ADAPTERS = Object.freeze({
  jack: raidJackRhythmAdapter,
  xmas: raidXmasRhythmAdapter
});
const raidRhythmAdapter = (key, ctx) => {
  const make = RAID_RHYTHM_ADAPTERS[key] || RAID_RHYTHM_ADAPTERS.jack;
  return make(ctx || {});
};
const SCREEN_EFFECT_SCOPES = {
  SCREEN: 'screen',
  PROGRESS: 'progress'
};
const SCREEN_EFFECTS_DEFAULT_SCOPE = '__app__';
function createScreenEffectsRegistry(host) {
  const env = host || (typeof window !== 'undefined' ? window : globalThis);
  const pick = (name, fallback) => {
    const fn = env && env[name];
    if (typeof fn !== 'function') return fallback;
    return (...args) => fn.apply(env, args);
  };
  const _setTimeout = pick('setTimeout', (fn, ms) => setTimeout(fn, ms));
  const _clearTimeout = pick('clearTimeout', id => clearTimeout(id));
  const _setInterval = pick('setInterval', (fn, ms) => setInterval(fn, ms));
  const _clearInterval = pick('clearInterval', id => clearInterval(id));
  const _raf = pick('requestAnimationFrame', cb => _setTimeout(() => cb(Date.now()), 16));
  const _cancelRaf = pick('cancelAnimationFrame', id => _clearTimeout(id));
  let nextId = 1;
  let currentScope = SCREEN_EFFECTS_DEFAULT_SCOPE;
  const live = new Map();
  const tokens = new Map();
  const report = message => {
    try {
      if (typeof window !== 'undefined' && window.__mhErr) window.__mhErr('[screen-effects] ' + message);
    } catch (e) {}
  };
  const normalizeScope = scope => {
    if (scope === SCREEN_EFFECT_SCOPES.SCREEN) return SCREEN_EFFECT_SCOPES.SCREEN;
    if (scope === SCREEN_EFFECT_SCOPES.PROGRESS) return SCREEN_EFFECT_SCOPES.PROGRESS;
    if (scope !== undefined && scope !== null) report('種別が不正: ' + String(scope) + ' → progress として扱う');
    return SCREEN_EFFECT_SCOPES.PROGRESS;
  };
  const add = (scope, kind) => {
    const id = nextId++;
    live.set(id, {
      scope,
      kind,
      stop: () => {}
    });
    return id;
  };
  const setStop = (id, stop) => {
    const entry = live.get(id);
    if (entry) entry.stop = stop;
  };
  const timeout = (fn, ms, scope) => {
    const id = add(currentScope, normalizeScope(scope));
    const handle = _setTimeout(() => {
      live.delete(id);
      fn();
    }, ms);
    setStop(id, () => _clearTimeout(handle));
    return id;
  };
  const interval = (fn, ms) => {
    const id = add(currentScope, SCREEN_EFFECT_SCOPES.SCREEN);
    const handle = _setInterval(fn, ms);
    setStop(id, () => _clearInterval(handle));
    return id;
  };
  const raf = fn => {
    const id = add(currentScope, SCREEN_EFFECT_SCOPES.SCREEN);
    const handle = _raf(t => {
      live.delete(id);
      fn(t);
    });
    setStop(id, () => _cancelRaf(handle));
    return id;
  };
  const listen = (target, type, handler, options) => {
    if (!target || typeof target.addEventListener !== 'function') return 0;
    const scopeKey = currentScope;
    target.addEventListener(type, handler, options);
    const id = add(scopeKey, SCREEN_EFFECT_SCOPES.SCREEN);
    setStop(id, () => {
      try {
        target.removeEventListener(type, handler, options);
      } catch (e) {}
    });
    return id;
  };
  const token = () => {
    const scopeKey = currentScope;
    const t = {
      alive: true,
      scope: scopeKey
    };
    if (!tokens.has(scopeKey)) tokens.set(scopeKey, new Set());
    tokens.get(scopeKey).add(t);
    return t;
  };
  const cancel = id => {
    const entry = live.get(id);
    if (!entry) return false;
    live.delete(id);
    try {
      entry.stop();
    } catch (e) {}
    return true;
  };
  const releaseScope = scopeKey => {
    const key = scopeKey === undefined || scopeKey === null ? currentScope : String(scopeKey);
    let stopped = 0,
      kept = 0;
    Array.from(live.keys()).forEach(id => {
      const entry = live.get(id);
      if (!entry || entry.scope !== key) return;
      live.delete(id);
      if (entry.kind === SCREEN_EFFECT_SCOPES.SCREEN) {
        stopped++;
        try {
          entry.stop();
        } catch (e) {}
      } else kept++;
    });
    const set = tokens.get(key);
    if (set) {
      set.forEach(t => {
        t.alive = false;
      });
      tokens.delete(key);
    }
    return {
      stopped,
      kept
    };
  };
  const releaseAll = () => {
    const keys = new Set();
    live.forEach(entry => keys.add(entry.scope));
    tokens.forEach((_set, key) => keys.add(key));
    let stopped = 0,
      kept = 0;
    keys.forEach(key => {
      const r = releaseScope(key);
      stopped += r.stopped;
      kept += r.kept;
    });
    return {
      stopped,
      kept
    };
  };
  const stats = () => {
    let screen = 0,
      progress = 0,
      tokenCount = 0;
    live.forEach(entry => {
      if (entry.kind === SCREEN_EFFECT_SCOPES.SCREEN) screen++;else progress++;
    });
    tokens.forEach(set => {
      tokenCount += set.size;
    });
    return {
      scope: currentScope,
      screen,
      progress,
      tokens: tokenCount,
      total: live.size
    };
  };
  const setCurrentScope = key => {
    currentScope = key === undefined || key === null ? SCREEN_EFFECTS_DEFAULT_SCOPE : String(key);
    return currentScope;
  };
  const api = {
    timeout,
    interval,
    raf,
    listen,
    token,
    cancel,
    stats,
    get scope() {
      return currentScope;
    }
  };
  return {
    api,
    setCurrentScope,
    releaseScope,
    releaseAll,
    stats,
    timeout,
    interval,
    raf,
    listen,
    token,
    cancel
  };
}
function useScreenEffects(scopeKey) {
  const key = scopeKey === undefined || scopeKey === null ? SCREEN_EFFECTS_DEFAULT_SCOPE : String(scopeKey);
  const registryRef = useRef(null);
  if (!registryRef.current) registryRef.current = createScreenEffectsRegistry();
  const registry = registryRef.current;
  registry.setCurrentScope(key);
  useEffect(() => {
    registry.setCurrentScope(key);
    return () => {
      registry.releaseScope(key);
    };
  }, [key]);
  useEffect(() => () => {
    registry.releaseAll();
  }, []);
  return registry.api;
}
const SCREEN_SHELL_CLASS = 'mh-screen-shell flex-1 flex flex-col h-full min-h-0 p-4';
const SCREEN_PANEL_CLASS = 'mh-panel rounded-2xl border border-white/10 bg-slate-900/70 p-3';
const SCREEN_PANEL_FLAT_CLASS = 'mh-panel-flat rounded-xl border border-white/10 bg-black/30 px-3 py-2';
const SCREEN_LIST_CLASS = 'flex-1 min-h-0 overflow-y-auto mh-scroll';
const SCREEN_FOOTER_CLASS = 'mh-screen-footer shrink-0 mt-2 border-t border-white/10 pt-2';
const SCREEN_LIST_PANE_CLASS = 'mh-scroll mh-scroll-pane flex-1 min-h-0 flex flex-col';
const ScreenHead = ({
  title,
  icon = null,
  accent = 'text-white',
  accentStyle = null,
  note = '',
  onBack = null,
  backLabel = '戻る',
  right = null,
  disabled = false,
  compact = false,
  wrapTitle = false
}) => React.createElement("header", {
  className: `mh-screen-head ${compact ? 'mb-1 pb-1' : 'mb-3 pb-2'} flex shrink-0 items-center gap-1.5 border-b border-white/10`
}, onBack && React.createElement("button", {
  type: "button",
  "aria-label": backLabel,
  onClick: onBack,
  disabled: disabled,
  className: "mh-button mh-button-secondary -ml-1 flex shrink-0 items-center gap-0.5 p-3 text-slate-400 active:scale-90 disabled:opacity-30"
}, React.createElement(ArrowLeft, {
  size: 20
}), React.createElement("span", {
  className: "whitespace-nowrap text-[11px] font-black"
}, backLabel)), React.createElement("div", {
  className: "min-w-0 flex-1"
}, React.createElement("h2", {
  className: `flex items-center gap-1.5 ${wrapTitle ? 'break-words' : 'truncate'} text-xl font-black italic leading-tight ${accent}`,
  style: accentStyle || undefined
}, icon, wrapTitle && typeof title === 'string' ? React.createElement("span", {
  className: "min-w-0",
  style: JA_WRAP_STYLE
}, jaWrap(title)) : title), note && React.createElement("p", {
  className: "mh-screen-note mt-0.5 text-[10px] font-bold leading-snug text-slate-400",
  style: typeof note === 'string' ? JA_LABEL_STYLE : undefined
}, typeof note === 'string' ? jaWrap(note) : note)), right && React.createElement("div", {
  className: "shrink-0"
}, right));
const ScreenLead = ({
  children
}) => React.createElement("p", {
  className: "mh-screen-note mb-2 shrink-0 px-0.5 text-[10px] font-bold leading-relaxed text-slate-400",
  style: typeof children === 'string' ? JA_LABEL_STYLE : undefined
}, typeof children === 'string' ? jaWrap(children) : children);
const ScreenEmpty = ({
  emoji = '📭',
  lines = [],
  action = null
}) => React.createElement("div", {
  className: "mx-auto flex w-full max-w-xs flex-col items-center justify-center gap-1.5 px-4 py-12 text-center"
}, React.createElement("span", {
  "aria-hidden": "true",
  className: "leading-none",
  style: {
    fontSize: '40px'
  }
}, emoji), (Array.isArray(lines) ? lines : [lines]).filter(Boolean).map((line, index) => React.createElement("p", {
  key: index,
  className: index === 0 ? 'text-[12px] font-black leading-relaxed text-slate-300' : 'text-[10px] font-bold leading-relaxed text-slate-500'
}, React.createElement("span", {
  className: "inline-block max-w-full text-left align-top"
}, line))), action && React.createElement("div", {
  className: "mt-2 w-full"
}, action));
const SCREEN_TAB_ACTIVE_FALLBACK = 'var(--mh-gold, #e8bc62)';
const tabColumnCount = count => count > 5 ? Math.ceil(count / 2) : Math.max(1, count);
const ScreenTabs = ({
  items = [],
  value,
  onChange,
  className = ''
}) => React.createElement("div", {
  role: "tablist",
  className: `mb-2 grid shrink-0 gap-2 ${className}`,
  style: {
    gridTemplateColumns: `repeat(${tabColumnCount(items.length)},minmax(0,1fr))`
  }
}, items.map(tab => {
  const on = tab.id === value;
  return React.createElement("button", {
    key: tab.id,
    type: "button",
    role: "tab",
    "aria-selected": on,
    onClick: () => onChange(tab.id),
    className: `mh-tab relative min-h-[44px] rounded-xl px-1 text-[11px] font-black leading-tight active:scale-95 ${on ? 'text-white' : 'border border-white/10 bg-slate-900 text-slate-400'}`,
    style: on ? {
      background: tab.color || SCREEN_TAB_ACTIVE_FALLBACK,
      color: tab.color ? undefined : 'var(--mh-on-gold, #211a0c)'
    } : undefined
  }, tab.label, tab.badge > 0 && typeof tabCountBadge === 'function' ? tabCountBadge(tab.badge) : null);
}));
const ENHANCE_MODE_TABS = Object.freeze([{
  id: 'normal',
  label: '通常強化',
  color: '#f59e0b',
  idle: 'text-amber-200'
}, {
  id: 'transcend',
  label: '超越強化',
  color: '#0ea5e9',
  idle: 'text-sky-200'
}, {
  id: 'auto',
  label: 'オート強化',
  color: '#84cc16',
  idle: 'text-lime-200'
}]);
const EnhanceModeTabs = ({
  current,
  onNormal,
  onTranscend,
  onAuto,
  autoOn = false
}) => {
  const handlers = {
    normal: onNormal,
    transcend: onTranscend,
    auto: onAuto
  };
  return React.createElement("div", {
    "data-transcend-enhance-tabs": true,
    role: "tablist",
    className: "shrink-0 w-full max-w-md mx-auto mb-2 grid grid-cols-3 gap-2"
  }, ENHANCE_MODE_TABS.map(tab => {
    const on = tab.id === current;
    return React.createElement("button", {
      key: tab.id,
      type: "button",
      role: "tab",
      "aria-selected": on,
      onClick: on ? undefined : handlers[tab.id],
      className: `mh-tab min-h-[44px] rounded-xl px-1 text-[11px] font-black leading-tight flex items-center justify-center gap-1 ${on ? '' : `border border-white/10 bg-slate-900 active:scale-95 ${tab.idle}`}`,
      style: on ? {
        background: tab.color,
        color: '#0f172a'
      } : undefined
    }, tab.label, tab.id === 'auto' && autoOn && React.createElement("span", {
      "aria-hidden": "true",
      className: "w-1.5 h-1.5 rounded-full bg-lime-400"
    }));
  }));
};
const CostRow = ({
  needLabel,
  haveLabel,
  shortLabel,
  need,
  have,
  icon = null,
  okClass = 'text-amber-300',
  note = null
}) => {
  const needCount = Math.max(0, Number(need) || 0),
    haveCount = Math.max(0, Number(have) || 0);
  return React.createElement(React.Fragment, null, React.createElement("div", {
    className: "flex justify-between text-[10px] font-bold"
  }, React.createElement("span", {
    className: "text-slate-400"
  }, needLabel), React.createElement("span", {
    className: `font-black flex items-center gap-1 ${haveCount >= needCount ? okClass : 'text-red-400'}`
  }, icon, needCount.toLocaleString())), note, React.createElement("div", {
    className: "flex justify-between text-[10px] font-bold"
  }, React.createElement("span", {
    className: "text-slate-400"
  }, haveLabel), React.createElement("span", {
    className: "text-slate-300 font-black"
  }, haveCount.toLocaleString())), haveCount < needCount && React.createElement("div", {
    className: "text-[10px] text-red-400 font-black"
  }, shortLabel, "（あと ", (needCount - haveCount).toLocaleString(), "）"));
};
const ScreenSectionLabel = ({
  children,
  note = ''
}) => React.createElement("div", {
  className: "flex items-baseline gap-2 px-0.5 pt-1"
}, React.createElement("span", {
  className: "text-[10px] font-black uppercase tracking-widest text-slate-300"
}, children), note && React.createElement("span", {
  className: "truncate text-[9px] font-bold text-slate-500"
}, note));
const MODAL_Z = Object.freeze({
  dialog: 42000,
  confirm: 43000
});
const rotationAwarePortalTarget = () => {
  if (typeof document === 'undefined') return null;
  const rotated = typeof RHYTHM_VIEW_ROTATION === 'object' && !!RHYTHM_VIEW_ROTATION && typeof RHYTHM_VIEW_ROTATION.active === 'function' && RHYTHM_VIEW_ROTATION.active();
  return rotated && document.querySelector('[data-mh-view-rotation="true"]') || document.body;
};
const ModalFrame = ({
  label,
  border = 'border-amber-400/70',
  onClose,
  children,
  narrow = false,
  zIndex = MODAL_Z.dialog
}) => React.createElement("div", {
  onClick: onClose || undefined,
  className: "fixed inset-0 flex items-center justify-center overflow-y-auto px-4",
  style: {
    position: 'fixed',
    inset: 0,
    paddingTop: 'max(16px, env(safe-area-inset-top))',
    paddingBottom: 'max(16px, env(safe-area-inset-bottom))',
    backgroundColor: 'rgba(2,6,23,0.94)',
    zIndex
  },
  role: "dialog",
  "aria-modal": "true",
  "aria-label": label
}, React.createElement("div", {
  onClick: e => e.stopPropagation(),
  className: `w-full ${narrow ? 'max-w-[280px]' : 'max-w-sm'} rounded-3xl border-2 ${border} bg-slate-950 p-4 shadow-2xl`
}, children));
const ModalCloseButton = ({
  onClick,
  label = '閉じる',
  disabled = false
}) => React.createElement(PlateButton, {
  thin: true,
  wide: true,
  disabled: disabled,
  onClick: onClick,
  "data-mh-back": true,
  style: {
    minHeight: 48
  }
}, label);
const MODAL_SHEET_CSS = `
.mh-msheet{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:max(14px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(14px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));background:rgba(2,6,23,.84);overscroll-behavior:contain}
.mh-msheet-box{display:flex;flex-direction:column;width:100%;max-width:400px;max-height:100%;min-height:0;border:2px solid var(--mh-msheet-rim,#8b7cf6aa);border-radius:22px;background:#0f172a;color:#fff;box-shadow:0 18px 50px rgba(0,0,0,.6);overflow:hidden}
.mh-msheet-box.wide{max-width:600px}
.mh-msheet-box.narrow{max-width:320px}
.mh-msheet-hd{flex:none;display:flex;align-items:center;justify-content:center;min-height:42px;padding:8px 16px;background:linear-gradient(180deg,#2b3150,#1b2036);border-bottom:1px solid rgba(255,255,255,.12)}
.mh-msheet-hd h3{margin:0;font-size:14px;font-weight:900;line-height:1.35;text-align:center;letter-spacing:.02em}
.mh-msheet-bd{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:12px 14px}
.mh-msheet-ft{flex:none;display:flex;justify-content:center;gap:10px;padding:10px 14px 12px;border-top:1px solid rgba(255,255,255,.1);background:#0b1222}
.mh-msheet-btn{flex:0 1 168px;min-width:0;min-height:44px;padding:0 16px;border:1px solid rgba(255,255,255,.22);border-radius:999px;background:#334155;color:#f1f5f9;font-size:13px;font-weight:900;line-height:1.2;box-shadow:0 3px 0 rgba(0,0,0,.35)}
.mh-msheet-btn.go{border-color:#fde68a;background:linear-gradient(180deg,#fcd34d,#f59e0b);color:#3b1d02}
.mh-msheet-btn.danger{border-color:#fca5a5;background:linear-gradient(180deg,#ef4444,#b91c1c);color:#fff}
.mh-msheet-btn:active{transform:translateY(1px) scale(.98);box-shadow:0 1px 0 rgba(0,0,0,.35)}
.mh-msheet-btn:disabled{opacity:.4}
@media (max-height:460px){.mh-msheet{padding-top:max(6px,env(safe-area-inset-top));padding-bottom:max(6px,env(safe-area-inset-bottom))}.mh-msheet-box{max-width:min(640px,100%)}.mh-msheet-box.narrow{max-width:360px}.mh-msheet-hd{min-height:36px;padding:5px 16px}.mh-msheet-bd{padding:8px 14px}.mh-msheet-ft{padding:6px 14px 8px}}
@media (max-height:340px){.mh-msheet{padding:0}.mh-msheet-box,.mh-msheet-box.wide,.mh-msheet-box.narrow{max-width:none;height:100%;border-width:0;border-radius:0;padding:0 env(safe-area-inset-right) 0 env(safe-area-inset-left)}.mh-msheet-ft{padding-bottom:max(6px,env(safe-area-inset-bottom))}}
`;
const ensureModalSheetCss = () => {
  try {
    if (typeof document === 'undefined' || document.getElementById('mh-modal-sheet-css')) return;
    const el = document.createElement('style');
    el.id = 'mh-modal-sheet-css';
    el.textContent = MODAL_SHEET_CSS;
    document.head.appendChild(el);
  } catch (_) {}
};
const ModalSheetButton = ({
  kind = '',
  back = false,
  className = '',
  children,
  ...rest
}) => React.createElement("button", _extends({
  type: "button",
  className: `mh-msheet-btn ${kind} ${className}`
}, back ? {
  'data-mh-back': ''
} : {}, rest), children);
const ModalSheet = ({
  title = null,
  label = '',
  onClose = null,
  footer = null,
  closeLabel = '閉じる',
  size = '',
  rim = null,
  zIndex = MODAL_Z.dialog,
  dataProps = null,
  bodyClassName = '',
  bodyStyle = null,
  children
}) => {
  ensureModalSheetCss();
  const node = React.createElement("div", _extends({
    className: "mh-msheet",
    role: "dialog",
    "aria-modal": "true",
    "aria-label": label || (typeof title === 'string' ? title : ''),
    style: {
      zIndex
    },
    onClick: onClose || undefined
  }, dataProps || {}), React.createElement("div", {
    className: `mh-msheet-box ${size}`,
    onClick: event => event.stopPropagation(),
    style: rim ? {
      '--mh-msheet-rim': rim
    } : undefined
  }, title != null && React.createElement("div", {
    className: "mh-msheet-hd"
  }, React.createElement("h3", null, title)), React.createElement("div", {
    className: `mh-msheet-bd ${bodyClassName}`,
    style: bodyStyle || undefined
  }, children), (footer || onClose) && React.createElement("div", {
    className: "mh-msheet-ft"
  }, footer || React.createElement(ModalSheetButton, {
    back: true,
    onClick: onClose
  }, closeLabel))));
  const target = rotationAwarePortalTarget();
  return target && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal ? ReactDOM.createPortal(node, target) : node;
};
const MH_BACK_WORDS = /^\s*(?:[←✕×✖]|閉じる|とじる|キャンセル|戻る|やめる)/;
const mhBackRankOf = el => {
  const mark = el.getAttribute('data-mh-back');
  if (mark === 'off') return 0;
  if (mark != null) return 3;
  if (el.matches('header.mh-screen-head > button[aria-label]')) return 2;
  const words = (el.getAttribute('aria-label') || el.textContent || '').slice(0, 24);
  return MH_BACK_WORDS.test(words) ? 1 : 0;
};
const mhBackHittable = el => {
  if (el.disabled || el.getAttribute('aria-disabled') === 'true') return false;
  const r = el.getBoundingClientRect();
  const vw = window.innerWidth || 0,
    vh = window.innerHeight || 0;
  if (r.width < 1 || r.height < 1 || r.bottom <= 0 || r.right <= 0 || r.top >= vh || r.left >= vw) return false;
  const x = Math.min(vw - 1, Math.max(0, r.left + r.width / 2)),
    y = Math.min(vh - 1, Math.max(0, r.top + r.height / 2));
  const hit = document.elementFromPoint(x, y);
  return !!hit && (hit === el || el.contains(hit));
};
const mhBrowserBackTarget = () => {
  if (typeof document === 'undefined' || typeof window === 'undefined') return null;
  let best = null,
    bestRank = 0,
    bestModal = false;
  for (const el of document.querySelectorAll('button,[role="button"]')) {
    const rank = mhBackRankOf(el);
    if (!rank) continue;
    const inModal = !!el.closest('[aria-modal="true"]');
    if (best && (bestModal && !inModal || bestModal === inModal && rank < bestRank)) continue;
    if (!mhBackHittable(el)) continue;
    best = el;
    bestRank = rank;
    bestModal = inModal;
  }
  if (best) return best;
  return Array.from(document.querySelectorAll('header.mh-screen-head > button[aria-label]')).find(el => !el.disabled && mhBackRankOf(el)) || null;
};
let _jaSegmenter;
const JA_WRAP_LINE = 10;
const JA_PARTICLE_END = /(?:は|が|を|に|で|と|も|へ|や|から|まで|より|けど|ので|のに|ても|でも|には|では|とは|ね|よ|ぞ|の)$|[、。！？!?」』…‥〜～・)）》〉】〕%％\s]$/;
const JA_WORDS_KEEP = ['ひととおり', 'やさし', 'はね返', 'しとけ', 'しとく', 'ちょっと', 'いっしょ', 'やっぱ', 'おねがい', 'ありがと', 'ひとつ', 'ふたつ', 'みんな', 'ぜったい', 'いっぱい', 'もっと', 'ずっと', 'きっと', 'たくさん'];
const JA_KANA_RUN = /[ぁ-ゖゝゞ][ぁ-ゖゝゞー]*/g;
const jaKeepKanaRuns = (s, chunks, segs, {
  visible,
  letters,
  inKeepWord,
  keepWordEnds = new Set()
}) => {
  const breaks = new Set();
  let at = 0;
  for (let k = 0; k < chunks.length - 1; k++) {
    at += chunks[k].length;
    breaks.add(at);
  }
  const runs = [];
  for (const m of s.matchAll(JA_KANA_RUN)) runs.push([m.index, m.index + m[0].length]);
  const runOf = p => runs.find(([a, b]) => p > a && p < b);
  const sureParticle = p => /^[はがをにもへとでの]$/.test(s[p - 1]) && /[A-Za-z0-9０-９ァ-ヶー」』）)]/.test(s[p - 2] || '');
  for (const p of [...breaks]) if (runOf(p) && !sureParticle(p)) breaks.delete(p);
  const segEndAt = new Map(),
    segStartAt = new Map();
  at = 0;
  for (const seg of segs) {
    segStartAt.set(at, seg);
    at += seg.length;
    segEndAt.set(at, seg);
  }
  const afterTeDe = p => /て$/.test(s.slice(0, p)) && /^[^るたはぁぃぅぇぉっゃゅょー]/.test(s[p]) && !/^も(?:[いうよ、。！？!?…]|$)/.test(s.slice(p, p + 2)) || /で$/.test(s.slice(0, p)) && /^[^すしきもはるぁぃぅぇぉっゃゅょー]/.test(s[p]);
  const okInside = p => segEndAt.has(p) && !/^[ぁぃぅぇぉっゃゅょゎゕゖー]/.test(s[p]) && !/っ$/.test(s[p - 1]) && !inKeepWord(p);
  const isHira = c => /[ぁ-ゖゝゞ]/.test(c || '');
  const score = (p, a, b) => {
    const prev = segEndAt.get(p) || '',
      next = segStartAt.get(p) || '';
    let sc;
    if (!isHira(s[p - 1]) && isHira(s[p])) sc = /^[はがをにもへとでのや][ぁ-ゖ]/.test(s.slice(p)) ? 30 : 180;else if (isHira(s[p - 1]) && !isHira(s[p])) sc = /(?:^|[^ぁ-ゖ])[おご]$/.test(s.slice(0, p)) ? -100 : 180;else if (afterTeDe(p)) sc = 300;else if (/^[おご]/.test(s[p]) && /[ぁ-ゖ一-龯]/.test(s[p + 1] || '') && segStartAt.has(p)) sc = 280;else if (/[一-龯々]/.test(s[p - 2] || '') && /^[ぁ-ゖ]$/.test(s[p - 1]) && !/[はがをにもへとでのや]/.test(s[p - 1])) sc = /[きしちひみりっ]/.test(s[p - 1]) || /^[いくけかさきっ]/.test(s[p]) ? -100 : 100;else if (/(?:から|まで|けど|ので|のに|ても|でも|には|では|とは|って|たら|だら|れば|ながら|けれど)$/.test(prev) && !(/[てで]$/.test(prev) && /^[るた]/.test(s[p]))) sc = 260;else if (/^[はがをにもとへやの]$/.test(next) || /^[はがをにもとへやの][一-龯]/.test(next)) sc = 120;else if (/^[はがをにでとものへや]$/.test(prev)) sc = (/[一-龯々ァ-ヶA-Za-z0-9]/.test(s[p - 2] || '') || keepWordEnds.has(p - 1)) && prev !== 'は' ? 150 : 40;else if (/[たいるうだくすつむぶぐぬ]$/.test(s.slice(0, p)) && /^[んのよねわかさぞでじ]/.test(s[p])) sc = 110;else sc = prev.length === 1 || next.length === 1 ? 20 : 60;
    return sc - Math.abs(visible(s.slice(a, p)) - visible(s.slice(p, b)));
  };
  const pick = (a, b, cand) => {
    let best = -1,
      bestScore = -Infinity;
    for (const p of cand) {
      const l = letters(s.slice(a, p)),
        r = letters(s.slice(p, b));
      if (p <= a || p >= b || l < 2 || r < 2) continue;
      if (letters(s.slice(p)) <= 2) continue;
      const sc = score(p, a, b) - (l < 3 ? 30 : 0) - (r < 3 ? 30 : 0);
      if (sc > bestScore) {
        bestScore = sc;
        best = p;
      }
    }
    return best;
  };
  for (const [a, b] of runs) {
    if (visible(s.slice(a, b)) <= JA_WRAP_LINE) continue;
    const cut = (x, y) => {
      if (visible(s.slice(x, y)) <= JA_WRAP_LINE) return;
      const cand = [];
      for (let p = x + 1; p < y; p++) if (okInside(p)) cand.push(p);
      const p = pick(x, y, cand);
      if (p < 0) return;
      breaks.add(p);
      cut(x, p);
      cut(p, y);
    };
    cut(a, b);
  }
  const sorted = () => [0, ...[...breaks].sort((x, y) => x - y), s.length];
  for (let guard = 0; guard < 50; guard++) {
    const bs = sorted();
    let added = false;
    for (let i = 0; i + 1 < bs.length && !added; i++) {
      const x = bs[i],
        y = bs[i + 1];
      if (Math.max(...s.slice(x, y).split(/\s+/).map(visible)) <= JA_WRAP_LINE) continue;
      const cand = [];
      for (const [a, b] of runs) for (const p of [a, b]) {
        if (p <= x || p >= y || inKeepWord(p) || !segEndAt.has(p)) continue;
        if (p === a && /^[ぁ-ゖ](?:[^ぁ-ゖ]|$)/.test(s.slice(a, a + 2)) && b - a <= 2) continue;
        if (/^[ぁぃぅぇぉっゃゅょゎー、。！？!?」』）)…‥〜～・]/.test(s[p] || '')) continue;
        if (p === a && /^[てでくいしきっ]/.test(s[p]) && /[一-龯]$/.test(s[p - 1] || '')) continue;
        if (p === b && b - a <= 2 && /[一-龯々]/.test(s[a - 1] || '') && /^[一-龯]/.test(s[p] || '')) continue;
        if (/[「『（(【〔〈《\s]/.test(s[p - 1] || '') || /\s/.test(s[p] || '')) continue;
        cand.push(p);
      }
      const inner = [];
      for (let q = x + 1; q < y; q++) if (runOf(q) && okInside(q)) inner.push(q);
      const gramOk = q => {
        const b = s.slice(0, q),
          n = s[q];
        return /て$/.test(b) && /^[^るたはぁぃぅぇぉっゃゅょー]/.test(n) && !/^も(?:[いうよ、。！？!?…]|$)/.test(s.slice(q, q + 2)) || /[A-Za-z0-9０-９ァ-ヶー」』）)][はがをにもへとでの]$/.test(b) || /[一-龯々][がをにもへとでの]$/.test(b) || /^[はがをにもへのとや]/.test(n) && /[ぁ-ゖー]{2}$/.test(b) && !/[はがをにもへ]$/.test(b) || /で$/.test(b) && /^[^すしきもはるぁぃぅぇぉっゃゅょー]/.test(n) || /(?:から|まで|けど|ので|のに|ても|でも|には|では|とは|って|たら|れば|ながら|けれど|より|だけ|ほど|など)$/.test(b) || /^[おご]/.test(n) && /[ぁ-ゖ一-龯]/.test(s[q + 1] || '');
      };
      const fits = q => {
        const r = runOf(q);
        return visible(s.slice(r[0], r[1])) <= JA_WRAP_LINE && !gramOk(q) && /[ァ-ヶーA-Za-z0-9０-９]/.test(s[r[0] - 1] || '');
      };
      const p0 = pick(x, y, [...cand, ...inner.filter(q => !fits(q))]);
      const p = p0 >= 0 ? p0 : pick(x, y, [...cand, ...inner]);
      if (p >= 0) {
        breaks.add(p);
        added = true;
      }
    }
    if (!added) break;
  }
  const bs = sorted();
  const out = [];
  for (let i = 0; i + 1 < bs.length; i++) out.push(s.slice(bs[i], bs[i + 1]));
  for (let k = 1; k < out.length; k++) {
    const c = out[k],
      v = out[k - 1];
    if (letters(c) > 2 || !/^[ぁ-ゖァ-ヶ一-龯]/.test(c) || !/[、。！？!?…‥]$/.test(c) || !/[ぁ-ゖァ-ヶ一-龯]$/.test(v) || /\s/.test(v + c)) continue;
    const x = out.slice(0, k - 1).join('').length,
      y = x + v.length + c.length;
    if (visible(v + c) <= JA_WRAP_LINE) continue;
    const strong = q => score(q, q, q) >= 150;
    const shortRun = q => {
      const r = runOf(q);
      return !!r && visible(s.slice(r[0], r[1])) <= JA_WRAP_LINE;
    };
    const edge = q => isHira(s[q - 1]) !== isHira(s[q]) && segEndAt.has(q) && /[ぁ-ゖ一-龯ァ-ヶ]/.test(s[q - 1]) && !/^[ぁぃぅぇぉっゃゅょゎー]/.test(s[q]) && !inKeepWord(q) && !(/[一-龯々][きしちひみりっ]$/.test(s.slice(0, q)) && /^[一-龯]/.test(s[q]));
    const cand = [];
    for (let q = x + 1; q < x + v.length; q++) if ((runOf(q) && okInside(q) && !shortRun(q) || edge(q)) && strong(q) && letters(s.slice(x, q)) >= 2 && letters(s.slice(q, x + v.length)) >= 2 && visible(s.slice(q, y)) <= JA_WRAP_LINE) cand.push(q);
    const q = pick(x, y, cand);
    if (q >= 0) out.splice(k - 1, 2, s.slice(x, q), s.slice(q, y));
  }
  for (let k = 0; k + 1 < out.length; k++) {
    const c = out[k],
      n = out[k + 1];
    if (letters(c) > 2 || !/[ぁ-ゖァ-ヶ一-龯]$/.test(c) || !/^[ぁ-ゖァ-ヶ一-龯]/.test(n) || /\s/.test(c)) continue;
    if (Math.max(...(c + n).split(/\s+/).map(visible)) > JA_WRAP_LINE || !/^[^\s]*[ぁ-ゖァ-ヶ一-龯]$/.test(c + n.split(/[\s、。，．！？!?「」『』（）()…‥〜～・♪♡✨]/)[0])) continue;
    out.splice(k, 2, c + n);
    k -= 1;
  }
  for (let k = 1; k < out.length; k++) {
    const c = out[k],
      v = out[k - 1];
    if (letters(c) > 2 || !/^[ぁ-ゖァ-ヶ一-龯]/.test(c) || !/[ぁ-ゖァ-ヶ一-龯]$/.test(v) || /\s/.test(c)) continue;
    const head = c.split(/[\s、。，．！？!?「」『』（）()…‥〜～・♪♡✨]/)[0];
    if (head !== c.replace(/[、。，．！？!?…‥〜～]+$/, '') || visible(v.split(/\s+/).pop() + c) > JA_WRAP_LINE) continue;
    out.splice(k - 1, 2, v + c);
    k -= 1;
  }
  for (let k = 0; k + 1 < out.length; k++) {
    const c = out[k],
      n = out[k + 1];
    if (letters(c) > 2 || !/[ぁ-ゖァ-ヶ一-龯]$/.test(c) || !/^[ぁ-ゖァ-ヶ一-龯]/.test(n) || /\s/.test(c + n)) continue;
    const x = out.slice(0, k).join('').length,
      y = x + c.length + n.length;
    const cand = [];
    const strong = q => score(q, q, q) >= 150;
    const edge = q => isHira(s[q - 1]) !== isHira(s[q]) && segEndAt.has(q) && /[ぁ-ゖ一-龯ァ-ヶ]/.test(s[q - 1]) && /^[一-龯ァ-ヶ]|^[ぁ-ゖ]/.test(s[q]) && !/^[ぁぃぅぇぉっゃゅょゎー]/.test(s[q]) && !inKeepWord(q) && !(/[一-龯々][きしちひみりっ]$/.test(s.slice(0, q)) && /^[一-龯]/.test(s[q]));
    for (let q = x + c.length + 1; q < y; q++) if ((runOf(q) && okInside(q) || edge(q)) && strong(q) && letters(s.slice(x, q)) >= 3 && letters(s.slice(q, y)) >= 3 && visible(s.slice(x, q)) <= JA_WRAP_LINE && visible(s.slice(q, y)) <= JA_WRAP_LINE) cand.push(q);
    const q = pick(x, y, cand);
    if (q >= 0) out.splice(k, 2, s.slice(x, q), s.slice(q, y));
  }
  return out.join('​');
};
const JA_WRAP_NO_BREAK = [/\d{1,4}\/\d{1,2}(?:\/\d{1,2})?(?:[(（][月火水木金土日](?:・祝)?[)）])?/g, /\d{1,2}:\d{2}/g, /聖夜の名探偵|名探偵|エンドヒストリー|綴じた結末|ほかの探偵たち|しおりから|手がかり帳|鐘が鳴る夜/g, /黒いサンタ|聖夜のロンド|十三番目の鐘|十二の鐘|招待状|ワトソンくん|ペンション・シュプール|クリスマス会|呪いのセーブデータ|モンヒロ事件簿/g, /—{2,}|―{2,}|…{2,}/g];
const JA_WRAP_NAME_KEEP = /ペンション・シュプール|呪いのセーブデータ|聖夜の名探偵/;
const JA_WRAP_NAME_SPLIT = /(ペンション・シュプール|呪いのセーブデータ|聖夜の名探偵)/;
const jaWrapUnbreak = marked => {
  if (typeof marked !== 'string' || !marked.includes('​')) return marked;
  const plain = marked.replace(/​/g, '');
  const spans = [];
  for (const re of JA_WRAP_NO_BREAK) for (const m of plain.matchAll(re)) spans.push([m.index, m.index + m[0].length]);
  if (!spans.length) return marked;
  let pos = 0,
    out = '';
  for (const ch of marked) {
    if (ch === '​') {
      if (!spans.some(([a, b]) => pos > a && pos < b)) out += ch;
      continue;
    }
    out += ch;
    pos += ch.length;
  }
  return out;
};
const jaWrapPoints = text => {
  const s = String(text ?? '');
  if (!s) return s;
  try {
    if (_jaSegmenter === undefined) _jaSegmenter = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('ja', {
      granularity: 'word'
    }) : null;
    if (!_jaSegmenter) return s;
    const visible = t => [...t.replace(/\s/g, '')].length;
    const letters = t => (t.match(/[ぁ-ゖァ-ヶ一-龯ーA-Za-z0-9０-９Ａ-Ｚａ-ｖｘ-ｚ]/g) || []).length;
    const kao = [];
    for (const m of s.matchAll(/(?:ε-|[٩«ヾ＼ｦ-ﾟ])*[(（][^()（）\n]{1,14}[)）][っو۶»ﾉﾞ✧･‼❗!！\uFE0F]*/g)) {
      if (/[^ぁ-ゖァ-ヶ一-龯ーA-Za-z0-9０-９\s、。・！？!?()（）]/.test(m[0])) kao.push([m.index, m.index + m[0].length]);
    }
    const inKao = pos => kao.some(([a, b]) => pos > a && pos < b);
    const keepWords = [];
    for (const w of JA_WORDS_KEEP) for (let i = s.indexOf(w); i >= 0; i = s.indexOf(w, i + 1)) keepWords.push([i, i + w.length]);
    for (const re of JA_WRAP_NO_BREAK) for (const m of s.matchAll(re)) keepWords.push([m.index, m.index + m[0].length]);
    const inKeepWord = pos => keepWords.some(([a, b]) => pos > a && pos < b);
    const kaoStart = pos => kao.some(([a]) => pos === a || a > pos && /^\s+$/.test(s.slice(pos, a)));
    const segs = [];
    for (const {
      segment
    } of _jaSegmenter.segment(s)) {
      if (/^は[ぁ-ゖ]/.test(segment) && /^(?:これ|それ|あれ|どれ|ここ|そこ|あそこ|わたし|あたし|ワシ|吾輩|余)$/.test(segs[segs.length - 1] || '')) segs.push('は', segment.slice(1));else if (segment === 'どういたしまして') segs.push('どう', 'いたしまして');else segs.push(segment);
    }
    const groups = [];
    let pos = 0;
    for (let i = 0; i < segs.length; i++) {
      const seg = segs[i];
      if (i === 0) {
        groups.push({
          parts: [seg],
          hard: []
        });
        pos += seg.length;
        continue;
      }
      const prev = segs[i - 1],
        g = groups[groups.length - 1],
        cur = g.parts.join('');
      const hard = inKao(pos) || inKeepWord(pos) || !kaoStart(pos) && (/^[\s、。，．,.！？!?」』）)】〕〉》…‥ー〜～・：:；;ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ]/.test(seg) || /[\s「『（(【〔〈《]$/.test(prev) || /^[ごお]$/.test(prev) && /^[ぁ-ゖ一-龯]/.test(seg) || /^(?:笑+|[ｗwW]+)$/.test(seg) && /^(?:$|[\s！？!?。、♪✨ｗwW〜～…)）])/.test(s.slice(pos + seg.length)) || /[一-龯][きしちひみりっ]$/.test(cur) && !/少し$/.test(cur) && /^[一-龯]/.test(seg) || /[」』？！?!]$/.test(prev) && /^[ぁ-ゖ笑ｗwW]/.test(seg) || /[0-9０-９]$/.test(prev) && /^(?:[曲回枚人体つ個周倍秒分日週件位番本段字連万千百年月時%％列行戦着歩杯匹頭色種点部話期歳才冊台組品円]|時間|ターン|ms|px|P|G|Lv|コンボ|ノーツ|ビートP)/.test(seg) || /[0-9０-９][回人体個枚曲周倍つ番件位本段連]$/.test(cur) && /^目/.test(seg) || /(?:Lv\.?|LV\.?|×|x|約|第|全|各|計|最大|最高)$/.test(cur) && /^[0-9０-９]/.test(seg) || /[ァ-ヶー]$/.test(prev) && /^[ァ-ヶ]/.test(seg) && !/[「『][^」』]*$/.test(cur) && (cur.match(/[ァ-ヶー]+$/) || [''])[0].length + (seg.match(/^[ァ-ヶー]+/) || [''])[0].length <= 7);
      const soft = !hard && !kaoStart(pos) && (/[0-9０-９]・$/.test(cur) && /^[0-9０-９]/.test(seg) || /^[ぁ-ゖ]$/.test(seg) && /[一-龯ァ-ヶー]$/.test(prev) && letters(cur) + 1 <= 6 || /^[はがをにでとものへ]$/.test(seg) && /[ぁ-ゖ]$/.test(prev) || /^[ぁ-ゖ]/.test(seg) && !JA_PARTICLE_END.test(prev) || /^[ァ-ヶー]+$/.test(seg) && /^[ァ-ヶー]+$/.test(prev) && (seg.length === 1 || prev.length === 1) || /(?:カード|ビート|ブリーダー)$/.test(prev) && /^ポイント/.test(seg) || /(?:ビート|ブリーダー)$/.test(prev) && /^P/.test(seg) || /[ァ-ヶー]$/.test(prev) && /^[A-Za-zＡ-Ｚ]/.test(seg) || /^[ぁ-ゖ]/.test(seg) && /^[ぁ-ゖ]$/.test(prev) && /^[一-龯]$/.test(segs[i - 2] || '') || /で$/.test(prev) && /^(?:す|つ|しょ)/.test(seg));
      if (hard || soft) {
        g.parts.push(seg);
        g.hard.push(hard);
      } else groups.push({
        parts: [seg],
        hard: []
      });
      pos += seg.length;
    }
    {
      const gText = g => g.parts.join('');
      let at = s.length,
        k = groups.length - 1,
        sawKao = false;
      while (k > 0) {
        const t = gText(groups[k]),
          from = at - t.length;
        if (kaoStart(from)) sawKao = true;else if (/[ぁ-ゖァ-ヶ一-龯]/.test(t)) break;
        at = from;
        k--;
      }
      let end = sawKao ? k : groups.length - 1;
      while (end > 0 && letters(gText(groups[end])) <= 2 && !(/^[一-龯]/.test(gText(groups[end])) && visible(gText(groups[end - 1]) + gText(groups[end])) > JA_WRAP_LINE)) {
        const t = groups[end],
          h = groups[end - 1];
        h.hard.push(false, ...t.hard);
        h.parts.push(...t.parts);
        groups.splice(end, 1);
        end--;
      }
    }
    const runLetters = parts => Math.max(...parts.join('').split(/\s+/).map(visible));
    const midSokuon = (parts, k) => /っ$/.test(parts[k - 1]) && /^[ぁ-ゖ]/.test(parts[k]);
    const chunks = [];
    const split = g => {
      if (runLetters(g.parts) <= JA_WRAP_LINE || g.parts.length < 2) {
        chunks.push(g.parts.join(''));
        return;
      }
      const total = visible(g.parts.join(''));
      let best = -1,
        bestScore = -1;
      for (let k = 1; k < g.parts.length; k++) {
        if (g.hard[k - 1] || midSokuon(g.parts, k)) continue;
        const left = visible(g.parts.slice(0, k).join('')),
          right = total - left;
        if (letters(g.parts.slice(0, k).join('')) < 3 || letters(g.parts.slice(k).join('')) < 3 || /^らっしゃ/.test(g.parts.slice(k).join(''))) continue;
        const score = (/[てで]$/.test(g.parts[k - 1]) ? 300 : /^[一-龯ァ-ヶ]/.test(g.parts[k]) ? 200 : 100) - Math.abs(left - right);
        if (score > bestScore) {
          bestScore = score;
          best = k;
        }
      }
      if (best < 0) for (let k = 1; k < g.parts.length; k++) {
        if (g.hard[k - 1] || midSokuon(g.parts, k)) continue;
        const left = visible(g.parts.slice(0, k).join('')),
          right = total - left;
        if (letters(g.parts.slice(0, k).join('')) < 2 || letters(g.parts.slice(k).join('')) < 3 && right < 4 || /^らっしゃ/.test(g.parts.slice(k).join(''))) continue;
        if (100 - Math.abs(left - right) > bestScore) {
          bestScore = 100 - Math.abs(left - right);
          best = k;
        }
      }
      if (best < 0) {
        chunks.push(g.parts.join(''));
        return;
      }
      split({
        parts: g.parts.slice(0, best),
        hard: g.hard.slice(0, best - 1)
      });
      split({
        parts: g.parts.slice(best),
        hard: g.hard.slice(best)
      });
    };
    groups.forEach(split);
    for (let k = 0; k < chunks.length; k++) {
      const m = chunks[k].match(/^(.*[ァ-ヶー])([ぁ-ゖ].*)$/s);
      if (m && visible(m[1].split(/\s/).pop() + m[2].split(/\s/)[0]) > 7 && letters(m[1]) >= 2 && letters(m[2]) >= 2) chunks.splice(k, 1, m[1], m[2]);
    }
    return jaWrapUnbreak(jaKeepKanaRuns(s, chunks, segs, {
      visible,
      letters,
      inKeepWord,
      keepWordEnds: new Set(keepWords.map(([, b]) => b))
    }));
  } catch {
    return s;
  }
};
const jaKeepWhole = seg => ([...seg].length <= JA_WRAP_LINE || !/[ぁ-ゖァ-ヶ一-龯A-Za-z0-9]/.test(seg) && seg.length <= 14) && (/[…‥～〜♡]/u.test(seg) || /[0-9０-９]・[0-9０-９]/.test(seg) || /[A-Za-z0-9][.,:][ぁ-ゖァ-ヶ一-龯]/.test(seg) || /[—―]{2}[ぁ-ゖァ-ヶ一-龯]/.test(seg) || /\p{Extended_Pictographic}/u.test(seg) || /[」』？！?!][ぁ-ゖ笑ｗwW]/.test(seg) || /[。、][ぁぃぅぇぉっゃゅょ]/.test(seg) || !/[ぁ-ゖァ-ヶ一-龯A-Za-z0-9]/.test(seg) || /[(（][^()（）]*[^ぁ-ゖァ-ヶ一-龯ーA-Za-z0-9０-９\s、。・！？!?()（）][^()（）]*[)）]/.test(seg));
const JA_WRAP_TIGHT = /([「『][^「」『』\s]{1,8}[」』][ぁ-ゖ]{0,6}[！？!?、。…‥]*|(?:[ァ-ヶー]+|.)[」』？！?!][ぁ-ゖ笑ｗwW]{1,6}[！？!?、。…‥]*|.[。、][ぁぃぅぇぉっゃゅょ][ぁ-ゖ]{0,5}[！？!?、。…‥]*|[^\s…‥]{1,6}[…‥]+[。、！？!?]*(?:\p{Extended_Pictographic}|[♪♡✨])*\uFE0F?|[^\s]{1,3}[！？!?…]*(?:\p{Extended_Pictographic}|[♪♡✨])+\uFE0F?)/u;
const jaWrapPieces = seg => {
  const out = [];
  for (const part of String(seg).split(/(\s+)(?![^(（]*[)）])/)) {
    if (!part) continue;
    if (/^\s+$/.test(part)) out.push([part, false]);else if (jaKeepWhole(part)) out.push([part, true]);else if (/[」』？！?!][ぁ-ゖ笑ｗwW]|[。、][ぁぃぅぇぉっゃゅょ]|[…‥]|\p{Extended_Pictographic}|[♪♡✨]/u.test(part)) part.split(JA_WRAP_TIGHT).forEach((t, k) => {
      if (!t) return;
      if (k % 2 === 0 || [...t].length <= JA_WRAP_LINE) {
        out.push([t, k % 2 === 1]);
        return;
      }
      const m = t.match(/^([「『][^「」『』]+[」』])(.*)$/s);
      if (m && [...m[1]].length <= JA_WRAP_LINE) out.push([m[1], true], [m[2], false]);else out.push([t, false]);
    });else out.push([part, false]);
  }
  return out;
};
const jaWrapNamePieces = t => {
  if (!JA_WRAP_NAME_KEEP.test(t)) return [[t, false]];
  const xs = t.split(JA_WRAP_NAME_SPLIT),
    out = [];
  for (let j = 0; j < xs.length; j++) {
    if (j % 2 === 0) {
      if (xs[j]) out.push([xs[j], false]);
      continue;
    }
    const tail = ((xs[j + 1] || '').match(/^(?:[はがをにでとものへや](?![ぁ-ゖ]))?[、。！？!?」』）)]*/) || [''])[0];
    if (tail) xs[j + 1] = xs[j + 1].slice(tail.length);
    out.push([xs[j] + tail, true]);
  }
  return out;
};
const jaWrap = text => {
  if (text && typeof text === 'object') {
    if (React.isValidElement(text) || Array.isArray(text)) return text;
    text = typeof text.text === 'string' ? text.text : '';
  }
  const s = jaWrapPoints(text);
  if (typeof s !== 'string' || !s.includes('\u200B')) return s;
  const keep = (t, k) => React.createElement("span", {
    key: k,
    "data-ja-keep": true,
    style: {
      whiteSpace: 'nowrap'
    }
  }, t);
  const names = (t, k) => JA_WRAP_NAME_KEEP.test(t) ? jaWrapNamePieces(t).map(([x, isName], j) => isName ? React.createElement("span", {
    key: `${k}n${j}`,
    "data-ja-keep": true,
    style: {
      display: 'inline-block',
      width: 'max-content',
      maxWidth: 'calc(100% + 1px)'
    }
  }, x.split(/(?<=・)/).map((y, q) => React.createElement(React.Fragment, {
    key: q
  }, q > 0 && React.createElement("wbr", null), React.createElement("span", {
    style: {
      whiteSpace: 'nowrap'
    }
  }, y)))) : x) : t;
  return s.split('\u200B').map((seg, i) => React.createElement(React.Fragment, {
    key: i
  }, i > 0 && !/^\s/.test(seg) && React.createElement("wbr", null), jaWrapPieces(seg).map(([t, kp], k) => kp ? keep(t, k) : names(t, k))));
};
const jaWrapParts = (...parts) => parts.map((p, i) => React.createElement(React.Fragment, {
  key: i
}, typeof p === 'string' ? jaWrap(p) : p));
const JA_WRAP_STYLE = Object.freeze({
  wordBreak: 'keep-all',
  overflowWrap: 'anywhere',
  textWrap: 'wrap'
});
const JA_LABEL_STYLE = Object.freeze({
  ...JA_WRAP_STYLE,
  textWrap: 'balance'
});
let compactCountFmt = null;
const compactCount = value => {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n)) return '0';
  const a = Math.abs(n);
  if (a < 1e8) {
    try {
      if (!compactCountFmt) compactCountFmt = new Intl.NumberFormat();
      return compactCountFmt.format(n);
    } catch (_) {
      return n.toLocaleString();
    }
  }
  const [unit, div] = a >= 1e12 ? ['兆', 1e12] : ['億', 1e8];
  const v = a / div,
    digits = v >= 100 ? 0 : v >= 10 ? 1 : 2,
    f = Math.pow(10, digits);
  return `${n < 0 ? '-' : ''}${(Math.floor(v * f) / f).toLocaleString(undefined, {
    maximumFractionDigits: digits
  })}${unit}`;
};
const CompactCount = ({
  value,
  className = '',
  style
}) => {
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    if (!open) return undefined;
    const t = setTimeout(() => setOpen(false), 2500);
    return () => clearTimeout(t);
  }, [open]);
  const exact = (Math.floor(Number(value)) || 0).toLocaleString();
  const text = compactCount(value);
  if (text === exact) return React.createElement("b", {
    className: className,
    style: style
  }, text);
  return React.createElement("b", {
    role: "button",
    tabIndex: 0,
    "data-compact-count": exact,
    "aria-label": exact,
    title: exact,
    className: `${className} relative cursor-pointer`,
    style: style,
    onClick: e => {
      e.stopPropagation();
      setOpen(o => !o);
    },
    onKeyDown: e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setOpen(o => !o);
      }
    }
  }, text, open && React.createElement("span", {
    "data-compact-count-exact": true,
    className: "absolute right-0 top-full z-50 mt-1 whitespace-nowrap rounded-lg border border-amber-300/60 bg-slate-950 px-2 py-1 text-[12px] font-black text-amber-200 shadow-lg"
  }, exact));
};
const RhythmNoteSwatch = ({
  kind,
  width = 54,
  height = 42,
  className = '',
  look = null
}) => {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const c = ref.current;
    if (!c || typeof rhythmDrawNoteSwatch !== 'function') return;
    const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    c.width = Math.round(width * dpr);
    c.height = Math.round(height * dpr);
    const g = c.getContext('2d');
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, width, height);
    if (look && typeof rhythmDrawNoteSwatchWith === 'function') rhythmDrawNoteSwatchWith(look, g, kind, width, height);else rhythmDrawNoteSwatch(g, kind, width, height);
  }, [kind, width, height, look ? JSON.stringify(look) : '']);
  const label = ((typeof RHYTHM_NOTE_SWATCH_KINDS !== 'undefined' ? RHYTHM_NOTE_SWATCH_KINDS : []).find(k => k.id === kind) || {}).label || kind;
  return React.createElement("canvas", {
    ref: ref,
    "data-rhythm-note-swatch": kind,
    role: "img",
    "aria-label": `${label}の見た目`,
    className: className,
    style: {
      display: 'block',
      width,
      height
    }
  });
};
const countInputClamp = (n, min, max) => Math.min(Math.max(min, n), Math.max(min, max));
const CountInput = ({
  value,
  max,
  min = 1,
  onChange,
  unit = '',
  label = '数',
  className = '',
  disabled = false,
  dataAttrs = {}
}) => {
  const safeMin = Math.max(0, Math.floor(Number(min) || 0));
  const safeMax = Math.max(0, Math.floor(Number(max) || 0));
  const current = countInputClamp(Math.floor(Number(value) || safeMin), safeMin, safeMax);
  const [draft, setDraft] = React.useState(null);
  const readDraft = raw => {
    const digits = String(raw || '').split(/[.,．。]/)[0].replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/[^0-9]/g, '');
    const n = parseInt(digits, 10);
    return {
      digits,
      n: Number.isFinite(n) ? n : null
    };
  };
  const type = raw => {
    const {
      digits,
      n
    } = readDraft(raw);
    if (n !== null && n > Math.max(safeMin, safeMax)) {
      const top = Math.max(safeMin, safeMax);
      setDraft(String(top));
      onChange && onChange(top);
      return;
    }
    setDraft(digits);
    onChange && onChange(countInputClamp(n === null ? safeMin : n, safeMin, safeMax));
  };
  const draftMatches = draft !== null && countInputClamp(readDraft(draft).n ?? safeMin, safeMin, safeMax) === current;
  return React.createElement("input", _extends({
    type: "text",
    inputMode: "numeric",
    pattern: "[0-9]*",
    enterKeyHint: "done",
    autoComplete: "off",
    "data-quantity-input": true
  }, dataAttrs, {
    "aria-label": `${label}（${safeMin.toLocaleString()}〜${Math.max(safeMin, safeMax).toLocaleString()}${unit}）`,
    disabled: disabled || safeMax < safeMin || safeMax <= 0,
    value: draftMatches ? draft : String(current),
    onChange: e => type(e.target.value),
    onFocus: e => e.target.select(),
    onBlur: () => setDraft(null),
    onKeyDown: e => {
      if (e.key === 'Enter') e.currentTarget.blur();
    },
    style: {
      fontSize: 20
    },
    className: `min-h-[44px] min-w-0 rounded-xl border border-white/20 bg-black/40 px-1 text-center font-black font-mono text-white outline-none focus:border-amber-300 disabled:opacity-40 ${className}`
  }));
};
const QuantityStepper = ({
  value,
  max,
  onChange,
  unit = '個',
  maxClass = ''
}) => {
  const safeMax = Math.max(0, Math.floor(Number(max) || 0));
  const count = Math.min(Math.max(1, Math.floor(Number(value) || 1)), Math.max(1, safeMax));
  const setCount = next => onChange && onChange(Math.min(Math.max(1, next), Math.max(1, safeMax)));
  const stepClass = 'mh-button mh-button-secondary min-h-[44px] rounded-xl bg-slate-800 font-black active:scale-95 disabled:opacity-30';
  return React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mt-2 grid grid-cols-5 items-center gap-1.5"
  }, React.createElement("button", {
    type: "button",
    disabled: count <= 1,
    onClick: () => setCount(count - 10),
    className: stepClass
  }, "-10"), React.createElement("button", {
    type: "button",
    disabled: count <= 1,
    onClick: () => setCount(count - 1),
    className: stepClass
  }, "-1"), React.createElement(CountInput, {
    value: count,
    max: safeMax,
    onChange: setCount,
    unit: unit,
    className: "w-full"
  }), React.createElement("button", {
    type: "button",
    disabled: count >= safeMax,
    onClick: () => setCount(count + 1),
    className: stepClass
  }, "+1"), React.createElement("button", {
    type: "button",
    disabled: count >= safeMax,
    onClick: () => setCount(count + 10),
    className: stepClass
  }, "+10")), React.createElement("button", {
    type: "button",
    disabled: safeMax <= 0,
    onClick: () => setCount(safeMax),
    className: `mh-button mh-button-secondary mt-2 min-h-[44px] w-full rounded-xl font-black active:scale-95 disabled:opacity-30 ${maxClass}`
  }, "MAX（", safeMax.toLocaleString(), unit, "）"));
};
const NameEditModal = ({
  title,
  value,
  onChange,
  maxLength,
  onCancel,
  onSave,
  border = 'border-indigo-400/70',
  zIndex = MODAL_Z.dialog
}) => React.createElement(ModalFrame, {
  label: title,
  border: border,
  onClose: onCancel,
  narrow: true,
  zIndex: zIndex
}, React.createElement("h3", {
  className: "text-center text-base font-black text-white"
}, title), React.createElement("input", {
  type: "text",
  value: value,
  onChange: e => onChange(e.target.value),
  maxLength: maxLength,
  "aria-label": title,
  onKeyDown: e => {
    if (e.key === 'Enter') onSave();
  },
  className: "mt-3 w-full min-h-[48px] rounded-xl border border-slate-600 bg-black/50 p-3 text-center font-bold text-white outline-none focus:border-amber-300"
}), React.createElement("p", {
  className: "mt-1 text-right text-[10px] font-bold text-slate-500"
}, String(value || '').length, " / ", maxLength, "文字"), React.createElement("div", {
  className: "mt-3 grid grid-cols-2 gap-2"
}, React.createElement(ModalCloseButton, {
  onClick: onCancel,
  label: "キャンセル"
}), React.createElement("button", {
  type: "button",
  onClick: onSave,
  className: "mh-button mh-button-primary min-h-[48px] rounded-2xl font-black active:scale-[.98]"
}, "保存")));
const ConfirmSheet = ({
  title,
  message = '',
  confirmLabel = 'OK',
  danger = false,
  onConfirm,
  onCancel
}) => React.createElement(ModalFrame, {
  label: title,
  border: danger ? 'border-red-400/70' : 'border-amber-400/70',
  onClose: onCancel,
  zIndex: MODAL_Z.confirm
}, React.createElement("h3", {
  "data-confirm-sheet": true,
  className: `text-center text-base font-black leading-snug ${danger ? 'text-red-200' : 'text-amber-200'}`,
  style: JA_LABEL_STYLE
}, typeof title === 'string' ? jaWrap(title) : title), message && React.createElement("p", {
  className: "mt-3 whitespace-pre-line text-[13px] font-bold leading-relaxed text-slate-200",
  style: JA_WRAP_STYLE
}, typeof message === 'string' ? jaWrap(message) : message), String(confirmLabel).length > 6 ? React.createElement("div", {
  className: "mt-4 grid grid-cols-1 gap-2"
}, React.createElement(PlateButton, {
  wide: true,
  tone: danger ? 'danger' : 'gold',
  onClick: onConfirm
}, confirmLabel), React.createElement(ModalCloseButton, {
  onClick: onCancel,
  label: "キャンセル"
})) : React.createElement("div", {
  className: "mt-4 grid gap-2",
  style: {
    gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.3fr)'
  }
}, React.createElement(ModalCloseButton, {
  onClick: onCancel,
  label: "キャンセル"
}), React.createElement(PlateButton, {
  wide: true,
  tone: danger ? 'danger' : 'gold',
  onClick: onConfirm
}, confirmLabel)));
const PHASE_STEP_LABELS = Object.freeze({
  training: 'トレーニング',
  growth: '自動成長',
  ally: '供モン',
  slot: '配置',
  skill: '固有技',
  teaching: 'アシストカード',
  hero: '勇者モン'
});
const PHASE_ACCENT_RGB = Object.freeze({
  training: '251,191,36',
  growth: '45,212,191',
  ally: '129,140,248',
  slot: '129,140,248',
  skill: '245,158,11',
  teaching: '192,132,252',
  hero: '129,140,248'
});
const phaseAccentRgb = id => PHASE_ACCENT_RGB[id] || '148,163,184';
const TRAINING_FX_STATS = {
  hp: {
    tint: 'text-pink-300',
    bar: 'bg-pink-400',
    glow: '244,114,182',
    Icon: 'Heart'
  },
  atk: {
    tint: 'text-red-300',
    bar: 'bg-red-400',
    glow: '248,113,113',
    Icon: 'Sword'
  },
  def: {
    tint: 'text-emerald-300',
    bar: 'bg-emerald-400',
    glow: '52,211,153',
    Icon: 'ShieldCheck'
  },
  guts: {
    tint: 'text-amber-300',
    bar: 'bg-amber-400',
    glow: '251,191,36',
    Icon: 'Sparkles'
  }
};
const TrainingCountUp = ({
  from,
  to,
  delay = 0,
  duration = 900,
  format = null
}) => {
  const [value, setValue] = React.useState(from);
  const holderRef = React.useRef(null);
  React.useEffect(() => {
    let reduce = false;
    try {
      reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) {}
    try {
      if (holderRef.current && holderRef.current.closest('[data-mh-count-up="OFF"]')) reduce = true;
    } catch (e) {}
    if (reduce || from === to) {
      setValue(to);
      return undefined;
    }
    setValue(from);
    let raf = 0;
    let startAt = 0;
    const fmt = v => String(format ? format(v) : v);
    const timer = setTimeout(() => {
      const tick = now => {
        if (!startAt) startAt = now;
        const t = Math.min(1, (now - startAt) / Math.max(1, duration));
        const eased = 1 - Math.pow(1 - t, 3);
        const v = Math.round(from + (to - from) * eased);
        const node = holderRef.current && holderRef.current.firstChild;
        if (!node || node.nodeType !== 3) {
          setValue(v);
          if (t < 1) raf = requestAnimationFrame(tick);
          return;
        }
        if (t >= 1) {
          node.nodeValue = fmt(to);
          setValue(to);
          return;
        }
        const text = fmt(v);
        if (node.nodeValue !== text) node.nodeValue = text;
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, Math.max(0, delay));
    return () => {
      clearTimeout(timer);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [from, to, delay, duration]);
  return React.createElement("span", {
    ref: holderRef
  }, format ? format(value) : value);
};
const FitNumber = ({
  finalText,
  children,
  className = '',
  style = null
}) => {
  const outerRef = React.useRef(null);
  const sizerRef = React.useRef(null);
  const [scale, setScale] = React.useState(1);
  const text = String(finalText == null ? '' : finalText);
  React.useLayoutEffect(() => {
    const fit = () => {
      const o = outerRef.current,
        z = sizerRef.current;
      if (!o || !z) return;
      const avail = o.clientWidth,
        need = z.scrollWidth;
      if (!(avail > 0) || !(need > 0)) return;
      const next = need > avail ? Math.max(0.05, Math.floor(avail / need * 1000) / 1000) : 1;
      setScale(prev => Math.abs(prev - next) < 0.002 ? prev : next);
    };
    fit();
    let ro = null;
    try {
      if (typeof ResizeObserver === 'function') {
        ro = new ResizeObserver(fit);
        ro.observe(outerRef.current);
      }
    } catch (e) {}
    window.addEventListener('resize', fit);
    return () => {
      window.removeEventListener('resize', fit);
      if (ro) ro.disconnect();
    };
  }, [text]);
  return React.createElement("div", {
    ref: outerRef,
    "data-fit-number": true,
    className: `relative w-full min-w-0 ${className}`,
    style: style || undefined
  }, React.createElement("span", {
    ref: sizerRef,
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      left: 0,
      top: 0,
      width: 0,
      height: 0,
      overflow: 'hidden',
      visibility: 'hidden',
      whiteSpace: 'nowrap',
      pointerEvents: 'none'
    }
  }, text), React.createElement("div", {
    "data-fit-number-inner": true,
    style: {
      fontSize: `${scale}em`,
      whiteSpace: 'nowrap',
      lineHeight: 1.1
    }
  }, children));
};
const PhaseGrowthCell = ({
  row,
  d = 0,
  countMs = 900,
  compact = false,
  single = false
}) => {
  const st = TRAINING_FX_STATS[row.key] || TRAINING_FX_STATS.hp;
  const Icon = {
    Heart,
    Sword,
    ShieldCheck,
    Sparkles
  }[st.Icon];
  const diff = row.after - row.before;
  if (single) return React.createElement("div", {
    className: "mh-ph-cell rounded-lg px-1 py-1.5 text-center font-mono"
  }, React.createElement("span", {
    className: "flex items-center justify-center gap-0.5 text-[8px] font-black text-slate-400 leading-none"
  }, React.createElement("span", {
    className: st.tint
  }, React.createElement(Icon, {
    size: 9
  })), row.label), React.createElement("span", {
    className: `mh-train-num block mt-1 font-black leading-tight ${compact ? 'text-[15px]' : 'text-[22px]'} ${st.tint}`,
    style: {
      '--d': `${d + countMs}ms`,
      '--glow': st.glow
    }
  }, React.createElement(TrainingCountUp, {
    from: 0,
    to: row.after,
    delay: d,
    duration: countMs
  })));
  return React.createElement("div", {
    className: "mh-ph-cell rounded-lg px-1 py-1 text-center font-mono"
  }, React.createElement("span", {
    className: "flex items-center justify-center gap-0.5 text-[8px] font-black text-slate-400 leading-none"
  }, React.createElement("span", {
    className: st.tint
  }, React.createElement(Icon, {
    size: 9
  })), row.label), React.createElement("span", {
    className: "block text-[9px] font-black text-slate-500 leading-tight mt-0.5"
  }, row.before, React.createElement("span", {
    className: "text-slate-600"
  }, " →")), React.createElement("span", {
    className: `${diff > 0 ? 'mh-train-num ' : ''}block font-black leading-tight ${compact ? 'text-[15px]' : 'text-[22px]'} ${diff > 0 ? st.tint : 'text-slate-300'}`,
    style: diff > 0 ? {
      '--d': `${d + countMs}ms`,
      '--glow': st.glow
    } : undefined
  }, diff > 0 ? React.createElement(TrainingCountUp, {
    from: row.before,
    to: row.after,
    delay: d,
    duration: countMs
  }) : row.after), diff > 0 ? React.createElement("span", {
    className: `mh-train-gain mt-0.5 mx-auto block w-fit rounded-full border border-white/20 bg-black/50 px-2 py-px text-[11px] font-black leading-tight ${st.tint}`,
    style: {
      '--d': `${d}ms`
    }
  }, "+", diff) : React.createElement("span", {
    className: "block text-[9px] font-black text-slate-600 leading-none mt-0.5"
  }, "±0"));
};
const TrainingResultFx = ({
  effect
}) => {
  const entries = Array.isArray(effect?.entries) ? effect.entries : [];
  const total = Math.max(600, Number(effect?.ms) || 2600);
  const countMs = Math.max(250, Math.min(1100, Math.round(total * 0.4)));
  const compact = entries.length >= 3;
  const gained = entries.reduce((sum, entry) => sum + entry.rows.filter(row => row.after > row.before).length, 0);
  return React.createElement("div", {
    "data-training-result-fx": true,
    className: "mh-phase mh-ph-bg absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 overflow-hidden",
    style: {
      '--ph': '251,191,36'
    }
  }, React.createElement("div", {
    className: "shrink-0 flex flex-col items-center gap-1"
  }, effect.wave > 0 && React.createElement("span", {
    className: "mh-ph-plate"
  }, "WAVE ", effect.wave, " CLEAR"), React.createElement("div", {
    className: "mh-ph-heading"
  }, React.createElement("h2", {
    className: "mh-ph-title mh-train-title text-2xl font-black italic uppercase tracking-tighter leading-none"
  }, "TRAINING COMPLETE")), React.createElement("div", {
    className: "mh-train-sub text-[10px] font-black text-[#f3d27a]"
  }, gained > 0 ? 'ステータスが成長しました！' : 'トレーニング完了')), React.createElement("div", {
    className: `w-full max-w-sm min-h-0 flex flex-col ${compact ? 'gap-1.5' : 'gap-2.5'}`
  }, entries.map((entry, ei) => {
    const base = 350 + ei * 260;
    return React.createElement("div", {
      key: entry.key,
      className: "mh-train-card mh-ph-panel relative overflow-hidden rounded-2xl px-2.5 py-2",
      style: {
        '--d': `${ei * 260}ms`
      }
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "mh-train-sweep",
      style: {
        '--d': `${base + 150}ms`
      }
    }), React.createElement("div", {
      className: "relative flex items-center gap-2 mb-1.5"
    }, React.createElement("span", {
      className: `${compact ? 'h-8 w-8' : 'h-14 w-14'} shrink-0 overflow-hidden rounded-full border border-white/15 bg-black/40 flex items-center justify-center`
    }, entry.imgUrl ? React.createElement(DyedMonsterImage, {
      baseId: entry.baseId,
      src: entry.imgUrl,
      alt: "",
      masuColors: entry.colors,
      className: "h-full w-full object-contain"
    }) : React.createElement("span", {
      className: "text-xl"
    }, entry.emoji)), React.createElement("b", {
      className: `min-w-0 truncate font-black text-white ${compact ? 'text-[12px]' : 'text-[16px]'}`
    }, entry.name)), React.createElement("div", {
      className: "relative grid grid-cols-4 gap-1.5"
    }, entry.rows.map((row, ri) => React.createElement(PhaseGrowthCell, {
      key: row.key,
      row: row,
      d: base + ri * 110,
      countMs: countMs,
      compact: compact
    }))));
  })), effect.guard && React.createElement("div", {
    className: "mh-train-guard shrink-0 w-full max-w-sm rounded-2xl border border-sky-300/50 bg-sky-950/70 px-3 py-1.5 text-center",
    style: {
      '--d': `${350 + entries.length * 260 + 300}ms`
    }
  }, React.createElement("div", {
    className: "text-[13px] font-black text-sky-200"
  }, "🛡️ ", effect.guard.title), React.createElement("div", {
    className: "text-[9px] font-bold text-sky-100/80 leading-snug whitespace-pre-line"
  }, helpWrap(effect.guard.text))));
};
const AllyJoinFx = ({
  effect
}) => {
  const total = Math.max(600, Number(effect?.ms) || 2600);
  const countMs = Math.max(250, Math.min(1100, Math.round(total * 0.4)));
  const rows = Array.isArray(effect?.rows) ? effect.rows : [];
  return React.createElement("div", {
    "data-ally-join-fx": true,
    className: "mh-phase mh-ph-bg absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 overflow-hidden",
    style: {
      '--ph': '129,140,248'
    }
  }, React.createElement("div", {
    className: "shrink-0 flex flex-col items-center gap-1"
  }, React.createElement("span", {
    className: "mh-ph-plate"
  }, effect.wave > 0 ? `WAVE ${effect.wave} CLEAR ・ ` : '', "新しい仲間が合流"), React.createElement("div", {
    className: "mh-ph-heading"
  }, React.createElement("h2", {
    className: "mh-ph-title mh-train-title text-3xl font-black italic uppercase tracking-tighter leading-none"
  }, "JOIN!"))), React.createElement("div", {
    className: "relative shrink-0 flex items-center justify-center",
    style: {
      '--ph': '243,210,122'
    }
  }, React.createElement("span", {
    "aria-hidden": "true",
    className: "mh-ph-rune"
  }), React.createElement("span", {
    "aria-hidden": "true",
    className: "mh-ph-floor"
  }), React.createElement("div", {
    className: "mh-phase-pop relative z-10 h-32 w-32 flex items-center justify-center",
    style: {
      animationDelay: '.15s'
    }
  }, effect.imgUrl ? React.createElement(DyedMonsterImage, {
    baseId: effect.baseId,
    src: effect.imgUrl,
    alt: "",
    masuColors: effect.colors,
    className: "h-full w-full object-contain drop-shadow-[0_0_24px_rgba(129,140,248,0.75)]"
  }) : React.createElement("span", {
    className: "text-7xl"
  }, effect.emoji))), React.createElement("div", {
    className: "mh-train-sub shrink-0 text-xl font-black text-white"
  }, effect.name, React.createElement("span", {
    className: "text-slate-300 text-sm"
  }, "が仲間になった！")), React.createElement("div", {
    className: "mh-train-card mh-ph-panel relative w-full max-w-sm overflow-hidden rounded-2xl px-2.5 py-2",
    style: {
      '--d': '350ms'
    }
  }, React.createElement("span", {
    "aria-hidden": "true",
    className: "mh-train-sweep",
    style: {
      '--d': '500ms'
    }
  }), React.createElement("div", {
    className: "relative mb-1 text-left text-[9px] font-black text-[#f3d27a]"
  }, effect.single ? `${effect.name}のステータス` : 'パーティのステータス'), React.createElement("div", {
    className: "relative grid grid-cols-4 gap-1.5"
  }, rows.map((row, ri) => React.createElement(PhaseGrowthCell, {
    key: row.key,
    row: row,
    d: 450 + ri * 110,
    countMs: countMs,
    single: !!effect.single
  }))), effect.apt && React.createElement("div", {
    className: "mh-train-gain relative mt-1.5 text-center text-[10px] font-black text-cyan-300",
    style: {
      '--d': '1000ms'
    }
  }, effect.single ? 'このモンスターの間合い適性' : '間合い適性', " ", effect.apt)));
};
const TeachingResultFx = ({
  effect
}) => {
  const isUpgrade = effect.fromLevel >= 0;
  return React.createElement("div", {
    "data-teaching-result-fx": true,
    className: "mh-phase mh-ph-bg absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 overflow-hidden",
    style: {
      '--ph': '192,132,252'
    }
  }, React.createElement("span", {
    className: "mh-ph-plate"
  }, "ASSIST CARD"), React.createElement("div", {
    className: "mh-ph-heading"
  }, React.createElement("h2", {
    className: "mh-ph-title mh-train-title text-3xl font-black italic uppercase tracking-tighter leading-none"
  }, isUpgrade ? 'POWER UP!' : 'NEW CARD!')), React.createElement("div", {
    className: "relative shrink-0 flex items-center justify-center",
    style: {
      '--ph': '243,210,122'
    }
  }, React.createElement("span", {
    "aria-hidden": "true",
    className: "mh-ph-rune"
  }), React.createElement("span", {
    className: "mh-phase-pop mh-ph-medal relative z-10 rounded-3xl p-2 leading-none",
    style: {
      animationDelay: '.15s'
    }
  }, cardIconNode(effect.icon, 84, effect.id))), React.createElement("div", {
    className: "mh-train-sub text-lg font-black text-white"
  }, effect.name), React.createElement("div", {
    className: "flex items-center gap-2",
    "aria-hidden": "true",
    style: {
      '--mh-rc': '192,132,252',
      '--mh-rc2': '233,213,255'
    }
  }, Array.from({
    length: (effect.maxLevel || 2) + 1
  }).map((_, i) => React.createElement("i", {
    key: i,
    className: `mh-ph-pip${i === effect.toLevel ? ' mh-train-gain' : ''}`,
    "data-on": i <= effect.toLevel ? '' : undefined,
    style: i === effect.toLevel ? {
      '--d': '450ms'
    } : undefined
  }))), React.createElement("div", {
    className: "mh-train-gain text-[12px] font-black text-purple-200",
    style: {
      '--d': '450ms'
    }
  }, isUpgrade ? `Lv.${effect.fromLevel} → Lv.${effect.toLevel} に強化！` : '新しく習得しました！'), effect.desc && React.createElement("div", {
    className: "mh-train-card mh-ph-panel w-full max-w-sm rounded-2xl px-3 py-2 text-[11px] font-bold leading-snug text-slate-100",
    style: {
      '--d': '300ms'
    }
  }, helpWrap(effect.desc)));
};
const SkillResultFx = ({
  effect
}) => {
  const changes = Array.isArray(effect?.changes) ? effect.changes : [];
  const total = Math.max(600, Number(effect?.ms) || 2200);
  const countMs = Math.max(250, Math.min(900, Math.round(total * 0.35)));
  const compact = changes.length >= 3;
  return React.createElement("div", {
    "data-skill-result-fx": true,
    className: "mh-phase mh-ph-bg absolute inset-0 flex flex-col items-center justify-center gap-3 p-3 overflow-hidden",
    style: {
      '--ph': '245,158,11'
    }
  }, React.createElement("div", {
    className: "shrink-0 flex flex-col items-center gap-1"
  }, React.createElement("span", {
    className: "mh-ph-plate"
  }, "UNIQUE SKILL"), React.createElement("div", {
    className: "mh-ph-heading"
  }, React.createElement("h2", {
    className: "mh-ph-title mh-train-title text-3xl font-black italic uppercase tracking-tighter leading-none"
  }, "SKILL UP!"))), React.createElement("div", {
    className: `w-full max-w-sm min-h-0 flex flex-col ${compact ? 'gap-1.5' : 'gap-2.5'}`
  }, changes.map((c, ci) => {
    const base = 300 + ci * 260;
    return React.createElement("div", {
      key: c.key,
      className: "mh-train-card mh-ph-panel relative overflow-hidden rounded-2xl px-3 py-2",
      style: {
        '--d': `${ci * 260}ms`
      }
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "mh-train-sweep",
      style: {
        '--d': `${base + 150}ms`
      }
    }), React.createElement("div", {
      className: "relative flex items-center gap-2.5"
    }, React.createElement("span", {
      className: `${compact ? 'h-9 w-9' : 'h-12 w-12'} shrink-0 overflow-hidden rounded-full border border-white/15 bg-black/40 flex items-center justify-center`
    }, c.iconUrl ? React.createElement("img", {
      src: c.iconUrl,
      alt: "",
      className: "h-full w-full object-cover"
    }) : React.createElement("span", {
      className: "text-xl"
    }, c.emoji || '⚡')), React.createElement("div", {
      className: "min-w-0 flex-1 text-left"
    }, React.createElement("div", {
      className: "truncate text-[9px] font-black text-amber-300 leading-tight"
    }, c.monName), React.createElement("div", {
      className: `truncate font-black text-white leading-tight ${compact ? 'text-[12px]' : 'text-[14px]'}`
    }, c.skillName)), React.createElement("div", {
      className: "shrink-0 text-right font-mono"
    }, React.createElement("div", {
      className: "text-[9px] font-black text-slate-500 leading-tight"
    }, "Lv.", c.from, " →"), React.createElement("div", {
      className: "mh-train-num text-[20px] font-black text-amber-300 leading-tight",
      style: {
        '--d': `${base + 500}ms`,
        '--glow': '251,191,36'
      }
    }, "Lv.", c.to))), React.createElement("div", {
      className: "relative mt-1.5 flex items-center gap-[6px] pl-0.5",
      "aria-hidden": "true",
      style: {
        '--mh-rc': '245,158,11',
        '--mh-rc2': '255,240,160'
      }
    }, Array.from({
      length: 8
    }).map((_, i) => React.createElement("i", {
      key: i,
      className: `mh-ph-pip${i >= c.from && i < c.to ? ' mh-train-gain' : ''}`,
      "data-on": i < c.to ? '' : undefined,
      style: i >= c.from && i < c.to ? {
        '--d': `${base + 200 + (i - c.from) * 150}ms`
      } : undefined
    }))), React.createElement("div", {
      className: "relative mt-1.5 grid grid-cols-2 gap-1.5 font-mono"
    }, React.createElement("div", {
      className: "mh-ph-cell rounded-lg px-1.5 py-1 text-center"
    }, React.createElement("span", {
      className: "block text-[8px] font-black text-slate-400 leading-none"
    }, "技威力"), React.createElement("span", {
      className: "block text-[9px] font-black text-slate-500 leading-tight mt-0.5"
    }, c.powerBefore, " →"), React.createElement("span", {
      className: "mh-train-num block text-[17px] font-black text-red-300 leading-tight",
      style: {
        '--d': `${base + 300 + countMs}ms`,
        '--glow': '248,113,113'
      }
    }, React.createElement(TrainingCountUp, {
      from: c.powerBefore,
      to: c.powerAfter,
      delay: base + 300,
      duration: countMs
    }))), React.createElement("div", {
      className: "mh-ph-cell rounded-lg px-1.5 py-1 text-center"
    }, React.createElement("span", {
      className: "block text-[8px] font-black text-slate-400 leading-none"
    }, "消費ガッツ"), React.createElement("span", {
      className: "block text-[9px] font-black text-slate-500 leading-tight mt-0.5"
    }, c.gutsBefore, " →"), React.createElement("span", {
      className: "block text-[17px] font-black text-amber-300 leading-tight"
    }, c.gutsAfter))));
  })));
};
const PHASE_BANNER_TITLES = Object.freeze({
  training: 'TRAINING',
  growth: 'AUTO GROWTH',
  ally: 'NEW ALLY',
  slot: 'FORMATION',
  skill: 'UNIQUE SKILL',
  teaching: 'ASSIST CARD',
  hero: 'SELECT HERO'
});
const PhaseBanner = ({
  phase,
  enabled
}) => {
  const [shown, setShown] = React.useState(null);
  const lastRef = React.useRef(null);
  React.useEffect(() => {
    if (!phase || !enabled) {
      lastRef.current = phase || null;
      setShown(null);
      return undefined;
    }
    if (lastRef.current === phase) return undefined;
    lastRef.current = phase;
    setShown({
      phase,
      key: Date.now()
    });
    const timer = setTimeout(() => setShown(null), 950);
    return () => clearTimeout(timer);
  }, [phase, enabled]);
  if (!shown) return null;
  return React.createElement("div", {
    key: shown.key,
    "data-phase-banner": shown.phase,
    "aria-hidden": "true",
    className: "mh-banner",
    style: {
      '--ph': phaseAccentRgb(shown.phase)
    }
  }, React.createElement("div", {
    className: "mh-banner-band"
  }, React.createElement("span", {
    className: "mh-banner-sub"
  }, PHASE_STEP_LABELS[shown.phase] || ''), React.createElement("b", {
    className: "mh-banner-title"
  }, PHASE_BANNER_TITLES[shown.phase] || '')));
};
const WaveIntro = ({
  enabled,
  wave,
  enemyName,
  title = ''
}) => {
  const [shown, setShown] = React.useState(null);
  const lastRef = React.useRef(null);
  React.useEffect(() => {
    if (!enabled || !(wave > 0)) {
      lastRef.current = null;
      setShown(null);
      return undefined;
    }
    const key = `${wave}:${enemyName || ''}:${title}`;
    if (lastRef.current === key) return undefined;
    lastRef.current = key;
    setShown({
      wave,
      name: enemyName || '',
      title,
      key: Date.now()
    });
    const timer = setTimeout(() => setShown(null), 1500);
    return () => clearTimeout(timer);
  }, [enabled, wave, enemyName, title]);
  if (!shown) return null;
  const boss = !shown.title && shown.wave >= 10;
  return React.createElement("div", {
    key: shown.key,
    "data-wave-intro": shown.wave,
    "aria-hidden": "true",
    className: `mh-waveintro${boss ? ' mh-waveintro-boss' : ''}`
  }, React.createElement("div", {
    className: "mh-waveintro-line"
  }), React.createElement("div", {
    className: "mh-waveintro-body"
  }, React.createElement("span", {
    className: "mh-waveintro-sub"
  }, boss ? 'FINAL BOSS' : 'BATTLE START'), React.createElement("b", {
    className: "mh-waveintro-title"
  }, shown.title || `WAVE ${shown.wave}`), shown.name && React.createElement("span", {
    className: "mh-waveintro-name"
  }, "VS ", shown.name)), React.createElement("div", {
    className: "mh-waveintro-line"
  }));
};
const EndConfetti = ({
  count = 22
}) => React.createElement("div", {
  "aria-hidden": "true",
  className: "mh-confetti"
}, Array.from({
  length: count
}).map((_, i) => React.createElement("i", {
  key: i,
  style: {
    '--x': `${i * 37 % 100}%`,
    '--d': `${i % 7 * 140}ms`,
    '--r': `${i % 5 * 140 - 280}deg`,
    '--c': ['#fde68a', '#f9a8d4', '#a5f3fc', '#fff', '#fdba74'][i % 5]
  }
})));
const QuickGrowthRow = ({
  st,
  index
}) => {
  const diff = st.after - st.before;
  const d = 250 + index * 130;
  return React.createElement("div", {
    className: `flex items-center gap-2 px-4 py-2 ${index > 0 ? 'border-t border-white/5' : ''}`
  }, React.createElement("span", {
    className: "w-14 shrink-0 text-left text-[11px] font-black text-slate-400"
  }, st.label), React.createElement("span", {
    className: "flex-1 text-right font-mono text-[13px] text-slate-300"
  }, st.before.toLocaleString()), React.createElement("span", {
    className: "shrink-0 text-[11px]",
    style: {
      color: '#2dd4bf'
    }
  }, "→"), React.createElement("span", {
    className: `${diff > 0 ? 'mh-train-num ' : ''}flex-1 text-left font-mono text-[15px] font-black text-white`,
    style: diff > 0 ? {
      '--d': `${d + 800}ms`,
      '--glow': '45,212,191'
    } : undefined
  }, diff > 0 ? React.createElement(TrainingCountUp, {
    from: st.before,
    to: st.after,
    delay: d,
    duration: 800,
    format: v => v.toLocaleString()
  }) : st.after.toLocaleString()), React.createElement("span", {
    className: `${diff > 0 ? 'mh-train-gain ' : ''}w-16 shrink-0 text-right font-mono text-[11px] font-black`,
    style: {
      color: diff > 0 ? '#5eead4' : '#64748b',
      ...(diff > 0 ? {
        '--d': `${d}ms`
      } : {})
    }
  }, diff > 0 ? `+${diff.toLocaleString()}` : '±0'));
};
const EnemyDefeatFx = ({
  fx
}) => {
  if (!fx) return null;
  return React.createElement("div", {
    key: fx.key,
    "data-enemy-defeat-fx": true,
    "aria-hidden": "true"
  }, typeof battleFxRenewOn === 'function' && battleFxRenewOn() ? React.createElement(BattleFxRenewKoBurst, null) : React.createElement("div", {
    className: "mh-defeat-flash"
  }), React.createElement("div", {
    className: `mh-waveintro mh-defeat${fx.boss ? ' mh-defeat-boss' : ''}`
  }, React.createElement("div", {
    className: "mh-waveintro-line"
  }), React.createElement("div", {
    className: "mh-waveintro-body"
  }, React.createElement("span", {
    className: "mh-waveintro-sub"
  }, fx.name, "を倒した！"), React.createElement("b", {
    className: "mh-waveintro-title"
  }, fx.boss ? 'BOSS DOWN!' : 'VICTORY!')), React.createElement("div", {
    className: "mh-waveintro-line"
  })));
};
const PhaseSteps = ({
  plan,
  current,
  nextWave = null,
  className = ''
}) => {
  if (!Array.isArray(plan) || !plan.includes(current)) return null;
  const at = plan.indexOf(current);
  const showNext = Number(nextWave) > 0 && plan.length <= 3;
  const line = (on, key) => React.createElement("span", {
    key: key,
    "aria-hidden": "true",
    className: `block h-px w-1.5 shrink-0${on ? ' mh-ph-step-line' : ''}`,
    style: on ? undefined : {
      background: 'rgba(243,210,122,.16)'
    }
  });
  return React.createElement("nav", {
    "aria-label": `強化フェーズ ${at + 1}/${plan.length}：${PHASE_STEP_LABELS[current] || current}`,
    "data-phase-steps": `${current}:${at + 1}/${plan.length}`,
    className: `flex flex-wrap items-center justify-center gap-x-1 gap-y-1 ${className}`,
    style: {
      '--ph': phaseAccentRgb(current)
    }
  }, plan.map((id, i) => {
    const state = i < at ? 'done' : i === at ? 'now' : 'todo';
    return React.createElement(React.Fragment, {
      key: id
    }, i > 0 && line(i <= at, `line-${id}`), state === 'done' ? React.createElement("span", {
      title: PHASE_STEP_LABELS[id] || id,
      "aria-label": `${PHASE_STEP_LABELS[id] || id}（済み）`,
      className: "mh-ph-step-done mx-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center text-[8px] font-black"
    }, React.createElement("span", null, "✓")) : React.createElement("span", {
      "aria-current": state === 'now' ? 'step' : undefined,
      className: `shrink-0 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[9px] font-black leading-tight ${state === 'now' ? 'mh-ph-step-now' : 'mh-ph-step-todo'}`
    }, PHASE_STEP_LABELS[id] || id));
  }), showNext && React.createElement(React.Fragment, null, line(false, 'line-next'), React.createElement("span", {
    className: "shrink-0 whitespace-nowrap text-[9px] font-black text-[#c9ae6a]"
  }, "⚔ WAVE ", nextWave)));
};
const OVERLAY_WAIT_SELECTOR = '[data-story-stage],[aria-modal="true"]:not([data-monhero-success]),[role="dialog"]:not([data-monhero-success])';
const overlayOpenNow = () => typeof document !== 'undefined' && !!document.querySelector(OVERLAY_WAIT_SELECTOR);
function WaitForOverlayClose({
  children
}) {
  const [blocked, setBlocked] = useState(overlayOpenNow);
  useEffect(() => {
    const tick = () => setBlocked(overlayOpenNow());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return blocked ? null : children;
}
function ScrollMoreList({
  className = '',
  moreText,
  children,
  ...rest
}) {
  const ref = useRef(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const measure = () => setMore(el.scrollHeight - el.clientHeight - el.scrollTop > 4);
    measure();
    el.addEventListener('scroll', measure, {
      passive: true
    });
    window.addEventListener('resize', measure);
    return () => {
      el.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
    };
  }, []);
  return React.createElement(React.Fragment, null, React.createElement("div", _extends({
    ref: ref,
    className: className
  }, rest), children), more && React.createElement("div", {
    "data-scroll-more": true,
    className: "mt-1.5 text-center text-[10px] font-black text-amber-200"
  }, moreText));
}
