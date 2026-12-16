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
  metronome: ['metronome', 'wood', 'red'], score_mark: ['bookmark', 'bone', 'red'], grass_flute: ['leafflute', 'leaf', 'gold'], small_drum: ['drum', 'red', 'gold'], castanet: ['castanet', 'red', 'blue'],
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

// 武器の仮の絵(SVG): 下の BQG_WEAPON_ART の絵が無い・読めないときの戻り先。形 → 今の装備の形の近い物 / レア度 → 素材と差し色
const BQG_WEAPON_FORM_LOOK = Object.freeze({ sword: 'sword', dagger: 'dagger', stick: 'sticks', bell: 'bell', staff: 'rod', bow: 'bow', gauntlet: 'gauntlet', spear: 'fork', flute: 'leafflute', axe: 'axe',
  fan: 'wing', whip: 'ribbon', baton: 'baton', claw: 'gauntlet', hammer: 'mallet', katana: 'sword', chakram: 'bangle', greatsword: 'sword', tome: 'bookmark', scythe: 'axe' });
const BQG_WEAPON_RARITY_LOOK = Object.freeze({ N: ['wood', 'green'], U: ['iron', 'blue'], R: ['silver', 'violet'], L: ['gold', 'red'] });
const bqgWeaponLook = (w) => [BQG_WEAPON_FORM_LOOK[w.form] || 'sword', ...(BQG_WEAPON_RARITY_LOOK[w.rarity] || BQG_WEAPON_RARITY_LOOK.N)];
// 武器の絵(チャッピーの絵・256×256 の透過 WebP)。形の id → 段の順の絵のパス(r1215-010 ⑥: 絵は段ごと・レア度は札の枠の色と光)。
//   1〜4段は前のレア度4段の絵(ファイル名 -N・-U・-R・-L のまま)。5〜10段は <形>-t05.webp 〜 -t10.webp(12/16 に届いた120個)。
//   11段目からを足すときは並びの後ろへ。無い段はその形のいちばん上の絵を出す
//   切り分け: tools/art/beat-quest-weapon-cut.py(原本 tools/art-sources/beat-quest-weapons/received/)
//   絵が無い・読めないときは上の仮の SVG(BQG_WEAPON_FORM_LOOK)に戻す
const BQG_WEAPON_ART = Object.freeze({
  sword: Object.freeze(['images/beat-quest-weapons/sword-N.webp', 'images/beat-quest-weapons/sword-U.webp', 'images/beat-quest-weapons/sword-R.webp', 'images/beat-quest-weapons/sword-L.webp', 'images/beat-quest-weapons/sword-t05.webp', 'images/beat-quest-weapons/sword-t06.webp', 'images/beat-quest-weapons/sword-t07.webp', 'images/beat-quest-weapons/sword-t08.webp', 'images/beat-quest-weapons/sword-t09.webp', 'images/beat-quest-weapons/sword-t10.webp']),
  dagger: Object.freeze(['images/beat-quest-weapons/dagger-N.webp', 'images/beat-quest-weapons/dagger-U.webp', 'images/beat-quest-weapons/dagger-R.webp', 'images/beat-quest-weapons/dagger-L.webp', 'images/beat-quest-weapons/dagger-t05.webp', 'images/beat-quest-weapons/dagger-t06.webp', 'images/beat-quest-weapons/dagger-t07.webp', 'images/beat-quest-weapons/dagger-t08.webp', 'images/beat-quest-weapons/dagger-t09.webp', 'images/beat-quest-weapons/dagger-t10.webp']),
  stick: Object.freeze(['images/beat-quest-weapons/stick-N.webp', 'images/beat-quest-weapons/stick-U.webp', 'images/beat-quest-weapons/stick-R.webp', 'images/beat-quest-weapons/stick-L.webp', 'images/beat-quest-weapons/stick-t05.webp', 'images/beat-quest-weapons/stick-t06.webp', 'images/beat-quest-weapons/stick-t07.webp', 'images/beat-quest-weapons/stick-t08.webp', 'images/beat-quest-weapons/stick-t09.webp', 'images/beat-quest-weapons/stick-t10.webp']),
  bell: Object.freeze(['images/beat-quest-weapons/bell-N.webp', 'images/beat-quest-weapons/bell-U.webp', 'images/beat-quest-weapons/bell-R.webp', 'images/beat-quest-weapons/bell-L.webp', 'images/beat-quest-weapons/bell-t05.webp', 'images/beat-quest-weapons/bell-t06.webp', 'images/beat-quest-weapons/bell-t07.webp', 'images/beat-quest-weapons/bell-t08.webp', 'images/beat-quest-weapons/bell-t09.webp', 'images/beat-quest-weapons/bell-t10.webp']),
  staff: Object.freeze(['images/beat-quest-weapons/staff-N.webp', 'images/beat-quest-weapons/staff-U.webp', 'images/beat-quest-weapons/staff-R.webp', 'images/beat-quest-weapons/staff-L.webp', 'images/beat-quest-weapons/staff-t05.webp', 'images/beat-quest-weapons/staff-t06.webp', 'images/beat-quest-weapons/staff-t07.webp', 'images/beat-quest-weapons/staff-t08.webp', 'images/beat-quest-weapons/staff-t09.webp', 'images/beat-quest-weapons/staff-t10.webp']),
  bow: Object.freeze(['images/beat-quest-weapons/bow-N.webp', 'images/beat-quest-weapons/bow-U.webp', 'images/beat-quest-weapons/bow-R.webp', 'images/beat-quest-weapons/bow-L.webp', 'images/beat-quest-weapons/bow-t05.webp', 'images/beat-quest-weapons/bow-t06.webp', 'images/beat-quest-weapons/bow-t07.webp', 'images/beat-quest-weapons/bow-t08.webp', 'images/beat-quest-weapons/bow-t09.webp', 'images/beat-quest-weapons/bow-t10.webp']),
  gauntlet: Object.freeze(['images/beat-quest-weapons/gauntlet-N.webp', 'images/beat-quest-weapons/gauntlet-U.webp', 'images/beat-quest-weapons/gauntlet-R.webp', 'images/beat-quest-weapons/gauntlet-L.webp', 'images/beat-quest-weapons/gauntlet-t05.webp', 'images/beat-quest-weapons/gauntlet-t06.webp', 'images/beat-quest-weapons/gauntlet-t07.webp', 'images/beat-quest-weapons/gauntlet-t08.webp', 'images/beat-quest-weapons/gauntlet-t09.webp', 'images/beat-quest-weapons/gauntlet-t10.webp']),
  spear: Object.freeze(['images/beat-quest-weapons/spear-N.webp', 'images/beat-quest-weapons/spear-U.webp', 'images/beat-quest-weapons/spear-R.webp', 'images/beat-quest-weapons/spear-L.webp', 'images/beat-quest-weapons/spear-t05.webp', 'images/beat-quest-weapons/spear-t06.webp', 'images/beat-quest-weapons/spear-t07.webp', 'images/beat-quest-weapons/spear-t08.webp', 'images/beat-quest-weapons/spear-t09.webp', 'images/beat-quest-weapons/spear-t10.webp']),
  flute: Object.freeze(['images/beat-quest-weapons/flute-N.webp', 'images/beat-quest-weapons/flute-U.webp', 'images/beat-quest-weapons/flute-R.webp', 'images/beat-quest-weapons/flute-L.webp', 'images/beat-quest-weapons/flute-t05.webp', 'images/beat-quest-weapons/flute-t06.webp', 'images/beat-quest-weapons/flute-t07.webp', 'images/beat-quest-weapons/flute-t08.webp', 'images/beat-quest-weapons/flute-t09.webp', 'images/beat-quest-weapons/flute-t10.webp']),
  axe: Object.freeze(['images/beat-quest-weapons/axe-N.webp', 'images/beat-quest-weapons/axe-U.webp', 'images/beat-quest-weapons/axe-R.webp', 'images/beat-quest-weapons/axe-L.webp', 'images/beat-quest-weapons/axe-t05.webp', 'images/beat-quest-weapons/axe-t06.webp', 'images/beat-quest-weapons/axe-t07.webp', 'images/beat-quest-weapons/axe-t08.webp', 'images/beat-quest-weapons/axe-t09.webp', 'images/beat-quest-weapons/axe-t10.webp']),
  fan: Object.freeze(['images/beat-quest-weapons/fan-N.webp', 'images/beat-quest-weapons/fan-U.webp', 'images/beat-quest-weapons/fan-R.webp', 'images/beat-quest-weapons/fan-L.webp', 'images/beat-quest-weapons/fan-t05.webp', 'images/beat-quest-weapons/fan-t06.webp', 'images/beat-quest-weapons/fan-t07.webp', 'images/beat-quest-weapons/fan-t08.webp', 'images/beat-quest-weapons/fan-t09.webp', 'images/beat-quest-weapons/fan-t10.webp']),
  whip: Object.freeze(['images/beat-quest-weapons/whip-N.webp', 'images/beat-quest-weapons/whip-U.webp', 'images/beat-quest-weapons/whip-R.webp', 'images/beat-quest-weapons/whip-L.webp', 'images/beat-quest-weapons/whip-t05.webp', 'images/beat-quest-weapons/whip-t06.webp', 'images/beat-quest-weapons/whip-t07.webp', 'images/beat-quest-weapons/whip-t08.webp', 'images/beat-quest-weapons/whip-t09.webp', 'images/beat-quest-weapons/whip-t10.webp']),
  baton: Object.freeze(['images/beat-quest-weapons/baton-N.webp', 'images/beat-quest-weapons/baton-U.webp', 'images/beat-quest-weapons/baton-R.webp', 'images/beat-quest-weapons/baton-L.webp', 'images/beat-quest-weapons/baton-t05.webp', 'images/beat-quest-weapons/baton-t06.webp', 'images/beat-quest-weapons/baton-t07.webp', 'images/beat-quest-weapons/baton-t08.webp', 'images/beat-quest-weapons/baton-t09.webp', 'images/beat-quest-weapons/baton-t10.webp']),
  claw: Object.freeze(['images/beat-quest-weapons/claw-N.webp', 'images/beat-quest-weapons/claw-U.webp', 'images/beat-quest-weapons/claw-R.webp', 'images/beat-quest-weapons/claw-L.webp', 'images/beat-quest-weapons/claw-t05.webp', 'images/beat-quest-weapons/claw-t06.webp', 'images/beat-quest-weapons/claw-t07.webp', 'images/beat-quest-weapons/claw-t08.webp', 'images/beat-quest-weapons/claw-t09.webp', 'images/beat-quest-weapons/claw-t10.webp']),
  hammer: Object.freeze(['images/beat-quest-weapons/hammer-N.webp', 'images/beat-quest-weapons/hammer-U.webp', 'images/beat-quest-weapons/hammer-R.webp', 'images/beat-quest-weapons/hammer-L.webp', 'images/beat-quest-weapons/hammer-t05.webp', 'images/beat-quest-weapons/hammer-t06.webp', 'images/beat-quest-weapons/hammer-t07.webp', 'images/beat-quest-weapons/hammer-t08.webp', 'images/beat-quest-weapons/hammer-t09.webp', 'images/beat-quest-weapons/hammer-t10.webp']),
  katana: Object.freeze(['images/beat-quest-weapons/katana-N.webp', 'images/beat-quest-weapons/katana-U.webp', 'images/beat-quest-weapons/katana-R.webp', 'images/beat-quest-weapons/katana-L.webp', 'images/beat-quest-weapons/katana-t05.webp', 'images/beat-quest-weapons/katana-t06.webp', 'images/beat-quest-weapons/katana-t07.webp', 'images/beat-quest-weapons/katana-t08.webp', 'images/beat-quest-weapons/katana-t09.webp', 'images/beat-quest-weapons/katana-t10.webp']),
  chakram: Object.freeze(['images/beat-quest-weapons/chakram-N.webp', 'images/beat-quest-weapons/chakram-U.webp', 'images/beat-quest-weapons/chakram-R.webp', 'images/beat-quest-weapons/chakram-L.webp', 'images/beat-quest-weapons/chakram-t05.webp', 'images/beat-quest-weapons/chakram-t06.webp', 'images/beat-quest-weapons/chakram-t07.webp', 'images/beat-quest-weapons/chakram-t08.webp', 'images/beat-quest-weapons/chakram-t09.webp', 'images/beat-quest-weapons/chakram-t10.webp']),
  greatsword: Object.freeze(['images/beat-quest-weapons/greatsword-N.webp', 'images/beat-quest-weapons/greatsword-U.webp', 'images/beat-quest-weapons/greatsword-R.webp', 'images/beat-quest-weapons/greatsword-L.webp', 'images/beat-quest-weapons/greatsword-t05.webp', 'images/beat-quest-weapons/greatsword-t06.webp', 'images/beat-quest-weapons/greatsword-t07.webp', 'images/beat-quest-weapons/greatsword-t08.webp', 'images/beat-quest-weapons/greatsword-t09.webp', 'images/beat-quest-weapons/greatsword-t10.webp']),
  tome: Object.freeze(['images/beat-quest-weapons/tome-N.webp', 'images/beat-quest-weapons/tome-U.webp', 'images/beat-quest-weapons/tome-R.webp', 'images/beat-quest-weapons/tome-L.webp', 'images/beat-quest-weapons/tome-t05.webp', 'images/beat-quest-weapons/tome-t06.webp', 'images/beat-quest-weapons/tome-t07.webp', 'images/beat-quest-weapons/tome-t08.webp', 'images/beat-quest-weapons/tome-t09.webp', 'images/beat-quest-weapons/tome-t10.webp']),
  scythe: Object.freeze(['images/beat-quest-weapons/scythe-N.webp', 'images/beat-quest-weapons/scythe-U.webp', 'images/beat-quest-weapons/scythe-R.webp', 'images/beat-quest-weapons/scythe-L.webp', 'images/beat-quest-weapons/scythe-t05.webp', 'images/beat-quest-weapons/scythe-t06.webp', 'images/beat-quest-weapons/scythe-t07.webp', 'images/beat-quest-weapons/scythe-t08.webp', 'images/beat-quest-weapons/scythe-t09.webp', 'images/beat-quest-weapons/scythe-t10.webp']),
});
const bqgWeaponArt = (w) => { const a = w && BQG_WEAPON_ART[w.form]; return a && a.length ? a[Math.min(beatQuestWeaponTierOf(w), a.length) - 1] : ''; };
// 武器の絵(札の中)。読めなかったら仮の SVG に戻す
const BeatQuestWeaponArt = ({ w }) => {
  const src = bqgWeaponArt(w);
  const [bad, setBad] = React.useState(false);
  React.useEffect(() => { setBad(false); }, [src]);
  if (!src || bad) return <BeatQuestGearIcon look={bqgWeaponLook(w)} />;
  return <img className="wart" src={src} alt="" draggable={false} decoding="async" onError={() => setBad(true)} />;
};
// 持ち物の「武器」タブの並び: レア度の高い順 → 星 → 強化 → 血統の名前
const BQG_W_RANK = Object.freeze({ L: 4, R: 3, U: 2, N: 1 });
const bqgWeaponsSorted = (ws) => ws.slice().sort((a, b) => (BQG_W_RANK[b.rarity] || 0) - (BQG_W_RANK[a.rarity] || 0) || (b.star || 0) - (a.star || 0) || (b.plus || 0) - (a.plus || 0) || String(a.sp).localeCompare(String(b.sp)));
// 武器も持ち物の並べ替えに従う。強さは冒険の基礎攻撃300で比較し、同点は従来のレア順。
const bqgWeaponsInventorySort = (ws, sort) => {
  if (sort === 'new') return ws.slice().reverse();
  const sorted = bqgWeaponsSorted(ws);
  if (sort !== 'power') return sorted;
  const scores = new Map(sorted.map((w) => { const fx = bqgAdventureWeaponFx(w); return [w.uid, (300 + (fx.atkFlat || 0)) * (1 + (fx.atk || 0))]; }));
  return sorted.sort((a, b) => scores.get(b.uid) - scores.get(a.uid));
};
const BQG_INV_PAGE = 48;
const bqgInventoryWeaponHit = (f, w, worn) => !f.fresh
  && (!f.form || f.form === w.form) && (!f.bearer || f.bearer === w.sp) && (!f.rar.length || f.rar.includes(w.rarity))
  && (!f.insc.length || (w.insc || []).some((x) => f.insc.includes(x.id)))
  && (!f.free || !worn.has(w.uid)) && (!f.open || !w.lock);
const bqgInventoryPageOf = (wanted, ws, gs) => {
  const count = ws.length + gs.length, pages = Math.max(1, Math.ceil(count / BQG_INV_PAGE));
  const page = Math.max(0, Math.min(pages - 1, wanted | 0)), from = page * BQG_INV_PAGE, to = from + BQG_INV_PAGE;
  return { count, pages, page, from, to, showW: ws.slice(from, to),
    showG: gs.slice(Math.max(0, from - ws.length), Math.max(0, to - ws.length)) };
};
// 専用武器の札(装備の札と同じ形・右上 +強化・左上 ★)
//   who … 持てる子の顔を左下に出す(持ち物の「武器」タブ・武器は血統の専用)/ dim … 隊にいない子の武器
// 武器の段の名前(最長8字・NAMES.md)を枠の幅に収める。短い名前は今の大きさのまま、長い名前だけ字を詰める(切らない)
const bqgNameFit = (name) => ({ fontSize: `clamp(9px, calc((100cqi - 2px) / ${Math.max(1, String(name || '').length)}), 11px)`, textOverflow: 'clip' });
const BeatQuestWeaponTile = ({ w, on = false, who = false, dim = false, onClick, ...rest }) => (
  <button type="button" {...rest} className={`mhqg-tile wpn r${w.rarity}${dim ? ' dim' : ''}`} aria-pressed={on} aria-label={`${beatQuestWeaponTierName(w)}。 ${bqgWeaponOwnerText(w)}。 ${bqgWeaponTeaser(w)}`} onClick={onClick}>
    <BeatQuestWeaponArt w={w} />
    {who ? <img className="own sp" src={beatQuestFaceSrc(w.sp)} alt="" draggable={false} /> : null}
    {w.plus ? <i className="pl num">+{w.plus}</i> : null}
    {w.star > 1 ? <i className="st num">★{w.star}</i> : null}
    <i className="tr num">{beatQuestWeaponTierOf(w)}段</i>
    {w.lock ? BQG_LOCK : null}
  </button>
);

