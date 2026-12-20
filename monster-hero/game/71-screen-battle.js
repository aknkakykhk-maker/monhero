const BATTLE_LANDSCAPE_HAND_W = 'min(42vw, 420px)';
const BATTLE_LANDSCAPE_CSS = `@media (orientation: landscape) and (max-height: 520px) {
#root > div[data-mh-portrait-layout="true"]:has([data-battle-speed]) { max-width: none !important; }
[data-battle-speed] { display: grid !important; grid-template-columns: minmax(0,1fr) ${BATTLE_LANDSCAPE_HAND_W};
  grid-template-rows: auto auto minmax(0,1fr) auto auto auto; }
[data-battle-speed] > * { grid-column: 1; }
[data-battle-speed] > [data-battle-stage-bg] { grid-column: 1 / -1; grid-row: 1 / -1; }
[data-battle-speed] > [data-battle-header] { grid-row: 1; }
[data-battle-speed] > [data-enemy-bar] { grid-row: 2; }
[data-battle-speed] > [data-battle-stage] { grid-row: 3; min-height: 0 !important; overflow: hidden !important; }
[data-battle-speed] > [data-battle-buffs] { grid-row: 4; }
[data-battle-speed] > [data-tactics-board-band] { grid-row: 5; padding-top: 2px !important; padding-bottom: 2px !important; }
[data-battle-speed] > [data-tactics-ex-intro], [data-battle-speed] > [data-quick-rhythm-intro] { grid-column: 2; grid-row: 6; position: relative; z-index: 45; border-left: 1px solid rgba(255,255,255,.14); }
[data-tactics-board-band] .grid.grid-cols-4, [data-tactics-debug-layout] { height: 112px !important; }
[data-tactics-debug-layout] { grid-template-columns: repeat(4,minmax(0,1fr)) !important; grid-template-rows: minmax(0,1fr) !important; }
[data-battle-speed] > [data-battle-hand] { grid-column: 2; grid-row: 1 / -1; height: auto !important; min-height: 0;
  border-top: 0 !important; border-left: 1px solid rgba(255,255,255,.14); overflow-x: hidden; overflow-y: auto; }
[data-battle-hand] > div:first-child { flex-wrap: wrap; row-gap: 4px; margin-bottom: 6px !important; }
[data-battle-hand] > div:first-child > span:first-child { flex: 0 0 100% !important; }
[data-battle-hand] > div:last-child { flex: 0 1 auto !important; flex-wrap: wrap !important; overflow: visible !important;
  align-content: flex-start; justify-content: center; row-gap: 6px; }
[data-battle-hand] > div:last-child > * { flex: 0 0 31% !important; max-width: 31% !important; height: 116px !important; }
[data-battle-float] { left: calc((100vw - ${BATTLE_LANDSCAPE_HAND_W}) / 2) !important; }
[data-battle-float-right] { left: auto !important; transform: none !important; }
[data-battle-float-right="8"] { right: calc(${BATTLE_LANDSCAPE_HAND_W} + 8px) !important; }
[data-battle-float-right="76"] { right: calc(${BATTLE_LANDSCAPE_HAND_W} + 76px) !important; }
}`;
const TACTICS_SLOT_FX_STYLE = Object.freeze({
  hit: {
    rgb: '239,68,68',
    ring: 'border-red-200',
    edge: 'border-red-400'
  },
  guard: {
    rgb: '16,185,129',
    ring: 'border-emerald-200',
    edge: 'border-emerald-300'
  },
  evade: {
    rgb: '59,130,246',
    ring: 'border-sky-200',
    edge: 'border-sky-300'
  },
  reflect: {
    rgb: '168,85,247',
    ring: 'border-purple-200',
    edge: 'border-purple-300'
  }
});
const TACTICS_ENEMY_ART_FIT = Object.freeze({
  width: 'clamp(44px,min(16dvh,calc(100cqh - 32px)),142px)',
  height: 'clamp(41px,min(15dvh,calc((100cqh - 32px) * .935)),132px)'
});
const TACTICS_BOARD_H = 'max(clamp(168px,calc((var(--mh-vh) - 640px) * 99 + 168px),196px),min(23dvh,214px))';
const TACTICS_HAND_H = 'max(clamp(160px,calc((var(--mh-vh) - 640px) * 99 + 160px),172px),min(24.5dvh,200px))';
const BATTLE_NUM_EDGE = Object.freeze({
  WebkitTextStroke: '.17em rgba(6,8,20,.96)',
  paintOrder: 'stroke fill',
  textShadow: '0 .06em 0 rgba(0,0,0,.55)'
});
const tacticsPopupTone = color => String(color || '').split(/\s+/).filter(c => c && !/^(text-(xs|sm|base|lg|xl|\d+xl|\[[^\]]*\])|drop-shadow.*|animate-.*|bg-.*|p[xytblr]?-.*|italic)$/.test(c)).join(' ');
const tacticsAimNum = (value, limit = 100000) => {
  const n = Math.max(0, Math.floor(Number(value) || 0));
  if (n < limit) return String(n);
  const unit = n >= 1e8 ? [1e8, '億'] : [1e4, '万'];
  const v = n / unit[0];
  return `${v < 10 ? Math.floor(v * 10) / 10 : Math.floor(v)}${unit[1]}`;
};
const tacticsAimParts = (parts, totalText = '') => {
  const list = (Array.isArray(parts) ? parts : []).map(v => Math.max(0, Math.floor(Number(v) || 0)));
  if (list.length <= 1) return '';
  const lo = Math.min(...list),
    hi = Math.max(...list);
  const text = lo === hi ? `${tacticsAimNum(lo, 10000)}×${list.length}` : `${tacticsAimNum(lo, 10000)}〜${tacticsAimNum(hi, 10000)}×${list.length}`;
  return String(totalText).length + text.length > 18 ? `×${list.length}` : text;
};
const handCardNameFit = (name, boxHeight) => {
  const n = [...String(name || '')].length || 1;
  const lines = Math.min(3, n <= 5 ? 1 : Math.ceil(n / 5));
  const perLine = Math.ceil(n / lines);
  const lh = lines === 3 ? 1.0 : 1.12;
  const byHeight = boxHeight ? `, calc(${boxHeight} / ${(lines * lh).toFixed(2)})` : '';
  return {
    fontSize: `max(10px, min(11px, calc((100cqw - 2px) / ${perLine})${byHeight}))`,
    lineHeight: String(lh),
    wordBreak: 'auto-phrase',
    letterSpacing: perLine >= 5 ? '-0.08em' : undefined
  };
};
const BATTLE_CARD_ART_DEBUG = (() => {
  const KEY = 'mh_debug_battle_card_art_v1';
  let on = false;
  try {
    on = localStorage.getItem(KEY) === '1';
  } catch (e) {
    on = false;
  }
  return {
    get on() {
      return on;
    },
    set(next) {
      on = !!next;
      try {
        if (on) localStorage.setItem(KEY, '1');else localStorage.removeItem(KEY);
      } catch (e) {}
      return on;
    }
  };
})();
const BATTLE_CARD_LOOKS = Object.freeze([{
  id: 'art',
  label: '新しいカードの絵',
  note: '種類で色分けした枠'
}, {
  id: 'classic',
  label: '前のカード',
  note: '字が大きいシンプルな形'
}]);
const normalizeBattleCardLook = v => v === 'classic' ? 'classic' : 'art';
const BATTLE_CARD_LOOK = (() => {
  const KEY = 'mh_battle_card_look_v1';
  let look = 'art';
  try {
    look = normalizeBattleCardLook(localStorage.getItem(KEY));
  } catch (e) {
    look = 'art';
  }
  return {
    get value() {
      return look;
    },
    set(next) {
      look = normalizeBattleCardLook(next);
      try {
        localStorage.setItem(KEY, look);
      } catch (e) {}
      return look;
    }
  };
})();
const battleCardArtOn = () => BATTLE_CARD_LOOK.value !== 'classic' && (typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.battleCardArt === true || BATTLE_CARD_ART_DEBUG.on);
const BATTLE_CARD_NAME_PER_LINE = 6;
const battleCardNameClass = ch => /[\u30a0-\u30ff\u31f0-\u31ff\uff66-\uff9f]/.test(ch) ? 'kata' : /[\u3040-\u309f]/.test(ch) ? 'hira' : /[\u4e00-\u9fff\u3005\u3006]/.test(ch) ? 'kan' : /[0-9A-Za-z\uff10-\uff5a]/.test(ch) ? 'alnum' : 'other';
const BATTLE_CARD_NO_BREAK_BEFORE = /^[ぁぃぅぇぉっゃゅょゎゕゖァィゥェォッャュョヮヵヶーｰ・、。！？!?…ゝゞヽヾ）」』】]/;
const BATTLE_CARD_NAME_BREAKS = Object.freeze({
  'ルミナスレイ': 'ルミナス|レイ',
  'ナイトサンダー': 'ナイト|サンダー',
  'エクリプスキッス': 'エクリプス|キッス',
  'コンビネーション': 'コンビ|ネーション',
  'ドリルコンビネーション': 'ドリル|コンビ|ネーション',
  '大たおれこみ': '大|たおれこみ',
  '超たおれこみ': '超|たおれこみ',
  'アイスブレード': 'アイス|ブレード',
  'アクアウェイブ': 'アクア|ウェイブ',
  'スプラッシュ': 'スプラッシュ',
  'ジングルベル': 'ジングル|ベル',
  'アクアゲイザー': 'アクア|ゲイザー',
  'ぞうさんぴろぴろ鼻': 'ぞうさん|ぴろぴろ鼻',
  'ハトのおとしもの': 'ハトの|おとしもの',
  '大きなおとしもの': '大きな|おとしもの',
  'グリンネーション': 'グリン|ネーション',
  '超モッチ砲2': '超モッチ砲2',
  '超モッチ砲3': '超モッチ砲3',
  '超モッチ砲ゴッド': '超モッチ砲|ゴッド',
  '超モッチ砲ブルー': '超モッチ砲|ブルー',
  '超炎モッチ砲ゴッド': '超炎モッチ砲|ゴッド',
  'サイコキネシス': 'サイコ|キネシス',
  'クロノキネシス': 'クロノ|キネシス',
  'かがやきいき': 'かがやきいき',
  'マジワンツー': 'マジ|ワンツー',
  'ギガサンダー': 'ギガ|サンダー',
  'ギガライトニング': 'ギガ|ライトニング',
  'コズミッグバン': 'コズミッグ|バン',
  'コズミックライブ': 'コズミック|ライブ',
  'セイクリッドレイ': 'セイクリッド|レイ',
  'アビスサンダー': 'アビス|サンダー',
  'ダークライトニング': 'ダーク|ライトニング',
  'カオスコズミック': 'カオス|コズミック',
  'エクリプスノヴァ': 'エクリプス|ノヴァ',
  'ライトニング': 'ライトニング',
  '種マシンガン': '種|マシンガン',
  'クリスマスツリー': 'クリスマス|ツリー',
  'メテオドライブ': 'メテオ|ドライブ',
  'ライジングレイヴ': 'ライジング|レイヴ',
  'ダークホウスト': 'ダーク|ホウスト',
  'アサルトライジング': 'アサルト|ライジング',
  '絶影桜華乱舞': '絶影|桜華乱舞',
  '絶華緋閃・零桜': '絶華緋閃・|零桜',
  'スターバースト・ストリーム': 'スター|バースト・|ストリーム',
  'アイスコフィン': 'アイス|コフィン',
  'アクアブラスト': 'アクア|ブラスト',
  'メリークリスマス': 'メリー|クリスマス',
  'オーシャンノヴァ': 'オーシャン|ノヴァ',
  'メニーウィング': 'メニー|ウィング',
  'メテオストーム': 'メテオ|ストーム',
  'エターナルアーク': 'エターナル|アーク',
  'リボンウィング': 'リボン|ウィング',
  'ナイトメアアーク': 'ナイトメア|アーク',
  'ドラの毒膝地獄': 'ドラの|毒膝地獄',
  'かどみうむの計算': 'かどみうむの|計算',
  'かどみうむの理論': 'かどみうむの|理論',
  'かどみうむの叡智': 'かどみうむの|叡智',
  'みゃるの怪薬': 'みゃるの|怪薬',
  'みゃるの禁薬': 'みゃるの|禁薬',
  "KUROMI'S5アタック": "KUROMI'S|5アタック",
  '白き誓い切なる願い': '白き誓い|切なる願い',
  '神光よ汚れを祓え': '神光よ|汚れを祓え',
  '祈れ輪廻の環よ': '祈れ|輪廻の環よ',
  '裁きの光よ下れ': '裁きの光よ|下れ',
  '今こそ真なる目醒め': '今こそ|真なる目醒め',
  'ピアノパラソル脳天撃': 'ピアノ|パラソル|脳天撃',
  'メロディキャンディボム': 'メロディ|キャンディ|ボム',
  'ナイトメアらっきょうボム': 'ナイトメア|らっきょう|ボム',
  'ディープキッス': 'ディープ|キッス',
  'サンダービート': 'サンダー|ビート',
  'アサルトダンス': 'アサルト|ダンス',
  'ガッチョスラント': 'ガッチョ|スラント',
  'アクアウィップ': 'アクア|ウィップ',
  'キャンディボム': 'キャンディ|ボム',
  'シャドウレギオン': 'シャドウ|レギオン',
  'デンプシーロール': 'デンプシー|ロール',
  'フォームガンマ': 'フォーム|ガンマ',
  'リバースレイド': 'リバース|レイド',
  'ソニックレイヴ': 'ソニック|レイヴ',
  'アサルトレイド': 'アサルト|レイド',
  'アクシズバレット': 'アクシズ|バレット',
  'ブラッディクロス': 'ブラッディ|クロス',
  'ワンダーブレイズ': 'ワンダー|ブレイズ',
  'パピヨンバースト': 'パピヨン|バースト',
  'パウンドメテオ': 'パウンド|メテオ',
  'ホリゾンタル・スクエア': 'ホリゾンタル・|スクエア',
  'グランドイリュージョン': 'グランド|イリュージョン',
  'ムーンサルトメロディー': 'ムーンサルト|メロディー',
  'ライジングブースト': 'ライジング|ブースト',
  'スウィートパレード': 'スウィート|パレード',
  'マリーランドアーチ': 'マリーランド|アーチ',
  'ヴェノムエッジ': 'ヴェノム|エッジ',
  'シールドバッシュ': 'シールド|バッシュ',
  'モーニングスター': 'モーニング|スター',
  'アサシンクロウ': 'アサシン|クロウ',
  'アサルトアロー': 'アサルト|アロー',
  'ブレードダンス': 'ブレード|ダンス',
  'バスターソード': 'バスター|ソード',
  'ドールバッシュ': 'ドール|バッシュ',
  'キャットクロウ': 'キャット|クロウ',
  'ドリームダンス': 'ドリーム|ダンス',
  'パステルソード': 'パステル|ソード',
  'エーテルアイス': 'エーテル|アイス',
  'アルカナフレア': 'アルカナ|フレア',
  'アルスマグナ': 'アルス|マグナ',
  'ミラージュクロウ': 'ミラージュ|クロウ',
  'クリムゾンノヴァ': 'クリムゾン|ノヴァ',
  'ムーンライトヴェール': 'ムーンライト|ヴェール',
  'ルミナスオーロラ': 'ルミナス|オーロラ',
  'レクイエムエンド': 'レクイエム|エンド',
  'ララバイノクターン': 'ララバイ|ノクターン',
  'スウィートドリーム': 'スウィート|ドリーム',
  'ドリーミィパレード': 'ドリーミィ|パレード',
  'おもちゃの爆弾': 'おもちゃの|爆弾',
  '巨大雪だるま転がし': '巨大雪だるま|転がし',
  '熾天の剣よ降り立て': '熾天の剣よ|降り立て',
  '天の慈悲を示されよ': '天の慈悲を|示されよ',
  '聖夜の鐘を鳴響け': '聖夜の鐘を|鳴響け',
  '終焉に救いを与えよ': '終焉に|救いを与えよ',
  '永劫の贖いを全うせよ': '永劫の贖いを|全うせよ'
});
const battleCardNameBreakCache = new Map();
const battleCardNameLines = name => {
  const text = String(name || '');
  if (battleCardNameBreakCache.has(text)) return battleCardNameBreakCache.get(text);
  const chars = [...text],
    n = chars.length,
    per = BATTLE_CARD_NAME_PER_LINE;
  if (battleCardNameUnits(text) > per && Object.prototype.hasOwnProperty.call(BATTLE_CARD_NAME_BREAKS, text)) {
    const fixed = BATTLE_CARD_NAME_BREAKS[text].split('|');
    battleCardNameBreakCache.set(text, fixed);
    return fixed;
  }
  const good = new Set();
  for (let k = 1; k < n; k += 1) {
    const a = battleCardNameClass(chars[k - 1]),
      b = battleCardNameClass(chars[k]);
    if (a !== b && !(chars[k] === 'ー' || chars[k - 1] === 'ー')) good.add(k);
  }
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
      let at = 0;
      for (const seg of new Intl.Segmenter('ja', {
        granularity: 'word'
      }).segment(text)) {
        at += [...seg.segment].length;
        if (at > 0 && at < n) good.add(at);
      }
    }
  } catch (e) {}
  for (const [word, broken] of Object.entries(BATTLE_CARD_NAME_BREAKS)) {
    const at = text.indexOf(word);
    if (at < 0) continue;
    const start = [...text.slice(0, at)].length,
      len = [...word].length;
    for (let q = start + 1; q < start + len; q += 1) good.delete(q);
    let p = start;
    for (const part of broken.split('|').slice(0, -1)) {
      p += [...part].length;
      good.add(p);
    }
  }
  const allowed = [];
  for (let k = 1; k < n; k += 1) if (!BATTLE_CARD_NO_BREAK_BEFORE.test(chars[k])) allowed.push(k);
  let best = null,
    loose = null;
  const better = (x, y) => !y || x[0] < y[0] || x[0] === y[0] && (x[1] < y[1] || x[1] === y[1] && x[2] < y[2]);
  const walk = (i, lines, mid) => {
    if (lines.length > 3) return;
    if (i === n) {
      const longest = Math.max(...lines.map(battleCardNameUnits));
      const key = [mid, lines.length, longest];
      if (longest <= per + 1e-9) {
        if (better(key, best && best.key)) best = {
          key,
          lines: [...lines]
        };
      } else {
        const lk = [longest, mid, lines.length];
        if (better(lk, loose && loose.key)) loose = {
          key: lk,
          lines: [...lines]
        };
      }
      return;
    }
    for (const j of [...allowed.filter(k => k > i), n]) {
      lines.push(chars.slice(i, j).join(''));
      walk(j, lines, mid + (j < n && !good.has(j) ? 1 : 0));
      lines.pop();
    }
  };
  walk(0, [], 0);
  if (best && best.key[0] > 0) best = null;
  if (!best) {
    loose = null;
    const walkGood = (i, lines) => {
      if (lines.length > 3) return;
      if (i === n) {
        const longest = Math.max(...lines.map(battleCardNameUnits));
        const lk = [longest, lines.length, 0];
        if (better(lk, loose && loose.key)) loose = {
          key: lk,
          lines: [...lines]
        };
        return;
      }
      for (const j of [...[...good].filter(k => k > i && !BATTLE_CARD_NO_BREAK_BEFORE.test(chars[k])).sort((a, b) => a - b), n]) {
        lines.push(chars.slice(i, j).join(''));
        walkGood(j, lines);
        lines.pop();
      }
    };
    walkGood(0, []);
  }
  const out = best ? best.lines : loose ? loose.lines : [text];
  battleCardNameBreakCache.set(text, out);
  return out;
};
const BATTLE_CARD_NAME_LH = 1.1;
const battleCardNameUnits = line => [...String(line || '')].reduce((n, ch) => n + (/[\x20-\x7e]/.test(ch) ? 0.62 : 1), 0);
const battleCardNameFit = name => {
  const lines = battleCardNameLines(name);
  const longest = Math.max(BATTLE_CARD_NAME_PER_LINE, ...lines.map(battleCardNameUnits));
  const tall = (lines.length * BATTLE_CARD_NAME_LH).toFixed(2);
  return {
    fontSize: `max(5px, min(calc((100cqw * var(--mh-name-ratio, 1) - 1.5px) / ${longest.toFixed(2)}), calc((100cqh - var(--mh-rule-h, 6px)) / ${tall})))`,
    lineHeight: String(BATTLE_CARD_NAME_LH),
    whiteSpace: 'nowrap'
  };
};
const BATTLE_CARD_ROMAN = Object.freeze(['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX']);
const battleCardArtOf = c => {
  const base = battleCardArtBaseOf(c);
  if (!base) return null;
  const F = BATTLE_CARD_ART.frames,
    P = BATTLE_CARD_ART.plates || {},
    R = BATTLE_CARD_ART.rules || {};
  const color = Object.keys(F).find(k => F[k] === base.frame) || 'purple';
  return {
    ...base,
    color,
    plate: P[color] || null,
    rule: R[color] || null
  };
};
const battleCardArtBaseOf = c => {
  if (!c || typeof BATTLE_CARD_ART === 'undefined') return null;
  const F = BATTLE_CARD_ART.frames;
  const lvlOf = i => Number.isInteger(i) && i >= 0 ? i : null;
  if (c.type === 'atk') {
    const i = lvlOf(BASE_ATK_EVOLUTION.findIndex(e => e.icon === c.icon));
    return {
      frame: F.red,
      mark: i == null ? null : BATTLE_CARD_ART.atk[i],
      roman: i == null ? '' : BATTLE_CARD_ROMAN[i],
      shape: 'std'
    };
  }
  if (c.type === 'range_atk') {
    const r = Number.isInteger(c.rangeIdx) ? c.rangeIdx : null;
    const i = lvlOf(RANGE_EVOLUTION.findIndex(e => typeof c.name === 'string' && r != null && c.name === `${RANGE_LABELS[r]}${e.name}`));
    return {
      frame: F.blue,
      mark: r == null ? null : BATTLE_CARD_ART.range[r] || null,
      roman: i == null ? '' : BATTLE_CARD_ROMAN[i],
      shape: 'std'
    };
  }
  if (c.type === 'guard') {
    const i = lvlOf(GUARD_EVOLUTION.findIndex(e => e.name === c.name || e.icon === c.icon));
    return {
      frame: F.green,
      mark: i == null ? null : BATTLE_CARD_ART.guard[i],
      roman: i == null ? '' : BATTLE_CARD_ROMAN[i],
      shape: 'std'
    };
  }
  if (c.type === 'weak_guard') return {
    frame: F.green,
    mark: BATTLE_CARD_ART.guard[0],
    roman: '',
    shape: 'std'
  };
  if (c.type === 'unique') return {
    frame: F.gold || F.red,
    mark: null,
    roman: '',
    shape: F.gold ? 'gold' : 'std'
  };
  return {
    frame: F.purple,
    mark: null,
    roman: '',
    shape: 'std'
  };
};
let battleCardArtPreloaded = false;
const preloadBattleCardArt = () => {
  if (battleCardArtPreloaded || typeof BATTLE_CARD_ART === 'undefined' || typeof Image === 'undefined') return;
  battleCardArtPreloaded = true;
  [...Object.values(BATTLE_CARD_ART.frames), ...BATTLE_CARD_ART.atk, ...BATTLE_CARD_ART.guard, ...BATTLE_CARD_ART.range, ...Object.values(BATTLE_CARD_ART.plates || {}), ...Object.values(BATTLE_CARD_ART.rules || {})].forEach(src => {
    try {
      const im = new Image();
      im.decoding = 'async';
      im.src = src;
    } catch (e) {}
  });
};
const HAND_CARD_FIT = Object.freeze({
  iconTop: 'clamp(2px, 0.7dvh, 6px)',
  icon: 'clamp(24px, 4.2dvh, 36px)',
  name: 'clamp(20px, 3.4dvh, 30px)',
  band: 'clamp(13px, 1.9dvh, 16px)',
  gutsPad: 'clamp(2px, 0.45dvh, 4px)',
  skill: 'clamp(26px, 3.6dvh, 30px)',
  nameRich: 'clamp(28px, 4.6dvh, 40px)'
});
const tacticsAuraKindOf = (text = '', side = '') => {
  const t = String(text);
  if (/半減|AUTO停止|片手持ち：/.test(t)) return null;
  if (side === 'life' || /💚|回復|ドレイン|吸収|起き上がった/.test(t)) return 'heal';
  if (side === 'guts' || /⚡|ガッツ|消費0|消費半減|消費ガッツ/.test(t)) return 'guts';
  if (/防御|ガード|被ダメ|丈夫さ|軽減|反射|かばう/.test(t)) return 'shield';
  if (/攻撃|闘志|会心|連撃|連斬|ソードスキル|緋桜|威力/.test(t)) return 'power';
  return 'buff';
};
const TACTICS_FX_REST_MS = 5000;
const BATTLE_AUTO_LOAD_WINDOW_MS = 3000;
const BATTLE_AUTO_LOAD_MIN_FRAMES = 5;
const BATTLE_AUTO_LOAD_SLOW_RATIO = 0.08;
const BATTLE_AUTO_LOAD_FLOOR = 'LIGHT';
const BATTLE_AUTO_LOAD_WARMUP_MS = 2000;
const battleSlowFrame = (gap, minGap) => gap > Math.max(5, minGap) * 1.8 && gap > 20 || gap >= 50;
const BATTLE_PERF_KEY = 'mh_battle_perf_v1';
const BATTLE_PERF = (() => {
  const zero = () => ({
    frames: 0,
    totalMs: 0,
    maxMs: 0,
    slow: 0,
    over50: 0,
    over100: 0,
    minGap: 1e9,
    longTasks: 0,
    longTaskMs: 0,
    autoSteps: [],
    since: 0
  });
  let on = false,
    last = null,
    acc = zero(),
    observer = null;
  const watchLongTasks = () => {
    if (observer || typeof PerformanceObserver === 'undefined') return;
    try {
      observer = new PerformanceObserver(list => {
        if (!on) return;
        for (const e of list.getEntries()) {
          acc.longTasks++;
          acc.longTaskMs += e.duration;
        }
      });
      observer.observe({
        type: 'longtask',
        buffered: false
      });
    } catch {
      observer = null;
    }
  };
  const api = {
    get enabled() {
      return on;
    },
    setEnabled(next) {
      on = !!next;
      last = null;
      acc = zero();
      try {
        if (typeof localStorage !== 'undefined') localStorage.setItem(BATTLE_PERF_KEY, on ? '1' : '0');
      } catch {}
      if (on) watchLongTasks();else if (observer) {
        try {
          observer.disconnect();
        } catch {}
        observer = null;
      }
      return on;
    },
    restore() {
      try {
        if (typeof localStorage !== 'undefined') on = localStorage.getItem(BATTLE_PERF_KEY) === '1';
      } catch {}
      if (on) watchLongTasks();
      return on;
    },
    reset() {
      last = null;
      acc = zero();
    },
    frame(nowMs) {
      if (!on) return;
      const t = Number(nowMs);
      if (!Number.isFinite(t)) return;
      if (!acc.since) acc.since = t;
      if (last !== null) {
        const dt = t - last;
        if (dt > 0 && dt < 1000) {
          acc.frames++;
          acc.totalMs += dt;
          if (dt > acc.maxMs) acc.maxMs = dt;
          if (dt >= 5 && dt < acc.minGap) acc.minGap = dt;
          if (battleSlowFrame(dt, acc.minGap)) acc.slow++;
          if (dt >= 50) acc.over50++;
          if (dt >= 100) acc.over100++;
        }
      }
      last = t;
    },
    pause() {
      last = null;
    },
    autoStep(from, to, slow, frames) {
      if (!on) return;
      if (acc.autoSteps.length < 20) acc.autoSteps.push({
        at: Math.round(typeof performance !== 'undefined' ? performance.now() : 0),
        from,
        to,
        slow,
        frames
      });
    },
    snapshot() {
      if (!on) return null;
      let infinite = null;
      try {
        if (typeof document !== 'undefined' && document.getAnimations) infinite = document.getAnimations().filter(a => a.playState === 'running' && a.effect && a.effect.getComputedTiming && a.effect.getComputedTiming().iterations === Infinity).length;
      } catch {}
      const avg = acc.frames ? acc.totalMs / acc.frames : 0;
      return {
        frames: acc.frames,
        fps: avg ? Math.round(1000 / avg) : 0,
        avgMs: Math.round(avg * 10) / 10,
        maxMs: Math.round(acc.maxMs),
        slowPct: acc.frames ? Math.round(acc.slow / acc.frames * 1000) / 10 : 0,
        over50: acc.over50,
        over100: acc.over100,
        longTasks: acc.longTasks,
        longTaskMs: Math.round(acc.longTaskMs),
        infinite,
        autoSteps: acc.autoSteps.slice()
      };
    }
  };
  api.restore();
  return api;
})();
const TACTICS_ENEMY_MOTIONS = Object.freeze({
  Kawazumo: 'kawazumo',
  Pumpkin: 'pumpkin',
  Metalner: 'metalner',
  Inari: 'inari',
  Koinobori: 'koinobori',
  Delpiero: 'delpiero',
  Dokudoku: 'dokudoku',
  Lamia: 'lamia',
  Nyarlathotep: 'nyarlathotep',
  Splatter: 'splatter',
  AwakenedMoo: 'awakenedMoo',
  Jack: 'jack',
  Santa: 'santa'
});
const tacticsEnemyMotionKey = enemy => !enemy ? null : enemy.raidJackPumpkin ? 'Pumpkin' : enemy.raidXmas ? 'Santa' : enemy.id;
const TACTICS_ENEMY_SKILL_MS_DEFAULT = Object.freeze({
  rush: 750,
  pierce: 900,
  allout: 1000,
  special: 1500
});
const TACTICS_MOO_SKILL_MS = Object.freeze({
  normal: 1300,
  sweep: 1300,
  rush: 1500,
  pierce: 1500,
  special: 2200,
  allout: 2000
});
const tacticsEnemyMotionMs = (enemyId, skill, fallbackMs) => {
  const motion = enemyId ? TACTICS_ENEMY_MOTIONS[enemyId] : null;
  const ms = !motion ? null : motion === 'awakenedMoo' ? TACTICS_MOO_SKILL_MS[skill] : TACTICS_ENEMY_SKILL_MS_DEFAULT[skill];
  return Number.isFinite(ms) ? ms : fallbackMs;
};
const TACTICS_ENEMY_BODY_HIT = Object.freeze({
  jab: .5,
  toot: .58,
  lunge: .55,
  dash: .58,
  flurry: .7,
  spin: .8,
  windup: .68,
  swing: .58,
  leap: .7,
  press: .7,
  rise: .74,
  sway: .55
});
const tacticsEnemyHitFrac = (enemyId, skill) => {
  const motion = enemyId ? TACTICS_ENEMY_MOTIONS[enemyId] : null;
  if (motion === 'kawazumo') return {
    normal: .52,
    sweep: .58,
    rush: .7,
    pierce: .68,
    special: .74,
    allout: .58
  }[skill] || .6;
  const spec = motion && TACTICS_ENEMY_MOTION_SETS[motion] ? TACTICS_ENEMY_MOTION_SETS[motion].skills[skill] : null;
  return spec && TACTICS_ENEMY_BODY_HIT[spec[0]] || .6;
};
const TACTICS_ENEMY_MOTION_SETS = Object.freeze({
  metalner: {
    idle: 'hover',
    skills: {
      normal: ['jab', 'burst'],
      sweep: ['dash', 'arc'],
      rush: ['flurry', 'burst'],
      pierce: ['windup', 'beam'],
      special: ['leap', 'ring', '💥', 'shoot'],
      allout: ['rise', 'widebeam'],
      roar: ['roar', 'aura', '☯️', 'rise'],
      regen: ['heal', 'sparkle', '🔧', 'rise'],
      charge: ['power', 'aura'],
      pierceCharge: ['stance', 'lock']
    }
  },
  inari: {
    idle: 'hop',
    skills: {
      normal: ['lunge', 'burst', '🐾', 'shoot'],
      sweep: ['dash', 'arc', '🐾', 'shoot'],
      rush: ['flurry', null, '🐾', 'shoot'],
      pierce: ['windup', 'beam'],
      special: ['spin', 'burst', '💨', 'shoot'],
      allout: ['spin', 'sparkle', '🌺', 'rain'],
      roar: ['sway', 'aura', '🎤', 'rise'],
      regen: ['heal', 'sparkle', '💗', 'rise'],
      charge: ['power', 'aura'],
      pierceCharge: ['stance', 'lock']
    }
  },
  koinobori: {
    idle: 'swim',
    skills: {
      normal: ['lunge', 'ring'],
      sweep: ['dash', 'arc'],
      rush: ['swing', 'arc'],
      pierce: ['press', 'ring'],
      special: ['leap', 'ring', '🌊', 'shoot'],
      allout: ['rise', 'aura', '🌊', 'rain'],
      roar: ['roar', 'burst'],
      regen: ['sway', 'sparkle', '💤', 'rise'],
      charge: ['power', 'aura'],
      pierceCharge: ['stance', 'lock']
    }
  },
  delpiero: {
    idle: 'prance',
    skills: {
      normal: ['swing', 'arc'],
      sweep: ['dash', 'burst'],
      rush: ['flurry', 'beam'],
      pierce: ['windup', 'beam'],
      special: ['swing', 'slash'],
      allout: ['rise', 'burst'],
      roar: ['roar', 'aura', '⚡', 'rise'],
      regen: ['heal', 'sparkle'],
      charge: ['power', 'aura'],
      pierceCharge: ['stance', 'lock']
    }
  },
  dokudoku: {
    idle: 'pulse',
    skills: {
      normal: ['jab', 'burst'],
      sweep: ['sway', null, '💋', 'shoot'],
      rush: ['flurry', 'burst'],
      pierce: ['windup', 'arc'],
      special: ['rise', 'aura', '💀', 'rain'],
      allout: ['press', 'ring', '💧', 'rain'],
      roar: ['roar', 'aura'],
      regen: ['heal', 'sparkle', '💗', 'rise'],
      charge: ['power', 'aura'],
      pierceCharge: ['stance', 'lock']
    }
  },
  lamia: {
    idle: 'serpent',
    skills: {
      normal: ['jab', 'burst'],
      sweep: ['dash', 'arc'],
      rush: ['flurry', 'slash'],
      pierce: ['windup', 'beam'],
      special: ['leap', 'ring', '⚡', 'rain'],
      allout: ['rise', 'aura', '🔥', 'rain'],
      roar: ['roar', 'aura'],
      regen: ['heal', 'ring'],
      charge: ['power', 'aura'],
      pierceCharge: ['stance', 'lock']
    }
  },
  nyarlathotep: {
    idle: 'writhe',
    skills: {
      normal: ['jab', 'burst'],
      sweep: ['sway', 'beam', '👁️', 'shoot'],
      rush: ['spin', 'slash'],
      pierce: ['windup', 'beam'],
      special: ['rise', 'aura', '👁️', 'rise'],
      allout: ['rise', 'ring', '🌀', 'shoot'],
      roar: ['roar', 'aura', '🎲', 'rise'],
      regen: ['heal', 'sparkle'],
      charge: ['power', 'aura'],
      pierceCharge: ['stance', 'lock']
    }
  },
  splatter: {
    idle: 'menace',
    skills: {
      normal: ['jab', 'burst'],
      sweep: ['dash', 'arc'],
      rush: ['spin', 'slash'],
      pierce: ['windup', 'beam'],
      special: ['swing', 'slash'],
      allout: ['rise', 'aura', '💀', 'rain'],
      roar: ['roar', 'aura'],
      regen: ['heal', 'sparkle', '🩸', 'rise'],
      charge: ['power', 'aura'],
      pierceCharge: ['stance', 'lock']
    }
  },
  jack: {
    idle: 'hop',
    skills: {
      normal: ['swing', 'arc', '🎃', 'shoot'],
      sweep: ['lunge', null, '👻', 'shoot'],
      rush: ['flurry', 'burst', '🎃', 'shoot'],
      pierce: ['spin', 'slash'],
      special: ['leap', 'ring', '🍬', 'rain'],
      allout: ['dash', 'widebeam', '👻', 'shoot'],
      roar: ['rise', 'aura', '🌙', 'rise'],
      regen: ['heal', 'sparkle'],
      charge: ['power', 'aura'],
      pierceCharge: ['stance', 'lock']
    }
  },
  pumpkin: {
    idle: 'hop',
    skills: {
      normal: ['lunge', 'burst', '🎃', 'shoot'],
      sweep: ['lunge', null, '👻', 'shoot'],
      rush: ['flurry', 'burst', '🎃', 'shoot'],
      pierce: ['spin', 'slash'],
      special: ['leap', 'ring', '🍬', 'rain'],
      allout: ['dash', 'widebeam', '👻', 'shoot'],
      roar: ['rise', 'aura', '🌙', 'rise'],
      regen: ['heal', 'sparkle'],
      charge: ['power', 'aura'],
      pierceCharge: ['stance', 'lock']
    }
  },
  santa: {
    idle: 'menace',
    skills: {
      normal: ['jab', 'burst', null, 'shoot'],
      sweep: ['toot', 'sparkle', null, 'shoot'],
      rush: ['leap', 'burst'],
      pierce: ['windup', 'beam'],
      special: ['dash', 'slash'],
      allout: ['dash', 'widebeam'],
      roar: ['rise', 'aura'],
      regen: ['heal', 'sparkle'],
      charge: ['power', 'aura'],
      pierceCharge: ['stance', 'lock']
    }
  },
  awakenedMoo: {
    idle: null,
    skills: {
      normal: ['swing', 'slash'],
      sweep: ['dash', 'arc'],
      rush: ['flurry', 'burst'],
      pierce: ['windup', 'beam'],
      special: ['rise', 'burst', '☄️', 'rain'],
      allout: ['rise', 'aura', '🌪️', 'rain'],
      roar: ['roar', 'aura'],
      regen: ['heal', 'sparkle', '✨', 'rise'],
      charge: ['power', 'aura'],
      pierceCharge: ['stance', 'lock']
    }
  }
});
const TACTICS_ENEMY_STRIKE_LOOK = Object.freeze({
  kawazumo: {
    impact: 'stamp',
    mark: '✋'
  },
  metalner: {
    impact: 'hex',
    trail: 'laser'
  },
  inari: {
    impact: 'paw',
    mark: '🐾'
  },
  koinobori: {
    impact: 'splash',
    mark: '💦'
  },
  delpiero: {
    impact: 'xslash'
  },
  dokudoku: {
    impact: 'goo',
    mark: '💜'
  },
  lamia: {
    impact: 'flame',
    mark: '🔥'
  },
  nyarlathotep: {
    impact: 'void'
  },
  splatter: {
    impact: 'claw'
  },
  awakenedMoo: {
    impact: 'nova'
  },
  jack: {
    impact: 'stamp',
    mark: '🎃'
  },
  pumpkin: {
    impact: 'stamp',
    mark: '🎃'
  },
  santa: {
    impact: 'stamp'
  }
});
const TACTICS_ENEMY_NO_STRIKE_SKILLS = Object.freeze(['roar', 'charge', 'pierceCharge', 'regen']);
const TACTICS_MOO_CUTIN_SKILLS = Object.freeze(['normal', 'sweep', 'rush', 'pierce', 'special', 'allout', 'roar', 'regen']);
const TACTICS_MOO_CRACK_SKILLS = Object.freeze(['rush', 'pierce', 'special', 'allout', 'roar']);
const TACTICS_CRACK_PATHS = Object.freeze(['M0 0 L40 -22 L78 -18 L120 -52 L170 -60', 'M0 0 L-36 -30 L-60 -80 L-104 -96', 'M0 0 L-50 12 L-96 4 L-150 30 L-190 22', 'M0 0 L20 44 L10 92 L42 140', 'M0 0 L56 30 L90 74 L150 88', 'M0 0 L-24 50 L-70 70 L-90 120', 'M0 0 L8 -50 L-6 -96 L14 -150']);
const BOSS_MOVIE_START_TIMEOUT_MS = 2500;
const BOSS_MOVIE_MAX_MS = 15000;
const BOSS_MOVIE_EXTRAS = Object.freeze({
  'movies/awakened-moo-apocalypse.mp4': Object.freeze({
    sound: 'audio/se-awakened-moo-apocalypse.mp3',
    shakes: Object.freeze([3300, 4420])
  })
});
const bossMovieExtras = src => BOSS_MOVIE_EXTRAS[String(src || '').split('?')[0]] || null;
const bossMovieStore = {
  el: null,
  src: '',
  show: null
};
const preloadBossMovie = src => {
  if (!src || typeof document === 'undefined') return;
  if (bossMovieStore.el && bossMovieStore.src === src) return;
  const el = document.createElement('video');
  el.muted = true;
  el.defaultMuted = true;
  el.playsInline = true;
  el.setAttribute('muted', '');
  el.setAttribute('playsinline', '');
  el.setAttribute('webkit-playsinline', '');
  el.preload = 'auto';
  el.src = src;
  try {
    el.load();
  } catch (e) {}
  bossMovieStore.el = el;
  bossMovieStore.src = src;
  const extras = bossMovieExtras(src);
  if (extras && extras.sound && Audio_.preloadSE) Audio_.preloadSE(extras.sound);
};
const playBossMovie = (src, info = {}) => new Promise(resolve => {
  if (!src || typeof bossMovieStore.show !== 'function') {
    resolve(false);
    return;
  }
  preloadBossMovie(src);
  bossMovieStore.show({
    src,
    info,
    done: resolve
  });
});
const BossMovieLayer = ({
  shake = true
}) => {
  const [req, setReq] = useState(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [canSkip, setCanSkip] = useState(false);
  const holderRef = useRef(null);
  const finishRef = useRef(null);
  useEffect(() => {
    bossMovieStore.show = next => setReq({
      ...next,
      key: Date.now()
    });
    return () => {
      bossMovieStore.show = null;
      if (finishRef.current) finishRef.current(false);
    };
  }, []);
  React.useLayoutEffect(() => {
    if (!req) return undefined;
    const el = bossMovieStore.el;
    const holder = holderRef.current;
    let settled = false,
      started = false,
      raf = 0,
      startWall = 0;
    const timers = [];
    const extras = bossMovieExtras(req.src);
    const shakes = (extras && extras.shakes || []).map(at => ({
      at,
      fired: false
    }));
    let sound = null;
    const onPlaying = () => {
      if (started) return;
      started = true;
      startWall = Date.now();
      if (extras && extras.sound && Audio_.playSeFile) sound = Audio_.playSeFile(extras.sound);
      timers.push(setTimeout(() => finish(true), BOSS_MOVIE_MAX_MS));
      timers.push(setTimeout(() => setCanSkip(true), 900));
      const tick = () => {
        raf = 0;
        if (settled) return;
        const pos = Number.isFinite(el.currentTime) ? el.currentTime * 1000 : Date.now() - startWall;
        shakes.forEach(c => {
          if (c.fired || pos < c.at) return;
          c.fired = true;
          if (shake) setShakeKey(k => k + 1);
        });
        if (shakes.some(c => !c.fired)) raf = requestAnimationFrame(tick);
      };
      if (shakes.length) raf = requestAnimationFrame(tick);
    };
    const onEnded = () => finish(true, true);
    const onError = () => finish(started);
    const finish = (ok, reachedEnd = false) => {
      if (settled) return;
      settled = true;
      finishRef.current = null;
      timers.forEach(clearTimeout);
      if (raf) cancelAnimationFrame(raf);
      if (sound && !reachedEnd) sound.then(h => {
        if (h) h.stop(0.2);
      }).catch(() => {});
      if (el) {
        el.removeEventListener('playing', onPlaying);
        el.removeEventListener('ended', onEnded);
        el.removeEventListener('error', onError);
        try {
          el.pause();
        } catch (e) {}
      }
      setCanSkip(false);
      setReq(cur => cur === req ? null : cur);
      req.done(!!ok);
    };
    finishRef.current = finish;
    if (!el || !holder) {
      finish(false);
      return undefined;
    }
    holder.appendChild(el);
    el.addEventListener('playing', onPlaying);
    el.addEventListener('ended', onEnded);
    el.addEventListener('error', onError);
    try {
      el.currentTime = 0;
    } catch (e) {}
    timers.push(setTimeout(() => {
      if (!started) finish(false);
    }, BOSS_MOVIE_START_TIMEOUT_MS));
    let playing;
    try {
      playing = el.play();
    } catch (e) {
      finish(false);
      return undefined;
    }
    if (playing && typeof playing.catch === 'function') playing.catch(() => finish(false));
    return () => finish(false);
  }, [req]);
  if (!req) return null;
  const info = req.info || {};
  return ReactDOM.createPortal(React.createElement("div", {
    "data-boss-movie": true,
    role: "presentation",
    onClick: () => {
      if (canSkip && finishRef.current) finishRef.current(true);
    }
  }, React.createElement("div", {
    "data-boss-movie-stage": true,
    "data-boss-movie-shake": shakeKey === 0 ? undefined : shakeKey % 2 ? 'a' : 'b'
  }, info.label && React.createElement("div", {
    "data-boss-movie-title": true
  }, info.enemyName && React.createElement("small", null, info.enemyName), React.createElement("b", null, info.label)), React.createElement("div", {
    "data-boss-movie-frame": true,
    ref: holderRef
  })), React.createElement("div", {
    "data-boss-movie-skip": true,
    "aria-hidden": !canSkip,
    style: {
      opacity: canSkip ? 1 : 0
    }
  }, "タップでスキップ")), document.body);
};
const TACTICS_ENEMY_BANNER_SKILLS = Object.freeze(['rush', 'pierce', 'special', 'allout']);
const TACTICS_ENEMY_FLASH_SKILLS = Object.freeze(['pierce', 'special', 'allout']);
const TACTICS_ENEMY_PIERCE_FINISH = Object.freeze([{
  t: 'blade',
  a: 0,
  len: 360,
  w: 8,
  d: 240
}, {
  t: 'col',
  w: 30,
  h: 420,
  d: 260,
  sky: true
}, {
  t: 'ring',
  d: 300,
  r: 3
}]);
const TACTICS_ENEMY_FINISH = Object.freeze({
  kawazumo: {
    special: [{
      t: 'ring',
      d: 300,
      r: 4.2,
      flat: .38
    }, {
      t: 'bits',
      n: 14,
      shape: 'dust',
      dist: 130,
      d: 300
    }, {
      t: 'bits',
      n: 8,
      shape: 'star',
      dist: 100,
      d: 340
    }],
    allout: [{
      t: 'bits',
      n: 18,
      shape: 'star',
      dist: 170,
      d: 260
    }, {
      t: 'bits',
      n: 12,
      shape: 'spark',
      dist: 110,
      d: 340
    }, {
      t: 'col',
      w: 120,
      h: 420,
      d: 240,
      sky: true,
      soft: true
    }, {
      t: 'ring',
      d: 300,
      r: 3.4
    }]
  },
  metalner: {
    special: [{
      t: 'blade',
      a: -42,
      len: 340,
      w: 10,
      d: 240
    }, {
      t: 'blade',
      a: 42,
      len: 340,
      w: 10,
      d: 310
    }, {
      t: 'ring',
      d: 340,
      r: 3.6
    }, {
      t: 'bits',
      n: 10,
      shape: 'spark',
      dist: 110,
      d: 340
    }],
    allout: [{
      t: 'blade',
      a: 0,
      len: 420,
      w: 18,
      d: 240
    }, {
      t: 'col',
      w: 60,
      h: 440,
      d: 260,
      sky: true
    }, {
      t: 'ring',
      d: 300,
      r: 3.8
    }]
  },
  inari: {
    special: [{
      t: 'bits',
      n: 16,
      shape: 'leaf',
      dist: 140,
      d: 280,
      spin: 1
    }, {
      t: 'bits',
      n: 10,
      shape: 'leaf',
      dist: 80,
      d: 340,
      spin: -1
    }, {
      t: 'ring',
      d: 300,
      r: 3.2
    }],
    allout: [{
      t: 'bits',
      n: 18,
      shape: 'petal',
      dist: 150,
      d: 260,
      spin: 1
    }, {
      t: 'bits',
      n: 12,
      shape: 'petal',
      dist: 90,
      d: 320,
      spin: -1
    }, {
      t: 'ring',
      d: 300,
      r: 3.4,
      flat: .45
    }]
  },
  koinobori: {
    special: [{
      t: 'wave',
      d: 240
    }, {
      t: 'bits',
      n: 12,
      shape: 'drop',
      dist: 140,
      d: 340
    }, {
      t: 'ring',
      d: 340,
      r: 3.2,
      flat: .45
    }],
    allout: [{
      t: 'wave',
      d: 220
    }, {
      t: 'wave',
      d: 380
    }, {
      t: 'bits',
      n: 16,
      shape: 'drop',
      dist: 130,
      d: 300,
      fall: true
    }, {
      t: 'ring',
      d: 420,
      r: 4,
      flat: .45
    }]
  },
  delpiero: {
    special: [{
      t: 'blade',
      a: -40,
      len: 380,
      w: 12,
      d: 240
    }, {
      t: 'blade',
      a: 40,
      len: 380,
      w: 12,
      d: 320
    }, {
      t: 'col',
      w: 40,
      h: 440,
      d: 380,
      sky: true
    }, {
      t: 'ring',
      d: 380,
      r: 3.8
    }],
    allout: [{
      t: 'bits',
      n: 16,
      shape: 'star',
      dist: 150,
      d: 280
    }, {
      t: 'blade',
      a: 0,
      len: 320,
      w: 9,
      d: 300
    }, {
      t: 'blade',
      a: 90,
      len: 320,
      w: 9,
      d: 300
    }, {
      t: 'ring',
      d: 300,
      r: 4
    }]
  },
  dokudoku: {
    special: [{
      t: 'bits',
      n: 12,
      shape: 'heart',
      dist: 130,
      d: 280
    }, {
      t: 'bits',
      n: 10,
      shape: 'drop',
      dist: 100,
      d: 330
    }, {
      t: 'ring',
      d: 300,
      r: 3.4
    }],
    allout: [{
      t: 'bits',
      n: 18,
      shape: 'drop',
      dist: 130,
      d: 260,
      fall: true
    }, {
      t: 'wave',
      d: 300
    }, {
      t: 'ring',
      d: 340,
      r: 3.6,
      flat: .45
    }]
  },
  lamia: {
    special: [{
      t: 'col',
      w: 44,
      h: 440,
      d: 240,
      sky: true,
      x: -54
    }, {
      t: 'col',
      w: 56,
      h: 480,
      d: 280,
      sky: true
    }, {
      t: 'col',
      w: 44,
      h: 440,
      d: 320,
      sky: true,
      x: 54
    }, {
      t: 'ring',
      d: 340,
      r: 3.8
    }, {
      t: 'blade',
      a: 0,
      len: 300,
      w: 7,
      d: 340
    }],
    allout: [{
      t: 'col',
      w: 56,
      h: 380,
      d: 260,
      flame: true,
      x: -52
    }, {
      t: 'col',
      w: 66,
      h: 440,
      d: 240,
      flame: true
    }, {
      t: 'col',
      w: 56,
      h: 380,
      d: 280,
      flame: true,
      x: 52
    }, {
      t: 'bits',
      n: 12,
      shape: 'flame',
      dist: 110,
      d: 320,
      rise: true
    }]
  },
  nyarlathotep: {
    special: [{
      t: 'ring',
      d: 240,
      r: 3.4,
      flat: .45,
      rune: true
    }, {
      t: 'bits',
      n: 14,
      shape: 'star',
      dist: 140,
      d: 300
    }, {
      t: 'col',
      w: 120,
      h: 440,
      d: 300,
      sky: true,
      soft: true
    }],
    allout: [{
      t: 'ring',
      d: 240,
      r: 3.2,
      flat: .45,
      rune: true
    }, {
      t: 'blade',
      a: 90,
      len: 340,
      w: 9,
      d: 300
    }, {
      t: 'bits',
      n: 12,
      shape: 'spark',
      dist: 120,
      d: 300
    }, {
      t: 'bits',
      n: 8,
      shape: 'spark',
      dist: 80,
      d: 360
    }]
  },
  jack: {
    special: [{
      t: 'bits',
      n: 14,
      shape: 'star',
      dist: 140,
      d: 280
    }, {
      t: 'bits',
      n: 12,
      shape: 'flame',
      dist: 110,
      d: 330,
      fall: true
    }, {
      t: 'ring',
      d: 300,
      r: 3.4
    }],
    allout: [{
      t: 'blade',
      a: 0,
      len: 420,
      w: 16,
      d: 240
    }, {
      t: 'bits',
      n: 16,
      shape: 'spark',
      dist: 130,
      d: 260
    }, {
      t: 'wave',
      d: 300
    }, {
      t: 'ring',
      d: 340,
      r: 3.6,
      flat: .45
    }]
  },
  pumpkin: {
    special: [{
      t: 'bits',
      n: 14,
      shape: 'star',
      dist: 140,
      d: 280
    }, {
      t: 'bits',
      n: 12,
      shape: 'flame',
      dist: 110,
      d: 330,
      fall: true
    }, {
      t: 'ring',
      d: 300,
      r: 3.4
    }],
    allout: [{
      t: 'blade',
      a: 0,
      len: 420,
      w: 16,
      d: 240
    }, {
      t: 'bits',
      n: 16,
      shape: 'spark',
      dist: 130,
      d: 260
    }, {
      t: 'wave',
      d: 300
    }, {
      t: 'ring',
      d: 340,
      r: 3.6,
      flat: .45
    }]
  },
  santa: {
    special: [{
      t: 'blade',
      a: -35,
      len: 380,
      w: 12,
      d: 220
    }, {
      t: 'blade',
      a: 35,
      len: 380,
      w: 12,
      d: 280
    }, {
      t: 'bits',
      n: 12,
      shape: 'snow',
      dist: 140,
      d: 300
    }, {
      t: 'ring',
      d: 320,
      r: 3.6,
      void: true
    }],
    allout: [{
      t: 'blade',
      a: 0,
      len: 440,
      w: 16,
      d: 240
    }, {
      t: 'bits',
      n: 10,
      shape: 'gift',
      dist: 140,
      d: 270
    }, {
      t: 'bits',
      n: 12,
      shape: 'snow',
      dist: 120,
      d: 320,
      fall: true
    }, {
      t: 'ring',
      d: 340,
      r: 3.8,
      flat: .45
    }]
  },
  splatter: {
    special: [{
      t: 'blade',
      a: -58,
      len: 440,
      w: 16,
      d: 240
    }, {
      t: 'col',
      w: 44,
      h: 440,
      d: 320,
      sky: true
    }, {
      t: 'bits',
      n: 12,
      shape: 'drop',
      dist: 130,
      d: 340
    }, {
      t: 'ring',
      d: 340,
      r: 3.6
    }],
    allout: [{
      t: 'col',
      w: 60,
      h: 400,
      d: 260,
      flame: true
    }, {
      t: 'bits',
      n: 14,
      shape: 'spark',
      dist: 120,
      d: 300
    }, {
      t: 'ring',
      d: 300,
      r: 3.8,
      flat: .45
    }]
  }
});
const RAID_FX_SHEETS = Object.freeze({
  'aura-dark': {
    src: 'images/fx/raid/aura-dark.webp',
    n: 8,
    w: 112,
    h: 112
  },
  'ice-ring': {
    src: 'images/fx/raid/ice-ring.webp',
    n: 16,
    w: 112,
    h: 112
  },
  'dark-burst': {
    src: 'images/fx/raid/dark-burst.webp',
    n: 13,
    w: 112,
    h: 112
  },
  'blast': {
    src: 'images/fx/raid/blast.webp',
    n: 12,
    w: 112,
    h: 112
  },
  'slash-violet': {
    src: 'images/fx/raid/slash-violet.webp',
    n: 14,
    w: 120,
    h: 144
  },
  'gas': {
    src: 'images/fx/raid/gas.webp',
    n: 16,
    w: 112,
    h: 94
  },
  'bolt-violet': {
    src: 'images/fx/raid/bolt-violet.webp',
    n: 11,
    w: 60,
    h: 124
  }
});
const RAID_FX_SE = Object.freeze({
  punch: 'audio/se-raid-punch.mp3',
  whoosh: 'audio/se-raid-whoosh.mp3',
  slash: 'audio/se-raid-slash.mp3',
  charge: 'audio/se-raid-charge.mp3',
  dark: 'audio/se-raid-dark.mp3',
  ice: 'audio/se-raid-ice.mp3',
  boom: 'audio/se-raid-boom.mp3',
  boomBig: 'audio/se-raid-boom-big.mp3',
  bell: 'audio/se-raid-bell.mp3',
  gong: 'audio/se-raid-gong.mp3',
  gas: 'audio/se-raid-gas.mp3'
});
const RAID_FX_SKILLS = Object.freeze({
  santa: {
    normal: {
      fx: [{
        s: 'aura-dark',
        on: 'boss',
        at: 0.04,
        until: 'release',
        loop: true,
        size: 1.5
      }, {
        s: 'ice-ring',
        on: 'slot',
        at: ['hit', 0.02],
        dur: 0.6,
        size: 1.7
      }],
      se: [['whoosh', 'release'], ['punch', 'hit'], ['ice', ['hit', 0.03]]]
    },
    sweep: {
      fx: [{
        s: 'gas',
        on: 'all',
        at: ['hit', -0.04],
        dur: 0.5,
        size: 1.8,
        stagger: 0.04
      }],
      se: [['gas', ['release', -0.06]]]
    },
    rush: {
      fx: [{
        s: 'blast',
        on: 'hits',
        dur: 0.3,
        size: 1.2
      }],
      se: [['whoosh', 0.12], ['punch', 'hits'], ['boom', 'hit']]
    },
    pierce: {
      fx: [{
        s: 'aura-dark',
        on: 'boss',
        at: 0,
        until: 'release',
        loop: true,
        size: 1.9
      }, {
        s: 'dark-burst',
        on: 'slot',
        at: ['hit', 0.02],
        dur: 0.6,
        size: 2.1
      }],
      se: [['dark', 0.04], ['punch', 'hit'], ['boom', ['hit', 0.02]]]
    },
    special: {
      fx: [{
        s: 'aura-dark',
        on: 'boss',
        at: 0,
        until: 'release',
        loop: true,
        size: 2.3
      }, {
        s: 'slash-violet',
        on: 'slot',
        at: 'hit',
        dur: 0.24,
        size: 1.9,
        rot: -25
      }, {
        s: 'slash-violet',
        on: 'slot',
        at: ['hit', 0.06],
        dur: 0.24,
        size: 1.7,
        rot: 150
      }, {
        s: 'dark-burst',
        on: 'slot',
        at: ['hit', 0.05],
        dur: 0.32,
        size: 2.1
      }],
      se: [['charge', 0.02], ['whoosh', 'release'], ['slash', 'hit'], ['slash', ['hit', 0.06]], ['boom', ['hit', 0.05]]]
    },
    allout: {
      fx: [{
        s: 'aura-dark',
        on: 'boss',
        at: 0,
        until: 'release',
        loop: true,
        size: 2.1
      }, {
        s: 'blast',
        on: 'all',
        at: 'hit',
        dur: 0.45,
        size: 1.7,
        stagger: 0.03
      }, {
        s: 'ice-ring',
        on: 'all',
        at: ['hit', 0.08],
        dur: 0.4,
        size: 1.9,
        stagger: 0.03
      }],
      se: [['bell', 0.04], ['bell', 0.22], ['whoosh', 'release'], ['boomBig', 'hit']]
    },
    roar: {
      fx: [{
        s: 'aura-dark',
        on: 'boss',
        at: 0,
        until: 0.92,
        loop: true,
        size: 2.6
      }, {
        s: 'bolt-violet',
        on: 'all',
        at: 0.3,
        dur: 0.32,
        size: 1.7,
        stagger: 0.09
      }],
      se: [['gong', 0.08], ['dark', 0.32]]
    },
    charge: {
      fx: [{
        s: 'aura-dark',
        on: 'boss',
        at: 0,
        until: 0.95,
        loop: true,
        size: 2.2
      }],
      se: [['charge', 0.02]]
    }
  }
});
const raidFxPreloaded = new Set();
const raidFxPreload = motion => {
  if (!motion || !RAID_FX_SKILLS[motion] || raidFxPreloaded.has(motion)) return;
  raidFxPreloaded.add(motion);
  const used = new Set(),
    sounds = new Set();
  Object.values(RAID_FX_SKILLS[motion]).forEach(spec => {
    (spec.fx || []).forEach(p => used.add(p.s));
    (spec.se || []).forEach(([k]) => sounds.add(k));
  });
  used.forEach(k => {
    const sh = RAID_FX_SHEETS[k];
    if (sh && typeof Image === 'function') {
      const im = new Image();
      im.decoding = 'async';
      im.src = sh.src;
    }
  });
  sounds.forEach(k => {
    if (RAID_FX_SE[k] && typeof Audio_ !== 'undefined' && Audio_.preloadSE) Audio_.preloadSE(RAID_FX_SE[k]);
  });
};
const raidFxFrac = (at, hit) => {
  const [base, add] = Array.isArray(at) ? at : [at, 0];
  const b = base === 'hit' ? hit : base === 'release' ? Math.max(0, hit - 0.16) : Number.isFinite(base) ? base : 0;
  return Math.max(0, b + (Number.isFinite(add) ? add : 0));
};
const RaidFxSprite = ({
  k,
  x,
  y,
  size,
  delay,
  dur,
  loop,
  rot
}) => {
  const sh = RAID_FX_SHEETS[k];
  if (!sh) return null;
  const w = Math.round(size),
    h = Math.round(size * sh.h / sh.w);
  const frameMs = loop ? Math.max(320, sh.n * 60) : dur;
  return React.createElement("i", {
    "data-rfx": k,
    "data-rfx-loop": loop ? 'true' : undefined,
    style: {
      left: Math.round(x),
      top: Math.round(y),
      width: w,
      height: h,
      marginLeft: -Math.round(w / 2),
      marginTop: -Math.round(h / 2),
      '--rfx-n': sh.n,
      '--rfx-rot': `${rot || 0}deg`,
      animationDelay: `${Math.round(delay)}ms`,
      animationDuration: `${Math.round(dur)}ms`
    }
  }, React.createElement("b", {
    style: {
      backgroundImage: `url("${sh.src}")`,
      '--rfx-end': `${Math.round(sh.n / Math.max(1, sh.n - 1) * 10000) / 100}%`,
      animationDelay: `${Math.round(delay)}ms`,
      animationDuration: `${Math.round(frameMs)}ms`
    }
  }));
};
const RAID_FX_CSS = `
[data-rfx]{position:absolute;display:block;overflow:hidden;opacity:0;pointer-events:none;contain:layout paint;transform:rotate(var(--rfx-rot,0deg));animation-name:rfxShow;animation-timing-function:linear;animation-fill-mode:forwards}
[data-rfx-loop]{animation-name:rfxShowLoop}
[data-rfx]>b{display:block;width:100%;height:100%;background-repeat:no-repeat;background-size:calc(100% * var(--rfx-n)) 100%;background-position:0 0;animation-name:rfxStep;animation-timing-function:steps(var(--rfx-n));animation-fill-mode:both}
[data-rfx-loop]>b{animation-iteration-count:infinite}
@keyframes rfxStep{from{background-position:0 0}to{background-position:var(--rfx-end) 0}}
@keyframes rfxShow{0%,92%{opacity:1}100%{opacity:0}}
@keyframes rfxShowLoop{0%{opacity:0}15%,80%{opacity:1}100%{opacity:0}}
@media (prefers-reduced-motion: reduce){[data-rfx]{display:none}}`;
const RaidFxLayer = ({
  spec,
  geo,
  ms,
  hit,
  hits
}) => {
  if (!spec || !geo) return null;
  const out = [React.createElement("style", {
    key: "css"
  }, RAID_FX_CSS)];
  (spec.fx || []).forEach((p, pi) => {
    const dur = frac => Math.max(180, ms * frac);
    if (p.on === 'boss') {
      const from = raidFxFrac(p.at, hit),
        until = raidFxFrac(p.until != null ? p.until : 'release', hit);
      if (until <= from) return;
      out.push(React.createElement(RaidFxSprite, {
        key: `b${pi}`,
        k: p.s,
        x: geo.sx,
        y: geo.sy + geo.sr * 0.35,
        size: geo.sr * 2 * (p.size || 1),
        delay: ms * from,
        dur: ms * (until - from),
        loop: !!p.loop,
        rot: p.rot
      }));
      return;
    }
    const targets = p.on === 'all' ? geo.all.length ? geo.all : geo.slots : geo.slots;
    const times = p.on === 'hits' ? hits : [raidFxFrac(p.at, hit)];
    targets.forEach((t, ti) => times.forEach((f, hi) => {
      const size = Math.min(t.w, t.h * 1.6) * (p.size || 1);
      const delay = ms * (f + (p.stagger || 0) * ti);
      out.push(React.createElement(RaidFxSprite, {
        key: `${pi}-${ti}-${hi}`,
        k: p.s,
        x: t.x,
        y: t.y,
        size: size,
        delay: delay,
        dur: dur(p.dur || 0.4),
        rot: p.rot
      }));
    }));
  });
  return out;
};
const SANTA_FX_CSS = `
[data-sfx]{position:absolute;display:block;pointer-events:none;opacity:0;animation-fill-mode:both;will-change:transform,opacity}
[data-sfx="dash"]{height:var(--h,18px);margin-top:calc(var(--h,18px) / -2);transform-origin:0 50%;transform:rotate(var(--ang)) scaleX(0);border-radius:999px;
  background:linear-gradient(90deg,rgba(126,34,206,0),rgba(168,85,247,.55) 45%,rgba(233,213,255,.95) 85%,#fff);animation-name:sfxDash;animation-timing-function:cubic-bezier(.2,.7,.3,1)}
@keyframes sfxDash{0%{opacity:0;transform:rotate(var(--ang)) scaleX(0)}20%{opacity:var(--o,1)}55%{opacity:var(--o,1);transform:rotate(var(--ang)) scaleX(1)}100%{opacity:0;transform:rotate(var(--ang)) scaleX(1)}}
[data-sfx="dash"][data-stay]{animation-name:sfxDashStay}
@keyframes sfxDashStay{0%{opacity:0;transform:rotate(var(--ang)) scaleX(0)}12%{opacity:var(--o,1)}25%{opacity:var(--o,1);transform:rotate(var(--ang)) scaleX(1) scaleY(1)}70%{opacity:calc(var(--o,1) * .75);transform:rotate(var(--ang)) scaleX(1) scaleY(.45)}100%{opacity:0;transform:rotate(var(--ang)) scaleX(1) scaleY(.15)}}
[data-sfx="arc"]{width:var(--s);height:var(--s);margin:calc(var(--s) / -2) 0 0 calc(var(--s) / -2);border-radius:50%;border:calc(var(--s) * .07) solid transparent;border-top-color:rgba(192,132,252,.9);
  animation-name:sfxArc;animation-timing-function:cubic-bezier(.15,.8,.3,1)}
[data-sfx="arc"]::after{content:'';position:absolute;inset:calc(var(--s) * .02);border-radius:50%;border:calc(var(--s) * .025) solid transparent;border-top-color:#fff}
@keyframes sfxArc{0%{opacity:0;transform:scaleX(var(--fx,1)) rotate(var(--a0)) scale(.8)}15%{opacity:1}70%{opacity:1;transform:scaleX(var(--fx,1)) rotate(var(--a1)) scale(1)}100%{opacity:0;transform:scaleX(var(--fx,1)) rotate(calc(var(--a1) + 12deg)) scale(1.05)}}
[data-sfx="lines"]{width:0;height:0;transform:rotate(var(--ang));opacity:1}
[data-sfx="lines"]>b{position:absolute;left:0;height:2px;border-radius:2px;background:linear-gradient(90deg,rgba(255,255,255,0),#fff);opacity:0;animation:sfxLine var(--d) linear both;animation-delay:inherit}
@keyframes sfxLine{0%{opacity:0;transform:translateX(-90px)}30%{opacity:.95}100%{opacity:0;transform:translateX(30px)}}
[data-sfx="spark"]{width:7px;height:7px;margin:-3.5px 0 0 -3.5px;border-radius:50%;background:#fff;box-shadow:0 0 6px 2px var(--c,rgba(192,132,252,.9));animation-name:sfxSpark;animation-timing-function:cubic-bezier(.1,.8,.3,1)}
@keyframes sfxSpark{0%{opacity:1;transform:translate(0,0) scale(1)}70%{opacity:1}100%{opacity:0;transform:translate(var(--tx),var(--ty)) scale(.3)}}
[data-sfx="sweep"]{left:0;width:100%;height:var(--h,44px);margin-top:calc(var(--h,44px) / -2);
  background:linear-gradient(90deg,rgba(126,34,206,0),rgba(168,85,247,.5) 60%,rgba(243,232,255,.95) 92%,rgba(255,255,255,0));animation-name:sfxSweep;animation-timing-function:cubic-bezier(.5,0,.5,1)}
@keyframes sfxSweep{0%{opacity:0;transform:translateX(-110%) scaleY(.6)}15%{opacity:var(--o,1)}70%{opacity:var(--o,1);transform:translateX(30%) scaleY(1)}100%{opacity:0;transform:translateX(110%) scaleY(.8)}}
[data-sfx="streak"]{top:-20%;width:3px;height:34vh;border-radius:3px;background:linear-gradient(180deg,rgba(168,85,247,0),rgba(216,180,254,.8) 70%,#fff);animation-name:sfxStreak;animation-timing-function:cubic-bezier(.4,0,1,1)}
@keyframes sfxStreak{0%{opacity:0;transform:rotate(20deg) translateY(-10vh)}20%{opacity:1}100%{opacity:0;transform:rotate(20deg) translateY(110vh)}}
[data-sfx="pulse"]{width:var(--s);height:var(--s);margin:calc(var(--s) / -2) 0 0 calc(var(--s) / -2);border-radius:50%;
  background:radial-gradient(circle,rgba(243,232,255,.75) 0 12%,rgba(168,85,247,.45) 38%,rgba(88,28,135,0) 70%);animation-name:sfxPulse;animation-timing-function:ease-in-out}
@keyframes sfxPulse{0%{opacity:0;transform:scale(.6)}50%{opacity:1;transform:scale(1.05)}100%{opacity:0;transform:scale(.7)}}
[data-sfx="toll"]{width:var(--s);height:var(--s);margin:calc(var(--s) / -2) 0 0 calc(var(--s) / -2);border-radius:50%;border:2px solid rgba(233,213,255,.95);
  box-shadow:0 0 0 6px rgba(126,34,206,.35);animation-name:sfxToll;animation-timing-function:cubic-bezier(.2,.6,.4,1)}
@keyframes sfxToll{0%{opacity:0;transform:scale(.4)}10%{opacity:1}100%{opacity:0;transform:scale(3.2)}}
[data-sfx="pop"]{width:var(--s);height:var(--s);margin:calc(var(--s) / -2) 0 0 calc(var(--s) / -2);border-radius:50%;
  background:radial-gradient(circle,#fff 0 10%,rgba(216,180,254,.95) 20%,rgba(147,51,234,.7) 38%,rgba(88,28,135,0) 62%);animation-name:sfxPop;animation-timing-function:ease-out}
@keyframes sfxPop{0%{opacity:0;transform:scale(.15)}10%,24%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.3)}}
[data-sfx="swirl"]{width:var(--s);height:var(--s);margin:calc(var(--s) / -2) 0 0 calc(var(--s) / -2);border-radius:50%;
  background:repeating-conic-gradient(rgba(59,7,100,.95) 0 26deg,rgba(168,85,247,.7) 34deg,transparent 46deg 90deg);
  -webkit-mask:radial-gradient(circle,transparent 18%,#000 24% 64%,transparent 70%);mask:radial-gradient(circle,transparent 18%,#000 24% 64%,transparent 70%);
  animation-name:sfxSwirl;animation-timing-function:cubic-bezier(.4,0,.7,1)}
@keyframes sfxSwirl{0%{opacity:0;transform:rotate(0) scale(1.15)}18%{opacity:.95}100%{opacity:0;transform:rotate(-320deg) scale(.1)}}
[data-sfx="haze"]{width:var(--s);height:calc(var(--s) * .7);margin:calc(var(--s) * -.35) 0 0 calc(var(--s) / -2);border-radius:50%;
  background:radial-gradient(closest-side,rgba(187,247,208,.55),rgba(74,222,128,.42) 45%,rgba(22,163,74,0));animation-name:sfxHaze;animation-timing-function:cubic-bezier(.2,.6,.4,1)}
@keyframes sfxHaze{0%{opacity:0;transform:scale(.35)}22%{opacity:1;transform:scale(1)}60%{opacity:.6;transform:scale(1.35)}100%{opacity:0;transform:scale(1.7)}}
[data-sfx="wisp"]{width:var(--s);height:calc(var(--s) * .55);margin:calc(var(--s) * -.27) 0 0 calc(var(--s) / -2);border-radius:50%;
  background:radial-gradient(closest-side,rgba(220,252,231,.7),rgba(134,239,172,0));animation-name:sfxWisp;animation-timing-function:ease-out}
@keyframes sfxWisp{0%{opacity:0;transform:translate(0,0) scale(.6)}30%{opacity:.85}100%{opacity:0;transform:translate(var(--tx),var(--ty)) scale(1.4)}}
[data-sfx="ring"]{width:var(--s);height:var(--s);margin:calc(var(--s) / -2) 0 0 calc(var(--s) / -2);border-radius:50%;border:var(--bw,2px) solid #fff;
  box-shadow:0 0 0 calc(var(--bw,2px) * 1.5) rgba(168,85,247,.55);transform:scale(.2)}
[data-sfx="ring"][data-hs="s"]{animation-name:sfxRingS;animation-timing-function:ease-out}
[data-sfx="ring"][data-hs="l"]{animation-name:sfxRingL;animation-timing-function:ease-out}
@keyframes sfxRingS{0%{opacity:1;transform:scale(.2)}10%,16%{opacity:1;transform:scale(.8)}100%{opacity:0;transform:scale(1.35)}}
@keyframes sfxRingL{0%{opacity:1;transform:scale(.2)}14%,34%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.9)}}
[data-sfx="pillar"]{width:var(--s);height:var(--h);margin-left:calc(var(--s) / -2);transform-origin:50% 100%;border-radius:var(--s) var(--s) 4px 4px;
  background:linear-gradient(180deg,rgba(168,85,247,0),rgba(216,180,254,.75) 35%,#fff 88%,rgba(255,255,255,.9));animation-name:sfxPillar;animation-timing-function:cubic-bezier(.2,.8,.3,1)}
@keyframes sfxPillar{0%{opacity:0;transform:scaleY(0) scaleX(1.4)}10%{opacity:1;transform:scaleY(1) scaleX(1)}38%{opacity:1;transform:scaleY(1) scaleX(.9)}100%{opacity:0;transform:scaleY(1) scaleX(.15)}}
[data-sfx="rise"]{width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:#f5f3ff;box-shadow:0 0 6px 2px rgba(168,85,247,.95);animation-name:sfxRise;animation-timing-function:cubic-bezier(.2,.7,.4,1)}
@keyframes sfxRise{0%{opacity:0;transform:translate(0,0) scale(1.2)}12%{opacity:1}100%{opacity:0;transform:translate(var(--tx),var(--ty)) scale(.4)}}
[data-sfx="cut"]{width:var(--len);height:0;margin-left:calc(var(--len) / -2);transform:rotate(var(--ang));opacity:1}
[data-sfx="cut"]>b{position:absolute;left:0;width:100%;height:4px;margin-top:-2px;border-radius:4px;background:linear-gradient(90deg,rgba(255,255,255,0),#fff 20% 80%,rgba(255,255,255,0));
  box-shadow:0 0 8px 2px rgba(192,132,252,.95);opacity:0;animation:sfxCut var(--d) cubic-bezier(.3,.7,.4,1) both;animation-delay:var(--dl)}
[data-sfx="cut"]>b+b{--dir:1}
[data-sfx="cut"]>b:first-child{--dir:-1}
@keyframes sfxCut{0%{opacity:0;transform:scaleX(0)}12%{opacity:1;transform:scaleX(1)}46%{opacity:1;transform:scaleX(1) translateY(0)}100%{opacity:0;transform:scaleX(1.05) translateY(calc(var(--dir) * 11px)) scaleY(.4)}}
[data-sfx="gap"]{width:var(--len);height:14px;margin:-7px 0 0 calc(var(--len) / -2);border-radius:50%;
  background:radial-gradient(closest-side,rgba(59,7,100,.95),rgba(126,34,206,.6) 55%,rgba(126,34,206,0));transform:rotate(var(--ang)) scaleY(0);animation-name:sfxGap;animation-timing-function:ease-out}
@keyframes sfxGap{0%,40%{opacity:0;transform:rotate(var(--ang)) scaleY(0)}55%{opacity:1;transform:rotate(var(--ang)) scaleY(1)}100%{opacity:0;transform:rotate(var(--ang)) scaleY(1.8)}}
[data-sfx="glow"]{width:var(--s);height:var(--s);margin:calc(var(--s) / -2) 0 0 calc(var(--s) / -2);border-radius:50%;
  background:radial-gradient(circle,rgba(255,255,255,.85) 0 12%,rgba(233,213,255,.55) 30%,rgba(168,85,247,0) 64%);animation-name:sfxGlow;animation-timing-function:ease-out}
@keyframes sfxGlow{0%{opacity:0;transform:scale(.4)}14%,30%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.2)}}
[data-sfx="bolt"],[data-sfx="zap"]{overflow:visible;animation-name:sfxFlicker;animation-timing-function:steps(1,end)}
[data-sfx="bolt"] polyline,[data-sfx="zap"] polyline{fill:none;stroke-linecap:round;stroke-linejoin:round}
[data-sfx="bolt"] polyline{stroke:#fff;stroke-width:4;filter:drop-shadow(0 0 5px rgba(192,132,252,1))}
[data-sfx="zap"] polyline{stroke:#ede9fe;stroke-width:2;filter:drop-shadow(0 0 3px rgba(167,139,250,1))}
@keyframes sfxFlicker{0%{opacity:1}14%{opacity:.15}24%{opacity:1}42%{opacity:.25}54%{opacity:.95}72%{opacity:.1}84%{opacity:.6}100%{opacity:0}}
@media (prefers-reduced-motion: reduce){[data-sfx]{display:none}}`;
const TACTICS_SANTA_HIT_SHAKE = Object.freeze({
  normal: 'small',
  sweep: 'none',
  rush: 'small',
  pierce: 'small',
  special: 'big',
  allout: 'big',
  roar: 'small',
  charge: 'none',
  pierceCharge: 'none',
  regen: 'none'
});
const tacticsEnemyHitShake = (enemyId, skill) => {
  const motion = enemyId ? TACTICS_ENEMY_MOTIONS[enemyId] : null;
  return motion === 'santa' ? TACTICS_SANTA_HIT_SHAKE[skill] || 'none' : null;
};
const santaZig = (x0, y0, x1, y1, n, amp, seed) => {
  const pts = [];
  for (let k = 0; k <= n; k++) {
    const f = k / n,
      j = k === 0 || k === n ? 0 : ((k + seed) * 47 % 19 / 19 - 0.5) * 2 * amp;
    const dx = x1 - x0,
      dy = y1 - y0,
      L = Math.hypot(dx, dy) || 1;
    pts.push(`${Math.round(x0 + dx * f - dy / L * j)},${Math.round(y0 + dy * f + dx / L * j)}`);
  }
  return pts.join(' ');
};
const SantaFxLayer = ({
  skill,
  geo,
  ms,
  hit,
  hits,
  rich,
  afterMovie
}) => {
  if (!geo) return null;
  const {
    sx,
    sy,
    sr
  } = geo;
  const out = [React.createElement("style", {
    key: "css"
  }, SANTA_FX_CSS)];
  const t0 = f => `${Math.round(ms * Math.max(0, f))}ms`;
  const d = (f, min) => `${Math.max(min || 160, Math.round(ms * f))}ms`;
  const size = t => Math.min(t.w, t.h * 1.6);
  const toward = t => {
    const dx = t.x - sx,
      dy = t.y - sy;
    return {
      len: Math.hypot(dx, dy),
      ang: Math.atan2(dy, dx) * 180 / Math.PI
    };
  };
  const sparks = (key, t, f, n, r0, c, dur) => {
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2 + f * 7,
        r = r0 * (0.7 + k % 3 * 0.18);
      out.push(React.createElement("i", {
        key: `${key}p${k}`,
        "data-sfx": "spark",
        style: {
          left: t.x,
          top: t.y,
          '--c': c,
          '--tx': `${Math.round(Math.cos(a) * r)}px`,
          '--ty': `${Math.round(Math.sin(a) * r)}px`,
          animationDelay: t0(f),
          animationDuration: dur
        }
      }));
    }
  };
  const dash = (key, t, f, h, stay) => {
    if (afterMovie && !stay) return;
    const {
      len,
      ang
    } = toward(t);
    const bands = rich ? [[0, 0, 1], [0.025, -h * 0.6, 0.45], [0.05, h * 0.6, 0.3]] : [[0, 0, 1]];
    bands.forEach(([lag, off, o], bi) => {
      out.push(React.createElement("i", {
        key: `${key}d${bi}`,
        "data-sfx": "dash",
        "data-stay": stay ? 'true' : undefined,
        style: {
          left: sx,
          top: sy + off,
          width: Math.round(len),
          '--ang': `${ang}deg`,
          '--h': `${Math.round(bi ? h * 0.55 : h)}px`,
          '--o': o,
          animationDelay: t0(f + lag),
          animationDuration: stay ? d(0.55, 520) : d(0.15, 180)
        }
      }));
    });
  };
  const slots = geo.slots;
  if (skill === 'normal') {
    slots.forEach((t, ti) => {
      const s = size(t);
      out.push(React.createElement("i", {
        key: `n${ti}p`,
        "data-sfx": "pop",
        style: {
          left: t.x,
          top: t.y,
          '--s': `${Math.round(s * 0.75)}px`,
          animationDelay: t0(hit),
          animationDuration: d(0.22, 220)
        }
      }));
      out.push(React.createElement("i", {
        key: `n${ti}w`,
        "data-sfx": "swirl",
        style: {
          left: t.x,
          top: t.y,
          '--s': `${Math.round(s * 1.15)}px`,
          animationDelay: t0(hit + 0.04),
          animationDuration: d(0.42, 360)
        }
      }));
      if (rich) sparks(`n${ti}`, t, hit, 4, s * 0.38, 'rgba(147,51,234,.95)', d(0.16, 180));
    });
  } else if (skill === 'sweep') {
    const all = geo.all.length ? geo.all : slots;
    all.forEach((t, ti) => {
      const s = Math.max(t.w, t.h) * 1.7,
        f = hit + 0.1 + ti * 0.04;
      out.push(React.createElement("i", {
        key: `g${ti}h`,
        "data-sfx": "haze",
        style: {
          left: t.x,
          top: t.y,
          '--s': `${Math.round(s)}px`,
          animationDelay: t0(f),
          animationDuration: d(0.45, 400)
        }
      }));
      if (rich) [[-1, -1], [1, -1.2], [0.2, -1.6]].forEach(([ux, uy], k) => out.push(React.createElement("i", {
        key: `g${ti}w${k}`,
        "data-sfx": "wisp",
        style: {
          left: t.x + ux * s * 0.18,
          top: t.y,
          '--s': `${Math.round(s * 0.45)}px`,
          '--tx': `${Math.round(ux * s * 0.35)}px`,
          '--ty': `${Math.round(uy * s * 0.3)}px`,
          animationDelay: t0(f + 0.12 + k * 0.03),
          animationDuration: d(0.32, 320)
        }
      })));
    });
  } else if (skill === 'rush') {
    const arcs = [{
      a0: -170,
      a1: -20,
      fx: 1,
      k: 1.25
    }, {
      a0: -170,
      a1: -20,
      fx: -1,
      k: 1.25
    }, {
      a0: -135,
      a1: 25,
      fx: 1,
      k: 1.6
    }];
    slots.forEach((t, ti) => hits.forEach((h, k) => {
      const key = `r${ti}-${k}`,
        arc = arcs[k] || arcs[0],
        last = k === hits.length - 1,
        s = size(t);
      dash(key, t, h - 0.12, 16);
      out.push(React.createElement("i", {
        key: `${key}a`,
        "data-sfx": "arc",
        style: {
          left: t.x,
          top: t.y - s * 0.1,
          '--s': `${Math.round(s * arc.k)}px`,
          '--a0': `${arc.a0}deg`,
          '--a1': `${arc.a1}deg`,
          '--fx': arc.fx,
          animationDelay: t0(h - 0.06),
          animationDuration: d(0.14, 170)
        }
      }));
      if (rich) {
        const {
          ang
        } = toward(t);
        out.push(React.createElement("i", {
          key: `${key}l`,
          "data-sfx": "lines",
          style: {
            left: t.x,
            top: t.y,
            '--ang': `${ang}deg`,
            '--d': d(0.16, 180),
            animationDelay: t0(h - 0.07)
          }
        }, [-30, -14, 0, 15, 28].map((y, j) => React.createElement("b", {
          key: j,
          style: {
            top: y,
            width: 50 + j * 23 % 40
          }
        }))));
      }
      if (!last) {
        out.push(React.createElement("i", {
          key: `${key}r`,
          "data-sfx": "ring",
          "data-hs": "s",
          style: {
            left: t.x + (k ? 10 : -10),
            top: t.y + 6,
            '--s': `${Math.round(s * 0.55)}px`,
            '--bw': '2px',
            animationDelay: t0(h),
            animationDuration: d(0.16, 180)
          }
        }));
      } else {
        out.push(React.createElement("i", {
          key: `${key}g`,
          "data-sfx": "glow",
          style: {
            left: t.x,
            top: t.y,
            '--s': `${Math.round(s * 1.1)}px`,
            animationDelay: t0(h),
            animationDuration: d(0.26, 260)
          }
        }));
        out.push(React.createElement("i", {
          key: `${key}r`,
          "data-sfx": "ring",
          "data-hs": "l",
          style: {
            left: t.x,
            top: t.y,
            '--s': `${Math.round(s * 1.3)}px`,
            '--bw': '4px',
            animationDelay: t0(h),
            animationDuration: d(0.32, 320)
          }
        }));
        out.push(React.createElement("i", {
          key: `${key}r2`,
          "data-sfx": "ring",
          "data-hs": "l",
          style: {
            left: t.x,
            top: t.y,
            '--s': `${Math.round(s * 0.9)}px`,
            '--bw': '2px',
            animationDelay: t0(h + 0.05),
            animationDuration: d(0.3, 300)
          }
        }));
        if (rich) sparks(key, t, h, 8, s * 0.7, 'rgba(192,132,252,.9)', d(0.24, 240));
      }
    }));
  } else if (skill === 'pierce') {
    slots.forEach((t, ti) => {
      const s = size(t),
        top = Math.max(0, t.y - geo.vh * 0.45);
      out.push(React.createElement("i", {
        key: `p${ti}c`,
        "data-sfx": "pillar",
        style: {
          left: t.x,
          top,
          '--s': `${Math.round(s * 0.42)}px`,
          '--h': `${Math.round(t.y + s * 0.2 - top)}px`,
          animationDelay: t0(hit - 0.02),
          animationDuration: d(0.3, 300)
        }
      }));
      out.push(React.createElement("i", {
        key: `p${ti}g`,
        "data-sfx": "glow",
        style: {
          left: t.x,
          top: t.y + s * 0.15,
          '--s': `${Math.round(s * 0.8)}px`,
          animationDelay: t0(hit),
          animationDuration: d(0.24, 240)
        }
      }));
      const n = rich ? 10 : 5;
      for (let k = 0; k < n; k++) {
        const ux = (k * 37 % 21 / 21 - 0.5) * s * 0.9;
        out.push(React.createElement("i", {
          key: `p${ti}u${k}`,
          "data-sfx": "rise",
          style: {
            left: t.x + ux * 0.3,
            top: t.y + s * 0.15,
            '--tx': `${Math.round(ux)}px`,
            '--ty': `${-Math.round(s * (0.6 + k * 13 % 7 / 10))}px`,
            animationDelay: t0(hit + 0.02 + k % 4 * 0.025),
            animationDuration: d(0.3, 320)
          }
        }));
      }
    });
  } else if (skill === 'special') {
    if (!afterMovie) [0, 1, 2, 3, 4, 5, 6].forEach(k => out.push(React.createElement("i", {
      key: `st${k}`,
      "data-sfx": "streak",
      style: {
        left: `${10 + k * 31 % 84}%`,
        animationDelay: t0(0.2 + k * 0.06),
        animationDuration: d(0.3, 320)
      }
    })));
    slots.forEach((t, ti) => [[-28, 0], [32, 0.06]].forEach(([ang, lag], k) => {
      const len = Math.round(size(t) * 1.5),
        dur = d(0.3, 360);
      out.push(React.createElement("i", {
        key: `sp${ti}gap${k}`,
        "data-sfx": "gap",
        style: {
          left: t.x,
          top: t.y,
          '--len': `${len}px`,
          '--ang': `${ang}deg`,
          animationDelay: t0(hit + lag),
          animationDuration: dur
        }
      }));
      out.push(React.createElement("i", {
        key: `sp${ti}c${k}`,
        "data-sfx": "cut",
        style: {
          left: t.x,
          top: t.y,
          '--len': `${len}px`,
          '--ang': `${ang}deg`,
          '--d': dur,
          '--dl': t0(hit + lag)
        }
      }, React.createElement("b", null), React.createElement("b", null)));
    }));
  } else if (skill === 'allout') {
    const all = geo.all.length ? geo.all : slots;
    all.forEach((t, ti) => {
      const s = size(t),
        f = hit + 0.03 * ti;
      dash(`x${ti}`, t, hit - 0.14 + 0.03 * ti, 30, true);
      out.push(React.createElement("i", {
        key: `x${ti}g`,
        "data-sfx": "glow",
        style: {
          left: t.x,
          top: t.y,
          '--s': `${Math.round(s * 0.9)}px`,
          animationDelay: t0(f),
          animationDuration: d(0.26, 280)
        }
      }));
      sparks(`x${ti}a`, t, f, rich ? 10 : 5, s * 0.85, 'rgba(244,114,182,.9)', d(0.3, 300));
      if (rich) sparks(`x${ti}b`, t, f + 0.04, 6, s * 0.5, 'rgba(192,132,252,.9)', d(0.24, 260));
    });
    if (all.length) {
      const y = all.reduce((a, t) => a + t.y, 0) / all.length;
      const lanes = rich ? [[0, 1, 56], [0.035, 0.5, 34], [0.07, 0.28, 22]] : [[0, 1, 56]];
      lanes.forEach(([lag, o, h], li) => out.push(React.createElement("i", {
        key: `xs${li}`,
        "data-sfx": "sweep",
        style: {
          top: y + (li ? li % 2 ? -20 : 20 : 0),
          '--h': `${h}px`,
          '--o': o,
          animationDelay: t0(hit - 0.08 + lag),
          animationDuration: d(0.22, 240)
        }
      })));
    }
  } else if (skill === 'roar') {
    [0.08, 0.3, 0.52].forEach((f, k) => out.push(React.createElement("i", {
      key: `tl${k}`,
      "data-sfx": "toll",
      style: {
        left: sx,
        top: sy,
        '--s': `${Math.round(sr * 1.6)}px`,
        animationDelay: t0(f),
        animationDuration: d(0.4, 420)
      }
    })));
    const all = geo.all.length ? geo.all : slots;
    all.forEach((t, ti) => {
      const s = size(t),
        f = 0.3 + 0.09 * ti,
        W = Math.round(s * 1.6),
        H = Math.round(s * 1.2);
      if (!rich) {
        const top = Math.max(0, t.y - geo.vh * 0.4),
          h = Math.round(t.y - top);
        out.push(React.createElement("svg", {
          key: `rb${ti}`,
          "data-sfx": "bolt",
          width: 60,
          height: h,
          viewBox: `0 0 60 ${h}`,
          style: {
            left: t.x - 30,
            top,
            animationDelay: t0(f),
            animationDuration: d(0.22, 220)
          }
        }, React.createElement("polyline", {
          points: santaZig(30, 0, 30, h, 7, 14, ti)
        })));
      }
      out.push(React.createElement("svg", {
        key: `rz${ti}`,
        "data-sfx": "zap",
        width: W,
        height: H,
        viewBox: `0 0 ${W} ${H}`,
        style: {
          left: t.x - W / 2,
          top: t.y - H / 2,
          animationDelay: t0(f + 0.02),
          animationDuration: d(0.34, 340)
        }
      }, [[0.5, 0.5, 0.05, 0.3], [0.5, 0.5, 0.95, 0.4], [0.5, 0.5, 0.2, 0.95], [0.5, 0.5, 0.85, 0.9]].slice(0, rich ? 4 : 2).map(([ax, ay, bx, by], k) => React.createElement("polyline", {
        key: k,
        points: santaZig(ax * W, ay * H, bx * W, by * H, 5, 7, ti * 3 + k)
      }))));
      out.push(React.createElement("i", {
        key: `rg${ti}`,
        "data-sfx": "glow",
        style: {
          left: t.x,
          top: t.y,
          '--s': `${Math.round(s * 0.7)}px`,
          animationDelay: t0(f),
          animationDuration: d(0.18, 200)
        }
      }));
    });
  }
  if (!afterMovie && (skill === 'charge' || skill === 'pierce' || skill === 'special')) {
    const until = skill === 'charge' ? 0.9 : Math.max(0.1, hit - 0.16);
    const n = Math.max(1, Math.min(4, Math.round(until / 0.22)));
    for (let k = 0; k < n; k++) out.push(React.createElement("i", {
      key: `pl${k}`,
      "data-sfx": "pulse",
      style: {
        left: sx,
        top: sy,
        '--s': `${Math.round(sr * 2.4)}px`,
        animationDelay: t0(until / n * k),
        animationDuration: d(until / n, 220)
      }
    }));
  }
  return out;
};
const TacticsEnemyStageFx = ({
  fx,
  motion,
  isMoo,
  enemyId,
  skillLabel,
  lite = false,
  raidFxOff = false
}) => {
  const [geo, setGeo] = useState(null);
  React.useLayoutEffect(() => {
    if (!fx || !fx.skill || !motion) {
      setGeo(null);
      return;
    }
    const src = document.querySelector(isMoo ? '[data-moo-stage]' : '[data-enemy-ring]');
    if (!src) {
      setGeo(null);
      return;
    }
    const r = src.getBoundingClientRect();
    const box = el => {
      const b = el.getBoundingClientRect();
      return {
        x: b.left + b.width / 2,
        y: b.top + b.height / 2,
        w: b.width,
        h: b.height
      };
    };
    const slots = (Array.isArray(fx.targets) ? fx.targets : []).map(i => {
      const el = document.querySelector(`[data-tactics-look] [data-slot-index="${i}"]`);
      return el ? {
        i,
        ...box(el)
      } : null;
    }).filter(Boolean);
    const all = [...document.querySelectorAll('[data-tactics-look] [data-slot-index]')].map(box);
    setGeo({
      sx: r.left + r.width / 2,
      sy: r.top + r.height * (isMoo ? 0.42 : 0.5),
      sr: Math.min(r.width, r.height) / (isMoo ? 3 : 2),
      slots,
      all,
      vw: window.innerWidth || 390,
      vh: window.innerHeight || 844
    });
  }, [fx, motion, isMoo]);
  React.useEffect(() => {
    raidFxPreload(motion);
  }, [motion]);
  React.useEffect(() => {
    const spec = fx && fx.skill && motion && RAID_FX_SKILLS[motion] ? RAID_FX_SKILLS[motion][fx.skill] : null;
    if (!spec || !spec.se || fx.afterMovie || typeof Audio_ === 'undefined' || !Audio_.playSeFile) return undefined;
    const ms = Number.isFinite(fx.ms) && fx.ms > 0 ? fx.ms : tacticsEnemyMotionMs(enemyId, fx.skill, 1000);
    const hit = tacticsEnemyHitFrac(enemyId, fx.skill);
    const hits = fx.skill === 'rush' ? [hit - 0.4, hit - 0.2, hit] : [hit];
    const timers = [];
    spec.se.forEach(([k, at]) => {
      const src = RAID_FX_SE[k];
      if (!src) return;
      (at === 'hits' ? hits : [raidFxFrac(at, hit)]).forEach(f => {
        timers.push(setTimeout(() => {
          try {
            Audio_.playSeFile(src);
          } catch (e) {}
        }, Math.round(ms * Math.max(0, f))));
      });
    });
    return () => timers.forEach(clearTimeout);
  }, [fx, motion, enemyId]);
  if (!fx || !fx.skill || !motion || !geo) return null;
  const skill = fx.skill;
  const ms = Number.isFinite(fx.ms) && fx.ms > 0 ? fx.ms : tacticsEnemyMotionMs(enemyId, skill, 1000);
  const afterMovie = !!fx.afterMovie;
  const hit = afterMovie ? 0.12 : tacticsEnemyHitFrac(enemyId, skill);
  const look = TACTICS_ENEMY_STRIKE_LOOK[motion] || {};
  const spec = TACTICS_ENEMY_MOTION_SETS[motion] ? TACTICS_ENEMY_MOTION_SETS[motion].skills[skill] : null;
  const strikes = !TACTICS_ENEMY_NO_STRIKE_SKILLS.includes(skill);
  const hits = skill === 'rush' ? [hit - 0.4, hit - 0.2, hit] : [hit];
  const trail = skill === 'pierce' ? 'beam' : skill === 'sweep' && !isMoo ? 'wave' : look.trail || 'orb';
  const shotRaw = spec && spec[3] === 'shoot' ? spec[2] : isMoo && skill === 'sweep' ? '👊' : look.shot || null;
  const renewFx = typeof battleFxRenewOn === 'function' && battleFxRenewOn();
  const shot = renewFx ? null : shotRaw;
  const big = skill === 'special' || skill === 'allout' || isMoo;
  const santa = motion === 'santa';
  const raidSpec = !lite && !raidFxOff && !afterMovie && RAID_FX_SKILLS[motion] ? RAID_FX_SKILLS[motion][skill] || null : null;
  const at = frac => `${Math.round(ms * Math.max(0, frac))}ms`;
  const {
    sx,
    sy,
    sr
  } = geo;
  return ReactDOM.createPortal(React.createElement("div", {
    "data-enemy-stage-fx": true,
    "data-enemy-motion": motion,
    "data-stage-skill": skill,
    "data-stage-moo": isMoo ? 'true' : undefined,
    className: "fixed inset-0 pointer-events-none overflow-hidden",
    style: {
      zIndex: 64000,
      '--em-dur': `${ms}ms`,
      '--sx': `${sx}px`,
      '--sy': `${sy}px`
    }
  }, !lite && !afterMovie && (skill === 'special' || isMoo && ['allout', 'charge', 'pierceCharge'].includes(skill) || !isMoo && skill === 'allout') && React.createElement("div", {
    "data-stage-dim": true,
    style: {
      background: `radial-gradient(circle at ${sx}px ${sy}px, transparent ${Math.round(sr * 1.15)}px, rgba(0,0,0,.74) ${Math.round(sr * 1.15 + 110)}px)`
    }
  }), strikes && geo.slots.map(t => hits.map((h, k) => {
    const dx = t.x - sx,
      dy = t.y - sy;
    const len = Math.hypot(dx, dy),
      ang = Math.atan2(dy, dx) * 180 / Math.PI;
    const from = Math.max(0, h - 0.22);
    return React.createElement(React.Fragment, {
      key: `${t.i}-${k}`
    }, !lite && !(santa && (skill === 'rush' || skill === 'allout')) && React.createElement("i", {
      "data-strike": trail,
      "data-big": big ? 'true' : undefined,
      style: {
        left: sx,
        top: sy,
        '--dx': `${dx}px`,
        '--dy': `${dy}px`,
        '--len': `${len}px`,
        '--ang': `${ang}deg`,
        animationDelay: at(from),
        animationDuration: at(h - from + 0.08)
      }
    }, trail === 'orb' && shot ? shot : null), !(santa && !lite) && React.createElement("i", {
      "data-impact": look.impact || 'burst',
      "data-big": big ? 'true' : undefined,
      style: {
        left: t.x,
        top: t.y,
        '--w': `${Math.round(Math.min(t.w, t.h * 1.6))}px`,
        animationDelay: at(h),
        animationDuration: `${Math.max(280, Math.round(ms * 0.36))}ms`
      }
    }, renewFx ? null : look.mark || null));
  })), !isMoo && !lite && !afterMovie && TACTICS_ENEMY_BANNER_SKILLS.includes(skill) && skillLabel && React.createElement("div", {
    "data-enemy-banner": skill
  }, React.createElement("div", {
    "data-enemy-banner-band": true
  }, React.createElement("span", {
    "data-enemy-banner-tag": true
  }, skill === 'special' ? '必殺技' : skill === 'allout' ? '全体攻撃' : skill === 'pierce' ? '貫通' : '連撃'), React.createElement("span", {
    "data-enemy-banner-name": true,
    style: {
      fontSize: `${Math.max(18, Math.min(34, Math.floor(260 / Math.max(1, String(skillLabel).length))))}px`
    }
  }, skillLabel))), !isMoo && !lite && TACTICS_ENEMY_FLASH_SKILLS.includes(skill) && React.createElement("div", {
    "data-enemy-flash": true,
    style: {
      animationDelay: at(hit)
    }
  }), (!isMoo || santa) && !lite && strikes && (() => {
    const parts = skill === 'pierce' && !isMoo ? TACTICS_ENEMY_PIERCE_FINISH : (TACTICS_ENEMY_FINISH[motion] || {})[skill] || null;
    if (!parts) return null;
    const hitMs = Math.round(ms * hit);
    return geo.slots.map(t => React.createElement("div", {
      key: `fin-${t.i}`,
      className: "spm spm--enemy",
      "data-enemy-finish": `${motion}-${skill}`,
      style: {
        '--spm-c1': 'color-mix(in srgb, rgb(var(--em-c)) 38%, #fff)',
        '--spm-c2': 'rgb(var(--em-c))',
        '--spm-tx': `${Math.round(t.x)}px`,
        '--spm-ty': `${Math.round(t.y)}px`
      }
    }, React.createElement(SpecialFinish, {
      parts: parts,
      offset: Math.max(0, hitMs - 240)
    })));
  })(), isMoo && !afterMovie && TACTICS_MOO_CUTIN_SKILLS.includes(skill) && skillLabel && React.createElement("div", {
    "data-moo-cutin": true
  }, React.createElement("div", {
    "data-moo-cutin-band": true
  }, React.createElement("span", null, skillLabel))), isMoo && !santa && !lite && skill === 'normal' && [0, 1, 2].map(k => React.createElement("i", {
    key: k,
    "data-moo-claw": true,
    style: {
      top: `${46 + k * 7}%`,
      animationDelay: at(0.5 + k * 0.04)
    }
  })), isMoo && !santa && !lite && skill === 'rush' && geo.all.concat(geo.all).map((t, k) => React.createElement("i", {
    key: k,
    "data-impact": "nova",
    "data-big": "true",
    style: {
      left: t.x + k * 37 % 60 - 30,
      top: t.y + k * 23 % 40 - 20,
      '--w': `${Math.round(t.w * 0.8)}px`,
      animationDelay: at(0.25 + k * 0.07),
      animationDuration: '380ms'
    }
  })), isMoo && !santa && !lite && !afterMovie && skill === 'special' && [0, 1, 2, 3, 4, 5, 6, 7].map(k => React.createElement("i", {
    key: k,
    "data-moo-meteor": true,
    style: {
      left: `${8 + k * 29 % 90}%`,
      animationDelay: at(0.18 + k * 0.07)
    }
  }, renewFx ? React.createElement(BattleFxRenewGlyph, {
    emoji: "☄️"
  }) : '☄️')), raidSpec && React.createElement(RaidFxLayer, {
    spec: raidSpec,
    geo: geo,
    ms: ms,
    hit: hit,
    hits: hits
  }), renewFx && !lite && !raidSpec && !afterMovie && strikes && (shotRaw || look.mark) && React.createElement(BattleFxRenewEnemyHit, {
    emoji: shotRaw || look.mark,
    slots: geo.slots,
    ms: ms,
    hit: hit
  }), santa && !lite && React.createElement(SantaFxLayer, {
    skill: skill,
    geo: geo,
    ms: ms,
    hit: hit,
    hits: hits,
    rich: !raidFxOff && !afterMovie,
    afterMovie: afterMovie
  }), santa && !lite && !raidSpec && skill === 'sweep' && geo.all.map((t, k) => React.createElement("i", {
    key: `gas-${k}`,
    "data-santa-gas": true,
    style: {
      left: t.x,
      top: t.y,
      '--w': `${Math.round(Math.max(t.w, t.h) * 1.6)}px`,
      animationDelay: at(0.48 + k * 0.04),
      animationDuration: at(0.52)
    }
  }, React.createElement("b", null), React.createElement("b", null))), isMoo && !santa && !lite && skill === 'allout' && [0, 1, 2].map(k => React.createElement("i", {
    key: k,
    "data-moo-tornado": true,
    style: {
      top: `${44 + k * 14}%`,
      animationDelay: at(0.22 + k * 0.1)
    }
  }, renewFx ? React.createElement(BattleFxRenewGlyph, {
    emoji: "🌪️"
  }) : '🌪️')), isMoo && !santa && !lite && skill === 'roar' && [0, 1, 2, 3, 4, 5].map(k => React.createElement("i", {
    key: k,
    "data-moo-bolt": true,
    style: {
      left: `${6 + k * 41 % 86}%`,
      top: `${8 + k * 53 % 70}%`,
      animationDelay: at(0.18 + k * 0.08)
    }
  }, renewFx ? React.createElement(BattleFxRenewGlyph, {
    emoji: "⚡"
  }) : '⚡')), isMoo && !lite && skill === 'regen' && React.createElement(React.Fragment, null, React.createElement("i", {
    "data-moo-heaven": true
  }), [0, 1, 2, 3, 4, 5].map(k => React.createElement("i", {
    key: k,
    "data-moo-feather": true,
    style: {
      left: `${20 + k * 12}%`,
      animationDelay: at(0.1 + k * 0.08)
    }
  }, renewFx ? React.createElement(BattleFxRenewGlyph, {
    emoji: k % 2 ? '✨' : '🪶'
  }) : k % 2 ? '✨' : '🪶'))), isMoo && !lite && skill === 'charge' && [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => React.createElement("i", {
    key: k,
    "data-moo-gather": true,
    style: {
      '--gx': `${Math.cos(k * 0.63) * 200}px`,
      '--gy': `${Math.sin(k * 0.63) * 200}px`,
      animationDelay: at(k * 0.06)
    }
  })), isMoo && !lite && skill === 'pierceCharge' && geo.all.map((t, k) => React.createElement("i", {
    key: k,
    "data-moo-reticle": true,
    style: {
      left: t.x,
      top: t.y,
      animationDelay: at(0.1 + k * 0.08)
    }
  })), isMoo && ['normal', 'rush', 'pierce', 'special', 'allout', 'roar'].includes(skill) && React.createElement("div", {
    "data-moo-flash": true,
    "data-soft": santa ? 'true' : undefined,
    style: {
      animationDelay: at(skill === 'special' && !afterMovie ? 0.78 : hit)
    }
  }), isMoo && !santa && !lite && TACTICS_MOO_CRACK_SKILLS.includes(skill) && (() => {
    const t = geo.slots[0] || geo.all[0] || {
      x: geo.vw / 2,
      y: geo.vh * 0.6
    };
    return React.createElement("svg", {
      "data-moo-crack": true,
      width: geo.vw,
      height: geo.vh,
      viewBox: `0 0 ${geo.vw} ${geo.vh}`,
      style: {
        animationDelay: at(skill === 'special' && !afterMovie ? 0.78 : hit)
      }
    }, React.createElement("g", {
      transform: `translate(${t.x} ${t.y}) scale(${skill === 'special' || skill === 'allout' ? 1.6 : 1.1})`
    }, TACTICS_CRACK_PATHS.map((d, k) => React.createElement("path", {
      key: k,
      d: d
    }))));
  })()), document.body);
};
const isEnemyDamagePopupText = text => /^(\d[\d,]*!*|合計\s|反射\s*\d|(?:クロス|フル|リベンジ)カウンター\s*\d)/.test(String(text == null ? '' : text));
const enemyFxChipTone = color => String(color || '').split(/\s+/).filter(c => /^text-[a-z]+-\d{2,3}$/.test(c) || /^text-(white|black)$/.test(c)).join(' ') || 'text-white';
const tacticsDiscardGeo = () => {
  if (typeof document === 'undefined') return null;
  const rects = [...document.querySelectorAll('[data-slot-index]')].map(el => el.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0);
  if (rects.length === 0) return null;
  const slotTop = Math.min(...rects.map(r => r.top)) - 6;
  const slotBottom = Math.max(...rects.map(r => r.bottom)) + 6;
  const ring = document.querySelector('[data-enemy-ring],[data-moo-stage]');
  const ringTop = ring ? ring.getBoundingClientRect().top - 24 : 0;
  return {
    enemyTop: Math.max(0, Math.min(ringTop, slotTop - 40)),
    slotTop,
    slotBottom
  };
};
const inTacticsDiscardZone = (x, y) => {
  const g = tacticsDiscardGeo();
  return !!g && y >= g.enemyTop && y < g.slotTop;
};
const BattleStackMarks = ({
  counts,
  side,
  full = 0,
  className = ''
}) => {
  const items = battleStackMarkItems(counts);
  if (!items.length) return null;
  return React.createElement("div", {
    "data-stack-marks": side,
    "data-stack-many": items.length >= 3 ? 'true' : undefined,
    role: "img",
    "aria-label": items.map(it => `${it.label}${it.count}${it.unit === 'T' ? 'ターン' : ''}`).join('、'),
    className: `mh-stack-marks pointer-events-none ${className}`
  }, items.map(it => React.createElement("span", {
    key: it.kind,
    "data-stack-mark": it.kind,
    "data-stack-count": it.count,
    "data-stack-full": full > 0 && it.showZero && it.count >= full ? 'true' : undefined,
    "data-stack-last": it.unit === 'T' && it.count === 1 ? 'true' : undefined,
    className: "mh-stack-mark"
  }, it.img ? React.createElement("img", {
    src: it.img,
    alt: "",
    draggable: false
  }) : React.createElement("i", {
    "aria-hidden": "true"
  }, it.mark), React.createElement("b", null, it.unit === 'T' ? `${it.count}T` : `×${it.count}`))));
};
const exEffectIconOf = e => {
  if (e && e.icon) return e.icon;
  const kind = e && typeof e.key === 'string' && e.key.startsWith('stack:') ? e.key.slice(6) : null;
  const m = kind && typeof BATTLE_STACK_MARKS !== 'undefined' ? BATTLE_STACK_MARKS[kind] : null;
  return m && m.img ? React.createElement("img", {
    src: m.img,
    alt: "",
    className: "inline h-3 w-3 object-contain align-[-2px]",
    draggable: false
  }) : '';
};
const exEffectAmountText = (e, long = false) => {
  if (!e) return '';
  if (e.kind === 'stack' && Number.isFinite(Number(e.count)) && !(e.turnsLeft != null && e.max == null && Number(e.count) === Number(e.turnsLeft))) {
    const c = Math.max(0, Math.floor(Number(e.count)));
    return Number(e.max) > 0 ? `${c}/${Math.floor(Number(e.max))}` : `×${c}`;
  }
  if (e.turnsLeft === 'wave') return long ? 'このWAVE' : 'WAVE中';
  if (e.turnsLeft != null && e.turnsLeft !== '' && Number.isFinite(Number(e.turnsLeft))) return long ? `あと${e.turnsLeft}ターン` : `あと${e.turnsLeft}`;
  return '';
};
const exEffectsShown = items => Array.isArray(items) ? items.filter(e => e && !(e.kind === 'stack' && !(Number(e.count) > 0))) : [];
const EX_EFFECT_TONE = {
  buff: 'bg-emerald-900/90 ring-emerald-300/80 text-emerald-50',
  debuff: 'bg-red-900/90 ring-red-300/80 text-red-50',
  stack: 'bg-violet-900/90 ring-violet-300/80 text-violet-50'
};
const exEffectShortText = e => {
  if (!e) return '';
  const t = exEffectAmountText(e);
  if (t === 'WAVE中') return '';
  const m = /^あと(\d+)$/.exec(t);
  return m ? `${m[1]}T` : t;
};
const ExEffectChips = ({
  items,
  max = 3,
  compact = false,
  fold = false,
  className = ''
}) => {
  const list = exEffectsShown(items);
  if (!list.length) return null;
  if (compact) {
    const tn = e => Number.isFinite(Number(e.turnsLeft)) && e.turnsLeft !== null ? Number(e.turnsLeft) : null;
    const cchip = (e, k, hide) => {
      const txt = exEffectShortText(e),
        icon = exEffectIconOf(e);
      return React.createElement("span", {
        key: e.key,
        "data-ex-effect": e.key,
        "data-ex-effect-kind": e.kind,
        "data-ex-effect-hidden": hide ? 'true' : undefined,
        "data-stack-count": e.kind === 'stack' && Number.isFinite(Number(e.count)) ? Math.floor(Number(e.count)) : undefined,
        "data-ex-turns": tn(e) != null ? tn(e) : undefined,
        "data-ex-from-slot": Number.isInteger(e.fromSlot) ? e.fromSlot : undefined,
        "data-ex-last": tn(e) === 1 ? 'true' : undefined,
        "aria-label": `${e.name}${exEffectAmountText(e, true) ? ` ${exEffectAmountText(e, true)}` : ''}`,
        className: `${hide ? 'hidden' : 'flex'} h-[13px] shrink-0 items-center gap-px rounded px-[3px] text-[10px] font-black leading-none whitespace-nowrap tabular-nums ring-1 ${EX_EFFECT_TONE[e.kind] || EX_EFFECT_TONE.buff}${tn(e) === 1 ? ' ring-2 ring-amber-300' : ''}`
      }, icon ? React.createElement("span", {
        className: "shrink-0"
      }, icon) : null, React.createElement("span", null, txt || (icon ? '' : [...String(e.name || '')].slice(0, 2).join(''))));
    };
    const shownC = fold ? [] : list.slice(0, 2);
    const restC = list.length - shownC.length;
    const moreCls = 'h-[13px] shrink-0 items-center rounded bg-black/70 px-[3px] text-[10px] font-black leading-none text-slate-100 tabular-nums';
    return React.createElement("div", {
      "data-ex-effect-chips": list.length,
      "data-ex-effect-fold": fold ? 'true' : undefined,
      className: `pointer-events-none flex items-center gap-[2px] ${className}`
    }, shownC.map((e, k) => cchip(e, k, false)), !fold && restC > 0 && React.createElement("span", {
      "data-ex-effect-more": true,
      className: `flex ${moreCls}`
    }, "+", restC), list.slice(shownC.length).map(e => cchip(e, -1, true)));
  }
  const limit = compact ? Math.min(max, 2) : max;
  const shown = list.slice(0, limit);
  const more = list.length - shown.length;
  const turnsNum = e => Number.isFinite(Number(e.turnsLeft)) && e.turnsLeft !== null ? Number(e.turnsLeft) : null;
  const chip = (e, hide = false) => React.createElement("span", {
    key: e.key,
    "data-ex-effect": e.key,
    "data-ex-effect-kind": e.kind,
    "data-ex-effect-hidden": hide ? 'true' : undefined,
    "data-stack-count": e.kind === 'stack' && Number.isFinite(Number(e.count)) ? Math.floor(Number(e.count)) : undefined,
    "data-ex-turns": turnsNum(e) != null ? turnsNum(e) : undefined,
    "data-ex-from-slot": Number.isInteger(e.fromSlot) ? e.fromSlot : undefined,
    "data-ex-last": turnsNum(e) === 1 ? 'true' : undefined,
    className: `${hide ? 'hidden' : 'flex'} min-w-0 ${compact ? 'max-w-full text-[8px]' : 'max-w-full text-[9px]'} items-center gap-[2px] rounded-md px-1 py-px font-black leading-tight whitespace-nowrap ring-1 ${EX_EFFECT_TONE[e.kind] || EX_EFFECT_TONE.buff}${turnsNum(e) === 1 ? ' ring-2 ring-amber-300' : ''}`
  }, React.createElement("span", {
    className: "shrink-0"
  }, exEffectIconOf(e)), React.createElement("span", {
    className: "min-w-0 truncate"
  }, e.name), exEffectAmountText(e) && React.createElement("span", {
    className: "shrink-0 tabular-nums opacity-90"
  }, exEffectAmountText(e)));
  const moreChip = more > 0 ? React.createElement("span", {
    "data-ex-effect-more": true,
    className: "shrink-0 rounded-md bg-black/70 px-1 text-[9px] font-black leading-tight text-slate-100"
  }, "+", more) : null;
  return React.createElement("div", {
    "data-ex-effect-chips": list.length,
    className: `pointer-events-none flex ${compact ? 'flex-col-reverse' : 'flex-col'} items-start gap-[2px] ${className}`
  }, compact ? shown.map((e, k) => k === 0 && moreChip ? React.createElement("span", {
    key: e.key,
    className: "flex max-w-full min-w-0 items-center gap-[2px]"
  }, chip(e), moreChip) : chip(e)) : React.createElement(React.Fragment, null, shown.map(e => chip(e)), moreChip), list.slice(limit).map(e => chip(e, true)));
};
const BattleUnitDetailBody = ({
  side,
  status,
  chips = [],
  marks = null,
  debuffs = [],
  exEffects = null
}) => {
  if (!status) return null;
  const stat = (key, label, cls, value, sub) => React.createElement("div", {
    "data-unit-stat": key,
    className: "min-w-0 rounded-lg bg-black/40 px-2 py-1"
  }, React.createElement("div", {
    className: `text-[9px] font-black ${cls}`
  }, label), React.createElement("div", {
    className: "text-[13px] font-mono font-black leading-tight text-white"
  }, value), sub && React.createElement("div", {
    className: "text-[9px] font-bold leading-tight text-slate-400"
  }, sub));
  const changed = s => s && s.now !== s.base;
  const statOf = (key, label, cls, s) => stat(key, label, cls, React.createElement("span", {
    className: changed(s) ? s.now > s.base ? 'text-emerald-200' : 'text-rose-200' : ''
  }, s.now.toLocaleString()), `元の値 ${s.base.toLocaleString()}`);
  const row = (key, mark, label, value, note, tone = '') => React.createElement("li", {
    key: key,
    "data-unit-effect": key,
    className: `rounded-lg border border-white/10 bg-black/40 px-2 py-1 ${tone}`
  }, React.createElement("div", {
    className: "flex min-w-0 flex-wrap items-baseline gap-x-1.5 text-[12px] font-black leading-snug"
  }, mark != null && React.createElement("span", {
    className: "shrink-0"
  }, mark), React.createElement("span", {
    className: "break-words"
  }, label), value ? React.createElement("span", {
    className: "break-words text-white"
  }, value) : null), note ? React.createElement("div", {
    className: "text-[10px] font-bold leading-snug text-slate-300"
  }, note) : null);
  const list = (key, title, rows) => React.createElement("section", {
    "data-unit-effects": key,
    className: "mt-2"
  }, React.createElement("div", {
    className: "mb-1 text-[10px] font-black text-slate-400"
  }, title), rows.length ? React.createElement("ul", {
    className: "space-y-1"
  }, rows) : React.createElement("p", {
    className: "text-[11px] font-bold text-slate-500"
  }, "ありません"));
  if (side === 'enemy') {
    return React.createElement("div", {
      "data-unit-detail-body": "enemy"
    }, React.createElement("div", {
      className: "grid grid-cols-2 gap-1.5"
    }, stat('hp', 'ライフ', 'text-pink-400', `${status.hp.toLocaleString()} / ${status.maxHp.toLocaleString()}`), statOf('atk', '攻撃力', 'text-red-400', status.atk)), list('enemy', 'かかっている効果', (Array.isArray(debuffs) ? debuffs : []).map(d => row(d.key, d.mark, d.label, d.value, d.note, d.tone))));
  }
  const markRows = battleStackMarkItems(marks).filter(it => it.count > 0).map(it => row(`mark-${it.kind}`, it.img ? React.createElement("img", {
    src: it.img,
    alt: "",
    className: "inline h-3.5 w-3.5 object-contain"
  }) : it.mark, it.label, it.unit === 'T' ? `あと${it.count}ターン` : `×${it.count}`, ''));
  const own = (chips || []).filter(c => c.owner === status.slot);
  const team = (chips || []).filter(c => c.owner == null);
  const hasEx = Array.isArray(exEffects);
  const exRows = hasEx ? exEffectsShown(exEffects).map(e => row(`exfx-${e.key}`, exEffectIconOf(e), e.name, exEffectAmountText(e, true), [e.note, e.fromName ? `${e.fromName}のEX${e.allAllies ? '(味方全員)' : ''}` : ''].filter(Boolean).join('・'), e.kind === 'stack' ? 'border-violet-300/50 bg-violet-950/50' : e.kind === 'debuff' ? 'border-red-300/50 bg-red-950/50' : 'border-emerald-300/50 bg-emerald-950/50')) : [];
  const lineRows = (status.lines || []).filter(l => !(hasEx && l.key === 'ex')).map(l => row(l.key, null, l.label, l.value, l.note));
  const chipRow = c => row(c.key, c.mark, c.label, c.value, '', c.tone);
  const apt = status.aptPct;
  return React.createElement("div", {
    "data-unit-detail-body": "ally"
  }, React.createElement("div", {
    className: "grid grid-cols-2 gap-1.5"
  }, stat('hp', 'ライフ', 'text-pink-400', `${status.hp.toLocaleString()} / ${status.maxHp.toLocaleString()}`, status.baseMaxHp !== status.maxHp ? `元の上限 ${status.baseMaxHp.toLocaleString()}` : ''), stat('guts', 'ガッツ', 'text-amber-400', `${status.guts.toLocaleString()} / ${status.maxGuts.toLocaleString()}`, status.baseMaxGuts !== status.maxGuts ? `元の上限 ${status.baseMaxGuts.toLocaleString()}` : ''), statOf('atk', 'ちから', 'text-red-400', status.atk), statOf('def', '丈夫さ', 'text-emerald-400', status.def)), React.createElement("div", {
    "data-unit-stat": "apt",
    className: "mt-1 text-[10px] font-black text-cyan-300"
  }, "この枠の間合い適性 ", apt >= 0 ? '+' : '', apt, "%"), status.tactics ? React.createElement(React.Fragment, null, list('own', 'このモンスターにかかっている効果', [...(hasEx ? exRows : markRows), ...lineRows, ...own.map(chipRow)]), list('team', '味方全員にかかっている効果', team.map(chipRow))) : list('team', 'かかっている効果(パーティ全体)', hasEx ? [...exRows, ...lineRows] : [...markRows, ...lineRows, ...own.map(chipRow), ...team.map(chipRow)]));
};
const BattleUnitDetailPanel = ({
  side,
  status,
  chips,
  marks,
  debuffs,
  exEffects = null,
  onClose
}) => {
  if (!status) return null;
  return ReactDOM.createPortal(React.createElement("div", {
    "data-battle-unit-detail": side === 'enemy' ? 'enemy' : status.slot,
    role: "dialog",
    "aria-modal": "true",
    "aria-label": `${status.name}の詳細`,
    className: "fixed inset-0 z-[70000] flex items-center justify-center bg-black/70 px-4",
    style: {
      paddingTop: 'calc(1rem + env(safe-area-inset-top))',
      paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))'
    },
    onClick: onClose
  }, React.createElement("div", {
    className: `w-full max-w-[340px] rounded-3xl border-2 bg-slate-900 px-4 py-3 shadow-2xl text-white ${side === 'enemy' ? 'border-red-400/60' : 'border-sky-400/60'}`,
    style: {
      maxHeight: '100%',
      overflowY: 'auto'
    },
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    className: "flex items-center gap-2"
  }, status.imgUrl && React.createElement("img", {
    src: status.imgUrl,
    alt: "",
    className: "h-10 w-10 shrink-0 object-contain"
  }), React.createElement("div", {
    className: "min-w-0"
  }, React.createElement("div", {
    className: "text-[10px] font-black text-slate-400"
  }, side === 'enemy' ? '敵の詳細' : 'モンスターの詳細'), React.createElement("div", {
    className: "break-words text-[16px] font-black leading-tight"
  }, status.name))), status.downed && React.createElement("p", {
    className: "mt-1 text-[11px] font-black text-emerald-300"
  }, "ダウン中(ライフが上限まで戻ると立ち上がります)"), React.createElement("div", {
    className: "mt-2"
  }, React.createElement(BattleUnitDetailBody, {
    side: side,
    status: status,
    chips: chips,
    marks: marks,
    debuffs: debuffs,
    exEffects: exEffects
  })), React.createElement("button", {
    type: "button",
    "data-battle-unit-detail-close": true,
    onClick: onClose,
    className: "mt-3 min-h-[44px] w-full rounded-xl border border-white/20 bg-slate-800 text-[13px] font-black text-slate-200 active:scale-95"
  }, "閉じる"))), document.body);
};
const BattleMonsterFx = ({
  fx,
  imgSrc,
  monId,
  stacks = null,
  calm = false
}) => {
  if (!fx && !stacks) return null;
  fx = fx || {};
  const T = BATTLE_MONSTER_FX;
  const n = (v, max) => Math.min(max, Math.max(0, Math.floor(Number(v) || 0)));
  const clones = n(fx.avoid, T.avoidClone.max);
  const pr = fx.present || null;
  const style = typeof fx.swordStyle === 'string' && T.swordStyle[fx.swordStyle] ? fx.swordStyle : null;
  const aura = fx.exEffect === 'statBoost' && T.aura[monId] ? T.aura[monId] : null;
  const gloves = fx.exEffect === 'counter' ? n(fx.counter, T.glove.max) : 0;
  const volt = fx.exEffect === 'stage' && fx.voltage ? fx.voltage : null;
  const after = fx.exEffect === 'dodgeCombo' ? n(fx.dodges, T.afterimage.max) : 0;
  const thunder = fx.exEffect === 'thunder' && fx.thunder ? fx.thunder : null;
  const scatter = fx.exEffect && T.scatter[monId] ? T.scatter[monId] : null;
  const leaves = n(fx.leafShield, T.leafShield.max);
  const overlay = fx.exEffect && T.overlay[monId] ? T.overlay[monId] : null;
  const film = !!fx.coverFilm,
    sprout = !!fx.sprout;
  const box = fx.exEffect === 'pandoraBox' ? Math.max(1, Math.min(3, Math.floor(Number(fx.exTurns) || 3))) : 0;
  const ring = !!fx.springRing;
  const st = stacks || {};
  const pile = monId === 'Melody' && Number(st.cookie) > 0 ? n(Math.ceil(Number(st.cookie) / T.cookiePile.perMark), T.cookiePile.max) : 0;
  const staff = monId === 'Kuromy' && Number(st.note) > 0 ? n(Math.ceil(Number(st.note) / T.noteStaff.perMark), T.noteStaff.max) : 0;
  const coins = monId === 'Spooky' ? n((Number(st.fateAtk) || 0) + (Number(st.fateCombo) || 0), T.coinSpin.max) : 0;
  const stackFull = monId === 'Melody' && Number(st.cookie) >= SWEET_STACK_MAX || monId === 'Kuromy' && Number(st.note) >= SWEET_STACK_MAX;
  if (!clones && !pr && !style && !aura && !gloves && !volt && !after && !thunder && !scatter && !leaves && !overlay && !film && !sprout && !box && !ring && !pile && !staff && !coins) return null;
  const fading = Number(fx.exTurns) === 1;
  return React.createElement("div", {
    "data-monster-fx": true,
    className: `mh-mfx pointer-events-none${calm ? ' is-calm' : ''}`,
    "aria-hidden": "true"
  }, aura && React.createElement("span", {
    "data-mfx-aura": monId,
    className: `mh-mfx-aura${fading ? ' is-fading' : ''}`,
    style: {
      '--mfx-c': aura.color
    }
  }, React.createElement("i", null, aura.mark)), volt && React.createElement("span", {
    "data-mfx-spotlight": volt.value,
    className: "mh-mfx-spot",
    style: {
      '--mfx-c': T.spotlight.color,
      opacity: T.spotlight.minOpacity + (T.spotlight.maxOpacity - T.spotlight.minOpacity) * (volt.max > 0 ? Math.min(1, volt.value / volt.max) : 0)
    }
  }), imgSrc && Array.from({
    length: after
  }, (_, k) => React.createElement("img", {
    key: `a${k}`,
    "data-mfx-afterimage": k,
    className: `mh-mfx-after a${k}`,
    src: imgSrc,
    alt: "",
    draggable: false,
    style: {
      '--mfx-c': T.afterimage.color
    }
  })), gloves > 0 && React.createElement("span", {
    "data-mfx-glove": gloves,
    className: "mh-mfx-glove"
  }, Array.from({
    length: gloves
  }, (_, k) => React.createElement("i", {
    key: k
  }, T.glove.mark))), thunder && (thunder.phase === 'wrap' ? React.createElement("span", {
    "data-mfx-thunder": "wrap",
    className: "mh-mfx-wrap",
    style: {
      '--mfx-c': T.thunder.color
    }
  }, React.createElement("i", null, T.thunder.mark), React.createElement("i", null, T.thunder.mark)) : n(thunder.charge, T.thunder.max) > 0 && React.createElement("span", {
    "data-mfx-thunder": n(thunder.charge, T.thunder.max),
    className: "mh-mfx-spark"
  }, Array.from({
    length: n(thunder.charge, T.thunder.max)
  }, (_, k) => React.createElement("i", {
    key: k
  }, T.thunder.mark)))), imgSrc && Array.from({
    length: clones
  }, (_, k) => React.createElement("img", {
    key: k,
    "data-mfx-clone": k,
    className: `mh-mfx-clone c${k}`,
    src: imgSrc,
    alt: "",
    draggable: false,
    style: {
      opacity: T.avoidClone.opacity
    }
  })), pr && React.createElement("span", {
    "data-mfx-present": pr.jackpot ? 'jackpot' : pr.kind || 'on',
    className: `mh-mfx-present${pr.jackpot ? ' is-jackpot' : ''}`
  }, T.present.img ? React.createElement("img", {
    src: T.present.img,
    alt: "",
    draggable: false
  }) : React.createElement("i", null, T.present.mark), React.createElement("b", null, pr.jackpot ? T.present.jackpotMark : T.present.inner[pr.kind] || '')), style && React.createElement("span", {
    "data-mfx-sword": style,
    className: "mh-mfx-sword"
  }, T.swordStyle[style]), scatter && (scatter.kind === 'ring' ? React.createElement("span", {
    "data-mfx-scatter": "ring",
    className: "mh-mfx-ring",
    style: {
      '--mfx-c': scatter.color
    }
  }) : React.createElement("span", {
    "data-mfx-scatter": scatter.kind,
    className: `mh-mfx-scatter is-${scatter.kind}`
  }, scatter.marks.map((m, k) => React.createElement("i", {
    key: k,
    className: `s${k}`
  }, m)))), overlay && React.createElement("span", {
    "data-mfx-overlay": overlay.kind,
    className: `mh-mfx-ov is-${overlay.kind}`,
    style: {
      '--mfx-c': overlay.color
    }
  }, overlay.mark ? React.createElement("i", null, overlay.mark) : null), film && React.createElement("span", {
    "data-mfx-cover": "film",
    className: "mh-mfx-film",
    style: {
      '--mfx-c': T.coverFilm.color
    }
  }, React.createElement("i", null, T.coverFilm.mark)), sprout && React.createElement("span", {
    "data-mfx-sprout": T.sprout.n,
    className: "mh-mfx-sprout"
  }, Array.from({
    length: T.sprout.n
  }, (_, k) => React.createElement("i", {
    key: k
  }, T.sprout.mark))), ring && React.createElement("span", {
    "data-mfx-spring": "ring",
    className: "mh-mfx-spring",
    style: {
      '--mfx-c': T.springRing.color
    }
  }), box > 0 && React.createElement("span", {
    "data-mfx-pandora": box,
    className: "mh-mfx-pbox"
  }, React.createElement("i", {
    className: "lid",
    style: {
      transform: `rotate(${T.pandoraBox.angles[box] || 0}deg)`
    }
  }, T.pandoraBox.lid), React.createElement("i", null, T.pandoraBox.mark)), pile > 0 && React.createElement("span", {
    "data-mfx-cookie-pile": pile,
    className: `mh-mfx-pile${stackFull ? ' is-full' : ''}`
  }, Array.from({
    length: pile
  }, (_, k) => React.createElement("i", {
    key: k
  }, T.cookiePile.mark))), staff > 0 && React.createElement("span", {
    "data-mfx-note-staff": staff,
    className: `mh-mfx-staff${stackFull ? ' is-full' : ''}`
  }, Array.from({
    length: staff
  }, (_, k) => React.createElement("i", {
    key: k,
    className: `n${k}`
  }, T.noteStaff.mark))), coins > 0 && React.createElement("span", {
    "data-mfx-coin": coins,
    className: "mh-mfx-coin"
  }, Array.from({
    length: coins
  }, (_, k) => React.createElement("i", {
    key: k
  }, T.coinSpin.mark))), leaves > 0 && React.createElement("span", {
    "data-mfx-leaf": leaves,
    className: "mh-mfx-leaf"
  }, Array.from({
    length: leaves
  }, (_, k) => React.createElement("i", {
    key: k
  }, T.leafShield.mark))));
};
const TacticsDiscardZones = ({
  full,
  used,
  limit
}) => {
  const g = tacticsDiscardGeo();
  if (!g || typeof ReactDOM === 'undefined') return null;
  const base = {
    position: 'fixed',
    left: 8,
    right: 8,
    pointerEvents: 'none',
    zIndex: 69000,
    borderRadius: 16,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
    fontWeight: 900,
    transition: 'background .12s, border-color .12s'
  };
  return ReactDOM.createPortal(React.createElement("div", {
    "data-discard-zones": true,
    "aria-hidden": "true"
  }, React.createElement("style", null, '[data-discard-zone][data-hover="true"]{background:rgba(251,191,36,.30)!important;border-color:rgba(253,230,138,.95)!important}'), React.createElement("div", {
    "data-discard-zone": true,
    style: {
      ...base,
      top: g.enemyTop,
      height: Math.max(0, g.slotTop - g.enemyTop),
      background: 'rgba(251,191,36,.10)',
      border: '2px dashed rgba(251,191,36,.55)',
      color: 'rgba(253,230,138,.9)',
      fontSize: 13,
      opacity: full ? 0.45 : 1
    }
  }, React.createElement("span", null, full ? `行動回数がいっぱい(${used}/${limit})` : React.createElement(React.Fragment, null, "ここへ離すと捨てる", React.createElement("br", null), React.createElement("span", {
    style: {
      fontSize: 10
    }
  }, "行動回数を1つ使い、味方全体のガッツが最大の5%回復")))), React.createElement("div", {
    style: {
      ...base,
      top: g.slotTop,
      height: Math.max(0, g.slotBottom - g.slotTop),
      background: 'rgba(56,189,248,.07)',
      border: '2px dashed rgba(56,189,248,.45)',
      color: 'rgba(186,230,253,.55)',
      fontSize: 11,
      alignItems: 'flex-start',
      paddingTop: 2
    }
  }, React.createElement("span", null, "アクション(味方へ置いて使う)"))), document.body);
};
const kindOfTacticsSlotFx = fx => {
  if (!fx) return null;
  if (fx.evade) return 'evade';
  if (fx.reflect) return 'reflect';
  if (fx.dmg > 0) return 'hit';
  if (fx.guard) return 'guard';
  return null;
};
const aiCopyViewPhase = (copy, fallback) => copy && ['appear', 'thinking', 'vanish'].includes(copy.fx) ? copy.fx : fallback;
const classicAiCopyLandscape = () => {
  try {
    return typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(orientation: landscape) and (max-height: 520px)').matches;
  } catch (e) {
    return false;
  }
};
const aiCopySrcOf = (copy, slots) => {
  if (!copy) return null;
  const fromSlot = Array.isArray(slots) ? slots[copy.srcSlot] : null;
  if (fromSlot && (!copy.srcMonsterId || fromSlot.id === copy.srcMonsterId)) return fromSlot;
  return typeof ALL_PLAYER_MONSTERS !== 'undefined' && copy.srcMonsterId && ALL_PLAYER_MONSTERS[copy.srcMonsterId] || fromSlot || null;
};
function AiCopyFace({
  src,
  size = 22
}) {
  const url = src && (src.faceIconUrl || src.iconUrl || src.imgUrl) || '';
  const cropFace = src && src.id && src.imgUrl && typeof MonsterFaceImage === 'function' && typeof MONSTER_FACE_CROP !== 'undefined' && MONSTER_FACE_CROP[src.id] ? React.createElement(MonsterFaceImage, {
    baseId: src.id,
    src: src.imgUrl,
    faceSrc: url,
    masuColors: Array.isArray(src.colors) ? src.colors : null,
    alt: "",
    draggable: false,
    className: "h-full w-full rounded-full object-cover bg-black/30 ring-1 ring-emerald-300/70"
  }) : null;
  return React.createElement("span", {
    "data-ai-copy-face": true,
    className: "relative inline-block shrink-0",
    style: {
      width: size,
      height: size
    }
  }, cropFace || (url ? React.createElement("img", {
    src: url,
    alt: "",
    "aria-hidden": "true",
    draggable: "false",
    className: "h-full w-full rounded-full object-cover bg-black/30 ring-1 ring-emerald-300/70"
  }) : React.createElement("span", {
    className: "flex h-full w-full items-center justify-center rounded-full bg-black/30 text-[12px]"
  }, "🤖")), url && React.createElement("span", {
    "aria-hidden": "true",
    className: "absolute -bottom-1 -right-1 flex items-center justify-center rounded-full bg-emerald-900 ring-1 ring-emerald-300 leading-none",
    style: {
      width: Math.round(size * 0.62),
      height: Math.round(size * 0.62),
      fontSize: Math.round(size * 0.45)
    }
  }, "🤖"));
}
function AiCopyBody({
  src,
  phase = 'idle',
  hit = false,
  anim = null,
  size = 44
}) {
  if (!src) return null;
  const mon = src;
  const hitStyle = hit && anim ? {
    animation: attackMotionAnimation(anim)
  } : null;
  return React.createElement("span", {
    "data-ai-copy-art": true,
    "data-ai-copy-hit": hitStyle ? '1' : undefined,
    className: "relative flex shrink-0 items-center justify-center",
    style: {
      width: size,
      height: size,
      zIndex: hitStyle ? 80 : undefined
    }
  }, React.createElement("span", {
    style: hitStyle ? {
      position: 'relative',
      display: 'block',
      ...hitStyle
    } : {
      display: 'block'
    }
  }, React.createElement(SorashidoCopyFx, {
    phase: phase
  }, React.createElement("span", {
    style: {
      display: 'block',
      opacity: 0.6,
      filter: 'drop-shadow(0 0 2px rgba(52,211,153,.95))'
    }
  }, React.createElement(DyedMonsterImage, {
    baseId: mon.id,
    src: mon.imgUrl,
    alt: `${mon.masuName || mon.name || ''}のコピー`,
    masuColors: mon.colors,
    style: {
      width: `${size}px`,
      height: `${size}px`
    },
    className: "object-contain"
  })))));
}
function AiCopyLifeBar({
  hp,
  maxHp,
  narrow = false
}) {
  if (!Number.isFinite(Number(hp)) || !(Number(maxHp) > 0)) return null;
  const now = Math.max(0, Math.floor(Number(hp))),
    max = Math.floor(Number(maxHp));
  return React.createElement("span", {
    "data-ai-copy-life": `${now}/${max}`,
    className: "block w-full min-w-0"
  }, React.createElement("span", {
    className: "flex h-[11px] items-center justify-between gap-1 leading-none"
  }, React.createElement("span", {
    className: `shrink-0 whitespace-nowrap text-[8px] font-black text-pink-300 max-[359px]:hidden${narrow && String(max).length >= 4 ? ' hidden' : ''}`
  }, "ライフ"), React.createElement("span", {
    className: "font-mono leading-none whitespace-nowrap"
  }, React.createElement("span", {
    className: "text-[11px] font-black text-white"
  }, now), React.createElement("span", {
    className: "text-[8px] text-slate-400"
  }, "/", max))), React.createElement("span", {
    className: "mt-px block h-[3px] overflow-hidden rounded-full bg-black/60"
  }, React.createElement("span", {
    className: "block h-full w-full origin-left bg-gradient-to-r from-rose-500 to-pink-300",
    style: {
      transform: `scaleX(${Math.min(1, now / max)})`
    }
  })));
}
function DamagePreviewChip({
  dmg,
  pending = false,
  halved = false,
  tight = false,
  soulPct = 0,
  as = 'span',
  ...marks
}) {
  const Tag = as;
  return React.createElement(Tag, _extends({}, marks, {
    className: `rounded ${tight ? 'px-0.5' : 'px-1'} py-0.5 text-[8px] font-black leading-none shadow ring-1 ${pending ? 'bg-yellow-500 text-black ring-yellow-200' : 'bg-red-600 text-white ring-white/50'}`
  }), pending && halved ? '½' : '', "攻", dmg, pending && soulPct > 0 && React.createElement("span", {
    "data-soul-damage-preview": true,
    className: "ml-0.5 rounded bg-sky-950/80 px-0.5 text-[7px] text-sky-100"
  }, "魂格+", soulPct, "%"));
}
function AiCopyFloat({
  copy,
  src,
  phase,
  hit,
  anim,
  skill,
  standing,
  onOpen,
  hatePct = null,
  lift = false,
  predDmg = 0
}) {
  if (!copy) return null;
  const name = tacticsAiCopyName(copy);
  const short = classicAiCopyLandscape() || typeof window !== 'undefined' && window.innerHeight <= 640;
  const canOpen = typeof onOpen === 'function' && phase !== 'vanish';
  const next = standing ? React.createElement(SorashidoNextCardBadge, {
    card: copy.nextCard || null,
    layout: "landscape",
    turnsLeft: short ? null : copy.turnsLeft
  }) : React.createElement("span", {
    className: "text-center text-[9px] font-black leading-tight text-emerald-300"
  }, "次のターンから");
  return React.createElement("div", {
    "data-ai-copy-float": short ? 'short' : 'tall',
    "data-ai-copy-phase": phase,
    role: canOpen ? 'button' : undefined,
    tabIndex: canOpen ? 0 : undefined,
    "aria-label": `${name}${canOpen ? '。押すと手札を見る' : ''}`,
    onClick: canOpen ? e => {
      e.stopPropagation();
      onOpen();
    } : undefined,
    onKeyDown: canOpen ? e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onOpen();
      }
    } : undefined,
    className: `absolute z-[24] rounded-xl border border-emerald-400/70 bg-emerald-950/85 text-emerald-50 shadow-[0_4px_14px_rgba(0,0,0,.55)] ${canOpen ? 'cursor-pointer active:scale-[.98]' : ''} ${short ? `left-2 ${lift ? 'bottom-[46px]' : 'bottom-1'} flex w-[min(236px,calc(50%-8px))] items-center gap-1.5 px-1.5 py-1 max-[399px]:flex-wrap max-[399px]:gap-x-1 max-[399px]:gap-y-0.5` : 'left-2 top-1/2 flex w-[124px] -translate-y-1/2 flex-col gap-0.5 px-1.5 py-1'}`
  }, skill && React.createElement("span", {
    "data-ai-copy-float-skill": true,
    className: "absolute -top-3 left-1/2 z-[30] max-w-[120px] -translate-x-1/2 truncate rounded-lg border border-red-200 bg-red-700 px-2 py-0.5 text-[11px] font-black text-white shadow-[0_2px_10px_rgba(0,0,0,.7)]"
  }, skill), React.createElement("span", {
    className: `flex min-w-0 items-center gap-1 ${short ? 'w-[64px] max-[399px]:w-[50px] shrink-0 flex-col' : 'w-full'}`
  }, React.createElement(AiCopyFace, {
    src: src,
    size: short ? 18 : 22
  }), React.createElement("span", {
    className: `min-w-0 overflow-hidden whitespace-nowrap font-black leading-tight text-emerald-200 [container-type:inline-size] ${short ? 'w-full text-center' : 'flex-1'}`
  }, React.createElement("span", {
    className: "block",
    style: {
      fontSize: `min(10px, calc(100cqw / ${[...name].length + 0.3}))`
    }
  }, name))), short ? React.createElement(AiCopyBody, {
    src: src,
    phase: phase,
    hit: hit,
    anim: anim,
    size: 32
  }) : React.createElement("span", {
    className: "flex justify-center"
  }, React.createElement(AiCopyBody, {
    src: src,
    phase: phase,
    hit: hit,
    anim: anim,
    size: 44
  })), React.createElement("span", {
    className: `flex min-w-0 flex-col gap-0.5 ${short ? 'w-[64px] max-[399px]:w-[56px] shrink-0' : 'w-full'}`
  }, React.createElement(AiCopyLifeBar, {
    hp: copy.hp,
    maxHp: copy.maxHp,
    narrow: short
  }), React.createElement(AiCopyGutsMeter, {
    guts: copy.guts,
    maxGuts: copy.maxGuts
  }), Number.isInteger(hatePct) && React.createElement("span", {
    "data-ai-copy-float-hate": hatePct,
    className: "whitespace-nowrap text-[9px] font-black tabular-nums text-rose-200"
  }, "狙われ ", hatePct, "%"), standing && predDmg > 0 && React.createElement("span", {
    className: "flex"
  }, React.createElement(DamagePreviewChip, {
    dmg: predDmg,
    "data-ai-copy-damage-preview": predDmg
  }))), React.createElement("span", {
    className: short ? 'min-w-0 flex-1 max-[399px]:basis-full' : 'flex w-full min-w-0 justify-center'
  }, next));
}
function AiCopyGutsMeter({
  guts,
  maxGuts
}) {
  const g = Math.max(0, Math.floor(Number(guts) || 0)),
    m = Math.max(0, Math.floor(Number(maxGuts) || 0));
  const pct = m > 0 ? Math.max(0, Math.min(100, g / m * 100)) : 0;
  return React.createElement("span", {
    "data-ai-copy-guts": `${g}/${m}`,
    className: "flex w-full min-w-0 flex-col gap-[2px]"
  }, React.createElement("span", {
    className: "flex items-end justify-between gap-1 leading-none"
  }, React.createElement("span", {
    className: "text-[9px] font-black text-amber-400"
  }, "G"), React.createElement("span", {
    className: "font-mono text-[11px] font-black tabular-nums leading-none text-amber-200"
  }, g, "/", m)), React.createElement("span", {
    className: "block h-[6px] w-full overflow-hidden rounded-full border border-white/5 bg-slate-900"
  }, React.createElement("span", {
    className: "block h-full bg-gradient-to-r from-amber-600 to-yellow-300 transition-all duration-500",
    style: {
      width: `${pct}%`
    }
  })));
}
const INFERNO_SHIELD_COLORS = Object.freeze([Object.freeze(['#fefce8', '#fde68a', '#fef3c7']), Object.freeze(['#fef3c7', '#fbbf24', '#fde68a']), Object.freeze(['#fed7aa', '#f97316', '#fdba74']), Object.freeze(['#fecaca', '#dc2626', '#fca5a5']), Object.freeze(['#fca5a5', '#7f1d1d', '#f87171'])]);
const INFERNO_SHIELD_MARKS = Object.freeze(['①', '②', '③', '④', '⑤', '⑥', '⑦']);
const INFERNO_BODY_HP_GRADIENT = 'linear-gradient(180deg,#f3e8ff 0%,#c084fc 34%,#7c3aed 70%,#3b0764 100%)';
const EREBUS_SHIELD_COLORS = Object.freeze([Object.freeze(['#f5f3ff', '#c4b5fd', '#ede9fe']), Object.freeze(['#ede9fe', '#a78bfa', '#ddd6fe']), Object.freeze(['#ddd6fe', '#7c3aed', '#c4b5fd']), Object.freeze(['#c4b5fd', '#5b21b6', '#a78bfa']), Object.freeze(['#a78bfa', '#2e1065', '#8b5cf6'])]);
const EREBUS_BODY_HP_GRADIENT = 'linear-gradient(180deg,#fecaca 0%,#f87171 34%,#dc2626 70%,#7f1d1d 100%)';
const shieldBodyHpGradient = rule => rule === 'EREBUS' ? EREBUS_BODY_HP_GRADIENT : INFERNO_BODY_HP_GRADIENT;
const infernoShieldColorAt = (k, rule) => {
  const pal = rule === 'EREBUS' ? EREBUS_SHIELD_COLORS : INFERNO_SHIELD_COLORS;
  return pal[Math.max(0, Math.min(pal.length - 1, k))];
};
const INFERNO_SHIELD_CSS = `
[data-inferno-shield-gauge]{--mh-shield-w:min(150px,38vw)}
@keyframes mhShieldFlash{0%{opacity:0}12%{opacity:1}100%{opacity:0}}
@keyframes mhShieldVignette{0%{opacity:0}30%{opacity:1}80%{opacity:1}100%{opacity:0}}
@keyframes mhShieldGather{0%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(1.4)}25%{opacity:1}100%{opacity:0;transform:translate(0,0) scale(.4)}}
@keyframes mhShieldShard{0%{opacity:1;transform:translate(0,0) rotate(0deg) skewX(-28deg)}100%{opacity:0;transform:translate(var(--dx),var(--dy)) rotate(var(--rot)) skewX(-28deg)}}
@keyframes mhShieldWord{0%{opacity:0;transform:translateX(-50%) rotate(-6deg) scale(2.2)}18%{opacity:1;transform:translateX(-50%) rotate(-6deg) scale(.94)}28%{transform:translateX(-50%) rotate(-6deg) scale(1)}80%{opacity:1}100%{opacity:0;transform:translateX(-50%) rotate(-6deg) scale(1.06)}}
@keyframes mhShieldRing{0%{opacity:.95;transform:translate(-50%,-50%) scale(.3)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.6)}}
@keyframes mhShieldBand{0%{opacity:0;transform:translateX(-30%)}12%{opacity:1;transform:translateX(0)}86%{opacity:1;transform:translateX(0)}100%{opacity:0;transform:translateX(12%)}}
@keyframes mhShieldShake{0%,100%{transform:translate(0,0)}20%{transform:translate(-6px,3px) rotate(-.6deg)}40%{transform:translate(5px,-3px) rotate(.5deg)}60%{transform:translate(-4px,2px)}80%{transform:translate(3px,-2px)}}
[data-inferno-shield-fx] *{pointer-events:none}
@keyframes mhShieldDarkCreep{0%{opacity:0;transform:translateX(var(--from))}45%{opacity:1;transform:translateX(0)}80%{opacity:1}100%{opacity:0}}
@keyframes mhShieldHole{0%{opacity:0;transform:translate(-50%,-50%) scale(0)}20%{opacity:1;transform:translate(-50%,-50%) scale(1.08)}30%{transform:translate(-50%,-50%) scale(1)}75%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-50%) scale(0)}}
@keyframes mhShieldSuck{0%{opacity:0;transform:translate(var(--dx),var(--dy)) rotate(var(--rot)) skewX(-28deg)}15%{opacity:1}100%{opacity:0;transform:translate(0,0) rotate(0deg) skewX(-28deg) scale(.2)}}
@keyframes mhShieldRingIn{0%{opacity:0;transform:translate(-50%,-50%) scale(1.7)}25%{opacity:.85}100%{opacity:0;transform:translate(-50%,-50%) scale(.2)}}
@keyframes mhShieldPop{0%{opacity:0;transform:skewX(-28deg) scaleX(.2)}60%{opacity:1;transform:skewX(-28deg) scaleX(1.08)}100%{opacity:1;transform:skewX(-28deg) scaleX(1)}}
[data-inferno-shield-gauge][data-shield-entry] [data-inferno-shield-layer]{animation:mhShieldPop .26s ease-out both}
@keyframes mhShieldEntryBar{0%{opacity:0;clip-path:inset(0 100% 0 0)}100%{opacity:1;clip-path:inset(0 0 0 0)}}
@keyframes mhShieldEntryGather{0%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(1.3)}20%{opacity:1}100%{opacity:0;transform:translate(0,0) scale(.3)}}
@keyframes mhShieldEntryShell{0%{opacity:0;transform:translate(-50%,-50%) scale(1.3)}30%{opacity:1;transform:translate(-50%,-50%) scale(1)}70%{opacity:1}100%{opacity:0;transform:translate(-50%,-50%) scale(1)}}
@keyframes mhShieldEntryRing{0%{opacity:.95;transform:translate(-50%,-50%) scale(.6)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.45)}}
`;
function InfernoShieldGauge({
  view,
  rule,
  entry = false
}) {
  if (!view || !(view.total > 0)) return null;
  const rows = [];
  for (let row = 0; row < view.total; row += 1) {
    const k = view.total - 1 - row;
    const layer = view.layers[k] || {
      max: 0,
      now: 0
    };
    const alive = k >= view.broken;
    const active = k === view.broken;
    const [c1, c2, edge] = infernoShieldColorAt(k, rule);
    const pct = layer.max > 0 ? Math.max(0, Math.min(1, layer.now / layer.max)) : 0;
    const h = 11 + Math.min(4, k);
    rows.push(React.createElement("div", {
      key: k,
      "data-inferno-shield-layer": k + 1,
      "data-inferno-shield-alive": alive ? 'true' : 'false',
      "data-inferno-shield-active": active ? 'true' : undefined,
      className: "relative overflow-visible rounded-[3px]",
      style: {
        width: `calc(var(--mh-shield-w) * ${(1 + k * 0.07).toFixed(2)})`,
        height: `${h}px`,
        marginLeft: `${row * 6}px`,
        transform: 'skewX(-28deg)',
        background: alive ? 'rgba(15,10,20,.85)' : 'linear-gradient(90deg,rgba(120,113,108,.55),rgba(68,64,60,.55))',
        border: `1px solid ${alive ? edge : 'rgba(168,162,158,.5)'}`,
        boxShadow: alive ? `0 0 ${active ? 10 : 4}px ${c2}` : 'none'
      }
    }, alive && React.createElement("div", {
      className: "absolute inset-y-0 left-0 rounded-[2px] transition-[width] duration-500",
      style: {
        width: `${pct * 100}%`,
        background: `linear-gradient(90deg,${c1},${c2})`
      }
    }), !alive && React.createElement("svg", {
      "aria-hidden": "true",
      className: "absolute inset-0 h-full w-full",
      viewBox: "0 0 160 14",
      preserveAspectRatio: "none"
    }, React.createElement("g", {
      stroke: "rgba(15,23,42,.9)",
      strokeWidth: "1.2",
      fill: "none",
      strokeLinecap: "round"
    }, React.createElement("polyline", {
      points: "22,1 26,5 23,8 28,13"
    }), React.createElement("polyline", {
      points: "26,5 33,6"
    }), React.createElement("polyline", {
      points: "58,2 55,7 60,10 57,14"
    }), React.createElement("polyline", {
      points: "96,1 100,6 97,9 101,14"
    }), React.createElement("polyline", {
      points: "100,6 92,8"
    }), React.createElement("polyline", {
      points: "132,2 128,6 133,10 130,14"
    }))), React.createElement("span", {
      className: "absolute left-[4px] top-1/2 font-black leading-none",
      style: {
        transform: 'translateY(-50%) skewX(28deg)',
        fontSize: `${h - 2}px`,
        color: alive ? '#fff' : 'rgba(214,211,209,.65)',
        textShadow: '0 1px 2px #000'
      }
    }, INFERNO_SHIELD_MARKS[k] || String(k + 1)), React.createElement("span", {
      className: "absolute right-[7px] top-1/2 whitespace-nowrap font-mono text-[9px] font-black italic leading-none tabular-nums",
      style: {
        transform: 'translateY(-50%) skewX(28deg)',
        color: alive ? '#fff' : 'rgba(214,211,209,.6)',
        textShadow: '0 1px 2px #000,0 0 3px #000'
      }
    }, Math.floor(layer.now).toLocaleString(), " / ", Math.floor(layer.max).toLocaleString())));
  }
  const curColor = view.left > 0 ? infernoShieldColorAt(view.broken, rule)[1] : '#a8a29e';
  return React.createElement(React.Fragment, null, React.createElement("style", null, INFERNO_SHIELD_CSS), React.createElement("div", {
    "data-inferno-shield-gauge": view.total,
    "data-shield-entry": entry ? '1' : undefined,
    "data-inferno-shield-left": view.left,
    "aria-label": `シールド 残り${view.left}枚(全${view.total}枚)`,
    className: "pointer-events-none absolute left-1/2 top-1 z-[44] flex items-start gap-1.5 [@media(max-height:640px)]:hidden [@media(orientation:landscape)_and_(max-height:520px)]:hidden",
    style: {
      transform: 'translateX(-50%)'
    }
  }, React.createElement("div", {
    className: "mt-[1px] flex flex-col items-end gap-[1px] leading-none"
  }, view.boss && React.createElement("span", {
    "data-inferno-shield-boss": true,
    className: "whitespace-nowrap text-[10px] font-black italic text-yellow-300",
    style: {
      textShadow: '0 0 6px #f59e0b,0 1px 2px #000'
    }
  }, "👑 BOSS"), React.createElement("span", {
    className: "whitespace-nowrap text-[9px] font-black text-amber-200",
    style: {
      textShadow: '0 1px 2px #000'
    }
  }, "🛡 シールド"), React.createElement("span", {
    className: "text-[15px] font-black text-white",
    style: {
      textShadow: `0 0 6px ${curColor},0 1px 2px #000`
    }
  }, view.left, React.createElement("small", {
    className: "text-[9px] text-amber-300"
  }, "/", view.total))), React.createElement("div", {
    className: "flex flex-col gap-[1px]"
  }, rows)));
}
function InfernoShieldCompact({
  view,
  rule
}) {
  if (!view || !(view.total > 0)) return null;
  const curColor = view.left > 0 ? infernoShieldColorAt(view.broken, rule)[1] : '#a8a29e';
  const cur = view.layers[view.broken] || null;
  const [cc1, cc2, cEdge] = view.left > 0 ? infernoShieldColorAt(view.broken, rule) : ['#a8a29e', '#57534e', 'rgba(168,162,158,.5)'];
  const curPct = cur && cur.max > 0 ? Math.max(0, Math.min(1, cur.now / cur.max)) : 0;
  return React.createElement("div", {
    "data-inferno-shield-compact": view.total,
    "data-inferno-shield-left": view.left,
    "aria-label": `シールド 残り${view.left}枚(全${view.total}枚)`,
    className: "pointer-events-none mt-[3px] hidden w-max max-w-full items-center gap-1 rounded-full border border-white/15 bg-black/70 py-[1px] pl-1.5 pr-1 not-italic normal-case tracking-normal [@media(max-height:640px)]:flex [@media(orientation:landscape)_and_(max-height:520px)]:flex"
  }, React.createElement("span", {
    className: "whitespace-nowrap text-[10px] font-black leading-none text-white",
    style: {
      textShadow: `0 0 5px ${curColor},0 1px 2px #000`
    }
  }, "🛡", view.left, React.createElement("small", {
    className: "text-[8px] text-amber-300"
  }, "/", view.total)), React.createElement("span", {
    className: "flex items-center gap-[2px]"
  }, view.layers.map((l, k) => {
    const c = infernoShieldColorAt(k, rule);
    const alive = k >= view.broken;
    return React.createElement("i", {
      key: k,
      "data-inferno-shield-pip": k + 1,
      className: "block h-[8px] w-[5px] rounded-[1px]",
      style: {
        transform: 'skewX(-20deg)',
        background: alive ? c[1] : 'rgba(120,113,108,.6)',
        boxShadow: k === view.broken ? `0 0 5px ${c[1]}` : 'none'
      }
    });
  })), cur && view.left > 0 && React.createElement("span", {
    className: "relative block h-[11px] w-[min(118px,30vw)] overflow-hidden rounded-[3px]",
    style: {
      background: 'rgba(15,10,20,.85)',
      border: `1px solid ${cEdge}`
    }
  }, React.createElement("span", {
    className: "absolute inset-y-0 left-0 block transition-[width] duration-500",
    style: {
      width: `${curPct * 100}%`,
      background: `linear-gradient(90deg,${cc1},${cc2})`
    }
  }), React.createElement("span", {
    className: "absolute inset-0 flex items-center justify-end whitespace-nowrap pr-1 font-mono text-[8px] font-black italic leading-none tabular-nums text-white",
    style: {
      textShadow: '0 1px 2px #000,0 0 3px #000'
    }
  }, React.createElement("span", {
    className: "mr-auto pl-[3px] not-italic"
  }, INFERNO_SHIELD_MARKS[view.broken] || view.broken + 1), Math.floor(cur.now).toLocaleString(), " / ", Math.floor(cur.max).toLocaleString())));
}
const SHIELD_BADGE_THEME = Object.freeze({
  INFERNO: Object.freeze({
    title: '🔥 INFERNO',
    titleColor: '#fde68a',
    titleGlow: '#f97316',
    bg: 'linear-gradient(180deg,#1c0a0a,#0c0a09)',
    sub: '#fecaca'
  }),
  EREBUS: Object.freeze({
    title: '🌑 EREBUS',
    titleColor: '#fbcfe8',
    titleGlow: '#db2777',
    bg: 'linear-gradient(180deg,#2e1065,#09090b)',
    sub: '#f9a8d4',
    ring: '#c4b5fd'
  }),
  ACHERON: Object.freeze({
    title: '🌊 ACHERON',
    titleColor: '#e0e7ff',
    titleGlow: '#6366f1',
    bg: 'linear-gradient(180deg,#1e1b4b,#030712)',
    sub: '#c7d2fe',
    ring: '#a5b4fc'
  }),
  COCYTUS: Object.freeze({
    title: '❄ COCYTUS',
    titleColor: '#cffafe',
    titleGlow: '#22d3ee',
    bg: 'linear-gradient(180deg,#082f49,#020617)',
    sub: '#a5f3fc',
    ring: '#a5f3fc'
  })
});
function InfernoShieldBadge({
  view,
  rule = 'INFERNO',
  growthPct = 30
}) {
  if (!view || !(view.total > 0) || !view.boss) return null;
  const theme = SHIELD_BADGE_THEME[rule] || SHIELD_BADGE_THEME.INFERNO;
  const col = view.left > 0 ? infernoShieldColorAt(view.broken, rule) : ['#e7e5e4', '#78716c', '#a8a29e'];
  return React.createElement("div", {
    "data-inferno-shield-badge": view.left,
    "aria-hidden": "true",
    className: "pointer-events-none absolute left-2 top-[96px] z-[43] w-[84px] rounded-[14px] px-1 pb-1 pt-1.5 text-center [@media(max-height:640px)]:hidden [@media(orientation:landscape)_and_(max-height:520px)]:hidden",
    "data-shield-badge-theme": rule,
    style: {
      background: theme.bg,
      border: `2px solid ${col[1]}`,
      boxShadow: `0 0 12px ${col[1]}${theme.ring ? `,0 0 0 1px ${theme.ring} inset` : ''}`
    }
  }, React.createElement("div", {
    className: "text-[10px] font-black tracking-wide",
    style: {
      color: theme.titleColor,
      textShadow: `0 0 6px ${theme.titleGlow}`
    }
  }, theme.title), React.createElement("div", {
    className: "mt-[1px] text-[8px] font-black",
    style: {
      color: theme.sub
    }
  }, "残りシールド"), React.createElement("div", {
    className: "mt-0.5 text-[30px] font-black leading-none text-white",
    style: {
      textShadow: `0 0 10px ${col[1]},0 2px 2px #000`
    }
  }, "×", view.left), view.left > 0 && React.createElement("div", {
    className: "mt-[3px] text-[9px] font-black",
    style: {
      color: col[0]
    }
  }, "いま ", INFERNO_SHIELD_MARKS[view.broken] || view.broken + 1), view.left > 1 && growthPct > 0 && React.createElement("div", {
    className: "mt-[1px] text-[8px] font-extrabold text-amber-200"
  }, "次の1枚 +", growthPct, "%"));
}
const SHIELD_ENTRY_LOOK = Object.freeze({
  INFERNO: Object.freeze({
    glow: '#f97316',
    light: '#fde68a',
    dim: 'rgba(127,29,29,.75)'
  }),
  EREBUS: Object.freeze({
    glow: '#db2777',
    light: '#f9a8d4',
    dim: 'rgba(20,2,16,.82)'
  }),
  ACHERON: Object.freeze({
    glow: '#6366f1',
    light: '#e0e7ff',
    dim: 'rgba(30,27,75,.8)'
  }),
  COCYTUS: Object.freeze({
    glow: '#22d3ee',
    light: '#ecfeff',
    dim: 'rgba(8,47,73,.75)'
  })
});
const SHIELD_ENTRY_LAYER_MS = 260;
const SHIELD_ENTRY_LAYER_START_MS = 1400;
function ShieldEntryFx({
  entry,
  onShown,
  onDone
}) {
  const look = SHIELD_ENTRY_LOOK[entry.rule] || SHIELD_ENTRY_LOOK.INFERNO;
  const [mode, setMode] = React.useState(null);
  const [center, setCenter] = React.useState(null);
  const timersRef = React.useRef([]);
  const clearTimers = () => {
    timersRef.current.forEach(t => clearTimeout(t));
    timersRef.current = [];
  };
  const later = (ms, f) => {
    timersRef.current.push(setTimeout(f, ms));
  };
  React.useEffect(() => {
    let waited = 0;
    const tryStart = () => {
      const blocking = typeof document !== 'undefined' && document.querySelector('[role="dialog"][aria-modal="true"]');
      if (blocking && waited < 30000) {
        waited += 250;
        later(250, tryStart);
        return;
      }
      const ring = typeof document !== 'undefined' ? document.querySelector('[data-enemy-ring]') : null;
      const r = ring && ring.getBoundingClientRect();
      setCenter(r && r.width > 0 ? {
        x: r.left + r.width / 2,
        y: r.top + r.height / 2,
        w: Math.max(120, r.width)
      } : {
        x: (typeof window !== 'undefined' ? window.innerWidth : 390) / 2,
        y: (typeof window !== 'undefined' ? window.innerHeight : 800) * 0.3,
        w: 180
      });
      const m = waited >= 30000 ? 'short' : entry.mode;
      setMode(m);
      if (m === 'short') {
        onShown(entry.total);
        later(650, () => onDone(entry.id));
        return;
      }
      for (let n = 1; n <= entry.total; n += 1) later(SHIELD_ENTRY_LAYER_START_MS + (n - 1) * SHIELD_ENTRY_LAYER_MS, () => onShown(n));
      later(SHIELD_ENTRY_LAYER_START_MS + entry.total * SHIELD_ENTRY_LAYER_MS + 350, () => onDone(entry.id));
    };
    tryStart();
    return clearTimers;
  }, [entry.id]);
  const skip = () => {
    clearTimers();
    onShown(entry.total);
    setMode('short');
    later(650, () => onDone(entry.id));
  };
  if (!mode || !center) return null;
  const gather = mode === 'long' ? Array.from({
    length: 14
  }, (_, k) => {
    const a = k / 14 * Math.PI * 2;
    const d = center.w * 1.1;
    return {
      k,
      dx: `${Math.round(Math.cos(a) * d)}px`,
      dy: `${Math.round(Math.sin(a) * d * 0.8)}px`
    };
  }) : [];
  return ReactDOM.createPortal(React.createElement("div", {
    "data-shield-entry-fx": mode,
    "data-shield-entry-rule": entry.rule,
    className: "fixed inset-0 z-[9300] overflow-hidden",
    style: {
      pointerEvents: mode === 'long' ? 'auto' : 'none'
    },
    onPointerDown: mode === 'long' ? e => {
      e.stopPropagation();
      skip();
    } : undefined,
    "aria-hidden": "true"
  }, React.createElement("style", null, INFERNO_SHIELD_CSS), mode === 'long' && React.createElement(React.Fragment, null, React.createElement("style", null, '[data-enemy-bar]{animation:mhShieldEntryBar .45s ease-out both}'), React.createElement("div", {
    className: "pointer-events-none absolute inset-0",
    style: {
      boxShadow: `inset 0 0 90px 30px ${look.dim}`,
      animation: 'mhShieldVignette 1.4s .45s ease-out both'
    }
  }), React.createElement("div", {
    className: "pointer-events-none absolute",
    style: {
      left: center.x,
      top: center.y,
      width: 0,
      height: 0
    }
  }, gather.map(g => React.createElement("i", {
    key: g.k,
    className: "absolute block h-[10px] w-[10px] rounded-full",
    style: {
      '--dx': g.dx,
      '--dy': g.dy,
      background: look.light,
      boxShadow: `0 0 12px 4px ${look.glow}`,
      animation: 'mhShieldEntryGather .5s .5s ease-in both'
    }
  }))), React.createElement("div", {
    className: "pointer-events-none absolute",
    style: {
      left: center.x,
      top: center.y,
      width: center.w * 1.2,
      height: center.w * 1.15,
      borderRadius: '46%',
      border: `3px solid ${look.light}`,
      background: `radial-gradient(ellipse,transparent 55%,${look.glow}55)`,
      boxShadow: `0 0 26px ${look.glow},inset 0 0 22px ${look.glow}`,
      animation: 'mhShieldEntryShell 1.2s .9s ease-out both'
    }
  })), mode === 'short' && React.createElement("div", {
    className: "pointer-events-none absolute rounded-full",
    style: {
      left: center.x,
      top: center.y,
      width: center.w * 1.3,
      height: center.w * 1.3,
      border: `3px solid ${look.light}`,
      boxShadow: `0 0 24px ${look.glow}`,
      animation: 'mhShieldEntryRing .5s ease-out both'
    }
  })), document.body);
}
function InfernoShieldBreakFx({
  fx,
  lite,
  onDone,
  rule
}) {
  const dark = rule === 'EREBUS';
  const dur = lite ? 1700 : fx.kind === 'final' ? 3600 : fx.kind === 'rush' ? 3300 : 2900;
  React.useEffect(() => {
    const t = setTimeout(() => onDone && onDone(fx.id), dur);
    return () => clearTimeout(t);
  }, [fx.id]);
  const final = fx.kind === 'final';
  const bandDelay = lite ? 0 : 1.25;
  const bandLen = dur / 1000 - bandDelay;
  const shards = lite ? [] : Array.from({
    length: final ? 30 : 18
  }, (_, k) => {
    const n = final ? 30 : 18;
    const ang = k / n * Math.PI * 2 + k % 2 * 0.3;
    const d = 90 + k * 37 % 170;
    return {
      k,
      dx: `${Math.round(Math.cos(ang) * d)}px`,
      dy: `${Math.round(Math.sin(ang) * d)}px`,
      rot: `${k * 47 % 360}deg`,
      w: 16 + k * 13 % 30,
      h: 7 + k * 7 % 10
    };
  });
  const gather = lite ? [] : Array.from({
    length: 12
  }, (_, k) => {
    const ang = k / 12 * Math.PI * 2;
    const d = 80 + k % 3 * 24;
    return {
      k,
      dx: `${Math.round(Math.cos(ang) * d)}px`,
      dy: `${Math.round(Math.sin(ang) * d * 0.6)}px`
    };
  });
  const band = fx.kind === 'rush' ? {
    cls: 'mh-shield-band-rush',
    bg: 'linear-gradient(90deg,rgba(30,10,60,.96),rgba(126,34,206,.96) 50%,rgba(30,10,60,.96))',
    line: '#f0abfc',
    glow: 'rgba(192,38,211,.9)',
    title: '⚡ 必殺技が連撃に!',
    sub: `次から必殺技が${fx.hits}回続けて来る${fx.left === 0 ? '(シールドは全部割れた)' : ''}`,
    big: `×${fx.hits}`
  } : final ? {
    cls: 'mh-shield-band-final',
    bg: 'linear-gradient(90deg,rgba(69,10,10,.97),rgba(185,28,28,.97) 50%,rgba(69,10,10,.97))',
    line: '#facc15',
    glow: 'rgba(250,204,21,.8)',
    title: `🔥 ${fx.name} 最終形態!`,
    sub: `シールドが全部割れた。必殺技が${fx.hits}連撃に・攻撃力 +${fx.atkPct}%`,
    big: null
  } : {
    cls: 'mh-shield-band-mid',
    bg: 'linear-gradient(90deg,rgba(69,10,10,.96),rgba(185,28,28,.96) 50%,rgba(69,10,10,.96))',
    line: '#fb923c',
    glow: 'rgba(239,68,68,.8)',
    title: `🔥 ${fx.name}が怒った!`,
    sub: `${fx.left === 0 ? 'シールドが全部割れた。' : ''}攻撃力 +${fx.atkPct}%`,
    big: null
  };
  const darkBand = !dark ? null : fx.kind === 'rush' ? {
    bg: 'linear-gradient(90deg,rgba(2,0,12,.97),rgba(91,33,182,.97) 50%,rgba(2,0,12,.97))',
    line: '#c4b5fd',
    glow: 'rgba(124,58,237,.9)'
  } : final ? {
    bg: 'linear-gradient(90deg,rgba(2,0,12,.98),rgba(112,26,117,.97) 50%,rgba(2,0,12,.98))',
    line: '#facc15',
    glow: 'rgba(219,39,119,.85)',
    title: `🌑 ${fx.name} 最終形態!`
  } : {
    bg: 'linear-gradient(90deg,rgba(2,0,12,.97),rgba(76,29,149,.97) 50%,rgba(2,0,12,.97))',
    line: '#c4b5fd',
    glow: 'rgba(124,58,237,.9)',
    title: `🌑 ${fx.name}が闇をまとった!`
  };
  const bandLook = darkBand ? {
    ...band,
    ...darkBand
  } : band;
  const creep = dark && !lite ? Array.from({
    length: 8
  }, (_, k) => ({
    k,
    left: k % 2 === 1,
    top: 8 + k * 11,
    len: 34 + k * 37 % 22,
    h: 16 + k % 3 * 8
  })) : [];
  return ReactDOM.createPortal(React.createElement("div", {
    "data-inferno-shield-fx": fx.kind,
    "data-inferno-shield-look": dark ? 'EREBUS' : undefined,
    "data-inferno-shield-broken": fx.broken,
    className: "fixed inset-0 z-[9400] overflow-hidden pointer-events-none",
    "aria-live": "polite"
  }, React.createElement("style", null, INFERNO_SHIELD_CSS), !lite && dark && React.createElement(React.Fragment, null, React.createElement("div", {
    className: "absolute inset-0",
    style: {
      boxShadow: 'inset 0 0 120px 60px rgba(2,0,12,.92)',
      background: 'radial-gradient(ellipse at 50% 30%,transparent 30%,rgba(30,10,60,.55) 80%)',
      animation: 'mhShieldVignette 1.6s ease-out both'
    }
  }), creep.map(c => React.createElement("i", {
    key: c.k,
    className: "absolute block rounded-full",
    style: {
      top: `${c.top}%`,
      [c.left ? 'left' : 'right']: 0,
      width: `${c.len}vw`,
      height: `${c.h}px`,
      '--from': c.left ? '-100%' : '100%',
      background: `linear-gradient(${c.left ? 90 : 270}deg,rgba(2,0,12,.95),rgba(76,29,149,.7) 70%,rgba(167,139,250,0))`,
      filter: 'blur(3px)',
      animation: 'mhShieldDarkCreep 1.4s ease-out both'
    }
  })), React.createElement("div", {
    className: "absolute inset-0",
    style: {
      background: 'radial-gradient(circle at 50% 30%,rgba(2,0,12,.98) 0,rgba(2,0,12,.9) 12%,rgba(76,29,149,.55) 38%,rgba(2,0,12,.6) 85%)',
      animation: `mhShieldFlash ${final ? 1.3 : 1}s .8s ease-out both`
    }
  }), React.createElement("div", {
    className: "absolute left-1/2 top-[30%] rounded-full",
    style: {
      width: final ? 150 : 110,
      height: final ? 150 : 110,
      background: '#000',
      boxShadow: `0 0 0 4px ${final ? '#facc15' : '#a78bfa'},0 0 40px 16px rgba(124,58,237,.95),inset 0 0 30px rgba(167,139,250,.6)`,
      animation: 'mhShieldHole 1.5s .7s ease-out both'
    }
  }), [0, 1, 2, ...(final ? [3] : [])].map(n => React.createElement("div", {
    key: n,
    className: "absolute left-1/2 top-[30%] rounded-full",
    style: {
      width: `${180 + n * 70}px`,
      height: `${180 + n * 70}px`,
      border: `2px dashed rgba(196,181,253,${.75 - n * .14})`,
      animation: `mhShieldRingIn 1s ${.8 + n * .1}s ease-in both`
    }
  })), React.createElement("div", {
    className: "absolute left-1/2 top-[30%]",
    style: {
      width: 0,
      height: 0
    }
  }, shards.map(s => React.createElement("i", {
    key: s.k,
    className: "absolute block",
    style: {
      '--dx': s.dx,
      '--dy': s.dy,
      '--rot': s.rot,
      width: `${s.w}px`,
      height: `${s.h}px`,
      background: '#05020c',
      border: '1px solid #c4b5fd',
      boxShadow: '0 0 6px #7c3aed',
      animation: 'mhShieldSuck 1s .85s cubic-bezier(.5,0,.8,.4) both'
    }
  }))), React.createElement("div", {
    className: "absolute left-1/2 top-[22%] whitespace-nowrap text-center font-black italic leading-none",
    style: {
      color: '#0b0614',
      fontSize: final ? 'min(46px,11.5vw)' : 'min(42px,11vw)',
      WebkitTextStroke: '2px #c4b5fd',
      textShadow: '0 0 18px #a855f7,0 0 40px #7c3aed',
      animation: `mhShieldWord 1.5s .9s ease-out both`
    }
  }, final ? React.createElement(React.Fragment, null, "ALL SHADOW", React.createElement("br", null), "BREAK!!") : React.createElement(React.Fragment, null, "SHADOW", React.createElement("br", null), "BREAK!!"))), !lite && !dark && React.createElement(React.Fragment, null, React.createElement("div", {
    className: "absolute inset-0",
    style: {
      boxShadow: 'inset 0 0 90px 34px rgba(127,29,29,.8)',
      animation: 'mhShieldVignette 1.3s ease-out both'
    }
  }), React.createElement("div", {
    className: "absolute left-1/2 top-[22%]",
    style: {
      width: 0,
      height: 0
    }
  }, gather.map(g => React.createElement("i", {
    key: g.k,
    className: "absolute block h-[8px] w-[8px] rounded-full bg-white",
    style: {
      '--dx': g.dx,
      '--dy': g.dy,
      boxShadow: '0 0 10px 4px #fbbf24',
      animation: 'mhShieldGather .6s .2s ease-in both'
    }
  }))), React.createElement("div", {
    className: "absolute inset-0",
    style: {
      background: `radial-gradient(circle at 50% 24%,rgba(255,255,255,${final ? .97 : .9}),rgba(253,186,116,${final ? .8 : .6}) 35%,rgba(${final ? '220,38,38,.65' : '127,29,29,.35'}) 75%)`,
      animation: `mhShieldFlash ${final ? 1.1 : .8}s .8s ease-out both`
    }
  }), [0, ...(final ? [1, 2] : [])].map(n => React.createElement("div", {
    key: n,
    className: "absolute left-1/2 top-[30%] rounded-full",
    style: {
      width: `${180 + n * 70}px`,
      height: `${180 + n * 70}px`,
      border: `${6 - n}px solid ${['rgba(249,115,22,.95)', 'rgba(239,68,68,.9)', 'rgba(250,204,21,.85)'][n]}`,
      boxShadow: `0 0 30px 10px ${['rgba(249,115,22,.7)', 'rgba(239,68,68,.6)', 'rgba(250,204,21,.6)'][n]}`,
      animation: `mhShieldRing .9s ${.8 + n * .12}s ease-out both`
    }
  })), React.createElement("div", {
    className: "absolute left-1/2 top-[18%]",
    style: {
      width: 0,
      height: 0
    }
  }, shards.map(s => React.createElement("i", {
    key: s.k,
    className: "absolute block",
    style: {
      '--dx': s.dx,
      '--dy': s.dy,
      '--rot': s.rot,
      width: `${s.w}px`,
      height: `${s.h}px`,
      background: 'linear-gradient(90deg,#fffbeb,#fbbf24 40%,#f97316)',
      clipPath: 'polygon(0 20%,85% 0,100% 80%,10% 100%)',
      boxShadow: '0 0 10px #fb923c',
      animation: 'mhShieldShard 1s .8s cubic-bezier(.2,.7,.3,1) both'
    }
  }))), React.createElement("div", {
    className: "absolute left-1/2 top-[22%] whitespace-nowrap text-center font-black italic leading-none text-white",
    style: {
      fontSize: final ? 'min(48px,12vw)' : 'min(42px,11vw)',
      WebkitTextStroke: '2px #9a3412',
      textShadow: '0 0 18px #f97316,0 0 40px #ef4444,0 4px 0 #7c2d12',
      animation: `mhShieldWord 1.5s .8s ease-out both`
    }
  }, final ? React.createElement(React.Fragment, null, "ALL SHIELD", React.createElement("br", null), "BREAK!!") : React.createElement(React.Fragment, null, "SHIELD", React.createElement("br", null), "BREAK!!"))), React.createElement("div", {
    "data-inferno-shield-band": fx.kind,
    className: "absolute inset-x-0 top-[38%] px-3.5 py-2.5",
    style: {
      background: bandLook.bg,
      borderTop: `3px solid ${bandLook.line}`,
      borderBottom: `3px solid ${bandLook.line}`,
      boxShadow: `0 0 26px ${bandLook.glow}`,
      animation: `mhShieldBand ${bandLen}s ${bandDelay}s ease-out both`
    }
  }, React.createElement("div", {
    className: "flex items-center gap-2.5"
  }, band.big && React.createElement("div", {
    className: "shrink-0 text-[42px] font-black italic leading-none text-white",
    style: {
      WebkitTextStroke: '2px #701a75',
      textShadow: '0 0 16px #e879f9'
    }
  }, band.big), React.createElement("div", {
    className: "min-w-0"
  }, React.createElement("div", {
    className: "text-[20px] font-black italic leading-tight",
    style: {
      color: final ? '#fef08a' : fx.kind === 'rush' || dark ? '#fdf4ff' : '#fecaca',
      textShadow: `0 2px 0 ${dark ? '#1e1b4b' : '#7c2d12'}`
    }
  }, bandLook.title), React.createElement("div", {
    className: "mt-1 text-[13px] font-extrabold leading-snug text-white"
  }, band.sub))))), document.body);
}
const tacticsPopupShortText = text => {
  const t = String(text == null ? '' : text);
  if ([...t].length <= 9) return t;
  if (/^\S+ \S+ \d+\/\d+$/.test(t) && [...t].length <= 16) return t;
  if (/(のこり\d+回|これで最後)$/.test(t) && [...t].length <= 16) return t;
  if (/^EX /.test(t)) {
    const m = t.match(/^(.*[!！])/);
    return m ? m[1] : t;
  }
  const bang = t.match(/^(.+?[!！])/);
  if (bang) return bang[1];
  const k = t.search(/[\s　・、]/);
  return k > 0 ? t.slice(0, k) : t;
};
const TacticsSlotIdleArt = React.memo(({
  baseId,
  src,
  alt
}) => React.createElement(MonsterIdleArt, {
  baseId: baseId,
  image: React.createElement(DyedMonsterImage, {
    battleArt: true,
    baseId: baseId,
    src: src,
    alt: alt,
    style: {
      width: '58px',
      height: '58px'
    },
    className: "z-10 object-contain drop-shadow-md"
  })
}));
function BattleScreen({
  battleOverlayOpen = false,
  applyTurnDamageReduction,
  attackAnim,
  autoBattle,
  autoBattleRef,
  autoRepeat,
  battleFxSettings,
  onBattleFxAutoStep,
  battleIntimidate,
  battleScenarioRef,
  battleScreenActive,
  battleScreenStyle,
  battleSoulMasus,
  battleSpeed,
  battleTutorial,
  battleTutorialAllowsEmergency,
  battleTutorialCardAllowed,
  battleTutorialCardKind,
  battleTutorialCardTarget,
  battleTutorialNeed,
  battleTutorialNeedCard,
  battleTutorialSpotClass,
  battleTutorialStep,
  cardAssignments,
  cardDragActiveRef,
  cardEffectMultiplier,
  cardLimit,
  makeCardHalveCounter,
  cardNeedsMonster,
  cycleActiveUniqueForSlot,
  cycleBattleAuto,
  cycleBattleSpeed,
  cycleEcoMode,
  debugBattle,
  difficulty,
  dismissQuickRhythmIntro,
  distTotalBonus,
  dragOverSlot,
  dragState,
  ecoBattleView,
  ecoMode,
  effectiveMaxGuts,
  effectiveMaxHp,
  enemy,
  enemyAttackAnim,
  enemyAttackFx,
  enemyDist,
  enemyIntent,
  enemyNextIntent,
  enemyRevivalUsed,
  enemySkillName,
  extremeDifficulty,
  extremeRun,
  extremeRunRef,
  focusedCard,
  getAttackPredictedDmg,
  getAvailableUniquesForSlot,
  getCardGuts,
  getDmg,
  getIncomingDamageBeforeTurnReduction,
  getMasuMon,
  getNextTurnBuff,
  getPermaBuff,
  getTurnBuff,
  getWaveBuff,
  guardCardWeight,
  guardFx,
  guardImpact,
  guardLevel,
  guardValueOf,
  tacticsSlotGuardValue,
  guts,
  hand,
  heroCardBonus,
  heroDist,
  hp,
  iceLockActive,
  iceLockPreparing,
  iceLockTurns,
  isAssistCard,
  isAttackCard,
  isBusy,
  isHeroSlotMon,
  kikiCardBonus,
  liteBattleView,
  mainHero,
  openHelp,
  ownedTeachings,
  ownedUniques,
  pendingCard,
  pendingCardGuts,
  popups,
  previewLocalBoosts,
  processTurn,
  quickRhythmIntroVisible,
  quickToRhythmButtonNode,
  quickToCardButtonNode,
  renderQuickRunBattleBand,
  runMode,
  safeDifficulty,
  score,
  selectedCardGuts,
  selectedCards,
  setCardAssignments,
  setDragState,
  setFocusedCard,
  setPendingCard,
  setShowAutoBgmPicker,
  setShowBattleLog,
  setShowDeckInfo,
  setShowEnemyInfo,
  setShowHeroInfo,
  setShowQuitConfirm,
  setShowSoulBattleEffects,
  setSkillPicker,
  setSlotSettle,
  slotMaxUses,
  slotSettle,
  slotSkill,
  slotUniqueChoice,
  slots,
  soulBattleParty,
  soulCoordinationCardBonus,
  suppressCardClickRef,
  tacticsCanAssign,
  tacticsCardBlock,
  enemyDebuffs,
  battleUnitStatusOf,
  battleEnemyStatus,
  enemyStackCounts,
  debugStackMarks,
  tacticsSlotCountersAt,
  discardCards,
  actionUsed,
  tacticsCardGenre,
  tacticsCardScope,
  tacticsSlotFx,
  tacticsUnits,
  tacticsExInfo,
  activateTacticsEx,
  tacticsExCutin,
  hamCounterFx,
  skipHamCounterFx,
  tacticsExTurnUsed,
  passTacticsTurn,
  tacticsCoverSlot,
  tacticsHate,
  tacticsHateOn,
  aiCopy,
  aiCopyPreviewDmg = 0,
  tacticsExEffectsAt,
  tacticsExEnemyEffects,
  aiCopyHitting = false,
  tacticsExIntroVisible,
  dismissTacticsExIntro,
  tacticsExTapHintOn = false,
  markTacticsExTapHintSeen = null,
  tacticsPandoraForms,
  trickStartView,
  kyubiOrihimeStackMarks,
  sweetStackView,
  bowStackView,
  fateWheelView,
  tacticsShields,
  enemyConfuseTurns,
  luckBanners,
  teachingFx,
  totalTurnCount,
  turnCount,
  ultimateDistanceBreakLevels,
  ultraBattleView,
  enemyDefeating,
  unifiedSpecialDefense,
  useEmergency,
  wave,
  raidXmasChain = null
}) {
  const [buffDetail, setBuffDetail] = useState(false);
  const [totalDetailOpen, setTotalDetailOpen] = useState(false);
  const battleBuffChips = () => {
    const chips = [];
    const chip = (key, mark, label, value, tone, opts) => {
      const o = opts || {};
      chips.push({
        key,
        mark,
        label,
        value,
        tone,
        short: o.short != null ? o.short : value,
        pulse: !!o.pulse,
        glow: o.glow || '',
        owner: Number.isInteger(o.owner) ? o.owner : null
      });
    };
    const ownerOf = key => key === 'party' ? heroDist : Number(key);
    const atkPct = Math.floor((getPermaBuff('atkPct') + getPermaBuff('muaAtkPct')) * 100);
    if (atkPct > 0) chip('atk', React.createElement(Sword, {
      size: 9
    }), '攻撃力', `+${atkPct}%`, 'text-red-500 border-red-500/50');
    const dmgCutPct = Math.floor(getPermaBuff('dmgCutPct') * 100);
    if (dmgCutPct > 0) chip('dmgCut', React.createElement(Shield, {
      size: 9
    }), '被ダメ', `-${dmgCutPct}%`, 'text-emerald-500 border-emerald-500/50');
    const defPct = Math.floor(getPermaBuff('defPct') * 100);
    if (defPct > 0) chip('def', React.createElement(Shield, {
      size: 9
    }), '丈夫さ', `+${defPct}%`, 'text-emerald-500 border-emerald-500/50');
    const muaHpPct = Math.floor(getPermaBuff('muaHpPct') * 100);
    if (muaHpPct > 0) chip('muaHp', React.createElement(Heart, {
      size: 9
    }), 'ライフ', `+${muaHpPct}%`, 'text-pink-500 border-pink-500/50');
    const muaGutsPct = Math.floor(getPermaBuff('muaGutsPct') * 100);
    if (muaGutsPct > 0) chip('muaGuts', React.createElement(Zap, {
      size: 9
    }), 'ガッツ', `+${muaGutsPct}%`, 'text-amber-500 border-amber-500/50');
    const critRate = Math.round(getPermaBuff('critRatePct') * 100);
    if (critRate > 0) chip('critRate', React.createElement(Sparkles, {
      size: 9
    }), 'クリ率', `+${critRate}%`, 'text-yellow-400 border-yellow-400/50');
    const critDmg = Math.round(getPermaBuff('critDmgPct') * 100);
    if (critDmg > 0) chip('critDmg', React.createElement(Sparkles, {
      size: 9
    }), 'クリダメ', `+${critDmg}%`, 'text-yellow-400 border-yellow-400/50');
    const comboDmg = Math.round(getPermaBuff('comboDmgPct') * 100);
    if (comboDmg > 0) chip('combo', React.createElement(Sword, {
      size: 9
    }), '連撃', `+${comboDmg}%`, 'text-cyan-400 border-cyan-400/50');
    if (getPermaBuff('globalComboDmgPct') > 0) chip('globalCombo', React.createElement(Sword, {
      size: 9
    }), '全体連撃', `+${Math.round(getPermaBuff('globalComboDmgPct') * 100)}%`, 'text-sky-300 border-sky-300/50');
    if (kikiCardBonus > 0) chip('kikiCard', React.createElement(PlusCircle, {
      size: 9
    }), 'カード上限', `+1（残り${Math.ceil(getPermaBuff('kikiCardBonusTurns'))}T）`, 'text-violet-300 border-violet-300/50', {
      short: '+1'
    });
    if (getPermaBuff('kyukoCutTurns') > 0 && getPermaBuff('kyukoCutRate') > 0) {
      const ks = getPermaBuff('kyukoCutSlot');
      const kName = Array.isArray(tacticsUnits) && Number.isInteger(ks) && ks >= 0 ? slots[ks]?.name || '' : '';
      const kPct = Math.round(getPermaBuff('kyukoCutRate') * 100);
      chip('kyukoCut', React.createElement(Shield, {
        size: 9
      }), kName ? `${kName}の被ダメ` : '被ダメ', `-${kPct}%（残り${Math.ceil(getPermaBuff('kyukoCutTurns'))}T）`, 'text-pink-300 border-pink-300/50', {
        short: kName ? `${[...kName].slice(0, 4).join('')} -${kPct}%` : `-${kPct}%`,
        ...(kName ? {
          owner: ks
        } : {})
      });
    }
    if (getPermaBuff('kenshiComboPower') > 0 || getPermaBuff('kenshiExtraCombo') > 0) {
      const kenshiExtra = getPermaBuff('kenshiExtraCombo');
      chip('kenshi', React.createElement(Sword, {
        size: 9
      }), '連撃パワー', `${getPermaBuff('kenshiComboPower')}/${KENSHI_COMBO_POWER_MAX}${kenshiExtra > 0 ? `・追加連撃 +${kenshiExtra}` : ''}`, 'text-violet-300 border-violet-300/50', {
        short: `${getPermaBuff('kenshiComboPower')}/${KENSHI_COMBO_POWER_MAX}`
      });
    }
    chip('autoHp', React.createElement(Heart, {
      size: 9
    }), 'ライフ回復', `${Math.round(getPermaBuff('autoHpRecovery', 0.1) * 100)}%`, getPermaBuff('autoHpRecovery', 0.1) >= 0.1 ? 'text-rose-400 border-rose-400/50' : 'text-red-400 border-red-400/50');
    chip('autoGuts', React.createElement(Zap, {
      size: 9
    }), 'ガッツ回復', `${Math.round(applyIceRulerAutoGutsRecovery(Math.max(0, 0.05 + (getPermaBuff('autoHpRecovery', 0.1) - 0.1)) + getPermaBuff('gutsRecoverPct'), mainHero?.id, iceLockActive, heroDist, enemyDist) * 100)}%`, 'text-amber-400 border-amber-400/50');
    if (getPermaBuff('poltzCharges') > 0) chip('poltz', React.createElement(Zap, {
      size: 9
    }), BREEDER_EVO_NAMES.poltz[Math.max(0, Math.min(getPermaBuff('poltzTier'), 2))], `×${Math.floor(getPermaBuff('poltzCharges'))}`, 'text-lime-300 border-lime-400/50', {
      pulse: true
    });
    Object.entries(trickStartView || {}).forEach(([key, st]) => {
      const parts = [st?.atk > 0 ? `ち+${st.atk * 20}%` : null, st?.def > 0 ? `丈+${st.def * 20}%` : null, st?.regen > 0 ? `回+${st.regen * 5}%` : null].filter(Boolean);
      if (!parts.length) return;
      const who = key === 'party' ? '' : slots[Number(key)]?.name || '';
      chip(`trick${key}`, React.createElement(Sparkles, {
        size: 9
      }), `${who}トリック`, parts.join(' '), 'text-violet-300 border-violet-400/50', {
        short: parts.join(' '),
        owner: ownerOf(key)
      });
    });
    Object.entries(sweetStackView || {}).forEach(([key, n]) => {
      const ownerId = key === 'party' ? mainHero?.id : slots[Number(key)]?.id;
      const trait = sweetStackTraitOf(ownerId),
        count = sweetStackCountOf(n);
      if (!trait || count <= 0) return;
      const who = key === 'party' ? '' : slots[Number(key)]?.name || '';
      chip(`sweet${key}`, React.createElement(Sparkles, {
        size: 9
      }), `${who}${trait.label}`, `${trait.icon}${count}/${SWEET_STACK_MAX} ${sweetStackEffectText(ownerId, count)}`, trait.kind === 'cookie' ? 'text-pink-300 border-pink-400/50' : 'text-fuchsia-300 border-fuchsia-400/50', {
        short: `${trait.icon}${count}/${SWEET_STACK_MAX}`,
        owner: ownerOf(key),
        pulse: count >= SWEET_STACK_MAX,
        glow: trait.kind === 'cookie' && count >= SWEET_STACK_MAX ? 'mh-cookie-full' : ''
      });
    });
    Object.entries(bowStackView || {}).forEach(([key, n]) => {
      const c = Math.max(0, Math.floor(Number(n) || 0));
      if (c > 0) chip(`bow${key}`, React.createElement(Sword, {
        size: 9
      }), `${slots[Number(key)]?.name || ''}旋律`, `与ダメ+${c * 5}%`, 'text-fuchsia-300 border-fuchsia-400/50', {
        short: `+${c * 5}%`,
        owner: ownerOf(key)
      });
    });
    {
      const fate = getPermaBuff('fateStacks', null);
      Object.keys(fate?.bySlot || {}).forEach(key => {
        const st = fateSlotStacksOf(fate, key);
        const parts = [st.combo > 0 ? `連撃+${st.combo * 10}%` : null, st.atk > 0 ? `ち+${st.atk * 15}%` : null].filter(Boolean);
        if (parts.length) chip(`fate${key}`, React.createElement(Star, {
          size: 9
        }), `${slots[Number(key)]?.name || ''}運命`, parts.join(' '), 'text-amber-300 border-amber-400/50', {
          short: parts.join(' '),
          owner: ownerOf(key)
        });
      });
      if (fateCount(fate?.coinGuts) > 0) chip('fateCoinGuts', React.createElement(Zap, {
        size: 9
      }), '運命のコイン消費', `+${fateCount(fate.coinGuts) * 20}%`, 'text-slate-300 border-slate-400/50');
    }
    if (getNextTurnBuff('melosoFullRecoveryMult', 0) > 0) chip('meloso', React.createElement(Heart, {
      size: 9
    }), '次ターン全回復', '', 'text-rose-300 border-rose-400/50', {
      pulse: true
    });
    if (getTurnBuff('atkMult', 1.0) > 1) chip('boost', React.createElement(Sparkles, {
      size: 9
    }), 'Boost', `x${getTurnBuff('atkMult', 1.0).toFixed(1)}`, 'text-red-500 border-red-500/50', {
      pulse: true
    });
    if (getTurnBuff('guaranteedCrit', false)) chip('critFix', React.createElement(Target, {
      size: 9
    }), '会心予約', '', 'text-orange-400 border-orange-500/50', {
      pulse: true
    });
    if (getTurnBuff('erubinIsshen', null) != null) chip('erubinIsshen', React.createElement(Target, {
      size: 9
    }), '一閃の構え', getTurnBuff('erubinIsshen', 0) > 0 ? `固有技 会心+${Math.round(getTurnBuff('erubinIsshen', 0) * 100)}%` : '固有技 会心', 'text-amber-200 border-amber-300/60', {
      pulse: true,
      short: '一閃'
    });
    if (getTurnBuff('zeroGuts', false) || getNextTurnBuff('zeroGuts', false)) chip('zeroGuts', React.createElement(Star, {
      size: 9
    }), '0消費中', '', 'text-blue-400 border-blue-500/50', {
      pulse: true
    });
    if (getNextTurnBuff('reflect', false)) chip('reflectNext', React.createElement(RefreshCcw, {
      size: 9
    }), '次反射', '', 'text-purple-400 border-purple-500/50', {
      pulse: true
    });
    if (getTurnBuff('reflect', false)) chip('reflectNow', React.createElement(RefreshCcw, {
      size: 9
    }), '反射待機', '', 'text-purple-300 border-purple-400', {
      pulse: true
    });
    if (getNextTurnBuff('takenDamageMult', 1.0) < 1) chip('takenNext', React.createElement(Shield, {
      size: 9
    }), '次T被ダメ', `-${Math.round((1 - getNextTurnBuff('takenDamageMult', 1.0)) * 100)}%`, 'text-pink-400 border-pink-500/50', {
      pulse: true
    });
    if (getTurnBuff('takenDamageMult', 1.0) < 1) chip('takenNow', React.createElement(Shield, {
      size: 9
    }), '被ダメ', `-${Math.round((1 - getTurnBuff('takenDamageMult', 1.0)) * 100)}%`, 'text-pink-300 border-pink-400', {
      pulse: true
    });
    if (getNextTurnBuff('gutsCostMult', 1.0) > 1) chip('costNext', React.createElement(Zap, {
      size: 9
    }), '次ターン消費ガッツ', `+${Math.round((getNextTurnBuff('gutsCostMult', 1.0) - 1) * 100)}%`, 'text-amber-400 border-amber-500/50', {
      pulse: true
    });
    if (getTurnBuff('gutsCostMult', 1.0) > 1) chip('costNow', React.createElement(Zap, {
      size: 9
    }), '消費ガッツ', `+${Math.round((getTurnBuff('gutsCostMult', 1.0) - 1) * 100)}%`, 'text-amber-300 border-amber-400', {
      pulse: true
    });
    return chips;
  };
  const allyStackCounts = (() => {
    const out = {};
    const put = (i, kind, n, keepZero = false) => {
      if (!Number.isInteger(i) || i < 0) return;
      const c = Math.max(0, Math.floor(Number(n) || 0));
      if (c <= 0 && !keepZero) return;
      out[i] = {
        ...(out[i] || {}),
        [kind]: (out[i] && out[i][kind] || 0) + c
      };
    };
    const slotOfKey = key => key === 'party' ? heroDist : Number(key);
    if (Array.isArray(tacticsUnits)) slots.forEach((m, i) => {
      const t = sweetStackTraitOf(m?.id);
      if (t) put(i, t.kind === 'cookie' ? 'cookie' : 'note', 0, true);
    });else {
      const t = sweetStackTraitOf(mainHero?.id);
      if (t) put(heroDist, t.kind === 'cookie' ? 'cookie' : 'note', 0, true);
    }
    Object.entries(sweetStackView || {}).forEach(([key, n]) => {
      const i = slotOfKey(key),
        t = sweetStackTraitOf(key === 'party' ? mainHero?.id : slots[i]?.id);
      if (t) put(i, t.kind === 'cookie' ? 'cookie' : 'note', sweetStackCountOf(n), true);
    });
    Object.entries(bowStackView || {}).forEach(([key, n]) => put(Number(key), 'bow', n));
    Object.entries(trickStartView || {}).forEach(([key, st]) => {
      const i = slotOfKey(key);
      put(i, 'trickAtk', st?.atk);
      put(i, 'trickDef', st?.def);
      put(i, 'trickRegen', st?.regen);
    });
    const fate = getPermaBuff('fateStacks', null);
    Object.keys(fate?.bySlot || {}).forEach(key => {
      const st = fateSlotStacksOf(fate, key);
      put(Number(key), 'fateCombo', st.combo);
      put(Number(key), 'fateAtk', st.atk);
    });
    if (getPermaBuff('kenshiComboPower') > 0) {
      const k = slots.findIndex(m => m?.id === 'KenshiMocchi');
      put(k >= 0 ? k : heroDist, 'kenshi', getPermaBuff('kenshiComboPower'));
    }
    if (typeof tacticsSlotCountersAt === 'function') slots.forEach((m, i) => {
      if (!m) return;
      const c = tacticsSlotCountersAt(i) || {};
      put(i, 'exTurns', c.exTurns);
      put(i, 'avoid', c.avoid);
      put(i, 'konjo', c.konjo);
    });
    Object.entries(kyubiOrihimeStackMarks || {}).forEach(([i, c]) => Object.entries(c || {}).forEach(([kind, n]) => put(Number(i), kind, n)));
    if (debugStackMarks && debugStackMarks.ally) Object.entries(debugStackMarks.ally).forEach(([i, c]) => {
      out[Number(i)] = {
        ...(c || {})
      };
    });
    return out;
  })();
  const slotEffectsOf = i => {
    if (!Array.isArray(slots) || !slots[i]) return null;
    if (typeof tacticsExEffectsAt === 'function') return tacticsExEffectsAt(i, allyStackCounts[i]) || [];
    if (!Array.isArray(tacticsUnits) && typeof classicEffectsFromChips === 'function') return classicEffectsFromChips(battleBuffChips(), i, allyStackCounts[i]) || [];
    return null;
  };
  const [enemyDebuffOpen, setEnemyDebuffOpen] = useState(false);
  const raidGrowthOn = runMode === BATTLE_MODE_RAID_JACK_A;
  const raidGrowth = raidGrowthOn ? raidJackGrowthAt(turnCount) : null;
  const [raidGrowthOpen, setRaidGrowthOpen] = useState(false);
  const [raidGrowthBanner, setRaidGrowthBanner] = useState(null);
  useEffect(() => {
    if (!raidGrowthOn || turnCount < 2) {
      setRaidGrowthBanner(null);
      return undefined;
    }
    setRaidGrowthBanner({
      turn: turnCount,
      key: `${turnCount}-${Date.now()}`
    });
    const timer = setTimeout(() => setRaidGrowthBanner(null), 3200);
    return () => clearTimeout(timer);
  }, [raidGrowthOn, turnCount]);
  const [attackAim, setAttackAim] = useState(null);
  const aimMeasuredSlotRef = React.useRef(null);
  React.useLayoutEffect(() => {
    if (!attackAnim) {
      aimMeasuredSlotRef.current = null;
      return;
    }
    if (ecoBattleView) return;
    if (aimMeasuredSlotRef.current === attackAnim.slotIndex) return;
    aimMeasuredSlotRef.current = attackAnim.slotIndex;
    const aim = measureAttackAim(attackAnim.slotIndex);
    setAttackAim(prev => prev && aim && prev.slotIndex === aim.slotIndex && prev.dx === aim.dx && prev.dy === aim.dy ? prev : aim);
  }, [attackAnim, ecoBattleView]);
  const [showBattleMenu, setShowBattleMenu] = useState(false);
  const [exPanelSlot, setExPanelSlotRaw] = useState(null);
  const [exChoosing, setExChoosing] = useState(false);
  const [exTab, setExTab] = useState('ex');
  const setExPanelSlot = slot => {
    setExChoosing(false);
    setExTab('ex');
    setExPanelSlotRaw(slot);
  };
  const [unitDetail, setUnitDetail] = useState(null);
  const exPanel = exPanelSlot != null && tacticsExInfo ? tacticsExInfo(exPanelSlot) : null;
  const tacticsNewLayout = Array.isArray(tacticsUnits) && normalizeBattleScreenStyle(battleScreenStyle) === 'TACTICS_NEW';
  const [exTapHint, setExTapHint] = useState(null);
  const exTapCandidate = tacticsNewLayout && tacticsExTapHintOn && !isBusy && !autoBattle && typeof tacticsExInfo === 'function' ? [0, 1, 2, 3].find(i => {
    const x = slots[i] ? tacticsExInfo(i) : null;
    return !!(x && x.check && x.check.ok);
  }) : undefined;
  useEffect(() => {
    if (exTapCandidate === undefined || exTapHint) return;
    setExTapHint({
      slot: exTapCandidate,
      turn: turnCount
    });
    if (typeof markTacticsExTapHintSeen === 'function') markTacticsExTapHintSeen();
  }, [exTapCandidate]);
  const exTapHintSlot = exTapHint && exTapHint.turn === turnCount && !isBusy ? exTapHint.slot : null;
  const [copyHandOpen, setCopyHandOpen] = useState(false);
  const [copyGhost, setCopyGhost] = useState(null);
  const copyPrevRef = useRef(null);
  useEffect(() => {
    if (aiCopy) {
      copyPrevRef.current = aiCopy;
      setCopyGhost(null);
      return undefined;
    }
    const prev = copyPrevRef.current;
    copyPrevRef.current = null;
    setCopyHandOpen(false);
    if (!prev) return undefined;
    setCopyGhost({
      ...prev,
      fx: 'vanish'
    });
    const timer = setTimeout(() => setCopyGhost(null), 700);
    return () => clearTimeout(timer);
  }, [aiCopy]);
  const shownAiCopy = aiCopy || copyGhost;
  const tacticsCopyOutside = !!(Array.isArray(tacticsUnits) && shownAiCopy && (normalizeBattleScreenStyle(battleScreenStyle) !== 'TACTICS_NEW' || shownAiCopy.stacked || Array.isArray(slots) && slots.length > 0 && slots.every(Boolean)));
  const classicAiCopy = !Array.isArray(tacticsUnits) ? shownAiCopy || null : null;
  const copyFloat = classicAiCopy || (tacticsCopyOutside ? shownAiCopy : null);
  const battleFx = normalizeBattleFxSettings(battleFxSettings);
  const fxLoad = battleFx.load;
  const fxRestEnabled = battleFx.restPause === 'ON';
  const idleMotionOff = battleFx.idleMotion === 'OFF' || fxLoad === 'LIGHT';
  const shakeOff = battleFx.shake === 'OFF';
  const infernoShellView = enemy ? enemyShellView(enemy) : null;
  const infernoShellRule = specialRuleDifficultyForRun(runMode, difficulty, extremeRunRef.current, extremeDifficulty);
  const [infernoShellFx, setInfernoShellFx] = useState(null);
  const [heldLuckBanners, setHeldLuckBanners] = useState([]);
  useEffect(() => {
    if (!teachingFx || !Array.isArray(luckBanners) || !luckBanners.length) return;
    setHeldLuckBanners(prev => {
      const ids = new Set(prev.map(b => b.id));
      const add = luckBanners.filter(b => b && !ids.has(b.id));
      return add.length ? [...prev, ...add] : prev;
    });
  }, [teachingFx, luckBanners]);
  useEffect(() => {
    if (teachingFx || !heldLuckBanners.length) return undefined;
    const t = setTimeout(() => setHeldLuckBanners([]), 2400);
    return () => clearTimeout(t);
  }, [teachingFx, heldLuckBanners.length]);
  const shownLuckBanners = teachingFx ? [] : (() => {
    const live = Array.isArray(luckBanners) ? luckBanners : [];
    const ids = new Set(live.map(b => b.id));
    return [...heldLuckBanners.filter(b => !ids.has(b.id)), ...live];
  })();
  const infernoFloatShift = infernoShellView?.total > 0 ? infernoShellView.total * 15 + 8 : 0;
  const infernoFloatTop = infernoFloatShift ? `calc(11% + ${infernoFloatShift}px)` : '11%';
  const shellEntryLiteView = !!(ecoBattleView || liteBattleView || fxLoad === 'LIGHT' || fxLoad === 'MINIMAL');
  const [shellEntry, setShellEntry] = useState(null);
  const [shellEntryShown, setShellEntryShown] = useState(0);
  const shellEntryKeyRef = useRef(null);
  useEffect(() => {
    const view = infernoShellView;
    if (!(view?.total > 0)) return;
    const key = `${wave}:${enemy?.id || ''}`;
    if (shellEntryKeyRef.current === key) return;
    shellEntryKeyRef.current = key;
    if (shellEntryLiteView || view.broken > 0 || !SHIELD_ENTRY_LOOK[infernoShellRule]) return;
    const mode = isQuickMode(runMode) || autoBattle ? 'short' : wave === 1 || view.boss ? 'long' : 'short';
    setShellEntryShown(0);
    setShellEntry({
      id: key,
      mode,
      total: view.total,
      rule: infernoShellRule
    });
  }, [infernoShellView?.total, wave, enemy?.id]);
  const shellEntryActive = !!shellEntry && shellEntry.id === `${wave}:${enemy?.id || ''}` && shellEntryShown < (infernoShellView?.total || 0);
  const shellGaugeView = shellEntryActive && infernoShellView ? {
    ...infernoShellView,
    total: shellEntryShown,
    layers: infernoShellView.layers.slice(0, shellEntryShown),
    left: Math.max(0, shellEntryShown - infernoShellView.broken),
    boss: false
  } : infernoShellView;
  const infernoShellSeqRef = useRef({
    key: null,
    seq: 0
  });
  useEffect(() => {
    const view = infernoShellView;
    const key = `${wave}:${enemy?.id || ''}`;
    const seq = view?.breakSeq || 0;
    const prev = infernoShellSeqRef.current;
    infernoShellSeqRef.current = {
      key,
      seq
    };
    if (prev.key !== key || !(view?.total > 0) || !(seq > prev.seq) || !(view.broken > 0)) return;
    const broken = view.broken;
    const hitsNow = extremeLayerRushHits(infernoShellRule, wave, broken);
    const hitsBefore = extremeLayerRushHits(infernoShellRule, wave, Math.max(0, broken - (seq - prev.seq)));
    const gain = Number(extremeWaveStageRules(infernoShellRule, wave)?.layerAtkGain) || 0;
    const kind = hitsNow > hitsBefore ? hitsNow >= 3 ? 'final' : 'rush' : 'mid';
    setInfernoShellFx({
      id: `${key}:${seq}`,
      kind,
      broken,
      left: view.left,
      total: view.total,
      hits: hitsNow,
      name: enemy?.name || '',
      atkPct: Math.round(gain * broken * 100)
    });
  }, [infernoShellView?.breakSeq, wave, enemy?.id]);
  const enemyImageOnlyAttack = tacticsNewLayout && !!enemyAttackAnim && !ecoBattleView && enemyAttackFx?.kind !== 'move' && !isMooBoss(enemy?.id);
  const enemyMotion = tacticsNewLayout && !ecoBattleView ? TACTICS_ENEMY_MOTIONS[tacticsEnemyMotionKey(enemy)] || null : null;
  const bossMovieSrc = battleFx.specialMovie === 'ON' && !ecoBattleView && typeof enemy?.specialMovie === 'string' ? enemy.specialMovie : null;
  useEffect(() => {
    if (bossMovieSrc) preloadBossMovie(bossMovieSrc);
  }, [bossMovieSrc]);
  const [fxRest, setFxRest] = useState(false);
  const fxRestTimerRef = useRef(null);
  const fxBusyRef = useRef(false);
  fxBusyRef.current = !!(isBusy || attackAnim || enemyAttackAnim || enemyAttackFx);
  const fxRestEnabledRef = useRef(fxRestEnabled);
  fxRestEnabledRef.current = fxRestEnabled;
  const wakeBattleFx = useCallback(() => {
    setFxRest(false);
    if (fxRestTimerRef.current) clearTimeout(fxRestTimerRef.current);
    if (!fxRestEnabledRef.current) return;
    const arm = () => {
      fxRestTimerRef.current = setTimeout(() => {
        if (!fxRestEnabledRef.current) return;
        if (fxBusyRef.current) arm();else setFxRest(true);
      }, TACTICS_FX_REST_MS);
    };
    arm();
  }, []);
  useEffect(() => {
    if (tacticsNewLayout) wakeBattleFx();
  }, [tacticsNewLayout, fxRestEnabled, isBusy, attackAnim, enemyAttackAnim, enemyAttackFx, popups, enemy?.hp, enemyIntent, wakeBattleFx]);
  useEffect(() => {
    if (!tacticsNewLayout || typeof document === 'undefined') return undefined;
    const onTouch = () => wakeBattleFx();
    document.addEventListener('pointerdown', onTouch, true);
    document.addEventListener('keydown', onTouch, true);
    return () => {
      document.removeEventListener('pointerdown', onTouch, true);
      document.removeEventListener('keydown', onTouch, true);
      if (fxRestTimerRef.current) clearTimeout(fxRestTimerRef.current);
    };
  }, [tacticsNewLayout, wakeBattleFx]);
  const fxLoadIndex = BATTLE_FX_LOADS.indexOf(fxLoad);
  const autoLoadOn = tacticsNewLayout && !ecoBattleView && battleFx.autoLoad !== 'OFF' && typeof onBattleFxAutoStep === 'function' && fxLoadIndex >= 0 && fxLoadIndex < BATTLE_FX_LOADS.indexOf(BATTLE_AUTO_LOAD_FLOOR);
  const [perfOn] = useState(() => BATTLE_PERF.enabled);
  const watchFrames = tacticsNewLayout && !(fxRestEnabled && fxRest) && (autoLoadOn || perfOn);
  const autoLoadRef = useRef(null);
  autoLoadRef.current = autoLoadOn ? {
    from: fxLoad,
    to: BATTLE_FX_LOADS[fxLoadIndex + 1],
    step: onBattleFxAutoStep
  } : null;
  useEffect(() => {
    if (!watchFrames || typeof requestAnimationFrame !== 'function') return undefined;
    let raf = 0,
      begin = 0,
      stepped = false;
    const w = {
      last: 0,
      start: 0,
      frames: 0,
      slow: 0,
      minGap: 1e9
    };
    const tick = now => {
      BATTLE_PERF.frame(now);
      const auto = autoLoadRef.current;
      if (auto && !stepped) {
        if (!begin) begin = now;
        const gap = w.last ? now - w.last : 0;
        w.last = now;
        if (now - begin >= BATTLE_AUTO_LOAD_WARMUP_MS) {
          if (!w.start) w.start = now;else if (gap > 0 && gap < 1000) {
            w.frames++;
            if (gap >= 5 && gap < w.minGap) w.minGap = gap;
            if (battleSlowFrame(gap, w.minGap)) w.slow++;
          }
          if (now - w.start >= BATTLE_AUTO_LOAD_WINDOW_MS) {
            if (w.frames >= BATTLE_AUTO_LOAD_MIN_FRAMES && w.slow / w.frames > BATTLE_AUTO_LOAD_SLOW_RATIO && auto.to) {
              stepped = true;
              BATTLE_PERF.autoStep(auto.from, auto.to, w.slow, w.frames);
              auto.step(auto.to);
            }
            w.start = now;
            w.frames = 0;
            w.slow = 0;
          }
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      BATTLE_PERF.pause();
    };
  }, [watchFrames, fxLoad]);
  const [perfSnap, setPerfSnap] = useState(null);
  useEffect(() => {
    if (!perfOn || !tacticsNewLayout) return undefined;
    const id = setInterval(() => setPerfSnap(BATTLE_PERF.snapshot()), 1000);
    return () => clearInterval(id);
  }, [perfOn, tacticsNewLayout]);
  const enemyIsMoo = isMooBoss(enemy?.id);
  const enemySkillNow = enemyMotion && enemyAttackFx?.skill && (enemyImageOnlyAttack || enemyAttackFx.kind === 'regen' || enemyIsMoo && !!enemyAttackAnim) ? enemyAttackFx.skill : null;
  const emSet = enemyMotion ? TACTICS_ENEMY_MOTION_SETS[enemyMotion] || null : null;
  const emSpec = emSet && enemySkillNow ? emSet.skills[enemySkillNow] || null : null;
  const JACK_NORMAL_BATTLE_STYLE = {
    width: `${RAID_JACK_NORMAL_ART_SCALE * 100}%`,
    height: `${RAID_JACK_NORMAL_ART_SCALE * 100}%`,
    marginLeft: `${(1 - RAID_JACK_NORMAL_ART_SCALE) * 50}%`,
    marginTop: `${(1 - RAID_JACK_NORMAL_ART_SCALE) * 50}%`
  };
  const JACK_POSE_BATTLE_STYLE = {
    width: '100%',
    height: '100%',
    marginTop: '-6%'
  };
  const PUMPKIN_BATTLE_STYLE = {
    width: `${RAID_JACK_PUMPKIN_ART_SCALE * 100}%`,
    height: `${RAID_JACK_PUMPKIN_ART_SCALE * 100}%`,
    marginLeft: `${(1 - RAID_JACK_PUMPKIN_ART_SCALE) * 50}%`,
    marginTop: `${(1 - RAID_JACK_PUMPKIN_ART_SCALE) * 50}%`
  };
  const jackAuraTier = enemy?.id === 'Jack' && !enemy.raidJackPumpkin && !enemy.raidXmas ? Number(String(enemy.raidJackTier || '').slice(1)) || 0 : 0;
  const mooSlotRef = useRef(null);
  const [mooLand, setMooLand] = useState(null);
  const mooBossNow = isMooBoss(enemy?.id) && !!enemy?.imgUrl;
  React.useLayoutEffect(() => {
    if (!mooBossNow || typeof window === 'undefined' || !window.matchMedia) {
      setMooLand(null);
      return undefined;
    }
    const mq = window.matchMedia('(orientation: landscape) and (max-height: 560px)');
    const measure = () => {
      const slot = mooSlotRef.current;
      if (!mq.matches || !slot) {
        setMooLand(prev => prev ? null : prev);
        return;
      }
      const r = slot.getBoundingClientRect();
      if (!r.width) return;
      const bar = document.querySelector('[data-enemy-bar]');
      const top = (bar ? bar.getBoundingClientRect().bottom : r.top - 40) + 4;
      const buffEl = document.querySelector('[data-battle-buff-icons], [data-battle-buff-list]');
      const boardEl = document.querySelector('[data-slot-index]');
      const under = [buffEl && buffEl.parentElement, boardEl].filter(Boolean).map(el => el.getBoundingClientRect().top).filter(y => y > r.top + 20);
      const bottom = under.length ? Math.min(...under) - 2 : r.bottom + 8;
      const h = Math.max(80, bottom - top);
      const size = Math.round(Math.min(400, h * 2));
      const next = {
        x: Math.round(r.left + r.width / 2),
        y: Math.round(top + h / 2),
        size
      };
      setMooLand(prev => prev && prev.x === next.x && prev.y === next.y && prev.size === next.size ? prev : next);
    };
    measure();
    const raf = requestAnimationFrame(measure);
    window.addEventListener('resize', measure);
    if (mq.addEventListener) mq.addEventListener('change', measure);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', measure);
      if (mq.removeEventListener) mq.removeEventListener('change', measure);
    };
  }, [mooBossNow, enemy?.id, tacticsNewLayout]);
  const mooLandVars = mooLand ? {
    '--moo-land-x': `${mooLand.x}px`,
    '--moo-land-y': `${mooLand.y}px`,
    '--moo-land-size': `${mooLand.size}px`
  } : null;
  const enemyBossImgSrc = enemy?.id === 'Jack' && enemy.poseImgUrl && ['normal', 'roar', 'special'].includes(enemySkillNow) ? enemy.poseImgUrl : enemy?.imgUrl;
  const renewEnemyFx = typeof battleFxRenewOn === 'function' && battleFxRenewOn();
  const emFxStyle = emSpec && emSpec[2] && !renewEnemyFx ? {
    '--em-e': JSON.stringify(emSpec[2])
  } : undefined;
  const enemyHurtNow = !!(enemyMotion && attackAnim && !enemyAttackAnim);
  const enemyFlashOn = !!(enemyMotion && enemy?.imgUrl && (enemySkillNow || enemyHurtNow));
  const enemyFlashIsJack = enemy?.id === 'Jack';
  const enemyJackArtStyle = enemy?.raidJackPumpkin ? PUMPKIN_BATTLE_STYLE : enemyBossImgSrc !== enemy?.imgUrl ? JACK_POSE_BATTLE_STYLE : JACK_NORMAL_BATTLE_STYLE;
  const enemyFlashNode = enemyFlashOn ? React.createElement("img", {
    "data-enemy-flash": true,
    src: enemyFlashIsJack ? enemyBossImgSrc : enemy.imgUrl,
    alt: "",
    "aria-hidden": "true",
    draggable: false,
    style: enemyFlashIsJack ? enemyJackArtStyle : undefined
  }) : null;
  const emDurStyle = enemySkillNow && Number.isFinite(enemyAttackFx?.ms) && enemyAttackFx.ms > 0 ? {
    '--em-dur': `${enemyAttackFx.ms}ms`
  } : {};
  const kyukoPlacedSlot = Array.isArray(tacticsUnits) && Array.isArray(selectedCards) ? selectedCards.map(idx => ({
    card: hand?.[idx],
    slot: cardAssignments?.[idx]
  })).find(e => e.card && e.card.subType === 'cover_kyuko' && Number.isInteger(e.slot))?.slot ?? null : null;
  const baseAimedSlots = Array.isArray(tacticsUnits) && enemyIntent ? tacticsIntentTargets(enemyIntent, tacticsUnits, enemyDist) : [];
  const rawAimedSlots = Number.isInteger(kyukoPlacedSlot) && enemyIntent ? redirectTacticsSingleTarget(baseAimedSlots, enemyIntent, kyukoPlacedSlot, tacticsUnits) : baseAimedSlots;
  const kyukoAimMoved = rawAimedSlots !== baseAimedSlots && rawAimedSlots.length === 1 && rawAimedSlots[0] !== baseAimedSlots[0];
  const coverActive = Number.isInteger(tacticsCoverSlot) && rawAimedSlots.length > 0;
  const coverHitCount = coverActive ? rawAimedSlots.length : 1;
  const aimedSlots = coverActive ? [tacticsCoverSlot] : rawAimedSlots;
  const aimedName = (coverActive ? `${tacticsTargetName(tacticsUnits, tacticsCoverSlot)}（かばう）` : null) || (kyukoAimMoved ? `${tacticsTargetName(tacticsUnits, rawAimedSlots[0])}（譜面）` : null) || enemyIntent?.targetName || (aimedSlots.length ? aimedSlots.map(idx => tacticsTargetName(tacticsUnits, idx)).join('・') : enemyIntent?.variant === 'sweep' ? 'だれもいない' : '');
  const plannedGuardBySlot = () => {
    const bySlot = {};
    const counter = makeCardHalveCounter();
    selectedCards.forEach(idx => {
      const card = hand[idx];
      const slotIdx = cardAssignments[idx] != null ? cardAssignments[idx] : null;
      const halved = counter.take(card, slotIdx);
      const w = guardCardWeight(card);
      if (!(w > 0) || slotIdx == null) return;
      const effect = cardEffectMultiplier(card, halved);
      const entry = bySlot[slotIdx] || (bySlot[slotIdx] = {
        flat: 0,
        mult: 0,
        weight: 0,
        cards: 0
      });
      entry.flat += GUARD_EVOLUTION[guardLevel].flat * w * effect;
      entry.mult += GUARD_EVOLUTION[guardLevel].mult * w * effect;
      entry.weight += w;
      entry.cards += 1;
    });
    return bySlot;
  };
  const partyGuardSelected = !Array.isArray(tacticsUnits) && selectedCards.some(idx => guardCardWeight(hand[idx]) > 0);
  const guardBarrierOnAt = slotIdx => {
    if (!Array.isArray(tacticsUnits)) return partyGuardSelected;
    const unit = tacticsUnits[slotIdx];
    if (!unit || !(Number(unit.hp) > 0)) return false;
    return tacticsSlotGuardValue(guardPlanOnce(), slotIdx) > 0;
  };
  let guardPlanOnceCache;
  const guardPlanOnce = () => guardPlanOnceCache === undefined ? guardPlanOnceCache = plannedGuardBySlot() : guardPlanOnceCache;
  const previewBoostsOnceCache = new Map();
  const previewBoostsOnce = excludeIdx => {
    if (!previewBoostsOnceCache.has(excludeIdx)) previewBoostsOnceCache.set(excludeIdx, previewLocalBoosts(excludeIdx));
    return previewBoostsOnceCache.get(excludeIdx);
  };
  let selectedGutsListCache;
  const selectedGutsListOnce = () => selectedGutsListCache || (selectedGutsListCache = selectedCards.map(idx => [idx, selectedCardGuts(idx)]));
  const canAssignOnceCache = new Map();
  const tacticsCanAssignOnce = (card, cardIndex, slotIdx) => {
    const key = `${cardIndex}:${slotIdx}`;
    const hit = canAssignOnceCache.get(key);
    if (hit && hit.card === card) return hit.answer;
    const answer = tacticsCanAssign(card, cardIndex, slotIdx);
    canAssignOnceCache.set(key, {
      card,
      answer
    });
    return answer;
  };
  const plannedLifeTreeMult = slotIdx => {
    const counter = makeCardHalveCounter();
    let mult = 1;
    selectedCards.forEach(idx => {
      const card = hand[idx];
      const owner = cardAssignments[idx] != null ? cardAssignments[idx] : null;
      const halved = counter.take(card, owner);
      if (card?.subType === 'watch_erubin') {
        const owned = (ownedTeachings || []).find(ot => ot.id === card.id);
        const conf = ERUBIN_TIERS[Math.min(owned ? owned.evoLevel : 0, ERUBIN_TIERS.length - 1)];
        mult *= Math.max(0.1, 1 - conf.cut * cardEffectMultiplier(card, halved));
        return;
      }
      if (!isLifeTreeGuardCard(card)) return;
      if (Array.isArray(tacticsUnits) && owner !== slotIdx) return;
      mult *= lifeTreeGuardMult(cardEffectMultiplier(card, halved), card.monId);
    });
    return mult;
  };
  const plannedVoidCard = () => {
    for (const idx of selectedCards) {
      const card = hand[idx];
      if (card?.subType === 'stun_atsu') return card;
    }
    return null;
  };
  const plannedVoidShort = name => String(name || '').replace(/^あつの/, '') || '挑発';
  const plannedHitFor = slotIdx => {
    const none = {
      taken: 0,
      parts: [],
      raw: 0
    };
    if (!enemyIntent) return none;
    const planIntent = Array.isArray(tacticsUnits) ? tacticsSweepIntent(enemyIntent, tacticsUnits, enemyDist) : enemyIntent;
    const raw = getIncomingDamageBeforeTurnReduction(planIntent, slotIdx);
    if (!(raw > 0)) return none;
    const voidCard = plannedVoidCard();
    if (voidCard) return {
      taken: 0,
      parts: [],
      raw,
      voidedBy: voidCard.name || voidCard.baseName || 'あつの挑発'
    };
    let hits = enemyIntent.variant === 'rush' ? Math.max(1, Math.floor(Number(enemyIntent.hits) || 1)) : 1;
    let guard = 0,
      guardHits = 1;
    if (Array.isArray(tacticsUnits) && slotIdx !== null) {
      const bySlot = guardPlanOnce();
      const own = bySlot[slotIdx] || {
        cards: 0
      };
      guard = enemyIntent.variant === 'pierce' ? 0 : tacticsSlotGuardValue(bySlot, slotIdx);
      guardHits = tacticsGuardHits(own.cards, hits);
    } else {
      let flat = 0,
        mult = 0,
        guardCards = 0;
      const counter = makeCardHalveCounter();
      selectedCards.forEach(idx => {
        const card = hand[idx];
        const halved = counter.take(card, cardAssignments[idx] != null ? cardAssignments[idx] : null);
        const w = guardCardWeight(card);
        if (!(w > 0)) return;
        guardCards += 1;
        const effect = cardEffectMultiplier(card, halved);
        flat += GUARD_EVOLUTION[guardLevel].flat * w * effect;
        mult += GUARD_EVOLUTION[guardLevel].mult * w * effect;
      });
      guard = enemyIntent.variant === 'pierce' ? 0 : guardValueOf(flat, mult, slotIdx);
      const layerRushHits = enemyIntent.type === 'SPECIAL' ? extremeLayerRushHits(infernoShellRule, wave, infernoShellView?.broken) : 1;
      if (layerRushHits > 1) {
        hits = layerRushHits;
        guardHits = guardCards >= TACTICS_RUSH_GUARD_CARDS ? hits : 1;
      }
    }
    const hit = resolveTacticsGuardedHit(raw, hits, guard, guardHits);
    if (hit.taken > 0) hit.taken *= plannedLifeTreeMult(slotIdx);
    const taken = applyTurnDamageReduction(hit.taken, slotIdx);
    if (!(taken > 0)) return {
      taken: 0,
      parts: [],
      raw
    };
    return {
      taken,
      raw,
      parts: hits > 1 ? scaleTacticsHitAmounts((hit.amounts || []).filter(value => value > 0), taken) : [taken]
    };
  };
  const plannedHitWithCover = slotIdx => {
    const hit = plannedHitFor(slotIdx);
    if (!coverActive || slotIdx !== tacticsCoverSlot || coverHitCount <= 1 || !(hit.taken > 0)) return hit;
    return {
      taken: hit.taken * coverHitCount,
      raw: hit.raw * coverHitCount,
      parts: Array.from({
        length: coverHitCount
      }, () => hit.parts).flat()
    };
  };
  const plannedDamageFor = slotIdx => plannedHitWithCover(slotIdx).taken;
  const enemyNoticeShown = !ecoBattleView && !!enemy && !!enemyIntent && !isBusy && !enemyAttackFx && Array.isArray(tacticsUnits) && !!enemyIntent.notice;
  const enemyNoticeCard = () => {
    const noticeTone = enemyIntent.type === 'SPECIAL' ? 'bg-fuchsia-600 border-fuchsia-200 text-white shadow-[0_0_14px_rgba(217,70,239,0.85)]' : enemyIntent.type === 'CHARGE' ? 'bg-amber-500 border-amber-100 text-black shadow-[0_0_14px_rgba(251,191,36,0.85)]' : enemyIntent.type === 'PIERCE_CHARGE' ? 'bg-rose-600 border-rose-200 text-white shadow-[0_0_14px_rgba(244,63,94,0.85)]' : enemyIntent.type === 'MOVE' ? 'bg-cyan-600 border-cyan-100 text-white shadow-[0_0_12px_rgba(6,182,212,0.7)]' : enemyIntent.type === 'ROAR' ? 'bg-orange-600 border-orange-100 text-white shadow-[0_0_14px_rgba(249,115,22,0.85)]' : enemyIntent.type === 'REGEN' ? 'bg-emerald-600 border-emerald-100 text-white shadow-[0_0_14px_rgba(16,185,129,0.85)]' : enemyIntent.type === 'WAIT' ? 'bg-slate-600 border-slate-200 text-white shadow-[0_2px_10px_rgba(0,0,0,0.9)]' : enemyIntent.type === 'CONFUSED' ? 'bg-violet-600 border-violet-100 text-white shadow-[0_0_14px_rgba(139,92,246,0.85)]' : 'bg-red-600 border-red-100 text-white shadow-[0_0_14px_rgba(239,68,68,0.85)]';
    const noticeAnim = enemyIntent.type === 'REGEN' ? 'noticeHeal 1400ms ease-in-out infinite' : enemyIntent.type === 'ROAR' ? 'noticeShout 900ms ease-in-out infinite' : enemyIntent.type === 'CHARGE' ? 'noticeCharge 1100ms ease-in-out infinite' : enemyIntent.type === 'MOVE' || enemyIntent.type === 'WAIT' ? 'noticeCalm 1600ms ease-in-out infinite' : 'noticeHit 800ms ease-in-out infinite';
    const noticeVoid = enemyIntent.type !== 'WAIT' && enemyIntent.type !== 'CONFUSED' ? plannedVoidCard() : null;
    return React.createElement("div", {
      "data-enemy-notice": enemyIntent.notice,
      "data-enemy-notice-anim": noticeAnim.split(' ')[0],
      className: `max-w-[170px] truncate rounded-2xl border-2 px-2 py-0.5 font-black leading-tight flex items-center gap-1 ${noticeTone}`,
      style: {
        fontSize: '11px',
        animation: noticeAnim
      }
    }, React.createElement("span", {
      style: {
        fontSize: '12px'
      },
      className: "leading-none shrink-0"
    }, cardIconNode(enemyIntent.icon, 12)), React.createElement("span", {
      className: `truncate${noticeVoid ? ' line-through decoration-2 [@media(max-height:640px)]:hidden' : ''}`
    }, enemyIntent.notice, "！"), noticeVoid ? React.createElement("span", {
      "data-enemy-notice-voided": true,
      className: "shrink-0 rounded-full bg-sky-950 px-1 text-[10px] text-sky-200 no-underline"
    }, plannedVoidShort(noticeVoid.name || noticeVoid.baseName || 'あつの挑発'), "で無効") : null);
  };
  const enemyIntentModel = () => {
    const aimedSlot = coverActive ? tacticsCoverSlot : kyukoAimMoved ? rawAimedSlots[0] : Number.isInteger(enemyIntent.targetSlot) ? enemyIntent.targetSlot : null;
    const rawDmg = getIncomingDamageBeforeTurnReduction(enemyIntent, aimedSlot);
    const plannedHit = plannedHitWithCover(aimedSlot);
    const plannedDmg = plannedHit.taken;
    const plannedText = plannedHit.parts.join('・');
    const plannedTotalText = plannedHit.raw > plannedDmg ? `${plannedHit.raw}→${plannedDmg}` : `${plannedDmg}`;
    const showPlannedInBubble = coverActive || !enemyIntent.targetsAll;
    const regenHeal = enemyIntent.type === 'REGEN' ? tacticsRegenHealAmount(enemy?.maxHp) : 0;
    const tone = enemyIntent.type === 'SPECIAL' ? 'bg-fuchsia-950 border-fuchsia-500 text-fuchsia-300' : enemyIntent.type === 'CHARGE' ? 'bg-amber-950 border-amber-500 text-amber-400' : enemyIntent.type === 'PIERCE_CHARGE' ? 'bg-rose-950 border-rose-500 text-rose-300' : enemyIntent.type === 'MOVE' ? 'bg-cyan-950 border-cyan-500/60 text-cyan-300' : enemyIntent.type === 'REGEN' ? 'bg-emerald-950 border-emerald-500/60 text-emerald-300' : enemyIntent.type === 'CONFUSED' ? 'bg-violet-950 border-violet-400/70 text-violet-200' : 'bg-red-950 border-red-600/50 text-red-400';
    const intentTitle = enemyIntent.type === 'CHARGE' && enemyIntent.category ? enemyIntent.category : enemyIntent.label;
    return {
      aimedSlot,
      rawDmg,
      plannedHit,
      plannedDmg,
      plannedText,
      plannedTotalText,
      showPlannedInBubble,
      regenHeal,
      tone,
      intentTitle
    };
  };
  const ENEMY_STRIP_CHIP = {
    SPECIAL: 'bg-fuchsia-600 text-white',
    CHARGE: 'bg-amber-500 text-black',
    PIERCE_CHARGE: 'bg-rose-600 text-white',
    MOVE: 'bg-cyan-600 text-white',
    ROAR: 'bg-orange-600 text-white',
    REGEN: 'bg-emerald-600 text-white',
    WAIT: 'bg-slate-600 text-white',
    CONFUSED: 'bg-violet-600 text-white'
  };
  const renderEnemyIntentStrip = () => {
    const live = !!(enemy && enemyIntent && !isBusy && !enemyDefeating);
    if (!live) return React.createElement("div", {
      "data-enemy-intent-strip": "idle",
      "aria-hidden": "true",
      className: "mt-0.5 h-[26px]"
    });
    const {
      rawDmg,
      plannedHit,
      plannedText,
      plannedTotalText,
      showPlannedInBubble,
      regenHeal,
      tone,
      intentTitle
    } = enemyIntentModel();
    const noticeVoid = enemyIntent.notice && enemyIntent.type !== 'WAIT' && enemyIntent.type !== 'CONFUSED' ? plannedVoidCard() : null;
    const chipTone = ENEMY_STRIP_CHIP[enemyIntent.type] || 'bg-red-600 text-white';
    const targetText = enemyIntent.targetsAll && !coverActive ? '全員' : aimedName || null;
    const showNum = rawDmg > 0 && (plannedHit.voidedBy || showPlannedInBubble && plannedText);
    return React.createElement("div", {
      "data-enemy-intent": true,
      "data-enemy-intent-strip": enemyIntent.type || 'ATTACK',
      className: `mt-0.5 flex h-[26px] items-center gap-1 rounded-lg border px-1 not-italic normal-case tracking-normal ${tone}${battleTutorialSpotClass('enemyIntent')}`
    }, enemyIntent.notice ? React.createElement("span", {
      "data-enemy-notice": enemyIntent.notice,
      className: `flex h-[20px] shrink-0 items-center gap-0.5 rounded-md px-1.5 text-[11px] font-black leading-none ${chipTone}`
    }, React.createElement("span", {
      className: "leading-none"
    }, cardIconNode(enemyIntent.icon, 12)), React.createElement("span", {
      className: `whitespace-nowrap${noticeVoid ? ' line-through decoration-2' : ''}`
    }, enemyIntent.notice)) : null, enemyIntent.type === 'SPECIAL' && infernoShellView?.total > 0 && extremeLayerRushHits(infernoShellRule, wave, infernoShellView.broken) > 1 ? React.createElement("span", {
      "data-inferno-rush-chip": true,
      className: "shrink-0 rounded bg-fuchsia-950 px-1 text-[10px] font-black text-fuchsia-200"
    }, "×", extremeLayerRushHits(infernoShellRule, wave, infernoShellView.broken), "連撃") : null, React.createElement("span", {
      className: "min-w-0 shrink truncate text-[13px] font-black leading-none text-white"
    }, intentTitle), targetText ? React.createElement("span", {
      "data-enemy-intent-target": true,
      className: "min-w-0 shrink-[2] truncate text-[11px] font-black leading-none text-white/90"
    }, "→ ", targetText) : null, enemyIntent.type === 'CONFUSED' ? React.createElement("span", {
      "data-enemy-confused": true,
      className: "min-w-0 truncate text-[10px] font-bold leading-none opacity-90"
    }, "動けない・会心確定") : null, React.createElement("span", {
      className: "ml-auto flex shrink-0 items-baseline gap-1 leading-none"
    }, showNum && plannedHit.voidedBy ? React.createElement(React.Fragment, null, React.createElement("b", {
      "data-enemy-intent-voided": plannedHit.voidedBy,
      className: "text-[16px] font-black tabular-nums text-white"
    }, showPlannedInBubble ? `${plannedHit.raw}→0` : '0'), React.createElement("span", {
      className: "text-[10px] font-black text-sky-300"
    }, plannedVoidShort(plannedHit.voidedBy), "で無効")) : showNum ? React.createElement(React.Fragment, null, plannedHit.parts.length > 1 ? React.createElement("span", {
      className: "text-[10px] font-bold tabular-nums text-white/75 max-[389px]:hidden"
    }, plannedText) : null, React.createElement("b", {
      className: "text-[16px] font-black tabular-nums text-white"
    }, plannedTotalText)) : null, regenHeal > 0 ? React.createElement("b", {
      "data-enemy-regen-heal": regenHeal,
      className: "text-[13px] font-black tabular-nums text-emerald-300"
    }, "+", regenHeal, React.createElement("span", {
      className: "ml-0.5 text-[10px]"
    }, "回復")) : null));
  };
  const renderEnemyIntentBox = () => {
    const {
      rawDmg,
      plannedHit,
      plannedText,
      plannedTotalText,
      showPlannedInBubble,
      regenHeal,
      tone,
      intentTitle
    } = enemyIntentModel();
    return React.createElement("div", {
      "data-enemy-intent": true,
      className: `absolute right-2 bottom-1 z-[45] w-[112px] rounded-xl border-2 px-2 py-1 shadow-lg [@media(max-height:640px)]:grid [@media(max-height:640px)]:w-[136px] [@media(max-height:640px)]:grid-cols-[minmax(0,1fr)_auto] [@media(max-height:640px)]:items-center [@media(max-height:640px)]:gap-x-1 [@media(max-height:640px)]:py-0.5${battleTutorialSpotClass('enemyIntent')} ${focusedCard && !tacticsNewLayout ? 'invisible' : 'visible'} ${tone}`
    }, enemyIntent.type === 'SPECIAL' && infernoShellView?.total > 0 && extremeLayerRushHits(infernoShellRule, wave, infernoShellView.broken) > 1 ? React.createElement("span", {
      "data-inferno-rush-chip": true,
      className: "pointer-events-none absolute -left-2 -top-2.5 z-[2] whitespace-nowrap rounded-full border border-fuchsia-300 bg-purple-800 px-1.5 py-[1px] text-[10px] font-black leading-tight text-white shadow-[0_0_10px_#c026d3]"
    }, "×", extremeLayerRushHits(infernoShellRule, wave, infernoShellView.broken), "連撃") : null, React.createElement("div", {
      className: "text-[10px] font-black leading-tight [@media(max-height:640px)]:col-start-1"
    }, "次の行動"), React.createElement("div", {
      className: "mt-0.5 text-[13px] [@media(max-height:640px)]:text-[11px] font-black leading-tight text-white [@media(max-height:640px)]:col-start-1 [@media(max-height:640px)]:min-w-0 [@media(max-height:640px)]:overflow-hidden [@media(max-height:640px)]:whitespace-nowrap [@media(max-height:640px)]:[container-type:inline-size]"
    }, React.createElement("span", {
      className: "block [@media(max-height:640px)]:[font-size:var(--mh-intent-fit)]",
      style: {
        '--mh-intent-fit': `min(11px, calc(100cqw / ${[...String(intentTitle || '')].length + 0.3}))`
      }
    }, intentTitle)), aimedName ? React.createElement("div", {
      className: "mt-0.5 truncate text-[10px] font-bold leading-tight text-white/90 [@media(max-height:640px)]:col-start-1"
    }, "狙い ", aimedName) : null, enemyIntent.type === 'CONFUSED' ? React.createElement("div", {
      "data-enemy-confused": true,
      className: "mt-0.5 text-[10px] font-bold leading-tight opacity-90"
    }, "動けない・会心確定") : null, rawDmg > 0 && plannedHit.voidedBy ? React.createElement("div", {
      "data-enemy-intent-voided": plannedHit.voidedBy,
      className: "mt-1 rounded bg-black/55 px-1 py-1 text-center leading-none [@media(max-height:640px)]:col-start-2 [@media(max-height:640px)]:row-span-3 [@media(max-height:640px)]:row-start-1 [@media(max-height:640px)]:mt-0"
    }, React.createElement("div", {
      className: "text-[13px] font-black tabular-nums text-white"
    }, showPlannedInBubble ? `${plannedHit.raw}→0` : '0'), React.createElement("div", {
      className: "mt-0.5 truncate text-[10px] font-black text-sky-300"
    }, plannedVoidShort(plannedHit.voidedBy), "で無効")) : rawDmg > 0 && showPlannedInBubble && plannedText ? React.createElement("div", {
      className: "mt-1 rounded bg-black/55 px-1 py-1 text-center leading-none [@media(max-height:640px)]:col-start-2 [@media(max-height:640px)]:row-span-3 [@media(max-height:640px)]:row-start-1 [@media(max-height:640px)]:mt-0"
    }, React.createElement("div", {
      className: "text-[13px] font-black tabular-nums text-white"
    }, plannedTotalText), plannedHit.parts.length > 1 ? React.createElement("div", {
      className: "mt-0.5 text-[10px] font-bold tabular-nums text-white/80"
    }, plannedText) : null) : null, regenHeal > 0 ? React.createElement("div", {
      "data-enemy-regen-heal": regenHeal,
      className: "mt-1 rounded bg-black/55 px-1 py-1 text-center leading-none [@media(max-height:640px)]:col-start-2 [@media(max-height:640px)]:row-span-3 [@media(max-height:640px)]:row-start-1 [@media(max-height:640px)]:mt-0"
    }, React.createElement("div", {
      className: "text-[12px] font-black tabular-nums text-emerald-300"
    }, "+", regenHeal), React.createElement("div", {
      className: "mt-0.5 text-[9px] font-bold leading-none text-emerald-200/80"
    }, "敵が回復")) : null);
  };
  return React.createElement("div", {
    className: "flex-1 flex flex-col h-full relative",
    "data-battle-speed": battleSpeed,
    "data-fx-load": fxLoad,
    "data-enemy-down": enemyDefeating ? 'true' : undefined,
    "data-eco-view": ultraBattleView ? 'ultra' : liteBattleView ? 'lite' : 'off',
    "data-tactics-look": tacticsNewLayout ? liteBattleView || ecoBattleView || idleMotionOff ? 'calm' : 'rich' : undefined,
    "data-fx-rest": tacticsNewLayout && fxRestEnabled && fxRest ? 'true' : undefined,
    "data-fx-level": tacticsNewLayout ? fxLoad : undefined,
    "data-moo-front": tacticsNewLayout && enemyIsMoo && !enemyAttackAnim ? 'true' : undefined,
    "data-fx-auto": autoLoadOn ? 'watch' : undefined
  }, React.createElement("style", null, BATTLE_LANDSCAPE_CSS), perfOn && tacticsNewLayout && perfSnap && React.createElement("div", {
    "data-battle-perf-panel": true,
    className: "pointer-events-none fixed left-1 z-[65000] rounded-md bg-black/75 px-1.5 py-1 text-[9px] font-bold leading-tight text-amber-100",
    style: {
      top: 'calc(env(safe-area-inset-top) + 2px)'
    }
  }, React.createElement("div", null, perfSnap.fps, "fps 平均", perfSnap.avgMs, "ms 最長", perfSnap.maxMs, "ms"), React.createElement("div", null, "遅いコマ", perfSnap.slowPct, "% 50ms超", perfSnap.over50, " 100ms超", perfSnap.over100), React.createElement("div", null, "長い処理", perfSnap.longTasks, "回/", perfSnap.longTaskMs, "ms 動き続け", perfSnap.infinite ?? '?'), React.createElement("div", null, "軽さ ", fxLoad, autoLoadOn ? '(見張り中)' : '', fxRestEnabled && fxRest ? ' 休止中' : ''), perfSnap.autoSteps.map((st, i) => React.createElement("div", {
    key: i
  }, "自動 ", st.from, "→", st.to, " ", st.slow, "/", st.frames))), React.createElement("div", {
    "data-battle-stage-bg": true,
    "aria-hidden": "true",
    className: "absolute inset-0 pointer-events-none",
    style: {
      zIndex: 0,
      background: ['radial-gradient(116% 62% at 50% 20%, rgba(96,124,206,.34) 0%, rgba(30,38,72,.30) 46%, rgba(0,0,0,0) 72%)', 'radial-gradient(72% 26% at 50% 78%, rgba(88,116,196,.20) 0%, rgba(0,0,0,0) 100%)', 'radial-gradient(120% 86% at 50% 38%, rgba(0,0,0,0) 38%, rgba(3,5,12,.72) 100%)', 'linear-gradient(180deg, #0a0e1e 0%, #070a16 62%, #05070f 100%)'].join(',')
    }
  }), liteBattleView && React.createElement("div", {
    "data-lite-eco-dimmer": true,
    className: "absolute inset-0 bg-black/20 pointer-events-none",
    style: {
      zIndex: 89999
    },
    "aria-hidden": "true"
  }), React.createElement("header", {
    "data-battle-header": true,
    className: "h-[5%] min-h-[40px] shrink-0 bg-slate-900 px-1.5 flex items-center border-b border-white/5 z-[6500] overflow-hidden"
  }, React.createElement("div", {
    className: `flex flex-1 min-w-0 items-center gap-0.5 overflow-hidden${battleTutorialSpotClass('waveInfo')}`
  }, debugBattle && !isRaidJackMode(runMode) && React.createElement("span", {
    className: "text-[7px] font-black text-fuchsia-300 border border-fuchsia-500/40 rounded px-1 py-0.5 tracking-widest"
  }, "DEBUG"), !isRaidJackMode(runMode) && React.createElement("span", {
    className: `text-[10px] font-black bg-opacity-10 px-1 py-0.5 rounded border tracking-tight whitespace-nowrap ${difficulty === 'Hard' ? 'text-red-400 bg-red-500 border-red-500' : 'text-indigo-400 bg-indigo-500 border-indigo-500'}`
  }, "WAVE ", wave, "/10"), React.createElement("span", {
    className: "min-w-0 overflow-hidden text-ellipsis text-[10px] font-black px-1 py-0.5 rounded border whitespace-nowrap max-[389px]:px-0.5 max-[389px]:tracking-[-0.04em] max-[389px]:whitespace-normal max-[389px]:leading-tight [@media(orientation:landscape)_and_(max-height:520px)_and_(max-width:700px)]:whitespace-normal [@media(orientation:landscape)_and_(max-height:520px)_and_(max-width:700px)]:leading-tight",
    style: {
      color: battleModeInfo(runMode).color,
      borderColor: `${battleModeInfo(runMode).color}66`,
      backgroundColor: 'rgba(0,0,0,.35)'
    }
  }, extremeRun ? React.createElement(React.Fragment, null, React.createElement("span", {
    className: "whitespace-nowrap"
  }, "極限チャレンジ"), " / ", React.createElement("span", {
    className: "whitespace-nowrap"
  }, extremeDifficulty)) : isRaidJackMode(runMode) ? React.createElement("span", {
    className: "whitespace-nowrap"
  }, battleModeInfo(runMode).short) : React.createElement(React.Fragment, null, React.createElement("span", {
    className: "whitespace-nowrap"
  }, battleModeInfo(runMode).short), " / ", React.createElement("span", {
    className: "whitespace-nowrap"
  }, QUICK_DIFFICULTY_SETTINGS[safeDifficulty]?.label || safeDifficulty)))), React.createElement("div", {
    "data-battle-metrics": true,
    className: "shrink-0 flex items-center gap-1 px-1 leading-none"
  }, (() => {
    const turnsLeft = Array.isArray(tacticsUnits) ? Math.max(0, 20 - turnCount + 1) : 99;
    const late = turnsLeft <= 3;
    return React.createElement("div", {
      "data-battle-turn": true,
      "data-battle-turn-left": late ? turnsLeft : undefined,
      className: `flex flex-col items-center justify-center whitespace-nowrap font-black ${late ? 'text-red-400' : 'text-blue-400'}`
    }, React.createElement("span", {
      className: "flex items-center gap-0.5 text-[10px] tracking-wide"
    }, late ? React.createElement("b", {
      "data-battle-turn-late": true,
      className: "rounded bg-red-600 px-1 text-[10px] leading-[12px] text-white"
    }, "あと", turnsLeft) : React.createElement(React.Fragment, null, React.createElement(Timer, {
      size: 7
    }), "TURN")), React.createElement("span", {
      className: "mt-0.5 text-[10px] font-mono"
    }, turnCount, "/20"));
  })(), !isQuickMode(runMode) && React.createElement("div", {
    "data-battle-score": true,
    className: "flex min-w-[64px] flex-col items-end justify-center whitespace-nowrap font-mono font-black text-amber-500"
  }, React.createElement("span", {
    className: "flex items-center gap-0.5 text-[10px] tracking-wide"
  }, React.createElement(Award, {
    size: 7
  }), "SCORE"), React.createElement("span", {
    "data-battle-score-value": true,
    className: "mt-0.5 text-[10px] tabular-nums"
  }, score.toLocaleString()))), React.createElement("div", {
    "data-battle-controls": true,
    className: "flex shrink-0 items-center gap-0.5"
  }, React.createElement("button", {
    type: "button",
    disabled: !!battleTutorial || autoRepeat,
    onClick: cycleBattleSpeed,
    "aria-label": battleTutorial ? 'バトルのれんしゅう中は1倍固定' : autoRepeat ? '∞周回中は4倍固定' : `バトル速度、現在${battleSpeed}倍。タップで切り替え`,
    title: autoRepeat ? '∞周回中は×4固定' : undefined,
    className: "mh-hit-expand-y relative shrink-0 min-w-[42px] h-[28px] px-1.5 rounded-lg border-2 font-black text-[11px] leading-none active:scale-90 disabled:cursor-not-allowed disabled:opacity-60",
    style: {
      color: '#fef3c7',
      borderColor: '#f59e0b',
      backgroundColor: 'rgba(120,53,15,.72)',
      boxShadow: '0 0 9px rgba(245,158,11,.35)'
    }
  }, "×", battleSpeed, autoRepeat && React.createElement("span", {
    className: "ml-0.5 text-[10px]"
  }, "固定")), React.createElement("button", {
    "data-battle-menu-button": true,
    type: "button",
    onClick: () => setShowBattleMenu(true),
    "aria-label": "設定（BGM・ヘルプ・あきらめる）",
    title: "設定",
    className: "mh-hit-expand-y relative shrink-0 w-[28px] h-[28px] flex items-center justify-center bg-slate-800 rounded text-slate-300 active:scale-90"
  }, React.createElement(Settings, {
    size: 15
  })))), ultraBattleView ? React.createElement("div", {
    "data-ultra-battle-view": true,
    className: "relative z-10 flex-1 min-h-0 flex flex-col bg-slate-950 text-slate-100"
  }, React.createElement("div", {
    className: "flex-1 min-h-0 px-2 py-1.5 flex flex-col gap-1.5 overflow-hidden"
  }, enemy && React.createElement("section", {
    className: "rounded-xl border border-red-900/70 bg-slate-900/95 px-2 py-1.5"
  }, React.createElement("div", {
    className: "flex items-center justify-between gap-2 text-[10px] font-black"
  }, React.createElement("span", {
    className: "min-w-0 truncate text-red-200"
  }, enemy.name), React.createElement("span", {
    className: "flex shrink-0 items-center gap-1"
  }, React.createElement(BattleStackMarks, {
    counts: enemyStackCounts,
    side: "enemy",
    className: "mh-stack-marks-enemy"
  }), React.createElement("span", {
    className: "shrink-0 font-mono text-red-300"
  }, Math.max(0, enemy.hp).toLocaleString(), " / ", enemy.maxHp.toLocaleString()))), React.createElement("div", {
    className: "mt-1 h-2 overflow-hidden rounded-full bg-slate-800"
  }, React.createElement("div", {
    className: "h-full bg-red-600",
    style: {
      width: `${Math.max(0, enemy.hp) / enemy.maxHp * 100}%`
    }
  })), React.createElement("div", {
    className: "mt-1 flex items-center justify-center gap-3"
  }, React.createElement("div", {
    className: "text-center"
  }, React.createElement("div", {
    className: "text-[10px] font-black text-slate-400"
  }, "現在距離"), React.createElement("div", {
    className: `mt-1 rounded-full border px-3 py-1 text-[11px] font-black ${RANGE_STYLES[enemyDist].bg} ${RANGE_STYLES[enemyDist].border}`
  }, RANGE_LABELS[enemyDist], "距離"))), React.createElement("div", {
    "data-ultra-enemy-log": true,
    className: "mt-1 h-[42px] overflow-hidden rounded-lg border border-red-800/60 bg-black/50 px-2 py-1 text-center leading-tight"
  }, enemySkillName && React.createElement("div", {
    className: "truncate text-[11px] font-black text-red-200"
  }, enemySkillName.label), popups.filter(p => p.side === 'enemy').map(p => React.createElement("div", {
    key: p.id,
    className: `${p.color} truncate text-sm font-black`
  }, p.text)))), React.createElement("section", {
    className: "rounded-xl border border-indigo-900/70 bg-slate-900/95 px-2 py-1.5"
  }, React.createElement("div", {
    "data-ultra-ally-slots": true,
    className: "grid grid-cols-4 gap-1"
  }, slots.map((s, i) => React.createElement("div", {
    key: i,
    className: `flex h-[42px] min-w-0 flex-col items-center justify-center rounded-lg border px-0.5 py-1 text-center ${RANGE_STYLES[i].bg} ${RANGE_STYLES[i].border}`
  }, React.createElement("div", {
    className: "w-full truncate text-[10px] font-black text-white"
  }, s?.name || '---'), React.createElement("div", {
    className: "mt-1 flex max-w-full items-center justify-center gap-0.5 text-[10px] font-black"
  }, React.createElement("span", {
    className: "shrink-0"
  }, RANGE_LABELS[i], "距離"), React.createElement(BattleStackMarks, {
    counts: allyStackCounts[i],
    side: "ally",
    full: SWEET_STACK_MAX,
    className: "mh-stack-marks-inline"
  }))))), React.createElement("div", {
    className: "mt-1.5 space-y-1"
  }, React.createElement("div", null, React.createElement("div", {
    className: "flex justify-between text-[10px] font-black text-pink-300"
  }, React.createElement("span", null, "味方のライフ"), React.createElement("span", {
    className: "font-mono"
  }, hp.toLocaleString(), " / ", effectiveMaxHp.toLocaleString())), React.createElement("div", {
    className: "h-1.5 overflow-hidden rounded-full bg-slate-800"
  }, React.createElement("div", {
    className: "h-full bg-pink-500",
    style: {
      width: `${hp / effectiveMaxHp * 100}%`
    }
  }))), React.createElement("div", null, React.createElement("div", {
    className: "flex justify-between text-[10px] font-black text-amber-300"
  }, React.createElement("span", null, "ガッツ"), React.createElement("span", {
    className: "font-mono"
  }, Math.floor(guts).toLocaleString(), " / ", effectiveMaxGuts.toLocaleString())), React.createElement("div", {
    className: "h-1.5 overflow-hidden rounded-full bg-slate-800"
  }, React.createElement("div", {
    className: "h-full bg-amber-400",
    style: {
      width: `${guts / effectiveMaxGuts * 100}%`
    }
  })))), React.createElement("div", {
    "data-ultra-ally-log": true,
    className: "mt-1 h-[42px] overflow-hidden rounded-lg border border-indigo-800/60 bg-black/50 px-2 py-1 text-center leading-tight"
  }, slotSkill && React.createElement("div", {
    className: "truncate text-[11px] font-black text-indigo-200"
  }, slotSkill.name), popups.filter(p => ['hero', 'life', 'guts'].includes(p.side)).map(p => React.createElement("div", {
    key: p.id,
    className: `${p.color} truncate text-sm font-black`
  }, p.text)))), renderQuickRunBattleBand()), React.createElement("div", {
    className: "shrink-0 border-t border-white/10 bg-slate-900 p-1"
  }, React.createElement("div", {
    className: "flex items-center justify-between gap-1 px-1"
  }, React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("div", {
    className: "text-[8px] font-black uppercase tracking-wider text-indigo-300"
  }, "Action Cards"), React.createElement("div", {
    className: "truncate text-[9px] font-bold text-slate-300"
  }, "AUTO∞で進行中")), React.createElement("button", {
    onClick: () => setShowDeckInfo(true),
    "aria-label": "山札と手札を見る",
    className: "flex min-h-[32px] items-center gap-0.5 rounded-lg border border-white/10 bg-white/5 px-2 text-[11px] font-black"
  }, React.createElement(Layers, {
    size: 10
  }), "山札"), React.createElement("div", {
    className: "shrink-0 flex flex-col gap-0.5"
  }, React.createElement("button", {
    "data-auto-bgm-button": true,
    type: "button",
    onClick: () => setShowAutoBgmPicker(true),
    "aria-label": "バトルBGMと音量を調整",
    title: "BGM / 音量",
    className: "shrink-0 min-h-[32px] min-w-[42px] rounded-lg border border-indigo-400/50 bg-indigo-800 px-1.5 text-indigo-100 active:scale-90"
  }, React.createElement("span", {
    className: "block text-[13px] leading-none"
  }, "🎵"), React.createElement("span", {
    className: "mt-0.5 block text-[10px] font-black leading-none"
  }, "BGM")), quickToRhythmButtonNode), quickToCardButtonNode, React.createElement("div", {
    className: "w-[44px] shrink-0 flex flex-col gap-0.5"
  }, React.createElement("button", {
    "data-battle-auto-button": true,
    type: "button",
    disabled: !!battleScenarioRef.current || battleTutorialStep != null,
    onClick: cycleBattleAuto,
    "aria-pressed": autoBattle,
    "aria-label": `AUTO ${autoRepeat ? '∞' : autoBattle ? 'ON' : 'OFF'}`,
    className: "h-8 w-full rounded-lg border-2 border-fuchsia-300 bg-fuchsia-500 text-[10px] font-black leading-tight text-slate-950"
  }, React.createElement("span", {
    className: "block"
  }, "AUTO"), React.createElement("span", {
    className: "block text-[10px]"
  }, autoRepeat ? '∞' : autoBattle ? 'ON' : 'OFF')), React.createElement("button", {
    type: "button",
    onClick: cycleEcoMode,
    "aria-label": "省エネ 超",
    className: "min-h-[24px] w-full rounded-md border border-lime-200 bg-lime-500 text-[10px] font-black leading-[9px] text-slate-950"
  }, React.createElement("span", {
    className: "block"
  }, "省エネ"), React.createElement("span", {
    className: "block"
  }, "超"))), React.createElement("button", {
    disabled: true,
    className: "min-h-[44px] min-w-[84px] shrink-0 rounded-full border-2 border-black bg-slate-700 px-2 text-[11px] font-black uppercase text-slate-400 opacity-50"
  }, React.createElement(Play, {
    fill: "currentColor",
    size: 12,
    className: "inline mr-1"
  }), "Action")))) : React.createElement(React.Fragment, null, (() => {
    const statusRule = specialRuleDifficultyForRun(runMode, difficulty, extremeRunRef.current, extremeDifficulty);
    const hasEnemyRate = extremeRuleNumber(statusRule, 'enemyTurnRate') != null;
    const hasDamageRate = extremeRuleNumber(statusRule, 'damageTurnRate') != null;
    if (!hasEnemyRate && !hasDamageRate) return null;
    const elapsedTotalTurns = totalTurnCount + Math.max(0, turnCount - 1);
    const enemyMultiplier = ultimateEnemyTurnMultiplier(totalTurnCount, statusRule);
    const damageMultiplier = extremeDamageTurnMultiplier(elapsedTotalTurns, statusRule, wave);
    const hasJoinRate = extremeRuleNumber(statusRule, 'allyJoinPenaltyRate') != null;
    const stageLabel = extremeWaveStageLabel(statusRule);
    const stagedEnemyMultiplier = extremeWaveEnemyMultiplier(statusRule, wave);
    const revivalTotal = extremeRevivalCount(statusRule, wave);
    return React.createElement("div", {
      "data-ultimate-battle-status": statusRule,
      className: "shrink-0 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 border-b border-fuchsia-500/30 bg-purple-950/80 px-2 py-1 text-[10px] font-black leading-none text-purple-100"
    }, React.createElement("span", {
      className: "text-amber-300"
    }, statusRule, stageLabel ? ` ${stageLabel} Lv.${extremeWaveStageLevel(wave)}` : ''), revivalTotal > 0 && React.createElement("span", {
      className: "text-slate-200"
    }, "不死 残り", Math.max(0, revivalTotal - enemyRevivalUsed), "回"), hasEnemyRate && React.createElement("span", null, "敵強化 +", compactPercent(enemyMultiplier * stagedEnemyMultiplier - 1), "（WAVE開始時 累計", totalTurnCount, "T）"), hasDamageRate && React.createElement("span", null, "与ダメ ", compactPercent(damageMultiplier), "（現在 累計", elapsedTotalTurns, "T）"), hasJoinRate && React.createElement("span", null, "加入B ", compactPercent(ultimateAllyJoinMultiplier(elapsedTotalTurns, statusRule)), "（現在）"), extremeDistanceBreakRule(statusRule) && React.createElement("span", null, "BREAK ", ultimateDistanceBreakLevels.map((level, index) => level > 0 ? `${RANGE_LABELS[index]}Lv${level}` : null).filter(Boolean).join(' / ') || '未発生'));
  })(), (() => {
    const rule = specialRuleDifficultyForRun(runMode, difficulty, extremeRunRef.current, extremeDifficulty);
    return [NIGHTMARE_SETTING.id, CHAOS_SETTING.id].includes(rule) && React.createElement("div", {
      "data-extreme-battle-status": rule,
      className: "shrink-0 grid grid-cols-4 items-center gap-1 border-b border-fuchsia-500/30 bg-purple-950/80 px-2 py-1 text-[10px] font-black leading-none text-purple-100"
    }, React.createElement("span", {
      className: "text-amber-300"
    }, rule), extremeSpecialRuleLines(rule).map(([label, value]) => React.createElement("span", {
      key: label,
      className: "text-center whitespace-nowrap"
    }, label, " ", value)));
  })(), enemy && React.createElement("div", {
    "data-enemy-bar": true,
    className: `shrink-0 bg-slate-950/95 border-b border-red-900/40 px-4 py-1 z-[6400] shadow-[0_4px_12px_rgba(0,0,0,0.6)]${battleTutorialSpotClass('enemyBar')}`
  }, React.createElement("div", {
    className: "flex justify-between items-center text-[13px] font-black italic uppercase tracking-tighter mb-0.5"
  }, React.createElement("span", {
    className: `flex min-w-0 flex-wrap items-center gap-x-1 gap-y-0.5 leading-none ${wave === 10 ? 'text-red-500 animate-pulse' : 'text-slate-200'}`
  }, React.createElement(Skull, {
    size: 13,
    className: "shrink-0"
  }), React.createElement("span", {
    className: "max-w-[34vw] truncate pr-[3px]"
  }, enemy.name), infernoShellView?.boss && React.createElement("span", {
    "data-inferno-boss-name": true,
    className: "hidden shrink-0 rounded-full bg-gradient-to-r from-yellow-300 to-amber-500 px-1.5 py-[1px] text-[9px] font-black not-italic tracking-wider text-amber-950 shadow-[0_0_8px_#f59e0b] [@media(max-height:640px)]:inline [@media(orientation:landscape)_and_(max-height:520px)]:inline"
  }, "BOSS"), React.createElement("span", {
    className: `shrink-0 px-1.5 py-0.5 rounded-full text-[10px] text-white font-bold border ${RANGE_STYLES[enemyDist].bg} ${RANGE_STYLES[enemyDist].border}`
  }, RANGE_LABELS[enemyDist]), Array.isArray(enemyDebuffs) && enemyDebuffs.length > 0 && React.createElement("button", {
    type: "button",
    "data-enemy-debuffs": enemyDebuffs.length,
    "aria-expanded": enemyDebuffOpen,
    "aria-label": `敵の状態 ${enemyDebuffs.map(d => `${d.label} ${d.value}`).join('、')}（押すと詳細）`,
    onClick: () => setEnemyDebuffOpen(v => !v),
    className: "mh-hit-expand relative shrink-0 inline-flex items-center gap-1 rounded-full border border-white/25 bg-black/60 px-1.5 py-0.5 text-[10px] not-italic font-black leading-none tracking-normal normal-case text-slate-100 active:scale-95"
  }, enemyDebuffs.map(d => React.createElement("span", {
    key: d.key,
    "data-enemy-debuff": d.key,
    "aria-label": `${d.label} ${d.value}`,
    className: `inline-flex items-center gap-px ${d.tone.split(' ')[0]}`
  }, React.createElement("span", {
    "aria-hidden": "true"
  }, d.mark), d.short ? React.createElement("span", {
    className: "font-mono"
  }, d.short) : null)), React.createElement("span", {
    "aria-hidden": "true",
    className: "text-slate-300"
  }, enemyDebuffOpen ? '▲' : '▼'))), React.createElement("span", {
    className: "flex shrink-0 items-center gap-1"
  }, React.createElement(BattleStackMarks, {
    counts: enemyStackCounts,
    side: "enemy",
    className: "mh-stack-marks-enemy"
  }), React.createElement("span", {
    "data-enemy-hp-text": true,
    className: "text-red-400 flex items-baseline font-mono tabular-nums drop-shadow-[0_1px_3px_rgba(0,0,0,1)]"
  }, Math.max(0, enemy.hp).toLocaleString(), React.createElement("span", {
    className: `whitespace-pre text-[10px] text-red-300/80${enemy.maxHp >= 1000000 ? ' max-[359px]:hidden' : ''}`
  }, " / ", enemy.maxHp.toLocaleString())))), React.createElement("div", {
    "data-enemy-hpbar": true,
    className: "relative h-[14px] overflow-hidden rounded-full border-2 border-white/25 bg-slate-950",
    style: {
      boxShadow: 'inset 0 2px 6px rgba(0,0,0,.85)'
    }
  }, React.createElement("div", {
    className: "h-full w-full origin-left transition-transform duration-1000",
    "data-enemy-hp-tone": infernoShellView?.total > 0 ? 'inferno-body' : undefined,
    style: {
      transform: `scaleX(${Math.min(1, Math.max(0, enemy.hp) / (enemy.maxHp || 1))})`,
      backgroundImage: infernoShellView?.total > 0 ? shieldBodyHpGradient(infernoShellRule) : 'linear-gradient(180deg,#fca5a5 0%,#ef4444 38%,#b91c1c 72%,#7f1d1d 100%)'
    }
  }), React.createElement("div", {
    "aria-hidden": "true",
    className: "pointer-events-none absolute inset-x-0 top-0 h-1/2",
    style: {
      background: 'linear-gradient(180deg,rgba(255,255,255,.30),rgba(255,255,255,0))'
    }
  })), shellGaugeView?.total > 0 && React.createElement(InfernoShieldCompact, {
    view: shellGaugeView,
    rule: infernoShellRule
  }), tacticsNewLayout && renderEnemyIntentStrip(), enemyDebuffOpen && Array.isArray(enemyDebuffs) && enemyDebuffs.length > 0 && React.createElement("div", {
    "data-enemy-debuff-detail": true,
    className: "mt-1 flex flex-col gap-0.5 rounded-lg border border-white/15 bg-black/60 px-2 py-1 not-italic normal-case tracking-normal"
  }, enemyDebuffs.map(d => React.createElement("div", {
    key: d.key,
    className: "flex items-baseline gap-1.5 text-[11px] font-black leading-tight"
  }, React.createElement("span", {
    "aria-hidden": "true"
  }, d.mark), React.createElement("span", {
    className: `shrink-0 ${d.tone.split(' ')[0]}`
  }, d.label), React.createElement("span", {
    className: "shrink-0 font-mono text-slate-100"
  }, d.value), d.note ? React.createElement("span", {
    className: "min-w-0 truncate text-[10px] font-bold text-slate-400"
  }, d.note) : null))), (raidGrowth || raidXmasChain) && React.createElement("div", {
    "data-raid-status-row": true,
    className: "mt-1 flex w-full min-w-0 items-stretch gap-1 not-italic normal-case tracking-normal"
  }, raidGrowth && React.createElement("button", {
    type: "button",
    "data-raid-growth-chip": true,
    onClick: () => setRaidGrowthOpen(true),
    "aria-label": `レイドバトルのターンごとの強化の内訳を開く。全ステータス +${raidGrowth.statPct}%、技・アシカ ${raidGrowth.levelUps}/${raidGrowth.levelUpMax}`,
    className: "flex min-h-[24px] min-w-0 flex-1 items-center gap-1.5 max-[359px]:gap-1 overflow-hidden whitespace-nowrap rounded-lg border border-emerald-400/50 bg-emerald-950/60 px-2 max-[359px]:px-1.5 text-[11px] max-[359px]:text-[10px] font-black leading-none text-emerald-100 active:translate-y-px"
  }, React.createElement("span", {
    className: "shrink-0 text-emerald-300"
  }, "強化"), React.createElement("b", {
    className: "shrink-0 text-[13px] max-[359px]:text-[11px] tabular-nums text-white"
  }, "+", raidGrowth.statPct, "%"), React.createElement("span", {
    className: "shrink-0 tabular-nums text-amber-200"
  }, "技 ", raidGrowth.levelUps, "/", raidGrowth.levelUpMax), React.createElement(ChevronRight, {
    size: 12,
    className: "ml-auto shrink-0 text-emerald-300/80",
    "aria-hidden": "true"
  })), raidXmasChain && React.createElement("div", {
    key: `raid-xmas-chain-${raidXmasChain.pulse || 0}`,
    "data-raid-xmas-chain": raidXmasChain.stage,
    "data-raid-xmas-chain-anim": raidXmasChain.pulse > 0 && raidXmasChain.dir ? raidXmasChain.dir : undefined,
    "aria-label": `連携 ${raidXmasChain.stage}段。与えるダメージ ${raidXmasChain.mult.toFixed(2)}倍`,
    className: `relative flex min-h-[24px] min-w-0 flex-1 items-center gap-1.5 max-[359px]:gap-1 overflow-hidden whitespace-nowrap rounded-lg border px-2 max-[359px]:px-1.5 text-[11px] max-[359px]:text-[10px] font-black leading-none ${raidXmasChain.stage >= raidXmasChain.max ? 'border-amber-300/70 bg-amber-950/60 text-amber-50' : raidXmasChain.stage > 0 ? 'border-sky-300/60 bg-sky-950/60 text-sky-50' : 'border-white/20 bg-slate-950/60 text-slate-200'}`
  }, React.createElement("span", {
    "aria-hidden": "true",
    "data-raid-xmas-chain-glow": true,
    className: "pointer-events-none absolute inset-0 opacity-0",
    style: {
      background: 'linear-gradient(90deg,rgba(56,189,248,0),rgba(125,211,252,.55),rgba(56,189,248,0))'
    }
  }), React.createElement("span", {
    className: "relative shrink-0 text-sky-300"
  }, "連携"), React.createElement("span", {
    className: "relative shrink-0 tabular-nums"
  }, React.createElement("b", {
    className: `text-[13px] max-[359px]:text-[11px] ${raidXmasChain.stage >= raidXmasChain.max ? 'text-amber-200' : 'text-white'}`
  }, raidXmasChain.stage), "/", raidXmasChain.max, "段"), React.createElement("span", {
    className: "relative flex min-w-0 shrink items-center gap-px overflow-hidden max-[359px]:hidden",
    "aria-hidden": "true"
  }, Array.from({
    length: raidXmasChain.max
  }, (_, i) => React.createElement("i", {
    key: i,
    className: `block h-2 w-[2px] shrink-0 rounded-sm ${i < raidXmasChain.stage ? raidXmasChain.stage >= raidXmasChain.max ? 'bg-amber-300' : 'bg-sky-300' : 'bg-white/20'}`
  }))), React.createElement("span", {
    className: "relative ml-auto shrink-0 tabular-nums text-amber-200"
  }, "×", raidXmasChain.mult.toFixed(2))))), raidGrowth && raidGrowthBanner && React.createElement("div", {
    key: raidGrowthBanner.key,
    "data-raid-growth-banner": true,
    "data-battle-float": true,
    "aria-live": "polite",
    className: "pointer-events-none fixed left-1/2 top-[17%] w-[min(92vw,360px)] rounded-2xl border-2 border-emerald-300/70 bg-slate-950/90 px-3 py-2 text-center",
    style: {
      zIndex: 60000,
      transform: 'translateX(-50%)',
      animation: 'raidGrowthBanner 3.2s ease-out forwards'
    }
  }, React.createElement("div", {
    className: "text-[13px] font-black text-emerald-300"
  }, "⬆ ", raidGrowth.turn, "ターン目 強化！"), React.createElement("div", {
    className: "mt-0.5 text-[11px] font-black text-white"
  }, "味方の全ステータス +", raidGrowth.stepPct, "%", React.createElement("span", {
    className: "text-slate-300"
  }, "(ここまで合計 +", raidGrowth.statPct, "%)")), React.createElement("div", {
    className: "text-[10px] font-black text-sky-200"
  }, "自動回復 ライフ", raidGrowth.lifeRate, "%・ガッツ", raidGrowth.gutsRate, "%"), raidGrowth.levelUpNow && React.createElement("div", {
    className: "mt-0.5 text-[11px] font-black text-amber-300"
  }, "固有技が", RAID_JACK_UNIQUE_LEVEL_STEP, "段階", raidGrowth.teachingUpNow ? '・アシカが1段階' : '', "アップ！(", raidGrowth.levelUps, "/", raidGrowth.levelUpMax, "回目)")), raidGrowth && raidGrowthOpen && React.createElement("div", {
    "data-raid-growth-detail": true,
    className: "fixed inset-0 flex items-center justify-center bg-black/70 px-4",
    style: {
      zIndex: 80000
    },
    role: "dialog",
    "aria-modal": "true",
    "aria-label": "レイドバトルの強化",
    onClick: () => setRaidGrowthOpen(false)
  }, React.createElement("div", {
    className: "w-full max-w-[340px] rounded-2xl border-2 border-emerald-300/60 bg-slate-950 p-3 text-slate-100",
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    className: "text-center text-[13px] font-black text-emerald-300"
  }, "レイドバトルの強化(いま ", raidGrowth.turn, "/", RAID_JACK_TURNS, "ターン目)"), React.createElement("dl", {
    className: "mt-2 space-y-1.5 text-[11px]"
  }, React.createElement("div", {
    className: "rounded-lg bg-slate-900 px-2 py-1.5"
  }, React.createElement("dt", {
    className: "font-black text-emerald-200"
  }, "全ステータス"), React.createElement("dd", null, "2ターン目から、1ターンごとに味方全員が +", raidGrowth.stepPct, "%(掛け算)。いまは", React.createElement("b", {
    className: "text-white"
  }, " 合計 +", raidGrowth.statPct, "%"), "。ライフ・ガッツの上限が増えたぶんは、いまの値にも足されます")), React.createElement("div", {
    className: "rounded-lg bg-slate-900 px-2 py-1.5"
  }, React.createElement("dt", {
    className: "font-black text-sky-200"
  }, "自動回復"), React.createElement("dd", null, "1ターンごとに +1.5%。いまは", React.createElement("b", {
    className: "text-white"
  }, " ライフ ", raidGrowth.lifeRate, "%・ガッツ ", raidGrowth.gutsRate, "%"))), React.createElement("div", {
    className: "rounded-lg bg-slate-900 px-2 py-1.5"
  }, React.createElement("dt", {
    className: "font-black text-amber-200"
  }, "固有技・アシカ"), React.createElement("dd", null, RAID_JACK_LEVEL_UP_TURNS.join('・'), "ターン目に、編成全員の固有技が", RAID_JACK_UNIQUE_LEVEL_STEP, "段階ずつアップ(アシカは", RAID_JACK_LEVEL_UP_TURNS.slice(0, RAID_JACK_TEACHING_MAX_LEVEL).join('・'), "ターン目に1段階ずつ・最大", RAID_JACK_TEACHING_MAX_LEVEL, "段階)。", React.createElement("b", {
    className: "text-white"
  }, " ", raidGrowth.levelUps, "/", raidGrowth.levelUpMax, "回"), "済み", raidGrowth.nextLevelUpTurn ? `(次は${raidGrowth.nextLevelUpTurn}ターン目)` : '(これで最後)')), React.createElement("div", {
    className: "rounded-lg bg-slate-900 px-2 py-1.5"
  }, React.createElement("dt", {
    className: "font-black text-rose-200"
  }, "EXスキル"), React.createElement("dd", null, "持っている味方ごとに2回まで")), raidXmasChain && React.createElement("div", {
    "data-raid-growth-chain-note": true,
    className: "rounded-lg bg-slate-900 px-2 py-1.5"
  }, React.createElement("dt", {
    className: "font-black text-sky-200"
  }, "連携"), React.createElement("dd", null, "違う味方・違う種類の技でつなぐと1段アップ。いまは", React.createElement("b", {
    className: "text-white"
  }, " ", raidXmasChain.stage, "/", raidXmasChain.max, "段・与えるダメージ ×", raidXmasChain.mult.toFixed(2))))), React.createElement("button", {
    type: "button",
    "data-raid-growth-close": true,
    onClick: () => setRaidGrowthOpen(false),
    className: "mt-2 min-h-[40px] w-full rounded-xl border border-white/20 bg-slate-800 text-[12px] font-black text-white active:scale-95"
  }, "閉じる"))), React.createElement("main", {
    "data-battle-stage": true,
    className: `flex-1 relative flex flex-col items-center justify-start${tacticsNewLayout ? ' [container-type:size] pt-1' : ' pt-3'} [@media(orientation:landscape)_and_(max-height:520px)]:pt-0.5 pb-1 px-2 overflow-x-visible overflow-y-auto min-h-0`,
    style: {
      justifyContent: 'safe center',
      ...(enemyImageOnlyAttack ? {
        overflow: 'visible',
        zIndex: 70
      } : {})
    }
  }, React.createElement("button", {
    "data-battle-log-button": true,
    type: "button",
    onClick: () => setShowBattleLog(true),
    "aria-label": "バトルの記録を見る",
    title: "バトルの記録",
    className: "absolute left-2 top-1 z-20 flex w-[62px] flex-col items-center justify-center gap-0.5 rounded-2xl border border-white/20 bg-slate-900/85 py-1.5 active:scale-95 [@media(max-height:640px)]:h-7 [@media(max-height:640px)]:w-7 [@media(max-height:640px)]:rounded-full [@media(max-height:640px)]:p-0",
    style: {
      boxShadow: '0 4px 14px rgba(0,0,0,.6), inset 0 1px 0 rgba(255,255,255,.16)'
    }
  }, React.createElement(BookOpen, {
    size: 17,
    className: "text-amber-300"
  }), React.createElement("span", {
    className: "text-[10px] font-black leading-none text-white [@media(max-height:640px)]:sr-only"
  }, "ログ")), React.createElement("button", {
    onClick: () => setShowHeroInfo(true),
    "aria-label": "勇者モンのステータス",
    className: `absolute left-2 bottom-1 z-20 flex w-[62px] flex-col items-center justify-center gap-0.5 rounded-2xl border border-white/20 bg-slate-900/85 py-1.5 active:scale-95 [@media(max-height:640px)]:h-7 [@media(max-height:640px)]:w-7 [@media(max-height:640px)]:rounded-full [@media(max-height:640px)]:p-0 [@media(max-height:640px)]:bottom-auto [@media(max-height:640px)]:top-1 [@media(max-height:640px)]:left-[40px]${battleTutorialSpotClass('heroStatus')}`,
    style: {
      boxShadow: '0 4px 14px rgba(0,0,0,.6), inset 0 1px 0 rgba(255,255,255,.16)'
    }
  }, React.createElement(Crown, {
    size: 17,
    className: "text-indigo-300"
  }), React.createElement("span", {
    className: "text-[10px] font-black leading-none text-white [@media(max-height:640px)]:sr-only"
  }, "ステータス")), React.createElement("button", {
    onClick: () => setShowEnemyInfo(true),
    "aria-label": "敵を解析する",
    className: "absolute right-2 top-1 z-20 flex w-[62px] flex-col items-center justify-center gap-0.5 rounded-2xl border border-white/20 bg-slate-900/85 py-1.5 active:scale-95 [@media(max-height:640px)]:h-7 [@media(max-height:640px)]:w-7 [@media(max-height:640px)]:rounded-full [@media(max-height:640px)]:p-0 [@media(max-height:640px)]:right-auto [@media(max-height:640px)]:left-[72px]",
    style: {
      boxShadow: '0 4px 14px rgba(0,0,0,.6), inset 0 1px 0 rgba(255,255,255,.16)'
    }
  }, React.createElement(Search, {
    size: 17,
    className: "text-red-300"
  }), React.createElement("span", {
    className: "text-[10px] font-black leading-none text-white [@media(max-height:640px)]:sr-only"
  }, "解析")), copyFloat && (() => {
    const c = copyFloat;
    const tactics = Array.isArray(tacticsUnits);
    const standing = tactics ? !!aiCopy && isTacticsAiCopyStanding(aiCopy) && aiCopy.spawnTurn <= turnCount : isAiCopyOut(c, turnCount);
    const phase = aiCopyViewPhase(c, standing ? 'idle' : 'appear');
    const hit = !!(aiCopy && !ecoBattleView && attackAnim && (tactics ? attackAnim.aiCopy : aiCopyHitting));
    const skill = aiCopy && slotSkill && slotSkill.aiCopy ? slotSkill.name : null;
    const hc = tactics && standing && tacticsHateOn && Array.isArray(tacticsHate) ? tacticsTargetChancesWithCopy(tacticsUnits, tacticsHate, TACTICS_TARGET_LOW_HP_BIAS, aiCopy) : null;
    return React.createElement(AiCopyFloat, {
      copy: c,
      src: aiCopySrcOf(c, slots),
      phase: phase,
      hit: hit,
      anim: attackAnim,
      skill: skill,
      standing: standing || phase === 'vanish',
      onOpen: aiCopy ? () => setCopyHandOpen(true) : null,
      hatePct: hc && Number.isInteger(hc.copy) ? hc.copy : null,
      predDmg: standing && aiCopy ? aiCopyPreviewDmg : 0,
      lift: battleSoulMasus.some(m => normalizeSoulRankStage(m.soulRankStage) > 0)
    });
  })(), shellGaugeView?.total > 0 && React.createElement(InfernoShieldGauge, {
    view: shellGaugeView,
    rule: infernoShellRule,
    entry: shellEntryActive
  }), shellEntry && React.createElement(ShieldEntryFx, {
    key: shellEntry.id,
    entry: shellEntry,
    onShown: n => setShellEntryShown(v => Math.max(v, n)),
    onDone: id => setShellEntry(cur => cur && cur.id === id ? null : cur)
  }), infernoShellView?.total > 0 && !shellEntryActive && !copyFloat && React.createElement(InfernoShieldBadge, {
    view: infernoShellView,
    rule: infernoShellRule,
    growthPct: Math.round((Number(extremeWaveStageRules(infernoShellRule, wave)?.layerGrowth) || 0) * 100)
  }), infernoShellFx && React.createElement(InfernoShieldBreakFx, {
    key: infernoShellFx.id,
    fx: infernoShellFx,
    rule: infernoShellRule,
    lite: !!(ecoBattleView || liteBattleView || fxLoad === 'LIGHT' || fxLoad === 'MINIMAL'),
    onDone: id => setInfernoShellFx(cur => cur && cur.id === id ? null : cur)
  }), battleSoulMasus.some(m => normalizeSoulRankStage(m.soulRankStage) > 0) && React.createElement("button", {
    "data-soul-battle-effects-button": true,
    type: "button",
    onClick: () => setShowSoulBattleEffects(true),
    "aria-label": "魂格効果",
    className: "absolute right-2 top-[56px] z-20 flex w-[62px] flex-col items-center justify-center gap-0.5 rounded-2xl border border-white/20 bg-slate-900/85 py-1.5 active:scale-95 [@media(max-height:640px)]:h-7 [@media(max-height:640px)]:w-7 [@media(max-height:640px)]:rounded-full [@media(max-height:640px)]:p-0 [@media(max-height:640px)]:top-auto [@media(max-height:640px)]:bottom-1 [@media(max-height:640px)]:right-auto [@media(max-height:640px)]:left-2",
    style: {
      boxShadow: '0 4px 14px rgba(0,0,0,.6), inset 0 1px 0 rgba(255,255,255,.16)'
    }
  }, React.createElement(Sparkles, {
    size: 17,
    className: "text-sky-300"
  }), React.createElement("span", {
    className: "text-[10px] font-black leading-none text-white [@media(max-height:640px)]:sr-only"
  }, "魂格効果")), enemy && enemyIntent && !isBusy && !tacticsNewLayout && renderEnemyIntentBox(), tacticsNewLayout && enemy && enemyNextIntent && !isBusy && !enemyAttackFx && !enemyDefeating && enemyNextIntent.type === 'MOVE' && Number.isFinite(enemyNextIntent.targetDist) && React.createElement("div", {
    "data-enemy-intent-move": enemyNextIntent.targetDist,
    className: "pointer-events-none absolute right-2 bottom-1 z-[45] max-w-[40%] truncate rounded-lg border border-cyan-400/50 bg-cyan-950/85 px-1.5 py-0.5 text-[11px] font-black leading-tight text-cyan-200"
  }, "🏃このあと", RANGE_LABELS[enemyNextIntent.targetDist], "距離へ"), turnCount === 1 && battleSoulMasus.some(m => normalizeSoulRankStage(m.soulRankStage) > 0) && !isBusy && React.createElement("div", {
    "data-soul-battle-start-summary": true,
    className: "absolute left-1/2 top-2 -translate-x-1/2 z-10 max-w-[62%] truncate rounded-full border border-sky-400/30 bg-sky-950/75 px-2 py-1 text-[10px] font-black text-sky-100 pointer-events-none"
  }, "魂格効果 発動中", Math.round(soulBattleParty.damageReduction * 10) / 10 > 0 ? ` ・鉄壁${Math.round(soulBattleParty.damageReduction * 10) / 10}%` : '', unifiedSpecialDefense.rate > 0 ? ` ・特殊防御${Math.round(unifiedSpecialDefense.rate * 10) / 10}%` : '', battleIntimidate > 0 ? ` ・威圧${Math.round(battleIntimidate * 10) / 10}%` : '', soulCoordinationCardBonus > 0 ? ' ・カード+1' : ''), React.createElement("div", {
    className: `${tacticsNewLayout ? 'mt-0' : 'mt-1'} [@media(orientation:landscape)_and_(max-height:520px)]:mt-0 relative flex flex-col items-center`
  }, React.createElement(BossMovieLayer, {
    shake: battleFx.shake !== 'OFF'
  }), enemyMotion && React.createElement(TacticsEnemyStageFx, {
    fx: enemyAttackFx,
    motion: enemyMotion,
    isMoo: enemyIsMoo,
    enemyId: tacticsEnemyMotionKey(enemy),
    skillLabel: enemySkillName?.label || null,
    lite: fxLoad === 'LIGHT',
    raidFxOff: fxLoad === 'LIGHT' || fxLoad === 'MINIMAL'
  }), enemySkillName && !(enemyIsMoo && emSet && enemyAttackFx?.skill && TACTICS_MOO_CUTIN_SKILLS.includes(enemyAttackFx.skill)) && ReactDOM.createPortal(React.createElement("div", {
    "data-battle-float": true,
    "data-enemy-skill-pill": true,
    className: "fixed left-1/2 -translate-x-1/2 pointer-events-none whitespace-nowrap",
    style: {
      top: '14%',
      zIndex: 65000,
      animation: liteBattleView ? undefined : 'skillNamePop 350ms ease-out forwards'
    }
  }, React.createElement("div", {
    className: "px-4 py-1.5 rounded-xl font-black text-[13px] bg-red-700 border-2 border-red-200 text-white shadow-[0_2px_16px_rgba(0,0,0,0.9)] flex items-center gap-2"
  }, React.createElement("span", null, cardIconNode(enemySkillName.icon, 16)), enemySkillName.label)), document.body), shownLuckBanners.length > 0 && ReactDOM.createPortal(React.createElement("div", {
    "data-battle-luck-banners": true,
    "data-battle-float": true,
    className: "fixed left-1/2 -translate-x-1/2 pointer-events-none flex flex-col items-center gap-1.5",
    style: {
      top: '21%',
      zIndex: 65001,
      width: 'min(92vw, 360px)'
    }
  }, shownLuckBanners.map(b => React.createElement("div", {
    key: b.id,
    "data-battle-luck-banner": b.tone,
    className: `w-full rounded-2xl border-2 px-3 py-1.5 text-center shadow-[0_4px_20px_rgba(0,0,0,.85)] ${b.tone === 'bad' ? 'bg-slate-800/95 border-slate-300 text-slate-100' : b.tone === 'enemy' ? 'bg-violet-800/95 border-violet-200 text-white' : 'bg-amber-600/95 border-amber-100 text-white'}`,
    style: {
      animation: liteBattleView ? undefined : 'skillNamePop 350ms ease-out forwards'
    }
  }, React.createElement("div", {
    "data-battle-luck-title": true,
    className: "text-[11px] font-black leading-tight opacity-90"
  }, cardIconNode(b.icon, 14), " ", b.title), React.createElement("div", {
    "data-battle-luck-result": true,
    className: "mt-0.5 text-[15px] font-black leading-snug"
  }, helpWrap(b.result))))), document.body), enemy && enemyIntent && !isBusy && !enemyAttackFx && !Array.isArray(tacticsUnits) && enemyIntent.type === 'SPECIAL' && React.createElement("div", {
    "data-battle-float": true,
    className: `fixed left-1/2 -translate-x-1/2 pointer-events-none flex flex-col items-center gap-1${infernoFloatShift ? ' [@media(max-height:640px)]:!top-[calc(11%+16px)] [@media(orientation:landscape)_and_(max-height:520px)]:!top-[calc(11%+56px)]' : ''}`,
    style: {
      top: infernoFloatTop,
      zIndex: 65000,
      animation: 'specialWarnFlash 500ms ease-in-out infinite'
    }
  }, React.createElement("div", {
    className: "text-5xl drop-shadow-[0_0_20px_rgba(217,70,239,1)]"
  }, "☠️"), React.createElement("div", {
    className: "px-3 py-1 rounded-lg bg-gradient-to-r from-purple-900 via-fuchsia-700 to-purple-900 border-2 border-fuchsia-300 text-sm font-black text-white tracking-[0.2em] shadow-[0_0_20px_rgba(217,70,239,0.9)]"
  }, "必 殺 技")), enemy && enemyIntent && !isBusy && !enemyAttackFx && !Array.isArray(tacticsUnits) && enemyIntent.type === 'CHARGE' && React.createElement("div", {
    "data-battle-float": true,
    className: `fixed left-1/2 -translate-x-1/2 pointer-events-none flex flex-col items-center gap-1${infernoFloatShift ? ' [@media(max-height:640px)]:!top-[calc(11%+16px)] [@media(orientation:landscape)_and_(max-height:520px)]:!top-[calc(11%+56px)]' : ''}`,
    style: {
      top: infernoFloatTop,
      zIndex: 65000,
      animation: 'specialWarnFlash 700ms ease-in-out infinite'
    }
  }, React.createElement("div", {
    className: "text-5xl drop-shadow-[0_0_20px_rgba(251,191,36,1)]"
  }, "✨"), React.createElement("div", {
    className: "px-3 py-1 rounded-lg bg-gradient-to-r from-amber-900 via-amber-600 to-amber-900 border-2 border-amber-200 text-sm font-black text-white tracking-[0.2em] shadow-[0_0_20px_rgba(251,191,36,0.9)]"
  }, "た め る")), enemy && enemyIntent && !isBusy && !enemyAttackFx && !Array.isArray(tacticsUnits) && enemyIntent.type === 'PIERCE_CHARGE' && React.createElement("div", {
    "data-battle-float": true,
    className: `fixed left-1/2 -translate-x-1/2 pointer-events-none flex flex-col items-center gap-1${infernoFloatShift ? ' [@media(max-height:640px)]:!top-[calc(11%+16px)] [@media(orientation:landscape)_and_(max-height:520px)]:!top-[calc(11%+56px)]' : ''}`,
    style: {
      top: infernoFloatTop,
      zIndex: 65000,
      animation: 'specialWarnFlash 700ms ease-in-out infinite'
    }
  }, React.createElement("div", {
    className: "text-5xl drop-shadow-[0_0_20px_rgba(244,63,94,1)]"
  }, "⚔️"), React.createElement("div", {
    className: "px-3 py-1 rounded-lg bg-gradient-to-r from-rose-900 via-rose-600 to-rose-900 border-2 border-rose-200 text-sm font-black text-white tracking-[0.2em] shadow-[0_0_20px_rgba(244,63,94,0.9)]"
  }, "貫 通 技 準 備")), !tacticsNewLayout && enemy && enemyNextIntent && !isBusy && !enemyAttackFx && !battleOverlayOpen && !enemyDefeating && enemyNextIntent.type === 'MOVE' && ReactDOM.createPortal(React.createElement("div", {
    "data-battle-float-right": "8",
    className: "fixed left-1/2 pointer-events-none",
    style: {
      top: '22%',
      transform: 'translateX(calc(min(50vw, 300px) - 100% - 8px))',
      zIndex: 65000
    }
  }, React.createElement("div", {
    className: "mh-enemy-move-hint"
  }, React.createElement("span", {
    "aria-hidden": "true"
  }, "🏃"), React.createElement("span", null, "このあと", RANGE_LABELS[enemyNextIntent.targetDist], "距離へ動きそう…？"))), document.body), !tacticsNewLayout && React.createElement(React.Fragment, null, slotSkill && ReactDOM.createPortal(slotSkill.aiCopy && copyFloat ? null : React.createElement("div", {
    className: "fixed -translate-x-1/2 pointer-events-none whitespace-nowrap",
    style: {
      left: `${12.5 + slotSkill.slotIndex * 25}%`,
      bottom: '30%',
      zIndex: 65000,
      animation: liteBattleView ? undefined : 'skillNamePop 350ms ease-out forwards'
    }
  }, React.createElement("div", {
    className: `px-3 py-1 rounded-xl font-black text-[12px] border-2 shadow-[0_2px_16px_rgba(0,0,0,0.9)] ${slotSkill.type === 'unique' ? 'bg-purple-700 border-purple-200 text-white drop-shadow-[0_0_10px_rgba(217,70,239,0.9)]' : slotSkill.type === 'special' ? 'bg-amber-600 border-amber-200 text-white' : 'bg-red-700 border-red-200 text-white'}`
  }, slotSkill.name)), document.body)), isMooBoss(enemy?.id) && enemy?.imgUrl && React.createElement("div", {
    "data-enemy-motion": enemyMotion || undefined,
    "data-jack-aura": jackAuraTier || undefined,
    "data-moo-stage": enemyMotion ? 'true' : undefined,
    "data-enemy-skill": enemySkillNow || undefined,
    "data-em-body": emSpec?.[0] || undefined,
    "data-em-fx": emSpec?.[1] || undefined,
    "data-em-emo": emSpec?.[3] || undefined,
    "data-enemy-hurt": enemyHurtNow ? 'true' : undefined,
    "data-moo-land": mooLand ? 'true' : undefined,
    className: "fixed left-1/2 pointer-events-none flex items-center justify-center",
    style: {
      ...emDurStyle,
      ...mooLandVars,
      top: '30%',
      transform: 'translate(-50%,-50%)',
      zIndex: focusedCard ? 5 : 30,
      width: 'min(108vw,560px)',
      height: 'min(108vw,560px)'
    }
  }, emSet && React.createElement("i", {
    "aria-hidden": "true",
    "data-em-fx-el": true,
    style: emFxStyle
  }), React.createElement("div", {
    "data-moo-body": emSet ? 'true' : undefined,
    className: "relative w-full h-full"
  }, emSet && React.createElement("i", {
    "aria-hidden": "true",
    "data-enemy-glow": true
  }), jackAuraTier > 0 && React.createElement(JackAuraLayer, {
    tier: jackAuraTier
  }), React.createElement("img", {
    src: enemyBossImgSrc,
    alt: enemy?.name || "ムー",
    style: {
      width: '100%',
      height: '100%',
      ...(enemy?.id === 'Jack' ? enemyJackArtStyle : null),
      animation: liteBattleView || emSpec || enemyHurtNow || emSet && !enemyAttackAnim ? undefined : enemyAttackAnim ? enemyAttackFx?.kind === 'move' ? 'mooMoveSlide 1000ms ease-in-out forwards' : enemyAttackFx?.kind === 'charge' ? 'mooChargeGather 1100ms ease-in-out forwards' : 'mooAttackLunge 900ms ease-in-out forwards' : 'mooFloat 3000ms ease-in-out infinite',
      imageRendering: 'auto'
    },
    className: `relative z-[1] object-contain drop-shadow-[0_0_55px_rgba(168,85,247,0.95)]${extremeRun ? extremeDifficulty === NIGHTMARE_SETTING.id ? ' mh-nightmare-enemy-image' : ' mh-extreme-enemy-image' : ''}`
  }), emSet && enemyFlashNode)), !ecoBattleView && isMooBoss(enemy?.id) && enemyAttackFx?.kind === 'moo' && !emSet && React.createElement("div", {
    className: "fixed inset-0 pointer-events-none flex items-center justify-center overflow-hidden",
    style: {
      zIndex: 25
    }
  }, React.createElement("div", {
    className: "absolute inset-0",
    style: {
      background: 'radial-gradient(circle at 50% 34%, rgba(168,85,247,0.55) 0%, rgba(239,68,68,0.4) 30%, rgba(251,191,36,0.25) 48%, rgba(0,0,0,0) 70%)',
      animation: 'auraPulse 450ms ease-out infinite'
    }
  }), React.createElement("div", {
    className: "absolute inset-0",
    style: {
      animation: 'specialFlash 400ms ease-out infinite',
      background: 'radial-gradient(circle at 50% 34%, rgba(255,255,255,0.45) 0%, rgba(168,85,247,0.15) 35%, rgba(255,255,255,0) 60%)'
    }
  }), React.createElement("div", {
    className: "absolute",
    style: {
      top: '34%',
      left: '50%',
      transform: 'translate(-50%,-50%)',
      width: 'min(120vw,640px)',
      height: 'min(120vw,640px)'
    }
  }, [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(deg => React.createElement("div", {
    key: deg,
    className: "absolute left-1/2 top-1/2 text-5xl",
    style: {
      transform: `translate(-50%,-50%) rotate(${deg}deg) translateY(-42vw)`,
      animation: 'sparkFlicker 240ms ease-in-out infinite',
      animationDelay: `${deg}ms`
    }
  }, renewEnemyFx ? React.createElement(BattleFxRenewSpark, {
    color: "#e9d5ff",
    tilt: deg % 60 ? -18 : 18
  }) : '⚡')), React.createElement("div", {
    className: "absolute inset-0 rounded-full border-4 border-purple-300/80",
    style: {
      animation: 'auraRing 500ms ease-out infinite'
    }
  }), React.createElement("div", {
    className: "absolute inset-0 rounded-full border-4 border-red-500/60",
    style: {
      animation: 'auraRing 650ms ease-out 120ms infinite'
    }
  }))), enemyNoticeShown && !tacticsNewLayout && isMooBoss(enemy?.id) && React.createElement("div", {
    "data-enemy-notice-moo": true,
    "data-battle-float-right": "76",
    className: "fixed left-1/2 pointer-events-none",
    style: {
      top: 'max(112px,16dvh)',
      transform: 'translateX(calc(min(50vw, 300px) - 100% - 76px))',
      zIndex: focusedCard ? 5 : 40
    }
  }, enemyNoticeCard()), React.createElement("div", {
    "data-enemy-ring": enemyDist,
    "data-enemy-tap-detail": true,
    "data-enemy-attack": enemyImageOnlyAttack ? enemyAttackFx?.kind === 'charge' ? 'charge' : 'fly' : undefined,
    "data-enemy-motion": enemyMotion || undefined,
    "data-enemy-skill": !enemyIsMoo && enemySkillNow || undefined,
    "data-em-idle": !enemyIsMoo && emSet?.idle || undefined,
    "data-em-body": !enemyIsMoo && emSpec?.[0] || undefined,
    "data-em-fx": !enemyIsMoo && emSpec?.[1] || undefined,
    "data-em-emo": !enemyIsMoo && emSpec?.[3] || undefined,
    "data-enemy-hurt": !enemyIsMoo && enemyHurtNow ? 'true' : undefined,
    className: `rounded-full transition-all duration-500 border-4 relative bg-black/35 ${RANGE_STYLES[enemyDist].border} [@media(orientation:landscape)_and_(max-height:520px)]:!p-[3px] ${RANGE_STYLES[enemyDist].shadow} ${RANGE_STYLES[enemyDist].glow} shadow-[0_0_50px]`,
    "data-attack-target": true,
    onClick: () => {
      if (isBusy || autoBattle || battleTutorialStep != null || !enemy) return;
      setUnitDetail({
        side: 'enemy'
      });
    },
    style: {
      ...emDurStyle,
      ...(enemyAttackAnim && !ecoBattleView && !enemyImageOnlyAttack ? {
        padding: 'clamp(6px,1.5dvh,16px)',
        animation: enemyAttackFx?.kind === 'move' ? isMooBoss(enemy?.id) ? 'enemyMoveSlideMoo 1000ms ease-in-out forwards' : 'enemyMoveSlide 1000ms ease-in-out forwards' : enemyAttackFx?.kind === 'charge' ? 'enemyChargeShake 1100ms ease-in-out forwards' : 'enemyAttackFly 450ms ease-in forwards',
        ...(isMooBoss(enemy?.id) && enemyAttackFx?.kind !== 'move' ? {
          top: '3dvh'
        } : {}),
        ...(!isMooBoss(enemy?.id) && enemyAttackFx?.kind !== 'move' ? {
          zIndex: 9999
        } : {})
      } : {
        padding: 'clamp(6px,1.5dvh,16px)',
        ...(isMooBoss(enemy?.id) ? {
          top: '3dvh'
        } : {})
      })
    }
  }, enemyMotion === 'kawazumo' && React.createElement(React.Fragment, null, React.createElement("i", {
    "aria-hidden": "true",
    "data-kz-palm": "l"
  }, renewEnemyFx ? React.createElement(BattleFxRenewGlyph, {
    emoji: "✋"
  }) : '✋'), React.createElement("i", {
    "aria-hidden": "true",
    "data-kz-palm": "r"
  }, renewEnemyFx ? React.createElement(BattleFxRenewGlyph, {
    emoji: "✋"
  }) : '✋'), React.createElement("i", {
    "aria-hidden": "true",
    "data-kz-fx": true
  })), emSet && !enemyIsMoo && React.createElement("i", {
    "aria-hidden": "true",
    "data-em-fx-el": true,
    style: emFxStyle
  }, renewEnemyFx && emSpec && emSpec[2] && !liteBattleView && React.createElement(BattleFxRenewEmojiBurst, {
    key: `${enemySkillNow}-${enemyAttackAnim ? 1 : 0}`,
    emoji: emSpec[2]
  })), !ecoBattleView && React.createElement("div", {
    "aria-hidden": "true",
    "data-enemy-shadow": true,
    className: "pointer-events-none absolute left-1/2 z-0 -translate-x-1/2",
    style: {
      bottom: '11%',
      width: '64%',
      height: '13%',
      borderRadius: '50%',
      background: 'radial-gradient(50% 50% at 50% 50%, rgba(0,0,0,.62) 0%, rgba(0,0,0,.28) 52%, rgba(0,0,0,0) 76%)'
    }
  }), enemy?.imgUrl ? isMooBoss(enemy?.id) ? React.createElement("div", {
    ref: mooSlotRef,
    "data-moo-slot": true,
    style: {
      width: 'clamp(92px,16dvh,142px)',
      height: 'clamp(86px,15dvh,132px)'
    }
  }) : React.createElement("span", {
    "data-enemy-art-box": true,
    className: extremeRun ? extremeDifficulty === NIGHTMARE_SETTING.id ? 'mh-nightmare-enemy-aura-shell' : 'mh-extreme-enemy-aura-shell' : '',
    style: {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      ...(tacticsNewLayout ? TACTICS_ENEMY_ART_FIT : {
        width: 'clamp(92px,16dvh,142px)',
        height: 'clamp(86px,15dvh,132px)'
      })
    }
  }, enemyMotion && React.createElement("i", {
    "aria-hidden": "true",
    "data-enemy-glow": true
  }), React.createElement("img", {
    src: enemy.imgUrl,
    alt: enemy?.name,
    className: `relative z-[1] w-full h-full object-contain drop-shadow-[0_10px_20px_rgba(0,0,0,0.5)]${extremeRun ? extremeDifficulty === NIGHTMARE_SETTING.id ? ' mh-nightmare-enemy-image' : ' mh-extreme-enemy-image' : ''}`
  }), enemyFlashNode) : React.createElement("span", {
    className: extremeRun ? extremeDifficulty === NIGHTMARE_SETTING.id ? 'mh-nightmare-enemy-aura-shell' : 'mh-extreme-enemy-aura-shell' : ''
  }, React.createElement("div", {
    style: {
      fontSize: 'clamp(58px,10.5dvh,96px)',
      lineHeight: 1
    },
    className: `relative z-[1] drop-shadow-[0_10px_20px_rgba(0,0,0,0.5)]${extremeRun ? extremeDifficulty === NIGHTMARE_SETTING.id ? ' mh-nightmare-enemy-image' : ' mh-extreme-enemy-image' : ''}`
  }, enemy?.emoji)), !ecoBattleView && attackAnim && React.createElement(AttackTargetFx, {
    anim: attackAnim,
    attackerId: slots[attackAnim.slotIndex]?.id
  }), typeof BattleFxRenewPreloader === 'function' && React.createElement(BattleFxRenewPreloader, {
    ids: Array.isArray(slots) ? slots.map(s => s && s.id) : []
  }), attackAnim && React.createElement(BattleFxRenewLayer, {
    anim: attackAnim,
    attackerId: slots[attackAnim.slotIndex]?.id,
    skillName: slotSkill && slotSkill.slotIndex === attackAnim.slotIndex ? slotSkill.name : null,
    speed: battleSpeed,
    off: !!(ecoBattleView || liteBattleView || fxLoad === 'LIGHT' || fxLoad === 'MINIMAL')
  }), React.createElement(TacticsExCutin, {
    cutin: tacticsExCutin
  }), React.createElement(HamCounterFx, {
    fx: hamCounterFx,
    onSkip: skipHamCounterFx
  }), !ecoBattleView && !liteBattleView && slotSkill && slotSkill.type === 'unique' && attackAnim && React.createElement(SpecialMoveFx, {
    slotSkill: slotSkill,
    attackAnim: attackAnim,
    mon: slots[slotSkill.slotIndex],
    ownerId: slotSkill.ownerId
  }), !ecoBattleView && isMooBoss(enemy?.id) && React.createElement("div", {
    className: "absolute inset-0 pointer-events-none flex items-center justify-center overflow-visible",
    style: {
      zIndex: 1
    }
  }, React.createElement("div", {
    className: "absolute inset-0 flex items-center justify-center overflow-visible",
    style: {
      animation: 'auraPulse 2400ms ease-in-out infinite'
    }
  }, React.createElement("div", {
    className: "absolute -inset-8 rounded-full",
    style: {
      background: 'radial-gradient(circle, rgba(168,85,247,0.45) 0%, rgba(139,0,139,0.32) 45%, rgba(0,0,0,0) 72%)'
    }
  }), React.createElement("div", {
    className: "absolute -inset-3 rounded-full border-2 border-purple-500/60"
  }))), !ecoBattleView && enemyAttackFx?.kind === 'move' && React.createElement("div", {
    className: "absolute inset-0 pointer-events-none z-[10000] flex items-center justify-center overflow-visible"
  }, React.createElement("div", {
    className: "absolute -inset-2 rounded-full border-4 border-cyan-300/80",
    style: {
      animation: 'shockRing 600ms ease-out forwards'
    }
  }), React.createElement("div", {
    className: "absolute -inset-5 rounded-full border-2 border-sky-400/50",
    style: {
      animation: 'shockRing 600ms ease-out 100ms forwards'
    }
  }), React.createElement("div", {
    className: "absolute text-5xl drop-shadow-[0_0_14px_rgba(34,211,238,1)]",
    style: {
      animation: 'moveDash 700ms ease-in-out forwards'
    }
  }, renewEnemyFx ? React.createElement(BattleFxRenewGlyph, {
    emoji: "💨",
    scale: 1.6
  }) : '💨'), !renewEnemyFx && React.createElement("div", {
    className: "absolute -top-3 text-4xl font-black text-cyan-200 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]",
    style: {
      animation: 'exclaimPop 600ms cubic-bezier(.2,1.4,.4,1) forwards'
    }
  }, "🏃")), !ecoBattleView && enemyAttackFx?.kind === 'normal' && React.createElement("div", {
    className: "absolute inset-0 pointer-events-none z-[10000] flex items-center justify-center",
    style: {
      animation: 'enemyExclaim 500ms ease-out forwards'
    }
  }, React.createElement("div", {
    className: "absolute -top-3 -right-2 text-5xl font-black text-yellow-300 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]",
    style: {
      animation: 'exclaimPop 500ms cubic-bezier(.2,1.4,.4,1) forwards'
    }
  }, renewEnemyFx ? React.createElement(BattleFxRenewMark, null) : '❗'), React.createElement("div", {
    className: "absolute inset-0 rounded-full border-4 border-yellow-300/80",
    style: {
      animation: 'shockRing 500ms ease-out forwards'
    }
  })), !ecoBattleView && enemyAttackFx?.kind === 'special' && React.createElement("div", {
    className: "absolute inset-0 pointer-events-none z-[10000] flex items-center justify-center overflow-visible"
  }, React.createElement("div", {
    className: "absolute -inset-10 rounded-full",
    style: {
      background: 'radial-gradient(circle, rgba(251,191,36,0.55) 0%, rgba(239,68,68,0.45) 40%, rgba(168,85,247,0.25) 60%, rgba(0,0,0,0) 75%)',
      animation: 'auraPulse 600ms ease-out infinite'
    }
  }), React.createElement("div", {
    className: "absolute -inset-3 rounded-full border-4 border-amber-300",
    style: {
      animation: 'auraRing 600ms ease-out infinite'
    }
  }), React.createElement("div", {
    className: "absolute -inset-8 rounded-full border-2 border-red-500/70",
    style: {
      animation: 'auraRing 700ms ease-out 120ms infinite'
    }
  }), React.createElement("div", {
    className: "absolute -inset-12 rounded-full border-2 border-purple-500/50",
    style: {
      animation: 'auraRing 800ms ease-out 240ms infinite'
    }
  }), [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(deg => React.createElement("div", {
    key: deg,
    className: "absolute text-3xl",
    style: {
      transform: `rotate(${deg}deg) translateY(clamp(-100px, -13dvh, -64px))`,
      animation: 'sparkFlicker 300ms ease-in-out infinite',
      animationDelay: `${deg}ms`
    }
  }, renewEnemyFx ? React.createElement(BattleFxRenewSpark, {
    color: "#fbbf24",
    tilt: deg % 60 ? -18 : 18
  }) : '⚡')), React.createElement("div", {
    className: "absolute text-7xl drop-shadow-[0_0_24px_rgba(251,191,36,1)]",
    style: {
      animation: 'specialThrob 500ms ease-in-out infinite'
    }
  }, renewEnemyFx ? React.createElement(BattleFxRenewGlyph, {
    emoji: "🔥",
    scale: 1.5
  }) : '🔥'), React.createElement("div", {
    className: "absolute inset-0 rounded-full",
    style: {
      animation: 'specialFlash 600ms ease-out infinite',
      background: 'radial-gradient(circle, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0) 60%)'
    }
  })), !ecoBattleView && enemy && enemyIntent && !isBusy && !enemyAttackFx && enemyIntent.type === 'ATTACK' && !Array.isArray(tacticsUnits) && React.createElement("div", {
    className: "absolute inset-0 pointer-events-none z-[9000] flex items-center justify-center"
  }, React.createElement("div", {
    className: "absolute -top-2 -right-1 text-4xl font-black text-yellow-300 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]",
    style: {
      animation: 'idleExclaim 1100ms ease-in-out infinite'
    }
  }, renewEnemyFx ? React.createElement(BattleFxRenewMark, null) : '❗')), enemyNoticeShown && !tacticsNewLayout && !isMooBoss(enemy?.id) && React.createElement("div", {
    className: "absolute inset-0 pointer-events-none z-[9000]"
  }, React.createElement("div", {
    className: "absolute -top-3 -right-2"
  }, enemyNoticeCard())), !ecoBattleView && enemy && enemyAttackFx?.kind === 'charge' && React.createElement("div", {
    className: "absolute inset-0 pointer-events-none z-[9000] flex items-center justify-center overflow-visible"
  }, React.createElement("div", {
    className: "absolute -inset-6 rounded-full",
    style: {
      background: 'radial-gradient(circle, rgba(251,191,36,0.45) 0%, rgba(251,191,36,0.2) 45%, rgba(0,0,0,0) 70%)',
      animation: 'auraPulse 700ms ease-out infinite'
    }
  }), [0, 1, 2, 3, 4, 5, 6, 7].map(k => React.createElement("div", {
    key: k,
    className: "absolute text-2xl",
    style: {
      '--deg': `${k * 45}deg`,
      animation: `chargeGather 900ms ease-in ${k * 70}ms infinite`
    }
  }, renewEnemyFx ? React.createElement(BattleFxRenewSpark, {
    color: "#fde68a",
    kind: "dot"
  }) : '✨')), React.createElement("div", {
    className: "absolute inset-0 rounded-full border-4 border-amber-300/80",
    style: {
      animation: 'auraRing 700ms ease-out infinite'
    }
  })), !ecoBattleView && enemy && enemyIntent && !isBusy && !enemyAttackFx && (enemyIntent.type === 'SPECIAL' || isMooBoss(enemy?.id) && enemyIntent.type === 'ATTACK') && (() => {
    const isSpecial = enemyIntent.type === 'SPECIAL';
    return React.createElement("div", {
      className: "absolute inset-0 pointer-events-none z-[9000] flex items-center justify-center overflow-visible"
    }, isSpecial ? React.createElement(React.Fragment, null, React.createElement("div", {
      className: "fixed inset-0 pointer-events-none",
      style: {
        position: 'fixed',
        inset: 0,
        zIndex: 85000,
        background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(168,85,247,0.25) 72%, rgba(127,29,29,0.55) 100%)',
        animation: 'specialDangerPulse 700ms ease-in-out infinite'
      }
    }), React.createElement("div", {
      className: "absolute -inset-8 rounded-full border-4 border-fuchsia-400/80",
      style: {
        animation: 'specialShockwave 1400ms ease-out infinite'
      }
    }), React.createElement("div", {
      className: "absolute -inset-8 rounded-full border-4 border-purple-300/70",
      style: {
        animation: 'specialShockwave 1400ms ease-out 466ms infinite'
      }
    }), React.createElement("div", {
      className: "absolute -inset-8 rounded-full border-4 border-amber-300/60",
      style: {
        animation: 'specialShockwave 1400ms ease-out 933ms infinite'
      }
    }), React.createElement("div", {
      "data-enemy-warn-pulse": true,
      className: "absolute inset-0 flex items-center justify-center overflow-visible",
      style: {
        animation: 'specialWarnFlash 600ms ease-in-out infinite'
      }
    }, React.createElement("div", {
      className: "absolute -inset-10 rounded-full",
      style: {
        background: 'radial-gradient(circle, rgba(217,70,239,0.6) 0%, rgba(168,85,247,0.45) 38%, rgba(251,191,36,0.3) 62%, rgba(0,0,0,0) 82%)'
      }
    }), React.createElement("div", {
      className: "absolute -inset-3 rounded-full border-[3px] border-fuchsia-300",
      style: {
        boxShadow: '0 0 30px rgba(217,70,239,0.9), inset 0 0 30px rgba(217,70,239,0.7)'
      }
    }), [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(deg => React.createElement("div", {
      key: deg,
      className: "absolute text-2xl drop-shadow-[0_0_12px_rgba(217,70,239,1)]",
      style: {
        transform: `rotate(${deg}deg) translateY(clamp(-100px, -13dvh, -64px))`,
        opacity: deg % 60 ? 0.5 : 0.95
      }
    }, renewEnemyFx ? React.createElement(BattleFxRenewSpark, {
      color: "#f0abfc",
      tilt: deg % 60 ? -18 : 18
    }) : '⚡')))) : React.createElement(React.Fragment, null, React.createElement("div", {
      "data-enemy-warn-pulse": true,
      className: "absolute inset-0 flex items-center justify-center overflow-visible",
      style: {
        animation: 'idleAuraPulse 1100ms ease-in-out infinite'
      }
    }, React.createElement("div", {
      className: "absolute -inset-10 rounded-full",
      style: {
        background: 'radial-gradient(circle, rgba(239,68,68,0.45) 0%, rgba(220,38,38,0.32) 42%, rgba(0,0,0,0) 75%)'
      }
    }), React.createElement("div", {
      className: "absolute -inset-4 rounded-full border-2 border-red-500/90"
    }), React.createElement("div", {
      className: "absolute -inset-7 rounded-full border-2 border-orange-500/60"
    }), [0, 45, 90, 135, 180, 225, 270, 315].map(deg => React.createElement("div", {
      key: deg,
      className: "absolute text-2xl drop-shadow-[0_0_8px_rgba(239,68,68,1)]",
      style: {
        transform: `rotate(${deg}deg) translateY(clamp(-96px, -12dvh, -60px))`,
        opacity: deg % 90 ? 0.45 : 0.9
      }
    }, renewEnemyFx ? React.createElement(BattleFxRenewSpark, {
      color: "#fca5a5",
      tilt: deg % 90 ? -18 : 18
    }) : '⚡'))), React.createElement("div", {
      className: "absolute -top-3 text-3xl drop-shadow-[0_0_12px_rgba(239,68,68,1)]",
      style: {
        animation: 'idleExclaim 900ms ease-in-out infinite'
      }
    }, renewEnemyFx ? React.createElement(BattleFxRenewMark, null) : '❗')));
  })()), getTurnBuff('stunEnemy', false) && React.createElement("div", {
    className: "absolute inset-0 flex items-center justify-center text-3xl bg-indigo-500/20 rounded-full border-4 border-indigo-500 animate-pulse"
  }, "💫")), (() => {
    const enemyPopups = popups.filter(p => p.side === 'enemy' && !p.fx);
    const enemyFxPopups = popups.filter(p => p.side === 'enemy' && p.fx).slice(-3);
    const isSumPopup = p => /^合計/.test(String(p.text || ''));
    const hitPopups = enemyPopups.filter(p => !isSumPopup(p));
    const popupCols = !liteBattleView && hitPopups.length >= 4 ? 2 : 1;
    const popupRows = Math.ceil(hitPopups.length / popupCols) + (enemyPopups.length - hitPopups.length);
    const popupBaseRem = c => /text-6xl/.test(c) ? 3.75 : /text-5xl/.test(c) ? 3 : /text-4xl/.test(c) ? 2.25 : /text-3xl/.test(c) ? 1.875 : /text-2xl/.test(c) ? 1.5 : /text-xl/.test(c) ? 1.25 : /text-lg/.test(c) ? 1.125 : 1;
    const popupPad = enemyNoticeShown ? 30 : 4;
    const popupTop = enemyFxPopups.length > 0 ? 16 : popupRows >= 2 && !enemyNoticeShown ? 22 : 4;
    const popupFit = p => {
      if (liteBattleView) return {
        gridColumn: '1 / -1',
        justifySelf: 'center'
      };
      if (popupRows < 2) return {
        gridColumn: '1 / -1',
        justifySelf: 'center',
        lineHeight: 1.05,
        ...BATTLE_NUM_EDGE,
        fontSize: `min(${popupBaseRem(p.color)}rem, max(18px, calc((100cqh - ${enemyFxPopups.length * 26 + popupTop + popupPad + 2}px) / 1.36)))`
      };
      const hi = hitPopups.indexOf(p);
      const firstRow = hi >= 0 && Math.floor(hi / popupCols) === 0;
      const fit = `calc((100cqh - ${enemyFxPopups.length * 26 + popupTop + popupPad + 2}px) / ${(popupRows * 1.36).toFixed(2)})`;
      return {
        ...BATTLE_NUM_EDGE,
        fontSize: `min(${popupBaseRem(p.color)}rem, ${fit})`,
        lineHeight: 1.05,
        marginTop: firstRow ? 0 : '.28em',
        ...(hi < 0 ? {
          gridColumn: '1 / -1',
          justifySelf: 'center'
        } : {
          justifySelf: popupCols === 2 ? hi % 2 === 0 ? 'end' : 'start' : 'center'
        }),
        paddingLeft: popupCols === 2 ? '.12em' : undefined,
        paddingRight: popupCols === 2 ? '.12em' : undefined
      };
    };
    const popupGridStyle = {
      display: 'grid',
      gridTemplateColumns: `repeat(${popupCols}, max-content)`,
      justifyContent: 'center',
      alignContent: 'start',
      columnGap: '.35em',
      rowGap: 0,
      paddingTop: `${popupTop}px`
    };
    return React.createElement(React.Fragment, null, React.createElement(BattleHitFeel, {
      popups: enemyPopups,
      enemyHp: enemy?.hp,
      speed: battleSpeed,
      stopOn: battleFx.hitStop !== 'OFF',
      shakeOn: !shakeOff,
      defeatOn: battleFx.defeatFx !== 'OFF',
      richOn: fxLoad === 'RICH' || fxLoad === 'STANDARD',
      off: !!(liteBattleView || ecoBattleView)
    }), React.createElement("div", {
      "data-enemy-popups": true,
      className: "absolute inset-0 z-[6460] pointer-events-none flex flex-col items-center justify-start gap-0.5 [@media(max-height:640px)_and_(orientation:portrait)]:flex-row [@media(max-height:640px)_and_(orientation:portrait)]:items-start [@media(max-height:640px)_and_(orientation:portrait)]:justify-center [@media(max-height:640px)_and_(orientation:portrait)]:gap-1.5 [container-type:size]",
      style: {
        paddingTop: `${popupPad}px`
      }
    }, enemyFxPopups.length > 0 && React.createElement("div", {
      "data-enemy-fx-chips": true,
      className: "flex flex-col items-center gap-0.5 px-2"
    }, enemyFxPopups.map(p => React.createElement("div", {
      key: p.id,
      "data-enemy-fx-chip": true,
      "data-feel-kind": battleFeelKindOf(p.text),
      className: `max-w-full truncate rounded-full border border-white/25 bg-slate-950/85 px-2.5 py-0.5 text-[12px] font-black leading-tight shadow-[0_2px_8px_rgba(0,0,0,.7)] ${enemyFxChipTone(p.color)}`
    }, p.text))), React.createElement("div", {
      "data-enemy-popup-grid": popupCols,
      className: "[@media(max-height:640px)_and_(orientation:portrait)]:!pt-0",
      style: popupGridStyle
    }, enemyPopups.map((p, idx) => React.createElement("div", {
      key: p.id,
      "data-lite-damage": liteBattleView ? 'true' : undefined,
      "data-enemy-popup": idx,
      style: popupFit(p),
      className: `text-center ${p.color} font-black whitespace-nowrap ${popupCols === 2 ? '' : 'px-4'} ${liteBattleView ? 'rounded-lg border border-white/20 bg-slate-950/95 py-1 text-base' : ''}`
    }, p.text)))));
  })()), tacticsNewLayout && Array.isArray(tacticsUnits) && enemy && (() => {
    const moveTo = enemyNextIntent && enemyNextIntent.type === 'MOVE' && Number.isFinite(enemyNextIntent.targetDist) ? enemyNextIntent.targetDist : null;
    const here = Number.isFinite(enemyDist) ? enemyDist : 0;
    return React.createElement("div", {
      "data-tactics-range-lane": here,
      "data-tactics-range-move": moveTo != null && moveTo !== here ? String(moveTo) : undefined,
      className: `relative z-[39] mx-auto hidden h-[22px] w-full max-w-[360px] shrink-0 px-3 [@media(min-height:641px)]:block ${focusedCard ? 'invisible' : 'visible'}`
    }, React.createElement("div", {
      "aria-hidden": "true",
      className: "pointer-events-none absolute top-1/2 h-[2px] -translate-y-1/2 rounded-full opacity-70",
      style: {
        left: 'calc(12px + 12.5%)',
        right: 'calc(12px + 12.5%)',
        background: 'linear-gradient(to right,#ef4444,#eab308,#10b981,#3b82f6)'
      }
    }), React.createElement("div", {
      className: "relative grid h-full grid-cols-4"
    }, [0, 1, 2, 3].map(i => {
      const unit = tacticsUnits[i];
      const there = !!unit && !unit.downed;
      const isHere = here === i;
      const isMove = moveTo === i && !isHere;
      return React.createElement("div", {
        key: i,
        "data-tactics-range-cell": i,
        "data-tactics-range-enemy": isHere ? 'true' : undefined,
        "data-tactics-range-ally": there ? 'true' : undefined,
        className: "relative flex items-center justify-center"
      }, isHere ? React.createElement("span", {
        className: "flex h-[20px] items-center gap-0.5 rounded-full border border-red-400 bg-black/85 pl-0.5 pr-1.5"
      }, enemy.imgUrl ? React.createElement("img", {
        src: enemy.imgUrl,
        alt: "",
        className: "h-4 w-4 object-contain"
      }) : React.createElement(Skull, {
        size: 11,
        className: "text-red-300"
      }), React.createElement("span", {
        className: `rounded px-1 text-[10px] font-black leading-[14px] text-white ${RANGE_STYLES[i].labelBg}`
      }, RANGE_LABELS[i])) : React.createElement("span", {
        className: `rounded px-1.5 text-[10px] font-black leading-[16px] ${isMove ? 'border border-dashed border-cyan-300 bg-black/70 text-cyan-200' : there ? `${RANGE_STYLES[i].labelBg} text-white` : 'bg-slate-900 text-slate-500'}`
      }, isMove ? `→${RANGE_LABELS[i]}` : RANGE_LABELS[i]));
    })));
  })(), !tacticsNewLayout && Array.isArray(tacticsUnits) && enemy && (() => {
    const moveTo = enemyNextIntent && enemyNextIntent.type === 'MOVE' && Number.isFinite(enemyNextIntent.targetDist) ? enemyNextIntent.targetDist : null;
    const here = Number.isFinite(enemyDist) ? enemyDist : 0;
    return React.createElement("div", {
      "data-tactics-range-bar": here,
      "data-tactics-range-move": moveTo != null ? String(moveTo) : undefined,
      className: `shrink-0 w-full px-2 pt-1 pb-0.5 bg-slate-950 ${focusedCard ? 'invisible' : 'visible'}`
    }, React.createElement("div", {
      className: "relative grid grid-cols-4 gap-1"
    }, React.createElement("div", {
      "aria-hidden": "true",
      className: "pointer-events-none absolute top-[28px] h-[3px] rounded-full",
      style: {
        left: '12.5%',
        right: '12.5%',
        background: 'linear-gradient(to right,#ef4444,#eab308,#10b981,#3b82f6)',
        boxShadow: '0 0 8px rgba(120,160,255,.45)'
      }
    }), React.createElement("div", {
      "aria-hidden": "true",
      className: "pointer-events-none absolute text-[11px] font-black leading-none text-red-400",
      style: {
        top: '24px',
        left: 'calc(12.5% - 13px)'
      }
    }, "◀"), React.createElement("div", {
      "aria-hidden": "true",
      className: "pointer-events-none absolute text-[11px] font-black leading-none text-blue-400",
      style: {
        top: '24px',
        right: 'calc(12.5% - 13px)'
      }
    }, "▶"), [0, 1, 2, 3].map(i => {
      const unit = tacticsUnits[i];
      const there = !!unit && !unit.downed;
      const isHere = here === i;
      const isMove = moveTo === i && !isHere;
      return React.createElement("div", {
        key: i,
        "data-tactics-range-cell": i,
        "data-tactics-range-enemy": isHere ? 'true' : undefined,
        "data-tactics-range-ally": there ? 'true' : undefined,
        className: "relative flex flex-col items-center"
      }, React.createElement("div", {
        className: "relative h-[22px] flex items-end justify-center"
      }, (isHere || isMove) && React.createElement("div", {
        className: `flex items-center justify-center rounded-full border ${isHere ? 'h-[20px] w-[20px] border-red-400 bg-black/75 shadow-[0_0_8px_rgba(239,68,68,.65)]' : 'h-[18px] w-[18px] border-dashed border-cyan-400/70 bg-black/40 opacity-70'}`
      }, enemy.imgUrl ? React.createElement("img", {
        src: enemy.imgUrl,
        alt: "",
        className: "h-[14px] w-[14px] object-contain"
      }) : React.createElement(Skull, {
        size: 11,
        className: "text-red-300"
      })), isMove && React.createElement("span", {
        "aria-hidden": "true",
        className: `absolute bottom-[3px] animate-pulse text-[12px] font-black leading-none text-cyan-300 drop-shadow-[0_0_4px_rgba(34,211,238,.9)] ${moveTo > here ? 'right-full mr-[1px]' : 'left-full ml-[1px]'}`
      }, moveTo > here ? '→' : '←')), React.createElement("div", {
        className: `mt-[3px] h-[8px] w-[8px] rotate-45 rounded-[1px] border ${there ? `${RANGE_STYLES[i].border} ${RANGE_STYLES[i].labelBg}` : 'border-white/25 bg-slate-900'}`
      }), React.createElement("span", {
        className: `mt-[2px] rounded px-1.5 text-[13px] font-black leading-[16px] ${there ? `${RANGE_STYLES[i].labelBg} text-white shadow-[0_0_10px_rgba(0,0,0,.6)]` : 'text-slate-500'}`
      }, RANGE_LABELS[i]));
    })));
  })(), (() => {
    const chips = battleBuffChips();
    if (!chips.length) return null;
    return React.createElement("div", {
      "data-battle-buffs": chips.length,
      "data-battle-buffs-mode": buffDetail ? 'detail' : 'icon',
      className: `shrink-0 w-full max-w-[360px] mx-auto px-2 bg-slate-950 relative z-[40] flex flex-col justify-center ${tacticsNewLayout ? 'py-0.5' : 'pt-1 pb-0.5'} ${focusedCard && !tacticsNewLayout ? 'invisible' : 'visible'}`
    }, React.createElement("div", {
      className: `flex items-start gap-1 ${focusedCard && tacticsNewLayout ? 'invisible' : 'visible'}`
    }, buffDetail ? React.createElement("div", {
      "data-battle-buff-list": true,
      className: "flex-1 min-w-0 flex flex-wrap justify-center gap-1 overflow-y-auto mh-scroll",
      style: {
        maxHeight: '75px'
      }
    }, chips.map(c => React.createElement("div", {
      key: c.key,
      className: `text-[11px] font-black bg-black/60 px-2 py-0.5 rounded border flex items-center gap-1 shadow-lg ${c.tone}${c.pulse ? ' animate-pulse' : ''}${c.glow ? ` ${c.glow}` : ''}`
    }, c.mark, " ", c.label, c.value ? ` ${c.value}` : ''))) : React.createElement("div", {
      "data-battle-buff-icons": true,
      className: "flex-1 min-w-0 flex items-center gap-1 overflow-x-auto scrollbar-hide",
      style: chips.length > 4 ? {
        paddingRight: '14px'
      } : undefined
    }, chips.map(c => React.createElement("div", {
      key: c.key,
      "aria-label": `${c.label}${c.value ? ` ${c.value}` : ''}`,
      title: `${c.label}${c.value ? ` ${c.value}` : ''}`,
      className: `shrink-0 min-h-[22px] text-[11px] font-black bg-black/60 px-2 py-0.5 rounded-full border flex items-center gap-0.5 leading-none tabular-nums ${c.tone}${c.pulse ? ' animate-pulse' : ''}${c.glow ? ` ${c.glow}` : ''}`
    }, c.mark, c.short ? React.createElement("span", null, c.short) : null))), !buffDetail && chips.length > 4 && React.createElement("span", {
      "aria-hidden": "true",
      "data-battle-buff-fade": true,
      className: "pointer-events-none relative z-[1] -ml-6 w-5 shrink-0 self-stretch",
      style: {
        background: 'linear-gradient(90deg,rgba(2,6,23,0),rgb(2,6,23))'
      }
    }), React.createElement("button", {
      type: "button",
      "data-battle-buff-toggle": buffDetail ? 'close' : 'open',
      onClick: () => setBuffDetail(v => !v),
      "aria-label": buffDetail ? '強化の詳細を閉じる' : `強化の詳細を見る（${chips.length}件）`,
      className: "mh-hit-expand relative shrink-0 min-h-[28px] px-2 rounded-full border border-white/25 bg-black/60 text-[11px] font-black leading-none text-slate-200 active:scale-90 flex items-center"
    }, buffDetail ? '閉じる' : `詳細 ${chips.length}`)), (() => {
      const pendingCardObj = pendingCard != null ? hand[pendingCard] : dragState && dragState.active ? dragState.card : null;
      const pendingIdx = pendingCard != null ? pendingCard : dragState && dragState.active ? dragState.cardIndex : null;
      const boosts = previewBoostsOnce(pendingIdx);
      let committedTotal = 0;
      let guardFlat = 0;
      let guardMult = 0;
      const guardBySlot = {};
      const totalRows = [];
      const committedCounter = makeCardHalveCounter();
      selectedCards.forEach(idx => {
        if (idx === pendingIdx) return;
        const card = hand[idx];
        const slotIdx = cardAssignments[idx];
        const halved = committedCounter.take(card, slotIdx != null ? slotIdx : null);
        const b = boosts.perCard[idx] || {
          oryo: 0,
          dmgMod: 0,
          combo: 0
        };
        if (slotIdx != null && isAttackCard(card)) {
          const baseDmg = getDmg(card, slotIdx, slots[slotIdx], b.oryo, b.dmgMod, halved, b.dist);
          const rowDmg = getAttackPredictedDmg(card, slots[slotIdx], baseDmg, b.combo, slotIdx, halved);
          committedTotal += rowDmg;
          totalRows.push({
            idx,
            slotIdx,
            name: card.name,
            dmg: rowDmg
          });
        }
        const gw = guardCardWeight(card);
        if (gw > 0) {
          const e = cardEffectMultiplier(card, halved);
          const gf = GUARD_EVOLUTION[guardLevel].flat * gw * e,
            gm = GUARD_EVOLUTION[guardLevel].mult * gw * e;
          guardFlat += gf;
          guardMult += gm;
          if (slotIdx != null) {
            const cur = guardBySlot[slotIdx] || {
              flat: 0,
              mult: 0,
              cards: 0
            };
            guardBySlot[slotIdx] = {
              flat: cur.flat + gf,
              mult: cur.mult + gm,
              cards: (cur.cards || 0) + 1
            };
          }
        }
      });
      const sumGuardBySlot = (extra = null) => {
        const merged = {};
        Object.entries(guardBySlot).forEach(([slot, g]) => {
          merged[slot] = {
            ...g
          };
        });
        if (extra && extra.slot != null) {
          const cur = merged[extra.slot] || {
            flat: 0,
            mult: 0,
            cards: 0
          };
          merged[extra.slot] = {
            flat: cur.flat + extra.flat,
            mult: cur.mult + extra.mult,
            cards: (cur.cards || 0) + 1
          };
        }
        return (tacticsUnits || []).reduce((sum, unit, slotIdx) => unit && !unit.downed ? sum + tacticsSlotGuardValue(merged, slotIdx) : sum, 0);
      };
      const committedGuard = Array.isArray(tacticsUnits) ? sumGuardBySlot() : guardValueOf(guardFlat, guardMult);
      const pendingGuardWeight = guardCardWeight(pendingCardObj);
      const pendingGuardHalved = pendingGuardWeight > 0 && committedCounter.peek(pendingCardObj, pendingIdx != null && cardAssignments[pendingIdx] != null ? cardAssignments[pendingIdx] : null);
      const pendingGuardEffect = cardEffectMultiplier(pendingCardObj, pendingGuardHalved);
      const pendingGuardSlot = pendingIdx != null && cardAssignments[pendingIdx] != null ? cardAssignments[pendingIdx] : null;
      const projectedGuard = pendingGuardWeight > 0 ? Array.isArray(tacticsUnits) ? sumGuardBySlot({
        slot: pendingGuardSlot,
        flat: GUARD_EVOLUTION[guardLevel].flat * pendingGuardWeight * pendingGuardEffect,
        mult: GUARD_EVOLUTION[guardLevel].mult * pendingGuardWeight * pendingGuardEffect
      }) : guardValueOf(guardFlat + GUARD_EVOLUTION[guardLevel].flat * pendingGuardWeight * pendingGuardEffect, guardMult + GUARD_EVOLUTION[guardLevel].mult * pendingGuardWeight * pendingGuardEffect) : committedGuard;
      const pendingIsAtk = isAttackCard(pendingCardObj);
      let pendingAdd = 0;
      let pendingValidSlot = null;
      if (pendingIsAtk) {
        for (let i = 0; i < slots.length; i++) {
          const s = slots[i];
          if (!s) continue;
          const tacticsAnswer = tacticsCanAssign ? tacticsCanAssignOnce(pendingCardObj, pendingIdx, i) : null;
          if (tacticsAnswer === null || tacticsAnswer === undefined) {
            const assignedCount = Object.values(cardAssignments).filter(v => v === i).length;
            const maxUses = slotMaxUses(s, i);
            if (assignedCount >= maxUses) continue;
          } else if (!tacticsAnswer) continue;
          if (pendingCardObj.type === 'unique' && pendingCardObj.ownerSlotIdx !== i) continue;
          pendingValidSlot = i;
          const pendingHalved = committedCounter.peek(pendingCardObj, i);
          const baseDmg = getDmg(pendingCardObj, i, s, boosts.forPending.oryo, boosts.forPending.dmgMod, pendingHalved, boosts.forPending.dist);
          pendingAdd = getAttackPredictedDmg(pendingCardObj, s, baseDmg, boosts.forPending.combo, i, pendingHalved);
          break;
        }
      }
      const projectedTotal = committedTotal + pendingAdd;
      const showProjected = pendingIsAtk && pendingValidSlot != null && pendingAdd > 0;
      const showGuardProjected = pendingGuardWeight > 0 && projectedGuard > committedGuard;
      const showDmg = committedTotal > 0 || showProjected;
      const showGuard = committedGuard > 0 || showGuardProjected;
      if (!showDmg && !showGuard) return null;
      return (React.createElement("div", {
          "data-battle-total-preview": true,
          "data-tactics-preview-band": tacticsNewLayout ? 'buff-overlay' : undefined,
          className: `${tacticsNewLayout ? 'absolute left-1/2 top-0 [@media(min-height:641px)]:top-[-22px] z-[65] w-max max-w-[78%] -translate-x-1/2 -translate-y-full pb-1' : 'mt-1 w-full'} flex ${tacticsNewLayout ? 'flex-col' : 'flex-wrap'} items-center justify-center gap-x-2 gap-y-0.5 pointer-events-none`
        }, showDmg && tacticsNewLayout && totalDetailOpen && totalRows.length > 0 && React.createElement("div", {
          "data-battle-total-detail": true,
          className: "pointer-events-auto mb-1 min-w-[180px] rounded-xl border border-red-500/50 bg-slate-950/95 px-2 py-1 text-left shadow-lg"
        }, totalRows.map((r, k) => {
          const mon = slots[r.slotIdx];
          return React.createElement("div", {
            key: r.idx,
            "data-battle-total-row": r.slotIdx,
            className: "flex h-[22px] items-center gap-1 text-[11px] font-black leading-none"
          }, React.createElement("span", {
            className: "w-4 shrink-0 text-center text-[10px] text-slate-400"
          }, k + 1), mon && mon.imgUrl ? React.createElement("img", {
            src: mon.imgUrl,
            alt: "",
            className: "h-5 w-5 shrink-0 object-contain"
          }) : React.createElement("span", {
            className: "w-5 shrink-0"
          }), React.createElement("span", {
            className: "min-w-0 flex-1 truncate text-slate-100"
          }, r.name), React.createElement("b", {
            className: "shrink-0 font-mono tabular-nums text-red-300"
          }, r.dmg));
        })), showDmg && React.createElement("div", {
          role: tacticsNewLayout && totalRows.length > 0 ? 'button' : undefined,
          tabIndex: tacticsNewLayout && totalRows.length > 0 ? 0 : undefined,
          "data-battle-total-toggle": tacticsNewLayout && totalRows.length > 0 ? totalDetailOpen ? 'close' : 'open' : undefined,
          "aria-label": tacticsNewLayout && totalRows.length > 0 ? totalDetailOpen ? '合計ダメージの内訳を閉じる' : '合計ダメージの内訳を見る' : undefined,
          onClick: tacticsNewLayout && totalRows.length > 0 ? () => setTotalDetailOpen(v => !v) : undefined,
          className: `flex items-center gap-1.5 px-2 py-0.5 rounded-full border shadow-lg ${tacticsNewLayout && totalRows.length > 0 ? 'pointer-events-auto cursor-pointer min-h-[28px] active:translate-y-px' : ''} ${showProjected ? 'bg-yellow-950/90 border-yellow-500/70' : 'bg-red-950/90 border-red-500/50'} backdrop-blur-sm`
        }, React.createElement(Sword, {
          size: 11,
          className: showProjected ? 'text-yellow-400' : 'text-red-400'
        }), React.createElement("span", {
          className: "text-[10px] font-black uppercase tracking-widest text-slate-300"
        }, "合計DMG"), showProjected ? React.createElement("span", {
          className: "text-[11px] font-black font-mono flex items-center gap-1"
        }, React.createElement("span", {
          className: "text-slate-400"
        }, committedTotal), React.createElement("span", {
          className: "text-yellow-400"
        }, "+", pendingAdd), React.createElement(ChevronRight, {
          size: 10,
          className: "text-slate-500"
        }), React.createElement("span", {
          className: "text-yellow-300 drop-shadow-[0_0_6px_rgba(250,204,21,0.6)]"
        }, projectedTotal)) : React.createElement("span", {
          className: "text-[11px] font-black font-mono text-red-300 drop-shadow-[0_0_6px_rgba(248,113,113,0.5)]"
        }, committedTotal), tacticsNewLayout && totalRows.length > 0 && React.createElement("span", {
          "aria-hidden": "true",
          className: "text-[10px] leading-none text-slate-300"
        }, totalDetailOpen ? '▲' : '▼')), showGuard && React.createElement("div", {
          className: `flex items-center gap-1.5 px-2 py-0.5 rounded-full border shadow-lg ${showGuardProjected ? 'bg-yellow-950/90 border-yellow-500/70' : 'bg-emerald-950/90 border-emerald-500/50'} backdrop-blur-sm`
        }, React.createElement(Shield, {
          size: 11,
          className: showGuardProjected ? 'text-yellow-400' : 'text-emerald-400'
        }), React.createElement("span", {
          className: "text-[10px] font-black uppercase tracking-widest text-slate-300"
        }, "合計軽減"), showGuardProjected ? React.createElement("span", {
          className: "text-[11px] font-black font-mono flex items-center gap-1"
        }, React.createElement("span", {
          className: "text-slate-400"
        }, committedGuard), React.createElement("span", {
          className: "text-yellow-400"
        }, "+", projectedGuard - committedGuard), React.createElement(ChevronRight, {
          size: 10,
          className: "text-slate-500"
        }), React.createElement("span", {
          className: "text-yellow-300 drop-shadow-[0_0_6px_rgba(250,204,21,0.6)]"
        }, projectedGuard)) : React.createElement("span", {
          className: "text-[11px] font-black font-mono text-emerald-300 drop-shadow-[0_0_6px_rgba(52,211,153,0.5)]"
        }, committedGuard)))
      );
    })());
  })(), tacticsExIntroVisible && tacticsNewLayout && React.createElement("div", {
    "data-tactics-ex-intro": "one-line",
    className: "relative z-[70] h-0 shrink-0"
  }, React.createElement("div", {
    className: "absolute left-1 right-[78px] bottom-1 [@media(min-height:641px)]:left-[76px] [@media(min-height:641px)]:right-1 [@media(min-height:641px)]:bottom-[38px] flex items-center gap-1 rounded-xl border border-fuchsia-400/40 bg-slate-950/95 py-0.5 pl-1 pr-0.5 shadow-[0_4px_12px_rgba(0,0,0,.6)]"
  }, React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement(AssistantBubble, {
    scene: "tacticsExIntro",
    compact: true,
    oneLine: true,
    faceSize: 32,
    collapseKey: null
  })), React.createElement("button", {
    type: "button",
    onClick: dismissTacticsExIntro,
    "aria-label": "この案内を閉じる",
    className: "min-h-[44px] min-w-[44px] shrink-0 rounded-lg text-[16px] text-slate-400 font-black"
  }, "×"))), React.createElement("div", {
    "data-tactics-board-band": true,
    className: "shrink-0 py-1.5 px-2 border-y border-white/10 flex flex-col items-center justify-center gap-1 z-10 relative",
    style: {
      backgroundImage: 'linear-gradient(180deg, rgba(14,19,38,.97) 0%, rgba(8,11,22,.98) 100%)',
      ...(tacticsNewLayout && popups.some(p => ['hero', 'life', 'guts'].includes(p.side) && !Number.isInteger(p.slot)) ? {
        zIndex: 60
      } : attackAnim && !ecoBattleView ? {
        zIndex: 6450
      } : {})
    }
  }, tacticsNewLayout ? React.createElement("div", {
    "data-tactics-board-popups": true,
    className: "absolute inset-x-0 bottom-full mb-[38px] flex flex-col items-center justify-end gap-0.5 pointer-events-none",
    style: {
      zIndex: 200
    }
  }, popups.filter(p => ['hero', 'life', 'guts'].includes(p.side) && !Number.isInteger(p.slot)).slice(-3).map(p => React.createElement("div", {
    key: p.id,
    "data-feel-kind": battleFeelKindOf(p.text),
    "data-lite-damage": liteBattleView ? 'true' : undefined,
    className: `${tacticsPopupTone(p.color)} max-w-[92%] truncate whitespace-nowrap rounded-full border border-white/15 bg-slate-950/90 px-3 py-0.5 text-[13px] font-black leading-tight shadow-[0_4px_14px_rgba(0,0,0,.6)]`,
    style: {
      animation: liteBattleView ? undefined : 'tacticsPopupRise 240ms ease-out'
    }
  }, p.text))) : React.createElement("div", {
    className: "absolute inset-0 flex flex-col items-center justify-center pointer-events-none gap-1",
    style: {
      zIndex: 200
    }
  }, popups.filter(p => p.side === 'hero').map(p => React.createElement("div", {
    key: p.id,
    "data-lite-damage": liteBattleView ? 'true' : undefined,
    className: `${p.color} font-black leading-tight px-2 py-0.5 rounded-lg ${liteBattleView ? 'border border-white/20 text-base' : 'drop-shadow-[0_2px_8px_rgba(0,0,0,1)]'}`,
    style: {
      backgroundColor: liteBattleView ? 'rgba(2,6,23,0.95)' : 'rgba(2,6,23,0.55)'
    }
  }, p.text))), Array.isArray(tacticsUnits) ? React.createElement("div", {
    "data-tactics-party-popups": true,
    className: "absolute inset-x-0 top-0 flex flex-col items-center gap-0.5 pointer-events-none",
    style: {
      zIndex: 210
    }
  }, !tacticsNewLayout && popups.filter(p => p.side === 'life' || p.side === 'guts').map(p => React.createElement("div", {
    key: p.id,
    className: `${p.color} text-base font-black drop-shadow-[0_2px_8px_rgba(0,0,0,1)] whitespace-nowrap px-2 py-0.5 rounded-lg animate-bounce`,
    style: {
      backgroundColor: 'rgba(2,6,23,0.8)'
    }
  }, p.text))) : React.createElement("div", {
    className: "w-full space-y-0.5 px-2 py-0.5 bg-black/40 rounded-xl border border-white/5"
  }, React.createElement("div", {
    className: "flex items-center gap-2 relative"
  }, React.createElement(Heart, {
    className: "text-pink-500 shrink-0",
    size: 12
  }), React.createElement("div", {
    className: "flex-1"
  }, React.createElement("div", {
    className: "flex items-end justify-between text-[10px] font-bold text-pink-400 uppercase tracking-wider"
  }, React.createElement("span", null, "Ally Life"), React.createElement("span", {
    "data-ally-life": `${hp}/${effectiveMaxHp}`,
    className: "font-mono text-[11px] leading-none text-pink-200"
  }, hp.toLocaleString(), " / ", effectiveMaxHp.toLocaleString())), React.createElement("div", {
    className: "h-2 bg-slate-900 rounded-full overflow-hidden border border-white/5 shadow-inner"
  }, React.createElement("div", {
    className: "h-full bg-gradient-to-r from-pink-700 to-rose-400 transition-all duration-1000",
    style: {
      width: `${hp / effectiveMaxHp * 100}%`,
      backgroundImage: 'linear-gradient(to right, #be185d, #fb7185)'
    }
  }))), React.createElement("div", {
    className: "absolute left-1/2 -translate-x-1/2 -top-2 flex flex-col items-center gap-0.5 pointer-events-none",
    style: {
      zIndex: 210
    }
  }, popups.filter(p => p.side === 'life').map(p => React.createElement("div", {
    key: p.id,
    className: `${p.color} text-base font-black drop-shadow-[0_2px_8px_rgba(0,0,0,1)] whitespace-nowrap px-2 py-0.5 rounded-lg animate-bounce`,
    style: {
      backgroundColor: 'rgba(2,6,23,0.8)'
    }
  }, p.text)))), React.createElement("div", {
    className: "flex items-center gap-2 relative"
  }, React.createElement(Zap, {
    className: "text-amber-500 shrink-0",
    size: 10
  }), React.createElement("div", {
    className: "flex-1"
  }, React.createElement("div", {
    className: "flex items-end justify-between text-[10px] font-bold text-amber-400 uppercase tracking-wider"
  }, React.createElement("span", null, "Ally Guts"), React.createElement("span", {
    "data-ally-guts": `${Math.floor(guts)}/${effectiveMaxGuts}`,
    className: "font-mono text-[11px] leading-none text-amber-200"
  }, Math.floor(guts).toLocaleString(), " / ", effectiveMaxGuts.toLocaleString())), React.createElement("div", {
    className: "h-2 bg-slate-900 rounded-full overflow-hidden border border-white/5 shadow-inner"
  }, React.createElement("div", {
    className: "h-full bg-gradient-to-r from-amber-600 to-yellow-300 transition-all duration-500",
    style: {
      width: `${guts / effectiveMaxGuts * 100}%`,
      backgroundImage: 'linear-gradient(to right, #d97706, #fde047)'
    }
  }))), React.createElement("div", {
    className: "absolute left-1/2 -translate-x-1/2 -top-2 flex flex-col items-center gap-0.5 pointer-events-none",
    style: {
      zIndex: 210
    }
  }, popups.filter(p => p.side === 'guts').map(p => React.createElement("div", {
    key: p.id,
    className: `${p.color} text-base font-black drop-shadow-[0_2px_8px_rgba(0,0,0,1)] whitespace-nowrap px-2 py-0.5 rounded-lg animate-bounce`,
    style: {
      backgroundColor: 'rgba(2,6,23,0.8)'
    }
  }, p.text))))), React.createElement("div", {
    className: "contents"
  }, React.createElement("div", {
    "data-tactics-debug-layout": tacticsNewLayout ? '2x2' : undefined,
    className: `grid ${tacticsNewLayout ? 'grid-cols-2 grid-rows-2 gap-1.5' : 'grid-cols-4 gap-2'} w-full relative shrink-0${battleTutorialSpotClass('battleSlots')}`,
    style: {
      height: tacticsNewLayout ? TACTICS_BOARD_H : 'clamp(152px,18dvh,168px)'
    }
  }, slots.map((s, i) => {
    const assignedCount = Object.values(cardAssignments).filter(v => v === i).length;
    const maxUses = slotMaxUses(s, i);
    const pendingCardObj = pendingCard != null ? hand[pendingCard] : dragState && dragState.active ? dragState.card : null;
    const pendingIdx = pendingCard != null ? pendingCard : dragState && dragState.active ? dragState.cardIndex : null;
    const tacticsUnit = Array.isArray(tacticsUnits) ? tacticsUnits[i] || null : null;
    const guardPlanBySlot = Array.isArray(tacticsUnits) ? guardPlanOnce() : null;
    const slotGuardCards = guardPlanBySlot ? guardPlanBySlot[i]?.cards || 0 : 0;
    const slotRushGuard = slotGuardCards >= TACTICS_RUSH_GUARD_CARDS;
    const slotSpreadGuard = !!guardPlanBySlot && isTacticsSpreadGuard(guardPlanBySlot);
    const slotHitKind = kindOfTacticsSlotFx(tacticsSlotFx && tacticsSlotFx[i]);
    const slotHitShake = slotHitKind && !ecoBattleView && !shakeOff ? {
      animation: 'tacticsHitShake 420ms ease-in-out'
    } : null;
    const slotBuffMarks = (() => {
      if (!Array.isArray(tacticsUnits)) return [];
      const bySlot = getTurnBuff('bySlot', null);
      const marks = [];
      const atkMult = tacticsSlotRate(bySlot, i, 'atkMult', 1.0);
      if (atkMult > 1) marks.push({
        text: `⚔×${atkMult.toFixed(1)}`,
        cls: 'text-red-300'
      });
      if (tacticsSlotFlag(bySlot, i, 'zeroGuts')) marks.push({
        text: '⚡0',
        cls: 'text-blue-300'
      });
      if (tacticsSlotFlag(bySlot, i, 'guaranteedCrit')) marks.push({
        text: '★会心',
        cls: 'text-yellow-300'
      });
      const takenMult = tacticsSlotRate(bySlot, i, 'takenDamageMult', 1.0);
      if (takenMult < 1) marks.push({
        text: `🛡-${Math.round((1 - takenMult) * 100)}%`,
        cls: 'text-pink-300'
      });
      const costMult = tacticsSlotRate(bySlot, i, 'gutsCostMult', 1.0);
      if (costMult > 1) marks.push({
        text: `⚡+${Math.round((costMult - 1) * 100)}%`,
        cls: 'text-amber-300'
      });
      if (tacticsSlotTurns(bySlot, i, 'pandoraResonanceTurns') > 0) marks.push({
        text: '⚡½',
        cls: 'text-cyan-300'
      });
      return marks;
    })();
    let canAssign = false;
    if (s && pendingCardObj) {
      const tacticsAnswer = tacticsCanAssign ? tacticsCanAssignOnce(pendingCardObj, pendingIdx, i) : null;
      if (tacticsAnswer === null || tacticsAnswer === undefined) {
        canAssign = assignedCount < maxUses;
        if (pendingCardObj.type === 'unique') canAssign = canAssign && pendingCardObj.ownerSlotIdx === i;
      } else canAssign = tacticsAnswer;
    }
    const halvedByIdx = {};
    {
      const counter = makeCardHalveCounter();
      selectedCards.forEach(idx => {
        if (idx === pendingIdx) return;
        const c = hand[idx];
        const sl = cardAssignments[idx] != null ? cardAssignments[idx] : null;
        halvedByIdx[idx] = counter.take(c, sl);
      });
      if (pendingIdx != null && selectedCards.includes(pendingIdx)) halvedByIdx[pendingIdx] = counter.peek(hand[pendingIdx], cardAssignments[pendingIdx] != null ? cardAssignments[pendingIdx] : null);
    }
    const slotBoosts = previewBoostsOnce(pendingIdx);
    let previewDmg = 0;
    let isPendingPreview = false;
    let isPendingHalved = false;
    let previewSoulPct = 0;
    let previewGuard = 0;
    let isPendingGuardHalved = false;
    if (s && pendingCardObj && canAssign && guardCardWeight(pendingCardObj) > 0) {
      const guardCounter = makeCardHalveCounter();
      selectedCards.forEach(idx => {
        if (idx === pendingIdx) return;
        guardCounter.take(hand[idx], cardAssignments[idx] != null ? cardAssignments[idx] : null);
      });
      isPendingGuardHalved = guardCounter.peek(pendingCardObj, i);
      const gw = guardCardWeight(pendingCardObj),
        ge = cardEffectMultiplier(pendingCardObj, isPendingGuardHalved);
      previewGuard = guardValueOf(GUARD_EVOLUTION[guardLevel].flat * gw * ge, GUARD_EVOLUTION[guardLevel].mult * gw * ge, i);
    }
    if (s && pendingCardObj && canAssign && isAttackCard(pendingCardObj)) {
      const pendingCounter = makeCardHalveCounter();
      selectedCards.forEach(idx => {
        if (idx === pendingIdx) return;
        pendingCounter.take(hand[idx], cardAssignments[idx] != null ? cardAssignments[idx] : null);
      });
      const isSecondOrLater = pendingCounter.peek(pendingCardObj, i);
      const baseDmg = getDmg(pendingCardObj, i, s, slotBoosts.forPending.oryo, slotBoosts.forPending.dmgMod, isSecondOrLater, slotBoosts.forPending.dist);
      previewDmg = getAttackPredictedDmg(pendingCardObj, s, baseDmg, slotBoosts.forPending.combo, i, isSecondOrLater);
      previewSoulPct = soulTraitAttackProfile(s?.masuId ? getMasuMon(s.masuId) : null, pendingCardObj, i).damagePct;
      isPendingPreview = true;
      isPendingHalved = isSecondOrLater;
    } else if (s) {
      const slotCounter = makeCardHalveCounter();
      selectedCards.forEach(idx => {
        if (idx === pendingIdx) return;
        const card = hand[idx];
        const halved = slotCounter.take(card, cardAssignments[idx] != null ? cardAssignments[idx] : null);
        if (cardAssignments[idx] === i) {
          const b = slotBoosts.perCard[idx] || {
            oryo: 0,
            dmgMod: 0,
            combo: 0
          };
          const baseDmg = getDmg(card, i, s, b.oryo, b.dmgMod, halved, b.dist);
          previewDmg += getAttackPredictedDmg(card, s, baseDmg, b.combo, i, halved);
        }
      });
    }
    const isAnimating = !ecoBattleView && attackAnim && attackAnim.slotIndex === i && !(classicAiCopy && aiCopyHitting) && !(attackAnim.aiCopy && s && Array.isArray(tacticsUnits));
    const slotHasForms = !!(s && typeof monsterHasBeforeForm === 'function' && monsterHasBeforeForm(s.id));
    const slotSrc = s ? monsterBattleFormSrc(s.id, s.imgUrl, isAnimating) : '';
    const attackAimStyle = isAnimating && attackAim && attackAim.slotIndex === i ? attackAimVars(attackAim.dx, attackAim.dy) : null;
    const slotArt = img => !ecoBattleView && !idleMotionOff ? React.createElement(MonsterIdleArt, {
      baseId: s?.id,
      image: img
    }) : img;
    const slotExEffects = s ? slotEffectsOf(i) : null;
    const slotSoulStage = (() => {
      if (!s || !s.masuId || ecoBattleView || liteBattleView || fxLoad === 'LIGHT' || fxLoad === 'MINIMAL' || !Array.isArray(battleSoulMasus)) return 0;
      const m = battleSoulMasus.find(x => x && (x.id === s.masuId || x.masuId === s.masuId));
      return m ? normalizeSoulRankStage(normalizeMasuProgression(m).soulRankStage) : 0;
    })();
    const themedAttack = isAnimating ? themedAttackKindOf(attackAnim, s?.id) : null;
    const slotArtBox = {
      width: tacticsNewLayout ? '58px' : '64px',
      height: tacticsNewLayout ? '58px' : '64px',
      flexShrink: 0
    };
    const hasUniqueSet = selectedCards.some(idx => cardAssignments[idx] === i && hand[idx]?.type === 'unique');
    const slotAssignedCards = selectedCards.filter(idx => {
      const card = hand[idx];
      if (!card) return false;
      if (cardNeedsMonster(card)) return cardAssignments[idx] === i;
      return true;
    }).map(idx => ({
      idx,
      card: hand[idx]
    }));
    const distanceBreakLevel = ultimateDistanceBreakLevels[i] || 0;
    const distanceBroken = distanceBreakLevel > 0;
    const distanceBreakPercent = 100 * 0.5 ** distanceBreakLevel;
    const distanceBreakRoman = ['', 'I', 'II', 'III', 'IV'][distanceBreakLevel] || String(distanceBreakLevel);
    const slotAimed = aimedSlots.includes(i);
    const slotAimHit = slotAimed ? plannedHitWithCover(i) : null;
    const slotExInfo = tacticsExInfo ? tacticsExInfo(i) : null;
    const copyStanding = !!aiCopy && isTacticsAiCopyStanding(aiCopy) && aiCopy.spawnTurn <= turnCount;
    const chancesNow = s && tacticsHateOn && Array.isArray(tacticsHate) ? tacticsTargetChancesWithCopy(tacticsUnits, tacticsHate, TACTICS_TARGET_LOW_HP_BIAS, copyStanding ? aiCopy : null) : null;
    const hatePct = chancesNow ? chancesNow.slots[i] : null;
    const tCopy = shownAiCopy;
    const tCopyPhase = aiCopyViewPhase(tCopy, copyStanding ? 'idle' : 'appear');
    const tCopyOut = copyStanding || tCopyPhase === 'vanish';
    const copySrc = tCopy && tCopy.pos === i ? slots[tCopy.srcSlot] : null;
    const tCopyOnMon = !!s || !!(tCopy && tCopy.stacked);
    const copyDmgNow = tacticsNewLayout && !tacticsCopyOutside && tCopy && tCopy.pos === i && copyStanding && aiCopy ? aiCopyPreviewDmg : 0;
    const copySlotDmg = !tCopyOnMon ? copyDmgNow : 0;
    const tCopyHatePct = (() => {
      if (!(tCopy && tCopy.pos === i && copyStanding && tacticsHateOn && Array.isArray(tacticsHate))) return null;
      const ch = tacticsTargetChancesWithCopy(tacticsUnits, tacticsHate, TACTICS_TARGET_LOW_HP_BIAS, aiCopy);
      return ch && Number.isInteger(ch.copy) ? ch.copy : null;
    })();
    const tCopyHit = !!(isAnimating && attackAnim.aiCopy && copySrc && !tCopyOnMon);
    const copyChip = tacticsNewLayout && !tacticsCopyOutside && tCopy && tCopy.pos === i ? React.createElement(React.Fragment, null, copySrc && !tCopyOnMon && React.createElement("div", {
      "data-tactics-ai-copy-art": i,
      "data-ai-copy-phase": tCopyPhase,
      "data-tactics-ai-copy-hit": tCopyHit ? '1' : undefined,
      className: `absolute left-1 top-[26px] bottom-[18px] ${tCopyHit ? 'z-[80]' : 'z-[24]'} flex w-[60px] items-center justify-center pointer-events-none [@media(orientation:landscape)_and_(max-height:520px)]:right-1 [@media(orientation:landscape)_and_(max-height:520px)]:w-auto [@media(orientation:landscape)_and_(max-height:520px)]:top-[17px] [@media(orientation:landscape)_and_(max-height:520px)]:bottom-auto [@media(orientation:landscape)_and_(max-height:520px)]:h-[27px]`
    }, React.createElement("div", {
      style: tCopyHit ? {
        position: 'relative',
        animation: attackMotionAnimation(attackAnim),
        ...(attackAimStyle || {})
      } : undefined
    }, React.createElement(AiCopyBody, {
      src: copySrc,
      phase: tCopyPhase,
      size: classicAiCopyLandscape() ? 34 : 50
    }))), !tCopyOnMon && React.createElement("div", {
      "data-tactics-ai-copy-stats": i,
      className: `absolute ${copySrc ? 'left-[66px]' : 'left-1'} right-1.5 top-[26px] bottom-[3px] z-[64] flex min-w-0 flex-col justify-between gap-0.5 pointer-events-none [@media(orientation:landscape)_and_(max-height:520px)]:left-1 [@media(orientation:landscape)_and_(max-height:520px)]:right-1 [@media(orientation:landscape)_and_(max-height:520px)]:top-[44px] [@media(orientation:landscape)_and_(max-height:520px)]:bottom-[21px] [@media(orientation:landscape)_and_(max-height:520px)]:gap-0`
    }, React.createElement("div", {
      "data-tactics-ai-copy-next": i,
      className: "flex min-w-0 justify-center"
    }, React.createElement(SorashidoNextCardBadge, {
      card: tCopyOut ? tCopy.nextCard : null,
      turnsLeft: null,
      layout: "landscape"
    })), React.createElement(AiCopyLifeBar, {
      hp: tCopy.hp,
      maxHp: tCopy.maxHp,
      narrow: classicAiCopyLandscape()
    }), React.createElement(AiCopyGutsMeter, {
      guts: tCopy.guts,
      maxGuts: tCopy.maxGuts
    })), React.createElement("div", {
      "data-tactics-ai-copy": i,
      "data-tactics-ai-copy-out": tCopyOut ? '1' : '0',
      role: aiCopy ? 'button' : undefined,
      "aria-label": aiCopy ? 'コピーの手札を見る' : undefined,
      onClick: aiCopy ? e => {
        e.stopPropagation();
        setCopyHandOpen(true);
      } : undefined,
      className: `absolute left-1 bottom-1 z-[64] flex ${tCopyOnMon ? 'max-w-[40%] flex-col items-start gap-px tracking-tighter [@media(orientation:landscape)_and_(max-height:520px)]:left-auto [@media(orientation:landscape)_and_(max-height:520px)]:right-1 [@media(orientation:landscape)_and_(max-height:520px)]:bottom-auto [@media(orientation:landscape)_and_(max-height:520px)]:top-[38px] [@media(orientation:landscape)_and_(max-height:520px)]:max-w-[76%]' : 'w-[62px] max-w-[62px] flex-col items-start gap-px tracking-tighter [@media(orientation:landscape)_and_(max-height:520px)]:flex-row [@media(orientation:landscape)_and_(max-height:520px)]:items-center [@media(orientation:landscape)_and_(max-height:520px)]:gap-1.5 [@media(orientation:landscape)_and_(max-height:520px)]:w-[calc(100%-8px)] [@media(orientation:landscape)_and_(max-height:520px)]:max-w-[calc(100%-8px)] [@media(orientation:landscape)_and_(max-height:520px)]:bottom-0.5 [@media(orientation:landscape)_and_(max-height:520px)]:py-[2px]'} rounded bg-sky-900/90 px-1 py-px text-[8px] font-black leading-none text-sky-100 ring-1 ring-sky-300/70 whitespace-nowrap ${aiCopy ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'}`
    }, !tCopyOnMon ? React.createElement(React.Fragment, null, React.createElement("span", {
      className: "min-w-0 truncate"
    }, "🤖", tCopyOut ? `あと${tCopy.turnsLeft}ターン` : '次のターンから'), Number.isInteger(tCopyHatePct) && React.createElement("span", {
      "data-tactics-ai-copy-hate": tCopyHatePct,
      className: "shrink-0 whitespace-nowrap tabular-nums text-rose-200"
    }, "狙われ ", tCopyHatePct, "%")) : React.createElement("span", {
      className: "flex max-w-full min-w-0 items-center gap-0.5"
    }, React.createElement("span", {
      className: "min-w-0 truncate"
    }, React.createElement("span", {
      className: tCopyOnMon ? 'max-[359px]:hidden [@media(orientation:landscape)_and_(max-height:520px)]:hidden' : ''
    }, "🤖"), tCopyOut ? tCopyOnMon ? React.createElement(React.Fragment, null, React.createElement("span", {
      className: "text-rose-300"
    }, "♥"), React.createElement("span", {
      className: "tabular-nums"
    }, tCopy.hp)) : `あと${tCopy.turnsLeft}` : '次のターンから'), copyStanding && chancesNow && Number.isInteger(chancesNow.copy) && React.createElement("span", {
      className: "shrink-0 tabular-nums tracking-tighter text-rose-200"
    }, React.createElement("span", {
      className: tCopyOnMon ? 'text-[6px] opacity-80' : ''
    }, "狙"), chancesNow.copy, "%")), tCopyOnMon && tCopyOut && React.createElement("span", {
      "data-tactics-ai-copy-next": i,
      className: "block max-w-full min-w-0 truncate text-emerald-200"
    }, tCopy.nextCard ? tCopy.nextCard.name || tCopy.nextCard.baseName || '考え中' : '考え中', React.createElement("span", {
      className: "tabular-nums text-sky-200/90"
    }, " あと", tCopy.turnsLeft)), tCopyOnMon && copyDmgNow > 0 && React.createElement("span", {
      className: "mt-px flex"
    }, React.createElement(DamagePreviewChip, {
      dmg: copyDmgNow,
      "data-ai-copy-damage-preview": copyDmgNow
    })))) : null;
    const hateFlame = Number.isInteger(hatePct) ? React.createElement("span", {
      "data-tactics-hate": i,
      "data-tactics-hate-pct": hatePct,
      title: "狙われる確率",
      className: `ml-0.5 shrink-0 rounded px-[3px] py-px text-[10px] font-black leading-none tracking-tighter tabular-nums ${hatePct >= 50 ? 'bg-red-950/85 text-red-100' : hatePct >= 30 ? 'bg-orange-950/80 text-orange-100' : 'bg-black/60 text-slate-200'}`
    }, React.createElement("span", {
      className: "mr-px"
    }, "狙"), hatePct, "%") : null;
    const pandoraForm = s && s.id === 'Pandora' ? tacticsPandoraForms && tacticsPandoraForms[i] : null;
    const pandoraArt = s && s.id === 'Pandora' && slotExInfo && slotExInfo.active && slotExInfo.def && slotExInfo.def.effect === 'pandoraBox' ? (() => {
      const ph = tacticsNewLayout ? 58 : 64,
        pw = Math.round(ph * 2 / 3);
      const fig = (url, form, left) => {
        const front = pandoraForm === form,
          dim = !!pandoraForm && !front,
          attacker = front && isAnimating;
        const imgNode = React.createElement("img", {
          "data-pandora-form": form,
          src: url,
          alt: "",
          draggable: false,
          className: "object-contain drop-shadow-md",
          style: {
            display: 'block',
            width: pw,
            height: ph,
            transform: front && !attacker ? 'scale(1.12)' : 'none',
            filter: dim ? 'brightness(.5)' : 'none',
            transition: 'transform .15s, filter .15s'
          }
        });
        const moving = !attacker ? imgNode : s.id === 'Pandora' && attackAnim.motion === 'pandoraDualThunder' ? React.createElement(PandoraDualThunder, {
          image: imgNode
        }) : themedAttack ? React.createElement(ThemedAttackMotion, {
          kind: themedAttack,
          lunge: attackAnim.charge === false,
          image: imgNode
        }) : imgNode;
        const moveStyle = attacker ? {
          zIndex: 9999,
          animation: themedAttack ? undefined : attackMotionAnimation(attackAnim),
          ...attackAimStyle
        } : null;
        return React.createElement("span", {
          "data-pandora-fig": form,
          style: {
            position: 'absolute',
            bottom: 0,
            left,
            width: pw,
            height: ph,
            zIndex: front ? 3 : form === 'angel' ? 2 : 1,
            ...moveStyle
          }
        }, moving);
      };
      return React.createElement("span", {
        "data-pandora-pair": true,
        className: "relative inline-block",
        style: {
          width: ph,
          height: ph
        }
      }, fig(PANDORA_DEVIL_IMG, 'devil', 0), fig(PANDORA_ANGEL_IMG, 'angel', ph - pw));
    })() : null;
    return React.createElement("button", {
      key: i,
      "data-slot-index": i,
      "data-slot-assignable": pendingCard != null && canAssign ? 'true' : undefined,
      "data-slot-aimed": tacticsNewLayout && slotAimed && s && !isBusy ? 'true' : undefined,
      "data-slot-empty": tacticsNewLayout && !s ? 'true' : undefined,
      "data-tactics-ex-on": slotExInfo && slotExInfo.active && slotExInfo.def ? slotExInfo.def.effect || 'default' : undefined,
      "data-tactics-aimed": slotAimed ? 'true' : undefined,
      "data-distance-broken": distanceBroken ? 'true' : undefined,
      "data-distance-break-level": distanceBroken ? distanceBreakLevel : undefined,
      "aria-label": `${RANGE_LABELS[i]}距離${distanceBroken ? `（BREAK Lv${distanceBreakLevel}・与ダメージ${distanceBreakPercent}%）` : ''}`,
      onClick: () => {
        if (isBusy || autoBattleRef.current) return;
        if (pendingCard != null && canAssign) {
          setCardAssignments(p => ({
            ...p,
            [pendingCard]: i
          }));
          setPendingCard(null);
          setFocusedCard(null);
          Audio_.se.card();
          setSlotSettle(i);
          setTimeout(() => {
            setSlotSettle(null);
          }, 500);
        } else if (pendingCard == null && !dragState?.active && tacticsExInfo && tacticsExInfo(i)) {
          setExPanelSlot(i);
          if (tacticsExIntroVisible && dismissTacticsExIntro) dismissTacticsExIntro();
        } else if (pendingCard == null && !dragState?.active && battleTutorialStep == null && typeof battleUnitStatusOf === 'function' && battleUnitStatusOf(i)) {
          setUnitDetail({
            side: 'ally',
            slot: i
          });
        }
      },
      disabled: isBusy || autoBattle,
      className: `relative ${tacticsNewLayout ? 'rounded-[18px] border grid grid-cols-[40%_60%] grid-rows-[18px_minmax(0,1fr)] items-stretch bg-[linear-gradient(145deg,rgba(15,23,42,.88),rgba(5,10,24,.96))] backdrop-blur-[3px] shadow-[inset_0_1px_0_rgba(255,255,255,.09),inset_0_0_18px_rgba(99,102,241,.035),0_7px_20px_rgba(0,0,0,.24)]' : 'rounded-2xl border-2 flex flex-col items-stretch'} overflow-visible transition-all ${RANGE_STYLES[i].slotGlow || ''} ${tacticsNewLayout ? '' : RANGE_STYLES[i].bg} ${distanceBroken ? 'border-red-400' : tacticsNewLayout ? 'border-white/[.10]' : ' ' + RANGE_STYLES[i].border} ${canAssign || dragState?.active && dragOverSlot === i ? `ring-2 ring-yellow-400 scale-105 z-10 shadow-lg${tacticsNewLayout ? '' : ' animate-pulse'}` : 'opacity-100'} ${assignedCount > 0 ? 'ring-2 ring-indigo-500/80' : ''} ${tacticsNewLayout && !s ? 'opacity-65 shadow-none border-white/[.06]' : ''} ${dragState?.active && dragOverSlot === i ? 'ring-4 ring-green-400 scale-110' : ''} ${slotSettle === i ? 'ring-4 ring-white' : ''}`,
      style: {
        ...((isAnimating && !tacticsNewLayout ? {
          zIndex: 9999,
          animation: themedAttack ? undefined : attackMotionAnimation(attackAnim),
          ...attackAimStyle
        } : distanceBroken ? {
          backgroundColor: distanceBreakLevel >= 2 ? 'rgb(12,2,5)' : 'rgb(24,5,25)',
          boxShadow: `inset 0 0 0 ${Math.min(4, distanceBreakLevel + 1)}px rgba(248,113,113,.95), inset 0 0 ${28 + distanceBreakLevel * 8}px rgba(76,5,25,.98), 0 0 ${9 + distanceBreakLevel * 4}px rgba(220,38,38,.65)`,
          ...(slotHitShake || {})
        } : slotSettle === i ? {
          animation: 'slotSettle 400ms ease-out'
        } : slotHitShake || undefined) || {}),
        ...(isAnimating && tacticsNewLayout ? {
          zIndex: 6500
        } : {})
      }
    }, tacticsExCutin && (tacticsExCutin.slotIndex === i || (tacticsExCutin.slotIndexes || []).includes(i)) && React.createElement("span", {
      key: tacticsExCutin.key,
      "data-tactics-ex-aura": tacticsExCutin.effect || 'default',
      className: "ex-aura",
      "aria-hidden": "true",
      style: {
        '--ex-c1': battleCutinThemeOf(tacticsExCutin).c1,
        '--ex-c2': battleCutinThemeOf(tacticsExCutin).c2,
        ...(tacticsExCutin.ms ? {
          animationDuration: `${tacticsExCutin.ms}ms`
        } : {})
      }
    }, React.createElement("i", null), React.createElement("i", null)), tacticsNewLayout && slotExEffects && React.createElement(ExEffectChips, {
      items: slotExEffects,
      compact: true,
      fold: slotAimHit || previewDmg > 0 || previewGuard > 0 ? slotAssignedCards.length > 2 : slotAssignedCards.length > 4,
      className: "absolute left-[40%] right-1 bottom-[36px] z-[62] justify-end overflow-hidden pl-1"
    }), tacticsNewLayout && !slotExEffects && React.createElement(BattleStackMarks, {
      counts: allyStackCounts[i],
      side: "ally",
      full: SWEET_STACK_MAX,
      className: "mh-stack-marks-ally"
    }), tacticsNewLayout && !ecoBattleView && !liteBattleView && typeof tacticsSlotCountersAt === 'function' && React.createElement(BattleMonsterFx, {
      fx: debugStackMarks && debugStackMarks.fx && debugStackMarks.fx[i] ? debugStackMarks.fx[i] : tacticsSlotCountersAt(i),
      imgSrc: s?.imgUrl,
      monId: s?.id,
      stacks: allyStackCounts[i],
      calm: battleFx.idleMotion === 'OFF'
    }), slotHitKind && (() => {
      const hitFx = TACTICS_SLOT_FX_STYLE[slotHitKind];
      return React.createElement("div", {
        "data-tactics-hit-fx": slotHitKind,
        className: "absolute inset-0 z-[58] pointer-events-none overflow-visible"
      }, React.createElement("div", {
        className: "absolute inset-0 rounded-xl",
        style: {
          background: `radial-gradient(circle at 50% 50%, rgba(${hitFx.rgb},0.65) 0%, rgba(${hitFx.rgb},0.3) 45%, rgba(0,0,0,0) 75%)`,
          animation: 'tacticsHitFlash 520ms ease-out forwards'
        }
      }), React.createElement("div", {
        className: `absolute inset-0 rounded-xl border-2 ${hitFx.edge}`,
        style: {
          animation: 'tacticsHitEdge 620ms ease-out forwards'
        }
      }), React.createElement("div", {
        className: "absolute inset-0 flex items-center justify-center overflow-visible"
      }, React.createElement("div", {
        className: `rounded-full border-2 ${hitFx.ring}`,
        style: {
          width: '44px',
          height: '44px',
          animation: 'tacticsHitRing 520ms ease-out forwards'
        }
      }), !ecoBattleView && React.createElement("div", {
        className: `absolute rounded-full border-2 ${hitFx.ring}`,
        style: {
          width: '44px',
          height: '44px',
          animation: 'tacticsHitRing 520ms ease-out 110ms forwards'
        }
      })));
    })(), tacticsNewLayout && (previewDmg > 0 || previewGuard > 0 || copySlotDmg > 0 || slotAimHit || hateFlame) && React.createElement("div", {
      "data-tactics-slot-top-row": true,
      className: "absolute left-1 right-1.5 top-[20px] z-[63] flex h-[13px] items-center gap-1 pointer-events-none"
    }, hateFlame, (previewDmg > 0 || previewGuard > 0 || copySlotDmg > 0) && React.createElement("div", {
      "data-tactics-image-previews": true,
      className: "flex shrink-0 items-center gap-0.5"
    }, previewDmg > 0 && React.createElement(DamagePreviewChip, {
      dmg: previewDmg,
      pending: isPendingPreview,
      halved: isPendingHalved,
      "data-tactics-damage-preview": previewDmg
    }), copySlotDmg > 0 && React.createElement(DamagePreviewChip, {
      dmg: copySlotDmg,
      "data-ai-copy-damage-preview": copySlotDmg
    }), previewGuard > 0 && React.createElement("span", {
      "data-tactics-guard-preview": previewGuard,
      className: "rounded bg-emerald-600 px-1 py-0.5 text-[8px] font-black leading-none text-white shadow ring-1 ring-emerald-200"
    }, isPendingGuardHalved ? '½' : '', "守", previewGuard)), React.createElement("div", {
      className: "flex min-w-0 flex-1 justify-end"
    }, slotAimHit && React.createElement("span", {
      "data-tactics-aimed-damage": slotAimHit.taken,
      "data-tactics-aimed-parts": slotAimHit.parts.length > 1 ? slotAimHit.parts.join('/') : undefined,
      className: "inline-flex h-[13px] max-w-full min-w-0 items-center gap-0.5 overflow-hidden whitespace-nowrap rounded border border-red-300 bg-red-950 px-1 text-[10px] font-black leading-none text-red-100 shadow"
    }, React.createElement("span", {
      className: "shrink-0"
    }, "🎯", slotAimHit.taken > 0 ? `-${tacticsAimNum(slotAimHit.taken)}` : slotAimHit.voidedBy ? '無効' : ''), slotAimHit.parts.length > 1 ? React.createElement("span", {
      className: "min-w-0 truncate text-[7px] font-bold text-red-200/85"
    }, tacticsAimParts(slotAimHit.parts, tacticsAimNum(slotAimHit.taken))) : null))), copyChip, tacticsNewLayout && (() => {
      const last = popups.filter(p => p.slot === i && p.side !== 'enemy').slice(-1)[0];
      const f = tacticsSlotFx && tacticsSlotFx[i];
      let kind = last ? tacticsAuraKindOf(last.text, last.side) : null,
        key = last ? `p${last.id}` : null;
      if (!kind && f && (f.heal > 0 || f.revive > 0)) {
        kind = 'heal';
        key = `fh${f.heal || 0}-${f.revive || 0}`;
      } else if (!kind && f && f.guts > 0) {
        kind = 'guts';
        key = `fg${f.guts}`;
      }
      return kind ? React.createElement("span", {
        key: key,
        "aria-hidden": "true",
        "data-slot-aura": kind
      }) : null;
    })(), (() => {
      const slotFxEl = tacticsSlotFx && tacticsSlotFx[i] && (() => {
        const f = tacticsSlotFx[i];
        const hitSpans = Array.isArray(f.hits) && f.hits.length > 1 ? f.hits.map((value, hitIndex) => React.createElement("span", {
          key: hitIndex,
          style: BATTLE_NUM_EDGE,
          className: `${tacticsNewLayout ? 'text-[16px]' : 'text-[15px]'} font-black text-pink-300 leading-none tabular-nums`
        }, "-", value)) : null;
        return React.createElement("div", {
          "data-tactics-slot-fx": i,
          className: `${tacticsNewLayout ? 'relative max-w-full' : 'absolute inset-x-0 top-1/2 -translate-y-1/2 z-[70]'} pointer-events-none flex flex-col items-center gap-0.5`
        }, f.evade ? React.createElement("span", {
          style: BATTLE_NUM_EDGE,
          className: "text-[13px] font-black leading-none text-blue-300"
        }, "回避！") : f.reflect ? React.createElement("span", {
          style: BATTLE_NUM_EDGE,
          className: "text-[13px] font-black leading-none text-purple-300"
        }, "反射！") : React.createElement(React.Fragment, null, f.guard && React.createElement("span", {
          className: "text-[11px] font-black text-emerald-300 drop-shadow-[0_0_6px_rgba(0,0,0,.9)]"
        }, "🛡"), hitSpans ? tacticsNewLayout ? React.createElement("span", {
          className: "flex max-w-full flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5"
        }, hitSpans) : hitSpans : f.dmg > 0 && React.createElement("span", {
          style: BATTLE_NUM_EDGE,
          className: "text-[20px] font-black leading-none text-pink-300 tabular-nums"
        }, "-", f.dmg), f.heal > 0 && React.createElement("span", {
          style: BATTLE_NUM_EDGE,
          className: "text-[13px] font-black leading-none text-emerald-300 tabular-nums"
        }, "💚 +", f.heal), f.guts > 0 && React.createElement("span", {
          style: BATTLE_NUM_EDGE,
          className: "text-[13px] font-black leading-none text-amber-300 tabular-nums"
        }, "⚡ +", f.guts), f.revive > 0 && React.createElement("span", {
          style: BATTLE_NUM_EDGE,
          className: "text-[13px] font-black leading-none text-teal-300 tabular-nums"
        }, "💤 +", f.revive)));
      })();
      if (!tacticsNewLayout) return slotFxEl;
      const skillHere = slotSkill && slotSkill.slotIndex === i && !(slotSkill.aiCopy && copyFloat) ? slotSkill : null;
      const ownPopups = popups.filter(p => p.slot === i && p.side !== 'enemy').slice(skillHere || slotFxEl ? -1 : -2);
      if (!slotFxEl && !skillHere && !ownPopups.length) return null;
      return React.createElement("div", {
        "data-tactics-slot-popups": i,
        className: "absolute inset-x-1 top-[20px] bottom-[34px] z-[10000] pointer-events-none flex flex-col items-center justify-end gap-0.5 overflow-hidden"
      }, skillHere && React.createElement("div", {
        "data-tactics-slot-skill": i,
        className: `max-w-full truncate rounded-lg border px-2 py-0.5 text-[11px] font-black leading-tight shadow-[0_2px_10px_rgba(0,0,0,.7)] ${skillHere.type === 'unique' ? 'bg-purple-700 border-purple-200 text-white' : skillHere.type === 'special' ? 'bg-amber-600 border-amber-200 text-white' : 'bg-red-700 border-red-200 text-white'}`,
        style: {
          animation: liteBattleView ? undefined : 'tacticsPopupRise 220ms ease-out'
        }
      }, skillHere.name), slotFxEl, ownPopups.map(p => {
        const short = tacticsPopupShortText(p.text);
        return React.createElement("div", {
          key: p.id,
          "data-feel-kind": battleFeelKindOf(p.text),
          className: `${tacticsPopupTone(p.color)} max-w-full truncate whitespace-nowrap rounded-full border border-white/15 bg-slate-950/90 px-2 py-0.5 text-[11px] font-black leading-tight shadow-[0_2px_10px_rgba(0,0,0,.6)]`,
          style: {
            animation: liteBattleView ? undefined : 'tacticsPopupRise 240ms ease-out'
          }
        }, short !== p.text ? React.createElement("span", {
          "data-tactics-popup-short": true,
          title: p.text
        }, short) : p.text);
      }));
    })(), slotAimed && React.createElement("div", {
      "data-tactics-aimed-ring": true,
      className: "absolute inset-[2px] rounded-lg border-2 border-red-400/80 pointer-events-none z-[44] animate-pulse",
      style: {
        boxShadow: 'inset 0 0 10px rgba(239,68,68,.55)'
      }
    }), distanceBroken && React.createElement(React.Fragment, null, React.createElement("div", {
      className: "absolute inset-0 rounded-lg pointer-events-none z-[15]",
      style: {
        background: `repeating-linear-gradient(${135 + distanceBreakLevel * 12}deg,rgba(0,0,0,.12) 0 ${Math.max(3, 8 - distanceBreakLevel)}px,rgba(127,29,29,${Math.min(.8, .28 + distanceBreakLevel * .14)}) ${Math.max(4, 9 - distanceBreakLevel)}px ${Math.max(5, 10 - distanceBreakLevel)}px),radial-gradient(circle at 50% 40%,rgba(${distanceBreakLevel >= 2 ? '69,10,10' : '88,28,135'},.55),rgba(5,0,2,.9))`
      }
    }), React.createElement("div", {
      className: "absolute inset-[2px] rounded-lg border border-red-300/80 pointer-events-none z-[45]",
      style: {
        boxShadow: 'inset 0 0 12px rgba(239,68,68,.7)'
      }
    }), React.createElement("div", {
      className: "absolute -top-2 left-1/2 -translate-x-1/2 z-[65] whitespace-nowrap rounded-full border-2 border-red-200 bg-red-950 px-1.5 py-0.5 text-[10px] font-black text-white shadow-[0_0_10px_rgba(239,68,68,.9)]"
    }, distanceBreakLevel === 1 ? '⚠' : '☠', " BREAK ", distanceBreakRoman, "｜与ダメ ", distanceBreakPercent, "%"), !s && React.createElement("div", {
      className: "absolute inset-0 z-[25] flex items-center justify-center pointer-events-none text-red-200/80"
    }, React.createElement("span", {
      className: "text-2xl font-black"
    }, "⚠"))), tacticsNewLayout && React.createElement("i", {
      "aria-hidden": "true",
      "data-slot-ring": true
    }), exTapHintSlot === i && React.createElement("span", {
      "data-tactics-ex-tap-hint": i,
      className: `pointer-events-none absolute left-1/2 ${distanceBroken ? '-bottom-[14px]' : '-top-[14px]'} z-[66] -translate-x-1/2 whitespace-nowrap rounded-full border border-fuchsia-300 bg-fuchsia-950/95 px-1.5 py-0.5 text-center text-[10px] font-black leading-none text-fuchsia-100 shadow-[0_2px_8px_rgba(0,0,0,.7)]`
    }, "枠をタップでEXスキル"), React.createElement("div", {
      "data-slot-head": tacticsNewLayout ? i : undefined,
      className: `${tacticsNewLayout ? 'col-span-2 row-start-1 h-[18px] justify-start gap-0.5 pr-1 backdrop-blur-sm' : 'h-[18px] justify-center'} shrink-0 flex items-center px-1 border-b z-20 ${isHeroSlotMon(s) ? 'bg-amber-400/10 border-amber-200/20' : 'bg-white/[.025] border-white/[.055]'}`
    }, tacticsNewLayout && React.createElement("span", {
      className: `mr-1 shrink-0 rounded px-1 py-0.5 text-[10px] font-black leading-none ${RANGE_STYLES[i].labelBg}`
    }, RANGE_LABELS[i]), isHeroSlotMon(s) && React.createElement(Crown, {
      size: tacticsNewLayout ? 10 : 8,
      className: "shrink-0 mr-0.5 text-amber-300"
    }), React.createElement("span", {
      className: `min-w-0 flex-1 overflow-hidden whitespace-nowrap font-black uppercase leading-none [container-type:inline-size] ${tacticsNewLayout ? '' : 'text-center'} ${isHeroSlotMon(s) ? 'text-amber-100' : 'text-white'}`
    }, React.createElement("span", {
      className: "block",
      style: {
        fontSize: `min(${tacticsNewLayout ? 12 : 10}px, calc(100cqw / ${[...String(s?.name || '---')].length + 0.3}))`
      }
    }, s?.name || '---')), hateFlame && !tacticsNewLayout && hateFlame, assignedCount > 0 && !tacticsNewLayout && React.createElement("span", {
      className: "ml-1 text-[10px] font-black text-indigo-300"
    }, "×", assignedCount), slotBuffMarks.map(mark => React.createElement("span", {
      key: mark.text,
      "data-tactics-slot-buff": mark.text,
      className: `ml-1 shrink-0 ${tacticsNewLayout ? 'text-[10px]' : 'text-[8px]'} font-black leading-none ${mark.cls}`
    }, mark.text)), tacticsNewLayout && slotExInfo && React.createElement("span", {
      "data-slot-head-right": true,
      className: "ml-auto flex shrink-0 items-center gap-0.5 pl-0.5"
    }, slotExInfo && React.createElement("span", {
      "data-tactics-ex-mark": i,
      "data-tactics-ex-state": slotExInfo.badge.text,
      className: `max-w-[84px] truncate rounded px-1 py-0.5 text-[11px] [@media(orientation:landscape)_and_(max-height:520px)]:px-0.5 [@media(orientation:landscape)_and_(max-height:520px)]:text-[9px] font-black leading-none ${slotExInfo.badge.active ? 'bg-fuchsia-600 text-white ring-1 ring-fuchsia-200' : 'bg-black/70 text-fuchsia-200 ring-1 ring-fuchsia-400/60'}`
    }, "EX", slotExInfo.badge.text !== 'EX' ? ` ${String(slotExInfo.badge.text).replace(/あと(\d+)ターン/, 'あと$1')}` : slotExInfo.badge.uses != null ? `×${slotExInfo.badge.uses}` : ''))), (() => {
      const uOptions = getAvailableUniquesForSlot(s, ownedUniques, i);
      if (uOptions.length < 2) return null;
      const curKey = activeSlotUniqueKey(slotUniqueChoice, i, s);
      const curIdx = Math.max(0, uOptions.findIndex(o => o.key === curKey));
      return React.createElement("div", {
        onPointerDown: e => e.stopPropagation(),
        onClick: e => {
          e.stopPropagation();
          if (isBusy || autoBattleRef.current) return;
          cycleActiveUniqueForSlot(i);
        },
        className: `${tacticsNewLayout ? 'absolute left-1 top-[20px]' : 'shrink-0'} z-20 flex items-center justify-center gap-0.5 bg-purple-700/90 border-b border-purple-300/50 py-0.5 active:scale-95${autoBattle ? ' opacity-40' : ''}`
      }, React.createElement(RefreshCcw, {
        size: 7,
        className: "text-white"
      }), React.createElement("span", {
        className: "text-[10px] font-black text-white leading-none"
      }, "固有技 ", curIdx + 1, "/", uOptions.length));
    })(), React.createElement("div", {
      "data-tactics-attack-content": tacticsNewLayout ? 'content-only' : undefined,
      className: `${tacticsNewLayout ? 'col-start-1 row-start-2 min-h-0' : 'flex-1'} flex flex-col items-center justify-center relative`
    }, slotSettle === i && React.createElement("div", {
      className: "absolute inset-0 z-[60] pointer-events-none flex items-center justify-center overflow-visible"
    }, React.createElement("div", {
      className: "absolute rounded-full border-4 border-cyan-300",
      style: {
        width: '40px',
        height: '40px',
        animation: 'setRing 500ms ease-out forwards'
      }
    }), React.createElement("div", {
      className: "absolute rounded-full border-2 border-white",
      style: {
        width: '40px',
        height: '40px',
        animation: 'setRing 500ms ease-out 80ms forwards'
      }
    }), React.createElement("div", {
      className: "absolute w-8 h-8 rounded-full bg-cyan-400 border-2 border-white flex items-center justify-center shadow-[0_0_16px_rgba(103,232,249,0.9)]",
      style: {
        animation: 'setPop 500ms cubic-bezier(.2,1.5,.4,1) forwards'
      }
    }, React.createElement(Check, {
      size: 18,
      className: "text-white",
      strokeWidth: 4
    }))), React.createElement("div", {
      className: `absolute inset-0 rounded-[17px] ${RANGE_STYLES[i].slotBg} ${tacticsNewLayout ? 'opacity-[.07]' : 'opacity-20'} pointer-events-none`
    }), guardPlanBySlot && (() => {
      if (!slotRushGuard && !slotSpreadGuard) return null;
      const gv = tacticsSlotGuardValue(guardPlanBySlot, i);
      if (!(gv > 0)) return null;
      return React.createElement("div", {
        "data-tactics-guard-total": gv,
        "data-tactics-guard-kind": slotRushGuard ? 'rush' : 'spread',
        className: `absolute ${tacticsNewLayout ? 'left-1 top-[35px]' : 'bottom-0.5 left-0.5'} z-[61] rounded border px-1 py-0.5 font-black leading-none pointer-events-none ${slotRushGuard ? 'border-amber-200 bg-amber-600/95 text-white' : 'border-sky-300/60 bg-sky-800/90 text-sky-50'}`,
        style: {
          fontSize: '7px'
        }
      }, "🛡 ", slotRushGuard ? '連撃ガード' : '全体', " ", gv);
    })(), (slotAssignedCards.length > 0 || previewDmg > 0 || previewGuard > 0 || slotAimHit || slotExInfo || !tacticsNewLayout && (slotExEffects ? slotExEffects.length > 0 : battleStackMarkItems(allyStackCounts[i]).length > 0)) && React.createElement("div", {
      "data-tactics-slot-marks": true,
      className: `${tacticsNewLayout ? `absolute left-full w-[150%] overflow-hidden items-stretch justify-start px-1.5 ${slotAimHit || previewDmg > 0 || previewGuard > 0 ? slotExEffects && exEffectsShown(slotExEffects).length > 0 && slotAssignedCards.length <= 2 ? 'top-[15px] h-[calc(100%-64px)]' : 'top-[15px] h-[calc(100%-49px)]' : slotExEffects && exEffectsShown(slotExEffects).length > 0 && slotAssignedCards.length <= 4 ? 'top-px h-[calc(100%-49px)]' : 'top-px h-[calc(100%-34px)]'}` : 'absolute top-0 left-0 right-0 items-center px-0.5'} flex flex-col gap-px z-[60] pointer-events-none`
    }, !tacticsNewLayout && slotExEffects && React.createElement(ExEffectChips, {
      items: slotExEffects.filter(e => e && e.key !== 'chip:autoHp' && e.key !== 'chip:autoGuts'),
      max: 2,
      className: "w-full"
    }), !tacticsNewLayout && !slotExEffects && React.createElement(BattleStackMarks, {
      counts: allyStackCounts[i],
      side: "ally",
      full: SWEET_STACK_MAX,
      className: "mh-stack-marks-flow"
    }), !tacticsNewLayout && slotExInfo && React.createElement("div", {
      "data-tactics-ex-mark": i,
      "data-tactics-ex-state": slotExInfo.badge.text,
      className: `flex max-w-full items-center gap-0.5 rounded px-1 py-0.5 leading-none shadow ${slotExInfo.badge.active ? 'bg-fuchsia-600 text-white ring-1 ring-fuchsia-200' : 'bg-black/70 text-fuchsia-200 ring-1 ring-fuchsia-400/60'}`
    }, React.createElement("span", {
      style: {
        fontSize: '7px'
      },
      className: "shrink-0 font-black"
    }, "EX", slotExInfo.badge.text === 'EX' && slotExInfo.badge.uses != null ? `×${slotExInfo.badge.uses}` : ''), slotExInfo.badge.text !== 'EX' && React.createElement("span", {
      style: {
        fontSize: '8px'
      },
      className: "truncate min-w-0 font-black"
    }, slotExInfo.badge.text)), (() => {
      const chipEls = slotAssignedCards.map(({
        idx,
        card
      }) => {
        const gw = guardCardWeight(card),
          ge = cardEffectMultiplier(card, halvedByIdx[idx]);
        const gv = gw > 0 ? guardValueOf(GUARD_EVOLUTION[guardLevel].flat * gw * ge, GUARD_EVOLUTION[guardLevel].mult * gw * ge, i) : 0;
        const guardMark = gw > 0 ? slotRushGuard ? '連撃' : slotSpreadGuard ? '全体' : '' : '';
        const spreadGuardCard = gw > 0 && slotSpreadGuard && !slotRushGuard;
        return React.createElement("div", {
          key: idx,
          className: `flex items-center gap-0.5 rounded w-full min-w-0 ${tacticsNewLayout ? 'h-[9px] justify-start overflow-hidden px-0.5' : 'px-1 justify-center'} ${cardNeedsMonster(card) ? 'bg-red-600/85' : 'bg-emerald-600/85'}`
        }, React.createElement("span", {
          style: {
            fontSize: '7px'
          },
          className: "leading-none shrink-0"
        }, cardIconNode(card.icon, tacticsNewLayout ? 8 : 9, card.id)), guardMark && React.createElement("span", {
          "data-tactics-guard-mark": guardMark,
          style: {
            fontSize: '6px'
          },
          className: "shrink-0 rounded-sm border border-amber-200/70 bg-black/60 px-0.5 font-black leading-none text-amber-200"
        }, guardMark), React.createElement("span", {
          style: {
            fontSize: '7px'
          },
          className: "font-black text-white leading-none truncate min-w-0"
        }, halvedByIdx[idx] ? '½' : '', card.name), gv > 0 && !spreadGuardCard && React.createElement("span", {
          style: {
            fontSize: '7px'
          },
          className: "font-black text-emerald-100 leading-none shrink-0"
        }, "-", gv));
      });
      return tacticsNewLayout ? chipEls.length > 0 && React.createElement("div", {
        "data-tactics-slot-chips": chipEls.length,
        className: "grid w-full grid-cols-2 gap-px"
      }, chipEls) : chipEls;
    })(), !tacticsNewLayout && (previewDmg > 0 || previewGuard > 0 || slotAimHit) && React.createElement("div", {
      className: "flex w-full flex-wrap items-start justify-between gap-0.5"
    }, previewGuard > 0 && React.createElement("div", {
      "data-tactics-guard-preview": previewGuard,
      className: "rounded bg-emerald-500 px-0.5 py-0.5 text-[8px] font-black leading-none text-black shadow ring-1 ring-emerald-100"
    }, isPendingGuardHalved ? '½' : '', "守", previewGuard), previewDmg > 0 && React.createElement(DamagePreviewChip, {
      as: "div",
      tight: true,
      dmg: previewDmg,
      pending: isPendingPreview,
      halved: isPendingHalved,
      soulPct: previewSoulPct,
      "data-tactics-damage-preview": previewDmg
    }), slotAimHit && React.createElement("div", {
      "data-tactics-aimed-damage": slotAimHit.taken,
      "data-tactics-aimed-parts": slotAimHit.parts.length > 1 ? slotAimHit.parts.join('・') : undefined,
      className: "ml-auto flex flex-col items-center gap-0.5 rounded border border-red-300 bg-red-950 px-0.5 py-0.5 text-[8px] font-black leading-none text-red-100 shadow-[0_0_8px_rgba(239,68,68,.85)] animate-pulse"
    }, React.createElement("span", null, "🎯", slotAimHit.taken > 0 ? `-${slotAimHit.taken}` : slotAimHit.voidedBy ? '無効' : ''), slotAimHit.parts.length > 1 && React.createElement("span", {
      className: "text-[7px] font-bold text-red-200/90"
    }, slotAimHit.parts.join('・'))))), !ecoBattleView && hasUniqueSet && React.createElement("div", {
      "data-decoration": true,
      "aria-hidden": "true",
      className: "absolute inset-0 pointer-events-none z-[5] flex items-center justify-center overflow-visible"
    }, React.createElement("div", {
      className: "absolute inset-0 rounded-xl",
      style: {
        background: 'radial-gradient(circle, rgba(168,85,247,0.45) 0%, rgba(99,102,241,0.28) 50%, rgba(0,0,0,0) 75%)',
        animation: 'idleAuraPulse 1200ms ease-in-out infinite'
      }
    }), React.createElement("div", {
      className: "absolute -inset-0.5 rounded-xl border-2 border-purple-400/80",
      style: {
        animation: 'idleAuraPulse 1200ms ease-in-out infinite'
      }
    }), [0, 90, 180, 270].map(deg => React.createElement("div", {
      key: deg,
      className: "absolute text-base",
      style: {
        transform: `rotate(${deg}deg) translateY(-26px)`,
        animation: 'idleSpark 900ms ease-in-out infinite',
        animationDelay: `${deg * 2}ms`
      }
    }, "⚡"))), (() => {
      const totalBonus = distTotalBonus(i);
      return React.createElement("div", {
        "data-dist-chip": true,
        className: `absolute bottom-0.5 right-0.5 text-[11px] font-black leading-none flex items-center gap-0.5 bg-black/50 px-1 py-0.5 rounded border z-30 ${totalBonus > 0 ? 'text-cyan-300 border-cyan-400/30' : totalBonus < 0 ? 'text-red-300 border-red-400/30' : 'text-slate-300 border-white/20'}`
      }, React.createElement(Sword, {
        size: 5
      }), totalBonus > 0 ? '+' : '', (totalBonus * 100).toFixed(1), "%");
    })(), tacticsNewLayout && s && React.createElement("span", {
      "aria-hidden": "true",
      "data-slot-circle": true
    }), React.createElement("div", {
      "data-tactics-attack-image": tacticsNewLayout ? i : undefined,
      "data-form": slotHasForms ? isAnimating ? 'after' : 'before' : undefined,
      className: `relative flex items-center justify-center${slotSoulStage > 0 ? ' mh-reincarnate-stack' : ''}${!tacticsNewLayout ? ' [@media(orientation:landscape)_and_(max-height:520px)]:scale-[.82]' : ''}`,
      style: {
        ...(s ? slotArtBox : {}),
        ...(isAnimating && tacticsNewLayout && !pandoraArt ? {
          zIndex: 9999,
          animation: themedAttack ? undefined : attackMotionAnimation(attackAnim),
          ...attackAimStyle
        } : {}),
        ...(pandoraArt && isAnimating ? {
          zIndex: 9999
        } : {})
      }
    }, slotSoulStage > 0 && React.createElement(SoulRankAura, {
      soulRankStage: slotSoulStage,
      className: `is-battle${fxLoad === 'STANDARD' ? ' is-still' : ''}`
    }), pandoraArt ? pandoraArt : s?.imgUrl ? isAnimating && s.id === 'Pandora' && attackAnim.motion === 'pandoraDualThunder' ? React.createElement(PandoraDualThunder, {
      image: React.createElement(DyedMonsterImage, {
        key: slotSrc,
        formFlash: slotHasForms,
        battleArt: true,
        baseId: s.id,
        src: slotSrc,
        alt: s.name,
        masuColors: s.colors,
        style: {
          width: tacticsNewLayout ? '58px' : '64px',
          height: tacticsNewLayout ? '58px' : '64px'
        },
        className: "object-contain drop-shadow-md"
      })
    }) : isAnimating && attackAnim.motion === 'arkHolyRain' ? React.createElement(ArkHolyRainMotion, {
      image: slotArt(React.createElement(DyedMonsterImage, {
        key: slotSrc,
        formFlash: slotHasForms,
        battleArt: true,
        baseId: s.id,
        src: slotSrc,
        alt: s.name,
        masuColors: s.colors,
        style: {
          width: tacticsNewLayout ? '58px' : '64px',
          height: tacticsNewLayout ? '58px' : '64px'
        },
        className: "z-10 object-contain drop-shadow-md"
      })),
      charging: attackAnim.charge === true,
      empowered: attackAnim.charge === false
    }) : isAnimating && attackAnim.motion === 'waterBurst' ? React.createElement(WaterBurstMotion, {
      image: slotArt(React.createElement(DyedMonsterImage, {
        key: slotSrc,
        formFlash: slotHasForms,
        battleArt: true,
        baseId: s.id,
        src: slotSrc,
        alt: s.name,
        masuColors: s.colors,
        style: {
          width: tacticsNewLayout ? '58px' : '64px',
          height: tacticsNewLayout ? '58px' : '64px'
        },
        className: "z-10 object-contain drop-shadow-md"
      })),
      lunge: attackAnim.charge === false,
      charging: attackAnim.charge === true
    }) : isAnimating && attackAnim.motion === 'miaSongNotes' ? React.createElement(MiaSongNotesMotion, {
      image: slotArt(React.createElement(DyedMonsterImage, {
        key: slotSrc,
        formFlash: slotHasForms,
        battleArt: true,
        baseId: s.id,
        src: slotSrc,
        alt: s.name,
        masuColors: s.colors,
        style: {
          width: tacticsNewLayout ? '58px' : '64px',
          height: tacticsNewLayout ? '58px' : '64px'
        },
        className: "z-10 object-contain drop-shadow-md"
      })),
      lunge: attackAnim.charge === false,
      charging: attackAnim.charge === true
    }) : themedAttack ? React.createElement(ThemedAttackMotion, {
      kind: themedAttack,
      lunge: attackAnim.charge === false,
      image: slotArt(React.createElement(DyedMonsterImage, {
        key: slotSrc,
        formFlash: slotHasForms,
        battleArt: true,
        baseId: s.id,
        src: slotSrc,
        alt: s.name,
        masuColors: s.colors,
        style: {
          width: tacticsNewLayout ? '58px' : '64px',
          height: tacticsNewLayout ? '58px' : '64px'
        },
        className: "z-10 object-contain drop-shadow-md"
      }))
    }) : tacticsNewLayout && !ecoBattleView && !idleMotionOff && s.colors == null ? React.createElement(TacticsSlotIdleArt, {
      baseId: s.id,
      src: slotSrc,
      alt: s.name
    }) : slotArt(React.createElement(DyedMonsterImage, {
      key: slotSrc,
      formFlash: slotHasForms,
      battleArt: true,
      baseId: s.id,
      src: slotSrc,
      alt: s.name,
      masuColors: s.colors,
      style: {
        width: tacticsNewLayout ? '58px' : '64px',
        height: tacticsNewLayout ? '58px' : '64px'
      },
      className: "z-10 object-contain drop-shadow-md"
    })) : React.createElement("span", {
      style: {
        fontSize: '40px'
      },
      className: "z-10 drop-shadow-md"
    }, s?.emoji || ''), s && !ecoBattleView && (() => {
      const tier = guardBarrierTierOf(guardLevel);
      const impact = guardImpact?.bySlot?.[i];
      if (impact) return React.createElement(GuardBarrier, {
        key: `gi-${guardImpact.key}`,
        tier: tier,
        state: impact
      });
      return !isBusy && guardBarrierOnAt(i) ? React.createElement(GuardBarrier, {
        tier: tier,
        state: "idle"
      }) : null;
    })(), isAnimating && attackAnim.twinBlade && React.createElement(KenshiTwinSlash, null), isAnimating && attackAnim.sakura && React.createElement(EikiSakuraPetals, null)), tacticsUnit && tacticsUnit.downed && (() => {
      const revivePct = tacticsUnit.maxHp > 0 ? Math.floor(tacticsUnit.hp / tacticsUnit.maxHp * 100) : 0;
      return React.createElement("div", {
        "data-tactics-down-mark": i,
        "data-tactics-revive": `${revivePct}`,
        className: "absolute inset-0 z-[62] flex flex-col items-center justify-center rounded-xl bg-black/70 pointer-events-none"
      }, React.createElement("span", {
        className: "text-[11px] font-black tracking-[.2em] text-slate-200"
      }, "ダウン"), React.createElement("span", {
        className: "text-[9px] font-black text-emerald-300 leading-tight"
      }, "復活まで ", 100 - revivePct, "%"));
    })()), tacticsUnit && (() => {
      const hpPct = tacticsUnit.maxHp > 0 ? Math.max(0, Math.min(100, tacticsUnit.hp / tacticsUnit.maxHp * 100)) : 0;
      const gutsPct = tacticsUnit.maxGuts > 0 ? Math.max(0, Math.min(100, tacticsUnit.guts / tacticsUnit.maxGuts * 100)) : 0;
      return React.createElement("div", {
        "data-tactics-party-slot": i,
        "data-tactics-hp": `${tacticsUnit.hp}/${tacticsUnit.maxHp}`,
        "data-tactics-guts": `${tacticsUnit.guts}/${tacticsUnit.maxGuts}`,
        "data-tactics-downed": tacticsUnit.downed ? 'true' : 'false',
        className: `${tacticsNewLayout ? `absolute right-0 bottom-[3px] w-[60%] min-w-0 border-l flex flex-col justify-end py-px pl-1.5 pr-2 [@media(orientation:landscape)_and_(max-height:520px)]:pl-1 [@media(orientation:landscape)_and_(max-height:520px)]:pr-1.5 gap-0 backdrop-blur-sm` : 'shrink-0 border-t px-1'} z-20 border-white/[.06] bg-[linear-gradient(90deg,rgba(8,15,31,.86),rgba(15,23,42,.72))]${battleTutorialSpotClass('tacticsParty')}`
      }, React.createElement("div", {
        className: `flex ${tacticsNewLayout ? 'h-[12px]' : 'h-[10px]'} items-center justify-between leading-none`
      }, Array.isArray(tacticsShields) && tacticsShields[i] > 0 ? React.createElement("span", {
        "data-tactics-shield": tacticsShields[i],
        className: `mr-1 shrink-0 whitespace-nowrap ${tacticsNewLayout ? 'text-[10px]' : 'text-[9px] [@media(orientation:landscape)_and_(max-height:520px)]:text-[8px]'} font-black leading-none text-sky-200`
      }, "🛡️", tacticsShields[i]) : React.createElement("span", {
        className: `shrink-0 whitespace-nowrap ${tacticsNewLayout ? 'text-[10px]' : 'text-[8px] [@media(orientation:landscape)_and_(max-height:520px)]:text-[7px] tracking-wider [@media(orientation:landscape)_and_(max-height:520px)]:tracking-normal'} font-black text-pink-300`
      }, "ライフ"), React.createElement("span", {
        className: `whitespace-nowrap leading-none ${tacticsNewLayout ? 'tabular-nums' : 'font-mono'}`
      }, React.createElement("span", {
        className: `${tacticsNewLayout ? 'text-[13px] [@media(orientation:landscape)_and_(max-height:520px)]:text-[11px]' : 'text-[11px]'} font-black text-white`
      }, tacticsUnit.hp), React.createElement("span", {
        "data-tactics-hp-max": true,
        className: `${tacticsNewLayout ? `text-[10px] font-bold max-[359px]:sr-only [@media(orientation:landscape)_and_(max-height:520px)]:sr-only${String(tacticsUnit.hp).length + String(tacticsUnit.maxHp).length > 8 ? ' sr-only' : ''}` : 'text-[8px] [@media(orientation:landscape)_and_(max-height:520px)]:text-[7px]'} text-slate-400${Array.isArray(tacticsShields) && tacticsShields[i] > 0 ? ' [@media(orientation:landscape)_and_(max-height:520px)]:hidden' : ''}`
      }, "/", tacticsUnit.maxHp))), React.createElement("div", {
        className: `relative ${tacticsNewLayout ? 'h-[3px]' : 'h-[2px]'} overflow-hidden rounded-full bg-black/60`,
        style: {
          boxShadow: 'inset 0 1px 2px rgba(0,0,0,.9)'
        }
      }, React.createElement("div", {
        "data-tactics-hp-bar": true,
        className: `h-full w-full origin-left transition-transform duration-1000 ${tacticsUnit.downed ? 'bg-gradient-to-r from-emerald-500 to-teal-300' : 'bg-gradient-to-r from-rose-500 to-pink-300'}`,
        style: {
          transform: `scaleX(${Math.min(100, Math.max(0, hpPct)) / 100})`,
          boxShadow: '0 0 6px rgba(244,114,182,.55)'
        }
      }), Array.isArray(tacticsShields) && tacticsShields[i] > 0 && tacticsUnit.maxHp > 0 && React.createElement("div", {
        "data-tactics-shield-bar": true,
        className: "absolute inset-y-0 left-0 bg-sky-300/80",
        style: {
          width: `${Math.min(100, tacticsShields[i] / tacticsUnit.maxHp * 100)}%`,
          boxShadow: '0 0 6px rgba(125,211,252,.8)'
        }
      })), React.createElement("div", {
        className: `flex ${tacticsNewLayout ? 'h-[12px]' : 'h-[10px]'} items-center justify-between leading-none`
      }, React.createElement("span", {
        className: `shrink-0 whitespace-nowrap ${tacticsNewLayout ? 'text-[10px]' : 'text-[8px] [@media(orientation:landscape)_and_(max-height:520px)]:text-[7px] tracking-wider [@media(orientation:landscape)_and_(max-height:520px)]:tracking-normal'} font-black text-amber-300`
      }, "GUTS"), React.createElement("span", {
        className: `whitespace-nowrap leading-none ${tacticsNewLayout ? 'tabular-nums' : 'font-mono'}`
      }, React.createElement("span", {
        className: `${tacticsNewLayout ? 'text-[13px] [@media(orientation:landscape)_and_(max-height:520px)]:text-[11px]' : 'text-[11px]'} font-black text-white`
      }, tacticsUnit.guts), React.createElement("span", {
        "data-tactics-guts-max": true,
        className: `${tacticsNewLayout ? `text-[10px] font-bold max-[359px]:sr-only [@media(orientation:landscape)_and_(max-height:520px)]:sr-only${String(tacticsUnit.guts).length + String(tacticsUnit.maxGuts).length > 8 ? ' sr-only' : ''}` : 'text-[8px] [@media(orientation:landscape)_and_(max-height:520px)]:text-[7px]'} text-slate-400`
      }, "/", tacticsUnit.maxGuts))), React.createElement("div", {
        className: "h-[2px] overflow-hidden rounded-full bg-black/60",
        style: {
          boxShadow: 'inset 0 1px 2px rgba(0,0,0,.9)'
        }
      }, React.createElement("div", {
        "data-tactics-guts-bar": true,
        className: "h-full w-full origin-left bg-gradient-to-r from-amber-500 to-yellow-300 transition-transform duration-500",
        style: {
          transform: `scaleX(${Math.min(100, Math.max(0, gutsPct)) / 100})`,
          boxShadow: '0 0 6px rgba(251,191,36,.55)'
        }
      })));
    })(), !tacticsNewLayout && React.createElement("div", {
      className: "h-[20px] shrink-0 ${RANGE_STYLES[i].labelBg} flex items-center justify-center border-t border-white/20 z-20"
    }, React.createElement("span", {
      className: "text-[10px] font-black uppercase tracking-tighter leading-none"
    }, RANGE_LABELS[i], "距離")));
  })), aiCopy && copyHandOpen && typeof document !== 'undefined' && ReactDOM.createPortal(React.createElement(SorashidoCopyHandSheet, {
    open: true,
    copyName: aiCopy.name || '仲間',
    turnsLeft: aiCopy.turnsLeft,
    cards: Array.isArray(aiCopy.hand) ? aiCopy.hand : [],
    nextCard: aiCopy.nextCard || null,
    guts: aiCopy.guts,
    maxGuts: aiCopy.maxGuts,
    onClose: () => setCopyHandOpen(false)
  }), document.body))), tacticsExIntroVisible && !tacticsNewLayout && React.createElement("div", {
    "data-tactics-ex-intro": true,
    className: "relative shrink-0 border-t border-fuchsia-400/30 bg-slate-950/95 px-2 py-1 [@media(max-height:640px)]:h-0 [@media(max-height:640px)]:p-0 [@media(max-height:640px)]:border-t-0"
  }, React.createElement("div", {
    className: "flex items-start gap-1 [@media(max-height:640px)]:absolute [@media(max-height:640px)]:inset-x-0 [@media(max-height:640px)]:bottom-0 [@media(max-height:640px)]:z-30 [@media(max-height:640px)]:border-t [@media(max-height:640px)]:border-fuchsia-400/30 [@media(max-height:640px)]:bg-slate-950/95 [@media(max-height:640px)]:px-2 [@media(max-height:640px)]:py-1"
  }, React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement(AssistantBubble, {
    scene: "tacticsExIntro",
    compact: true
  })), React.createElement("button", {
    type: "button",
    onClick: dismissTacticsExIntro,
    "aria-label": "この案内を閉じる",
    className: "min-h-[44px] min-w-[44px] shrink-0 rounded-lg text-slate-400 font-black"
  }, "×"))), quickRhythmIntroVisible && React.createElement("div", {
    "data-quick-rhythm-intro": true,
    className: "relative shrink-0 border-t border-fuchsia-400/30 bg-slate-950/95 px-2 py-1 [@media(max-height:640px)]:h-0 [@media(max-height:640px)]:p-0 [@media(max-height:640px)]:border-t-0"
  }, React.createElement("div", {
    className: "flex items-start gap-1 [@media(max-height:640px)]:absolute [@media(max-height:640px)]:inset-x-0 [@media(max-height:640px)]:bottom-0 [@media(max-height:640px)]:z-30 [@media(max-height:640px)]:border-t [@media(max-height:640px)]:border-fuchsia-400/30 [@media(max-height:640px)]:bg-slate-950/95 [@media(max-height:640px)]:px-2 [@media(max-height:640px)]:py-1"
  }, React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement(AssistantBubble, {
    scene: "quickRhythmIntro",
    compact: true
  })), React.createElement("button", {
    type: "button",
    onClick: dismissQuickRhythmIntro,
    "aria-label": "この案内を閉じる",
    className: "min-h-[44px] min-w-[44px] shrink-0 rounded-lg text-slate-400 font-black"
  }, "×"))), React.createElement("div", {
    "data-battle-hand": true,
    className: "shrink-0 p-1 flex flex-col relative border-t border-white/[.08] backdrop-blur-sm",
    style: {
      height: tacticsNewLayout ? TACTICS_HAND_H : 'clamp(172px,24.5dvh,200px)',
      backgroundImage: 'linear-gradient(180deg, rgba(20,29,52,.94) 0%, rgba(12,18,34,.97) 52%, rgba(7,11,22,.99) 100%)',
      boxShadow: 'inset 0 1px 0 rgba(255,255,255,.07), 0 -10px 28px rgba(0,0,0,.16)'
    }
  }, React.createElement("div", {
    className: "text-[10px] font-black text-indigo-400 uppercase tracking-[0.08em] mb-1 flex justify-between px-2 items-center gap-1"
  }, React.createElement("span", {
    className: `flex-1 min-w-0 flex flex-wrap items-center gap-x-1 gap-y-0.5${battleTutorialSpotClass('cardCount')}`
  }, React.createElement("span", {
    className: "shrink-0 text-[11px] normal-case tracking-normal text-slate-300 max-[359px]:hidden"
  }, "カード"), React.createElement("span", {
    className: "sr-only"
  }, "Action Cards"), " ", React.createElement("span", {
    "data-battle-card-count": true,
    className: "shrink-0 rounded-lg bg-white/10 px-2 max-[359px]:px-1 py-0.5 text-[13px] max-[359px]:text-[11px] tabular-nums text-white"
  }, Array.isArray(tacticsUnits) ? actionUsed : selectedCards.length, "/", cardLimit), heroCardBonus > 0 && React.createElement("span", {
    className: "shrink-0 flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-300/40 text-amber-200 whitespace-nowrap"
  }, React.createElement(Crown, {
    size: 8
  }), "+", heroCardBonus), kikiCardBonus > 0 && React.createElement("span", {
    className: "shrink-0 px-1.5 py-0.5 rounded-full bg-violet-500/20 border border-violet-300/40 text-violet-200 whitespace-nowrap"
  }, "応援+1"), soulCoordinationCardBonus > 0 && React.createElement("span", {
    "data-soul-coordination-bonus": true,
    className: "shrink-0 px-1.5 py-0.5 rounded-full bg-sky-500/20 border border-sky-300/40 text-sky-200 whitespace-nowrap"
  }, "魂格+1")), React.createElement("div", {
    className: "flex items-center gap-0.5 shrink-0 min-[360px]:gap-1.5"
  }, React.createElement("button", {
    "data-battle-view-button": true,
    onClick: () => setShowDeckInfo(true),
    className: `flex h-8 items-center gap-0.5 px-2 bg-white/[.035] rounded-[10px] border border-white/[.08] shadow-[inset_0_1px_0_rgba(255,255,255,.04)] active:scale-95${battleTutorialSpotClass('deckView')}`,
    "aria-label": "山札と手札を見る"
  }, React.createElement(Layers, {
    size: 10
  }), React.createElement("span", {
    className: "text-[11px]"
  }, "山札")), React.createElement("button", {
    onClick: useEmergency,
    disabled: isBusy || autoBattle || !battleTutorialAllowsEmergency,
    "aria-label": "緊急回復",
    title: "緊急回復",
    className: `shrink-0 flex h-8 w-[44px] flex-col items-center justify-center rounded-[10px] border border-blue-300/55 bg-blue-500/10 shadow-[inset_0_1px_0_rgba(255,255,255,.06),0_0_10px_rgba(59,130,246,.12)] leading-none active:scale-90 disabled:opacity-25${battleTutorialSpotClass('emergency')}`
  }, React.createElement(Activity, {
    size: 11,
    className: "text-blue-300"
  }), React.createElement("span", {
    className: "mt-0.5 text-[10px] font-black text-blue-50"
  }, "緊急")), React.createElement("div", {
    className: "shrink-0 flex flex-col gap-0.5"
  }, quickToRhythmButtonNode, quickToCardButtonNode), React.createElement("div", {
    className: "w-[44px] shrink-0 flex flex-col gap-0.5"
  }, React.createElement("button", {
    "data-battle-auto-button": true,
    type: "button",
    disabled: !!battleScenarioRef.current || battleTutorialStep != null,
    onClick: cycleBattleAuto,
    "aria-pressed": autoBattle,
    "aria-label": `AUTO ${autoRepeat ? '∞' : autoBattle ? 'ON' : 'OFF'}`,
    className: `h-8 w-full px-1 rounded-[10px] border font-black text-[10px] leading-tight active:scale-90 disabled:opacity-25 ${autoRepeat ? 'border-fuchsia-300 bg-fuchsia-500 text-slate-950 shadow-[0_0_12px_rgba(217,70,239,.65)]' : autoBattle ? 'border-cyan-300 bg-cyan-500 text-slate-950 shadow-[0_0_12px_rgba(34,211,238,.65)]' : 'border-white/[.12] bg-white/[.035] text-slate-300'}`
  }, React.createElement("span", {
    className: "block"
  }, "AUTO"), React.createElement("span", {
    className: "block text-[10px]"
  }, autoRepeat ? '∞' : autoBattle ? 'ON' : 'OFF')), battleScreenActive && isQuickMode(runMode) && autoRepeat === true && React.createElement("button", {
    type: "button",
    onClick: cycleEcoMode,
    "aria-label": `省エネ ${ecoMode === 'lite' ? '簡易' : ecoMode === 'ultra' ? '超' : 'OFF'}`,
    className: `min-h-[24px] w-full rounded-md border font-black text-[10px] leading-[9px] active:scale-90 ${ecoMode === 'lite' ? 'border-emerald-300 bg-emerald-700 text-emerald-50' : ecoMode === 'ultra' ? 'border-lime-200 bg-lime-500 text-slate-950' : 'border-slate-500 bg-slate-700 text-slate-200'}`
  }, React.createElement("span", {
    className: "block"
  }, "省エネ"), React.createElement("span", {
    className: "block"
  }, ecoMode === 'lite' ? '簡易' : ecoMode === 'ultra' ? '超' : 'OFF'))), (() => {
    const allAttackAssigned = selectedCards.filter(idx => cardNeedsMonster(hand[idx])).every(idx => cardAssignments[idx] != null);
    const discardCount = Array.isArray(tacticsUnits) && discardCards ? discardCards.length : 0;
    const canAct = !autoBattle && !isBusy && selectedCards.length + discardCount > 0 && pendingCard === null && allAttackAssigned && battleTutorialNeed !== 'skillPicker';
    const actionHint = canAct ? null : autoBattle || isBusy ? null : selectedCards.length + discardCount === 0 ? 'カードを選ぶ' : !allAttackAssigned ? '置き場所を選ぶ' : null;
    if (tacticsExTurnUsed && passTacticsTurn && selectedCards.length === 0 && discardCount === 0 && !autoBattle && !isBusy && pendingCard === null) {
      return React.createElement("button", {
        "data-tactics-ex-pass": true,
        onClick: () => passTacticsTurn(),
        className: `min-h-[44px] min-w-[96px] shrink-0 px-2 sm:px-5 rounded-[14px] font-black text-[11px] sm:text-[13px] whitespace-nowrap active:scale-90 flex items-center justify-center gap-1 border-2 border-black tracking-wide transition-all${battleTutorialSpotClass('action')} bg-fuchsia-200 text-black shadow-[0_0_15px_rgba(232,121,249,0.45)]`
      }, React.createElement(Play, {
        fill: "currentColor",
        size: 12
      }), " ターンを進める");
    }
    return React.createElement("button", {
      "data-battle-action": true,
      onClick: () => processTurn(),
      disabled: !canAct,
      className: `min-h-[44px] min-w-[96px] shrink-0 px-2 sm:px-5 rounded-full font-black text-[11px] sm:text-[13px] whitespace-nowrap active:scale-90 flex items-center justify-center gap-1 border-2 border-black tracking-wide transition-all${actionHint ? '' : ' uppercase'}${battleTutorialSpotClass('action')} ${canAct ? 'bg-white text-black shadow-[0_0_15px_rgba(255,255,255,0.4)]' : actionHint ? 'bg-slate-800 text-slate-300 border-white/20' : 'bg-slate-700 text-slate-500 opacity-50'}`
    }, React.createElement(Play, {
      fill: "currentColor",
      size: 12
    }), " ", actionHint || 'Action');
  })())), tacticsExTurnUsed && passTacticsTurn && selectedCards.length === 0 && !autoBattle && tacticsCardBlock && hand.length > 0 && (() => {
    const blocks = hand.map((c, i) => tacticsCardBlock(c, i));
    if (!blocks.every(b => b && !b.ok) || !blocks.some(b => b.kind === 'ex')) return null;
    return React.createElement("div", {
      "data-tactics-ex-turn-note": true,
      className: "pointer-events-none absolute left-1/2 top-0 z-20 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border border-fuchsia-300/60 bg-slate-950/95 px-3 py-1 text-[10px] font-black text-fuchsia-100 shadow-lg"
    }, "EXスキルを使ったので、このターンはカードを使えません →「ターンを進める」");
  })(), React.createElement("div", {
    className: `flex-1 flex gap-1 overflow-x-auto items-stretch scrollbar-hide px-1 pb-1 justify-center${battleTutorialCardTarget ? '' : battleTutorialSpotClass('cards')}`
  }, hand.map((c, i) => {
    const isSel = selectedCards.includes(i);
    const assignedSlot = cardAssignments[i];
    const curGuts = assignedSlot != null ? getCardGuts(c, assignedSlot) : getCardGuts(c, null);
    const requiredGuts = assignedSlot != null ? curGuts : pendingCardGuts(c);
    const remainingGuts = guts - selectedGutsListOnce().reduce((acc, [idx, g]) => acc + (idx === i ? 0 : g), 0);
    const cardBlock = tacticsCardBlock ? tacticsCardBlock(c, i) : null;
    const isSelectable = isSel || (cardBlock ? cardBlock.ok : remainingGuts >= requiredGuts && selectedCards.length < cardLimit);
    const isPending = pendingCard === i;
    const assignedMon = assignedSlot != null ? slots[assignedSlot] : null;
    const isDragging = dragState?.active && dragState?.cardIndex === i;
    const tutorialAllowed = battleTutorialCardAllowed(c);
    const tutorialTargeted = !!battleTutorialCardTarget && battleTutorialCardKind(c) === battleTutorialCardTarget;
    const cardArt = tacticsNewLayout && battleCardArtOn() ? battleCardArtOf(c) : null;
    const handCardButton = React.createElement("button", {
      "data-hand-card": i,
      "data-card-blocked-band": tacticsNewLayout && cardBlock && !cardBlock.ok && cardBlock.band && !isDragging ? 'true' : undefined,
      "data-card-art": cardArt ? cardArt.shape || 'std' : undefined,
      "data-card-plate": cardArt && cardArt.plate ? cardArt.color : undefined,
      "data-dragging-card": isDragging ? 'true' : undefined,
      "data-card-cost": requiredGuts,
      "data-card-type": c.type,
      "data-card-usable": isSelectable ? 'true' : 'false',
      "data-card-block": cardBlock && !cardBlock.ok ? cardBlock.kind : undefined,
      onPointerDown: e => {
        if (isBusy || autoBattleRef.current || !tutorialAllowed) return;
        const pt = e.touches ? e.touches[0] : e;
        cardDragActiveRef.current = false;
        const el0 = e.currentTarget,
          w0 = el0 && el0.offsetWidth > 0 ? el0.offsetWidth : null,
          h0 = el0 && el0.offsetHeight > 0 ? el0.offsetHeight : null;
        setDragState({
          cardIndex: i,
          x: pt.clientX,
          y: pt.clientY,
          active: false,
          card: c,
          w: w0,
          h: h0
        });
      },
      style: {
        ...(cardArt && cardArt.plate ? {
          '--mh-plate': `url("${cardArt.plate}")`
        } : {}),
        ...(cardArt && cardArt.rule ? {
          '--mh-name-rule': `url("${cardArt.rule}")`
        } : {}),
        ...(isDragging ? {
          touchAction: 'none',
          position: 'fixed',
          left: dragState.x,
          top: dragState.y,
          transform: cardArt ? 'translate(-50%,-50%) rotate(-3deg) scale(1.2949,1.242)' : 'translate(-50%,-50%) rotate(-3deg) scale(1.15)',
          zIndex: 70000,
          width: dragState.w ? `${dragState.w}px` : '72px',
          ...(dragState.h ? {
            height: `${dragState.h}px`
          } : {}),
          pointerEvents: 'none',
          transition: 'none',
          filter: 'drop-shadow(0 12px 18px rgba(0,0,0,0.65))'
        } : {
          touchAction: 'none',
          boxShadow: tacticsNewLayout ? `${(TYPE_INLINE_STYLE[c.type] || {}).borderColor ? `0 -2px 10px ${(TYPE_INLINE_STYLE[c.type] || {}).borderColor}45, ` : ''}inset 0 1px 0 rgba(255,255,255,.08), 0 5px 12px rgba(0,0,0,.24)` : `${(TYPE_INLINE_STYLE[c.type] || {}).borderColor ? `0 0 12px ${(TYPE_INLINE_STYLE[c.type] || {}).borderColor}70, ` : ''}inset 0 1px 0 rgba(255,255,255,.34), inset 0 -10px 16px rgba(0,0,0,.30), 0 4px 10px rgba(0,0,0,.5)`
        }),
        ...(TYPE_INLINE_STYLE[c.type] || {})
      },
      className: `relative w-full ${tacticsNewLayout ? 'rounded-[12px] border' : 'rounded-xl border-2'} p-1 flex flex-col items-center justify-between bg-gradient-to-b ${TYPE_COLORS[c.type]} ${isDragging ? 'ring-4 ring-white shadow-[0_0_24px_rgba(255,255,255,0.6)]' : isSel ? 'transition-all -translate-y-1.5 ring-2 ring-cyan-300 z-20 scale-[1.03] opacity-90 saturate-[0.95] shadow-[0_0_16px_rgba(103,232,249,0.45)]' : 'transition-all opacity-90'} ${isPending ? 'ring-4 ring-yellow-400 animate-pulse shadow-[0_0_20px_rgba(250,204,21,0.7)]' : ''} ${!isSelectable && !isSel && !isDragging ? 'grayscale opacity-50' : ''}${tutorialTargeted ? ' is-battle-tutorial-spot' : ''}${battleTutorialCardTarget && !tutorialTargeted ? ' grayscale opacity-25' : ''}`
    }, tacticsNewLayout && !cardArt && React.createElement(React.Fragment, null, React.createElement("span", {
      "aria-hidden": "true",
      "data-card-pattern": tacticsCardGenre && tacticsCardGenre(c) || ''
    }), React.createElement("span", {
      "aria-hidden": "true",
      "data-card-shine": true
    }), React.createElement("span", {
      "aria-hidden": "true",
      "data-card-frame": true
    }), React.createElement("span", {
      "data-card-gem": true,
      "aria-label": `消費ガッツ ${curGuts}`
    }, curGuts)), cardArt && React.createElement(React.Fragment, null, React.createElement("img", {
      "aria-hidden": "true",
      "data-card-art-frame": true,
      src: cardArt.frame,
      alt: "",
      draggable: false,
      className: "mh-card-art-frame"
    }), React.createElement("span", {
      "data-card-gem": true,
      "data-card-art-gem": true,
      "aria-label": `消費ガッツ ${curGuts}`,
      className: "mh-card-art-gem"
    }, curGuts), cardArt.mark && React.createElement("img", {
      "aria-hidden": "true",
      "data-card-art-mark": true,
      src: cardArt.mark,
      alt: "",
      draggable: false,
      className: "mh-card-art-mark"
    }), !cardArt.mark && React.createElement("span", {
      "aria-hidden": "true",
      "data-card-art-icon": true,
      className: "mh-card-art-icon"
    }, cardIconNode(c.icon, 26, c.id)), cardArt.roman && React.createElement("span", {
      "data-card-art-roman": cardArt.roman,
      className: "mh-card-art-roman"
    }, cardArt.roman)), discardCards && discardCards.includes(i) && React.createElement("div", {
      "data-card-discard": true,
      className: "absolute inset-0 z-30 flex items-center justify-center rounded-[inherit] bg-black/60 text-[12px] font-black text-amber-200"
    }, "捨てる"), isSel && !assignedMon && React.createElement("div", {
      className: `absolute top-0.5 ${tacticsNewLayout ? 'right-0.5' : 'left-0.5'} z-30 w-5 h-5 rounded-full bg-cyan-400 border-2 border-white flex items-center justify-center shadow-lg`
    }, React.createElement(Check, {
      size: 10,
      className: "text-white",
      strokeWidth: 4
    })), assignedMon && React.createElement("div", {
      className: "absolute top-0.5 right-0.5 z-30 w-5 h-5 rounded-full bg-indigo-600 border-2 border-white flex items-center justify-center overflow-hidden shadow-lg"
    }, assignedMon.imgUrl ? React.createElement("img", {
      src: assignedMon.imgUrl,
      alt: "",
      className: "w-full h-full object-contain"
    }) : React.createElement("span", {
      className: "text-[10px]"
    }, assignedMon.emoji)), tacticsHateOn && (() => {
      const lv = tacticsHateCardLevel(c, assignedMon?.id || (Number.isInteger(c.ownerSlotIdx) ? slots[c.ownerSlotIdx]?.id : null) || null);
      return lv > 0 ? React.createElement("span", {
        "data-card-hate": lv,
        "aria-label": `使うと狙われやすさ ${TACTICS_HATE_LEVEL_LABELS[lv]}`,
        title: `使うと🔥 ${TACTICS_HATE_LEVEL_LABELS[lv]}`,
        className: "pointer-events-none absolute bottom-[3px] left-1/2 z-30 flex -translate-x-1/2 items-center rounded-full border border-orange-300/60 bg-black/70 px-1 py-px text-[8px] leading-[10px] tracking-[-0.15em] shadow-[0_0_6px_rgba(249,115,22,.55)]"
      }, Array.from({
        length: lv
      }, (_, k) => React.createElement("span", {
        key: k,
        "aria-hidden": "true"
      }, "🔥"))) : null;
    })(), React.createElement("div", {
      "data-decoration": true,
      className: "flex shrink-0 items-center justify-center rounded-[11px] border border-white/[.16] bg-black/20",
      style: {
        marginTop: HAND_CARD_FIT.iconTop,
        width: HAND_CARD_FIT.icon,
        height: HAND_CARD_FIT.icon,
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,.25), inset 0 -4px 8px rgba(0,0,0,.35)'
      }
    }, cardIconNode(c.icon, 26, c.id)), React.createElement("div", {
      className: "w-full text-center flex flex-col justify-end gap-0.5",
      style: {
        containerType: 'inline-size'
      }
    }, React.createElement("div", {
      "data-card-name": true,
      className: "text-[11px] font-black leading-[13px] w-full whitespace-normal flex items-center justify-center overflow-hidden px-0 text-center",
      style: {
        height: tacticsNewLayout ? HAND_CARD_FIT.nameRich : HAND_CARD_FIT.name,
        ...handCardNameFit(c.name, tacticsNewLayout ? HAND_CARD_FIT.nameRich : HAND_CARD_FIT.name)
      }
    }, tacticsNewLayout ? React.createElement("span", {
      "data-card-name-text": true,
      "data-card-name-band": true
    }, c.name) : cardArt ? React.createElement("span", {
      "data-card-name-text": true,
      style: battleCardNameFit(c.name)
    }, battleCardNameLines(c.name).map((l, k) => React.createElement(React.Fragment, {
      key: k
    }, k > 0 && React.createElement("br", null), l))) : c.name), (() => {
      const genre = tacticsCardGenre ? tacticsCardGenre(c) : null;
      const scope = tacticsCardScope ? tacticsCardScope(c) : null;
      const text = genre ? scope && scope !== '敵へ' ? `${genre}・${scope}` : genre : '';
      if (tacticsNewLayout) return null;
      return text ? React.createElement("div", {
        "data-card-genre": genre,
        "data-card-scope": scope || undefined,
        className: "w-full truncate rounded-[5px] bg-black/30 px-0.5 text-[10px] font-black leading-[12px] text-white/85"
      }, text) : null;
    })(), tacticsNewLayout ? (() => {
      const genre = tacticsCardGenre ? tacticsCardGenre(c) : null;
      const scope = tacticsCardScope ? tacticsCardScope(c) : null;
      const text = genre ? scope && scope !== '敵へ' ? `${genre}・${scope}` : genre : '';
      const label = text ? React.createElement("div", {
        "data-card-genre": genre,
        "data-card-scope": scope || undefined,
        "aria-label": text,
        className: "w-full overflow-hidden whitespace-nowrap rounded-[5px] bg-black/35 px-0 text-[10px] font-black leading-[12px] tracking-[-0.04em] text-white/85"
      }, genre, scope && scope !== '敵へ' ? React.createElement("span", {
        className: "ml-[2px] text-white/70"
      }, scope) : null) : null;
      return ['atk', 'range_atk', 'unique'].includes(c.type) ? React.createElement("div", {
        role: "button",
        "aria-label": `${c.name}の技を変える`,
        "data-skill-change": i,
        onClick: ev => {
          ev.stopPropagation();
          if (isBusy || autoBattleRef.current || Date.now() <= suppressCardClickRef.current) return;
          setSkillPicker({
            handIndex: i
          });
        },
        style: {
          height: HAND_CARD_FIT.skill
        },
        className: `flex w-full shrink-0 flex-col items-stretch justify-between gap-px rounded-[7px] border border-white/60 bg-white/[.14] p-[2px] text-white shadow-[inset_0_1px_0_rgba(255,255,255,.25),0_0_6px_rgba(255,255,255,.12)] active:scale-95 active:bg-white/30${battleTutorialNeedCard && tutorialTargeted ? ' is-battle-tutorial-spot' : ''}`
      }, React.createElement("span", {
        className: "flex items-center justify-center gap-0.5 whitespace-nowrap pt-px text-[10px] font-black leading-none"
      }, React.createElement("span", {
        "aria-hidden": "true"
      }, "⇄"), React.createElement("span", {
        className: "shrink-0"
      }, "技変更")), label) : React.createElement("div", {
        "data-skill-change-spacer": true,
        style: {
          height: HAND_CARD_FIT.skill
        },
        className: "flex w-full shrink-0 flex-col justify-end rounded-[7px] border border-transparent p-[2px] pointer-events-none"
      }, label);
    })() : ['atk', 'range_atk', 'unique'].includes(c.type) ? React.createElement("div", {
      role: "button",
      "aria-label": `${c.name}の技を変える`,
      "data-skill-change": i,
      onClick: ev => {
        ev.stopPropagation();
        if (isBusy || autoBattleRef.current || Date.now() <= suppressCardClickRef.current) return;
        setSkillPicker({
          handIndex: i
        });
      },
      className: `flex w-full shrink-0 flex-col overflow-hidden rounded-[7px] border border-white/60 bg-white/[.12] shadow-[inset_0_1px_0_rgba(255,255,255,.25),0_0_6px_rgba(255,255,255,.12)] active:scale-95 active:bg-white/30${battleTutorialNeedCard && tutorialTargeted ? ' is-battle-tutorial-spot' : ''}`
    }, React.createElement("div", {
      style: {
        height: HAND_CARD_FIT.band
      },
      className: "flex shrink-0 items-center justify-center gap-0.5 whitespace-nowrap text-[10px] font-black leading-none text-white"
    }, React.createElement("span", {
      "aria-hidden": "true"
    }, "⇄"), React.createElement("span", {
      className: "shrink-0"
    }, "技変更")), React.createElement("div", {
      className: "text-[10px] font-black bg-black/30 text-white rounded-[5px] flex items-center justify-center gap-0.5",
      style: {
        paddingTop: HAND_CARD_FIT.gutsPad,
        paddingBottom: HAND_CARD_FIT.gutsPad
      }
    }, React.createElement(Zap, {
      size: 9
    }), curGuts)) : React.createElement("div", {
      className: "text-[10px] font-black bg-black/30 text-white rounded-[6px] flex items-center justify-center gap-0.5",
      style: {
        paddingTop: HAND_CARD_FIT.gutsPad,
        paddingBottom: HAND_CARD_FIT.gutsPad
      }
    }, React.createElement(Zap, {
      size: 9
    }), curGuts)));
    return React.createElement("div", {
      key: c.uid,
      className: "relative flex-1 min-w-0 max-w-[20%] flex"
    }, isDragging && Array.isArray(tacticsUnits) && React.createElement(TacticsDiscardZones, {
      full: actionUsed - (isSel ? 1 : 0) >= cardLimit,
      used: actionUsed,
      limit: cardLimit
    }), isDragging ? ReactDOM.createPortal(React.createElement("div", {
      "data-drag-card-layer": true,
      "data-tactics-look": tacticsNewLayout ? liteBattleView || ecoBattleView || idleMotionOff ? 'calm' : 'rich' : undefined
    }, handCardButton), document.body) : handCardButton, isDragging && React.createElement("div", {
      "data-tactics-drag-card-placeholder": true,
      className: "absolute inset-0 z-10 pointer-events-none rounded-[12px] border border-white/25 bg-slate-900/95"
    }), cardBlock && !cardBlock.ok && cardBlock.short && !isDragging && React.createElement("div", {
      "data-tactics-card-block": cardBlock.short,
      "data-tactics-card-block-band": tacticsNewLayout && cardBlock.band ? cardBlock.band : undefined,
      style: tacticsNewLayout ? cardBlock.band ? {
        top: '3px'
      } : {
        top: `calc(4px + ${HAND_CARD_FIT.iconTop} + ${HAND_CARD_FIT.icon} - 15px)`
      } : undefined,
      className: `pointer-events-none absolute inset-x-0.5 ${tacticsNewLayout ? '' : 'top-1'} z-30 rounded-md border border-rose-200 bg-rose-600 px-0.5 py-0.5 text-center ${tacticsNewLayout ? 'text-[10px] leading-[12px] [overflow-wrap:anywhere]' : 'text-[8px] leading-tight'} font-black text-white shadow-[0_2px_8px_rgba(0,0,0,.85)]`
    }, tacticsNewLayout && cardBlock.band ? /\s/.test(cardBlock.band) ? React.createElement("span", {
      className: "block min-w-0"
    }, React.createElement("span", {
      className: "block truncate"
    }, cardBlock.band.split(/\s/)[0]), React.createElement("span", {
      className: "block whitespace-nowrap"
    }, cardBlock.band.split(/\s/).slice(1).join(' '))) : cardBlock.band : cardBlock.short));
  })))), exPanel && ReactDOM.createPortal(React.createElement("div", {
    "data-tactics-ex-panel": exPanel.slot,
    role: "dialog",
    "aria-modal": "true",
    "aria-label": `${exPanel.monName}のEXスキル`,
    className: "fixed inset-0 z-[70000] flex items-center justify-center bg-black/70 px-4",
    style: {
      paddingTop: 'calc(1rem + env(safe-area-inset-top))',
      paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))'
    },
    onClick: () => setExPanelSlot(null)
  }, React.createElement("div", {
    "data-tactics-ex-card": true,
    className: "w-full max-w-[340px] rounded-3xl border-2 border-fuchsia-400/60 bg-slate-900 px-4 py-3 shadow-2xl text-white",
    style: {
      maxHeight: '100%',
      overflowY: 'auto'
    },
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    "data-unit-detail-tabs": true,
    className: "mb-2 grid grid-cols-2 gap-1 rounded-xl bg-black/40 p-1"
  }, [['ex', 'EXスキル'], ['status', '能力・効果']].map(([id, label]) => React.createElement("button", {
    key: id,
    type: "button",
    "data-unit-detail-tab": id,
    "aria-pressed": exTab === id,
    onClick: () => setExTab(id),
    className: `min-h-[34px] rounded-lg text-[12px] font-black active:scale-95 ${exTab === id ? 'bg-fuchsia-600 text-white' : 'text-slate-300'}`
  }, label))), exTab === 'status' ? React.createElement("div", {
    "data-tactics-unit-detail": exPanel.slot
  }, React.createElement("div", {
    className: "mb-2 break-words text-[16px] font-black leading-tight"
  }, exPanel.monName), typeof battleUnitStatusOf === 'function' && React.createElement(BattleUnitDetailBody, {
    side: "ally",
    status: battleUnitStatusOf(exPanel.slot),
    chips: battleBuffChips(),
    marks: allyStackCounts[exPanel.slot],
    exEffects: slotEffectsOf(exPanel.slot)
  }), React.createElement("button", {
    type: "button",
    "data-tactics-ex-close": true,
    onClick: () => setExPanelSlot(null),
    className: "mt-3 min-h-[44px] w-full rounded-xl border border-white/20 bg-slate-800 text-[13px] font-black text-slate-200 active:scale-95"
  }, "閉じる")) : React.createElement(React.Fragment, null, React.createElement("div", {
    className: "flex items-center gap-2"
  }, React.createElement("span", {
    className: "shrink-0 rounded-md bg-fuchsia-600 px-1.5 py-0.5 text-[10px] font-black leading-none"
  }, "EX"), React.createElement("span", {
    "data-tactics-ex-mon": true,
    className: "min-w-0 truncate text-[12px] font-black text-slate-300"
  }, exPanel.monName), !exPanel.implemented && React.createElement("span", {
    "data-tactics-ex-dev": true,
    className: "ml-auto shrink-0 rounded-full border border-amber-300/60 bg-amber-900/60 px-2 py-0.5 text-[10px] font-black text-amber-100"
  }, "開発中")), React.createElement("div", {
    "data-tactics-ex-name": true,
    className: "mt-1 text-[18px] font-black leading-tight text-fuchsia-100"
  }, exPanel.def.name), exPanel.stateText && React.createElement("span", {
    "data-tactics-ex-state-pill": exPanel.stateText.kind,
    className: `mt-1 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-black leading-none ${exPanel.stateText.kind === 'on' ? 'bg-fuchsia-600 text-white ring-1 ring-fuchsia-200' : exPanel.stateText.kind === 'ready' ? 'bg-emerald-700/70 text-emerald-100 ring-1 ring-emerald-300/60' : 'bg-slate-700 text-slate-300 ring-1 ring-white/10'}`
  }, exPanel.stateText.text), React.createElement("div", {
    "data-tactics-ex-desc": true,
    className: "mt-1.5 text-[12px] font-bold text-slate-200"
  }, React.createElement(ExDescText, {
    text: exPanel.def.desc
  })), !exPanel.implemented && React.createElement("p", {
    className: "mt-1.5 rounded-lg border border-amber-300/40 bg-amber-950/50 px-2 py-1.5 text-[11px] font-bold leading-snug text-amber-100"
  }, "効果はまだ入っていません。使うと回数と「他のカードと一緒に使えるか」の決まりだけが動きます。"), (exPanel.remainText || exPanel.styleLabel || exPanel.active || (exPanel.statusLines || []).length > 0 || exPanel.stats && exPanel.stats.changed) && React.createElement("dl", {
    "data-tactics-ex-now": true,
    className: "mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-xl border-2 border-fuchsia-400/60 bg-fuchsia-950/40 px-3 py-2 text-[12px] shadow-[0_0_12px_rgba(217,70,239,.25)]"
  }, React.createElement("dt", {
    className: "col-span-2 text-[10px] font-black tracking-widest text-fuchsia-300"
  }, "いまの効果"), exPanel.remainText && React.createElement(React.Fragment, null, React.createElement("dt", {
    className: "font-bold text-fuchsia-200/70"
  }, "残り"), React.createElement("dd", {
    "data-tactics-ex-remain": true,
    className: "font-black text-fuchsia-200"
  }, exPanel.remainText)), exPanel.styleLabel && React.createElement(React.Fragment, null, React.createElement("dt", {
    className: "font-bold text-fuchsia-200/70"
  }, "いま"), React.createElement("dd", {
    "data-tactics-ex-style": true,
    className: "font-black text-fuchsia-200"
  }, exPanel.styleLabel)), (exPanel.statusLines || []).map((t, i) => React.createElement(React.Fragment, {
    key: i
  }, React.createElement("dt", {
    className: "font-bold text-fuchsia-200/70"
  }, "いまの状態"), React.createElement("dd", {
    "data-tactics-ex-status": true,
    className: "font-black text-fuchsia-200"
  }, t))), exPanel.stats && exPanel.stats.changed && React.createElement(React.Fragment, null, React.createElement("dt", {
    className: "font-bold text-fuchsia-200/70"
  }, "ちから／丈夫さ"), React.createElement("dd", {
    "data-tactics-ex-stats": true,
    className: `font-black ${exPanel.stats.changed ? 'text-fuchsia-200' : 'text-white'}`
  }, exPanel.stats.atk, "／", exPanel.stats.def, exPanel.stats.changed ? '（EXで変化中）' : ''))), React.createElement("dl", {
    className: "mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[12px]"
  }, React.createElement("dt", {
    className: "font-bold text-slate-400"
  }, "使える回数"), React.createElement("dd", {
    "data-tactics-ex-uses": true,
    className: "font-black text-white"
  }, exPanel.remaining.unlimited ? '無制限' : `残り ${exPanel.remaining.left} / ${exPanel.remaining.max}（${exPanel.def.usesPerWave ? 'このWAVE' : 'このラン'}）`), React.createElement("dt", {
    className: "font-bold text-slate-400"
  }, "カード"), React.createElement("dd", {
    "data-tactics-ex-with-cards": exPanel.def.withCards ? 'yes' : 'no',
    className: "font-black text-white"
  }, exPanel.def.withCards ? '同じターンにこのモンスターも通常カードを使える' : '使ったターン、このモンスターはカードを使えない（ほかのモンスターは使える）'), tacticsHateOn && (() => {
    const lv = tacticsHateExLevel(exPanel.def.effect, slots[exPanel.slot]?.id || null);
    return lv > 0 ? React.createElement(React.Fragment, null, React.createElement("dt", {
      className: "font-bold text-slate-400"
    }, "狙われやすさ"), React.createElement("dd", {
      "data-tactics-ex-hate": lv,
      className: "font-black text-orange-200"
    }, "使うと", '🔥'.repeat(lv), " ", TACTICS_HATE_LEVEL_LABELS[lv])) : null;
  })(), exPanel.durationText && React.createElement(React.Fragment, null, React.createElement("dt", {
    className: "font-bold text-slate-400"
  }, "効果時間"), React.createElement("dd", {
    className: "font-black text-white"
  }, exPanel.durationText)), exPanel.def.conditionText && React.createElement(React.Fragment, null, React.createElement("dt", {
    className: "font-bold text-slate-400"
  }, "条件"), React.createElement("dd", {
    className: "font-black text-white"
  }, exPanel.def.conditionText)), exPanel.stats && !exPanel.stats.changed && React.createElement(React.Fragment, null, React.createElement("dt", {
    className: "font-bold text-slate-400"
  }, "ちから／丈夫さ"), React.createElement("dd", {
    "data-tactics-ex-stats": true,
    className: "font-black text-white"
  }, exPanel.stats.atk, "／", exPanel.stats.def))), !exPanel.check.ok && React.createElement("p", {
    "data-tactics-ex-why": true,
    className: "mt-2 text-[11px] font-bold leading-snug text-rose-200"
  }, exPanel.check.reason), exChoosing && exPanel.targetOptions ? React.createElement("div", {
    "data-tactics-ex-choices": true,
    className: "mt-3 flex flex-col gap-1.5"
  }, React.createElement("div", {
    className: "text-[11px] font-black text-slate-300"
  }, "だれに使う？"), exPanel.targetOptions.map(t => React.createElement("button", {
    key: t.slot,
    type: "button",
    "data-tactics-ex-target": t.slot,
    "data-tactics-ex-target-downed": t.downed ? 'yes' : 'no',
    disabled: !exPanel.check.ok,
    onClick: () => {
      if (activateTacticsEx && activateTacticsEx(exPanel.slot, t.slot)) setExPanelSlot(null);
    },
    className: `min-h-[44px] rounded-xl border-2 px-3 py-1.5 text-left active:scale-95 ${t.downed ? 'border-rose-300 bg-rose-900/60 text-white' : 'border-fuchsia-300 bg-fuchsia-900/60 text-white'}`
  }, React.createElement("span", {
    className: "block text-[13px] font-black"
  }, t.name, t.downed ? '（ダウン中）' : ''), React.createElement("span", {
    className: "block text-[10px] font-bold leading-snug opacity-80"
  }, "ライフ ", t.hp.toLocaleString(), " / ", t.maxHp.toLocaleString()))), React.createElement("button", {
    type: "button",
    "data-tactics-ex-choice-back": true,
    onClick: () => setExChoosing(false),
    className: "min-h-[40px] rounded-xl border border-white/20 bg-slate-800 text-[12px] font-black text-slate-200 active:scale-95"
  }, "戻る")) : exChoosing && exPanel.styleOptions ? React.createElement("div", {
    "data-tactics-ex-choices": true,
    className: "mt-3 flex flex-col gap-1.5"
  }, React.createElement("div", {
    className: "text-[11px] font-black text-slate-300"
  }, "どのスタイルにする？"), exPanel.styleOptions.map(st => React.createElement("button", {
    key: st.id,
    type: "button",
    "data-tactics-ex-choice": st.id,
    disabled: st.current || !exPanel.check.ok,
    onClick: () => {
      if (activateTacticsEx && activateTacticsEx(exPanel.slot, st.id)) setExPanelSlot(null);
    },
    className: `min-h-[44px] rounded-xl border-2 px-3 py-1.5 text-left active:scale-95 ${st.current ? 'border-slate-600 bg-slate-800 text-slate-500' : 'border-fuchsia-300 bg-fuchsia-900/60 text-white'}`
  }, React.createElement("span", {
    className: "block text-[13px] font-black"
  }, st.label, st.current ? '（いまのスタイル）' : ''), React.createElement("span", {
    className: "block text-[10px] font-bold leading-snug opacity-80"
  }, helpWrap(st.desc)))), React.createElement("button", {
    type: "button",
    "data-tactics-ex-choice-back": true,
    onClick: () => setExChoosing(false),
    className: "min-h-[40px] rounded-xl border border-white/20 bg-slate-800 text-[12px] font-black text-slate-200 active:scale-95"
  }, "戻る")) : React.createElement("div", {
    className: "mt-3 flex gap-2"
  }, React.createElement("button", {
    type: "button",
    "data-tactics-ex-close": true,
    onClick: () => setExPanelSlot(null),
    className: "min-h-[44px] flex-1 rounded-xl border border-white/20 bg-slate-800 text-[13px] font-black text-slate-200 active:scale-95"
  }, "閉じる"), React.createElement("button", {
    type: "button",
    "data-tactics-ex-use": true,
    disabled: !exPanel.check.ok,
    onClick: () => {
      if (exPanel.styleOptions || exPanel.targetOptions) {
        setExChoosing(true);
        return;
      }
      if (activateTacticsEx && activateTacticsEx(exPanel.slot)) setExPanelSlot(null);
    },
    className: `min-h-[44px] flex-[2] rounded-xl border-2 text-[14px] font-black active:scale-95 ${exPanel.check.ok ? 'border-fuchsia-300 bg-fuchsia-600 text-white shadow-[0_0_14px_rgba(217,70,239,.5)]' : 'border-slate-600 bg-slate-800 text-slate-500'}`
  }, "EXスキルを使用"))))), document.body), unitDetail && (unitDetail.side === 'enemy' ? React.createElement(BattleUnitDetailPanel, {
    side: "enemy",
    status: typeof battleEnemyStatus === 'function' ? battleEnemyStatus() : null,
    debuffs: enemyDebuffs,
    onClose: () => setUnitDetail(null)
  }) : React.createElement(BattleUnitDetailPanel, {
    side: "ally",
    status: typeof battleUnitStatusOf === 'function' ? battleUnitStatusOf(unitDetail.slot) : null,
    chips: battleBuffChips(),
    marks: allyStackCounts[unitDetail.slot],
    exEffects: slotEffectsOf(unitDetail.slot),
    onClose: () => setUnitDetail(null)
  })), showBattleMenu && ReactDOM.createPortal(React.createElement("div", {
    className: "fixed inset-0 z-[70000] flex items-start justify-end bg-black/70 p-2",
    onClick: () => setShowBattleMenu(false)
  }, React.createElement("div", {
    "data-battle-menu": true,
    className: "mt-11 flex w-[190px] flex-col gap-1.5 rounded-2xl border border-white/20 bg-slate-900 p-2 shadow-2xl",
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    className: "px-1 text-[9px] font-black uppercase tracking-[0.2em] text-slate-400"
  }, "設定"), React.createElement("button", {
    "data-auto-bgm-button": true,
    type: "button",
    onClick: () => {
      setShowBattleMenu(false);
      setShowAutoBgmPicker(true);
    },
    className: "flex min-h-[40px] items-center gap-2 rounded-lg border border-indigo-400/50 bg-indigo-950/60 px-2 text-[12px] font-black text-indigo-100 active:scale-95"
  }, React.createElement("span", {
    className: "text-[14px] leading-none"
  }, "🎵"), "BGM・音量"), React.createElement("button", {
    type: "button",
    onClick: () => {
      setShowBattleMenu(false);
      openHelp();
    },
    className: "flex min-h-[40px] items-center gap-2 rounded-lg border border-emerald-400/50 bg-emerald-950/60 px-2 text-[12px] font-black text-emerald-100 active:scale-95"
  }, React.createElement(HelpCircle, {
    size: 14
  }), "ヘルプ"), React.createElement("button", {
    "data-battle-quit": true,
    type: "button",
    disabled: !!battleTutorial,
    onClick: () => {
      setShowBattleMenu(false);
      setShowQuitConfirm(true);
    },
    className: "flex min-h-[40px] items-center gap-2 rounded-lg border border-red-400/50 bg-red-950/60 px-2 text-[12px] font-black text-red-100 active:scale-95 disabled:opacity-30"
  }, React.createElement(Flag, {
    size: 14
  }), "あきらめる"), React.createElement("button", {
    type: "button",
    onClick: () => setShowBattleMenu(false),
    className: "min-h-[36px] rounded-lg border border-white/15 bg-slate-800 text-[11px] font-black text-slate-300 active:scale-95"
  }, "閉じる"))), document.body));
}
function UltimateDistanceBreakReveal({
  difficulty,
  extremeDifficulty,
  extremeRunRef,
  runMode,
  ultimateDistanceBreakLevels,
  ultimateDistanceBreakReveal
}) {
  return React.createElement("div", {
    "data-ultimate-distance-break-reveal": true,
    "data-distance-break-overwrite": ultimateDistanceBreakReveal.level >= 2 ? 'true' : undefined,
    className: "fixed inset-0 flex items-center justify-center p-5 text-center",
    style: {
      zIndex: 91000,
      background: ultimateDistanceBreakReveal.level >= 2 ? 'radial-gradient(circle,rgba(69,10,10,.9),rgba(0,0,0,.99))' : 'radial-gradient(circle,rgba(127,29,29,.72),rgba(2,6,23,.97))'
    },
    role: "dialog",
    "aria-modal": "true",
    "aria-label": "距離弱体化発動"
  }, React.createElement("div", {
    className: `w-full max-w-xs rounded-3xl border-2 border-red-300 px-5 py-7 ${ultimateDistanceBreakReveal.level >= 2 ? 'bg-black/95 shadow-[0_0_64px_rgba(220,38,38,.9)]' : 'bg-purple-950/95 shadow-[0_0_48px_rgba(239,68,68,.65)]'}`,
    style: {
      animation: 'mhExtremeRuleIn .38s ease-out'
    }
  }, React.createElement("div", {
    className: "text-xs font-black tracking-[.24em] text-amber-300"
  }, specialRuleDifficultyForRun(runMode, difficulty, extremeRunRef.current, extremeDifficulty) || ULTIMATE_SETTING.id), React.createElement("div", {
    className: "mt-2 text-2xl font-black italic tracking-wider text-red-100"
  }, ultimateDistanceBreakReveal.level >= 2 ? 'DISTANCE BREAK OVERWRITE' : 'DISTANCE BREAK'), React.createElement("div", {
    className: "mt-5 text-xl font-black text-white"
  }, RANGE_LABELS[ultimateDistanceBreakReveal.distance], "距離 BREAK Lv", ultimateDistanceBreakReveal.level), React.createElement("div", {
    className: "mt-2 rounded-xl border border-red-300/50 bg-black/40 py-2 text-sm font-black text-red-200"
  }, "与ダメージ ", 100 * 0.5 ** ultimateDistanceBreakReveal.level, "%"), React.createElement("div", {
    className: "mt-4 border-t border-red-300/20 pt-3 text-[10px] text-purple-100"
  }, React.createElement("span", {
    className: "font-black text-slate-400"
  }, "現在のBREAK："), React.createElement("br", null), React.createElement("span", {
    className: "font-black"
  }, ultimateDistanceBreakLevels.map((level, index) => level > 0 ? `${RANGE_LABELS[index]} Lv${level}` : null).filter(Boolean).join(' / ') || 'なし'))));
}
const COCYTUS_REVIVE_TIER = Object.freeze({
  durahan: 1,
  moo1: 2,
  moo2: 3
});
const COCYTUS_REVIVE_FX_MS = 3000;
const COCYTUS_REVIVE_CSS = `
@keyframes mhIceFrost{0%{opacity:0}35%{opacity:1}100%{opacity:1}}
@keyframes mhIceBlock{0%{opacity:0;transform:translate(-50%,-50%) scale(.6)}30%{opacity:1;transform:translate(-50%,-50%) scale(1.04)}45%{transform:translate(-50%,-50%) scale(1)}100%{opacity:1;transform:translate(-50%,-50%) scale(1)}}
@keyframes mhIceFlash{0%{opacity:0}15%{opacity:1}100%{opacity:0}}
@keyframes mhIceRing{0%{opacity:.95;transform:translate(-50%,-50%) scale(.3)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.7)}}
@keyframes mhIceShard{0%{opacity:1;transform:translate(0,0) rotate(0)}100%{opacity:0;transform:translate(var(--dx),var(--dy)) rotate(var(--rot))}}
@keyframes mhIceWord{0%{opacity:0;transform:translateX(-50%) rotate(-5deg) scale(2.1)}20%{opacity:1;transform:translateX(-50%) rotate(-5deg) scale(.95)}30%{transform:translateX(-50%) rotate(-5deg) scale(1)}80%{opacity:1}100%{opacity:0}}
@keyframes mhIceAura{0%{opacity:0;transform:translate(-50%,-50%) scale(.7)}40%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:1;transform:translate(-50%,-50%) scale(1.05)}}
@keyframes mhIceBand{0%{opacity:0;transform:translateX(-30%)}15%{opacity:1;transform:translateX(0)}100%{opacity:1;transform:translateX(0)}}
`;
const REVIVE_FX_LOOK = Object.freeze({
  COCYTUS: Object.freeze({
    icon: '❄',
    frost: '165,243,252',
    block: 'linear-gradient(135deg,rgba(236,254,255,.55),rgba(103,232,249,.25) 45%,rgba(14,116,144,.35))',
    blockEdge: 'rgba(207,250,254,.9)',
    blockGlow: '0 0 30px rgba(103,232,249,.9),inset 0 0 30px rgba(255,255,255,.6)',
    sfx: '……ピキ…ピキキ…',
    sfxColor: '#ecfeff',
    sfxStroke: '#0e7490',
    sfxGlow: '#22d3ee',
    flash: t => `radial-gradient(circle at 50% 30%,rgba(255,255,255,.97),rgba(165,243,252,${.6 + t * .1}) ${25 + t * 5}%,rgba(8,47,73,${.3 + t * .15}) 80%)`,
    rings: ['rgba(103,232,249,.95)', 'rgba(255,255,255,.9)', 'rgba(250,204,21,.85)'],
    shard: 'linear-gradient(135deg,#ffffff,#a5f3fc 50%,#0891b2)',
    shardGlow: '#67e8f9',
    word: ['FROZEN', 'BREAK!!'],
    bigWord: ['ABSOLUTE', 'ZERO!!'],
    wordStroke: '#0e7490',
    wordGlow: '0 0 18px #22d3ee,0 0 40px #0891b2',
    wordColor: '#fff',
    band: 'linear-gradient(90deg,rgba(8,47,73,.97),rgba(14,116,144,.97) 50%,rgba(8,47,73,.97))',
    bandEdge: '#a5f3fc',
    bandGlow: 'rgba(34,211,238,.85)',
    bandTitle: '#ecfeff',
    bandShadow: '#164e63'
  }),
  EREBUS: Object.freeze({
    icon: '🌑',
    frost: '46,16,101',
    block: 'radial-gradient(circle,rgba(2,0,12,.92),rgba(46,16,101,.75) 60%,rgba(219,39,119,.35))',
    blockEdge: 'rgba(249,168,212,.9)',
    blockGlow: '0 0 30px rgba(219,39,119,.8),inset 0 0 30px rgba(124,58,237,.7)',
    sfx: '……ズズ…ズズズ…',
    sfxColor: '#fbcfe8',
    sfxStroke: '#2e1065',
    sfxGlow: '#db2777',
    flash: t => `radial-gradient(circle at 50% 30%,rgba(2,0,12,.98),rgba(76,29,149,${.6 + t * .1}) ${25 + t * 5}%,rgba(80,7,36,${.35 + t * .15}) 80%)`,
    rings: ['rgba(249,168,212,.95)', 'rgba(167,139,250,.9)', 'rgba(250,204,21,.85)'],
    shard: 'linear-gradient(135deg,#1e1b4b,#05020c 60%,#500724)',
    shardGlow: '#db2777',
    word: ['SHADOW', 'BREAK!!'],
    bigWord: ['SHADOW', 'BREAK!!'],
    wordStroke: '#f9a8d4',
    wordGlow: '0 0 18px #db2777,0 0 40px #7c3aed',
    wordColor: '#0b0614',
    band: 'linear-gradient(90deg,rgba(2,0,12,.97),rgba(112,26,117,.97) 50%,rgba(2,0,12,.97))',
    bandEdge: '#f9a8d4',
    bandGlow: 'rgba(219,39,119,.85)',
    bandTitle: '#fce7f3',
    bandShadow: '#2e1065'
  }),
  ACHERON: Object.freeze({
    icon: '🌊',
    frost: '165,180,252',
    block: 'linear-gradient(135deg,rgba(224,231,255,.5),rgba(99,102,241,.3) 45%,rgba(30,27,75,.5))',
    blockEdge: 'rgba(199,210,254,.9)',
    blockGlow: '0 0 30px rgba(99,102,241,.9),inset 0 0 30px rgba(224,231,255,.5)',
    sfx: '……ゴポ…ゴポポ…',
    sfxColor: '#e0e7ff',
    sfxStroke: '#312e81',
    sfxGlow: '#6366f1',
    flash: t => `radial-gradient(circle at 50% 30%,rgba(255,255,255,.97),rgba(165,180,252,${.6 + t * .1}) ${25 + t * 5}%,rgba(30,27,75,${.35 + t * .15}) 80%)`,
    rings: ['rgba(129,140,248,.95)', 'rgba(224,231,255,.9)', 'rgba(250,204,21,.85)'],
    shard: 'linear-gradient(135deg,#ffffff,#a5b4fc 50%,#4338ca)',
    shardGlow: '#818cf8',
    word: ['SORROW', 'BREAK!!'],
    bigWord: ['RIVER OF', 'WOE!!'],
    wordStroke: '#312e81',
    wordGlow: '0 0 18px #6366f1,0 0 40px #4338ca',
    wordColor: '#fff',
    band: 'linear-gradient(90deg,rgba(30,27,75,.97),rgba(67,56,202,.97) 50%,rgba(30,27,75,.97))',
    bandEdge: '#a5b4fc',
    bandGlow: 'rgba(99,102,241,.85)',
    bandTitle: '#e0e7ff',
    bandShadow: '#1e1b4b'
  })
});
function CocytusReviveFx({
  stage,
  lite,
  name,
  rule
}) {
  const L = REVIVE_FX_LOOK[rule] || REVIVE_FX_LOOK.COCYTUS;
  const tier = COCYTUS_REVIVE_TIER[stage] || 1;
  const big = tier === 3;
  const who = String(name || '');
  const title = tier === 3 ? `${L.icon} ${who} 真・覚醒!` : `${L.icon} ${who} 復活!`;
  const shards = lite ? [] : Array.from({
    length: 14 + tier * 10
  }, (_, k) => {
    const n = 14 + tier * 10;
    const ang = k / n * Math.PI * 2 + k % 2 * 0.3;
    const d = 70 + k * 37 % (120 + tier * 40);
    return {
      k,
      dx: `${Math.round(Math.cos(ang) * d)}px`,
      dy: `${Math.round(Math.sin(ang) * d)}px`,
      rot: `${k * 53 % 360}deg`,
      w: 14 + k * 13 % 30,
      h: 10 + k * 7 % 16
    };
  });
  const ringCols = L.rings;
  return React.createElement("div", {
    "data-cocytus-revive-fx": stage,
    "data-cocytus-revive-tier": tier,
    "data-revive-fx-look": REVIVE_FX_LOOK[rule] ? rule : 'COCYTUS',
    className: "pointer-events-none fixed inset-0 overflow-hidden",
    style: {
      zIndex: 91001
    }
  }, React.createElement("style", null, COCYTUS_REVIVE_CSS), !lite && React.createElement(React.Fragment, null, React.createElement("div", {
    className: "absolute inset-0",
    style: {
      boxShadow: `inset 0 0 ${60 + tier * 30}px ${20 + tier * 14}px rgba(${L.frost},${.45 + tier * .12})`,
      animation: 'mhIceFrost 1s ease-out both'
    }
  }), React.createElement("div", {
    className: "absolute left-1/2 top-[30%]",
    style: {
      width: 'min(58vw,240px)',
      height: 'min(58vw,240px)',
      borderRadius: big ? '18%' : '28%',
      background: L.block,
      border: `3px solid ${L.blockEdge}`,
      boxShadow: L.blockGlow,
      clipPath: 'polygon(8% 12%,40% 0,72% 8%,100% 30%,94% 70%,70% 100%,28% 96%,0 66%)',
      animation: 'mhIceBlock 1s ease-out both,mhIceFlash .4s .95s reverse both'
    }
  }), React.createElement("div", {
    className: "absolute left-1/2 top-[48%] whitespace-nowrap font-black italic",
    style: {
      transform: 'translateX(-50%)',
      fontSize: big ? 26 : 22,
      color: L.sfxColor,
      WebkitTextStroke: `1px ${L.sfxStroke}`,
      textShadow: `0 0 12px ${L.sfxGlow}`,
      animation: 'mhIceFlash 1s .1s ease-out both'
    }
  }, L.sfx), React.createElement("div", {
    className: "absolute inset-0",
    style: {
      background: L.flash(tier),
      animation: 'mhIceFlash .9s 1s ease-out both'
    }
  }), Array.from({
    length: tier
  }, (_, n) => React.createElement("div", {
    key: n,
    className: "absolute left-1/2 top-[30%] rounded-full",
    style: {
      width: `${200 + n * 90}px`,
      height: `${200 + n * 90}px`,
      border: `${6 - n}px solid ${ringCols[n]}`,
      boxShadow: `0 0 30px 10px ${ringCols[n]}`,
      animation: `mhIceRing 1s ${1 + n * .12}s ease-out both`
    }
  })), React.createElement("div", {
    className: "absolute left-1/2 top-[30%]",
    style: {
      width: 0,
      height: 0
    }
  }, shards.map(s => React.createElement("i", {
    key: s.k,
    className: "absolute block",
    style: {
      '--dx': s.dx,
      '--dy': s.dy,
      '--rot': s.rot,
      width: `${s.w}px`,
      height: `${s.h}px`,
      background: L.shard,
      clipPath: 'polygon(0 30%,70% 0,100% 60%,30% 100%)',
      boxShadow: `0 0 8px ${L.shardGlow}`,
      animation: 'mhIceShard 1s 1s cubic-bezier(.2,.7,.3,1) both'
    }
  }))), React.createElement("div", {
    className: "absolute left-1/2 top-[24%] whitespace-nowrap text-center font-black italic leading-none",
    style: {
      color: L.wordColor,
      fontSize: big ? 'min(46px,12vw)' : 'min(40px,10.5vw)',
      WebkitTextStroke: `2px ${L.wordStroke}`,
      textShadow: L.wordGlow,
      animation: 'mhIceWord 1.3s 1s ease-out both'
    }
  }, (big ? L.bigWord : L.word)[0], React.createElement("br", null), (big ? L.bigWord : L.word)[1]), Array.from({
    length: tier
  }, (_, n) => React.createElement("div", {
    key: `a${n}`,
    className: "absolute left-1/2 top-[36%] rounded-[50%]",
    style: {
      width: `${180 + n * 60}px`,
      height: `${50 + n * 16}px`,
      border: `3px solid ${ringCols[n]}`,
      boxShadow: `0 0 22px ${ringCols[n]}`,
      animation: `mhIceAura .7s ${1.9 + n * .1}s ease-out both`
    }
  }))), React.createElement("div", {
    "data-cocytus-revive-band": tier,
    className: "absolute inset-x-0 top-[42%] px-3.5 py-2.5",
    style: {
      background: L.band,
      borderTop: `3px solid ${big ? '#facc15' : L.bandEdge}`,
      borderBottom: `3px solid ${big ? '#facc15' : L.bandEdge}`,
      boxShadow: `0 0 26px ${L.bandGlow}`,
      animation: `mhIceBand .5s ${lite ? 0 : 1.9}s ease-out both`
    }
  }, React.createElement("div", {
    className: "font-black italic",
    style: {
      fontSize: big ? 22 : 20,
      color: big ? '#fef08a' : L.bandTitle,
      textShadow: `0 2px 0 ${L.bandShadow}`
    }
  }, title)));
}
function EnemyRevivalReveal({
  difficulty,
  enemyRevivalReveal,
  extremeDifficulty,
  extremeRunRef,
  runMode
}) {
  const stage = enemyRevivalReveal && enemyRevivalReveal.stage;
  const [fxDone, setFxDone] = useState(!stage);
  useEffect(() => {
    if (!stage) return undefined;
    setFxDone(false);
    const t = setTimeout(() => setFxDone(true), COCYTUS_REVIVE_FX_MS);
    return () => clearTimeout(t);
  }, [stage, enemyRevivalReveal && enemyRevivalReveal.revivalNumber]);
  if (stage && !fxDone) {
    const root = typeof document !== 'undefined' ? document.querySelector('[data-fx-load]') : null;
    const lite = !!root && (root.getAttribute('data-fx-load') === 'LIGHT' || root.getAttribute('data-fx-load') === 'MINIMAL' || (root.getAttribute('data-eco-view') || 'off') !== 'off');
    const enemyName = typeof document !== 'undefined' ? document.querySelector('[data-enemy-bar] .truncate')?.textContent || '' : '';
    return React.createElement(CocytusReviveFx, {
      stage: stage,
      lite: lite,
      name: enemyName,
      rule: enemyRevivalReveal.rule || specialRuleDifficultyForRun(runMode, difficulty, extremeRunRef.current, extremeDifficulty)
    });
  }
  return React.createElement("div", {
    "data-extreme-revival-reveal": true,
    className: "fixed inset-0 flex items-center justify-center p-5 text-center",
    style: {
      zIndex: 91000,
      background: 'radial-gradient(circle,rgba(51,65,85,.82),rgba(2,6,23,.98))'
    },
    role: "dialog",
    "aria-modal": "true",
    "aria-label": "死者の再起"
  }, React.createElement("div", {
    className: "w-full max-w-xs rounded-3xl border-2 border-slate-200 bg-slate-950/95 px-5 py-7 shadow-[0_0_56px_rgba(203,213,225,.7)]",
    style: {
      animation: 'mhExtremeRuleIn .38s ease-out'
    }
  }, React.createElement("div", {
    className: "text-xs font-black tracking-[.24em] text-slate-300"
  }, specialRuleDifficultyForRun(runMode, difficulty, extremeRunRef.current, extremeDifficulty) || RAGNAROK_SETTING.id), React.createElement("div", {
    className: "mt-2 text-2xl font-black italic tracking-wider text-slate-100"
  }, "DEAD RISING"), React.createElement("div", {
    className: "mt-5 text-xl font-black text-white"
  }, enemyRevivalReveal.name || '死者の再起', " ", enemyRevivalReveal.revivalNumber, "回目"), React.createElement("div", {
    className: "mt-2 rounded-xl border border-slate-300/50 bg-black/40 py-2 text-sm font-black text-slate-200"
  }, enemyRevivalReveal.desc || 'ライフ半分で起き上がり、攻撃力+50%'), React.createElement("div", {
    className: "mt-4 border-t border-slate-300/20 pt-3 text-[10px] text-slate-300"
  }, React.createElement("span", {
    className: "font-black text-slate-400"
  }, "残りの再起："), React.createElement("span", {
    className: "font-black"
  }, enemyRevivalReveal.remaining, "回"))));
}
function ExtremeRuleOverlay({
  closeExtremeRule,
  difficulty,
  extremeDifficulty,
  extremeRunRef,
  runMode,
  totalTurnCount,
  ultimateDistanceBreakLevels
}) {
  return React.createElement("div", {
    className: "fixed inset-0 flex items-center justify-center p-5",
    style: {
      zIndex: 90500,
      background: 'radial-gradient(circle,rgba(112,26,117,.58),rgba(2,6,23,.9))',
      paddingTop: 'calc(1.25rem + env(safe-area-inset-top))',
      paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))'
    },
    onClick: closeExtremeRule,
    role: "dialog",
    "aria-modal": "true",
    "aria-label": "極限ルール発動"
  }, React.createElement("div", {
    className: "w-full max-w-xs max-h-full flex flex-col rounded-3xl border-2 border-fuchsia-300 bg-slate-950/95 px-5 py-6 text-center shadow-[0_0_42px_rgba(217,70,239,.65)]",
    style: {
      animation: 'mhExtremeRuleIn .38s ease-out'
    }
  }, (() => {
    const specialDifficulty = specialRuleDifficultyForRun(runMode, difficulty, extremeRunRef.current, extremeDifficulty);
    const groups = extremeRuleDetailGroups(specialDifficulty, isQuickMode(runMode));
    const breakRule = extremeDistanceBreakRule(specialDifficulty);
    return React.createElement(React.Fragment, null, React.createElement("div", {
      className: "shrink-0 text-[11px] font-black tracking-[.12em] text-amber-300"
    }, "⚠ ", specialDifficulty, " 特殊ルール"), React.createElement("div", {
      "data-extreme-rule-intro": specialDifficulty,
      className: "mt-3 min-h-0 flex-1 overflow-y-auto mh-scroll grid content-start gap-1.5 text-left"
    }, groups.map(group => React.createElement("div", {
      key: group.title,
      className: "rounded-xl border border-fuchsia-400/25 bg-purple-950/55 px-2.5 py-1.5"
    }, React.createElement("div", {
      className: "text-[10px] font-black text-fuchsia-300"
    }, "【", group.title, "】"), group.lines.map(([label, value]) => React.createElement("div", {
      key: label,
      className: "mt-0.5 grid grid-cols-[auto_1fr] items-start gap-2 text-[10px] font-bold leading-snug text-white"
    }, React.createElement("span", {
      className: "shrink-0 text-slate-300"
    }, label), React.createElement("b", {
      className: "min-w-0 text-right"
    }, value)))))), breakRule && React.createElement("div", {
      className: "mt-2 shrink-0 rounded-xl border border-amber-300/40 bg-black/45 px-3 py-2 text-left text-[10px] leading-relaxed text-slate-200"
    }, React.createElement("div", null, React.createElement("span", {
      className: "text-slate-400"
    }, "現在の累計ターン："), React.createElement("b", {
      className: "text-white"
    }, totalTurnCount)), React.createElement("div", null, React.createElement("span", {
      className: "text-slate-400"
    }, "現在のBREAK："), React.createElement("b", {
      className: ultimateDistanceBreakLevels.some(level => level > 0) ? 'text-red-200' : 'text-white'
    }, ultimateDistanceBreakLevels.map((level, index) => level > 0 ? `${RANGE_LABELS[index]} Lv${level}` : null).filter(Boolean).join(' / ') || 'なし'))));
  })(), React.createElement("div", {
    className: "mt-4 shrink-0 text-[10px] font-black tracking-widest text-fuchsia-200"
  }, "タップしてバトル開始")));
}
function SoulBattleEffects({
  battleIntimidate,
  battleSoulMasus,
  setShowSoulBattleEffects,
  soulBattleParty,
  soulCoordinationCardBonus,
  unifiedSpecialDefense
}) {
  return React.createElement("div", {
    "data-soul-battle-effects": true,
    className: "fixed inset-0 flex flex-col bg-slate-950 text-white",
    style: {
      position: 'fixed',
      inset: 0,
      zIndex: 41000,
      paddingTop: 'calc(.75rem + env(safe-area-inset-top))',
      paddingBottom: 'calc(.75rem + env(safe-area-inset-bottom))'
    }
  }, React.createElement("div", {
    className: "shrink-0 flex items-center justify-between gap-3 border-b border-sky-400/20 px-4 pb-3"
  }, React.createElement("div", null, React.createElement("div", {
    className: "text-[10px] font-black tracking-[.25em] text-sky-400"
  }, "SOUL RANK"), React.createElement("h3", {
    className: "text-lg font-black text-sky-100"
  }, "魂格効果")), React.createElement("button", {
    type: "button",
    onClick: () => setShowSoulBattleEffects(false),
    className: "min-h-[44px] min-w-[64px] rounded-full bg-white/10 px-4 text-[11px] font-black active:scale-95"
  }, "閉じる")), React.createElement("div", {
    className: "flex-1 min-h-0 overflow-y-auto mh-scroll px-4 py-3 space-y-3"
  }, React.createElement("section", {
    className: "rounded-2xl border border-sky-400/30 bg-sky-950/25 p-3"
  }, React.createElement("div", {
    className: "mb-2 text-[10px] font-black text-sky-200"
  }, "パーティ効果"), React.createElement("div", {
    className: "grid grid-cols-2 gap-2 text-[10px]"
  }, React.createElement("div", {
    className: "rounded-xl bg-black/30 p-2"
  }, React.createElement("span", {
    className: "block text-slate-400"
  }, "被ダメージ"), React.createElement("b", {
    className: "text-emerald-300"
  }, "-", Math.round(soulBattleParty.damageReduction * 10) / 10, "%")), React.createElement("div", {
    className: "rounded-xl bg-black/30 p-2"
  }, React.createElement("span", {
    className: "block text-slate-400"
  }, "特殊防御率"), React.createElement("b", {
    className: "text-cyan-300"
  }, Math.round(unifiedSpecialDefense.rate * 10) / 10, "%")), React.createElement("div", {
    className: "rounded-xl bg-black/30 p-2"
  }, React.createElement("span", {
    className: "block text-slate-400"
  }, "回避 / 反射 / 吸収"), React.createElement("b", {
    className: "text-slate-100"
  }, Math.round(unifiedSpecialDefense.evasion * 10) / 10, " / ", Math.round(unifiedSpecialDefense.reflect * 10) / 10, " / ", Math.round(unifiedSpecialDefense.absorb * 10) / 10, "%")), React.createElement("div", {
    className: "rounded-xl bg-black/30 p-2"
  }, React.createElement("span", {
    className: "block text-slate-400"
  }, "威圧"), React.createElement("b", {
    className: "text-violet-300"
  }, Math.round(battleIntimidate * 10) / 10, "%")), React.createElement("div", {
    className: "rounded-xl bg-black/30 p-2"
  }, React.createElement("span", {
    className: "block text-slate-400"
  }, "自動ガッツ回復"), React.createElement("b", {
    className: "text-amber-300"
  }, "×", soulBattleParty.autoGutsMultiplier.toFixed(2))), React.createElement("div", {
    className: "rounded-xl bg-black/30 p-2"
  }, React.createElement("span", {
    className: "block text-slate-400"
  }, "使えるカード"), React.createElement("b", {
    className: "text-sky-300"
  }, soulCoordinationCardBonus > 0 ? '+1' : '変化なし'))), unifiedSpecialDefense.rate > 0 && React.createElement("div", {
    className: "mt-2 text-[10px] leading-relaxed text-slate-400"
  }, "特殊防御が発動した場合、回避・反射・吸収の比率から1つだけ発動します。")), React.createElement("section", {
    className: "space-y-2"
  }, React.createElement("div", {
    className: "text-[10px] font-black text-sky-200"
  }, "参加中マスモン"), battleSoulMasus.filter(m => normalizeSoulRankStage(m.soulRankStage) > 0).map(masu => {
    const stage = normalizeSoulRankStage(masu.soulRankStage);
    const active = SOUL_TRAIT_DEFINITIONS.filter(t => soulTraitLevel(masu, t.id) > 0);
    const base = ALL_PLAYER_MONSTERS[masu.baseId];
    return React.createElement("div", {
      key: masu.id,
      className: "rounded-2xl border border-white/10 bg-slate-900/70 p-3"
    }, React.createElement("div", {
      className: "flex items-center justify-between gap-2"
    }, React.createElement("b", {
      className: "truncate text-[11px]"
    }, masu.name || base?.name || 'マスモン'), React.createElement("span", {
      className: "shrink-0 rounded-full border border-sky-400/30 bg-sky-950/50 px-2 py-1 text-[10px] font-black text-sky-200"
    }, "魂格", ['', 'Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ'][stage])), active.length > 0 ? React.createElement("div", {
      className: "mt-2 flex flex-wrap gap-1"
    }, active.map(t => React.createElement("span", {
      key: t.id,
      className: "rounded-lg border border-white/10 bg-black/30 px-2 py-1 text-[10px]"
    }, React.createElement("b", {
      className: "text-slate-200"
    }, t.name), " ", React.createElement("span", {
      className: "text-sky-300"
    }, formatSoulTraitEffect(t, soulTraitEffectValue(masu, t.id)))))) : React.createElement("div", {
      className: "mt-2 text-[10px] text-slate-500"
    }, "振り分け済みの魂格特性はありません。"));
  }))));
}
