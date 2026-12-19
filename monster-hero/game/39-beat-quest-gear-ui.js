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
  sailor_vest: ['vest', 'iron', 'sky'],
  reef_shield: ['kite', 'stone', 'blue'],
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
  kiki_ribbon_n: ['ribbon', 'pink', 'white'],
  kiki_ribbon_u: ['ribbon', 'pink', 'sky'],
  kiki_ribbon_r: ['ribbon', 'pink', 'violet'],
  kiki_ribbon_l: ['ribbon', 'pink', 'gold'],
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
const BQG_ARMOR_ART = Object.freeze({
  'arm-gauntlet': Object.freeze(['images/beat-quest-armor/arm-gauntlet-N.webp', 'images/beat-quest-armor/arm-gauntlet-U.webp', 'images/beat-quest-armor/arm-gauntlet-R.webp', 'images/beat-quest-armor/arm-gauntlet-L.webp', 'images/beat-quest-armor/arm-gauntlet-t05.webp', 'images/beat-quest-armor/arm-gauntlet-t06.webp', 'images/beat-quest-armor/arm-gauntlet-t07.webp', 'images/beat-quest-armor/arm-gauntlet-t08.webp', 'images/beat-quest-armor/arm-gauntlet-t09.webp', 'images/beat-quest-armor/arm-gauntlet-t10.webp', 'images/beat-quest-armor/arm-gauntlet-t11.webp', 'images/beat-quest-armor/arm-gauntlet-t12.webp', 'images/beat-quest-armor/arm-gauntlet-t13.webp', 'images/beat-quest-armor/arm-gauntlet-t14.webp']),
  'arm-bangle': Object.freeze(['images/beat-quest-armor/arm-bangle-N.webp', 'images/beat-quest-armor/arm-bangle-U.webp', 'images/beat-quest-armor/arm-bangle-R.webp', 'images/beat-quest-armor/arm-bangle-L.webp', 'images/beat-quest-armor/arm-bangle-t05.webp', 'images/beat-quest-armor/arm-bangle-t06.webp', 'images/beat-quest-armor/arm-bangle-t07.webp', 'images/beat-quest-armor/arm-bangle-t08.webp', 'images/beat-quest-armor/arm-bangle-t09.webp', 'images/beat-quest-armor/arm-bangle-t10.webp', 'images/beat-quest-armor/arm-bangle-t11.webp', 'images/beat-quest-armor/arm-bangle-t12.webp', 'images/beat-quest-armor/arm-bangle-t13.webp', 'images/beat-quest-armor/arm-bangle-t14.webp']),
  'arm-ring': Object.freeze(['images/beat-quest-armor/arm-ring-N.webp', 'images/beat-quest-armor/arm-ring-U.webp', 'images/beat-quest-armor/arm-ring-R.webp', 'images/beat-quest-armor/arm-ring-L.webp', 'images/beat-quest-armor/arm-ring-t05.webp', 'images/beat-quest-armor/arm-ring-t06.webp', 'images/beat-quest-armor/arm-ring-t07.webp', 'images/beat-quest-armor/arm-ring-t08.webp', 'images/beat-quest-armor/arm-ring-t09.webp', 'images/beat-quest-armor/arm-ring-t10.webp', 'images/beat-quest-armor/arm-ring-t11.webp', 'images/beat-quest-armor/arm-ring-t12.webp', 'images/beat-quest-armor/arm-ring-t13.webp', 'images/beat-quest-armor/arm-ring-t14.webp']),
  'arm-band': Object.freeze(['images/beat-quest-armor/arm-band-N.webp', 'images/beat-quest-armor/arm-band-U.webp', 'images/beat-quest-armor/arm-band-R.webp', 'images/beat-quest-armor/arm-band-L.webp', 'images/beat-quest-armor/arm-band-t05.webp', 'images/beat-quest-armor/arm-band-t06.webp', 'images/beat-quest-armor/arm-band-t07.webp', 'images/beat-quest-armor/arm-band-t08.webp', 'images/beat-quest-armor/arm-band-t09.webp', 'images/beat-quest-armor/arm-band-t10.webp', 'images/beat-quest-armor/arm-band-t11.webp', 'images/beat-quest-armor/arm-band-t12.webp', 'images/beat-quest-armor/arm-band-t13.webp', 'images/beat-quest-armor/arm-band-t14.webp']),
  'arm-tool': Object.freeze(['images/beat-quest-armor/arm-tool-N.webp', 'images/beat-quest-armor/arm-tool-U.webp', 'images/beat-quest-armor/arm-tool-R.webp', 'images/beat-quest-armor/arm-tool-L.webp', 'images/beat-quest-armor/arm-tool-t05.webp', 'images/beat-quest-armor/arm-tool-t06.webp', 'images/beat-quest-armor/arm-tool-t07.webp', 'images/beat-quest-armor/arm-tool-t08.webp', 'images/beat-quest-armor/arm-tool-t09.webp', 'images/beat-quest-armor/arm-tool-t10.webp', 'images/beat-quest-armor/arm-tool-t11.webp', 'images/beat-quest-armor/arm-tool-t12.webp', 'images/beat-quest-armor/arm-tool-t13.webp', 'images/beat-quest-armor/arm-tool-t14.webp']),
  'chest-shield': Object.freeze(['images/beat-quest-armor/chest-shield-N.webp', 'images/beat-quest-armor/chest-shield-U.webp', 'images/beat-quest-armor/chest-shield-R.webp', 'images/beat-quest-armor/chest-shield-L.webp', 'images/beat-quest-armor/chest-shield-t05.webp', 'images/beat-quest-armor/chest-shield-t06.webp', 'images/beat-quest-armor/chest-shield-t07.webp', 'images/beat-quest-armor/chest-shield-t08.webp', 'images/beat-quest-armor/chest-shield-t09.webp', 'images/beat-quest-armor/chest-shield-t10.webp', 'images/beat-quest-armor/chest-shield-t11.webp', 'images/beat-quest-armor/chest-shield-t12.webp', 'images/beat-quest-armor/chest-shield-t13.webp', 'images/beat-quest-armor/chest-shield-t14.webp']),
  'chest-vest': Object.freeze(['images/beat-quest-armor/chest-vest-N.webp', 'images/beat-quest-armor/chest-vest-U.webp', 'images/beat-quest-armor/chest-vest-R.webp', 'images/beat-quest-armor/chest-vest-L.webp', 'images/beat-quest-armor/chest-vest-t05.webp', 'images/beat-quest-armor/chest-vest-t06.webp', 'images/beat-quest-armor/chest-vest-t07.webp', 'images/beat-quest-armor/chest-vest-t08.webp', 'images/beat-quest-armor/chest-vest-t09.webp', 'images/beat-quest-armor/chest-vest-t10.webp', 'images/beat-quest-armor/chest-vest-t11.webp', 'images/beat-quest-armor/chest-vest-t12.webp', 'images/beat-quest-armor/chest-vest-t13.webp', 'images/beat-quest-armor/chest-vest-t14.webp']),
  'chest-mantle': Object.freeze(['images/beat-quest-armor/chest-mantle-N.webp', 'images/beat-quest-armor/chest-mantle-U.webp', 'images/beat-quest-armor/chest-mantle-R.webp', 'images/beat-quest-armor/chest-mantle-L.webp', 'images/beat-quest-armor/chest-mantle-t05.webp', 'images/beat-quest-armor/chest-mantle-t06.webp', 'images/beat-quest-armor/chest-mantle-t07.webp', 'images/beat-quest-armor/chest-mantle-t08.webp', 'images/beat-quest-armor/chest-mantle-t09.webp', 'images/beat-quest-armor/chest-mantle-t10.webp', 'images/beat-quest-armor/chest-mantle-t11.webp', 'images/beat-quest-armor/chest-mantle-t12.webp', 'images/beat-quest-armor/chest-mantle-t13.webp', 'images/beat-quest-armor/chest-mantle-t14.webp']),
  'chest-pendant': Object.freeze(['images/beat-quest-armor/chest-pendant-N.webp', 'images/beat-quest-armor/chest-pendant-U.webp', 'images/beat-quest-armor/chest-pendant-R.webp', 'images/beat-quest-armor/chest-pendant-L.webp', 'images/beat-quest-armor/chest-pendant-t05.webp', 'images/beat-quest-armor/chest-pendant-t06.webp', 'images/beat-quest-armor/chest-pendant-t07.webp', 'images/beat-quest-armor/chest-pendant-t08.webp', 'images/beat-quest-armor/chest-pendant-t09.webp', 'images/beat-quest-armor/chest-pendant-t10.webp', 'images/beat-quest-armor/chest-pendant-t11.webp', 'images/beat-quest-armor/chest-pendant-t12.webp', 'images/beat-quest-armor/chest-pendant-t13.webp', 'images/beat-quest-armor/chest-pendant-t14.webp']),
  'chest-mask': Object.freeze(['images/beat-quest-armor/chest-mask-N.webp', 'images/beat-quest-armor/chest-mask-U.webp', 'images/beat-quest-armor/chest-mask-R.webp', 'images/beat-quest-armor/chest-mask-L.webp', 'images/beat-quest-armor/chest-mask-t05.webp', 'images/beat-quest-armor/chest-mask-t06.webp', 'images/beat-quest-armor/chest-mask-t07.webp', 'images/beat-quest-armor/chest-mask-t08.webp', 'images/beat-quest-armor/chest-mask-t09.webp', 'images/beat-quest-armor/chest-mask-t10.webp', 'images/beat-quest-armor/chest-mask-t11.webp', 'images/beat-quest-armor/chest-mask-t12.webp', 'images/beat-quest-armor/chest-mask-t13.webp', 'images/beat-quest-armor/chest-mask-t14.webp']),
  'charm-pouch': Object.freeze(['images/beat-quest-armor/charm-pouch-N.webp', 'images/beat-quest-armor/charm-pouch-U.webp', 'images/beat-quest-armor/charm-pouch-R.webp', 'images/beat-quest-armor/charm-pouch-L.webp', 'images/beat-quest-armor/charm-pouch-t05.webp', 'images/beat-quest-armor/charm-pouch-t06.webp', 'images/beat-quest-armor/charm-pouch-t07.webp', 'images/beat-quest-armor/charm-pouch-t08.webp', 'images/beat-quest-armor/charm-pouch-t09.webp', 'images/beat-quest-armor/charm-pouch-t10.webp', 'images/beat-quest-armor/charm-pouch-t11.webp', 'images/beat-quest-armor/charm-pouch-t12.webp', 'images/beat-quest-armor/charm-pouch-t13.webp', 'images/beat-quest-armor/charm-pouch-t14.webp']),
  'charm-flower': Object.freeze(['images/beat-quest-armor/charm-flower-N.webp', 'images/beat-quest-armor/charm-flower-U.webp', 'images/beat-quest-armor/charm-flower-R.webp', 'images/beat-quest-armor/charm-flower-L.webp', 'images/beat-quest-armor/charm-flower-t05.webp', 'images/beat-quest-armor/charm-flower-t06.webp', 'images/beat-quest-armor/charm-flower-t07.webp', 'images/beat-quest-armor/charm-flower-t08.webp', 'images/beat-quest-armor/charm-flower-t09.webp', 'images/beat-quest-armor/charm-flower-t10.webp', 'images/beat-quest-armor/charm-flower-t11.webp', 'images/beat-quest-armor/charm-flower-t12.webp', 'images/beat-quest-armor/charm-flower-t13.webp', 'images/beat-quest-armor/charm-flower-t14.webp']),
  'charm-jewel': Object.freeze(['images/beat-quest-armor/charm-jewel-N.webp', 'images/beat-quest-armor/charm-jewel-U.webp', 'images/beat-quest-armor/charm-jewel-R.webp', 'images/beat-quest-armor/charm-jewel-L.webp', 'images/beat-quest-armor/charm-jewel-t05.webp', 'images/beat-quest-armor/charm-jewel-t06.webp', 'images/beat-quest-armor/charm-jewel-t07.webp', 'images/beat-quest-armor/charm-jewel-t08.webp', 'images/beat-quest-armor/charm-jewel-t09.webp', 'images/beat-quest-armor/charm-jewel-t10.webp', 'images/beat-quest-armor/charm-jewel-t11.webp', 'images/beat-quest-armor/charm-jewel-t12.webp', 'images/beat-quest-armor/charm-jewel-t13.webp', 'images/beat-quest-armor/charm-jewel-t14.webp']),
  'charm-horn': Object.freeze(['images/beat-quest-armor/charm-horn-N.webp', 'images/beat-quest-armor/charm-horn-U.webp', 'images/beat-quest-armor/charm-horn-R.webp', 'images/beat-quest-armor/charm-horn-L.webp', 'images/beat-quest-armor/charm-horn-t05.webp', 'images/beat-quest-armor/charm-horn-t06.webp', 'images/beat-quest-armor/charm-horn-t07.webp', 'images/beat-quest-armor/charm-horn-t08.webp', 'images/beat-quest-armor/charm-horn-t09.webp', 'images/beat-quest-armor/charm-horn-t10.webp', 'images/beat-quest-armor/charm-horn-t11.webp', 'images/beat-quest-armor/charm-horn-t12.webp', 'images/beat-quest-armor/charm-horn-t13.webp', 'images/beat-quest-armor/charm-horn-t14.webp']),
  'charm-nut': Object.freeze(['images/beat-quest-armor/charm-nut-N.webp', 'images/beat-quest-armor/charm-nut-U.webp', 'images/beat-quest-armor/charm-nut-R.webp', 'images/beat-quest-armor/charm-nut-L.webp', 'images/beat-quest-armor/charm-nut-t05.webp', 'images/beat-quest-armor/charm-nut-t06.webp', 'images/beat-quest-armor/charm-nut-t07.webp', 'images/beat-quest-armor/charm-nut-t08.webp', 'images/beat-quest-armor/charm-nut-t09.webp', 'images/beat-quest-armor/charm-nut-t10.webp', 'images/beat-quest-armor/charm-nut-t11.webp', 'images/beat-quest-armor/charm-nut-t12.webp', 'images/beat-quest-armor/charm-nut-t13.webp', 'images/beat-quest-armor/charm-nut-t14.webp']),
  'inst-bell': Object.freeze(['images/beat-quest-armor/inst-bell-N.webp', 'images/beat-quest-armor/inst-bell-U.webp', 'images/beat-quest-armor/inst-bell-R.webp', 'images/beat-quest-armor/inst-bell-L.webp', 'images/beat-quest-armor/inst-bell-t05.webp', 'images/beat-quest-armor/inst-bell-t06.webp', 'images/beat-quest-armor/inst-bell-t07.webp', 'images/beat-quest-armor/inst-bell-t08.webp', 'images/beat-quest-armor/inst-bell-t09.webp', 'images/beat-quest-armor/inst-bell-t10.webp', 'images/beat-quest-armor/inst-bell-t11.webp', 'images/beat-quest-armor/inst-bell-t12.webp', 'images/beat-quest-armor/inst-bell-t13.webp', 'images/beat-quest-armor/inst-bell-t14.webp']),
  'inst-staff': Object.freeze(['images/beat-quest-armor/inst-staff-N.webp', 'images/beat-quest-armor/inst-staff-U.webp', 'images/beat-quest-armor/inst-staff-R.webp', 'images/beat-quest-armor/inst-staff-L.webp', 'images/beat-quest-armor/inst-staff-t05.webp', 'images/beat-quest-armor/inst-staff-t06.webp', 'images/beat-quest-armor/inst-staff-t07.webp', 'images/beat-quest-armor/inst-staff-t08.webp', 'images/beat-quest-armor/inst-staff-t09.webp', 'images/beat-quest-armor/inst-staff-t10.webp', 'images/beat-quest-armor/inst-staff-t11.webp', 'images/beat-quest-armor/inst-staff-t12.webp', 'images/beat-quest-armor/inst-staff-t13.webp', 'images/beat-quest-armor/inst-staff-t14.webp']),
  'inst-feather': Object.freeze(['images/beat-quest-armor/inst-feather-N.webp', 'images/beat-quest-armor/inst-feather-U.webp', 'images/beat-quest-armor/inst-feather-R.webp', 'images/beat-quest-armor/inst-feather-L.webp', 'images/beat-quest-armor/inst-feather-t05.webp', 'images/beat-quest-armor/inst-feather-t06.webp', 'images/beat-quest-armor/inst-feather-t07.webp', 'images/beat-quest-armor/inst-feather-t08.webp', 'images/beat-quest-armor/inst-feather-t09.webp', 'images/beat-quest-armor/inst-feather-t10.webp', 'images/beat-quest-armor/inst-feather-t11.webp', 'images/beat-quest-armor/inst-feather-t12.webp', 'images/beat-quest-armor/inst-feather-t13.webp', 'images/beat-quest-armor/inst-feather-t14.webp']),
  'inst-gear': Object.freeze(['images/beat-quest-armor/inst-gear-N.webp', 'images/beat-quest-armor/inst-gear-U.webp', 'images/beat-quest-armor/inst-gear-R.webp', 'images/beat-quest-armor/inst-gear-L.webp', 'images/beat-quest-armor/inst-gear-t05.webp', 'images/beat-quest-armor/inst-gear-t06.webp', 'images/beat-quest-armor/inst-gear-t07.webp', 'images/beat-quest-armor/inst-gear-t08.webp', 'images/beat-quest-armor/inst-gear-t09.webp', 'images/beat-quest-armor/inst-gear-t10.webp', 'images/beat-quest-armor/inst-gear-t11.webp', 'images/beat-quest-armor/inst-gear-t12.webp', 'images/beat-quest-armor/inst-gear-t13.webp', 'images/beat-quest-armor/inst-gear-t14.webp']),
  'inst-drum': Object.freeze(['images/beat-quest-armor/inst-drum-N.webp', 'images/beat-quest-armor/inst-drum-U.webp', 'images/beat-quest-armor/inst-drum-R.webp', 'images/beat-quest-armor/inst-drum-L.webp', 'images/beat-quest-armor/inst-drum-t05.webp', 'images/beat-quest-armor/inst-drum-t06.webp', 'images/beat-quest-armor/inst-drum-t07.webp', 'images/beat-quest-armor/inst-drum-t08.webp', 'images/beat-quest-armor/inst-drum-t09.webp', 'images/beat-quest-armor/inst-drum-t10.webp', 'images/beat-quest-armor/inst-drum-t11.webp', 'images/beat-quest-armor/inst-drum-t12.webp', 'images/beat-quest-armor/inst-drum-t13.webp', 'images/beat-quest-armor/inst-drum-t14.webp'])
});
const BQG_KIKI_RIBBON_ART = Object.freeze(['images/accessory/kiki-ribbon-N.webp', 'images/accessory/kiki-ribbon-U.webp', 'images/accessory/kiki-ribbon-R.webp', 'images/accessory/kiki-ribbon-L.webp', 'images/accessory/kiki-ribbon-t05.webp', 'images/accessory/kiki-ribbon-t06.webp', 'images/accessory/kiki-ribbon-t07.webp', 'images/accessory/kiki-ribbon-t08.webp', 'images/accessory/kiki-ribbon-t09.webp', 'images/accessory/kiki-ribbon-t10.webp']);
const BQG_ITEM_OWN_ART = Object.freeze({
  kiki_ribbon_n: BQG_KIKI_RIBBON_ART,
  kiki_ribbon_u: BQG_KIKI_RIBBON_ART,
  kiki_ribbon_r: BQG_KIKI_RIBBON_ART,
  kiki_ribbon_l: BQG_KIKI_RIBBON_ART
});
const bqgArmorArt = (baseId, rank = 0) => {
  const b = BEAT_QUEST_GEAR_BY_ID[baseId];
  if (!b) return '';
  const r = Number.isInteger(rank) && rank >= 1 ? rank : (typeof beatQuestGearRankOf === 'function' ? beatQuestGearRankOf({
    base: baseId,
    from: 'quest'
  }) : 0) || 1;
  const pick = set => set[Math.min(set.length, r) - 1];
  if (BQG_ITEM_OWN_ART[baseId]) return pick(BQG_ITEM_OWN_ART[baseId]);
  if (typeof BEAT_QUEST_ARMOR_FORM_OF === 'undefined') return '';
  const form = BEAT_QUEST_ARMOR_FORM_OF[baseId],
    slot = typeof BEAT_GEAR_QUEST_SLOT_MOVE !== 'undefined' && BEAT_GEAR_QUEST_SLOT_MOVE[baseId] || b.slot;
  const set = form && BEAT_QUEST_ARMOR_FORMS[slot] && BEAT_QUEST_ARMOR_FORMS[slot].includes(form) ? BQG_ARMOR_ART[`${slot}-${form}`] : null;
  return set ? pick(set) : '';
};
const BeatQuestItemArt = ({
  baseId,
  deferArt = false,
  rank = 0,
  className = ''
}) => {
  const src = bqgArmorArt(baseId, rank);
  const [bad, setBad] = React.useState(false);
  React.useEffect(() => {
    setBad(false);
  }, [src]);
  if (!src || bad) return React.createElement(BeatQuestGearIcon, {
    baseId: baseId,
    className: className
  });
  return React.createElement("img", {
    className: `wart${className ? ` ${className}` : ''}`,
    key: src,
    "data-bq-bag-art": deferArt ? src : undefined,
    src: deferArt ? undefined : src,
    alt: "",
    draggable: false,
    decoding: "async",
    onError: () => setBad(true)
  });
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
  sword: Object.freeze(['images/beat-quest-weapons/sword-N.webp', 'images/beat-quest-weapons/sword-U.webp', 'images/beat-quest-weapons/sword-R.webp', 'images/beat-quest-weapons/sword-L.webp', 'images/beat-quest-weapons/sword-t05.webp', 'images/beat-quest-weapons/sword-t06.webp', 'images/beat-quest-weapons/sword-t07.webp', 'images/beat-quest-weapons/sword-t08.webp', 'images/beat-quest-weapons/sword-t09.webp', 'images/beat-quest-weapons/sword-t10.webp', 'images/beat-quest-weapons/sword-t11.webp', 'images/beat-quest-weapons/sword-t12.webp', 'images/beat-quest-weapons/sword-t13.webp', 'images/beat-quest-weapons/sword-t14.webp']),
  dagger: Object.freeze(['images/beat-quest-weapons/dagger-N.webp', 'images/beat-quest-weapons/dagger-U.webp', 'images/beat-quest-weapons/dagger-R.webp', 'images/beat-quest-weapons/dagger-L.webp', 'images/beat-quest-weapons/dagger-t05.webp', 'images/beat-quest-weapons/dagger-t06.webp', 'images/beat-quest-weapons/dagger-t07.webp', 'images/beat-quest-weapons/dagger-t08.webp', 'images/beat-quest-weapons/dagger-t09.webp', 'images/beat-quest-weapons/dagger-t10.webp', 'images/beat-quest-weapons/dagger-t11.webp', 'images/beat-quest-weapons/dagger-t12.webp', 'images/beat-quest-weapons/dagger-t13.webp', 'images/beat-quest-weapons/dagger-t14.webp']),
  stick: Object.freeze(['images/beat-quest-weapons/stick-N.webp', 'images/beat-quest-weapons/stick-U.webp', 'images/beat-quest-weapons/stick-R.webp', 'images/beat-quest-weapons/stick-L.webp', 'images/beat-quest-weapons/stick-t05.webp', 'images/beat-quest-weapons/stick-t06.webp', 'images/beat-quest-weapons/stick-t07.webp', 'images/beat-quest-weapons/stick-t08.webp', 'images/beat-quest-weapons/stick-t09.webp', 'images/beat-quest-weapons/stick-t10.webp', 'images/beat-quest-weapons/stick-t11.webp', 'images/beat-quest-weapons/stick-t12.webp', 'images/beat-quest-weapons/stick-t13.webp', 'images/beat-quest-weapons/stick-t14.webp']),
  bell: Object.freeze(['images/beat-quest-weapons/bell-N.webp', 'images/beat-quest-weapons/bell-U.webp', 'images/beat-quest-weapons/bell-R.webp', 'images/beat-quest-weapons/bell-L.webp', 'images/beat-quest-weapons/bell-t05.webp', 'images/beat-quest-weapons/bell-t06.webp', 'images/beat-quest-weapons/bell-t07.webp', 'images/beat-quest-weapons/bell-t08.webp', 'images/beat-quest-weapons/bell-t09.webp', 'images/beat-quest-weapons/bell-t10.webp', 'images/beat-quest-weapons/bell-t11.webp', 'images/beat-quest-weapons/bell-t12.webp', 'images/beat-quest-weapons/bell-t13.webp', 'images/beat-quest-weapons/bell-t14.webp']),
  staff: Object.freeze(['images/beat-quest-weapons/staff-N.webp', 'images/beat-quest-weapons/staff-U.webp', 'images/beat-quest-weapons/staff-R.webp', 'images/beat-quest-weapons/staff-L.webp', 'images/beat-quest-weapons/staff-t05.webp', 'images/beat-quest-weapons/staff-t06.webp', 'images/beat-quest-weapons/staff-t07.webp', 'images/beat-quest-weapons/staff-t08.webp', 'images/beat-quest-weapons/staff-t09.webp', 'images/beat-quest-weapons/staff-t10.webp', 'images/beat-quest-weapons/staff-t11.webp', 'images/beat-quest-weapons/staff-t12.webp', 'images/beat-quest-weapons/staff-t13.webp', 'images/beat-quest-weapons/staff-t14.webp']),
  bow: Object.freeze(['images/beat-quest-weapons/bow-N.webp', 'images/beat-quest-weapons/bow-U.webp', 'images/beat-quest-weapons/bow-R.webp', 'images/beat-quest-weapons/bow-L.webp', 'images/beat-quest-weapons/bow-t05.webp', 'images/beat-quest-weapons/bow-t06.webp', 'images/beat-quest-weapons/bow-t07.webp', 'images/beat-quest-weapons/bow-t08.webp', 'images/beat-quest-weapons/bow-t09.webp', 'images/beat-quest-weapons/bow-t10.webp', 'images/beat-quest-weapons/bow-t11.webp', 'images/beat-quest-weapons/bow-t12.webp', 'images/beat-quest-weapons/bow-t13.webp', 'images/beat-quest-weapons/bow-t14.webp']),
  gauntlet: Object.freeze(['images/beat-quest-weapons/gauntlet-N.webp', 'images/beat-quest-weapons/gauntlet-U.webp', 'images/beat-quest-weapons/gauntlet-R.webp', 'images/beat-quest-weapons/gauntlet-L.webp', 'images/beat-quest-weapons/gauntlet-t05.webp', 'images/beat-quest-weapons/gauntlet-t06.webp', 'images/beat-quest-weapons/gauntlet-t07.webp', 'images/beat-quest-weapons/gauntlet-t08.webp', 'images/beat-quest-weapons/gauntlet-t09.webp', 'images/beat-quest-weapons/gauntlet-t10.webp', 'images/beat-quest-weapons/gauntlet-t11.webp', 'images/beat-quest-weapons/gauntlet-t12.webp', 'images/beat-quest-weapons/gauntlet-t13.webp', 'images/beat-quest-weapons/gauntlet-t14.webp']),
  spear: Object.freeze(['images/beat-quest-weapons/spear-N.webp', 'images/beat-quest-weapons/spear-U.webp', 'images/beat-quest-weapons/spear-R.webp', 'images/beat-quest-weapons/spear-L.webp', 'images/beat-quest-weapons/spear-t05.webp', 'images/beat-quest-weapons/spear-t06.webp', 'images/beat-quest-weapons/spear-t07.webp', 'images/beat-quest-weapons/spear-t08.webp', 'images/beat-quest-weapons/spear-t09.webp', 'images/beat-quest-weapons/spear-t10.webp', 'images/beat-quest-weapons/spear-t11.webp', 'images/beat-quest-weapons/spear-t12.webp', 'images/beat-quest-weapons/spear-t13.webp', 'images/beat-quest-weapons/spear-t14.webp']),
  flute: Object.freeze(['images/beat-quest-weapons/flute-N.webp', 'images/beat-quest-weapons/flute-U.webp', 'images/beat-quest-weapons/flute-R.webp', 'images/beat-quest-weapons/flute-L.webp', 'images/beat-quest-weapons/flute-t05.webp', 'images/beat-quest-weapons/flute-t06.webp', 'images/beat-quest-weapons/flute-t07.webp', 'images/beat-quest-weapons/flute-t08.webp', 'images/beat-quest-weapons/flute-t09.webp', 'images/beat-quest-weapons/flute-t10.webp', 'images/beat-quest-weapons/flute-t11.webp', 'images/beat-quest-weapons/flute-t12.webp', 'images/beat-quest-weapons/flute-t13.webp', 'images/beat-quest-weapons/flute-t14.webp']),
  axe: Object.freeze(['images/beat-quest-weapons/axe-N.webp', 'images/beat-quest-weapons/axe-U.webp', 'images/beat-quest-weapons/axe-R.webp', 'images/beat-quest-weapons/axe-L.webp', 'images/beat-quest-weapons/axe-t05.webp', 'images/beat-quest-weapons/axe-t06.webp', 'images/beat-quest-weapons/axe-t07.webp', 'images/beat-quest-weapons/axe-t08.webp', 'images/beat-quest-weapons/axe-t09.webp', 'images/beat-quest-weapons/axe-t10.webp', 'images/beat-quest-weapons/axe-t11.webp', 'images/beat-quest-weapons/axe-t12.webp', 'images/beat-quest-weapons/axe-t13.webp', 'images/beat-quest-weapons/axe-t14.webp']),
  fan: Object.freeze(['images/beat-quest-weapons/fan-N.webp', 'images/beat-quest-weapons/fan-U.webp', 'images/beat-quest-weapons/fan-R.webp', 'images/beat-quest-weapons/fan-L.webp', 'images/beat-quest-weapons/fan-t05.webp', 'images/beat-quest-weapons/fan-t06.webp', 'images/beat-quest-weapons/fan-t07.webp', 'images/beat-quest-weapons/fan-t08.webp', 'images/beat-quest-weapons/fan-t09.webp', 'images/beat-quest-weapons/fan-t10.webp', 'images/beat-quest-weapons/fan-t11.webp', 'images/beat-quest-weapons/fan-t12.webp', 'images/beat-quest-weapons/fan-t13.webp', 'images/beat-quest-weapons/fan-t14.webp']),
  whip: Object.freeze(['images/beat-quest-weapons/whip-N.webp', 'images/beat-quest-weapons/whip-U.webp', 'images/beat-quest-weapons/whip-R.webp', 'images/beat-quest-weapons/whip-L.webp', 'images/beat-quest-weapons/whip-t05.webp', 'images/beat-quest-weapons/whip-t06.webp', 'images/beat-quest-weapons/whip-t07.webp', 'images/beat-quest-weapons/whip-t08.webp', 'images/beat-quest-weapons/whip-t09.webp', 'images/beat-quest-weapons/whip-t10.webp', 'images/beat-quest-weapons/whip-t11.webp', 'images/beat-quest-weapons/whip-t12.webp', 'images/beat-quest-weapons/whip-t13.webp', 'images/beat-quest-weapons/whip-t14.webp']),
  baton: Object.freeze(['images/beat-quest-weapons/baton-N.webp', 'images/beat-quest-weapons/baton-U.webp', 'images/beat-quest-weapons/baton-R.webp', 'images/beat-quest-weapons/baton-L.webp', 'images/beat-quest-weapons/baton-t05.webp', 'images/beat-quest-weapons/baton-t06.webp', 'images/beat-quest-weapons/baton-t07.webp', 'images/beat-quest-weapons/baton-t08.webp', 'images/beat-quest-weapons/baton-t09.webp', 'images/beat-quest-weapons/baton-t10.webp', 'images/beat-quest-weapons/baton-t11.webp', 'images/beat-quest-weapons/baton-t12.webp', 'images/beat-quest-weapons/baton-t13.webp', 'images/beat-quest-weapons/baton-t14.webp']),
  claw: Object.freeze(['images/beat-quest-weapons/claw-N.webp', 'images/beat-quest-weapons/claw-U.webp', 'images/beat-quest-weapons/claw-R.webp', 'images/beat-quest-weapons/claw-L.webp', 'images/beat-quest-weapons/claw-t05.webp', 'images/beat-quest-weapons/claw-t06.webp', 'images/beat-quest-weapons/claw-t07.webp', 'images/beat-quest-weapons/claw-t08.webp', 'images/beat-quest-weapons/claw-t09.webp', 'images/beat-quest-weapons/claw-t10.webp', 'images/beat-quest-weapons/claw-t11.webp', 'images/beat-quest-weapons/claw-t12.webp', 'images/beat-quest-weapons/claw-t13.webp', 'images/beat-quest-weapons/claw-t14.webp']),
  hammer: Object.freeze(['images/beat-quest-weapons/hammer-N.webp', 'images/beat-quest-weapons/hammer-U.webp', 'images/beat-quest-weapons/hammer-R.webp', 'images/beat-quest-weapons/hammer-L.webp', 'images/beat-quest-weapons/hammer-t05.webp', 'images/beat-quest-weapons/hammer-t06.webp', 'images/beat-quest-weapons/hammer-t07.webp', 'images/beat-quest-weapons/hammer-t08.webp', 'images/beat-quest-weapons/hammer-t09.webp', 'images/beat-quest-weapons/hammer-t10.webp', 'images/beat-quest-weapons/hammer-t11.webp', 'images/beat-quest-weapons/hammer-t12.webp', 'images/beat-quest-weapons/hammer-t13.webp', 'images/beat-quest-weapons/hammer-t14.webp']),
  katana: Object.freeze(['images/beat-quest-weapons/katana-N.webp', 'images/beat-quest-weapons/katana-U.webp', 'images/beat-quest-weapons/katana-R.webp', 'images/beat-quest-weapons/katana-L.webp', 'images/beat-quest-weapons/katana-t05.webp', 'images/beat-quest-weapons/katana-t06.webp', 'images/beat-quest-weapons/katana-t07.webp', 'images/beat-quest-weapons/katana-t08.webp', 'images/beat-quest-weapons/katana-t09.webp', 'images/beat-quest-weapons/katana-t10.webp', 'images/beat-quest-weapons/katana-t11.webp', 'images/beat-quest-weapons/katana-t12.webp', 'images/beat-quest-weapons/katana-t13.webp', 'images/beat-quest-weapons/katana-t14.webp']),
  chakram: Object.freeze(['images/beat-quest-weapons/chakram-N.webp', 'images/beat-quest-weapons/chakram-U.webp', 'images/beat-quest-weapons/chakram-R.webp', 'images/beat-quest-weapons/chakram-L.webp', 'images/beat-quest-weapons/chakram-t05.webp', 'images/beat-quest-weapons/chakram-t06.webp', 'images/beat-quest-weapons/chakram-t07.webp', 'images/beat-quest-weapons/chakram-t08.webp', 'images/beat-quest-weapons/chakram-t09.webp', 'images/beat-quest-weapons/chakram-t10.webp', 'images/beat-quest-weapons/chakram-t11.webp', 'images/beat-quest-weapons/chakram-t12.webp', 'images/beat-quest-weapons/chakram-t13.webp', 'images/beat-quest-weapons/chakram-t14.webp']),
  greatsword: Object.freeze(['images/beat-quest-weapons/greatsword-N.webp', 'images/beat-quest-weapons/greatsword-U.webp', 'images/beat-quest-weapons/greatsword-R.webp', 'images/beat-quest-weapons/greatsword-L.webp', 'images/beat-quest-weapons/greatsword-t05.webp', 'images/beat-quest-weapons/greatsword-t06.webp', 'images/beat-quest-weapons/greatsword-t07.webp', 'images/beat-quest-weapons/greatsword-t08.webp', 'images/beat-quest-weapons/greatsword-t09.webp', 'images/beat-quest-weapons/greatsword-t10.webp', 'images/beat-quest-weapons/greatsword-t11.webp', 'images/beat-quest-weapons/greatsword-t12.webp', 'images/beat-quest-weapons/greatsword-t13.webp', 'images/beat-quest-weapons/greatsword-t14.webp']),
  tome: Object.freeze(['images/beat-quest-weapons/tome-N.webp', 'images/beat-quest-weapons/tome-U.webp', 'images/beat-quest-weapons/tome-R.webp', 'images/beat-quest-weapons/tome-L.webp', 'images/beat-quest-weapons/tome-t05.webp', 'images/beat-quest-weapons/tome-t06.webp', 'images/beat-quest-weapons/tome-t07.webp', 'images/beat-quest-weapons/tome-t08.webp', 'images/beat-quest-weapons/tome-t09.webp', 'images/beat-quest-weapons/tome-t10.webp', 'images/beat-quest-weapons/tome-t11.webp', 'images/beat-quest-weapons/tome-t12.webp', 'images/beat-quest-weapons/tome-t13.webp', 'images/beat-quest-weapons/tome-t14.webp']),
  scythe: Object.freeze(['images/beat-quest-weapons/scythe-N.webp', 'images/beat-quest-weapons/scythe-U.webp', 'images/beat-quest-weapons/scythe-R.webp', 'images/beat-quest-weapons/scythe-L.webp', 'images/beat-quest-weapons/scythe-t05.webp', 'images/beat-quest-weapons/scythe-t06.webp', 'images/beat-quest-weapons/scythe-t07.webp', 'images/beat-quest-weapons/scythe-t08.webp', 'images/beat-quest-weapons/scythe-t09.webp', 'images/beat-quest-weapons/scythe-t10.webp', 'images/beat-quest-weapons/scythe-t11.webp', 'images/beat-quest-weapons/scythe-t12.webp', 'images/beat-quest-weapons/scythe-t13.webp', 'images/beat-quest-weapons/scythe-t14.webp'])
});
const bqgWeaponArt = w => {
  const a = w && BQG_WEAPON_ART[w.form];
  return a && a.length ? a[Math.min(beatQuestWeaponTierOf(w), a.length) - 1] : '';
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
const bqgNameFit = name => ({
  fontSize: `clamp(10px, calc((100cqi - 2px) / ${Math.max(1, String(name || '').length)}), 11px)`,
  textOverflow: 'clip'
});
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
  className: `mhqg-tile wpn r${w.rarity}${dim ? ' dim' : ''}`,
  "aria-pressed": on,
  "aria-label": `${beatQuestWeaponTierName(w)}(${beatQuestWeaponSubName(w)})`,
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
}, "★", w.star) : null, React.createElement("i", {
  className: "tr num"
}, beatQuestWeaponTierRoman(w)), w.lock ? BQG_LOCK : null);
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
.mhqg-equip-mode{display:flex;gap:6px;padding:4px var(--g);flex:none}
.mhqg-equip-mode>.mhg-chip{flex:1;min-width:0}
.mhqg-equip-mode>[aria-pressed=true]{outline:1px solid #e7bb77;color:#fff3d0}
.mhqg-compare{background:#dec093;color:#362719;padding:8px;gap:8px;min-width:0}
.mhqg-compare p{margin:0;color:inherit}
.mhqg-story-choices{display:grid;grid-template-columns:repeat(auto-fit,minmax(106px,1fr));gap:4px;max-height:112px;overflow:auto;align-content:start}
.mhqg-story-choices button{min-height:44px;background:#f4deb4;color:#3b2b1d;border:1px solid #aa885a;border-radius:3px;padding:4px;overflow-wrap:anywhere}
.mhqg-story-choices [aria-pressed=true]{background:#675234;color:#fff3d0}
.mhqg-story-diff,.mhqg-story-diff-nums{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;font-size:12px}
.mhqg-story-diff>div{display:grid;gap:3px;overflow-wrap:anywhere;padding:4px;background:#f4deb4}
.mhqg-story-diff-nums b{white-space:nowrap}
[data-quest-equip-mode=adventure] .mhqg-hero.short{flex:0 0 84px;min-height:0}
[data-quest-equip-mode=adventure] .mhqg-slots figure:has([data-beat-quest-gear-slot=armor]) figcaption{color:#ffe0a0}
[data-beat-quest-gear="loadout"]>[data-beat-quest-gear-hero]:not(.short){flex:0 0 clamp(108px,18dvh,154px);min-height:0}
@media(max-width:340px){[data-beat-quest-gear="loadout"]>[data-beat-quest-gear-hero]:not(.short){flex-basis:100px}[data-beat-quest-gear="loadout"]>[data-beat-quest-gear-hero]:not(.short) .mon{height:62%}}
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
.mhqg-slots figure{margin:0;min-width:0;container-type:inline-size}
.mhqg-slots figcaption{font-size:10px;color:#9aa6c8;text-align:center;line-height:14px;height:14px;white-space:nowrap}
.mhqg-slots p{margin:2px 0 0;font-size:11px;text-align:center;height:16px;line-height:16px;white-space:nowrap;overflow:hidden;color:var(--rc)}
/* アクセサリー名は読める字の大きさのまま、枠に合わせて折り返す。武器・防具・サブ武器には掛けない。 */
[data-quest-equip-mode=adventure] .mhqg-slots figure:has(>[data-beat-quest-gear-slot^=acc])>p{height:auto;min-height:16px;line-height:14px;white-space:normal;overflow-wrap:anywhere;word-break:auto-phrase;text-wrap:balance}
.mhqg-slots figure.set .mhqg-tile{box-shadow:0 0 0 2px #facc15}
.mhqg-slots .pv,.mhqg-subs .pv{display:block;font-size:10px;font-weight:900;line-height:14px;height:14px;text-align:center;color:#fde047;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhqg-slots.five{gap:6px 8px}
.mhqg-subs{grid-column:2/5;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;padding-left:8px;border-left:2px solid #343e66}
.mhqg-subs figure{margin:0;min-width:0;container-type:inline-size}
.mhqg-subs figcaption{font-size:10px;color:#9aa6c8;text-align:center;line-height:14px;height:14px;white-space:nowrap}
.mhqg-subs .mhqg-tile{width:74%;margin:0 auto}
.mhqg-subs figure.shut .mhqg-tile{opacity:.45}
.mhqg-subs figure.shut p{color:#9aa6c8}
.mhqg-subs .mhqg-tile.shut{display:block}
.mhqg-subs .mhqg-tile.shut::after{content:none}
.mhqg-subs .mhqg-tile.shut .lk{left:50%;top:50%;bottom:auto;width:18px;height:18px;margin:-9px 0 0 -9px}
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
.mhqg .wpn.rN{--rc:#9ca3af}.mhqg .wpn.rU{--rc:#60a5fa}.mhqg .wpn.rR{--rc:#c084fc}.mhqg .wpn.rL{--rc:#facc15}
.mhqg-tile.wpn.rU{box-shadow:0 3px 0 #05070f,0 0 6px rgba(96,165,250,.45)}
.mhqg-tile.wpn.rR{box-shadow:0 3px 0 #05070f,0 0 9px rgba(192,132,252,.6)}
.mhqg-tile.wpn.rL{background:#2a2108;box-shadow:0 3px 0 #05070f,0 0 12px rgba(250,204,21,.7)}
.mhqg-tile.wpn.rL::before{background:repeating-conic-gradient(from 0deg at 50% 55%,rgba(250,204,21,.22) 0 12deg,transparent 12deg 30deg)}
.mhqg-tile.rL::before{content:'';position:absolute;inset:0;border-radius:10px;background:repeating-conic-gradient(from 0deg at 50% 55%,rgba(251,146,60,.2) 0 12deg,transparent 12deg 30deg)}
.mhqg-tile > svg:not(.lk){position:absolute;left:11%;top:9%;width:78%;height:78%}
.mhqg-tile > img.wart{position:absolute;left:8%;top:6%;width:84%;height:84%;object-fit:contain;pointer-events:none}
.mhqg-tile[aria-pressed="true"]{outline:3px solid #fde047;outline-offset:1px}
.mhqg-tile.dim{opacity:.4}
.mhqg-tile .own{position:absolute;left:2px;bottom:2px;width:20px;height:20px;border-radius:999px;border:1px solid #fff;background:#1b2340;object-fit:cover}
.mhqg-tile .own.sp{width:24px;height:24px;border-radius:8px;border-color:#e8bc62}
.mhqg-tile .cmp.hi{bottom:18px}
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
.mhqg-now b small{margin-left:6px;font-size:11px;font-weight:700;color:#9aa6c8}
.mhqg-now span{display:block;font-size:11px;line-height:16px;min-height:16px}
.mhqg-now .cost{color:#fca5a5}
.mhqg-now .lean{color:#9aa6c8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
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
.mhqg-d .tbl .real{display:block;font-size:11px;line-height:1.1;margin-bottom:2px;opacity:.85}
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
.mhqg-tile .tr{position:absolute;right:2px;bottom:2px;font-style:normal;font-size:11px;font-weight:900;line-height:14px;padding:0 4px;border-radius:6px;background:rgba(5,7,15,.85);color:var(--rc)}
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
.mhqg-stage > img.wart{position:absolute;left:0;right:0;margin:0 auto;top:22%;height:66%;width:auto;max-width:80%;object-fit:contain;pointer-events:none}
.mhqg-stage > img.wart.pop{animation:mhqgPop .45s ease-out}
.mhqg-stage .sub{position:absolute;left:0;right:0;top:26px;margin:0;text-align:center;font-size:11px;color:#9aa6c8;white-space:nowrap}
.mhqg-stage .lean{position:absolute;left:0;right:0;top:42px;margin:0;text-align:center;font-size:11px;color:#c7d2fe;white-space:nowrap}
.mhqg-stage.wpn{border:2px solid var(--rc)}
.mhqg-stage.wpn.rU{box-shadow:inset 0 0 18px rgba(96,165,250,.35)}.mhqg-stage.wpn.rR{box-shadow:inset 0 0 22px rgba(192,132,252,.45)}.mhqg-stage.wpn.rL{box-shadow:inset 0 0 26px rgba(250,204,21,.5)}
.mhqg-stage > .go{position:absolute;left:8px;bottom:8px}
.mhqg-stage .cap{position:absolute;left:0;right:0;top:6px;margin:0;text-align:center;font-size:13px;white-space:nowrap}
.mhqg-stage .cap b{color:var(--rc);font-weight:900;margin-right:6px}.mhqg-stage .cap span{color:#9aa6c8;font-size:11px}
.mhqg-stage .res{position:absolute;right:10px;bottom:10px;font-style:normal;font-size:20px;font-weight:900;padding:2px 12px;border-radius:8px;border:2px solid;transform:rotate(-6deg);background:rgba(5,7,15,.85)}
.mhqg-stage .res.ok{color:#fde047;border-color:#fde047}.mhqg-stage .res.fail{color:#9aa6c8;border-color:#55618a}
@keyframes mhqgPop{0%{transform:scale(1)}40%{transform:scale(1.14)}100%{transform:scale(1)}}
@media (prefers-reduced-motion:reduce){.mhqg-stage > svg.pop,.mhqg-stage > img.wart.pop{animation:none}}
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
@media (max-width:340px){.mhqg-tabs button{line-height:14px}.mhqg-tabs small{display:block;margin:0;line-height:12px}.mhqg-tabs button{padding-top:13px}.mhqg-tabs i{top:1px;right:1px;min-width:15px;height:15px;line-height:15px;font-size:10px}} /* 320幅: 数が2桁(お守り12)でも枠からはみ出さない(図鑑のタブと同じ2段) */
@media (max-width:340px){.mhqg-grid.g5{grid-template-columns:repeat(4,minmax(0,1fr))}}
.mhqg-hero .awk{position:absolute;left:8px;top:8px;height:32px;display:flex;align-items:center;gap:5px;padding:0 10px;margin:0;border-radius:8px;background:rgba(5,7,15,.8);border:1px solid #343e66;font-size:11px;white-space:nowrap}
.mhqg-hero .awk i{width:9px;height:9px;transform:rotate(45deg);border:1px solid #9aa6c8;background:none}
.mhqg-hero .awk i.on{background:#fde047;border-color:#fde047}
.mhqg-hero .go{position:absolute;right:8px;bottom:8px}
.mhqg-hero .look{position:absolute;left:8px;bottom:8px;display:flex;gap:8px}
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
.mhqg-equip-mode{grid-area:2/1;padding-block:0}
.mhqg[data-beat-quest-gear=loadout]:has(>.mhqg-equip-mode)>.mhqg-hero{grid-row:3}
.mhqg[data-quest-equip-mode=adventure]>.mhqg-hero .mon{height:68%;bottom:8%}
.mhqg[data-quest-equip-mode=adventure]:has(>.mhqg-compare){grid-template-columns:46% minmax(0,1fr);grid-template-rows:auto auto auto auto auto;align-content:start}
.mhqg[data-quest-equip-mode=adventure]:has(>.mhqg-compare)>.mhqg-hero{grid-area:3/1;min-height:72px}
.mhqg[data-quest-equip-mode=adventure]:has(>.mhqg-compare)>.mhqg-stats{grid-area:4/1}
.mhqg[data-quest-equip-mode=adventure]:has(>.mhqg-compare)>.mhqg-slots{grid-area:5/1}
.mhqg[data-quest-equip-mode=adventure]>.mhqg-compare{grid-area:2/2/6/3;align-self:start;margin-right:var(--g)}
[data-beat-quest-gear="loadout"]>[data-beat-quest-gear-hero]:not(.short) .mon{height:49%;bottom:12%}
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
/* 横の鍛冶台は左に品を置き、右の説明をひと続きの縦の紙面にする。 */
.mhqg :is(.mhqg-forge.two-pane){grid-template-rows:minmax(0,1fr);align-content:stretch;overflow:hidden}
.mhqg .mhqg-forge.two-pane .mhqg-stage{grid-area:1/1;min-height:0}
.mhqg .mhqg-forge.two-pane>.mhqg-forge-info{grid-area:1/2;align-self:stretch;display:flex;flex-direction:column;min-width:0;min-height:0;gap:8px;overflow-y:auto;overscroll-behavior:contain}
.mhqg .mhqg-forge-info>*{flex-shrink:0}
.mhqg .mhqg-forge.two-pane:has(>[data-beat-quest-armor-broken]){grid-template-rows:auto minmax(0,1fr)}
.mhqg .mhqg-forge.two-pane>[data-beat-quest-armor-broken]{grid-area:1/1/2/3}
.mhqg .two-pane:has(>[data-beat-quest-armor-broken]) :is(.mhqg-stage,.mhqg-forge-info){grid-row:2}

.mhqg[data-beat-quest-gear="loadout"][data-quest-equip-mode]>.mhqg-equip-mode{grid-area:2/1/3/2;z-index:2;align-self:start;position:relative;background:#32291e}
.mhqg[data-beat-quest-gear="loadout"][data-quest-equip-mode]>.mhqg-hero{grid-row:3/4}
.mhqg[data-beat-quest-gear="loadout"][data-quest-equip-mode]>.mhqg-hero .mon,.mhqg[data-beat-quest-gear="loadout"][data-quest-equip-mode]>.mhqg-hero .bg{pointer-events:none}
.mhqg[data-quest-equip-mode=adventure]>.mhqg-compare{z-index:3;position:relative;margin-block:2px}
.mhqg[data-quest-equip-mode=adventure]>.mhqg-compare .mhg-plate{position:relative;z-index:1}
.mhqg[data-quest-equip-mode=adventure]:has(>.mhqg-compare) .mhqg-subs{display:none}
.mhqg[data-beat-quest-gear=loadout][data-quest-equip-mode=adventure]:has(>.mhqg-compare){grid-template-rows:auto auto minmax(0,1fr) auto auto;align-content:stretch;overflow:hidden}
.mhqg[data-quest-equip-mode=adventure]:has(>.mhqg-compare)>.mhqg-hero.short{min-height:0}
.mhqg[data-quest-equip-mode=adventure]>.mhqg-compare{display:flex;flex-direction:column;align-self:stretch;min-height:0;overflow:hidden;margin:2px var(--g) calc(4px + var(--mh-sa-bottom,0px)) 0;gap:4px;padding:5px}
.mhqg[data-quest-equip-mode=adventure]>.mhqg-compare>.tools,.mhqg-compare>.mhqg-compare-actions{flex:none}
.mhqg[data-quest-equip-mode=adventure]>.mhqg-compare>.mhqg-compare-scroll{min-height:0;flex:1;overflow:auto;overscroll-behavior:contain}
.mhqg[data-quest-equip-mode=adventure]>.mhqg-compare .mhqg-story-choices{max-height:none;overflow:visible}
.mhqg[data-quest-equip-mode=adventure]>.mhqg-compare .mhqg-compare-table :is(th,td){padding-block:3px}
`;
const BEAT_QUEST_WORKSHOP_CSS = `
/* 冒険の装備台。戦いと同じ木、味方の布、説明の紙を使う。装備の絵と位の色は元のまま。 */
:where(.mhqg,[data-beat-quest-gear-detail],[data-beat-quest-gear-filter]){
 --gw-header:url("images/ui/beat-quest-battle/battle-header.png");--gw-desk:url("images/ui/beat-quest-battle/battle-command-desk.png");
 --gw-cloth:url("images/ui/beat-quest-battle/battle-party-cloth.png");--gw-paper:url("images/ui/beat-quest-battle/battle-foe-note.png");
 --gw-button:url("images/ui/beat-quest-battle/battle-btn.png");--gw-selected:url("images/ui/beat-quest-battle/battle-btn-selected.png");
 --gw-disabled:url("images/ui/beat-quest-battle/battle-btn-disabled.png");--gw-act:url("images/ui/beat-quest-battle/battle-btn-act.png");
 --gw-cream:#ffefd7;--gw-muted:#ebd6b8;--gw-ink:#302215;--gw-rule:#826441
}
.mhqg{background:#30291e var(--gw-desk) center/cover;color:var(--gw-cream);isolation:isolate}
.mhqg .mhqg-hd{background:#26342a var(--gw-header) center/cover}
.mhqg .mh-screen-head{margin:0;border:0;min-height:46px}.mhqg .mh-screen-head h2{color:#fff4d6;font-style:normal;letter-spacing:.035em}
.mhqg .mh-screen-head>button[aria-label]{background:none;border:0;color:var(--gw-cream);min-height:44px;padding-inline:5px;box-shadow:none}
.mhqg :is(.mhqg-tabs,.mhqg-who){gap:2px;background:#28251d}
.mhqg :is(.mhqg-tabs,.mhqg-who)>button,.mhqg .mhg-chip,.mhqg .mhqg-chips button,:is([data-beat-quest-gear-filter],[data-beat-quest-gear-detail]) :is(.mhg-chip,.mh-msheet-btn){
 min-height:44px;box-shadow:none;background:transparent;border:1px solid transparent;border-image:var(--gw-button) 24 fill / 11px stretch;border-radius:0;color:var(--gw-cream)
}
.mhqg :is(.mhqg-tabs,.mhqg-who)>button[aria-pressed="true"],.mhqg .mhg-chip.on,.mhqg .mhqg-chips button[aria-pressed="true"],[data-beat-quest-gear-filter] .mhg-chip[aria-pressed="true"]{border-image-source:var(--gw-selected);color:#fff3cb}
.mhqg .mhqg-tabs small,.mhqg .mhqg-who small{color:var(--gw-muted)}
.mhqg .mhqg-who img{background:transparent;border-radius:0}.mhqg .mhqg-who button{gap:3px}
.mhqg .mhqg-hero{border:0;border-radius:0;margin-inline:0}
.mhqg[data-quest-equip-mode=adventure]:has(>.mhqg-compare){overflow-y:auto}
.mhqg[data-quest-equip-mode=adventure]>.mhqg-compare{flex:0 0 auto;min-height:0;background:#dfc499;color:#302214;margin:6px var(--g) 10px;overflow:visible}
.mhqg[data-quest-equip-mode=adventure]>.mhqg-compare .tools{color:#302214;background:none}
.mhqg[data-quest-equip-mode=adventure]>.mhqg-compare .tools .mhg-chip{color:#fff0ce;background:#44392b}
.mhqg[data-quest-equip-mode=adventure]>.mhqg-compare .mhqg-story-diff small{font-size:11px}
.mhqg[data-quest-equip-mode=adventure]>.mhqg-compare .mhqg-story-choices{max-height:165px}
.mhqg-compare .mhqg-compare-guide{font-size:13px;line-height:1.35;padding:0 4px}
.mhqg-compare-scroll{display:flex;flex-direction:column;gap:5px}
.mhqg-compare-scroll>*{flex:none}
.mhqg .mhqg-story-choices{grid-template-columns:repeat(auto-fill,minmax(min(143px,100%),1fr));gap:4px}
.mhqg .mhqg-story-choices>button{display:grid;grid-template-columns:42px minmax(0,1fr);gap:5px;align-items:center;min-height:54px;text-align:start;color:#fff4de;background:#332c26;border:1px solid #8e7657}
.mhqg-story-choices .art{width:42px;height:42px;display:grid;place-items:center;border:1px solid var(--rc);background:#29241e;border-radius:2px}
.mhqg-story-choices .art :is(img,svg){width:100%;height:100%;object-fit:contain}
.mhqg-story-choices .label{display:grid;gap:2px;line-height:1.18;min-width:0;overflow-wrap:anywhere}
.mhqg-story-choices .label b,.mhqg-story-choices .label i{color:var(--rc);font-style:normal}
.mhqg-story-choices .label b{font-size:13px}.mhqg-story-choices .label small{font-size:11px}
.mhqg-compare-table{width:100%;table-layout:fixed;border-collapse:collapse;color:#35281a;font-size:13px;line-height:1.3;background:#f2deb9}
.mhqg-compare-table col:first-child{width:22%}.mhqg-compare-table col:last-child{width:16%}
.mhqg-compare-table :is(th,td){padding:4px 3px;text-align:center;overflow-wrap:anywhere;border-bottom:1px solid #c7a777;font-variant-numeric:tabular-nums}
.mhqg-compare-table thead th{background:#6b5137;color:#fff2d2}
.mhqg-compare-table thead th strong,.mhqg-compare-table thead th small{display:block;font-size:inherit}
.mhqg-compare-table tbody th{text-align:left;padding-left:6px}
.mhqg-compare-table .gain{color:#255b3b;font-weight:900}.mhqg-compare-table .loss{color:#8c3020;font-weight:900}
.mhqg-compare-effect{padding:2px 3px}
.mhqg-compare-actions{display:flex;align-items:stretch;justify-content:space-between;gap:4px}
.mhqg-compare-actions>button{min-width:0;white-space:normal;flex:1;font-size:12px}
.mhqg-whero{display:grid;grid-template-columns:72px minmax(0,1fr);gap:8px;align-items:center;padding:6px 8px;background:#f2deb9;border-top:1px solid #c7a777;border-bottom:1px solid #c7a777}
.mhqg-whero .art{width:72px;height:72px;display:grid;place-items:center;background:#29241e;border:1px solid var(--rc,#8e7657);border-radius:2px}
.mhqg-whero .art :is(img,svg){width:100%;height:100%;object-fit:contain}
.mhqg-whero .nm{display:grid;gap:2px;min-width:0;overflow-wrap:anywhere;line-height:1.3}
.mhqg-whero .nm b{font:900 18px/1.25 "Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif;color:#35281a}
.mhqg-whero .nm small{font-size:12px;color:#4a3a28}
.mhqg-whero .nm .r{font-weight:900;color:#403c35}.mhqg-whero.rU .nm .r{color:#183f70}.mhqg-whero.rR .nm .r{color:#542e70}.mhqg-whero.rL .nm .r{color:#653b08}
.mhqg-whero .nm .r em{font-style:normal;margin-left:8px}
.mhqg-wwin .mhqg-story-choices>button[aria-pressed=true]{outline:2px solid #e7bb77;outline-offset:-2px;background:#4d3f2d}
.mhqg-wtechs{display:grid;gap:0;padding:2px 3px;color:#35281a;font-size:12px;line-height:1.4;border-top:1px solid #977b53}
.mhqg-wtechs>b{font-size:13px;padding-top:3px}
.mhqg-wtechs article{padding:4px 0}
.mhqg-wtechs article+article{border-top:1px solid #c7a777}
.mhqg-wtechs h5{margin:0;font-size:13px;font-weight:900}
.mhqg-wtechs p{margin:1px 0}
.mhqg-wtechs ul{margin:2px 0;padding:0 0 0 15px;list-style:disc}
.mhqg-wtechs ul:empty{display:none}
.mhqg[data-quest-equip-mode=adventure]:has(>.mhqg-compare) .mhqg-slots .mhqg-tile{width:min(100%,62px);margin-inline:auto}
.mhqg[data-quest-equip-mode=adventure]:has(>.mhqg-compare)>.mhqg-hero.short{flex-basis:64px}
@media (max-width:340px){.mhqg-equip-hint{display:none}}

.mhqg .mhqg-hero .bg{filter:brightness(.84)}.mhqg .mhqg-hero.a2::after{content:none}.mhqg .mhqg-hero.a2 .mon>*,.mhqg .mhqg-hero.a1 .mon>*{filter:drop-shadow(0 1px 2px #241c14)}
.mhqg .mhqg-hero :is(.awk,.type){margin:0;border-color:#c6a16f;border-radius:2px;background:#292419e6}
.mhqg .mhqg-stats{grid-template-columns:repeat(4,minmax(0,1fr));gap:0;background:#d7b582 var(--gw-cloth) center/cover;color:var(--gw-ink);padding-block:5px}
.mhqg .mhqg-stats div{border:0;border-inline-end:1px solid #8a6c42;border-radius:0;background:none}.mhqg .mhqg-stats div:last-child{border:0}
.mhqg .mhqg-stats span{color:#4c3823}.mhqg .mhqg-stats b{font-size:18px;line-height:22px}.mhqg .mhqg-stats em:empty{display:none}
.mhqg .mhqg-stats .up,.mhqg .mhqg-rows .up,.mhqg-d .tbl .up{color:#285537}.mhqg .mhqg-stats .down,.mhqg .mhqg-rows .down,.mhqg-d .tbl .down{color:#8c311c}
.mhqg :is(.mhqg-forge,.mhqg-quick,.mhqg-active,.mhqg-list,.mhqg-pick){background:transparent}
.mhqg :is(.mhqg-quick,.mhqg-active,.mhqg-pick){background-color:#26231c}.mhqg .mhqg-active{overflow-x:auto}
.mhqg :is(.mhqg-slots,.mhqg-subs) figcaption,.mhqg :is(.mhqg-cx p,.mhqg-hint span,.mhqg-note,.mhqg-none,.mhqg-set,.mhqg-quick .note,.mhqg-active .cnt,.mhqg-step small,.mhqg-recv small,.mhqg-line small,.mhqg-pair small){color:var(--gw-muted)}
.mhqg :is(.mhqg-tile,.mhqg-tile.wpn),[data-beat-quest-gear-detail] .mhqg-tile{box-shadow:none;border:0;border-bottom:2px solid var(--rc);border-radius:0;background:rgba(24,19,15,.48)}
.mhqg .mhqg-tile.rL::before,[data-beat-quest-gear-detail] .mhqg-tile.rL::before{content:none}
.mhqg .mhqg-tile.empty,.mhqg .mhqg-tile.unk{border:0;border-bottom:1px dashed #ab9377;background:#241e1880}
.mhqg .mhqg-tile.empty::after,.mhqg .mhqg-tile.unk::after{color:#ddc4a0}
.mhqg .mhqg-tile:focus-visible,.mhqg button:focus-visible,.mhqg .mhqg-tile[aria-pressed="true"]{outline:2px solid #ffe7a4;outline-offset:-2px}
.mhqg .mhqg-slots figure.set .mhqg-tile{box-shadow:inset 0 0 0 2px #e8bc62}
.mhqg .mhqg-ft,.mhqg .mhqg-hint{border-top:1px solid var(--gw-rule);background:#283229 var(--gw-header) center/cover}
.mhqg .mhg-plate,[data-beat-quest-gear-detail] .mhg-plate{box-shadow:none;border:1px solid transparent;border-image:var(--gw-act) 32 fill / 15px stretch;border-radius:0;background:transparent;color:#fff0d7;min-height:44px}
.mhqg .mhg-plate.danger{border-image-source:var(--gw-button)}.mhqg .mhg-plate:disabled,.mhqg button.mhg-chip:disabled{border-image-source:var(--gw-disabled);color:#d2c8b8}
.mhqg .mhg-seg{background:transparent;border:0;box-shadow:none;min-width:0}.mhqg .mhg-seg>button{min-height:44px;border:0;border-bottom:1px solid var(--gw-rule);border-radius:0;background:transparent;color:var(--gw-muted);box-shadow:none}
.mhqg .mhg-seg>button[aria-pressed="true"]{color:#fff0c4;border-bottom:2px solid #e9c884;background:rgba(20,14,11,.4);box-shadow:none}
.mhqg .mhqg-now,.mhqg .mhqg-list.inner,.mhqg .mhqg-mats>div,.mhqg .mhqg-chips span{border-color:var(--gw-rule);border-radius:2px;background:#302a21}
.mhqg .mhqg-stage,.mhqg .mhqg-stage.wpn{overflow:hidden;border:0;border-bottom:2px solid var(--rc);border-radius:0;background:#3a3227 var(--gw-desk) center/cover;box-shadow:none}
.mhqg .mhqg-stage::before{background:#19150d66}
.mhqg .mhqg-stage :is(.cap,.sub,.lean){z-index:1;background:#28271edb;line-height:16px;white-space:normal;overflow-wrap:anywhere;padding-inline:4px}
.mhqg .mhqg-stage .cap{top:0;padding-top:4px}.mhqg .mhqg-stage .sub{top:20px}.mhqg .mhqg-stage .lean{top:36px}
.mhqg .mhqg-stage :is(.sub,.lean,.cap span),.mhqg .mhqg-now :is(.lean,small),.mhqg .mhqg-mats small{color:var(--gw-muted)}
.mhqg .mhqg-stage>.go,.mhqg .mhqg-stage>.res{z-index:2}
.mhqg .mhqg-rows,.mhqg-d .tbl,.mhqg-d .fx,.mhqg .mhqg-rate{border:1px solid transparent;border-image:var(--gw-paper) 24 fill / 11px stretch;border-radius:0;background:transparent;color:var(--gw-ink);padding:4px 6px}
.mhqg .mhqg-rows :is(button,div),.mhqg-d .tbl div{border-color:#aa906c}
.mhqg .mhqg-rows span,.mhqg-d .tbl span:first-child,.mhqg-d .tbl div:first-child,.mhqg-d .fx i,.mhqg .mhqg-rate span{color:#503d2b}
.mhqg .mhqg-rate b,.mhqg .mhqg-rows button.hot b{color:#4d341c}
.mhqg-d .tbl div:first-child{background:transparent}.mhqg-d .fx .cost{color:#89351d}
.mhqg .mhqg-rows.pick button[aria-pressed="true"]{background:#dac596;outline:1px solid #80613e}
:is([data-beat-quest-gear-detail],[data-beat-quest-gear-filter]) .mh-msheet-box{background:#30291e var(--gw-desk) center/cover;border:1px solid #a18458;border-radius:4px;color:var(--gw-cream)}
:is([data-beat-quest-gear-detail],[data-beat-quest-gear-filter]) :is(.mh-msheet-hd,.mh-msheet-ft){background:#25342a var(--gw-header) center/cover;border-color:var(--gw-rule)}
.mhqg-d .nm :is(span,small),.mhqg-d .insc i,.mhqg-f h4{color:var(--gw-muted)}
.mhqg-d .insc span{border-radius:2px;background:#28221b}
.mhqg-d .nm b{white-space:normal;overflow:visible}
.mhqg .mhqg-quick .mhg-seg>button{min-width:44px;padding-inline:5px}
.mhqg-forge-info{display:contents}
.mhqg .mhqg-note,.mhqg .mhqg-warn{white-space:normal}
.mhqg .mhqg-cx p{height:auto;min-height:14px;white-space:normal;overflow-wrap:anywhere}
.mhqg .mhqg-forge{overflow-y:auto;overscroll-behavior:contain}
[data-beat-quest-gear-filter] .mhqg-f .mhg-chip.rc{color:var(--rc)}
.mhqg .mhqg-hd [data-rhythm-orientation-toggle]{border:1px solid transparent;border-image:var(--gw-button) 24 fill / 9px stretch;border-radius:0;background:transparent;color:var(--gw-cream)}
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
const beatQuestGearHeadRight = (x = null) => typeof beatQuestHeadRight === 'function' ? beatQuestHeadRight(x) : x;
const BeatQuestGearStyle = () => {
  const wide = useBqgWide();
  return React.createElement("style", null, BEAT_QUEST_GEAR_CSS, BEAT_QUEST_WORKSHOP_CSS, wide ? BEAT_QUEST_GEAR_WIDE_CSS : null);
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
const bqgStatCaption = text => typeof text === 'string' ? text.replace(/体力/g, 'ライフ') : text;
const BQG_NUM_FX = Object.freeze([['atk', '攻撃'], ['hp', 'ライフ'], ['guardUp', '防御'], ['holdUp', '長押し'], ['flickUp', 'フリック'], ['outerUp', '外側レーン'], ['marvUp', 'MARVELOUS'], ['fullUp', 'フルコンボ'], ['greatUp', 'GREAT 救い']]);
const BQG_FLAT_FX = Object.freeze([['atkFlat', '攻撃'], ['hpFlat', '最大ライフ'], ['defFlat', '防御'], ['spdFlat', '素早さ']]);
const bqgFlatVal = v => Math.round(Number(v) || 0);
const bqgFlatText = v => v > 0 ? `+${v}` : v < 0 ? `−${Math.abs(v)}` : '—';
const bqgFlatRows = (now, next = {}) => BQG_FLAT_FX.filter(([k]) => bqgFlatVal(now[k]) || bqgFlatVal(next[k]));
const BeatQuestFlatForgeRows = ({
  now,
  next = null
}) => bqgFlatRows(now, next || {}).map(([k, label]) => {
  const a = bqgFlatVal(now[k]),
    b = bqgFlatVal(next && next[k]);
  return React.createElement("div", {
    key: k,
    "data-beat-quest-fixed-stat": k
  }, React.createElement("span", null, label, "(固定)"), React.createElement("b", {
    className: "num"
  }, bqgFlatText(a), next && b !== a ? React.createElement("em", {
    className: b > a ? 'up' : 'down'
  }, " ▶ ", bqgFlatText(b)) : null));
});
const BQG_FX_AIM = Object.freeze({
  atk: '攻撃',
  hp: 'ライフ',
  guardUp: '防御',
  holdUp: '長押しの成績',
  flickUp: 'フリックの成績',
  outerUp: '外側レーンの成績',
  marvUp: 'MARVELOUSのダメージ',
  fullUp: 'フルコンボのダメージ',
  greatUp: 'GREATの成績',
  tapUp: 'タップの成績',
  hateBias: '狙われやすさ'
});
const bqgPctRound = v => {
  const n = Math.abs(Number(v) || 0) * 100;
  return n ? Math.max(1, Math.round(n)) : 0;
};
const bqgSign = v => v < 0 ? '−' : '+';
const BQG_FX_STAT = Object.freeze({
  atk: 'atk',
  hp: 'hp',
  guardUp: 'def'
});
const bqgFxReal = (m, k, v) => {
  if (!m || !BQG_FX_STAT[k] || !Number.isFinite(v)) return null;
  const s = beatQuestMemberStats(m),
    f = BQG_FX_STAT[k];
  return beatQuestStatsWithFx(s, {
    [k]: v
  })[f] - beatQuestStatsWithFx(s, {})[f];
};
const bqgFxVal = (k, v) => v ? `${bqgSign(v)}${bqgPctRound(v)}%` : '—';
const bqgFxCmp = (k, v, m) => {
  const r = v ? bqgFxReal(m, k, v) : null;
  return bqgFxVal(k, v) + (r ? `(${bqgSign(r)}${Math.abs(r).toLocaleString()})` : '');
};
const BqgFxCell = ({
  k,
  v,
  m,
  children = null
}) => {
  const r = v ? bqgFxReal(m, k, v) : null;
  return React.createElement("span", {
    className: "num"
  }, bqgFxVal(k, v), children, r ? React.createElement("small", {
    className: "real"
  }, "(", bqgSign(r), Math.abs(r).toLocaleString(), ")") : null);
};
const bqgFxText = (k, v, title = '') => `${BQG_FX_AIM[k] || title} ${bqgFxVal(k, v)}`;
const bqgInscFx = (x, it) => {
  const d = BEAT_QUEST_INSC_BY_ID[x.id];
  return d ? bqgFxText(d.fx, beatQuestInscBattlePct(x, it) / 100, bqgStatCaption(d.name)) : '';
};
const bqgRealRarity = it => typeof beatQuestArmorRarityOf === 'function' && beatQuestArmorRarityOf(it) || it.rarity || (BEAT_QUEST_GEAR_BY_ID[it.base] || {}).rarity || 'N';
const bqgRank = it => typeof beatQuestGearRankOf === 'function' ? beatQuestGearRankOf({
  ...it,
  from: it && it.from ? it.from : 'quest'
}) : 0;
const bqgArmorTier = it => typeof beatQuestArmorTierOf === 'function' ? beatQuestArmorTierOf(it) : null;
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
const bqgArmorRoman = it => {
  const t = typeof beatQuestGearRankOf === 'function' ? beatQuestGearRankOf(it) : bqgArmorTier(it);
  return t ? BEAT_QUEST_WEAPON_ROMAN[t] || String(t) : '';
};
const BeatQuestGearTile = ({
  it,
  deferArt = false,
  on = false,
  owner = '',
  cmp = 0,
  isNew = false,
  dim = false,
  chk = false,
  onClick,
  ...rest
}) => {
  const b = BEAT_QUEST_GEAR_BY_ID[it.base],
    tier = bqgArmorRoman(it);
  return React.createElement("button", _extends({
    type: "button"
  }, rest, {
    className: `mhqg-tile r${bqgRealRarity(it)}${dim ? ' dim' : ''}`,
    "aria-pressed": on,
    "aria-label": beatQuestItemName(it) || b.name,
    onClick: onClick
  }), React.createElement(BeatQuestItemArt, {
    baseId: b.id,
    rank: bqgRank(it),
    deferArt: deferArt
  }), owner ? React.createElement("img", {
    className: "own",
    src: beatQuestFaceSrc(owner),
    alt: "",
    draggable: false
  }) : null, cmp ? React.createElement("i", {
    className: `cmp num ${cmp > 0 ? 'up' : 'down'}${tier ? ' hi' : ''}`
  }, cmp > 0 ? '▲' : '▼', Math.abs(cmp)) : null, it.plus ? React.createElement("i", {
    className: "pl num"
  }, "+", it.plus) : null, it.star > 1 ? React.createElement("i", {
    className: "st num"
  }, "★", it.star) : null, tier ? React.createElement("i", {
    className: "tr num"
  }, tier) : null, it.lock ? BQG_LOCK : null, isNew ? React.createElement("i", {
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
const bqgFilterHit = (f, it, worn, seen) => (!f.rar.length || f.rar.includes(bqgRealRarity(it))) && (!f.insc.length || (it.insc || []).some(x => f.insc.includes(x.id))) && (!f.free || !worn.has(it.uid)) && (!f.fresh || !seen.has(it.uid)) && (!f.open || !it.lock);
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
  }, bqgStatCaption(x.name)))), React.createElement("h4", null, "そのほか"), React.createElement("div", {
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
  const realSlot = curBase ? BEAT_GEAR_SLOTS.find(x => x.id === beatGearSlotOf({
    base: curBase.id,
    from: 'quest'
  })) : null;
  const how = !curBase ? 'まだ入手できない' : curBase.chapter ? `第${curBase.chapter}章以降の物語・修行` : '第1章から';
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
    right: beatQuestGearHeadRight(React.createElement("span", {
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
    }, have), "/", total))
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
    }, ok ? React.createElement(BeatQuestItemArt, {
      baseId: c.id
    }) : React.createElement(BeatQuestGearIcon, {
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
  }, curGot ? React.createElement(BeatQuestItemArt, {
    baseId: cur.id
  }) : React.createElement(BeatQuestGearIcon, {
    baseId: cur.id
  })), React.createElement("div", null, React.createElement("b", null, curGot ? cur.name : '？？？'), React.createElement("span", null, realSlot ? realSlot.name : slotName(cur.slot), "・", curGot && curBase ? bqgStatCaption(curBase.gain) : how))) : React.createElement("div", null, React.createElement("b", null, "装備の図鑑"), React.createElement("span", null, have, "種類を拾った"))));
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
  if (sort === 'rarity') list.sort((x, y) => BEAT_QUEST_RARITY_RANK[bqgRealRarity(y.it)] - BEAT_QUEST_RARITY_RANK[bqgRealRarity(x.it)] || y.i - x.i);else if (sort === 'power') list.sort((x, y) => beatQuestItemScore(y.it) - beatQuestItemScore(x.it) || y.i - x.i);else list.sort((x, y) => y.i - x.i);
  return list.map(x => x.it);
};
const BQG_STAT_ROWS = Object.freeze([['atk', '攻撃'], ['def', '防御'], ['hp', 'ライフ'], ['speed', '素早さ']]);
const BeatQuestWeaponWindow = ({
  cur,
  list,
  stats,
  statsOf,
  onClose,
  onForge,
  onWield,
  onTechSet
}) => {
  const [cand, setCand] = React.useState(undefined);
  const pickW = cand ? list.find(w => w.uid === cand) || null : null;
  const comparing = cand !== undefined && cand !== (cur ? cur.uid : null);
  const shown = cand === undefined ? cur : pickW;
  const after = comparing ? statsOf(cand) : null;
  const wName = w => w ? beatQuestWeaponTierName(w) + (w.plus ? ' +' + w.plus : '') : 'なし';
  const leanOf = w => w ? bqgStatCaption(beatQuestWeaponLeanText(w.form)) : 'なし';
  const form = shown && BEAT_QUEST_WEAPON_FORM_BY_ID[shown.form];
  const r = shown && (BEAT_QUEST_RARITY_BY_ID[shown.rarity] || BEAT_QUEST_RARITIES[0]);
  const rank = shown ? beatQuestWeaponTierRoman(shown) : '';
  const techs = shown ? beatQuestWeaponActiveTechs(shown) : [];
  return React.createElement("section", {
    className: "mhqg-pick mhqg-compare mhqg-wwin",
    "data-beat-quest-gear-pick": "weapon",
    "data-beat-quest-weapon-window": true,
    "aria-label": "武器を見比べる"
  }, React.createElement("div", {
    className: "tools"
  }, React.createElement("b", null, "武器を見比べる"), React.createElement(ChipButton, {
    onClick: onClose
  }, "閉じる")), React.createElement("div", {
    className: "mhqg-compare-scroll"
  }, React.createElement("div", {
    className: `mhqg-whero${shown ? ' r' + shown.rarity : ''}`,
    "data-beat-quest-weapon-hero": true
  }, React.createElement("span", {
    className: "art"
  }, shown ? React.createElement(BeatQuestWeaponArt, {
    w: shown
  }) : null), React.createElement("span", {
    className: "nm"
  }, shown ? React.createElement("small", {
    className: "r"
  }, r.name, shown.star > 1 ? '・★' + shown.star : '', rank ? React.createElement("em", null, "装備ランク ", rank) : null) : React.createElement("small", null, comparing ? '候補' : '今の武器'), React.createElement("b", null, wName(shown)), shown ? React.createElement("small", null, beatQuestWeaponSubName(shown), form ? '・' + form.name : '') : React.createElement("small", null, comparing ? '武器を外すと、その子自身の技だけで戦う' : '下の候補から選ぶ'))), list.length ? React.createElement("div", {
    className: "mhqg-story-choices",
    "aria-label": "武器の候補"
  }, list.map(w => React.createElement("button", {
    key: w.uid,
    type: "button",
    className: 'r' + w.rarity,
    "data-beat-quest-weapon-candidate": w.uid,
    "aria-pressed": (cand === undefined ? cur && cur.uid : cand) === w.uid,
    onClick: () => setCand(cur && w.uid === cur.uid ? undefined : w.uid)
  }, React.createElement("span", {
    className: "art"
  }, React.createElement(BeatQuestWeaponArt, {
    w: w
  })), React.createElement("span", {
    className: "label"
  }, React.createElement("b", null, wName(w)), React.createElement("small", null, React.createElement("i", null, (BEAT_QUEST_RARITY_BY_ID[w.rarity] || {}).name), " ・ ", cur && w.uid === cur.uid ? '装備中' : beatQuestWeaponTierRoman(w)))))) : React.createElement("p", {
    className: "mhqg-compare-guide"
  }, "このマスモンの武器はまだ無い。クエストの戦利品で手に入る"), comparing ? React.createElement(React.Fragment, null, React.createElement("table", {
    className: "mhqg-compare-table",
    "aria-label": "武器による能力の変化"
  }, React.createElement("colgroup", null, React.createElement("col", null), React.createElement("col", null), React.createElement("col", null), React.createElement("col", null)), React.createElement("thead", null, React.createElement("tr", null, React.createElement("th", {
    scope: "col"
  }, "能力"), React.createElement("th", {
    scope: "col"
  }, React.createElement("small", null, "今"), React.createElement("strong", null, wName(cur))), React.createElement("th", {
    scope: "col"
  }, React.createElement("small", null, "候補"), React.createElement("strong", null, cand === null ? '外す' : wName(pickW))), React.createElement("th", {
    scope: "col"
  }, "差"))), React.createElement("tbody", null, BQG_STAT_ROWS.map(([k, title]) => {
    const d = after ? after[k] - stats[k] : 0;
    return React.createElement("tr", {
      key: k
    }, React.createElement("th", {
      scope: "row"
    }, title), React.createElement("td", null, stats[k].toLocaleString()), React.createElement("td", null, after ? after[k].toLocaleString() : '—'), React.createElement("td", {
      className: d > 0 ? 'gain' : d < 0 ? 'loss' : 'same'
    }, d ? `${d > 0 ? '+' : '−'}${Math.abs(d).toLocaleString()}` : '—'));
  }))), React.createElement("div", {
    className: "mhqg-story-diff mhqg-compare-effect",
    "data-beat-quest-weapon-lean": true
  }, React.createElement("div", null, React.createElement("b", null, "今の特殊効果"), React.createElement("span", null, leanOf(cur))), React.createElement("div", null, React.createElement("b", null, "候補の特殊効果"), React.createElement("span", null, leanOf(pickW))))) : shown ? React.createElement("p", {
    className: "mhqg-compare-guide mhqg-compare-effect",
    "data-beat-quest-weapon-lean": true
  }, React.createElement("b", null, "特殊効果"), " ", leanOf(shown)) : null, techs.length ? React.createElement("div", {
    className: "mhqg-wtechs",
    "data-beat-quest-weapon-techs": true
  }, React.createElement("b", null, "使える技"), techs.map(t => React.createElement("article", {
    key: t.id,
    "data-beat-quest-weapon-tech": t.id
  }, React.createElement("h5", null, t.name), React.createElement("p", null, "ランク", beatQuestTechRank(t), " ・ 威力 ", t.power, " ・ ガッツ ", beatQuestTechCost(t)), beatQuestHabitText(t.habit) ? React.createElement("p", null, bqgStatCaption(beatQuestHabitText(t.habit))) : null, React.createElement("ul", null, beatQuestTechEffects(t, {
    sp: shown.sp
  }).map(e => React.createElement("li", {
    key: e.id
  }, React.createElement("b", null, bqgStatCaption(e.name), " ", beatQuestFxNumText(e)), e.turns ? ' ・ ' + e.turns + 'ラウンド' : '', React.createElement("br", null), bqgStatCaption(e.text))))))) : null), React.createElement("div", {
    className: "mhqg-compare-actions"
  }, comparing ? React.createElement(React.Fragment, null, React.createElement(ChipButton, {
    "data-beat-quest-weapon-reselect": true,
    onClick: () => setCand(undefined)
  }, "候補を選び直す"), React.createElement(PlateButton, {
    "data-beat-quest-weapon-wield": true,
    onClick: () => {
      onWield(cand);
      setCand(undefined);
    }
  }, cand === null ? '武器を外す' : '持たせる')) : cur ? React.createElement(React.Fragment, null, onForge ? React.createElement(ChipButton, {
    "data-beat-quest-gear-wforge": true,
    onClick: () => onForge(cur.uid)
  }, "強化") : null, onTechSet && beatQuestWeaponActiveTechs(cur).length ? React.createElement(ChipButton, {
    "data-beat-quest-gear-tech-set": true,
    onClick: onTechSet
  }, "技セット") : null, React.createElement(ChipButton, {
    "data-beat-quest-gear-unwield": true,
    onClick: () => setCand(null)
  }, "外す")) : null));
};
const BeatQuestGearDetail = ({
  st,
  it,
  m,
  gc = null,
  gcByUid = null,
  onClose,
  onForge = null,
  storyMode = false
}) => {
  const [sure, setSure] = React.useState(false);
  const b = BEAT_QUEST_GEAR_BY_ID[it.base],
    rarity = bqgRealRarity(it),
    r = BEAT_QUEST_RARITY_BY_ID[rarity],
    armorTier = bqgArmorTier(it);
  const slotId = gc ? beatGearSlotOf({
    ...it,
    from: 'quest'
  }) : b.slot;
  const slot = (gc ? BEAT_GEAR_SLOTS : BEAT_QUEST_GEAR_SLOTS).find(x => x.id === slotId);
  const key = beatQuestMemberKey(m),
    name = m.name || beatQuestMonName(m.sp);
  const loadout = (gc ? gc.loadout.quest : st.loadout) || {},
    mine = loadout[key] || {};
  const curIt = gc ? gcByUid.get(mine[slotId]) : st.gear.items.find(x => x.uid === mine[slotId]);
  const cur = curIt && curIt.uid !== it.uid ? gc ? beatGearBaseOf(curIt) : BEAT_QUEST_GEAR_BY_ID[curIt.base] : null;
  const worn = mine[slotId] === it.uid;
  const ownerKey = Object.keys(loadout).find(k => Object.values(loadout[k]).includes(it.uid));
  const owner = ownerKey ? st.party.members.find(x => beatQuestMemberKey(x) === ownerKey) : null;
  const fxB = beatQuestItemFx(it),
    fxC = cur ? gc ? beatGearBattleFx(curIt) : beatQuestItemFx(curIt) : {};
  const rows = BQG_NUM_FX.filter(([k]) => fxB[k] || fxC[k]);
  const fixedRows = bqgFlatRows(fxB, fxC);
  const hateRows = fxB.hateBias || fxC.hateBias ? [bqgPct(fxC.hateBias), bqgPct(fxB.hateBias)] : null;
  const setDef = b.set ? BEAT_QUEST_SET_BY_ID[b.set] : null;
  const setCount = mEq => {
    if (!setDef) return 0;
    const list = gc ? bqgSetsOn5(mEq, gcByUid) : beatQuestSetsOn({
      ...loadout,
      [key]: mEq
    }, st.gear, key);
    const x = list.find(y => y.id === setDef.id);
    return x ? x.n : 0;
  };
  const setNow = setCount(mine),
    setAfter = setCount({
      ...mine,
      [slotId]: it.uid
    });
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
    }, "閉じる"), storyMode && slotId !== 'weapon' ? React.createElement("span", null, "付け替えは装備枠から") : React.createElement(ModalSheetButton, {
      kind: "go",
      "data-beat-quest-gear-equip": true,
      onClick: () => {
        void (gc ? beatQuestEquip5(key, slotId, worn ? null : it.uid) : beatQuestEquip(key, slotId, worn ? null : it.uid));
        onClose();
      }
    }, worn ? '外す' : `${name}に付ける`))
  }, React.createElement(BeatQuestGearStyle, null), React.createElement("div", {
    className: `mhqg mhqg-d r${rarity}`,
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
  }, setNow, "/", setDef.bases.length, setAfter !== setNow ? ` → ${setAfter}` : '')), React.createElement("small", null, "2つ ", bqgStatCaption(setDef.twoShort)), React.createElement("small", null, "3つ ", bqgStatCaption(setDef.threeShort))) : null), React.createElement("div", {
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
  }, sure ? '本当に分解' : '分解') : null)), fixedRows.length ? React.createElement("div", {
    className: "tbl",
    "data-beat-quest-fixed-stats": true
  }, React.createElement("div", null, React.createElement("span", null, "固定ステータス"), React.createElement("span", null, "今の物"), React.createElement("span", null, "この装備")), fixedRows.map(([k, label]) => React.createElement("div", {
    key: k
  }, React.createElement("span", null, label), React.createElement("span", {
    className: "num"
  }, bqgFlatText(bqgFlatVal(fxC[k]))), React.createElement("span", {
    className: "num"
  }, bqgFlatText(bqgFlatVal(fxB[k])))))) : null, rows.length ? React.createElement("div", {
    className: "tbl"
  }, React.createElement("div", null, React.createElement("span", null, name, "では"), React.createElement("span", null, "今の物"), React.createElement("span", null, "この装備")), rows.map(([k, label]) => {
    const ra = bqgFxReal(m, k, fxC[k] || 0),
      rz = bqgFxReal(m, k, fxB[k] || 0),
      d = ra !== null ? rz - ra : bqgPct(fxB[k]) - bqgPct(fxC[k]);
    return React.createElement("div", {
      key: k
    }, React.createElement("span", null, BQG_FX_AIM[k] || label), React.createElement(BqgFxCell, {
      k: k,
      v: fxC[k],
      m: m
    }), React.createElement(BqgFxCell, {
      k: k,
      v: fxB[k],
      m: m
    }, d ? React.createElement("em", {
      className: d > 0 ? 'up' : 'down'
    }, d > 0 ? '▲' : '▼', Math.abs(d).toLocaleString()) : null));
  })) : null, hateRows ? React.createElement("div", {
    className: "tbl",
    "data-beat-quest-hate-effect": true
  }, React.createElement("div", null, React.createElement("span", null, "狙われやすさ"), React.createElement("span", null, "今の物"), React.createElement("span", null, "この装備")), React.createElement("div", null, React.createElement("span", null, "単体技の狙い"), React.createElement("span", {
    className: "num"
  }, bqgFxVal('hateBias', fxC.hateBias)), React.createElement("span", {
    className: "num"
  }, bqgFxVal('hateBias', fxB.hateBias)))) : null, React.createElement("div", {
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
    }, bqgInscFx(x, it)) : React.createElement("span", {
      key: i,
      className: "none"
    }, "—");
  })), !armorTier || !b.chapter ? React.createElement("div", {
    className: "fx"
  }, React.createElement("p", null, React.createElement("i", null, "力"), React.createElement("span", null, bqgStatCaption(b.gain))), React.createElement("p", null, React.createElement("i", null, "引き換え"), React.createElement("span", {
    className: "cost"
  }, bqgStatCaption(b.cost) || '—'))) : null, cur ? React.createElement("div", {
    className: "fx cur"
  }, React.createElement("p", null, React.createElement("i", null, "今の物"), React.createElement("span", null, beatQuestItemName(curIt) || cur.name)), bqgArmorTier(curIt) && cur.chapter ? null : React.createElement(React.Fragment, null, React.createElement("p", null, React.createElement("i", null, "力"), React.createElement("span", null, bqgStatCaption(cur.gain) || '—')), React.createElement("p", null, React.createElement("i", null, "引き換え"), React.createElement("span", {
    className: "cost"
  }, bqgStatCaption(cur.cost) || '—')))) : null));
};
const BeatQuestGearForge = ({
  st,
  it,
  story,
  onBack
}) => {
  const b = BEAT_QUEST_GEAR_BY_ID[it.base],
    rarity = bqgRealRarity(it),
    r = BEAT_QUEST_RARITY_BY_ID[rarity],
    armorTier = bqgArmorTier(it);
  const armorLocked = typeof BEAT_QUEST_GEAR_BAG !== 'undefined' && BEAT_QUEST_GEAR_BAG.armorState() === 'broken' && typeof beatQuestArmorUidOk === 'function' && beatQuestArmorUidOk(it.uid);
  const plus = it.plus || 0,
    top = typeof beatQuestGearPlusMaxOf === 'function' ? beatQuestGearPlusMaxOf(it) : BEAT_QUEST_FORGE.plusMax;
  const max = plus >= top,
    can = beatQuestCanEnhance(it);
  const quote = typeof beatQuestGearForgeQuote === 'function' ? beatQuestGearForgeQuote(it) : null;
  const cost = max ? 0 : quote ? quote.cost : BEAT_QUEST_FORGE.cost[plus],
    rate = max ? 0 : quote ? quote.rate : BEAT_QUEST_FORGE.rate[plus],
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
  const evPlus = armorTier ? plus : 0;
  const evNow = armorTier ? now : beatQuestItemFx({
    ...it,
    plus: 0
  });
  const evNext = beatQuestItemFx({
    ...it,
    plus: evPlus,
    star: star + 1
  });
  const evOk = can && !starMax && plus >= top && ecost && st.mats.stone >= ecost.stone && st.mats.shard >= ecost.shard;
  const fodder = beatQuestLimitFodder(st.gear, beatQuestWornLoadout(st), it.uid);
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
  const donors = beatQuestInheritDonors(st.gear, beatQuestWornLoadout(st), it.uid);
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
    }, d ? bqgInscFx(x, it) : '');
  };
  const mat = (icon, name, have, need) => React.createElement("div", null, icon, React.createElement("span", null, name, React.createElement("small", {
    className: "num"
  }, React.createElement("b", {
    className: have < need ? 'down' : ''
  }, have.toLocaleString()), " / ", need)));
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-beat-quest-gear": "forge",
    className: `mhqg r${rarity}`
  }, React.createElement(BeatQuestGearStyle, null), React.createElement("div", {
    className: "mhqg-hd"
  }, React.createElement(ScreenHead, {
    title: "鍛冶場",
    onBack: onBack,
    backLabel: "持ち物へ",
    compact: true,
    right: beatQuestGearHeadRight(React.createElement("span", {
      className: "mhqg-mat",
      "data-beat-quest-gear-shard": true
    }, mode === 'star' ? React.createElement(React.Fragment, null, BQG_STONE, React.createElement("b", {
      className: "num"
    }, st.mats.stone.toLocaleString())) : null, BQG_SHARD, React.createElement("b", {
      className: "num"
    }, st.mats.shard.toLocaleString())))
  })), React.createElement("div", {
    className: "mhqg-tabs",
    "data-beat-quest-gear-forge-tabs": true
  }, [['plus', '強化'], ['star', '進化'], ['limit', '限界突破'], ['inherit', '継承'], ['reroll', '作り直し']].filter(([id]) => beatQuestChapterForgeOpen(story, id)).map(([id, name]) => React.createElement("button", {
    key: id,
    type: "button",
    "data-beat-quest-gear-forge-tab": id,
    "aria-pressed": mode === id,
    onClick: () => {
      stop();
      setMode(id);
    }
  }, name))), React.createElement("div", {
    className: "mhqg-forge two-pane"
  }, armorLocked ? React.createElement("p", {
    className: "mhqg-note",
    "data-beat-quest-armor-broken": true,
    style: {
      whiteSpace: 'normal',
      color: '#fca5a5'
    }
  }, BEAT_QUEST_ARMOR_BROKEN_NOTE) : null, React.createElement("div", {
    className: `mhqg-stage${star > 1 ? ' lit' : ''}`,
    "data-beat-quest-gear-stage": true
  }, React.createElement("p", {
    className: "cap"
  }, React.createElement("b", null, beatQuestItemName(it)), React.createElement("span", null, r.name, star > 1 ? `・★${star}` : '')), React.createElement(BeatQuestItemArt, {
    baseId: b.id,
    rank: bqgRank(it),
    className: result && result !== 'fail' ? 'pop' : '',
    key: flash ? flash.n : 0
  }), stamp ? React.createElement("i", {
    className: `res ${result === 'fail' ? 'fail' : 'ok'}`,
    "data-beat-quest-gear-result": result
  }, stamp) : null), React.createElement("div", {
    className: "mhqg-forge-info"
  }, mode === 'plus' ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mhqg-step"
  }, React.createElement("small", null, "強化"), React.createElement("span", {
    className: "num"
  }, "+", plus), !can ? null : max ? React.createElement("span", {
    className: "to"
  }, "これ以上は強化できない") : React.createElement(React.Fragment, null, React.createElement("span", null, "▶"), React.createElement("span", {
    className: "to num"
  }, "+", plus + 1))), React.createElement("div", {
    className: "mhqg-rows"
  }, React.createElement(BeatQuestFlatForgeRows, {
    now: now,
    next: max ? null : next
  }), armorTier ? React.createElement("div", null, React.createElement("span", null, "強化の上限"), React.createElement("b", {
    className: "num"
  }, "+", top)) : null, rows.length ? rows.map(([k, label]) => React.createElement("div", {
    key: k
  }, React.createElement("span", null, label), React.createElement("b", {
    className: "num"
  }, "+", bqgPct(now[k]), "%", max ? null : React.createElement("em", {
    className: "up"
  }, " ▶ +", bqgPct(next[k]), "%")))) : bqgFlatRows(now, next).length ? null : React.createElement("div", null, React.createElement("span", null, "伸びる数字"), React.createElement("b", null, "なし"))), armorLocked ? null : !can ? React.createElement("p", {
    className: "mhqg-warn"
  }, "この装備は、強化で伸びる数字を持っていない") : max ? null : React.createElement("div", {
    className: "mhqg-rate"
  }, React.createElement("span", null, "成功率"), React.createElement("b", {
    className: "num"
  }, `${Math.round(rate * 100)}%`), React.createElement("p", null, rate >= 1 ? '失敗しない' : React.createElement(React.Fragment, null, "失敗しても失うのは", React.createElement("br", null), "かけら ", cost, " だけ"))), can && !max ? React.createElement("div", {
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
  }, can && !starMax ? React.createElement(React.Fragment, null, React.createElement(BeatQuestFlatForgeRows, {
    now: now,
    next: evNext
  }), rows.map(([k, label]) => React.createElement("div", {
    key: k
  }, React.createElement("span", null, label, armorTier ? '' : '(+0 の時)'), React.createElement("b", {
    className: "num"
  }, "+", bqgPct(evNow[k]), "%", React.createElement("em", {
    className: "up"
  }, " ▶ +", bqgPct(evNext[k]), "%")))), React.createElement("div", null, React.createElement("span", null, "強化"), React.createElement("b", {
    className: "num"
  }, "+", plus, React.createElement("em", null, armorTier ? ' そのまま' : ' ▶ +0(強化し直せる)')))) : React.createElement("div", null, React.createElement("span", null, "伸びる数字"), React.createElement("b", null, can ? `★${star} が上限` : 'なし'))), can && !starMax && ecost ? React.createElement("div", {
    className: "mhqg-mats"
  }, mat(BQG_STONE, '進化の石', st.mats.stone, ecost.stone), mat(BQG_SHARD, 'かけら', st.mats.shard, ecost.shard)) : null, !can ? React.createElement("p", {
    className: "mhqg-warn"
  }, "この装備は、進化で伸びる数字を持っていない") : starMax ? null : plus < top ? React.createElement("p", {
    className: "mhqg-warn"
  }, "+", top, " まで強化すると進化できる(いま +", plus, ")") : !evOk ? React.createElement("p", {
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
    }, d ? bqgInscFx(x, donor) : '');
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
  }, rePick ? `${bqgStatCaption(BEAT_QUEST_INSC_BY_ID[rePick].name)} を別の刻印へ` : '刻印を1つ選ぶ')), insc.length ? React.createElement("div", {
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
    }, React.createElement("span", null, d ? BQG_FX_AIM[d.fx] || bqgStatCaption(d.name) : ''), React.createElement("b", {
      className: "num"
    }, d ? bqgFxVal(d.fx, beatQuestInscBattlePct(x, it) / 100) : ''));
  })) : React.createElement("p", {
    className: "mhqg-warn"
  }, "この装備は刻印を持っていない"), insc.length ? React.createElement("div", {
    className: "mhqg-mats"
  }, mat(BQG_SHARD, 'かけら', st.mats.shard, reCost)) : null, rePick ? React.createElement("p", {
    className: "mhqg-warn"
  }, "選んだ刻印は消え、別の種類が付く(前には戻せない)") : null))), React.createElement("div", {
    className: "mhqg-ft"
  }, mode === 'plus' ? React.createElement(PlateButton, {
    "data-beat-quest-gear-enhance": true,
    disabled: !ok || armorLocked,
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
  }, "強化する") : mode === 'star' ? React.createElement(PlateButton, {
    "data-beat-quest-gear-evolve": true,
    disabled: !evOk || armorLocked,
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
const bqgWeaponDetailCaption = (w, fallback) => {
  if (w?.sp !== 'Floriel') return fallback;
  const motif = {
    sword: '花の剣',
    staff: '花束の杖',
    bell: '聖夜の鈴'
  }[w.form];
  return motif ? `フロリエルの${motif}` : fallback;
};
const BeatQuestWeaponForge = ({
  st,
  w,
  story,
  onBack,
  backLabel = '持ち物へ',
  onWield = null
}) => {
  const tier = beatQuestWeaponTierOf(w),
    top = beatQuestWeaponPlusMax(tier);
  const plus = w.plus || 0,
    max = plus >= top,
    star = w.star || 1,
    starMax = star >= beatQuestWeaponStarMax;
  const cost = max ? 0 : beatQuestWeaponForgeCost(plus),
    rate = max ? 0 : beatQuestWeaponForgeRate(plus),
    lack = st.mats.shard < cost;
  const atk = x => bqgPct(beatQuestWeaponFx(x).atk);
  const [mode, setMode] = React.useState('plus');
  const flash = st.forge && st.forge.uid === w.uid ? st.forge : null;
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
  const ok = !max && !lack && !!st.wok;
  const live = React.useRef({});
  live.current = {
    ok,
    plus
  };
  const press = () => {
    if (!ok) return;
    void beatQuestEnhanceWeapon(w.uid);
    if (plus < 4) {
      stop();
      hold.current = setInterval(() => {
        const c = live.current;
        if (!c.ok || c.plus >= 5) {
          stop();
          return;
        }
        void beatQuestEnhanceWeapon(w.uid);
      }, 420);
    }
  };
  const result0 = flash && flash.n > shown ? flash.result : '';
  const result = mode === 'star' === (result0 === 'evolve') ? result0 : '';
  const stamp = {
    ok: '成功',
    fail: '失敗',
    evolve: '進化'
  }[result] || '';
  const ecost = beatQuestWeaponEvolveCost(w);
  const evOk = !!st.wok && !starMax && max && !!ecost && st.mats.stone >= ecost.stone && st.mats.shard >= ecost.shard;
  const r = BEAT_QUEST_RARITY_BY_ID[w.rarity] || BEAT_QUEST_RARITIES[0];
  const mat = (icon, name, have, need) => React.createElement("div", null, icon, React.createElement("span", null, name, React.createElement("small", {
    className: "num"
  }, React.createElement("b", {
    className: have < need ? 'down' : ''
  }, have.toLocaleString()), " / ", need)));
  if (!beatQuestChapterForgeOpen(story, 'plus')) return React.createElement("div", {
    "data-mh-screen": true,
    "data-beat-quest-gear": "weapon-detail",
    className: `mhqg wpn r${w.rarity}`
  }, React.createElement(BeatQuestGearStyle, null), React.createElement("div", {
    className: "mhqg-hd"
  }, React.createElement(ScreenHead, {
    title: "武器の詳細",
    onBack: onBack,
    backLabel: backLabel,
    compact: true,
    right: beatQuestGearHeadRight(null)
  })), React.createElement("div", {
    className: "mhqg-forge two-pane"
  }, React.createElement("div", {
    className: `mhqg-stage wpn r${w.rarity}`
  }, React.createElement("p", {
    className: "cap"
  }, React.createElement("b", null, beatQuestWeaponTierName(w)), React.createElement("span", null, r.name)), React.createElement("img", {
    className: "wart",
    src: bqgWeaponArt(w),
    alt: "",
    draggable: false
  })), React.createElement("div", {
    className: "mhqg-forge-info"
  }, React.createElement("p", null, bqgWeaponDetailCaption(w, beatQuestMonName(w.sp) + 'の武器')), React.createElement("p", null, bqgStatCaption(beatQuestWeaponLeanText(w.form))), React.createElement("div", {
    className: "mhqg-rows"
  }, React.createElement(BeatQuestFlatForgeRows, {
    now: beatQuestWeaponFx(w),
    next: null
  })), React.createElement("p", null, "使える技：", beatQuestWeaponActiveTechs(w).map(t => t.name).join('・')))), onWield ? React.createElement("div", {
    className: "mhqg-ft"
  }, React.createElement(PlateButton, {
    "data-beat-quest-wforge-wield": true,
    onClick: onWield
  }, "持たせる")) : null);
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-beat-quest-gear": "wforge",
    className: `mhqg wpn r${w.rarity}`
  }, React.createElement(BeatQuestGearStyle, null), React.createElement("div", {
    className: "mhqg-hd"
  }, React.createElement(ScreenHead, {
    title: "鍛冶場",
    onBack: () => {
      stop();
      onBack();
    },
    backLabel: backLabel,
    compact: true,
    right: beatQuestGearHeadRight(React.createElement("span", {
      className: "mhqg-mat",
      "data-beat-quest-gear-shard": true
    }, mode === 'star' ? React.createElement(React.Fragment, null, BQG_STONE, React.createElement("b", {
      className: "num"
    }, st.mats.stone.toLocaleString())) : null, BQG_SHARD, React.createElement("b", {
      className: "num"
    }, st.mats.shard.toLocaleString())))
  })), React.createElement("div", {
    className: "mhqg-tabs",
    "data-beat-quest-wforge-tabs": true
  }, [['plus', '強化'], ['star', '進化']].filter(([id]) => beatQuestChapterForgeOpen(story, id)).map(([id, name]) => React.createElement("button", {
    key: id,
    type: "button",
    "data-beat-quest-wforge-tab": id,
    "aria-pressed": mode === id,
    onClick: () => {
      stop();
      setShown(st.forge && st.forge.n || 0);
      setMode(id);
    }
  }, name))), React.createElement("div", {
    className: "mhqg-forge two-pane"
  }, React.createElement("div", {
    className: `mhqg-stage wpn r${w.rarity}${star > 1 ? ' lit' : ''}`,
    "data-beat-quest-wforge-stage": true
  }, React.createElement("p", {
    className: "cap"
  }, React.createElement("b", null, beatQuestWeaponTierName(w)), React.createElement("span", null, r.name, star > 1 ? `・★${star}` : '')), React.createElement("p", {
    className: "sub"
  }, bqgWeaponDetailCaption(w, beatQuestWeaponSubName(w))), React.createElement("p", {
    className: "lean",
    "data-beat-quest-wforge-lean": true
  }, bqgStatCaption(beatQuestWeaponLeanText(w.form))), React.createElement("img", {
    className: `wart${result && result !== 'fail' ? ' pop' : ''}`,
    key: flash ? flash.n : 0,
    src: bqgWeaponArt(w),
    alt: "",
    draggable: false,
    decoding: "async"
  }), onWield ? React.createElement(ChipButton, {
    className: "go",
    "data-beat-quest-wforge-wield": true,
    onClick: () => {
      stop();
      onWield();
    }
  }, "持たせる") : null, stamp ? React.createElement("i", {
    className: `res ${result === 'fail' ? 'fail' : 'ok'}`,
    "data-beat-quest-gear-result": result
  }, stamp) : null), React.createElement("div", {
    className: "mhqg-forge-info"
  }, mode === 'plus' ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mhqg-step"
  }, React.createElement("small", null, "強化"), React.createElement("span", {
    className: "num"
  }, "+", plus), max ? React.createElement("span", {
    className: "to"
  }, "この段の上限") : React.createElement(React.Fragment, null, React.createElement("span", null, "▶"), React.createElement("span", {
    className: "to num"
  }, "+", plus + 1))), React.createElement("div", {
    className: "mhqg-rows"
  }, React.createElement(BeatQuestFlatForgeRows, {
    now: beatQuestWeaponFx(w),
    next: max ? null : beatQuestWeaponFx({
      ...w,
      plus: plus + 1
    })
  }), React.createElement("div", null, React.createElement("span", null, "攻撃"), React.createElement("b", {
    className: "num"
  }, "+", atk(w), "%", max ? null : React.createElement("em", {
    className: "up"
  }, " ▶ +", atk({
    ...w,
    plus: plus + 1
  }), "%"))), React.createElement("div", null, React.createElement("span", null, "強化の上限"), React.createElement("b", {
    className: "num"
  }, "+", top))), max ? null : React.createElement("div", {
    className: "mhqg-rate"
  }, React.createElement("span", null, "成功率"), React.createElement("b", {
    className: "num"
  }, `${Math.round(rate * 100)}%`), React.createElement("p", null, rate >= 1 ? '失敗しない' : React.createElement(React.Fragment, null, "失敗しても失うのは", React.createElement("br", null), "かけら ", cost, " だけ"))), max ? React.createElement("p", {
    className: "mhqg-note"
  }, "上の段の武器ほど、上限が高い") : React.createElement("div", {
    className: "mhqg-mats"
  }, mat(BQG_SHARD, 'かけら', st.mats.shard, cost)), !max && lack ? React.createElement("p", {
    className: "mhqg-warn"
  }, "かけらが ", cost - st.mats.shard, " 足りない(装備を分解するともらえる)") : null) : React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mhqg-step"
  }, React.createElement("small", null, "進化"), React.createElement("span", {
    className: "num"
  }, "★", star), starMax ? React.createElement("span", {
    className: "to"
  }, "これ以上は進化しない") : React.createElement(React.Fragment, null, React.createElement("span", null, "▶"), React.createElement("span", {
    className: "to num"
  }, "★", star + 1))), React.createElement("div", {
    className: "mhqg-rows"
  }, starMax ? React.createElement("div", null, React.createElement("span", null, "伸びる数字"), React.createElement("b", null, "★", star, " が上限")) : React.createElement(React.Fragment, null, React.createElement(BeatQuestFlatForgeRows, {
    now: beatQuestWeaponFx(w),
    next: beatQuestWeaponFx({
      ...w,
      star: star + 1
    })
  }), React.createElement("div", null, React.createElement("span", null, "攻撃"), React.createElement("b", {
    className: "num"
  }, "+", atk(w), "%", React.createElement("em", {
    className: "up"
  }, " ▶ +", atk({
    ...w,
    star: star + 1
  }), "%"))), React.createElement("div", null, React.createElement("span", null, "強化"), React.createElement("b", {
    className: "num"
  }, "+", plus, React.createElement("em", null, " そのまま"))))), !starMax && ecost ? React.createElement("div", {
    className: "mhqg-mats"
  }, mat(BQG_STONE, '進化の石', st.mats.stone, ecost.stone), mat(BQG_SHARD, 'かけら', st.mats.shard, ecost.shard)) : null, starMax ? null : !max ? React.createElement("p", {
    className: "mhqg-warn"
  }, "+", top, " まで強化すると進化できる(いま +", plus, ")") : !evOk ? React.createElement("p", {
    className: "mhqg-warn"
  }, "素材が足りない(進化の石はボスが落とす)") : null))), React.createElement("div", {
    className: "mhqg-ft"
  }, mode === 'plus' ? React.createElement(PlateButton, {
    "data-beat-quest-wforge-enhance": true,
    disabled: !ok,
    onPointerDown: press,
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    onKeyDown: e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (ok) void beatQuestEnhanceWeapon(w.uid);
      }
    }
  }, "強化する") : React.createElement(PlateButton, {
    "data-beat-quest-wforge-evolve": true,
    disabled: !evOk,
    onClick: () => void beatQuestEvolveWeapon(w.uid)
  }, "進化する")));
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
  const worn = new Set(Object.values(beatQuestWornLoadout(st)).flatMap(v => Object.values(v)));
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
    compact: true,
    right: beatQuestGearHeadRight()
  })), React.createElement("div", {
    className: "mhqg-forge"
  }, React.createElement("div", {
    className: `mhqg-stage r${made ? made.rarity : up}`,
    "data-beat-quest-gear-stage": true
  }, React.createElement("p", {
    className: "cap"
  }, React.createElement("b", null, made ? beatQuestItemName(made) : `${upR ? upR.name : ''}の箱`), React.createElement("span", null, made ? 'できた' : slotName(slot))), made ? React.createElement(BeatQuestItemArt, {
    baseId: made.base,
    rank: bqgRank(made),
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
    compact: true,
    right: beatQuestGearHeadRight()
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
  }, " ▶ ", next.atk.toLocaleString()) : null)), React.createElement("div", null, React.createElement("span", null, "ライフ"), React.createElement("b", {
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
  story,
  onBack
}) => {
  const [equipMode, setEquipMode] = React.useState('adventure');
  const [candidate, setCandidate] = React.useState(undefined);
  const [notice, setNotice] = React.useState('');
  const [commitBusy, setCommitBusy] = React.useState(false);
  const commitGuard = React.useRef(false);
  const [slot, setSlot] = React.useState(0);
  const [view, setView] = React.useState('loadout');
  const bagRef = React.useRef(null);
  React.useLayoutEffect(() => {
    const root = bagRef.current;
    if (!root) return;
    const pending = root.querySelectorAll('img[data-bq-bag-art]:not([src])');
    if (!pending.length) return;
    const load = img => {
      if (!img.hasAttribute('src')) img.src = img.dataset.bqBagArt;
    };
    let observer;
    try {
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting && root.contains(entry.target)) {
          observer.unobserve(entry.target);
          load(entry.target);
        }
      }, {
        root,
        rootMargin: '144px 0px'
      });
      pending.forEach(img => observer.observe(img));
      return () => observer.disconnect();
    } catch {
      if (observer) observer.disconnect();
      pending.forEach(load);
    }
  });
  const [pick, setPick] = React.useState('');
  const [tab, setTab] = React.useState('all');
  const [detail, setDetail] = React.useState('');
  const [filter, setFilter] = React.useState(BQG_FILTER_NONE);
  const [filterOpen, setFilterOpen] = React.useState(false);
  const [forge, setForge] = React.useState('');
  const [weaponTechOpen, setWeaponTechOpen] = React.useState(false);
  const [wforge, setWforge] = React.useState(null);
  const [salv, setSalv] = React.useState(null);
  const [salvSure, setSalvSure] = React.useState(false);
  const [diff, setDiff] = React.useState(null);
  const wide = useBqgWide();
  const party = st.party,
    m = party.members[slot] || party.members[0],
    key = beatQuestMemberKey(m);
  const partyInField = beatQuestFieldParty(party, st.starter).members;
  const forgeOpen = beatQuestChapterForgeOpen(story, 'plus');
  const gc = typeof BEAT_QUEST_GEAR_BAG !== 'undefined' ? BEAT_QUEST_GEAR_BAG.get() : null;
  const useAdventure = equipMode === 'adventure' && !!gc;
  const storyLayout = useAdventure ? beatQuestStoryEquipRead(st.storyEquipRaw, gc) : null;
  const storyRow = storyLayout?.record?.members?.[key];
  const advSlots = ['armor', 'acc0', 'acc1', 'acc2'];
  const advPick = useAdventure && advSlots.includes(pick);
  const compareRef = React.useRef(null);
  React.useEffect(() => {
    if (!wide && advPick) {
      const panel = compareRef.current,
        screen = panel?.parentElement;
      if (screen && screen.scrollHeight > screen.clientHeight) {
        screen.scrollTop += panel.getBoundingClientRect().top - screen.getBoundingClientRect().top;
      }
    }
  }, [advPick, wide, candidate]);
  const advKey = pick === 'armor' ? 'armor' : Number(pick.slice(3));
  const slotDefs = useAdventure ? [BEAT_GEAR_SLOTS[0], {
    id: 'armor',
    name: '防具'
  }, ...[0, 1, 2].map(i => ({
    id: 'acc' + i,
    name: 'アクセ' + (i + 1)
  }))] : gc ? BEAT_GEAR_SLOTS : BEAT_QUEST_GEAR_SLOTS;
  const loQ = gc ? beatGearQuestLoadoutOf(gc) : st.loadout || {};
  const oldMine = loQ[key] || {};
  const mine = useAdventure ? {
    weapon: oldMine.weapon,
    armor: storyRow?.armor ?? oldMine.chest,
    acc0: storyRow?.acc ? storyRow.acc[0] : oldMine.arm,
    acc1: storyRow?.acc ? storyRow.acc[1] : oldMine.charm,
    acc2: storyRow?.acc ? storyRow.acc[2] : oldMine.inst,
    ...(storyRow ? {
      armor: storyRow.armor
    } : {})
  } : oldMine;
  const mineAll = gc ? (gc.loadout.quest || {})[key] || {} : mine;
  const gcByUid = gc ? new Map(gc.gear.items.map(it => [it.uid, it])) : null;
  const byUid = new Map(st.gear.items.map(it => [it.uid, it]));
  const slotOf = it => gc ? beatGearSlotOf({
    ...it,
    from: 'quest'
  }) : BEAT_QUEST_GEAR_BY_ID[it.base].slot;
  const lvM = beatQuestMemberStats(m).lv;
  const baseGear = beatQuestEquipOf(st, useAdventure);
  const eq = beatQuestMemberEquipFx(baseGear, key, m.sp, lvM);
  const subOpen = beatQuestSubSlots(lvM);
  const subsAll = beatQuestSubOf(st.wsub, st.weapons, key, m.sp).filter(x => !eq.wpn || x.w.uid !== eq.wpn.uid);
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
  const subCur = subIdx >= 0 ? subsAll[subIdx] || null : null;
  const subShut = subIdx >= subOpen;
  const subTo = (uid, flow) => {
    before.current = {
      key,
      stats
    };
    void beatQuestWieldSub(key, subIdx, uid, flow);
  };
  const clearPick = () => {
    setPick('');
    setDiff(null);
    setCandidate(undefined);
    setNotice('');
  };
  const pickSlot = id => {
    setDiff(null);
    setCandidate(undefined);
    setNotice('');
    setPick(pick === id ? '' : id);
  };
  const who = React.createElement("div", {
    className: "mhqg-who",
    "data-beat-quest-gear-who": true
  }, party.members.map((x, i) => partyInField.includes(x) && React.createElement("button", {
    key: i,
    type: "button",
    "aria-pressed": i === slot,
    onClick: () => {
      setSlot(i);
      clearPick();
    }
  }, React.createElement(BeatQuestFace, {
    m: x
  }), React.createElement("span", null, x.name || beatQuestMonName(x.sp), React.createElement("small", {
    className: "num"
  }, "Lv.", beatQuestLevelOf(x.exp, x.aw).lv)))));
  const detailIt = detail ? byUid.get(detail) : null;
  const detailNode = detailIt ? React.createElement(BeatQuestGearDetail, {
    storyMode: useAdventure,
    st: st,
    it: detailIt,
    m: m,
    gc: gc,
    gcByUid: gcByUid,
    onClose: () => setDetail(''),
    onForge: forgeOpen && view === 'inv' ? uid => {
      setForge(uid);
      setView('forge');
    } : null
  }) : null;
  const wfW = wforge ? (st.weapons && st.weapons.items || []).find(x => x.uid === wforge.uid) : null;
  if (view === 'wforge' && wfW) {
    const at = party.members.findIndex(x => x.sp === wfW.sp && partyInField.includes(x));
    const back = () => setView(wforge.from);
    return React.createElement(BeatQuestWeaponForge, {
      st: st,
      story: story,
      w: wfW,
      backLabel: wforge.from === 'inv' ? '持ち物へ' : '装備へ',
      onBack: back,
      onWield: wforge.from === 'inv' && at >= 0 ? () => {
        void beatQuestUiPatch({
          seen: st.gear.items.map(it => it.uid)
        });
        setSlot(at);
        setDiff(null);
        setPick('weapon');
        setView('loadout');
      } : null
    });
  }
  if (forgeOpen && view === 'forge' && byUid.get(forge)) return React.createElement(BeatQuestGearForge, {
    st: st,
    story: story,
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
    const worn = new Set(Object.values(beatQuestWornLoadout(st)).flatMap(v => Object.values(v)));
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
      right: beatQuestGearHeadRight(salv ? null : React.createElement(ChipButton, {
        "data-beat-quest-gear-codex-open": true,
        onClick: () => setView('codex')
      }, "図鑑"))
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
    }, BEAT_QUEST_INSCS.filter(x => filter.insc.includes(x.id)).map(x => bqgStatCaption(x.name)).join('・'), React.createElement("span", {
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
      className: "mhqg-list",
      ref: bagRef
    }, tab === 'weapon' && allW.length && !salv ? React.createElement("div", {
      className: "mhqg-grid",
      "data-beat-quest-gear-inv-weapons": true
    }, bqgWeaponsSorted(allW).map(w => {
      const at = party.members.findIndex(x => x.sp === w.sp && partyInField.includes(x));
      return React.createElement(BeatQuestWeaponTile, {
        key: w.uid,
        "data-beat-quest-gear-inv-weapon": w.uid,
        w: w,
        who: true,
        dim: at < 0,
        on: !!eq.wpn && eq.wpn.uid === w.uid,
        onClick: () => {
          setWforge({
            uid: w.uid,
            from: 'inv'
          });
          setView('wforge');
        }
      });
    })) : null, tab === 'weapon' && allW.length && !salv ? React.createElement("p", {
      className: "mhqg-none",
      "data-beat-quest-gear-inv-weapon-note": true
    }, forgeOpen ? '武器を選ぶと鍛冶場へ' : '武器を選ぶと詳細を表示', "（暗いのは隊にいないモンスター用）") : null, list.length ? React.createElement("div", {
      className: "mhqg-grid"
    }, list.map((it, index) => React.createElement(BeatQuestGearTile, {
      key: it.uid,
      deferArt: index >= 12 && typeof IntersectionObserver === 'function',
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
    }, fCount ? '当てはまる装備が無い' : 'まだ無い。クエストの戦利品で手に入る')), salv ? React.createElement("div", {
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
    const x = subsAll[i];
    const t = x ? beatQuestSubTech(x.w, x.s) : null;
    const shut = i >= subOpen,
      need = BEAT_QUEST_SUB.lv[i];
    if (shut && !x) return React.createElement("figure", {
      key: i,
      className: "shut",
      "data-beat-quest-gear-sub-shut": i
    }, React.createElement("figcaption", null, "サブ", i + 1), React.createElement("span", {
      className: "mhqg-tile empty shut",
      "aria-label": `サブ${i + 1}は Lv.${need} で開く`
    }, BQG_LOCK), React.createElement("p", null, "Lv.", need, "で開く"), React.createElement("b", {
      className: "pv"
    }));
    return React.createElement("figure", _extends({
      key: i,
      className: `${x ? `wpn r${x.w.rarity}` : ''}${shut ? ' shut' : ''}`
    }, shut ? {
      'data-beat-quest-gear-sub-shut': i
    } : {}), React.createElement("figcaption", null, "サブ", i + 1), x ? React.createElement(BeatQuestWeaponTile, {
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
    }), React.createElement("p", {
      style: x && !shut ? bqgNameFit(beatQuestWeaponTierName(x.w)) : undefined
    }, shut ? `Lv.${need}で開く` : x ? beatQuestWeaponTierName(x.w) : 'なし'), React.createElement("b", {
      className: "pv"
    }, t && !shut ? t.name : ''));
  })) : null;
  const subsAside = !!(subsNode && wide && !pick);
  const storyItems = advPick ? (gc.gear.items || []).filter(it => beatQuestStoryEquipKind(it) === (advKey === 'armor' ? 'armor' : 'acc')) : [];
  const storyCurrent = advPick ? gcByUid.get(mine[pick]) : null;
  const selectedIt = advPick && candidate ? gcByUid.get(candidate) : null;
  const change = advPick && candidate !== undefined ? beatQuestStoryEquipChange(storyLayout, gc, key, advKey, candidate) : null;
  const confirmedChange = change?.reason === 'move' ? beatQuestStoryEquipChange(storyLayout, gc, key, advKey, candidate, true) : change;
  const newStats = confirmedChange?.ok ? bqgStatsOf(m, beatQuestMemberEquipFx({
    ...baseGear,
    storyEquip: confirmedChange.record
  }, key, m.sp, lvM).fx) : null;
  const advName = it => it ? it.from === 'quest' ? beatQuestItemName(it) : beatGearBaseOf(it)?.name || '装備' : 'なし';
  const advFullName = it => it ? advName(it) + (it.plus ? ' +' + it.plus : '') : 'なし';
  const advWearers = new Map();
  for (const [k, row] of Object.entries(storyLayout?.record?.members || {})) {
    const wearer = party.members.find(x => beatQuestMemberKey(x) === k);
    for (const u of [row.armor, ...row.acc]) if (u) advWearers.set(u, wearer ? wearer.name || beatQuestMonName(wearer.sp) : 'ほかの仲間');
  }
  const advEffect = it => {
    if (!it) return 'なし';
    const base = beatGearBaseOf(it),
      effects = beatGearBattleFx(it);
    const fields = [...BQG_NUM_FX, ['tapUp', 'タップ'], ['hateBias', '狙われやすさ']];
    const pct = fields.filter(([code]) => effects[code]).map(([code, title]) => bqgFxText(code, effects[code], title));
    const special = beatGearPassiveOf(it);
    const text = special ? bqgStatCaption(special.text).replace(/[-－](?=\d)/g, '−').split('・').filter(line => {
      const stat = /^(.+?)\s*[+−]\s*\d+(?:\.\d+)?%$/.exec(line);
      return !stat || !fields.some(([code, title]) => effects[code] != null && stat[1].trim() === title);
    }) : [];
    return [...pct, ...text, base?.set && BEAT_QUEST_SET_BY_ID[base.set]?.name].filter(Boolean).join('・') || 'なし';
  };
  const owner = change?.owner ? party.members.find(x => beatQuestMemberKey(x) === change.owner) : null;
  const changeReason = change?.reason === 'family' ? '同じシリーズは1体に1個まで' : change?.reason === 'move' ? `${owner ? owner.name || beatQuestMonName(owner.sp) : 'ほかの仲間'}から外して付け替えます` : change && !change.ok ? 'この装備は付けられません' : '';
  const commitStoryGear = async () => {
    if (!confirmedChange?.ok || commitGuard.current) return;
    commitGuard.current = true;
    setCommitBusy(true);
    try {
      const res = await BEAT_QUEST_STORE.equipStory(key, advKey, candidate, change?.owner || '');
      if (res.ok) {
        setCandidate(undefined);
        setNotice('装備を変更しました');
      } else setNotice(res.reason === 'move' ? '付けている仲間が変わりました。候補を選び直してください' : '装備を保存できませんでした');
      if (res.reason === 'move' && !res.ok) setCandidate(undefined);
    } finally {
      commitGuard.current = false;
      setCommitBusy(false);
    }
  };
  const storyCompare = advPick ? React.createElement("section", {
    ref: compareRef,
    className: "mhqg-pick mhqg-compare",
    "data-beat-quest-story-equip-compare": true,
    "aria-label": "装備を見比べる"
  }, React.createElement("div", {
    className: "tools"
  }, React.createElement("b", null, pickSlotDef?.name, "を見比べる"), React.createElement(ChipButton, {
    onClick: clearPick,
    disabled: commitBusy
  }, "閉じる")), React.createElement("div", {
    className: "mhqg-compare-scroll"
  }, !storyLayout?.ok ? React.createElement("p", {
    role: "alert"
  }, "装備の記録が読めません。記録を守るため変更できません。") : React.createElement(React.Fragment, null, candidate === undefined ? React.createElement(React.Fragment, null, React.createElement("p", {
    className: "mhqg-compare-guide"
  }, "今の装備：", React.createElement("b", null, advFullName(storyCurrent))), React.createElement("p", {
    className: "mhqg-compare-guide"
  }, "比べる装備を選んでください。"), React.createElement("div", {
    className: "mhqg-story-choices",
    "aria-label": "比べる候補"
  }, storyItems.map(it => {
    const rarity = bqgRealRarity(it),
      wearer = advWearers.get(it.uid);
    return React.createElement("button", {
      key: it.uid,
      type: "button",
      className: 'r' + rarity,
      "data-beat-quest-story-candidate": it.base,
      disabled: commitBusy,
      onClick: () => {
        setCandidate(it.uid);
        setNotice('');
      }
    }, React.createElement("span", {
      className: "art"
    }, it.from === 'dungeon' && typeof rhythmDungeonGearArtSrc === 'function' && rhythmDungeonGearArtSrc(it) ? React.createElement("img", {
      src: rhythmDungeonGearArtSrc(it),
      alt: "",
      draggable: false
    }) : React.createElement(BeatQuestItemArt, {
      baseId: it.base,
      rank: bqgRank(it)
    })), React.createElement("span", {
      className: "label"
    }, React.createElement("b", null, advFullName(it)), React.createElement("small", null, React.createElement("i", null, rarity), " ・ ", it.uid === storyCurrent?.uid ? (wearer || '自分') + '（装備中）' : wearer || '未装備')));
  })), storyCurrent ? React.createElement(ChipButton, {
    onClick: () => {
      setCandidate(null);
      setNotice('');
    }
  }, "外した場合を見る") : null) : React.createElement(React.Fragment, null, React.createElement("table", {
    className: "mhqg-compare-table",
    "aria-label": "装備による能力の変化"
  }, React.createElement("colgroup", null, React.createElement("col", null), React.createElement("col", null), React.createElement("col", null), React.createElement("col", null)), React.createElement("thead", null, React.createElement("tr", null, React.createElement("th", {
    scope: "col"
  }, "能力"), React.createElement("th", {
    scope: "col"
  }, React.createElement("small", null, "今"), React.createElement("strong", null, advFullName(storyCurrent))), React.createElement("th", {
    scope: "col"
  }, React.createElement("small", null, "候補"), React.createElement("strong", null, candidate === null ? '外す' : advFullName(selectedIt))), React.createElement("th", {
    scope: "col"
  }, "差"))), React.createElement("tbody", null, [['atk', '攻撃'], ['def', '防御'], ['hp', 'ライフ'], ['speed', '素早さ']].map(([k, title]) => {
    const delta = newStats ? newStats[k] - stats[k] : null;
    return React.createElement("tr", {
      key: k
    }, React.createElement("th", {
      scope: "row"
    }, title), React.createElement("td", null, stats[k].toLocaleString()), React.createElement("td", null, newStats ? newStats[k].toLocaleString() : '—'), React.createElement("td", {
      className: delta > 0 ? 'gain' : delta < 0 ? 'loss' : 'same'
    }, delta ? `${delta > 0 ? '+' : '−'}${Math.abs(delta).toLocaleString()}` : '—'));
  }))), advEffect(storyCurrent) === 'なし' && advEffect(selectedIt) === 'なし' ? React.createElement("p", {
    className: "mhqg-compare-guide mhqg-compare-effect"
  }, "特殊効果：どちらもなし") : React.createElement("div", {
    className: "mhqg-story-diff mhqg-compare-effect"
  }, React.createElement("div", null, React.createElement("b", null, "今の特殊効果"), React.createElement("span", null, advEffect(storyCurrent))), React.createElement("div", null, React.createElement("b", null, "候補の特殊効果"), React.createElement("span", null, advEffect(selectedIt))))), notice || changeReason ? React.createElement("p", {
    role: "status"
  }, notice || changeReason) : null)), storyLayout?.ok && candidate !== undefined ? React.createElement("div", {
    className: "mhqg-compare-actions"
  }, React.createElement(ChipButton, {
    "data-beat-quest-story-equip-reselect": true,
    disabled: commitBusy,
    onClick: () => {
      setCandidate(undefined);
      setNotice('');
    }
  }, "候補を選び直す"), React.createElement(PlateButton, {
    "data-beat-quest-story-equip-apply": true,
    disabled: !newStats || commitBusy || (storyCurrent?.uid ?? null) === candidate,
    onClick: () => void commitStoryGear()
  }, change?.reason === 'move' ? '仲間から付け替える' : candidate === null ? '装備を外す' : '装備する')) : null) : null;
  const dnum = (v, unit = '') => diff && v ? React.createElement("em", {
    className: `num ${v > 0 ? 'up' : 'down'}`
  }, v > 0 ? '▲' : '▼', Math.abs(v), unit) : React.createElement("em", null);
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-beat-quest-gear": "loadout",
    "data-quest-equip-mode": useAdventure ? 'adventure' : 'weekly',
    className: "mhqg"
  }, React.createElement(BeatQuestGearStyle, null), React.createElement("div", {
    className: "mhqg-hd"
  }, React.createElement(ScreenHead, {
    title: "装備",
    onBack: onBack,
    backLabel: "クエストへ",
    compact: true,
    right: beatQuestGearHeadRight(React.createElement(ChipButton, {
      "data-beat-quest-gear-inv-open": true,
      onClick: () => {
        setPick('');
        setDiff(null);
        setView('inv');
      }
    }, "持ち物 ", st.gear.items.length, "/", BEAT_QUEST_GEAR_MAX))
  })), who, gc ? React.createElement("nav", {
    className: "mhqg-equip-mode",
    "aria-label": "装備の使い道"
  }, ['adventure', 'weekly'].map(mode => React.createElement(ChipButton, {
    key: mode,
    "aria-pressed": equipMode === mode,
    onClick: () => {
      clearPick();
      setEquipMode(mode);
    }
  }, mode === 'adventure' ? '物語・修行' : '今週のボス'))) : null, React.createElement("div", {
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
  }, "覚醒"), pick || typeof beatQuestLookAsk !== 'function' ? null : React.createElement("div", {
    className: "look",
    "data-beat-quest-gear-look-row": true
  }, React.createElement(ChipButton, {
    "data-beat-quest-gear-look": "name",
    onClick: () => {
      setDiff(null);
      beatQuestLookAsk({
        key,
        steps: ['name']
      });
    }
  }, "名前"), React.createElement(ChipButton, {
    "data-beat-quest-gear-look": "dye",
    onClick: () => {
      setDiff(null);
      beatQuestLookAsk({
        key,
        steps: ['dye']
      });
    }
  }, "染める"))), React.createElement("div", {
    className: "mhqg-stats",
    "data-beat-quest-gear-stats": true
  }, React.createElement("div", null, React.createElement("span", null, "攻撃"), React.createElement("b", {
    className: "num"
  }, stats.atk.toLocaleString()), dnum(diff && diff.atk)), React.createElement("div", null, React.createElement("span", null, "防御"), React.createElement("b", {
    className: "num"
  }, stats.def.toLocaleString()), dnum(diff && diff.def)), React.createElement("div", null, React.createElement("span", null, "ライフ"), React.createElement("b", {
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
    const dIt = gc && !it && !wpn ? gcByUid.get(useAdventure ? mine[g.id] : mineAll[g.id]) : null;
    const db = dIt ? beatGearBaseOf(dIt) : null;
    const pv = gc && g.id !== 'weapon' && it ? beatGearPassiveOf({
      ...it,
      from: 'quest'
    }) : null;
    const rar = wpn ? wpn.rarity : b ? b.rarity : dIt ? dIt.rarity : '';
    return React.createElement(React.Fragment, {
      key: g.id
    }, React.createElement("figure", {
      className: `${wpn ? 'wpn ' : ''}${rar ? `r${rar}` : ''}${lit && !wpn ? ' set' : ''}`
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
    }), React.createElement("p", {
      style: wpn ? bqgNameFit(beatQuestWeaponTierName(wpn)) : undefined
    }, wpn ? beatQuestWeaponTierName(wpn) : useAdventure && (it || dIt) ? advName(it ? {
      ...it,
      from: 'quest'
    } : dIt) : b ? b.name : db ? db.name : 'なし'), gc ? React.createElement("b", {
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
  }, x.n, "/", x.max)))) : null), subsAside ? subsNode : null, storyCompare || (subIdx >= 0 ? React.createElement("div", {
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
  }, "たたむ")), subShut ? React.createElement("div", {
    className: "mhqg-now",
    "data-beat-quest-gear-sub-now-shut": true
  }, React.createElement("b", null, subCur ? beatQuestWeaponTierName(subCur.w) : 'なし'), React.createElement("span", null, "この枠は Lv.", BEAT_QUEST_SUB.lv[subIdx], " で開く。開くまでは付けていても効かない")) : subCur ? React.createElement("div", {
    className: `mhqg-now wpn r${subCur.w.rarity}`,
    "data-beat-quest-gear-sub-now": true
  }, React.createElement("b", null, beatQuestWeaponTierName(subCur.w), React.createElement("small", null, beatQuestWeaponSubName(subCur.w))), beatQuestWeaponActiveTechs(subCur.w).length === 2 ? React.createElement(SegSwitch, {
    "data-beat-quest-gear-sub-flow": true,
    items: BEAT_QUEST_SUB.slots.map(f => {
      const t = beatQuestSubTech(subCur.w, f);
      return {
        id: f,
        label: `${f === 'u' ? '②' : '①'}${t ? t.name : ''}`
      };
    }),
    value: subCur.s,
    onChange: f => subTo(subCur.w.uid, f)
  }) : null) : React.createElement("div", {
    className: "mhqg-now"
  }, React.createElement("b", null, "なし"), React.createElement("span", null, "サブの武器のわざを1つ使える")), subShut ? null : myW.filter(w => !eq.wpn || w.uid !== eq.wpn.uid).length ? React.createElement("div", {
    className: "mhqg-grid"
  }, myW.filter(w => !eq.wpn || w.uid !== eq.wpn.uid).map(w => React.createElement(BeatQuestWeaponTile, {
    key: w.uid,
    "data-beat-quest-gear-weapon": w.uid,
    w: w,
    on: !!subCur && subCur.w.uid === w.uid,
    onClick: () => subTo(w.uid, subCur ? subCur.s : 'n')
  }))) : React.createElement("p", {
    className: "mhqg-none"
  }, "このモンスターの武器はまだ無い。クエストの戦利品で手に入る")) : pick === 'weapon' && gc ? React.createElement(BeatQuestWeaponWindow, {
    key: key,
    cur: eq.wpn || null,
    list: myW,
    stats: stats,
    onClose: clearPick,
    statsOf: uid => bqgStatsOf(m, beatQuestMemberEquipFx({
      ...baseGear,
      wield: {
        ...(baseGear.wield || {}),
        [key]: uid
      }
    }, key, m.sp, lvM).fx),
    onForge: forgeOpen ? uid => {
      setWforge({
        uid,
        from: 'loadout'
      });
      setView('wforge');
    } : null,
    onWield: wieldTo,
    onTechSet: () => setWeaponTechOpen(true)
  }) : pick && pickSlotDef ? React.createElement("div", {
    className: "mhqg-pick",
    "data-beat-quest-gear-pick": pick
  }, React.createElement("div", {
    className: "tools"
  }, React.createElement("b", null, pickSlotDef.name, "を選ぶ"), pick === 'weapon' && eq.wpn && forgeOpen ? React.createElement(ChipButton, {
    "data-beat-quest-gear-wforge": true,
    onClick: () => {
      setWforge({
        uid: eq.wpn.uid,
        from: 'loadout'
      });
      setView('wforge');
    }
  }, "強化") : null, pick === 'weapon' && eq.wpn ? React.createElement(ChipButton, {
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
    className: `mhqg-now wpn r${eq.wpn.rarity}`
  }, React.createElement("b", null, beatQuestWeaponTierName(eq.wpn), React.createElement("small", null, beatQuestWeaponSubName(eq.wpn))), React.createElement("span", {
    className: "lean",
    "data-beat-quest-gear-lean": true
  }, bqgStatCaption(beatQuestWeaponLeanText(eq.wpn.form))), React.createElement("span", null, beatQuestWeaponActiveTechs(eq.wpn).map(t => t.name).join('・'))) : React.createElement("div", {
    className: `mhqg-now${pickCur ? ` r${pickCur.rarity}` : ''}`
  }, React.createElement("b", null, pickCur ? pickCur.name : 'なし'), React.createElement("span", null, pickCur ? bqgStatCaption(pickCur.gain) : '—'), React.createElement("span", {
    className: "cost"
  }, pickCur && pickCur.cost ? bqgStatCaption(pickCur.cost) : '')), pick === 'weapon' && eq.wpn && beatQuestWeaponActiveTechs(eq.wpn).length ? React.createElement("div", {
    className: "tools"
  }, React.createElement(ChipButton, {
    "data-beat-quest-gear-tech-set": true,
    onClick: () => setWeaponTechOpen(true)
  }, "技セット"), React.createElement("small", null, "武器の技を選んで戦いに持っていこう")) : null, pick === 'weapon' && gc && myW.length ? React.createElement("div", {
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
  }))) : pick === 'weapon' && gc && myW.length ? null : React.createElement("p", {
    className: "mhqg-none"
  }, "この枠の装備はまだ無い。クエストの戦利品で手に入る")) : useAdventure ? React.createElement("div", {
    className: "mhqg-ft mhqg-equip-hint"
  }, React.createElement("span", null, "防具とアクセサリーの枠を押すと、装備を見比べられます。")) : React.createElement("div", {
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
  }, "おすすめで付ける"))), detailNode, weaponTechOpen && eq.wpn ? React.createElement(BeatQuestTechSheet, {
    party: {
      ...party,
      members: [m]
    },
    equip: beatQuestEquipOf(st),
    onClose: () => setWeaponTechOpen(false)
  }) : null);
};
