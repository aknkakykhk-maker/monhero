// ビートクエストの装備まわりの画面(r1211-038・公開の印 BEAT_QUEST_RELEASE は切ったまま)
//  ・装備の絵 BeatQuestGearIcon … 絵のファイルを持たず、形(FORMS)× 素材の色(MATS)を組み合わせて SVG で描く。
//    土台は最終で約300種類(r1211-038 追記)。足すときは BEAT_QUEST_GEAR_LOOKS に [形, 素材, 差し色] を1行足すだけ
//  ・付け替え(1体の4枠)・持ち物の一覧・装備の詳細(今の物との比べ)BeatQuestGearScreen
// 計算と保存の形は 39-beat-quest-turn.jsx、保存の窓口は 80-screen-rhythm-quest.jsx(BEAT_QUEST_STORE)

// ── 装備の絵(SVG・64×64 の升に描く) ──
// 形は「部品の並び」で書く。色は素材の色の役で指す: a 主 / b 副(濃い側)/ c 差し色 / m 金具・淡い所 / k 濃い線 / w 白
const BQG_INK = '#2b1a10';
const BQG_MATS = Object.freeze({
  wood: { a: '#cf9152', b: '#8f5d2c', m: '#ecd9a8' }, iron: { a: '#cdd6e6', b: '#8794ae', m: '#f2c44c' },
  gold: { a: '#f7cb48', b: '#d6951a', m: '#fff3b8' }, silver: { a: '#e8edf6', b: '#a7b3ca', m: '#ffffff' },
  leaf: { a: '#72c76e', b: '#3f9150', m: '#fff2c9' }, red: { a: '#ea5a51', b: '#b3332f', m: '#f7cb48' },
  dark: { a: '#51456e', b: '#2e2644', m: '#f2c44c' }, sky: { a: '#93d6ff', b: '#4d9fe2', m: '#ffffff' },
  bone: { a: '#f5f0e5', b: '#cdc4b1', m: '#f2c44c' }, stone: { a: '#adb2bf', b: '#787e90', m: '#ecd9a8' },
  leather: { a: '#bd7c42', b: '#885326', m: '#f2c44c' }, pink: { a: '#ffb5c9', b: '#ee7c9e', m: '#fff3b8' },
  orange: { a: '#ffa24a', b: '#de711b', m: '#fff3b8' }, violet: { a: '#b993ff', b: '#7c54d6', m: '#f2c44c' },
});
const BQG_ACCENTS = Object.freeze({ green: '#58b45a', red: '#e5483f', blue: '#3f78e0', gold: '#f2c44c', violet: '#a66bff', sky: '#59b9ff', white: '#ffffff', pink: '#ff8fb0', dark: '#2b1a10' });
// 部品: P 面 / C 丸 / R 角丸の四角 / L 線(濃い縁つき)/ H 照り(白い細い線)/ D 影(濃い面)
const bqP = (d, f, o) => ({ t: 'p', d, f, ...(o || {}) });
const bqC = (cx, cy, r, f, o) => ({ t: 'c', cx, cy, r, f, ...(o || {}) });
const bqR = (x, y, w, h, rx, f, o) => ({ t: 'r', x, y, w, h, rx, f, ...(o || {}) });
const bqL = (d, f, w, o) => ({ t: 'l', d, f, w, ...(o || {}) });
const bqH = (d, o) => ({ t: 'h', d, ...(o || {}) });
const bqRing = (cx, cy, r1, r2) => `M${cx} ${cy - r1}a${r1} ${r1} 0 1 0 .01 0ZM${cx} ${cy - r2}a${r2} ${r2} 0 1 0 .01 0Z`;
const bqStar = (cx, cy, r1, r2, n = 5) => { let d = ''; for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = (Math.PI * i) / n - Math.PI / 2; d += `${i ? 'L' : 'M'}${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`; } return `${d}Z`; };
const BQG_ROT = 'rotate(40 32 32)';
// 形の表。rot … 全体を右上がりに傾ける(長い物)
const BQG_FORMS = Object.freeze({
  sword: { rot: 1, s: [bqP('M32 2L39 11V41H25V11Z', 'a'), bqH('M29.5 13V38'), bqR(17, 40, 30, 6, 3, 'c'), bqR(28.5, 46, 7, 10, 2, 'b'), bqC(32, 59, 4, 'm')] },
  dagger: { rot: 1, s: [bqP('M32 8C41 17 41 30 37 41H27C27 29 27 17 32 8Z', 'a'), bqH('M31 16C30 24 30 32 30.5 38'), bqR(21, 40, 22, 5, 2.5, 'm'), bqR(28.5, 45, 7, 11, 2, 'b'), bqC(32, 58, 3.5, 'c')] },
  axe: { rot: 1, s: [bqR(29.5, 8, 5, 52, 2.5, 'b'), bqP('M34 9C49 6 58 18 55 33C47 28 41 28 34 31Z', 'a'), bqH('M38 13C46 12 51 18 51 26'), bqR(27.5, 13, 9, 5, 2, 'c'), bqR(27.5, 23, 9, 5, 2, 'c')] },
  mallet: { rot: 1, s: [bqR(29.5, 22, 5, 40, 2.5, 'b'), bqR(11, 5, 42, 21, 7, 'a'), bqR(17, 5, 6, 21, 0, 'c'), bqR(41, 5, 6, 21, 0, 'c'), bqH('M26 10H38')] },
  fork: { rot: 1, s: [bqR(30, 24, 4, 38, 2, 'b'), bqP('M21 3V16C21 26 43 26 43 16V3H37V15C37 20 27 20 27 15V3Z', 'a'), bqH('M24 5V15'), bqR(26.5, 24, 11, 5, 2, 'c')] },
  rod: { rot: 1, s: [bqR(29.5, 12, 5, 40, 2.5, 'a'), bqH('M31 18V46'), bqC(32, 9, 7.5, 'm'), bqL('M27 10H37', 'k', 1.5, { bare: 1 }), bqC(32, 55, 7.5, 'm'), bqL('M27 56H37', 'k', 1.5, { bare: 1 })] },
  sticks: { s: [bqR(29, 8, 6, 46, 3, 'a', { tr: 'rotate(28 32 32)' }), bqR(29, 8, 6, 46, 3, 'a', { tr: 'rotate(-28 32 32)' }), bqC(42.3, 12.6, 6, 'c'), bqC(21.7, 12.6, 6, 'c'), bqH('M40.5 10.5a3 3 0 0 1 3 0')] },
  bow: { s: [bqL('M22 6Q56 32 22 58', 'a', 6), bqL('M22 6V58', 'm', 1.5, { bare: 1 }), bqL('M8 32H44', 'b', 3), bqP('M42 25L57 32L42 39Z', 'c'), bqL('M37 26.5Q39.5 32 37 37.5', 'c', 7)] },
  gauntlet: { s: [bqR(19, 45, 28, 14, 4, 'b'), bqP('M18 22C18 12 26 7 35 7C45 7 51 14 51 24V38H18Z', 'a'), bqP('M18 26C11 26 9 33 13 38H18Z', 'a'), bqC(25, 18, 3.2, 'm'), bqC(33.5, 15, 3.2, 'm'), bqC(42, 17.5, 3.2, 'm'), bqR(15, 36, 38, 10, 3, 'c'), bqH('M24 28H44')] },
  pouch: { s: [bqL('M32 15C22 0 42 0 32 15', 'c', 2.5), bqP('M20 16H44L48 56Q32 61 16 56Z', 'a'), bqR(18.5, 14, 27, 7, 3, 'b'), bqR(26, 27, 12, 21, 2.5, 'm'), bqC(32, 17.5, 3, 'c'), bqH('M21 26L19.5 50')] },
  kite: { s: [bqP('M32 4L55 12V30C55 45 44 55 32 60C20 55 9 45 9 30V12Z', 'a'), bqP('M32 13L47 18V30C47 40 40 47 32 51C24 47 17 40 17 30V18Z', 'b'), bqC(32, 30, 6.5, 'c'), bqH('M14 16L30 10')] },
  round: { s: [bqC(32, 32, 27, 'a'), bqC(32, 32, 19, 'b'), bqC(32, 32, 7, 'c'), bqC(32, 9.5, 2.2, 'm'), bqC(32, 54.5, 2.2, 'm'), bqC(9.5, 32, 2.2, 'm'), bqC(54.5, 32, 2.2, 'm'), bqH('M13 22A22 22 0 0 1 24 12')] },
  flower: { s: [bqL('M32 36V60', 'g', 4), bqP('M32 52C24 52 18 46 18 42C26 42 32 46 32 52Z', 'g'), bqP('M32 54C40 54 46 48 46 44C38 44 32 48 32 54Z', 'g'), ...[0, 1, 2, 3, 4].map((i) => bqC(32 + 11.5 * Math.sin((i * 2 * Math.PI) / 5), 24 - 11.5 * Math.cos((i * 2 * Math.PI) / 5), 9, 'a')), bqC(32, 24, 7, 'c')] },
  bell: { s: [bqL('M32 3V14', 'c', 3), bqR(27.5, 12, 9, 7, 2.5, 'm'), bqC(32, 37, 21, 'a'), bqL('M17 41H47', 'k', 3, { bare: 1 }), bqC(32, 48, 3.2, 'k', { flat: 1 }), bqH('M17 29A16 16 0 0 1 28 19')] },
  pendant: { s: [bqL('M12 5Q32 32 52 5', 'm', 2.5), bqC(32, 39, 19, 'a'), bqL('M32 39m-9 0a9 9 0 1 1 9 9a5.5 5.5 0 1 1 -5.5 -5.5', 'c', 3, { bare: 1 }), bqH('M19 31A15 15 0 0 1 27 24')] },
  moon: { s: [bqP('M41 5A27 27 0 1 0 56 45A21 21 0 1 1 41 5Z', 'a'), bqC(43, 29, 6.5, 'c'), bqH('M14 24A20 20 0 0 1 24 12'), bqP(bqStar(52, 14, 5, 2, 4), 'm')] },
  acorn: { s: [bqL('M32 6L20 26M32 6L44 26M32 6V40', 'c', 2.5), ...[[20, 30], [44, 30], [32, 44]].flatMap(([x, y]) => [bqP(`M${x - 8} ${y}C${x - 8} ${y + 15} ${x + 8} ${y + 15} ${x + 8} ${y}Z`, 'a'), bqP(`M${x - 10} ${y + 1}A10 8 0 0 1 ${x + 10} ${y + 1}Z`, 'b')])] },
  feathers: { s: [bqP('M32 4C43 15 43 38 32 52C21 38 21 15 32 4Z', 'a', { tr: 'rotate(-22 32 52)' }), bqP('M32 4C43 15 43 38 32 52C21 38 21 15 32 4Z', 'a', { tr: 'rotate(22 32 52)' }), bqL('M32 52L20 12', 'b', 1.5, { bare: 1 }), bqL('M32 52L44 12', 'b', 1.5, { bare: 1 }), bqC(32, 53, 6, 'c')] },
  vest: { s: [bqP('M18 7H26Q32 16 38 7H46L55 20L48 27V57H16V27L9 20Z', 'a'), bqR(16, 44, 32, 6, 0, 'b'), bqR(27.5, 42.5, 9, 9, 2, 'm'), bqH('M21 28V40')] },
  ring: { s: [bqP(bqRing(32, 41, 18, 11), 'm', { even: 1 }), bqR(22, 4, 20, 20, 5, 'c'), bqC(28, 10, 1.8, 'w', { flat: 1 }), bqC(36, 18, 1.8, 'w', { flat: 1 }), bqC(32, 14, 1.8, 'w', { flat: 1 })] },
  horn: { s: [bqP('M7 45C7 26 26 11 57 7C53 28 40 49 20 55Z', 'a'), bqP('M7 45C11 40 20 44 20 55C13 55 7 51 7 45Z', 'b'), bqL('M35 15C41 22 45 30 45 39', 'm', 4), bqH('M14 36C20 26 30 19 40 15')] },
  mask: { s: [bqP('M14 17L5 2L25 10Z', 'c'), bqP('M50 17L59 2L39 10Z', 'c'), bqP('M9 14H55V32C55 49 43 58 32 61C21 58 9 49 9 32Z', 'a'), bqP('M15 28Q22 23 28 30Q22 34 15 28Z', 'k', { flat: 1 }), bqP('M49 28Q42 23 36 30Q42 34 49 28Z', 'k', { flat: 1 }), bqL('M32 38V49', 'c', 3, { bare: 1 }), bqL('M19 42L24 46M45 42L40 46', 'c', 2.5, { bare: 1 })] },
  ribbon: { s: [bqP('M28 30L17 59L32 49Z', 'b'), bqP('M36 30L47 59L32 49Z', 'b'), bqP('M32 26L5 9V43Z', 'a'), bqP('M32 26L59 9V43Z', 'a'), bqR(25, 19, 14, 14, 4.5, 'c'), bqH('M9 16V34'), bqH('M55 16V34')] },
  earring: { s: [...[19, 45].flatMap((x) => [bqP(bqRing(x, 13, 10.5, 5), 'm', { even: 1 }), bqP(`M${x} 24C${x + 10} 37 ${x + 8} 53 ${x} 53C${x - 8} 53 ${x - 10} 37 ${x} 24Z`, 'a'), bqH(`M${x - 3} 34C${x - 4.5} 40 ${x - 4} 45 ${x - 2} 48`)])] },
  crown: { s: [bqP('M7 52V20L20 34L30 9L40 30L45 25L52 38L43 44L48 52Z', 'a'), bqR(7, 45, 38, 8, 2, 'b'), bqC(22, 49, 3.5, 'c'), bqC(30, 12, 3, 'c'), bqH('M11 28V42')] },
  wreath: { s: [bqP(bqRing(32, 34, 24, 15), 'g', { even: 1 }), ...[0, 1, 2, 3, 4, 5].flatMap((i) => { const x = 32 + 19.5 * Math.sin((i * Math.PI) / 3), y = 34 - 19.5 * Math.cos((i * Math.PI) / 3); return [bqC(x, y, 7, i % 2 ? 'c' : 'a'), bqC(x, y, 2.5, 'm', { flat: 1 })]; })] },
  scarf: { s: [bqP('M36 22C50 30 52 44 59 52L46 58C42 46 36 38 29 28Z', 'b'), bqP('M8 14C22 7 42 7 56 14L51 30C40 23 24 23 13 30Z', 'a'), bqL('M17 18C27 14 37 14 47 18', 'c', 2.5, { bare: 1 }), bqL('M44 40L52 37', 'c', 2.5, { bare: 1 })] },
  bangle: { s: [bqP(bqRing(32, 32, 26, 16), 'a', { even: 1 }), bqL('M13 22A22 22 0 0 1 24 12', 'w', 2.5, { bare: 1, op: 0.5 }), bqC(32, 11, 3.5, 'c'), bqC(11, 32, 3.5, 'c'), bqC(53, 32, 3.5, 'c'), bqC(32, 53, 3.5, 'c')] },
  brooch: { s: [bqP(bqStar(32, 33, 28, 12), 'a'), bqC(32, 34, 8, 'c'), bqH('M29 31a4 4 0 0 1 4 -2')] },
  twinbell: { s: [...[[19, -12], [45, 12]].flatMap(([x, r]) => [bqR(x - 3, 4, 6, 26, 3, 'b', { tr: `rotate(${r} ${x} 36)` }), bqP(`M${x - 11} 42C${x - 11} 24 ${x + 11} 24 ${x + 11} 42L${x + 14} 49H${x - 14}Z`, 'a', { tr: `rotate(${r} ${x} 36)` }), bqC(x, 52, 3.5, 'c', { tr: `rotate(${r} ${x} 36)` })])] },
  notestaff: { rot: 1, s: [bqR(30, 20, 4, 42, 2, 'b'), bqP(bqRing(32, 13, 12, 6), 'a', { even: 1 }), bqC(32, 13, 3.6, 'c'), bqR(27, 26, 10, 5, 2, 'm')] },
  wing: { s: [bqP('M55 5C30 5 9 22 7 47L16 57C22 50 30 51 34 45C41 43 45 37 46 31C53 25 57 16 55 5Z', 'a'), bqL('M16 56C24 40 36 24 51 9', 'b', 2.5, { bare: 1 }), bqL('M34 45C36 38 40 31 46 31M24 50C27 44 31 41 34 45', 'b', 1.5, { bare: 1 }), bqH('M14 40C18 26 30 14 46 9')] },
  baton: { rot: 1, s: [bqR(29.5, 8, 5, 38, 2.5, 'a'), bqP('M32 40C41 43 43 57 32 62C21 57 23 43 32 40Z', 'b'), bqH('M28.5 47C27.5 51 28.5 55 30.5 57'), bqP(bqStar(32, 8, 9, 3.8), 'c')] },
  glass: { s: [bqP('M16 12H48C48 24 36 28 36 32C36 36 48 40 48 52H16C16 40 28 36 28 32C28 28 16 24 16 12Z', 'w'), bqP('M20 13H44C44 20 38 24 34 27H30C26 24 20 20 20 13Z', 'c', { flat: 1 }), bqC(32, 37, 1.6, 'c', { flat: 1 }), bqC(32, 43, 1.6, 'c', { flat: 1 }), bqR(11, 5, 42, 8, 3, 'a'), bqR(11, 51, 42, 8, 3, 'a')] },
  metronome: { s: [bqP('M24 5H40L51 55H13Z', 'a'), bqP('M27 12H37L44 47H20Z', 'm'), bqL('M32 47L41 14', 'k', 2.5, { bare: 1 }), bqR(35, 22, 8, 6, 2, 'c', { tr: 'rotate(15 39 25)' }), bqR(10, 52, 44, 8, 3, 'b')] },
  bookmark: { s: [bqL('M32 44V60', 'c', 3.5), bqP('M19 4H45V52L32 43L19 52Z', 'a'), bqL('M24 14H40M24 20H40M24 26H40', 'b', 1.5, { bare: 1 }), bqC(29, 35, 3.2, 'k', { flat: 1 }), bqL('M32 35V26', 'k', 2, { bare: 1 })] },
  leafflute: { s: [bqP('M7 41C13 18 40 7 59 9C55 31 36 51 14 51Z', 'a'), bqL('M12 47C26 32 40 20 56 12', 'b', 2.5, { bare: 1 }), bqC(12, 45, 6.5, 'b'), bqH('M16 32C22 22 32 16 44 13')] },
  drum: { s: [bqP('M11 22V44A21 9 0 0 0 53 44V22Z', 'a'), bqL('M11 30L20 46L29 32L38 48L46 32L53 44', 'c', 2.5, { bare: 1 }), bqP('M11 22A21 9 0 0 0 53 22A21 9 0 0 0 11 22Z', 'm'), bqH('M20 21A14 5 0 0 1 34 17')] },
  castanet: { s: [bqP('M9 37C9 57 55 57 55 37Z', 'b', { tr: 'rotate(8 32 37)' }), bqP('M9 31C9 9 55 9 55 31Z', 'a', { tr: 'rotate(-10 32 31)' }), bqC(32, 16, 4, 'c', { tr: 'rotate(-10 32 31)' }), bqH('M16 24C20 16 28 13 36 13', { tr: 'rotate(-10 32 31)' })] },
});
// 土台 → [形, 素材, 差し色]。第1章の40個(docs/progress/beat-quest-gear-ui-2026-12-12/GEAR-BASES.md)。まだ中身の無い土台も絵は先に決めてある
const BEAT_QUEST_GEAR_LOOKS = Object.freeze({
  plain_sword: ['sword', 'wood', 'green'], combo_gauntlet: ['gauntlet', 'leather', 'red'], drum_stick: ['sticks', 'wood', 'red'], string_bow: ['bow', 'wood', 'violet'], village_mallet: ['mallet', 'wood', 'white'],
  stone_axe: ['axe', 'stone', 'green'], iron_sword: ['sword', 'iron', 'blue'], hunter_dagger: ['dagger', 'iron', 'red'], fork_spear: ['fork', 'silver', 'sky'], bell_rod: ['rod', 'red', 'gold'],
  plain_charm: ['pouch', 'leaf', 'white'], heavy_shield: ['kite', 'iron', 'gold'], heal_flower: ['flower', 'bone', 'gold'], bell_charm: ['bell', 'gold', 'red'], stone_pendant: ['pendant', 'stone', 'sky'],
  sailor_vest: ['vest', 'iron', 'sky'], reef_shield: ['kite', 'stone', 'blue'],
  moon_charm: ['moon', 'silver', 'blue'], wood_shield: ['round', 'wood', 'green'], acorn_charm: ['acorn', 'wood', 'red'], feather_charm: ['feathers', 'bone', 'sky'], leather_vest: ['vest', 'leather', 'gold'],
  gamble_ring: ['ring', 'gold', 'red'], mu_horn: ['horn', 'dark', 'violet'], cursed_mask: ['mask', 'bone', 'violet'], ribbon: ['ribbon', 'red', 'gold'], earring: ['earring', 'sky', 'gold'],
  crown_shard: ['crown', 'gold', 'red'], flower_crown: ['wreath', 'pink', 'white'], traveler_scarf: ['scarf', 'orange', 'white'], wood_bangle: ['bangle', 'wood', 'green'], star_brooch: ['brooch', 'gold', 'blue'],
  twin_bell: ['twinbell', 'gold', 'red'], hold_staff: ['notestaff', 'wood', 'blue'], flick_wing: ['wing', 'sky', 'white'], conductor_baton: ['baton', 'silver', 'gold'], reverse_glass: ['glass', 'gold', 'violet'],
  metronome: ['metronome', 'wood', 'red'], kiki_ribbon_n: ['ribbon', 'pink', 'white'], kiki_ribbon_u: ['ribbon', 'pink', 'sky'], kiki_ribbon_r: ['ribbon', 'pink', 'violet'], kiki_ribbon_l: ['ribbon', 'pink', 'gold'], score_mark: ['bookmark', 'bone', 'red'], grass_flute: ['leafflute', 'leaf', 'gold'], small_drum: ['drum', 'red', 'gold'], castanet: ['castanet', 'red', 'blue'],
});
const bqgShape = (sh, i, pal) => {
  const fill = sh.f === 'k' ? BQG_INK : sh.f === 'w' ? '#f7f4ec' : sh.f === 'g' ? '#58b45a' : pal[sh.f] || pal.a;
  const line = sh.flat ? {} : { stroke: BQG_INK, strokeWidth: 2.6, strokeLinejoin: 'round' };
  const tr = sh.tr ? { transform: sh.tr } : {};
  if (sh.t === 'p') return <path key={i} d={sh.d} fill={fill} {...(sh.even ? { fillRule: 'evenodd' } : {})} {...line} {...tr} />;
  if (sh.t === 'c') return <circle key={i} cx={sh.cx} cy={sh.cy} r={sh.r} fill={fill} {...line} {...tr} />;
  if (sh.t === 'r') return <rect key={i} x={sh.x} y={sh.y} width={sh.w} height={sh.h} rx={sh.rx} fill={fill} {...line} {...tr} />;
  if (sh.t === 'h') return <path key={i} d={sh.d} fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="2.4" strokeLinecap="round" {...tr} />;
  return (
    <g key={i} {...tr} fill="none" strokeLinecap="round" strokeLinejoin="round">
      {sh.bare ? null : <path d={sh.d} stroke={BQG_INK} strokeWidth={sh.w + 4} />}
      <path d={sh.d} stroke={fill} strokeWidth={sh.w} {...(sh.op ? { strokeOpacity: sh.op } : {})} />
    </g>
  );
};
// 装備の絵。baseId … 土台の id。知らない id は袋の形で出す(絵が無くて崩れない)
const BeatQuestGearIcon = ({ baseId, look: lookIn = null, className = '', style }) => {
  const look = lookIn || BEAT_QUEST_GEAR_LOOKS[baseId] || ['pouch', 'stone', 'white'];
  const form = BQG_FORMS[look[0]] || BQG_FORMS.pouch;
  const pal = { ...(BQG_MATS[look[1]] || BQG_MATS.stone), c: BQG_ACCENTS[look[2]] || BQG_ACCENTS.gold };
  return (
    <svg className={className} style={style} viewBox="-2 -2 68 68" aria-hidden="true" focusable="false">
      <g transform={form.rot ? BQG_ROT : undefined}>{form.s.map((sh, i) => bqgShape(sh, i, pal))}</g>
    </svg>
  );
};