// 枠だけの小札とは別に、名前が出る画面では記号を添える。読み上げでは日本語のレア度も伝える。
// 一覧・詳細の名前と記号は同じ色を使う。枠の色と戦闘データは変えない。
const bqgRarityInk = (rarity) => rarity === 'L' ? '#ffd777' : BEAT_QUEST_RARITY_BY_ID[rarity]?.color;
const BeatQuestRarityMark = ({ rarity }) => {
  const r = BEAT_QUEST_RARITY_BY_ID[rarity];
  return r ? <span className="mhqg-rarity-mark" role="img" aria-label={`レア度 ${r.name} (${r.id})`} title={r.name} style={{ '--qrar': bqgRarityInk(rarity) }}>{r.id}</span> : null;
};
// 一覧は絵、名前と代表技、レア度と強化だけ。技の全件と補正は武器の詳細で読む。
const BeatQuestInventoryName = ({ children, rarity, plus, shorten = false }) => {
  const title = String(children || '');
  const short = shorten && title.length >= 8 && title.startsWith('真・') ? title.slice(2) : '';
  return <b><span className={short ? 'itemTitle shortable' : 'itemTitle'} style={{ color: bqgRarityInk(rarity) }}><span className="itemTitleFull">{title}</span>{short ? <span className="itemTitleShort" aria-hidden="true">{short}</span> : null}</span>
    <span className="itemNameRank"><BeatQuestRarityMark rarity={rarity} /><strong className="num">+{plus || 0}</strong></span></b>;
};
const BeatQuestWeaponRow = ({ w, tech = null, on = false, dim = false, onClick, ...rest }) => {
  const first = tech || beatQuestWeaponActiveTechs(w)[0], rank = first && first.rank;
  const name = beatQuestWeaponTierName(w), owner = bqgWeaponOwnerText(w);
  return <button type="button" {...rest} className={`mhqg-weapon-row r${w.rarity}${dim ? ' dim' : ''}`} aria-pressed={on} onClick={onClick}>
    <span className="itemArt"><BeatQuestWeaponArt w={w} /></span>
    <span className="itemBody"><BeatQuestInventoryName rarity={w.rarity} plus={w.plus}>{name}</BeatQuestInventoryName><span className="itemMove">{first ? first.name : 'わざなし'}{rank ? <span className="moveRank" aria-label={`技ランク${rank}`}>技ランク{rank}</span> : null}</span>
      <small>{owner}</small></span>
    <span className="itemRight"><BeatQuestRarityMark rarity={w.rarity} /><b className="num">+{w.plus || 0}</b>{w.star > 1 ? <small>★{w.star}</small> : null}</span>
  </button>;
};
const BEAT_QUEST_EQUIPMENT_READOUT_CSS = `
/* レジェンドの詳細を出した瞬間のみ、絵に一筋の光。素材・タイマー・無限再生なし。 */
[data-beat-quest-legend-reveal="tile"]{overflow:hidden}
@media (prefers-reduced-motion:no-preference){
  [data-beat-quest-legend-reveal]::after{content:'';position:absolute;pointer-events:none;z-index:1;top:0;bottom:0;left:0;width:38%;opacity:0;background:linear-gradient(110deg,transparent 12%,rgba(255,219,135,.35) 45%,rgba(255,247,203,.65) 52%,transparent 86%);animation:mhqgLegendReveal .52s ease-out 1 both}
  [data-beat-quest-legend-reveal="stage"]::after{width:38%}
}
@keyframes mhqgLegendReveal{0%{transform:translateX(-110%);opacity:0}28%{opacity:1}100%{transform:translateX(320%);opacity:0}}
.mhqg-rarity-mark{display:inline-flex !important;align-items:center;justify-content:center;vertical-align:baseline;min-width:1.45em;min-height:1.15em;padding:0 3px;line-height:1.15;font-size:11px;font-weight:900;color:var(--qrar) !important;border:1px solid currentColor;border-radius:4px;white-space:nowrap}

.mhqg-readout{display:grid;gap:6px;min-width:0;margin:0;color:#e2e8f0;font-size:12px;line-height:1.35}
.mhqg-readout .row{display:grid;gap:2px;min-width:0}
.mhqg-readout .read-label{font-size:10px;font-weight:800;color:#aab9d8}
.mhqg-readout .row > span{margin:0;min-width:0;overflow-wrap:anywhere}
.mhqg-readout .fixed{position:static;display:flex;flex-wrap:wrap;gap:2px 7px}
.mhqg-readout .fixed span{white-space:nowrap;font-variant-numeric:tabular-nums}
.mhqg-readout .penalty{color:#fca5a5}
.mhqg-now .mhqg-readout{margin-top:4px}
.mhqg-now .mhqg-readout .fixed span{color:#e2e8f0}
.mhqg-equip-user{color:#cbd5e1;font-size:11px;line-height:1.3;overflow-wrap:anywhere}
.mhqg-weapon-tech-list{grid-column:1/-1;border:1px solid #343e66;border-radius:8px;margin:8px 0;padding:7px 9px;min-width:0;color:#e2e8f0;font-size:12px;line-height:1.45}
.mhqg-weapon-tech-list summary{min-height:44px;align-content:center;cursor:pointer;font-weight:800}
.mhqg-weapon-tech-list ul{padding-left:1.4em;margin:4px 0 0;overflow-wrap:anywhere}


`;

