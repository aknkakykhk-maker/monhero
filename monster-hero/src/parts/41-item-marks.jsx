// 品物の刻印(2026-12-22 全画面の一新)。絵の無い品物は、絵文字の代わりに、円盤石へ品物の形を彫って出す。
// ・光の色は種類で決める: 書 = 金 / 育成 = 緑 / スキップ = 橙(段の数だけ下に点)/ 贈り物 = 桃 / 家具 = 青 / 大切な物 = 紫
// ・形は 24×24 の SVG。塗り1色 + 濃いふち。中の線は 41-game-marks.jsx と同じ決まり(d = 濃い線 / k = 濃い塗り / s = 色の線)
// ・新しい品物を足したら ITEM_MARKS にも1行足す(無い品物は、今までどおり絵文字で出る)
const ITEM_MARK_COLORS = Object.freeze({ book: '#ffd96a', grow: '#9fe58a', skip: '#ffae5c', gift: '#ffa3c9', room: '#8fd0f7', gem: '#cfabff' });
const ITEM_MARK_SHAPES = Object.freeze({
  scrollHeart: '<path d="M5 3.500h12.500a2 2 0 0 1 2 2V8H17v10.500a2.5 2.5 0 0 1-2.5 2.500H5a2 2 0 0 1-2-2v-1.500h2Z"/><path class="k" d="M11 15.500c-2.8-2-4-3.3-4-4.9 0-1.2.9-2.1 2-2.1.8 0 1.6.5 2 1.3.4-.8 1.2-1.3 2-1.3 1.1 0 2 .9 2 2.1 0 1.6-1.2 2.9-4 4.900Z"/>',
  scrollStar: '<path d="M5 3.500h12.500a2 2 0 0 1 2 2V8H17v10.500a2.5 2.5 0 0 1-2.5 2.500H5a2 2 0 0 1-2-2v-1.500h2Z"/><path class="k" d="m11 7.3 1.4 2.9 3.2.4-2.3 2.2.6 3.2-2.9-1.6-2.9 1.6.6-3.2-2.3-2.2 3.2-.4Z"/>',
  scrollSwirl: '<path d="M5 3.500h12.500a2 2 0 0 1 2 2V8H17v10.500a2.5 2.5 0 0 1-2.5 2.500H5a2 2 0 0 1-2-2v-1.500h2Z"/><path class="d" style="stroke-width:1.5" d="M10.6 12.2a1.4 1.4 0 0 1 2.7.3 2.8 2.8 0 0 1-5.5 0A4.2 4.2 0 0 1 15.6 10"/>',
  ticketTurn: '<path d="M2.3 6h19.400v4a2 2 0 0 0 0 4v4H2.300v-4a2 2 0 0 0 0-4Z"/><path class="d" d="M15.2 12a3.3 3.3 0 1 1-1-2.300M14.5 7.700v2.200h-2.2"/>',
  palette: '<path d="M12 3c5.5 0 9.5 3.5 9.5 8 0 3-2.2 4.5-4.7 4.500h-1.600c-1.2 0-1.7 1-1.2 2 .7 1.7-.2 3.5-2.3 3.500C6.5 21 2.5 17 2.5 12S6.5 3 12 3Z"/><circle class="k" cx="7.5" cy="9.5" r="1.5"/><circle class="k" cx="12" cy="7" r="1.5"/><circle class="k" cx="16.5" cy="9.5" r="1.5"/><circle class="k" cx="7" cy="14" r="1.5"/>',
  ticketUp: '<path d="M2.3 6h19.400v4a2 2 0 0 0 0 4v4H2.300v-4a2 2 0 0 0 0-4Z"/><path class="k" d="M12 7.5 16 12h-2.500v4.500h-3V12H8Z"/>',
  ticketUp2: '<path d="M2.3 5h19.400v4.500a2.5 2.5 0 0 0 0 5V19H2.300v-4.500a2.5 2.5 0 0 0 0-5Z"/><path class="k" d="m12 6 4.5 4.700h-9ZM12 10l4.5 4.700h-2.800V17.500h-3.400v-2.800H7.500Z"/>',
  skip: '<path d="M3 4.5 12 12 3 19.500Z"/><path d="M12 4.5 21 12l-9 7.500Z"/>',
  noteTicket: '<path d="M2.3 6h19.400v4a2 2 0 0 0 0 4v4H2.300v-4a2 2 0 0 0 0-4Z"/><path class="k" d="M10 9.3 15.5 8v5.700a1.7 1.5 0 1 1-1.3-1.400V10.200l-2.9.7v3.900A1.7 1.5 0 1 1 10 13.400Z"/>',
  basket: '<path d="M3 10.500h18l-2 10H5Z"/><path class="s" d="M6.5 10.500C7 5.5 9 3.5 12 3.500s5 2 5.5 7"/><path class="d" d="M8.5 11v9M12 11v9M15.5 11v9M4 15h16"/>',
  band: '<path class="s" style="stroke-width:4" d="M12 5c5 0 8.5 2.5 8.5 6s-3.5 6-8.5 6-8.5-2.5-8.5-6S7 5 12 5Z"/><path d="m10 17-3 4.5 4-1.5 1 2 1-2 4 1.500L14 17Z"/><path class="d" d="m5.5 7.5 2 2M10 5.300l1 2.400M15 5.600l-1 2.300M19 8l-2 1.8"/>',
  cake: '<path d="M3 12.5 14 6c4 .5 7 3 7 6.500V20H3Z"/><path class="d" d="M3 12.500h18M3 16.200h18"/><circle cx="13" cy="5" r="2.2"/>',
  onigiri: '<path d="M12 3c2.2 0 3.5 1.5 5 4l3.8 7c1.5 3-.2 6-3.3 6h-11c-3.1 0-4.8-3-3.3-6L7 7c1.5-2.5 2.8-4 5-4Z"/><path class="k" d="M8.5 13.500h7V20h-7Z"/>',
  teapot: '<path d="M6.5 9h10.500v7c0 3-2 4.5-5.2 4.500S6.5 19 6.5 16Z"/><path class="s" d="M17 11h2c3 0 3 6-1.5 6M6.5 12.5 2.5 9.5"/><path d="M8 7.500h7.500l-1-2h-2V3.700h-1.500v1.800H9Z"/>',
  earphone: '<path class="s" style="stroke-width:2.6" d="M4.5 14v-2a7.5 7.5 0 0 1 15 0v2"/><path d="M3 13h4.500v7.500H5A2 2 0 0 1 3 18.500ZM16.5 13H21v5.500a2 2 0 0 1-2 2h-2.500Z"/>',
  puzzle: '<path d="M4 8h4.500c-1-3 .3-4.7 2-4.700s3 1.7 2 4.700H17v4.500c3-1 4.7.3 4.7 2s-1.7 3-4.7 2V21H4v-4.500c2.5.8 4-.4 4-2s-1.5-2.8-4-2Z"/>',
  cards: '<path d="m2.5 7 8-2.5 4 13-8 2.500Z"/><path d="M12 4.500h8.500V18.500h-5Z"/><path class="k" d="M16.7 8.2 18.7 11.500l-2 3.3-1.5-2.500Z"/>',
  camera: '<path d="M2.5 7h4.700l1.6-2.500h6.400L16.8 7h4.700v12.500h-19Z"/><circle class="k" cx="12" cy="13" r="4.3"/><circle cx="12" cy="13" r="2.2"/>',
  letter: '<path d="M2.5 5h19v14h-19Z"/><path class="d" d="m2.5 6 9.5 7.500L21.5 6"/><path class="k" d="M12 17.500c-1.8-1.2-2.5-2-2.5-3 0-1.7 2-1.9 2.5-.6.5-1.3 2.5-1.1 2.5.6 0 1-.7 1.8-2.5 3Z"/>',
  candy: '<circle cx="12" cy="12" r="5.2"/><path d="M7 10.5 2 7.500l.5 4.5-.5 4.5 5-3ZM17 10.500l5-3-.5 4.5.5 4.5-5-3Z"/><path class="d" d="M9 9.500c2 .3 4.5 2.5 5.5 5.500M12 7c1.8 1 3.5 2.7 4.5 5"/>',
  key: '<circle cx="8" cy="8" r="5.5"/><circle class="k" cx="8" cy="8" r="2.2"/><path d="m11 13 2-2 8.5 8.500v2H18v-2h-2v-2h-2Z"/>',
  omamori: '<path d="M7 7.5 12 5l5 2.500V21H7Z"/><path class="s" d="M12 5V2.500M9.5 3.5 12 5l2.5-1.5"/><path class="k" d="M9.5 11h5v7h-5Z"/><path class="d" d="M7 8.500h10"/>',
  bear: '<circle cx="6.5" cy="6.5" r="3.5"/><circle cx="17.5" cy="6.5" r="3.5"/><circle cx="12" cy="13" r="8.2"/><circle class="k" cx="9" cy="11.5" r="1.2"/><circle class="k" cx="15" cy="11.5" r="1.2"/><path class="k" d="M10.3 14.500h3.400L12 16.500Z"/>',
  plush: '<path d="M12 4.5c5 0 8 3.2 8 7.5 0 4-2.7 6.5-5 7.3V21H9v-1.7c-2.3-.8-5-3.3-5-7.3 0-4.3 3-7.5 8-7.5Z"/><circle class="k" cx="12" cy="11" r="4.3"/><circle cx="12" cy="11" r="2.3"/><path d="M12 5 8.5 2v5ZM12 5l3.5-3v5Z"/><path class="d" d="M10 17c1.3.8 2.7.8 4 0"/>',
  windowFlower: '<path class="s" d="M4 15V9.5C4 5.5 7.5 2.5 12 2.5s8 3 8 7V15"/><path d="M2.5 15h19v2.5h-19Z"/><path d="M8 17.5h8L15 22H9Z"/><path d="M12 15c-.8 0-.8-2.5-.8-2.5C8.8 12.5 7.700 10.5 8 7.5l2 1.5 2-3 2 3 2-1.5c.3 3-.8 5-3.200 5 0 0 0 2.5-.8 2.5Z"/>',
  flower: '<path d="M8 4.5 10 6.5 12 3l2 3.5 2-2V10c0 2.3-1.7 4-4 4s-4-1.7-4-4Z"/><path class="s" d="M12 14v8"/><path d="M12 20c-1-3-3-4.5-6.5-4.500C5.7 18.7 8 20.5 12 20ZM12 20c1-3 3-4.5 6.5-4.500C18.3 18.7 16 20.5 12 20Z"/>',
  cure: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z"/>',
  sofa: '<path d="M5 6.500C5 5 6 4 7.5 4h9C18 4 19 5 19 6.500V11H5Z"/><path d="M2 10.500a2 2 0 0 1 4 0V13h12v-2.500a2 2 0 0 1 4 0V18H2Z"/><path d="M4 18h2.500v2.500H4ZM17.5 18H20v2.500h-2.500Z"/>',
  plant: '<path d="M7 14.500h10L15.5 21h-7Z"/><path d="M12 14.500C6 14 4 10.5 4.5 6 9 6.5 11.5 9 12 14.500ZM12 14.500c.3-6 2.5-9.5 7.5-11 1 5.5-1.5 10-7.5 11Z"/>',
  record: '<path d="M2.5 8h19v12h-19Z"/><circle class="k" cx="9.5" cy="14" r="4.3"/><circle cx="9.5" cy="14" r="1.4"/><path class="s" d="M18.5 4.5 17.5 11 14 14"/>',
  cat: '<path d="M4.5 3.5 9 7h6l4.5-3.500V13c0 4.5-3 7.5-7.5 7.500S4.5 17.5 4.5 13Z"/><circle class="k" cx="9" cy="12" r="1.2"/><circle class="k" cx="15" cy="12" r="1.2"/><path class="d" d="M12 14.500v1.200M9.5 16.500c1 .9 2 .6 2.5-.6.5 1.2 1.5 1.5 2.5.6"/>',
  starPicture: '<path d="M2.5 4h19v16h-19Z"/><path class="k" d="M4.7 6.200h14.600v11.600H4.700Z"/><path d="m12 7.5 1.3 2.7 3 .4-2.2 2.1.6 3-2.7-1.5-2.7 1.5.6-3-2.2-2.1 3-.4Z"/>',
  books: '<path d="M3 4h5v16.500H3ZM9 6h4.500v14.500H9ZM15 5.500l4-1 3 15-4 1Z"/><path class="d" d="M3 8h5M9 10h4.500M15.8 9.300l4-.9"/>',
  mirror: '<path d="M12 15.500C6.5 12 4.3 9.8 4.3 7c0-2.5 1.9-4.2 4-4.2 1.5 0 3 .8 3.7 2.2.7-1.4 2.2-2.2 3.7-2.2 2.1 0 4 1.7 4 4.2 0 2.8-2.2 5-7.7 8.500Z"/><path d="M10.7 15h2.600v3.500h3.200V21h-9v-2.500h3.200Z"/><path class="d" d="M7 7.500c0-1.2.8-2 1.7-2"/>',
  lantern: '<path d="M8.5 3h7v2.500h-7ZM8.5 19h7v2.500h-7Z"/><path d="M12 5.500c5 0 7.5 2.7 7.5 6.700S17 19 12 19s-7.5-2.7-7.5-6.800S7 5.5 12 5.500Z"/><path class="k" d="m12 8 1.3 2.7 3 .4-2.2 2.1.6 3-2.7-1.5-2.7 1.5.6-3-2.2-2.1 3-.4Z"/>',
  mirrorball: '<path class="s" d="M12 2v4"/><circle cx="12" cy="13.5" r="8"/><path class="d" d="M4.5 11h15M4.5 16h15M12 5.500c-4 4-4 12 0 16M12 5.500c4 4 4 12 0 16"/>',
  windbell: '<path d="M12 3c4.5 0 7.5 2.7 7.5 6.500H4.500C4.5 5.7 7.5 3 12 3Z"/><path class="s" d="M12 9.500V14"/><path d="M9.5 14h5v7.500h-5Z"/><path class="d" d="M11.5 16v3.5"/>',
  clock: '<path d="M6 2.500h12v19H6Z"/><circle class="k" cx="12" cy="8" r="4"/><path class="s" style="stroke-width:1.5" d="M12 5.700V8l1.7 1"/><path class="d" d="M12 13.500v3"/><circle class="k" cx="12" cy="18" r="1.8"/>',
  map: '<path d="m2.5 5.5 6-2 7 2 6-2v15l-6 2-7-2-6 2Z"/><path class="d" d="M8.5 3.500v15M15.5 5.500v15"/><path class="d w" d="m10.5 10 3 3M13.5 10l-3 3"/>',
  guitar: '<path d="M20.5 2 22 3.500l-6.5 7c1.5 2 1 4-.8 4.7-1 .4-1 1.3-1.4 2.6-.8 2.9-4 4.7-7.3 3.2-3.8-1.7-4.7-6.3-1.7-8.5 1.2-.9 2.5-.6 3-1.7.8-1.8 2.9-2.3 4.7-.8Z"/><circle class="k" cx="10" cy="14.5" r="2"/>',
  tv: '<path d="M2.5 7.500h19V20h-19Z"/><path class="s" d="M8 3l4 4.500L16 3"/><path class="k" d="M5 10h10v7.500H5Z"/><circle class="k" cx="18.2" cy="11.5" r="1.1"/><circle class="k" cx="18.2" cy="15.5" r="1.1"/>',
  fishbowl: '<path d="M7 3.500h10v2C20 7 21.5 9.5 21.5 12.500c0 4.5-3.5 8-9.5 8s-9.5-3.5-9.5-8C2.5 9.5 4 7 7 5.500Z"/><path class="k" d="M7 13c2-3 5.5-3 7.5-.7L17 10v6l-2.5-2.300C12.5 16 9 16 7 13Z"/>',
  lamp: '<path class="s" d="M12 2v5"/><path d="M12 6.500c4.5 0 8 3 8.5 8h-17c.5-5 4-8 8.5-8Z"/><path d="M9 14.500h6c0 2.5-1 4-3 4s-3-1.5-3-4Z"/><path class="s" d="M12 20v2M6 18.500l-1.5 1.500M18 18.500l1.5 1.5"/>',
  garland: '<path class="s" d="M2 5c5 4 15 4 20 0"/><path d="m3.5 6.5 5 2L4.5 14ZM9.7 8.700h5L12 15.500ZM15.5 8.500l5-2-1 7.500Z"/>',
  fruit: '<path d="M12 8.5c2-2 8.5-2 8.5 4 0 4.5-3.5 9-6.5 9-1 0-1.3-.5-2-.5s-1 .5-2 .5c-3 0-6.5-4.5-6.5-9 0-6 6.5-6 8.5-4Z"/><path d="M12 7.5c0-3 1.8-5 5-5.2C17 5.2 15 7.2 12 7.5Z"/><path class="d" d="M6.5 12.5c.1-1.4.8-2.3 2-2.6"/>',
  seed: '<path d="M12 21.500c-4 0-6-2.2-6-5.2 0-3.3 3-5.3 6-7.8 3 2.5 6 4.5 6 7.8 0 3-2 5.2-6 5.200Z"/><path d="M12.5 9C12 5 14.5 2.5 19.5 2.5 19.5 7 17 9.2 12.5 9Z"/><path class="d" d="M9.5 16.500c.2 1.3 1 2 2.3 2.2"/>',
});
// 品物 → [形, 光の種類, 段(スキップ券の点の数)]
const ITEM_MARKS = Object.freeze({
  bond_reset_scroll: ['scrollHeart', 'book'], transcend_reset_scroll: ['scrollStar', 'book'], soul_rank_respec_scroll: ['scrollSwirl', 'book'], unique_skill_reset_ticket: ['ticketTurn', 'book'],
  dye_mock: ['palette', 'grow'], training_ticket: ['ticketUp', 'grow'], training_ticket_l: ['ticketUp2', 'grow'], buddy_trait_seed: ['seed', 'grow'],
  skip_ticket_jo: ['skip', 'skip', 1], skip_ticket_ha: ['skip', 'skip', 2], skip_ticket_kyu: ['skip', 'skip', 3], skip_ticket_kiwami: ['skip', 'skip', 4], skip_ticket_haou: ['skip', 'skip', 5],
  rainbow_psyche: ['psyche', 'gem'], session_ticket: ['noteTicket', 'gem'], hero_proof: ['medal', 'book'], hero_proof_shard: ['shard', 'book'], transcend_fruit_rainbow: ['fruit', 'gem'], diamond_300: ['gem', 'room'], training_ticket_x3: ['ticketUp', 'grow'], life_cure: ['cure', 'gem'],
  peer_gift: ['basket', 'gift'], peer_token: ['band', 'gift'], peer_cake: ['cake', 'gift'], peer_onigiri: ['onigiri', 'gift'], peer_tea: ['teapot', 'gift'], peer_earphone: ['earphone', 'gift'], peer_puzzle: ['puzzle', 'gift'], peer_sleeve: ['cards', 'gift'], peer_cheki: ['camera', 'gift'], peer_flower: ['flower', 'gift'],
  solo_letter: ['letter', 'gift'], solo_candy: ['candy', 'gift'], solo_keyholder: ['key', 'gift'], solo_omamori: ['omamori', 'gift'], solo_monplush: ['plush', 'gift'],
  furn_sofa: ['sofa', 'room'], furn_bear: ['bear', 'room'], furn_plant: ['plant', 'room'], furn_record: ['record', 'room'], furn_nyacushion: ['cat', 'room'], furn_starpic: ['starPicture', 'room'], furn_trophy: ['cup', 'room'], furn_bookshelf: ['books', 'room'], furn_heartmirror: ['mirror', 'room'], furn_lantern: ['lantern', 'room'], furn_mirrorball: ['mirrorball', 'room'], furn_windbell: ['windbell', 'room'], furn_clock: ['clock', 'room'], furn_map: ['map', 'room'], furn_guitar: ['guitar', 'room'], furn_tv: ['tv', 'room'], furn_windowflower: ['windowFlower', 'room'], furn_fishbowl: ['fishbowl', 'room'], furn_pendant: ['lamp', 'room'], furn_garland: ['garland', 'room'],
});
const ITEM_MARK_RAINBOW = Object.freeze(['rainbow_psyche', 'transcend_fruit_rainbow']); // 虹色に光らせる
const itemMarkOf = (id) => { const m = ITEM_MARKS[id]; return m ? { shape: ITEM_MARK_SHAPES[m[0]] || (GAME_MARKS[m[0]] || [])[2] || '', color: ITEM_MARK_COLORS[m[1]], step: m[2] || 0 } : null; };
// 彫りの絵: 形を石へ彫り込み、溝の中から光が漏れる(上の縁 = 影 / 下の縁 = 光 / 真ん中ほど明るい / まわりの石に色が映る)。
// ・影と光は重い絵づくりなので、品物ごとに1枚の SVG の絵にして覚えておき、同じ品物では同じ絵を使い回す(画面を動かしても描き直さない)
// ・虹 = 虹色の光 / スキップ券 = 段(1〜5)が上がるほど、光が強く広がる
// ・値段の横などの小さい印は、つぶれるので彫らない(GameMark・MarketCoin のまま)
const itemCarveCache = {};
const itemCarveArt = (id) => {
  if (itemCarveCache[id]) return itemCarveCache[id];
  const m = itemMarkOf(id);
  if (!m || !m.shape) return '';
  const lv = m.step ? (m.step - 1) / 4 : 0.45; // 光の強さ 0〜1
  const rainbow = ITEM_MARK_RAINBOW.includes(id);
  const light = m.step ? ['#e8924a', '#ff9f4a', '#ffb04a', '#ffc64f', '#ffe27a'][m.step - 1] : m.color;
  const body = m.shape.replace(/ style="[^"]*"/g, '');
  const stops = rainbow
    ? '<linearGradient id="g" gradientUnits="userSpaceOnUse" x1="4" y1="4" x2="20" y2="20"><stop offset=".08" stop-color="#ff9aa8"/><stop offset=".3" stop-color="#ffd978"/><stop offset=".5" stop-color="#b8f58c"/><stop offset=".7" stop-color="#7fd8ff"/><stop offset=".92" stop-color="#d59cff"/></linearGradient>'
    : `<radialGradient id="g" gradientUnits="userSpaceOnUse" cx="12" cy="13" r="12"><stop offset="0" stop-color="#fff"/><stop offset="${0.12 + lv * 0.5}" stop-color="${light}"/><stop offset="1" stop-color="${light}" stop-opacity="${0.68 + lv * 0.32}"/></radialGradient>`;
  const rays = m.step >= 5 ? `<g stroke="#ffe6a8" stroke-width="1.1" stroke-linecap="round">${Array.from({ length: 12 }, (_, k) => `<path d="M12-3.4v${k % 2 ? 1.6 : 2.6}" transform="rotate(${k * 30} 12 12)"/>`).join('')}</g>` : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 36 36"><defs>${stops}<mask id="m" maskUnits="userSpaceOnUse" x="-6" y="-6" width="36" height="36"><g class="c">${body}</g></mask><filter id="f" filterUnits="userSpaceOnUse" x="-6" y="-6" width="36" height="36" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceGraphic" stdDeviation="${1.1 + lv * 2.2}" result="b"/><feComponentTransfer in="b" result="glow"><feFuncA type="linear" slope="${0.35 + lv * 1.9}"/></feComponentTransfer><feOffset in="SourceAlpha" dy="1" dx=".35" result="lo"/><feFlood flood-color="#fff2d8" flood-opacity=".6"/><feComposite in2="lo" operator="in" result="lip"/><feMorphology in="SourceAlpha" operator="dilate" radius=".4" result="fat"/><feFlood flood-color="#070a09"/><feComposite in2="fat" operator="in" result="wall"/><feFlood flood-color="#050706" flood-opacity=".95"/><feComposite in2="SourceAlpha" operator="out"/><feGaussianBlur stdDeviation=".5"/><feOffset dy=".9" dx=".3"/><feComposite in2="SourceAlpha" operator="in" result="shade"/><feMerge><feMergeNode in="glow"/><feMergeNode in="lip"/><feMergeNode in="wall"/><feMergeNode in="SourceGraphic"/><feMergeNode in="shade"/></feMerge></filter><style>.c{fill:#fff;stroke:none;stroke-linejoin:round;stroke-linecap:round}.c .k{fill:#000}.c .d{fill:none;stroke:#000;stroke-width:1.5}.c .w{stroke-width:2}.c .s{fill:none;stroke:#fff;stroke-width:2.4}</style></defs>${rays}<g filter="url(#f)"><rect x="-6" y="-6" width="36" height="36" fill="url(#g)" mask="url(#m)"/></g></svg>`;
  itemCarveCache[id] = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  return itemCarveCache[id];
};
// 円盤石に彫った品物。className で大きさを決める(絵と同じ所へ入れる)。label は読み上げ用
const ItemSeal = ({ id, label = '', className = '' }) => {
  const m = itemMarkOf(id);
  if (!m || !m.shape) return null;
  return <span className={`mhr-item ${className}`} style={{ '--g': m.color }} role={label ? 'img' : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : true}>
    <u style={{ backgroundImage: itemCarveArt(id) }}/>
    {m.step > 0 && <i>{Array.from({ length: m.step }, (_, k) => <b key={k}/>)}</i>}
  </span>;
};
// お金の印。印が入の時だけ絵文字を GameMark に替える(切の時は今までの1文字のまま)。c = MARKET_CURRENCY_META の鍵
const MarketCoin = ({ c, emoji, size = 15 }) => {
  const mark = homeRefreshOn() && MARKET_CURRENCY_META[c] && MARKET_CURRENCY_META[c].mark;
  return mark ? <GameMark id={mark} size={size} className="shrink-0"/> : <span aria-hidden="true">{emoji}</span>;
};