// 防具・アクセの絵(チャッピーの絵・台帳 r1217-004・r1217-009): 品の形(BEAT_QUEST_ARMOR_FORM_OF・39-beat-gear-common.jsx)× 位(装備ランク Ⅰ〜Ⅹ)で引く。
//   レア度は札の枠の色と光で見せる(武器と同じ)。Ⅰ〜Ⅳ は前のレア度の4枚(ファイル名 -N・-U・-R・-L のまま)、Ⅴ〜Ⅹ は 12/17 に届いた120枚(-t05〜-t10)
//   Ⅺ〜ⅩⅣ は -t11〜-t14(12/19 コーデックス3の80枚・原本 received/bq-armor-t11-t14-6〜10.png)
//   images/beat-quest-armor/<枠>-<形>-<N|U|R|L|t05〜t10>.webp(切り分け: tools/art/beat-quest-armor-cut.py・原本 tools/art-sources/beat-quest-armor/received/)
//   形の無い品・絵が読めない時は今の SVG(BeatQuestGearIcon)に戻す
const BQG_ARMOR_ART = Object.freeze({
  'arm-gauntlet': Object.freeze(['images/beat-quest-armor/arm-gauntlet-N.webp', 'images/beat-quest-armor/arm-gauntlet-U.webp', 'images/beat-quest-armor/arm-gauntlet-R.webp', 'images/beat-quest-armor/arm-gauntlet-L.webp', 'images/beat-quest-armor/arm-gauntlet-t05.webp', 'images/beat-quest-armor/arm-gauntlet-t06.webp', 'images/beat-quest-armor/arm-gauntlet-t07.webp', 'images/beat-quest-armor/arm-gauntlet-t08.webp', 'images/beat-quest-armor/arm-gauntlet-t09.webp', 'images/beat-quest-armor/arm-gauntlet-t10.webp', 'images/beat-quest-armor/arm-gauntlet-t11.webp', 'images/beat-quest-armor/arm-gauntlet-t12.webp', 'images/beat-quest-armor/arm-gauntlet-t13.webp', 'images/beat-quest-armor/arm-gauntlet-t14.webp', 'images/beat-quest-armor/arm-gauntlet-t15.webp', 'images/beat-quest-armor/arm-gauntlet-t16.webp']),
  'arm-bangle': Object.freeze(['images/beat-quest-armor/arm-bangle-N.webp', 'images/beat-quest-armor/arm-bangle-U.webp', 'images/beat-quest-armor/arm-bangle-R.webp', 'images/beat-quest-armor/arm-bangle-L.webp', 'images/beat-quest-armor/arm-bangle-t05.webp', 'images/beat-quest-armor/arm-bangle-t06.webp', 'images/beat-quest-armor/arm-bangle-t07.webp', 'images/beat-quest-armor/arm-bangle-t08.webp', 'images/beat-quest-armor/arm-bangle-t09.webp', 'images/beat-quest-armor/arm-bangle-t10.webp', 'images/beat-quest-armor/arm-bangle-t11.webp', 'images/beat-quest-armor/arm-bangle-t12.webp', 'images/beat-quest-armor/arm-bangle-t13.webp', 'images/beat-quest-armor/arm-bangle-t14.webp', 'images/beat-quest-armor/arm-bangle-t15.webp', 'images/beat-quest-armor/arm-bangle-t16.webp']),
  'arm-ring': Object.freeze(['images/beat-quest-armor/arm-ring-N.webp', 'images/beat-quest-armor/arm-ring-U.webp', 'images/beat-quest-armor/arm-ring-R.webp', 'images/beat-quest-armor/arm-ring-L.webp', 'images/beat-quest-armor/arm-ring-t05.webp', 'images/beat-quest-armor/arm-ring-t06.webp', 'images/beat-quest-armor/arm-ring-t07.webp', 'images/beat-quest-armor/arm-ring-t08.webp', 'images/beat-quest-armor/arm-ring-t09.webp', 'images/beat-quest-armor/arm-ring-t10.webp', 'images/beat-quest-armor/arm-ring-t11.webp', 'images/beat-quest-armor/arm-ring-t12.webp', 'images/beat-quest-armor/arm-ring-t13.webp', 'images/beat-quest-armor/arm-ring-t14.webp', 'images/beat-quest-armor/arm-ring-t15.webp', 'images/beat-quest-armor/arm-ring-t16.webp']),
  'arm-band': Object.freeze(['images/beat-quest-armor/arm-band-N.webp', 'images/beat-quest-armor/arm-band-U.webp', 'images/beat-quest-armor/arm-band-R.webp', 'images/beat-quest-armor/arm-band-L.webp', 'images/beat-quest-armor/arm-band-t05.webp', 'images/beat-quest-armor/arm-band-t06.webp', 'images/beat-quest-armor/arm-band-t07.webp', 'images/beat-quest-armor/arm-band-t08.webp', 'images/beat-quest-armor/arm-band-t09.webp', 'images/beat-quest-armor/arm-band-t10.webp', 'images/beat-quest-armor/arm-band-t11.webp', 'images/beat-quest-armor/arm-band-t12.webp', 'images/beat-quest-armor/arm-band-t13.webp', 'images/beat-quest-armor/arm-band-t14.webp', 'images/beat-quest-armor/arm-band-t15.webp', 'images/beat-quest-armor/arm-band-t16.webp']),
  'arm-armband': Object.freeze(['images/beat-quest-armor/arm-armband-N.webp', 'images/beat-quest-armor/arm-armband-U.webp', 'images/beat-quest-armor/arm-armband-R.webp', 'images/beat-quest-armor/arm-armband-L.webp']),
  'arm-fingerless': Object.freeze(['images/beat-quest-armor/arm-fingerless-N.webp', 'images/beat-quest-armor/arm-fingerless-U.webp', 'images/beat-quest-armor/arm-fingerless-R.webp', 'images/beat-quest-armor/arm-fingerless-L.webp']),
  'inst-twinbell': Object.freeze(['images/beat-quest-armor/inst-twinbell-N.webp', 'images/beat-quest-armor/inst-twinbell-U.webp', 'images/beat-quest-armor/inst-twinbell-R.webp', 'images/beat-quest-armor/inst-twinbell-L.webp']),
  'inst-fork': Object.freeze(['images/beat-quest-armor/inst-fork-N.webp', 'images/beat-quest-armor/inst-fork-U.webp', 'images/beat-quest-armor/inst-fork-R.webp', 'images/beat-quest-armor/inst-fork-L.webp']),
  'charm-feathercharm': Object.freeze(['images/beat-quest-armor/charm-feathercharm-N.webp', 'images/beat-quest-armor/charm-feathercharm-U.webp', 'images/beat-quest-armor/charm-feathercharm-R.webp', 'images/beat-quest-armor/charm-feathercharm-L.webp']),
  'chest-towershield': Object.freeze(['images/beat-quest-armor/chest-towershield-N.webp', 'images/beat-quest-armor/chest-towershield-U.webp', 'images/beat-quest-armor/chest-towershield-R.webp', 'images/beat-quest-armor/chest-towershield-L.webp']),
  'arm-tool': Object.freeze(['images/beat-quest-armor/arm-tool-N.webp', 'images/beat-quest-armor/arm-tool-U.webp', 'images/beat-quest-armor/arm-tool-R.webp', 'images/beat-quest-armor/arm-tool-L.webp', 'images/beat-quest-armor/arm-tool-t05.webp', 'images/beat-quest-armor/arm-tool-t06.webp', 'images/beat-quest-armor/arm-tool-t07.webp', 'images/beat-quest-armor/arm-tool-t08.webp', 'images/beat-quest-armor/arm-tool-t09.webp', 'images/beat-quest-armor/arm-tool-t10.webp', 'images/beat-quest-armor/arm-tool-t11.webp', 'images/beat-quest-armor/arm-tool-t12.webp', 'images/beat-quest-armor/arm-tool-t13.webp', 'images/beat-quest-armor/arm-tool-t14.webp', 'images/beat-quest-armor/arm-tool-t15.webp', 'images/beat-quest-armor/arm-tool-t16.webp']),
  'chest-shield': Object.freeze(['images/beat-quest-armor/chest-shield-N.webp', 'images/beat-quest-armor/chest-shield-U.webp', 'images/beat-quest-armor/chest-shield-R.webp', 'images/beat-quest-armor/chest-shield-L.webp', 'images/beat-quest-armor/chest-shield-t05.webp', 'images/beat-quest-armor/chest-shield-t06.webp', 'images/beat-quest-armor/chest-shield-t07.webp', 'images/beat-quest-armor/chest-shield-t08.webp', 'images/beat-quest-armor/chest-shield-t09.webp', 'images/beat-quest-armor/chest-shield-t10.webp', 'images/beat-quest-armor/chest-shield-t11.webp', 'images/beat-quest-armor/chest-shield-t12.webp', 'images/beat-quest-armor/chest-shield-t13.webp', 'images/beat-quest-armor/chest-shield-t14.webp', 'images/beat-quest-armor/chest-shield-t15.webp', 'images/beat-quest-armor/chest-shield-t16.webp']),
  'chest-vest': Object.freeze(['images/beat-quest-armor/chest-vest-N.webp', 'images/beat-quest-armor/chest-vest-U.webp', 'images/beat-quest-armor/chest-vest-R.webp', 'images/beat-quest-armor/chest-vest-L.webp', 'images/beat-quest-armor/chest-vest-t05.webp', 'images/beat-quest-armor/chest-vest-t06.webp', 'images/beat-quest-armor/chest-vest-t07.webp', 'images/beat-quest-armor/chest-vest-t08.webp', 'images/beat-quest-armor/chest-vest-t09.webp', 'images/beat-quest-armor/chest-vest-t10.webp', 'images/beat-quest-armor/chest-vest-t11.webp', 'images/beat-quest-armor/chest-vest-t12.webp', 'images/beat-quest-armor/chest-vest-t13.webp', 'images/beat-quest-armor/chest-vest-t14.webp', 'images/beat-quest-armor/chest-vest-t15.webp', 'images/beat-quest-armor/chest-vest-t16.webp']),
  'chest-mantle': Object.freeze(['images/beat-quest-armor/chest-mantle-N.webp', 'images/beat-quest-armor/chest-mantle-U.webp', 'images/beat-quest-armor/chest-mantle-R.webp', 'images/beat-quest-armor/chest-mantle-L.webp', 'images/beat-quest-armor/chest-mantle-t05.webp', 'images/beat-quest-armor/chest-mantle-t06.webp', 'images/beat-quest-armor/chest-mantle-t07.webp', 'images/beat-quest-armor/chest-mantle-t08.webp', 'images/beat-quest-armor/chest-mantle-t09.webp', 'images/beat-quest-armor/chest-mantle-t10.webp', 'images/beat-quest-armor/chest-mantle-t11.webp', 'images/beat-quest-armor/chest-mantle-t12.webp', 'images/beat-quest-armor/chest-mantle-t13.webp', 'images/beat-quest-armor/chest-mantle-t14.webp', 'images/beat-quest-armor/chest-mantle-t15.webp', 'images/beat-quest-armor/chest-mantle-t16.webp']),
  'chest-pendant': Object.freeze(['images/beat-quest-armor/chest-pendant-N.webp', 'images/beat-quest-armor/chest-pendant-U.webp', 'images/beat-quest-armor/chest-pendant-R.webp', 'images/beat-quest-armor/chest-pendant-L.webp', 'images/beat-quest-armor/chest-pendant-t05.webp', 'images/beat-quest-armor/chest-pendant-t06.webp', 'images/beat-quest-armor/chest-pendant-t07.webp', 'images/beat-quest-armor/chest-pendant-t08.webp', 'images/beat-quest-armor/chest-pendant-t09.webp', 'images/beat-quest-armor/chest-pendant-t10.webp', 'images/beat-quest-armor/chest-pendant-t11.webp', 'images/beat-quest-armor/chest-pendant-t12.webp', 'images/beat-quest-armor/chest-pendant-t13.webp', 'images/beat-quest-armor/chest-pendant-t14.webp', 'images/beat-quest-armor/chest-pendant-t15.webp', 'images/beat-quest-armor/chest-pendant-t16.webp']),
  'chest-mask': Object.freeze(['images/beat-quest-armor/chest-mask-N.webp', 'images/beat-quest-armor/chest-mask-U.webp', 'images/beat-quest-armor/chest-mask-R.webp', 'images/beat-quest-armor/chest-mask-L.webp', 'images/beat-quest-armor/chest-mask-t05.webp', 'images/beat-quest-armor/chest-mask-t06.webp', 'images/beat-quest-armor/chest-mask-t07.webp', 'images/beat-quest-armor/chest-mask-t08.webp', 'images/beat-quest-armor/chest-mask-t09.webp', 'images/beat-quest-armor/chest-mask-t10.webp', 'images/beat-quest-armor/chest-mask-t11.webp', 'images/beat-quest-armor/chest-mask-t12.webp', 'images/beat-quest-armor/chest-mask-t13.webp', 'images/beat-quest-armor/chest-mask-t14.webp', 'images/beat-quest-armor/chest-mask-t15.webp', 'images/beat-quest-armor/chest-mask-t16.webp']),
  'charm-pouch': Object.freeze(['images/beat-quest-armor/charm-pouch-N.webp', 'images/beat-quest-armor/charm-pouch-U.webp', 'images/beat-quest-armor/charm-pouch-R.webp', 'images/beat-quest-armor/charm-pouch-L.webp', 'images/beat-quest-armor/charm-pouch-t05.webp', 'images/beat-quest-armor/charm-pouch-t06.webp', 'images/beat-quest-armor/charm-pouch-t07.webp', 'images/beat-quest-armor/charm-pouch-t08.webp', 'images/beat-quest-armor/charm-pouch-t09.webp', 'images/beat-quest-armor/charm-pouch-t10.webp', 'images/beat-quest-armor/charm-pouch-t11.webp', 'images/beat-quest-armor/charm-pouch-t12.webp', 'images/beat-quest-armor/charm-pouch-t13.webp', 'images/beat-quest-armor/charm-pouch-t14.webp', 'images/beat-quest-armor/charm-pouch-t15.webp', 'images/beat-quest-armor/charm-pouch-t16.webp']),
  'charm-flower': Object.freeze(['images/beat-quest-armor/charm-flower-N.webp', 'images/beat-quest-armor/charm-flower-U.webp', 'images/beat-quest-armor/charm-flower-R.webp', 'images/beat-quest-armor/charm-flower-L.webp', 'images/beat-quest-armor/charm-flower-t05.webp', 'images/beat-quest-armor/charm-flower-t06.webp', 'images/beat-quest-armor/charm-flower-t07.webp', 'images/beat-quest-armor/charm-flower-t08.webp', 'images/beat-quest-armor/charm-flower-t09.webp', 'images/beat-quest-armor/charm-flower-t10.webp', 'images/beat-quest-armor/charm-flower-t11.webp', 'images/beat-quest-armor/charm-flower-t12.webp', 'images/beat-quest-armor/charm-flower-t13.webp', 'images/beat-quest-armor/charm-flower-t14.webp', 'images/beat-quest-armor/charm-flower-t15.webp', 'images/beat-quest-armor/charm-flower-t16.webp']),
  'charm-jewel': Object.freeze(['images/beat-quest-armor/charm-jewel-N.webp', 'images/beat-quest-armor/charm-jewel-U.webp', 'images/beat-quest-armor/charm-jewel-R.webp', 'images/beat-quest-armor/charm-jewel-L.webp', 'images/beat-quest-armor/charm-jewel-t05.webp', 'images/beat-quest-armor/charm-jewel-t06.webp', 'images/beat-quest-armor/charm-jewel-t07.webp', 'images/beat-quest-armor/charm-jewel-t08.webp', 'images/beat-quest-armor/charm-jewel-t09.webp', 'images/beat-quest-armor/charm-jewel-t10.webp', 'images/beat-quest-armor/charm-jewel-t11.webp', 'images/beat-quest-armor/charm-jewel-t12.webp', 'images/beat-quest-armor/charm-jewel-t13.webp', 'images/beat-quest-armor/charm-jewel-t14.webp', 'images/beat-quest-armor/charm-jewel-t15.webp', 'images/beat-quest-armor/charm-jewel-t16.webp']),
  'charm-horn': Object.freeze(['images/beat-quest-armor/charm-horn-N.webp', 'images/beat-quest-armor/charm-horn-U.webp', 'images/beat-quest-armor/charm-horn-R.webp', 'images/beat-quest-armor/charm-horn-L.webp', 'images/beat-quest-armor/charm-horn-t05.webp', 'images/beat-quest-armor/charm-horn-t06.webp', 'images/beat-quest-armor/charm-horn-t07.webp', 'images/beat-quest-armor/charm-horn-t08.webp', 'images/beat-quest-armor/charm-horn-t09.webp', 'images/beat-quest-armor/charm-horn-t10.webp', 'images/beat-quest-armor/charm-horn-t11.webp', 'images/beat-quest-armor/charm-horn-t12.webp', 'images/beat-quest-armor/charm-horn-t13.webp', 'images/beat-quest-armor/charm-horn-t14.webp', 'images/beat-quest-armor/charm-horn-t15.webp', 'images/beat-quest-armor/charm-horn-t16.webp']),
  'charm-nut': Object.freeze(['images/beat-quest-armor/charm-nut-N.webp', 'images/beat-quest-armor/charm-nut-U.webp', 'images/beat-quest-armor/charm-nut-R.webp', 'images/beat-quest-armor/charm-nut-L.webp', 'images/beat-quest-armor/charm-nut-t05.webp', 'images/beat-quest-armor/charm-nut-t06.webp', 'images/beat-quest-armor/charm-nut-t07.webp', 'images/beat-quest-armor/charm-nut-t08.webp', 'images/beat-quest-armor/charm-nut-t09.webp', 'images/beat-quest-armor/charm-nut-t10.webp', 'images/beat-quest-armor/charm-nut-t11.webp', 'images/beat-quest-armor/charm-nut-t12.webp', 'images/beat-quest-armor/charm-nut-t13.webp', 'images/beat-quest-armor/charm-nut-t14.webp', 'images/beat-quest-armor/charm-nut-t15.webp', 'images/beat-quest-armor/charm-nut-t16.webp']),
  'inst-bell': Object.freeze(['images/beat-quest-armor/inst-bell-N.webp', 'images/beat-quest-armor/inst-bell-U.webp', 'images/beat-quest-armor/inst-bell-R.webp', 'images/beat-quest-armor/inst-bell-L.webp', 'images/beat-quest-armor/inst-bell-t05.webp', 'images/beat-quest-armor/inst-bell-t06.webp', 'images/beat-quest-armor/inst-bell-t07.webp', 'images/beat-quest-armor/inst-bell-t08.webp', 'images/beat-quest-armor/inst-bell-t09.webp', 'images/beat-quest-armor/inst-bell-t10.webp', 'images/beat-quest-armor/inst-bell-t11.webp', 'images/beat-quest-armor/inst-bell-t12.webp', 'images/beat-quest-armor/inst-bell-t13.webp', 'images/beat-quest-armor/inst-bell-t14.webp', 'images/beat-quest-armor/inst-bell-t15.webp', 'images/beat-quest-armor/inst-bell-t16.webp']),
  'inst-staff': Object.freeze(['images/beat-quest-armor/inst-staff-N.webp', 'images/beat-quest-armor/inst-staff-U.webp', 'images/beat-quest-armor/inst-staff-R.webp', 'images/beat-quest-armor/inst-staff-L.webp', 'images/beat-quest-armor/inst-staff-t05.webp', 'images/beat-quest-armor/inst-staff-t06.webp', 'images/beat-quest-armor/inst-staff-t07.webp', 'images/beat-quest-armor/inst-staff-t08.webp', 'images/beat-quest-armor/inst-staff-t09.webp', 'images/beat-quest-armor/inst-staff-t10.webp', 'images/beat-quest-armor/inst-staff-t11.webp', 'images/beat-quest-armor/inst-staff-t12.webp', 'images/beat-quest-armor/inst-staff-t13.webp', 'images/beat-quest-armor/inst-staff-t14.webp', 'images/beat-quest-armor/inst-staff-t15.webp', 'images/beat-quest-armor/inst-staff-t16.webp']),
  'inst-feather': Object.freeze(['images/beat-quest-armor/inst-feather-N.webp', 'images/beat-quest-armor/inst-feather-U.webp', 'images/beat-quest-armor/inst-feather-R.webp', 'images/beat-quest-armor/inst-feather-L.webp', 'images/beat-quest-armor/inst-feather-t05.webp', 'images/beat-quest-armor/inst-feather-t06.webp', 'images/beat-quest-armor/inst-feather-t07.webp', 'images/beat-quest-armor/inst-feather-t08.webp', 'images/beat-quest-armor/inst-feather-t09.webp', 'images/beat-quest-armor/inst-feather-t10.webp', 'images/beat-quest-armor/inst-feather-t11.webp', 'images/beat-quest-armor/inst-feather-t12.webp', 'images/beat-quest-armor/inst-feather-t13.webp', 'images/beat-quest-armor/inst-feather-t14.webp', 'images/beat-quest-armor/inst-feather-t15.webp', 'images/beat-quest-armor/inst-feather-t16.webp']),
  'inst-gear': Object.freeze(['images/beat-quest-armor/inst-gear-N.webp', 'images/beat-quest-armor/inst-gear-U.webp', 'images/beat-quest-armor/inst-gear-R.webp', 'images/beat-quest-armor/inst-gear-L.webp', 'images/beat-quest-armor/inst-gear-t05.webp', 'images/beat-quest-armor/inst-gear-t06.webp', 'images/beat-quest-armor/inst-gear-t07.webp', 'images/beat-quest-armor/inst-gear-t08.webp', 'images/beat-quest-armor/inst-gear-t09.webp', 'images/beat-quest-armor/inst-gear-t10.webp', 'images/beat-quest-armor/inst-gear-t11.webp', 'images/beat-quest-armor/inst-gear-t12.webp', 'images/beat-quest-armor/inst-gear-t13.webp', 'images/beat-quest-armor/inst-gear-t14.webp', 'images/beat-quest-armor/inst-gear-t15.webp', 'images/beat-quest-armor/inst-gear-t16.webp']),
  'inst-drum': Object.freeze(['images/beat-quest-armor/inst-drum-N.webp', 'images/beat-quest-armor/inst-drum-U.webp', 'images/beat-quest-armor/inst-drum-R.webp', 'images/beat-quest-armor/inst-drum-L.webp', 'images/beat-quest-armor/inst-drum-t05.webp', 'images/beat-quest-armor/inst-drum-t06.webp', 'images/beat-quest-armor/inst-drum-t07.webp', 'images/beat-quest-armor/inst-drum-t08.webp', 'images/beat-quest-armor/inst-drum-t09.webp', 'images/beat-quest-armor/inst-drum-t10.webp', 'images/beat-quest-armor/inst-drum-t11.webp', 'images/beat-quest-armor/inst-drum-t12.webp', 'images/beat-quest-armor/inst-drum-t13.webp', 'images/beat-quest-armor/inst-drum-t14.webp', 'images/beat-quest-armor/inst-drum-t15.webp', 'images/beat-quest-armor/inst-drum-t16.webp']),
});
// 形の表に入らない、品そのものの絵(ききのリボン・r1217-008・ダンジョンの品と同じ絵)。位の順(Ⅰ〜Ⅳ は N・U・R・L、Ⅴ〜Ⅹ は t05〜t10・tools/art/kiki-ribbon-cut.py)
const BQG_KIKI_RIBBON_ART = Object.freeze(['images/accessory/kiki-ribbon-N.webp', 'images/accessory/kiki-ribbon-U.webp', 'images/accessory/kiki-ribbon-R.webp', 'images/accessory/kiki-ribbon-L.webp', 'images/accessory/kiki-ribbon-t05.webp', 'images/accessory/kiki-ribbon-t06.webp', 'images/accessory/kiki-ribbon-t07.webp', 'images/accessory/kiki-ribbon-t08.webp', 'images/accessory/kiki-ribbon-t09.webp', 'images/accessory/kiki-ribbon-t10.webp']);
const BQG_ITEM_OWN_ART = Object.freeze({ kiki_ribbon_n: BQG_KIKI_RIBBON_ART, kiki_ribbon_u: BQG_KIKI_RIBBON_ART, kiki_ribbon_r: BQG_KIKI_RIBBON_ART, kiki_ribbon_l: BQG_KIKI_RIBBON_ART });
// rank … 位(1〜10)。無ければその品が当たる位(beatQuestGearRankOf)。表に無い位はいちばん上の絵
const bqgArmorArt = (baseId, rank = 0) => {
  const b = BEAT_QUEST_GEAR_BY_ID[baseId]; if (!b) return '';
  const r = Number.isInteger(rank) && rank >= 1 ? rank : (typeof beatQuestGearArtRankOf === 'function' ? beatQuestGearArtRankOf({ base: baseId, from: 'quest' }) : 0) || 1;
  const pick = (set) => set[Math.min(set.length, r) - 1];
  if (BQG_ITEM_OWN_ART[baseId]) return pick(BQG_ITEM_OWN_ART[baseId]);
  if (typeof BEAT_QUEST_ARMOR_FORM_OF === 'undefined') return '';
  const form = BEAT_QUEST_ARMOR_FORM_OF[baseId], slot = (typeof BEAT_GEAR_QUEST_SLOT_MOVE !== 'undefined' && BEAT_GEAR_QUEST_SLOT_MOVE[baseId]) || b.slot;
  const set = form && BEAT_QUEST_ARMOR_FORMS[slot] && BEAT_QUEST_ARMOR_FORMS[slot].includes(form) ? BQG_ARMOR_ART[BEAT_QUEST_ARMOR_ART_FROM[baseId] || `${slot}-${form}`] : null;
  return set ? pick(set) : '';
};
const BeatQuestItemArt = ({ baseId, deferArt = false, rank = 0, className = '' }) => {
  const src = bqgArmorArt(baseId, rank);
  const [bad, lost] = useSureArtBad(src);
  if (!src || bad) return <BeatQuestGearIcon baseId={baseId} className={className} />;
  // 並べ替えで順番が変わっても、出ていた絵を外さない(21-kept-thumb.jsx)
  return <KeptThumb className={`wart${className ? ` ${className}` : ''}`} key={src} src={src} defer={deferArt} mark="data-bq-bag-art" lazy={false} draggable={false} onError={lost} />;
};
// 武器の仮の絵(SVG): 下の BQG_WEAPON_ART の絵が無い・読めないときの戻り先。形 → 今の装備の形の近い物 / レア度 → 素材と差し色
const BQG_WEAPON_FORM_LOOK = Object.freeze({ sword: 'sword', dagger: 'dagger', stick: 'sticks', bell: 'bell', staff: 'rod', bow: 'bow', gauntlet: 'gauntlet', spear: 'fork', flute: 'leafflute', axe: 'axe',
  fan: 'wing', whip: 'ribbon', baton: 'baton', claw: 'gauntlet', hammer: 'mallet', katana: 'sword', chakram: 'bangle', greatsword: 'sword', tome: 'bookmark', scythe: 'axe',
  cannon: 'mallet', knuckle: 'gauntlet', mirror: 'bangle', flag: 'baton' });