const BEAT_QUEST_GEAR_CSS = `
.mhqg{--rc:#e2e8f0;--g:16px;position:relative;display:flex;flex-direction:column;height:100%;min-height:0;color:#eef2ff;background:#0b1024;font-weight:700}
.mhqg .num{font-variant-numeric:tabular-nums}
.mhqg-weapon-rows{margin:0 var(--g);border-top:1px solid #343e66}
.mhqg-weapon-row{display:grid;grid-template-columns:46px minmax(0,1fr) minmax(34px,auto);align-items:center;gap:9px;width:100%;min-height:64px;padding:7px 6px;border:0;border-bottom:1px solid #343e66;background:none;color:inherit;text-align:left}
.mhqg-weapon-row:hover,.mhqg-weapon-row:focus-visible,.mhqg-weapon-row[aria-pressed="true"]{background:#1b2444}
.mhqg-weapon-row:focus-visible{outline:2px solid #fde047;outline-offset:-2px}
.mhqg-weapon-row .itemArt{display:grid;place-items:center;width:44px;height:44px;border:1px solid var(--rc);border-radius:7px;background:#10162c}
.mhqg-weapon-row .itemArt :is(img,svg){width:86%;height:86%;object-fit:contain}
.mhqg-weapon-row .itemBody{min-width:0;display:grid;gap:3px;line-height:1.25;overflow-wrap:anywhere}
.mhqg-weapon-row .itemBody > b{font-size:13px;color:#f1f5f9}
.mhqg-weapon-row .itemBody > small{font-size:10px;color:#a6b5d3}
.mhqg-weapon-row .itemMove{display:flex;align-items:baseline;gap:5px;flex-wrap:wrap;font-size:11px;color:#dbeafe}
.mhqg-weapon-row .itemNew{font-size:10px;color:#f5d7a2;white-space:nowrap}
.mhqg-weapon-row .moveRank{font-size:10px;color:#a6b5d3;white-space:nowrap}
.mhqg-weapon-row .itemRight{display:grid;justify-items:end;gap:3px;line-height:1.2;color:#f5e6b8}
.mhqg-weapon-row .itemRight > b{font-size:14px}
.mhqg-weapon-row .itemRight > small{font-size:10px}
.mhqg-weapon-row :is(.itemNameRank,.itemTitleShort){display:none}
.mhqg-weapon-row.dim .itemArt{opacity:.6}
/* 持ち物だけ2列。装備を替える時は同じ行を1列で表示してタップ位置を広く取る。 */
.mhqg[data-beat-quest-gear="inv"] .mhqg-weapon-rows{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:10px}
.mhqg[data-beat-quest-gear="inv"] .mhqg-weapon-row{grid-template-columns:36px minmax(0,1fr);grid-template-rows:36px auto;align-content:start;gap:5px 6px;padding:6px 4px 8px;min-height:96px;min-width:0}
.mhqg[data-beat-quest-gear="inv"] .mhqg-weapon-row .itemArt{grid-area:1/1;width:36px;height:36px}
.mhqg[data-beat-quest-gear="inv"] .mhqg-weapon-row .itemBody{grid-area:2/1/3/3;align-self:start}
.mhqg[data-beat-quest-gear="inv"] .mhqg-weapon-row .itemRight{grid-area:1/2;display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap}
.mhqg[data-beat-quest-gear="inv"] .mhqg-weapon-row .itemRight > b{font-size:13px}
/* 2列は見出しにレア度と強化を置き、絵と情報の高さを抑える。コンパクト・付け替えは既存のまま。 */
.mhqg[data-beat-quest-gear="inv"]:not([data-gear-density="compact"]) .mhqg-weapon-row{grid-template-columns:32px minmax(0,1fr);grid-template-rows:32px auto;gap:4px;padding:4px 4px 6px;min-height:88px}
.mhqg[data-beat-quest-gear="inv"]:not([data-gear-density="compact"]) .mhqg-weapon-row .itemArt{width:32px;height:32px}
.mhqg[data-beat-quest-gear="inv"]:not([data-gear-density="compact"]) .mhqg-weapon-row .itemBody{gap:2px}
.mhqg[data-beat-quest-gear="inv"]:not([data-gear-density="compact"]) .mhqg-weapon-row .itemBody > b{display:flex;align-items:baseline;justify-content:space-between;gap:4px}
.mhqg[data-beat-quest-gear="inv"]:not([data-gear-density="compact"]) .mhqg-weapon-row .itemTitle{min-width:0;overflow-wrap:anywhere}
.mhqg[data-beat-quest-gear="inv"]:not([data-gear-density="compact"]) .mhqg-weapon-row .itemNameRank{display:inline-flex;align-items:center;gap:4px;flex:none;white-space:nowrap;color:#f5e6b8;font-size:11px}
.mhqg[data-beat-quest-gear="inv"]:not([data-gear-density="compact"]) .mhqg-weapon-row .itemRight > :is(.mhqg-rarity-mark,b){display:none !important}
.mhqg[data-beat-quest-gear="inv"]:not([data-gear-density="compact"]) .mhqg-weapon-row .itemMove{gap:2px 4px}
.mhqg-inv-extra .capacity{flex:1;text-align:center;white-space:nowrap}
@media(max-width:360px){
  .mhqg[data-beat-quest-gear="inv"]:not([data-gear-density="compact"]) .shortable .itemTitleFull{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
  .mhqg[data-beat-quest-gear="inv"]:not([data-gear-density="compact"]) .shortable .itemTitleShort{display:inline}
}
/* コンパクトは幅いっぱいに1行。縮めるのは余白と絵だけでボタンの高さ44pxは残す。 */
.mhqg[data-gear-density="compact"] .mhqg-weapon-rows{grid-template-columns:minmax(0,1fr)}
.mhqg[data-gear-density="compact"] .mhqg-weapon-row{grid-template-columns:28px minmax(0,1fr) auto;grid-template-rows:auto;align-content:center;gap:6px;min-height:44px;padding:3px 4px}
.mhqg[data-gear-density="compact"] .mhqg-weapon-row .itemArt{grid-area:1/1;width:28px;height:28px}
.mhqg[data-gear-density="compact"] .mhqg-weapon-row .itemBody{grid-area:1/2;gap:1px}
.mhqg[data-gear-density="compact"] .mhqg-weapon-row .itemBody > small{display:none}
.mhqg[data-gear-density="compact"] .mhqg-weapon-row .itemRight{grid-area:1/3;flex-wrap:nowrap}
.mhqg[data-gear-density="compact"] .mhqg-weapon-row .itemRight > small{white-space:nowrap}
.mhqg-inv-extra{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:4px var(--g);color:#b7c6e2;font-size:11px;min-width:0}
.mhqg-inv-extra button{white-space:nowrap}
.mhqg-compare{border:1px solid #34415c;border-radius:8px;background:#10192c;padding:8px 12px;margin:8px 0;color:#f1f5f9}
.mhqg-compare h3{margin:0 0 4px;color:#f0cc8d;font-size:13px;line-height:1.4}
.mhqg-compare table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums;font-size:13px}
.mhqg-compare :is(th,td){height:24px;padding:0 4px;border-top:1px solid #2b3851;text-align:right;font-weight:700;white-space:nowrap}
.mhqg-compare thead th{border:0;height:18px;color:#afbdd6;font-size:11px;font-weight:600}
.mhqg-compare tr :first-child{text-align:left}
.mhqg-compare tbody th{font-size:11px;color:#c3cfe5}
.mhqg-compare td:nth-child(3){width:24px;text-align:center;color:#8395ba}
.mhqg-compare td.gain{color:#f0cc8d}.mhqg-compare td.loss{color:#fca5a5}
.mhqg-page{display:flex;align-items:center;justify-content:space-between;gap:4px;padding:8px var(--g);font-size:11px}
.mhqg-f .weapon-selects{display:grid;gap:6px;margin:0 0 10px}
.mhqg-f .weapon-selects label{display:grid;grid-template-columns:minmax(74px,1fr) 2fr;align-items:center;gap:6px;font-size:12px}
.mhqg-f .weapon-selects select{min-width:0;width:100%;height:44px;background:#10162c;color:#eef2ff;border:1px solid #56668c;border-radius:6px;font:inherit;padding:0 8px}



${BEAT_QUEST_EQUIPMENT_READOUT_CSS}.mhqg-hd{padding:8px var(--g) 0;flex:none}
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
.mhqg-slots figure{margin:0;min-width:0;container-type:inline-size}
.mhqg-slots figcaption{font-size:10px;color:#9aa6c8;text-align:center;line-height:14px;height:14px;white-space:nowrap}
.mhqg-slots p{margin:2px 0 0;font-size:11px;text-align:center;height:16px;line-height:16px;white-space:nowrap;overflow:hidden;color:var(--rc)}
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
.mhqg-tile.rL::before{content:'';position:absolute;inset:0;border-radius:10px;background:repeating-conic-gradient(from 0deg at 50% 55%,rgba(251,146,60,.2) 0 12deg,transparent 12deg 30deg)}
.mhqg-tile > :is(svg:not(.lk),img.wart){position:absolute;left:8%;top:8%;width:84%;height:84%;object-fit:contain;pointer-events:none}
.mhqg-tile[aria-pressed="true"]{outline:3px solid #fde047;outline-offset:1px}
.mhqg-tile.dim{opacity:.4}
.mhqg-tile .own{position:absolute;left:2px;bottom:2px;width:20px;height:20px;border-radius:999px;border:1px solid #fff;background:#1b2340;object-fit:cover}
.mhqg-tile .own.sp{width:24px;height:24px;border-radius:8px;border-color:#e8bc62}
.mhqg-tile .lk{position:absolute;left:50%;bottom:2px;width:14px;height:14px;margin-left:-7px}
.mhqg-tile .dot{position:absolute;left:-5px;top:-5px;width:12px;height:12px;border-radius:999px;background:#ef4444;border:2px solid #0b1024}
.mhqg-tile.empty{border:1px solid #343e66;background:#10162c;box-shadow:none}
.mhqg-tile.empty::after{content:'+';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:900;color:#9aa6c8}
.mhqg-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;padding:10px var(--g);align-content:start}
.mhqg-ft{display:flex;gap:8px;padding:8px var(--g) calc(8px + var(--mh-sa-bottom,0px));flex:none;border-top:1px solid #343e66;background:#10162c;margin-top:8px}
.mhqg-ft > *{flex:1;min-width:0}
/* 縦の狭い画面: 下から開く候補を含めて画面全体をスクロールし、候補の下端まで届く。 */
.mhqg[data-beat-quest-gear="loadout"]:has(.mhqg-pick){overflow-y:auto;overscroll-behavior:contain}
.mhqg-pick{flex:none;margin-top:8px;border-top:2px solid #e8bc62;background:#161d38;padding-bottom:var(--mh-sa-bottom,0px)}
.mhqg-pick .tools{display:flex;align-items:center;gap:8px;padding:8px var(--g) 0;white-space:nowrap}
.mhqg-pick .tools b{font-size:16px;font-weight:900;flex:1}
.mhqg-now{margin:6px var(--g) 0;padding:6px 10px;border:1px solid #343e66;border-radius:12px;background:#10162c;min-height:62px}
.mhqg-now b{display:block;font-size:13px;font-weight:900;line-height:18px;color:var(--rc);overflow-wrap:anywhere}
.mhqg-now b small{margin-left:6px;font-size:11px;font-weight:700;color:#9aa6c8}
.mhqg-now > span:not(.mhqg-readout){display:block;font-size:11px;line-height:16px;min-height:16px}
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
.mhqg-d .nm b{display:block;font-size:16px;font-weight:900;line-height:1.3;color:var(--rc);overflow-wrap:anywhere}
.mhqg-d .nm span{display:block;font-size:11px;color:#cbd5e1;overflow-wrap:anywhere;line-height:16px}
.mhqg-d .ops{flex:none;display:flex;flex-direction:column;gap:6px}
.mhqg-d .ops .on{border:2px solid #fde047;color:#fde047}
.mhqg-d .tbl{margin-top:8px;border:1px solid #343e66;border-radius:12px;overflow:hidden;background:#10162c}
.mhqg-d .tbl div{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr) minmax(0,1.2fr);align-items:center;min-height:26px;padding:0 8px;font-size:13px;white-space:nowrap;border-top:1px solid #232b4a}
.mhqg-d .tbl div:first-child{border-top:0;min-height:22px;font-size:10px;color:#9aa6c8;background:#0a0f20}
.mhqg-d .tbl span{text-align:right;min-width:0;white-space:normal;overflow-wrap:anywhere}
.mhqg-d .tbl span:first-child{text-align:left;font-size:11px;color:#9aa6c8}
.mhqg-d .tbl em{font-style:normal;font-size:11px;margin-left:3px}
.mhqg-d .insc{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px}
.mhqg-d .insc i{font-style:normal;font-size:11px;color:#9aa6c8;width:100%;line-height:14px}
.mhqg-d .insc span{font-size:11px;line-height:24px;height:24px;padding:0 8px;border:1px solid var(--rc);border-radius:8px;background:#10162c;white-space:nowrap}
.mhqg-d .insc span.none{border-color:#343e66;color:#9aa6c8;min-width:44px;text-align:center}
.mhqg-d .fx{margin-top:8px;padding:8px 10px;border:1px solid var(--rc);border-radius:12px;background:#10162c;font-size:13px}
.mhqg-d .fx p{display:flex;gap:6px;margin:0;line-height:20px}
.mhqg-d .fx i{font-style:normal;font-size:11px;flex:none;width:54px;color:#b9c6e4;white-space:nowrap}
.mhqg-d .fx span{min-width:0;overflow-wrap:anywhere}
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
.mhqg-tile .tr{position:absolute;right:2px;bottom:2px;font-style:normal;font-size:11px;font-weight:900;line-height:14px;padding:0 3px;border-radius:6px;background:rgba(5,7,15,.85);color:var(--rc)}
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
.mhqg-stage .lean{position:absolute;left:8px;right:8px;top:42px;margin:0;text-align:center;font-size:11px;line-height:1.25;color:#c7d2fe;white-space:normal;overflow-wrap:anywhere;z-index:1}
@media(max-width:360px){.mhqg-stage.wpn > img.wart{top:68px;height:calc(100% - 76px)}}
.mhqg-stage.wpn{border:2px solid var(--rc)}
.mhqg-stage.wpn.rU{box-shadow:inset 0 0 18px rgba(96,165,250,.35)}.mhqg-stage.wpn.rR{box-shadow:inset 0 0 22px rgba(192,132,252,.45)}.mhqg-stage.wpn.rL{box-shadow:inset 0 0 26px rgba(250,204,21,.5)}
.mhqg-stage > .go{position:absolute;left:8px;bottom:8px}
.mhqg-stage .cap{position:absolute;left:0;right:0;top:6px;margin:0;text-align:center;font-size:13px;white-space:nowrap}
.mhqg-stage .cap b{color:var(--rc);font-weight:900;margin-right:6px}.mhqg-stage .cap span{color:#9aa6c8;font-size:11px}
/* 武器詳細のヘッダー: 説明と絵を別の列にし、説明が折り返しても重ねない。 */
.mhqg [data-beat-quest-wforge-stage]{display:grid;grid-template-columns:minmax(56px,76px) minmax(0,1fr);align-items:center;gap:9px;padding:8px;flex:0 0 auto;min-height:0}
.mhqg [data-beat-quest-wforge-stage]::before{content:none}
.mhqg [data-beat-quest-wforge-stage] .weaponVisual{position:relative;display:grid;place-items:center;aspect-ratio:1;overflow:hidden;border:1px solid #343e66;border-radius:8px;background:#10162c}
.mhqg [data-beat-quest-wforge-stage] .weaponVisual img{width:89%;height:89%;object-fit:contain}
.mhqg [data-beat-quest-wforge-stage] .weaponCopy{min-width:0;display:grid;justify-items:start;gap:3px}
.mhqg [data-beat-quest-wforge-stage] .weaponCopy :is(.cap,.sub,.lean,.go,.res){position:static;text-align:left;white-space:normal;overflow-wrap:anywhere}
.mhqg [data-beat-quest-wforge-stage] .weaponCopy .res{font-size:12px;padding:1px 5px;transform:none}
/* 防具の鍛冶でも、小さい画面で成功率・材料・説明まで指で読めるようにする。 */
.mhqg:is([data-beat-quest-gear="wforge"],[data-beat-quest-gear="forge"]) .mhqg-forge{overflow-y:auto}
@media(prefers-reduced-motion:no-preference){.mhqg [data-beat-quest-wforge-stage] .weaponVisual img.pop{animation:mhqgPop .45s ease-out}}
@media(orientation:landscape) and (max-height:500px){.mhqg .mhqg-forge [data-beat-quest-wforge-stage]{grid-template-columns:1fr;align-content:start;min-height:0}.mhqg [data-beat-quest-wforge-stage] .weaponVisual{width:64px}}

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
.mhqg-stage.lit{background:#0a0f20}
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
// 装備は体験版の戦闘部品がなくても動くよう、共通の向きと回転通知を直接参照する。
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
.mhqg[data-beat-quest-gear="loadout"]:has(.mhqg-pick){grid-template-columns:43% minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto auto;overflow:hidden}
.mhqg .mhqg-hero.short[data-beat-quest-gear-hero]{grid-row:2;margin-bottom:4px}
.mhqg:has(.mhqg-pick) .mhqg-stats{grid-area:3/1;padding-inline:var(--g)}
.mhqg:has(.mhqg-pick) .mhqg-slots{grid-area:4/1;padding-inline:var(--g)}
.mhqg .mhqg-pick{grid-area:2/2/5/3;display:block;min-height:0;max-height:none;overflow-y:auto;overscroll-behavior:contain;margin:0}
.mhqg .mhqg-pick .mhqg-grid{min-height:0;max-height:none;overflow-y:auto}
.mhqg .mhqg-awake{grid-area:2/2;overflow-y:auto;padding:4px var(--g) 4px 0}
.mhqg .mhqg-grid,.mhqg .mhqg-grid.g5{grid-template-columns:repeat(auto-fill,minmax(76px,1fr))}
.mhqg[data-beat-quest-gear="inv"]{grid-template-rows:auto auto auto auto minmax(0,1fr) auto}
.mhqg .mhqg-quick{grid-area:2/1/3/3;padding-block:2px}
.mhqg:has(.mhqg-active) .mhqg-quick{grid-column:1;padding-right:4px;gap:4px}
.mhqg .mhqg-active{grid-area:2/2;padding:2px;overflow-x:auto}
.mhqg .mhqg-active button{flex:none}
.mhqg[data-beat-quest-gear="inv"] .mhqg-quick{grid-area:2/1/3/3;padding-inline:var(--g)}
.mhqg[data-beat-quest-gear="inv"] .mhqg-active{grid-area:3/1/4/3;padding-inline:var(--g)}
.mhqg[data-beat-quest-gear="inv"] .mhqg-inv-extra{grid-area:4/1/5/3}
.mhqg[data-beat-quest-gear="inv"] .mhqg-list{grid-area:5/1/6/3}
.mhqg[data-beat-quest-gear="inv"] .mhqg-ft{grid-area:6/1/7/3;justify-content:center}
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
/* 横画面の鍛冶では、素材や向きボタンがタブに重ならないよう見出しを全幅にする。 */
  .mhqg:is([data-beat-quest-gear="wforge"],[data-beat-quest-gear="forge"]){grid-template-rows:auto auto minmax(0,1fr) auto}
  .mhqg:is([data-beat-quest-gear="wforge"],[data-beat-quest-gear="forge"]) .mhqg-hd{grid-area:1/1/2/3}
  .mhqg:is([data-beat-quest-gear="wforge"],[data-beat-quest-gear="forge"]) .mhqg-tabs{grid-area:2/1/3/3;padding:0 var(--g)}
  .mhqg:is([data-beat-quest-gear="wforge"],[data-beat-quest-gear="forge"]) .mhqg-forge{grid-area:3/1/4/3}
  .mhqg:is([data-beat-quest-gear="wforge"],[data-beat-quest-gear="forge"]) .mhqg-ft{grid-area:4/1/5/3}
}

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
// 頭の札の右に横向きボタンを添える(80-screen-rhythm-quest.jsx の beatQuestHeadRight・社長 12/13「全画面」)
const beatQuestGearHeadRight = (x = null) => (typeof beatQuestHeadRight === 'function' ? beatQuestHeadRight(x) : x);
const BeatQuestGearStyle = () => {
  const wide = useBqgWide();
  return <style>{BEAT_QUEST_GEAR_CSS}{wide ? BEAT_QUEST_GEAR_WIDE_CSS : null}</style>;
};

const BQG_LOCK = (
  <svg className="lk" viewBox="0 0 14 14" aria-hidden="true"><rect x="2" y="6" width="10" height="7" rx="1.5" fill="#fde047" stroke="#05070f" /><path d="M4.5 6V4a2.5 2.5 0 0 1 5 0V6" fill="none" stroke="#fde047" strokeWidth="1.6" /></svg>
);
const BQG_SHARD = (
  <svg className="shard" viewBox="0 0 28 28" aria-hidden="true"><polygon points="14,2 24,12 14,26 4,12" fill="#93c5fd" stroke="#05070f" strokeWidth="1.5" /><polygon points="14,2 14,26 4,12" fill="#dbeafe" /></svg>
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
const BQG_BOX = (
  <svg viewBox="-2 -2 68 68" aria-hidden="true"><g stroke="#2b1a10" strokeWidth="2.6" strokeLinejoin="round"><rect x="9" y="24" width="46" height="32" rx="4" fill="#f5f0e5" /><path d="M6 12H58V26H6Z" fill="var(--rc)" /><rect x="27" y="19" width="10" height="14" rx="3" fill="#2b1a10" /></g><path d="M12 16H30" stroke="#fff" strokeOpacity=".55" strokeWidth="2.4" strokeLinecap="round" /></svg>
);
// 数字で比べられる効き目(攻撃・体力・防御)。割合を % の整数で返す
const BQG_NUM_FX = Object.freeze([['atk', '攻撃'], ['hp', '体力'], ['guardUp', '防御'], ['holdUp', '長押し'], ['flickUp', 'フリック'], ['outerUp', '外側レーン'], ['marvUp', 'MARVELOUS'], ['fullUp', 'フルコンボ'], ['greatUp', 'GREAT補助']]);
// 固定ステータスは割合の効果とは別に表示する(最大ライフは戦いの数)。
const BQG_FLAT_FX = Object.freeze([['atkFlat', '攻撃'], ['hpFlat', '最大ライフ'], ['defFlat', '防御'], ['spdFlat', '素早さ']]);
const bqgFlatVal = (v) => Math.round(Number(v) || 0);
const bqgFlatText = (v) => v > 0 ? `+${v}` : v < 0 ? `−${Math.abs(v)}` : '—';
const bqgFlatRows = (now, next = {}) => BQG_FLAT_FX.filter(([k]) => bqgFlatVal(now[k]) || bqgFlatVal(next[k]));
// 受取・装備中・詳細で共通の表示順。戦いの固定値と割合やわざを混ぜない。
const BeatQuestEquipmentReadout = ({ fx = {}, effect = '', cost = '', compact = false, showFixed = true, showRates = true }) => {
  const pairs = BQG_FLAT_FX.filter(([k]) => Number.isFinite(fx[k]) && fx[k] !== 0);
  const rates = [['atk', '攻撃'], ['hp', '最大ライフ'], ['guardUp', '防御']].filter(([k]) => Number.isFinite(fx[k]) && fx[k] !== 0);
  const short = { atkFlat: '攻撃', hpFlat: 'ライフ', defFlat: '防御', spdFlat: '素早さ' };
  const val = (v) => `${v > 0 ? '+' : '−'}${Number(Math.abs(v).toFixed(2))}`;
  return <span className="mhqg-readout" data-beat-quest-equipment-readout>
    {showFixed ? <span className="row"><span className="read-label">固定値</span><span className="fixed">{pairs.length ? pairs.map(([k, label]) => <span key={k}>{compact ? short[k] : label}{val(fx[k])}</span>) : 'なし'}</span></span> : null}
    {showRates && rates.length ? <span className="row"><span className="read-label">割合補正</span><span className="fixed">{rates.map(([key, label]) => <span key={key}>{label}{val(fx[key] * 100)}%</span>)}</span></span> : null}
    <span className="row"><span className="read-label">特殊効果・わざ</span><span>{effect || 'なし'}</span>{cost ? <span className="penalty">{cost}</span> : null}</span>
  </span>;
};
// 戦う場所で恒常補正が異なることを隠さない。週ボスの表は従来の計算を表示。
const bqgAdventureWeaponFx = (w) => typeof beatQuestWeaponAdventureFx === 'function' ? beatQuestWeaponAdventureFx(w) : beatQuestWeaponFx(w);
const bqgAdventureSubFx = (xs) => beatQuestSubFx(xs, { adventure: true });
const BeatQuestWeaponWeeklyNote = ({ w, sub = null }) => (
  <details className="mhqg-weapon-tech-list" data-beat-quest-weapon-weekly>
    <summary>今週のボスでの補正</summary>
    <BeatQuestEquipmentReadout fx={sub ? beatQuestSubFx([sub]) : beatQuestWeaponFx(w)} effect={bqgWeaponEffectText(w, { sub: !!sub })} />
  </details>
);
const bqgWeaponOwnerText = (w) => `${beatQuestMonName(w.sp)}専用`;
const bqgWeaponTeaser = (w) => {
  const names = [...new Set(beatQuestWeaponActiveTechs(w).map((t) => t.name).filter(Boolean))];
  return names.length ? `わざ：${names[0]}${names.length > 1 ? ` ほか${names.length - 1}` : ''}` : '';
};
const bqgWeaponTypeText = (w) => {
  const [type, ...parts] = beatQuestWeaponLeanText(w.form).split('・');
  const effect = parts.filter((part) => part !== '傾きなし').join('・');
  return type ? `武器タイプ：${type}${effect ? `・メイン装備時：${effect}` : ''}` : '';
};
const bqgWeaponEffectText = (w, { sub = false, tech = '' } = {}) => sub ? tech : bqgWeaponTypeText(w);
// 旧章追加品の説明 gain は固定値から作った一文なので、固定値欄にだけ出す。
const bqgGearEffectText = (b, fx = {}) => {
  if (!b) return '';
  const signed = (v) => `${v > 0 ? '+' : '−'}${Number((Math.abs(v) * 100).toFixed(1))}%`;
  const rows = [['hateBias','狙われる重み'],
    ['holdUp','長押しの重み'], ['flickUp','フリックの重み'], ['outerUp','外側レーンの重み'],
    ['marvUp','MARVELOUSの重み'], ['fullUp','フルコンボ補助'], ['tapUp','タップの重み']];
  const numeric = rows.filter(([key]) => Number.isFinite(fx[key]) && fx[key]).map(([key, name]) => `${name} ${signed(fx[key])}`);
  if (fx.greatUp) numeric.push(`GREATをEXCELLENTに${Number((fx.greatUp * 100).toFixed(1))}%近づける`);
  if (b.gain && Object.keys(b.fx || {}).some((key) => ['outer','hold','flick','streak','gamble','healer','gutsUp','drop'].includes(key))) numeric.push(b.gain);
  return numeric.join('・');
};
const bqgGearCostText = (b, fx = {}) => {
  const cost = (b && b.cost || '').trim();
  if (fx.spdFlat < 0 && /^素早さ\s*[−-]\d+$/.test(cost)) return '';
  if (fx.atk < 0 && /^攻撃\s*[−-]\d+(?:\.\d+)?%$/.test(cost)) return '';
  return cost;
};

const BeatQuestFlatForgeRows = ({ now, next = null }) => bqgFlatRows(now, next || {}).map(([k, label]) => {
  const a = bqgFlatVal(now[k]), b = bqgFlatVal(next && next[k]);
  return <div key={k} data-beat-quest-fixed-stat={k}><span>{label}(固定)</span><b className="num">{bqgFlatText(a)}{next && b !== a ? <em className={b > a ? 'up' : 'down'}> ▶ {bqgFlatText(b)}</em> : null}</b></div>;
});
const bqgInscText = (x, it) => Number(beatQuestInscBattlePct(x, it).toFixed(1));
const bqgAdventureItem = (it) => it && typeof beatQuestAdventureVariantOf === 'function' ? beatQuestAdventureVariantOf(it) : null;
const bqgItemDisplay = (it) => bqgAdventureItem(it) || (it && BEAT_QUEST_GEAR_BY_ID[it.base]);
const bqgRealRarity = (it) => (
  (bqgAdventureItem(it) || {}).rarity ||
  (typeof beatQuestArmorRarityOf === 'function' && beatQuestArmorRarityOf(it)) || it.rarity || (BEAT_QUEST_GEAR_BY_ID[it.base] || {}).rarity || 'N'
);
const bqgArmorTier = (it) => typeof beatQuestArmorTierOf === 'function' ? beatQuestArmorTierOf(it) : null;
const bqgPct = (v) => Number(((Number(v) || 0) * 100).toFixed(1));
// 装備の札。どの札も同じ項目(左下 付けている子の顔・右下 比べ・下の真ん中 鍵・左上の外 新着の点)。無い物は空ける
const BeatQuestGearTile = ({ it, on = false, owner = '', isNew = false, dim = false, chk = false, onClick, ...rest }) => {
  const b = bqgItemDisplay(it);
  return (
    <button type="button" {...rest} className={`mhqg-tile r${bqgRealRarity(it)}${dim ? ' dim' : ''}`} aria-pressed={on} aria-label={beatQuestItemName(it) || b.name} onClick={onClick}>
      <BeatQuestGearIcon baseId={b.id} look={b.look} />
      {owner ? <img className="own" src={beatQuestFaceSrc(owner)} alt="" draggable={false} /> : null}
      {it.plus ? <i className="pl num">+{it.plus}</i> : null}
      {it.star > 1 ? <i className="st num">★{it.star}</i> : null}
      {it.lock ? BQG_LOCK : null}
      {isNew ? <i className="dot" /> : null}
      {chk ? <i className="chk">✓</i> : null}
    </button>
  );
};
// 武器以外にも同じ見出し位置。ないわざを見せず、装備の部位・役割だけにする。
const BeatQuestCommonGearRow = ({ it, owner = '', isNew = false, on = false, onClick, ...rest }) => {
  const b = bqgItemDisplay(it), rarity = bqgRealRarity(it);
  const id = beatGearSlotOf({ ...it, from: 'quest' });
  const slot = (BEAT_GEAR_SLOTS.find((g) => g.id === id) || {}).name || '';
  const tier = bqgArmorTier(it), profile = tier && beatQuestArmorProfileFor(it);
  const role = profile && profile.role || b.role;
  return <button type="button" {...rest} className={`mhqg-weapon-row r${rarity}`} aria-pressed={on} onClick={onClick}>
    <span className="itemArt"><BeatQuestGearIcon baseId={b.id} look={b.look} /></span>
    <span className="itemBody"><BeatQuestInventoryName rarity={rarity} plus={it.plus} shorten={it.star === 2}>{beatQuestItemName(it) || b.name}</BeatQuestInventoryName>
      <span className="itemMove">{slot}{tier ? `・${tier}段` : ''}{role ? `・${role}` : ''}{isNew ? <small className="itemNew">新着</small> : null}</span>
      {owner ? <small>{beatQuestMonName(owner)}が装備中</small> : null}
    </span>
    <span className="itemRight"><BeatQuestRarityMark rarity={rarity} /><b className="num">+{it.plus || 0}</b>{it.star > 1 ? <small>★{it.star}</small> : null}{it.lock ? <small>鍵</small> : null}</span>
  </button>;
};
// 5枠で付けている組と数(beatQuestSetsOn と同じ形 [{ id, name, n, max }]・違う土台だけ数える)
const bqgSetsOn5 = (mine5, byUid) => {
  const got = {};
  for (const u of Object.values(mine5 || {})) { const it = byUid.get(u); const b = bqgItemDisplay(it); if (b && b.set && BEAT_QUEST_SET_BY_ID[b.set]) (got[b.set] = got[b.set] || new Set()).add(b.id); }
  return BEAT_QUEST_SETS.filter((x) => got[x.id]).map((x) => ({ id: x.id, name: x.name, n: got[x.id].size, max: x.bases.length }));
};
// その子の強さ(装備こみ)
const bqgStatsOf = (m, fx) => {
  const s = beatQuestStatsWithFx(beatQuestMemberStats(m), fx || {});
  return { lv: s.lv, atk: s.atk, def: s.def, hp: s.hp, speed: s.spd };
};
// 表示専用。実際の戦闘と同じ式を、装着だけ変えた一時データに通す。
const bqgWearPreview = (st, m, it, gc, slot, w) => {
  if (!m || (!(it && slot) && (!w || w.sp !== m.sp))) return null;
  const key = beatQuestMemberKey(m), lv = beatQuestMemberStats(m).lv;
  const base = { gear: st.gear, loadout: st.loadout, weapons: st.weapons, wield: st.wield, sub: st.wsub, ...(gc ? { common: gc } : {}) };
  const stats = eq => bqgStatsOf(m, beatQuestMemberEquipFx(eq, key, m.sp, lv, true).fx);
  const loadout = st.loadout || {};
  const next = w ? { ...base, ...beatQuestWieldApply(st.wield, st.wsub, key, w.uid) }
    : gc ? { ...base, common: { ...gc, loadout: { ...gc.loadout, quest: { ...gc.loadout.quest,
      [key]: { ...gc.loadout.quest?.[key], [slot]: it.uid },
    } } } }
    : { ...base, loadout: { ...loadout, [key]: { ...loadout[key], [slot]: it.uid } } };
  const worn = w ? st.wield?.[key] === w.uid : (gc ? gc.loadout.quest : loadout)?.[key]?.[slot] === it.uid;
  return worn ? null : { now: stats(base), after: stats(next), who: m.name || beatQuestMonName(m.sp) };
};
const BeatQuestGearCompareStats = ({ value }) => value ? (
  <section className="mhqg-compare" data-beat-quest-wear-preview>
    <h3>付け替えたときの能力 <small>{value.who}・物語・修行</small></h3>
    <table><thead><tr><th scope="col">能力</th><th scope="col">いま</th><th scope="col" aria-label="変化"></th><th scope="col">装着後</th></tr></thead>
      <tbody>{[['atk','攻撃'],['hp','ライフ'],['def','防御']].map(([k,label]) => <tr key={k}><th scope="row">{label}</th>
        <td>{value.now[k].toLocaleString()}</td><td aria-hidden="true">›</td>
        <td className={value.after[k] > value.now[k] ? 'gain' : value.after[k] < value.now[k] ? 'loss' : ''}>{value.after[k].toLocaleString()}</td>
      </tr>)}</tbody>
    </table>
  </section>
) : null;
// 図鑑に並べる土台(第1章の40個)。まだ中身の無い土台は名前と部位だけ先に持つ(中身が入ったら BEAT_QUEST_GEAR_BASES の名前が勝つ)
const BQG_CODEX_EXTRA = Object.freeze({
  weapon: { drum_stick: '太鼓のばち', string_bow: '弦の弓', village_mallet: '村の木槌', stone_axe: '石の斧', iron_sword: '鉄の剣', hunter_dagger: '狩人の短剣', fork_spear: '音叉の槍', bell_rod: '鈴の棍' },
  charm: { bell_charm: '鈴のお守り', stone_pendant: '石の胸飾り', moon_charm: '月のお守り', wood_shield: '木の盾', acorn_charm: 'どんぐり', feather_charm: '羽根のお守り', leather_vest: '皮の胸当て' },
  deco: { ribbon: 'リボン', earring: '耳飾り', crown_shard: '王冠のかけら', flower_crown: '花の冠', traveler_scarf: 'スカーフ', wood_bangle: '木の腕輪', star_brooch: '星のブローチ' },
  inst: { conductor_baton: 'タクト', reverse_glass: '逆さの砂時計', metronome: 'メトロノーム', score_mark: '譜面の栞', grass_flute: '草笛', small_drum: '小さな太鼓', castanet: 'カスタネット' },
});
const BQG_CODEX = Object.freeze(Object.keys(BEAT_QUEST_GEAR_LOOKS).map((id) => {
  const b = BEAT_QUEST_GEAR_BY_ID[id]; if (b) return { id, slot: b.slot, name: b.name, rarity: b.rarity };
  const slot = Object.keys(BQG_CODEX_EXTRA).find((k) => BQG_CODEX_EXTRA[k][id]); return slot ? { id, slot, name: BQG_CODEX_EXTRA[slot][id], rarity: 'N' } : null;
}).filter(Boolean));
// 持ち物の絞り込み(その場だけ・保存しない)。rar … 選んだレア度の id / free … 付けていない物 / fresh … 新着 / open … 鍵なし
const BQG_FILTER_NONE = Object.freeze({ rar: [], insc: [], free: false, fresh: false, open: false, form: '', bearer: '' });
const bqgFilterCount = (f) => (f.rar.length ? 1 : 0) + (f.insc.length ? 1 : 0) + (f.free ? 1 : 0) + (f.fresh ? 1 : 0) + (f.open ? 1 : 0) + (f.form ? 1 : 0) + (f.bearer ? 1 : 0);
const bqgFilterHit = (f, it, worn, seen) => (!f.rar.length || f.rar.includes(bqgRealRarity(it))) && (!f.insc.length || (it.insc || []).some((x) => f.insc.includes(x.id))) && (!f.free || !worn.has(it.uid)) && (!f.fresh || !seen.has(it.uid)) && (!f.open || !it.lock);
const BQG_FILTER_FLAGS = Object.freeze([['free', '付けていない物'], ['fresh', '新着'], ['open', '鍵なし']]);
// 絞り込みの窓。count(f) … その条件で残る数
const BeatQuestGearFilter = ({ value, count, onApply, onClose, weaponChoices = null }) => {
  const [f, setF] = React.useState(value);
  const tog = (id) => setF({ ...f, rar: f.rar.includes(id) ? f.rar.filter((x) => x !== id) : [...f.rar, id] });
  return (
    <ModalSheet title="絞り込み" onClose={onClose} dataProps={{ 'data-beat-quest-gear-filter': '' }}
      footer={<div className="mhqg-d foot2"><ModalSheetButton data-beat-quest-gear-filter-clear onClick={() => setF(BQG_FILTER_NONE)}>全部外す</ModalSheetButton><ModalSheetButton kind="go" data-beat-quest-gear-filter-go onClick={() => { onApply(f); onClose(); }}>{count(f)}個を見る</ModalSheetButton></div>}>
      <BeatQuestGearStyle />
      <div className="mhqg mhqg-f" style={{ height: 'auto', background: 'none' }}>
        {weaponChoices ? <><h4>武器を探す</h4><div className="weapon-selects">
          <label>武器の種類<select aria-label="武器の種類" data-beat-quest-gear-weapon-form value={f.form} onChange={(e) => setF({ ...f, form: e.target.value })}>
            <option value="">全て</option>{weaponChoices.forms.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select></label>
          <label>誰専用か<select aria-label="誰専用か" data-beat-quest-gear-weapon-bearer value={f.bearer} onChange={(e) => setF({ ...f, bearer: e.target.value })}>
            <option value="">全て</option>{weaponChoices.bearers.map((x) => <option key={x} value={x}>{beatQuestMonName(x)}</option>)}
          </select></label>
        </div></> : null}
        <h4>レア度</h4>
        <div className="cs">{BEAT_QUEST_RARITIES.map((r) => <ChipButton key={r.id} data-beat-quest-gear-filter-rar={r.id} className={`rc r${r.id}`} aria-pressed={f.rar.includes(r.id)} onClick={() => tog(r.id)}><BeatQuestRarityMark rarity={r.id} /></ChipButton>)}</div>
        <h4>刻印</h4>
        <div className="cs">{BEAT_QUEST_INSCS.filter((x) => x.live).map((x) => <ChipButton key={x.id} data-beat-quest-gear-filter-insc={x.id} aria-pressed={f.insc.includes(x.id)} onClick={() => setF({ ...f, insc: f.insc.includes(x.id) ? f.insc.filter((y) => y !== x.id) : [...f.insc, x.id] })}>{x.name}</ChipButton>)}</div>
        <h4>そのほか</h4>
        <div className="cs" style={{ marginBottom: 0 }}>{BQG_FILTER_FLAGS.map(([k, label]) => <ChipButton key={k} data-beat-quest-gear-filter-flag={k} aria-pressed={!!f[k]} onClick={() => setF({ ...f, [k]: !f[k] })}>{label}</ChipButton>)}</div>
      </div>
    </ModalSheet>
  );
};
// 図鑑(第1章の40個。まだ拾っていない物は影と「？？？」。押すと下に名前と入手先)
const BeatQuestGearCodex = ({ st, onBack }) => {
  const [tab, setTab] = React.useState('all');
  const [sel, setSel] = React.useState('');
  const got = beatQuestCodexGot(st.codex, st.gear);
  const live = typeof beatQuestTrainGearFocus === 'function' && !!beatQuestTrainGearFocus('c2_breakwater');
  const variants = typeof BEAT_QUEST_FOCUSED_GEAR !== 'undefined'
    ? Object.values(BEAT_QUEST_FOCUSED_GEAR).filter((v) => v && v.id && (live || got.has(v.id))) : [];
  const fullSlots = variants.length > 0;
  const slots = fullSlots ? BEAT_GEAR_SLOTS : BEAT_QUEST_GEAR_SLOTS;
  const sharedSlot = (base, oldSlot) => beatGearSlotOf({ base, from: 'quest' }) || (oldSlot === 'deco' ? 'arm' : oldSlot);
  const entries = [...(fullSlots ? BQG_CODEX.map((c) => ({ ...c, slot: sharedSlot(c.id, c.slot) })) : BQG_CODEX),
    ...variants.map((v) => ({ ...v, slot: sharedSlot(v.base, v.slot), variant: true }))];
  const actualTab = slots.some((g) => g.id === tab) ? tab : 'all';
  const inTab = (id) => entries.filter((c) => id === 'all' || c.slot === id);
  const list = inTab(actualTab), total = entries.length, have = entries.filter((c) => got.has(c.id)).length;
  const cur = entries.find((c) => c.id === sel) || null, curGot = cur && got.has(cur.id), curBase = cur ? (cur.variant ? cur : BEAT_QUEST_GEAR_BY_ID[cur.id]) : null;
  const slotName = (id) => (slots.find((x) => x.id === id) || {}).name || '';
  const realSlot = curBase ? BEAT_GEAR_SLOTS.find((x) => x.id === sharedSlot(curBase.base || curBase.id, curBase.slot)) : null;
  const focusId = cur && cur.variant && typeof BEAT_QUEST_FOCUSED_GEAR_LOCATIONS !== 'undefined'
    ? Object.keys(BEAT_QUEST_FOCUSED_GEAR_LOCATIONS).find((id) => BEAT_QUEST_FOCUSED_GEAR_LOCATIONS[id].ids.includes(cur.id)) : '';
  const spot = focusId && typeof beatQuestTrainSpot === 'function' ? beatQuestTrainSpot(focusId) : null;
  const how = spot ? spot.name : !curBase ? 'まだ入手できない' : curBase.chapter ? `第${curBase.chapter}章以降の物語・修行` : '第1章から';
  return (
    <div data-mh-screen data-beat-quest-gear="codex" className="mhqg"><BeatQuestGearStyle />
      <div className="mhqg-hd"><ScreenHead title="図鑑" onBack={onBack} backLabel="持ち物へ" compact right={beatQuestGearHeadRight(<span className="num" style={{ fontSize: 13, whiteSpace: 'nowrap' }}><b style={{ fontSize: 20, fontWeight: 900 }}>{have}</b>/{total}</span>)} /></div>
      <div className="mhqg-bar"><i style={{ width: `${Math.round((have / total) * 100)}%` }} /></div>
      <div className="mhqg-tabs two" data-beat-quest-gear-codex-tabs>
        {[{ id: 'all', name: '全部' }, ...slots].map((g) => <button key={g.id} type="button" aria-pressed={actualTab === g.id} onClick={() => setTab(g.id)}>{g.name}<small className="num">{inTab(g.id).filter((c) => got.has(c.id)).length}/{inTab(g.id).length}</small></button>)}
      </div>
      <div className="mhqg-list">
        <div className="mhqg-grid g5">
          {list.map((c) => {
            const ok = got.has(c.id), n = (st.codex.got[c.id] || 0);
            return (
              <div key={c.id} className="mhqg-cx">
                <button type="button" data-beat-quest-gear-codex-item={c.id} className={`mhqg-tile ${ok ? `r${c.rarity}` : 'unk'}`} aria-pressed={sel === c.id} aria-label={ok ? c.name : 'まだ拾っていない装備'} onClick={() => setSel(c.id)}>
                  <BeatQuestGearIcon baseId={c.id} look={c.look} />{ok && n > 1 ? <i className="got num">×{n}</i> : null}
                </button>
                <p>{ok ? c.name : '？？？'}</p>
              </div>
            );
          })}
        </div>
      </div>
      <div className={`mhqg-hint${cur && curGot ? ` r${cur.rarity}` : ''}`} data-beat-quest-gear-codex-hint>
        {cur ? <>
          <span className={`mhqg-tile ${curGot ? `r${cur.rarity}` : 'unk'}`} style={{ display: 'block' }}><BeatQuestGearIcon baseId={cur.id} look={cur.look} /></span>
          <div><b>{curGot ? cur.name : '？？？'} {curGot ? <BeatQuestRarityMark rarity={cur.rarity} /> : null}</b><span>{realSlot ? realSlot.name : slotName(cur.slot)}・{curGot && curBase ? curBase.gain : how}</span>{cur.variant && curGot && spot ? <span>入手先：{how}</span> : null}</div>
        </> : <div><b>装備の図鑑</b><span>{have}種類を拾った</span></div>}
      </div>
    </div>
  );
};
const BQG_SORT_ITEMS = Object.freeze([{ id: 'new', label: '新しい順' }, { id: 'rarity', label: 'レア度' }, { id: 'power', label: '強さ' }]);
const bqgSorted = (items, sort) => {
  // 「強さ」と「レア度」は別。強化・刻印を含む物語／修行の性能を品ごとに一度だけ測る。
  const list = items.map((it, i) => ({ it, i, rank: sort !== 'new' ? (BEAT_QUEST_RARITY_RANK[bqgRealRarity(it)] || 0) : 0,
    power: sort === 'power' ? beatQuestItemPowerScore(it, true) : 0 }));
  if (sort === 'rarity') list.sort((x, y) => y.rank - x.rank || y.i - x.i);
  else if (sort === 'power') list.sort((x, y) => y.power - x.power || y.rank - x.rank || y.i - x.i);
  else list.sort((x, y) => y.i - x.i);
  return list.map((x) => x.it);
};

// 装備の詳細(今の物との比べ・鍵・付ける/外す・捨てる)
const BeatQuestGearDetail = ({ st, it, m, gc = null, gcByUid = null, onClose, onForge = null }) => {
  const [sure, setSure] = React.useState(false);
  const b = bqgItemDisplay(it), rarity = bqgRealRarity(it), armorTier = bqgArmorTier(it);
  const slotId = gc ? beatGearSlotOf({ ...it, from: 'quest' }) : b.slot;
  const slot = (gc ? BEAT_GEAR_SLOTS : BEAT_QUEST_GEAR_SLOTS).find((x) => x.id === slotId);
  const key = beatQuestMemberKey(m), name = m.name || beatQuestMonName(m.sp);
  const loadout = (gc ? gc.loadout.quest : st.loadout) || {}, mine = loadout[key] || {};
  const curIt = gc ? gcByUid.get(mine[slotId]) : st.gear.items.find((x) => x.uid === mine[slotId]);
  const cur = curIt && curIt.uid !== it.uid ? (bqgAdventureItem(curIt) || (gc ? beatGearBaseOf(curIt) : BEAT_QUEST_GEAR_BY_ID[curIt.base])) : null;
  const worn = mine[slotId] === it.uid;
  const ownerKey = Object.keys(loadout).find((k) => Object.values(loadout[k]).includes(it.uid));
  const owner = ownerKey ? st.party.members.find((x) => beatQuestMemberKey(x) === ownerKey) : null;
  const fxB = beatQuestItemFx(it, true), fxC = worn ? fxB : cur ? (gc ? beatGearBattleFx(curIt, true) : beatQuestItemFx(curIt, true)) : {};
  const rows = BQG_NUM_FX.filter(([k]) => fxB[k] || fxC[k]);
  const fixedRows = bqgFlatRows(fxB, fxC);
  const hateRows = fxB.hateBias || fxC.hateBias ? [bqgPct(fxC.hateBias), bqgPct(fxB.hateBias)] : null;
  const pct = (v) => (v ? `${v > 0 ? '+' : '−'}${Math.abs(v)}%` : '—');
  // セット: この子がいま付けている数と、これを付けた時の数(同じ枠の物と入れ替える)
  const setDef = b.set ? BEAT_QUEST_SET_BY_ID[b.set] : null;
  const setCount = (mEq) => {
    if (!setDef) return 0;
    const list = gc ? bqgSetsOn5(mEq, gcByUid) : beatQuestSetsOn({ ...loadout, [key]: mEq }, st.gear, key);
    const x = list.find((y) => y.id === setDef.id);
    return x ? x.n : 0;
  };
  const setNow = setCount(mine), setAfter = setCount({ ...mine, [slotId]: it.uid });
  return (
    <ModalSheet title="装備の詳細" onClose={onClose} dataProps={{ 'data-beat-quest-gear-detail': b.id }}
      footer={<div className={`mhqg-d foot2`}>
        <ModalSheetButton back onClick={onClose}>閉じる</ModalSheetButton>
        <ModalSheetButton kind="go" data-beat-quest-gear-equip onClick={() => { void (gc ? beatQuestEquip5(key, slotId, worn ? null : it.uid) : beatQuestEquip(key, slotId, worn ? null : it.uid)); onClose(); }}>{worn ? '外す' : `${name}に付ける`}</ModalSheetButton>
      </div>}>
      <BeatQuestGearStyle />
      <div className={`mhqg mhqg-d r${rarity}`} style={{ height: 'auto', background: 'none' }}>
        <div className="top">
          <BeatQuestGearTile it={{ ...it, lock: false }} data-beat-quest-legend-reveal={rarity === 'L' ? 'tile' : undefined} />
          <div className="nm"><b style={{ color: bqgRarityInk(rarity) }}>{beatQuestItemName(it)}</b><span><BeatQuestRarityMark rarity={rarity} /> {slot ? slot.name : ''}{armorTier ? `・${armorTier}段` : ''}{it.star > 1 ? `・★${it.star}` : ''}{it.plus ? `・+${it.plus}` : ''}{it.lb ? '・限界突破' : ''}</span><span>{owner ? `${owner.name || beatQuestMonName(owner.sp)}が装備中` : '誰も付けていない'}</span>
            {setDef ? <span className="set" data-beat-quest-gear-set-row={setDef.id}><b>{setDef.name} <em className="num">{setNow}/{setDef.bases.length}{setAfter !== setNow ? ` → ${setAfter}` : ''}</em></b><small>2つ {setDef.twoShort}</small><small>3つ {setDef.threeShort}</small></span> : null}</div>
          <div className="ops">
            {onForge ? <ChipButton data-beat-quest-gear-forge-open onClick={() => { onClose(); onForge(it.uid); }}>鍛冶場</ChipButton> : null}
            <ChipButton data-beat-quest-gear-lock className={it.lock ? 'on' : ''} aria-pressed={!!it.lock} onClick={() => void beatQuestSetGearLock(it.uid, !it.lock)}>鍵</ChipButton>
            {!owner && !it.lock ? <ChipButton data-beat-quest-gear-discard onClick={() => { if (!sure) { setSure(true); return; } void beatQuestDiscardGear(it.uid); onClose(); }}>{sure ? '本当に分解' : '分解'}</ChipButton> : null}
          </div>
        </div>
        {fixedRows.length ? (
          <div className="tbl" data-beat-quest-fixed-stats>
            <div><span>固定値</span><span>今の物</span><span>この装備</span></div>
            {fixedRows.map(([k, label]) => <div key={k}><span>{label}</span><span className="num">{bqgFlatText(bqgFlatVal(fxC[k]))}</span><span className="num">{bqgFlatText(bqgFlatVal(fxB[k]))}</span></div>)}
          </div>
        ) : null}
        {rows.length ? (
          <div className="tbl">
            <div><span>割合・補助</span><span>今の物</span><span>この装備</span></div>
            {rows.map(([k, label]) => { const a = bqgPct(fxC[k]), z = bqgPct(fxB[k]), d = Number((z - a).toFixed(1)); return <div key={k}><span>{label}</span><span className="num">{pct(a)}</span><span className="num">{pct(z)}{d ? <em className={d > 0 ? 'up' : 'down'}>{d > 0 ? '▲' : '▼'}{Math.abs(d)}</em> : null}</span></div>; })}
          </div>
        ) : null}
        {hateRows ? <div className="tbl" data-beat-quest-hate-effect>
          <div><span>狙われやすさ</span><span>今の物</span><span>この装備</span></div>
          <div><span>単体技の狙い</span><span className="num">{pct(hateRows[0])}</span><span className="num">{pct(hateRows[1])}</span></div>
        </div> : null}
        <div className="insc" data-beat-quest-gear-insc>
          <i>刻印</i>
          {Array.from({ length: BEAT_QUEST_INSC_SLOTS + (it.lb ? 1 : 0) }, (_, i) => { const x = (it.insc || [])[i], d = x && BEAT_QUEST_INSC_BY_ID[x.id]; return d ? <span key={i} className="num">{d.name} +{bqgInscText(x, it)}%</span> : <span key={i} className="none">—</span>; })}
        </div>
        <div className="fx"><BeatQuestEquipmentReadout fx={fxB} effect={bqgGearEffectText(b, fxB)} cost={bqgGearCostText(b, fxB)} showFixed={!fixedRows.length} showRates={false} /></div>
        {cur ? <div className="fx cur"><p><i>今の物</i><span>{beatQuestItemName(curIt) || cur.name}</span></p><BeatQuestEquipmentReadout fx={fxC} effect={bqgGearEffectText(cur, fxC)} cost={bqgGearCostText(cur, fxC)} showFixed={false} showRates={false} /></div> : null}
      </div>
    </ModalSheet>
  );
};

// 鍛冶場(強化 +1〜+10)。数字は BEAT_QUEST_FORGE の表から読む。+5 までは押しっぱなしで続けて鍛える
const BeatQuestGearForge = ({ st, it, m = null, gc = null, onBack }) => {
  const b = bqgItemDisplay(it), rarity = bqgRealRarity(it), armorTier = bqgArmorTier(it);
  const plus = it.plus || 0, top = typeof beatQuestGearPlusMaxOf === 'function' ? beatQuestGearPlusMaxOf(it) : BEAT_QUEST_FORGE.plusMax;
  const max = plus >= top, can = beatQuestCanEnhance(it);
  const quote = typeof beatQuestGearForgeQuote === 'function' ? beatQuestGearForgeQuote(it) : null;
  const cost = max ? 0 : quote ? quote.cost : BEAT_QUEST_FORGE.cost[plus], rate = max ? 0 : quote ? quote.rate : BEAT_QUEST_FORGE.rate[plus], lack = st.mats.shard < cost;
  const now = beatQuestItemFx(it, true), next = beatQuestItemFx({ ...it, plus: plus + 1 }, true);
  const rows = BQG_NUM_FX.filter(([k]) => now[k] > 0);
  const flash = st.forge && st.forge.uid === it.uid ? st.forge : null;
  const [shown, setShown] = React.useState(0); // 見せ終えた結果の通し番号(画面を開いた時の古い結果は出さない)
  React.useEffect(() => { setShown((st.forge && st.forge.n) || 0); }, []);
  const hold = React.useRef(0);
  const stop = () => { if (hold.current) { clearInterval(hold.current); hold.current = 0; } };
  React.useEffect(() => stop, []);
  const ok = can && !max && !lack;
  const live = React.useRef({}); live.current = { ok, plus };
  const press = () => { // 1回鍛える。+5 までは押している間つづける(賭けになる +6 からは1回ずつ)
    if (!ok) return; void beatQuestEnhanceGear(it.uid);
    if (plus < 4) { stop(); hold.current = setInterval(() => { const c = live.current; if (!c.ok || c.plus >= 5) { stop(); return; } void beatQuestEnhanceGear(it.uid); }, 420); }
  };
  const result = flash && flash.n > shown ? flash.result : '';
  const [mode, setMode] = React.useState('plus'); // plus 強化 / star 進化 / limit 限界突破
  const star = it.star || 1, starMax = star >= BEAT_QUEST_FORGE.starMax, ecost = beatQuestEvolveCost(it);
  const retainPlus = beatQuestGearKeepPlusOnEvolve(it);
  const evPlus = retainPlus ? plus : 0;
  const evNow = retainPlus ? now : beatQuestItemFx({ ...it, plus: 0 }, true);
  const evNext = beatQuestItemFx({ ...it, plus: evPlus, star: star + 1 }, true);
  const evOk = can && !starMax && plus >= top && ecost && st.mats.stone >= ecost.stone && st.mats.shard >= ecost.shard;
  const fodder = beatQuestLimitFodder(st.gear, beatQuestWornLoadout(st), it.uid);
  const stamp = { ok: '成功', fail: '失敗', evolve: '進化', limit: '突破', inherit: '継承', reroll: '作り直し' }[result] || '';
  // 継承(この装備が受ける側)・作り直し
  const insc = it.insc || [], slotsN = beatQuestInscSlots(it), free = insc.length < slotsN;
  const donors = beatQuestInheritDonors(st.gear, beatQuestWornLoadout(st), it.uid);
  const [donorUid, setDonorUid] = React.useState(''), [giveId, setGiveId] = React.useState(''), [reId, setReId] = React.useState(''), [reSure, setReSure] = React.useState(false);
  const donor = donors.find((x) => x.uid === donorUid) || null;
  const give = donor && donor.insc.find((x) => x.id === giveId) ? giveId : '';
  const giveOk = (x) => free && !insc.some((y) => y.id === x.id);
  const inhCost = donor ? beatQuestRerollCost(donor) : 0, inhOk = !!give && giveOk({ id: give }) && st.mats.shard >= inhCost;
  const reCost = beatQuestRerollCost(it), rePick = insc.some((x) => x.id === reId) ? reId : '', reOk = !!rePick && st.mats.shard >= reCost;
  const inscChip = (x, o = {}) => { const d = BEAT_QUEST_INSC_BY_ID[x.id]; return <span key={x.id} className={`num${o.hot ? ' hot' : ''}`}>{d ? d.name : ''} +{bqgInscText(x, it)}%</span>; };
  const mat = (icon, name, have, need) => <div>{icon}<span>{name}<small className="num"><b className={have < need ? 'down' : ''}>{have.toLocaleString()}</b> / {need}</small></span></div>;
  return (
    <div data-mh-screen data-beat-quest-gear="forge" className={`mhqg r${rarity}`}><BeatQuestGearStyle />
      <div className="mhqg-hd"><ScreenHead title="鍛冶場" onBack={onBack} backLabel="持ち物へ" compact right={beatQuestGearHeadRight(<span className="mhqg-mat" data-beat-quest-gear-shard>{mode === 'star' ? <>{BQG_STONE}<b className="num">{st.mats.stone.toLocaleString()}</b></> : null}{BQG_SHARD}<b className="num">{st.mats.shard.toLocaleString()}</b></span>)} /></div>
      <div className="mhqg-tabs" data-beat-quest-gear-forge-tabs>
        {[['plus', '強化'], ['star', '進化'], ['limit', '限界突破'], ['inherit', '継承'], ['reroll', '作り直し']].map(([id, name]) => <button key={id} type="button" data-beat-quest-gear-forge-tab={id} aria-pressed={mode === id} onClick={() => { stop(); setMode(id); }}>{name}</button>)}
      </div>
      <div className="mhqg-forge">
        {<div className={`mhqg-stage${star > 1 ? ' lit' : ''}`} data-beat-quest-gear-stage>
          <p className="cap"><b style={{ color: bqgRarityInk(rarity) }}>{beatQuestItemName(it)}</b><span><BeatQuestRarityMark rarity={rarity} />{armorTier ? `・${armorTier}段` : ''}{star > 1 ? `・★${star}` : ''}</span></p>
          <BeatQuestGearIcon baseId={b.id} look={b.look} className={result && result !== 'fail' ? 'pop' : ''} key={flash ? flash.n : 0} />
          {stamp ? <i className={`res ${result === 'fail' ? 'fail' : 'ok'}`} data-beat-quest-gear-result={result}>{stamp}</i> : null}
        </div>}
        {mode === 'plus' ? <>
          <BeatQuestGearCompareStats value={bqgWearPreview(st, m, it, gc, gc ? beatGearSlotOf({ ...it, from: 'quest' }) : b.slot)} />
          <div className="mhqg-step"><small>強化</small><span className="num">+{plus}</span>{!can ? null : max ? <span className="to">これ以上は鍛えられない</span> : <><span>▶</span><span className="to num">+{plus + 1}</span></>}</div>
          <div className="mhqg-rows">
            <BeatQuestFlatForgeRows now={now} next={max ? null : next} />
            {bqgFlatRows(now, next).some(k => k) ? <div><span>基礎値に対する伸び</span><b className="num">+{bqgPct(beatQuestForgeFixedRate(rarity))}% / 1回</b></div> : null}
            {armorTier ? <div><span>強化の上限</span><b className="num">+{top}</b></div> : null}
            {rows.length ? rows.map(([k, label]) => <div key={k}><span>{label}</span><b className="num">+{bqgPct(now[k])}%{max ? null : <em className="up"> ▶ +{bqgPct(next[k])}%</em>}</b></div>)
              : bqgFlatRows(now, next).length ? null : <div><span>伸びる数字</span><b>なし</b></div>}
          </div>
          {Number(now.spdFlat) > 0 ? <p className="mhqg-note">素早さは装備を合計して上限がある</p> : null}
          {!can ? <p className="mhqg-warn">この装備は、鍛えて伸びる数字を持っていない</p> : max ? null : (
            <div className="mhqg-rate"><span>成功率</span><b className="num">{`${Math.round(rate * 100)}%`}</b><p>{rate >= 1 ? '失敗しない' : <>失敗しても失うのは<br />かけら {cost} だけ</>}</p></div>
          )}
          {can && !max ? <div className="mhqg-mats">{mat(BQG_SHARD, 'かけら', st.mats.shard, cost)}</div> : null}
          {can && !max && lack ? <p className="mhqg-warn">かけらが {cost - st.mats.shard} 足りない(装備を分解するともらえる)</p> : null}
        </> : mode === 'star' ? <>
          <div className="mhqg-step"><small>進化</small><span className="num">★{star}</span>{!can ? null : starMax ? <span className="to">これ以上は進化しない</span> : <><span>▶</span><span className="to num">★{star + 1}</span></>}</div>
          <div className="mhqg-rows">
            {can && !starMax ? <>
              <BeatQuestFlatForgeRows now={now} next={evNext} />
              {rows.map(([k, label]) => <div key={k}><span>{label}{retainPlus ? '' : '(+0 の時)'}</span><b className="num">+{bqgPct(evNow[k])}%<em className="up"> ▶ +{bqgPct(evNext[k])}%</em></b></div>)}
              <div><span>強化</span><b className="num">+{plus}<em>{retainPlus ? ' そのまま' : ' ▶ +0(鍛え直せる)'}</em></b></div>
            </> : <div><span>伸びる数字</span><b>{can ? `★${star} が上限` : 'なし'}</b></div>}
          </div>
          {can && !starMax && ecost ? <div className="mhqg-mats">{mat(BQG_STONE, '進化の石', st.mats.stone, ecost.stone)}{mat(BQG_SHARD, 'かけら', st.mats.shard, ecost.shard)}</div> : null}
          {!can ? <p className="mhqg-warn">この装備は、進化で伸びる数字を持っていない</p> : starMax ? null : plus < top ? <p className="mhqg-warn">+{top} まで鍛えると進化できる(いま +{plus})</p> : !evOk ? <p className="mhqg-warn">素材が足りない{typeof beatQuestAdventureVariantsOn === 'function' && beatQuestAdventureVariantsOn() ? '(進化の石は第2章の修行で選べる)' : ''}</p> : null}
        </> : mode === 'limit' ? <>
          <div className="mhqg-step"><small>限界突破</small>{it.lb ? <span className="to">済み</span> : <><span>まだ</span><span>▶</span><span className="to">済み</span></>}</div>
          <div className="mhqg-rows"><div><span>刻印の枠</span><b className="num">{it.lb ? '+1' : <>+0<em className="up"> ▶ +1</em></>}</b></div></div>
          {it.lb ? null : fodder ? (
            <div className="mhqg-pair" data-beat-quest-gear-fodder><BeatQuestGearTile it={{ ...fodder, lock: false }} /><div><small>重ねる装備(同じ物・1回だけ)</small><b>{beatQuestItemName(fodder)}{fodder.plus ? ` +${fodder.plus}` : ''}</b><span className="cost">重ねた装備は消える</span></div></div>
          ) : <p className="mhqg-warn">同じ装備がもう1つ要る(付けていない・鍵なしの物)</p>}
        </> : mode === 'inherit' ? <>
          <div className="mhqg-recv" data-beat-quest-gear-inherit-to><small>受ける装備の刻印(空き枠 {slotsN - insc.length})</small>
            <p className="mhqg-chips">{insc.map((x) => inscChip(x, { hot: result === 'inherit' && flash.made === x.id }))}{give && giveOk({ id: give }) ? inscChip(donor.insc.find((x) => x.id === give), { hot: true }) : null}{Array.from({ length: Math.max(0, slotsN - insc.length - (give && giveOk({ id: give }) ? 1 : 0)) }, (_, i) => <span key={`e${i}`} className="none">—</span>)}</p></div>
          {!free ? <p className="mhqg-warn">刻印の空き枠が無い(限界突破で1つ増える)</p> : donor ? (
            <div className="mhqg-pair" data-beat-quest-gear-inherit-from><BeatQuestGearTile it={donor} onClick={() => { setDonorUid(''); setGiveId(''); }} /><div><small>渡す装備 ・ 移す刻印を選ぶ</small><b>{beatQuestItemName(donor)}</b>
              <p className="mhqg-chips">{donor.insc.map((x) => { const d = BEAT_QUEST_INSC_BY_ID[x.id]; return <button key={x.id} type="button" data-beat-quest-gear-inherit-insc={x.id} aria-pressed={give === x.id} disabled={!giveOk(x)} onClick={() => setGiveId(x.id)} className="num">{d ? d.name : ''} +{bqgInscText(x, donor)}%</button>; })}</p></div></div>
          ) : <p className="mhqg-note">渡す装備を選ぶ(刻印を持つ・付けていない・鍵なしの物)</p>}
          {free && donor ? <p className="mhqg-warn">渡す装備「{beatQuestItemName(donor)}」は消える</p> : null}
          {free && donor ? <div className="mhqg-mats">{mat(BQG_SHARD, 'かけら', st.mats.shard, inhCost)}</div> : null}
          {free ? <div className="mhqg-list inner fit">{donors.length ? <div className="mhqg-grid">{donors.map((x) => <BeatQuestGearTile key={x.uid} data-beat-quest-gear-uid={x.uid} it={x} on={donorUid === x.uid} onClick={() => { setDonorUid(x.uid); setGiveId(''); }} />)}</div> : <p className="mhqg-none">渡せる装備が無い</p>}</div> : null}
        </> : <>
          <div className="mhqg-step"><small>作り直し</small><span className="to">{rePick ? `${BEAT_QUEST_INSC_BY_ID[rePick].name} を別の刻印へ` : '刻印を1つ選ぶ'}</span></div>
          {insc.length ? (
            <div className="mhqg-rows pick" data-beat-quest-gear-reroll-rows>
              {insc.map((x) => { const d = BEAT_QUEST_INSC_BY_ID[x.id]; return <button key={x.id} type="button" data-beat-quest-gear-reroll-insc={x.id} aria-pressed={rePick === x.id} className={result === 'reroll' && flash.made === x.id ? 'hot' : ''} onClick={() => { setReId(x.id); setReSure(false); }}><span>{d ? d.name : ''}</span><b className="num">+{bqgInscText(x, it)}%</b></button>; })}
            </div>
          ) : <p className="mhqg-warn">この装備は刻印を持っていない</p>}
          {insc.length ? <div className="mhqg-mats">{mat(BQG_SHARD, 'かけら', st.mats.shard, reCost)}</div> : null}
          {rePick ? <p className="mhqg-warn">選んだ刻印は消え、別の種類が付く(前には戻せない)</p> : null}
        </>}
      </div>
      <div className="mhqg-ft">
        {mode === 'plus' ? <PlateButton data-beat-quest-gear-enhance disabled={!ok} onPointerDown={press} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (ok) void beatQuestEnhanceGear(it.uid); } }}>鍛える</PlateButton>
          : mode === 'star' ? <PlateButton data-beat-quest-gear-evolve disabled={!evOk} onClick={() => void beatQuestEvolveGear(it.uid)}>進化する</PlateButton>
            : mode === 'limit' ? <PlateButton data-beat-quest-gear-limit disabled={!!it.lb || !fodder} onClick={() => void beatQuestLimitGear(it.uid)}>限界突破する</PlateButton>
              : mode === 'inherit' ? <PlateButton data-beat-quest-gear-inherit disabled={!inhOk} onClick={() => { void beatQuestInheritGear(donor.uid, give, it.uid); setDonorUid(''); setGiveId(''); }}>継承する</PlateButton>
                : <PlateButton data-beat-quest-gear-reroll disabled={!reOk} onClick={() => { if (!reSure) { setReSure(true); return; } void beatQuestRerollGear(it.uid, rePick); setReId(''); setReSure(false); }}>{reSure ? '本当に作り直す' : '作り直す'}</PlateButton>}
      </div>
    </div>
  );
};

// 武器の鍛冶場(強化・進化。r1215-010 ④)。強化の上限は段で決まる(1段 +10・3段 +14・10段 +28)。+5 までは押しっぱなしで続けて鍛える
//   onWield … この武器の子が隊にいれば、その子の武器の枠へ(持ち物の「武器」タブから開いた時)
const BeatQuestWeaponForge = ({ st, w, m = null, gc = null, onBack, backLabel = '持ち物へ', onWield = null }) => {
  const tier = beatQuestWeaponTierOf(w), top = beatQuestWeaponPlusMax(tier);
  const plus = w.plus || 0, max = plus >= top, star = w.star || 1, starMax = star >= beatQuestWeaponStarMax;
  const cost = max ? 0 : beatQuestWeaponForgeCost(plus), rate = max ? 0 : beatQuestWeaponForgeRate(plus), lack = st.mats.shard < cost;
  const atk = (x) => bqgPct(bqgAdventureWeaponFx(x).atk);
  const usableTechs = beatQuestWeaponActiveTechs(w);
  const [mode, setMode] = React.useState('plus'); // plus 強化 / star 進化
  const flash = st.forge && st.forge.uid === w.uid ? st.forge : null;
  const [shown, setShown] = React.useState(0);
  React.useEffect(() => { setShown((st.forge && st.forge.n) || 0); }, []);
  const hold = React.useRef(0);
  const stop = () => { if (hold.current) { clearInterval(hold.current); hold.current = 0; } };
  React.useEffect(() => stop, []);
  const ok = !max && !lack && !!st.wok;
  const live = React.useRef({}); live.current = { ok, plus };
  const press = () => {
    if (!ok) return; void beatQuestEnhanceWeapon(w.uid);
    if (plus < 4) { stop(); hold.current = setInterval(() => { const c = live.current; if (!c.ok || c.plus >= 5) { stop(); return; } void beatQuestEnhanceWeapon(w.uid); }, 420); }
  };
  // 結果の札は、そのタブで起きた結果だけ(タブを替えたら消す・窓口 12/16)
  const result0 = flash && flash.n > shown ? flash.result : '';
  const result = (mode === 'star') === (result0 === 'evolve') ? result0 : '';
  const stamp = { ok: '成功', fail: '失敗', evolve: '進化' }[result] || '';
  const ecost = beatQuestWeaponEvolveCost(w);
  const evOk = !!st.wok && !starMax && max && !!ecost && st.mats.stone >= ecost.stone && st.mats.shard >= ecost.shard;
  const mat = (icon, name, have, need) => <div>{icon}<span>{name}<small className="num"><b className={have < need ? 'down' : ''}>{have.toLocaleString()}</b> / {need}</small></span></div>;
  return (
    <div data-mh-screen data-beat-quest-gear="wforge" className={`mhqg wpn r${w.rarity}`}><BeatQuestGearStyle />
      <div className="mhqg-hd"><ScreenHead title="武器の詳細" onBack={() => { stop(); onBack(); }} backLabel={backLabel} compact right={beatQuestGearHeadRight(<span className="mhqg-mat" data-beat-quest-gear-shard>{mode === 'star' ? <>{BQG_STONE}<b className="num">{st.mats.stone.toLocaleString()}</b></> : null}{BQG_SHARD}<b className="num">{st.mats.shard.toLocaleString()}</b></span>)} /></div>
      <div className="mhqg-tabs" data-beat-quest-wforge-tabs>
        {[['plus', '強化'], ['star', '進化']].map(([id, name]) => <button key={id} type="button" data-beat-quest-wforge-tab={id} aria-pressed={mode === id} onClick={() => { stop(); setShown((st.forge && st.forge.n) || 0); setMode(id); }}>{name}</button>)}
      </div>
      <div className="mhqg-forge">
        <div className={`mhqg-stage wpn r${w.rarity}${star > 1 ? ' lit' : ''}`} data-beat-quest-wforge-stage>
          <div className="weaponVisual" data-beat-quest-legend-reveal={w.rarity === 'L' ? 'stage' : undefined}>
            <img className={result && result !== 'fail' ? 'pop' : undefined} key={flash ? flash.n : 0} src={bqgWeaponArt(w)} alt="" draggable={false} decoding="async" />
          </div>
          <div className="weaponCopy">
            <p className="cap"><b style={{ color: bqgRarityInk(w.rarity) }}>{beatQuestWeaponTierName(w)}</b><span><BeatQuestRarityMark rarity={w.rarity} />{star > 1 ? `・★${star}` : ''}</span></p>
            <p className="sub">{bqgWeaponOwnerText(w)}・{beatQuestWeaponSubName(w)}</p>
            <p className="lean" data-beat-quest-wforge-lean>{bqgWeaponTypeText(w)}</p>
            {onWield ? <ChipButton className="go" data-beat-quest-wforge-wield onClick={() => { stop(); onWield(); }}>持たせる</ChipButton> : null}
            {stamp ? <i className={`res ${result === 'fail' ? 'fail' : 'ok'}`} data-beat-quest-gear-result={result}>{stamp}</i> : null}
          </div>
        </div>
        {mode === 'plus' ? <>
          <BeatQuestGearCompareStats value={bqgWearPreview(st, m, null, gc, null, w)} />
          <div className="mhqg-step"><small>強化</small><span className="num">+{plus}</span>{max ? <span className="to">この段の上限</span> : <><span>▶</span><span className="to num">+{plus + 1}</span></>}</div>
          <div className="mhqg-rows">
            <BeatQuestFlatForgeRows now={bqgAdventureWeaponFx(w)} next={max ? null : bqgAdventureWeaponFx({ ...w, plus: plus + 1 })} />
            <div><span>基礎値に対する伸び</span><b className="num">+{bqgPct(beatQuestForgeFixedRate(w.rarity))}% / 1回</b></div>
            <div><span>攻撃(割合)</span><b className="num">+{atk(w)}%{max || atk(w) === atk({ ...w, plus: plus + 1 }) ? null : <em className="up"> ▶ +{atk({ ...w, plus: plus + 1 })}%</em>}</b></div>
            <div><span>強化の上限({tier}段)</span><b className="num">+{top}</b></div>
          </div>
          {max ? null : <div className="mhqg-rate"><span>成功率</span><b className="num">{`${Math.round(rate * 100)}%`}</b><p>{rate >= 1 ? '失敗しない' : <>失敗しても失うのは<br />かけら {cost} だけ</>}</p></div>}
          <p className="mhqg-note">物語・修行での品単体の値。装備合計には上限がある</p>
          {max ? <p className="mhqg-note">上の段の武器ほど、上限が高い</p> : <div className="mhqg-mats">{mat(BQG_SHARD, 'かけら', st.mats.shard, cost)}</div>}
          {!max && lack ? <p className="mhqg-warn">かけらが {cost - st.mats.shard} 足りない(装備を分解するともらえる)</p> : null}
        </> : <>
          <div className="mhqg-step"><small>進化</small><span className="num">★{star}</span>{starMax ? <span className="to">これ以上は進化しない</span> : <><span>▶</span><span className="to num">★{star + 1}</span></>}</div>
          <div className="mhqg-rows">
            {starMax ? <div><span>伸びる数字</span><b>★{star} が上限</b></div> : <>
              <BeatQuestFlatForgeRows now={bqgAdventureWeaponFx(w)} next={bqgAdventureWeaponFx({ ...w, star: star + 1 })} />
              <div><span>攻撃(割合)</span><b className="num">+{atk(w)}%{atk(w) === atk({ ...w, star: star + 1 }) ? null : <em className="up"> ▶ +{atk({ ...w, star: star + 1 })}%</em>}</b></div>
              <div><span>強化</span><b className="num">+{plus}<em> そのまま</em></b></div>
            </>}
          </div>
          {!starMax && ecost ? <div className="mhqg-mats">{mat(BQG_STONE, '進化の石', st.mats.stone, ecost.stone)}{mat(BQG_SHARD, 'かけら', st.mats.shard, ecost.shard)}</div> : null}
          {starMax ? null : !max ? <p className="mhqg-warn">+{top} まで鍛えると進化できる(いま +{plus})</p> : !evOk ? <p className="mhqg-warn">素材が足りない{typeof beatQuestAdventureVariantsOn === 'function' && beatQuestAdventureVariantsOn() ? '(進化の石は第2章の修行で選べる)' : ''}</p> : null}
        </>}
        <BeatQuestWeaponWeeklyNote w={w} />
        {usableTechs.length ? <details className="mhqg-weapon-tech-list" data-beat-quest-wforge-techs>
          <summary>使えるわざ ({usableTechs.length})</summary>
          <ul>{usableTechs.map((tech) => <li key={tech.id}>{tech.name}{tech.rank ? <small>　技ランク {tech.rank}</small> : null}</li>)}</ul>
        </details> : null}
      </div>
      <div className="mhqg-ft">
        {mode === 'plus' ? <PlateButton data-beat-quest-wforge-enhance disabled={!ok} onPointerDown={press} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (ok) void beatQuestEnhanceWeapon(w.uid); } }}>鍛える</PlateButton>
          : <PlateButton data-beat-quest-wforge-evolve disabled={!evOk} onClick={() => void beatQuestEvolveWeapon(w.uid)}>進化する</PlateButton>}
      </div>
    </div>
  );
};

// 合成(同じレア度3つ → 1つ上のレア度の物が1つ。部位は選べる)
const BeatQuestGearFuse = ({ st, onBack }) => {
  const need = BEAT_QUEST_FORGE.fuseNeed;
  const [rar, setRar] = React.useState('N');
  const slots = beatQuestFuseSlots(rar);
  const [slot, setSlot] = React.useState(slots[0] || '');
  const [picks, setPicks] = React.useState([]);
  const [shown, setShown] = React.useState(0);
  React.useEffect(() => { setShown((st.forge && st.forge.n) || 0); }, []);
  const worn = new Set(Object.values(beatQuestWornLoadout(st)).flatMap((v) => Object.values(v)));
  const pool = st.gear.items.filter((it) => it.rarity === rar && !it.lock && !worn.has(it.uid) && !bqgArmorTier(it) && !beatQuestGearHasVariantUid(it));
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
    <div data-mh-screen data-beat-quest-gear="fuse" className="mhqg"><BeatQuestGearStyle />
      <div className="mhqg-hd"><ScreenHead title="合成" onBack={onBack} backLabel="持ち物へ" compact right={beatQuestGearHeadRight()} /></div>
      <div className="mhqg-forge">
        <div className={`mhqg-stage r${made ? made.rarity : up}`} data-beat-quest-gear-stage>
          <p className="cap"><b>{made ? beatQuestItemName(made) : '合成の箱'}</b><span><BeatQuestRarityMark rarity={upR ? upR.id : null} /> {made ? 'できた' : slotName(slot)}</span></p>
          {made ? <BeatQuestGearIcon baseId={made.base} className="pop" key={st.forge.n} /> : BQG_BOX}
        </div>
        <div className="mhqg-boxes" data-beat-quest-gear-fuse-boxes>
          {Array.from({ length: need }, (_, i) => (chosen[i] ? <BeatQuestGearTile key={i} it={{ ...chosen[i], lock: false }} onClick={() => toggle(chosen[i])} /> : <span key={i} className="mhqg-tile empty" />))}
          <span className="arrow">▶</span>
          <span className={`mhqg-tile r${up}`} style={{ display: 'block' }}>{BQG_BOX}</span>
        </div>
        <div className="mhqg-line"><small>入れるレア度</small><SegSwitch data-beat-quest-gear-fuse-rar items={Object.keys(BEAT_QUEST_FORGE.fuseUp).map((id) => ({ id, label: id }))} value={rar} onChange={pickRar} /></div>
        <div className="mhqg-line"><small>できる物の部位</small><SegSwitch data-beat-quest-gear-fuse-slot items={slots.map((id) => ({ id, label: slotName(id) }))} value={slot} onChange={setSlot} /></div>
        <div className="mhqg-list inner">
          {pool.length ? <div className="mhqg-grid">{pool.map((it) => <BeatQuestGearTile key={it.uid} data-beat-quest-gear-uid={it.uid} it={it} dim={!picks.includes(it.uid) && picks.length >= need} chk={picks.includes(it.uid)} onClick={() => toggle(it)} />)}</div>
            : <p className="mhqg-none">入れられる装備が無い(付けている物・鍵のある物は入れられない)</p>}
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
  return <BeatQuestBody m={m} size={300} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />;
};
const BeatQuestAwakeScreen = ({ st, m, who, onBack }) => {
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
  // 今週あと何個受け取れるか(魂は今週のボスを倒すたび・石は無限回廊で演奏した階20。週の数は mh_beat_quest_weekly_v1)
  const wk = beatQuestNormalizeWeekly(st.weekly, beatQuestWeekKey());
  const left = (k) => Math.max(0, BEAT_QUEST_AWAKE_WEEKLY[k] - wk[k]);
  const mat = (icon, name, have, need, k, from) => <div>{icon}<span>{name}<small className="num"><b className={have < need ? 'down' : ''}>{have.toLocaleString()}</b> / {need}</small><small className="wk" data-beat-quest-awake-week={k}>{left(k) > 0 ? `今週あと${left(k)}(${from})` : '今週の分は受け取り済み'}</small></span></div>;
  return (
    <div data-mh-screen data-beat-quest-gear="awake" className="mhqg"><BeatQuestGearStyle />
      <div className="mhqg-hd"><ScreenHead title="覚醒" onBack={onBack} backLabel="装備へ" compact right={beatQuestGearHeadRight()} /></div>
      {who}
      <div className={`mhqg-hero a${c.aw}`} data-beat-quest-awake-hero={c.aw}>
        <img className="bg" src="images/story-bg/forest_night.jpg" alt="" draggable={false} />
        <div className={`mon${done ? ' pop' : ''}`} key={done ? st.awake.n : 0}><BeatQuestMonArt m={m} /></div>
        <BeatQuestAwakePips aw={c.aw} />
        <p className="type">{el.label || ''}<b className="num">Lv.{c.lv}</b></p>
        {done ? <i className="res" data-beat-quest-awake-result>覚醒</i> : null}
      </div>
      <div className="mhqg-awake">
        <div className="mhqg-step" data-beat-quest-awake-step><small>全部の能力</small><span className="num">+{pct(c.aw)}%</span>{c.cost ? <><span>▶</span><span className="to num">+{pct(c.aw + 1)}%</span></> : <span className="to">これ以上は覚醒しない</span>}</div>
        <div className="mhqg-rows">
          <div><span>今の Lv</span><b className="num">{c.cost ? `${c.lv}(覚醒は Lv${c.need} から)` : c.lv}</b></div>
          <div><span>攻撃</span><b className="num">{now.atk.toLocaleString()}{next ? <em className="up"> ▶ {next.atk.toLocaleString()}</em> : null}</b></div>
          <div><span>体力</span><b className="num">{now.hp.toLocaleString()}{next ? <em className="up"> ▶ {next.hp.toLocaleString()}</em> : null}</b></div>
        </div>
        {c.cost ? <div className="mhqg-mats" data-beat-quest-awake-mats>{mat(BQG_SOUL, '覚醒の魂', st.mats.soul, c.cost.soul, 'soul', 'ボス')}{mat(BQG_KEEPER, '番人の石', st.mats.keeper, c.cost.keeper, 'keeper', '回廊')}</div> : null}
        <p className={c.why === 'lv' || c.why === 'mats' ? 'mhqg-warn' : 'mhqg-note'} data-beat-quest-awake-why={c.why}>{c.why === 'max' ? '覚醒の段はここまで' : c.why === 'lv' ? `Lv.${c.need} になると覚醒できる` : c.why === 'mats' ? '素材が足りない(魂は今週のボス・石は無限回廊の20階)' : sure ? '素材は戻らない。もう一度押すと覚醒する' : '素材を使って全部の能力を上げる'}</p>
      </div>
      <div className="mhqg-ft"><PlateButton data-beat-quest-awake-go disabled={!c.ok} onClick={go}>{sure && c.ok ? '本当に覚醒する' : '覚醒する'}</PlateButton></div>
    </div>
  );
};

// 装備の画面(付け替え ⇄ 持ち物)
const BeatQuestGearScreen = ({ st, onBack }) => {
  const [slot, setSlot] = React.useState(0); // 見ている子(0〜2)
  const [view, setView] = React.useState('loadout'); // loadout | inv
  const [pick, setPick] = React.useState(''); // 選んでいる枠の id(空 = 選んでいない)
  const [tab, setTab] = React.useState('all');
  const [detail, setDetail] = React.useState(''); // 詳細を開いている物の uid
  const [filter, setFilter] = React.useState(BQG_FILTER_NONE); // 持ち物の絞り込み(その場だけ)
  const [filterOpen, setFilterOpen] = React.useState(false);
  const [compact, setCompact] = React.useState(false);
  const [inventoryPage, setInventoryPage] = React.useState(0);
  const inventoryList = React.useRef(null);

  const [forge, setForge] = React.useState(''); // 鍛冶場で見ている物の uid
  const [wforge, setWforge] = React.useState(null); // 武器の鍛冶場: { uid, from: 'inv' | 'loadout' }
  const [salv, setSalv] = React.useState(null); // まとめて分解で選んだ uid の Set(null = 選ぶ形でない)
  const [salvSure, setSalvSure] = React.useState(false);
  React.useEffect(() => { setInventoryPage(0); if (inventoryList.current) inventoryList.current.scrollTop = 0; }, [tab, filter, st.ui.sort, compact, !!salv]);
  const [diff, setDiff] = React.useState(null); // 付け替えた直後の数字の差
  const wide = useBqgWide();
  const party = st.party, m = party.members[slot] || party.members[0], key = beatQuestMemberKey(m);
  // まとめた形(共通の装備キー)のときは共通の5枠(武器・腕・胸・お守り・楽器)で見せて付ける。戦いと同じ数え方(beatQuestMemberEquipFx)
  const gc = typeof BEAT_GEAR_COMMON !== 'undefined' ? BEAT_GEAR_COMMON.get() : null;
  const slotDefs = gc ? BEAT_GEAR_SLOTS : BEAT_QUEST_GEAR_SLOTS;
  const loQ = gc ? beatGearQuestLoadoutOf(gc) : (st.loadout || {});
  const mine = loQ[key] || {};
  const mineAll = gc ? ((gc.loadout.quest || {})[key] || {}) : mine; // ダンジョン生まれの物も入る(戦いの顔で効く)
  const gcByUid = gc ? new Map(gc.gear.items.map((it) => [it.uid, it])) : null;
  const byUid = new Map(st.gear.items.map((it) => [it.uid, it]));
  const slotOf = (it) => (gc ? beatGearSlotOf({ ...it, from: 'quest' }) : BEAT_QUEST_GEAR_BY_ID[it.base].slot);
  const lvM = beatQuestMemberStats(m).lv;
  const eq = beatQuestMemberEquipFx({ gear: st.gear, loadout: st.loadout, weapons: st.weapons, wield: st.wield, sub: st.wsub, ...(gc ? { common: gc } : {}) }, key, m.sp, lvM, true);
  // サブの枠はレベルで開く(r1215-013)。付けている物は全部見せ(subsAll)、開いていない枠の物は「Lv.○で開く」で効かない(保存は消さない)
  const subOpen = beatQuestSubSlots(lvM);
  const subsAll = beatQuestSubOf(st.wsub, st.weapons, key, m.sp).filter((x) => !eq.wpn || x.w.uid !== eq.wpn.uid);
  const fx = eq.fx, stats = bqgStatsOf(m, fx);
  const seen = new Set(st.ui.seen);
  const ownerSp = (uid) => { const k = Object.keys(loQ).find((x) => Object.values(loQ[x]).includes(uid)); const mm = k ? party.members.find((x) => beatQuestMemberKey(x) === k) : null; return mm ? mm.sp : ''; };
  const curGearOf = (slotId) => byUid.get(mine[slotId]) || (gcByUid && gcByUid.get(mineAll[slotId])) || null;
  const before = React.useRef(null);
  React.useEffect(() => { // 付け替えた後に数字の差を出す(次に子・枠を替えるまで)
    if (!before.current || before.current.key !== key) return;
    const p = before.current.stats; before.current = null;
    setDiff({ atk: stats.atk - p.atk, def: stats.def - p.def, hp: stats.hp - p.hp, speed: stats.speed - p.speed });
  }, [st.loadout, st.wield, st.wsub]);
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
  const pickSlot = (id) => { setDiff(null); setPick(pick === id ? '' : id); };
  const who = (
    <div className="mhqg-who" data-beat-quest-gear-who>
      {party.members.map((x, i) => (
        <button key={i} type="button" aria-pressed={i === slot} onClick={() => { setSlot(i); setDiff(null); }}>
          <BeatQuestFace m={x} /><span>{x.name || beatQuestMonName(x.sp)}<small className="num">Lv.{beatQuestLevelOf(x.exp, x.aw).lv}</small></span>
        </button>
      ))}
    </div>
  );
  const detailIt = detail ? byUid.get(detail) : null;
  const detailNode = detailIt ? <BeatQuestGearDetail st={st} it={detailIt} m={m} gc={gc} gcByUid={gcByUid} onClose={() => setDetail('')} onForge={view === 'inv' ? (uid) => { setForge(uid); setView('forge'); } : null} /> : null;
  const wfW = wforge ? ((st.weapons && st.weapons.items) || []).find((x) => x.uid === wforge.uid) : null;
  if (view === 'wforge' && wfW) {
    const at = party.members.findIndex((x) => x.sp === wfW.sp);
    const back = () => setView(wforge.from);
    return <BeatQuestWeaponForge st={st} w={wfW} m={m.sp === wfW.sp ? m : party.members[at]} gc={gc} backLabel={wforge.from === 'inv' ? '持ち物へ' : '装備へ'} onBack={back}
      onWield={wforge.from === 'inv' && at >= 0 ? () => { void beatQuestUiPatch({ seen: st.gear.items.map((it) => it.uid) }); setSlot(at); setDiff(null); setPick('weapon'); setView('loadout'); } : null} />;
  }
  if (view === 'forge' && byUid.get(forge)) return <BeatQuestGearForge st={st} it={byUid.get(forge)} m={m} gc={gc} onBack={() => setView('inv')} />;
  if (view === 'fuse') return <BeatQuestGearFuse st={st} onBack={() => setView('inv')} />;
  if (view === 'codex') return <BeatQuestGearCodex st={st} onBack={() => setView('inv')} />;
  if (view === 'awake') return <BeatQuestAwakeScreen key={key} st={st} m={m} who={who} onBack={() => setView('loadout')} />;
  if (view === 'inv') {
    const newIn = (id) => st.gear.items.filter((it) => !seen.has(it.uid) && (id === 'all' || slotOf(it) === id)).length;
    // 専用武器は別の袋。『全部』と『武器』には表示し、共通装備の一括分解には入れない。
    const allW = gc ? ((st.weapons && st.weapons.items) || []) : [];
    const cntIn = (id) => st.gear.items.filter((it) => id === 'all' || slotOf(it) === id).length + (!salv && (id === 'weapon' || id === 'all') ? allW.length : 0);
    const worn = new Set(Object.values(loQ).flatMap((v) => Object.values(v)));
    const wornWeapons = new Set([...Object.values(st.wield || {}), ...Object.values(st.wsub || {}).flat().filter(Boolean).map((x) => x.u)]);
    const weaponsIn = (f) => !salv && (tab === 'all' || tab === 'weapon') ? allW.filter((w) => bqgInventoryWeaponHit(f, w, wornWeapons)) : [];
    const visibleW = bqgWeaponsInventorySort(weaponsIn(filter), st.ui.sort);
    const weaponChoices = (tab === 'all' || tab === 'weapon') && allW.length ? {
      forms: BEAT_QUEST_WEAPON_FORMS.filter((f) => allW.some((w) => w.form === f.id)),
      bearers: [...new Set(allW.map((w) => w.sp))].sort((a, b) => beatQuestMonName(a).localeCompare(beatQuestMonName(b), 'ja')),
    } : null;
    const inTab = (it) => tab === 'all' || slotOf(it) === tab;
    const filterCommon = (f, it) => (salv || !(f.form || f.bearer) || (tab !== 'all' && tab !== 'weapon')) && inTab(it) && bqgFilterHit(f, it, worn, seen);
    const hitCount = (f) => st.gear.items.filter((it) => filterCommon(f, it)).length + weaponsIn(f).length;
    const list = bqgSorted(st.gear.items.filter((it) => filterCommon(filter, it)), st.ui.sort);
    const { count, pages, page, from, to, showW, showG: pageGear } = bqgInventoryPageOf(inventoryPage, visibleW, list);
    const showG = salv ? list : pageGear;
    const turnPage = (n) => { setInventoryPage(n); if (inventoryList.current) inventoryList.current.scrollTop = 0; };
    const fCount = bqgFilterCount(filter);
    const canSalv = (it) => !it.lock && !worn.has(it.uid);
    const salvList = salv ? st.gear.items.filter((it) => salv.has(it.uid) && canSalv(it)) : [];
    const salvGain = salvList.reduce((a, it) => a + beatQuestSalvageGain(it), 0), salvRare = salvList.some((it) => it.rarity === 'R' || it.rarity === 'L');
    const salvPick = (ids) => { setSalvSure(false); setSalv(new Set(st.gear.items.filter((it) => canSalv(it) && !it.plus && ids.includes(it.rarity)).map((it) => it.uid))); }; // 鍛えた物は、まとめて選ぶ時は入れない(手で選べば分解できる)
    const salvToggle = (it) => { if (!canSalv(it)) return; const n = new Set(salv); if (n.has(it.uid)) n.delete(it.uid); else n.add(it.uid); setSalvSure(false); setSalv(n); };
    const salvGo = () => { if (salvRare && !salvSure) { setSalvSure(true); return; } void beatQuestSalvageGear(salvList.map((it) => it.uid)); setSalv(null); setSalvSure(false); };
    const leave = () => { void beatQuestUiPatch({ seen: st.gear.items.map((it) => it.uid) }); setView('loadout'); };
    return (
      <div data-mh-screen data-beat-quest-gear="inv" data-gear-density={compact && !salv ? 'compact' : 'standard'} className="mhqg"><BeatQuestGearStyle />
        <div className="mhqg-hd"><ScreenHead title={salv ? 'まとめて分解' : '持ち物'} onBack={salv ? () => { setSalv(null); setSalvSure(false); } : leave} backLabel={salv ? '持ち物へ' : '装備へ'} compact right={beatQuestGearHeadRight(salv ? null : <ChipButton data-beat-quest-gear-codex-open onClick={() => setView('codex')}>図鑑</ChipButton>)} /></div>
        <div className="mhqg-tabs" data-beat-quest-gear-tabs>
          {[{ id: 'all', name: '全部' }, ...slotDefs].map((g) => { const n = newIn(g.id); return <button key={g.id} type="button" aria-pressed={tab === g.id} onClick={() => { setTab(g.id); if (g.id !== 'all' && g.id !== 'weapon') setFilter((f) => ({ ...f, form: '', bearer: '' })); }}>{g.name}<small className="num">{cntIn(g.id)}</small>{n ? <i className="num">{n}</i> : null}</button>; })}
        </div>
        {salv ? (
          <div className="mhqg-quick" data-beat-quest-gear-salv-quick>
            <ChipButton data-beat-quest-gear-salv-n onClick={() => salvPick(['N'])}>ふつう全部</ChipButton>
            <ChipButton data-beat-quest-gear-salv-u onClick={() => salvPick(['N', 'U'])}>レア以下</ChipButton>
            <span className="note">鍵と装備中は残る</span>
          </div>
        ) : (<>
        <div className="mhqg-quick">
          <SegSwitch data-beat-quest-gear-sort items={BQG_SORT_ITEMS} value={st.ui.sort} onChange={(id) => void beatQuestUiPatch({ sort: id })} />
          <div className="tools"><ChipButton data-beat-quest-gear-filter-open className={fCount ? 'on' : ''} onClick={() => setFilterOpen(true)}>絞り込み{fCount ? ` ${fCount}` : ''}</ChipButton></div>
        </div>
        <div className="mhqg-inv-extra">
          <ChipButton data-beat-quest-gear-density aria-pressed={compact} onClick={() => setCompact((v) => !v)}>{compact ? '2列表示に戻す' : 'コンパクト一覧'}</ChipButton>
          <span className="num capacity">{tab === 'weapon' ? `武器 ${allW.length}/${BEAT_QUEST_WEAPON_BAG_MAX}` : `装備 ${st.gear.items.length}/${BEAT_QUEST_GEAR_MAX}`}</span>
          <span className="num">{count ? `${from + 1}–${Math.min(to, count)} / ${count}` : '0件'}</span>
        </div>
        {fCount ? (
          <div className="mhqg-active" data-beat-quest-gear-filter-active>
            {filter.form ? <ChipButton onClick={() => setFilter({ ...filter, form: '' })}>{(BEAT_QUEST_WEAPON_FORM_BY_ID[filter.form] || {}).name || filter.form}<span className="x">✕</span></ChipButton> : null}
            {filter.bearer ? <ChipButton onClick={() => setFilter({ ...filter, bearer: '' })}>{beatQuestMonName(filter.bearer)}専用<span className="x">✕</span></ChipButton> : null}

            {filter.insc.length ? <ChipButton onClick={() => setFilter({ ...filter, insc: [] })}>{BEAT_QUEST_INSCS.filter((x) => filter.insc.includes(x.id)).map((x) => x.name).join('・')}<span className="x">✕</span></ChipButton> : null}
            {filter.rar.length ? <ChipButton onClick={() => setFilter({ ...filter, rar: [] })}>{BEAT_QUEST_RARITIES.filter((r) => filter.rar.includes(r.id)).map((r) => <BeatQuestRarityMark key={r.id} rarity={r.id} />)}<span className="x">✕</span></ChipButton> : null}
            {BQG_FILTER_FLAGS.filter(([k]) => filter[k]).map(([k, label]) => <ChipButton key={k} onClick={() => setFilter({ ...filter, [k]: false })}>{label}<span className="x">✕</span></ChipButton>)}
            <span className="cnt num">{list.length + visibleW.length}個</span>
          </div>
        ) : null}
        </>)}
        <div className="mhqg-list" ref={inventoryList}>
          {showW.length ? (
            <div className="mhqg-weapon-rows" data-beat-quest-gear-inv-weapons>
              {showW.map((w) => {
                const at = party.members.findIndex((x) => x.sp === w.sp);
                return <BeatQuestWeaponRow key={w.uid} data-beat-quest-gear-inv-weapon={w.uid} w={w} dim={at < 0} on={!!eq.wpn && eq.wpn.uid === w.uid}
                  onClick={() => { setWforge({ uid: w.uid, from: 'inv' }); setView('wforge'); }} />;
              })}
            </div>
          ) : null}
          {showG.length ? (
            salv ? <div className="mhqg-grid">
              {list.map((it) => <BeatQuestGearTile key={it.uid} data-beat-quest-gear-item={it.base} data-beat-quest-gear-uid={it.uid} it={it} owner={ownerSp(it.uid)} dim={!canSalv(it)} chk={salv.has(it.uid) && canSalv(it)} onClick={() => salvToggle(it)} />)}
            </div> : <div className="mhqg-weapon-rows" data-beat-quest-gear-inv-common>
              {showG.map((it) => <BeatQuestCommonGearRow key={it.uid} data-beat-quest-gear-item={it.base} data-beat-quest-gear-uid={it.uid} it={it} owner={ownerSp(it.uid)} isNew={!seen.has(it.uid)} onClick={() => { setDetail(it.uid); void beatQuestUiPatch({ seen: [it.uid] }); }} />)}
            </div>
          ) : count ? null : <p className="mhqg-none">{fCount ? '当てはまる装備が無い' : 'まだ無い。クエストの落とし物で手に入る'}</p>}
          {!salv && pages > 1 ? <nav className="mhqg-page" aria-label="持ち物のページ">
            <ChipButton data-beat-quest-inv-prev disabled={page <= 0} onClick={() => turnPage(page - 1)}>前へ</ChipButton>
            <b className="num">{page + 1} / {pages} ページ</b>
            <ChipButton data-beat-quest-inv-next disabled={page >= pages - 1} onClick={() => turnPage(page + 1)}>次へ</ChipButton>
          </nav> : null}
        </div>
        {salv ? (
          <div className="mhqg-ft two" data-beat-quest-gear-salv-ft>
            <span className="gain"><span className="num">{salvList.length}個</span> ▶ {BQG_SHARD}<b className="num">+{salvGain}</b></span>
            <PlateButton tone="danger" data-beat-quest-gear-salv-go disabled={!salvList.length} onClick={salvGo}>{salvSure ? '本当に分解する' : '分解する'}</PlateButton>
          </div>
        ) : (
          <div className="mhqg-ft two">
            <span className="gain" data-beat-quest-gear-shard>{BQG_SHARD}<b className="num">{st.mats.shard.toLocaleString()}</b></span>
            <PlateButton thin data-beat-quest-gear-fuse-open disabled={!st.gear.items.length} onClick={() => setView('fuse')}>合成</PlateButton>
            <PlateButton thin data-beat-quest-gear-salv-open disabled={!st.gear.items.length} onClick={() => { setSalv(new Set()); setSalvSure(false); }}>まとめて分解</PlateButton>
          </div>
        )}
        {filterOpen ? <BeatQuestGearFilter value={filter} count={hitCount} weaponChoices={weaponChoices} onApply={setFilter} onClose={() => setFilterOpen(false)} /> : null}
        {detailNode}
      </div>
    );
  }
  const pickSlotDef = slotDefs.find((g) => g.id === pick);
  const pickItems = pick ? bqgSorted(st.gear.items.filter((it) => slotOf(it) === pick), 'power') : [];
  const pickIt = pick ? curGearOf(pick) : null;
  const pickCur = pickIt ? (pickIt.from === 'dungeon' ? beatGearBaseOf(pickIt) : bqgItemDisplay(pickIt)) : null;
  const pickFx = !pickCur ? {} : pickIt.from === 'dungeon' ? beatGearBattleFx(pickIt, true) : beatQuestItemFx(pickIt, true);
  const setsOn = gc ? bqgSetsOn5(mine, byUid) : beatQuestSetsOn(st.loadout, st.gear, key); // セット(同じ組を2つ以上で線が灯る)
  // 武器の枠の右のサブ武器3本(社長 12/14 案A)。持たせる・わざを選ぶのは段3
  const subsNode = gc ? (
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
  const dnum = (v, unit = '') => (diff && v ? <em className={`num ${v > 0 ? 'up' : 'down'}`}>{v > 0 ? '▲' : '▼'}{Math.abs(v)}{unit}</em> : <em />);
  return (
    <div data-mh-screen data-beat-quest-gear="loadout" className="mhqg"><BeatQuestGearStyle />
      <div className="mhqg-hd"><ScreenHead title="装備" onBack={onBack} backLabel="クエストへ" compact
        right={beatQuestGearHeadRight(<ChipButton data-beat-quest-gear-inv-open onClick={() => { setPick(''); setDiff(null); setView('inv'); }}>持ち物 {st.gear.items.length}/{BEAT_QUEST_GEAR_MAX}</ChipButton>)} /></div>
      {who}
      <div className={`mhqg-hero${pick ? ' short' : ''} a${m.aw || 0}`} data-beat-quest-gear-hero>
        <img className="bg" src="images/story-bg/forest_night.jpg" alt="" draggable={false} />
        <div className="mon">
          <BeatQuestBody m={m} size={300} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
        </div>
        <p className="type">{(BEAT_QUEST_ELEMENTS[beatQuestMemberStats(m).el] || {}).label || ''}<b className="num">Lv.{stats.lv}</b></p>
        {pick ? null : <BeatQuestAwakePips aw={m.aw || 0} />}
        {pick ? null : <ChipButton className="go" data-beat-quest-awake-open onClick={() => { setDiff(null); setView('awake'); }}>覚醒</ChipButton>}
      </div>
      {/* 「防ぎ +%」は出さない(台帳 r1214-001・段③で防御の数値に替える) */}
      <div className="mhqg-stats" data-beat-quest-gear-stats aria-label="物語・修行での能力">
        <div><span>攻撃</span><b className="num">{stats.atk.toLocaleString()}</b>{dnum(diff && diff.atk)}</div>
        <div><span>防御</span><b className="num">{stats.def.toLocaleString()}</b>{dnum(diff && diff.def)}</div>
        <div><span>体力</span><b className="num">{stats.hp.toLocaleString()}</b>{dnum(diff && diff.hp)}</div>
        <div><span>素早さ</span><b className="num">{stats.speed}</b>{dnum(diff && diff.speed)}</div>
      </div>
      <div className={`mhqg-slots${gc ? ' five' : ''}`} data-beat-quest-gear-slots>
        {slotDefs.map((g) => {
          const it = byUid.get(mine[g.id]); const b = bqgItemDisplay(it);
          const lit = !!(b && b.set && setsOn.some((x) => x.id === b.set && x.n >= 2));
          const wpn = g.id === 'weapon' ? eq.wpn : null; // 専用武器を持たせていれば、武器の枠はその1本
          const dIt = gc && !it && !wpn ? gcByUid.get(mineAll[g.id]) : null; const db = dIt ? beatGearBaseOf(dIt) : null; // ダンジョン生まれの物
          const pv = gc && g.id !== 'weapon' && it ? beatGearPassiveOf({ ...it, from: 'quest' }) : null;
          const rar = wpn ? wpn.rarity : it ? bqgRealRarity(it) : dIt ? dIt.rarity : '';
          return (
            <React.Fragment key={g.id}>
              <figure className={`${wpn ? 'wpn ' : ''}${rar ? `r${rar}` : ''}${lit && !wpn ? ' set' : ''}`}>
                <figcaption>{g.name}</figcaption>
                {wpn ? <BeatQuestWeaponTile data-beat-quest-gear-slot={g.id} data-beat-quest-gear-wield={wpn.uid} w={wpn} on={pick === g.id} onClick={() => pickSlot(g.id)} />
                  : it ? <BeatQuestGearTile data-beat-quest-gear-slot={g.id} it={it} on={pick === g.id} onClick={() => pickSlot(g.id)} />
                    : dIt ? <button type="button" data-beat-quest-gear-slot={g.id} className={`mhqg-tile r${dIt.rarity}`} aria-pressed={pick === g.id} aria-label={db ? db.name : g.name} onClick={() => pickSlot(g.id)}><BeatQuestGearIcon baseId={dIt.base} /></button>
                      : <button type="button" data-beat-quest-gear-slot={g.id} className="mhqg-tile empty" aria-pressed={pick === g.id} aria-label={`${g.name}を選ぶ`} onClick={() => pickSlot(g.id)} />}
                <p style={wpn ? bqgNameFit(beatQuestWeaponTierName(wpn)) : undefined}>{wpn ? beatQuestWeaponTierName(wpn) : b ? beatQuestItemName(it) || b.name : db ? db.name : 'なし'}</p>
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
      {subIdx >= 0 ? (
        <div className="mhqg-pick" data-beat-quest-gear-pick={pick}>
          <div className="tools"><b>サブ{subIdx + 1}を選ぶ</b>
            {subCur ? <ChipButton data-beat-quest-gear-sub-off onClick={() => subTo(null, 'n')}>外す</ChipButton> : null}
            <ChipButton onClick={() => { setPick(''); setDiff(null); }}>たたむ</ChipButton></div>
          {subShut ? (
            <div className="mhqg-now" data-beat-quest-gear-sub-now-shut><b>{subCur ? beatQuestWeaponTierName(subCur.w) : 'なし'}</b><span>この枠は Lv.{BEAT_QUEST_SUB.lv[subIdx]} で開く。開くまでは付けていても効かない</span></div>
          ) : subCur ? (
            <div className={`mhqg-now wpn r${subCur.w.rarity}`} data-beat-quest-gear-sub-now><b>{beatQuestWeaponTierName(subCur.w)}<small><BeatQuestRarityMark rarity={subCur.w.rarity} /> {beatQuestWeaponSubName(subCur.w)}・物語／修行のサブ分</small></b>
              <BeatQuestEquipmentReadout fx={bqgAdventureSubFx([subCur])} effect={bqgWeaponEffectText(subCur.w, { sub: true, tech: (beatQuestSubTech(subCur.w, subCur.s) || {}).name })} />
              {beatQuestWeaponActiveTechs(subCur.w).length === 2 ? <SegSwitch data-beat-quest-gear-sub-flow items={BEAT_QUEST_SUB.slots.map((f) => { const t = beatQuestSubTech(subCur.w, f); return { id: f, label: `${f === 'u' ? '②' : '①'}${t ? t.name : ''}` }; })} value={subCur.s} onChange={(f) => subTo(subCur.w.uid, f)} /> : null}</div>
          ) : <div className="mhqg-now"><b>なし</b><span>装備した武器のわざを1つ使える</span></div>}
          {subShut ? null : myW.filter((w) => !eq.wpn || w.uid !== eq.wpn.uid).length ? (
            <div className="mhqg-weapon-rows">
              {myW.filter((w) => !eq.wpn || w.uid !== eq.wpn.uid).map((w) => <BeatQuestWeaponRow key={w.uid} data-beat-quest-gear-weapon={w.uid} w={w} tech={beatQuestSubTech(w, subCur ? subCur.s : 'n')} on={!!subCur && subCur.w.uid === w.uid} onClick={() => subTo(w.uid, subCur ? subCur.s : 'n')} />)}
            </div>
          ) : <p className="mhqg-none">このモンスターの武器はまだ無い。クエストの落とし物で手に入る</p>}
        </div>
      ) : pick && pickSlotDef ? (
        <div className="mhqg-pick" data-beat-quest-gear-pick={pick}>
          <div className="tools"><b>{pickSlotDef.name}を選ぶ</b>
            {pick === 'weapon' && eq.wpn ? <ChipButton data-beat-quest-gear-wforge onClick={() => { setWforge({ uid: eq.wpn.uid, from: 'loadout' }); setView('wforge'); }}>鍛える</ChipButton> : null}
            {pick === 'weapon' && eq.wpn ? <ChipButton data-beat-quest-gear-unwield onClick={() => wieldTo(null)}>外す</ChipButton> : mine[pick] ? <ChipButton data-beat-quest-gear-off onClick={() => equip(null)}>外す</ChipButton> : null}
            <ChipButton onClick={() => { setPick(''); setDiff(null); }}>たたむ</ChipButton></div>
          {pick === 'weapon' && eq.wpn ? <div className={`mhqg-now wpn r${eq.wpn.rarity}`}><b>{beatQuestWeaponTierName(eq.wpn)}<small><BeatQuestRarityMark rarity={eq.wpn.rarity} /> {beatQuestWeaponSubName(eq.wpn)}・物語／修行</small></b>
            <div data-beat-quest-gear-lean><BeatQuestEquipmentReadout fx={bqgAdventureWeaponFx(eq.wpn)} effect={[bqgWeaponEffectText(eq.wpn), ...beatQuestWeaponActiveTechs(eq.wpn).map((t) => t.name)].filter(Boolean).join('・')} /></div></div>
            : <div className={`mhqg-now${pickIt ? ` r${(pickIt.from === 'dungeon' ? pickIt.rarity : bqgRealRarity(pickIt))}` : ''}`}><b>{pickCur ? (pickIt.from === 'dungeon' ? pickCur.name : beatQuestItemName(pickIt) || pickCur.name) : 'なし'} {pickCur ? <BeatQuestRarityMark rarity={pickIt.from === 'dungeon' ? pickIt.rarity : bqgRealRarity(pickIt)} /> : null}</b>
              {pickCur ? <BeatQuestEquipmentReadout fx={pickFx} effect={bqgGearEffectText(pickCur, pickFx)} cost={bqgGearCostText(pickCur, pickFx)} /> : null}</div>}
          {pick === 'weapon' && gc && myW.length ? (
            <div className="mhqg-weapon-rows" data-beat-quest-gear-wield-list>
              {myW.map((w) => <BeatQuestWeaponRow key={w.uid} data-beat-quest-gear-weapon={w.uid} w={w} on={!!eq.wpn && eq.wpn.uid === w.uid} onClick={() => wieldTo(w.uid)} />)}
            </div>
          ) : null}
          {pickItems.length ? (
            <div className="mhqg-weapon-rows">
              {pickItems.map((it) => <BeatQuestCommonGearRow key={it.uid} data-beat-quest-gear-item={it.base} it={it} on={mine[pick] === it.uid && !(pick === 'weapon' && eq.wpn)} owner={ownerSp(it.uid) === m.sp && mine[pick] === it.uid ? '' : ownerSp(it.uid)} isNew={!seen.has(it.uid)} onClick={() => equip(it.uid)} />)}
            </div>
          ) : <p className="mhqg-none">この枠の装備はまだ無い。クエストの落とし物で手に入る</p>}
        </div>
      ) : (
        <div className="mhqg-ft"><PlateButton data-beat-quest-gear-auto disabled={!st.gear.items.length} onClick={() => { before.current = { key, stats }; void (gc ? beatQuestEquipAuto5(key) : beatQuestEquipAuto(key)); }}>おすすめで付ける</PlateButton></div>
      )}
      {detailNode}
    </div>
  );
};