const BQG_WEAPON_RARITY_LOOK = Object.freeze({ N: ['wood', 'green'], U: ['iron', 'blue'], R: ['silver', 'violet'], L: ['gold', 'red'] });
const bqgWeaponLook = (w) => [BQG_WEAPON_FORM_LOOK[w.form] || 'sword', ...(BQG_WEAPON_RARITY_LOOK[w.rarity] || BQG_WEAPON_RARITY_LOOK.N)];
// 武器の絵(チャッピーの絵・256×256 の透過 WebP)。形の id → 段の順の絵のパス(r1215-010 ⑥: 絵は段ごと・レア度は札の枠の色と光)。
//   1〜4段は前のレア度4段の絵(ファイル名 -N・-U・-R・-L のまま)。5〜10段は <形>-t05.webp 〜 -t10.webp(12/16 に届いた120個)。
//   Ⅺ〜ⅩⅣ は <形>-t11.webp 〜 -t14.webp(12/19 コーデックス3の80枚・原本 received/bq-weapons-t11-t14-1〜5.png・sword-t11-t14-trial.png)。
//   11段目からを足すときは並びの後ろへ。無い段はその形のいちばん上の絵を出す
//   切り分け: tools/art/beat-quest-weapon-cut.py(原本 tools/art-sources/beat-quest-weapons/received/)
//   絵が無い・読めないときは上の仮の SVG(BQG_WEAPON_FORM_LOOK)に戻す
const BQG_WEAPON_ART = Object.freeze({
  ...BQG_GEAR_ART_MORE, // 追加4種は1〜16段すべて <形>-tNN.webp
  sword: Object.freeze(['images/beat-quest-weapons/sword-N.webp', 'images/beat-quest-weapons/sword-U.webp', 'images/beat-quest-weapons/sword-R.webp', 'images/beat-quest-weapons/sword-L.webp', 'images/beat-quest-weapons/sword-t05.webp', 'images/beat-quest-weapons/sword-t06.webp', 'images/beat-quest-weapons/sword-t07.webp', 'images/beat-quest-weapons/sword-t08.webp', 'images/beat-quest-weapons/sword-t09.webp', 'images/beat-quest-weapons/sword-t10.webp', 'images/beat-quest-weapons/sword-t11.webp', 'images/beat-quest-weapons/sword-t12.webp', 'images/beat-quest-weapons/sword-t13.webp', 'images/beat-quest-weapons/sword-t14.webp', 'images/beat-quest-weapons/sword-t15.webp', 'images/beat-quest-weapons/sword-t16.webp']),
  dagger: Object.freeze(['images/beat-quest-weapons/dagger-N.webp', 'images/beat-quest-weapons/dagger-U.webp', 'images/beat-quest-weapons/dagger-R.webp', 'images/beat-quest-weapons/dagger-L.webp', 'images/beat-quest-weapons/dagger-t05.webp', 'images/beat-quest-weapons/dagger-t06.webp', 'images/beat-quest-weapons/dagger-t07.webp', 'images/beat-quest-weapons/dagger-t08.webp', 'images/beat-quest-weapons/dagger-t09.webp', 'images/beat-quest-weapons/dagger-t10.webp', 'images/beat-quest-weapons/dagger-t11.webp', 'images/beat-quest-weapons/dagger-t12.webp', 'images/beat-quest-weapons/dagger-t13.webp', 'images/beat-quest-weapons/dagger-t14.webp', 'images/beat-quest-weapons/dagger-t15.webp', 'images/beat-quest-weapons/dagger-t16.webp']),
  stick: Object.freeze(['images/beat-quest-weapons/stick-N.webp', 'images/beat-quest-weapons/stick-U.webp', 'images/beat-quest-weapons/stick-R.webp', 'images/beat-quest-weapons/stick-L.webp', 'images/beat-quest-weapons/stick-t05.webp', 'images/beat-quest-weapons/stick-t06.webp', 'images/beat-quest-weapons/stick-t07.webp', 'images/beat-quest-weapons/stick-t08.webp', 'images/beat-quest-weapons/stick-t09.webp', 'images/beat-quest-weapons/stick-t10.webp', 'images/beat-quest-weapons/stick-t11.webp', 'images/beat-quest-weapons/stick-t12.webp', 'images/beat-quest-weapons/stick-t13.webp', 'images/beat-quest-weapons/stick-t14.webp', 'images/beat-quest-weapons/stick-t15.webp', 'images/beat-quest-weapons/stick-t16.webp']),
  bell: Object.freeze(['images/beat-quest-weapons/bell-N.webp', 'images/beat-quest-weapons/bell-U.webp', 'images/beat-quest-weapons/bell-R.webp', 'images/beat-quest-weapons/bell-L.webp', 'images/beat-quest-weapons/bell-t05.webp', 'images/beat-quest-weapons/bell-t06.webp', 'images/beat-quest-weapons/bell-t07.webp', 'images/beat-quest-weapons/bell-t08.webp', 'images/beat-quest-weapons/bell-t09.webp', 'images/beat-quest-weapons/bell-t10.webp', 'images/beat-quest-weapons/bell-t11.webp', 'images/beat-quest-weapons/bell-t12.webp', 'images/beat-quest-weapons/bell-t13.webp', 'images/beat-quest-weapons/bell-t14.webp', 'images/beat-quest-weapons/bell-t15.webp', 'images/beat-quest-weapons/bell-t16.webp']),
  staff: Object.freeze(['images/beat-quest-weapons/staff-N.webp', 'images/beat-quest-weapons/staff-U.webp', 'images/beat-quest-weapons/staff-R.webp', 'images/beat-quest-weapons/staff-L.webp', 'images/beat-quest-weapons/staff-t05.webp', 'images/beat-quest-weapons/staff-t06.webp', 'images/beat-quest-weapons/staff-t07.webp', 'images/beat-quest-weapons/staff-t08.webp', 'images/beat-quest-weapons/staff-t09.webp', 'images/beat-quest-weapons/staff-t10.webp', 'images/beat-quest-weapons/staff-t11.webp', 'images/beat-quest-weapons/staff-t12.webp', 'images/beat-quest-weapons/staff-t13.webp', 'images/beat-quest-weapons/staff-t14.webp', 'images/beat-quest-weapons/staff-t15.webp', 'images/beat-quest-weapons/staff-t16.webp']),
  bow: Object.freeze(['images/beat-quest-weapons/bow-N.webp', 'images/beat-quest-weapons/bow-U.webp', 'images/beat-quest-weapons/bow-R.webp', 'images/beat-quest-weapons/bow-L.webp', 'images/beat-quest-weapons/bow-t05.webp', 'images/beat-quest-weapons/bow-t06.webp', 'images/beat-quest-weapons/bow-t07.webp', 'images/beat-quest-weapons/bow-t08.webp', 'images/beat-quest-weapons/bow-t09.webp', 'images/beat-quest-weapons/bow-t10.webp', 'images/beat-quest-weapons/bow-t11.webp', 'images/beat-quest-weapons/bow-t12.webp', 'images/beat-quest-weapons/bow-t13.webp', 'images/beat-quest-weapons/bow-t14.webp', 'images/beat-quest-weapons/bow-t15.webp', 'images/beat-quest-weapons/bow-t16.webp']),
  gauntlet: Object.freeze(['images/beat-quest-weapons/gauntlet-N.webp', 'images/beat-quest-weapons/gauntlet-U.webp', 'images/beat-quest-weapons/gauntlet-R.webp', 'images/beat-quest-weapons/gauntlet-L.webp', 'images/beat-quest-weapons/gauntlet-t05.webp', 'images/beat-quest-weapons/gauntlet-t06.webp', 'images/beat-quest-weapons/gauntlet-t07.webp', 'images/beat-quest-weapons/gauntlet-t08.webp', 'images/beat-quest-weapons/gauntlet-t09.webp', 'images/beat-quest-weapons/gauntlet-t10.webp', 'images/beat-quest-weapons/gauntlet-t11.webp', 'images/beat-quest-weapons/gauntlet-t12.webp', 'images/beat-quest-weapons/gauntlet-t13.webp', 'images/beat-quest-weapons/gauntlet-t14.webp', 'images/beat-quest-weapons/gauntlet-t15.webp', 'images/beat-quest-weapons/gauntlet-t16.webp']),
  spear: Object.freeze(['images/beat-quest-weapons/spear-N.webp', 'images/beat-quest-weapons/spear-U.webp', 'images/beat-quest-weapons/spear-R.webp', 'images/beat-quest-weapons/spear-L.webp', 'images/beat-quest-weapons/spear-t05.webp', 'images/beat-quest-weapons/spear-t06.webp', 'images/beat-quest-weapons/spear-t07.webp', 'images/beat-quest-weapons/spear-t08.webp', 'images/beat-quest-weapons/spear-t09.webp', 'images/beat-quest-weapons/spear-t10.webp', 'images/beat-quest-weapons/spear-t11.webp', 'images/beat-quest-weapons/spear-t12.webp', 'images/beat-quest-weapons/spear-t13.webp', 'images/beat-quest-weapons/spear-t14.webp', 'images/beat-quest-weapons/spear-t15.webp', 'images/beat-quest-weapons/spear-t16.webp']),
  flute: Object.freeze(['images/beat-quest-weapons/flute-N.webp', 'images/beat-quest-weapons/flute-U.webp', 'images/beat-quest-weapons/flute-R.webp', 'images/beat-quest-weapons/flute-L.webp', 'images/beat-quest-weapons/flute-t05.webp', 'images/beat-quest-weapons/flute-t06.webp', 'images/beat-quest-weapons/flute-t07.webp', 'images/beat-quest-weapons/flute-t08.webp', 'images/beat-quest-weapons/flute-t09.webp', 'images/beat-quest-weapons/flute-t10.webp', 'images/beat-quest-weapons/flute-t11.webp', 'images/beat-quest-weapons/flute-t12.webp', 'images/beat-quest-weapons/flute-t13.webp', 'images/beat-quest-weapons/flute-t14.webp', 'images/beat-quest-weapons/flute-t15.webp', 'images/beat-quest-weapons/flute-t16.webp']),
  axe: Object.freeze(['images/beat-quest-weapons/axe-N.webp', 'images/beat-quest-weapons/axe-U.webp', 'images/beat-quest-weapons/axe-R.webp', 'images/beat-quest-weapons/axe-L.webp', 'images/beat-quest-weapons/axe-t05.webp', 'images/beat-quest-weapons/axe-t06.webp', 'images/beat-quest-weapons/axe-t07.webp', 'images/beat-quest-weapons/axe-t08.webp', 'images/beat-quest-weapons/axe-t09.webp', 'images/beat-quest-weapons/axe-t10.webp', 'images/beat-quest-weapons/axe-t11.webp', 'images/beat-quest-weapons/axe-t12.webp', 'images/beat-quest-weapons/axe-t13.webp', 'images/beat-quest-weapons/axe-t14.webp', 'images/beat-quest-weapons/axe-t15.webp', 'images/beat-quest-weapons/axe-t16.webp']),
  fan: Object.freeze(['images/beat-quest-weapons/fan-N.webp', 'images/beat-quest-weapons/fan-U.webp', 'images/beat-quest-weapons/fan-R.webp', 'images/beat-quest-weapons/fan-L.webp', 'images/beat-quest-weapons/fan-t05.webp', 'images/beat-quest-weapons/fan-t06.webp', 'images/beat-quest-weapons/fan-t07.webp', 'images/beat-quest-weapons/fan-t08.webp', 'images/beat-quest-weapons/fan-t09.webp', 'images/beat-quest-weapons/fan-t10.webp', 'images/beat-quest-weapons/fan-t11.webp', 'images/beat-quest-weapons/fan-t12.webp', 'images/beat-quest-weapons/fan-t13.webp', 'images/beat-quest-weapons/fan-t14.webp', 'images/beat-quest-weapons/fan-t15.webp', 'images/beat-quest-weapons/fan-t16.webp']),
  whip: Object.freeze(['images/beat-quest-weapons/whip-N.webp', 'images/beat-quest-weapons/whip-U.webp', 'images/beat-quest-weapons/whip-R.webp', 'images/beat-quest-weapons/whip-L.webp', 'images/beat-quest-weapons/whip-t05.webp', 'images/beat-quest-weapons/whip-t06.webp', 'images/beat-quest-weapons/whip-t07.webp', 'images/beat-quest-weapons/whip-t08.webp', 'images/beat-quest-weapons/whip-t09.webp', 'images/beat-quest-weapons/whip-t10.webp', 'images/beat-quest-weapons/whip-t11.webp', 'images/beat-quest-weapons/whip-t12.webp', 'images/beat-quest-weapons/whip-t13.webp', 'images/beat-quest-weapons/whip-t14.webp', 'images/beat-quest-weapons/whip-t15.webp', 'images/beat-quest-weapons/whip-t16.webp']),
  baton: Object.freeze(['images/beat-quest-weapons/baton-N.webp', 'images/beat-quest-weapons/baton-U.webp', 'images/beat-quest-weapons/baton-R.webp', 'images/beat-quest-weapons/baton-L.webp', 'images/beat-quest-weapons/baton-t05.webp', 'images/beat-quest-weapons/baton-t06.webp', 'images/beat-quest-weapons/baton-t07.webp', 'images/beat-quest-weapons/baton-t08.webp', 'images/beat-quest-weapons/baton-t09.webp', 'images/beat-quest-weapons/baton-t10.webp', 'images/beat-quest-weapons/baton-t11.webp', 'images/beat-quest-weapons/baton-t12.webp', 'images/beat-quest-weapons/baton-t13.webp', 'images/beat-quest-weapons/baton-t14.webp', 'images/beat-quest-weapons/baton-t15.webp', 'images/beat-quest-weapons/baton-t16.webp']),
  claw: Object.freeze(['images/beat-quest-weapons/claw-N.webp', 'images/beat-quest-weapons/claw-U.webp', 'images/beat-quest-weapons/claw-R.webp', 'images/beat-quest-weapons/claw-L.webp', 'images/beat-quest-weapons/claw-t05.webp', 'images/beat-quest-weapons/claw-t06.webp', 'images/beat-quest-weapons/claw-t07.webp', 'images/beat-quest-weapons/claw-t08.webp', 'images/beat-quest-weapons/claw-t09.webp', 'images/beat-quest-weapons/claw-t10.webp', 'images/beat-quest-weapons/claw-t11.webp', 'images/beat-quest-weapons/claw-t12.webp', 'images/beat-quest-weapons/claw-t13.webp', 'images/beat-quest-weapons/claw-t14.webp', 'images/beat-quest-weapons/claw-t15.webp', 'images/beat-quest-weapons/claw-t16.webp']),
  hammer: Object.freeze(['images/beat-quest-weapons/hammer-N.webp', 'images/beat-quest-weapons/hammer-U.webp', 'images/beat-quest-weapons/hammer-R.webp', 'images/beat-quest-weapons/hammer-L.webp', 'images/beat-quest-weapons/hammer-t05.webp', 'images/beat-quest-weapons/hammer-t06.webp', 'images/beat-quest-weapons/hammer-t07.webp', 'images/beat-quest-weapons/hammer-t08.webp', 'images/beat-quest-weapons/hammer-t09.webp', 'images/beat-quest-weapons/hammer-t10.webp', 'images/beat-quest-weapons/hammer-t11.webp', 'images/beat-quest-weapons/hammer-t12.webp', 'images/beat-quest-weapons/hammer-t13.webp', 'images/beat-quest-weapons/hammer-t14.webp', 'images/beat-quest-weapons/hammer-t15.webp', 'images/beat-quest-weapons/hammer-t16.webp']),
  katana: Object.freeze(['images/beat-quest-weapons/katana-N.webp', 'images/beat-quest-weapons/katana-U.webp', 'images/beat-quest-weapons/katana-R.webp', 'images/beat-quest-weapons/katana-L.webp', 'images/beat-quest-weapons/katana-t05.webp', 'images/beat-quest-weapons/katana-t06.webp', 'images/beat-quest-weapons/katana-t07.webp', 'images/beat-quest-weapons/katana-t08.webp', 'images/beat-quest-weapons/katana-t09.webp', 'images/beat-quest-weapons/katana-t10.webp', 'images/beat-quest-weapons/katana-t11.webp', 'images/beat-quest-weapons/katana-t12.webp', 'images/beat-quest-weapons/katana-t13.webp', 'images/beat-quest-weapons/katana-t14.webp', 'images/beat-quest-weapons/katana-t15.webp', 'images/beat-quest-weapons/katana-t16.webp']),
  chakram: Object.freeze(['images/beat-quest-weapons/chakram-N.webp', 'images/beat-quest-weapons/chakram-U.webp', 'images/beat-quest-weapons/chakram-R.webp', 'images/beat-quest-weapons/chakram-L.webp', 'images/beat-quest-weapons/chakram-t05.webp', 'images/beat-quest-weapons/chakram-t06.webp', 'images/beat-quest-weapons/chakram-t07.webp', 'images/beat-quest-weapons/chakram-t08.webp', 'images/beat-quest-weapons/chakram-t09.webp', 'images/beat-quest-weapons/chakram-t10.webp', 'images/beat-quest-weapons/chakram-t11.webp', 'images/beat-quest-weapons/chakram-t12.webp', 'images/beat-quest-weapons/chakram-t13.webp', 'images/beat-quest-weapons/chakram-t14.webp', 'images/beat-quest-weapons/chakram-t15.webp', 'images/beat-quest-weapons/chakram-t16.webp']),
  greatsword: Object.freeze(['images/beat-quest-weapons/greatsword-N.webp', 'images/beat-quest-weapons/greatsword-U.webp', 'images/beat-quest-weapons/greatsword-R.webp', 'images/beat-quest-weapons/greatsword-L.webp', 'images/beat-quest-weapons/greatsword-t05.webp', 'images/beat-quest-weapons/greatsword-t06.webp', 'images/beat-quest-weapons/greatsword-t07.webp', 'images/beat-quest-weapons/greatsword-t08.webp', 'images/beat-quest-weapons/greatsword-t09.webp', 'images/beat-quest-weapons/greatsword-t10.webp', 'images/beat-quest-weapons/greatsword-t11.webp', 'images/beat-quest-weapons/greatsword-t12.webp', 'images/beat-quest-weapons/greatsword-t13.webp', 'images/beat-quest-weapons/greatsword-t14.webp', 'images/beat-quest-weapons/greatsword-t15.webp', 'images/beat-quest-weapons/greatsword-t16.webp']),
  tome: Object.freeze(['images/beat-quest-weapons/tome-N.webp', 'images/beat-quest-weapons/tome-U.webp', 'images/beat-quest-weapons/tome-R.webp', 'images/beat-quest-weapons/tome-L.webp', 'images/beat-quest-weapons/tome-t05.webp', 'images/beat-quest-weapons/tome-t06.webp', 'images/beat-quest-weapons/tome-t07.webp', 'images/beat-quest-weapons/tome-t08.webp', 'images/beat-quest-weapons/tome-t09.webp', 'images/beat-quest-weapons/tome-t10.webp', 'images/beat-quest-weapons/tome-t11.webp', 'images/beat-quest-weapons/tome-t12.webp', 'images/beat-quest-weapons/tome-t13.webp', 'images/beat-quest-weapons/tome-t14.webp', 'images/beat-quest-weapons/tome-t15.webp', 'images/beat-quest-weapons/tome-t16.webp']),
  scythe: Object.freeze(['images/beat-quest-weapons/scythe-N.webp', 'images/beat-quest-weapons/scythe-U.webp', 'images/beat-quest-weapons/scythe-R.webp', 'images/beat-quest-weapons/scythe-L.webp', 'images/beat-quest-weapons/scythe-t05.webp', 'images/beat-quest-weapons/scythe-t06.webp', 'images/beat-quest-weapons/scythe-t07.webp', 'images/beat-quest-weapons/scythe-t08.webp', 'images/beat-quest-weapons/scythe-t09.webp', 'images/beat-quest-weapons/scythe-t10.webp', 'images/beat-quest-weapons/scythe-t11.webp', 'images/beat-quest-weapons/scythe-t12.webp', 'images/beat-quest-weapons/scythe-t13.webp', 'images/beat-quest-weapons/scythe-t14.webp', 'images/beat-quest-weapons/scythe-t15.webp', 'images/beat-quest-weapons/scythe-t16.webp']),
});
//   ボス専用武器(39-beat-quest-unique.jsx)は、専用の絵と名前
// 絵の番号(1〜14)= 装備ランク。品名(beatQuestArmItemName)もこの番号で引く。レア度は札の枠の色と光で見せる(r1215-010・r1226-295)
const bqgWeaponArtNo = (w) => beatQuestWeaponTierOf(w);
const beatQuestArmPlainArt = (w) => { const u = typeof beatQuestUqArt === 'function' && beatQuestUqArt(w), a = w && BQG_WEAPON_ART[w.form]; return u ? u : a && a.length ? a[Math.min(bqgWeaponArtNo(w), a.length) - 1] : ''; };
// 新しい武器の品名「銀細工の槌」(r1223-409)。絵と同じ番号で引く。指揮棒は、仲間の「タクト」とまぎれないように言い換える
// 染めた武器は、染めた絵(39-beat-quest-arm-dye.jsx)。まだできていない間は元の絵
const bqgWeaponArt = (w) => (w && w.dye ? BEAT_QUEST_ARM_DYE.url(BEAT_QUEST_ARM_DYE.art(beatQuestArmPlainArt(w), w)) : beatQuestArmPlainArt(w));
const beatQuestArmBaseName = (w) => { const u = beatQuestPortLegend(w) || typeof beatQuestUqOf === 'function' && beatQuestUqOf(w), g = typeof beatQuestArmGiftName === 'function' ? beatQuestArmGiftName(w) : '', l = w && BEAT_QUEST_WEAPON_TIERS[w.form]; return u ? u.name : g ? g : l ? (l[Math.min(bqgWeaponArtNo(w), l.length) - 1] || '').replace('タクト', '指揮棒') : beatQuestArmKindName(w || {}); };
// 画面に出す名前。付けた名前(nick)があればそれ
const beatQuestArmItemName = (w) => (w && typeof w.nick === 'string' && beatQuestLookName(w.nick)) || beatQuestArmBaseName(w);
// 武器の絵(札の中)。読めなかったら仮の SVG に戻す
const BeatQuestWeaponArt = ({ w }) => {
  const src = bqgWeaponArt(w);
  const [bad, lost] = useSureArtBad(src);
  if (!src || bad) return <BeatQuestGearIcon look={bqgWeaponLook(w)} />;
  return <img className="wart" src={src} alt="" draggable={false} decoding="async" onError={lost} />;
};
// 持ち物の「武器」タブの並び: レア度の高い順 → 星 → 強化 → 血統の名前
const BQG_W_RANK = Object.freeze({ L: 4, R: 3, U: 2, N: 1 });
const bqgWeaponsSorted = (ws) => ws.slice().sort((a, b) => (BQG_W_RANK[b.rarity] || 0) - (BQG_W_RANK[a.rarity] || 0) || (b.star || 0) - (a.star || 0) || (b.plus || 0) - (a.plus || 0) || String(a.sp).localeCompare(String(b.sp)));
// 専用武器の札(装備の札と同じ形・右上 +強化・左上 ★・右下 段のローマ数字)。「○段」の字は出さない(社長 12/16「段表示はいらない」→ 12/17「ⅡとかⅣ表示で置いとこうか」)
//   who … 持てる子の顔を左下に出す(持ち物の「武器」タブ・武器は血統の専用)/ dim … 隊にいない子の武器
// 武器の段の名前(最長8字・NAMES.md)を枠の幅に収める。短い名前は今の大きさのまま、長い名前だけ字を詰める(切らない)
const bqgNameFit = (name) => ({ fontSize: `clamp(10px, calc((100cqi - 2px) / ${Math.max(1, String(name || '').length)}), 11px)`, textOverflow: 'clip' });
const BeatQuestWeaponTile = ({ w, on = false, who = false, dim = false, onClick, ...rest }) => (
  <button type="button" {...rest} className={`mhqg-tile wpn r${w.rarity}${dim ? ' dim' : ''}`} aria-pressed={on} aria-label={`${beatQuestWeaponTierName(w)}(${beatQuestWeaponSubName(w)})`} onClick={onClick}>
    <BeatQuestWeaponArt w={w} />
    {who ? <img className="own sp" src={beatQuestFaceSrc(w.sp)} alt="" draggable={false} /> : null}
    {w.plus ? <i className="pl num">+{w.plus}</i> : null}
    {w.star > 1 ? <i className="st num">★{w.star}</i> : null}
    <i className="tr num">{beatQuestWeaponTierRoman(w)}</i>
    {w.lock ? BQG_LOCK : null}
  </button>
);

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
.mhqg-hero .bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:brightness(.72) saturate(.95)}
.mhqg-hero .mon::before{content:'';position:absolute;left:50%;bottom:-2%;width:min(46%,190px);height:14%;transform:translateX(-50%);background:radial-gradient(50% 50%,#04060ccc,#04060c55 60%,transparent)}
.mhqg-hero .mon img{position:relative;filter:drop-shadow(0 4px 4px #04060c99)} /* 左上へずらした白い影は置かない(体の左だけに線が付いて見えた・社長 r1226-255) */
.mhqg-hero .mon{position:absolute;left:0;bottom:0;width:100%;height:92%;display:flex;align-items:flex-end;justify-content:center}
.mhqg-hero .mon img,.mhqg-hero .mon canvas{width:100%;height:100%;max-width:100%;max-height:100%;object-fit:contain;object-position:center bottom}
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
/* 枠の下の技の名前は切らない。1行に入らない名前だけ2行に折る */
.mhqg-slots .pv{height:auto;min-height:14px;line-height:13px;white-space:normal;text-overflow:clip;overflow-wrap:anywhere;word-break:auto-phrase;text-wrap:balance}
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
.mhqg-tile.unk > :is(svg,img){filter:brightness(0);opacity:.62}
.mhqg-tile.unk::after{content:'？';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:900;color:#9aa6c8}
.mhqg-tile .got{position:absolute;right:2px;top:2px;font-style:normal;font-size:11px;font-weight:900;line-height:14px;padding:0 3px;border-radius:6px;background:rgba(5,7,15,.85);color:#fff}
.mhqg-hint{display:flex;gap:10px;align-items:center;padding:8px var(--g) calc(8px + var(--mh-sa-bottom,0px));border-top:1px solid #343e66;background:#10162c;flex:none;min-height:62px}
.mhqg-hint .mhqg-tile{width:44px;flex:none}
.mhqg-hint div{min-width:0}
.mhqg-hint b{display:block;font-size:13px;font-weight:900;line-height:18px;color:var(--rc);white-space:nowrap}
.mhqg-hint span{display:block;font-size:11px;line-height:16px;color:#9aa6c8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhqg-tile .pl{position:absolute;right:2px;top:2px;font-style:normal;font-size:11px;font-weight:900;line-height:14px;padding:0 3px;border-radius:6px;background:rgba(5,7,15,.85);color:#fff}
.mhqg-tile .bqk-roles{position:absolute;right:2px;bottom:3px;z-index:2;gap:1px}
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
.mhqg-stage > img.fbox{position:absolute;left:0;right:0;margin:0 auto;top:24%;height:64%;width:auto;max-width:80%;object-fit:contain;object-position:50% 100%}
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
.mhqg-boxes > .mhqg-tile > img.fbox{width:100%;height:100%;padding:12%;box-sizing:border-box;object-fit:contain}
.mhqg-boxes > .mhqg-tile > svg{position:absolute;left:11%;top:9%;width:78%;height:78%}
.mhqg-line{display:flex;align-items:center;gap:8px;flex:none;white-space:nowrap}
.mhqg-line small{font-size:11px;color:#9aa6c8;flex:none;width:92px}
.mhqg-line .mhg-seg > button{flex:0 0 68px;padding:0 2px} /* 並んだボタンは同じ幅(r1226-031・041) */
.mhqg-list.inner{border:1px solid #343e66;border-radius:12px;background:#10162c;flex:1 1 0;min-height:60px;padding-bottom:0}
.mhqg-forge .mhqg-grid{padding:8px}
.mhqg-list.inner.fit{flex:0 1 auto;max-height:42%}
.mhqg-recv{flex:none;text-align:center}
.mhqg-recv small{display:block;font-size:10px;color:#9aa6c8;line-height:14px}
.mhqg-recv .mhqg-chips{justify-content:center}
@media (max-width:340px){.mhqg-line small{width:80px}.mhqg-forge{gap:6px}}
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
.mhqg-hero .see{position:absolute;z-index:2;left:8px;top:6px;display:flex;flex-direction:column;align-items:flex-start;gap:4px;max-width:58%}.mhqg-hero .awk~.see{top:46px}
.mhqg-hero .see small{flex:0 0 100%}.mhqg-hero .see small span{padding:0 6px;border-radius:8px;background:rgba(5,7,15,.8);color:#ebd6b8;font-size:11px;font-weight:700;line-height:18px}
.mhqg-hero .see .lamp{max-width:104px;white-space:nowrap}.mhqg-hero .see .lamp>*{overflow:hidden;text-overflow:ellipsis}.mhqg-hero .see .lamp i{display:inline-block;box-sizing:border-box;width:12px;height:12px;margin-right:4px;vertical-align:-1.5px;border-radius:50%;background:#17120c;border:2px solid #826441}.mhqg-hero .see .lamp[aria-pressed=true]:not(:disabled) i{background:#fde047;border-color:#fff6c8}.mhqg-hero .see .lamp:disabled{opacity:.55}
@media(orientation:portrait) and (max-width:340px){.mhqg-hero .see{flex-flow:row wrap}.mhqg-hero:has(>.see) .mon{left:92px;width:calc(100% - 92px)}.mhqg-hero:has(>.see) .type{right:auto;left:92px;top:6px;height:18px;padding:0 6px;line-height:18px;font-size:10px}.mhqg-hero:has(>.see) .type b{margin-left:3px;font-size:11px}}
.mhqg-hero.a1 .mon > *,.mhqg-hero.a2 .mon > *{filter:drop-shadow(0 0 2px #fde047) drop-shadow(0 0 7px rgba(253,224,71,.75))}
.mhqg-hero.a2 .bg{filter:brightness(.6) saturate(1)}
.mhqg-hero.a2::after{content:'';position:absolute;inset:0;pointer-events:none;background:repeating-conic-gradient(from 0deg at 50% 60%,rgba(253,224,71,.16) 0 10deg,transparent 10deg 30deg)}
.mhqg-hero.a2 .mon,.mhqg-hero.a2 .awk,.mhqg-hero.a2 .type,.mhqg-hero.a2 .go,.mhqg-hero.a2 .res{z-index:1}
.mhqg-hero .mon.pop{animation:mhqgPop .45s ease-out}
.mhqg-hero .res{position:absolute;right:10px;bottom:10px;font-style:normal;font-size:20px;font-weight:900;padding:2px 12px;border-radius:8px;border:2px solid #fde047;color:#fde047;transform:rotate(-6deg);background:rgba(5,7,15,.85)}
.mhqg-awake{display:flex;flex-direction:column;gap:8px;padding:8px var(--g) 0;flex:none}
@media (max-width:340px){.mhqg{--g:10px}.mhqg-who button{min-height:48px;font-size:11px;padding:0 6px;gap:4px}.mhqg-who img{width:30px;height:30px}.mhqg-stats b{font-size:16px;line-height:20px}.mhqg-slots p{font-size:10px;letter-spacing:-.5px}.mhqg-d .top .mhqg-tile{width:60px}}
`;
// 縦の時だけ入れる決まり。縦横ボタンで回した横は、端末の向きが縦のままなので @media では分けられない
const BEAT_QUEST_GEAR_TALL_CSS = `
/* 背の低い縦画面では、選んでいる間は枠を小さくして、見比べる中身(今・候補)を最初から見せる */
@media(orientation:portrait) and (max-height:699px){
 .mhqg[data-quest-equip-mode=adventure]:has(>.mhqg-compare)>.mhqg-hero.short[data-beat-quest-gear-hero]{display:none}
 .mhqg[data-quest-equip-mode=adventure]:has(>.mhqg-compare)>.mhqg-slots{padding-block:4px 6px;row-gap:2px}
 .mhqg[data-quest-equip-mode=adventure]:has(>.mhqg-compare) .mhqg-slots .mhqg-tile{width:44px;height:44px;min-height:0;aspect-ratio:auto}
 .mhqg[data-quest-equip-mode=adventure]:has(>.mhqg-compare) .mhqg-slots :is(p,.pv){display:none}
 /* 絵の下にボタンが並ぶ時は、顔が隠れないよう高さを足し、ボタンの段の上に立たせる */
 .mhqg[data-beat-quest-gear=loadout]>[data-beat-quest-gear-hero]:not(.short):has(>.grow){flex:0 0 172px}
 .mhqg[data-beat-quest-gear=loadout]>[data-beat-quest-gear-hero]:not(.short):has(>.grow) .mon{height:108px;bottom:58px}
}
/* 背の高い画面では、装備を選んでいる間もマスモンを大きいまま見せる(前は 64px まで縮んだ) */
@media(orientation:portrait) and (min-height:700px){
 .mhqg[data-beat-quest-gear=loadout][data-quest-equip-mode]>.mhqg-hero.short[data-beat-quest-gear-hero]{flex:0 0 clamp(120px,20dvh,190px)}
 .mhqg[data-beat-quest-gear=loadout]>.mhqg-hero.short[data-beat-quest-gear-hero] .mon{height:92%;bottom:2%}
 .mhqg[data-beat-quest-gear=loadout]>[data-beat-quest-gear-hero]:not(.short){flex:0 0 clamp(154px,28dvh,270px)}
 .mhqg[data-beat-quest-gear=loadout]>[data-beat-quest-gear-hero]:not(.short) .mon{height:88%;bottom:3%}
 .mhqg[data-beat-quest-gear=loadout]>[data-beat-quest-gear-hero]:not(.short) .mon:has(img[data-wield]){bottom:10%} /* 下へたれる鞭が、左下のボタンに隠れないように */
}
`;
// 装備は体験版の戦闘部品がなくても動くよう、共通の向きと回転通知を直接参照する。
const BEAT_QUEST_GEAR_WIDE_CSS = `
/* 上の帯で隊員・種類を切り替え、下の帯で確定する。残りの高さを絵と持ち物に使う。 */
[data-beat-quest-gear].mhqg{--g:12px;display:grid;grid-template-columns:max(39%,264px) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;overflow-y:auto}
/* 左の列は、戻る・持ち物・縦横の3つが必ず並ぶ幅を先に取る(568幅で縦横ボタンが隊員の札の下に入っていた) */
.mhqg .mhqg-hd .mh-screen-head{gap:4px}.mhqg .mhqg-hd .mh-screen-head>.mh-button{padding-inline:6px}
@media (orientation:landscape) and (max-width:600px),(orientation:portrait) and (max-height:600px){.mhqg[data-beat-quest-gear=loadout]>.mhqg-hd .mh-screen-head :is(h1,h2){visibility:hidden}}
/* 切り欠きの分だけ列が狭い端末(390×844 を回した時)では「持ち物 0/60」を2行にして、題「研究所」を切らない。それでも入らない幅では題を出さない */
.mhqg[data-beat-quest-gear=loadout]>.mhqg-hd{container:bqgearhd/inline-size}
@container bqgearhd (max-width:312px){[data-beat-quest-gear-inv-open]{width:min-content;padding-inline:9px!important;white-space:normal!important;word-break:keep-all;line-height:1.15!important;text-align:center}}
@container bqgearhd (max-width:262px){.mh-screen-head :is(h1,h2){visibility:hidden}}
.mhqg .mhqg-hd{grid-area:1/1;padding-top:4px}
.mhqg .mhqg-who,.mhqg .mhqg-tabs{grid-area:1/2;align-self:center;padding:0 var(--g) 0 0}
.mhqg .mhqg-who button{min-height:46px}
.mhqg .mhqg-hero{grid-area:2/1/4/2;min-height:0;margin-bottom:calc(10px + var(--mh-sa-bottom,0px))}
.mhqg .mhqg-ft{grid-area:3/2;margin-top:0}
.mhqg[data-beat-quest-gear="loadout"]{grid-template-rows:auto auto minmax(0,1fr) auto}
.mhqg-equip-mode{grid-area:2/1;padding-block:0}
.mhqg[data-beat-quest-gear=loadout]:has(>.mhqg-equip-mode)>.mhqg-hero{grid-row:3}
.mhqg[data-quest-equip-mode=adventure]>.mhqg-hero .mon{height:68%;bottom:8%}
.mhqg[data-quest-equip-mode=adventure]:has(>.mhqg-compare){grid-template-columns:max(46%,264px) minmax(0,1fr);grid-template-rows:auto auto auto auto auto;align-content:start}
.mhqg[data-quest-equip-mode=adventure]:has(>.mhqg-compare)>.mhqg-hero{grid-area:3/1;min-height:72px}
.mhqg[data-quest-equip-mode=adventure]:has(>.mhqg-compare)>.mhqg-stats{grid-area:4/1}
.mhqg[data-quest-equip-mode=adventure]:has(>.mhqg-compare)>.mhqg-slots{grid-area:5/1}
.mhqg[data-quest-equip-mode=adventure]>.mhqg-compare{grid-area:2/2/6/3;align-self:start;margin-right:var(--g)}
[data-beat-quest-gear="loadout"]>[data-beat-quest-gear-hero]:not(.short) .mon{height:49%;bottom:12%}
[data-beat-quest-gear="loadout"]>[data-beat-quest-gear-hero]:not(.short) .mon:has(img[data-wield]){bottom:max(12%,56px)} /* 武器を持つ時は、下のボタンの段の上に立つ */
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
.mhqg[data-beat-quest-gear="loadout"]:has(.mhqg-pick){grid-template-columns:max(43%,264px) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto auto}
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
@media (max-height:340px){.mhqg[data-beat-quest-gear="fuse"]>.mhqg-forge.mhqg-forge{grid-template-rows:minmax(62px,1fr) auto auto;padding-block:2px}.mhqg[data-beat-quest-gear="fuse"] .mhqg-forge .mhqg-list.inner{min-height:0}.mhqg .mhqg-line .mhg-seg>button{flex-basis:62px}}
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
/* 体験版は「物語・修行 / 今週のボス」の切り替えが無い。空いた段まで舞台を上げる */
.mhqg[data-beat-quest-gear="loadout"][data-quest-equip-mode]:not(:has(>.mhqg-equip-mode))>.mhqg-hero{grid-row:2/4}
/* 横568: 名前を「…」にしない。顔を小さくして、字の幅を空ける */
@media (orientation:landscape) and (max-width:600px),(orientation:portrait) and (max-height:600px){.mhqg .mhqg-who button{padding-inline:3px;gap:2px;font-size:12px;letter-spacing:-.06em}.mhqg .mhqg-who img{width:30px;height:30px}}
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
/* 横の時の左右の切り欠きと、回した横の右に来る端末の下の線。押す物だけが避け、地の絵は端まで敷く(中の余白が10pxほど有るので、その分は引く。何も無い端末では0) */
.mhqg:not([data-beat-quest-combo-list]){box-sizing:border-box;padding-left:max(0px,calc(var(--mh-sa-left,0px) - 8px));padding-right:max(0px,calc(var(--mh-sa-right,0px) - 8px))}
.mhqg[data-beat-quest-combo-list] .mhqg-hd{padding-left:max(var(--g),calc(var(--mh-sa-left,0px) - 8px));padding-right:max(var(--g),calc(var(--mh-sa-right,0px) - 8px))}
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

/* 強化の画面: 変わる数字を大きく(社長 12/26) */
.mhqg .mhqg-forge .mhqg-rows b em.up{font-size:20px;line-height:1;font-weight:900}.mhqg .mhqg-forge .mhqg-rows>div{align-items:center}.mhqg .mhqg-forge .mhqg-rows>div:not(:has(em.up)){opacity:.72}.mhqg .mhqg-forge .mhqg-step .to{font-size:28px;line-height:1.1}
.mhqg .mhqg-hero .bg{filter:brightness(.84)}.mhqg .mhqg-hero.a2::after{content:none}.mhqg .mhqg-hero.a2 .mon>*,.mhqg .mhqg-hero.a1 .mon>*{filter:drop-shadow(0 1px 2px #241c14)}
.mhqg .mhqg-hero.in-lab .bg{object-position:64% 30%;filter:brightness(.74)}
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
.mhqg .mhqg-quick .mhg-seg>button{flex:0 0 66px;padding-inline:2px}
@media (max-width:340px){.mhqg .mhqg-quick .mhg-seg>button{flex-basis:56px;padding-inline:0}.mhqg .mhqg-quick .cnt{font-size:11px}.mhqg .mhqg-line .mhg-seg>button{flex-basis:64px}}
/* 合成の箱の板: 板の絵の下のびょうが、切れて半分だけ見えないようにする */
.mhqg[data-beat-quest-gear=fuse] .mhqg-stage{background-size:max(130%,60vh) auto;background-position:50% 40%}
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
// 頭の札の右に横向きボタンを添える(80-screen-rhythm-quest.jsx の beatQuestHeadRight・社長 12/13「全画面」)
const beatQuestGearHeadRight = (x = null) => (typeof beatQuestHeadRight === 'function' ? beatQuestHeadRight(x) : x);
const BeatQuestGearStyle = ({ lab = '' }) => { // lab … 研究所の部屋の背景を敷く画面だけ 'issa'
  const wide = useBqgWide();
  return <ViewCss>{BEAT_QUEST_GEAR_CSS}{BEAT_QUEST_WORKSHOP_CSS}{wide ? BEAT_QUEST_GEAR_WIDE_CSS : BEAT_QUEST_GEAR_TALL_CSS}{lab ? BQL_ROOM_CSS : ''}</ViewCss>;
};

const BQG_LOCK = (
  <svg className="lk" viewBox="0 0 14 14" aria-hidden="true"><rect x="2" y="6" width="10" height="7" rx="1.5" fill="#fde047" stroke="#05070f" /><path d="M4.5 6V4a2.5 2.5 0 0 1 5 0V6" fill="none" stroke="#fde047" strokeWidth="1.6" /></svg>
);
// 素材・道具の絵(12/24 ぽっけ作・原本 tools/art-sources/beat-quest-materials/received/・切り出し tools/art/beat-quest-materials-cut.py)
const BEAT_QUEST_MAT_ART = Object.freeze({
  grass: 'images/beat-quest-materials/bq_mat_grass.webp', note: 'images/beat-quest-materials/bq_mat_note.webp', straw: 'images/beat-quest-materials/bq_mat_straw.webp', vane: 'images/beat-quest-materials/bq_mat_vane.webp',
  stone: 'images/beat-quest-materials/bq_mat_stone.webp', skin: 'images/beat-quest-materials/bq_mat_skin.webp', rock: 'images/beat-quest-materials/bq_mat_rock.webp',
  shard: 'images/beat-quest-materials/bq_item_shard.webp', ticket: 'images/beat-quest-materials/bq_item_ticket.webp',
  uniqBell: 'images/beat-quest-materials/bq_uniq_bell.webp', uniqStick: 'images/beat-quest-materials/bq_uniq_stick.webp', uniqHammer: 'images/beat-quest-materials/bq_uniq_hammer.webp',
  uniqSpear: 'images/beat-quest-materials/bq_uniq_spear.webp', uniqAxe: 'images/beat-quest-materials/bq_uniq_axe.webp', uniqFan: 'images/beat-quest-materials/bq_uniq_fan.webp', uniqGauntlet: 'images/beat-quest-materials/bq_uniq_gauntlet.webp',
  uniqTome: 'images/beat-quest-materials/bq_uniq_tome.webp', uniqGreatsword: 'images/beat-quest-materials/bq_uniq_greatsword.webp', uniqBaton: 'images/beat-quest-materials/bq_uniq_baton.webp',
});
const BQG_SHARD = (
  <svg className="shard" viewBox="0 0 28 28" aria-hidden="true"><image href={BEAT_QUEST_MAT_ART.shard} width="28" height="28" /></svg>
);
const BQG_STONE = (
  <svg className="shard" viewBox="0 0 28 28" aria-hidden="true"><polygon points="14,2 25,8 25,20 14,26 3,20 3,8" fill="#f0abfc" stroke="#05070f" strokeWidth="1.5" /><polygon points="14,8 20,11 20,17 14,20 8,17 8,11" fill="#fdf4ff" /></svg>
);
const BQG_SOUL = (
  <svg className="shard" viewBox="0 0 28 28" aria-hidden="true"><path d="M14 2C19 8 24 11 24 17a10 10 0 0 1-20 0c0-4 3-6 4-10 2 2 3 3 3 5 1-3 2-6 3-10Z" fill="#fde047" stroke="#05070f" strokeWidth="1.5" strokeLinejoin="round" /><path d="M14 13c2 2 4 4 4 6a4 4 0 0 1-8 0c0-2 2-4 4-6Z" fill="#fff7cc" /></svg>
);
const BQG_KEEPER = (
  <svg className="shard" viewBox="0 0 28 28" aria-hidden="true"><path d="M14 2 25 6V14C25 20 20 24 14 26 8 24 3 20 3 14V6Z" fill="#6ee7b7" stroke="#05070f" strokeWidth="1.5" strokeLinejoin="round" /><path d="M14 7 20 9V14C20 17 17 20 14 21Z" fill="#d1fae5" /></svg>
);
// 合成の箱。レア度の色は、箱の下の線で分ける
const BQG_BOX = <img className="fbox" src="images/ui/beat-quest-lab/fuse-box.webp" alt="" draggable={false} />;
// 数字で比べられる効き目(攻撃・体力・防御)。割合を % の整数で返す
// 表示の言葉だけを統一。技・装備の固有名や保存済みの刻印IDは変更しない。
const bqgStatCaption = (text) => typeof text === 'string' ? text.replace(/体力/g, 'ライフ') : text;
const BQG_NUM_FX = Object.freeze([['atk', '攻撃'], ['hp', 'ライフ'], ['guardUp', '防御'], ['holdUp', '長押し'], ['flickUp', 'フリック'], ['outerUp', '外側レーン'], ['marvUp', 'MARVELOUS'], ['fullUp', 'フルコンボ'], ['greatUp', 'GREAT 救い'], ['gutsStart', '初期ガッツ'], ['gutsCap', '最大ガッツ'], ['gutsRound', '自動ガッツ回復'], ['lifeRound', '自動ライフ回復']]);
// 固定ステータスは割合の効果とは別に表示する(最大ライフは戦いの数)。
const BQG_FLAT_FX = Object.freeze([['atkFlat', '攻撃'], ['hpFlat', '最大ライフ'], ['defFlat', '防御'], ['spdFlat', '素早さ']]);
const bqgFlatVal = (v) => Math.round(Number(v) || 0);
const bqgFlatText = (v) => v > 0 ? `+${v}` : v < 0 ? `−${Math.abs(v)}` : '—';
const bqgFlatRows = (now, next = {}) => BQG_FLAT_FX.filter(([k]) => bqgFlatVal(now[k]) || bqgFlatVal(next[k]));
const BeatQuestFlatForgeRows = ({ now, next = null }) => bqgFlatRows(now, next || {}).map(([k, label]) => {
  const a = bqgFlatVal(now[k]), b = bqgFlatVal(next && next[k]);
  return <div key={k} data-beat-quest-fixed-stat={k}><span>{label}(固定)</span><b className="num">{bqgFlatText(a)}{next && b !== a ? <em className={b > a ? 'up' : 'down'}> ▶ {bqgFlatText(b)}</em> : null}</b></div>;
});
// 装備の割合(%)の見せ方(社長 12/18「+2.7% のような小数が分かりにくい」→「効果は%のままでいいけど、いくつ増えるかの比較はわかるようにしたいね」)。
//   数字は強化(+1 ごとに 8%)・★・刻印(書いた値の 1/6)を掛けた後の値なので小数になる。式・保存は変えず、見せ方だけを変える
//   効果は整数の%に丸め、何に効くかの言葉で出す(長押しの成績 +6% など)。見比べの表だけ、その子の能力がいくつ増えるかを添える(+4%(+12))
const BQG_FX_AIM = Object.freeze({ atk: '攻撃', hp: 'ライフ', guardUp: '防御', holdUp: '長押しの成績', flickUp: 'フリックの成績', outerUp: '外側レーンの成績', marvUp: 'MARVELOUSのダメージ', fullUp: 'フルコンボのダメージ', greatUp: 'GREATの成績', tapUp: 'タップの成績', hateBias: 'ヘイト' });
// 0 でない値は 1% 未満でも 1% と出す(0% と出して「効いていない」と読ませない)
const bqgPctRound = (v) => { const n = Math.abs(Number(v) || 0) * 100; return n ? Math.max(1, Math.round(n)) : 0; };
const bqgSign = (v) => (v < 0 ? '−' : '+');
// その子の能力がその割合でいくつ増えるか(装備なしの能力に、その1つだけを掛けた差)。攻撃・防御・ライフ以外は null
const BQG_FX_STAT = Object.freeze({ atk: 'atk', hp: 'hp', guardUp: 'def' });
const bqgFxReal = (m, k, v) => {
  if (!m || !BQG_FX_STAT[k] || !Number.isFinite(v)) return null;
  const s = beatQuestMemberStats(m), f = BQG_FX_STAT[k];
  return beatQuestStatsWithFx(s, { [k]: v })[f] - beatQuestStatsWithFx(s, {})[f];
};
// 値だけ(+6%)
const bqgFxVal = (k, v) => (v ? `${bqgSign(v)}${bqgPctRound(v)}${k === 'gutsStart' || k === 'gutsCap' ? '' : '%'}` : '—'); // 初期ガッツと最大ガッツは点
// 見比べの表の値(+4%(+12))。m … その子(攻撃・防御・ライフはいくつ増えるかを添える)
const bqgFxCmp = (k, v, m) => { const r = v ? bqgFxReal(m, k, v) : null; return bqgFxVal(k, v) + (r ? `(${bqgSign(r)}${Math.abs(r).toLocaleString()})` : ''); };
// 見比べの表の欄(装備の詳細): +4% の下に小さく(+12)。狭い幅でも切れないよう2行にする
const BqgFxCell = ({ k, v, m, children = null }) => { const r = v ? bqgFxReal(m, k, v) : null; return <span className="num">{bqgFxVal(k, v)}{children}{r ? <small className="real">({bqgSign(r)}{Math.abs(r).toLocaleString()})</small> : null}</span>; };
// 名前つき(長押しの成績 +6%)。title … 言葉の表に無い物の名前
const bqgFxText = (k, v, title = '') => `${BQG_FX_AIM[k] || title} ${bqgFxVal(k, v)}`;
// 刻印1つ(強化・★こみ)の名前つきの字
const bqgInscFx = (x, it) => { const d = BEAT_QUEST_INSC_BY_ID[x.id]; return d ? bqgFxText(d.fx, beatQuestInscBattlePct(x, it) / 100, bqgStatCaption(d.name)) : ''; };
const bqgRealRarity = (it) => (
  (typeof beatQuestArmorRarityOf === 'function' && beatQuestArmorRarityOf(it)) || it.rarity || (BEAT_QUEST_GEAR_BY_ID[it.base] || {}).rarity || 'N'
);
// 絵を引く位(位の付いた品はその位・今の品はその品が当たる位)
const bqgRank = (it) => (typeof beatQuestGearArtRankOf === 'function' ? beatQuestGearArtRankOf({ ...it, from: it && it.from ? it.from : 'quest' }) : 0);
const bqgArmorTier = (it) => typeof beatQuestArmorTierOf === 'function' ? beatQuestArmorTierOf(it) : null;
const bqgPct = (v) => Math.round((Number(v) || 0) * 100);
// 札の右下に出す差(その子がいま付けている物に対して)。攻撃の差を先に、無ければ体力・防御。差が無ければ 0
const bqgCmp = (it, curIt) => { const a = beatQuestItemFx(it), c = curIt ? beatQuestItemFx(curIt) : {}; for (const [k] of BQG_NUM_FX) { const d = bqgPct(a[k]) - bqgPct(c[k]); if (d) return d; } return 0; };
// 装備の札。どの札も同じ項目(左下 付けている子の顔・右下 比べ・下の真ん中 鍵・左上の外 新着の点)。無い物は空ける
// 防具・アクセの装備ランクは、武器と同じく札の右下にローマ数字(Ⅰ〜Ⅹ)だけを出す。「○段」の字は出さない(社長 12/17・r1217-002 と同じ)
//   位の項目が無い今の品も、その品が当たる位で出す(beatQuestGearRankOf・台帳 r1217-009)
const bqgArmorRoman = (it) => { const t = typeof beatQuestGearRankOf === 'function' ? beatQuestGearRankOf(it) : bqgArmorTier(it); return t ? (BEAT_QUEST_WEAPON_ROMAN[t] || String(t)) : ''; };
// 持ち主の顔は、染めた色で出す(隊にいない子は、しまってある染めを見る)
const bqgOwnerOf = (sp) => { const p = BEAT_QUEST_STORE.get().party || {}; return (Array.isArray(p.members) && p.members.find((x) => x.sp === sp)) || { sp, colors: ((p.look || {})[sp] || {}).colors }; };
const BeatQuestGearTile = ({ it, deferArt = false, on = false, owner = '', cmp = 0, isNew = false, dim = false, chk = false, onClick, ...rest }) => {
  const b = BEAT_QUEST_GEAR_BY_ID[it.base], tier = bqgArmorRoman(it);
  return (
    <button type="button" {...rest} className={`mhqg-tile r${bqgRealRarity(it)}${dim ? ' dim' : ''}`} aria-pressed={on} aria-label={beatQuestItemName(it) || b.name} onClick={onClick}>
      <BeatQuestItemArt baseId={b.id} rank={bqgRank(it)} deferArt={deferArt} />
      {owner ? <BeatQuestFace className="own" m={bqgOwnerOf(owner)} size={32} /> : null}
      {cmp ? <i className={`cmp num ${cmp > 0 ? 'up' : 'down'}${tier ? ' hi' : ''}`}>{cmp > 0 ? '▲' : '▼'}{Math.abs(cmp)}</i> : null}
      {it.plus ? <i className="pl num">+{it.plus}</i> : null}
      {it.star > 1 ? <i className="st num">★{it.star}</i> : null}
      {tier ? <i className="tr num">{tier}</i> : null}
      {it.lock ? BQG_LOCK : null}
      {isNew ? <i className="dot" /> : null}
      {chk ? <i className="chk">✓</i> : null}
    </button>
  );
};
// 5枠で付けている組と数(beatQuestSetsOn と同じ形 [{ id, name, n, max }]・違う土台だけ数える)
const bqgSetsOn5 = (mine5, byUid) => {
  const got = {};
  for (const u of Object.values(mine5 || {})) { const it = byUid.get(u); const b = it && BEAT_QUEST_GEAR_BY_ID[it.base]; if (b && b.set && BEAT_QUEST_SET_BY_ID[b.set]) (got[b.set] = got[b.set] || new Set()).add(b.id); }
  return BEAT_QUEST_SETS.filter((x) => got[x.id]).map((x) => ({ id: x.id, name: x.name, n: got[x.id].size, max: x.bases.length }));
};
// その子の強さ(装備こみ)
// equip … 装備一式(武器の能力も足す)
const bqgStatsOf = (m, fx, armed = false, equip = null) => {
  const s = beatQuestStatsWithFx(beatQuestMemberStats(m), fx || {});
  const up = armed ? beatQuestArmLvUp(s.lv) : 1; // 新しい武器の時は、戦いと同じ伸びで見せる
  const W = beatQuestArmStatSum(armed && equip && equip.arms ? beatQuestArmsOf(equip.armWield, equip.arms, beatQuestMemberKey(m), equip.armSlots || 1) : []);
  return { lv: s.lv, atk: Math.round(s.atk * up) + W.atk, def: s.def + W.def, hp: Math.round(s.hp * up) + W.hp, speed: s.spd + W.spd };
};
// 図鑑に並べる物: 今の武器は形ごとに1つ(24種)・防具とアクセは中身のある土台だけ。分け方は持ち物と同じ(部位は beatQuestStoryEquipKind)
//   品の中身が無い土台(前の武器など)は、手に入らず埋まらないので並べない
//   ききのリボンは、レア度ごとに土台が分かれているだけの1つの品なので、1つにまとめる(どれか1つを拾えば見つけた事になる)
//   武器の表と部位の分け方は後ろの部品にあるので、開いた時に1回だけ作る
let bqgCodexList = null;
const bqgCodexAll = () => (bqgCodexList = bqgCodexList || [
  ...BEAT_QUEST_WEAPON_FORMS.map((f) => ({ id: `w:${f.id}`, form: f.id, tab: 'weapon', name: beatQuestArmKindName({ form: f.id }), rarity: 'N' })),
  ...Object.keys(BEAT_QUEST_GEAR_LOOKS).map((id) => BEAT_QUEST_GEAR_BY_ID[id]).filter((b) => b && !/^kiki_ribbon_[url]$/.test(b.id)).map((b) => ({ id: b.id, tab: beatQuestStoryEquipKind({ base: b.id, from: 'quest' }) === 'armor' ? 'armor' : 'acc', name: b.name, rarity: b.rarity }))
    .sort((a, b) => (a.tab === 'armor' ? 0 : 1) - (b.tab === 'armor' ? 0 : 1)),
]);
// 武器の形 → 見つけた品の並び [{ tier, uniq? }](装備ランクの小さい順・専用武器は後ろ)
const bqgCodexFound = (arms) => { const out = {}; for (const x of beatQuestArmsMet(arms)) { const m = /^([a-z]+)-(?:(\d+)|([\w]+))$/.exec(x); if (m) (out[m[1]] = out[m[1]] || []).push(m[2] ? { tier: Number(m[2]) } : { tier: 1, uniq: m[3] }); } for (const l of Object.values(out)) l.sort((a, b) => !!a.uniq - !!b.uniq || a.tier - b.tier); return out; };
const bqgCodexBases = (id) => (id === 'kiki_ribbon_n' ? ['n', 'u', 'r', 'l'].map((r) => `kiki_ribbon_${r}`) : [id]);
// 今の版で手に入る道がある品か。無い品は並べず、総数にも入れない(もう見つけた品は出す)。
//   武器 … 落ちる種類(体験版は3体のだれかが使える種類だけ・beatQuestFarmForms)か、遊べる話で渡す武器 / 防具・アクセ … 遊べる章までに落ちる品。使える子や章が増えれば、自動で並ぶ
const bqgCodexWays = () => {
  const chapters = beatQuestStoryChapterList(), eps = chapters.reduce((n, c) => n + c.episodes.length, 0), last = Math.max(0, ...chapters.map((c) => c.chapter));
  const forms = new Set(beatQuestFarmForms('', 0)); for (let no = 1; no <= eps; no++) for (const [form] of beatQuestArmGiftsOf(no)) forms.add(form);
  return (c) => (c.form ? forms.has(c.form) : bqgCodexBases(c.id).some((id) => (BEAT_QUEST_GEAR_BY_ID[id].chapter || 1) <= last));
};
// 持ち物の絞り込み(その場だけ・保存しない)。rar … 選んだレア度の id / free … 付けていない物 / fresh … 新着 / open … 鍵なし
const BQG_FILTER_NONE = Object.freeze({ rar: [], insc: [], free: false, fresh: false, open: false });
const bqgFilterCount = (f) => (f.rar.length ? 1 : 0) + (f.insc.length ? 1 : 0) + (f.free ? 1 : 0) + (f.fresh ? 1 : 0) + (f.open ? 1 : 0);
const bqgFilterHit = (f, it, worn, seen) => (!f.rar.length || f.rar.includes(bqgRealRarity(it))) && (!f.insc.length || (it.insc || []).some((x) => f.insc.includes(x.id))) && (!f.free || !worn.has(it.uid)) && (!f.fresh || !seen.has(it.uid)) && (!f.open || !it.lock);
const BQG_FILTER_FLAGS = Object.freeze([['free', '付けていない物'], ['fresh', '新着'], ['open', '鍵なし']]);
// 絞り込みの窓。count(f) … その条件で残る数
const BeatQuestGearFilter = ({ value, count, onApply, onClose }) => {
  const [f, setF] = React.useState(value);
  const tog = (id) => setF({ ...f, rar: f.rar.includes(id) ? f.rar.filter((x) => x !== id) : [...f.rar, id] });
  return (
    <ModalSheet title="絞り込み" onClose={onClose} dataProps={{ 'data-beat-quest-gear-filter': '' }}
      footer={<div className="mhqg-d foot2"><ModalSheetButton data-beat-quest-gear-filter-clear onClick={() => setF(BQG_FILTER_NONE)}>全部外す</ModalSheetButton><ModalSheetButton kind="go" data-beat-quest-gear-filter-go onClick={() => { onApply(f); onClose(); }}>{count(f)}個を見る</ModalSheetButton></div>}>
      <BeatQuestGearStyle />
      <div className="mhqg mhqg-f" style={{ height: 'auto', background: 'none' }}>
        <h4>レア度</h4>
        <div className="cs">{BEAT_QUEST_RARITIES.map((r) => <ChipButton key={r.id} data-beat-quest-gear-filter-rar={r.id} className={`rc r${r.id}`} aria-pressed={f.rar.includes(r.id)} onClick={() => tog(r.id)}>{r.name}</ChipButton>)}</div>
        <h4>刻印</h4>
        <div className="cs">{BEAT_QUEST_INSCS.filter((x) => x.live).map((x) => <ChipButton key={x.id} data-beat-quest-gear-filter-insc={x.id} aria-pressed={f.insc.includes(x.id)} onClick={() => setF({ ...f, insc: f.insc.includes(x.id) ? f.insc.filter((y) => y !== x.id) : [...f.insc, x.id] })}>{bqgStatCaption(x.name)}</ChipButton>)}</div>
        <h4>そのほか</h4>
        <div className="cs" style={{ marginBottom: 0 }}>{BQG_FILTER_FLAGS.map(([k, label]) => <ChipButton key={k} data-beat-quest-gear-filter-flag={k} aria-pressed={!!f[k]} onClick={() => setF({ ...f, [k]: !f[k] })}>{label}</ChipButton>)}</div>
      </div>
    </ModalSheet>
  );
};
// 図鑑(まだ拾っていない物は影と「？？？」。押すと下に名前と入手先)。武器は、見つけた中でいちばん上の装備ランクの絵
const BeatQuestGearCodex = ({ st, onBack, lab = '' }) => {
  const [tab, setTab] = React.useState('all');
  const [sel, setSel] = React.useState('');
  const every = bqgCodexAll();
  const found = bqgCodexFound(st.arms), had = beatQuestCodexGot(st.codex, st.gear), got = new Set(every.filter((c) => (c.form ? found[c.form] : bqgCodexBases(c.id).some((id) => had.has(id)))).map((c) => c.id));
  const way = bqgCodexWays(), all = every.filter((c) => got.has(c.id) || way(c));
  const inTab = (id) => all.filter((c) => id === 'all' || c.tab === id);
  const list = inTab(tab), total = all.length, have = all.filter((c) => got.has(c.id)).length;
  const cur = all.find((c) => c.id === sel) || null, curGot = cur && got.has(cur.id), curBase = cur && !cur.form ? BEAT_QUEST_GEAR_BY_ID[cur.id] : null;
  const realSlot = curBase ? BEAT_GEAR_SLOTS.find((x) => x.id === beatGearSlotOf({ base: curBase.id, from: 'quest' })) : null;
  const how = !curBase ? '物語や鍛冶場で手に入る' : curBase.chapter ? `第${curBase.chapter}章以降の物語・修行` : '第1章から';
  // 見つけていない品は、その品の絵を黒くした影(絵は同じ物。黒くするのは CSS の .unk)。武器は、見つけた中でいちばん上の装備ランク(専用だけなら専用の絵)
  const art = (c) => { if (!c.form) return <BeatQuestItemArt baseId={c.id} />; const l = (found[c.form] || []).filter((x) => !x.uniq), top = l[l.length - 1] || (found[c.form] || [])[0] || { tier: 1 }; return <BeatQuestWeaponArt w={{ form: c.form, rarity: 'N', ...top }} />; };
  return (
    <div data-mh-screen data-beat-quest-gear="codex" className="mhqg"><BeatQuestGearStyle lab={lab} />
      <div className="mhqg-hd"><ScreenHead title="図鑑" onBack={onBack} backLabel="持ち物へ" compact right={beatQuestGearHeadRight(<span className="num" style={{ fontSize: 13, whiteSpace: 'nowrap' }}><b style={{ fontSize: 20, fontWeight: 900 }}>{have}</b>/{total}</span>)} /></div>
      <div className="mhqg-bar"><i style={{ width: `${Math.round((have / total) * 100)}%` }} /></div>
      <div className="mhqg-tabs two" data-beat-quest-gear-codex-tabs>
        {[{ id: 'all', name: '全部' }, ...BQG_INV_TABS].map((g) => <button key={g.id} type="button" aria-pressed={tab === g.id} onClick={() => { setTab(g.id); setSel(''); }}>{g.name}<small className="num">{inTab(g.id).filter((c) => got.has(c.id)).length}/{inTab(g.id).length}</small></button>)}
      </div>
      <div className="mhqg-list">
        <div className="mhqg-grid g5">
          {list.map((c) => {
            const ok = got.has(c.id), n = bqgCodexBases(c.id).reduce((k, id) => k + (st.codex.got[id] || 0), 0);
            return (
              <div key={c.id} className="mhqg-cx">
                <button type="button" data-beat-quest-gear-codex-item={c.id} className={`mhqg-tile ${ok ? `r${c.rarity}` : 'unk'}`} aria-pressed={sel === c.id} aria-label={ok ? c.name : '未入手の装備'} onClick={() => setSel(c.id)}>
                  {art(c)}{ok && n > 1 ? <i className="got num">×{n}</i> : null}
                </button>
                <p style={JA_WRAP_STYLE}>{ok ? beatQuestNmCut(c.name) : '？？？'}</p>
              </div>
            );
          })}
        </div>
      </div>
      <div className={`mhqg-hint${cur && curGot ? ` r${cur.rarity}` : ''}`} data-beat-quest-gear-codex-hint>
        {cur ? <>
          <span className={`mhqg-tile ${curGot ? `r${cur.rarity}` : 'unk'}`} style={{ display: 'block' }}>{art(cur)}</span>
          <div><b style={JA_WRAP_STYLE}>{curGot ? beatQuestNmCut(cur.name) : '？？？'}</b><span>{realSlot ? realSlot.name : '武器'}・{!curGot ? how : curBase ? bqgStatCaption(curBase.gain) : `見つけた品 ${found[cur.form].length}つ`}</span></div>
        </> : <div><b>装備の図鑑</b><span>{have}種類を拾った</span></div>}
      </div>
    </div>
  );
};
const BQG_SORT_ITEMS = Object.freeze([{ id: 'new', label: '新しい順' }, { id: 'rarity', label: 'レア度' }, { id: 'power', label: '強さ' }]);
// レア度の順では、同じレア度の中で同じ種類を隣に並べる(たくさん持っても、かぶりを見つけやすい)
const BQG_BASE_AT = new Map(BEAT_QUEST_GEAR_BASES.map((b, i) => [b.id, i]));
const bqgSorted = (items, sort) => {
  const list = items.map((it, i) => ({ it, i, at: BQG_BASE_AT.get(it.base) || 0, v: sort === 'new' ? 0 : beatQuestItemScore(it) }));
  if (sort === 'rarity') list.sort((x, y) => BEAT_QUEST_RARITY_RANK[bqgRealRarity(y.it)] - BEAT_QUEST_RARITY_RANK[bqgRealRarity(x.it)] || x.at - y.at || y.v - x.v || y.i - x.i);
  else if (sort === 'power') list.sort((x, y) => y.v - x.v || y.i - x.i);
  else list.sort((x, y) => y.i - x.i);
  return list.map((x) => x.it);
};

// 持ち物の札(物語・修行)。枠は 武器・防具・アクセ1〜3 で、物の側の枠の名前(腕・胸・お守り・楽器)と違うので、種類(防具 armor・アクセ acc)で分ける
const BQG_INV_TABS = Object.freeze([{ id: 'weapon', name: '武器' }, { id: 'armor', name: '防具' }, { id: 'acc', name: 'アクセ' }]);
const bqgInvTabOf = (it) => beatQuestStoryEquipKind({ ...it, from: 'quest' }) || 'weapon';
// 持ち物に並べる今の武器の順。新しい順は、後から袋へ入った物が先
const bqgArmsSorted = (ws, sort) => {
  const list = ws.map((w, i) => ({ w, i })), rank = (x) => BEAT_QUEST_RARITY_RANK[x.w.rarity];
  if (sort === 'rarity') { const at = (x) => BEAT_QUEST_WEAPON_FORMS.findIndex((f) => f.id === x.w.form); list.sort((x, y) => rank(y) - rank(x) || at(x) - at(y) || beatQuestArmAtkUp(y.w) - beatQuestArmAtkUp(x.w) || y.i - x.i); }
  else if (sort === 'power') list.sort((x, y) => beatQuestArmAtkUp(y.w) - beatQuestArmAtkUp(x.w) || rank(y) - rank(x) || y.i - x.i);
  else list.sort((x, y) => y.i - x.i);
  return list.map((x) => x.w);
};

// 装備の詳細(今の物との比べ・鍵・付ける/外す・捨てる)
// 武器の窓(社長 12/18「武器の詳しい窓が古い作りのまま」)。防具・アクセサリーの見比べと戦利品の詳細にそろえた形:
//   上に今の武器(候補を選んだら候補)の絵・レア度・装備ランク・名前・形と型 → 候補の札 → 能力の見比べ(今・候補・差)→ 武器の特殊効果 → 使える技
//   候補を選んでから「持たせる」で持たせる(防具・アクセサリーと同じ2手)。強化(第4話で解放の後)・技セット・外すは今の武器に
//   statsOf(uid) … その武器を持たせた時の能力(null は外した時)
const BQG_STAT_ROWS = Object.freeze([['atk', '攻撃'], ['def', '防御'], ['hp', 'ライフ'], ['speed', '素早さ']]);
const BeatQuestWeaponWindow = ({ cur, list, stats, statsOf, onClose, onForge, onWield, onTechSet }) => {
  const [cand, setCand] = React.useState(undefined); // undefined … 選ぶ前 / null … 外した場合 / uid … 候補
  const pickW = cand ? list.find((w) => w.uid === cand) || null : null;
  const comparing = cand !== undefined && cand !== (cur ? cur.uid : null);
  const shown = cand === undefined ? cur : pickW;
  const after = comparing ? statsOf(cand) : null;
  const wName = (w) => w ? beatQuestWeaponTierName(w) + (w.plus ? ' +' + w.plus : '') : 'なし';
  const leanOf = (w) => w ? bqgStatCaption(beatQuestWeaponLeanText(w.form)) : 'なし';
  const form = shown && BEAT_QUEST_WEAPON_FORM_BY_ID[shown.form];
  const r = shown && (BEAT_QUEST_RARITY_BY_ID[shown.rarity] || BEAT_QUEST_RARITIES[0]);
  const rank = shown ? beatQuestWeaponTierRoman(shown) : '';
  const techs = shown ? beatQuestWeaponActiveTechs(shown) : [];
  return (
    <section className="mhqg-pick mhqg-compare mhqg-wwin" data-beat-quest-gear-pick="weapon" data-beat-quest-weapon-window aria-label="武器を見比べる">
      <div className="tools"><b>武器を見比べる</b><ChipButton onClick={onClose}>閉じる</ChipButton></div>
      <div className="mhqg-compare-scroll">
        <div className={`mhqg-whero${shown ? ' r' + shown.rarity : ''}`} data-beat-quest-weapon-hero>
          <span className="art">{shown ? <BeatQuestWeaponArt w={shown} /> : null}</span>
          <span className="nm">
            {shown ? <small className="r">{r.name}{shown.star > 1 ? '・★' + shown.star : ''}{rank ? <em>装備ランク {rank}</em> : null}</small> : <small>{comparing ? '候補' : '今の武器'}</small>}
            <b>{wName(shown)}</b>
            {shown ? <small>{beatQuestWeaponSubName(shown)}{form ? '・' + form.name : ''}</small> : <small>{comparing ? '武器を外すと、このモンスター自身の技だけで戦います' : '下の候補から選ぶ'}</small>}
          </span>
        </div>
        {list.length ? <div className="mhqg-story-choices" aria-label="武器の候補">
          {list.map((w) => <button key={w.uid} type="button" className={'r' + w.rarity} data-beat-quest-weapon-candidate={w.uid} aria-pressed={(cand === undefined ? cur && cur.uid : cand) === w.uid}
            onClick={() => setCand(cur && w.uid === cur.uid ? undefined : w.uid)}>
            <span className="art"><BeatQuestWeaponArt w={w} /></span>
            <span className="label"><b>{wName(w)}</b><small><i>{(BEAT_QUEST_RARITY_BY_ID[w.rarity] || {}).name}</i> ・ {cur && w.uid === cur.uid ? '装備中' : beatQuestWeaponTierRoman(w)}</small></span>
          </button>)}
        </div> : <p className="mhqg-compare-guide">このモンスターの武器はありません。クエストの戦利品で入手できます。</p>}
        {comparing ? <>
          <table className="mhqg-compare-table" aria-label="武器による能力の変化">
            <colgroup><col /><col /><col /><col /></colgroup>
            <thead><tr><th scope="col">能力</th><th scope="col"><small>今</small><strong>{wName(cur)}</strong></th>
              <th scope="col"><small>候補</small><strong>{cand === null ? '外す' : wName(pickW)}</strong></th><th scope="col">差</th></tr></thead>
            <tbody>{BQG_STAT_ROWS.map(([k, title]) => {
              const d = after ? after[k] - stats[k] : 0;
              return <tr key={k}><th scope="row">{title}</th><td>{stats[k].toLocaleString()}</td><td>{after ? after[k].toLocaleString() : '—'}</td>
                <td className={d > 0 ? 'gain' : d < 0 ? 'loss' : 'same'}>{d ? `${d > 0 ? '+' : '−'}${Math.abs(d).toLocaleString()}` : '—'}</td></tr>;
            })}</tbody>
          </table>
          <div className="mhqg-story-diff mhqg-compare-effect" data-beat-quest-weapon-lean>
            <div><b>今の特殊効果</b><span>{leanOf(cur)}</span></div>
            <div><b>候補の特殊効果</b><span>{leanOf(pickW)}</span></div>
          </div>
        </> : shown ? <p className="mhqg-compare-guide mhqg-compare-effect" data-beat-quest-weapon-lean><b>特殊効果</b> {leanOf(shown)}</p> : null}
        {techs.length ? <div className="mhqg-wtechs" data-beat-quest-weapon-techs><b>使える技</b>
          {techs.map((t) => <article key={t.id} data-beat-quest-weapon-tech={t.id}>
            <h5>{t.name}</h5>
            <p>ランク{beatQuestTechRank(t)} ・ {t.help || `威力 ${beatQuestPowText(t)}`} ・ ガッツ {beatQuestTechCost(t)}</p>
            {beatQuestHabitText(t.habit) ? <p>{bqgStatCaption(beatQuestHabitText(t.habit))}</p> : null}
            <ul>{beatQuestTechEffects(t, { sp: shown.sp }).map((e) => <li key={e.id}><b>{bqgStatCaption(e.name)} {beatQuestFxNumText(e)}</b>{e.turns ? ' ・ ' + e.turns + 'ラウンド' : ''}<br />{bqgStatCaption(e.text)}</li>)}</ul>
          </article>)}
        </div> : null}
      </div>
      <div className="mhqg-compare-actions">
        {comparing ? <>
          <ChipButton data-beat-quest-weapon-reselect onClick={() => setCand(undefined)}>候補を選び直す</ChipButton>
          <PlateButton data-beat-quest-weapon-wield onClick={() => { onWield(cand); setCand(undefined); }}>{cand === null ? '武器を外す' : '持たせる'}</PlateButton>
        </> : cur ? <>
          {onForge ? <ChipButton data-beat-quest-gear-wforge onClick={() => onForge(cur.uid)}>強化</ChipButton> : null}
          {onTechSet && beatQuestWeaponActiveTechs(cur).length ? <ChipButton data-beat-quest-gear-tech-set onClick={onTechSet}>技セット</ChipButton> : null}
          <ChipButton data-beat-quest-gear-unwield onClick={() => setCand(null)}>外す</ChipButton>
        </> : null}
      </div>
    </section>
  );
};
const BeatQuestGearDetail = ({ st, it, m, gc = null, gcByUid = null, onClose, onForge = null, forgeName = '鍛冶場', storyMode = false, storyRows = null }) => {
  const [sure, setSure] = React.useState(false);
  const b = BEAT_QUEST_GEAR_BY_ID[it.base], rarity = bqgRealRarity(it), r = BEAT_QUEST_RARITY_BY_ID[rarity], armorTier = bqgArmorTier(it);
  const slotId = gc ? beatGearSlotOf({ ...it, from: 'quest' }) : b.slot;
  const kind = storyMode && gc ? beatQuestStoryEquipKind({ ...it, from: 'quest' }) : ''; // 物語・修行では 防具 armor・アクセ acc(武器の枠の物は空)
  const slot = kind ? { name: kind === 'armor' ? '防具' : 'アクセ' } : (gc ? BEAT_GEAR_SLOTS : BEAT_QUEST_GEAR_SLOTS).find((x) => x.id === slotId);
  const key = beatQuestMemberKey(m), name = m.name || beatQuestMonName(m.sp);
  // 物語・修行の付け方(防具1・アクセ3)を、枠の名前つきの形にして読む。アクセは枠が3つあるので、比べる相手は同じ物を付けている枠か空き、無ければ先頭
  const loadout = kind && storyRows ? Object.fromEntries(Object.entries(storyRows).map(([k, r]) => [k, { armor: r.armor, acc0: r.acc[0], acc1: r.acc[1], acc2: r.acc[2] }])) : (gc ? gc.loadout.quest : st.loadout) || {}, mine = loadout[key] || {};
  const at = !(kind && storyRows) ? slotId : kind === 'armor' ? 'armor' : ['acc0', 'acc1', 'acc2'].find((k) => mine[k] === it.uid) || ['acc0', 'acc1', 'acc2'].find((k) => !mine[k]) || 'acc0';
  const curIt = gc ? gcByUid.get(mine[at]) : st.gear.items.find((x) => x.uid === mine[at]);
  const cur = curIt && curIt.uid !== it.uid ? (gc ? beatGearBaseOf(curIt) : BEAT_QUEST_GEAR_BY_ID[curIt.base]) : null;
  const worn = mine[at] === it.uid;
  const ownerKey = Object.keys(loadout).find((k) => Object.values(loadout[k]).includes(it.uid));
  const owner = ownerKey ? st.party.members.find((x) => beatQuestMemberKey(x) === ownerKey) : null;
  const fxB = beatQuestItemFx(it), fxC = cur ? (gc ? beatGearBattleFx(curIt) : beatQuestItemFx(curIt)) : {};
  const rows = BQG_NUM_FX.filter(([k]) => fxB[k] || fxC[k]);
  const fixedRows = bqgFlatRows(fxB, fxC);
  const hateRows = fxB.hateBias || fxC.hateBias ? [bqgPct(fxC.hateBias), bqgPct(fxB.hateBias)] : null;
  // セット: この子がいま付けている数と、これを付けた時の数(同じ枠の物と入れ替える)
  const setDef = b.set ? BEAT_QUEST_SET_BY_ID[b.set] : null;
  const setCount = (mEq) => {
    if (!setDef) return 0;
    const list = gc ? bqgSetsOn5(mEq, gcByUid) : beatQuestSetsOn({ ...loadout, [key]: mEq }, st.gear, key);
    const x = list.find((y) => y.id === setDef.id);
    return x ? x.n : 0;
  };
  const used = beatQuestSlotWornText(st, 'gear', it.uid);
  const setNow = setCount(mine), setAfter = setCount({ ...mine, [at]: it.uid });
  if (kind && typeof beatQuestArmsOn === 'function' && beatQuestArmsOn(st)) return <BeatQuestStoryGearDetail st={st} it={it} kind={slot.name} owner={owner} onClose={onClose} onForge={onForge} forgeName={forgeName} />; // 物語・修行(39-beat-quest-item-ui.jsx)
  return (
    <ModalSheet title="装備の詳細" onClose={onClose} dataProps={{ 'data-beat-quest-gear-detail': b.id }}
      footer={<div className={`mhqg-d foot2`}>
        <ModalSheetButton back onClick={onClose}>閉じる</ModalSheetButton>
        {storyMode && slotId !== 'weapon' ? <span>付け替えは装備枠から</span> :
          <ModalSheetButton kind="go" data-beat-quest-gear-equip onClick={() => { void (gc ? beatQuestEquip5(key, slotId, worn ? null : it.uid) : beatQuestEquip(key, slotId, worn ? null : it.uid)); onClose(); }}>{worn ? '外す' : `${name}に付ける`}</ModalSheetButton>}
      </div>}>
      <BeatQuestGearStyle />
      <div className={`mhqg mhqg-d r${rarity}`} style={{ height: 'auto', background: 'none' }}>
        <div className="top">
          <BeatQuestGearTile it={{ ...it, lock: false }} />
          <div className="nm"><b>{beatQuestItemName(it)}</b><span>{r.name}・{slot ? slot.name : ''}{it.star > 1 ? `・★${it.star}` : ''}{it.plus ? `・+${it.plus}` : ''}{it.lb ? '・刻印の枠+1' : ''}</span><span style={{ whiteSpace: 'normal', wordBreak: 'auto-phrase' }}>{used || (owner ? `${owner.name || beatQuestMonName(owner.sp)}が装備中` : '誰も付けていない')}</span>
            {setDef ? <span className="set" data-beat-quest-gear-set-row={setDef.id}><b>{setDef.name} <em className="num">{setNow}/{setDef.bases.length}{setAfter !== setNow ? ` → ${setAfter}` : ''}</em></b><small>2つ {bqgStatCaption(setDef.twoShort)}</small><small>3つ {bqgStatCaption(setDef.threeShort)}</small></span> : null}</div>
          <div className="ops">
            {onForge ? <ChipButton data-beat-quest-gear-forge-open onClick={() => { onClose(); onForge(it.uid); }}>{forgeName}</ChipButton> : null}
            <ChipButton data-beat-quest-gear-lock className={it.lock ? 'on' : ''} aria-pressed={!!it.lock} onClick={() => void beatQuestSetGearLock(it.uid, !it.lock)}>鍵</ChipButton>
            {!used && !owner && !it.lock ? <ChipButton data-beat-quest-gear-discard onClick={() => { if (!sure) { setSure(true); return; } void beatQuestDiscardGear(it.uid); onClose(); }}>{sure ? '本当に分解' : '分解'}</ChipButton> : null}
          </div>
        </div>
        {fixedRows.length ? (
          <div className="tbl" data-beat-quest-fixed-stats>
            <div><span>固定ステータス</span><span>今の物</span><span>この装備</span></div>
            {fixedRows.map(([k, label]) => <div key={k}><span>{label}</span><span className="num">{bqgFlatText(bqgFlatVal(fxC[k]))}</span><span className="num">{bqgFlatText(bqgFlatVal(fxB[k]))}</span></div>)}
          </div>
        ) : null}
        {rows.length ? (
          <div className="tbl">
            <div><span>{name}では</span><span>今の物</span><span>この装備</span></div>
            {rows.map(([k, label]) => { const ra = bqgFxReal(m, k, fxC[k] || 0), rz = bqgFxReal(m, k, fxB[k] || 0), d = ra !== null ? rz - ra : bqgPct(fxB[k]) - bqgPct(fxC[k]); return <div key={k}><span>{BQG_FX_AIM[k] || label}</span><BqgFxCell k={k} v={fxC[k]} m={m} /><BqgFxCell k={k} v={fxB[k]} m={m}>{d ? <em className={d > 0 ? 'up' : 'down'}>{d > 0 ? '▲' : '▼'}{Math.abs(d).toLocaleString()}</em> : null}</BqgFxCell></div>; })}
          </div>
        ) : null}
        {hateRows ? <div className="tbl" data-beat-quest-hate-effect>
          <div><span>ヘイト</span><span>今の物</span><span>この装備</span></div>
          <div><span>単体技の狙い</span><span className="num">{bqgFxVal('hateBias', fxC.hateBias)}</span><span className="num">{bqgFxVal('hateBias', fxB.hateBias)}</span></div>
        </div> : null}
        <div className="insc" data-beat-quest-gear-insc>
          <i>刻印</i>
          {Array.from({ length: BEAT_QUEST_INSC_SLOTS + (it.lb ? 1 : 0) }, (_, i) => { const x = (it.insc || [])[i], d = x && BEAT_QUEST_INSC_BY_ID[x.id]; return d ? <span key={i} className="num">{bqgInscFx(x, it)}</span> : <span key={i} className="none">—</span>; })}
        </div>
        {!armorTier || !b.chapter ? <div className="fx"><p><i>力</i><span>{bqgStatCaption(b.gain)}</span></p><p><i>引き換え</i><span className="cost">{bqgStatCaption(b.cost) || '—'}</span></p></div> : null}
        {cur ? <div className="fx cur"><p><i>今の物</i><span>{beatQuestItemName(curIt) || cur.name}</span></p>{bqgArmorTier(curIt) && cur.chapter ? null : <><p><i>力</i><span>{bqgStatCaption(cur.gain) || '—'}</span></p><p><i>引き換え</i><span className="cost">{bqgStatCaption(cur.cost) || '—'}</span></p></>}</div> : null}
      </div>
    </ModalSheet>
  );
};

// 鍛冶場(強化 +1〜+10)。数字は BEAT_QUEST_FORGE の表から読む。+5 までは押しっぱなしで続けて鍛える
const BeatQuestGearForge = ({ st: stNow, it: itNow, story, onBack }) => {
  const lab = beatQuestLabMode(story), show = useBeatQuestLabWork(stNow, !!lab), st = show.st; // 鍛えている間は、押す前の数字のまま
  const it = (show.work && st.gear.items.find((x) => x.uid === itNow.uid)) || itNow;
  const b = BEAT_QUEST_GEAR_BY_ID[it.base], rarity = bqgRealRarity(it), r = BEAT_QUEST_RARITY_BY_ID[rarity], armorTier = bqgArmorTier(it);
  const armorLocked = typeof BEAT_QUEST_GEAR_BAG !== 'undefined' && BEAT_QUEST_GEAR_BAG.armorState() === 'broken' && typeof beatQuestArmorUidOk === 'function' && beatQuestArmorUidOk(it.uid);
  const plus = it.plus || 0, top = typeof beatQuestGearForgeQuote === 'function' ? beatQuestGearForgeQuote(it).max : BEAT_QUEST_FORGE.plusMax;
  const max = plus >= top, can = beatQuestCanEnhance(it);
  const quote = typeof beatQuestGearForgeQuote === 'function' ? beatQuestGearForgeQuote(it) : null;
  const cost = max ? 0 : quote ? quote.cost : BEAT_QUEST_FORGE.cost[plus], lack = st.mats.shard < cost;
  const now = beatQuestItemFx(it), next = beatQuestItemFx({ ...it, plus: plus + 1 });
  const rows = BQG_NUM_FX.filter(([k]) => now[k] > 0);
  const flash = st.forge && st.forge.uid === it.uid ? st.forge : null;
  const [shown, setShown] = React.useState(0); // 見せ終えた結果の通し番号(画面を開いた時の古い結果は出さない)
  React.useEffect(() => { setShown((st.forge && st.forge.n) || 0); }, []);
  const hold = React.useRef(0);
  const stop = () => { if (hold.current) { clearInterval(hold.current); hold.current = 0; } };
  React.useEffect(() => stop, []);
  const ok = can && !max && !lack && !!st.farmOk;
  const live = React.useRef({}); live.current = { ok, plus, work: show.work };
  const press = () => { // 1回鍛える。+5 までは押している間つづける(賭けになる +6 からは1回ずつ)
    if (show.work) { show.skip(); return; } if (!ok) return; void show.run(() => beatQuestEnhanceGear(it.uid));
    if (plus < 4) { stop(); hold.current = setInterval(() => { const c = live.current; if (c.work) return; if (!c.ok || c.plus >= 5) { stop(); return; } void show.run(() => beatQuestEnhanceGear(it.uid), BEAT_QUEST_LAB_WORK_FAST); }, 420); }
  };
  const result = flash && flash.n > shown && !show.work ? flash.result : '', wide = useBqgWide(), [busy, setBusy] = React.useState(false);
  const limit = async (fn) => { if (busy) return null; setBusy(true); try { return await show.run(fn, undefined, { k: 'dup' }); } finally { setBusy(false); } };
  const [mode, setMode] = React.useState('plus'); // plus 強化 / dup 限界突破 / star 進化 / limit 刻印の枠(前の「限界突破」。保存の項目は lb のまま)
  const star = it.star || 1, starMax = star >= BEAT_QUEST_FORGE.starMax, ecost = beatQuestEvolveCost(it);
  const evPlus = armorTier ? plus : 0;
  const evNow = armorTier ? now : beatQuestItemFx({ ...it, plus: 0 });
  const evNext = beatQuestItemFx({ ...it, plus: evPlus, star: star + 1 });
  const evOk = !!st.farmOk && can && !starMax && plus >= top && ecost && st.mats.stone >= ecost.stone && st.mats.shard >= ecost.shard;
  const fodder = beatQuestLimitFodder(st.gear, beatQuestWornLoadout(st), it.uid);
  const stamp = { ok: '成功', fail: '失敗', evolve: '進化', limit: '枠が増えた', dup: '突破', inherit: '継承', reroll: '作り直し' }[result] || '';
  // 継承(この装備が受ける側)・作り直し
  const insc = it.insc || [], slotsN = beatQuestInscSlots(it), free = insc.length < slotsN;
  const donors = beatQuestInheritDonors(st.gear, beatQuestWornLoadout(st), it.uid);
  const [donorUid, setDonorUid] = React.useState(''), [giveId, setGiveId] = React.useState(''), [reId, setReId] = React.useState(''), [reSure, setReSure] = React.useState(false);
  const donor = donors.find((x) => x.uid === donorUid) || null;
  const give = donor && donor.insc.find((x) => x.id === giveId) ? giveId : '';
  const giveOk = (x) => free && !insc.some((y) => y.id === x.id);
  const inhCost = donor ? beatQuestRerollCost(donor) : 0, inhOk = !!st.farmOk && !!give && giveOk({ id: give }) && st.mats.shard >= inhCost;
  const reCost = beatQuestRerollCost(it), rePick = insc.some((x) => x.id === reId) ? reId : '', reOk = !!st.farmOk && !!rePick && st.mats.shard >= reCost;
  const inscChip = (x, o = {}) => { const d = BEAT_QUEST_INSC_BY_ID[x.id]; return <span key={x.id} className={`num${o.hot ? ' hot' : ''}`}>{d ? bqgInscFx(x, it) : ''}</span>; };
  const mat = (icon, name, have, need) => <div>{icon}<span>{name}<small className="num"><b className={have < need ? 'down' : ''}>{have.toLocaleString()}</b> / {need}</small></span></div>;
  return (
    <div data-mh-screen data-beat-quest-gear="forge" className={`mhqg r${rarity}`}><BeatQuestGearStyle />
      <div className="mhqg-hd"><ScreenHead title={beatQuestLabTitle(story, '強化', '鍛冶場')} onBack={onBack} backLabel="持ち物へ" compact right={beatQuestGearHeadRight(<span className="mhqg-mat" data-beat-quest-gear-shard>{mode === 'star' ? <>{BQG_STONE}<b className="num">{st.mats.stone.toLocaleString()}</b></> : null}{BQG_SHARD}<b className="num">{st.mats.shard.toLocaleString()}</b></span>)} /></div>
      <div className="mhqg-tabs" data-beat-quest-gear-forge-tabs>
        {[['plus', '強化'], ['dup', '限界突破'], ['star', '進化'], ['limit', '刻印の枠'], ['inherit', '継承'], ['reroll', '作り直し']].filter(([id]) => (id === 'dup' ? beatQuestFarmOpen(story, 'dup') : beatQuestChapterForgeOpen(story, id))).map(([id, name]) => <button key={id} type="button" data-beat-quest-gear-forge-tab={id} aria-pressed={mode === id} onClick={() => { stop(); setMode(id); }}>{name}</button>)}
      </div>
      <div className="mhqg-forge two-pane">
        {/* 防具の段の控えが読めない間は、段の品の強化だけを止める(書き換えは袋の窓口が断る・ほかの記録は守られている) */}
        {armorLocked ? <p className="mhqg-note" data-beat-quest-armor-broken style={{ whiteSpace: 'normal', color: '#fca5a5' }}>{BEAT_QUEST_ARMOR_BROKEN_NOTE}</p> : null}
        {!st.farmOk && mode !== 'limit' ? <BeatQuestFarmBad st={st} /> : null}
        {<div className={`mhqg-stage${star > 1 ? ' lit' : ''}${lab ? ' lab' : ''}`} data-beat-quest-lab={lab || undefined} data-beat-quest-gear-stage>
          {lab ? <BeatQuestLabCrew target={mode} work={show.work} result={result} n={flash ? flash.n : 0} can={ok} lack={mode === 'plus' && can && !max && !!st.farmOk && lack} /> : null}
          <p className="cap"><b>{beatQuestItemName(it)}{mode === 'dup' && plus ? ` +${plus}` : ''}</b><span>{r.name}{star > 1 ? `・★${star}` : ''}{mode !== 'dup' && it.dup ? `・${it.dup}凸` : ''}</span></p>
          <BeatQuestItemArt baseId={b.id} rank={bqgRank(it)} className={result && result !== 'fail' ? 'pop' : ''} key={flash ? flash.n : 0} />
          {stamp ? <i key={`r${flash.n}`} className={`res ${result === 'fail' ? 'fail' : 'ok'}`} data-beat-quest-gear-result={result}>{stamp}</i> : null}
        </div>}
        <div className="mhqg-forge-info">
        {mode === 'dup' ? <><ViewCss>{BQF_CSS + BQG_GROW_CSS + (wide ? BQG_GROW_WIDE_CSS : '')}</ViewCss><BeatQuestGearLimit st={st} it={it} off={armorLocked || !st.farmOk ? '装備の記録を読み込めません' : ''} busy={busy || !!show.work} run={limit} /></> : mode === 'plus' ? <>
          <div className="mhqg-step"><small>強化</small><span className="num">+{plus}</span>{!can ? null : max ? <span>いまの上限</span> : <><span>▶</span><span className="to num">+{plus + 1}</span></>}</div>
          <div className="mhqg-rows">
            <BeatQuestFlatForgeRows now={now} next={max ? null : next} />
            {armorTier ? <div><span>強化の上限</span><b className="num">+{top}</b></div> : null}
            {rows.length ? rows.map(([k, label]) => <div key={k}><span>{label}</span><b className="num">+{bqgPct(now[k])}%{max || bqgPct(now[k]) === bqgPct(next[k]) ? null : <em className="up"> ▶ +{bqgPct(next[k])}%</em>}</b></div>)
              : bqgFlatRows(now, next).length ? null : <div><span>伸びる数字</span><b>なし</b></div>}
          </div>
          {/* 防具か周回の記録が読めない間は強化できないので、費用は出さない(上の知らせだけ・12/17 社長) */}
          {armorLocked ? null : !can ? <p className="mhqg-warn">この装備は、強化で伸びる数字を持っていません</p> : null}
          {can && !max && st.farmOk ? <div className="mhqg-mats">{mat(BQG_SHARD, 'かけら', st.mats.shard, cost)}</div> : null}
          {can && max && st.farmOk && armorTier && (it.dup || 0) < BEAT_QUEST_LIMIT.max ? <p className="mhqg-note" data-beat-quest-gear-limit-hint>限界突破で、上限が +{beatQuestLimitTop(rarity, (it.dup || 0) + 1)} に上がります</p> : null}
          {can && !max && lack && st.farmOk ? <p className="mhqg-warn">かけらが {cost - st.mats.shard} 足りません(装備を分解するともらえます)</p> : null}
        </> : mode === 'star' ? <>
          <div className="mhqg-step"><small>進化</small><span className="num">★{star}</span>{!can ? null : starMax ? <span>上限</span> : <><span>▶</span><span className="to num">★{star + 1}</span></>}</div>
          <div className="mhqg-rows">
            {can && !starMax ? <>
              <BeatQuestFlatForgeRows now={now} next={evNext} />
              {rows.map(([k, label]) => <div key={k}><span>{label}{armorTier ? '' : '(+0 の時)'}</span><b className="num">+{bqgPct(evNow[k])}%<em className="up"> ▶ +{bqgPct(evNext[k])}%</em></b></div>)}
              <div><span>強化</span><b className="num">+{plus}<em>{armorTier ? ' そのまま' : ' ▶ +0(強化し直せる)'}</em></b></div>
            </> : <div><span>伸びる数字</span><b>{can ? `★${star} が上限` : 'なし'}</b></div>}
          </div>
          {can && !starMax && ecost ? <div className="mhqg-mats">{mat(BQG_STONE, '進化の石', st.mats.stone, ecost.stone)}{mat(BQG_SHARD, 'かけら', st.mats.shard, ecost.shard)}</div> : null}
          {!can ? <p className="mhqg-warn">この装備は、進化で伸びる数字を持っていません</p> : starMax ? null : plus < top ? <p className="mhqg-warn">+{top} まで強化すると進化できます(いま +{plus})</p> : st.farmOk && !evOk ? <p className="mhqg-warn">素材が足りません(進化の石はボスが落とします)</p> : null}
        </> : mode === 'limit' ? <>
          <div className="mhqg-step"><small>刻印の枠</small>{it.lb ? <span className="to">済み</span> : <><span>まだ</span><span>▶</span><span className="to">済み</span></>}</div>
          <div className="mhqg-rows"><div><span>刻印の枠</span><b className="num">{it.lb ? '+1' : <>+0<em className="up"> ▶ +1</em></>}</b></div></div>
          {it.lb ? null : fodder ? (
            <div className="mhqg-pair" data-beat-quest-gear-fodder><BeatQuestGearTile it={{ ...fodder, lock: false }} /><div><small>使う装備(同じ物・1回だけ)</small><b>{beatQuestItemName(fodder)}{fodder.plus ? ` +${fodder.plus}` : ''}</b><span className="cost">使った装備は消えます</span></div></div>
          ) : <p className="mhqg-warn">{beatQuestSlotMaterialText(st, 'gear', (x) => x.uid !== it.uid && x.base === it.base && x.rarity === it.rarity && beatQuestArmorTierOf(x) === beatQuestArmorTierOf(it) && !x.lb) || '同じ装備がもう1つ要ります(付けていない・鍵なしの物)'}</p>}
        </> : mode === 'inherit' ? <>
          <div className="mhqg-recv" data-beat-quest-gear-inherit-to><small>受ける装備の刻印(空き枠 {slotsN - insc.length})</small>
            <p className="mhqg-chips">{insc.map((x) => inscChip(x, { hot: result === 'inherit' && flash.made === x.id }))}{give && giveOk({ id: give }) ? inscChip(donor.insc.find((x) => x.id === give), { hot: true }) : null}{Array.from({ length: Math.max(0, slotsN - insc.length - (give && giveOk({ id: give }) ? 1 : 0)) }, (_, i) => <span key={`e${i}`} className="none">—</span>)}</p></div>
          {!free ? <p className="mhqg-warn">刻印の空き枠がありません{beatQuestTrialForm() ? '' : '(「刻印の枠」で1つ増える)'}</p> : donor ? (
            <div className="mhqg-pair" data-beat-quest-gear-inherit-from><BeatQuestGearTile it={donor} onClick={() => { setDonorUid(''); setGiveId(''); }} /><div><small>渡す装備 ・ 移す刻印を選ぶ</small><b>{beatQuestItemName(donor)}</b>
              <p className="mhqg-chips">{donor.insc.map((x) => { const d = BEAT_QUEST_INSC_BY_ID[x.id]; return <button key={x.id} type="button" data-beat-quest-gear-inherit-insc={x.id} aria-pressed={give === x.id} disabled={!giveOk(x)} onClick={() => setGiveId(x.id)} className="num">{d ? bqgInscFx(x, donor) : ''}</button>; })}</p></div></div>
          ) : <p className="mhqg-note">渡す装備を選んでください(刻印を持つ・付けていない・鍵なしの物)</p>}
          {free && donor ? <p className="mhqg-warn">渡す装備「{beatQuestItemName(donor)}」は消える</p> : null}
          {free && donor ? <div className="mhqg-mats">{mat(BQG_SHARD, 'かけら', st.mats.shard, inhCost)}</div> : null}
          {free ? <div className="mhqg-list inner fit">{donors.length ? <div className="mhqg-grid">{donors.map((x) => <BeatQuestGearTile key={x.uid} data-beat-quest-gear-uid={x.uid} it={x} on={donorUid === x.uid} onClick={() => { setDonorUid(x.uid); setGiveId(''); }} />)}</div> : <p className="mhqg-none">{beatQuestSlotMaterialText(st, 'gear', (x) => x.uid !== it.uid && x.insc?.length) || '渡せる装備が無い'}</p>}</div> : null}
        </> : <>
          <div className="mhqg-step"><small>作り直し</small><span className="to">{rePick ? `${bqgStatCaption(BEAT_QUEST_INSC_BY_ID[rePick].name)} を別の刻印へ` : '刻印を1つ選ぶ'}</span></div>
          {insc.length ? (
            <div className="mhqg-rows pick" data-beat-quest-gear-reroll-rows>
              {insc.map((x) => { const d = BEAT_QUEST_INSC_BY_ID[x.id]; return <button key={x.id} type="button" data-beat-quest-gear-reroll-insc={x.id} aria-pressed={rePick === x.id} className={result === 'reroll' && flash.made === x.id ? 'hot' : ''} onClick={() => { setReId(x.id); setReSure(false); }}><span>{d ? BQG_FX_AIM[d.fx] || bqgStatCaption(d.name) : ''}</span><b className="num">{d ? bqgFxVal(d.fx, beatQuestInscBattlePct(x, it) / 100) : ''}</b></button>; })}
            </div>
          ) : <p className="mhqg-warn">この装備は刻印を持っていません</p>}
          {insc.length ? <div className="mhqg-mats">{mat(BQG_SHARD, 'かけら', st.mats.shard, reCost)}</div> : null}
          {rePick ? <p className="mhqg-warn">選んだ刻印は消えて、別の種類が付きます(前には戻せません)</p> : null}
        </>}
        </div>
      </div>
      {mode === 'dup' ? null : <div className="mhqg-ft">
        {mode === 'plus' ? <PlateButton data-beat-quest-gear-enhance disabled={!ok || armorLocked} onPointerDown={press} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (show.work) show.skip(); else if (ok) void show.run(() => beatQuestEnhanceGear(it.uid)); } }}>強化する</PlateButton>
          : mode === 'star' ? <PlateButton data-beat-quest-gear-evolve disabled={!evOk || armorLocked} onClick={() => (show.work ? show.skip() : void show.run(() => beatQuestEvolveGear(it.uid)))}>進化する</PlateButton>
            : mode === 'limit' ? <PlateButton data-beat-quest-gear-limit disabled={!!it.lb || !fodder} onClick={() => (show.work ? show.skip() : void show.run(() => beatQuestLimitGear(it.uid)))}>枠を増やす</PlateButton>
              : mode === 'inherit' ? <PlateButton data-beat-quest-gear-inherit disabled={!inhOk} onClick={() => { if (show.work) { show.skip(); return; } void show.run(() => beatQuestInheritGear(donor.uid, give, it.uid)); setDonorUid(''); setGiveId(''); }}>継承する</PlateButton>
                : <PlateButton data-beat-quest-gear-reroll disabled={!reOk} onClick={() => { if (show.work) { show.skip(); return; } if (!reSure) { setReSure(true); return; } void show.run(() => beatQuestRerollGear(it.uid, rePick)); setReId(''); setReSure(false); }}>{reSure ? '本当に作り直す' : '作り直す'}</PlateButton>}
      </div>}
    </div>
  );
};

// 詳細の副見出しだけ。段ごとの品名・札の絵・技・抽選・所持IDは共通のまま。
// 花束が変わる花の剣、花束の杖、聖夜の鈴（39-beat-quest-weapon.jsx の種族設定）。
const bqgWeaponDetailCaption = (w, fallback) => {
  if (w?.sp !== 'Floriel') return fallback;
  const motif = ({ sword: '花の剣', staff: '花束の杖', bell: '聖夜の鈴' })[w.form];
  return motif ? `フロリエルの${motif}` : fallback;
};
// 武器の鍛冶場(強化・進化。r1215-010 ④)。強化の上限は段で決まる(1段 +10・3段 +14・10段 +28)。+5 までは押しっぱなしで続けて鍛える
//   onWield … この武器の子が隊にいれば、その子の武器の枠へ(持ち物の「武器」タブから開いた時)
const BeatQuestWeaponForge = ({ st: stNow, w: wNow, story, onBack, backLabel = '持ち物へ', onWield = null }) => {
  const lab = beatQuestLabMode(story), show = useBeatQuestLabWork(stNow, !!lab), st = show.st; // 鍛えている間は、押す前の数字のまま
  const w = (show.work && st.weapons.items.find((x) => x.uid === wNow.uid)) || wNow;
  const used = beatQuestSlotWornText(st, 'weapons', w.uid);
  const tier = beatQuestWeaponTierOf(w), top = beatQuestWeaponPlusMax(tier);
  const plus = w.plus || 0, max = plus >= top, star = w.star || 1, starMax = star >= beatQuestWeaponStarMax;
  const cost = max ? 0 : beatQuestWeaponForgeCost(plus), lack = st.mats.shard < cost;
  const atk = (x) => bqgPct(beatQuestWeaponFx(x).atk);
  const [mode, setMode] = React.useState('plus'); // plus 強化 / star 進化
  const flash = st.forge && st.forge.uid === w.uid ? st.forge : null;
  const [shown, setShown] = React.useState(0);
  React.useEffect(() => { setShown((st.forge && st.forge.n) || 0); }, []);
  const hold = React.useRef(0);
  const stop = () => { if (hold.current) { clearInterval(hold.current); hold.current = 0; } };
  React.useEffect(() => stop, []);
  const ok = !max && !lack && !!st.wok && !!st.farmOk;
  const live = React.useRef({}); live.current = { ok, plus, work: show.work };
  const press = () => {
    if (show.work) { show.skip(); return; } if (!ok) return; void show.run(() => beatQuestEnhanceWeapon(w.uid));
    if (plus < 4) { stop(); hold.current = setInterval(() => { const c = live.current; if (c.work) return; if (!c.ok || c.plus >= 5) { stop(); return; } void show.run(() => beatQuestEnhanceWeapon(w.uid), BEAT_QUEST_LAB_WORK_FAST); }, 420); }
  };
  // 結果の札は、そのタブで起きた結果だけ(タブを替えたら消す・窓口 12/16)
  const result0 = flash && flash.n > shown && !show.work ? flash.result : '';
  const result = (mode === 'star') === (result0 === 'evolve') ? result0 : '';
  const stamp = { ok: '成功', fail: '失敗', evolve: '進化' }[result] || '';
  const ecost = beatQuestWeaponEvolveCost(w);
  const evOk = !!st.wok && !!st.farmOk && !starMax && max && !!ecost && st.mats.stone >= ecost.stone && st.mats.shard >= ecost.shard;
  const r = BEAT_QUEST_RARITY_BY_ID[w.rarity] || BEAT_QUEST_RARITIES[0];
  const mat = (icon, name, have, need) => <div>{icon}<span>{name}<small className="num"><b className={have < need ? 'down' : ''}>{have.toLocaleString()}</b> / {need}</small></span></div>;
  // 強化の解放前も、拾った武器を調べて持たせる入口は残す。強化用の選択肢・素材・操作は出さない。
  if (!beatQuestChapterForgeOpen(story, 'plus')) return <div data-mh-screen data-beat-quest-gear="weapon-detail" className={`mhqg wpn r${w.rarity}`}><BeatQuestGearStyle />
    <div className="mhqg-hd"><ScreenHead title="武器の詳細" onBack={onBack} backLabel={backLabel} compact right={beatQuestGearHeadRight(null)} /></div>
    <div className="mhqg-forge two-pane"><div className={`mhqg-stage wpn r${w.rarity}`}>
      <p className="cap"><b>{beatQuestWeaponTierName(w)}</b><span>{r.name}</span></p><img className="wart" src={bqgWeaponArt(w)} alt="" draggable={false} />
    </div><div className="mhqg-forge-info">{used && <p>{used}</p>}<p>{bqgWeaponDetailCaption(w, beatQuestMonName(w.sp) + 'の武器')}</p><p>{bqgStatCaption(beatQuestWeaponLeanText(w.form))}</p>
      <div className="mhqg-rows"><BeatQuestFlatForgeRows now={beatQuestWeaponFx(w)} next={null} /></div><p>使える技：{beatQuestWeaponActiveTechs(w).map((t) => t.name).join('・')}</p>
    </div></div>{onWield ? <div className="mhqg-ft"><PlateButton data-beat-quest-wforge-wield onClick={onWield}>持たせる</PlateButton></div> : null}</div>;
  return (
    <div data-mh-screen data-beat-quest-gear="wforge" className={`mhqg wpn r${w.rarity}`}><BeatQuestGearStyle />
      <div className="mhqg-hd"><ScreenHead title={beatQuestLabTitle(story, '強化', '鍛冶場')} onBack={() => { stop(); onBack(); }} backLabel={backLabel} compact right={beatQuestGearHeadRight(<span className="mhqg-mat" data-beat-quest-gear-shard>{mode === 'star' ? <>{BQG_STONE}<b className="num">{st.mats.stone.toLocaleString()}</b></> : null}{BQG_SHARD}<b className="num">{st.mats.shard.toLocaleString()}</b></span>)} /></div>
      <div className="mhqg-tabs" data-beat-quest-wforge-tabs>
        {[['plus', '強化'], ['star', '進化']].filter(([id]) => beatQuestChapterForgeOpen(story, id)).map(([id, name]) => <button key={id} type="button" data-beat-quest-wforge-tab={id} aria-pressed={mode === id} onClick={() => { stop(); setShown((st.forge && st.forge.n) || 0); setMode(id); }}>{name}</button>)}
      </div>
      <div className="mhqg-forge two-pane">
        {!st.farmOk ? <BeatQuestFarmBad st={st} /> : null}
        <div className={`mhqg-stage wpn r${w.rarity}${star > 1 ? ' lit' : ''}${lab ? ' lab' : ''}`} data-beat-quest-lab={lab || undefined} data-beat-quest-wforge-stage>
          {lab ? <BeatQuestLabCrew target={mode} work={show.work} result={result} n={flash ? flash.n : 0} can={ok} lack={mode === 'plus' && !max && !!st.farmOk && lack} /> : null}
          <p className="cap"><b>{beatQuestWeaponTierName(w)}</b><span>{r.name}{star > 1 ? `・★${star}` : ''}</span></p>
          <p className="sub">{bqgWeaponDetailCaption(w, beatQuestWeaponSubName(w))}</p>
          <p className="lean" data-beat-quest-wforge-lean>{bqgStatCaption(beatQuestWeaponLeanText(w.form))}</p>
          <img className={`wart${result && result !== 'fail' ? ' pop' : ''}`} key={flash ? flash.n : 0} src={bqgWeaponArt(w)} alt="" draggable={false} decoding="async" />
          {onWield ? <ChipButton className="go" data-beat-quest-wforge-wield onClick={() => { stop(); onWield(); }}>持たせる</ChipButton> : null}
          {stamp ? <i key={`r${flash.n}`} className={`res ${result === 'fail' ? 'fail' : 'ok'}`} data-beat-quest-gear-result={result}>{stamp}</i> : null}
        </div>
        <div className="mhqg-forge-info">
        {used && <p>{used}</p>}
        {mode === 'plus' ? <>
          <div className="mhqg-step"><small>強化</small><span className="num">+{plus}</span>{max ? <span className="to">この段の上限</span> : <><span>▶</span><span className="to num">+{plus + 1}</span></>}</div>
          <div className="mhqg-rows">
            <BeatQuestFlatForgeRows now={beatQuestWeaponFx(w)} next={max ? null : beatQuestWeaponFx({ ...w, plus: plus + 1 })} />
            <div><span>攻撃</span><b className="num">+{atk(w)}%{max ? null : <em className="up"> ▶ +{atk({ ...w, plus: plus + 1 })}%</em>}</b></div>
            <div><span>強化の上限</span><b className="num">+{top}</b></div>
          </div>
          {max ? <p className="mhqg-note">ランクが高い武器ほど、上限も高くなります</p> : !st.farmOk ? null : <div className="mhqg-mats">{mat(BQG_SHARD, 'かけら', st.mats.shard, cost)}</div>}
          {!max && lack && st.farmOk ? <p className="mhqg-warn">かけらが {cost - st.mats.shard} 足りません(装備を分解するともらえます)</p> : null}
        </> : <>
          <div className="mhqg-step"><small>進化</small><span className="num">★{star}</span>{starMax ? <span className="to">これ以上は進化できません</span> : <><span>▶</span><span className="to num">★{star + 1}</span></>}</div>
          <div className="mhqg-rows">
            {starMax ? <div><span>伸びる数字</span><b>★{star} が上限</b></div> : <>
              <BeatQuestFlatForgeRows now={beatQuestWeaponFx(w)} next={beatQuestWeaponFx({ ...w, star: star + 1 })} />
              <div><span>攻撃</span><b className="num">+{atk(w)}%<em className="up"> ▶ +{atk({ ...w, star: star + 1 })}%</em></b></div>
              <div><span>強化</span><b className="num">+{plus}<em> そのまま</em></b></div>
            </>}
          </div>
          {!starMax && ecost ? <div className="mhqg-mats">{mat(BQG_STONE, '進化の石', st.mats.stone, ecost.stone)}{mat(BQG_SHARD, 'かけら', st.mats.shard, ecost.shard)}</div> : null}
          {starMax ? null : !max ? <p className="mhqg-warn">+{top} まで強化すると進化できます(いま +{plus})</p> : st.farmOk && !evOk ? <p className="mhqg-warn">素材が足りません(進化の石はボスが落とします)</p> : null}
        </>}
        </div>
      </div>
      <div className="mhqg-ft">
        {mode === 'plus' ? <PlateButton data-beat-quest-wforge-enhance disabled={!ok} onPointerDown={press} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (show.work) show.skip(); else if (ok) void show.run(() => beatQuestEnhanceWeapon(w.uid)); } }}>強化する</PlateButton>
          : <PlateButton data-beat-quest-wforge-evolve disabled={!evOk} onClick={() => (show.work ? show.skip() : void show.run(() => beatQuestEvolveWeapon(w.uid)))}>進化する</PlateButton>}
      </div>
    </div>
  );
};

// 合成(同じレア度3つ → 1つ上のレア度の物が1つ。部位は選べる)
const BeatQuestGearFuse = ({ st, onBack, lab = '' }) => {
  const need = BEAT_QUEST_FORGE.fuseNeed;
  const [rar, setRar] = React.useState('N');
  const slots = beatQuestFuseSlots(rar);
  const [slot, setSlot] = React.useState(slots[0] || '');
  const [picks, setPicks] = React.useState([]);
  const [shown, setShown] = React.useState(0);
  React.useEffect(() => { setShown((st.forge && st.forge.n) || 0); }, []);
  const worn = new Set(Object.values(beatQuestWornLoadout(st)).flatMap((v) => Object.values(v)));
  const pool = st.gear.items.filter((it) => it.rarity === rar && !it.lock && !worn.has(it.uid));
  const wornFood = pool.length < need && beatQuestSlotMaterialText(st, 'gear', (x) => x.rarity === rar);
  const byUid = new Map(st.gear.items.map((it) => [it.uid, it]));
  const chosen = picks.map((u) => byUid.get(u)).filter(Boolean);
  const up = BEAT_QUEST_FORGE.fuseUp[rar], upR = BEAT_QUEST_RARITY_BY_ID[up];
  const made = st.forge && st.forge.result === 'fuse' && st.forge.n > shown && !chosen.length ? byUid.get(st.forge.uid) : null;
  const pickRar = (id) => { setRar(id); setPicks([]); const sl = beatQuestFuseSlots(id); setSlot(sl[0] || ''); };
  const toggle = (it) => setPicks(picks.includes(it.uid) ? picks.filter((u) => u !== it.uid) : picks.length < need ? [...picks, it.uid] : picks);
  // おまかせ: 鍛えていない物から、同じ物がたくさんある順に入れる
  const auto = () => { const cnt = {}; pool.forEach((it) => { cnt[it.base] = (cnt[it.base] || 0) + 1; }); setPicks([...pool].filter((it) => !it.plus && !(it.star > 1) && !it.lb).sort((a, c) => cnt[c.base] - cnt[a.base]).slice(0, need).map((it) => it.uid)); };
  const ok = chosen.length === need && !!slot && slots.includes(slot);
  const slotName = (id) => (BEAT_QUEST_GEAR_SLOTS.find((x) => x.id === id) || {}).name || '';
  return (
    <div data-mh-screen data-beat-quest-gear="fuse" className="mhqg"><BeatQuestGearStyle lab={lab} />
      <div className="mhqg-hd"><ScreenHead title="合成" onBack={onBack} backLabel="持ち物へ" compact right={beatQuestGearHeadRight()} /></div>
      <div className="mhqg-forge">
        <div className={`mhqg-stage r${made ? made.rarity : up}`} data-beat-quest-gear-stage>
          <p className="cap"><b>{made ? beatQuestItemName(made) : `${upR ? upR.name : ''}の箱`}</b><span>{made ? 'できた' : slotName(slot)}</span></p>
          {made ? <BeatQuestItemArt baseId={made.base} rank={bqgRank(made)} className="pop" key={st.forge.n} /> : BQG_BOX}
        </div>
        <div className="mhqg-boxes" data-beat-quest-gear-fuse-boxes>
          {Array.from({ length: need }, (_, i) => (chosen[i] ? <BeatQuestGearTile key={i} it={{ ...chosen[i], lock: false }} onClick={() => toggle(chosen[i])} /> : <span key={i} className="mhqg-tile empty" />))}
          <span className="arrow">▶</span>
          <span className={`mhqg-tile r${up}`} style={{ display: 'block' }}>{BQG_BOX}</span>
        </div>
        <div className="mhqg-line"><small>入れるレア度</small><SegSwitch data-beat-quest-gear-fuse-rar items={Object.keys(BEAT_QUEST_FORGE.fuseUp).map((id) => ({ id, label: BEAT_QUEST_RARITY_BY_ID[id].name }))} value={rar} onChange={pickRar} /></div>
        <div className="mhqg-line"><small>できる物の部位</small><SegSwitch data-beat-quest-gear-fuse-slot items={slots.map((id) => ({ id, label: slotName(id) }))} value={slot} onChange={setSlot} /></div>
        <div className="mhqg-list inner">
          {pool.length ? <div className="mhqg-grid">{pool.map((it) => <BeatQuestGearTile key={it.uid} data-beat-quest-gear-uid={it.uid} it={it} dim={!picks.includes(it.uid) && picks.length >= need} chk={picks.includes(it.uid)} onClick={() => toggle(it)} />)}</div>
            : !wornFood && <p className="mhqg-none">入れられる装備がありません(付けている物・鍵のある物は入れられません)</p>}
          {wornFood && <p className="mhqg-none">{wornFood}</p>}
        </div>
      </div>
      <div className="mhqg-ft two">
        <PlateButton thin data-beat-quest-gear-fuse-auto disabled={pool.length < need} onClick={auto}>おまかせ</PlateButton>
        <PlateButton data-beat-quest-gear-fuse-go disabled={!ok} style={{ flex: '1 1 auto' }} onClick={() => { void beatQuestFuseGear(picks, slot); setPicks([]); }}>合成する</PlateButton>
      </div>
    </div>
  );
};

// ── 覚醒の画面(段ごとに全部の能力 +5%・案A)。主役は全身の絵。数字は表 BEAT_QUEST_AWAKE と、今の能力(beatQuestMemberStats)から読む ──
const BeatQuestAwakePips = ({ aw }) => <p className="awk" data-beat-quest-awake-pips={aw}>覚醒{Array.from({ length: BEAT_QUEST_AWAKE_MAX }, (_, i) => <i key={i} className={i < aw ? 'on' : ''} />)}</p>;
const BeatQuestMonArt = ({ m }) => {
  // 染めた子も1枚の絵に焼いて出す(80-screen-rhythm-quest.jsx の BeatQuestBody・出す大きさで焼く)
  return <BeatQuestBody m={m} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />;
};
const BeatQuestAwakeScreen = ({ st, m, who, onBack, backLabel = '装備へ', lab = '' }) => {
  const key = beatQuestMemberKey(m), c = beatQuestAwakenCheck(st.party, st.mats, key);
  const sp = beatQuestSpeciesOf(m.sp) || BEAT_QUEST_SPECIES.Mocchi, el = BEAT_QUEST_ELEMENTS[sp.el] || {};
  const [sure, setSure] = React.useState(false);
  const [shown, setShown] = React.useState(0); // 見せ終えた結果の通し番号(画面を開いた時の古い結果は出さない)
  React.useEffect(() => { setShown((st.awake && st.awake.n) || 0); }, []);
  const done = !!(st.awake && st.awake.key === key && st.awake.n > shown);
  // 今の段と次の段の能力(Lv は同じまま・段だけ替えて数える)
  const now = beatQuestMemberStats({ ...m, aw: c.aw }), next = c.cost ? beatQuestMemberStats({ ...m, aw: c.aw + 1 }) : null;
  const pct = (aw) => Math.round(BEAT_QUEST_AWAKE.up * aw * 100);
  const go = () => { if (!c.ok) return; if (!sure) { setSure(true); return; } setSure(false); void beatQuestAwakenMember(key); };
  // 今週あと何個受け取れるか(魂は今週のボスを倒すたび・石は無限回廊で演奏した階20。週の数は mh_beat_quest_open_weekly_v2)
  const wk = beatQuestNormalizeWeekly(st.weekly, beatQuestWeekKey());
  const left = (k) => Math.max(0, BEAT_QUEST_AWAKE_WEEKLY[k] - wk[k]);
  const mat = (icon, name, have, need, k, from) => <div>{icon}<span>{name}<small className="num"><b className={have < need ? 'down' : ''}>{have.toLocaleString()}</b> / {need}</small><small className="wk" data-beat-quest-awake-week={k}>{left(k) > 0 ? `今週あと${left(k)}(${from})` : '今週の分は受け取り済み'}</small></span></div>;
  return (
    <div data-mh-screen data-beat-quest-gear="awake" className="mhqg"><BeatQuestGearStyle lab={lab} />
      <div className="mhqg-hd"><ScreenHead title="覚醒" onBack={onBack} backLabel={backLabel} compact right={beatQuestGearHeadRight()} /></div>
      {who}
      <div className={`mhqg-hero a${c.aw}${lab ? ' in-lab' : ''}`} data-beat-quest-awake-hero={c.aw}>
        <img className="bg" src={lab ? BEAT_QUEST_LAB_BG : 'images/story-bg/forest_night.jpg'} alt="" draggable={false} />
        <div className={`mon${done ? ' pop' : ''}`} key={done ? st.awake.n : 0} data-bq-room="one"><BeatQuestMonArt m={m} /></div>
        <BeatQuestAwakePips aw={c.aw} />
        <p className="type">{el.label || ''}<b className="num">Lv.{c.lv}</b></p>
        {done ? <i className="res" data-beat-quest-awake-result>覚醒</i> : null}
      </div>
      <div className="mhqg-awake">
        <div className="mhqg-step" data-beat-quest-awake-step><small>全部の能力</small><span className="num">+{pct(c.aw)}%</span>{c.cost ? <><span>▶</span><span className="to num">+{pct(c.aw + 1)}%</span></> : <span className="to">これ以上は覚醒しない</span>}</div>
        <div className="mhqg-rows">
          <div><span>今の Lv</span><b className="num">{c.cost ? `${c.lv}(覚醒は Lv${c.need} から)` : c.lv}</b></div>
          <div><span>攻撃</span><b className="num">{now.atk.toLocaleString()}{next ? <em className="up"> ▶ {next.atk.toLocaleString()}</em> : null}</b></div>
          <div><span>ライフ</span><b className="num">{now.hp.toLocaleString()}{next ? <em className="up"> ▶ {next.hp.toLocaleString()}</em> : null}</b></div>
        </div>
        {c.cost ? <div className="mhqg-mats" data-beat-quest-awake-mats>{mat(BQG_SOUL, '覚醒の魂', st.mats.soul, c.cost.soul, 'soul', 'ボス')}{mat(BQG_KEEPER, '番人の石', st.mats.keeper, c.cost.keeper, 'keeper', '回廊')}</div> : null}
        <p className={c.why === 'lv' || c.why === 'mats' ? 'mhqg-warn' : 'mhqg-note'} data-beat-quest-awake-why={c.why}>{c.why === 'max' ? '覚醒の段はここまで' : c.why === 'lv' ? `Lv.${c.need} になると覚醒できる` : c.why === 'mats' ? '素材が足りない(魂は今週のボス・石は無限回廊の20階)' : sure ? '素材は戻らない。もう一度押すと覚醒する' : '素材を使って全部の能力を上げる'}</p>
      </div>
      <div className="mhqg-ft"><PlateButton data-beat-quest-awake-go disabled={!c.ok} onClick={go}>{sure && c.ok ? '本当に覚醒する' : '覚醒する'}</PlateButton></div>
    </div>
  );
};

// 装備の画面(付け替え ⇄ 持ち物)
const BeatQuestGearScreen = (props) => <><BeatQuestGearScreenMain {...props} />{beatQuestArmsOn(props.st) ? <BeatQuestForceBand st={props.st} /> : null}</>; // 総合力が変わった時の知らせは、育てる・作るの画面にも出す
// 戦利品を選ぶ時に持ち物が上限なら、持ち物の「まとめて分解」だけをその場で開く(戦いの中と、話を終えた画面で同じ)。分解か「戦利品へ」で閉じる
//   閉じた後の少しの間は、見えない1枚を残して指を受け止める(続けて押した指が、後ろの「受け取る」「ビートクエストへ」に当たらないように)。押すたびに数え直す
const BEAT_QUEST_TRIM_REST = 450;
const BeatQuestGearTrim = ({ st, onClose }) => {
  const [bye, setBye] = React.useState(false), t = React.useRef(0), rest = () => { clearTimeout(t.current); t.current = setTimeout(onClose, BEAT_QUEST_TRIM_REST); };
  React.useEffect(() => () => clearTimeout(t.current), []);
  return shellWindow(<div data-beat-quest-gear-trim={bye ? 'rest' : ''} aria-hidden={bye || undefined} style={{ position: 'absolute', inset: 0, zIndex: MODAL_Z.dialog }} onPointerDown={bye ? rest : undefined}>{bye ? null : <BeatQuestGearScreenMain trim st={st} story={st.story} onBack={() => { setBye(true); rest(); }} />}</div>);
};
const BQG_BAG_STEP = 60;
const BeatQuestGearScreenMain = ({ st: stRaw, story, onBack, onLap = null, trim = false }) => {
  const st = beatQuestShardView(stRaw); // かけらは、周回で拾った分も合わせて見せる
  const [equipMode, setEquipMode] = React.useState('adventure');
  const [candidate, setCandidate] = React.useState(undefined); // undefinedは未選択、nullは外す
  const [notice, setNotice] = React.useState('');
  const [commitBusy, setCommitBusy] = React.useState(false);
  const commitGuard = React.useRef(false);
  const [slot, setSlot] = React.useState(0); // 見ている子(0〜2)
  const [view, setView] = React.useState(() => { const v = typeof BEAT_QUEST_GEAR_VIEW === 'object' ? BEAT_QUEST_GEAR_VIEW.v : ''; if (v) BEAT_QUEST_GEAR_VIEW.v = ''; return trim ? 'inv' : v || 'loadout'; }); // loadout | inv
  // 持ち物の先頭12品はすぐ読む。以降は枠の上下144pxに来たら読む。
  // タブ・絞り込み・並べ替えで一覧が変われば未読の絵だけを登録し直す。
  const bagRef = React.useRef(null);
  React.useLayoutEffect(() => {
    const root = bagRef.current;
    if (!root) return;
    const pending = root.querySelectorAll('img[data-bq-bag-art]:not([src])');
    if (!pending.length) return;
    const load = img => { if (!img.hasAttribute('src')) img.src = img.dataset.bqBagArt; };
    let observer;
    try {
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting && root.contains(entry.target)) {
          observer.unobserve(entry.target);
          load(entry.target);
        }
      }, { root, rootMargin: '144px 0px' });
      pending.forEach(img => observer.observe(img));
      return () => observer.disconnect();
    } catch {
      if (observer) observer.disconnect();
      pending.forEach(load);
    }
  });
  // 一覧は先頭の60個から並べ、下の端が近づくたびに60個ずつ足す(300個ずつ持っても、開くのと札の切り替えが重くならない)
  const [bagMore, setBagMore] = React.useState({ key: '', n: BQG_BAG_STEP }), bagEnd = React.useRef(null), bagWas = React.useRef('');
  React.useLayoutEffect(() => { const root = bagRef.current, now = (root && root.dataset.bagKey) || ''; if (root && bagWas.current && now !== bagWas.current) root.scrollTop = 0; bagWas.current = now; }); // 札や並べ替えを替えたら、先頭へ戻す
  React.useEffect(() => {
    const end = bagEnd.current; if (!end || typeof IntersectionObserver !== 'function') return undefined;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) setBagMore({ key: end.dataset.bagKey, n: Number(end.dataset.bagShown) + BQG_BAG_STEP }); }, { root: bagRef.current, rootMargin: '900px 0px' });
    io.observe(end); return () => io.disconnect();
  });
  const [pick, setPick] = React.useState(''); // 選んでいる枠の id(空 = 選んでいない)
  const [tab, setTab] = React.useState('all');
  const [detail, setDetail] = React.useState(''); // 詳細を開いている物の uid
  const [filter, setFilter] = React.useState(BQG_FILTER_NONE); // 持ち物の絞り込み(その場だけ)
  const [filterOpen, setFilterOpen] = React.useState(false);
  const [forge, setForge] = React.useState(''); // 鍛冶場で見ている物の uid
  const [weaponTechOpen, setWeaponTechOpen] = React.useState(false);
  const [wforge, setWforge] = React.useState(null); // 武器の鍛冶場: { uid, from: 'inv' | 'loadout' }
  const [growTab, setGrowTab] = React.useState('plus'); // 育てる画面の札: 強化 plus / 重ねる dup / 作る craft / 刻印 insc
  const [growKind, setGrowKind] = React.useState('weapon'); // 育てる物: 武器 / 防具 armor / アクセ acc
  const [armDetail, setArmDetail] = React.useState(''); // 持ち物で詳細を開いている武器の uid
  const [growBack, setGrowBack] = React.useState('loadout'); // 育てる画面から戻る所: 装備 loadout / 持ち物 inv
  const [growArm, setGrowArm] = React.useState(''); // 武器を育てる画面で最初に選ぶ武器の uid
  const [salv, setSalv] = React.useState(() => (trim ? new Set() : null)); // まとめて分解で選んだ uid の Set(null = 選ぶ形でない)
  const [salvSure, setSalvSure] = React.useState(false), [salvBad, setSalvBad] = React.useState(''), salvBusy = React.useRef(false); // salvBad … 分解できなかった時の一言
  const [diff, setDiff] = React.useState(null); // 付け替えた直後の数字の差
  const wide = useBqgWide();
  const party = st.party, m = party.members[slot] || party.members[0], key = beatQuestMemberKey(m);
  const partyInField = beatQuestFieldParty(party, st.starter).members;
  const forgeOpen = beatQuestChapterForgeOpen(story, 'plus');
  // まとめた形(共通の装備キー)のときは共通の5枠(武器・腕・胸・お守り・楽器)で見せて付ける。戦いと同じ数え方(beatQuestMemberEquipFx)
  const gc = beatQuestBagNow(st);
  const useAdventure = equipMode === 'adventure' && !!gc;
  const storyLayout = useAdventure ? beatQuestStoryEquipRead(st.storyEquipRaw, gc) : null;
  const storyRow = storyLayout?.record?.members?.[key];
  const advSlots = ['armor', 'acc0', 'acc1', 'acc2'];
  const advPick = useAdventure && advSlots.includes(pick);
  const armsOn = useAdventure && beatQuestArmsOn(st);
  const compareRef = React.useRef(null);
  React.useEffect(() => {
    if (!wide && advPick) {
      const panel = compareRef.current, screen = panel?.parentElement;
      if (screen && screen.scrollHeight > screen.clientHeight) {
        // 装備画面だけを動かす。ページや上のナビは動かさない。
        screen.scrollTop += panel.getBoundingClientRect().top - screen.getBoundingClientRect().top;
      }
    }
  }, [advPick, wide, candidate]);
  const advKey = pick === 'armor' ? 'armor' : Number(pick.slice(3));
  const slotDefs = useAdventure ? [
    BEAT_GEAR_SLOTS[0], { id: 'armor', name: '防具' },
    ...[0, 1, 2].map((i) => ({ id: 'acc' + i, name: 'アクセ' + (i + 1) })),
  ] : gc ? BEAT_GEAR_SLOTS : BEAT_QUEST_GEAR_SLOTS;
  const loQ = gc ? beatGearQuestLoadoutOf(gc) : (st.loadout || {});
  const oldMine = loQ[key] || {};
  const mine = useAdventure ? { weapon: oldMine.weapon, armor: storyRow?.armor ?? oldMine.chest,
    acc0: storyRow?.acc ? storyRow.acc[0] : oldMine.arm, acc1: storyRow?.acc ? storyRow.acc[1] : oldMine.charm,
    acc2: storyRow?.acc ? storyRow.acc[2] : oldMine.inst,
    ...(storyRow ? { armor: storyRow.armor } : {}) } : oldMine;
  const mineAll = gc ? ((gc.loadout.quest || {})[key] || {}) : mine; // ダンジョン生まれの物も入る(戦いの顔で効く)
  const gcByUid = gc ? new Map(gc.gear.items.map((it) => [it.uid, it])) : null;
  const byUid = new Map(st.gear.items.map((it) => [it.uid, it]));
  const slotOf = (it) => (gc ? beatGearSlotOf({ ...it, from: 'quest' }) : BEAT_QUEST_GEAR_BY_ID[it.base].slot);
  const invTabs = useAdventure ? BQG_INV_TABS : slotDefs, invTabOf = (it) => (useAdventure ? bqgInvTabOf(it) : slotOf(it));
  const lvM = beatQuestMemberStats(m).lv;
  const baseGear = beatQuestEquipOf(st, useAdventure);
  const eq = beatQuestMemberEquipFx(baseGear, key, m.sp, lvM);
  // サブの枠はレベルで開く(r1215-013)。付けている物は全部見せ(subsAll)、開いていない枠の物は「Lv.○で開く」で効かない(保存は消さない)
  const subOpen = beatQuestSubSlots(lvM);
  const subsAll = beatQuestSubOf(st.wsub, st.weapons, key, m.sp).filter((x) => !eq.wpn || x.w.uid !== eq.wpn.uid);
  const fx = eq.fx, stats = bqgStatsOf(m, fx, armsOn, baseGear);
  const seen = new Set(st.ui.seen);
  const wearRows = storyLayout?.ok ? Object.fromEntries(Object.entries(storyLayout.record.members).map(([k, r]) => [k, [r.armor, ...r.acc]])) : loQ; // だれが付けているか(物語・修行は、その付け方で見る)
  const ownerSp = (uid) => { const k = Object.keys(wearRows).find((x) => Object.values(wearRows[x]).includes(uid)); const mm = k ? party.members.find((x) => beatQuestMemberKey(x) === k) : null; return mm ? mm.sp : ''; };
  const curBaseOf = (slotId) => { const it = byUid.get(mine[slotId]); return it ? BEAT_QUEST_GEAR_BY_ID[it.base] : null; };
  const before = React.useRef(null);
  React.useEffect(() => { // 付け替えた後に数字の差を出す(次に子・枠を替えるまで)
    if (!before.current || before.current.key !== key) return;
    const p = before.current.stats; before.current = null;
    setDiff({ atk: stats.atk - p.atk, def: stats.def - p.def, hp: stats.hp - p.hp, speed: stats.speed - p.speed });
  }, [st.loadout]);
  const equip = (uid) => {
    before.current = { key, stats };
    if (pick === 'weapon' && eq.wpn) void beatQuestWield(key, null); // 汎用の武器へ持ち替えたら、専用武器は外す
    void (gc ? beatQuestEquip5(key, pick, uid) : beatQuestEquip(key, pick, uid)); if (uid) void beatQuestUiPatch({ seen: [uid] });
  };
  // 専用武器(段3): メインを持たせる・サブを替える。この子の種族の物だけ
  const myW = ((st.weapons && st.weapons.items) || []).filter((w) => w.sp === m.sp);
  const wieldTo = (uid) => { before.current = { key, stats }; void beatQuestWield(key, uid); };
  const subIdx = /^sub[0-2]$/.test(pick) ? Number(pick.slice(3)) : -1;
  const subCur = subIdx >= 0 ? subsAll[subIdx] || null : null;
  const subShut = subIdx >= subOpen; // 開いていない枠(外すだけできる)
  const subTo = (uid, flow) => { before.current = { key, stats }; void beatQuestWieldSub(key, subIdx, uid, flow); };
  const clearPick = () => { setPick(''); setDiff(null); setCandidate(undefined); setNotice(''); };
  const pickSlot = (id) => { setDiff(null); setCandidate(undefined); setNotice(''); setPick(pick === id ? '' : id); };
  const who = (
    <div className="mhqg-who" data-beat-quest-gear-who>
      {party.members.map((x, i) => partyInField.includes(x) && (
        <button key={i} type="button" data-bq-practice-member={beatQuestMemberKey(x)} aria-pressed={i === slot} style={{ position: 'relative', overflow: 'visible' }} onClick={() => { setSlot(i); clearPick(); }}>
          <BeatQuestFace m={x} /><span><b {...beatQuestNmFit(x.name || beatQuestMonName(x.sp))}>{x.name || beatQuestMonName(x.sp)}</b><small className="num">Lv.{beatQuestLevelOf(x.exp, x.aw).lv}</small></span>
        </button>
      ))}
    </div>
  );
  const detailIt = detail ? byUid.get(detail) : null;
  const detailNode = detailIt ? <BeatQuestGearDetail forgeName={beatQuestLabTitle(story, '強化', '鍛冶場')} storyRows={storyLayout?.ok ? storyLayout.record.members : null} storyMode={useAdventure} st={st} it={detailIt} m={m} gc={gc} gcByUid={gcByUid} onClose={() => setDetail('')} onForge={forgeOpen && view === 'inv' ? (uid) => { setForge(uid); setView('forge'); } : null} /> : null;
  const wfW = wforge ? ((st.weapons && st.weapons.items) || []).find((x) => x.uid === wforge.uid) : null;
  if (view === 'wforge' && wfW) {
    const at = party.members.findIndex((x) => x.sp === wfW.sp && partyInField.includes(x));
    const back = () => setView(wforge.from);
    return <BeatQuestWeaponForge st={st} story={story} w={wfW} backLabel={wforge.from === 'inv' ? '持ち物へ' : beatQuestLabBack(story)} onBack={back}
      onWield={wforge.from === 'inv' && at >= 0 ? () => { void beatQuestUiPatch({ seen: st.gear.items.map((it) => it.uid) }); setSlot(at); setDiff(null); setPick('weapon'); setView('loadout'); } : null} />;
  }
  if (forgeOpen && view === 'forge' && byUid.get(forge)) return <BeatQuestGearForge st={st} story={story} it={byUid.get(forge)} onBack={() => setView('inv')} />;
  const onGrowKind = (id) => { setGrowKind(id); if (id === 'weapon' && growTab === 'insc' && !beatQuestAiOn()) setGrowTab('plus'); };
  const growLeave = () => { setView(growBack); setGrowBack('loadout'); }, growLabel = growBack === 'inv' ? { backLabel: '持ち物へ' } : {};
  if (view === 'arms' && beatQuestArmsOn(st) && growKind !== 'weapon' && beatQuestGcOn()) return <BeatQuestGcScreen story={story} kind={growKind} tab={growTab} wide={wide} onBack={growLeave} {...growLabel} onTab={setGrowTab} onKind={onGrowKind} onGo={onLap ? (mat) => onLap(beatQuestMatEpisode(mat, story)) : null}
    onWear={(made, k) => { setGrowBack('loadout'); setDiff(null); setNotice(''); setPick(k === 'armor' ? 'armor' : 'acc0'); setCandidate(made.uid); setView('loadout'); }} />;
  if (view === 'arms' && beatQuestArmsOn(st) && growTab === 'insc' && beatQuestAiOn()) return <BeatQuestAiScreen story={story} first={growArm} wide={wide} onBack={growLeave} {...growLabel} onTab={setGrowTab} onKind={onGrowKind} />;
  if (view === 'arms' && beatQuestArmsOn(st)) return growTab === 'craft' ? <BeatQuestCraftScreen story={story} wide={wide} onBack={growLeave} {...growLabel} onTab={setGrowTab} onKind={onGrowKind} onGo={onLap ? (mat, no) => onLap(no || beatQuestMatEpisode(mat, story), mat) : null} /> : <BeatQuestArmGrowScreen tab={growTab} st={st} story={story} first={growArm} wide={wide} onBack={growLeave} {...growLabel} onTab={setGrowTab} onKind={onGrowKind} />;
  if (view === 'fuse') return <BeatQuestGearFuse lab={beatQuestLabMode(story)} st={st} onBack={() => setView('inv')} />;
  if (view === 'codex') return <BeatQuestGearCodex lab={beatQuestLabMode(story)} st={st} onBack={() => setView('inv')} />;
  if (view === 'awake' && !beatQuestTrialForm()) return <BeatQuestAwakeScreen lab={beatQuestLabMode(story)} backLabel={beatQuestLabBack(story)} key={key} st={st} m={m} who={who} onBack={() => setView('loadout')} />;
  if (view === 'inv') {
    // 今の武器(mh_beat_quest_open_weapons_v3・st.arms)は、装備の物とは別の持ち物。「全部」と「武器」に出す
    const arms = armsOn ? st.arms.items : [], armHeld = new Map(Object.entries(armsOn ? st.armWield : {}).flatMap(([k, l]) => l.filter(Boolean).map((u) => [u, k]))), armNew = (w) => w.isNew === true && !seen.has(w.uid), armSeen = new Set(arms.filter((w) => !armNew(w)).map((w) => w.uid));
    if (st.slotWorn) for (const uid of st.slotWorn.arms.owners.keys()) if (!armHeld.has(uid)) armHeld.set(uid, '');
    const oldIn = tab === 'weapon' || (armsOn && tab === 'all' && !bqgFilterCount(filter));
    const armSalv = armsOn && !trim && st.farmOk && beatQuestFarmOpen(story, 'plus'); // 武器の分解は、強化と同じ話から。戦利品の防具のために減らす時は、武器を減らしても空かないので出さない
    const armIn = (id) => (!salv || armSalv) && (id === 'all' || id === 'weapon');
    const newIn = (id) => st.gear.items.filter((it) => !seen.has(it.uid) && (id === 'all' || invTabOf(it) === id)).length + (armIn(id) ? arms.filter(armNew).length : 0);
    // 武器(血統の専用・st.weapons)は「武器」タブに出す(装備の物とは別の持ち物。GAPS 7)
    const allW = gc ? ((st.weapons && st.weapons.items) || []) : [];
    const cntIn = (id) => st.gear.items.filter((it) => id === 'all' || invTabOf(it) === id).length + (!salv && (id === 'weapon' || (armsOn && id === 'all')) ? allW.length : 0) + (armIn(id) ? arms.length : 0);
    const worn = new Set(Object.values(beatQuestWornLoadout(st)).flatMap((v) => Object.values(v)));
    const inTab = (it) => tab === 'all' || invTabOf(it) === tab;
    const armHits = (f) => (armIn(tab) ? arms.filter((w) => bqgFilterHit(f, w, armHeld, armSeen)) : []);
    const hitCount = (f) => st.gear.items.filter((it) => inTab(it) && bqgFilterHit(f, it, worn, seen)).length + armHits(f).length;
    const armFree = (w) => !w.lock && !armHeld.has(w.uid), canSalv = (it) => !it.lock && !worn.has(it.uid);
    // 分解で選ぶ間は、分解できる品を先に、ふつうから順に並べる(選んだ品がすぐ見える)。鍵つきと装備中は後ろ
    const salvOrder = (l, ok) => [...['N', 'U', 'R', 'L'].flatMap((id) => l.filter((x) => ok(x) && bqgRealRarity(x) === id)), ...l.filter((x) => !ok(x))];
    const gearHits = st.gear.items.filter((it) => inTab(it) && bqgFilterHit(filter, it, worn, seen));
    const list = salv ? salvOrder(bqgSorted(gearHits, 'rarity'), canSalv) : bqgSorted(gearHits, st.ui.sort);
    const armList = salv ? salvOrder(bqgArmsSorted(armHits(filter), 'rarity'), armFree) : bqgArmsSorted(armHits(filter), st.ui.sort);
    const fCount = bqgFilterCount(filter);
    const salvList = salv ? st.gear.items.filter((it) => salv.has(it.uid) && canSalv(it)) : [];
    const salvArms = salv && armSalv ? arms.filter((w) => salv.has(w.uid) && armFree(w)) : [], salvCount = salvList.length + salvArms.length;
    const salvGain = salvList.reduce((a, it) => a + beatQuestSalvageGain(it), 0) + salvArms.reduce((a, w) => a + BEAT_QUEST_ARM_SHARDS[w.rarity], 0), salvRare = [...salvList, ...salvArms].some((x) => x.rarity === 'R' || x.rarity === 'L');
    // まとめて選ぶのは、いま見ている札の物だけ。ほかの札で選んだ分は残す。手をかけた物(鍛えた・重ねた・名前や色・専用・お話の1本)は入れない(手で選べば分解できる)
    const salvPick = (ids) => { const n = new Set(salv), put = (uid, on) => { if (on) n.add(uid); else n.delete(uid); }; setSalvSure(false);
      st.gear.items.filter(inTab).forEach((it) => put(it.uid, canSalv(it) && !it.plus && !it.dup && ids.includes(it.rarity)));
      if (armIn(tab)) arms.forEach((w) => put(w.uid, armFree(w) && !w.plus && !w.dup && !w.uniq && !beatQuestArmCustom(w) && !BEAT_QUEST_ARM_ANYONE.test(w.uid) && ids.includes(w.rarity)));
      setSalv(n); };
    const salvFlip = (uid) => { setSalvBad(''); const n = new Set(salv); if (n.has(uid)) n.delete(uid); else n.add(uid); setSalvSure(false); setSalv(n); };
    const salvToggle = (it) => { if (!canSalv(it)) { if (worn.has(it.uid)) setDetail(it.uid); return; } salvFlip(it.uid); };
    const salvGo = () => { if (salvRare && !salvSure) { setSalvSure(true); return; } if (salvBusy.current) return;
      if (salvArms.length && salvArms.length === arms.length) { setSalvBad('武器は、1本残してください。'); return; }
      salvBusy.current = true; setSalvBad(''); void beatQuestSalvageGear(salvList.map((it) => it.uid), salvArms.map((w) => w.uid)).catch(() => false).then((ok) => { salvBusy.current = false; if (!ok) { setSalvBad('できませんでした。もう一度お試しください。'); return; } if (trim) { onBack(); return; } setSalv(null); setSalvSure(false); }); };
    const bagKey = JSON.stringify([tab, st.ui.sort, filter, !!salv]), bagAll = armList.length + list.length, bagN = typeof IntersectionObserver !== 'function' ? bagAll : bagMore.key === bagKey ? bagMore.n : BQG_BAG_STEP;
    const leave = () => { void beatQuestUiPatch({ seen: [...st.gear.items, ...arms].map((it) => it.uid) }); setView('loadout'); };
    // 前の武器(血統の専用・st.weapons)。今の武器を持っている間は、その下に続けて出す
    const oldWeapons = oldIn && allW.length && !salv ? (<>
            <div className="mhqg-grid" data-beat-quest-gear-inv-weapons>
              {bqgWeaponsSorted(allW).map((w) => {
                const at = party.members.findIndex((x) => x.sp === w.sp && partyInField.includes(x));
                return <BeatQuestWeaponTile key={w.uid} data-beat-quest-gear-inv-weapon={w.uid} w={w} who dim={at < 0} on={!!eq.wpn && eq.wpn.uid === w.uid}
                  onClick={() => { setWforge({ uid: w.uid, from: 'inv' }); setView('wforge'); }} />;
              })}
            </div>
            <p className="mhqg-none" data-beat-quest-gear-inv-weapon-note>{forgeOpen ? `武器を選ぶと${beatQuestLabTitle(story, '強化', '鍛冶場')}へ` : '武器を選ぶと詳細を表示'}（暗いのは隊にいないモンスター用）</p>
    </>) : null;
    return (
      <div data-mh-screen data-beat-quest-gear="inv" className="mhqg"><BeatQuestGearStyle lab={beatQuestLabMode(story)} />{arms.length ? <BeatQuestKitStyle /> : null}
        <div className="mhqg-hd"><ScreenHead title={trim ? '持ち物を減らす' : salv ? 'まとめて分解' : '持ち物'} onBack={trim ? onBack : salv ? () => { setSalv(null); setSalvSure(false); } : leave} backLabel={trim ? '戦利品へ' : salv ? '持ち物へ' : beatQuestLabBack(story)} compact right={beatQuestGearHeadRight(salv ? null : <ChipButton data-beat-quest-gear-codex-open onClick={() => setView('codex')}>図鑑</ChipButton>)} /></div>
        <div className="mhqg-tabs" data-beat-quest-gear-tabs>
          {[{ id: 'all', name: '全部' }, ...invTabs.filter((g) => !salv || g.id !== 'weapon' || (!trim && cntIn(g.id)))].map((g) => { const n = newIn(g.id); return <button key={g.id} type="button" aria-pressed={tab === g.id} onClick={() => setTab(g.id)}>{g.name}<small className="num">{cntIn(g.id)}</small>{n ? <i className="num">{n}</i> : null}</button>; })}
        </div>
        {salv ? (<>
          <div className="mhqg-quick" data-beat-quest-gear-salv-quick>
            <ChipButton data-beat-quest-gear-salv-n onClick={() => salvPick(['N'])}>ふつう全部</ChipButton>
            <ChipButton data-beat-quest-gear-salv-u onClick={() => salvPick(['N', 'U'])}>レア以下</ChipButton>
            <span className="note">鍵つき・装備中は対象外</span>
          </div>
          {salvBad ? <p className="mhqg-warn" role="alert">{salvBad}</p> : null}
        </>) : (<>
        <div className="mhqg-quick">
          <SegSwitch data-beat-quest-gear-sort items={BQG_SORT_ITEMS} value={st.ui.sort} onChange={(id) => void beatQuestUiPatch({ sort: id })} />
          <div className="tools"><span className="cnt num" data-beat-quest-gear-inv-room>{!armsOn ? `${st.gear.items.length}/${BEAT_QUEST_GEAR_MAX}` : tab === 'weapon' ? `${arms.length}/${BEAT_QUEST_WEAPON_BAG_MAX}` : tab === 'all' ? '' : `${st.gear.items.length}/${BEAT_QUEST_GEAR_MAX}`}</span>
            <ChipButton data-beat-quest-gear-filter-open className={fCount ? 'on' : ''} onClick={() => setFilterOpen(true)}>絞り込み{fCount ? ` ${fCount}` : ''}</ChipButton></div>
        </div>
        {fCount ? (
          <div className="mhqg-active" data-beat-quest-gear-filter-active>
            {filter.insc.length ? <ChipButton onClick={() => setFilter({ ...filter, insc: [] })}>{BEAT_QUEST_INSCS.filter((x) => filter.insc.includes(x.id)).map((x) => bqgStatCaption(x.name)).join('・')}<span className="x">✕</span></ChipButton> : null}
            {filter.rar.length ? <ChipButton onClick={() => setFilter({ ...filter, rar: [] })}>{BEAT_QUEST_RARITIES.filter((r) => filter.rar.includes(r.id)).map((r) => r.name).join('・')}<span className="x">✕</span></ChipButton> : null}
            {BQG_FILTER_FLAGS.filter(([k]) => filter[k]).map(([k, label]) => <ChipButton key={k} onClick={() => setFilter({ ...filter, [k]: false })}>{label}<span className="x">✕</span></ChipButton>)}
            <span className="cnt num">{list.length + armList.length}個</span>
          </div>
        ) : null}
        </>)}
        <div className="mhqg-list" ref={bagRef} data-bag-key={bagKey}>
          {armsOn ? null : oldWeapons}
          {list.length || armList.length ? (
            <div className="mhqg-grid" data-beat-quest-gear-inv-grid>
              {armList.slice(0, bagN).map((w) => { const k = armHeld.get(w.uid), x = k && party.members.find((y) => beatQuestMemberKey(y) === k); return <BeatQuestArmTile key={w.uid} data-beat-quest-gear-inv-arm={w.uid} w={w} sp={(beatQuestArmUsersOf(st, w)[0] || {}).sp || ''} holder={x || null} isNew={!salv && armNew(w)} dim={!!salv && !armFree(w)} chk={!!salv && salv.has(w.uid) && armFree(w)} onClick={() => { if (salv) { if (armFree(w)) salvFlip(w.uid); return; } setArmDetail(w.uid); void beatQuestUiPatch({ seen: [w.uid] }); }} />; })}
              {list.slice(0, Math.max(0, bagN - armList.length)).map((it, index) => <BeatQuestGearTile key={it.uid} deferArt={index >= 12 && typeof IntersectionObserver === 'function'} data-beat-quest-gear-item={it.base} data-beat-quest-gear-uid={it.uid} it={it} owner={ownerSp(it.uid)} cmp={salv || useAdventure || mine[slotOf(it)] === it.uid ? 0 : bqgCmp(it, byUid.get(mine[slotOf(it)]))} isNew={!salv && !seen.has(it.uid)} dim={!!salv && !canSalv(it)} chk={!!salv && salv.has(it.uid) && canSalv(it)} onClick={() => { if (salv) { salvToggle(it); return; } setDetail(it.uid); void beatQuestUiPatch({ seen: [it.uid] }); }} />)}
              {bagN < bagAll ? <i ref={bagEnd} data-beat-quest-gear-inv-more data-bag-key={bagKey} data-bag-shown={bagN} style={{ gridColumn: '1 / -1', height: 1, overflowAnchor: 'none' }} /> : null}
            </div>
          ) : oldWeapons ? null : <p className="mhqg-none">{fCount ? '当てはまる装備がありません' : '装備はありません。クエストの戦利品で入手できます。'}</p>}
          {armsOn ? oldWeapons : null}
        </div>
        {salv ? (
          <div className="mhqg-ft two" data-beat-quest-gear-salv-ft>
            <span className="gain"><span className="num">{salvCount}個</span> ▶ {BQG_SHARD}<b className="num">+{salvGain}</b></span>
            <PlateButton tone="danger" data-beat-quest-gear-salv-go disabled={!salvCount} onClick={salvGo}>{salvSure ? '本当に分解する' : '分解する'}</PlateButton>
          </div>
        ) : (
          <div className="mhqg-ft two">
            <span className="gain" data-beat-quest-gear-shard>{BQG_SHARD}<b className="num">{st.mats.shard.toLocaleString()}</b></span>
            <PlateButton thin data-beat-quest-gear-fuse-open disabled={!st.gear.items.length} onClick={() => setView('fuse')}>合成</PlateButton>
            <PlateButton thin data-beat-quest-gear-salv-open disabled={!st.gear.items.length && !(armSalv && arms.length)} onClick={() => { if (armsOn && !armSalv && tab === 'weapon') setTab('all'); setSalv(new Set()); setSalvSure(false); setSalvBad(''); }}>まとめて分解</PlateButton>
          </div>
        )}
        {filterOpen ? <BeatQuestGearFilter value={filter} count={hitCount} onApply={setFilter} onClose={() => setFilterOpen(false)} /> : null}
        {detailNode}
        {armDetail && arms.some((w) => w.uid === armDetail) ? <BeatQuestArmDetail st={st} w={arms.find((w) => w.uid === armDetail)} onClose={() => setArmDetail('')} onGrow={beatQuestFarmOpen(story, 'plus') ? (uid) => { setArmDetail(''); setGrowArm(uid); setGrowTab('plus'); setGrowKind('weapon'); setGrowBack('inv'); setView('arms'); } : null} /> : null}
      </div>
    );
  }
  const pickSlotDef = slotDefs.find((g) => g.id === pick);
  const pickItems = pick ? bqgSorted(st.gear.items.filter((it) => slotOf(it) === pick), 'power') : [];
  const pickCur = pick ? curBaseOf(pick) : null;
  const setsOn = gc ? bqgSetsOn5(mine, byUid) : beatQuestSetsOn(st.loadout, st.gear, key); // セット(同じ組を2つ以上で線が灯る)
  // 武器の枠の右のサブ武器3本(社長 12/14 案A)。持たせる・わざを選ぶのは段3
  const subsNode = gc && !armsOn ? (
    <div className="mhqg-subs" data-beat-quest-gear-subs>
      {Array.from({ length: BEAT_QUEST_SUB.max }, (_, i) => {
        const x = subsAll[i]; const t = x ? beatQuestSubTech(x.w, x.s) : null;
        const shut = i >= subOpen, need = BEAT_QUEST_SUB.lv[i];
        if (shut && !x) return (
          <figure key={i} className="shut" data-beat-quest-gear-sub-shut={i}>
            <figcaption>サブ{i + 1}</figcaption>
            <span className="mhqg-tile empty shut" aria-label={`サブ${i + 1}は Lv.${need} で開く`}>{BQG_LOCK}</span>
            <p>Lv.{need}で開く</p>
            <b className="pv" />
          </figure>
        );
        return (
          <figure key={i} className={`${x ? `wpn r${x.w.rarity}` : ''}${shut ? ' shut' : ''}`} {...(shut ? { 'data-beat-quest-gear-sub-shut': i } : {})}>
            <figcaption>サブ{i + 1}</figcaption>
            {x ? <BeatQuestWeaponTile data-beat-quest-gear-sub={i} w={x.w} on={pick === `sub${i}`} onClick={() => pickSlot(`sub${i}`)} />
              : <button type="button" className="mhqg-tile empty" data-beat-quest-gear-sub={i} aria-pressed={pick === `sub${i}`} aria-label={`サブ${i + 1}を選ぶ`} onClick={() => pickSlot(`sub${i}`)} />}
            <p style={x && !shut ? bqgNameFit(beatQuestWeaponTierName(x.w)) : undefined}>{shut ? `Lv.${need}で開く` : x ? beatQuestWeaponTierName(x.w) : 'なし'}</p>
            <b className="pv">{t && !shut ? t.name : ''}</b>
          </figure>
        );
      })}
    </div>
  ) : null;
  const subsAside = !!(subsNode && wide && !pick); // 横は左の列の下(枠を選んでいる間は5枠の下の段)・縦は武器の枠の右
  const storyItems = advPick ? (gc.gear.items || []).filter((it) => beatQuestStoryEquipKind(it) === (advKey === 'armor' ? 'armor' : 'acc')) : [];
  const storyCurrent = advPick ? gcByUid.get(mine[pick]) : null;
  const selectedIt = advPick && candidate ? gcByUid.get(candidate) : null;
  const change = advPick && candidate !== undefined
    ? beatQuestStoryEquipChange(storyLayout, gc, key, advKey, candidate) : null;
  const confirmedChange = change?.reason === 'move'
    ? beatQuestStoryEquipChange(storyLayout, gc, key, advKey, candidate, true) : change;
  const newStats = confirmedChange?.ok ? bqgStatsOf(m, beatQuestMemberEquipFx({ ...baseGear, storyEquip: confirmedChange.record }, key, m.sp, lvM).fx, armsOn, baseGear) : null;
  const advName = (it) => it ? it.from === 'quest' ? beatQuestItemName(it) : (beatGearBaseOf(it)?.name || '装備') : 'なし';
  const advFullName = (it) => it ? advName(it) + (it.plus ? ' +' + it.plus : '') : 'なし';
  const advWearers = new Map();
  for (const [k, row] of Object.entries(storyLayout?.record?.members || {})) {
    const wearer = party.members.find((x) => beatQuestMemberKey(x) === k);
    for (const u of [row.armor, ...row.acc]) if (u) advWearers.set(u, wearer ? wearer.name || beatQuestMonName(wearer.sp) : 'ほかの仲間');
  }
  const advEffect = (it) => {
    if (!it) return 'なし';
    const base = beatGearBaseOf(it), effects = armsOn && beatQuestGcOn() && beatQuestGcKind(it) ? beatQuestGcShowFx(it, st.farm) : beatGearBattleFx(it);
    // 強化・刻印を反映した数字を正とする。条件や引き換えの文は省略しない。
    const fields = [...BQG_NUM_FX, ['tapUp', 'タップ'], ['hateBias', 'ヘイト']];
    const pct = fields.filter(([code]) => effects[code]).map(([code, title]) => bqgFxText(code, effects[code], title));
    const special = beatGearPassiveOf(it);
    const text = effects.healer && beatQuestGcOn() ? [beatQuestGcHealSay()] : special ? bqgStatCaption(special.text).replace(/[-－](?=\d)/g, '−').split('・').filter((line) => {
      // 例: 重盾の「防御 +8%」「攻撃 −4%」は上で現在値を表示済み。
      const stat = /^(.+?)\s*[+−]\s*\d+(?:\.\d+)?%$/.exec(line);
      return !stat || !fields.some(([code, title]) => effects[code] != null && stat[1].trim() === title);
    }) : [];
    return [...pct, ...text, base?.set && BEAT_QUEST_SET_BY_ID[base.set]?.name].filter(Boolean).join('・') || 'なし';
  };
  const owner = change?.owner ? party.members.find((x) => beatQuestMemberKey(x) === change.owner) : null;
  const changeReason = change?.reason === 'family' ? '同じシリーズは1体に1個まで' :
    change?.reason === 'move' ? `${owner ? owner.name || beatQuestMonName(owner.sp) : 'ほかの仲間'}から外して付け替えます` :
    change && !change.ok ? 'この装備は付けられません' : '';
  const commitStoryGear = async () => {
    if (!confirmedChange?.ok || commitGuard.current) return;
    commitGuard.current = true; setCommitBusy(true);
    try {
      const res = await BEAT_QUEST_STORE.equipStory(key, advKey, candidate, change?.owner || '');
      if (res.ok) { setCandidate(undefined); setNotice('装備を変更しました'); }
      else setNotice(res.reason === 'move' ? '付けている仲間が変わりました。候補を選び直してください。' : '装備を保存できませんでした');
      if (res.reason === 'move' && !res.ok) setCandidate(undefined);
    } finally { commitGuard.current = false; setCommitBusy(false); }
  };
  const storyCompare = advPick ? (
    <section ref={compareRef} className="mhqg-pick mhqg-compare" data-beat-quest-story-equip-compare aria-label="装備を見比べる">
      <div className="tools"><b>{pickSlotDef?.name}を見比べる</b><ChipButton onClick={clearPick} disabled={commitBusy}>閉じる</ChipButton></div>
      <div className="mhqg-compare-scroll" ref={beatQuestMoreRef}>
      {!storyLayout?.ok ? <p role="alert">装備の記録が読めません。記録を守るため変更できません。</p> : <>
        {candidate === undefined ? <>
          <p className="mhqg-compare-guide">今の装備：<b>{advFullName(storyCurrent)}</b></p>
          <p className="mhqg-compare-guide">{storyItems.length ? '比べる装備を選んでください。' : 'この枠の装備はありません。クエストの戦利品で入手できます。'}</p>
          <div className="mhqg-story-choices" aria-label="比べる候補">
            {storyItems.map((it) => {
              const rarity = bqgRealRarity(it), wearer = advWearers.get(it.uid);
              return <button key={it.uid} type="button" className={'r' + rarity} data-beat-quest-story-candidate={it.base} data-bq-practice-uid={it.uid} disabled={commitBusy} onClick={() => { setCandidate(it.uid); setNotice(''); }}>
                <span className="art">{it.from === 'dungeon' && typeof rhythmDungeonGearArtSrc === 'function' && rhythmDungeonGearArtSrc(it)
                  ? <img src={rhythmDungeonGearArtSrc(it)} alt="" draggable={false} /> : <BeatQuestItemArt baseId={it.base} rank={bqgRank(it)} />}</span>
                <span className="label"><b>{advFullName(it)}</b><small><i>{(BEAT_QUEST_RARITY_BY_ID[rarity] || BEAT_QUEST_RARITIES[0]).name}</i> ・ {it.uid === storyCurrent?.uid ? (wearer || '自分') + '（装備中）' : wearer || '未装備'}</small></span>
              </button>;
            })}
          </div>
          {storyCurrent ? <ChipButton onClick={() => { setCandidate(null); setNotice(''); }}>外した場合を見る</ChipButton> : null}
        </> : <>
          <table className="mhqg-compare-table" aria-label="装備による能力の変化">
            <colgroup><col /><col /><col /><col /></colgroup>
            <thead><tr><th scope="col">能力</th><th scope="col"><small>今</small><strong>{advFullName(storyCurrent)}</strong></th>
              <th scope="col"><small>候補</small><strong>{candidate === null ? '外す' : advFullName(selectedIt)}</strong></th><th scope="col">差</th></tr></thead>
            <tbody>{[['atk', '攻撃'], ['def', '防御'], ['hp', 'ライフ'], ['speed', '素早さ']].map(([k, title]) => {
              const delta = newStats ? newStats[k] - stats[k] : null;
              return <tr key={k}><th scope="row">{title}</th><td>{stats[k].toLocaleString()}</td><td>{newStats ? newStats[k].toLocaleString() : '—'}</td>
                <td className={delta > 0 ? 'gain' : delta < 0 ? 'loss' : 'same'}>{delta ? `${delta > 0 ? '+' : '−'}${Math.abs(delta).toLocaleString()}` : '—'}</td></tr>;
            })}</tbody>
          </table>
          {advEffect(storyCurrent) === 'なし' && advEffect(selectedIt) === 'なし' ?
            <p className="mhqg-compare-guide mhqg-compare-effect">特殊効果：どちらもなし</p> :
            <div className="mhqg-story-diff mhqg-compare-effect">
              <div><b>今の特殊効果</b><span>{advEffect(storyCurrent)}</span></div>
              <div><b>候補の特殊効果</b><span>{advEffect(selectedIt)}</span></div>
            </div>}
        </>}
        {notice || changeReason ? <p role="status">{notice || changeReason}</p> : null}
        </>}
      </div>
      {storyLayout?.ok && candidate !== undefined ? <div className="mhqg-compare-actions">
          <ChipButton data-beat-quest-story-equip-reselect disabled={commitBusy} onClick={() => { setCandidate(undefined); setNotice(''); }}>候補を選び直す</ChipButton>
          <PlateButton data-beat-quest-story-equip-apply disabled={!newStats || commitBusy || (storyCurrent?.uid ?? null) === candidate}
            onClick={() => void commitStoryGear()}>{change?.reason === 'move' ? '仲間から付け替える' : candidate === null ? '装備を外す' : '装備する'}</PlateButton>
        </div> : null}
    </section>
  ) : null;
  // 新しい武器を持っている時は、装備の画面の案B(39-beat-quest-gear-board.jsx・社長 r1226-292)
  if (armsOn) return <BeatQuestGearBoard st={st} m={m} story={story} stats={stats} mine={mine} gc={gc} gcByUid={gcByUid} storyLayout={storyLayout} baseGear={baseGear} party={party} who={who} pick={pick} want={candidate} setPick={(id) => { clearPick(); setPick(id); }}
    onBack={onBack}
    onBag={() => { clearPick(); setView('inv'); }} bagN={st.gear.items.length + st.arms.items.length + ((st.weapons && st.weapons.items) || []).length}
    onView={(v, uid) => { setDiff(null); if (v === 'grow') { setGrowArm(uid || ''); setGrowTab('plus'); setGrowKind('weapon'); setGrowBack('loadout'); setView('arms'); } else setView(v); }} weekly={() => { clearPick(); setEquipMode('weekly'); }} />;
  const dnum = (v, unit = '') => (diff && v ? <em className={`num ${v > 0 ? 'up' : 'down'}`}>{v > 0 ? '▲' : '▼'}{Math.abs(v)}{unit}</em> : <em />);
  return (
    <div data-mh-screen data-beat-quest-gear="loadout" data-quest-equip-mode={useAdventure ? 'adventure' : 'weekly'} className="mhqg"><BeatQuestGearStyle />
      <div className="mhqg-hd"><ScreenHead title={beatQuestLabTitle(story, '研究所', '装備')} onBack={onBack} backLabel="クエストへ" compact
        right={beatQuestGearHeadRight(<ChipButton data-beat-quest-gear-inv-open onClick={() => { setPick(''); setDiff(null); setView('inv'); }}>持ち物 {`${st.gear.items.length}/${BEAT_QUEST_GEAR_MAX}`}</ChipButton>)} /></div>
      {who}
      {gc && !beatQuestTrialForm() ? <nav className="mhqg-equip-mode" aria-label="装備の使い道">
        {['adventure', 'weekly'].map((mode) => <ChipButton key={mode} aria-pressed={equipMode === mode} onClick={() => { clearPick(); setEquipMode(mode); }}>{mode === 'adventure' ? '物語・修行' : '今週のボス'}</ChipButton>)}
      </nav> : null}
      <div className={`mhqg-hero${pick ? ' short' : ''} a${m.aw || 0}${beatQuestLabMode(story) ? ' in-lab' : ''}`} data-beat-quest-gear-hero>
        <img className="bg" src={beatQuestLabMode(story) ? BEAT_QUEST_LAB_BG : 'images/story-bg/forest_night.jpg'} alt="" draggable={false} />
        <div className="mon" data-bq-room="one">
          <BeatQuestBody m={m} wear={baseGear} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
        </div>
        <p className="type">{(BEAT_QUEST_ELEMENTS[beatQuestMemberStats(m).el] || {}).label || ''}<b className="num">Lv.{stats.lv}</b></p>
        {pick || beatQuestTrialForm() ? null : <BeatQuestAwakePips aw={m.aw || 0} />}
        {pick || beatQuestTrialForm() ? null : <ChipButton className="go" data-beat-quest-awake-open onClick={() => { setDiff(null); setView('awake'); }}>覚醒</ChipButton>}
        {/* 名前と染め(r1218-004「名前と染色はビートクエスト内でいつでも変えられる」)。保存はビートクエストの隊の look だけ(本編の mh_masu_mons は書かない) */}
        {pick || typeof beatQuestLookAsk !== 'function' ? null : <div className="look" data-beat-quest-gear-look-row>
          <ChipButton data-beat-quest-gear-look="name" onClick={() => { setDiff(null); beatQuestLookAsk({ key, steps: ['name'] }); }}>名前</ChipButton>
          <ChipButton data-beat-quest-gear-look="dye" onClick={() => { setDiff(null); beatQuestLookAsk({ key, steps: ['dye'] }); }}>染める</ChipButton>
        </div>}
      </div>
      {/* 「防ぎ +%」は出さない(台帳 r1214-001・段③で防御の数値に替える) */}
      <div className="mhqg-stats" data-beat-quest-gear-stats>
        <div><span>攻撃</span><b className="num">{stats.atk.toLocaleString()}</b>{dnum(diff && diff.atk)}</div>
        <div><span>防御</span><b className="num">{stats.def.toLocaleString()}</b>{dnum(diff && diff.def)}</div>
        <div><span>ライフ</span><b className="num">{stats.hp.toLocaleString()}</b>{dnum(diff && diff.hp)}</div>
        <div><span>素早さ</span><b className="num">{stats.speed}</b>{dnum(diff && diff.speed)}</div>
      </div>
      <div className={`mhqg-slots${gc ? ' five' : ''}`} data-beat-quest-gear-slots>
        {slotDefs.map((g) => {
          const it = byUid.get(mine[g.id]); const b = it ? BEAT_QUEST_GEAR_BY_ID[it.base] : null;
          const lit = !!(b && b.set && setsOn.some((x) => x.id === b.set && x.n >= 2));
          const wpn = g.id === 'weapon' ? eq.wpn : null; // 専用武器を持たせていれば、武器の枠はその1本
          const dIt = gc && !it && !wpn ? gcByUid.get(useAdventure ? mine[g.id] : mineAll[g.id]) : null; const db = dIt ? beatGearBaseOf(dIt) : null; // ダンジョン生まれの物
          const pv = gc && g.id !== 'weapon' && it ? beatGearPassiveOf({ ...it, from: 'quest' }) : null;
          const rar = wpn ? wpn.rarity : b ? b.rarity : dIt ? dIt.rarity : '';
          return (
            <React.Fragment key={g.id}>
              <figure className={`${wpn ? 'wpn ' : ''}${rar ? `r${rar}` : ''}${lit && !wpn ? ' set' : ''}`}>
                <figcaption>{g.name}</figcaption>
                {wpn ? <BeatQuestWeaponTile data-beat-quest-gear-slot={g.id} data-beat-quest-gear-wield={wpn.uid} w={wpn} on={pick === g.id} onClick={() => pickSlot(g.id)} />
                  : it ? <BeatQuestGearTile data-beat-quest-gear-slot={g.id} it={it} on={pick === g.id} onClick={() => pickSlot(g.id)} />
                    : dIt ? <button type="button" data-beat-quest-gear-slot={g.id} className={`mhqg-tile r${dIt.rarity}`} aria-pressed={pick === g.id} aria-label={db ? db.name : g.name} onClick={() => pickSlot(g.id)}><BeatQuestGearIcon baseId="" /></button>
                      : <button type="button" data-beat-quest-gear-slot={g.id} className="mhqg-tile empty" aria-pressed={pick === g.id} aria-label={`${g.name}を選ぶ`} onClick={() => pickSlot(g.id)} />}
                <p style={wpn ? bqgNameFit(beatQuestWeaponTierName(wpn)) : undefined}>{wpn ? beatQuestWeaponTierName(wpn) : useAdventure && (it || dIt) ? advName(it ? { ...it, from: 'quest' } : dIt) : b ? b.name : db ? db.name : 'なし'}</p>
                {gc ? <b className="pv" data-beat-quest-gear-passive={pv ? pv.id : ''}>{wpn ? '武器' : pv ? pv.name : ''}</b> : null}
              </figure>
              {g.id === 'weapon' && !wide ? subsNode : null}
            </React.Fragment>
          );
        })}
        {wide && pick && subsNode ? subsNode : null}
      {setsOn.length ? <div className="mhqg-set" data-beat-quest-gear-set>{setsOn.map((x) => <span key={x.id} className={x.n >= 2 ? 'on' : ''}>{x.name} <b className="num">{x.n}/{x.max}</b></span>)}</div> : null}
      </div>
      {subsAside ? subsNode : null}
      {storyCompare || (subIdx >= 0 ? (
        <div className="mhqg-pick" data-beat-quest-gear-pick={pick}>
          <div className="tools"><b>サブ{subIdx + 1}を選ぶ</b>
            {subCur ? <ChipButton data-beat-quest-gear-sub-off onClick={() => subTo(null, 'n')}>外す</ChipButton> : null}
            <ChipButton onClick={() => { setPick(''); setDiff(null); }}>たたむ</ChipButton></div>
          {subShut ? (
            <div className="mhqg-now" data-beat-quest-gear-sub-now-shut><b>{subCur ? beatQuestWeaponTierName(subCur.w) : 'なし'}</b><span>この枠は Lv.{BEAT_QUEST_SUB.lv[subIdx]} で開きます。開くまでは、付けていても効きません。</span></div>
          ) : subCur ? (
            <div className={`mhqg-now wpn r${subCur.w.rarity}`} data-beat-quest-gear-sub-now><b>{beatQuestWeaponTierName(subCur.w)}<small>{beatQuestWeaponSubName(subCur.w)}</small></b>
              {beatQuestWeaponActiveTechs(subCur.w).length === 2 ? <SegSwitch data-beat-quest-gear-sub-flow items={BEAT_QUEST_SUB.slots.map((f) => { const t = beatQuestSubTech(subCur.w, f); return { id: f, label: `${f === 'u' ? '②' : '①'}${t ? t.name : ''}` }; })} value={subCur.s} onChange={(f) => subTo(subCur.w.uid, f)} /> : null}</div>
          ) : <div className="mhqg-now"><b>なし</b><span>サブの武器の技を1つ使えます</span></div>}
          {subShut ? null : myW.filter((w) => !eq.wpn || w.uid !== eq.wpn.uid).length ? (
            <div className="mhqg-grid">
              {myW.filter((w) => !eq.wpn || w.uid !== eq.wpn.uid).map((w) => <BeatQuestWeaponTile key={w.uid} data-beat-quest-gear-weapon={w.uid} w={w} on={!!subCur && subCur.w.uid === w.uid} onClick={() => subTo(w.uid, subCur ? subCur.s : 'n')} />)}
            </div>
          ) : <p className="mhqg-none">このモンスターの武器はありません。クエストの戦利品で入手できます。</p>}
        </div>
      ) : pick === 'weapon' && gc ? (
        <BeatQuestWeaponWindow key={key} cur={eq.wpn || null} list={myW} stats={stats} onClose={clearPick}
          statsOf={(uid) => bqgStatsOf(m, beatQuestMemberEquipFx({ ...baseGear, wield: { ...(baseGear.wield || {}), [key]: uid } }, key, m.sp, lvM).fx)}
          onForge={forgeOpen ? (uid) => { setWforge({ uid, from: 'loadout' }); setView('wforge'); } : null} onWield={wieldTo}
          onTechSet={() => setWeaponTechOpen(true)} />
      ) : pick && pickSlotDef ? (
        <div className="mhqg-pick" data-beat-quest-gear-pick={pick}>
          <div className="tools"><b>{pickSlotDef.name}を選ぶ</b>
            {pick === 'weapon' && eq.wpn && forgeOpen ? <ChipButton data-beat-quest-gear-wforge onClick={() => { setWforge({ uid: eq.wpn.uid, from: 'loadout' }); setView('wforge'); }}>強化</ChipButton> : null}
            {pick === 'weapon' && eq.wpn ? <ChipButton data-beat-quest-gear-unwield onClick={() => wieldTo(null)}>外す</ChipButton> : mine[pick] ? <ChipButton data-beat-quest-gear-off onClick={() => equip(null)}>外す</ChipButton> : null}
            <ChipButton onClick={() => { setPick(''); setDiff(null); }}>たたむ</ChipButton></div>
          {pick === 'weapon' && eq.wpn ? <div className={`mhqg-now wpn r${eq.wpn.rarity}`}><b>{beatQuestWeaponTierName(eq.wpn)}<small>{beatQuestWeaponSubName(eq.wpn)}</small></b><span className="lean" data-beat-quest-gear-lean>{bqgStatCaption(beatQuestWeaponLeanText(eq.wpn.form))}</span><span>{beatQuestWeaponActiveTechs(eq.wpn).map((t) => t.name).join('・')}</span></div>
            : <div className={`mhqg-now${pickCur ? ` r${pickCur.rarity}` : ''}`}><b>{pickCur ? pickCur.name : 'なし'}</b><span>{pickCur ? bqgStatCaption(pickCur.gain) : '—'}</span><span className="cost">{pickCur && pickCur.cost ? bqgStatCaption(pickCur.cost) : ''}</span></div>}
          {pick === 'weapon' && eq.wpn && beatQuestWeaponActiveTechs(eq.wpn).length ? <div className="tools"><ChipButton data-beat-quest-gear-tech-set onClick={() => setWeaponTechOpen(true)}>技セット</ChipButton><small>戦いに持っていく武器の技を選べます</small></div> : null}
          {pick === 'weapon' && gc && myW.length ? (
            <div className="mhqg-grid" data-beat-quest-gear-wield-list>
              {myW.map((w) => <BeatQuestWeaponTile key={w.uid} data-beat-quest-gear-weapon={w.uid} w={w} on={!!eq.wpn && eq.wpn.uid === w.uid} onClick={() => wieldTo(w.uid)} />)}
            </div>
          ) : null}
          {pickItems.length ? (
            <div className="mhqg-grid">
              {pickItems.map((it) => <BeatQuestGearTile key={it.uid} data-beat-quest-gear-item={it.base} it={it} on={mine[pick] === it.uid && !(pick === 'weapon' && eq.wpn)} owner={ownerSp(it.uid) === m.sp && mine[pick] === it.uid ? '' : ownerSp(it.uid)} cmp={mine[pick] === it.uid ? 0 : bqgCmp(it, byUid.get(mine[pick]))} isNew={!seen.has(it.uid)} onClick={() => equip(it.uid)} />)}
            </div>
          ) : pick === 'weapon' && gc && myW.length ? null : <p className="mhqg-none">この枠の装備はありません。クエストの戦利品で入手できます。</p>}
        </div>
      ) : useAdventure ? <div className="mhqg-ft mhqg-equip-hint"><span>防具とアクセサリーの枠を押すと、装備を見比べられます。</span></div> : (
        <div className="mhqg-ft"><PlateButton data-beat-quest-gear-auto disabled={!st.gear.items.length} onClick={() => { before.current = { key, stats }; void (gc ? beatQuestEquipAuto5(key) : beatQuestEquipAuto(key)); }}>おすすめで付ける</PlateButton></div>
      ))}
      {detailNode}
      {weaponTechOpen ? <BeatQuestTechSheet party={{ ...party, members: partyInField }} first={Math.max(0, partyInField.indexOf(m))} equip={beatQuestEquipOf(st, useAdventure)} onGear={() => setWeaponTechOpen(false)} onClose={() => setWeaponTechOpen(false)} /> : null}
    </div>
  );
};
