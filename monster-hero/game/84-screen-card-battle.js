const CARD_IMAGE_SET = Object.freeze({
  imageDir: 'images/card-battle'
});
const CARD_IMG = (img, size = 's') => `${CARD_IMAGE_SET.imageDir}/${size}/${img}.jpg`;
const CARD_BACK_IMG = (size = 's') => CARD_IMG('back', size);
const CARD_KIND_LABEL = Object.freeze({
  pow: 'ちから',
  int: 'かしこさ',
  spe: '特殊',
  dge: '回避',
  blk: '防御',
  fld: '全体'
});
const CARD_TYPE_LABEL = Object.freeze({
  ground: '地上',
  air: '空中',
  water: '水中'
});
const CARD_TYPE_TONE = Object.freeze({
  ground: 'bg-indigo-900 text-white',
  air: 'bg-sky-300 text-sky-950',
  water: 'bg-blue-600 text-white'
});
const CARD_LEVEL_LABEL = Object.freeze({
  easy: 'EASY',
  normal: 'NORMAL',
  hard: 'HARD',
  expert: 'EXPERT',
  master: 'MASTER'
});
const CARD_LEVEL_TONE = Object.freeze({
  easy: 'border-emerald-300/70 bg-emerald-500/20 text-emerald-100',
  normal: 'border-sky-300/70 bg-sky-500/20 text-sky-100',
  hard: 'border-amber-300/70 bg-amber-500/20 text-amber-100',
  expert: 'border-rose-300/70 bg-rose-500/20 text-rose-100',
  master: 'border-fuchsia-300/80 bg-fuchsia-500/25 text-fuchsia-100',
  tutorial: 'border-emerald-300/70 bg-emerald-500/20 text-emerald-100'
});
const CardCountUp = ({
  to = 0,
  ms = 900
}) => {
  const [n, setN] = useState(0);
  useEffect(() => {
    const goal = Number.isFinite(Number(to)) ? Math.max(0, Math.round(Number(to))) : 0;
    if (!goal || typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setN(goal);
      return undefined;
    }
    const t0 = performance.now();
    let raf = 0;
    const tick = now => {
      const k = Math.min(1, (now - t0) / ms);
      setN(Math.round(goal * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return React.createElement(React.Fragment, null, n);
};
const CardConfetti = ({
  n = 28
}) => React.createElement("div", {
  "aria-hidden": "true",
  "data-card-confetti": true,
  className: "pointer-events-none fixed inset-0 z-[5] overflow-hidden"
}, Array.from({
  length: n
}, (_, i) => React.createElement("i", {
  key: i,
  className: "mh-card-confetti absolute top-0 block h-[14px] w-[8px] rounded-[2px]",
  style: {
    left: `${i * 37 % 100}%`,
    background: ['#fbbf24', '#f472b6', '#60a5fa', '#34d399', '#f87171', '#ffffff'][i % 6],
    animationDelay: `${i % 7 * 0.09}s`,
    '--cf-x': `${i * 53 % 60 - 30}px`,
    '--cf-r': `${i * 97 % 360}deg`
  }
})));
const CARD_FIELD_BG = Object.freeze({
  F115: 'repeating-linear-gradient(0deg, rgba(147,197,253,.07) 0 1px, transparent 1px 14px), linear-gradient(180deg, #0b1a3a, #0a1230 60%, #070b1f)',
  F116: 'repeating-linear-gradient(115deg, rgba(251,146,60,.10) 0 3px, transparent 3px 22px), radial-gradient(ellipse at 50% 100%, #7f1d1d, #2a0b0b 60%, #12060a)',
  F117: 'repeating-radial-gradient(circle at 50% 50%, rgba(244,114,182,.08) 0 2px, transparent 2px 26px), radial-gradient(circle at 50% 50%, #5b1240, #2a0a24 60%, #12061a)',
  F118: 'radial-gradient(circle, rgba(253,224,240,.14) 1px, transparent 1.5px) 0 0 / 22px 22px, linear-gradient(180deg, #4a1638, #2a0d2a 60%, #140a1f)',
  F119: 'repeating-linear-gradient(90deg, rgba(253,186,116,.08) 0 2px, transparent 2px 30px), radial-gradient(ellipse at 50% 50%, #7c2d12, #2d1208 60%, #120a06)',
  F120: 'repeating-conic-gradient(from 0deg at 50% 50%, rgba(250,204,21,.07) 0 10deg, rgba(168,85,247,.07) 10deg 20deg), linear-gradient(180deg, #2b1745, #1a1030 60%, #0d0a1f)',
  F255: 'repeating-linear-gradient(45deg, rgba(253,224,71,.07) 0 1px, transparent 1px 18px), repeating-linear-gradient(-45deg, rgba(253,224,71,.07) 0 1px, transparent 1px 18px), linear-gradient(180deg, #3d2c06, #241a06 60%, #110c05)',
  F256: 'repeating-linear-gradient(0deg, rgba(165,180,252,.06) 0 1px, transparent 1px 24px), repeating-linear-gradient(90deg, rgba(165,180,252,.06) 0 1px, transparent 1px 24px), linear-gradient(180deg, #1e1b4b, #141238 60%, #0b0a24)',
  F257: 'repeating-linear-gradient(60deg, rgba(203,213,225,.07) 0 2px, transparent 2px 16px), repeating-linear-gradient(-60deg, rgba(203,213,225,.07) 0 2px, transparent 2px 16px), linear-gradient(180deg, #2e2840, #1d1a2c 60%, #100e1a)',
  F258: 'repeating-linear-gradient(90deg, rgba(254,226,226,.06) 0 6px, transparent 6px 40px), linear-gradient(180deg, #2b2b33, #1c1c22 60%, #101014)',
  F259: 'repeating-linear-gradient(110deg, rgba(186,230,253,.14) 0 2px, transparent 2px 14px), linear-gradient(180deg, #334155, #1e293b 60%, #0f172a)',
  F260: 'repeating-linear-gradient(100deg, rgba(251,146,60,.10) 0 6px, transparent 6px 26px), radial-gradient(ellipse at 50% 110%, rgba(249,115,22,.75), rgba(127,29,29,.6) 45%, #12060a 82%)',
  F261: 'radial-gradient(circle, rgba(253,224,71,.18) 1px, transparent 1.6px) 0 0 / 18px 18px, linear-gradient(180deg, #3a2f07, #221b06 60%, #110d05)',
  F262: 'repeating-radial-gradient(circle at 50% 50%, rgba(196,181,253,.09) 0 2px, transparent 2px 22px), radial-gradient(circle at 50% 50%, #3b0764, #1e0838 60%, #0d0420)',
  F263: 'repeating-linear-gradient(0deg, rgba(253,230,138,.06) 0 10px, transparent 10px 44px), linear-gradient(180deg, #3b3020, #261f15 60%, #14100b)'
});
const CardResultBanner = ({
  title,
  sub,
  tone = 'win'
}) => React.createElement("div", {
  "data-card-result-banner": tone,
  className: "mhms-in py-1 text-center"
}, React.createElement("div", {
  className: `text-[44px] font-black italic leading-none tracking-wider [@media(orientation:portrait)_and_(max-height:600px)]:text-[34px] ${tone === 'win' ? 'text-amber-200' : tone === 'lose' ? 'text-slate-300' : 'text-sky-200'}`,
  style: {
    textShadow: tone === 'win' ? '0 0 18px rgba(251,191,36,.65), 0 3px 0 #7c2d12' : '0 3px 0 #0f172a'
  }
}, title), sub && React.createElement("div", {
  className: "mt-1 text-[10px] font-black tracking-[0.3em] text-white/70 [@media(orientation:portrait)_and_(max-height:600px)]:hidden"
}, sub));
const CARD_NAME_KATAKANA_BREAKS = Object.freeze({
  'カララギマンゴー': 4,
  'ファイアリバー': 4,
  'フレイムビーム': 4,
  'ファイアウェーブ': 4,
  'パラボラビーム': 4,
  'ロケットパンチ': 4,
  'レーザーブレード': 4,
  'ファイナルソード': 5,
  'バーストキャノン': 4,
  'フェイスドリル': 4,
  'ウィングカッター': 4,
  'クローアタック': 3,
  'ドラゴンパンチ': 4,
  'ドラゴンラッシュ': 4,
  'ファイアブレス': 4,
  'オイリーオイル': 4,
  'タイムディレイ': 3,
  'デススラッシュ': 2,
  'デスファイナル': 2,
  'ニードルターン': 4,
  'ファイナルボム': 5,
  'サテラアタック': 3,
  'メテオドライブ': 3,
  'マインドフレア': 4,
  'ヒップアタック': 3,
  'マッハトルネード': 3,
  'デルタアタック': 3,
  'スピンカッター': 3,
  'ダブルチョップ': 3,
  'ボディーブロー': 4,
  'ワンツーパンチ': 4,
  'マシンガンパンチ': 5,
  'ピコピコハンマー': 4,
  'ゴーストラッシュ': 4,
  'アイスブレード': 3,
  'ドルフィンブロー': 5,
  'クリスタルレイン': 5,
  'ホワイトエレジー': 4,
  'アクアウェイブ': 3,
  'アクアブラスト': 3,
  'アイスコフィン': 3,
  'クリスタルアロー': 4
});
const cardNameScript = c => /[ァ-ヴー]/.test(c) ? 'k' : /[ぁ-ゖ]/.test(c) ? 'h' : /[一-龯々]/.test(c) ? 'j' : 'o';
const cardNameSplit = text => {
  const ch = [...text];
  const cut = i => [ch.slice(0, i).join(''), ch.slice(i).join('')];
  if (CARD_NAME_KATAKANA_BREAKS[text]) return cut(CARD_NAME_KATAKANA_BREAKS[text]);
  const mid = ch.length / 2;
  const near = list => list.sort((x, y) => Math.abs(x - mid) - Math.abs(y - mid))[0];
  const afterNo = [];
  const scriptTurn = [];
  for (let i = 1; i < ch.length; i++) {
    if (/[の・]/.test(ch[i - 1])) afterNo.push(i);else if (cardNameScript(ch[i - 1]) !== cardNameScript(ch[i]) && (cardNameScript(ch[i - 1]) === 'k' || cardNameScript(ch[i]) === 'k') && ch[i] !== 'の') scriptTurn.push(i);
  }
  if (afterNo.length) return cut(near(afterNo));
  if (scriptTurn.length) return cut(near(scriptTurn));
  return null;
};
const cardSafePad = (base = '0px') => ({
  paddingTop: `max(${base}, env(safe-area-inset-top))`,
  paddingBottom: `max(${base}, env(safe-area-inset-bottom))`
});
const CardNameFit = ({
  name,
  size = 10,
  min = 7,
  className = '',
  style = null,
  twoLine = false,
  tall = false
}) => {
  const text = String(name == null ? '' : name);
  const m = /^(.+?)([(（].+)$/.exec(text);
  const lines = m ? [m[1], m[2]] : [text];
  const long = twoLine && !m && [...text].length >= 7;
  const two = long ? cardNameSplit(text) : null;
  const squeeze = long && !two;
  const fit = t => `clamp(${squeeze ? 5 : min}px, ${((squeeze ? 94 : 96) / Math.max(1, [...t].length)).toFixed(1)}cqw, ${size}px)`;
  const row = (t, i) => React.createElement("span", {
    key: i,
    className: `block overflow-hidden whitespace-nowrap text-center ${squeeze ? 'mh-nf-squeeze' : ''}`,
    style: {
      fontSize: fit(t),
      textOverflow: 'clip'
    }
  }, t);
  return React.createElement("span", {
    className: `block w-full ${two ? `mh-nf-n${Math.min(10, [...text].length)}` : ''} ${twoLine && tall ? 'mh-nf-tall' : ''} ${className}`,
    style: {
      containerType: 'inline-size',
      '--nf-2l': `${Math.round(size * 2.1)}px`,
      ...(style || {})
    }
  }, React.createElement("span", {
    className: twoLine ? `mh-nf-a block ${two ? 'mh-nf-hide' : ''}` : 'block'
  }, lines.map(row)), two && React.createElement("span", {
    "data-card-name-two": true,
    className: "mh-nf-b"
  }, two.map(row)));
};
const CARD_AI_BGM = Object.freeze(Object.fromEntries(Object.entries(CARD_CPU_PLAYLIST_DEFAULT).map(([who, list]) => [who, list[0]])));
const CARD_PVP_BGM = 'ichika_battle';
const cardCpuPlaylistOf = (playlist, who) => {
  const list = playlist && playlist.assistants && Array.isArray(playlist.assistants[who]) ? playlist.assistants[who] : [];
  return list.length ? list : CARD_AI_BGM[who] ? [CARD_AI_BGM[who]] : [];
};
const cardIsBgmTrack = id => typeof BGM_TRACKS !== 'undefined' && BGM_TRACKS.some(t => t.id === id);
const cardBgmAllTracks = () => typeof bgmListedTracks === 'function' ? bgmListedTracks().map(t => t.id) : typeof BGM_TRACKS !== 'undefined' ? BGM_TRACKS.map(t => t.id) : [];
const cardBgmOf = v => {
  if (v === CARD_BGM_RANDOM) return cardBgmAllTracks();
  if (Array.isArray(v) && v.includes(CARD_BGM_RANDOM)) return cardBgmAllTracks();
  return v;
};
const cardBgmRandomOne = () => {
  const all = cardBgmAllTracks();
  return all.length ? all[Math.floor(Math.random() * all.length)] : null;
};
const CARD_SPECIES_ART = Object.freeze({
  tiger: 'Tiger',
  golem: 'Golem',
  suezo: 'Suezo',
  pixie: 'Pixie',
  hare: 'Ham',
  mocchi: 'Mocchi',
  monol: 'Monol',
  plant: 'Plant',
  ghost: 'Ghost',
  kyubi: 'Kyubi',
  undine: 'Undine'
});
const cardNewSpeciesArt = () => ({
  dino: typeof MF_DINO_IMG !== 'undefined' ? MF_DINO_IMG : null,
  gali: typeof MF_GALI_IMG !== 'undefined' ? MF_GALI_IMG : null,
  naga: typeof MF_NAGA_IMG !== 'undefined' ? MF_NAGA_IMG : null,
  dragon: typeof MF_DRAGON_IMG !== 'undefined' ? MF_DRAGON_IMG : null,
  henger: typeof MF_HENGER_IMG !== 'undefined' ? MF_HENGER_IMG : null,
  durahan: typeof MF_DURAHAN_IMG !== 'undefined' ? MF_DURAHAN_IMG : null,
  arrowhead: typeof MF_ARROWHEAD_IMG !== 'undefined' ? MF_ARROWHEAD_IMG : null,
  zilla: typeof MF_ZILLA_IMG !== 'undefined' ? MF_ZILLA_IMG : null,
  phoenix: typeof MF_PHOENIX_IMG !== 'undefined' ? MF_PHOENIX_IMG : null,
  joker: typeof MF_JOKER_IMG !== 'undefined' ? MF_JOKER_IMG : null,
  jell: typeof MF_JELL_IMG !== 'undefined' ? MF_JELL_IMG : null,
  mew: typeof MF_MEW_IMG !== 'undefined' ? MF_MEW_IMG : null,
  metalner: typeof MF_METALNER_IMG !== 'undefined' ? MF_METALNER_IMG : null,
  worm: typeof MF_WORM_IMG !== 'undefined' ? MF_WORM_IMG : null,
  centaur: typeof MF_CENTAUR_IMG !== 'undefined' ? MF_CENTAUR_IMG : null,
  colorpandora: typeof MF_COLORPANDORA_IMG !== 'undefined' ? MF_COLORPANDORA_IMG : null
});
const cardMonArt = mon => {
  if (mon.main) return typeof HYBRID_MONSTER_IMGS !== 'undefined' && HYBRID_MONSTER_IMGS && HYBRID_MONSTER_IMGS[mon.no] || null;
  const id = CARD_SPECIES_ART[mon.species];
  const m = id && typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS[id] : null;
  if (m && m.imgUrl) return m.imgUrl;
  return cardNewSpeciesArt()[mon.species] || null;
};
const CARD_ART_STATE = new Map();
const cardArtRetryUrl = url => `${url}${url.includes('?') ? '&' : '?'}r=${Date.now()}`;
const cardArtLoadOne = url => {
  if (!url || typeof Image === 'undefined') return Promise.resolve(false);
  const s = CARD_ART_STATE.get(url);
  if (s === 'ok') return Promise.resolve(true);
  if (s === 'ng') return Promise.resolve(false);
  if (s && typeof s.then === 'function') return s;
  const p = new Promise(res => {
    const go = (u, left) => {
      const im = new Image();
      im.onload = () => {
        CARD_ART_STATE.set(url, 'ok');
        res(true);
      };
      im.onerror = () => {
        if (left > 0) setTimeout(() => go(cardArtRetryUrl(url), left - 1), 600);else {
          CARD_ART_STATE.set(url, 'ng');
          res(false);
        }
      };
      im.src = u;
    };
    go(url, 1);
  });
  CARD_ART_STATE.set(url, p);
  return p;
};
const cardArtUrlsOf = (db, nos) => [...new Set((nos || []).flatMap(no => {
  const m = cardMonsterOf(db, no);
  return m ? [cardMonArt(m), CARD_IMG(m.img)].filter(Boolean) : [];
}))];
const cardArtPreload = (db, nos, capMs = 2500) => Promise.race([Promise.all(cardArtUrlsOf(db, nos).map(cardArtLoadOne)), new Promise(r => setTimeout(r, capMs))]);
const cardArtReady = (db, nos) => cardArtUrlsOf(db, nos).every(u => CARD_ART_STATE.get(u) === 'ok' || CARD_ART_STATE.get(u) === 'ng');
const cardMonArtOk = mon => {
  const a = cardMonArt(mon);
  return a && CARD_ART_STATE.get(a) !== 'ng' ? a : null;
};
const cardArtOnError = (url, fallback) => e => {
  const el = e.currentTarget;
  const n = Number(el.dataset.artTry || 0);
  if (n < 1 && url) {
    el.dataset.artTry = '1';
    setTimeout(() => {
      el.src = cardArtRetryUrl(url);
    }, 500);
    return;
  }
  if (url) CARD_ART_STATE.set(url, 'ng');
  if (fallback && n < 2) {
    el.dataset.artTry = '2';
    el.style.objectFit = 'contain';
    el.src = fallback;
  }
};
const cardArtPrefetchPaths = () => {
  const db = typeof CARD_BATTLE_DATA !== 'undefined' ? CARD_BATTLE_DATA : null;
  if (!db) return [];
  return [...new Set(Object.values(db.monsters).map(m => cardMonArt(m)).filter(Boolean).map(u => String(u).split('?')[0].replace(/^\.\//, '')))];
};
const cardKiraOf = (db, no) => {
  const v = String((db && cardMonsterOf(db, no) || {}).variant || '');
  return v.includes('別絵キラ') ? 'rare' : v.includes('キラ') ? 'kira' : null;
};
const CARD_KIRA_SPARKS = Object.freeze([[-0.08, 0.3, 0], [1.06, 0.16, 1.3], [1.04, 0.72, 2.5], [-0.06, 0.78, 0.7], [0.5, -0.1, 1.9]]);
const CARD_RARE_MOTES = Object.freeze([[-0.12, 0], [0.02, 1.1], [0.5, 0.5], [0.98, 1.7], [1.12, 2.3], [0.62, 2.9], [0.38, 1.5], [1.05, 0.8], [-0.05, 2.6], [0.85, 2]]);
const cardKiraBodyOf = src => (typeof ART_BODY_CENTERS !== 'undefined' && src ? ART_BODY_CENTERS[String(src).split('?')[0].replace(/^images\//, '')] : null) || [0.5, 0.56, 0.18, 0.12, 0.82, 1];
const cardKiraBodySize = src => {
  const [,, x0, y0, x1, y1] = cardKiraBodyOf(src);
  const box = typeof cardVsBoxOf === 'function' ? cardVsBoxOf(src) : null;
  const a = box && Number.isFinite(box[4]) && box[4] > 0 ? box[4] : 1;
  return Math.max(x1 - x0, (y1 - y0) / a);
};
const CardKiraAura = ({
  kind,
  src,
  layer,
  calm = false,
  style = null
}) => {
  if (!kind || calm) return null;
  const [cx, cy, x0, y0, x1, y1] = cardKiraBodyOf(src);
  const d = cardKiraBodySize(src);
  const at = k => ({
    left: `${cx * 100}%`,
    top: `${cy * 100}%`,
    width: `${d * k * 100}%`
  });
  return React.createElement("span", {
    "data-card-kira-fx": kind,
    "data-card-kira-layer": layer,
    "aria-hidden": "true",
    className: `mh-kira-fx mh-kira-fx-${layer}`,
    style: style || undefined
  }, layer === 'back' && kind === 'rare' && React.createElement(React.Fragment, null, React.createElement("span", {
    className: "mh-rare-aurora",
    style: at(1.95)
  }), React.createElement("span", {
    className: "mh-rare-halo",
    style: at(1.55)
  }), React.createElement("span", {
    className: "mh-rare-glow",
    style: at(1.15)
  })), layer === 'back' && kind === 'kira' && ['g1', 'g2', 'g3'].map(g => React.createElement("span", {
    key: g,
    className: `mh-kira-glow ${g}`,
    style: at(1.15)
  })), layer === 'front' && kind === 'kira' && CARD_KIRA_SPARKS.map(([x, y, t], i) => React.createElement("span", {
    key: i,
    className: "mh-kira-spark",
    style: {
      left: `${(x0 + x * (x1 - x0)) * 100}%`,
      top: `${(y0 + y * (y1 - y0)) * 100}%`,
      animationDelay: `${t}s`
    }
  })), layer === 'back' && kind === 'rare' && CARD_RARE_MOTES.map(([x, t], i) => React.createElement("span", {
    key: i,
    className: "mh-rare-mote",
    style: {
      left: `${(x0 + x * (x1 - x0)) * 100}%`,
      top: `${y1 * 100 - 4}%`,
      animationDelay: `${t}s`
    }
  })));
};
const cardKiraRimClass = kind => kind === 'rare' ? 'mh-rare-rim' : 'mh-kira-rim';
const cardShineOf = (db, no) => {
  const c = db ? cardOf(db, no) : null;
  if (c) return c.user === 'breeder' ? 'silver' : null;
  return cardKiraOf(db, no);
};
const CARD_SHINE_STARS = Object.freeze([[24, 26, 0], [74, 40, 0.9], [44, 74, 1.6]]);
const CARD_SHINE_MOTES = Object.freeze([[15, 0], [30, 0.5], [45, 1.1], [60, 0.3], [75, 0.8], [88, 1.4]]);
const CardShine = ({
  kind,
  className = '',
  children
}) => {
  if (!kind) return children;
  return React.createElement("span", {
    "data-card-shine": kind,
    className: `mh-shine ${className}`
  }, children, kind === 'rare' && React.createElement(React.Fragment, null, React.createElement("span", {
    "aria-hidden": "true",
    className: "mh-shine-l mh-shine-aurora"
  }), React.createElement("span", {
    "aria-hidden": "true",
    className: "mh-shine-l mh-shine-sheen"
  }), React.createElement("span", {
    "aria-hidden": "true",
    className: "mh-shine-l mh-shine-rare-rim"
  }), CARD_SHINE_MOTES.map(([x, d], i) => React.createElement("span", {
    key: i,
    "aria-hidden": "true",
    className: "mh-shine-l mh-shine-mote",
    style: {
      left: `${x}%`,
      animationDelay: `${d}s`
    }
  }))), kind === 'kira' && React.createElement(React.Fragment, null, ['r1', 'r2', 'r3'].map(r => React.createElement("span", {
    key: r,
    "aria-hidden": "true",
    className: `mh-shine-l mh-shine-rim ${r}`
  })), CARD_SHINE_STARS.map(([x, y, d], i) => React.createElement("span", {
    key: i,
    "aria-hidden": "true",
    className: "mh-shine-l mh-shine-star",
    style: {
      left: `${x}%`,
      top: `${y}%`,
      animationDelay: `${d}s`
    }
  }))), kind === 'silver' && React.createElement(React.Fragment, null, React.createElement("span", {
    "aria-hidden": "true",
    className: "mh-shine-l mh-shine-silver"
  }), React.createElement("span", {
    "aria-hidden": "true",
    className: "mh-shine-l mh-shine-silver-rim"
  })));
};
const cardKiraWrap = (kind, el, fx = null) => {
  if (!kind) return el;
  const rim = React.createElement("span", {
    "data-card-kira": kind,
    className: `${cardKiraRimClass(kind)} inline-flex items-end justify-center`
  }, el);
  if (!fx || fx.calm) return rim;
  const pos = {
    inset: 0,
    ...(fx.transform ? {
      transform: fx.transform
    } : null)
  };
  return React.createElement("span", {
    className: "relative inline-flex items-end justify-center",
    style: {
      isolation: 'isolate'
    }
  }, React.createElement(CardKiraAura, {
    kind: kind,
    src: fx.src,
    layer: "back",
    style: pos
  }), rim, React.createElement(CardKiraAura, {
    kind: kind,
    src: fx.src,
    layer: "front",
    style: pos
  }));
};
const CARD_FIELD_ART_SPREAD = 1.15;
const cardFieldArtTransform = (src, flip) => {
  const box = typeof cardVsBoxOf === 'function' ? cardVsBoxOf(src) : null;
  if (!box) return null;
  const [x0, y0, x1, y1] = box;
  const fw = Math.max(0.01, x1 - x0),
    fh = Math.max(0.01, y1 - y0);
  const k = Math.min(CARD_FIELD_ART_SPREAD / fw, 1 / fh);
  if (!(k > 1.02)) return null;
  const tx = (flip ? 1 : -1) * k * ((x0 + x1) / 2 - 0.5) * 100;
  const ty = (1 - (0.5 + k * (y1 - 0.5))) * 100;
  return `translate(${tx.toFixed(1)}%, ${ty.toFixed(1)}%) scale(${(flip ? -k : k).toFixed(3)}, ${k.toFixed(3)})`;
};
const cardTodayJst = () => new Date(Date.now() + 5 * 3600 * 1000).toISOString().slice(0, 10);
const cardCaption = c => !c ? '' : c.kind === 'dge' ? '回避' : c.kind === 'blk' ? '防御' : c.kind === 'spe' ? '特殊' : c.kind === 'fld' ? '全体' : Number.isFinite(c.damage) ? `ダメージ${c.damage}` : '';
const cardMonStatuses = (st, p, m) => {
  const mon = st && st.players[p] && st.players[p].mons[m];
  if (!mon || mon.ko) return [];
  const T = st.turn;
  const left = until => until > T ? `あと${until - T + 1}` : '今';
  const out = [];
  const kindsJa = ks => (ks || []).map(k => k === 'pow' ? 'ちから' : k === 'int' ? 'かしこさ' : k).join('・');
  if (mon.mult && Number.isFinite(mon.mult.turn) && mon.mult.turn >= T) out.push({
    key: 'mult',
    short: `技×${mon.mult.n}`,
    left: mon.mult.turn > T ? '次' : '今',
    text: `${mon.mult.turn > T ? '次のターン' : 'このターン'}の${kindsJa(mon.mult.kinds)}技のダメージが${mon.mult.n}倍`,
    tone: 'up',
    pill: true
  });
  if (mon.charge) out.push({
    key: 'charge',
    short: `ため×${mon.charge.n}`,
    left: '',
    text: `次の${kindsJa(mon.charge.kinds)}技のダメージが${mon.charge.n}倍(ダメージを受けると消える)`,
    tone: 'up',
    pill: true
  });
  if (Number.isFinite(mon.safeUntil) && mon.safeUntil >= T) out.push({
    key: 'safe',
    short: '無敵',
    left: left(mon.safeUntil),
    text: 'ダメージを受けない',
    tone: 'guard',
    pill: true
  });
  if (Number.isFinite(mon.noGuardUntil) && mon.noGuardUntil >= T) out.push({
    key: 'noGuard',
    short: '守れない',
    left: left(mon.noGuardUntil),
    text: '回避・防御のカードを出せない',
    tone: 'down',
    pill: true
  });
  if (Number.isFinite(mon.airUntil) && mon.airUntil >= T) out.push({
    key: 'air',
    short: '空中',
    left: left(mon.airUntil),
    text: '持ちょうが空中(地上のモンスターしか狙えない技は当たらない)',
    tone: 'type',
    pill: true
  });else if (Number.isFinite(mon.waterUntil) && mon.waterUntil >= T) out.push({
    key: 'water',
    short: '水中',
    left: left(mon.waterUntil),
    text: '持ちょうが水中',
    tone: 'type',
    pill: true
  });
  (Array.isArray(st.taunts) ? st.taunts : []).filter(t => t && t.by === p && t.m === m && t.turn >= T).forEach((t, i) => out.push({
    key: `taunt${i}`,
    short: t.mode === 'not' ? 'ねらえない' : '狙い固定',
    left: left(t.turn),
    text: t.mode === 'not' ? '相手はこのモンスターを狙えない' : '相手の攻撃は、このモンスターしか狙えない',
    tone: 'aim',
    pill: true
  }));
  if (mon.cocoon) out.push({
    key: 'cocoon',
    short: 'まゆ',
    left: '',
    text: '羽化のほかのカードは出せない',
    tone: 'down',
    pill: true
  });
  const cuT = T + (st.active === p ? 0 : 1);
  const cu = typeof cardCostUpOf === 'function' ? cardCostUpOf(st, p, m, cuT) : 0;
  if (cu > 0) out.push({
    key: 'costUp',
    short: `水牢+${cu}`,
    left: st.active === p ? '今' : '次',
    text: `${st.active === p ? 'このターン' : '次のターン'}は、ちから技・かしこさ技の消費ガッツが+${cu}`,
    tone: 'down',
    pill: true
  });
  if (mon.stunTurn === T + (st.active === p ? 0 : 1)) out.push({
    key: 'stun',
    short: '攻撃できない',
    left: st.active === p ? '今' : '次',
    text: `${st.active === p ? 'このターン' : '次のターン'}は攻撃できない`,
    tone: 'down',
    pill: false
  });
  return out;
};
const CARD_STATUS_TONE = {
  up: 'bg-rose-400 text-slate-950',
  down: 'bg-slate-300 text-slate-950',
  guard: 'bg-emerald-300 text-slate-950',
  type: 'bg-sky-300 text-slate-950',
  aim: 'bg-amber-300 text-slate-950'
};
const CardStatusList = ({
  list
}) => !list || !list.length ? null : React.createElement("div", {
  "data-card-status-list": true,
  className: "space-y-1.5"
}, list.map(x => React.createElement("div", {
  key: x.key,
  className: "flex items-start gap-2"
}, React.createElement("span", {
  className: `shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-black ${CARD_STATUS_TONE[x.tone] || CARD_STATUS_TONE.down}`
}, x.short, x.left ? ` ${x.left}` : ''), React.createElement("span", {
  className: "min-w-0 text-[12px] font-bold leading-snug text-slate-200",
  style: JA_WRAP_STYLE
}, cardJaWrap(x.text)))));
const CardStatusSheet = ({
  name,
  list,
  onClose
}) => React.createElement("div", {
  "data-card-status-sheet": true,
  onClick: onClose,
  className: "fixed inset-0 flex items-center justify-center bg-black/60 px-4",
  style: {
    ...cardSafePad('.5rem'),
    zIndex: MODAL_Z.dialog
  }
}, React.createElement("div", {
  className: "w-full max-w-sm rounded-2xl border-2 border-amber-300/80 bg-slate-950/95 p-3 text-slate-100"
}, React.createElement("div", {
  className: "mb-2 flex items-start gap-2"
}, React.createElement("span", {
  className: "min-w-0 flex-1 text-[16px] font-black",
  style: JA_WRAP_STYLE
}, name, "にかかっている効果"), React.createElement("span", {
  "aria-hidden": "true",
  className: "shrink-0 text-[16px] font-black leading-none text-slate-400"
}, "✕")), React.createElement(CardStatusList, {
  list: list
})));
const cardBigHeight = n => {
  const k = Math.max(1, n || 1);
  return `min(${k > 1 ? 30 : 38}vh, 300px, calc((100vw - ${32 + 6 * (k - 1)}px) / ${k} * 1.4))`;
};
const cardHandNameKey = (hand, idx) => idx.map(i => hand[i]).sort().join(',');
const cardLogText = l => !l ? '' : Number.isFinite(l.from) && Number.isFinite(l.to) ? `${l.text}(${l.from} → ${l.to})` : l.text;
const cardGuardShort = c => {
  if (!c) return '';
  if (c.kind === 'dge') return '回避';
  const e = c.effects || [];
  const r = e.find(x => x.t === 'reduce');
  if (r) return `防御 −${r.n}`;
  if (e.some(x => x.t === 'reduceHalf')) return '防御 半分';
  if (e.some(x => x.t === 'reduceAll')) return '防御 0';
  if (e.some(x => x.t === 'reflect')) return 'はね返す';
  if (e.some(x => x.t === 'endure')) return '根性';
  return c.name;
};
const CardGuardPreview = ({
  db,
  pv,
  compact = false,
  tight = false
}) => {
  if (!pv || !pv.cards.length) return null;
  const names = pv.cards.map(no => {
    const c = cardOf(db, no);
    return c ? `${c.name}(${cardGuardShort(c)})` : '';
  }).filter(Boolean).join('・');
  if (tight) {
    return React.createElement("div", {
      "data-card-guard-preview": pv.after === null ? 'moved' : `${pv.before}-${pv.after}`,
      className: "whitespace-nowrap text-[12px] font-black leading-tight text-white"
    }, pv.after !== null ? React.createElement(React.Fragment, null, "受ける ", React.createElement("span", {
      className: "text-rose-300 line-through decoration-2"
    }, pv.before), " → ", React.createElement("span", {
      className: "text-[14px] text-emerald-300"
    }, pv.after)) : 'これで受ける', React.createElement("span", {
      className: "ml-1 text-[10px] font-bold text-amber-200"
    }, pv.cards.map(no => cardGuardShort(cardOf(db, no))).join('・')));
  }
  return React.createElement("div", {
    "data-card-guard-preview": pv.after === null ? 'moved' : `${pv.before}-${pv.after}`,
    className: "leading-tight"
  }, pv.after !== null && React.createElement("div", {
    className: `${compact ? 'text-[15px]' : 'text-[17px]'} font-black text-white`
  }, "受けるダメージ ", React.createElement("span", {
    className: "text-rose-300 line-through decoration-2"
  }, pv.before), " → ", React.createElement("span", {
    className: "text-[1.3em] text-emerald-300"
  }, pv.after)), React.createElement("div", {
    className: "text-[11px] font-bold text-amber-200",
    style: JA_WRAP_STYLE
  }, names, "を使った"));
};
const cardHitResultOf = f => {
  if (!f || f.heal || f.self || f.reflect || !Number.isFinite(f.base)) return null;
  if ((f.evaded || f.guarded) && f.base !== f.dmg) return {
    kind: f.evaded ? 'evade' : 'guard',
    before: f.base,
    after: f.dmg
  };
  if (!f.evaded && !f.guarded && f.dmg > 0) return {
    kind: 'none'
  };
  return null;
};
const CardHitResult = ({
  f,
  tiny = false
}) => {
  const r = cardHitResultOf(f);
  if (!r) return null;
  if (r.kind === 'none') return React.createElement("span", {
    "data-card-hit-result": "none",
    className: `mh-card-guard-result pointer-events-none absolute left-1/2 ${tiny ? 'top-[62%] text-[9px]' : 'top-[82%] text-[10px]'} z-[51] -translate-x-1/2 whitespace-nowrap rounded-full bg-black/70 px-1.5 font-bold text-slate-200`
  }, "守らなかった");
  return React.createElement("span", {
    "data-card-hit-result": r.kind,
    className: `mh-card-guard-result pointer-events-none absolute left-1/2 top-[-6px] z-[51] -translate-x-1/2 whitespace-nowrap rounded-xl border-2 bg-slate-950/85 px-1.5 text-center font-black leading-tight ${r.kind === 'evade' ? 'border-sky-300 text-sky-100' : 'border-amber-300 text-amber-100'} ${tiny ? 'text-[11px]' : 'text-[13px]'}`
  }, r.kind === 'evade' ? '💨 回避！' : '🛡 防御！', React.createElement("br", null), React.createElement("span", {
    className: "text-rose-300 line-through decoration-2"
  }, r.before), " → ", React.createElement("span", {
    className: `${tiny ? 'text-[15px]' : 'text-[18px]'} text-white`
  }, r.after));
};
const cardUserLabel = (db, c) => {
  if (!c) return '';
  if (c.user === 'any') return '全モンスター';
  if (c.user === 'breeder') return 'ブリーダー';
  const m = Object.values(db.monsters).find(x => x.species === c.user && !x.variant);
  return m ? `${m.name}専用` : c.user;
};
const cardGuardWhyShort = (db, st, c) => {
  const pd = st && st.pending;
  if (!pd || !c || !cardIsGuardKind(c.kind)) return null;
  const q = pd.defender;
  const me = st.players[q];
  const t = pd.targets[pd.ti];
  const target = t ? st.players[t.p].mons[t.m] : null;
  const atk = cardOf(db, pd.main);
  const kindName = {
    pow: 'ちから技',
    int: 'かしこさ技'
  };
  const ev = cardEff(c, 'evade');
  const re = cardEff(c, 'reduce') || cardEff(c, 'reduceHalf') || cardEff(c, 'reduceAll') || cardEff(c, 'reflect');
  if (!c.ready) return '準備中';
  if ((st.forbid[q] || []).includes(c.kind)) return c.kind === 'dge' ? '今は回避できない' : '今は防御できない';
  if (c.guts > me.guts.length) return `ガッツ不足(あと${c.guts - me.guts.length})`;
  if (cardHasEff(c, 'cover')) return '味方をかばうカード';
  if (target && t.p === q && !cardUsableBy(c, target)) return cardUserLabel(db, c);
  if (ev && cardHasEff(atk, 'noEvade')) return 'この技は回避できない';
  if (ev && !ev.kinds.includes(atk.kind)) return `${ev.kinds.map(k => kindName[k] || k).join('・')}だけ`;
  if (ev && ev.minGuts && pd.cost < ev.minGuts) return `ガッツ${ev.minGuts}以上の技だけ`;
  if (re && !re.kinds.includes(atk.kind)) return `${re.kinds.map(k => kindName[k] || k).join('・')}だけ`;
  if (!cardEff(c, 'reflect') && (cardEff(c, 'reduce') || cardEff(c, 'reduceHalf') || cardEff(c, 'reduceAll')) && (cardHasEff(atk, 'noBlockReduce') || (pd.flags || {}).attachNoBlockReduce)) return 'この技は防げない';
  return null;
};
const cardGuardBlockReasons = (db, st) => {
  const pd = st.pending;
  if (!pd) return [];
  const me = st.players[pd.defender];
  const guards = me.hand.map(no => cardOf(db, no)).filter(c => c && cardIsGuardKind(c.kind));
  if (!guards.length) return ['回避・防御のカードなし'];
  const out = [];
  guards.forEach(c => {
    const why = cardGuardWhyShort(db, st, c);
    const line = why ? `「${c.name}」${why}` : null;
    if (line && !out.includes(line)) out.push(line);
  });
  return out.slice(0, 2);
};
const CARD_CPU = 1;
const CARD_DRAG_THRESHOLD = 10;
const CARD_ME = 0;
const cardDeciderOf = st => st.pendingDiscard ? st.pendingDiscard.p : st.phase === 'setup' ? 1 - st.first : cardDecider(st);
if (typeof document !== 'undefined' && document.head && !document.getElementById('mh-card-press-css')) {
  const el = document.createElement('style');
  el.id = 'mh-card-press-css';
  el.textContent = '[data-card-press]{touch-action:manipulation}';
  document.head.appendChild(el);
}
const CARD_PRESS_MOVE_PX = 10;
const useCardLongPress = (onLong, ms = 450) => {
  const timer = useRef(null);
  const fired = useRef(false);
  const last = useRef(null);
  const start = useRef(null);
  const moved = useRef(false);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (no, onTap, opt = {}) => ({
    'data-card-press': true,
    onPointerDown: e => {
      fired.current = false;
      moved.current = false;
      start.current = {
        x: e.clientX,
        y: e.clientY
      };
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        fired.current = true;
        last.current = null;
        onLong(no);
      }, ms);
    },
    onPointerMove: e => {
      const s0 = start.current;
      if (!s0 || moved.current || Math.hypot(e.clientX - s0.x, e.clientY - s0.y) <= CARD_PRESS_MOVE_PX) return;
      moved.current = true;
      clearTimeout(timer.current);
    },
    onPointerUp: () => clearTimeout(timer.current),
    onPointerLeave: () => clearTimeout(timer.current),
    onPointerCancel: () => clearTimeout(timer.current),
    onContextMenu: e => e.preventDefault(),
    onClick: e => {
      if (fired.current) {
        fired.current = false;
        return;
      }
      if (moved.current) {
        moved.current = false;
        return;
      }
      const now = Date.now();
      if (opt.double !== false && last.current && last.current.no === no && now - last.current.at < CARD_DOUBLE_TAP_MS) {
        last.current = null;
        if (opt.undo) opt.undo();
        onLong(no);
        return;
      }
      last.current = {
        no,
        at: now
      };
      if (onTap) onTap(e);
    }
  });
};
const CARD_TEASER_NOTICE_ID = 'update_notice_card_battle_soon_v1';
const CardBattleTeaser = ({
  onClose
}) => {
  const entry = (typeof CHANGELOG !== 'undefined' && Array.isArray(CHANGELOG) ? CHANGELOG : []).find(e => e && e.assistantNotice && e.assistantNotice.id === CARD_TEASER_NOTICE_ID) || null;
  return React.createElement("div", {
    "data-card-teaser": true,
    role: "dialog",
    "aria-modal": "true",
    "aria-label": "MFバトルカード 近日公開",
    onClick: onClose,
    className: "fixed inset-0 flex items-center justify-center overflow-y-auto p-4",
    style: {
      ...cardSafePad('1rem'),
      zIndex: MODAL_Z.dialog,
      backgroundColor: 'rgba(2,6,23,0.88)'
    }
  }, React.createElement("div", {
    onClick: e => e.stopPropagation(),
    className: "w-full max-w-[420px] rounded-3xl border-2 border-amber-300/80 bg-slate-950 p-3 text-white shadow-2xl landscape:max-w-[760px]"
  }, React.createElement("div", {
    className: "landscape:flex landscape:items-start landscape:gap-3"
  }, entry && entry.image && React.createElement("img", {
    src: entry.image,
    alt: "MFバトルカード 近日公開",
    className: "w-full rounded-2xl landscape:w-[46%] landscape:shrink-0"
  }), React.createElement("div", {
    className: "min-w-0 landscape:flex-1"
  }, React.createElement("div", {
    className: "mt-2 flex items-center gap-2 landscape:mt-0"
  }, React.createElement("b", {
    className: "text-[18px] font-black"
  }, "MFバトルカード"), React.createElement("span", {
    className: "rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-black text-slate-950"
  }, "近日公開")), React.createElement("div", {
    className: "mt-1.5 space-y-1"
  }, (entry ? entry.items.filter(t => !/HOMEに入口/.test(t)) : ['近日公開します。']).map((t, i) => React.createElement("p", {
    key: i,
    className: "text-[12px] font-bold leading-relaxed text-slate-200",
    style: JA_WRAP_STYLE
  }, t.split(/(「[^」]+」)/).map((part, k) => /^「[^」]+」$/.test(part) ? React.createElement("span", {
    key: k,
    className: "inline-block whitespace-nowrap"
  }, part) : React.createElement(React.Fragment, {
    key: k
  }, jaWrap(part)))))), React.createElement("button", {
    type: "button",
    "data-card-teaser-close": true,
    onClick: onClose,
    className: "mh-button mh-button-primary mt-3 min-h-[48px] w-full rounded-2xl text-[14px] font-black active:scale-[.98]"
  }, "閉じる")))));
};
const CardResultVsName = ({
  name
}) => React.createElement("span", {
  className: "block min-w-0",
  style: {
    containerType: 'inline-size',
    flex: `${Math.max(2, [...String(name || '')].length)} 1 0`
  }
}, React.createElement("span", {
  className: "block overflow-hidden whitespace-nowrap font-black leading-tight text-white",
  style: {
    fontSize: `clamp(8px, ${(96 / Math.max(1, [...String(name || '')].length)).toFixed(1)}cqw, 13px)`
  }
}, name));
const CardResultVsRow = ({
  meIcon = null,
  meName = 'あなた',
  foeNode = null,
  foeName = '',
  outcome = ''
}) => React.createElement("div", {
  "data-card-result-vs": true,
  className: "flex items-center gap-1.5 rounded-2xl border border-white/10 bg-slate-900/70 px-2 py-1.5"
}, React.createElement("span", {
  "data-card-result-me-icon": true,
  "aria-hidden": "true",
  className: "block h-8 w-8 shrink-0"
}, meIcon || React.createElement("span", {
  className: "grid h-8 w-8 place-items-center rounded-full bg-slate-800 text-[18px]"
}, "🧑")), React.createElement(CardResultVsName, {
  name: meName
}), React.createElement("span", {
  className: "shrink-0 text-[12px] font-black italic text-amber-300"
}, "vs"), React.createElement("span", {
  "aria-hidden": "true",
  className: "block h-8 w-8 shrink-0"
}, foeNode), React.createElement(CardResultVsName, {
  name: foeName
}), outcome && React.createElement("span", {
  "data-card-result-vs-outcome": true,
  className: `shrink-0 rounded-md px-1.5 py-0.5 text-[12px] font-black ${outcome === '勝ち' ? 'bg-amber-300 text-slate-950' : 'bg-slate-700 text-slate-100'}`
}, outcome));
const cardResultLineQuick = result => !!(result && result.outcome !== 'win' && result.facts && Number.isFinite(result.facts.kos) && result.facts.kos === 0);
const CardResultTalk = ({
  a,
  lineScene,
  talkFacts
}) => {
  const [line] = useState(() => cardPickLine(a.id, lineScene, null));
  const [ai, setAi] = useState(null);
  useEffect(() => {
    let alive = true;
    if (talkFacts && cardAiTalkOn()) void cardTalkFetch('after', {
      who: a.id,
      facts: talkFacts,
      samples: cardTalkSamples(a.id, lineScene)
    }).then(r => {
      if (alive && r) setAi(r);
    });
    return () => {
      alive = false;
    };
  }, []);
  const text = ai ? ai.text : line ? line.text : '';
  const face = ai ? ai.face : line ? line.face : 'normal';
  return React.createElement("div", {
    "data-card-result-talk": ai ? 'ai' : 'line',
    className: "flex items-end gap-2 rounded-2xl border border-white/10 bg-slate-900/70 p-2"
  }, React.createElement(CardAssistantArt, {
    src: assistantFullImage(a, face),
    alt: a.name,
    className: "w-[46%]",
    style: {
      height: 'min(220px, 28vh, max(110px, calc(var(--mh-vh) - 460px)))'
    }
  }), React.createElement("div", {
    className: "mb-2 min-w-0 flex-1 rounded-2xl border-2 bg-white px-2 py-1 text-[13px] font-extrabold leading-snug text-[#1f1333]",
    style: {
      borderColor: a.accent,
      ...JA_WRAP_STYLE
    }
  }, cardJaWrap(text)));
};
const CARD_FOE_STYLES = Object.freeze({
  attack: {
    label: '攻撃型',
    note: 'ちから・かしこさの技で、どんどん攻める'
  },
  disrupt: {
    label: '邪魔型',
    note: 'ガッツを減らしたり、こちらのじゃまをする'
  },
  big: {
    label: '大技型',
    note: 'ガッツをためて、大きな技を打つ'
  },
  saveGuts: {
    label: 'ため型',
    note: 'ガッツをためてから動く'
  },
  keepGuard: {
    label: '守り型',
    note: '守りのカードを残して、固く戦う'
  },
  area: {
    label: '全体攻撃型',
    note: '全体攻撃で、まとめてダメージを与える'
  },
  finish: {
    label: 'とどめ型',
    note: '弱ったモンスターを、確実に倒しにくる'
  },
  balance: {
    label: 'バランス型',
    note: '場面に合わせて、まんべんなく戦う'
  },
  flex: {
    label: '臨機応変型',
    note: '場を見て、とどめ・全体攻撃・守りを切り替える'
  },
  mill: {
    label: '山札切れ型',
    note: '山札とガッツを削って、山札切れを狙う'
  }
});
const cardFoeStyle = who => {
  const h = CARD_AI_HABITS[who];
  if (!h) return null;
  if (h.flex) return CARD_FOE_STYLES.flex;
  if (h.mill) return CARD_FOE_STYLES.mill;
  const [k, v] = Object.entries(h).filter(e => typeof e[1] === 'number').sort((a, b) => b[1] - a[1])[0];
  return v <= 1.2 ? CARD_FOE_STYLES.balance : CARD_FOE_STYLES[k] || CARD_FOE_STYLES.balance;
};
const CARD_CUTIN_SCENES = Object.freeze(['myKo', 'theirKo', 'lastMine', 'lastTheirs', 'deckMine', 'deckTheirs']);
const cardBubbleMs = text => Math.min(7000, Math.max(3000, 1800 + 150 * [...String(text || '')].length));
const cardLifeCardIds = () => {
  try {
    const v = typeof assistantLifeCardIds === 'function' ? assistantLifeCardIds() : [];
    return Array.isArray(v) ? v.filter(x => typeof x === 'string' && x) : [];
  } catch (_) {
    return [];
  }
};
const cardLifeAtCard = id => {
  if (typeof id !== 'string' || !id) return false;
  try {
    return typeof assistantLifeAtCard === 'function' ? assistantLifeAtCard(id) === true : false;
  } catch (_) {
    return false;
  }
};
const CARD_LIFE_REWARD_KEY = 'mh_card_life_reward_v1';
const CARD_LIFE_REWARD_MAX = 1;
const cardLifeSlotNow = (now = Date.now()) => {
  try {
    const v = typeof assistantLifeSlotAt === 'function' ? assistantLifeSlotAt(now) : null;
    return v && Number.isFinite(v.abs) && Number.isFinite(v.i) ? v : null;
  } catch (_) {
    return null;
  }
};
const cardLifeRewardNorm = (raw, slot) => {
  const used = {};
  if (Number.isFinite(slot) && raw && typeof raw === 'object' && !Array.isArray(raw) && raw.slot === slot && raw.used && typeof raw.used === 'object' && !Array.isArray(raw.used)) {
    for (const [k, v] of Object.entries(raw.used)) {
      const n = Math.trunc(Number(v));
      if (k && Number.isFinite(n) && n > 0) used[k] = Math.min(n, 99);
    }
  }
  return {
    slot: Number.isFinite(slot) ? slot : null,
    used
  };
};
const cardLifeRewardAfter = (raw, slot, who) => {
  if (!Number.isFinite(slot) || typeof who !== 'string' || !who) return null;
  if (raw && typeof raw === 'object' && Number.isFinite(raw.slot) && raw.slot > slot) return null;
  const cur = cardLifeRewardNorm(raw, slot);
  return {
    slot,
    used: {
      ...cur.used,
      [who]: (cur.used[who] || 0) + 1
    }
  };
};
const CARD_LIFE_REWARD_MEM = {
  raw: null
};
const cardLifeRewardLoad = async () => {
  try {
    CARD_LIFE_REWARD_MEM.raw = await storeGet(CARD_LIFE_REWARD_KEY, null);
  } catch (_) {}
  return CARD_LIFE_REWARD_MEM.raw;
};
const cardLifeRewardLeft = (id, now = Date.now()) => {
  const s = cardLifeSlotNow(now);
  return !!s && typeof id === 'string' && !!id && (cardLifeRewardNorm(CARD_LIFE_REWARD_MEM.raw, s.abs).used[id] || 0) < CARD_LIFE_REWARD_MAX;
};
const cardLifeRewardSpent = (id, now = Date.now()) => {
  const s = cardLifeSlotNow(now);
  if (!s || typeof id !== 'string' || !id || cardLifeRewardLeft(id, now)) return null;
  return {
    next: Number.isFinite(s.to) ? s.to % 24 : null
  };
};
const cardLifeSpentText = (sp, name = '') => `🃏 ${name ? `${name}の` : ''}ごほうびアップは使い切りました…次は${sp && Number.isFinite(sp.next) ? `${sp.next}時` : '次の時間'}から`;
const cardLifeRewardEntry = async (who, slot) => {
  let before = null;
  try {
    before = await storeGet(CARD_LIFE_REWARD_KEY, null);
  } catch (_) {
    return null;
  }
  const next = cardLifeRewardAfter(before, slot, who);
  return next ? {
    key: CARD_LIFE_REWARD_KEY,
    next,
    before
  } : null;
};
const cardGrowStyleOn = () => {
  try {
    return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.cardGrowStyle === true;
  } catch (_) {
    return false;
  }
};
const cardLifeOnMatch = x => {
  try {
    if (typeof assistantLifeOnCardMatch === 'function') assistantLifeOnCardMatch(x);
  } catch (_) {}
};
const CARD_LIFE_INVITE = {
  pending: null,
  app: null
};
const CARD_LIFE_INVITE_TTL_MS = 60 * 1000;
const cardLifeSetApp = app => {
  CARD_LIFE_INVITE.app = app && typeof app === 'object' ? app : null;
  void cardLifeRewardLoad();
  if (typeof ASSISTANT_LIFE_LINKS === 'undefined' || !ASSISTANT_LIFE_LINKS) return;
  ASSISTANT_LIFE_LINKS.cardInvite = CARD_LIFE_INVITE.app && typeof CARD_LIFE_INVITE.app.open === 'function' && (!CARD_LIFE_INVITE.app.visible || CARD_LIFE_INVITE.app.visible()) ? id => {
    CARD_LIFE_INVITE.pending = {
      who: id,
      at: Date.now()
    };
    CARD_LIFE_INVITE.app.open();
  } : null;
};
const cardLifeTakeInvite = () => {
  const p = CARD_LIFE_INVITE.pending;
  CARD_LIFE_INVITE.pending = null;
  return p && typeof p.who === 'string' && Date.now() - p.at < CARD_LIFE_INVITE_TTL_MS ? p.who : null;
};
const cardResultPlain = r => r && r.lifeUp === true && Number.isFinite(r.base) ? r.base : r ? r.got : 0;
const cardResultLifeUp = r => !!r && r.lifeUp === true && Number.isFinite(r.base) && Number.isFinite(r.got) && r.got > r.base;
const cardResultCut = r => !!r && !r.short && Number.isFinite(r.full) && Number.isFinite(cardResultPlain(r)) && cardResultPlain(r) < r.full;
const cardResultCutWhy = (outcome, r) => {
  const turns = `自分のターンが${Number(r.ownTurns) || 0}回。${CARD_LOSE_FULL_TURNS}回で満額`;
  if (outcome !== 'surrender') return turns;
  const byKo = (Number(r.kos) || 0) * CARD_SURRENDER_POINT_PER_KO;
  return byKo < cardLoseScaled(r.full, r.ownTurns) ? `投了は、倒した相手のモンスター1体につき${CARD_SURRENDER_POINT_PER_KO}(倒したのは${Number(r.kos) || 0}体)` : turns;
};
const CARD_FOE_BUILD_NOTE = Object.freeze({
  easy: '好きなモンスターを中心に、のんびり組んでくる。気まぐれなモンスターが混ざることも(カードは第1弾から)',
  normal: '好きなモンスターと、戦い方に合うモンスターで組んでくる。カードはざっくり選ぶ',
  hard: '戦い方に合うモンスターとカードで、しっかり組んでくる(カードは第1弾から)',
  expert: '戦い方に合うモンスターと、全部の弾の強いカードで、しっかり組んでくる',
  master: '全部の弾から本気で組んでくる。あなたのデッキを見て、モンスターを選び直すことも'
});
const CardFoeDeckPicker = ({
  who,
  onChange
}) => {
  const [open, setOpen] = React.useState(false);
  if (typeof cardAiDeckChoices !== 'function' || typeof cardAiDeckChoose !== 'function') return null;
  const list = cardAiDeckChoices(who);
  if (!list.length) return null;
  const chosen = typeof cardAiDeckChosen === 'function' ? cardAiDeckChosen(who) : null;
  const icon = f => typeof CARD_DECK_STYLE_ICON !== 'undefined' && CARD_DECK_STYLE_ICON[f] || '';
  const pick = id => {
    if (typeof Audio_ !== 'undefined') Audio_.fgSe.tap();
    cardAiDeckChoose(who, id);
    setOpen(false);
    if (onChange) onChange();
  };
  const cur = chosen ? list.find(c => c.id === chosen) : null;
  const row = c => React.createElement("button", {
    key: c.id,
    type: "button",
    "data-card-foe-deck-choice": c.id,
    "aria-pressed": chosen === c.id,
    onClick: () => pick(c.id),
    className: `flex w-full items-center gap-1.5 rounded-lg border px-2 py-1 text-left text-[11.5px] font-black ${chosen === c.id ? 'border-amber-300 bg-amber-400 text-slate-950' : 'border-white/15 bg-slate-800 text-slate-100'}`
  }, React.createElement("span", {
    "aria-hidden": "true"
  }, icon(c.face)), React.createElement("span", {
    className: "min-w-0 flex-1",
    style: JA_LABEL_STYLE
  }, c.name), c.past && React.createElement("small", {
    "data-card-foe-deck-period": true,
    className: "shrink-0 text-[10px] font-bold opacity-80"
  }, typeof cardAiDeckPeriodText === 'function' ? cardAiDeckPeriodText(c.from, c.to) : ''));
  const now = list.filter(c => !c.past),
    past = list.filter(c => c.past);
  return React.createElement("div", {
    "data-card-foe-deck-picker": who
  }, React.createElement("button", {
    type: "button",
    "data-card-foe-deck-picker-open": true,
    "aria-expanded": open,
    onClick: () => {
      if (typeof Audio_ !== 'undefined') Audio_.fgSe.tap();
      setOpen(!open);
    },
    className: "flex w-full items-center justify-between gap-2 rounded-lg border border-white/15 bg-slate-800/80 px-2 py-1 text-[11.5px] font-black text-slate-100"
  }, React.createElement("span", {
    className: "min-w-0",
    style: JA_LABEL_STYLE
  }, React.createElement("small", {
    className: "mr-1 text-[10px] text-slate-400"
  }, "デッキ"), cur ? `${icon(cur.face)} ${cur.name}` : 'おまかせ(その日の気分)'), React.createElement("span", {
    "aria-hidden": "true",
    className: "shrink-0 text-slate-400"
  }, open ? '▲' : '▼')), open && React.createElement("div", {
    "data-card-foe-deck-picker-list": true,
    className: "mt-1 space-y-1"
  }, React.createElement("button", {
    type: "button",
    "data-card-foe-deck-choice": "auto",
    "aria-pressed": !chosen,
    onClick: () => pick(null),
    className: `w-full rounded-lg border px-2 py-1 text-left text-[11.5px] font-black ${!chosen ? 'border-amber-300 bg-amber-400 text-slate-950' : 'border-white/15 bg-slate-800 text-slate-100'}`
  }, "おまかせ(その日の気分)"), now.map(row), past.length > 0 && React.createElement("p", {
    className: "pt-0.5 text-[10px] font-black text-slate-400"
  }, "これまでのデッキ"), past.map(row)));
};
const CardFoeStyle = ({
  db,
  who,
  level
}) => {
  const style = cardFoeStyle(who);
  const recipe = CARD_AI_DECKS[who];
  const [, setTick] = React.useState(0);
  if (!style || !recipe) return null;
  const favSpecies = CARD_AI_FAVORITE[who];
  const fav = Object.values(db.monsters).find(m => m.species === favSpecies && !m.variant && String(m.wave) !== 'hybrid') || null;
  const lv = CARD_LEVEL_LABEL[level] || '';
  const upper = level === 'hard' || level === 'expert' || level === 'master';
  const nextStyle = typeof cardAiDeckNextStyle === 'function' ? cardAiDeckNextStyle(who) : null;
  const nextName = nextStyle && typeof cardAssistantDeckDisplayName === 'function' ? cardAssistantDeckDisplayName(who, nextStyle, typeof cardAiDeckNextName === 'function' ? cardAiDeckNextName(who) : null) : null;
  return React.createElement("div", {
    "data-card-foe-style": who,
    className: "space-y-1.5 rounded-2xl border border-white/10 bg-slate-900/70 p-2"
  }, nextStyle && typeof CardFoeDeckChip === 'function' && React.createElement(CardFoeDeckChip, {
    name: nextName,
    styleId: nextStyle,
    kind: "foe",
    compact: true
  }), nextStyle && React.createElement(CardFoeDeckPicker, {
    who: who,
    onChange: () => setTick(n => n + 1)
  }), React.createElement("div", {
    className: "flex flex-wrap items-center gap-x-2 gap-y-1"
  }, React.createElement("span", {
    "data-card-foe-style-label": true,
    className: "shrink-0 rounded-full bg-amber-300 px-2.5 py-0.5 text-[12px] font-black text-slate-950"
  }, style.label), React.createElement("span", {
    className: "min-w-0 text-[11px] font-bold text-slate-200",
    style: JA_WRAP_STYLE
  }, jaWrap(style.note))), fav && React.createElement("div", {
    className: "flex flex-wrap items-center gap-x-2 gap-y-1"
  }, React.createElement("small", {
    className: "shrink-0 text-[10px] font-black text-slate-400"
  }, "好きなモンスター"), React.createElement("span", {
    "data-card-foe-mon": fav.no,
    className: "flex shrink-0 items-center gap-1"
  }, React.createElement("img", {
    src: cardMonArt(fav) || CARD_IMG(fav.img),
    alt: "",
    "aria-hidden": "true",
    className: "h-8 w-8 rounded-md bg-white/10 object-contain"
  }), React.createElement("b", {
    className: "whitespace-nowrap text-[13px] font-black text-amber-100"
  }, fav.name))), upper && Array.isArray(recipe.prefer) && recipe.prefer.length > 0 && React.createElement("div", {
    "data-card-foe-prefer": true,
    className: "text-[11px] font-bold text-slate-200",
    style: JA_WRAP_STYLE
  }, React.createElement("small", {
    className: "mr-1 text-[10px] font-black text-slate-400"
  }, "よく使うカード"), recipe.prefer.map((n, i) => React.createElement("span", {
    key: n,
    className: "inline-block whitespace-nowrap"
  }, n, i < recipe.prefer.length - 1 ? '・' : ''))), React.createElement("div", {
    "data-card-foe-deck-note": true,
    className: "text-[10px] font-bold text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap(`${lv}: ${CARD_FOE_BUILD_NOTE[level] || ''}`)));
};
const cardPlainEffectText = c => {
  if (!c || c.text || (c.effects || []).length) return '';
  if ((c.kind === 'pow' || c.kind === 'int') && Number.isFinite(Number(c.damage))) return `相手のモンスター1体に、${c.damage}ダメージを与える${c.kind === 'pow' ? 'ちから技' : 'かしこさ技'}です。`;
  return '';
};
const CardDetailModal = ({
  db,
  no,
  onClose,
  status = null,
  statusName = '',
  dexInfo = null,
  nav = null
}) => {
  const dexLine = dexInfo ? React.createElement("div", {
    "data-card-detail-dex": true,
    className: "mt-1.5 flex flex-wrap gap-1.5 text-[12px] font-bold"
  }, React.createElement("span", {
    className: "rounded-md bg-violet-900 px-2 py-0.5"
  }, dexInfo.pack), React.createElement("span", {
    className: `rounded-md px-2 py-0.5 ${dexInfo.have > 0 ? 'bg-emerald-900' : 'bg-slate-700'}`
  }, dexInfo.have > 0 ? `持っている${dexInfo.have}枚` : 'まだ持っていない')) : null;
  const c = cardOf(db, no);
  const m = c ? null : cardMonsterOf(db, no);
  const navBtn = (dir, fn) => React.createElement("button", {
    type: "button",
    "data-card-detail-nav": dir,
    "aria-label": dir === 'prev' ? '前のカード' : '次のカード',
    disabled: !fn,
    onClick: e => {
      e.stopPropagation();
      if (fn) {
        Audio_.fgSe.tap();
        fn();
      }
    },
    className: "mh-button flex h-12 w-11 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-slate-800 text-[18px] font-black text-white active:scale-95 disabled:opacity-25"
  }, dir === 'prev' ? '◀' : '▶');
  return (React.createElement("div", {
      "data-card-detail": true,
      onClick: onClose,
      className: "fixed inset-0 flex flex-col items-center justify-center gap-3 overflow-y-auto px-4 py-6",
      style: {
        ...cardSafePad('1.5rem'),
        zIndex: MODAL_Z.dialog + 100,
        backgroundColor: 'rgba(2,6,23,0.94)'
      },
      role: "dialog",
      "aria-label": "カードの詳しい画面"
    }, nav ? React.createElement("div", {
      "data-card-detail-navrow": true,
      className: "flex w-full max-w-sm flex-col items-center gap-1"
    }, React.createElement("div", {
      className: "flex w-full items-center justify-center gap-2"
    }, navBtn('prev', nav.onPrev), React.createElement(CardShine, {
      kind: cardShineOf(db, no),
      className: "w-fit min-w-0 rounded-xl"
    }, React.createElement("img", {
      src: CARD_IMG(c ? c.img : m ? m.img : no, 'l'),
      alt: c ? c.name : m ? m.name : '',
      className: "w-[min(62vw,280px)] min-w-0 rounded-xl shadow-2xl landscape:h-[32vh] landscape:w-auto"
    })), navBtn('next', nav.onNext)), React.createElement("span", {
      "data-card-detail-pos": true,
      className: "text-[12px] font-bold text-slate-400"
    }, nav.pos)) : React.createElement(CardShine, {
      kind: cardShineOf(db, no),
      className: "w-fit rounded-xl"
    }, React.createElement("img", {
      src: CARD_IMG(c ? c.img : m ? m.img : no, 'l'),
      alt: c ? c.name : m ? m.name : '',
      className: "w-[min(78vw,300px)] rounded-xl shadow-2xl landscape:h-[32vh] landscape:w-auto"
    })), c && React.createElement("div", {
      className: "w-full max-w-sm rounded-2xl border border-white/15 bg-slate-900/90 p-3 text-slate-100"
    }, React.createElement("div", {
      className: "text-lg font-black"
    }, c.name), React.createElement("div", {
      className: "mt-1 flex flex-wrap gap-1.5 text-[12px] font-bold"
    }, React.createElement("span", {
      className: "rounded-md bg-indigo-900 px-2 py-0.5"
    }, CARD_KIND_LABEL[c.kind]), React.createElement("span", {
      className: "rounded-md bg-amber-900 px-2 py-0.5"
    }, "ガッツ", c.guts), c.damage !== null && c.damage !== undefined && React.createElement("span", {
      className: "rounded-md bg-rose-900 px-2 py-0.5"
    }, "ダメージ", c.damage), React.createElement("span", {
      className: "rounded-md bg-slate-700 px-2 py-0.5"
    }, cardUserLabel(db, c)), React.createElement("span", {
      className: "rounded-md bg-slate-800 px-2 py-0.5 text-slate-400"
    }, "No.", c.dispNo || c.no)), dexLine, c.text && React.createElement("p", {
      className: "mt-2 text-[14px] font-bold leading-relaxed",
      style: JA_WRAP_STYLE
    }, cardJaWrap(c.text)), !c.text && cardPlainEffectText(c) && React.createElement("p", {
      "data-card-detail-plain": true,
      className: "mt-2 text-[14px] font-bold leading-relaxed",
      style: JA_LABEL_STYLE
    }, jaWrap(cardPlainEffectText(c))), c.note && React.createElement("p", {
      "data-card-detail-note": true,
      className: "mt-1.5 text-[12px] font-bold leading-relaxed text-sky-200",
      style: JA_LABEL_STYLE
    }, jaWrap(c.note)), !c.ready && React.createElement("p", {
      className: "mt-2 text-[12px] font-bold text-amber-300",
      style: JA_LABEL_STYLE
    }, jaWrap('このカードは準備中です(まだデッキに入れられません)'))), m && React.createElement("div", {
      className: "w-full max-w-sm rounded-2xl border border-white/15 bg-slate-900/90 p-3 text-slate-100"
    }, React.createElement("div", {
      className: "text-lg font-black"
    }, m.name), React.createElement("div", {
      className: "mt-1 flex flex-wrap gap-1.5 text-[12px] font-bold"
    }, React.createElement("span", {
      className: "rounded-md bg-emerald-900 px-2 py-0.5"
    }, "ライフ", m.life), React.createElement("span", {
      className: "rounded-md bg-sky-900 px-2 py-0.5"
    }, CARD_TYPE_LABEL[m.type]), React.createElement("span", {
      className: "rounded-md bg-slate-800 px-2 py-0.5 text-slate-400"
    }, "No.", m.dispNo || m.no)), dexLine, m.dexOnly && React.createElement("p", {
      "data-card-dex-only": true,
      className: "mt-2 text-[12px] font-bold text-amber-300",
      style: JA_LABEL_STYLE
    }, jaWrap('まだ手に入らないカードです(パックには入っていません)'))), m && status && status.length > 0 && React.createElement("div", {
      "data-card-detail-status": true,
      className: "w-full max-w-sm rounded-2xl border border-amber-300/50 bg-slate-900/90 p-3 text-slate-100"
    }, React.createElement("div", {
      className: "mb-1.5 text-[13px] font-black text-amber-200",
      style: JA_WRAP_STYLE
    }, statusName || m.name, "にかかっている効果"), React.createElement(CardStatusList, {
      list: status
    })), React.createElement("button", {
      type: "button",
      onClick: onClose,
      className: "mh-button mh-button-secondary min-h-[48px] w-full max-w-sm rounded-2xl border border-white/20 bg-slate-900 font-black"
    }, "閉じる"))
  );
};
const CardDiscardModal = ({
  db,
  st,
  initial = CARD_ME,
  onDetail,
  onClose
}) => {
  const [tab, setTab] = useState(initial);
  const press = useCardLongPress(onDetail);
  const list = st.players[tab].discard.slice().reverse();
  return React.createElement(ModalFrame, {
    label: "捨て札",
    border: "border-indigo-400/70",
    onClose: onClose
  }, React.createElement("div", {
    "data-card-discard": true,
    className: "mb-2 grid grid-cols-2 gap-2"
  }, [CARD_ME, CARD_CPU].map(p => React.createElement("button", {
    key: p,
    type: "button",
    onClick: () => setTab(p),
    className: `min-h-[44px] rounded-xl border text-[13px] font-black ${tab === p ? 'border-amber-300 bg-amber-500/20 text-amber-100' : 'border-white/15 bg-slate-900 text-slate-300'}`
  }, p === CARD_ME ? '自分の捨て札' : '相手の捨て札', "(", st.players[p].discard.length, ")"))), React.createElement("div", {
    className: "grid max-h-[60vh] grid-cols-4 gap-1.5 overflow-y-auto"
  }, list.length === 0 && React.createElement("p", {
    className: "col-span-4 py-6 text-center text-[13px] font-bold text-slate-400"
  }, "まだありません"), list.map((no, i) => {
    const c = cardOf(db, no);
    return React.createElement("div", _extends({
      key: `${no}-${i}`
    }, press(no, () => onDetail(no), {
      double: false
    }), {
      role: "button",
      "data-card-discard-item": no,
      className: "flex cursor-pointer flex-col items-center active:scale-95",
      style: {
        containerType: 'inline-size'
      }
    }), React.createElement("img", {
      src: CARD_IMG(c ? c.img : no),
      alt: c ? c.name : no,
      loading: "lazy",
      className: "w-full rounded-md"
    }), React.createElement(CardDiscardName, {
      name: c ? c.name : no
    }));
  })), React.createElement("p", {
    className: "mt-2 text-center text-[11px] font-bold text-slate-400",
    style: JA_LABEL_STYLE
  }, jaWrap('カードをタップすると詳しく見られます')), React.createElement("div", {
    className: "mt-2"
  }, React.createElement(ModalCloseButton, {
    onClick: onClose
  })));
};
const CardTurnLogSheet = ({
  st,
  meName,
  foeName,
  onClose,
  tac = []
}) => {
  const turns = [];
  for (const l of st.log) {
    if (!turns.length || turns[turns.length - 1].turn !== l.turn) turns.push({
      turn: l.turn,
      head: '',
      lines: [],
      tac: []
    });
    const t = turns[turns.length - 1];
    if (l.kind === 'turn') t.head = l.text;else t.lines.push(cardLogText(l));
  }
  tac.forEach(x => {
    const t = turns.find(y => y.turn === x.turn);
    if (t) t.tac.push(x.text);
  });
  const list = turns.filter(t => t.lines.length || t.head).reverse();
  return React.createElement("div", {
    "data-card-log-sheet": true,
    className: "fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-3 sm:items-center",
    style: cardSafePad('.75rem'),
    onClick: onClose
  }, React.createElement("div", {
    className: "flex max-h-[80%] w-full max-w-md flex-col rounded-2xl border border-white/15 bg-slate-950 p-3",
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    className: "mb-2 text-[15px] font-black text-amber-200"
  }, "ターンの記録"), React.createElement("div", {
    className: "min-h-0 flex-1 space-y-2 overflow-y-auto mh-scroll"
  }, list.map(t => React.createElement("div", {
    key: t.turn,
    "data-card-log-turn": t.turn,
    className: "rounded-xl border border-white/10 bg-white/5 p-2"
  }, React.createElement("div", {
    "data-card-fit": true,
    className: "text-[12px] font-black text-violet-200",
    style: JA_WRAP_STYLE
  }, jaWrap(t.head || `ターン${t.turn}`)), t.lines.map((x, i) => React.createElement("div", {
    key: i,
    "data-card-fit": true,
    className: "text-[13px] font-bold leading-snug text-white",
    style: JA_WRAP_STYLE
  }, jaWrap(x))), t.tac.map((x, i) => React.createElement("div", {
    key: `t${i}`,
    "data-card-log-tactic": true,
    className: "mt-0.5 rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[12px] font-bold leading-snug text-amber-100",
    style: JA_WRAP_STYLE
  }, jaWrap(`📜 ${x}`))))), !list.length && React.createElement("div", {
    className: "text-[13px] font-bold text-slate-400"
  }, "まだ記録がありません")), React.createElement("button", {
    type: "button",
    onClick: onClose,
    className: "mh-button mh-button-secondary mt-2 min-h-[44px] rounded-xl font-black"
  }, "閉じる")));
};
const CARD_KEEP_WORDS = /(「[^「」\s]{1,8}」|ひととおり[だ。]*|[^\s、。「」『』（）()]{2,3}[！？!?…‥〜～♡♪]+[wｗ笑]*[。、]*|[^\s、。「」『』（）()]{2}[wｗ]+(?![A-Za-zＡ-Ｚａ-ｚ]))/;
const cardJaWrap = text => String(text ?? '').split(CARD_KEEP_WORDS).map((t, i) => i % 2 === 1 ? React.createElement("span", {
  key: i,
  "data-ja-keep": true,
  style: {
    whiteSpace: 'nowrap'
  }
}, t) : React.createElement(React.Fragment, {
  key: i
}, jaWrap(t)));
const CardMonName = ({
  name,
  w,
  two = false
}) => {
  const len = Math.max(1, String(name || '').length);
  const fs = Math.max(10, Math.min(12, Math.floor(w / len)));
  const k = Math.min(1, w / (len * fs));
  return React.createElement("div", {
    "data-card-mon-name": true,
    className: "whitespace-nowrap font-black leading-tight",
    style: {
      fontSize: fs,
      transform: k < 1 ? `scaleX(${k})` : undefined,
      transformOrigin: 'left',
      width: k < 1 ? `${w / k}px` : undefined
    }
  }, name);
};
const CardDiscardName = ({
  name
}) => {
  const one = !String(jaWrapPoints(name)).includes('\u200B');
  const len = Math.max(1, String(name).length);
  return React.createElement("span", {
    "data-card-discard-name": true,
    className: "mt-0.5 w-full text-center font-bold leading-tight text-slate-200",
    style: one ? {
      fontSize: `min(10px, calc(100cqw / ${len + 0.5}))`,
      whiteSpace: 'nowrap'
    } : {
      fontSize: 10,
      ...JA_WRAP_STYLE
    }
  }, one ? name : jaWrap(name));
};
const CardMonSlot = ({
  db,
  st,
  p,
  m,
  mark = null,
  fx = [],
  onTap,
  press,
  compact = false,
  tiny = false,
  wide = false,
  grow = false,
  motion = null,
  calm = false,
  guardTag = '',
  onStatus = null,
  statusLock = false,
  onPressMon = null
}) => {
  const mon = st.players[p].mons[m];
  const art = cardMonArtOk(mon);
  const ty = cardMonType(mon, st.turn);
  const opp = p === CARD_CPU;
  const pct = Math.max(0, Math.round(mon.life / mon.max * 100));
  const stunned = mon.stunTurn === st.turn + (st.active === p ? 0 : 1) && !mon.ko;
  const pills = cardMonStatuses(st, p, m).filter(x => x.pill);
  const pillMax = tiny ? 1 : 2;
  const info = React.createElement("div", {
    className: "flex items-center gap-1"
  }, React.createElement("span", {
    "data-card-flip": mon.ko ? 'ko' : undefined,
    className: `relative block ${tiny ? 'h-[40px] w-[28px]' : 'h-[52px] w-[37px]'} shrink-0 ${mon.ko ? 'mh-card-flip' : ''}`
  }, React.createElement("img", {
    src: CARD_IMG(cardMonsterOf(db, mon.no).img),
    alt: mon.name,
    className: `mh-card-flip-face ${tiny ? 'h-[40px] w-[28px]' : 'h-[52px] w-[37px]'} rounded-[3px] object-cover shadow ${mon.ko ? 'grayscale opacity-40' : ''}`
  }), mon.ko && React.createElement("span", {
    className: "mh-card-flip-back",
    "aria-hidden": "true",
    style: {
      backgroundImage: `url(${CARD_BACK_IMG()})`,
      backgroundSize: '100% 100%',
      border: 0
    }
  })), React.createElement("div", {
    className: `${tiny ? 'w-[56px]' : 'w-[62px]'} min-w-0`
  }, React.createElement(CardMonName, {
    name: mon.name,
    w: tiny ? 56 : 62,
    two: !tiny
  }), React.createElement("div", {
    className: `flex items-center gap-1 whitespace-nowrap ${tiny ? 'text-[13px]' : 'text-[14px]'} font-black leading-tight`
  }, mon.life, React.createElement("span", {
    className: `${tiny ? 'text-[10px]' : 'text-[11px]'} text-slate-300`
  }, " / ", mon.max), React.createElement("span", {
    "data-card-mon-type": ty,
    className: `ml-auto rounded ${tiny ? 'px-0.5 text-[9px]' : 'px-1 text-[10px]'} font-bold ${CARD_TYPE_TONE[ty] || CARD_TYPE_TONE.ground}`
  }, CARD_TYPE_LABEL[ty])), React.createElement("div", {
    className: "h-[6px] overflow-hidden rounded bg-slate-700"
  }, React.createElement("div", {
    className: `h-full ${pct > 50 ? 'bg-emerald-400' : pct > 25 ? 'bg-amber-400' : 'bg-rose-500'}`,
    style: {
      width: `${pct}%`
    }
  })), stunned && React.createElement("span", {
    "data-card-stunned": true,
    className: `inline-block whitespace-nowrap rounded bg-rose-900 font-bold ${tiny ? 'px-0.5 text-[9px] leading-tight' : 'ml-0.5 px-1 text-[10px]'}`
  }, "攻撃できない")));
  const wideArtH = 'clamp(40px, calc((var(--mh-vh, 100svh) - 262px) / 2), 64px)';
  const growH = grow && !wide && (tiny || compact) ? tiny ? 'clamp(44px, calc((var(--mh-vh, 100svh) - 576px) / 2 + 44px), 76px)' : `clamp(56px, calc((var(--mh-vh, 100svh) - 640px) / 2 + 56px), ${opp ? 84 : 96}px)` : null;
  const artSize = wide ? 'max-w-[88px]' : tiny ? 'max-h-[44px] max-w-[60px]' : compact ? 'max-h-[56px] max-w-[72px]' : opp ? 'max-h-[78px] max-w-[96px]' : 'max-h-[106px] max-w-[126px]';
  const artFit = art ? cardFieldArtTransform(art, opp) : null;
  const kira = art && !mon.ko ? cardKiraOf(db, mon.no) : null;
  const imgEl = art ? cardKiraWrap(kira, React.createElement("img", {
    src: art,
    alt: "",
    onError: cardArtOnError(art, CARD_IMG(cardMonsterOf(db, mon.no).img)),
    style: {
      ...(wide ? {
        maxHeight: wideArtH
      } : null),
      ...(growH ? {
        maxHeight: growH,
        maxWidth: `calc(${growH} * 1.36)`
      } : null),
      ...(artFit ? {
        transform: artFit
      } : null)
    },
    className: `${artSize} object-contain drop-shadow-[0_6px_6px_rgba(0,0,0,.6)] ${opp && !artFit ? '-scale-x-100' : ''}`
  }), {
    src: art,
    transform: artFit || (opp ? 'scaleX(-1)' : null),
    calm
  }) : React.createElement("img", {
    src: CARD_IMG(cardMonsterOf(db, mon.no).img),
    alt: "",
    className: `${tiny ? 'h-[42px]' : compact ? 'h-[54px]' : 'h-[74px]'} rounded-md object-cover`
  });
  const mv = motion && (!mon.ko || motion.type === 'attack') ? motion : null;
  const idleBody = art && !mv && !mon.ko && !calm ? cardIdleBodyOf(mon, ty) : null;
  const hitSil = mv && mv.type === 'hit' && art ? (() => {
    const mk = `url("${art}")`;
    const tf = artFit || (opp ? 'scaleX(-1)' : null);
    return React.createElement("span", {
      key: `${mv.key}-f`,
      "data-card-hit-flash": "sil",
      className: "mh-card-hit-flash mh-card-hit-flash-sil",
      "aria-hidden": "true",
      style: {
        WebkitMaskImage: mk,
        maskImage: mk,
        WebkitMaskSize: '100% 100%',
        maskSize: '100% 100%',
        WebkitMaskRepeat: 'no-repeat',
        maskRepeat: 'no-repeat',
        ...(tf ? {
          transform: tf
        } : null)
      }
    });
  })() : null;
  const poseClass = mon.ko ? 'mh-card-ko' : mv && mv.type === 'hit' ? calm ? 'mh-card-hit-calm' : 'mh-card-hit' : mv && mv.type === 'dodge' ? 'mh-card-dodge' : mv && mv.type === 'jump' ? 'mh-card-jump' : mv && mv.type === 'guard' ? 'mh-card-guard' : '';
  const artEl = React.createElement("div", {
    "data-card-art": `${p}-${m}`,
    className: `relative flex ${wide ? '' : tiny ? 'h-[44px]' : compact ? 'h-[56px]' : opp ? 'h-[78px]' : 'h-[106px]'} w-full items-end justify-center`,
    style: {
      isolation: 'isolate',
      ...(wide ? {
        height: wideArtH
      } : null),
      ...(growH ? {
        height: growH
      } : null),
      ...(mv && mv.type === 'attack' ? {
        '--atk-dx': `${mv.dx}px`,
        '--atk-dy': `${mv.dy}px`,
        zIndex: 40
      } : null)
    }
  }, mv && mv.type === 'attack' && mv.kind ? React.createElement(SkillFxMotion, {
    key: mv.key,
    kind: mv.kind,
    image: imgEl
  }) : React.createElement("div", {
    key: mv ? mv.key : 'still',
    "data-card-pose": mon.ko ? 'ko' : mv ? mv.type : 'still',
    className: `flex items-end justify-center ${poseClass}`
  }, idleBody ? React.createElement("span", {
    "data-card-idle": idleBody,
    className: `mon-idle mon-idle--${idleBody}`,
    style: cardIdleStyleOf(idleBody, p, m, mon.no)
  }, imgEl) : hitSil ? React.createElement("span", {
    className: "relative inline-flex items-end justify-center"
  }, imgEl, hitSil) : imgEl), mv && mv.type === 'dodge' && React.createElement("div", {
    key: `${mv.key}-a`,
    className: "mh-card-afterimage",
    "aria-hidden": "true"
  }, imgEl), mv && mv.type === 'jump' && React.createElement("span", {
    key: `${mv.key}-j`,
    "data-card-air-mark": true,
    className: "mh-card-air-mark"
  }, "空中"), mv && mv.type === 'hit' && !art && React.createElement("span", {
    key: `${mv.key}-f`,
    "data-card-hit-flash": true,
    className: "mh-card-hit-flash",
    "aria-hidden": "true"
  }), mv && mv.type === 'guard' && React.createElement("span", {
    key: `${mv.key}-s`,
    className: "mh-card-shield",
    "aria-hidden": "true"
  }), mv && mv.type === 'guard' && mv.label && React.createElement("span", {
    key: `${mv.key}-n`,
    "data-card-guard-num": true,
    className: "mh-card-guard-num"
  }, mv.label), guardTag && React.createElement("span", {
    "data-card-guard-tag": true,
    className: `pointer-events-none absolute left-1/2 top-0 z-[45] -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-black shadow ${/回避/.test(guardTag) ? 'bg-sky-300 text-slate-950 shadow-[0_0_12px_rgba(125,211,252,.8)]' : 'bg-amber-400 text-slate-950 shadow-[0_0_12px_rgba(245,158,11,.8)]'}`
  }, /回避/.test(guardTag) ? '💨' : '🛡', " ", guardTag), mon.ko && React.createElement("span", {
    className: "absolute bottom-2 rounded bg-black/70 px-1.5 text-[12px] font-black text-slate-300"
  }, "KO"), fx.map(f => React.createElement("span", {
    key: f.key,
    "data-card-dmg-num": f.dmg > 0 ? f.dmg : undefined,
    className: `pointer-events-none absolute ${tiny ? 'top-0' : 'top-[26%]'} z-[50] font-black ${f.dmg > 0 ? `mh-card-dmg-pop ${tiny ? 'text-[28px]' : 'text-[42px]'} leading-none text-rose-500` : 'text-[30px] text-sky-200'}`,
    style: {
      WebkitTextStroke: f.dmg > 0 ? '2px #fff' : '1px #0369a1',
      textShadow: f.dmg > 0 ? '0 4px 0 #7f1d1d, 0 0 18px rgba(239,68,68,.8)' : '0 0 10px rgba(248,113,113,.8)'
    }
  }, f.dmg > 0 ? `−${f.dmg}` : f.heal ? `＋${f.heal}` : 'ミス')), fx.map(f => React.createElement(CardHitResult, {
    key: `${f.key}-r`,
    f: f,
    tiny: tiny
  })), pills.length > 0 && React.createElement("div", {
    "data-card-status": `${p}-${m}`,
    className: `absolute inset-x-0 ${opp ? 'top-0' : 'bottom-0'} z-[30] flex items-center justify-center gap-0.5 ${statusLock ? 'pointer-events-none' : ''}`
  }, pills.slice(0, pillMax).map(x => React.createElement("span", {
    key: x.key,
    "data-card-status-pill": x.key,
    className: `pointer-events-none whitespace-nowrap rounded-full px-1 text-[9px] font-black leading-[14px] shadow ${CARD_STATUS_TONE[x.tone] || CARD_STATUS_TONE.down}`
  }, x.short, x.left ? ` ${x.left}` : '')), pills.length > pillMax && (onStatus && !statusLock ? React.createElement("button", {
    type: "button",
    "data-card-status-more": true,
    onPointerDown: e => e.stopPropagation(),
    onClick: e => {
      e.stopPropagation();
      onStatus(p, m);
    },
    className: "whitespace-nowrap rounded-full bg-slate-950/90 px-1.5 text-[9px] font-black leading-[14px] text-white ring-1 ring-white/50"
  }, "+", pills.length - pillMax) : React.createElement("span", {
    "data-card-status-more": true,
    className: "pointer-events-none whitespace-nowrap rounded-full bg-slate-950/90 px-1.5 text-[9px] font-black leading-[14px] text-white ring-1 ring-white/50"
  }, "+", pills.length - pillMax))));
  const ring = mark === 'drop' ? 'ring-4 ring-emerald-300 bg-emerald-400/15' : mark === 'target' ? 'ring-4 ring-rose-400' : mark === 'user' ? 'ring-4 ring-amber-300' : mark === 'acting' ? 'ring-2 ring-amber-300/80' : '';
  return React.createElement("div", _extends({
    "data-card-mon": `${p}-${m}`
  }, press ? (() => {
    const h = press(mon.no, onTap);
    return onPressMon ? {
      ...h,
      onPointerDown: e => {
        onPressMon(p, m);
        h.onPointerDown(e);
      }
    } : h;
  })() : {
    onClick: onTap
  }, {
    className: `relative flex w-[31%] flex-col items-center rounded-xl p-0.5 ${ring}`,
    style: motion && motion.type === 'attack' ? {
      zIndex: 40
    } : undefined
  }), opp ? React.createElement(React.Fragment, null, info, artEl) : React.createElement(React.Fragment, null, artEl, info));
};
const CardGutsFlight = ({
  g,
  still = false
}) => {
  const [go, setGo] = useState(false);
  useEffect(() => {
    const r = requestAnimationFrame(() => requestAnimationFrame(() => setGo(true)));
    return () => cancelAnimationFrame(r);
  }, []);
  const w = 30,
    h = 42;
  const tx = g.to.x + g.to.w / 2 - w / 2,
    ty = g.to.y + g.to.h / 2 - h / 2;
  return React.createElement(React.Fragment, null, !still && g.items.map((it, k) => {
    const fx = it.from.x + it.from.w / 2 - w / 2,
      fy = it.from.y + it.from.h / 2 - h / 2;
    return React.createElement("span", {
      key: k,
      "data-card-guts-fly": g.p,
      className: "absolute left-0 top-0 block overflow-hidden rounded-[4px] border border-amber-200/80 shadow-[0_4px_10px_rgba(0,0,0,.6)]",
      style: {
        width: w,
        height: h,
        transform: `translate(${go ? tx : fx}px, ${go ? ty : fy}px) scale(${go ? 0.55 : 1})`,
        opacity: go ? 0.2 : 1,
        transition: `transform 480ms cubic-bezier(.5,0,.75,.4) ${it.delay}ms, opacity 480ms ease-in ${it.delay}ms`
      }
    }, React.createElement("img", {
      src: it.img || CARD_BACK_IMG(),
      alt: "",
      className: "h-full w-full object-cover"
    }));
  }), React.createElement("span", {
    "data-card-guts-plus": g.p,
    className: "absolute rounded-full bg-amber-400 px-1.5 py-0.5 text-[12px] font-black text-slate-950 shadow-lg",
    style: {
      left: g.to.x + g.to.w - 6,
      top: g.to.y - 14,
      opacity: go ? 1 : 0,
      transition: `opacity 200ms ease-out ${still ? 0 : 420 + 90 * (g.n - 1)}ms`
    }
  }, "+", g.n));
};
const CardFitLabel = ({
  children,
  max = 14,
  min = 9
}) => {
  const ref = useRef(null);
  const [size, setSize] = useState(max);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const over = v => {
      el.style.fontSize = `${v}px`;
      return el.scrollWidth > el.clientWidth + 0.5;
    };
    const fit = () => {
      let s = max;
      if (over(max)) {
        const steps = Math.ceil((max - min) * 2);
        let lo = 1,
          hi = steps,
          best = steps;
        while (lo <= hi) {
          const k = lo + hi >> 1;
          if (!over(max - k * 0.5) || k === steps) {
            best = Math.min(best, k);
            hi = k - 1;
          } else lo = k + 1;
        }
        s = max - best * 0.5;
        el.style.fontSize = `${s}px`;
      }
      setSize(s);
    };
    fit();
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null;
    if (ro && el.parentElement) ro.observe(el.parentElement);
    return () => {
      if (ro) ro.disconnect();
    };
  }, [children, max, min]);
  return React.createElement("span", {
    ref: ref,
    "data-card-fit-label": true,
    className: "block w-full overflow-hidden whitespace-nowrap px-1 leading-tight",
    style: {
      fontSize: `${size}px`
    }
  }, children);
};
const CardAutoQuick = ({
  db,
  game,
  onActLog = null,
  onFinish
}) => {
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return undefined;
    done.current = true;
    const t = setTimeout(() => {
      const pols = [cardSharePolicy(game.auto.tactics, game.auto.level, {
        sameBlood: !!game.auto.sameBlood
      }), cardSharePolicy(game.share.tactics, game.level, {
        sameBlood: !!game.cpuSameBlood
      })];
      const r = cardShareAutoFinish(db, game.st, pols);
      if (onActLog) r.acts.forEach(([by, act]) => onActLog(by, act));
      void onFinish({
        outcome: r.st.winner === CARD_ME ? 'win' : 'lose',
        st: r.st
      });
    }, 50);
    return () => {
      clearTimeout(t);
    };
  }, []);
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-card-auto-quick": true,
    className: `${SCREEN_SHELL_CLASS} items-center justify-center`
  }, React.createElement("p", {
    className: "text-[16px] font-black text-amber-100"
  }, "⏩ 結果を出しています…"));
};
const CardBattleBoard = ({
  db,
  game,
  onFinish,
  onProgress = null,
  quickRun = null,
  meProfile = null,
  meIcon = null,
  onActLog = null
}) => {
  const settings = normalizeCardSettings(game.settings);
  const autoGame = game.auto && game.auto.tactics && !game.replay && !game.pvp && !game.watch ? game.auto : null;
  const [autoOn, setAutoOn] = useState(!!autoGame);
  const [autoSpeed, setAutoSpeed] = useState(1);
  const [skipAsk, setSkipAsk] = useState(false);
  const skippedRef = useRef(false);
  const pace = (CARD_THINK_PACE[settings.think] || 1) / (autoGame ? autoSpeed : 1);
  const pressMs = CARD_PRESS_MS[settings.press] || 450;
  const confirmOn = key => settings[key] === 'ON' && !game.tutorial && !game.demo && !(typeof window !== 'undefined' && window.__mhCardPvpAuto);
  const replay = game.replay || null;
  const watch = game.watch || null;
  const tourReplay = replay && replay.tour ? replay.tour : null;
  const pvp = game.pvp || (replay && (replay.kind === 'pvp' || tourReplay) ? replay.foe : null) || (watch ? watch.top : null);
  const pvpLive = pvp && !replay && !watch;
  const meName = watch ? watch.bottom.name : tourReplay ? tourReplay.me.name : 'あなた';
  const [watchEnd, setWatchEnd] = useState(null);
  const [watchEyes, setWatchEyes] = useState(0);
  const [watchEndHide, setWatchEndHide] = useState(false);
  const [replayAt, setReplayAt] = useState(0);
  const share = game.share || null;
  const raid = game.raid || null;
  const who = pvp ? {
    id: 'pvp',
    name: pvp.name,
    accent: '#38bdf8'
  } : raid ? {
    id: 'raid',
    name: raid.bossName,
    accent: '#ef4444'
  } : share ? {
    id: 'share',
    name: share.name,
    accent: '#34d399'
  } : ASSISTANTS.find(a => a.id === game.who) || ASSISTANTS[0];
  const policy = useMemo(() => raid && typeof cardRaidBossPolicy === 'function' ? cardRaidBossPolicy(raid.tier) : share && typeof cardSharePolicy === 'function' ? cardSharePolicy(share.tactics, game.level, {
    sameBlood: !!game.cpuSameBlood
  }) : cardAiPolicy(game.who, game.level, {
    sameBlood: !!game.cpuSameBlood
  }), [game.who, game.level, game.cpuSameBlood]);
  const autoControls = label => React.createElement(React.Fragment, null, label && React.createElement("span", {
    className: "min-w-0 flex-1 truncate text-[12px] font-black text-sky-100"
  }, autoOn ? '🤖 オートで戦っています' : '🖐 自分で操作しています'), [1, 2, 4].map(x => React.createElement("button", {
    key: x,
    type: "button",
    "data-card-auto-speed": x,
    "aria-pressed": autoSpeed === x,
    onClick: () => {
      Audio_.fgSe.tap();
      setAutoSpeed(x);
    },
    className: `min-h-[30px] rounded-lg px-2 text-[12px] font-black ${autoSpeed === x ? 'bg-sky-300 text-slate-950' : 'bg-slate-800 text-slate-200'}`
  }, `×${x}`)), React.createElement("button", {
    type: "button",
    "data-card-auto-toggle": true,
    onClick: () => {
      Audio_.fgSe.tap();
      setAutoOn(v => !v);
    },
    className: "min-h-[30px] shrink-0 rounded-lg border border-white/30 px-2 text-[12px] font-black text-white"
  }, autoOn ? '🖐 自分で' : '🤖 オート'), React.createElement("button", {
    type: "button",
    "data-card-auto-skip": true,
    onClick: () => {
      Audio_.fgSe.tap();
      setSkipAsk(true);
    },
    className: "min-h-[30px] shrink-0 rounded-lg bg-amber-400 px-2 text-[12px] font-black text-slate-950"
  }, "⏩ 結果へ"));
  const autoCompact = React.createElement(React.Fragment, null, React.createElement("button", {
    type: "button",
    "data-card-auto-speed": autoSpeed,
    "data-card-auto-speed-cycle": true,
    "aria-label": `速さ ×${autoSpeed}(押すと変わる)`,
    onClick: () => {
      Audio_.fgSe.tap();
      setAutoSpeed(v => v === 1 ? 2 : v === 2 ? 4 : 1);
    },
    className: "min-h-[30px] shrink-0 rounded-lg bg-sky-300 px-1.5 text-[12px] font-black tabular-nums text-slate-950"
  }, `×${autoSpeed}`), React.createElement("button", {
    type: "button",
    "data-card-auto-toggle": true,
    onClick: () => {
      Audio_.fgSe.tap();
      setAutoOn(v => !v);
    },
    className: "min-h-[30px] shrink-0 whitespace-nowrap rounded-lg border border-white/30 px-1.5 text-[11px] font-black text-white"
  }, autoOn ? '🖐自分で' : '🤖オート'), React.createElement("button", {
    type: "button",
    "data-card-auto-skip": true,
    "aria-label": "結果へ(ここから最後まで一瞬で戦う)",
    onClick: () => {
      Audio_.fgSe.tap();
      setSkipAsk(true);
    },
    className: "min-h-[30px] min-w-[30px] shrink-0 rounded-lg bg-amber-400 px-1 text-[13px] font-black text-slate-950"
  }, "⏩"));
  const autoPolicy = useMemo(() => autoGame && typeof cardSharePolicy === 'function' ? cardSharePolicy(autoGame.tactics, autoGame.level, {
    sameBlood: !!autoGame.sameBlood
  }) : null, [autoGame]);
  const [st, setSt] = useState(game.st);
  useEffect(() => {
    if (onProgress) onProgress(st);
  }, [st]);
  const [sel, setSel] = useState(null);
  const [picks, setPicks] = useState([]);
  const [fx, setFx] = useState([]);
  const [bubble, setBubble] = useState(null);
  const [bubbleOpen, setBubbleOpen] = useState(false);
  useEffect(() => {
    setBubbleOpen(false);
  }, [bubble && bubble.key]);
  const [face, setFace] = useState('normal');
  const [detail, setDetail] = useState(null);
  const [statusSheet, setStatusSheet] = useState(null);
  const monPressed = useRef(null);
  const [discard, setDiscard] = useState(null);
  const [hint, setHint] = useState('');
  const [quit, setQuit] = useState(false);
  const [action, setAction] = useState(null);
  const [turnBanner, setTurnBanner] = useState(null);
  const [bigCard, setBigCard] = useState(null);
  const [turnSummary, setTurnSummary] = useState(null);
  const [sumOpen, setSumOpen] = useState(false);
  useEffect(() => {
    setSumOpen(false);
  }, [turnSummary && turnSummary.key]);
  const [logSheet, setLogSheet] = useState(false);
  const [tacGlow, setTacGlow] = useState(null);
  const [tacLog, setTacLog] = useState([]);
  useEffect(() => {
    if (!tacGlow) return undefined;
    const t = setTimeout(() => setTacGlow(null), 2400);
    return () => clearTimeout(t);
  }, [tacGlow]);
  const [, setArtTick] = useState(0);
  useEffect(() => {
    if (typeof cardArtPreload === 'function') void cardArtPreload(db, st.players.flatMap(pl => pl.mons.map(m => m.no))).then(() => setArtTick(n => n + 1));
  }, []);
  const [cutIn, setCutIn] = useState(null);
  const [downBand, setDownBand] = useState(null);
  const [breederFx, setBreederFx] = useState(null);
  const [beams, setBeams] = useState([]);
  const lastGuard = useRef({});
  const [drag, setDrag] = useState(null);
  const [dropOver, setDropOver] = useState(null);
  const dragRef = useRef(null);
  useEffect(() => () => {
    if (dragRef.current) clearTimeout(dragRef.current.timer);
  }, []);
  const ghostRef = useRef(null);
  const tutorial = game.tutorial === true;
  const [tutI, setTutI] = useState(0);
  const [tutQ, setTutQ] = useState(() => tutorial ? CARD_TUTORIAL_STAGES[0].lines.slice() : []);
  const [tutSay, setTutSay] = useState(null);
  const tutWrong = useRef(0);
  const tutStage = tutorial ? CARD_TUTORIAL_STAGES[Math.min(tutI, CARD_TUTORIAL_STAGES.length - 1)] : null;
  const [motions, setMotions] = useState({});
  const motionTimers = useRef([]);
  const pendingAtk = useRef(null);
  const actionMissed = useRef(null);
  useEffect(() => () => motionTimers.current.forEach(clearTimeout), []);
  const playMotion = (id, mv, ms) => {
    setMotions(cur => ({
      ...cur,
      [id]: mv
    }));
    if (mv.cut) {
      setCutIn({
        ...mv.cut,
        key: mv.key
      });
      motionTimers.current.push(setTimeout(() => setCutIn(cur => cur && cur.key === mv.key ? null : cur), CARD_CUTIN_MS));
    }
    motionTimers.current.push(setTimeout(() => setMotions(cur => cur[id] && cur[id].key === mv.key ? (({
      [id]: _,
      ...rest
    }) => rest)(cur) : cur), ms));
  };
  const [compact, setCompact] = useState(() => typeof window !== 'undefined' && window.innerHeight < 760);
  const [tinyScreen, setTiny] = useState(() => typeof window !== 'undefined' && (window.innerWidth < 360 || window.innerHeight < 620));
  const tiny = tinyScreen || compact && !!tutorial;
  useEffect(() => {
    const on = () => {
      setCompact(window.innerHeight < 760);
      setTiny(window.innerWidth < 360 || window.innerHeight < 620);
    };
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  const boardRef = useRef(null);
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const el = boardRef.current;
    if (!el) return undefined;
    const on = () => setWide(el.clientWidth > el.clientHeight * 1.3);
    on();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(on) : null;
    if (ro) ro.observe(el);else window.addEventListener('resize', on);
    return () => {
      if (ro) ro.disconnect();else window.removeEventListener('resize', on);
    };
  }, []);
  const lastLine = useRef({});
  const spoke = useRef({
    turn: -1,
    n: 0
  });
  const bubbleRef = useRef(null);
  const guarding = !!(st.pending && st.pending.defender === CARD_ME && !tutorial);
  const bubbleQ = useRef([]);
  const bubbleLeft = useRef({});
  const showBubble = b => {
    if (bubbleRef.current) {
      bubbleQ.current = [...bubbleQ.current, b].slice(-3);
      return;
    }
    bubbleRef.current = b;
    if (b.face) setFace(b.face);
    setBubble(b);
  };
  const nextBubble = () => {
    const b = bubbleQ.current.shift() || null;
    bubbleRef.current = b;
    if (b && b.face) setFace(b.face);
    setBubble(b);
  };
  const finished = useRef(false);
  const talk = useRef({
    n: 0,
    behind: [false, false]
  });
  const press = useCardLongPress(no => setDetail(no), pressMs);
  const paused = !!detail || !!discard || quit || skipAsk;
  const say = (scene, ai = null) => {
    if (!scene || pvp || share || raid || settings.bubble === 'OFF') return;
    const turn = st.turn;
    if (spoke.current.turn !== turn) spoke.current = {
      turn,
      n: 0
    };
    if (spoke.current.n >= (CARD_BUBBLE_PER_TURN[settings.bubble] ?? CARD_LINE_PER_TURN) && scene !== 'win' && scene !== 'lose') return;
    const line = cardPickLine(game.who, scene, lastLine.current);
    if (!line) return;
    spoke.current.n += 1;
    lastLine.current = {
      ...lastLine.current,
      [scene]: line.index
    };
    setFace(line.face);
    const key = `${Date.now()}-${scene}`;
    const cut = !game.demo && (CARD_CUTIN_SCENES.includes(scene) || !!(ai && /^comeback/.test(ai.scene || '')));
    showBubble({
      text: line.text,
      key,
      face: line.face,
      cut
    });
    if (ai && !game.demo && !tutorial && CARD_TALK_MOMENTS.includes(ai.scene) && talk.current.n < CARD_TALK_MOMENT_PER_GAME && cardAiTalkOn()) {
      talk.current.n += 1;
      void cardTalkFetch('moment', {
        who: game.who,
        facts: cardTalkMomentFacts(db, ai.next, CARD_CPU, ai.scene),
        samples: cardTalkSamples(game.who, scene)
      }).then(r => {
        if (!r) return;
        bubbleQ.current = bubbleQ.current.map(b => b.key === key ? {
          ...b,
          text: r.text,
          face: r.face
        } : b);
        if (bubbleRef.current && bubbleRef.current.key === key) {
          bubbleRef.current = {
            ...bubbleRef.current,
            text: r.text,
            face: r.face
          };
          setBubble(bubbleRef.current);
          setFace(r.face);
        }
      });
    }
  };
  useEffect(() => {
    if (!tutorial) say('start');
  }, []);
  useEffect(() => {
    if (!bubble || tutorial || bigCard || turnBanner || downBand || guarding) return undefined;
    const key = bubble.key;
    const ms = bubbleLeft.current[key] ?? cardBubbleMs(bubble.text);
    const at = Date.now();
    const t = setTimeout(nextBubble, ms);
    return () => {
      clearTimeout(t);
      bubbleLeft.current = {
        [key]: Math.max(800, ms - (Date.now() - at))
      };
    };
  }, [bubble && bubble.key, !!bigCard, !!turnBanner, !!downBand, guarding]);
  useEffect(() => {
    if (tutorial && tutStage) setTutQ(tutStage.lines.slice());
  }, [tutI]);
  useEffect(() => {
    if (!tutorial || !tutQ.length) return undefined;
    const head = tutQ[0];
    if (head[0] === 'M') {
      const tf = CARD_TUTORIAL_FACE[head] || 'happy';
      setFace(tf);
      setBubble({
        text: CARD_TUTORIAL_LINES[head],
        key: `t-${head}-${Date.now()}`,
        face: tf
      });
      const t = setTimeout(() => {
        setBubble(null);
        setTutQ(q => q.slice(1));
      }, 2100);
      return () => clearTimeout(t);
    }
    setTutSay(head);
    return undefined;
  }, [tutQ]);
  const tutAllow = act => !tutorial || !tutStage.next && tutQ.length <= 1 && (!tutQ.length || tutQ[0][0] === 'D') && cardTutorialAllow(db, tutStage.id, st, act);
  const tutWrongSay = () => {
    const id = CARD_TUTORIAL_WRONG[tutWrong.current % CARD_TUTORIAL_WRONG.length];
    tutWrong.current += 1;
    setHint(CARD_TUTORIAL_LINES[id]);
  };
  const bigTimer = useRef(null);
  const bigThen = useRef(null);
  useEffect(() => () => {
    clearTimeout(bigTimer.current);
    bigThen.current = null;
  }, []);
  const bigMs = settings.motion === 'OFF' ? 0 : Math.round((settings.motion === 'SHORT' ? 500 : 700) * Math.min(1.2, Math.max(0.6, pace)));
  const finishBig = () => {
    clearTimeout(bigTimer.current);
    setBigCard(null);
    const f = bigThen.current;
    bigThen.current = null;
    if (f) f();
  };
  const showBigCard = (cards, by, ms = bigMs, side = 'foe', then = null) => {
    const key = `big-${Date.now()}`;
    clearTimeout(bigTimer.current);
    bigThen.current = then;
    setBigCard({
      key,
      cards: cards.slice(0, 3),
      who: by,
      side
    });
    bigTimer.current = setTimeout(() => {
      setBigCard(cur => cur && cur.key === key ? null : cur);
      const f = bigThen.current;
      bigThen.current = null;
      if (f) f();
    }, ms);
  };
  const cardsOfAct = (s0, p, act) => {
    const hand = s0.players[p].hand;
    if (!act) return [];
    if (act.type === 'guard') return Number.isInteger(act.hand) && hand[act.hand] ? [hand[act.hand]] : [];
    if (['attack', 'breeder', 'pray'].includes(act.type) && Array.isArray(act.hand)) return act.hand.map(i => hand[i]).filter(no => no && no !== CARD_PVP_HIDDEN);
    return [];
  };
  const [gutsFly, setGutsFly] = useState([]);
  const flyGuts = (s0, s1, act) => {
    const rectOf = sel => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return r.width ? {
        x: r.left,
        y: r.top,
        w: r.width,
        h: r.height
      } : null;
    };
    const out = [];
    [CARD_ME, CARD_CPU].forEach(p => {
      const d = s1.players[p].guts.length - s0.players[p].guts.length;
      if (d <= 0) return;
      const to = rectOf(`[data-card-guts-of="${p}"]`);
      if (!to) return;
      const fromHand = s0.players[p].hand.length - s1.players[p].hand.length >= d && act && ['guts', 'setupGuts'].includes(act.type);
      const items = [];
      for (let k = 0; k < d; k++) {
        const idx = fromHand && Array.isArray(act.hand) ? act.hand[k] : -1;
        const from = p === CARD_ME && fromHand && rectOf(`[data-card-hand-card="${idx}"]`) || rectOf(fromHand ? `[data-card-hand-of="${p}"]` : `[data-card-deck-of="${p}"]`) || to;
        const no = p === CARD_ME && fromHand && idx >= 0 ? s0.players[p].hand[idx] : null;
        items.push({
          from,
          img: no && cardOf(db, no) ? CARD_IMG(cardOf(db, no).img) : null,
          delay: k * 90
        });
      }
      out.push({
        key: `gf-${p}-${s1.log.length}-${Date.now()}`,
        p,
        to,
        n: d,
        items
      });
    });
    if (!out.length) return;
    setGutsFly(cur => [...cur, ...out]);
    const life = 650 + 90 * Math.max(...out.map(o => o.n)) + 500;
    motionTimers.current.push(setTimeout(() => setGutsFly(cur => cur.filter(g => !out.some(o => o.key === g.key))), life));
  };
  const step = (act, forced = null, shown = false) => {
    if (skippedRef.current) return false;
    if (!forced && tutorial && cardDeciderOf(st) === CARD_ME && !tutAllow(act)) {
      tutWrongSay();
      return false;
    }
    if (!forced && !shown && !pvp && !tutorial && !game.demo && bigMs > 0 && cardDeciderOf(st) === CARD_ME) {
      const cards = cardsOfAct(st, CARD_ME, act);
      if (cards.length && cardApplyAction(db, st, act)) {
        showBigCard(cards, 'あなた', bigMs, 'me', () => step(act, null, true));
        return true;
      }
    }
    const next = forced || cardApplyAction(db, st, act);
    if (!next) return false;
    if (onActLog && !forced && !replay) onActLog(cardDeciderOf(st), act);
    if (pvpLive && !forced) CARD_PVP.local(st, act, next);
    flyGuts(st, next, act);
    if (pvp && bigMs > 0) {
      const p0 = watch ? cardDeciderOf(st) : forced ? CARD_CPU : CARD_ME;
      const shownCards = forced ? (next.events || []).filter(e => (e.t === 'use' || e.t === 'guard') && e.p === p0).flatMap(e => e.t === 'use' ? e.cards : [e.card]) : cardsOfAct(st, CARD_ME, act);
      if (shownCards.length) showBigCard(shownCards, p0 === CARD_ME ? meName : who.name, bigMs, p0 === CARD_ME ? 'me' : 'foe');
    }
    stRef.current = next;
    const evs = next.events || [];
    const held = pendingAtk.current;
    const deferred = held && held.turn === next.turn && evs.some(e => e.t === 'hit') ? held : null;
    if (deferred) {
      pendingAtk.current = null;
      playMotion(deferred.id, {
        ...deferred.mv,
        key: `${deferred.mv.key}-go`
      }, cardMotionMs(deferred.mv.kind) + 80);
    }
    if (held && held.turn !== next.turn) pendingAtk.current = null;
    const lead = deferred ? Math.round(cardMotionMs(deferred.mv.kind) * 0.5) : 0;
    const later = fn => {
      if (lead > 0) motionTimers.current.push(setTimeout(fn, lead));else fn();
    };
    const hits = evs.filter(e => e.t === 'hit' || e.t === 'heal').map((e, i) => ({
      ...e,
      key: `${next.log.length}-${i}-${Date.now()}`,
      heal: e.t === 'heal' ? e.n : 0,
      dmg: e.t === 'hit' ? e.dmg : 0
    }));
    if (hits.length) later(() => {
      if (settings.damageNum !== 'OFF') setFx(hits);
      motionTimers.current.push(setTimeout(() => setFx(cur => cur.filter(f => !hits.some(h => h.key === f.key))), hits.some(h => cardHitResultOf(h) && cardHitResultOf(h).kind !== 'none') ? 1600 : 1000));
      if (hits.some(h => h.dmg >= 3)) Audio_.fgSe.crit();else if (hits.some(h => h.dmg > 0)) Audio_.fgSe.attack();else if (hits.some(h => h.heal)) Audio_.fgSe.heal();else Audio_.fgSe.guard();
    });else if (evs.some(e => e.t === 'use')) Audio_.fgSe.card();
    const kos = evs.filter(e => e.t === 'ko');
    if (kos.length && next.winner === null && !tutorial) later(() => {
      const p0 = kos[0].p;
      const key = `down-${next.log.length}-${Date.now()}`;
      setDownBand({
        key,
        p: p0,
        names: kos.filter(e => e.p === p0).map(e => next.players[p0].mons[e.m].name),
        left: next.players[p0].mons.filter(x => !x.ko).length
      });
      motionTimers.current.push(setTimeout(() => setDownBand(cur => cur && cur.key === key ? null : cur), Math.max(700, Math.round(1100 * pace))));
    });
    const centerOf = id => {
      const el = document.querySelector(`[data-card-art="${id}"]`);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        x: r.left + r.width / 2,
        y: r.top + r.height / 2
      };
    };
    const motionOn = settings.motion !== 'OFF';
    evs.filter(e => e.t === 'use' && e.mon >= 0 && settings.motion === 'FULL').forEach((e, n) => {
      const mon = next.players[e.p].mons[e.mon];
      const kind = cardMotionKindOf(db, e.cards[0], mon);
      if (!kind) return;
      const from = centerOf(`${e.p}-${e.mon}`);
      const c0 = cardOf(db, e.cards[0]);
      const inPlace = !!c0 && c0.kind === 'spe' && (!e.target || e.target.p === e.p);
      const to = inPlace ? from : e.target ? centerOf(`${e.target.p}-${e.target.m}`) : centerOf(`${1 - e.p}-1`);
      if (!from || !to) return;
      const key = `${next.log.length}-${n}-${Date.now()}`;
      const mv = {
        type: 'attack',
        kind,
        dx: Math.round(to.x - from.x),
        dy: Math.round(to.y - from.y),
        key,
        ...(settings.cutin !== 'OFF' && cardMotionIsBig(c0) ? {
          cut: {
            no: e.cards[0],
            mon: mon.name
          }
        } : null)
      };
      if (!inPlace && next.pending && next.pending.attacker === e.p && next.pending.mon === e.mon) {
        pendingAtk.current = {
          id: `${e.p}-${e.mon}`,
          mv,
          turn: next.turn
        };
        return;
      }
      playMotion(`${e.p}-${e.mon}`, mv, cardMotionMs(kind) + 80);
    });
    const breederUse = motionOn && evs.find(e => e.t === 'use' && cardIsBreederCard(db, e.cards[0]));
    if (breederUse) {
      const key = `b${next.log.length}-${Date.now()}`;
      setBreederFx({
        p: breederUse.p,
        key
      });
      motionTimers.current.push(setTimeout(() => setBreederFx(cur => cur && cur.key === key ? null : cur), 1700));
    }
    const back = motionOn && evs.find(e => e.t === 'hit' && e.reflect);
    const shield = back && evs.find(e => e.t === 'hit' && !e.reflect && e.guarded);
    if (back && shield) later(() => {
      const a = centerOf(`${shield.p}-${shield.m}`);
      const b = centerOf(`${back.p}-${back.m}`);
      if (a && b) {
        const key = `r${next.log.length}-${Date.now()}`;
        const beam = {
          key,
          x: a.x,
          y: a.y,
          len: Math.round(Math.hypot(b.x - a.x, b.y - a.y)),
          deg: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI
        };
        motionTimers.current.push(setTimeout(() => setBeams(cur => [...cur, beam]), 260));
        motionTimers.current.push(setTimeout(() => setBeams(cur => cur.filter(x => x.key !== key)), 1100));
      }
    });
    evs.filter(e => e.t === 'guard').forEach(e => {
      const c = cardOf(db, e.card);
      lastGuard.current[`${e.p}-${e.mon}`] = {
        jump: cardDodgeIsJump(c),
        label: c && c.kind !== 'dge' ? cardGuardLabel(c) : '',
        at: Date.now()
      };
    });
    evs.filter(e => e.t === 'hit').forEach((e, n) => {
      let type = e.evaded && !e.dmg ? 'dodge' : e.guarded ? 'guard' : e.dmg > 0 ? 'hit' : e.evaded ? 'dodge' : null;
      const g = lastGuard.current[`${e.p}-${e.m}`];
      const recent = g && Date.now() - g.at < 20000;
      if (type === 'dodge' && recent && g.jump) type = 'jump';
      const hk = `h${next.log.length}-${n}-${Date.now()}`;
      if (type && motionOn) later(() => playMotion(`${e.p}-${e.m}`, {
        type,
        label: type === 'guard' && recent ? g.label : '',
        key: hk
      }, type === 'jump' ? 920 : 720));
    });
    const use = evs.find(e => e.t === 'use');
    if (use) {
      const key = `${next.log.length}-${Date.now()}`;
      const ul = cardUseWho(db, next, use.p, use.mon, use.cards[0]);
      setAction({
        key,
        cards: use.cards,
        who: ul.by ? `${ul.who}(${ul.by}で)` : ul.who,
        side: use.p === CARD_ME ? 'me' : 'foe'
      });
      if (use.p === CARD_ME) motionTimers.current.push(setTimeout(() => setAction(cur => cur && cur.key === key ? null : cur), 2200));
    } else if (evs.some(e => e.t === 'guard')) Audio_.fgSe.guard();
    if (tutorial && cardTutorialDone(tutStage.id, st, next)) setTutI(i => i + 1);
    const scene = tutorial ? null : cardLineSceneOf(db, st, next, CARD_CPU);
    const flip = tutorial ? null : cardTalkComebackScene(st, next, CARD_CPU);
    [0, 1].forEach(p => {
      if (cardTalkLead(next, p) < 0) talk.current.behind[p] = true;
    });
    setSt(next);
    setSel(null);
    setPicks([]);
    setHint('');
    if (scene && next.winner === null) say(scene, {
      scene: flip || scene,
      next
    });
    return true;
  };
  const skipToEnd = () => {
    const cur = stRef.current || st;
    if (!autoPolicy || typeof cardShareAutoFinish !== 'function' || cur.winner !== null || skippedRef.current) return;
    const r = cardShareAutoFinish(db, cur, [autoPolicy, policy]);
    if (onActLog) r.acts.forEach(([by, act]) => onActLog(by, act));
    skippedRef.current = true;
    setSel(null);
    setPicks([]);
    setBigCard(null);
    stRef.current = r.st;
    setSt(r.st);
  };
  useEffect(() => {
    if (!autoGame || !autoOn || !autoPolicy || st.winner !== null || paused) return undefined;
    if (cardDeciderOf(st) !== CARD_ME) return undefined;
    const wait = Math.round((st.pending ? 700 : st.phase === 'guts' ? 500 : 750) * pace);
    const t = setTimeout(() => {
      setSel(null);
      setPicks([]);
      const act = cardAiChooseAction(db, st, autoPolicy);
      if (!act || !step(act)) step(st.pending ? {
        type: 'pass'
      } : st.phase === 'main' ? {
        type: 'endAttacks'
      } : {
        type: 'guts',
        hand: []
      });
    }, wait);
    return () => {
      clearTimeout(t);
    };
  }, [st, autoOn, paused, autoSpeed]);
  useEffect(() => {
    if (st.winner !== null || paused || game.demo || pvp || replay) return undefined;
    if (tutorial && !cardTutorialCpu(db, tutStage.id, st)) return undefined;
    if (cardDeciderOf(st) !== CARD_CPU) return undefined;
    const wait = Math.round((st.pending ? 950 : st.phase === 'guts' ? 600 : 900) * pace);
    const t = setTimeout(() => {
      if (typeof cardTacticTakeWhy === 'function') cardTacticTakeWhy();
      const act = tutorial ? cardTutorialCpu(db, tutStage.id, st) : cardAiChooseAction(db, st, policy);
      if (!act) return;
      const why = !tutorial && typeof cardTacticTakeWhy === 'function' ? cardTacticTakeWhy() : null;
      if (why) {
        const c = cardTacticOf(why.c),
          a = cardTacticOf(why.a);
        const m = why.mi !== null && why.mi !== undefined ? st.players[CARD_CPU].mons[why.mi] : null;
        const by = m ? m.name : 'ブリーダー';
        const line = `${!c || why.c === 'any' ? '' : `${c.line || c.name} → `}${a ? a.line || a.name : ''}`;
        if (line) {
          setTacGlow({
            key: `${st.turn}-${st.log.length}`,
            by,
            line
          });
          setTacLog(cur => [...cur, {
            turn: st.turn,
            text: `${who.name}の${by}: 「${line}」で動いた`
          }].slice(-80));
        }
      }
      const go = () => {
        if (!step(act)) step(st.pending ? {
          type: 'pass'
        } : st.phase === 'main' ? {
          type: 'endAttacks'
        } : {
          type: 'guts',
          hand: []
        });
      };
      const shown = !tutorial && bigMs > 0 ? cardsOfAct(st, CARD_CPU, act) : [];
      if (!shown.length) {
        go();
        return;
      }
      showBigCard(shown, who.name, bigMs, 'foe', go);
    }, wait);
    return () => {
      clearTimeout(t);
    };
  }, [st, paused, tutI]);
  const turnSeen = useRef(null);
  const turnTimers = useRef([]);
  useEffect(() => () => {
    turnTimers.current.forEach(clearTimeout);
  }, []);
  useEffect(() => {
    if (replay) return undefined;
    if (st.phase === 'setup' || st.winner !== null || st.turn < 1) return undefined;
    const id = `${st.turn}-${st.active}`;
    if (turnSeen.current === id) return undefined;
    turnSeen.current = id;
    const key = `turn-${id}-${Date.now()}`;
    const meNow = st.active === CARD_ME;
    setTurnBanner({
      key,
      me: meNow,
      name: meNow ? meName : who.name
    });
    if (meNow && !replay && !watch && !game.demo && Audio_.fgSe.card) Audio_.fgSe.card();
    setAction(cur => meNow && cur && cur.side === 'foe' ? cur : null);
    actionMissed.current = null;
    const bannerMs = Math.max(500, Math.round(800 * pace));
    const t = setTimeout(() => setTurnBanner(cur => cur && cur.key === key ? null : cur), bannerMs);
    let t2 = null;
    if (meNow && !tutorial && !game.demo && !replay && !watch) {
      const lines = st.log.filter(l => l.turn === st.turn - 1 && l.kind !== 'turn').map(l => cardLogText(l)).slice(-8);
      setTurnSummary(null);
      if (lines.length) t2 = setTimeout(() => setTurnSummary({
        key: `sum-${id}`,
        turn: st.turn - 1,
        lines
      }), bannerMs);
    } else setTurnSummary(null);
    turnTimers.current.forEach(clearTimeout);
    turnTimers.current = t2 ? [t, t2] : [t];
    return undefined;
  }, [st.turn, st.active, st.phase]);
  useEffect(() => {
    if (turnSummary && (sel || picks.length || drag)) setTurnSummary(null);
  }, [sel, picks.length, drag]);
  useEffect(() => {
    if (sel || picks.length || drag) setAction(cur => cur && cur.side === 'foe' ? null : cur);
  }, [sel, picks.length, drag]);
  useEffect(() => {
    if (!turnSummary || sumOpen) return undefined;
    const t = setTimeout(() => setTurnSummary(cur => cur && cur.key === turnSummary.key ? null : cur), Math.max(3500, turnSummary.lines.length * 1200));
    return () => clearTimeout(t);
  }, [turnSummary && turnSummary.key, sumOpen]);
  const stRef = useRef(st);
  stRef.current = st;
  const stepRef = useRef(step);
  stepRef.current = step;
  useEffect(() => {
    if (!pvpLive) return undefined;
    return CARD_PVP.attach({
      onAct: msg => {
        const next = cardPvpApplyRemote(db, stRef.current, msg);
        if (next) stepRef.current(null, next);
        return next;
      },
      onDiscard: list => setSt(cur => {
        const n = cardPvpPatchDiscard(db, cur, list);
        stRef.current = n;
        return n;
      }),
      onForceEnd: outcome => {
        if (finished.current) return;
        finished.current = true;
        onFinish({
          outcome,
          st: stRef.current
        });
      },
      onChat: text => {
        showBubble({
          text,
          key: `chat-${Date.now()}`,
          face: 'normal'
        });
      }
    });
  }, []);
  useEffect(() => {
    if (!watch || typeof watch.attach !== 'function') return undefined;
    return watch.attach({
      onState: (next, quiet) => {
        if (!next) return;
        if (quiet) {
          stRef.current = next;
          setSt(next);
          setAction(null);
          setBigCard(null);
          setFx([]);
          return;
        }
        stepRef.current(null, next);
      },
      onPatch: next => {
        if (next) {
          stRef.current = next;
          setSt(next);
        }
      },
      onEnd: end => setWatchEnd(end || null),
      onEyes: n => setWatchEyes(Number.isInteger(n) ? n : 0)
    });
  }, []);
  const [pvpVoid, setPvpVoid] = useState(false);
  useEffect(() => {
    if (!pvpLive) return undefined;
    const look = r => setPvpVoid(!!r && r.phase === 'void');
    look(CARD_PVP.get());
    return CARD_PVP.subscribe(look);
  }, []);
  useCardPvpAuto(db, pvpLive, st, step, paused);
  const pvpClock = useCardPvpClock(pvpLive, st, step);
  const demoAt = useRef(0);
  useEffect(() => {
    if (!game.demo || paused) return undefined;
    const t = setTimeout(() => {
      const demoStep = game.demo.steps[demoAt.current];
      if (!demoStep) return;
      demoAt.current += 1;
      const act = cardMotionDemoAction(db, st, demoStep);
      if (act) step(act);
    }, demoAt.current === 0 ? 1400 : 1700);
    return () => clearTimeout(t);
  }, [st, paused]);
  const endNow = useRef(null);
  const endFx = st.winner !== null && !tutorial && !replay && !watch;
  useEffect(() => {
    if (st.winner === null || finished.current || tutorial || replay || watch) return undefined;
    finished.current = true;
    const go = () => {
      clearTimeout(t);
      endNow.current = null;
      onFinish({
        outcome: st.winner === CARD_ME ? 'win' : 'lose',
        st,
        comeback: !!talk.current.behind[st.winner]
      });
    };
    const t = setTimeout(go, CARD_RESULT_WAIT_MS[settings.resultWait] || 2200);
    const at = Date.now();
    endNow.current = () => {
      if (Date.now() - at >= 600) go();
    };
    if (st.winner === CARD_ME && !game.demo && Audio_.fgSe.victory) Audio_.fgSe.victory();
    return () => {
      clearTimeout(t);
      endNow.current = null;
    };
  }, [st.winner]);
  const me = st.players[CARD_ME];
  const handCostOf = (c, i) => {
    if (!c || !Number.isFinite(c.guts)) return null;
    try {
      if (cardIsGuardKind(c.kind)) return cardGuardCost(st, c);
      if (!cardIsAttackKind(c.kind) || cardHasEff(c, 'attach')) return cardFieldCostOf(st, c.guts);
      const users = me.mons.map((m, mi) => cardUsableBy(c, m) ? mi : -1).filter(mi => mi >= 0);
      if (!users.length || c.user === 'breeder') return cardActionCost(db, st, CARD_ME, me.hand, [i]);
      return Math.min(...users.map(mi => cardActionCost(db, st, CARD_ME, me.hand, [i], mi)));
    } catch (_) {
      return null;
    }
  };
  const opp = st.players[CARD_CPU];
  const decider = cardDeciderOf(st);
  const myTurn = !replay && !watch && st.winner === null && decider === CARD_ME;
  const turnMe = st.active === CARD_ME;
  const headSt = replay && replayAt > 0 ? replay.states[replayAt - 1] : st;
  const headMe = headSt.active === CARD_ME;
  useEffect(() => {
    if (replay && bubble) setBubble(null);
  }, [bubble && bubble.key]);
  const turnLive = st.winner === null && st.phase !== 'setup' && st.turn >= 1;
  const mode = !myTurn ? 'wait' : st.pendingPray ? 'pray' : st.pendingReveal ? 'reveal' : st.pendingChoice ? 'choose' : st.pendingDiscard ? 'discard' : st.phase === 'setup' ? 'setup' : st.pending ? 'guard' : st.phase === 'main' ? 'attack' : st.phase === 'guts' ? 'guts' : 'wait';
  const attackOpts = mode === 'attack' ? cardAttackOptions(db, st).filter(o => tutAllow(o) && !cardAttachUseless(db, st, o)) : [];
  const prayUse = mode === 'pray' ? cardPrayOptions(db, st).find(o => o.hand) || null : null;
  const prayKey = mode === 'pray' && !prayUse ? `${st.turn}-${st.log.length}` : '';
  useEffect(() => {
    if (!prayKey) return undefined;
    const t = setTimeout(() => step({
      type: 'pray'
    }), Math.round(500 * pace));
    return () => clearTimeout(t);
  }, [prayKey]);
  const gutsMax = (cardFieldEff(st, 'fieldGutsMax') || {}).n || 99;
  const revealKey = mode === 'reveal' ? `${st.turn}-${st.log.length}` : '';
  useEffect(() => {
    if (!revealKey) return undefined;
    const t = setTimeout(() => step({
      type: 'reveal'
    }), Math.round(900 * pace));
    return () => clearTimeout(t);
  }, [revealKey]);
  const choice = mode === 'choose' ? (() => {
    const ch = st.pendingChoice;
    const list = ch.src === 'oppHand' ? st.players[CARD_CPU].hand : ch.src === 'hand' ? me.hand : me.discard;
    const title = {
      toHand: '手札に加えるカードを選ぶ',
      toDeckBottom: '山札の1番下へ戻すカードを選ぶ',
      toDeckShuffleDraw: '山札に戻すカードを選ぶ',
      discardDraw2: '捨てるカードを選ぶ',
      oppDiscard: '相手に捨てさせるカードを選ぶ'
    }[ch.then] || 'カードを選ぶ';
    return {
      title,
      from: (cardOf(db, ch.card) || {}).name || '',
      items: ch.cands.map(i => ({
        i,
        no: list[i],
        c: cardOf(db, list[i])
      }))
    };
  })() : null;
  const guardOpts = mode === 'guard' ? cardGuardOptions(db, st).filter(tutAllow) : [];
  const autoPassKey = mode === 'guard' && settings.autoPass && !tutorial && !game.demo && !guardOpts.length && st.pending && !st.pending.evaded ? `${st.turn}-${JSON.stringify(st.pending.attack || st.pending)}` : '';
  useEffect(() => {
    if (!autoPassKey) return undefined;
    const t = setTimeout(() => step({
      type: 'pass'
    }), Math.round(1100 * pace));
    return () => clearTimeout(t);
  }, [autoPassKey]);
  const pickSet = sel && mode === 'attack' ? [sel.hand, ...(sel.add || [])] : [];
  const pickKey = JSON.stringify(pickSet.slice().sort((a, b) => a - b));
  const sameSet = o => JSON.stringify(o.hand.slice().sort((a, b) => a - b)) === pickKey;
  const selOpts = sel && mode === 'attack' ? attackOpts.filter(o => pickSet.every(i => o.hand.includes(i))) : [];
  const selMons = [...new Set(selOpts.map(o => o.mon === undefined ? -1 : o.mon))];
  const monChosen = sel && (sel.mon !== undefined && selMons.includes(sel.mon) ? sel.mon : selMons.length === 1 ? selMons[0] : undefined);
  const byMon = monChosen === undefined ? [] : selOpts.filter(o => (o.mon === undefined ? -1 : o.mon) === monChosen);
  const pickCands = sel && mode === 'attack' ? [...new Set((monChosen === undefined ? selOpts : byMon).flatMap(o => o.hand))].filter(i => !pickSet.includes(i)) : [];
  const setChosen = sel && monChosen !== undefined && byMon.some(sameSet) ? pickKey : null;
  const setPending = !!(sel && monChosen !== undefined && !setChosen);
  const finalOpts = setChosen ? byMon.filter(sameSet) : [];
  const needTarget = finalOpts.some(o => o.target);
  const [confirm, setConfirm] = useState(null);
  const [bindAsk, setBindAsk] = useState(null);
  const [splitAsk, setSplitAsk] = useState(null);
  const [tossAsk, setTossAsk] = useState(null);
  const [guardAsk, setGuardAsk] = useState(null);
  useEffect(() => {
    setConfirm(null);
    setBindAsk(null);
    setSplitAsk(null);
    setTossAsk(null);
    setGuardAsk(null);
  }, [st]);
  const selFieldKey = `${st.turn}|${st.phase}|${st.log.length}|${!!st.pending}|${me.hand.join(',')}`;
  const selFieldRef = useRef(selFieldKey);
  useEffect(() => {
    if (selFieldRef.current !== selFieldKey) {
      selFieldRef.current = selFieldKey;
      setSel(null);
      setHint('');
    }
  }, [selFieldKey]);
  const bindCancel = () => {
    setBindAsk(null);
    setSel(null);
    setHint('');
  };
  const askUse = (o, tossDone) => {
    if (o && Array.isArray(o.toss) && !tossDone) {
      setTossAsk({
        base: o,
        picks: []
      });
      return;
    }
    if (o && Array.isArray(o.hand) && !o.bind && o.hand.some(i => cardHasEff(cardOf(db, me.hand[i]), 'attachBind'))) {
      setBindAsk(o);
      return;
    }
    if (!confirmOn('confirmUse')) {
      step(o);
      return;
    }
    const c = cardOf(db, me.hand[o.hand[0]]);
    const tm = o.target ? st.players[o.target.p].mons[o.target.m] : null;
    setConfirm({
      kind: 'use',
      act: o,
      label: `「${c ? c.name : ''}」を${tm ? `${tm.name}に` : ''}使いますか？`
    });
  };
  const askEnd = act => {
    if (!confirmOn('confirmEnd')) {
      step(act);
      return;
    }
    setConfirm({
      kind: 'end',
      act,
      label: act.hand && act.hand.length ? `${act.hand.length}枚をガッツにして、ターンを終わりますか？` : 'ガッツにしないで、ターンを終わりますか？'
    });
  };
  const askGuard = o => {
    if (tutorial) {
      step(o);
      return;
    }
    const nx = cardApplyAction(db, st, o);
    if (!nx) return;
    const c = cardOf(db, me.hand[o.hand]);
    const pv = nx.pending ? cardGuardPreview(db, nx) : null;
    const who = o.to !== undefined ? `狙いが${me.mons[o.to].name}に移る` : pv && pv.after === null && o.mon !== undefined ? `${me.mons[o.mon].name}が受ける` : '';
    Audio_.fgSe.tap();
    setGuardAsk({
      act: o,
      name: c ? c.name : '',
      before: pv ? pv.before : null,
      after: pv ? pv.after : null,
      guts: nx.players[CARD_ME].guts.length,
      who
    });
  };
  const guardYes = () => {
    const ga = guardAsk;
    setGuardAsk(null);
    if (!ga || cardDeciderOf(st) !== CARD_ME || !st.pending) return;
    if (!cardGuardOptions(db, st).some(o => JSON.stringify(o) === JSON.stringify(ga.act))) return;
    step(ga.act);
  };
  const confirmYes = () => {
    const cf = confirm;
    setConfirm(null);
    if (!cf) return;
    if (cf.kind === 'use') {
      const {
        bind: _bind,
        ...bare
      } = cf.act;
      if (!cardAttackOptions(db, st).some(o => JSON.stringify(o) === JSON.stringify(bare))) return;
    }
    if (cf.kind === 'end' && (st.phase !== 'guts' || cardDeciderOf(st) !== CARD_ME || st.pending)) return;
    step(cf.act);
  };
  const gutsAdvisor = useMemo(() => cardAiPolicy('kyuko', 'master', {
    noTactics: true
  }), []);
  const gutsPickKey = settings.gutsPick === 'ON' && mode === 'guts' && myTurn && !tutorial && !game.demo ? `${st.turn}` : '';
  useEffect(() => {
    if (!gutsPickKey) return;
    try {
      const a = cardAiChooseGuts(db, st, gutsAdvisor);
      if (a && Array.isArray(a.hand) && a.hand.length) setPicks(a.hand.filter(i => i >= 0 && i < me.hand.length));
    } catch (_) {}
  }, [gutsPickKey]);
  const handOrder = (() => {
    const idx = me.hand.map((_, i) => i);
    if (settings.handSort !== 'KIND') return idx;
    const rank = i => {
      const c = cardOf(db, me.hand[i]);
      return c ? c.user === 'breeder' ? 9 : CARD_KIND_ORDER[c.kind] ?? 8 : 10;
    };
    return idx.sort((a, b) => rank(a) - rank(b) || a - b);
  })();
  const handLarge = settings.handText === 'LARGE' && !tiny;
  const handTiny = tiny && !wide;
  const handLongName = me.hand.some(no => {
    const c = cardOf(db, no);
    return [...String(c ? c.name : no)].length >= 7;
  });
  const tapHand = i => {
    Audio_.fgSe.tap();
    if (tutorial && myTurn && (!cardTutorialHandOk(tutStage.id, st, i) || tutStage.next || tutQ.length > 1)) {
      tutWrongSay();
      return;
    }
    if (mode === 'guts' || mode === 'setup' || mode === 'discard') {
      const max = mode === 'setup' ? CARD_BATTLE_SETUP_GUTS_MAX : mode === 'discard' ? st.pendingDiscard.n : gutsMax;
      setPicks(cur => cur.includes(i) ? cur.filter(x => x !== i) : cur.length >= max ? cur : [...cur, i]);
      return;
    }
    if (mode === 'guard') {
      const os = guardOpts.filter(o => o.hand === i);
      if (!os.length) {
        setHint('このカードでは守れません');
        return;
      }
      const picks2 = [...new Set(os.map(o => o.to !== undefined ? `t${o.to}` : `m${o.mon}`))];
      if (picks2.length === 1) {
        askGuard(os[0]);
        return;
      }
      setSel({
        hand: i
      });
      setHint(os.some(o => o.to !== undefined) ? '目標を移す味方をタップ' : 'かばうモンスターをタップ');
      return;
    }
    if (mode !== 'attack') return;
    if (sel && sel.hand === i) {
      setSel(null);
      setHint('');
      return;
    }
    if (sel && (sel.add || []).includes(i)) {
      setSel({
        ...sel,
        add: sel.add.filter(x => x !== i)
      });
      setHint('');
      return;
    }
    if (sel && pickCands.includes(i)) {
      setSel({
        ...sel,
        add: [...(sel.add || []), i]
      });
      setHint('');
      return;
    }
    const os = attackOpts.filter(o => o.hand.includes(i));
    const c = cardOf(db, me.hand[i]);
    if (!os.length) {
      setHint(attackWhyShort(i) || '');
      setSel(null);
      return;
    }
    setSel({
      hand: i
    });
    setHint('');
  };
  const attackWhyShort = i => {
    const c = cardOf(db, me.hand[i]);
    if (!c || attackOpts.some(o => o.hand.includes(i))) return null;
    if (!c.ready) return '準備中';
    if (cardIsGuardKind(c.kind)) return '守りに使う';
    if (c.user !== 'any' && c.user !== 'breeder' && !me.mons.some(m => !m.ko && cardUsableBy(c, m))) return cardUserLabel(db, c);
    const users = c.user === 'breeder' ? [] : me.mons.map((m, mi) => !m.ko && cardUsableBy(c, m) ? mi : -1).filter(mi => mi >= 0);
    const need = users.length ? Math.min(...users.map(mi => cardActionCost(db, st, CARD_ME, me.hand, [i], mi))) : cardActionCost(db, st, CARD_ME, me.hand, [i]);
    if (need > me.guts.length) return `ガッツ不足(あと${need - me.guts.length})`;
    if (cardHasEff(c, 'attach')) return '付ける技がない';
    if (cardHasEff(c, 'requires')) return '組むカードなし';
    return '今は使えない';
  };
  const tapMon = (p, m) => {
    if (mode === 'guard' && sel) {
      const o = guardOpts.find(x => x.hand === sel.hand && p === CARD_ME && (x.to !== undefined ? x.to === m : x.mon === m));
      if (o) askGuard(o);
      return;
    }
    if (mode !== 'attack' || !sel) return;
    if (monChosen === undefined) {
      if (p === CARD_ME && selMons.includes(m)) {
        Audio_.fgSe.tap();
        setSel({
          ...sel,
          mon: m
        });
      }
      return;
    }
    const o = finalOpts.find(x => x.target && x.target.p === p && x.target.m === m);
    if (o) askUse(o);
  };
  const markOf = (p, m) => {
    if (drag && drag.active) return dropOver === `${p}-${m}` ? 'drop' : null;
    if (mode === 'attack' && sel) {
      if (monChosen === undefined) return p === CARD_ME && selMons.includes(m) ? 'user' : null;
      if (p === CARD_ME && m === monChosen) return 'acting';
      if (finalOpts.some(o => o.target && o.target.p === p && o.target.m === m)) return 'target';
    }
    if (mode === 'guard' && sel && p === CARD_ME && guardOpts.some(o => o.hand === sel.hand && (o.to !== undefined ? o.to === m : o.mon === m))) return 'user';
    if (st.pending) {
      const t = st.pending.targets[st.pending.ti];
      if (t && t.p === p && t.m === m) return 'target';
      if (st.pending.attacker === p && st.pending.mon === m) return 'acting';
    }
    return null;
  };
  const handUsable = i => {
    if (mode === 'attack') return attackOpts.some(o => o.hand.includes(i));
    if (mode === 'guard') return guardOpts.some(o => o.hand === i);
    return mode === 'guts' || mode === 'setup' || mode === 'discard';
  };
  const dropTargetsOf = i => {
    const out = {};
    if (mode === 'attack') {
      const chosen = sel && setChosen && pickSet.includes(i) ? finalOpts : null;
      const os = chosen || attackOpts.filter(o => o.hand.length === 1 && o.hand[0] === i);
      os.forEach(o => {
        const keys = o.target ? [`${o.target.p}-${o.target.m}`] : [...opp.mons.map((x, m) => x.ko ? null : `${CARD_CPU}-${m}`).filter(Boolean), ...(o.mon >= 0 ? [`${CARD_ME}-${o.mon}`] : [])];
        keys.forEach(k => {
          if (!out[k]) out[k] = o;
        });
      });
    }
    if (mode === 'guard') guardOpts.filter(o => o.hand === i).forEach(o => {
      out[`${CARD_ME}-${o.to !== undefined ? o.to : o.mon}`] = o;
    });
    if ((mode === 'guts' || mode === 'setup') && !picks.includes(i)) {
      const max = mode === 'setup' ? CARD_BATTLE_SETUP_GUTS_MAX : gutsMax;
      if (picks.length < max && (!tutorial || cardTutorialHandOk(tutStage.id, st, i))) out.guts = 'pick';
    }
    return out;
  };
  const dropKeyAt = (x, y) => {
    const el = document.elementFromPoint(x, y);
    if (!el) return null;
    if (el.closest('[data-card-guts-drop]')) return 'guts';
    const mon = el.closest('[data-card-mon]');
    return mon ? mon.getAttribute('data-card-mon') : null;
  };
  const handTap = useRef({
    last: null
  });
  const tapHandOrDouble = (i, no) => {
    const h = handTap.current;
    const now = Date.now();
    if (h.last && h.last.i === i && h.last.no === no && now - h.last.at < CARD_DOUBLE_TAP_MS) {
      const before = h.last.before;
      h.last = null;
      if (before) {
        setSel(before.sel);
        setPicks(before.picks);
        setHint(before.hint);
      }
      setDetail(no);
      return;
    }
    h.last = {
      i,
      no,
      at: now,
      before: {
        sel,
        picks,
        hint
      }
    };
    tapHand(i);
  };
  const dropUse = t => {
    const monKey = o => o.mon === undefined ? -1 : o.mon;
    const users = [...new Set(attackOpts.filter(o => o.hand[0] === t.hand[0]).map(monKey))];
    if (users.length > 1 && !(sel && t.hand.includes(sel.hand) && monChosen !== undefined)) {
      setSel({
        hand: t.hand[0]
      });
      setHint('使うモンスターをタップしてください');
      return;
    }
    const same = attackOpts.filter(o => JSON.stringify(o.hand) === JSON.stringify(t.hand) && monKey(o) === monKey(t));
    if (t.split || t.fuse) {
      setSplitAsk(same.filter(o => o.split || o.fuse));
      return;
    }
    if (t.emerge && same.filter(o => o.emerge).length > 1) {
      setSplitAsk(same.filter(o => o.emerge));
      return;
    }
    if (t.form) {
      setSel({
        hand: t.hand[0],
        mon: monKey(t),
        add: t.hand.slice(1)
      });
      setHint('空中か地上かを選んでください');
      return;
    }
    askUse(t);
  };
  const handDown = (e, i, no) => {
    if (e.button !== undefined && e.button !== 0) return;
    const d = {
      i,
      no,
      sx: e.clientX,
      sy: e.clientY,
      active: false,
      long: false,
      targets: myTurn && settings.drag !== 'OFF' ? dropTargetsOf(i) : {}
    };
    dragRef.current = d;
    clearTimeout(d.timer);
    d.timer = setTimeout(() => {
      if (!d.active) {
        d.long = true;
        setDetail(no);
      }
    }, pressMs);
    const onMove = ev => {
      const moved = Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy);
      if (!d.active && moved >= CARD_DRAG_THRESHOLD && !d.long && Object.keys(d.targets).length) {
        d.active = true;
        clearTimeout(d.timer);
        setDrag({
          i,
          no,
          x: ev.clientX,
          y: ev.clientY,
          active: true
        });
      }
      if (!d.active) {
        if (moved >= CARD_DRAG_THRESHOLD) clearTimeout(d.timer);
        return;
      }
      if (ghostRef.current) {
        ghostRef.current.style.left = `${ev.clientX}px`;
        ghostRef.current.style.top = `${ev.clientY}px`;
      }
      const k = dropKeyAt(ev.clientX, ev.clientY);
      const over = k && d.targets[k] ? k : null;
      if (over !== d.over) {
        d.over = over;
        setDropOver(over);
      }
      if (ev.cancelable) ev.preventDefault();
    };
    const onUp = ev => {
      clearTimeout(d.timer);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      dragRef.current = null;
      if (d.active) {
        const k = ev.type === 'pointercancel' ? null : dropKeyAt(ev.clientX, ev.clientY);
        const t = k ? d.targets[k] : null;
        setDrag(null);
        setDropOver(null);
        if (t === 'pick') {
          Audio_.fgSe.tap();
          setPicks(cur => cur.includes(i) ? cur : [...cur, i]);
        } else if (t && mode === 'attack') dropUse(t);else if (t) step(t);
        return;
      }
      if (d.long || ev.type === 'pointercancel') return;
      if (Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) < CARD_DRAG_THRESHOLD) tapHandOrDouble(i, no);else if (mode === 'attack' && myTurn && !Object.keys(d.targets).length && attackOpts.some(o => o.hand.includes(i)) && !(sel && pickSet.includes(i))) tapHand(i);
    };
    window.addEventListener('pointermove', onMove, {
      passive: false
    });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };
  const pd = st.pending;
  const pendingText = pd ? (() => {
    const t = pd.targets[pd.ti];
    const tm = t ? st.players[t.p].mons[t.m] : null;
    return `${cardUseText(db, st, pd.attacker, pd.mon, [pd.main])}が${tm ? tm.name : ''}に！(ダメージ${pd.base * pd.mult})`;
  })() : null;
  const guardPv = pd ? cardGuardPreview(db, st) : null;
  const guardUsed = !!(guardPv && guardPv.cards.length);
  const guardTagOf = (p, m) => {
    if (!guardUsed) return '';
    const t = pd.targets[pd.ti];
    return t && t.p === p && t.m === m ? guardPv.cards.map(no => cardGuardShort(cardOf(db, no))).join('・') : '';
  };
  const guardAtk = pd && !tutorial ? cardOf(db, pd.main) : null;
  const guardAtkText = guardAtk ? guardAtk.text || cardPlainEffectText(guardAtk) : '';
  const guardAtkAll = guardAtk ? [pd.main, ...(Array.isArray(pd.used) ? pd.used : []).filter((no, i, a) => no !== pd.main || a.indexOf(no) !== i)].map(no => cardOf(db, no)).filter(Boolean) : [];
  const guardAtkSame = guardAtk ? guardAtkAll.filter(c => c.no === guardAtk.no).length : 0;
  const guardAtkMore = guardAtkAll.slice(1).filter((c, i, a) => c.no !== (guardAtk && guardAtk.no) && a.findIndex(x => x.no === c.no) === i);
  const liveFoeCard = !pd && action && action.side === 'foe' && Array.isArray(action.cards) ? cardOf(db, action.cards[0]) : null;
  const liveFoeText = liveFoeCard ? liveFoeCard.text || cardPlainEffectText(liveFoeCard) : '';
  const logLines = st.log.filter(l => l.kind !== 'turn').slice(-3);
  const liveLine = (() => {
    const L = st.log.filter(l => l.kind !== 'turn' && !/が先攻、.*が後攻$/.test(String(l.text || '')));
    const last = L[L.length - 1];
    if (!last || last.kind !== 'hit') return last || null;
    let k = L.length - 1;
    while (k > 0 && L[k - 1].kind === 'hit') k -= 1;
    const use = L[k - 1];
    if (!use || use.kind !== 'use') return last;
    const hits = L.slice(k).slice(-3).map(cardLogText);
    return {
      kind: 'hit',
      text: `${cardLogText(use)} → ${hits.join('・')}`,
      cards: use.cards
    };
  })();
  const liveCards = liveLine && Array.isArray(liveLine.cards) ? liveLine.cards.slice(0, 3) : [];
  const stageRef = useRef(null);
  const [stageFit, setStageFit] = useState(0);
  const [boardFit, setBoardFit] = useState(0);
  const [boardFitKey, setBoardFitKey] = useState(0);
  useEffect(() => {
    const on = () => setBoardFitKey(k => k + 1);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  const bubbleHidden = !!(bigCard || turnBanner || downBand || guarding || endFx);
  const bubbleInFlow = !!(bubble && !replay && bubble.cut && !bubbleHidden);
  const bubbleChip = !!(bubble && !bubble.cut && !replay && !bubbleHidden);
  const bubbleOverAction = false;
  const actionHidden = bubbleOverAction || !!downBand;
  useEffect(() => {
    if (action && actionHidden) actionMissed.current = action;else if (action) actionMissed.current = null;
  }, [action && action.key, actionHidden]);
  useEffect(() => {
    if (actionHidden || action || !actionMissed.current) return;
    const miss = actionMissed.current;
    actionMissed.current = null;
    if (turnBanner || guarding || endFx || bigCard) return;
    const key = `${miss.key}-again`;
    setAction({
      ...miss,
      key
    });
    const again = setTimeout(() => setAction(cur => cur && cur.key === key ? null : cur), 1200);
    motionTimers.current.push(again);
  }, [actionHidden]);
  const stageKey = `${bubble ? bubble.key : ''}|${action ? action.key : ''}|${st.log.length}|${pendingText || ''}|${tutorial ? 1 : 0}`;
  React.useLayoutEffect(() => {
    setStageFit(0);
  }, [stageKey]);
  React.useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el || stageFit >= 3) return;
    if (el.scrollHeight > el.clientHeight + 1) setStageFit(f => Math.min(3, f + 1));
  });
  React.useLayoutEffect(() => {
    setBoardFit(0);
  }, [mode, boardFitKey, wide]);
  const [, setBoardFitTick] = useState(0);
  useEffect(() => {
    const b = boardRef.current;
    if (!(replay || watch) || !b) return undefined;
    const on = e => {
      if (e.target && e.target.tagName === 'IMG') setBoardFitTick(t => t + 1);
    };
    b.addEventListener('load', on, true);
    return () => b.removeEventListener('load', on, true);
  }, [!!replay, !!watch]);
  React.useLayoutEffect(() => {
    const b = boardRef.current;
    const f = b && b.querySelector('[data-card-footer]');
    const fitMax = replay || watch ? 4 : 2;
    if (!f || boardFit >= fitMax) return;
    if (f.getBoundingClientRect().bottom > b.getBoundingClientRect().bottom + 0.5) setBoardFit(x => Math.min(fitMax, x + 1));
  });
  const replayFoeHand = replay ? React.createElement("div", {
    "data-card-replay-foe-hand": true,
    className: `flex shrink-0 items-center justify-center gap-1 px-2 ${wide ? 'mb-auto pt-2' : 'pb-0.5'}`
  }, wide && React.createElement("span", {
    className: "shrink-0 text-[11px] font-bold text-slate-300"
  }, "相手の手札"), st.players[CARD_CPU].hand.map((no, i) => {
    const c = cardOf(db, no);
    return React.createElement("button", {
      key: `${no}-${i}`,
      type: "button",
      "data-card-replay-foe-card": i,
      onClick: () => c && setDetail(no),
      className: `${wide ? 'w-[34px]' : tiny || boardFit >= 2 ? 'w-[26px]' : 'w-[38px]'} shrink-0`
    }, React.createElement("img", {
      src: c ? CARD_IMG(c.img) : CARD_BACK_IMG(),
      alt: c ? c.name : '',
      draggable: false,
      className: "w-full rounded-[3px] shadow-[0_0_0_1px_rgba(255,255,255,.35)]"
    }));
  })) : null;
  const strip = p => {
    const pl = st.players[p];
    return React.createElement("div", {
      className: `flex items-center whitespace-nowrap font-bold ${tiny ? 'gap-1 text-[10px]' : 'gap-1.5 text-[11px]'}`
    }, p === CARD_CPU && !replay && React.createElement("span", {
      "data-card-hand-of": p,
      className: "flex"
    }, pl.hand.map((_, i) => React.createElement("img", {
      key: i,
      src: CARD_BACK_IMG(),
      alt: "",
      className: "-ml-1 h-[18px] w-[13px] rounded-[2px] object-cover shadow-[0_0_0_1px_rgba(255,255,255,.35)] first:ml-0"
    }))), React.createElement("span", {
      "data-card-deck-of": p,
      className: `rounded-md border border-white/20 bg-white/10 ${tiny ? 'px-1' : 'px-1.5'} py-0.5`
    }, "山札 ", pl.deck.length), React.createElement("span", _extends({
      "data-card-guts-of": p
    }, p === CARD_ME ? {
      'data-card-guts-drop': true
    } : {}, {
      className: `flex items-center gap-0.5 rounded-md border ${tiny ? 'px-1' : 'px-1.5'} py-0.5 text-amber-100 ${p === CARD_ME && dropOver === 'guts' ? 'border-emerald-300 bg-emerald-400/30 ring-4 ring-emerald-300' : 'border-amber-300/40 bg-amber-500/10'}`
    }), "ガッツ ", pl.guts.length), React.createElement("button", {
      type: "button",
      onClick: () => setDiscard({
        tab: p
      }),
      className: `rounded-md border border-white/20 bg-white/10 ${tiny ? 'px-1' : 'px-1.5'} py-0.5`
    }, "捨て札 ", pl.discard.length));
  };
  const tutFocus = (() => {
    if (!tutorial) return {
      hand: [],
      button: null
    };
    if (tutStage.next || tutQ.length > 1 || tutQ[0] && tutQ[0][0] === 'M' || !myTurn) return {
      hand: [],
      button: null
    };
    const okAct = act => cardTutorialAllow(db, tutStage.id, st, act);
    const hand = me.hand.map((_, i) => i).filter(i => cardTutorialHandOk(tutStage.id, st, i) && !picks.includes(i));
    if (mode === 'attack') {
      if (okAct({
        type: 'endAttacks'
      })) return {
        hand: [],
        button: 'end'
      };
      return {
        hand: sel ? [] : hand.filter(i => attackOpts.some(o => o.hand.includes(i))),
        button: null
      };
    }
    if (mode === 'guts') {
      if (tutStage.id === 'guts') return {
        hand: picks.length >= 2 ? [] : hand,
        button: picks.length ? 'turn' : null
      };
      return {
        hand: [],
        button: 'turn'
      };
    }
    if (mode === 'guard') return st.pending && st.pending.evaded ? {
      hand: [],
      button: 'pass'
    } : {
      hand: hand.filter(i => guardOpts.some(o => o.hand === i)),
      button: null
    };
    return {
      hand: [],
      button: null
    };
  })();
  const tutBtn = key => tutorial ? tutFocus.button === key ? ' animate-pulse ring-4 ring-emerald-300' : '' : '';
  const tutOff = key => tutorial && tutFocus.button !== key;
  const replaySeek = n => {
    if (!replay) return;
    const k = Math.max(0, Math.min(replay.states.length - 1, n));
    setReplayAt(k);
    setSel(null);
    setPicks([]);
    setBigCard(null);
    setAction(null);
    setTurnSummary(null);
    setSt(replay.states[k]);
  };
  const footer = (() => {
    const btn = 'mh-button min-h-[44px] min-w-0 flex-1 rounded-xl text-[14px] font-black active:scale-[.98] disabled:opacity-40';
    if (watch) {
      const over = st.winner !== null || !!watchEnd;
      const nm = p => p === CARD_ME ? meName : who.name;
      const say = over ? '' : decider === st.active ? `${nm(decider)}のターン…` : `${nm(decider)}が守りを考えています…`;
      return React.createElement(React.Fragment, null, say && React.createElement("div", {
        "data-card-watch-say": true,
        className: "flex min-w-0 flex-1 items-center justify-center truncate text-[13px] font-bold text-slate-300"
      }, say), React.createElement("button", {
        type: "button",
        "data-card-watch-leave": true,
        className: `${btn} ${over ? 'mh-button-primary' : 'border border-white/20 bg-slate-800'}`,
        onClick: () => onFinish({
          outcome: 'watchExit',
          st
        })
      }, React.createElement(CardFitLabel, null, over ? '観戦の一覧へ戻る' : '観戦をやめる')));
    }
    if (st.winner !== null && !tutorial) return React.createElement("div", {
      className: "flex-1 text-center text-[15px] font-black text-amber-200"
    }, endFx ? '\u00a0' : st.winner === CARD_ME ? '勝ち！' : '負け…');
    if (tutorial && (st.winner !== null || tutStage.next)) return React.createElement("div", {
      className: "flex-1 text-center text-[13px] font-bold text-slate-300"
    }, "ドラの説明を読んで「次へ」");
    if (mode === 'wait') return React.createElement("div", {
      className: "flex-1 text-center text-[13px] font-bold text-slate-300"
    }, st.active === CARD_ME ? `${who.name}が守りを考えています…` : `${who.name}のターン…`);
    if (mode === 'setup') return React.createElement("button", {
      type: "button",
      className: `${btn} mh-button-primary`,
      onClick: () => step({
        type: 'setupGuts',
        hand: picks
      })
    }, React.createElement(CardFitLabel, null, picks.length ? `${picks.length}枚をガッツにして始める` : 'ガッツにしないで始める'));
    if (mode === 'reveal') return React.createElement("div", {
      className: "flex-1 text-center text-[13px] font-bold text-slate-300"
    }, "相手に手札を見せています…");
    if (mode === 'pray') return React.createElement("div", {
      className: "flex-1 text-center text-[13px] font-bold text-amber-200"
    }, prayUse ? 'おいのりを使うか選んでください' : '相手が全体カードを出しました');
    if (mode === 'choose') return React.createElement("div", {
      className: "flex-1 text-center text-[13px] font-bold text-amber-200"
    }, "カードを1枚選んでください");
    if (mode === 'discard') return React.createElement("button", {
      type: "button",
      disabled: picks.length !== st.pendingDiscard.n,
      className: `${btn} mh-button-danger`,
      onClick: () => step({
        type: 'discard',
        hand: picks
      })
    }, React.createElement(CardFitLabel, null, `${st.pendingDiscard.n}枚選んで捨てる`));
    if (mode === 'guard') return React.createElement("button", {
      type: "button",
      disabled: tutOff('pass'),
      className: `${btn} border border-white/20 bg-slate-800${tutBtn('pass')}`,
      onClick: () => step({
        type: 'pass'
      })
    }, React.createElement(CardFitLabel, null, tutorial && st.pending && st.pending.evaded ? 'これで守る' : guardUsed ? guardPv.after !== null ? `これで受ける(${guardPv.after}ダメージ)` : 'これで受ける' : guardPv && guardPv.before !== null && !tutorial ? React.createElement("span", {
      "data-card-pass-dmg": true,
      className: "block leading-tight"
    }, "守らない", React.createElement("span", {
      className: "block text-[11px] font-bold text-rose-200"
    }, `${guardPv.before}ダメージを受ける`)) : '守らない'));
    if (mode === 'guts') return React.createElement(React.Fragment, null, myTurn && !tutorial && !replay && cardCanBackToAttack(st) && React.createElement("button", {
      type: "button",
      "data-card-back-attack": true,
      className: `${btn.replace('flex-1', 'flex-none px-2.5')} border border-violet-300/60 bg-violet-900`,
      onClick: () => step({
        type: 'backToAttack'
      })
    }, "← 攻撃に戻る"), React.createElement("button", {
      type: "button",
      disabled: tutOff('turn'),
      className: `${btn} bg-gradient-to-b from-orange-400 to-orange-600${tutBtn('turn')}`,
      onClick: () => askEnd({
        type: 'guts',
        hand: picks
      })
    }, React.createElement(CardFitLabel, null, picks.length ? `${picks.length}枚をガッツにしてターン終了` : 'ガッツにしないでターン終了')));
    const useBtn = sel && monChosen !== undefined && finalOpts.length && !needTarget;
    const usePv = useBtn ? (() => {
      try {
        const nx = cardApplyAction(db, st, finalOpts[0]);
        if (!nx) return null;
        const pdn = nx.pending && nx.pending.attacker === CARD_ME ? nx.pending : null;
        return {
          guts: Math.max(0, me.guts.length - nx.players[CARD_ME].guts.length),
          dmg: pdn ? pdn.base * pdn.mult : null,
          all: !!(pdn && pdn.targets.length > 1)
        };
      } catch (_) {
        return null;
      }
    })() : null;
    const useLabel = usePv ? `使う(${usePv.dmg !== null ? `${usePv.all ? '全体に' : ''}ダメージ${usePv.dmg}・` : ''}ガッツ${usePv.guts})` : '使う';
    return React.createElement(React.Fragment, null, useBtn && (finalOpts.some(o => o.split || o.fuse) || finalOpts.filter(o => o.emerge).length > 1) ? React.createElement("button", {
      type: "button",
      "data-card-split-open": true,
      className: `${btn} mh-button-primary`,
      onClick: () => setSplitAsk(finalOpts)
    }, React.createElement(CardFitLabel, null, finalOpts.some(o => o.fuse) ? '合体の組を選ぶ' : finalOpts.some(o => o.emerge) ? '羽化する先を選ぶ' : '割り振りを選ぶ')) : useBtn && finalOpts.some(o => o.form) ? ['air', 'ground'].map(f => {
      const o = finalOpts.find(x => x.form === f);
      return o ? React.createElement("button", {
        key: f,
        type: "button",
        "data-card-form": f,
        className: `${btn} mh-button-primary`,
        onClick: () => askUse(o)
      }, React.createElement(CardFitLabel, null, f === 'air' ? '空中にして使う' : '地上にして使う')) : null;
    }) : useBtn ? React.createElement("button", {
      type: "button",
      className: `${btn} mh-button-primary`,
      onClick: () => askUse(finalOpts[0])
    }, React.createElement(CardFitLabel, null, useLabel)) : setPending ? React.createElement("button", {
      type: "button",
      "data-card-use-wait": true,
      disabled: true,
      className: `${btn} mh-button-primary`
    }, React.createElement(CardFitLabel, null, "使う")) : null, React.createElement("button", {
      type: "button",
      disabled: tutOff('end'),
      className: `${btn} border border-violet-300/60 bg-violet-900${tutBtn('end')}`,
      onClick: () => step({
        type: 'endAttacks'
      })
    }, React.createElement(CardFitLabel, null, "攻撃終わり → ガッツへ")));
  })();
  const guide = tutorial && (tutStage.next || tutQ.length > 1) ? '' : mode === 'attack' ? sel ? monChosen === undefined ? '使うモンスターをタップ' : setPending ? '光っているカードを押して足してね' : needTarget ? '狙う相手をタップ' : pickCands.length ? '「使う」か、光っているカードを足す' : '「使う」をタップ' : attackOpts.length ? '技をタップ → 相手をタップ' : '使える技がありません →「攻撃終わり」でガッツへ' : mode === 'guard' ? guardOpts.length ? '明るいカードで守れます' : '使える回避・防御はありません' : mode === 'guts' ? gutsMax < 99 ? `ガッツにするカードをタップ(長期戦の予感: ${gutsMax}枚まで)` : 'ガッツにするカードをタップ(何枚でも)' : mode === 'setup' ? '後攻: 始める前に2枚までガッツにできます' : mode === 'discard' ? `捨てるカードを${st.pendingDiscard ? st.pendingDiscard.n : 0}枚タップ` : '';
  const tutorBox = tutorial && tutSay ? (() => {
    const dra = ASSISTANTS.find(a => a.id === 'dra');
    const head = tutQ[0];
    const showNext = tutStage.next ? !head || head[0] === 'D' : head && head[0] === 'D' && tutQ.length > 1;
    const onNext = () => {
      Audio_.fgSe.tap();
      setHint('');
      if (tutQ.length > 1) {
        setTutQ(q => q.slice(1));
        return;
      }
      if (tutStage.onNext === 'finish') {
        finished.current = true;
        onFinish({
          outcome: 'tutorialDone',
          st
        });
        return;
      }
      if (tutStage.onNext) setSt(cur => cardTutorialMutate(db, cur, tutStage.onNext));
      setTutI(i => i + 1);
    };
    return React.createElement("div", {
      className: wide ? 'contents' : 'pointer-events-none relative z-[45] h-0 shrink-0'
    }, React.createElement("div", {
      "data-card-tutor": tutStage.id,
      className: `${wide ? 'relative mb-1 shrink-0' : 'absolute inset-x-0 bottom-1'} z-[45] mx-2 flex items-start gap-2 rounded-2xl border-2 border-emerald-300/80 bg-slate-950/95 px-2 py-1.5 shadow-lg`
    }, dra && React.createElement("img", {
      src: assistantFaceImage(dra, 'happy'),
      alt: "ドラ",
      className: "h-[36px] w-[36px] shrink-0 rounded-lg object-cover object-top"
    }), React.createElement("div", {
      className: "min-w-0 flex-1 text-[12px] font-bold leading-snug text-emerald-50",
      style: JA_WRAP_STYLE
    }, React.createElement("b", {
      className: "mr-1 text-[11px] text-emerald-300"
    }, "ドラ"), jaWrap(CARD_TUTORIAL_LINES[tutSay === 'D10' && st.pending && st.pending.evaded ? 'D10b' : tutSay]), hint && React.createElement("span", {
      "data-card-tutor-hint": true,
      className: "mt-0.5 block text-[11px] text-amber-200"
    }, jaWrap(hint))), showNext && React.createElement("button", {
      type: "button",
      "data-card-tutor-next": true,
      onClick: onNext,
      className: "pointer-events-auto shrink-0 self-center animate-pulse rounded-xl bg-emerald-400 px-3 py-2 text-[13px] font-black text-slate-950 ring-4 ring-emerald-300/70 active:scale-95"
    }, "次へ")));
  })() : null;
  return React.createElement("div", {
    ref: boardRef,
    "data-mh-screen": true,
    "data-card-battle": true,
    "data-card-mode": mode,
    "data-card-wide": wide ? 'true' : undefined,
    className: "relative isolate flex h-full min-h-0 flex-1 flex-col overflow-hidden text-white",
    style: {
      background: 'radial-gradient(ellipse at 50% 45%,#3b2a6b 0%,#1b1438 55%,#0d0a1f 100%)'
    }
  }, st.field && cardOf(db, st.field.no) && React.createElement("span", {
    key: st.field.no,
    "aria-hidden": "true",
    "data-card-field-bg": st.field.no,
    className: "mh-card-field-bg pointer-events-none absolute inset-0 -z-10",
    style: CARD_FIELD_BG[st.field.no] ? {
      background: CARD_FIELD_BG[st.field.no]
    } : {
      inset: '-30px',
      backgroundImage: `url(${CARD_IMG(cardOf(db, st.field.no).img)})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      filter: 'blur(10px) saturate(1.2) brightness(.4)'
    }
  }), React.createElement("div", {
    "data-card-head": true,
    className: `relative flex ${compact ? 'h-[36px]' : 'h-[44px]'} shrink-0 items-center gap-1.5 bg-black/35 px-2`
  }, !tutorial && React.createElement("button", {
    type: "button",
    "data-card-log-open": true,
    onClick: () => setLogSheet(true),
    className: "shrink-0 rounded-lg border border-white/20 px-2 py-1 text-[12px] font-black text-slate-200",
    "aria-label": "ターンの記録を見る"
  }, "記録"), (pvpLive || watch) && React.createElement("span", {
    className: "shrink-0"
  }, React.createElement(CardChatButton, {
    mode: watch ? 'watch' : 'pvp'
  })), (pvpLive || watch) && React.createElement(CardChatFlow, {
    mode: watch ? 'watch' : 'pvp'
  }), watch ? React.createElement("span", {
    "data-card-watch-badge": true,
    className: `shrink-0 whitespace-nowrap rounded-md border border-violet-300/60 bg-violet-500/20 px-1.5 py-0.5 ${tiny ? 'text-[10px]' : 'text-[11px]'} font-black text-violet-100`
  }, "観戦", watchEyes ? ` 👀${watchEyes}` : '') : tourReplay ? React.createElement("span", {
    "data-card-replay-badge": tourReplay.deck ? 'deck' : 'tour',
    className: `shrink-0 whitespace-nowrap rounded-md border border-amber-300/70 bg-amber-500/25 px-1.5 py-0.5 ${tiny ? 'text-[10px]' : 'text-[11px]'} font-black text-amber-100`
  }, tourReplay.badge || '大会') : replay ? React.createElement("span", {
    "data-card-replay-badge": true,
    className: `shrink-0 whitespace-nowrap rounded-md border border-sky-300/60 bg-sky-500/20 px-1.5 py-0.5 ${tiny ? 'text-[10px]' : 'text-[11px]'} font-black text-sky-100`
  }, "リプレイ") : tutorial ? React.createElement("span", {
    "data-card-level-badge": "tutorial",
    className: `shrink-0 whitespace-nowrap rounded-md border px-1.5 py-0.5 ${tiny ? 'text-[10px]' : 'text-[11px]'} font-black tracking-wide ${CARD_LEVEL_TONE.tutorial || CARD_LEVEL_TONE.easy}`
  }, "練習") : null, (() => {
    const sig = pvpLive && (pvpClock.offline || pvpClock.foeQuietSec > 0);
    const nameOf = (nm, fallback) => String(nm || '').length <= 6 ? `${nm}の攻撃` : fallback;
    const turnTxt = headSt.phase === 'setup' && replay ? 'はじまり' : headMe ? nameOf(meName, 'あなたの攻撃') : nameOf(who.name, '相手の攻撃');
    const low = pvpLive && pvpClock.mine && pvpClock.left <= 10;
    const tone = sig ? 'bg-amber-700/90 text-amber-100' : low ? 'bg-rose-500 text-white' : headMe ? 'bg-amber-300 text-slate-950' : 'bg-slate-500/25 text-slate-200';
    return React.createElement("span", {
      "data-card-head-turn": true,
      "data-card-head-turn-me": headMe ? '1' : undefined,
      "data-card-pvp-clock": pvpLive && !sig ? pvpClock.mine ? 'mine' : 'foe' : undefined,
      "data-card-pvp-signal": sig ? '' : undefined,
      className: `mx-auto min-w-0 max-w-[440px] flex-1 truncate whitespace-nowrap rounded-full px-2 py-1 text-center ${sig ? 'text-[11px]' : tiny ? 'text-[12px]' : 'text-[13px]'} font-black leading-tight tabular-nums ${tone}`
    }, sig ? pvpClock.offline ? '電波が途切れています。つなぎ直しています…' : `相手の電波が途切れています(あと${pvpClock.foeQuietSec}秒)` : React.createElement(React.Fragment, null, !(headSt.phase === 'setup' && replay) && !(pvpLive && (tiny || headSt.active !== cardDeciderOf(headSt))) && React.createElement("span", {
      className: "mr-1 text-[11px] font-bold opacity-75"
    }, "ターン", Math.max(1, headSt.turn)), autoGame && autoOn && !wide && React.createElement("span", {
      "aria-label": "オートで戦っています",
      className: "mr-0.5"
    }, "🤖"), turnTxt, pvpLive && ` · ${headSt.active !== cardDeciderOf(headSt) ? pvpClock.mine ? '守り 残り' : '相手の守り' : pvpClock.mine ? '残り' : ''}${pvpClock.left}秒`, pvpLive && pvpClock.mine && pvpClock.timeouts > 0 && ` ⚠${pvpClock.timeouts}/${CARD_PVP_TIMEOUT_LOSE}`));
  })(), quickRun && React.createElement("span", {
    "data-card-battle-quick-run": quickRun.stopped ? 'stopped' : 'live',
    "aria-label": quickRun.stopped ? '裏のクイック周回は止まっています' : `裏のクイック周回 ${quickRun.loops}周目`,
    className: `shrink-0 whitespace-nowrap rounded-full border px-1.5 py-0.5 text-[10px] font-black ${quickRun.stopped ? 'border-rose-400/70 bg-rose-950/60 text-rose-200' : 'border-fuchsia-300/50 bg-slate-950/60 text-fuchsia-100'}`
  }, "⚔ ", quickRun.loops, "周目"), pvpLive && pvpClock.eyes > 0 && React.createElement("span", {
    "data-card-pvp-eyes": pvpClock.eyes,
    "aria-label": `${pvpClock.eyes}人が観戦しています`,
    className: "shrink-0 whitespace-nowrap rounded-full bg-violet-500/25 px-1.5 py-0.5 text-[11px] font-black text-violet-100 tabular-nums"
  }, tiny ? `👀${pvpClock.eyes}` : `👀観戦${pvpClock.eyes}`), autoGame && React.createElement("span", {
    "data-card-auto-bar": autoOn ? 'auto' : 'hand',
    className: "flex shrink-0 items-center gap-1"
  }, wide ? autoControls(false) : autoCompact), !watch && React.createElement("button", {
    type: "button",
    "data-card-quit": true,
    "data-card-replay-exit": replay ? '' : undefined,
    onClick: () => replay ? onFinish({
      outcome: 'replayExit',
      st
    }) : setQuit(true),
    className: `shrink-0 rounded-lg border px-2 py-1 text-[12px] font-black ${replay || tutorial ? 'border-white/20 text-slate-200' : 'border-rose-400/80 text-rose-200'}`
  }, replay ? '閉じる' : tutorial ? '飛ばす' : '投了'), pvpLive && React.createElement("span", {
    "aria-hidden": "true",
    "data-card-pvp-bar": true,
    className: `pointer-events-none absolute bottom-0 left-0 h-[3px] transition-[width] duration-1000 ease-linear ${pvpClock.offline || pvpClock.foeQuietSec > 0 ? 'bg-amber-500' : pvpClock.mine ? 'bg-amber-300' : 'bg-slate-400/60'}`,
    style: {
      width: `${Math.max(0, Math.min(100, pvpClock.left * 1000 / Math.max(1, cardPvpLimitMs(st)) * 100))}%`
    }
  })), React.createElement("div", {
    "data-card-wide-row": true,
    className: wide ? 'flex min-h-0 flex-1 flex-row' : 'contents'
  }, React.createElement("div", {
    "data-card-field": true,
    className: wide ? 'flex min-h-0 min-w-0 flex-1 flex-col' : 'contents'
  }, React.createElement("div", {
    className: `flex ${tiny ? 'h-[36px]' : compact ? 'h-[42px]' : 'h-[50px]'} shrink-0 items-center gap-2 px-2`
  }, raid ? React.createElement("span", {
    "data-card-raid-foe": true,
    "aria-hidden": "true",
    className: `block ${tiny ? 'h-[34px] w-[34px]' : 'h-[42px] w-[42px]'} shrink-0 overflow-hidden rounded-xl border-2 border-red-500 bg-slate-950`
  }, React.createElement(CardRaidBossFace, {
    className: "h-full w-full"
  })) : pvp || share ? React.createElement("span", {
    "data-card-pvp-foe": true,
    className: `block ${tiny ? 'h-[34px] w-[34px]' : 'h-[42px] w-[42px]'} shrink-0`
  }, React.createElement(CardPvpAvatar, {
    icon: (pvp || share).icon,
    frame: (pvp || share).frame,
    className: "h-full w-full"
  })) : React.createElement("img", {
    src: assistantFaceImage(who, face),
    alt: who.name,
    className: `${tiny ? 'h-[34px] w-[34px]' : 'h-[42px] w-[42px]'} rounded-xl border-2 bg-black object-cover object-top`,
    style: {
      borderColor: who.accent
    }
  }), React.createElement("div", {
    className: `min-w-0 text-[13px] font-black leading-tight ${pvp ? 'max-w-[34%] truncate whitespace-nowrap' : 'shrink-0 whitespace-nowrap'}`
  }, who.name, React.createElement("small", {
    className: "block text-[10px] font-bold text-rose-200"
  }, pvp ? 'マルチ対戦' : raid ? 'レイドバトル' : cardBattleLevelLabel(game.level, game.share) || 'フリー対戦')), React.createElement("div", {
    className: "ml-auto"
  }, strip(CARD_CPU))), replay && !wide && replayFoeHand, React.createElement("div", {
    "data-card-side-active": turnLive && !turnMe ? 'foe' : undefined,
    "data-card-floor": "foe",
    className: `flex shrink-0 items-start justify-around rounded-2xl px-1 transition-shadow ${turnLive && !turnMe ? 'shadow-[inset_0_0_0_2px_rgba(251,113,133,.75),0_0_16px_rgba(251,113,133,.35)]' : ''}`,
    style: {
      background: 'linear-gradient(180deg, rgba(30,64,175,0) 0%, rgba(30,64,175,.28) 100%)'
    }
  }, opp.mons.map((_, m) => React.createElement(CardMonSlot, {
    key: m,
    db: db,
    st: st,
    p: CARD_CPU,
    m: m,
    mark: markOf(CARD_CPU, m),
    guardTag: guardTagOf(CARD_CPU, m),
    statusLock: (mode === 'attack' || mode === 'guard') && !!sel,
    onStatus: (sp, sm) => {
      Audio_.fgSe.tap();
      setStatusSheet({
        p: sp,
        m: sm
      });
    },
    onPressMon: (sp, sm) => {
      monPressed.current = {
        p: sp,
        m: sm
      };
    },
    fx: endFx ? [] : fx.filter(f => f.p === CARD_CPU && f.m === m),
    onTap: () => tapMon(CARD_CPU, m),
    press: press,
    compact: compact,
    tiny: tiny,
    wide: wide,
    grow: !tutorial && !replay,
    calm: settings.shake === 'OFF',
    motion: motions[`1-${m}`] || null
  }))), React.createElement("div", {
    ref: stageRef,
    "data-card-stage": true,
    "data-card-stage-fit": stageFit,
    className: `relative flex ${boardFit >= 1 ? 'min-h-[40px]' : 'min-h-[64px]'} flex-1 flex-col items-center ${bubbleChip ? 'justify-end pt-[28px]' : 'justify-center'} ${wide ? 'gap-1 pb-0.5' : 'gap-1.5 pb-1'} ${bubbleChip ? '' : wide ? 'pt-0.5' : 'pt-1'} overflow-hidden px-3`,
    style: {
      justifyContent: 'safe center'
    }
  }, bubble && !replay && React.createElement("div", {
    key: bubble.key,
    "data-card-bubble": true,
    "data-card-bubble-face": bubble.face || face,
    "data-card-bubble-ms": tutorial ? undefined : cardBubbleMs(bubble.text),
    onClick: tutorial ? undefined : bubble.cut || bubbleOpen ? nextBubble : () => setBubbleOpen(true),
    "data-card-bubble-cut": bubble.cut ? '1' : undefined,
    "data-card-bubble-open": !bubble.cut && bubbleOpen ? '1' : undefined,
    className: `${bubbleHidden ? 'invisible ' : ''}${tutorial ? 'pointer-events-none' : 'pointer-events-auto cursor-pointer'} ${bubbleInFlow ? 'relative shrink-0 mx-auto' : bubble.cut ? 'absolute inset-x-2 top-0.5 mx-auto' : 'absolute left-2 top-0.5'} z-[8] flex items-center gap-1.5 ${bubble.cut ? `mh-card-cutin w-full max-w-[calc(100%-16px)] flex-row-reverse rounded-2xl border-[3px] bg-slate-950/95 ${tiny ? 'px-1.5 py-0.5 text-[12px] leading-tight' : 'px-2 py-1 text-[15px] leading-snug'} font-black text-white shadow-[0_6px_18px_rgba(0,0,0,.6)]` : `w-fit max-w-[calc(100%-16px)] ${bubbleOpen ? 'rounded-2xl' : 'rounded-full'} border-2 bg-white px-1.5 py-0.5 text-[12px] font-extrabold leading-snug text-[#1f1333] shadow-lg`}`,
    style: {
      borderColor: who.accent,
      ...JA_WRAP_STYLE
    }
  }, pvp ? React.createElement("span", {
    "data-card-bubble-pvp-icon": true,
    className: `block ${bubble.cut ? tiny ? 'h-[26px] w-[26px]' : 'h-[32px] w-[32px]' : 'h-[22px] w-[22px]'} shrink-0`
  }, React.createElement(CardPvpAvatar, {
    icon: pvp.icon,
    frame: pvp.frame,
    className: "h-full w-full"
  })) : React.createElement("img", {
    src: assistantFaceImage(who, bubble.face || face),
    alt: "",
    className: `${bubble.cut ? (tiny || stageFit >= 2 ? 'h-[38px] w-[38px] border-2' : compact ? 'h-[54px] w-[54px] border-[3px]' : 'h-[68px] w-[68px] border-[3px]') + ' border-white bg-black' : 'h-[22px] w-[22px]'} shrink-0 rounded-lg object-cover object-top`
  }), React.createElement("span", {
    className: `min-w-0 flex-1 ${!bubble.cut && !bubbleOpen ? 'truncate whitespace-nowrap' : ''}`
  }, React.createElement("span", {
    className: bubble.cut ? 'block text-[11px] tracking-wider' : 'mr-1 text-[11px]',
    style: {
      color: who.accent
    }
  }, who.name, bubble.cut ? ' ★' : ''), React.createElement("span", {
    style: !bubble.cut && !bubbleOpen ? undefined : JA_WRAP_STYLE
  }, !bubble.cut && !bubbleOpen ? bubble.text : cardJaWrap(bubble.text))), !bubble.cut && !bubbleOpen && React.createElement("span", {
    "aria-hidden": "true",
    className: "shrink-0 text-[11px] text-slate-400"
  }, "▸")), React.createElement("div", {
    "aria-hidden": "true",
    className: "pointer-events-none absolute inset-0 overflow-hidden"
  }, React.createElement("div", {
    className: "absolute inset-x-6 top-1/2 h-px bg-gradient-to-r from-transparent via-violet-300/40 to-transparent"
  }), React.createElement("span", {
    "data-card-vs-mark": true,
    className: "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 select-none text-[56px] font-black italic leading-none text-white/[.06]"
  }, "VS")), breederFx && !guardAtk && React.createElement("div", {
    key: breederFx.key,
    "data-card-breeder-fx": breederFx.p === CARD_ME ? 'me' : 'foe',
    "aria-hidden": "true",
    className: `mh-card-breeder pointer-events-none absolute z-[3] grid h-[46px] w-[46px] place-items-center overflow-hidden rounded-2xl border-2 bg-black ${breederFx.p === CARD_ME ? 'bottom-1 left-2 border-amber-300' : 'right-2 top-1'}`,
    style: breederFx.p === CARD_ME ? undefined : {
      borderColor: who.accent
    }
  }, breederFx.p === CARD_ME ? meProfile && meProfile.icon ? cardIconNode(meProfile.icon, 34) : React.createElement("span", {
    className: "text-[26px]"
  }, "🧑") : pvp ? React.createElement(CardPvpAvatar, {
    icon: pvp.icon,
    frame: pvp.frame,
    className: "h-full w-full"
  }) : React.createElement("img", {
    src: assistantFaceImage(who, 'happy'),
    alt: "",
    className: "h-full w-full object-cover object-top"
  })), st.field && cardOf(db, st.field.no) && React.createElement("button", {
    type: "button",
    "data-card-env": st.field.no,
    "data-card-env-side": st.field.p === CARD_ME ? 'me' : 'foe',
    onClick: () => setDetail(st.field.no),
    className: "relative z-[1] flex max-w-full items-center gap-1.5 rounded-xl border-2 border-emerald-300/80 bg-emerald-950/80 px-2 py-0.5 text-left active:scale-[.98]"
  }, React.createElement("span", {
    className: "shrink-0 whitespace-nowrap rounded-md bg-emerald-400 px-1 py-0.5 text-[10px] font-black text-emerald-950"
  }, "全体"), React.createElement("span", {
    className: "min-w-0 text-[12px] font-black leading-tight text-emerald-50",
    style: JA_WRAP_STYLE
  }, cardOf(db, st.field.no).name, React.createElement("small", {
    className: "ml-1 text-[10px] font-bold text-emerald-200"
  }, "(", watch || tourReplay ? st.field.p === CARD_ME ? meName : who.name : st.field.p === CARD_ME ? '自分' : '相手', "が出した)"))), turnSummary && !sumOpen && !bigCard && React.createElement("button", {
    type: "button",
    key: turnSummary.key,
    "data-card-turn-summary-chip": true,
    onClick: () => {
      Audio_.fgSe.tap();
      setSumOpen(true);
    },
    className: "absolute bottom-1 left-1/2 z-[7] flex max-w-[92%] -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full border border-rose-300/70 bg-slate-950/90 px-2.5 py-0.5 text-[11px] font-black text-rose-100 shadow active:scale-95"
  }, React.createElement("span", {
    className: "min-w-0 truncate"
  }, `${who.name}のターンにしたこと(${turnSummary.lines.length})`), React.createElement("span", {
    className: "shrink-0 text-rose-300"
  }, "▸ 見る")), !(stageFit >= 3 && bubbleInFlow) && React.createElement("div", {
    "data-card-log": true,
    "data-card-log-empty": !pendingText && !liveLine ? '1' : undefined,
    className: `${!pendingText && !liveLine ? 'invisible ' : ''}relative ${guardAtk ? 'z-[41] bg-slate-950/95' : 'z-[1] bg-black/45'} max-w-full rounded-xl border border-white/15 px-3 py-1 text-center ${compact ? 'text-[13px]' : 'text-[14px]'} font-bold leading-snug ${turnBanner || bigCard || downBand || endFx ? 'invisible' : ''}`,
    style: JA_WRAP_STYLE
  }, pendingText && (guardAtk ? React.createElement("div", {
    "data-card-guard-attack": guardAtk.no,
    "data-card-guard-attack-count": guardAtkAll.length,
    className: "flex w-full max-w-[360px] items-center gap-2 text-left"
  }, stageFit < 3 && React.createElement("span", {
    className: "flex shrink-0"
  }, guardAtkAll.map((c, i) => React.createElement("button", _extends({
    key: `${c.no}-${i}`,
    type: "button",
    "data-card-guard-attack-card": c.no
  }, press(c.no, () => setDetail(c.no), {
    double: false
  }), {
    "aria-label": `${c.name}を詳しく見る`,
    className: `relative shrink-0 active:scale-95 ${i ? guardAtkAll.length > 2 ? '-ml-5' : '-ml-3' : ''}`,
    style: {
      zIndex: guardAtkAll.length - i
    }
  }), React.createElement("img", {
    src: CARD_IMG(c.img),
    alt: c.name,
    className: `${tiny || stageFit >= 2 ? 'h-[36px]' : stageFit >= 1 || compact ? 'h-[52px]' : 'h-[76px]'} aspect-[5/7] rounded-[4px] object-cover shadow ring-1 ring-black/40`
  })))), React.createElement("button", _extends({
    type: "button"
  }, press(guardAtk.no, () => setDetail(guardAtk.no), {
    double: false
  }), {
    className: "min-w-0 flex-1 text-left active:scale-[.98]"
  }), React.createElement("span", {
    className: "block text-rose-200"
  }, pendingText), guardAtkSame > 1 && React.createElement("span", {
    "data-card-guard-attack-same": guardAtkSame,
    className: "block text-[11px] font-black text-amber-200"
  }, `「${guardAtk.name}」×${guardAtkSame}`), guardAtkText && stageFit < 2 && React.createElement("span", {
    "data-card-guard-attack-text": true,
    className: `${tiny || stageFit >= 1 ? 'line-clamp-1' : compact ? 'line-clamp-2' : 'line-clamp-3'} block text-[11px] leading-snug text-slate-200`
  }, guardAtkText), guardAtkMore.length > 0 && stageFit < 2 && guardAtkMore.map((c, i) => React.createElement("span", {
    key: `${c.no}-m${i}`,
    "data-card-guard-attack-more": c.no,
    className: "line-clamp-1 block text-[11px] leading-snug text-amber-100"
  }, `＋「${c.name}」${c.text || cardPlainEffectText(c) ? ` ${c.text || cardPlainEffectText(c)}` : ''}`)))) : React.createElement("div", {
    className: "text-rose-200"
  }, pendingText)), pendingText && React.createElement(CardGuardPreview, {
    db: db,
    pv: guardPv,
    compact: compact || stageFit >= 1,
    tight: tiny || stageFit >= 2
  }), !pendingText && liveLine && React.createElement("div", {
    className: "flex items-center justify-center gap-1.5"
  }, liveCards.map((no, i) => {
    const c = cardOf(db, no);
    return c ? React.createElement("img", _extends({
      key: i,
      "data-card-live-card": no,
      src: CARD_IMG(c.img),
      alt: c.name
    }, press(no, () => setDetail(no)), {
      className: `${tiny || wide ? 'h-[24px]' : 'h-[34px]'} aspect-[5/7] shrink-0 rounded-[3px] object-cover shadow`
    })) : null;
  }), React.createElement("div", {
    "data-card-log-kind": liveLine.kind || undefined,
    style: (tiny || wide) && [...cardLogText(liveLine)].length <= 30 ? {
      whiteSpace: 'nowrap',
      fontSize: `clamp(9px, ${(84 / ([...cardLogText(liveLine)].length + (action ? 3 : 0) + liveCards.length * 2)).toFixed(1)}vw, 12px)`
    } : undefined,
    className: `min-w-0 ${liveCards.length ? 'text-left' : ''} ${(tiny || wide) && [...cardLogText(liveLine)].length <= 30 ? '' : 'line-clamp-2'} ${liveLine.kind === 'ko' ? 'text-rose-300 font-black' : liveLine.kind === 'hit' && /ダメージ/.test(liveLine.text) ? 'text-rose-100' : ''}`
  }, action && !endFx && !turnBanner && React.createElement("span", {
    "data-card-action": true,
    "data-card-action-side": action.side,
    className: "mr-1.5 inline-block align-[1px]"
  }, React.createElement("span", {
    "data-card-fit": true,
    className: `whitespace-nowrap rounded-md px-1.5 py-0.5 text-[10px] font-black ${action.side === 'foe' ? 'bg-rose-500 text-white' : 'bg-amber-300 text-slate-950'}`
  }, action.side === 'foe' ? watch ? who.name : '相手' : watch ? meName : '自分')), cardLogText(liveLine))), !pendingText && liveLine && liveFoeText && stageFit < 2 && React.createElement("button", _extends({
    type: "button",
    "data-card-live-foe-text": liveFoeCard.no
  }, press(liveFoeCard.no, () => setDetail(liveFoeCard.no)), {
    className: `mt-0.5 block w-full ${tiny || stageFit >= 1 ? 'line-clamp-1' : 'line-clamp-2'} text-center text-[11px] font-bold leading-snug text-slate-200`
  }), liveFoeText))), !wide && tutorBox, React.createElement("div", {
    "data-card-side-active": turnLive && turnMe ? 'me' : undefined,
    "data-card-floor": "me",
    className: `flex shrink-0 items-end justify-around rounded-2xl px-1 transition-shadow ${turnLive && turnMe ? 'shadow-[inset_0_0_0_2px_rgba(252,211,77,.8),0_0_16px_rgba(252,211,77,.35)]' : ''}`,
    style: {
      background: 'linear-gradient(0deg, rgba(180,83,9,0) 0%, rgba(180,83,9,.28) 100%)'
    }
  }, me.mons.map((_, m) => React.createElement(CardMonSlot, {
    key: m,
    db: db,
    st: st,
    p: CARD_ME,
    m: m,
    mark: markOf(CARD_ME, m),
    guardTag: guardTagOf(CARD_ME, m),
    statusLock: (mode === 'attack' || mode === 'guard') && !!sel,
    onStatus: (sp, sm) => {
      Audio_.fgSe.tap();
      setStatusSheet({
        p: sp,
        m: sm
      });
    },
    onPressMon: (sp, sm) => {
      monPressed.current = {
        p: sp,
        m: sm
      };
    },
    fx: endFx ? [] : fx.filter(f => f.p === CARD_ME && f.m === m),
    onTap: () => tapMon(CARD_ME, m),
    press: press,
    compact: compact,
    tiny: tiny,
    wide: wide,
    grow: !tutorial && !replay,
    calm: settings.shake === 'OFF',
    motion: motions[`0-${m}`] || null
  }))), React.createElement("div", {
    "data-card-me-head": true,
    className: "flex shrink-0 items-center gap-1.5 px-2 py-1"
  }, React.createElement("span", {
    "data-card-me-icon": true,
    "aria-hidden": "true",
    className: "relative block h-[22px] w-[22px] shrink-0"
  }, React.createElement("span", {
    className: "absolute left-0 top-0 block h-8 w-8 origin-top-left",
    style: {
      transform: `scale(${22 / 32})`
    }
  }, meIcon || React.createElement("span", {
    className: "grid h-8 w-8 place-items-center rounded-full bg-slate-800 text-[18px]"
  }, meProfile && meProfile.icon ? cardIconNode(meProfile.icon, 22) : '🧑'))), React.createElement("span", {
    className: "block min-w-0 flex-1",
    style: {
      containerType: 'inline-size'
    }
  }, React.createElement("span", {
    "data-card-me-name": true,
    className: "block overflow-hidden whitespace-nowrap font-black leading-tight text-white",
    style: {
      fontSize: `clamp(8px, ${(96 / Math.max(1, [...String(meProfile && meProfile.name || 'あなた')].length)).toFixed(1)}cqw, 12px)`
    }
  }, meProfile && meProfile.name || 'あなた')), strip(CARD_ME))), React.createElement("div", {
    "data-card-side": true,
    className: wide ? 'flex min-h-0 w-[42%] max-w-[420px] shrink-0 flex-col justify-center overflow-y-auto border-l border-white/10 bg-black/20' : 'contents'
  }, wide && tutorBox, wide && replayFoeHand, tutorial && tutFocus.hand.length > 0 && React.createElement("div", {
    "data-card-tutor-arrow": true,
    className: "mx-auto mb-1 shrink-0 animate-bounce rounded-lg bg-emerald-300 px-2 py-0.5 text-[12px] font-black text-slate-900",
    style: JA_LABEL_STYLE
  }, "👇 ", jaWrap(mode === 'guts' ? 'タップでガッツに(ガッツへ運んでもOK)' : mode === 'guard' ? 'タップで守る(狙われたモンスターへ運んでもOK)' : 'タップ → 相手をタップ(相手へ運んでもOK)')), guide && !tutorial && !(mode === 'guard' && !guardOpts.length && !hint) && React.createElement("div", {
    className: "mx-auto mb-1 shrink-0 rounded-lg bg-amber-300 px-2 py-0.5 text-[11px] font-black text-slate-900",
    style: JA_LABEL_STYLE
  }, jaWrap(hint || guide)), mode === 'guard' && tutorial && st.pending && st.pending.evaded && React.createElement("div", {
    "data-card-tutor-guard-done": true,
    className: "mx-auto mb-1 shrink-0 rounded-lg bg-emerald-300 px-2 py-0.5 text-[12px] font-black text-slate-900",
    style: JA_LABEL_STYLE
  }, jaWrap('「これで守る」を押してください')), mode === 'guard' && !guardOpts.length && !(tutorial && st.pending && st.pending.evaded) && React.createElement("div", {
    "data-card-guard-why": true,
    className: `mx-auto mb-1 max-w-[94%] shrink-0 rounded-lg border border-white/15 bg-slate-800/90 px-2 py-0.5 text-center ${tiny ? 'truncate whitespace-nowrap text-[10px]' : 'text-[11px]'} font-bold leading-snug text-slate-200`,
    style: tiny ? undefined : JA_WRAP_STYLE
  }, cardGuardBlockReasons(db, st).join(' / ')), !guide && !tutorial && hint && React.createElement("div", {
    className: "mx-auto mb-1 shrink-0 rounded-lg bg-amber-300 px-2 py-0.5 text-[11px] font-black text-slate-900",
    style: JA_LABEL_STYLE
  }, jaWrap(hint)), watch ? React.createElement("div", {
    "data-card-hand": true,
    "data-card-watch-hand": CARD_ME,
    className: "flex shrink-0 items-center justify-center gap-2 px-1 pb-1 pt-1",
    "aria-label": `手札${me.hand.length}枚`
  }, React.createElement("div", {
    className: "flex -space-x-4"
  }, me.hand.slice(0, 8).map((_, i) => React.createElement("img", {
    key: i,
    src: CARD_BACK_IMG(),
    alt: "",
    className: `${tiny || boardFit >= 2 ? boardFit >= 3 ? 'h-[28px] w-[20px]' : 'h-[40px] w-[28px]' : 'h-[56px] w-[40px]'} rounded-[3px] shadow-[0_0_0_1px_rgba(255,255,255,.35)]`
  }))), React.createElement("span", {
    className: "text-[11px] font-bold text-slate-300"
  }, "手札 ", me.hand.length, "枚")) : React.createElement(React.Fragment, null, React.createElement("div", {
    "data-card-hand": true,
    "data-card-hand-dim": mode === 'wait' ? '1' : undefined,
    "data-card-board-fit": boardFit || undefined,
    className: `flex shrink-0 items-end justify-center gap-1 px-1 pb-1 ${boardFit >= 2 ? 'pt-1' : 'pt-2'} transition-[opacity,filter] ${mode === 'wait' ? 'opacity-60 saturate-[.6]' : ''}`
  }, handOrder.map(i => {
    const no = me.hand[i];
    const c = cardOf(db, no);
    const cost = handCostOf(c, i);
    const costTxt = c ? `ガッツ${cost === null ? c.guts : cost}` : 'ガッツ-';
    const costCls = cost === null || !c || cost === c.guts ? 'text-amber-200' : cost < c.guts ? 'text-emerald-300' : 'text-rose-300';
    const on = handUsable(i);
    const up = sel && sel.hand === i || picks.includes(i) || pickSet.includes(i);
    const cand = mode === 'attack' && pickCands.includes(i);
    const pickTag = mode !== 'attack' || !sel ? null : sel.hand === i ? '選んだ' : pickSet.includes(i) ? '足した' : cand ? '候補' : null;
    const why = tutorial || on ? null : mode === 'guard' ? cardGuardWhyShort(db, st, c) : mode === 'attack' && myTurn && !sel ? (w => w === '今は使えない' ? null : w)(attackWhyShort(i)) : null;
    return React.createElement("div", {
      key: `${no}-${i}`,
      "data-card-hand-card": i,
      "data-card-press": true,
      onPointerDown: e => handDown(e, i, no),
      onContextMenu: e => e.preventDefault(),
      onDragStart: e => e.preventDefault(),
      style: {
        touchAction: 'none',
        WebkitUserSelect: 'none',
        userSelect: 'none'
      },
      className: `flex w-[19%] ${wide ? 'max-w-[72px]' : handTiny ? boardFit >= 2 ? 'max-w-[42px]' : 'max-w-[50px]' : compact ? 'max-w-[58px]' : 'max-w-[76px]'} flex-col items-center transition-transform ${replay && boardFit >= 4 ? '!max-w-[38px]' : ''} ${up ? '-translate-y-2' : ''} ${myTurn && !on && !tutorial ? why ? 'relative [&>*:not([data-card-why])]:opacity-45' : 'opacity-45' : ''} ${tutorial && myTurn && !tutFocus.hand.includes(i) && !picks.includes(i) && !(sel && sel.hand === i) ? 'opacity-40' : ''} ${tutorial && tutFocus.hand.includes(i) ? 'animate-pulse rounded-[7px] ring-4 ring-emerald-300' : ''} ${drag && drag.i === i ? 'opacity-30' : ''}`,
      "data-card-tutor-focus": tutorial && tutFocus.hand.includes(i) ? true : undefined
    }, React.createElement("img", {
      src: CARD_IMG(c ? c.img : no),
      alt: c ? c.name : no,
      draggable: false,
      style: {
        WebkitUserDrag: 'none'
      },
      className: `w-full rounded-[5px] shadow-[0_3px_6px_#000] ${up ? 'outline outline-[3px] outline-amber-300' : cand ? 'outline outline-[3px] outline-emerald-400 shadow-[0_0_12px_#34d399]' : ''}`
    }), pickTag && React.createElement("span", {
      "data-card-hand-pick": pickTag,
      className: `pointer-events-none absolute left-1/2 top-0 z-[2] -translate-x-1/2 -translate-y-1/3 whitespace-nowrap rounded-md px-1 ${handTiny ? 'text-[9px]' : 'text-[10px]'} font-black leading-tight shadow-[0_2px_4px_#000] ${pickTag === '候補' ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-slate-950'}`
    }, pickTag), why && React.createElement("span", {
      "data-card-why": true,
      className: `pointer-events-none absolute left-1/2 top-[22%] z-[2] w-max max-w-[110%] -translate-x-1/2 rounded-md border border-rose-300/80 bg-rose-950/95 px-1 py-px text-center ${handTiny ? 'text-[9px]' : 'text-[10px]'} font-black leading-tight text-rose-100 shadow-[0_2px_4px_#000]`,
      style: JA_WRAP_STYLE
    }, jaWrap(why)), !(replay && boardFit >= 3) && React.createElement("div", {
      className: `mt-0.5 w-full rounded-md bg-black/60 ${handTiny ? 'py-px' : 'py-0.5'} text-center leading-tight`
    }, React.createElement(CardNameFit, {
      name: c ? c.name : no,
      size: handLarge ? compact ? 12 : 13 : compact ? 10 : 11,
      className: "font-bold leading-tight",
      twoLine: true,
      tall: handLongName
    }), handTiny ? React.createElement(React.Fragment, null, React.createElement(CardNameFit, {
      name: costTxt,
      size: 10,
      className: `font-extrabold leading-[1.1] ${costCls}`
    }), React.createElement(CardNameFit, {
      name: cardCaption(c),
      size: 10,
      className: "font-extrabold leading-[1.1] text-amber-200"
    })) : compact ? React.createElement(React.Fragment, null, React.createElement("span", {
      "data-card-hand-cost": i,
      className: `block ${handLarge ? 'text-[12px]' : 'text-[10px]'} font-extrabold leading-tight ${costCls}`
    }, costTxt), React.createElement("span", {
      className: `block whitespace-nowrap ${handLarge ? 'text-[12px]' : 'text-[10px]'} font-extrabold leading-tight text-amber-200`
    }, cardCaption(c))) : React.createElement(React.Fragment, null, React.createElement("span", {
      "data-card-hand-cost": i,
      className: `block ${handLarge ? 'text-[13px]' : 'text-[11px]'} font-extrabold ${costCls}`
    }, costTxt), React.createElement("span", {
      className: `block ${handLarge ? 'text-[13px]' : 'text-[11px]'} font-extrabold text-amber-200`
    }, cardCaption(c)))));
  }))), React.createElement("div", {
    "data-card-footer": true,
    className: "flex shrink-0 gap-2 px-2.5 pb-2 pt-1"
  }, replay ? React.createElement(React.Fragment, null, tourReplay && typeof CardTourLive === 'function' && React.createElement(CardTourLive, {
    tour: tourReplay,
    at: replayAt,
    last: replay.states.length - 1,
    tight: boardFit >= 1
  }), React.createElement(CardReplayBar, {
    replay: replay,
    at: replayAt,
    onSeek: replaySeek,
    tight: boardFit >= 1
  })) : footer))), drag && drag.active && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal(React.createElement("div", {
    "data-drag-card-layer": true,
    className: "pointer-events-none fixed inset-0",
    style: {
      zIndex: MODAL_Z.dialog - 1
    }
  }, React.createElement("img", {
    ref: ghostRef,
    "data-dragging-card": true,
    src: CARD_IMG((cardOf(db, drag.no) || {}).img || drag.no),
    alt: "",
    className: "fixed w-[76px] -translate-x-1/2 -translate-y-[70%] rotate-[-4deg] rounded-[5px] shadow-[0_8px_18px_rgba(0,0,0,.7)]",
    style: {
      left: drag.x,
      top: drag.y
    }
  })), document.body), beams.length > 0 && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal(React.createElement("div", {
    "data-card-beam-layer": true,
    className: "pointer-events-none fixed inset-0",
    style: {
      zIndex: MODAL_Z.dialog - 2
    }
  }, beams.map(b => React.createElement("span", {
    key: b.key,
    "data-card-beam": true,
    className: "mh-card-beam",
    style: {
      left: b.x,
      top: b.y,
      width: b.len,
      transform: `rotate(${b.deg}deg)`
    }
  }))), document.body), gutsFly.length > 0 && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal(React.createElement("div", {
    "data-card-guts-fly-layer": true,
    className: "pointer-events-none fixed inset-0",
    style: {
      zIndex: MODAL_Z.dialog - 3
    }
  }, gutsFly.map(g => React.createElement(CardGutsFlight, {
    key: g.key,
    g: g,
    still: settings.motion === 'OFF'
  }))), document.body), detail && (() => {
    const pm = monPressed.current;
    const mn = pm && st.players[pm.p] && st.players[pm.p].mons[pm.m];
    const ok = !!(mn && mn.no === detail);
    return React.createElement(CardDetailModal, {
      db: db,
      no: detail,
      onClose: () => setDetail(null),
      status: ok ? cardMonStatuses(st, pm.p, pm.m) : null,
      statusName: ok ? mn.name : ''
    });
  })(), statusSheet && st.players[statusSheet.p] && st.players[statusSheet.p].mons[statusSheet.m] && React.createElement(CardStatusSheet, {
    name: st.players[statusSheet.p].mons[statusSheet.m].name,
    list: cardMonStatuses(st, statusSheet.p, statusSheet.m),
    onClose: () => setStatusSheet(null)
  }), bigCard && React.createElement("div", {
    key: `${bigCard.key}-tap`,
    "data-card-big-skip": true,
    role: "button",
    "aria-label": "先へ進む",
    onClick: finishBig,
    className: "absolute inset-0 z-[54]"
  }), bigCard && React.createElement("div", {
    key: bigCard.key,
    "data-card-big": bigCard.side,
    onClick: finishBig,
    className: "mh-card-big absolute inset-x-0 top-1/2 z-[55] flex -translate-y-1/2 flex-col items-center gap-1.5 px-4"
  }, React.createElement("div", {
    className: "flex items-end justify-center gap-1.5"
  }, bigCard.cards.map((no, i) => {
    const c = cardOf(db, no);
    return c ? React.createElement("img", {
      key: i,
      src: CARD_IMG(c.img, 'l'),
      alt: c.name,
      className: `rounded-[8px] border-[3px] ${bigCard.side === 'me' ? 'border-amber-300' : 'border-rose-400'} object-cover shadow-[0_8px_24px_rgba(0,0,0,.7)]`,
      style: {
        height: cardBigHeight(bigCard.cards.length),
        aspectRatio: '5 / 7'
      }
    }) : null;
  })), React.createElement("div", {
    "data-card-fit": true,
    className: "max-w-full rounded-xl border border-rose-300/60 bg-black/80 px-3 py-1 text-center text-[14px] font-black leading-snug text-white",
    style: JA_WRAP_STYLE
  }, !watch && React.createElement("span", {
    className: `mr-1 rounded px-1 text-[11px] ${bigCard.side === 'me' ? 'bg-amber-300 text-slate-950' : 'bg-rose-500'}`
  }, bigCard.side === 'me' ? '自分' : '相手'), bigCard.who, "「", bigCard.cards.map(n => (cardOf(db, n) || {}).name).join('＋'), "」"), bigCard.cards.length === 1 && (cardOf(db, bigCard.cards[0]) || {}).kind === 'fld' && React.createElement("div", {
    "data-card-big-field": true,
    className: "max-w-[92%] rounded-xl border border-emerald-300/60 bg-emerald-950/90 px-3 py-1 text-center text-[12px] font-bold leading-snug text-emerald-50",
    style: JA_WRAP_STYLE
  }, React.createElement("span", {
    className: "mr-1 rounded bg-emerald-400 px-1 text-[10px] font-black text-emerald-950"
  }, "全体カード"), jaWrap(cardOf(db, bigCard.cards[0]).text || ''))), watch && (watchEnd || st.winner !== null) && !watchEndHide && (() => {
    const w0 = watchEnd ? watchEnd.winner : st.winner;
    const head = watchEnd && watchEnd.head ? watchEnd.head : w0 === null || w0 === undefined ? '対戦が終わりました' : `${w0 === CARD_ME ? meName : who.name}さんの勝ち！`;
    const sub = watchEnd && watchEnd.sub ? watchEnd.sub : '決着がつきました';
    return React.createElement("div", {
      "data-card-watch-over": w0 === null || w0 === undefined ? 'none' : w0,
      "data-card-watch-over-how": watchEnd && watchEnd.how || '',
      role: "button",
      "aria-label": "決着の帯を閉じる",
      onClick: () => setWatchEndHide(true),
      className: "mh-card-end absolute inset-0 z-[58] flex cursor-pointer flex-col items-center justify-center bg-slate-950/70 px-4"
    }, React.createElement("span", {
      className: "text-[11px] font-black tracking-widest text-amber-200/80"
    }, "決着"), React.createElement("span", {
      "data-card-watch-over-sub": true,
      className: "mt-1 text-center text-[15px] font-black text-white",
      style: JA_WRAP_STYLE
    }, jaWrap(sub)), React.createElement("b", {
      "data-card-watch-over-head": true,
      className: "mt-1 block text-center text-[28px] font-black leading-tight text-amber-200 [text-shadow:0_3px_0_#7c2d12]",
      style: JA_WRAP_STYLE
    }, jaWrap(head)), React.createElement("span", {
      "aria-hidden": "true",
      className: "absolute bottom-5 right-5 animate-bounce text-[20px] leading-none text-white/80"
    }, "▼"));
  })(), endFx && React.createElement("div", {
    "data-card-end-fx": st.winner === CARD_ME ? 'win' : 'lose',
    role: "button",
    "aria-label": "結果へ進む",
    onClick: () => {
      if (endNow.current) endNow.current();
    },
    className: `mh-card-end absolute inset-0 z-[58] flex cursor-pointer flex-col items-center justify-center overflow-hidden ${st.winner === CARD_ME ? 'bg-[radial-gradient(circle_at_50%_45%,rgba(120,53,15,.35),rgba(2,6,23,.78))]' : 'bg-slate-900/70'}`
  }, st.winner === CARD_ME && React.createElement("span", {
    "aria-hidden": "true",
    className: "mh-card-end-rays pointer-events-none absolute left-1/2 top-[44%] h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full"
  }), st.winner === CARD_ME && React.createElement(CardConfetti, null), React.createElement("b", {
    "data-card-end-title": true,
    className: `mh-card-end-title relative block font-black italic leading-none ${st.winner === CARD_ME ? 'text-amber-200 [-webkit-text-stroke:2px_#7c2d12] [text-shadow:0_6px_0_#7c2d12,0_0_40px_rgba(251,191,36,.9)]' : 'text-slate-300 [text-shadow:0_4px_0_#0f172a]'}`,
    style: {
      fontSize: st.winner === CARD_ME ? 'clamp(64px, 22vw, 96px)' : 'clamp(44px, 15vw, 64px)'
    }
  }, st.winner === CARD_ME ? 'WIN!' : 'LOSE'), React.createElement("span", {
    className: `relative mt-2 rounded-xl bg-slate-950/70 px-4 py-1 text-center text-[15px] font-black [text-shadow:0_2px_4px_rgba(0,0,0,.8)] ${st.winner === CARD_ME ? 'text-white' : 'text-slate-300'}`,
    style: JA_LABEL_STYLE
  }, st.winner === CARD_ME ? `${who.name}に勝った！` : 'おしかった！ もう1回いってみよう'), React.createElement("span", {
    "aria-hidden": "true",
    className: "absolute bottom-5 right-5 animate-bounce text-[20px] leading-none text-white/80"
  }, "▼")), cutIn && React.createElement(CardCutIn, {
    key: cutIn.key,
    db: db,
    cut: cutIn
  }), downBand && !bigCard && !turnBanner && React.createElement("div", {
    key: downBand.key,
    "data-card-down-band": downBand.p === CARD_ME ? 'me' : 'foe',
    className: "pointer-events-none absolute inset-0 z-[52] flex items-center justify-center",
    style: wide ? {
      right: 'calc(min(42%, 420px) + 8px)'
    } : undefined
  }, React.createElement("button", {
    type: "button",
    "data-card-fit": true,
    onClick: () => setDownBand(null),
    className: "mh-card-down-band pointer-events-auto flex w-full flex-col items-center bg-[linear-gradient(90deg,transparent,rgba(185,28,28,.95)_15%,rgba(185,28,28,.95)_85%,transparent)] py-1.5 text-white"
  }, React.createElement("span", {
    "data-card-down-name": true,
    className: "max-w-full px-4 font-black leading-tight tracking-wide",
    style: {
      fontSize: 'clamp(20px, 6.5vw, 28px)',
      ...JA_LABEL_STYLE
    }
  }, downBand.names.join('・'), " ダウン！"), React.createElement("span", {
    className: "text-[12px] font-bold tracking-wider text-rose-100"
  }, watch ? `${downBand.p === CARD_ME ? meName : who.name}さん` : downBand.p === CARD_ME ? 'あなた' : '相手', "のモンスター 残り", downBand.left, "体"))), turnBanner && !bigCard && !(tutorial && tutSay) && React.createElement("div", {
    key: turnBanner.key,
    "data-card-turn-banner": turnBanner.me ? 'me' : 'foe',
    "aria-live": "polite",
    className: "pointer-events-none absolute inset-0 z-[53] flex items-center justify-center overflow-hidden"
  }, React.createElement("span", {
    "aria-hidden": "true",
    "data-card-turn-edge": true,
    className: `mh-card-turn-edge absolute inset-0 ${turnBanner.me ? 'shadow-[inset_0_0_0_3px_rgba(252,211,77,.9),inset_0_0_40px_rgba(251,191,36,.55)]' : 'bg-slate-950/30 shadow-[inset_0_0_0_3px_rgba(96,165,250,.8),inset_0_0_40px_rgba(59,130,246,.45)]'}`
  }), React.createElement("button", {
    type: "button",
    "data-card-fit": true,
    onClick: () => setTurnBanner(null),
    className: `mh-card-turn-sweep pointer-events-auto relative flex w-full flex-col items-center py-2 text-white ${turnBanner.me ? 'bg-[linear-gradient(90deg,rgba(251,191,36,0),rgba(251,191,36,.96)_12%,rgba(234,88,12,.96)_88%,rgba(234,88,12,0))] shadow-[0_0_30px_rgba(251,191,36,.6)]' : 'bg-[linear-gradient(90deg,rgba(30,64,175,0),rgba(30,64,175,.96)_12%,rgba(190,18,60,.96)_88%,rgba(190,18,60,0))] shadow-[0_0_30px_rgba(96,165,250,.5)]'}`
  }, React.createElement("span", {
    "aria-hidden": "true",
    className: "text-[11px] font-black tracking-[.4em] text-white/85"
  }, watch ? 'TURN' : turnBanner.me ? 'YOUR TURN' : 'ENEMY TURN'), React.createElement("span", {
    "data-card-turn-name": true,
    className: "max-w-full px-4 font-black leading-tight tracking-wider [text-shadow:0_3px_0_rgba(0,0,0,.35)]",
    style: {
      fontSize: 'clamp(24px, 8vw, 36px)',
      ...JA_LABEL_STYLE
    }
  }, turnBanner.me && !watch ? 'あなたのターン' : `${turnBanner.name}のターン`))), turnSummary && sumOpen && !bigCard && React.createElement("button", {
    type: "button",
    key: turnSummary.key,
    "data-card-turn-summary": true,
    onClick: () => setTurnSummary(null),
    className: `mh-card-big absolute z-[54] overflow-y-auto rounded-2xl border-2 border-rose-300/80 bg-slate-950/95 text-left shadow-2xl ${wide ? 'left-2 top-[34%] max-h-[42%] p-2' : 'inset-x-3 top-[18%] mx-auto max-h-[56%] max-w-md p-3'}`,
    style: wide ? {
      right: 'calc(min(42%, 420px) + 8px)'
    } : undefined
  }, React.createElement("div", {
    className: "flex items-start gap-2"
  }, React.createElement("span", {
    "data-card-fit": true,
    className: "min-w-0 flex-1 text-[16px] font-black text-rose-200",
    style: JA_WRAP_STYLE
  }, jaWrap(`${who.name}のターンにしたこと`)), React.createElement("span", {
    "aria-hidden": "true",
    className: "shrink-0 text-[16px] font-black leading-none text-slate-400"
  }, "✕")), React.createElement("ol", {
    className: "mt-1 space-y-0.5"
  }, turnSummary.lines.map((t, i) => React.createElement("li", {
    key: i,
    "data-card-fit": true,
    className: "text-[13px] font-bold leading-snug text-white",
    style: JA_WRAP_STYLE
  }, i + 1, ". ", jaWrap(t)))), React.createElement("div", {
    className: "mt-2 flex items-center justify-end gap-2"
  }, React.createElement("span", {
    role: "button",
    "data-card-log-open": true,
    onClick: e => {
      e.stopPropagation();
      setTurnSummary(null);
      setLogSheet(true);
    },
    className: "whitespace-nowrap rounded-lg bg-violet-700 px-2.5 py-1 text-[12px] font-black text-white"
  }, "記録を見る"))), logSheet && React.createElement(CardTurnLogSheet, {
    st: st,
    meName: "あなた",
    foeName: who.name,
    tac: tacLog,
    onClose: () => setLogSheet(false)
  }), tacGlow && React.createElement("div", {
    key: tacGlow.key,
    "data-card-tactic-glow": true,
    className: "pointer-events-none fixed left-1/2 top-[22%] z-[36] w-max max-w-[92vw] -translate-x-1/2 rounded-xl bg-amber-300 px-3 py-1.5 text-center text-[12px] font-black text-slate-950 shadow-[0_0_0_3px_#fff,0_0_18px_6px_rgba(251,191,36,.8)] animate-pulse",
    style: JA_WRAP_STYLE
  }, React.createElement("small", {
    className: "block text-[10px] text-amber-900"
  }, `📜 ${who.name}の戦術カード(${tacGlow.by})`), jaWrap(tacGlow.line)), discard && React.createElement(CardDiscardModal, {
    db: db,
    st: st,
    initial: discard.tab,
    onDetail: no => setDetail(no),
    onClose: () => setDiscard(null)
  }), bindAsk && React.createElement("div", {
    "data-card-bind-pick": true,
    className: "fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-3",
    style: cardSafePad('.75rem'),
    onClick: bindCancel
  }, React.createElement("div", {
    className: "w-full max-w-sm rounded-2xl border border-white/15 bg-slate-900 p-3 text-slate-100",
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    className: "text-[15px] font-black",
    style: JA_LABEL_STYLE
  }, jaWrap('影縛り: 使えなくする守りのカードを選ぶ')), React.createElement("div", {
    className: "mt-1 text-[11px] font-bold text-slate-400",
    style: JA_LABEL_STYLE
  }, jaWrap('同じ名前のカードは全部、この技に使えなくなります。赤いのは、狙った相手が使える守りです')), React.createElement("div", {
    className: "mt-2 grid max-h-[50vh] grid-cols-2 gap-1.5 overflow-y-auto"
  }, (() => {
    const tm = bindAsk.target ? st.players[bindAsk.target.p].mons[bindAsk.target.m] : null;
    const can = new Set(Object.values(db.cards).filter(c => c.ready && cardIsGuardKind(c.kind) && tm && cardUsableBy(c, tm)).map(c => c.name));
    const all = cardBindNames(db);
    return [...all.filter(x => can.has(x)), ...all.filter(x => !can.has(x))].map(name => ({
      name,
      can: can.has(name)
    }));
  })().map(({
    name,
    can
  }) => React.createElement("button", {
    key: name,
    type: "button",
    "data-card-bind-name": name,
    "data-card-bind-usable": can ? '1' : '0',
    className: `min-h-[40px] rounded-xl px-2 text-[13px] font-black text-white active:scale-95 ${can ? 'bg-rose-700 ring-1 ring-rose-300' : 'bg-slate-700'}`,
    onClick: () => {
      const o = {
        ...bindAsk,
        bind: name
      };
      setBindAsk(null);
      askUse(o);
    }
  }, name))), React.createElement("button", {
    type: "button",
    className: "mt-2 min-h-[44px] w-full rounded-xl bg-slate-800 text-[13px] font-black text-slate-200",
    onClick: bindCancel
  }, "キャンセル"))), tossAsk && (() => {
    const base = tossAsk.base;
    const main = cardOf(db, me.hand[base.hand[0]]);
    const n = tossAsk.picks.length;
    const want = JSON.stringify(tossAsk.picks.slice().sort((a, b) => a - b));
    const pick = cardAttackOptions(db, st).find(x => x.mon === base.mon && JSON.stringify(x.hand) === JSON.stringify(base.hand) && JSON.stringify(x.target) === JSON.stringify(base.target) && JSON.stringify(x.toss) === want);
    const toggle = i => setTossAsk(cur => cur ? {
      ...cur,
      picks: cur.picks.includes(i) ? cur.picks.filter(x => x !== i) : [...cur.picks, i]
    } : cur);
    return React.createElement("div", {
      "data-card-toss-pick": true,
      className: "fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-3",
      style: cardSafePad('.75rem'),
      onClick: () => setTossAsk(null)
    }, React.createElement("div", {
      className: "w-full max-w-sm rounded-2xl border border-white/15 bg-slate-900 p-3 text-slate-100",
      onClick: e => e.stopPropagation()
    }, React.createElement("div", {
      className: "text-[15px] font-black",
      style: JA_LABEL_STYLE
    }, jaWrap(`「${main ? main.name : ''}」で捨てる手札を選ぶ`)), React.createElement("p", {
      className: "mt-1 text-[12px] font-bold leading-snug text-amber-200",
      style: JA_WRAP_STYLE
    }, jaWrap('捨てた枚数だけ、ダメージが増えます(0枚でも使えます)')), React.createElement("div", {
      className: "mt-2 grid max-h-[50vh] gap-1.5 overflow-y-auto"
    }, handOrder.filter(i => !base.hand.includes(i)).map(i => {
      const c = cardOf(db, me.hand[i]);
      const on = tossAsk.picks.includes(i);
      return React.createElement("button", {
        key: i,
        type: "button",
        "data-card-toss": i,
        "aria-pressed": on,
        onClick: () => toggle(i),
        className: `min-h-[44px] rounded-xl px-2 text-left text-[14px] font-black active:scale-[.98] ${on ? 'bg-rose-600 text-white ring-2 ring-rose-300' : 'bg-slate-700 text-white'}`,
        style: JA_WRAP_STYLE
      }, on ? '✓ ' : '', c ? c.name : '?');
    })), React.createElement("button", {
      type: "button",
      "data-card-toss-go": true,
      disabled: !pick,
      className: "mt-2 min-h-[44px] w-full rounded-xl text-[14px] font-black mh-button-primary disabled:opacity-40",
      onClick: () => {
        setTossAsk(null);
        if (pick) askUse(pick, true);
      }
    }, n ? `${n}枚捨てて使う(ダメージ+${n})` : '捨てずに使う'), React.createElement("button", {
      type: "button",
      className: "mt-2 min-h-[44px] w-full rounded-xl bg-slate-800 text-[13px] font-black text-slate-200",
      onClick: () => setTossAsk(null)
    }, "キャンセル")));
  })(), splitAsk && React.createElement("div", {
    "data-card-split-pick": true,
    className: "fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-3",
    style: cardSafePad('.75rem'),
    onClick: () => setSplitAsk(null)
  }, React.createElement("div", {
    className: "w-full max-w-sm rounded-2xl border border-white/15 bg-slate-900 p-3 text-slate-100",
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    className: "text-[15px] font-black",
    style: JA_LABEL_STYLE
  }, jaWrap(splitAsk.some(o => o.fuse) ? '合体する2体を選ぶ(左がメイン・右がサブ)' : splitAsk.some(o => o.emerge) ? '羽化して取りかえる先を選ぶ' : 'ダメージの割り振りを選ぶ')), React.createElement("div", {
    className: "mt-2 grid max-h-[55vh] gap-1.5 overflow-y-auto"
  }, splitAsk.map(o => React.createElement("button", {
    key: JSON.stringify(o.split || o.fuse || o.emerge),
    type: "button",
    "data-card-split": o.split ? o.split.join('-') : o.emerge ? o.emerge : `${o.fuse.a}-${o.fuse.b}`,
    onClick: () => {
      setSplitAsk(null);
      askUse(o);
    },
    className: "min-h-[44px] rounded-xl bg-slate-700 px-2 text-left text-[14px] font-black text-white active:scale-[.98]"
  }, o.fuse ? `${me.mons[o.fuse.a].name}＋${me.mons[o.fuse.b].name} → ${(cardMonsterOf(db, o.fuse.no) || {}).name || ''}` : o.emerge ? (() => {
    const m = cardMonsterOf(db, o.emerge) || {};
    return `${m.name || ''}(ライフ${m.life || 0}・${m.type === 'air' ? '空中' : '地上'})`;
  })() : o.split.map((x, j) => x > 0 ? `${st.players[CARD_CPU].mons[j].name} ${x}` : null).filter(Boolean).join('・')))), React.createElement("button", {
    type: "button",
    className: "mt-2 min-h-[44px] w-full rounded-xl bg-slate-800 text-[13px] font-black text-slate-200",
    onClick: () => setSplitAsk(null)
  }, "キャンセル"))), mode === 'pray' && prayUse && !bigCard && (() => {
    const fc = cardOf(db, st.pendingPray.no);
    return React.createElement("div", {
      "data-card-pray": true,
      className: "fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-3",
      style: cardSafePad('.75rem')
    }, React.createElement("div", {
      className: "w-full max-w-sm rounded-2xl border border-white/15 bg-slate-900 p-3 text-slate-100"
    }, React.createElement("div", {
      className: "text-[15px] font-black",
      style: JA_LABEL_STYLE
    }, jaWrap(`相手が全体カード「${fc ? fc.name : ''}」を出しました`)), fc && React.createElement("button", {
      type: "button",
      onClick: () => setDetail(fc.no),
      className: "mt-1 block w-full rounded-xl bg-slate-800 px-2 py-1.5 text-left text-[12px] font-bold leading-snug text-slate-200",
      style: JA_WRAP_STYLE
    }, cardJaWrap(fc.text)), React.createElement("p", {
      className: "mt-2 text-[12px] font-bold leading-snug text-amber-200",
      style: JA_WRAP_STYLE
    }, jaWrap('「おいのり」を使うと、この全体カードは効かずに捨て札へ行きます')), React.createElement("div", {
      className: "mt-2 grid grid-cols-2 gap-2"
    }, React.createElement("button", {
      type: "button",
      "data-card-pray-use": true,
      onClick: () => step(prayUse),
      className: "mh-button mh-button-primary min-h-[48px] rounded-xl text-[14px] font-black"
    }, "おいのりを使う"), React.createElement("button", {
      type: "button",
      "data-card-pray-pass": true,
      onClick: () => step({
        type: 'pray'
      }),
      className: "mh-button min-h-[48px] rounded-xl border border-white/20 bg-slate-800 text-[14px] font-black"
    }, "使わない"))));
  })(), choice && React.createElement("div", {
    "data-card-choose": true,
    className: "fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-3",
    style: cardSafePad('.75rem')
  }, React.createElement("div", {
    className: "w-full max-w-sm rounded-2xl border border-white/15 bg-slate-900 p-3 text-slate-100"
  }, React.createElement("div", {
    className: "text-[15px] font-black",
    style: JA_LABEL_STYLE
  }, jaWrap(`${choice.from ? `${choice.from}: ` : ''}${choice.title}`)), React.createElement("div", {
    className: "mt-2 grid max-h-[55vh] gap-1.5 overflow-y-auto [@media(orientation:portrait)_and_(max-height:700px)]:grid-cols-2"
  }, choice.items.map(({
    i,
    no,
    c
  }) => React.createElement("button", {
    key: `${i}-${no}`,
    type: "button",
    "data-card-choose-item": i,
    onClick: () => step({
      type: 'choose',
      pick: i
    }),
    className: "flex min-h-[48px] items-center gap-2 rounded-xl bg-slate-700 px-2 py-1.5 text-left active:scale-[.98]"
  }, React.createElement("span", {
    className: "shrink-0 rounded-md bg-indigo-900 px-1.5 py-0.5 text-[11px] font-black"
  }, c ? CARD_KIND_LABEL[c.kind] : '？'), React.createElement("span", {
    className: "min-w-0 flex-1"
  }, React.createElement("span", {
    className: "block text-[14px] font-black text-white"
  }, c ? c.name : 'カード'), c && React.createElement("span", {
    className: "block text-[11px] font-bold text-slate-300"
  }, `ガッツ${c.guts}${c.damage !== null && c.damage !== undefined ? `・ダメージ${c.damage}` : ''}`))))))), guardAsk && React.createElement("div", {
    "data-card-guard-ask": true,
    className: "fixed inset-0 z-[80] flex items-center justify-center bg-black/45 px-4",
    style: cardSafePad('.5rem'),
    onClick: () => setGuardAsk(null)
  }, React.createElement("div", {
    className: "w-full max-w-[320px] rounded-2xl border-2 border-sky-300 bg-slate-900 p-3 text-center shadow-[0_8px_24px_#000]",
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    className: "text-[14px] font-black text-white",
    style: JA_WRAP_STYLE
  }, `「${guardAsk.name}」を使うと`), guardAsk.after !== null && guardAsk.before !== null ? React.createElement("div", {
    "data-card-guard-ask-dmg": true,
    className: "mt-1 text-[13px] font-bold text-slate-200"
  }, "受けるダメージ ", React.createElement("span", {
    className: "text-[18px] font-black text-rose-300 line-through decoration-2"
  }, guardAsk.before), " → ", React.createElement("span", {
    className: "text-[24px] font-black text-amber-200"
  }, guardAsk.after)) : guardAsk.who ? React.createElement("div", {
    "data-card-guard-ask-dmg": true,
    className: "mt-1 text-[15px] font-black text-amber-200",
    style: JA_WRAP_STYLE
  }, guardAsk.who) : null, React.createElement("div", {
    className: "mt-0.5 text-[12px] font-bold text-amber-100"
  }, `(ガッツ 残り${guardAsk.guts})`), React.createElement("div", {
    className: "mt-3 flex gap-2"
  }, React.createElement("button", {
    type: "button",
    "data-card-guard-ask-yes": true,
    className: "mh-button mh-button-primary min-h-[44px] flex-1 rounded-xl text-[14px] font-black",
    onClick: guardYes
  }, "これで守る"), React.createElement("button", {
    type: "button",
    "data-card-guard-ask-no": true,
    className: "mh-button min-h-[44px] flex-1 rounded-xl border border-white/20 bg-slate-800 text-[14px] font-black",
    onClick: () => setGuardAsk(null)
  }, "キャンセル")))), confirm && React.createElement(ConfirmSheet, {
    title: confirm.label,
    message: confirm.kind === 'use' ? 'オプションで確かめないようにもできます' : '',
    confirmLabel: confirm.kind === 'use' ? '使う' : '終わる',
    onCancel: () => setConfirm(null),
    onConfirm: confirmYes
  }), pvpVoid && React.createElement(CardPvpVoidDialog, {
    onExit: () => {
      finished.current = true;
      onFinish({
        outcome: 'void',
        st: stRef.current
      });
    }
  }), quit && !tutorial && React.createElement(ConfirmSheet, {
    title: "投了しますか？",
    message: pvp ? '投了すると負けになります' : raid ? 'ここまでに与えたダメージは、レイドに入ります' : '投了すると負けになります(ビートPとクイック周回は、倒した相手のモンスターの数に応じて少しだけ)',
    confirmLabel: "投了する",
    danger: true,
    onCancel: () => setQuit(false),
    onConfirm: () => {
      setQuit(false);
      finished.current = true;
      if (pvp) CARD_PVP.surrender();
      onFinish({
        outcome: 'surrender',
        st
      });
    }
  }), skipAsk && React.createElement(ConfirmSheet, {
    title: "結果へ進みますか？",
    message: "ここから最後まで、2人とも戦術カードで一瞬で戦って、結果を出します(この対戦はあとから見返せます)",
    confirmLabel: "結果へ",
    onCancel: () => setSkipAsk(false),
    onConfirm: () => {
      setSkipAsk(false);
      skipToEnd();
    }
  }), quit && tutorial && React.createElement(ConfirmSheet, {
    title: "チュートリアルを飛ばしますか？",
    message: 'ルールの画面からいつでもできます',
    confirmLabel: "飛ばす",
    onCancel: () => setQuit(false),
    onConfirm: () => {
      setQuit(false);
      finished.current = true;
      onFinish({
        outcome: 'tutorialSkip',
        st
      });
    }
  }));
};
const CARD_ART_BOX_CACHE = {};
const cardArtBox = src => new Promise(resolve => {
  if (CARD_ART_BOX_CACHE[src]) {
    resolve(CARD_ART_BOX_CACHE[src]);
    return;
  }
  const img = new Image();
  img.onload = () => {
    try {
      const nw = img.naturalWidth,
        nh = img.naturalHeight;
      const k = Math.min(1, 256 / Math.max(nw, nh));
      const w = Math.max(1, Math.round(nw * k)),
        h = Math.max(1, Math.round(nh * k));
      const cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      const cx = cv.getContext('2d');
      cx.drawImage(img, 0, 0, w, h);
      const d = cx.getImageData(0, 0, w, h).data;
      const col = new Array(w).fill(0),
        row = new Array(h).fill(0);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 24) {
        col[x] += 1;
        row[y] += 1;
      }
      const MIN = 3;
      let x0 = col.findIndex(n => n >= MIN),
        y0 = row.findIndex(n => n >= MIN);
      let x1 = w - 1 - [...col].reverse().findIndex(n => n >= MIN),
        y1 = h - 1 - [...row].reverse().findIndex(n => n >= MIN);
      if (x0 < 0 || y0 < 0) {
        x1 = -1;
      }
      const box = x1 < 0 ? {
        nw,
        nh,
        x: 0,
        y: 0,
        w: nw,
        h: nh
      } : {
        nw,
        nh,
        x: x0 / k,
        y: y0 / k,
        w: (x1 - x0 + 1) / k,
        h: (y1 - y0 + 1) / k
      };
      CARD_ART_BOX_CACHE[src] = box;
      resolve(box);
    } catch (_) {
      resolve(null);
    }
  };
  img.onerror = () => resolve(null);
  img.src = src;
});
const CARD_ART_KNOWN_BOX = Object.freeze({
  atsu_angry: [768, 1024, 0, 2, 768, 1022],
  atsu_crying: [768, 1024, 0, 4, 768, 1020],
  atsu_excited: [768, 1024, 0, 4, 768, 1020],
  atsu_happy: [768, 1024, 0, 0, 768, 1024],
  atsu_normal: [768, 1024, 0, 5, 768, 1019],
  atsu_sleep: [576, 768, 21, 0, 527, 599],
  atsu_surprise: [768, 1024, 0, 0, 768, 1024],
  atsu_troubled: [768, 1024, 0, 3, 768, 1021],
  atsu_wink: [768, 1024, 0, 14, 768, 1010],
  dra_angry: [384, 384, 44, 39, 299, 278],
  dra_crying: [384, 384, 47, 45, 291, 269],
  dra_excited: [384, 384, 46, 46, 292, 269],
  dra_happy: [384, 384, 28, 40, 312, 276],
  dra_normal: [384, 384, 45, 42, 293, 273],
  dra_surprise: [384, 384, 25, 39, 313, 278],
  dra_troubled: [384, 384, 45, 43, 294, 272],
  dra_wink: [384, 384, 49, 43, 286, 270],
  erubin_angry: [384, 512, 1, 9, 382, 503],
  erubin_crying: [384, 512, 1, 14, 382, 498],
  erubin_excited: [384, 512, 1, 13, 382, 499],
  erubin_happy: [384, 512, 1, 18, 382, 494],
  erubin_normal: [384, 512, 0, 13, 384, 499],
  erubin_surprise: [384, 512, 1, 16, 382, 496],
  erubin_troubled: [384, 512, 1, 20, 382, 492],
  erubin_wink: [384, 512, 1, 14, 382, 498],
  kiki_angry: [1200, 800, 375, 8, 448, 792],
  kiki_crying: [1200, 800, 375, 11, 447, 789],
  kiki_excited: [1200, 800, 387, 9, 434, 791],
  kiki_happy: [1200, 800, 379, 11, 448, 789],
  kiki_normal: [1200, 800, 372, 13, 471, 787],
  kiki_sleep: [768, 512, 228, 6, 291, 486],
  kiki_surprise: [1200, 800, 373, 8, 456, 792],
  kiki_troubled: [1200, 800, 375, 7, 451, 793],
  kiki_wink: [1200, 800, 382, 5, 446, 795],
  kyuko_angry: [644, 859, 0, 71, 644, 788],
  kyuko_crying: [687, 916, 6, 85, 679, 831],
  kyuko_excited: [690, 921, 0, 0, 690, 921],
  kyuko_happy: [645, 860, 0, 80, 607, 780],
  kyuko_normal: [768, 1025, 0, 95, 726, 930],
  kyuko_sleep: [384, 512, 0, 7, 384, 505],
  kyuko_surprise: [765, 1020, 31, 94, 693, 926],
  kyuko_troubled: [768, 1024, 47, 94, 680, 930],
  kyuko_wink: [694, 926, 0, 86, 687, 840],
  momosuke_angry: [512, 512, 12, 3, 497, 509],
  momosuke_crying: [512, 512, 25, 2, 468, 510],
  momosuke_excited: [512, 512, 10, 6, 502, 506],
  momosuke_happy: [512, 512, 28, 14, 475, 498],
  momosuke_normal: [512, 512, 25, 9, 478, 503],
  momosuke_sleep: [512, 512, 21, 4, 473, 500],
  momosuke_surprise: [512, 512, 18, 7, 486, 505],
  momosuke_troubled: [512, 512, 32, 9, 459, 503],
  momosuke_wink: [512, 512, 0, 7, 512, 505],
  myua_angry: [1200, 800, 312, 37, 596, 763],
  myua_crying: [1200, 800, 313, 37, 595, 763],
  myua_excited: [1200, 800, 312, 39, 596, 761],
  myua_happy: [1200, 800, 287, 33, 607, 767],
  myua_normal: [1200, 800, 312, 36, 596, 764],
  myua_sleep: [768, 512, 162, 15, 389, 420],
  myua_surprise: [1200, 800, 313, 37, 594, 763],
  myua_troubled: [1200, 800, 312, 37, 596, 763],
  myua_wink: [1200, 800, 296, 37, 614, 763],
  sorashido_angry: [384, 512, 51, 37, 309, 475],
  sorashido_crying: [384, 512, 8, 37, 367, 475],
  sorashido_excited: [384, 512, 7, 39, 377, 473],
  sorashido_happy: [384, 512, 29, 38, 314, 474],
  sorashido_normal: [384, 512, 19, 36, 365, 476],
  sorashido_sleep: [384, 512, 6, 27, 374, 485],
  sorashido_surprise: [384, 512, 2, 38, 382, 474],
  sorashido_troubled: [384, 512, 0, 37, 384, 475],
  sorashido_wink: [384, 512, 28, 37, 356, 475],
  'stand-normal/atsu_angry': [286, 280, 38, 4, 200, 276],
  'stand-normal/atsu_crying': [286, 280, 33, 9, 184, 271],
  'stand-normal/atsu_excited': [286, 280, 29, 7, 242, 273],
  'stand-normal/atsu_happy': [286, 280, 25, 6, 208, 274],
  'stand-normal/atsu_normal': [286, 280, 4, 6, 219, 274],
  'stand-normal/atsu_surprise': [286, 280, 17, 4, 214, 276],
  'stand-normal/atsu_troubled': [286, 280, 20, 5, 228, 275],
  'stand-normal/atsu_wink': [286, 280, 20, 6, 263, 274],
  'stand-normal/erubin_angry': [943, 852, 171, 123, 573, 729],
  'stand-normal/erubin_crying': [943, 852, 92, 134, 767, 718],
  'stand-normal/erubin_excited': [943, 852, 10, 10, 823, 842],
  'stand-normal/erubin_happy': [943, 852, 123, 123, 783, 729],
  'stand-normal/erubin_normal': [943, 852, 114, 124, 692, 728],
  'stand-normal/erubin_surprise': [943, 852, 15, 124, 918, 728],
  'stand-normal/erubin_troubled': [943, 852, 41, 135, 781, 717],
  'stand-normal/erubin_wink': [943, 852, 65, 121, 743, 731],
  'stand-normal/kiki_angry': [877, 1000, 102, 11, 615, 989],
  'stand-normal/kiki_crying': [877, 1000, 199, 7, 418, 993],
  'stand-normal/kiki_excited': [877, 1000, 8, 49, 862, 951],
  'stand-normal/kiki_happy': [877, 1000, 177, 14, 425, 986],
  'stand-normal/kiki_normal': [877, 1000, 165, 17, 457, 983],
  'stand-normal/kiki_surprise': [877, 1000, 199, 22, 418, 978],
  'stand-normal/kiki_troubled': [877, 1000, 172, 29, 494, 971],
  'stand-normal/kiki_wink': [877, 1000, 100, 9, 625, 991],
  'stand-normal/kyuko_angry': [747, 1000, 32, 76, 707, 924],
  'stand-normal/kyuko_crying': [747, 1000, 85, 86, 565, 914],
  'stand-normal/kyuko_excited': [747, 1000, 8, 7, 571, 993],
  'stand-normal/kyuko_happy': [747, 1000, 95, 89, 534, 911],
  'stand-normal/kyuko_normal': [747, 1000, 43, 89, 563, 911],
  'stand-normal/kyuko_surprise': [747, 1000, 80, 88, 519, 912],
  'stand-normal/kyuko_troubled': [747, 1000, 102, 92, 508, 908],
  'stand-normal/kyuko_wink': [747, 1000, 62, 89, 594, 911],
  'stand-normal/momosuke_angry': [463, 504, 61, 13, 335, 491],
  'stand-normal/momosuke_crying': [463, 504, 38, 4, 408, 500],
  'stand-normal/momosuke_excited': [463, 504, 19, 13, 429, 491],
  'stand-normal/momosuke_happy': [463, 504, 9, 10, 444, 494],
  'stand-normal/momosuke_normal': [463, 504, 9, 11, 396, 493],
  'stand-normal/momosuke_surprise': [463, 504, 4, 12, 417, 492],
  'stand-normal/momosuke_troubled': [463, 504, 62, 15, 334, 489],
  'stand-normal/momosuke_wink': [463, 504, 36, 12, 422, 492],
  'stand-normal/myua_angry': [842, 1000, 21, 46, 780, 954],
  'stand-normal/myua_crying': [842, 1000, 19, 50, 783, 950],
  'stand-normal/myua_excited': [842, 1000, 19, 50, 783, 950],
  'stand-normal/myua_happy': [842, 1000, 5, 5, 832, 995],
  'stand-normal/myua_normal': [842, 1000, 19, 50, 782, 950],
  'stand-normal/myua_surprise': [842, 1000, 14, 44, 791, 956],
  'stand-normal/myua_troubled': [842, 1000, 13, 44, 791, 956],
  'stand-normal/myua_wink': [842, 1000, 17, 54, 787, 946],
  'stand-normal/sorashido_angry': [945, 998, 13, 13, 920, 985],
  'stand-normal/sorashido_crying': [945, 998, 16, 16, 911, 982],
  'stand-normal/sorashido_excited': [945, 998, 12, 13, 914, 985],
  'stand-normal/sorashido_happy': [945, 998, 13, 13, 914, 985],
  'stand-normal/sorashido_normal': [945, 998, 13, 14, 917, 984],
  'stand-normal/sorashido_surprise': [945, 998, 13, 17, 913, 981],
  'stand-normal/sorashido_troubled': [945, 998, 15, 12, 911, 986],
  'stand-normal/sorashido_wink': [945, 998, 16, 12, 917, 986]
});
const cardArtBoxOf = v => Array.isArray(v) && v.length === 6 ? {
  nw: v[0],
  nh: v[1],
  x: v[2],
  y: v[3],
  w: v[4],
  h: v[5]
} : null;
const cardArtKnownBox = (who, expression, src) => {
  if (!who || !who.imagePrefix || !who.imageDir || typeof assistantExpressionName !== 'function') return null;
  const ex = assistantExpressionName(who, expression);
  const file = `${who.imageDir}/${who.imagePrefix}_${ex}.PNG`;
  return src === file || typeof assistantArtFile === 'function' && src === assistantArtFile(file) ? cardArtBoxOf(CARD_ART_KNOWN_BOX[`${who.imagePrefix}_${ex}`]) : null;
};
const cardArtKnownBoxBySrc = src => {
  if (typeof src !== 'string' || typeof ASSISTANTS === 'undefined' || !Array.isArray(ASSISTANTS)) return null;
  for (const who of ASSISTANTS) {
    const head = who && who.imageDir && who.imagePrefix ? `${who.imageDir}/${who.imagePrefix}_` : '';
    if (head && src.startsWith(head) && /\.(?:PNG|webp)$/.test(src)) return cardArtKnownBox(who, src.slice(head.length).replace(/\.(?:PNG|webp)$/, ''), src);
  }
  const sm = /(?:^|\/)(stand-normal\/[a-z]+_[a-z]+)\.(?:png|webp)(?:\?.*)?$/.exec(src);
  return sm ? cardArtBoxOf(CARD_ART_KNOWN_BOX[sm[1]]) : null;
};
const cardArtKnownBoxFor = (src, known) => new Promise(resolve => {
  if (!known) {
    resolve(null);
    return;
  }
  const img = new Image();
  img.onload = () => resolve(img.naturalWidth === known.nw && img.naturalHeight === known.nh ? known : null);
  img.onerror = () => resolve(null);
  img.src = src;
});
const cardArtFaceBySrc = src => {
  if (typeof src !== 'string' || typeof ASSISTANTS === 'undefined' || !Array.isArray(ASSISTANTS) || typeof assistantLifeStandFace !== 'function') return null;
  const m = /\/([a-z]+)_[a-z]+\.(?:png|webp)$/i.exec(src.split('?')[0]);
  const who = m ? ASSISTANTS.find(x => x && x.imagePrefix === m[1]) : null;
  if (!who || /\/(face|temp)\//.test(src)) return null;
  try {
    return assistantLifeStandFace(who.id, src);
  } catch (_) {
    return null;
  }
};
const CardAssistantArt = ({
  src,
  alt,
  className = '',
  style = null,
  knownBox = null
}) => {
  const ref = useRef(null);
  const [box, setBox] = useState(null);
  const [size, setSize] = useState({
    w: 0,
    h: 0
  });
  useEffect(() => {
    let alive = true;
    setBox(null);
    void cardArtKnownBoxFor(src, knownBox || cardArtKnownBoxBySrc(src)).then(known => known ? {
      ...known,
      known: true
    } : cardArtBox(src)).then(b => {
      if (alive) setBox(b || null);
    });
    return () => {
      alive = false;
    };
  }, [src]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const measure = () => setSize(cur => cur.w === el.clientWidth && cur.h === el.clientHeight ? cur : {
      w: el.clientWidth,
      h: el.clientHeight
    });
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const fit = (() => {
    const W = size.w,
      H = size.h;
    if (!box || !W || !H) return null;
    const sc = Math.min(H / box.h, W * 1.2 / box.w);
    const face = cardArtFaceBySrc(src);
    if (face && !face.head && typeof assistantLifeStandRule === 'function') {
      const lb = {
        t: box.y / box.nh,
        b: (box.y + box.h) / box.nh,
        l: box.x / box.nw,
        r: (box.x + box.w) / box.nw,
        ar: box.nw / box.nh
      };
      const U = Math.min(H * 0.44, W * 0.95);
      const r = assistantLifeStandRule({
        face,
        box: lb,
        F: U / ASSISTANT_LIFE_STAND_FACE_LEN,
        topY: H * Math.max(0.12, Math.min(0.3, (face.above || 0) * 0.32)),
        cx: W / 2
      });
      if (r && r.width > box.nw * sc * 1.02) {
        const dy = Math.max(0, H - r.visBottom);
        const visW = (lb.r - lb.l) * r.width;
        const byFace = {
          width: r.width,
          left: r.left,
          top: r.top + dy,
          artH: Math.round(Math.min(H, r.visBottom + dy) - Math.max(0, r.visTop + dy)),
          artW: Math.round(Math.min(W, visW)),
          byFace: true
        };
        if (byFace.artH >= H * 0.92 || byFace.artW >= W * 0.92) return byFace;
      }
    }
    return {
      width: box.nw * sc,
      left: W / 2 - (box.x + box.w / 2) * sc,
      top: H - (box.y + box.h) * sc,
      artH: Math.round(box.h * sc),
      artW: Math.round(box.w * sc)
    };
  })();
  return React.createElement("div", {
    ref: ref,
    "data-card-assistant-art": true,
    "data-card-art-known": box && box.known ? '1' : undefined,
    "data-card-art-h": fit ? fit.artH : undefined,
    "data-card-art-w": fit ? fit.artW : undefined,
    "data-card-art-by-face": fit && fit.byFace ? '1' : undefined,
    className: `relative shrink-0 overflow-hidden ${className}`,
    style: style || undefined
  }, fit ? React.createElement("img", {
    src: src,
    alt: alt,
    draggable: false,
    className: "absolute max-w-none",
    style: {
      width: `${fit.width}px`,
      left: `${fit.left}px`,
      top: `${fit.top}px`
    }
  }) : React.createElement("img", {
    src: src,
    alt: alt,
    draggable: false,
    className: "h-full w-full object-contain object-bottom"
  }));
};
const CardPlaylistRows = ({
  list,
  onChange,
  bgmPreview,
  tag
}) => {
  const tracks = typeof BGM_TRACKS !== 'undefined' ? BGM_TRACKS : [];
  const listed = t => typeof bgmTrackListed !== 'function' || bgmTrackListed(t);
  const choices = keep => tracks.filter(t => t.id === keep || listed(t) && !list.includes(t.id));
  const selectClass = 'min-h-[44px] min-w-0 flex-1 rounded-xl border border-white/15 bg-slate-950 px-2 py-2 text-xs text-white';
  if (list.length === 1 && list[0] === CARD_BGM_RANDOM) {
    return React.createElement("div", {
      "data-card-playlist-rows": tag,
      "data-card-playlist-count": 1,
      "data-card-playlist-random": true
    }, React.createElement("div", {
      className: "mt-1 flex items-center gap-1.5"
    }, React.createElement("span", {
      className: "min-w-0 flex-1 rounded-xl border border-amber-300/50 bg-amber-500/15 px-2 py-2 text-[12px] font-black text-amber-100",
      style: JA_LABEL_STYLE
    }, jaWrap('🔀 ランダム(選べる曲全部から、毎回ちがう順で)')), bgmPreview && React.createElement("button", {
      type: "button",
      "data-card-playlist-preview": CARD_BGM_RANDOM,
      onClick: () => {
        if (bgmPreview.playing) bgmPreview.stop();else {
          const one = cardBgmRandomOne();
          if (one) bgmPreview.toggle(one);
        }
      },
      className: "min-h-[44px] min-w-[52px] shrink-0 rounded-xl bg-indigo-700 px-2 text-xs font-black"
    }, bgmPreview.playing ? '停止' : '試聴')), React.createElement("button", {
      type: "button",
      "data-card-playlist-random-off": true,
      onClick: () => onChange([tracks[0] ? tracks[0].id : ''].filter(Boolean)),
      className: "mt-1.5 min-h-[44px] w-full rounded-xl bg-slate-700 px-2 text-[11px] font-black text-white"
    }, jaWrap('ランダムをやめて、曲を選ぶ')));
  }
  return React.createElement("div", {
    "data-card-playlist-rows": tag,
    "data-card-playlist-count": list.length
  }, React.createElement("ol", {
    className: "mt-1 space-y-1.5"
  }, list.map((id, i) => React.createElement("li", {
    key: `${i}-${id}`,
    "data-card-playlist-row": id,
    className: "flex items-center gap-1.5"
  }, React.createElement("span", {
    className: "w-4 shrink-0 text-center text-[11px] font-black text-slate-400"
  }, i + 1), React.createElement("select", {
    "data-card-playlist-change": i,
    "aria-label": `${i + 1}曲目を変える`,
    value: id,
    className: selectClass,
    onChange: e => {
      const next = [...list];
      next[i] = e.target.value;
      onChange(next);
    }
  }, choices(id).map(t => React.createElement("option", {
    key: t.id,
    value: t.id
  }, t.name))), bgmPreview && React.createElement("button", {
    type: "button",
    "data-card-playlist-preview": id,
    onClick: () => bgmPreview.toggle(id),
    className: "min-h-[44px] min-w-[52px] shrink-0 rounded-xl bg-indigo-700 px-2 text-xs font-black"
  }, bgmPreview.playing === id ? '停止' : '試聴'), React.createElement("button", {
    type: "button",
    "data-card-playlist-remove": i,
    "aria-label": `${i + 1}曲目を外す`,
    disabled: list.length <= 1,
    onClick: () => onChange(list.filter((_, k) => k !== i)),
    className: `min-h-[44px] min-w-[44px] shrink-0 rounded-xl px-1 text-xs font-black ${list.length <= 1 ? 'bg-slate-800 text-slate-600' : 'bg-rose-800/80 text-white'}`
  }, "外す")))), list.length < CARD_PLAYLIST_MAX ? React.createElement("select", {
    "data-card-playlist-add": true,
    "aria-label": "曲を足す",
    value: "",
    className: `mt-1.5 w-full ${selectClass}`,
    onChange: e => {
      if (e.target.value) onChange([...list, e.target.value]);
    }
  }, React.createElement("option", {
    value: ""
  }, `＋ 曲を足す(あと${CARD_PLAYLIST_MAX - list.length}曲)`), choices(null).map(t => React.createElement("option", {
    key: t.id,
    value: t.id
  }, t.name))) : React.createElement("p", {
    "data-card-playlist-full": true,
    className: "mt-1.5 text-[10px] font-bold text-slate-400",
    style: JA_LABEL_STYLE
  }, jaWrap(`入れられるのは${CARD_PLAYLIST_MAX}曲までです`)), React.createElement("button", {
    type: "button",
    "data-card-playlist-random-on": true,
    onClick: () => onChange([CARD_BGM_RANDOM]),
    className: "mt-1.5 min-h-[44px] w-full rounded-xl border border-amber-300/50 bg-slate-900 px-2 text-[11px] font-black text-amber-100"
  }, jaWrap('🔀 ランダムにする(選べる曲全部から)')));
};
const CardQuickRunDetail = ({
  quickRun,
  autoReady,
  autoDifficulty,
  todayLoops = 0,
  onClose,
  note = null
}) => {
  const live = !!quickRun && !quickRun.stopped;
  const row = (label, value, tone = 'text-white') => React.createElement("div", {
    className: "flex items-baseline justify-between gap-3 border-b border-white/10 py-1.5 last:border-b-0"
  }, React.createElement("span", {
    className: "shrink-0 text-[11px] font-black text-slate-400"
  }, label), React.createElement("span", {
    className: `min-w-0 text-right text-[13px] font-black ${tone}`,
    style: JA_LABEL_STYLE
  }, typeof value === 'string' ? jaWrap(value) : value));
  const wave = quickRun && quickRun.info && quickRun.info.wave;
  return React.createElement("div", {
    "data-card-quick-detail": true,
    className: "fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/80 p-4 landscape:py-2",
    style: cardSafePad('.5rem'),
    role: "dialog",
    "aria-modal": "true",
    "aria-label": "クイック周回",
    onClick: onClose
  }, React.createElement("div", {
    className: "w-full max-w-sm overflow-y-auto rounded-3xl border-2 border-fuchsia-400/60 bg-slate-900 p-4 text-white shadow-2xl landscape:p-3",
    style: {
      maxHeight: 'calc(100% - 8px)'
    },
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    className: "flex items-center gap-2"
  }, React.createElement("span", {
    "aria-hidden": "true",
    className: "text-xl"
  }, "⚔"), React.createElement("b", {
    className: "flex-1 text-[16px] font-black"
  }, "クイック周回"), React.createElement("span", {
    className: `shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-black ${!quickRun ? 'border-white/20 text-slate-300' : live ? 'border-fuchsia-300/50 text-fuchsia-100' : 'border-rose-400/70 text-rose-200'}`
  }, !quickRun ? '回していません' : live ? `${quickRun.loops}周目` : '止まっています')), React.createElement("div", {
    className: "mt-2 rounded-2xl bg-black/30 px-3 py-1"
  }, row('いまのようす', !quickRun ? 'いまは回していません' : live ? `回しています(WAVE ${wave || 1}/10)` : '止まっています', live ? 'text-fuchsia-100' : !quickRun ? 'text-slate-300' : 'text-rose-200'), quickRun && !live && quickRun.info && quickRun.info.reason && row('止まった理由', quickRun.info.reason, 'text-rose-200'), row('難易度', quickRun && quickRun.difficulty || autoDifficulty || 'AUTO設定でまだ決まっていません', quickRun && quickRun.difficulty || autoDifficulty ? 'text-white' : 'text-amber-200'), quickRun && row('何周目', `${quickRun.loops}周目`), quickRun && row('この周回でふえたダイヤ', `+${(quickRun.gold || 0).toLocaleString()}`, 'text-emerald-200'), quickRun && row('この周回でふえた経験値', `+${(quickRun.xp || 0).toLocaleString()}`, 'text-emerald-200'), todayLoops !== null && row('今日バトルカードで足した周回', `${(todayLoops || 0).toLocaleString()}周ぶん`, 'text-sky-100')), React.createElement("p", {
    className: "mt-2 text-[11px] font-bold leading-snug text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap(note || (autoReady || quickRun ? 'フリー対戦・マルチで戦うと、その分がクイック周回として足されます。裏で回しているときは、いまの周回が進みます。' : 'AUTO設定で、勇者モン・配置距離・難易度の3つを決めると、戦った分がクイック周回として足されます。'))), React.createElement("button", {
    type: "button",
    "data-card-quick-detail-close": true,
    onClick: onClose,
    className: "mh-button mt-3 min-h-[44px] w-full rounded-2xl border border-white/15 bg-slate-800 text-[14px] font-black text-white active:scale-[.98]"
  }, "閉じる")));
};
const CARD_CPU_OPEN_KEY = 'mh_card_cpu_open_v1';
const CARD_LAST_LEVEL_KEY = 'mh_card_last_level_v1';
const CARD_START_LEVEL_KEY = 'mh_card_start_level_v1';
const cardNormalizeStartLevel = v => typeof v === 'string' && (v === 'last' || CARD_LEVEL_ORDER.includes(v)) ? v : 'last';
const cardStartLevelOf = (pref, last, isOpen) => {
  const want = pref === 'last' ? typeof last === 'string' && CARD_LEVEL_ORDER.includes(last) ? last : 'easy' : pref;
  if (isOpen(want)) return want;
  const i = CARD_LEVEL_ORDER.indexOf(want);
  const open = CARD_LEVEL_ORDER.filter(isOpen).sort((a, b) => Math.abs(CARD_LEVEL_ORDER.indexOf(a) - i) - Math.abs(CARD_LEVEL_ORDER.indexOf(b) - i) || CARD_LEVEL_ORDER.indexOf(a) - CARD_LEVEL_ORDER.indexOf(b));
  return open[0] || 'easy';
};
const CARD_START_LEVEL_OPTIONS = Object.freeze([{
  id: 'last',
  label: '前に選んだもの'
}, ...CARD_LEVEL_ORDER.map(lv => ({
  id: lv,
  label: null
}))]);
const CARD_CPU_OPEN_BEAT_MS = 5000;
const CARD_CPU_OPEN_STALE_MS = 15000;
const cardNormalizeCpuOpen = v => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  if (typeof v.id !== 'string' || !v.id || typeof v.who !== 'string' || !CARD_LEVEL_ORDER.includes(v.level)) return null;
  const n = x => Number.isFinite(x) && x >= 0 ? Math.floor(x) : 0;
  const f = v.facts && typeof v.facts === 'object' ? v.facts : {};
  return {
    id: v.id,
    who: v.who,
    level: v.level,
    rankable: v.rankable === true,
    at: n(v.at),
    beat: n(v.beat),
    facts: {
      ownTurns: n(f.ownTurns),
      kos: n(f.kos)
    }
  };
};
const cardBattleLevelLabel = (level, share) => (share && typeof cardShareSmartLevel === 'function' ? CARD_SHARE_SMART_LABEL[cardShareSmartLevel(share.tactics)] : CARD_LEVEL_LABEL[level]) || '';
const CardAutoRewardBar = ({
  info,
  tickets,
  onAdd,
  note = ''
}) => {
  if (!info || !Number.isInteger(info.left)) return null;
  const total = CARD_AUTO_REWARD_DAY_MAX + (Number.isInteger(info.extra) ? info.extra : 0);
  const empty = info.left <= 0;
  const why = cardAutoTicketBlock({
    left: info.left,
    tickets,
    extraLeft: info.extraLeft
  });
  return React.createElement("div", {
    "data-card-auto-reward-bar": empty ? 'empty' : 'left',
    className: "mt-2"
  }, React.createElement("div", {
    className: "flex items-stretch gap-1.5"
  }, React.createElement("div", {
    "data-card-auto-reward-left": info.left,
    className: "flex min-w-0 flex-1 flex-col justify-center rounded-xl border border-white/15 bg-black/30 px-2 py-1"
  }, React.createElement("small", {
    className: "block text-[11px] font-bold leading-tight text-slate-400"
  }, "オートのごほうび"), React.createElement("b", {
    className: `block whitespace-nowrap text-[16px] font-black leading-tight tabular-nums ${empty ? 'text-red-400' : 'text-white'}`
  }, "残り ", info.left, React.createElement("span", {
    className: "text-[11px] text-slate-400"
  }, " / ", total, "回"))), React.createElement(PlateButton, {
    thin: !empty,
    "data-card-auto-ticket": true,
    disabled: !!why,
    className: "shrink-0 fit",
    onClick: () => {
      Audio_.fgSe.tap();
      if (typeof onAdd === 'function') onAdd();
    }
  }, "券でふやす")), why && React.createElement("span", {
    "data-card-auto-ticket-why": true,
    className: "mt-1 block text-[11px] font-bold text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap(why)), note && React.createElement("span", {
    "data-card-auto-ticket-note": true,
    className: "mt-1 block text-[11px] font-black text-emerald-200",
    style: JA_WRAP_STYLE
  }, jaWrap(note)));
};
const CardAutoTicketSheet = ({
  info,
  tickets,
  busy = false,
  onUse,
  onClose
}) => {
  const have = Number.isInteger(tickets) && tickets > 0 ? tickets : 0;
  const extraLeft = info && Number.isInteger(info.extraLeft) ? Math.max(0, info.extraLeft) : 0;
  const left = info && Number.isInteger(info.left) ? info.left : 0;
  const max = Math.min(have, extraLeft);
  const [count, setCount] = React.useState(1);
  const k = Math.min(Math.max(1, count), Math.max(1, max));
  const why = cardAutoTicketBlock({
    left,
    tickets: have,
    extraLeft
  });
  const wide = typeof orientationIsLandscape === 'function' && orientationIsLandscape();
  return React.createElement(ModalFrame, {
    label: "セッション券でごほうびをふやす",
    onClose: busy ? undefined : onClose,
    zIndex: MODAL_Z.confirm
  }, React.createElement("div", {
    "data-card-auto-ticket-ask": wide ? 'wide' : 'tall'
  }, React.createElement("h3", {
    className: "text-center text-base font-black leading-snug text-amber-200",
    style: JA_LABEL_STYLE
  }, jaWrap('セッション券でごほうびをふやす')), !wide && React.createElement("p", {
    className: "mt-2 text-[12px] font-bold leading-relaxed text-slate-200",
    style: JA_WRAP_STYLE
  }, jaWrap('1枚で、オートで挑むの今日のごほうびが1回ふえます。ふやしたぶんは今日(朝4時まで)だけ使えます。')), React.createElement("div", {
    className: `${wide ? 'mt-1.5' : 'mt-3'} grid grid-cols-2 gap-2 text-center`
  }, React.createElement("div", {
    className: `rounded-xl bg-slate-900 ${wide ? 'px-2 py-1' : 'p-2'}`
  }, React.createElement("small", {
    className: "block text-[10px] font-bold text-slate-400"
  }, "持っているセッション券"), React.createElement("b", {
    "data-card-auto-ticket-count": have,
    className: `${wide ? 'text-[14px]' : 'text-[16px]'} font-black tabular-nums`
  }, have, "枚")), React.createElement("div", {
    className: `rounded-xl bg-slate-900 ${wide ? 'px-2 py-1' : 'p-2'}`
  }, React.createElement("small", {
    className: "block text-[10px] font-bold text-slate-400"
  }, "今日あとふやせる"), React.createElement("b", {
    "data-card-auto-ticket-extra-left": extraLeft,
    className: `${wide ? 'text-[14px]' : 'text-[16px]'} font-black tabular-nums`
  }, extraLeft, "回"))), why ? React.createElement("p", {
    "data-card-auto-ticket-why": true,
    className: "mt-3 text-center text-[12px] font-black text-rose-200",
    style: JA_WRAP_STYLE
  }, jaWrap(why)) : React.createElement(React.Fragment, null, React.createElement("div", {
    "data-card-auto-ticket-pick": k
  }, React.createElement(QuantityStepper, {
    value: k,
    max: max,
    onChange: setCount,
    unit: "枚"
  })), React.createElement("p", {
    "data-card-auto-ticket-preview": true,
    className: "mt-2 rounded-xl border border-emerald-300/40 bg-emerald-950/60 px-2 py-1.5 text-center text-[13px] font-black text-emerald-100",
    style: JA_WRAP_STYLE
  }, jaWrap(`券 ${k}枚 → オートのごほうび +${k}回(残り ${left + k}回になります)`))), React.createElement("div", {
    className: `${wide ? 'mt-2' : 'mt-3'} grid ${wide && !why ? 'grid-cols-2' : 'grid-cols-1'} gap-2`
  }, !why && React.createElement("button", {
    type: "button",
    "data-card-auto-ticket-use": k,
    disabled: busy,
    onClick: () => {
      if (typeof onUse === 'function') onUse(k);
    },
    className: "mh-button mh-button-primary min-h-[48px] rounded-2xl font-black active:scale-[.98] disabled:opacity-50"
  }, `${k}枚使って+${k}回`), React.createElement(ModalCloseButton, {
    onClick: onClose,
    disabled: busy,
    label: "キャンセル"
  }))));
};
const CardBattleScreen = ({
  screen,
  onNavigate,
  onExit,
  exitLabel = '戻る',
  seenStoryIds = [],
  debug = false,
  cupItems = null,
  onBgm,
  onQuickLoops,
  onOpenMarket,
  topAssistant = null,
  rank = null,
  bgmPreview = null,
  quickRun = null,
  quickAutoReady = false,
  onSettings = null,
  sessionTickets = null,
  onUseSessionTicket = null,
  onRefundSessionTicket = null,
  raidChallenge = null
}) => {
  const db = typeof CARD_BATTLE_DATA !== 'undefined' ? CARD_BATTLE_DATA : null;
  const [save, setSave] = useState(null);
  const [view, setView] = useState('top');
  const [packFx, setPackFx] = useState(cardPackFxOn);
  const [tacticsBack, setTacticsBack] = useState('mode');
  const [cupOpenId, setCupOpenId] = useState(null);
  const [tourHome, setTourHome] = useState(null);
  const [tourTab, setTourTab] = useState(null);
  const [plWho, setPlWho] = useState(null);
  const [plCopy, setPlCopy] = useState(null);
  const bgmPreviewRef = useRef(bgmPreview);
  bgmPreviewRef.current = bgmPreview;
  const stopBgmPreview = () => {
    const p = bgmPreviewRef.current;
    if (p && p.playing && p.stop) p.stop();
  };
  useEffect(() => {
    if (view !== 'options') {
      stopBgmPreview();
      setPlCopy(null);
    }
  }, [view]);
  useEffect(() => () => stopBgmPreview(), []);
  useEffect(() => {
    if (rank && rank.send && !debug && typeof cardRankPut === 'function') void cardRankPut(rank.profile);
  }, []);
  const [rankXp, setRankXp] = useState(null);
  const [rankOpen, setRankOpen] = useState(false);
  useEffect(() => {
    if (view === 'top' && typeof cardTacticsLoad === 'function') void cardTacticsLoad().then(d => setRankXp(d.level.xp)).catch(() => {});
  }, [view]);
  useEffect(() => {
    if (view === 'top' && cardGrowStyleOn() && typeof cardAiDeckRunDue === 'function') void cardAiDeckRunDue().catch(() => {});
  }, [view]);
  useEffect(() => {
    if (view === 'foe' && cardGrowStyleOn() && typeof cardLoadAiRecipe === 'function') void cardLoadAiRecipe().catch(() => {});
  }, [view]);
  useEffect(() => {
    const go = c => {
      if (c) {
        setDeckPick({
          next: 'pvp'
        });
        setView('deckPick');
      }
    };
    go(CARD_PVP_JOIN.peek());
    return CARD_PVP_JOIN.on(go);
  }, []);
  useEffect(() => {
    const go = () => {
      if (CARD_PVP_BACK.take()) setView('pvp');
    };
    go();
    return CARD_PVP_BACK.on(go);
  }, []);
  const [deckPick, setDeckPick] = useState(null);
  const [raid, setRaid] = useState(null);
  const [raidDone, setRaidDone] = useState(null);
  const raidStartingRef = useRef(false);
  useEffect(() => {
    if (!raidChallenge || !save) return;
    setRaidDone(null);
    setRaid(raidChallenge);
    if (!save.starter) {
      setNotice('スターターを受け取ると、そのままボスに挑めます');
      setView('starter');
      return;
    }
    setDeckPick({
      next: 'raid',
      pick: {
        who: 'raid',
        level: cardRaidTierOf(raidChallenge.tierIndex).level,
        raid: raidChallenge
      }
    });
    setView('deckPick');
  }, [raidChallenge, !!save]);
  const [shareAuto, setShareAuto] = useState(false);
  const [shareQuick, setShareQuick] = useState(false);
  const [autoLeft, setAutoLeft] = useState(null);
  const [autoExtraLeft, setAutoExtraLeft] = useState(null);
  const [autoExtra, setAutoExtra] = useState(0);
  const [autoTicketAsk, setAutoTicketAsk] = useState(false);
  const [autoTicketBusy, setAutoTicketBusy] = useState(false);
  const [autoTicketNote, setAutoTicketNote] = useState('');
  const applyAutoLoaded = r => {
    if (!r) return;
    setAutoLeft(r.left);
    setAutoExtraLeft(Number.isInteger(r.extraLeft) ? r.extraLeft : null);
    setAutoExtra(Number.isInteger(r.extra) ? r.extra : 0);
  };
  const autoInfo = Number.isInteger(autoLeft) ? {
    left: autoLeft,
    extra: autoExtra,
    extraLeft: autoExtraLeft
  } : null;
  useEffect(() => {
    if (view !== 'deckPick' || !(deckPick && deckPick.pick && deckPick.pick.share) || typeof cardAutoRewardLoad !== 'function') return undefined;
    let alive = true;
    setAutoLeft(null);
    setAutoExtraLeft(null);
    setAutoTicketNote('');
    void cardAutoRewardLoad().then(r => {
      if (alive) applyAutoLoaded(r);
    }).catch(() => {});
    return () => {
      alive = false;
    };
  }, [view, deckPick]);
  const autoTicketSheet = autoTicketAsk && typeof CardAutoTicketSheet === 'function' ? React.createElement(CardAutoTicketSheet, {
    info: autoInfo,
    tickets: Number.isInteger(sessionTickets) ? sessionTickets : 0,
    busy: autoTicketBusy,
    onUse: k => {
      void useAutoTicket(k);
    },
    onClose: () => setAutoTicketAsk(false)
  }) : null;
  const useAutoTicket = async (count = 1) => {
    if (autoTicketBusy || typeof cardAutoRewardAddExtra !== 'function') return;
    setAutoTicketBusy(true);
    try {
      const res = await cardAutoRewardAddExtra({
        consume: onUseSessionTicket,
        refund: onRefundSessionTicket,
        count
      });
      const l = res && res.loaded;
      if (l) applyAutoLoaded(l);
      setAutoTicketNote(res && res.ok ? `オートのごほうびが${res.count}回ふえました` : res && res.why === 'limit' ? '今日はこれ以上ふやせません' : res && res.why === 'noTicket' ? 'セッション券が足りません' : '保存できなかったので、セッション券は戻しました');
    } finally {
      setAutoTicketBusy(false);
      setAutoTicketAsk(false);
    }
  };
  const [kitPick, setKitPick] = useState(null);
  const [kitView, setKitView] = useState(null);
  const [starterOpen, setStarterOpen] = useState(null);
  const [foe, setFoe] = useState({
    who: 'mua',
    level: 'easy'
  });
  const shareForm = debug || typeof cardShareOpen === 'function' && cardShareOpen();
  const [foeTab, setFoeTab] = useState('assistant');
  useEffect(() => {
    if (!save || !CARD_LIFE_INVITE.pending) return;
    const who = cardLifeTakeInvite();
    if (!who || !save.starter || !CARD_AI_HABITS[who]) return;
    setFoe(f => ({
      ...f,
      who
    }));
    setFoeTab('assistant');
    setView('foe');
  }, [save]);
  const CARD_SHARE_GUIDE_KEY = 'mh_card_share_guide_seen_v1';
  const [shareGuide, setShareGuide] = useState(false);
  useEffect(() => {
    if (!shareForm) return undefined;
    let alive = true;
    storeGet(CARD_SHARE_GUIDE_KEY, null, false).then(v => {
      if (alive && v !== true) setShareGuide(true);
    }).catch(() => {});
    return () => {
      alive = false;
    };
  }, [shareForm]);
  const closeShareGuide = () => {
    Audio_.fgSe.tap();
    setShareGuide(false);
    void storeSet(CARD_SHARE_GUIDE_KEY, true).catch(() => {});
  };
  const CARD_FIRST_GLOW_KEY = 'mh_card_first_glow_v1';
  const [firstGlow, setFirstGlow] = useState(false);
  useEffect(() => {
    if (screen !== 'CARD_TOP' || view !== 'top' || !save || !save.starter || !save.tutorial || !save.tutorial.done && !save.tutorial.skipped) {
      setFirstGlow(false);
      return undefined;
    }
    const rec = save.record || {};
    const played = ['win', 'lose', 'surrender'].reduce((n, k) => n + (Number(rec.cpu && rec.cpu[k]) || 0), 0) + ['win', 'lose'].reduce((n, k) => n + (Number(rec.pvp && rec.pvp[k]) || 0), 0);
    if (played > 0) {
      setFirstGlow(false);
      return undefined;
    }
    let alive = true;
    storeGet(CARD_FIRST_GLOW_KEY, null, false).then(v => {
      if (alive) setFirstGlow(v !== true);
    }).catch(() => {});
    return () => {
      alive = false;
    };
  }, [screen, view, !!save, !!(save && save.starter), !!(save && save.tutorial && (save.tutorial.done || save.tutorial.skipped)), save && save.record]);
  const closeFirstGlow = () => {
    if (!firstGlow) return;
    setFirstGlow(false);
    void storeSet(CARD_FIRST_GLOW_KEY, true).catch(() => {});
  };
  const [startLevel, setStartLevel] = useState('last');
  const lastLevelRead = useRef(false);
  useEffect(() => {
    if (!save || lastLevelRead.current) return;
    lastLevelRead.current = true;
    Promise.all([storeGet(CARD_START_LEVEL_KEY, null), storeGet(CARD_LAST_LEVEL_KEY, null)]).then(([pref, last]) => {
      const p = cardNormalizeStartLevel(pref);
      setStartLevel(p);
      setFoe(f => ({
        ...f,
        level: cardStartLevelOf(p, last, lv => cardLevelOpen(save.unlocked, lv) || debug)
      }));
    }).catch(() => {});
  }, [save]);
  const [game, setGame] = useState(null);
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (view !== 'result' || !(result && result.auto) || typeof cardAutoRewardLoad !== 'function') return undefined;
    let alive = true;
    setAutoTicketNote('');
    void cardAutoRewardLoad().then(r => {
      if (alive) applyAutoLoaded(r);
    }).catch(() => {});
    return () => {
      alive = false;
    };
  }, [view, result]);
  const [notice, setNotice] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [detail, setDetail] = useState(null);
  const [demoWho, setDemoWho] = useState('mua');
  const [editDeck, setEditDeck] = useState(null);
  const [packDemo, setPackDemo] = useState(null);
  const press = useCardLongPress(no => setDetail(no));
  const [assist, setAssist] = useState({
    modeSelectArt: true,
    modeSelectComment: true
  });
  useEffect(() => {
    let alive = true;
    storeGet(CARD_SAVE_KEYS.topAssist, null).then(v => {
      if (alive && v && typeof v === 'object' && !Array.isArray(v)) setAssist({
        modeSelectArt: v.modeSelectArt !== false,
        modeSelectComment: v.modeSelectComment !== false
      });
    }).catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  const [aiTalk, setAiTalk] = useState(cardAiTalkState.on);
  useEffect(() => {
    let alive = true;
    void cardLoadAiTalk().then(v => {
      if (alive) setAiTalk(v.on);
    });
    return () => {
      alive = false;
    };
  }, []);
  const toggleAiTalk = () => {
    const next = !aiTalk;
    setAiTalk(next);
    void cardSaveAiTalk(next);
  };
  const [aiDeckOn, setAiDeckOn] = useState(true);
  useEffect(() => {
    let alive = true;
    if (cardGrowStyleOn()) void cardLoadAiRecipe().then(() => {
      if (alive) setAiDeckOn(cardAiDeckSetting.on !== false);
    }).catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  const toggleAssist = key => {
    if (key !== 'modeSelectArt' && key !== 'modeSelectComment') return;
    const next = {
      ...assist,
      [key]: assist[key] === false
    };
    setAssist(next);
    void storeSet(CARD_SAVE_KEYS.topAssist, next).catch(() => {});
  };
  const load = async () => {
    const K = CARD_SAVE_KEYS;
    try {
      await cardMigratePointsOnce(storeGet, storeSet, saveStoredValuesOrRollback);
    } catch (_) {}
    try {
      if (typeof cardPvpFix20261108Once === 'function') await cardPvpFix20261108Once(storeGet, storeSet, saveStoredValuesOrRollback);
    } catch (_) {}
    const [collection, decks, point, starter, daily, record, unlocked, tutorial, bgm, settings, cpuPlaylist] = await Promise.all([storeGet(K.collection, null), storeGet(K.decks, null), storeGet(CARD_POINT_STORE_KEY, 0, false), storeGet(K.starter, null), storeGet(K.daily, null), storeGet(K.record, null), storeGet(K.cpuUnlocked, null), storeGet(K.tutorial, null), storeGet(K.bgm, null), storeGet(K.settings, null), storeGet(K.cpuPlaylist, null)]);
    const next = {
      collection: cardNormalizeCollection(collection),
      decks: cardNormalizeDecks(decks),
      point: cardNormalizePoint(point),
      starter: cardNormalizeStarter(starter),
      daily: cardNormalizeDaily(daily, cardTodayJst()),
      record: cardNormalizeRecord(record),
      unlocked: cardUnlockedWithRecord(unlocked, record),
      tutorial: cardNormalizeTutorial(tutorial),
      bgm: normalizeCardBgm(bgm, cardIsBgmTrack),
      settings: normalizeCardSettings(settings),
      cpuPlaylist: cardNormalizeCpuPlaylist(cpuPlaylist, cardIsBgmTrack)
    };
    setSave(next);
    if (onSettings) onSettings(next.settings);
    if (!next.starter) setView('starter');
    return next;
  };
  useEffect(() => {
    void load();
  }, []);
  const topBgm = save && save.bgm ? save.bgm.top : null;
  useEffect(() => {
    if (screen === 'CARD_TOP' && topBgm && onBgm) onBgm(cardBgmOf(topBgm));
  }, [screen, topBgm]);
  const watchBgm = save && save.bgm ? save.bgm.watch : null;
  const watchingRef = useRef(false);
  useEffect(() => {
    if (typeof CARD_WATCH === 'undefined' || !onBgm) return undefined;
    const on = w => {
      const now = !!w && w.phase !== 'idle';
      if (now === watchingRef.current) return;
      watchingRef.current = now;
      if (now) {
        if (watchBgm) onBgm(cardBgmOf(watchBgm));
      } else if (topBgm) onBgm(cardBgmOf(topBgm));
    };
    on(CARD_WATCH.get());
    return CARD_WATCH.subscribe(on);
  }, [watchBgm, topBgm]);
  useEffect(() => {
    if (screen === 'CARD_TOP' && game && !result) {
      if (openIdRef.current === game.key) void settleOpenCpu({
        force: true
      });
      setGame(null);
    }
  }, [screen]);
  const freshCardSave = async () => {
    const K = CARD_SAVE_KEYS;
    let raw = {
      daily: save.daily,
      record: save.record,
      unlocked: save.unlocked
    };
    try {
      const [d, r, u] = await Promise.all([storeGet(K.daily, null), storeGet(K.record, null), storeGet(K.cpuUnlocked, null)]);
      raw = {
        daily: d,
        record: r,
        unlocked: u
      };
    } catch (_) {}
    const record = cardNormalizeRecord(cardIsPlainObject(raw.record) ? raw.record : save.record);
    const u0 = cardNormalizeCpuUnlocked(raw.unlocked);
    const merged = Object.fromEntries(Object.keys(u0).map(lv => [lv, u0[lv] || save.unlocked[lv] === true]));
    return {
      daily: cardNormalizeDaily(raw.daily === null ? save.daily : raw.daily, cardTodayJst()),
      record,
      unlocked: cardUnlockedWithRecord(merged, record),
      raw
    };
  };
  const persist = async (patch, befores = {}, extra = []) => {
    const K = CARD_SAVE_KEYS;
    let fixed = patch;
    let pointBefore = null;
    if ('point' in patch) {
      pointBefore = await storeGet(CARD_POINT_STORE_KEY, 0, false);
      fixed = {
        ...patch,
        point: Math.max(0, cardNormalizePoint(pointBefore) + (cardNormalizePoint(patch.point) - save.point))
      };
    }
    const entries = Object.entries(fixed).map(([k, next]) => k === 'point' ? {
      key: CARD_POINT_STORE_KEY,
      next,
      before: pointBefore
    } : {
      key: K[k],
      next,
      before: k in befores ? befores[k] : save[k] === undefined ? null : save[k]
    }).concat(extra);
    const ok = await saveStoredValuesOrRollback(entries, storeGet, storeSet);
    if (ok) setSave(cur => ({
      ...cur,
      ...fixed
    }));
    if (ok && patch.settings && onSettings) onSettings(patch.settings);
    return ok;
  };
  const cupCardItems = async (delta, extra = []) => {
    if (!Array.isArray(delta) || typeof cardCupItemOf !== 'function') return false;
    let rawT = null,
      rawC = null;
    try {
      [rawT, rawC] = await Promise.all([storeGet(CARD_TACTICS_KEY, null), storeGet(CARD_SAVE_KEYS.catalogs, 0, false)]);
    } catch (_) {
      return false;
    }
    const t = cardNormalizeTactics(rawT);
    const c0 = cardNormalizeCatalogs(rawC);
    let shards = t.shards,
      tickets = t.tickets,
      catalogs = c0;
    for (const d of delta) {
      const it = cardCupItemOf(d && d.item);
      const n = Math.trunc(Number(d && d.amount));
      if (!it || !it.card || !Number.isFinite(n) || n === 0) return false;
      if (it.card === 'shards') shards += n;else if (it.card === 'tickets') tickets += n;else catalogs += n;
    }
    if (shards < 0 || tickets < 0 || catalogs < 0) return false;
    const entries = [...(shards !== t.shards || tickets !== t.tickets ? [{
      key: CARD_TACTICS_KEY,
      before: rawT,
      next: {
        ...t,
        shards,
        tickets
      }
    }] : []), ...(catalogs !== c0 ? [{
      key: CARD_SAVE_KEYS.catalogs,
      before: rawC,
      next: catalogs
    }] : []), ...(Array.isArray(extra) ? extra : [])];
    return saveStoredValuesOrRollback(entries, storeGet, storeSet);
  };
  const cupAdapters = async () => {
    const owner = typeof ensureBreederId === 'function' ? await ensureBreederId().catch(() => null) : null;
    const key = typeof cardShareOwnerKey === 'function' ? await cardShareOwnerKey(false) : null;
    const t = typeof cardTacticsLoad === 'function' ? (await cardTacticsLoad()).tactics : {
      shards: 0,
      tickets: 0
    };
    const p = rank && rank.profile || {};
    return {
      owner,
      key,
      name: p.name || '',
      icon: p.icon || null,
      main: cupItems && cupItems.main,
      gift: cupItems && cupItems.gift,
      card: cupCardItems,
      have: {
        main: cupItems && typeof cupItems.have === 'function' ? cupItems.have() : null,
        card: {
          shards: t.shards,
          tickets: t.tickets,
          catalogs: cardNormalizeCatalogs(await storeGet(CARD_SAVE_KEYS.catalogs, 0, false).catch(() => 0))
        }
      }
    };
  };
  const openIdRef = useRef(null);
  const settleOpenCpu = async ({
    force = false,
    skipId = null
  } = {}) => {
    let raw = null;
    try {
      raw = await storeGet(CARD_CPU_OPEN_KEY, null);
    } catch (_) {
      return null;
    }
    const open = cardNormalizeCpuOpen(raw);
    if (!open) {
      if (raw !== null) await storeSet(CARD_CPU_OPEN_KEY, null).catch(() => {});
      return null;
    }
    if (open.id === skipId) return null;
    if (!force && Date.now() - open.beat < CARD_CPU_OPEN_STALE_MS) return null;
    const fresh = await freshCardSave();
    const reward = cardCpuReward(fresh.daily, open.level, 'surrender', open.facts);
    const loops = cardCpuLoops(open.level, 'surrender', open.facts);
    const nextRecord = cardRecordAfter(fresh.record, {
      who: open.who,
      level: open.level,
      outcome: 'surrender',
      at: Date.now(),
      rankable: open.rankable
    });
    const detailEntry = await cardRecordDetailEntry(fresh.record, d => cardRecordDetailAfter(d, {
      who: open.who,
      level: open.level,
      outcome: 'surrender',
      turns: open.facts && open.facts.ownTurns,
      today: cardTodayJst()
    }));
    const ok = await persist({
      point: save.point + reward.total,
      daily: reward.daily,
      record: nextRecord
    }, fresh.raw, [{
      key: CARD_CPU_OPEN_KEY,
      next: null,
      before: raw
    }, detailEntry]);
    if (!ok) return null;
    if (openIdRef.current === open.id) openIdRef.current = null;
    if (open.rankable && rank && rank.send) void cardRankSync(db, {
      record: nextRecord,
      collection: save.collection,
      profile: rank.profile
    });
    let quick = null;
    if (loops > 0 && onQuickLoops) {
      try {
        quick = await onQuickLoops(loops);
      } catch (_) {
        quick = null;
      }
    }
    if (quick) await persist({
      daily: {
        ...reward.daily,
        quickLoops: (reward.daily.quickLoops || 0) + loops
      }
    }, {
      daily: reward.daily
    }, [await cardRecordDetailEntry(nextRecord, d => ({
      ...d,
      quick: d.quick + loops
    }))]);
    setNotice(`前回の対戦は途中で終わったので、投了として数えました${reward.total > 0 ? `(ビートP +${reward.total.toLocaleString()})` : ''}`);
    return {
      reward,
      loops
    };
  };
  const openRef = useRef(null);
  const cpuLogRef = useRef(null);
  const cpuLogAct = (by, act) => {
    const log = cpuLogRef.current;
    if (log && log.acts.length < CARD_REPLAY_ACTS_MAX) log.acts.push({
      by,
      act: JSON.parse(JSON.stringify(act))
    });
  };
  const writeCpuOpen = async (open, first = false) => {
    if (!first && (!openRef.current || openRef.current.id !== open.id || openIdRef.current !== open.id)) return;
    openRef.current = open;
    try {
      await storeSet(CARD_CPU_OPEN_KEY, open);
      if (first) openIdRef.current = open.id;
    } catch (_) {
      if (first) openIdRef.current = null;
    }
  };
  const cpuOpenProgress = st => {
    const cur = openRef.current;
    if (!cur || !game || cur.id !== game.key) return;
    const facts = cardResultFacts(st, CARD_ME);
    if (facts.ownTurns === cur.facts.ownTurns && facts.kos === cur.facts.kos) return;
    void writeCpuOpen({
      ...cur,
      facts,
      beat: Date.now()
    });
  };
  useEffect(() => {
    if (screen !== 'CARD_BATTLE' || !game || game.tutorial || game.pvp || game.demo) return undefined;
    const t = setInterval(() => {
      const cur = openRef.current;
      if (cur && cur.id === game.key) void writeCpuOpen({
        ...cur,
        beat: Date.now()
      });
    }, CARD_CPU_OPEN_BEAT_MS);
    return () => clearInterval(t);
  }, [screen, game ? game.key : '']);
  const settledOnce = useRef(false);
  useEffect(() => {
    if (!save || !db || settledOnce.current) return;
    settledOnce.current = true;
    void settleOpenCpu();
  }, [save]);
  useEffect(() => {
    if (!save || !db || screen !== 'CARD_TOP') return undefined;
    const t = setInterval(() => {
      void settleOpenCpu({
        skipId: openIdRef.current
      });
    }, CARD_CPU_OPEN_STALE_MS);
    return () => clearInterval(t);
  }, [save ? 1 : 0, screen]);
  const [weekly, setWeekly] = useState([]);
  const [weeklyBusy, setWeeklyBusy] = useState(false);
  const weeklyChecked = useRef(false);
  useEffect(() => {
    if (!save || !db || debug || !(rank && rank.send) || screen !== 'CARD_TOP' || weeklyChecked.current) return;
    weeklyChecked.current = true;
    void (async () => {
      try {
        const claims = cardNormalizeWeeklyClaims(await storeGet(CARD_SAVE_KEYS.weeklyReward, null));
        const weeks = cardWeeksAwaitingReward(Date.now(), claims);
        if (!weeks.length) return;
        const breederId = typeof ensureBreederId === 'function' ? await ensureBreederId() : null;
        if (!breederId) return;
        const list = [];
        for (const w of weeks) {
          const st = await cardWeekStanding(w.key, breederId);
          list.push({
            id: w.id,
            key: w.key,
            ...cardWeeklyRewardOf({
              place: st.place,
              wins: st.wins
            })
          });
        }
        const empty = list.filter(x => !x.point).map(x => x.id);
        if (empty.length) {
          const raw = await storeGet(CARD_SAVE_KEYS.weeklyReward, null);
          const now = cardNormalizeWeeklyClaims(raw);
          if (now) await saveStoredValuesOrRollback([{
            key: CARD_SAVE_KEYS.weeklyReward,
            before: raw,
            next: [...now, ...empty.filter(id => !now.includes(id))].slice(-30)
          }], storeGet, storeSet);
        }
        setWeekly(list.filter(x => x.point));
      } catch (_) {}
    })();
  }, [save ? 1 : 0, screen, rank && rank.send ? 1 : 0]);
  const claimWeekly = async w => {
    if (weeklyBusy) return;
    setWeeklyBusy(true);
    try {
      const raw = await storeGet(CARD_SAVE_KEYS.weeklyReward, null);
      const claims = cardNormalizeWeeklyClaims(raw);
      if (!claims || claims.includes(w.id)) {
        setWeekly(l => l.filter(x => x.id !== w.id));
        return;
      }
      const ok = await persist({
        point: save.point + w.point
      }, {}, [{
        key: CARD_SAVE_KEYS.weeklyReward,
        before: raw,
        next: [...claims, w.id].slice(-30)
      }]);
      if (!ok) {
        setNotice('保存できませんでした。もう1度お試しください');
        return;
      }
      setWeekly(l => l.filter(x => x.id !== w.id));
      setNotice(`週間報酬を受け取りました(ビートP +${w.point.toLocaleString()})`);
    } finally {
      setWeeklyBusy(false);
    }
  };
  const [deckRewards, setDeckRewards] = useState([]);
  const [deckRewardBusy, setDeckRewardBusy] = useState(false);
  const deckRewardChecked = useRef(false);
  useEffect(() => {
    if (!save || !db || screen !== 'CARD_TOP' || deckRewardChecked.current || typeof cardSharePendingRewards !== 'function') return;
    deckRewardChecked.current = true;
    void (async () => {
      try {
        if (!(await cardShareOwnerKey(false))) return;
        const id = typeof ensureBreederId === 'function' ? await ensureBreederId() : null;
        const credited = cardShareNormalizeClaims(await storeGet(CARD_SHARE_REWARD_KEY, null));
        if (!id || !credited) return;
        setDeckRewards(await cardSharePendingRewards(id, credited));
      } catch (_) {}
    })();
  }, [save ? 1 : 0, screen]);
  const claimDeckRewards = async () => {
    if (deckRewardBusy || !deckRewards.length) return;
    setDeckRewardBusy(true);
    try {
      const raw = await storeGet(CARD_SHARE_REWARD_KEY, null);
      const credited = cardShareNormalizeClaims(raw);
      if (!credited) return;
      const todo = deckRewards.filter(r => !credited.includes(r.day));
      if (!todo.length) {
        setDeckRewards([]);
        return;
      }
      const total = todo.reduce((a, r) => a + r.amount, 0);
      const ok = await persist({
        point: save.point + total
      }, {}, [{
        key: CARD_SHARE_REWARD_KEY,
        before: raw,
        next: [...credited, ...todo.map(r => r.day)].slice(-60)
      }]);
      if (!ok) {
        setNotice('保存できませんでした。もう1度お試しください');
        return;
      }
      setDeckRewards([]);
      setNotice(`デッキ登録の報酬を受け取りました(ビートP +${total.toLocaleString()})`);
    } finally {
      setDeckRewardBusy(false);
    }
  };
  const openReplayRec = (rec, back = 'top') => {
    const g = rec && db ? cardReplayGameOf(db, rec) : null;
    if (!g) {
      setNotice('この対戦は見られません');
      return;
    }
    setGame({
      ...g,
      settings: save ? save.settings : undefined,
      replay: {
        ...g.replay,
        back
      }
    });
    onNavigate('CARD_BATTLE');
  };
  const openReplay = async (id, back = 'top') => {
    const rec = await cardReplayGet(id);
    const g = rec && db ? cardReplayGameOf(db, rec) : null;
    if (!g) {
      setNotice('この対戦は見られません(記録が見つかりませんでした)');
      return;
    }
    setGame({
      ...g,
      settings: save ? save.settings : undefined,
      replay: {
        ...g.replay,
        back
      }
    });
    onNavigate('CARD_BATTLE');
  };
  const openTourReplay = async (id, meta = {}) => {
    if (!db || typeof cardTourRpc !== 'function' || typeof cardReplayFromTour !== 'function') return false;
    const row = await cardTourRpc('card_tournament_match', {
      p_id: id
    });
    const known = new Set(assistantsUnlockedFrom(seenStoryIds).map(x => x.id));
    const rec = row && typeof row === 'object' ? cardReplayFromTour(db, row, {
      known,
      title: meta && meta.title
    }) : null;
    const g = rec ? cardReplayGameOf(db, rec) : null;
    if (!g) return false;
    setGame({
      ...g,
      settings: save ? save.settings : undefined,
      replay: {
        ...g.replay,
        back: meta && meta.back || 'tour'
      }
    });
    onNavigate('CARD_BATTLE');
    return true;
  };
  const openDeckReplay = async (ownerId, slot, meta = {}) => {
    if (!db || typeof cardShareReplayGet !== 'function' || typeof cardReplayFromTour !== 'function') return false;
    const row = await cardShareReplayGet(ownerId, slot);
    const rec = row ? cardReplayFromTour(db, {
      ...row,
      kind: 'deck'
    }, {
      title: meta && meta.title
    }) : null;
    const g = rec ? cardReplayGameOf(db, rec) : null;
    if (!g) return false;
    setGame({
      ...g,
      settings: save ? save.settings : undefined,
      replay: {
        ...g.replay,
        back: 'deckReplays'
      }
    });
    onNavigate('CARD_BATTLE');
    return true;
  };
  const openTourSample = () => {
    if (!db || typeof cardTourPlay !== 'function') return;
    const seed = Date.now() % 2147483646 + 1;
    const res = cardTourPlay(db, {
      assist: 'mua'
    }, {
      assist: 'kiki'
    }, {
      seed,
      first: seed % 2,
      key: `sample|${seed}`
    });
    const row = {
      id: 0,
      stage: 'group',
      day: 0,
      seed,
      first: seed % 2,
      winner: res.winner,
      kos: res.kos,
      rules: res.rules,
      acts: res.acts,
      live: {
        who: 'kiki',
        play: '(見本)両者ともに一歩も引かない攻め合い!最後まで目が離せない試合になりました!',
        review: '(見本)守りのカードを残せたかどうかが、勝負を分けました'
      },
      a: {
        name: '見本のブリーダーA',
        icon: null,
        is_assist: false,
        deck: res.decks[0]
      },
      b: {
        name: '見本のブリーダーB',
        icon: null,
        is_assist: false,
        deck: res.decks[1]
      }
    };
    const known = new Set(assistantsUnlockedFrom(seenStoryIds).map(x => x.id));
    const rec = cardReplayFromTour(db, JSON.parse(JSON.stringify(row)), {
      known,
      title: '見本の大会 第1試合'
    });
    const g = rec ? cardReplayGameOf(db, rec) : null;
    if (!g) return;
    setGame({
      ...g,
      settings: save ? save.settings : undefined,
      replay: {
        ...g.replay,
        back: 'tour'
      }
    });
    onNavigate('CARD_BATTLE');
  };
  if (!db) return React.createElement("div", {
    "data-mh-screen": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "MFバトルカード",
    onBack: onExit
  }), React.createElement(ScreenEmpty, {
    emoji: "🃏",
    lines: ['カードのデータを読み込めませんでした']
  }));
  const startBattleRef = useRef(null);
  useEffect(() => {
    if (!save || !save.starter || screen !== 'CARD_TOP' || typeof cardShareIntentTake !== 'function') return;
    const it = cardShareIntentTake();
    if (!it) return;
    if (it.kind === 'register' && typeof CardTacticsScreen === 'function') {
      setTacticsBack('exit');
      setView('tactics');
      return;
    }
    if (it.kind === 'tour' && typeof CardTournament === 'function') {
      setTourHome(typeof it.tourId === 'string' ? it.tourId : null);
      setTourTab(it.tab === 'result' ? 'result' : null);
      setView('tour');
      return;
    }
    if (it.kind === 'fight' && it.entry && startBattleRef.current && typeof cardShareFightLevel === 'function') startBattleRef.current({
      who: it.entry.tactics.habit,
      level: cardShareFightLevel(it.entry.tactics),
      share: it.entry
    });
  }, [!!save, !!(save && save.starter), screen]);
  if (!save) return React.createElement("div", {
    "data-mh-screen": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "MFバトルカード",
    onBack: onExit
  }), React.createElement(ScreenEmpty, {
    emoji: "⏳",
    lines: ['読み込み中…']
  }));
  if (screen === 'CARD_BATTLE' && game) {
    const boardFinish = async ({
      outcome,
      st,
      comeback = false
    }) => {
      if (game.replay) {
        const back = game.replay.back || 'top';
        setGame(null);
        onNavigate('CARD_TOP');
        setView(back);
        return;
      }
      if (game.raid) {
        const rc = game.raid.run;
        const res = cardRaidResultOf(st, game.raid.tier, outcome === 'win' ? 'win' : outcome === 'surrender' ? 'resign' : 'lose', CARD_CPU);
        const done = {
          ...res,
          tierName: game.raid.tierName,
          bossName: game.raid.bossName,
          turns: cardOwnTurns(st, CARD_ME),
          sent: null,
          debug: !!(rc && rc.debug),
          bossMons: (st && st.players && st.players[CARD_CPU] && st.players[CARD_CPU].mons || []).map(m => m.no)
        };
        setGame(null);
        setRaidDone(done);
        onBgm && onBgm(cardBgmOf(save.bgm.top));
        onNavigate('CARD_TOP');
        setView('raidResult');
        let sent = null;
        try {
          sent = rc && typeof rc.onResult === 'function' ? await rc.onResult(done) : null;
        } catch (_) {
          sent = {
            ok: false
          };
        }
        setRaidDone({
          ...done,
          sent: sent || {
            ok: false
          }
        });
        return;
      }
      if (game.pvp && (outcome === 'void' || CARD_PVP.get().phase === 'void')) {
        const wasCup = !!CARD_PVP.get().cup;
        CARD_PVP.leave();
        onBgm && onBgm(cardBgmOf(save.bgm.top));
        onNavigate('CARD_TOP');
        setView(wasCup ? 'cup' : 'pvp');
        return;
      }
      if (typeof assistantPeerOnPlay === 'function') void assistantPeerOnPlay('card');
      if (!game.demo && !game.tutorial && !game.cup && !debug && typeof missionNotify === 'function') {
        missionNotify('cardPlay');
        if (outcome === 'win') missionNotify('cardWin');
      }
      if (game.pvp) {
        CARD_PVP.finish(outcome, st);
        onBgm && onBgm(cardBgmOf(save.bgm.top));
        onNavigate('CARD_TOP');
        setView('pvp');
        return;
      }
      if (game.cup) {
        const cup = game.cup;
        const log = cpuLogRef.current && cpuLogRef.current.id === game.key ? cpuLogRef.current : null;
        if (log) cpuLogRef.current = null;
        const acts = log ? log.acts.map(x => [x.by, x.act]) : null;
        const kosMe = [cardKoCount(st, CARD_ME), cardKoCount(st, CARD_CPU)];
        const winnerSide = outcome === 'win' ? cup.side : 1 - cup.side;
        const key = typeof cardShareOwnerKey === 'function' ? await cardShareOwnerKey(false) : null;
        const r = key && typeof cardTourRpc === 'function' ? await cardTourRpc('card_cup_live_report', {
          p_match: cup.matchId,
          p_owner: cup.selfId,
          p_key: key,
          p_winner: winnerSide,
          p_how: 'absent',
          p_verified: false,
          p_kos: cup.side === 0 ? kosMe : [kosMe[1], kosMe[0]],
          p_acts: acts && acts.length ? cup.side === 0 ? acts : {
            order: 'ba',
            acts
          } : null,
          p_rules: typeof CARD_REPLAY_RULES !== 'undefined' ? CARD_REPLAY_RULES : null
        }) : null;
        setGame(null);
        setNotice(r === 'ok' || r === 'done' ? outcome === 'win' ? '勝ちました。結果を杯に送りました' : '負けました。結果を杯に送りました' : '結果を送れませんでした。杯の画面を開き直してください');
        onBgm && onBgm(cardBgmOf(save.bgm.top));
        onNavigate('CARD_TOP');
        setView('cup');
        return;
      }
      if (game.demo) {
        onBgm && onBgm(cardBgmOf(save.bgm.top));
        onNavigate('CARD_TOP');
        setView('top');
        return;
      }
      if (game.tutorial) {
        const fin = cardTutorialFinish(save.tutorial, outcome === 'tutorialDone' ? 'done' : 'skip', Date.now());
        const ok = await persist({
          tutorial: fin.tutorial,
          point: save.point + fin.reward
        });
        setResult({
          tutorial: true,
          done: outcome === 'tutorialDone',
          reward: ok ? fin.reward : 0,
          saved: ok
        });
        onBgm && onBgm(cardBgmOf(save.bgm.top));
        onNavigate('CARD_TOP');
        setView('result');
        return;
      }
      if (game.share && game.auto && typeof cardAutoRewardLoad === 'function') {
        const facts = cardResultFacts(st, CARD_ME);
        const fresh = await freshCardSave();
        const ar = await cardAutoRewardLoad();
        const paid = ar.left > 0;
        const half = cardCpuReward(fresh.daily, CARD_SHARE_REWARD_LEVEL, outcome, facts);
        const evMult = Number.isFinite(game.eventMult) && game.eventMult > 1 ? game.eventMult : 1;
        const point = paid ? cardEventBonusApply(Math.floor(half.base / 2), evMult) : 0;
        const loops = paid ? cardEventBonusApply(Math.floor(cardCpuLoops(CARD_SHARE_REWARD_LEVEL, outcome, facts) / 2), evMult) : 0;
        const levelGain = paid && typeof cardLevelEntries === 'function' ? await cardLevelEntries({
          kind: 'cpu',
          level: CARD_SHARE_REWARD_LEVEL,
          outcome,
          debug,
          auto: true,
          event: evMult
        }) : {
          entries: []
        };
        const rankPoint = levelGain.gain && levelGain.gain.points || 0;
        const counted = paid && (point > 0 || loops > 0 || levelGain.gain && levelGain.gain.add > 0);
        const ok = await persist({
          point: save.point + point + rankPoint
        }, fresh.raw, [...(levelGain.entries || []), ...(counted ? [cardAutoRewardEntry(ar)] : [])]);
        let quick = null;
        if (ok && loops > 0 && onQuickLoops) {
          try {
            quick = await onQuickLoops(loops);
          } catch (_) {
            quick = null;
          }
        }
        const autoLog = cpuLogRef.current && cpuLogRef.current.id === game.key ? cpuLogRef.current : null;
        if (autoLog) cpuLogRef.current = null;
        const replayRec = autoLog && typeof cardReplayFromCpu === 'function' ? cardReplayFromCpu(db, {
          id: `a${autoLog.id}`,
          at: Date.now(),
          myDeck: autoLog.decks[0],
          cpuDeck: autoLog.decks[1],
          seed: autoLog.seed,
          first: autoLog.first,
          history: autoLog.acts,
          foe: {
            name: game.share.name
          },
          outcome,
          reason: ''
        }) : null;
        const reward = {
          ...half,
          base: point,
          got: point,
          bonus: 0,
          total: point,
          eventMult: paid && point > 0 ? evMult : 1,
          full: paid ? Math.floor(half.full / 2) : 0,
          daily: fresh.daily
        };
        setResult({
          outcome,
          reward,
          opened: null,
          saved: ok,
          who: null,
          level: game.level,
          loops,
          quick,
          facts,
          talk: null,
          replay: null,
          share: game.share,
          rankGain: ok ? levelGain.gain : null,
          replayRec: replayRec || null,
          auto: {
            tactics: game.auto.tactics,
            quick: !!game.auto.quick,
            paid,
            left: Math.max(0, ar.left - (ok && counted ? 1 : 0))
          }
        });
        onBgm && onBgm(cardBgmOf(save.bgm.top));
        onNavigate('CARD_TOP');
        setView('result');
        return;
      }
      if (game.share) {
        const facts = cardResultFacts(st, CARD_ME);
        const fresh = await freshCardSave();
        const evMult = Number.isFinite(game.eventMult) && game.eventMult > 1 ? game.eventMult : 1;
        const reward = {
          ...cardCpuReward(fresh.daily, CARD_SHARE_REWARD_LEVEL, outcome, facts, evMult),
          eventMult: evMult
        };
        const loops = cardCpuLoops(CARD_SHARE_REWARD_LEVEL, outcome, facts, evMult);
        const levelGain = typeof cardLevelEntries === 'function' ? await cardLevelEntries({
          kind: 'cpu',
          level: CARD_SHARE_REWARD_LEVEL,
          outcome,
          debug,
          event: evMult
        }) : {
          entries: []
        };
        const rankPoint = levelGain.gain && levelGain.gain.points || 0;
        const ok = await persist({
          point: save.point + reward.total + rankPoint,
          daily: reward.daily
        }, fresh.raw, levelGain.entries);
        if (ok && levelGain.gain && levelGain.gain.to > levelGain.gain.from && !debug) void cardRankPut(rank && rank.profile);
        let quick = null;
        if (ok && loops > 0 && onQuickLoops) {
          try {
            quick = await onQuickLoops(loops);
          } catch (_) {
            quick = null;
          }
        }
        if (ok && quick) await persist({
          daily: {
            ...reward.daily,
            quickLoops: (reward.daily.quickLoops || 0) + loops
          }
        }, {
          daily: reward.daily
        });
        const shareLog = cpuLogRef.current && cpuLogRef.current.id === game.key ? cpuLogRef.current : null;
        if (shareLog) cpuLogRef.current = null;
        const selfId = typeof ensureBreederId === 'function' ? await ensureBreederId().catch(() => null) : null;
        if (typeof selfId === 'string' && typeof cardShareReportUse === 'function') {
          const match = `share-${game.key}-${Date.now().toString(36)}`;
          const deckWon = outcome !== 'win';
          const replayRec = shareLog && typeof cardReplayFromCpu === 'function' ? cardReplayFromCpu(db, {
            id: `s${shareLog.id}`,
            at: Date.now(),
            myDeck: shareLog.decks[0],
            cpuDeck: shareLog.decks[1],
            seed: shareLog.seed,
            first: shareLog.first,
            history: shareLog.acts,
            foe: {
              name: game.share.name
            },
            outcome,
            reason: ''
          }) : null;
          void (async () => {
            const used = await cardShareReportUse({
              match,
              ownerId: game.share.ownerId,
              userId: selfId,
              kind: 'battle',
              deckWon,
              version: game.share.version
            });
            if (used !== 'ok' || !replayRec || typeof cardShareReplayPut !== 'function') return;
            const me = rank && rank.profile ? rank.profile : {};
            await cardShareReplayPut({
              match,
              ownerId: game.share.ownerId,
              userId: selfId,
              name: me.name || '',
              icon: me.icon || null,
              frame: me.frame || null,
              rec: replayRec,
              deckWon
            });
          })().catch(() => {});
        }
        setResult({
          outcome,
          reward,
          opened: null,
          saved: ok,
          who: null,
          level: game.level,
          loops,
          quick,
          facts,
          talk: null,
          replay: null,
          share: game.share,
          rankGain: ok ? levelGain.gain : null
        });
        onBgm && onBgm(cardBgmOf(save.bgm.top));
        onNavigate('CARD_TOP');
        setView('result');
        return;
      }
      const openExtra = [];
      if (openIdRef.current === game.key) {
        let raw = null;
        try {
          raw = await storeGet(CARD_CPU_OPEN_KEY, null);
        } catch (_) {
          raw = null;
        }
        const open = cardNormalizeCpuOpen(raw);
        if (!open || open.id !== game.key) {
          openIdRef.current = null;
          openRef.current = null;
          setNotice('この対戦は、ほかの画面で投了として数えました');
          onBgm && onBgm(cardBgmOf(save.bgm.top));
          onNavigate('CARD_TOP');
          setView('top');
          return;
        }
        openExtra.push({
          key: CARD_CPU_OPEN_KEY,
          next: null,
          before: raw
        });
      }
      const facts = cardResultFacts(st, CARD_ME);
      const fresh = await freshCardSave();
      const lifeMult = game.lifeUp && !game.demo ? CARD_LIFE_UP_MULT : 1;
      const evMult = !game.demo && Number.isFinite(game.eventMult) && game.eventMult > 1 ? game.eventMult : 1;
      const reward = {
        ...cardCpuReward(fresh.daily, game.level, outcome, facts, lifeMult * evMult),
        eventMult: evMult
      };
      const lifeEntry = lifeMult > 1 && reward.lifeUp === true && Number.isFinite(game.lifeSlot) ? await cardLifeRewardEntry(game.who, game.lifeSlot) : null;
      const loops = cardCpuLoops(game.level, outcome, facts, lifeMult * evMult);
      const rankable = !!(rank && rank.send) && !debug;
      const nextRecord = cardRecordAfter(fresh.record, {
        who: game.who,
        level: game.level,
        outcome,
        at: Date.now(),
        rankable
      });
      const nextUnlocked = outcome === 'win' ? cardUnlockAfterWin(fresh.unlocked, game.level) : fresh.unlocked;
      const opened = CARD_LEVEL_ORDER.find(lv => nextUnlocked[lv] && !fresh.unlocked[lv]) || null;
      const log = cpuLogRef.current;
      const replayRec = log && log.id === game.key ? cardReplayFromCpu(db, {
        id: `c${log.id}`,
        at: Date.now(),
        myDeck: log.decks[0],
        cpuDeck: log.decks[1],
        seed: log.seed,
        first: log.first,
        history: log.acts,
        foe: {
          name: log.foeName,
          who: game.who,
          deckName: log.deckName,
          style: log.style,
          styleName: log.styleName,
          ...(game.aiDeck ? {
            deckId: game.aiDeck.deckId,
            deckFrom: game.aiDeck.deckFrom
          } : {})
        },
        outcome,
        reason: '',
        level: game.level
      }) : null;
      if (log && log.id === game.key) cpuLogRef.current = null;
      const usedDeck = save.decks.decks.find(d => d.id === save.decks.active) || null;
      const usedMons = log && log.decks[0] ? log.decks[0].monsters : (st && st.players && st.players[CARD_ME] && st.players[CARD_ME].mons || []).map(m => m.no);
      const detailEntry = game.demo ? null : await cardRecordDetailEntry(fresh.record, d => cardRecordDetailAfter(d, {
        who: game.who,
        level: game.level,
        outcome,
        turns: facts.ownTurns,
        deck: usedDeck ? {
          id: usedDeck.id,
          name: usedDeck.name
        } : null,
        mons: usedMons,
        moves: cardRecordMovesOf(db, replayRec),
        today: cardTodayJst()
      }));
      const levelGain = !game.demo && typeof cardLevelEntries === 'function' ? await cardLevelEntries({
        kind: 'cpu',
        level: game.level,
        outcome,
        debug,
        mult: lifeMult,
        event: evMult
      }) : {
        entries: []
      };
      const rankPoint = levelGain.gain && levelGain.gain.points || 0;
      const ok = await persist({
        point: save.point + reward.total + rankPoint,
        daily: reward.daily,
        record: nextRecord,
        unlocked: nextUnlocked
      }, fresh.raw, [...openExtra, ...(detailEntry ? [detailEntry] : []), ...levelGain.entries, ...(lifeEntry ? [lifeEntry] : [])]);
      if (ok && lifeEntry) CARD_LIFE_REWARD_MEM.raw = lifeEntry.next;
      if (ok && openExtra.length) {
        openIdRef.current = null;
        openRef.current = null;
      }
      if (ok && game.rented && typeof cardShareReportUse === 'function') {
        const selfId = typeof ensureBreederId === 'function' ? await ensureBreederId().catch(() => null) : null;
        if (typeof selfId === 'string') void cardShareReportUse({
          match: `rent-${game.key}-${Date.now().toString(36)}`,
          ownerId: game.rented.ownerId,
          userId: selfId,
          kind: 'rent',
          version: game.rented.version
        });
      }
      if (ok && rankable) void cardRankSync(db, {
        record: nextRecord,
        collection: save.collection,
        profile: rank.profile
      });
      if (ok && !debug && levelGain.gain && levelGain.gain.to > levelGain.gain.from) void cardRankPut(rank && rank.profile);
      if (ok && outcome === 'win' && !debug) {
        try {
          const unlockEntry = assistantCostumeUnlockEntry(await storeGet(ASSISTANT_COSTUME_UNLOCKED_KEY, null), {
            who: game.who,
            level: game.level,
            outcome
          });
          if (unlockEntry && (await storeSet(unlockEntry.key, unlockEntry.next))) addAssistantCostumeUnlockedNow(unlockEntry.next);
        } catch (_) {}
      }
      let quick = null;
      if (loops > 0 && onQuickLoops) {
        try {
          quick = await onQuickLoops(loops);
        } catch (_) {
          quick = null;
        }
      }
      if (ok && quick) await persist({
        daily: {
          ...reward.daily,
          quickLoops: (reward.daily.quickLoops || 0) + loops
        }
      }, {
        daily: reward.daily
      }, [await cardRecordDetailEntry(nextRecord, d => ({
        ...d,
        quick: d.quick + loops
      }))]);
      const talkFacts = !game.demo && !game.pvp ? cardTalkAfterFacts(db, st, {
        cpu: CARD_CPU,
        outcome,
        level: game.level,
        comeback
      }) : null;
      let replayId = null;
      if (replayRec && (await cardReplaySave(replayRec))) replayId = replayRec.id;
      if (ok && !game.demo) cardLifeOnMatch({
        assistantId: game.who,
        won: outcome === 'win',
        at: Date.now()
      });
      if (ok && !game.demo && game.aiDeck && typeof cardAiDeckAfterMatch === 'function') void cardAiDeckAfterMatch(game.who);
      setResult({
        outcome,
        reward,
        opened,
        saved: ok,
        who: game.who,
        level: game.level,
        loops,
        quick,
        facts,
        talk: talkFacts,
        replay: replayId,
        rankGain: ok ? levelGain.gain : null,
        lifeUp: lifeMult > 1,
        aiDeck: game.aiDeck || null
      });
      onBgm && onBgm(cardBgmOf(save.bgm.top));
      onNavigate('CARD_TOP');
      setView('result');
    };
    if (game.intro) return React.createElement(CardVsIntro, {
      key: `vs-${game.key}`,
      db: db,
      intro: game.intro,
      meIcon: rank && typeof rank.renderMeIcon === 'function' ? rank.renderMeIcon() : null,
      onDone: () => setGame(g => g && g.key === game.key ? {
        ...g,
        intro: null
      } : g)
    });
    if (game.auto && game.auto.quick && game.share && !game.replay) return React.createElement(CardAutoQuick, {
      key: `quick-${game.key}`,
      db: db,
      game: game,
      onActLog: cpuLogRef.current && cpuLogRef.current.id === game.key ? cpuLogAct : null,
      onFinish: boardFinish
    });
    const tourMe = game.replay && game.replay.tour ? {
      name: game.replay.tour.me.name,
      icon: game.replay.tour.me.icon || null
    } : null;
    return React.createElement(CardBattleBoard, {
      key: game.key,
      db: db,
      game: game,
      onProgress: cpuOpenProgress,
      onActLog: cpuLogRef.current && cpuLogRef.current.id === game.key ? cpuLogAct : null,
      meProfile: tourMe || rank && rank.profile,
      meIcon: tourMe ? null : rank && typeof rank.renderMeIcon === 'function' ? rank.renderMeIcon() : null,
      quickRun: quickRun ? {
        loops: quickRun.loops,
        stopped: quickRun.stopped
      } : null,
      onFinish: boardFinish
    });
  }
  const allAssistants = typeof ASSISTANTS !== 'undefined' ? ASSISTANTS : [];
  const foes = (debug ? allAssistants.filter(a => cardFoeReleased(a.id)) : assistantsUnlockedFrom(seenStoryIds)).filter(a => CARD_AI_HABITS[a.id]);
  const activeDeck = save.decks.decks.find(d => d.id === save.decks.active) || save.decks.decks[0] || null;
  const deckIssues = activeDeck ? [...cardDeckProblems(db, activeDeck), ...cardDeckOwnProblems(db, activeDeck, save.collection)] : ['デッキがありません'];
  const deckUsable = cardDeckPickChoices(db, save.decks, save.collection).some(c => c.why.length === 0);
  const btn = 'mh-button min-h-[52px] w-full rounded-2xl font-black active:scale-[.98] disabled:opacity-40';
  const myName = rank && rank.profile && rank.profile.name || 'あなた';
  const vsMons = (st, side) => (st && st.players && st.players[side] && st.players[side].mons || []).map(m => m.no);
  const startTutorial = () => {
    setResult(null);
    const tst = cardTutorialGame(db);
    const mua = allAssistants.find(a => a.id === 'mua');
    const intro = {
      mode: 'tutorial',
      foe: {
        who: 'mua',
        name: mua ? mua.name : 'みゅあ',
        line: CARD_VS_TUTORIAL_LINE,
        monsters: vsMons(tst, CARD_CPU)
      },
      me: {
        name: '練習試合',
        monsters: vsMons(tst, CARD_ME)
      }
    };
    setGame({
      key: `tutorial-${Date.now()}`,
      st: tst,
      who: 'mua',
      level: 'easy',
      tutorial: true,
      intro
    });
    onBgm && onBgm(CARD_AI_BGM.mua);
    onNavigate('CARD_BATTLE');
  };
  const askShareDeck = (entry, level, back) => {
    Audio_.fgSe.tap();
    setDeckPick({
      next: 'cpu',
      pick: {
        who: entry.tactics.habit,
        level,
        share: entry
      },
      back
    });
    setView('deckPick');
  };
  const startBattle = (pick = foe, deck = activeDeck, opts = {}) => {
    const rented = opts && opts.rented ? opts.rented : null;
    const cup = opts && opts.cup ? opts.cup : null;
    const autoIn = opts && opts.auto && opts.auto.tactics && pick.share ? opts.auto : null;
    const issues = deck ? rented || cup ? cardDeckProblems(db, deck) : [...cardDeckProblems(db, deck), ...cardDeckOwnProblems(db, deck, save.collection)] : ['デッキがありません'];
    if (!deck || issues.length) {
      setNotice(issues.join('・'));
      return;
    }
    const activeDeck = deck;
    const share = pick.share || null;
    const aiPick = !share && !(opts && opts.cup) && cardGrowStyleOn() && typeof cardAssistantDeckPick === 'function' ? cardAssistantDeckPick(pick.who, Math.random, pick.level, {
      playerDeck: activeDeck
    }, typeof cardAiDeckNextId === 'function' ? cardAiDeckNextId(pick.who) : typeof cardAiDeckNextStyle === 'function' ? cardAiDeckNextStyle(pick.who) : null) : null;
    if (aiPick && typeof cardAiDeckNextDone === 'function') cardAiDeckNextDone(pick.who);
    if (aiPick && aiPick.wishFirst && typeof cardAiDeckWishFought === 'function') void Promise.resolve(cardAiDeckWishFought(pick.who, aiPick.name)).catch(() => {});
    const foeStyle = aiPick ? aiPick.styleId : null;
    const cpuDeck = share ? {
      monsters: share.deck.monsters.slice(),
      cards: share.deck.cards.slice(),
      sameBlood: cardShareSameBlood(db, share.deck)
    } : aiPick ? aiPick.deck : cardAiBuildDeck(db, pick.who, pick.level, Math.random, {
      playerDeck: activeDeck
    });
    const seed = cup ? cup.seed : (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
    const gameKey = cup ? `cup-${cup.matchId}-${Date.now().toString(36)}` : `${seed}`;
    const first = cup ? cup.first === cup.side ? CARD_ME : CARD_CPU : Math.random() < 0.5 ? CARD_ME : CARD_CPU;
    const assistant = share ? null : allAssistants.find(a => a.id === pick.who);
    let st = cardCreateGame(db, {
      decks: [{
        monsters: activeDeck.monsters,
        cards: activeDeck.cards
      }, cpuDeck],
      names: ['あなた', share ? share.name : assistant ? assistant.name : 'あいて'],
      seed,
      first
    });
    if (typeof window !== 'undefined' && typeof window.__mhCardScene === 'function') {
      try {
        st = window.__mhCardScene(cardClone(st)) || st;
      } catch (_) {}
    }
    setResult(null);
    const intro = share ? {
      mode: 'assistant',
      foe: {
        who: null,
        name: share.name,
        icon: share.icon,
        frame: share.frame,
        line: null,
        deckName: share.tactics.name || null,
        monsters: vsMons(st, CARD_CPU)
      },
      me: {
        name: myName,
        deckName: activeDeck.name || null,
        monsters: vsMons(st, CARD_ME)
      }
    } : {
      mode: 'assistant',
      foe: {
        who: pick.who,
        name: assistant ? assistant.name : 'あいて',
        line: aiPick && cardAiDeckVsLine(pick.who, aiPick) || (CARD_VS_LINES[pick.who] || {})[pick.level] || null,
        deckName: cardAssistantDeckName(db, cpuDeck, pick.who, pick.level),
        monsters: vsMons(st, CARD_CPU),
        ...(aiPick && aiPick.name ? {
          styleName: aiPick.name,
          styleId: aiPick.styleId,
          deckId: aiPick.deckId || aiPick.styleId,
          deckFrom: aiPick.deckFrom === 'past' ? 'past' : 'now'
        } : {})
      },
      me: {
        name: myName,
        deckName: activeDeck.name || null,
        monsters: vsMons(st, CARD_ME)
      }
    };
    const auto = autoIn ? {
      tactics: autoIn.tactics,
      level: typeof cardShareFightLevel === 'function' ? cardShareFightLevel(autoIn.tactics) : 'master',
      sameBlood: !!cardShareSameBlood(db, activeDeck),
      quick: !!autoIn.quick
    } : null;
    const lifeUp = !share && !cup && !auto && cardLifeAtCard(pick.who) && cardLifeRewardLeft(pick.who);
    const lifeSlot = lifeUp ? (cardLifeSlotNow() || {}).abs : null;
    setGame({
      key: gameKey,
      st,
      who: pick.who,
      level: pick.level,
      settings: save.settings,
      intro: auto && auto.quick ? null : intro,
      cpuSameBlood: !!cpuDeck.sameBlood,
      eventMult: cup ? 1 : cardEventBonusMult(),
      ...(lifeUp ? {
        lifeUp: true,
        lifeSlot
      } : {}),
      ...(aiPick ? {
        aiDeck: {
          style: aiPick.styleId,
          name: aiPick.name,
          team: intro.foe.deckName || null,
          deckId: aiPick.deckId || aiPick.styleId,
          deckFrom: aiPick.deckFrom === 'past' ? 'past' : 'now'
        }
      } : {}),
      ...(share ? {
        share
      } : {}),
      ...(cup ? {
        cup
      } : {}),
      ...(auto ? {
        auto
      } : {}),
      ...(rented ? {
        rented: {
          ownerId: rented.ownerId,
          version: rented.version,
          name: rented.owner
        }
      } : {})
    });
    const scene = typeof window !== 'undefined' && typeof window.__mhCardScene === 'function';
    cpuLogRef.current = scene ? null : {
      id: gameKey,
      style: foeStyle || 'normal',
      styleName: aiPick && aiPick.name || null,
      seed,
      first,
      decks: [{
        monsters: activeDeck.monsters,
        cards: activeDeck.cards
      }, cpuDeck],
      foeName: intro.foe.name,
      deckName: intro.foe.deckName || null,
      acts: []
    };
    if (!share) void writeCpuOpen({
      id: `${seed}`,
      who: pick.who,
      level: pick.level,
      rankable: !!(rank && rank.send) && !debug,
      at: Date.now(),
      beat: Date.now(),
      facts: cardResultFacts(st, CARD_ME)
    }, true);
    onBgm && onBgm(cardBgmOf(cardCpuPlaylistOf(save.cpuPlaylist, pick.who)));
    onNavigate('CARD_BATTLE');
  };
  startBattleRef.current = startBattle;
  const startRaidBattle = async (rc, deck) => {
    if (!rc || raidStartingRef.current) return;
    const issues = deck ? [...cardDeckProblems(db, deck), ...cardDeckOwnProblems(db, deck, save.collection)] : ['デッキがありません'];
    if (issues.length) {
      setNotice(issues.join('・'));
      setDeckPick({
        next: 'raid',
        pick: {
          who: 'raid',
          level: cardRaidTierOf(rc.tierIndex).level,
          raid: rc
        }
      });
      setView('deckPick');
      return;
    }
    raidStartingRef.current = true;
    try {
      let ok = false;
      try {
        ok = typeof rc.onStart === 'function' ? (await rc.onStart()) !== false : true;
      } catch (_) {
        ok = false;
      }
      if (!ok) {
        setNotice('きょうの挑戦の回数がありません');
        setRaid(null);
        setView('top');
        if (typeof rc.onClose === 'function') rc.onClose('noCount');
        return;
      }
      const tier = cardRaidTierOf(rc.tierIndex);
      const seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
      const cpuDeck = cardRaidBossDeck(db, rc.tierIndex, seed);
      const first = Math.random() < 0.5 ? CARD_ME : CARD_CPU;
      const bossName = rc.bossName || CARD_RAID_BOSS.name;
      const st = cardRaidPrepareGame(cardCreateGame(db, {
        decks: [{
          monsters: deck.monsters,
          cards: deck.cards
        }, cpuDeck],
        names: ['あなた', bossName],
        seed,
        first
      }), rc.tierIndex, CARD_CPU);
      setResult(null);
      setRaidDone(null);
      const intro = {
        mode: 'assistant',
        foe: {
          who: null,
          name: bossName,
          icon: null,
          frame: null,
          raidBoss: true,
          line: null,
          deckName: CARD_RAID_BOSS.deckName,
          monsters: vsMons(st, CARD_CPU)
        },
        me: {
          name: myName,
          deckName: deck.name || null,
          monsters: vsMons(st, CARD_ME)
        }
      };
      setGame({
        key: `raid-${seed}`,
        st,
        who: 'raid',
        level: tier.level,
        settings: save.settings,
        intro,
        raid: {
          tier: Math.max(0, Math.floor(Number(rc.tierIndex) || 0)),
          tierName: rc.tierName || '',
          bossName,
          run: rc
        }
      });
      onBgm && onBgm(typeof XMAS_RAID_BATTLE_BGM_TRACK === 'string' && BGM_TRACK_BY_ID[XMAS_RAID_BATTLE_BGM_TRACK] ? XMAS_RAID_BATTLE_BGM_TRACK : cardBgmOf(cardCpuPlaylistOf(save.cpuPlaylist, 'kyuko')));
      onNavigate('CARD_BATTLE');
    } finally {
      raidStartingRef.current = false;
    }
  };
  if (view === 'starter-open' && starterOpen) {
    const needTutorial = !save.tutorial.done && !save.tutorial.skipped;
    return React.createElement(CardPackOpen, {
      db: db,
      result: {
        ...starterOpen,
        doneLabel: raid ? 'ボスに挑む' : needTutorial ? '練習試合へ' : 'トップへ戻る'
      },
      onDone: () => {
        setStarterOpen(null);
        if (raid) {
          setDeckPick({
            next: 'raid',
            pick: {
              who: 'raid',
              level: cardRaidTierOf(raid.tierIndex).level,
              raid
            }
          });
          setView('deckPick');
          return;
        }
        setView('top');
        if (needTutorial) startTutorial();
      }
    });
  }
  if (view === 'starter') {
    const kits = Object.values(db.starters);
    const pick = kitPick ? db.starters[kitPick] : null;
    return React.createElement("div", {
      "data-mh-screen": true,
      "data-card-top": "starter",
      className: SCREEN_SHELL_CLASS
    }, React.createElement(ScreenHead, {
      title: "スターターを選ぶ",
      accent: "text-amber-200",
      onBack: save.starter ? () => setView('top') : raid ? () => {
        const rc = raid;
        setRaid(null);
        setView('top');
        if (typeof rc.onClose === 'function') rc.onClose('back');
      } : onExit,
      note: "最初の1つは無料。選ばなかった2つは、あとでビートPで買えます"
    }), React.createElement("div", {
      className: `${SCREEN_LIST_CLASS} space-y-2 pb-4`
    }, kits.map(k => React.createElement("div", {
      key: k.id,
      className: "relative"
    }, React.createElement("button", {
      type: "button",
      "data-card-kit": k.id,
      onClick: () => {
        Audio_.fgSe.tap();
        setKitPick(k.id);
      },
      className: `w-full rounded-2xl border-2 p-2 text-left ${kitPick === k.id ? 'border-amber-300 bg-amber-500/15' : 'border-white/10 bg-slate-900/70'}`
    }, React.createElement("div", {
      className: "pr-[84px] text-[15px] font-black text-white"
    }, k.name), React.createElement("div", {
      className: "mt-1 flex gap-1.5"
    }, k.monsters.map(no => React.createElement("img", {
      key: no,
      src: CARD_IMG(cardMonsterOf(db, no).img),
      alt: cardMonsterOf(db, no).name,
      className: "w-[27%] rounded-md"
    }))), React.createElement("div", {
      className: "mt-1 text-[12px] font-bold text-slate-300"
    }, k.monsters.map(no => cardMonsterOf(db, no).name).join('・'), " と技カード50枚")), React.createElement("button", {
      type: "button",
      "data-card-kit-contents": k.id,
      onClick: () => {
        Audio_.fgSe.tap();
        setKitView(k);
      },
      className: "absolute right-2 top-2 min-h-[30px] rounded-lg border border-sky-300/60 bg-sky-900/70 px-2 text-[11px] font-black text-sky-100 active:scale-95"
    }, "中身を見る")))), React.createElement("div", {
      className: SCREEN_FOOTER_CLASS
    }, React.createElement("button", {
      type: "button",
      disabled: !pick,
      className: `${btn} mh-button-primary`,
      onClick: async () => {
        const g = cardGrantStarter(db, save, kitPick, Date.now());
        if (!g) {
          setNotice('スターターはもう受け取っています');
          setView('top');
          return;
        }
        const before = save.collection;
        const ok = await persist(g);
        setNotice(ok ? `「${pick.name}」を受け取りました。ビートP${CARD_STARTER_POINT}もいっしょに！` : '保存できませんでした。もう1度お試しください');
        if (ok) {
          setStarterOpen(cardStarterOpenResult(db, kitPick, before, false));
          setView('starter-open');
        }
      }
    }, pick ? `「${pick.name}」にする` : 'キットを選んでください')), kitView && React.createElement(CardStarterContents, {
      db: db,
      kit: kitView,
      collection: false,
      onClose: () => setKitView(null)
    }));
  }
  if (view === 'mode') {
    return React.createElement("div", {
      "data-mh-screen": true,
      "data-card-top": "mode",
      className: "mhms-stage relative flex h-full min-h-0 flex-1 flex-col overflow-hidden p-4 text-white"
    }, React.createElement(RhythmModeSelectStage, {
      notes: false
    }), React.createElement("div", {
      className: "relative z-10"
    }, React.createElement(ScreenHead, {
      title: "対戦",
      accent: "text-amber-200",
      onBack: () => setView('top'),
      note: "だれと戦うかを選びます"
    })), shareGuide && topAssistant && React.createElement("div", {
      "data-card-share-guide": true,
      className: "relative z-10 mb-2 flex items-start gap-2 rounded-2xl border border-amber-300/60 bg-slate-950/85 p-2.5"
    }, topAssistant.image && React.createElement("img", {
      src: topAssistant.image,
      alt: "",
      "aria-hidden": "true",
      className: "h-14 w-14 shrink-0 rounded-xl object-cover object-top"
    }), React.createElement("span", {
      className: "min-w-0 flex-1"
    }, React.createElement("b", {
      className: "block text-[12px] font-black text-amber-200"
    }, topAssistant.name), React.createElement("span", {
      className: "block text-[12px] font-bold leading-snug text-white",
      style: JA_WRAP_STYLE
    }, jaWrap('「フリー対戦」では、助手のほかに、ほかのブリーダーが登録したデッキとも戦えるようになったよ。「デッキ登録」で自分のデッキを登録して、戦術カードで戦い方を組んでみてね!')), React.createElement("button", {
      type: "button",
      "data-card-share-guide-close": true,
      onClick: closeShareGuide,
      className: "mt-1.5 rounded-lg bg-amber-400 px-3 py-1 text-[12px] font-black text-slate-950"
    }, "分かった"))), React.createElement("div", {
      className: `${SCREEN_LIST_CLASS} relative z-[1] flex flex-col space-y-3 pb-4 landscape:grid landscape:grid-cols-2 landscape:auto-rows-max landscape:content-start landscape:gap-2 landscape:space-y-0 landscape:pb-1`
    }, React.createElement("div", {
      "aria-hidden": "true",
      className: "flex-1 landscape:hidden"
    }), React.createElement("button", {
      type: "button",
      "data-card-mode-assistant": true,
      className: "mhms-card mhms-in flex min-h-[112px] w-full flex-col items-start justify-center gap-2 landscape:min-h-[84px] landscape:gap-1 bg-gradient-to-br from-orange-200 via-orange-400 to-rose-500 px-4 py-3 text-left text-slate-950 landscape:px-3 landscape:py-2 active:scale-[.98]",
      onClick: () => {
        Audio_.fgSe.tap();
        setView('foe');
      }
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "mhms-mark"
    }, "ASSISTANT"), React.createElement("span", {
      className: "relative flex items-center gap-2"
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "text-3xl leading-none landscape:text-2xl"
    }, "⚔️"), React.createElement("span", null, React.createElement("b", {
      className: "block text-[22px] font-black italic leading-tight landscape:text-[17px]"
    }, shareForm ? 'フリー対戦' : '助手と対戦'), React.createElement("small", {
      className: "block text-[11px] font-black text-slate-900/80"
    }, shareForm ? '助手や、ほかのブリーダーのデッキと戦う' : '助手のみんなと戦う・強さは5段'))), React.createElement("span", {
      "aria-hidden": "true",
      className: "relative flex -space-x-2"
    }, assistantsUnlockedFrom(seenStoryIds).filter(x => CARD_AI_HABITS[x.id]).map(x => React.createElement("img", {
      key: x.id,
      src: assistantFaceImage(x, 'normal'),
      alt: "",
      className: "h-8 w-8 rounded-full border-2 landscape:h-6 landscape:w-6 border-white/80 bg-slate-900 object-cover object-top shadow"
    })))), React.createElement("button", {
      type: "button",
      "data-card-mode-multi": true,
      disabled: !(debug || cardPvpOpen()),
      onClick: () => {
        Audio_.fgSe.tap();
        setView('pvp');
      },
      className: "mhms-card mhms-in flex min-h-[112px] w-full flex-col items-start justify-center gap-2 landscape:min-h-[84px] landscape:gap-1 bg-gradient-to-br from-sky-200 via-sky-400 to-indigo-500 px-4 py-3 text-left text-slate-950 landscape:px-3 landscape:py-2 active:scale-[.98] disabled:opacity-50",
      style: {
        animationDelay: '60ms'
      }
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "mhms-mark"
    }, "MULTI"), React.createElement("span", {
      className: "relative flex items-center gap-2"
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "text-3xl leading-none landscape:text-2xl"
    }, "🎮"), React.createElement("span", null, React.createElement("b", {
      className: "block text-[22px] font-black italic leading-tight landscape:text-[17px]"
    }, "マルチ対戦"), React.createElement("small", {
      className: "block text-[11px] font-black text-slate-900/80"
    }, "ブリーダーどうしで戦う"))), !cardPvpOpen() && React.createElement("span", {
      className: "relative rounded-full bg-slate-950/70 px-2 py-0.5 text-[11px] font-black text-white"
    }, debug ? '作っている途中(デバッグ)' : '準備中')), typeof CardTacticsScreen === 'function' && shareForm && React.createElement("button", {
      type: "button",
      "data-card-mode-tactics": true,
      onClick: () => {
        Audio_.fgSe.tap();
        setTacticsBack('mode');
        setView('tactics');
      },
      className: "mhms-card mhms-in flex min-h-[112px] w-full flex-col items-start justify-center gap-2 landscape:min-h-[84px] landscape:gap-1 bg-gradient-to-br from-amber-200 via-amber-400 to-orange-600 px-4 py-3 text-left text-slate-950 landscape:px-3 landscape:py-2 active:scale-[.98]"
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "mhms-mark"
    }, "DECKS"), React.createElement("span", {
      className: "relative flex items-center gap-2"
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "text-3xl leading-none landscape:text-2xl"
    }, "🗂️"), React.createElement("span", null, React.createElement("b", {
      className: "block text-[22px] font-black italic leading-tight landscape:text-[17px]"
    }, "デッキ登録"), React.createElement("small", {
      className: "block text-[11px] font-black text-slate-900/80"
    }, "デッキを登録する・戦術カードを組む・引く"))), !cardShareOpen() && React.createElement("span", {
      className: "relative rounded-full bg-slate-950/70 px-2 py-0.5 text-[11px] font-black text-white"
    }, "作っている途中(デバッグ)")), typeof CardTournament === 'function' && shareForm && debug && React.createElement("button", {
      type: "button",
      "data-card-mode-tour": true,
      onClick: () => {
        Audio_.fgSe.tap();
        setView('tour');
      },
      className: "mhms-card mhms-in flex min-h-[112px] w-full flex-col items-start justify-center gap-2 landscape:min-h-[84px] landscape:gap-1 bg-gradient-to-br from-yellow-100 via-yellow-300 to-amber-500 px-4 py-3 text-left text-slate-950 landscape:px-3 landscape:py-2 active:scale-[.98]"
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "mhms-mark"
    }, "CUP"), React.createElement("span", {
      className: "relative flex items-center gap-2"
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "text-3xl leading-none landscape:text-2xl"
    }, "🏆"), React.createElement("span", null, React.createElement("b", {
      className: "block text-[22px] font-black italic leading-tight landscape:text-[17px]"
    }, "大会"), React.createElement("small", {
      className: "block text-[11px] font-black text-slate-900/80"
    }, "登録したデッキで出る・毎日自動で対戦"))), React.createElement("span", {
      className: "relative rounded-full bg-slate-950/70 px-2 py-0.5 text-[11px] font-black text-white"
    }, "デバッグ")), typeof CardCup === 'function' && shareForm && (debug || cardCupOpen()) && React.createElement("button", {
      type: "button",
      "data-card-mode-cup": true,
      onClick: () => {
        Audio_.fgSe.tap();
        setView('cup');
      },
      className: "mhms-card mhms-in flex min-h-[112px] w-full flex-col items-start justify-center gap-2 landscape:min-h-[84px] landscape:gap-1 bg-gradient-to-br from-lime-100 via-emerald-300 to-teal-500 px-4 py-3 text-left text-slate-950 landscape:px-3 landscape:py-2 active:scale-[.98]"
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "mhms-mark"
    }, "MY CUP"), React.createElement("span", {
      className: "relative flex items-center gap-2"
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "text-3xl leading-none landscape:text-2xl"
    }, "🎌"), React.createElement("span", null, React.createElement("b", {
      className: "block text-[22px] font-black italic leading-tight landscape:text-[17px]"
    }, "個人杯"), React.createElement("small", {
      className: "block text-[11px] font-black text-slate-900/80"
    }, "自分で大会を開く・仲間の大会に出る"))), !cardCupOpen() && React.createElement("span", {
      className: "relative rounded-full bg-slate-950/70 px-2 py-0.5 text-[11px] font-black text-white"
    }, "作っている途中(デバッグ)")), React.createElement("div", {
      "aria-hidden": "true",
      className: "flex-1 landscape:hidden"
    })));
  }
  const tacticsBackTo = () => {
    if (tacticsBack === 'exit') {
      setTacticsBack('mode');
      setView('top');
      onExit();
      return;
    }
    setView(tacticsBack);
    setTacticsBack('mode');
  };
  if (view === 'tactics' && typeof CardDeckRegister === 'function') {
    return React.createElement(CardDeckRegister, {
      db: db,
      decks: save.decks,
      collection: save.collection,
      frame: rank && rank.profile && rank.profile.frame || null,
      onBack: tacticsBackTo,
      onOpenList: typeof CardTacticsScreen === 'function' ? () => setView('tacticsList') : null,
      onOpenMarket: onOpenMarket ? () => {
        setNotice('');
        onOpenMarket();
      } : null,
      onOpenReplays: typeof CardDeckReplays === 'function' ? () => setView('deckReplays') : null
    });
  }
  if (view === 'deckReplays' && typeof CardDeckReplays === 'function') {
    return React.createElement(CardDeckReplays, {
      onBack: () => setView('tactics'),
      onOpenDeck: openDeckReplay,
      onOpenTour: (id, title) => openTourReplay(id, {
        title,
        back: 'deckReplays'
      }),
      known: new Set(assistantsUnlockedFrom(seenStoryIds).map(x => x.id))
    });
  }
  if (view === 'tacticsList' && typeof CardTacticsScreen === 'function') {
    return React.createElement(CardTacticsScreen, {
      db: db,
      decks: save.decks,
      point: save.point,
      onBack: () => setView('tactics'),
      listOnly: true,
      onPay: async (cost, entries) => save.point >= cost ? persist({
        point: save.point - cost
      }, {}, entries) : false
    });
  }
  if (view === 'share' && typeof CardDeckShare === 'function') {
    return React.createElement(CardDeckShare, {
      db: db,
      decks: save.decks,
      collection: save.collection,
      frame: rank && rank.profile && rank.profile.frame || null,
      onBack: () => setView('mode'),
      unlocked: save.unlocked,
      debug: debug,
      onFight: (e, lv) => askShareDeck(e, lv, 'share'),
      onOpenTactics: typeof CardTacticsScreen === 'function' && (debug || cardTacticsOpen()) ? () => {
        setTacticsBack('share');
        setView('tactics');
      } : null
    });
  }
  if (view === 'tour' && typeof CardTournament === 'function') {
    const creditTour = async (tour, reward) => {
      const raw = await storeGet(CARD_TOUR_CLAIMED_KEY, null);
      const claimed = cardTourNormalizeClaimed(raw);
      if (!claimed) return false;
      if (claimed.some(c => c.id === tour.id)) return true;
      return persist({
        point: save.point + reward.point
      }, {}, [{
        key: CARD_TOUR_CLAIMED_KEY,
        before: raw,
        next: [...claimed, {
          id: tour.id,
          ...reward,
          at: Date.now()
        }].slice(-100)
      }]);
    };
    return React.createElement(CardTournament, {
      initialTour: tourHome,
      initialTab: tourTab,
      onBack: () => {
        if (tourHome) {
          setTourHome(null);
          setTourTab(null);
          onExit();
        } else setView('mode');
      },
      onOpenRegister: typeof CardDeckRegister === 'function' ? () => {
        setTacticsBack('tour');
        setView('tactics');
      } : null,
      onCredit: creditTour,
      onOpenReplay: openTourReplay,
      onSample: debug ? openTourSample : null,
      knownAssistants: new Set(assistantsUnlockedFrom(seenStoryIds).map(x => x.id))
    });
  }
  if (view === 'cup' && typeof CardCup === 'function') {
    const openCupReplay = async (id, title, owner = null) => {
      if (!db || typeof cardTourRpc !== 'function' || typeof cardReplayFromTour !== 'function') return false;
      const row = (typeof cardCupRpcSoft === 'function' ? await cardCupRpcSoft('card_cup_match_for', {
        p_id: id,
        p_owner: owner || ''
      }) : null) || (await cardTourRpc('card_cup_match', {
        p_id: id
      }));
      const rec = row && typeof row === 'object' ? cardReplayFromTour(db, row, {
        known: new Set(assistantsUnlockedFrom(seenStoryIds).map(x => x.id)),
        title
      }) : null;
      const g = rec ? cardReplayGameOf(db, rec) : null;
      if (!g) {
        setNotice('この試合は見返せません');
        return false;
      }
      setGame({
        ...g,
        settings: save ? save.settings : undefined,
        replay: {
          ...g.replay,
          back: 'cup'
        }
      });
      onNavigate('CARD_BATTLE');
      return true;
    };
    const playCupLive = async m => {
      if (!db || typeof cardTourRpc !== 'function' || typeof cardShareOwnerKey !== 'function') return;
      const selfId = typeof ensureBreederId === 'function' ? await ensureBreederId().catch(() => null) : null;
      const key = await cardShareOwnerKey(false);
      const r = selfId && key ? await cardTourRpc('card_cup_live_match', {
        p_match: m.id,
        p_owner: selfId,
        p_key: key
      }) : null;
      if (!r || r.side !== 0 && r.side !== 1 || r.winner === 0 || r.winner === 1) {
        setNotice('この試合には入れません');
        return;
      }
      const mine = r.side === 0 ? r.a_side : r.b_side,
        foe = r.side === 0 ? r.b_side : r.a_side;
      const foeHere = r.side === 0 ? r.checkin_b : r.checkin_a;
      const foeJoined = !!(r.side === 0 ? r.join_b : r.join_a);
      const readyAt = Date.parse(r.ready_at) || 0;
      const foeLate = !foeJoined && readyAt > 0 && Date.now() >= readyAt + 2 * 60000;
      if (foeHere && !foeLate) {
        if (typeof CARD_PVP === 'undefined' || !r.room || !mine || !mine.deck) {
          setNotice('部屋に入れませんでした');
          return;
        }
        const me = rank && rank.profile ? rank.profile : {};
        const ok = CARD_PVP.cup(r.room, {
          name: me.name || myName,
          icon: me.icon || '🙂',
          frame: me.frame || null
        }, {
          ...mine.deck,
          name: mine.tactics && mine.tactics.name || ''
        }, {
          matchId: r.id,
          cupId: r.cup_id,
          side: r.side,
          selfId
        });
        if (!ok) {
          setNotice('部屋に入れませんでした');
          return;
        }
        setView('pvp');
        return;
      }
      if (!mine || !mine.deck || !foe || !foe.deck) {
        setNotice('デッキの写しが読めませんでした');
        return;
      }
      const tactics = foe.tactics && typeof foe.tactics === 'object' ? foe.tactics : {};
      const share = {
        name: (typeof cardCupText === 'function' ? cardCupText(foe.name, 40) : String(foe.name || '').slice(0, 40)) || 'ブリーダー',
        icon: foe.icon || null,
        frame: null,
        deck: foe.deck,
        tactics: {
          ...tactics,
          name: tactics.name || null
        }
      };
      startBattle({
        who: tactics.habit || 'mua',
        level: 'normal',
        share
      }, mine.deck, {
        cup: {
          matchId: r.id,
          cupId: r.cup_id,
          side: r.side,
          seed: r.seed,
          first: r.first,
          selfId
        }
      });
    };
    return React.createElement(React.Fragment, null, React.createElement(CardCup, {
      onBack: () => {
        setCupOpenId(null);
        setView('mode');
      },
      initialCup: cupOpenId,
      onCupChange: setCupOpenId,
      onOpenReplay: openCupReplay,
      onPlayLive: playCupLive,
      getAdapters: debug || typeof cardCupPrizeOpen === 'function' && cardCupPrizeOpen() ? cupAdapters : null,
      onOpenRegister: typeof CardDeckRegister === 'function' ? () => {
        setTacticsBack('cup');
        setView('tactics');
      } : null
    }), notice && React.createElement("div", {
      "data-card-cup-toast": true,
      className: "pointer-events-none fixed inset-x-0 bottom-24 z-[60] mx-auto w-fit max-w-[92vw] rounded-full bg-slate-950/95 px-4 py-2 text-[13px] font-black text-amber-100 shadow-lg",
      style: JA_WRAP_STYLE
    }, jaWrap(notice)));
  }
  if (view === 'raidResult' && raidDone) {
    const r = raidDone;
    const close = () => {
      const rc = raid;
      setRaid(null);
      setRaidDone(null);
      setView('top');
      if (rc && typeof rc.onClose === 'function') rc.onClose('done');
    };
    const sending = r.sent === null;
    return React.createElement("div", {
      "data-mh-screen": true,
      "data-card-raid-result": true,
      className: SCREEN_SHELL_CLASS
    }, React.createElement(ScreenHead, {
      title: "レイドバトルの結果",
      accent: "text-red-200",
      onBack: sending ? null : close
    }), React.createElement("div", {
      className: `${SCREEN_LIST_CLASS} space-y-3 pb-4`
    }, React.createElement(CardResultBanner, {
      title: r.outcome === 'win' ? '勝ちました！' : r.outcome === 'resign' ? '投了しました' : '負けました',
      sub: r.outcome === 'win' ? 'YOU WIN' : r.outcome === 'resign' ? 'SURRENDER' : 'YOU LOSE',
      tone: r.outcome === 'win' ? 'win' : 'lose'
    }), React.createElement("div", {
      className: "rounded-2xl border-2 border-[#fde047] bg-[#fde047]/10 p-4 text-center"
    }, React.createElement("div", {
      className: "text-[13px] font-black text-white"
    }, r.bossName, r.tierName ? `(${r.tierName})` : ''), Array.isArray(r.bossMons) && r.bossMons.length > 0 && React.createElement("div", {
      "data-card-raid-boss-cards": true,
      className: "mx-auto mt-2 grid max-w-[300px] grid-cols-3 gap-2"
    }, r.bossMons.slice(0, 3).map((no, i) => {
      const m = cardMonsterOf(db, no);
      return React.createElement("img", {
        key: `${no}-${i}`,
        src: CARD_IMG(m ? m.img : no),
        alt: m ? m.name : '',
        className: "aspect-[5/7] w-full rounded-lg object-cover"
      });
    })), React.createElement("div", {
      className: "mt-3 text-[11px] font-bold text-slate-300"
    }, "レイドへ与えたダメージ"), React.createElement("div", {
      "data-card-raid-damage": true,
      className: "text-[40px] font-black leading-tight text-amber-200 tabular-nums"
    }, r.damage.toLocaleString()), React.createElement("div", {
      className: "mt-3 grid grid-cols-3 gap-2"
    }, [['ダメージ', React.createElement("b", {
      key: "d",
      "data-card-raid-dealt": true
    }, r.dealt, " / ", r.lifeMax)], ['倒した数', `${r.kos}体`], ['自分の番', `${r.turns}回`]].map(([k, v]) => React.createElement("div", {
      key: k,
      className: "rounded-xl border border-white/15 bg-black/30 px-1 py-2"
    }, React.createElement("div", {
      className: "text-[11px] font-bold text-slate-400",
      style: JA_LABEL_STYLE
    }, k), React.createElement("div", {
      className: "mt-1 whitespace-nowrap text-[16px] font-black text-white tabular-nums"
    }, v))))), React.createElement("div", {
      "data-card-raid-sent": true,
      className: "text-center text-[11px] font-bold text-slate-400",
      style: JA_LABEL_STYLE
    }, jaWrap(sending ? 'レイドへ送っています…' : r.debug ? 'デバッグの試しなので、レイドへは送っていません' : r.sent && r.sent.ok ? 'レイドへ送りました' : '送れませんでした。通信のよい所でレイド画面を開き直してください'))), React.createElement("div", {
      className: SCREEN_FOOTER_CLASS
    }, React.createElement(PlateButton, {
      wide: true,
      "data-card-raid-close": true,
      disabled: sending,
      onClick: () => {
        Audio_.fgSe.tap();
        close();
      }
    }, "レイドへ戻る")));
  }
  if (view === 'deckPick' && deckPick) {
    const toPvp = deckPick.next === 'pvp';
    const sharePick = !!(deckPick.pick && deckPick.pick.share);
    return React.createElement(React.Fragment, null, React.createElement(CardDeckPick, {
      db: db,
      decks: save.decks,
      collection: save.collection,
      note: deckPick.next === 'raid' ? 'レイドのボスと戦うと、挑戦の回数を1回使います' : '選んだデッキは次の対戦でも使います',
      onBack: () => {
        const back = deckPick.back;
        const rc = deckPick.next === 'raid' ? deckPick.pick.raid : null;
        setDeckPick(null);
        if (rc) {
          setRaid(null);
          setView('top');
          if (typeof rc.onClose === 'function') rc.onClose('back');
          return;
        }
        if (toPvp && CARD_PVP_NEXT.take()) {
          setView('pvp');
          return;
        }
        setView(toPvp ? 'mode' : back || 'foe');
      },
      allowRented: !toPvp && !sharePick && deckPick.next !== 'raid',
      rentTab: shareForm && !toPvp && !sharePick && deckPick.next !== 'raid',
      auto: sharePick && typeof cardTacticsAutoOf === 'function' ? {
        on: shareAuto,
        onChange: setShareAuto,
        left: autoLeft,
        info: autoInfo,
        quick: shareQuick,
        extraLeft: autoExtraLeft,
        tickets: Number.isInteger(sessionTickets) ? sessionTickets : null,
        ticketNote: autoTicketNote,
        onExtra: typeof onUseSessionTicket === 'function' && typeof cardAutoRewardAddExtra === 'function' ? () => {
          setAutoTicketNote('');
          setAutoTicketAsk(true);
        } : null,
        onQuick: typeof cardShareAutoFinish === 'function' ? setShareQuick : null
      } : null,
      onPick: async c => {
        if (c.kind === 'rent') {
          const next = deckPick;
          setDeckPick(null);
          if (next.next !== 'pvp') startBattle(next.pick, c.deck, {
            rented: c
          });
          return;
        }
        const deck = save.decks.decks.find(d => d.id === c.id);
        if (!deck) return;
        if (save.decks.active !== deck.id) {
          const ok = await persist({
            decks: {
              ...save.decks,
              active: deck.id
            }
          });
          if (!ok) {
            setNotice('保存できませんでした');
            return;
          }
        }
        const autoT = sharePick && shareAuto && typeof cardTacticsAutoOf === 'function' ? await cardTacticsAutoOf(db, deck).catch(() => null) : null;
        if (sharePick && shareAuto && !autoT) {
          setNotice('戦術カードを読めませんでした');
          return;
        }
        const next = deckPick;
        setDeckPick(null);
        if (next.next === 'pvp') {
          setView('pvp');
          return;
        }
        if (next.next === 'raid') {
          void startRaidBattle(next.pick.raid, deck);
          return;
        }
        startBattle(next.pick, deck, autoT ? {
          auto: {
            tactics: autoT,
            quick: shareQuick && typeof cardShareAutoFinish === 'function'
          }
        } : {});
      }
    }), autoTicketSheet);
  }
  if (view === 'pvp') {
    const pvpReward = async r => {
      const pvpEv = typeof CARD_PVP !== 'undefined' && CARD_PVP.get().cup ? 1 : cardEventBonusMult();
      const base0 = cardPvpReward(r.reward, r.facts);
      const base = {
        ...base0,
        point: cardEventBonusApply(base0.point, pvpEv),
        loops: cardEventBonusApply(base0.loops, pvpEv),
        eventMult: base0.point > 0 || base0.loops > 0 ? pvpEv : 1
      };
      const fresh = await freshCardSave();
      const daily = fresh.daily;
      const record = fresh.record;
      const win = r.outcome === 'win';
      const bonus = r.reward === 'win' && base.point > 0 && !daily.firstWin ? CARD_FIRST_WIN_BONUS : 0;
      const got = {
        ...base,
        point: base.point + bonus,
        bonus
      };
      const levelGain = typeof cardLevelEntries === 'function' && (r.reward === 'win' || r.reward === 'lose') ? await cardLevelEntries({
        kind: 'pvp',
        outcome: r.reward,
        debug,
        event: pvpEv
      }) : {
        entries: []
      };
      const rankPoint = levelGain.gain && levelGain.gain.points || 0;
      const ok = await persist({
        point: save.point + got.point + rankPoint,
        daily: {
          ...daily,
          pvpPoint: daily.pvpPoint + got.point,
          firstWin: daily.firstWin || bonus > 0
        },
        record: {
          ...record,
          pvp: {
            win: record.pvp.win + (win ? 1 : 0),
            lose: record.pvp.lose + (win ? 0 : 1)
          }
        }
      }, fresh.raw, levelGain.entries);
      let quick = null;
      if (ok && got.loops > 0 && onQuickLoops) {
        try {
          quick = await onQuickLoops(got.loops);
        } catch (_) {
          quick = null;
        }
      }
      if (ok && quick) await persist({
        daily: {
          ...daily,
          pvpPoint: daily.pvpPoint + got.point,
          firstWin: daily.firstWin || bonus > 0,
          quickLoops: (daily.quickLoops || 0) + got.loops
        }
      }, {
        daily: {
          ...daily,
          pvpPoint: daily.pvpPoint + got.point,
          firstWin: daily.firstWin || bonus > 0
        }
      }, [await cardRecordDetailEntry(record, d => ({
        ...d,
        quick: d.quick + got.loops
      }))]);
      if (ok && !debug && levelGain.gain && levelGain.gain.to > levelGain.gain.from) void cardRankPut(rank && rank.profile);
      return {
        ...got,
        saved: ok,
        quick,
        rankGain: ok ? levelGain.gain : null
      };
    };
    const pvpBackTo = () => typeof CARD_PVP !== 'undefined' && CARD_PVP.get().cup ? 'cup' : 'mode';
    return React.createElement(CardPvpLobby, {
      onOpenReplay: id => {
        void openReplay(id, 'pvp');
      },
      replayHas: cardReplayHas,
      meIcon: rank && typeof rank.renderMeIcon === 'function' ? rank.renderMeIcon() : null,
      meFrame: rank && rank.profile && rank.profile.frame || null,
      deck: activeDeck,
      deckIssues: deckIssues,
      onBack: wasCup => setView(wasCup === true ? 'cup' : pvpBackTo()),
      onStepAway: () => setView(pvpBackTo()),
      onPickDeck: () => {
        setDeckPick({
          next: 'pvp'
        });
        setView('deckPick');
      },
      onReward: pvpReward,
      assistant: topAssistant,
      point: save.point,
      onAssistant: () => setView('foe'),
      rankSend: !!(rank && rank.send) && !debug,
      onStart: g => {
        setResult(null);
        const pv = g.pvp || {};
        const intro = {
          mode: 'pvp',
          foe: {
            name: pv.name || 'あいて',
            icon: pv.icon || '🙂',
            frame: pv.frame || null,
            deckName: pv.deckName || null,
            monsters: vsMons(g.st, CARD_CPU)
          },
          me: {
            name: myName,
            deckName: activeDeck && activeDeck.name || null,
            monsters: vsMons(g.st, CARD_ME)
          }
        };
        setGame({
          ...g,
          settings: save.settings,
          intro
        });
        onBgm && onBgm(cardBgmOf(save.bgm.pvp) || null);
        onNavigate('CARD_BATTLE');
      }
    });
  }
  const foeTabs = shareForm ? React.createElement("div", {
    "data-card-foe-tabs": true,
    className: "mb-2 flex shrink-0 gap-1.5",
    role: "tablist"
  }, [['assistant', '助手'], ['breeder', 'ほかのブリーダー']].map(([id, label]) => React.createElement("button", {
    key: id,
    type: "button",
    role: "tab",
    "aria-selected": foeTab === id,
    "data-card-foe-tab": id,
    onClick: () => {
      Audio_.fgSe.tap();
      setFoeTab(id);
    },
    className: `flex-1 rounded-xl py-2 text-[13px] font-black ${foeTab === id ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200'}`
  }, label))) : null;
  if (view === 'foe' && shareForm && foeTab === 'breeder' && typeof CardDeckShare === 'function') {
    return React.createElement(CardDeckShare, {
      db: db,
      decks: save.decks,
      collection: save.collection,
      frame: rank && rank.profile && rank.profile.frame || null,
      onBack: () => setView('mode'),
      unlocked: save.unlocked,
      debug: debug,
      part: "fight",
      title: "フリー対戦",
      headExtra: foeTabs,
      onFight: (e, lv) => askShareDeck(e, lv, 'foe')
    });
  }
  if (view === 'foe') {
    const a = allAssistants.find(x => x.id === foe.who) || foes[0];
    const lifeIds = cardLifeCardIds();
    const lifeFoes = foes.filter(x => lifeIds.includes(x.id));
    const lifeSpent = Object.fromEntries(lifeFoes.map(x => [x.id, cardLifeRewardSpent(x.id)]).filter(e => e[1]));
    const lifeUpFoes = lifeFoes.filter(x => !lifeSpent[x.id]);
    const line = a ? cardPickLine(a.id, 'challenge', null, () => 0.0) : null;
    return React.createElement("div", {
      "data-mh-screen": true,
      "data-card-top": "foe",
      className: SCREEN_SHELL_CLASS
    }, React.createElement(ScreenHead, {
      title: shareForm ? 'フリー対戦' : '助手と対戦',
      accent: "text-amber-200",
      onBack: () => setView('mode'),
      note: "相手の助手と強さを選びます"
    }), foeTabs, React.createElement("div", {
      className: `${SCREEN_LIST_CLASS} space-y-2 pb-4`
    }, React.createElement("div", {
      "data-card-foe-grid": foes.length >= 7 ? 7 : 6,
      className: `grid ${foes.length >= 7 ? 'grid-cols-4 gap-1.5 landscape:grid-cols-7 landscape:gap-1' : 'grid-cols-3 gap-1.5 landscape:grid-cols-6'}`
    }, foes.map(x => React.createElement("button", {
      key: x.id,
      type: "button",
      "data-card-foe": x.id,
      onClick: () => {
        Audio_.fgSe.tap();
        setFoe(f => ({
          ...f,
          who: x.id
        }));
        if (cardGrowStyleOn() && typeof cardAiDeckMarkMet === 'function') void cardAiDeckMarkMet(x.id);
      },
      className: `relative flex flex-col items-center rounded-xl border-2 ${foes.length >= 7 ? 'p-1 landscape:p-0.5' : 'p-1'} ${foe.who === x.id ? 'bg-white/10' : 'border-white/10 bg-slate-900/70'}`,
      style: {
        ...(foe.who === x.id ? {
          borderColor: x.accent
        } : {}),
        ...(lifeIds.includes(x.id) ? {
          boxShadow: 'inset 0 0 0 2px #fcd34d'
        } : {})
      },
      "data-card-foe-life": lifeIds.includes(x.id) ? '' : undefined
    }, React.createElement("img", {
      src: assistantFaceImage(x, 'normal'),
      alt: x.name,
      className: "h-[52px] w-[52px] rounded-lg object-cover object-top landscape:h-[34px] landscape:w-[34px]"
    }), React.createElement("span", {
      className: "block w-full",
      style: {
        containerType: 'inline-size'
      }
    }, React.createElement("span", {
      "data-card-foe-name": true,
      className: "block whitespace-nowrap text-center font-black",
      style: {
        fontSize: `min(13px, calc(100cqw / ${[...x.name].length + 0.3}))`
      }
    }, x.name)), save.record.beaten[x.id] && React.createElement("span", {
      className: "absolute right-1 top-1 rounded bg-amber-400 px-1 text-[10px] font-black text-slate-900"
    }, "勝"), lifeIds.includes(x.id) && (lifeSpent[x.id] ? React.createElement("span", {
      "data-card-foe-life-chip": "spent",
      className: "absolute left-0.5 top-0.5 rounded-full bg-slate-600 px-1.5 text-[10px] font-black leading-[16px] text-slate-100"
    }, "済") : React.createElement("span", {
      "data-card-foe-life-chip": true,
      className: "absolute left-0.5 top-0.5 rounded-full bg-amber-300 px-1.5 text-[10px] font-black leading-[16px] text-slate-950"
    }, "UP"))))), React.createElement("div", {
      className: "flex items-baseline gap-2 px-0.5 pt-1"
    }, React.createElement("span", {
      className: "text-[10px] font-black uppercase tracking-widest text-slate-300"
    }, "強さ"), React.createElement("span", {
      className: "text-[11px] font-bold text-slate-400",
      style: JA_LABEL_STYLE
    }, "勝つと次の強さが開きます")), (() => {
      const lock = debug ? null : CARD_LEVEL_ORDER.find(lv => !cardLevelOpen(save.unlocked, lv));
      const prev = lock ? CARD_LEVEL_ORDER[CARD_LEVEL_ORDER.indexOf(lock) - 1] : null;
      return lock && prev ? React.createElement("p", {
        "data-card-level-hint": lock,
        className: "px-0.5 text-[11px] font-bold text-amber-200/90",
        style: JA_LABEL_STYLE
      }, jaWrap(`🔒 ${CARD_LEVEL_LABEL[lock]} は ${CARD_LEVEL_LABEL[prev]} で勝つと開きます`)) : null;
    })(), React.createElement("div", {
      className: "grid grid-cols-5 gap-1"
    }, CARD_LEVEL_ORDER.map(lv => {
      const open = cardLevelOpen(save.unlocked, lv) || debug;
      return React.createElement("button", {
        key: lv,
        type: "button",
        "data-card-level": lv,
        disabled: !open,
        onClick: () => {
          Audio_.fgSe.tap();
          setFoe(f => ({
            ...f,
            level: lv
          }));
          void storeSet(CARD_LAST_LEVEL_KEY, lv);
        },
        className: `min-h-[52px] rounded-xl border-2 text-[11px] font-black ${foe.level === lv ? 'border-amber-300 bg-amber-500/20 text-amber-100' : 'border-white/10 bg-slate-900 text-slate-200'} disabled:opacity-35`
      }, CARD_LEVEL_LABEL[lv], React.createElement("span", {
        className: "block text-[10px] text-amber-200"
      }, open ? `勝ち${CARD_AI_LEVELS[lv].point}` : '🔒'));
    })), debug && React.createElement("p", {
      className: "text-[11px] font-bold text-slate-400"
    }, "(デバッグ: まだ開いていない強さも選べます。開いた印は勝ったときだけ付きます)"), lifeFoes.length > 0 && React.createElement("div", {
      "data-card-foe-life-band": lifeUpFoes.length ? 'up' : 'spent',
      className: "rounded-xl border border-white/15 bg-slate-900/80 px-2.5 py-1.5 text-[13px] font-black leading-snug text-slate-100",
      style: JA_LABEL_STYLE
    }, lifeUpFoes.length > 0 && React.createElement(React.Fragment, null, React.createElement("p", null, React.createElement("span", {
      className: "mr-1 rounded-full bg-amber-300 px-1.5 text-[10px] text-slate-950"
    }, "UP"), jaWrap(`いまカード部屋にいる助手: ${lifeUpFoes.map(x => x.name).join('・')}`)), React.createElement("p", {
      className: "text-[11px] font-bold text-slate-300"
    }, jaWrap(`対戦すると、ビートP・カードランクの経験値・クイック周回が ${CARD_LIFE_UP_LABEL}`))), lifeFoes.filter(x => lifeSpent[x.id]).map(x => React.createElement("p", {
      key: x.id,
      "data-card-foe-life-spent": x.id,
      className: `text-[11px] font-bold text-slate-400 ${lifeUpFoes.length ? 'mt-0.5' : ''}`
    }, jaWrap(cardLifeSpentText(lifeSpent[x.id], x.name))))), React.createElement("div", {
      className: "space-y-2 landscape:grid landscape:grid-cols-2 landscape:items-stretch landscape:gap-2 landscape:space-y-0"
    }, a && React.createElement("div", {
      "data-card-foe-intro": a.id,
      className: "flex items-end gap-2 rounded-2xl border border-white/10 bg-slate-900/70 p-2 landscape:items-start"
    }, React.createElement(CardAssistantArt, {
      src: assistantFullImage(a, 'wink'),
      alt: a.name,
      className: "w-[42%]",
      style: {
        height: 'var(--mh-foe-art-h, min(150px, max(17vh, 28vmin)))'
      }
    }), React.createElement("div", {
      className: "min-w-0 flex-1 pb-2"
    }, React.createElement("div", {
      className: "text-[11px] font-bold text-slate-400"
    }, a.tagline), React.createElement("div", {
      "data-card-foe-intro-line": true,
      className: "mt-1 rounded-2xl border-2 bg-white px-2 py-1 text-[13px] font-extrabold leading-snug text-[#1f1333]",
      style: {
        borderColor: a.accent,
        ...JA_WRAP_STYLE
      }
    }, line ? cardJaWrap(line.text) : ''))), a && React.createElement(CardFoeStyle, {
      db: db,
      who: a.id,
      level: foe.level
    })), notice && React.createElement("p", {
      className: "text-[12px] font-bold text-amber-200",
      style: JA_LABEL_STYLE
    }, jaWrap(notice))), React.createElement("div", {
      className: SCREEN_FOOTER_CLASS
    }, React.createElement("div", {
      "data-card-foe-mydeck": true,
      className: "mb-1.5 px-0.5"
    }, React.createElement("div", {
      className: "flex flex-wrap items-baseline gap-x-2 text-[12px] font-bold text-slate-300"
    }, React.createElement("span", {
      style: JA_LABEL_STYLE
    }, "あなたのデッキ: ", React.createElement("b", {
      className: "text-white"
    }, activeDeck ? activeDeck.name : 'なし')), !save.daily.firstWin && React.createElement("span", {
      className: "text-[11px] text-slate-400",
      style: JA_LABEL_STYLE
    }, cardRuleLine('《今日初めての勝ちで +50》'))), deckIssues.length > 0 && React.createElement("div", {
      className: "mt-0.5 text-[12px] font-bold text-rose-300",
      style: JA_WRAP_STYLE
    }, jaWrap(deckIssues.join('・')))), React.createElement("button", {
      type: "button",
      "data-card-start": true,
      className: `${btn} mh-button-primary`,
      disabled: !a || !deckUsable,
      onClick: () => {
        Audio_.fgSe.tap();
        setDeckPick({
          next: 'cpu',
          pick: foe
        });
        setView('deckPick');
      }
    }, "対戦する")));
  }
  if (view === 'deckEdit' && editDeck) {
    return React.createElement(CardDeckEditor, {
      key: editDeck.id,
      db: db,
      collection: save.collection,
      deck: editDeck,
      advisor: topAssistant,
      onCancel: () => {
        setEditDeck(null);
        setView('decks');
      },
      onSave: async d => {
        const ok = await persist({
          decks: cardDecksPut(save.decks, d)
        });
        setNotice(ok ? `「${d.name}」を保存しました` : '保存できませんでした');
        setEditDeck(null);
        setView('decks');
      }
    });
  }
  if (view === 'packArt') {
    return React.createElement("div", {
      "data-mh-screen": true,
      "data-card-pack-art-list": true,
      className: SCREEN_SHELL_CLASS
    }, React.createElement(ScreenHead, {
      title: "パックの絵(見本)",
      accent: "text-amber-200",
      onBack: () => setView('top'),
      note: "弾ごとに色を変えて、その弾で出るモンスターを並べた"
    }), React.createElement("div", {
      className: `${SCREEN_LIST_CLASS} pb-4`
    }, React.createElement("div", {
      className: "flex flex-wrap justify-center gap-x-2 gap-y-3"
    }, CARD_PACKS.map(pk => React.createElement("div", {
      key: pk.id,
      className: "flex flex-col items-center"
    }, React.createElement(CardPackArt, {
      db: db,
      pack: pk,
      width: 114
    }), React.createElement("span", {
      className: "mt-1 text-[12px] font-black text-white"
    }, pk.name))))));
  }
  if (view === 'packOpen' && packDemo) return React.createElement(CardPackOpen, {
    key: `demo-${packDemo.packs.length}`,
    db: db,
    result: packDemo,
    onDone: () => {
      setPackDemo(null);
      setView('top');
    }
  });
  if (view === 'dex') return React.createElement(CardDex, {
    db: db,
    collection: save.collection,
    onBack: () => setView('top')
  });
  if (view === 'rules') return React.createElement(CardRules, {
    onBack: () => setView('top'),
    onTutorial: () => startTutorial()
  });
  if (view === 'decks') {
    return React.createElement(React.Fragment, null, React.createElement(CardDeckList, {
      db: db,
      collection: save.collection,
      decks: save.decks,
      onBack: () => {
        setNotice('');
        setView('top');
      },
      onEdit: d => {
        setNotice('');
        setEditDeck(d);
        setView('deckEdit');
      },
      onPut: async d => {
        const ok = await persist({
          decks: cardDecksPut(save.decks, d)
        });
        setNotice(ok ? `「${d.name}」を作りました` : '保存できませんでした');
      },
      onRemove: async id => {
        const ok = await persist({
          decks: cardDecksRemove(save.decks, id)
        });
        setNotice(ok ? 'デッキを消しました' : '保存できませんでした');
      },
      onActive: async id => {
        const ok = await persist({
          decks: {
            ...save.decks,
            active: id
          }
        });
        setNotice(ok ? '対戦に使うデッキを変えました' : '保存できませんでした');
      }
    }), notice && React.createElement("div", {
      "data-card-deck-toast": true,
      className: "pointer-events-none fixed inset-x-0 bottom-24 z-[60] mx-auto w-fit rounded-full bg-slate-950/95 px-4 py-2 text-[13px] font-black text-amber-200 shadow-lg",
      style: JA_LABEL_STYLE
    }, jaWrap(notice)));
  }
  if (view === 'result' && result && result.tutorial) {
    return React.createElement("div", {
      "data-mh-screen": true,
      "data-card-top": "result",
      "data-card-outcome": result.done ? 'tutorialDone' : 'tutorialSkip',
      className: SCREEN_SHELL_CLASS
    }, React.createElement(ScreenHead, {
      title: result.done ? '練習試合クリア！' : '練習試合を飛ばしました',
      accent: "text-amber-200",
      onBack: () => setView('top')
    }), React.createElement("div", {
      className: `${SCREEN_LIST_CLASS} space-y-2 pb-4`
    }, result.done && React.createElement(CardResultBanner, {
      title: "クリア！",
      sub: "TUTORIAL CLEAR",
      tone: "win"
    }), (() => {
      const dra = allAssistants.find(x => x.id === 'dra');
      return dra ? React.createElement("div", {
        className: "flex items-end gap-2 rounded-2xl border border-white/10 bg-slate-900/70 p-2"
      }, React.createElement(CardAssistantArt, {
        src: assistantFullImage(dra, result.done ? 'happy' : 'normal'),
        alt: dra.name,
        className: "w-[42%]",
        style: {
          height: 'min(180px, 24vh)'
        }
      }), React.createElement("div", {
        className: "mb-2 min-w-0 flex-1 rounded-2xl border-2 bg-white px-2 py-1 text-[13px] font-extrabold leading-snug text-[#1f1333]",
        style: {
          borderColor: dra.accent,
          ...JA_WRAP_STYLE
        }
      }, cardJaWrap(result.done ? 'よくやったな。これで決まりはひととおりだ。あとは対戦で慣れていこう' : 'またいつでも練習しような。トップの「ルール」から、また練習試合できるぞ'))) : null;
    })(), React.createElement("div", {
      className: SCREEN_PANEL_CLASS
    }, result.done && result.reward > 0 && React.createElement("div", {
      className: "text-[15px] font-black text-amber-200"
    }, "ビートP ", result.reward), React.createElement("div", {
      className: "mt-1 text-[12px] font-bold text-slate-300",
      style: JA_LABEL_STYLE
    }, jaWrap(result.done ? '引く・ガッツ・守り・攻撃・山札切れの5つを覚えました。いろんな相手と戦ってみましょう' : 'トップの「練習試合」から、いつでもできます')), React.createElement("div", {
      className: "mt-1 text-[12px] font-bold text-slate-300"
    }, "いまのビートP: ", save.point), !result.saved && React.createElement("div", {
      className: "mt-1 text-[12px] font-bold text-rose-300"
    }, "保存できませんでした"))), React.createElement("div", {
      className: SCREEN_FOOTER_CLASS
    }, React.createElement("button", {
      type: "button",
      className: `${btn} mh-button-primary`,
      onClick: () => setView('top')
    }, "トップへ")));
  }
  if (view === 'result' && result) {
    const a = allAssistants.find(x => x.id === result.who);
    const win = result.outcome === 'win';
    const r = result.reward;
    return React.createElement("div", {
      "data-mh-screen": true,
      "data-card-top": "result",
      "data-card-outcome": result.outcome,
      "data-card-gain": result.demo ? undefined : r.total,
      className: SCREEN_SHELL_CLASS
    }, win && React.createElement(CardConfetti, null), React.createElement(ScreenHead, {
      title: win ? '勝ち！' : result.outcome === 'surrender' ? '投了' : '負け…',
      accent: win ? 'text-amber-200' : 'text-slate-300',
      onBack: () => setView('top')
    }), React.createElement("div", {
      className: `${SCREEN_LIST_CLASS} space-y-2 pb-4`
    }, React.createElement(CardResultBanner, {
      title: win ? '勝ち！' : result.outcome === 'surrender' ? '投了' : '負け…',
      sub: win ? 'YOU WIN' : result.outcome === 'surrender' ? 'SURRENDER' : 'YOU LOSE',
      tone: win ? 'win' : 'lose'
    }), result.rankGain && React.createElement(CardRankResult, {
      gain: result.rankGain
    }), a && React.createElement(CardResultTalk, {
      a: a,
      lineScene: win ? 'lose' : cardResultLineQuick(result) ? 'winQuick' : 'win',
      talkFacts: result.talk
    }), result.share && React.createElement("p", {
      "data-card-result-share": true,
      className: "text-center text-[13px] font-black text-emerald-200"
    }, result.share.name, "さんのデッキと対戦しました"), a && React.createElement(CardResultVsRow, {
      meIcon: rank && typeof rank.renderMeIcon === 'function' ? rank.renderMeIcon() : null,
      meName: rank && rank.profile && rank.profile.name || 'あなた',
      foeNode: React.createElement("img", {
        src: assistantFaceImage(a, 'normal'),
        alt: "",
        className: "h-8 w-8 rounded-lg border-2 bg-black object-cover object-top",
        style: {
          borderColor: a.accent
        }
      }),
      foeName: a.name,
      outcome: win ? '勝ち' : result.outcome === 'surrender' ? '投了' : '負け'
    }), result.aiDeck && result.aiDeck.name && typeof CardFoeDeckChip === 'function' && React.createElement("div", {
      "data-card-result-ai-deck": true,
      className: "flex flex-col items-center gap-1"
    }, React.createElement(CardFoeTeamName, {
      text: result.aiDeck.team,
      compact: true
    }), React.createElement(CardFoeDeckChip, {
      name: result.aiDeck.name,
      styleId: result.aiDeck.style,
      kind: "result"
    })), React.createElement("div", {
      className: SCREEN_PANEL_CLASS
    }, !result.demo && r.total > 0 && React.createElement("div", {
      "data-card-gain-count": true,
      className: "mb-1 text-center text-[32px] font-black leading-none text-amber-200 [text-shadow:0_0_16px_rgba(251,191,36,.55)]"
    }, "+", React.createElement(CardCountUp, {
      to: r.total
    }), React.createElement("span", {
      className: "ml-1 text-[14px]"
    }, "ビートP")), React.createElement("div", {
      className: "text-[13px] font-black text-amber-200"
    }, "もらったビートP: ", r.total, cardResultLifeUp(r) && React.createElement("span", {
      "data-card-result-life-plain": true,
      className: "ml-1 text-[11px] font-bold text-slate-300"
    }, "(ふだん ", cardResultPlain(r) + (r.bonus || 0), ")")), r.eventMult > 1 && React.createElement("div", {
      "data-card-result-event-bonus": true,
      className: "mt-1 text-[11px] font-bold leading-snug text-emerald-200",
      style: JA_LABEL_STYLE
    }, React.createElement("p", null, jaWrap(`${CARD_EVENT_BONUS.name}のあいだは、ビートP・カードランクの経験値・クイック周回が ${CARD_EVENT_BONUS.label}`))), cardResultLifeUp(r) && result.lifeUp && React.createElement("div", {
      "data-card-result-life-up": true,
      className: "mt-1 rounded-xl border border-white/15 bg-black/30 px-2.5 py-1.5 text-[13px] font-black leading-snug text-amber-200",
      style: JA_LABEL_STYLE
    }, React.createElement("p", null, jaWrap(`カード部屋の${a ? a.name : '助手'}と対戦しました`)), React.createElement("p", {
      className: "text-[12px] text-white"
    }, jaWrap(`ビートP・カードランクの経験値・クイック周回 ${CARD_LIFE_UP_LABEL}${r.eventMult > 1 ? '' : `(${cardResultPlain(r)} → ${r.got})`}`))), React.createElement("div", {
      className: "mt-1 text-[12px] font-bold text-slate-300"
    }, cardBattleLevelLabel(result.level, result.share), "の", win ? '勝ち' : result.outcome === 'lose' ? '負け' : '投了', ": ", cardResultCut(r) ? `${r.full} → ${cardResultPlain(r)}` : cardResultPlain(r)), cardResultCut(r) && React.createElement("div", {
      "data-card-result-cut": true,
      className: "text-[11px] font-bold text-slate-400",
      style: JA_LABEL_STYLE
    }, jaWrap(cardResultCutWhy(result.outcome, r))), r.bonus > 0 && React.createElement("div", {
      className: "text-[12px] font-bold text-slate-300"
    }, "今日初めての勝ち: +", r.bonus), r.short && React.createElement("div", {
      className: "mt-1 text-[11px] font-bold text-slate-500",
      style: JA_LABEL_STYLE
    }, jaWrap('自分のターンを3回やる前に終わったので、ビートPとクイック周回は入りません')), !r.short && result.loops > 0 && result.quick && React.createElement("div", {
      "data-card-quick-loops": result.quick ? result.loops : 0,
      className: "mt-2 rounded-xl border border-sky-300/40 bg-sky-500/10 px-2 py-1.5"
    }, result.quick && React.createElement(React.Fragment, null, React.createElement("div", {
      className: "text-[13px] font-black text-sky-200"
    }, "クイック周回 ", result.loops, "周ぶん"), React.createElement("div", {
      className: "mt-0.5 text-[11px] font-bold text-slate-300",
      style: JA_WRAP_STYLE
    }, "裏のクイック周回(", result.quick.quickDifficulty && String(quickDifficultySetting(result.quick.quickDifficulty)?.label || '').toUpperCase() || 'AUTO設定', ")が", result.loops, "周ぶん進みました"), result.quick.live && Number(result.quick.toLoop) > Number(result.quick.fromLoop) && React.createElement("div", {
      "data-card-quick-loops-range": true,
      className: "mt-0.5 text-[11px] font-bold text-sky-100"
    }, result.quick.fromLoop, "周目 → ", result.quick.toLoop, "周目"))), result.auto && React.createElement("div", {
      "data-card-result-auto": result.auto.paid ? 'paid' : 'free',
      className: "mt-1 text-[12px] font-black text-sky-200",
      style: JA_LABEL_STYLE
    }, jaWrap(result.auto.paid ? 'オートで挑みました(ごほうびは自分で戦うときの半分)' : 'オートで挑みました(今日のごほうびは終わっていたので、ごほうびなし)')), result.auto && !result.demo && typeof CardAutoRewardBar === 'function' && React.createElement(CardAutoRewardBar, {
      info: autoInfo,
      tickets: Number.isInteger(sessionTickets) ? sessionTickets : 0,
      onAdd: typeof onUseSessionTicket === 'function' && typeof cardAutoRewardAddExtra === 'function' ? () => {
        setAutoTicketNote('');
        setAutoTicketAsk(true);
      } : null,
      note: autoTicketNote
    }), React.createElement("div", {
      className: "mt-1 text-[12px] font-bold text-slate-300"
    }, "いまのビートP: ", save.point), result.opened && React.createElement("div", {
      className: "mt-1 text-[13px] font-black text-emerald-300"
    }, CARD_LEVEL_LABEL[result.opened], "が選べるようになりました！"), !result.saved && React.createElement("div", {
      className: "mt-1 text-[12px] font-bold text-rose-300",
      style: JA_LABEL_STYLE
    }, jaWrap('保存できませんでした(ビートPは増えていません)')), result.demo && React.createElement("div", {
      className: "mt-1 text-[11px] font-bold text-slate-400"
    }, "(デバッグの見本です。何も保存していません)"))), React.createElement("div", {
      className: `${SCREEN_FOOTER_CLASS} grid grid-cols-2 gap-2`
    }, !result.replay && result.replayRec && React.createElement(PlateButton, {
      thin: true,
      "data-card-result-replay": "auto",
      onClick: () => {
        Audio_.fgSe.tap();
        openReplayRec(result.replayRec, 'result');
      }
    }, "この対戦を見る"), result.replay && React.createElement(PlateButton, {
      thin: true,
      "data-card-result-replay": true,
      onClick: () => {
        Audio_.fgSe.tap();
        void openReplay(result.replay, 'result');
      }
    }, "この対戦を見る"), React.createElement(PlateButton, {
      thin: true,
      className: result.replay || result.replayRec ? '' : 'col-span-2',
      onClick: () => setView(result.share ? 'share' : 'foe')
    }, "相手を選ぶ"), React.createElement(PlateButton, {
      wide: true,
      className: "col-span-2",
      "data-card-result-again": true,
      onClick: () => {
        if (result.share) {
          startBattle({
            who: result.share.tactics.habit,
            level: result.level,
            share: result.share
          }, activeDeck, result.auto ? {
            auto: {
              tactics: result.auto.tactics,
              quick: !!result.auto.quick
            }
          } : {});
          return;
        }
        const again = {
          who: result.who,
          level: result.level
        };
        setFoe(again);
        setDeckPick({
          next: 'cpu',
          pick: again
        });
        setView('deckPick');
      }
    }, "もう1度")), autoTicketSheet);
  }
  if (view === 'replays') return React.createElement(CardReplayList, {
    onOpen: id => {
      void openReplay(id, 'replays');
    },
    onBack: () => setView('record')
  });
  if (view === 'pvpHistory' && typeof CardPvpHistory === 'function') return React.createElement(CardPvpHistory, {
    onBack: () => setView('record'),
    onOpenReplay: id => {
      void openReplay(id, 'pvpHistory');
    },
    replayHas: cardReplayHas,
    meIcon: rank && typeof rank.renderMeIcon === 'function' ? rank.renderMeIcon() : null,
    meName: myName
  });
  if (view === 'record') return React.createElement(CardRecordScreen, {
    db: db,
    save: save,
    foes: foes,
    levelLabel: CARD_LEVEL_LABEL,
    onBack: () => setView('top'),
    onOpenReplays: () => setView('replays'),
    onOpenPvpHistory: typeof CardPvpHistory === 'function' ? () => setView('pvpHistory') : null
  });
  if (view === 'options') {
    const plWhoList = foes.length ? foes : allAssistants.filter(a => CARD_CPU_PLAYLIST_DEFAULT[a.id] && cardFoeReleased(a.id));
    const plCur = plWhoList.some(a => a.id === plWho) ? plWho : plWhoList[0] && plWhoList[0].id;
    const plSave = assistants => {
      void persist({
        cpuPlaylist: cardNormalizeCpuPlaylist({
          v: 1,
          assistants
        }, cardIsBgmTrack)
      });
    };
    const plList = cardCpuPlaylistOf(save.cpuPlaylist, plCur);
    const plIsDefault = plList.length === 1 && plList[0] === CARD_AI_BGM[plCur];
    const plCurName = (plWhoList.find(a => a.id === plCur) || {}).name || '';
    const cpuPlaylistPanel = React.createElement("div", {
      "data-card-playlist": true,
      className: "mt-3 border-t border-white/10 pt-2.5"
    }, React.createElement("b", {
      className: "block text-[12px] font-black text-slate-200"
    }, "フリー対戦"), React.createElement("p", {
      className: "mt-0.5 text-[10px] font-bold leading-snug text-slate-400",
      style: JA_WRAP_STYLE
    }, jaWrap('助手1人につき5曲まで選べます。対戦中は、選んだ曲を毎回ちがう順番で、続けて流します。「ランダム」にすると、選べる曲全部から流します')), React.createElement("div", {
      className: "mt-2 grid grid-cols-3 gap-1.5"
    }, plWhoList.map(a => React.createElement("button", {
      key: a.id,
      type: "button",
      "data-card-playlist-who": a.id,
      "aria-pressed": a.id === plCur,
      onClick: () => {
        Audio_.fgSe.tap();
        setPlWho(a.id);
      },
      className: `min-h-[40px] min-w-0 rounded-xl border px-1 text-[11px] font-black ${a.id === plCur ? 'border-amber-300 bg-amber-600/85 text-white' : 'border-white/15 bg-slate-900/75 text-slate-200'}`
    }, jaWrap(a.name), React.createElement("small", {
      className: "ml-0.5 text-[10px] opacity-80"
    }, cardCpuPlaylistOf(save.cpuPlaylist, a.id)[0] === CARD_BGM_RANDOM ? 'ランダム' : `${cardCpuPlaylistOf(save.cpuPlaylist, a.id).length}曲`)))), plCur && React.createElement("div", {
      "data-card-playlist-edit": plCur,
      className: "mt-2"
    }, React.createElement(CardPlaylistRows, {
      tag: "who",
      list: plList,
      bgmPreview: bgmPreview,
      onChange: next => plSave({
        ...save.cpuPlaylist.assistants,
        [plCur]: next
      })
    }), React.createElement("div", {
      className: "mt-2 grid grid-cols-2 gap-1.5"
    }, React.createElement("button", {
      type: "button",
      "data-card-playlist-reset": true,
      disabled: plIsDefault,
      onClick: () => plSave({
        ...save.cpuPlaylist.assistants,
        [plCur]: [...CARD_CPU_PLAYLIST_DEFAULT[plCur]]
      }),
      className: `min-h-[44px] rounded-xl px-1 text-[11px] font-black ${plIsDefault ? 'bg-slate-800 text-slate-500' : 'bg-slate-700 text-white'}`
    }, jaWrap('初めの曲に戻す')), React.createElement("button", {
      type: "button",
      "data-card-playlist-copy-open": true,
      onClick: () => {
        Audio_.fgSe.tap();
        setPlCopy({
          list: [...plList],
          confirm: false,
          from: plCurName
        });
      },
      className: "min-h-[44px] rounded-xl bg-indigo-800 px-1 text-[11px] font-black text-white"
    }, jaWrap(`${plCurName}の曲を全員に写す`)))), plCopy && React.createElement("div", {
      "data-card-playlist-copy": true,
      className: "mt-2.5 rounded-xl border border-indigo-300/40 bg-indigo-950/60 p-2.5"
    }, React.createElement("b", {
      className: "block text-[12px] font-black text-white"
    }, jaWrap(`${plCopy.from}の曲を全員に写す`)), React.createElement("p", {
      className: "mt-0.5 text-[10px] font-bold leading-snug text-slate-300",
      style: JA_WRAP_STYLE
    }, jaWrap(`はじめは${plCopy.from}の曲が入っています。ここで1〜5曲に直してから、助手みんなの曲にできます。あとから助手を選んで直せます`)), React.createElement(CardPlaylistRows, {
      tag: "copy",
      list: plCopy.list,
      bgmPreview: bgmPreview,
      onChange: next => setPlCopy({
        ...plCopy,
        list: next,
        confirm: false
      })
    }), plCopy.confirm ? React.createElement("div", {
      "data-card-playlist-copy-confirm": true,
      className: "mt-2"
    }, React.createElement("p", {
      className: "text-[11px] font-black leading-snug text-amber-200",
      style: JA_WRAP_STYLE
    }, jaWrap('助手みんなの曲が、この曲に置き換わります。よろしいですか?')), React.createElement("div", {
      className: "mt-1.5 grid grid-cols-2 gap-1.5"
    }, React.createElement("button", {
      type: "button",
      "data-card-playlist-copy-cancel": true,
      onClick: () => setPlCopy(null),
      className: "min-h-[44px] rounded-xl bg-slate-700 text-[12px] font-black text-white"
    }, "キャンセル"), React.createElement("button", {
      type: "button",
      "data-card-playlist-copy-ok": true,
      onClick: () => {
        const list = [...plCopy.list];
        plSave(Object.fromEntries(Object.keys(CARD_CPU_PLAYLIST_DEFAULT).filter(who => cardFoeReleased(who)).map(who => [who, list])));
        setPlCopy(null);
      },
      className: "min-h-[44px] rounded-xl bg-amber-500 text-[12px] font-black text-slate-900"
    }, "置き換える"))) : React.createElement("div", {
      className: "mt-2 grid grid-cols-2 gap-1.5"
    }, React.createElement("button", {
      type: "button",
      "data-card-playlist-copy-cancel": true,
      onClick: () => setPlCopy(null),
      className: "min-h-[44px] rounded-xl bg-slate-700 text-[12px] font-black text-white"
    }, "キャンセル"), React.createElement("button", {
      type: "button",
      "data-card-playlist-copy-go": true,
      onClick: () => setPlCopy({
        ...plCopy,
        confirm: true
      }),
      className: "min-h-[44px] rounded-xl bg-indigo-600 text-[12px] font-black text-white"
    }, jaWrap('全員に写す')))));
    const bgmPanel = React.createElement("div", {
      "data-card-options-bgm": true,
      className: SCREEN_PANEL_CLASS
    }, React.createElement("div", {
      className: "text-[13px] font-black text-white"
    }, "音"), React.createElement("b", {
      className: "mt-2 block text-[12px] font-black text-slate-200"
    }, "対戦のBGM"), [['top', 'トップ画面'], ['pvp', 'マルチ対戦'], ['watch', '観戦']].map(([k, label]) => React.createElement("label", {
      key: k,
      className: "mt-2 block text-left"
    }, React.createElement("span", {
      className: "text-[11px] font-black text-slate-300"
    }, label, k !== 'top' && !(typeof cardPvpOpen === 'function' && cardPvpOpen()) ? '(準備中)' : ''), React.createElement("div", {
      className: "mt-1 flex gap-2"
    }, React.createElement("select", {
      "data-card-bgm-select": k,
      "aria-label": `${label}のBGM`,
      value: save.bgm[k],
      onChange: e => {
        void persist({
          bgm: normalizeCardBgm({
            ...save.bgm,
            [k]: e.target.value
          }, cardIsBgmTrack)
        });
      },
      className: "min-h-[44px] min-w-0 flex-1 rounded-xl border border-white/15 bg-slate-950 px-2 py-2 text-xs text-white"
    }, React.createElement("option", {
      value: CARD_BGM_RANDOM
    }, "ランダム(毎回ちがう曲)"), (typeof bgmListedTracks === 'function' ? bgmListedTracks() : typeof BGM_TRACKS !== 'undefined' ? BGM_TRACKS : []).map(t => React.createElement("option", {
      key: t.id,
      value: t.id
    }, t.name, t.id === (CARD_BGM_DEFAULT[k] || CARD_BGM_DEFAULT.pvp) ? '(初めの曲)' : ''))), bgmPreview && (save.bgm[k] === CARD_BGM_RANDOM ? React.createElement("button", {
      type: "button",
      "data-card-bgm-preview": k,
      onClick: () => {
        if (bgmPreview.playing) bgmPreview.stop();else {
          const one = cardBgmRandomOne();
          if (one) bgmPreview.toggle(one);
        }
      },
      className: "min-h-[44px] min-w-[58px] shrink-0 rounded-xl bg-indigo-700 px-2 text-xs font-black"
    }, bgmPreview.playing ? '停止' : '試聴') : React.createElement("button", {
      type: "button",
      "data-card-bgm-preview": k,
      onClick: () => bgmPreview.toggle(save.bgm[k]),
      className: "min-h-[44px] min-w-[58px] shrink-0 rounded-xl bg-indigo-700 px-2 text-xs font-black"
    }, bgmPreview.playing === save.bgm[k] ? '停止' : '試聴'))))), cpuPlaylistPanel, React.createElement("p", {
      "data-card-options-se": true,
      className: "mt-1 text-[10px] font-bold leading-snug text-slate-400",
      style: JA_WRAP_STYLE
    }, jaWrap('音の大きさは、ゲーム全体の設定の「音量」で変えられます')));
    const packFxPanel = React.createElement("div", {
      "data-card-setting": "packFx",
      className: "mt-2.5 border-t border-white/10 pt-2.5"
    }, React.createElement("b", {
      className: "block text-[12px] font-black text-slate-200"
    }, "パックを開ける演出"), React.createElement("p", {
      className: "mt-1 text-[10px] font-bold leading-relaxed text-slate-400",
      style: JA_WRAP_STYLE
    }, cardJaWrap('パックを開けたときの演出です。「強め」は、キラ以上のカードがめくれる前に光が段を上がり、画面がふるえて光がはじけます。出るカードは変わりません。')), React.createElement("div", {
      className: "mt-2 grid grid-cols-2 gap-1.5"
    }, [{
      id: 'ON',
      label: '強め',
      note: '光ってふるえる'
    }, {
      id: 'OFF',
      label: '短め',
      note: 'すぐめくれる'
    }].map(o => {
      const cur = (packFx ? 'ON' : 'OFF') === o.id;
      return React.createElement("button", {
        key: o.id,
        type: "button",
        "data-card-setting-option": o.id,
        "aria-pressed": cur,
        onClick: () => {
          Audio_.fgSe.tap();
          cardPackFxSet(o.id === 'ON');
          setPackFx(o.id === 'ON');
        },
        className: `flex min-h-[48px] flex-col items-center justify-center rounded-xl px-0.5 py-1 text-[11px] font-black leading-tight active:scale-95 ${cur ? 'border border-amber-300 bg-amber-500/30 text-amber-50' : 'border border-white/10 bg-slate-950 text-slate-300'}`
      }, React.createElement("span", {
        className: "block whitespace-pre-line text-center"
      }, o.label), React.createElement("small", {
        className: "mt-0.5 block text-center text-[11px] font-bold leading-tight opacity-80"
      }, o.note));
    })));
    const quickAutoPanel = React.createElement("div", {
      "data-card-options-quick": true,
      "data-card-setting": "quickAutoStart",
      className: "mt-2.5 border-t border-white/10 pt-2.5"
    }, React.createElement(LampToggle, {
      "data-card-quick-auto": true,
      on: !!save.settings.quickAutoStart,
      onChange: v => {
        Audio_.fgSe.tap();
        void persist({
          settings: {
            ...save.settings,
            quickAutoStart: v
          }
        });
      },
      label: "裏のクイック周回",
      sub: "開いたら自動で始める",
      style: {
        display: 'flex',
        width: '100%'
      }
    }), React.createElement("p", {
      className: "mt-1.5 text-[11px] font-bold leading-snug text-slate-400",
      style: JA_WRAP_STYLE
    }, jaWrap('編成はAUTO設定の「モンヒロビート中に回すクイック周回」と同じです')), !quickAutoReady && React.createElement("p", {
      "data-card-quick-auto-needs": true,
      className: "mt-1 text-[10px] font-bold leading-snug text-amber-200",
      style: JA_WRAP_STYLE
    }, jaWrap('AUTO設定で、勇者モン・配置距離・難易度の3つを決めると使えます')));
    const startLevelPanel = React.createElement("div", {
      "data-card-setting": "startLevel",
      className: "mt-2.5 border-t border-white/10 pt-2.5"
    }, React.createElement("b", {
      className: "block text-[12px] font-black text-slate-200"
    }, "フリー対戦の最初の強さ"), React.createElement("p", {
      className: "mt-1 text-[10px] font-bold leading-relaxed text-slate-400",
      style: JA_WRAP_STYLE
    }, cardJaWrap('相手選びを開いたときに、はじめに選ばれている強さです。まだ開いていない強さのときは、開いている中で1番近い強さになります。')), React.createElement("div", {
      className: "mt-2 grid grid-cols-3 gap-1.5"
    }, CARD_START_LEVEL_OPTIONS.map(o => React.createElement("button", {
      key: o.id,
      type: "button",
      "data-card-start-level": o.id,
      "aria-pressed": startLevel === o.id,
      onClick: () => {
        Audio_.fgSe.tap();
        setStartLevel(o.id);
        void storeSet(CARD_START_LEVEL_KEY, o.id);
        void storeGet(CARD_LAST_LEVEL_KEY, null).then(last => setFoe(f => ({
          ...f,
          level: cardStartLevelOf(o.id, last, lv => cardLevelOpen(save.unlocked, lv) || debug)
        }))).catch(() => {});
      },
      className: `flex min-h-[44px] items-center justify-center rounded-xl px-0.5 text-[11px] font-black leading-tight active:scale-95 ${startLevel === o.id ? 'border border-amber-300 bg-amber-500/30 text-amber-50' : 'border border-white/15 bg-slate-900/75 text-slate-200'}`
    }, React.createElement("span", {
      style: JA_LABEL_STYLE
    }, o.label ? jaWrap(o.label) : CARD_LEVEL_LABEL[o.id])))));
    return React.createElement("div", {
      "data-mh-screen": true,
      "data-card-options": true,
      className: SCREEN_SHELL_CLASS
    }, React.createElement(ScreenHead, {
      title: "オプション",
      accent: "text-amber-200",
      onBack: () => setView('top'),
      note: "MFバトルカード"
    }), React.createElement("div", {
      "data-card-options-side": true,
      className: "mb-2 shrink-0 space-y-2"
    }, React.createElement("div", {
      className: SCREEN_PANEL_CLASS
    }, React.createElement("div", {
      className: "text-[13px] font-black text-white"
    }, "トップの助手"), React.createElement("div", {
      className: "mt-1.5 flex justify-end"
    }, React.createElement(ModeSelectAssistToggles, {
      assistant: topAssistant,
      showArt: assist.modeSelectArt,
      showComment: assist.modeSelectComment,
      onToggle: toggleAssist,
      cls: "",
      withLabel: true
    }))), React.createElement("div", {
      "data-card-options-toc": true,
      className: `${SCREEN_PANEL_CLASS} hidden landscape:block`
    }, React.createElement("div", {
      className: "text-[11px] font-bold text-slate-400"
    }, "項目"), React.createElement("div", {
      className: "mt-1 grid grid-cols-3 gap-1"
    }, [...(cardTalkOpen() ? [['おしゃべり', '[data-card-ai-talk-panel]']] : []), ...CARD_SETTING_GROUPS.map(g => [g.title, `[data-card-setting-group="${g.title}"]`]), ['音', '[data-card-options-bgm]']].map(([label, sel]) => React.createElement("button", {
      key: label,
      type: "button",
      "data-card-options-jump": label,
      onClick: () => {
        Audio_.fgSe.tap();
        const box = document.querySelector('[data-card-options] .mh-scroll');
        const el = box && box.querySelector(sel);
        if (el) box.scrollTo({
          top: Math.max(0, el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 4),
          behavior: 'smooth'
        });
      },
      className: "min-h-[34px] min-w-0 rounded-lg border border-white/15 bg-slate-800/80 px-1 text-[11px] font-black text-slate-100"
    }, jaWrap(label)))))), React.createElement("div", {
      className: `${SCREEN_LIST_CLASS} space-y-2 pb-4`
    }, cardTalkOpen() && React.createElement("div", {
      "data-card-ai-talk-panel": true,
      className: SCREEN_PANEL_CLASS
    }, React.createElement(LampToggle, {
      "data-card-ai-talk": true,
      on: !!aiTalk,
      onChange: () => {
        Audio_.fgSe.tap();
        toggleAiTalk();
      },
      label: "助手のおしゃべり(AI)",
      sub: "その場に合わせたひとこと",
      style: {
        display: 'flex',
        width: '100%'
      }
    })), cardGrowStyleOn() && cardTalkOpen() && React.createElement("div", {
      "data-card-ai-deck-panel": true,
      className: SCREEN_PANEL_CLASS
    }, React.createElement(LampToggle, {
      "data-card-ai-deck": true,
      on: !!aiDeckOn,
      onChange: () => {
        Audio_.fgSe.tap();
        const next = !aiDeckOn;
        setAiDeckOn(next);
        void cardSaveAiDeck(next);
      },
      label: "助手のデッキ(AI)",
      style: {
        display: 'flex',
        width: '100%'
      }
    }), React.createElement("p", {
      className: "mt-1.5 text-[11px] font-bold leading-snug text-slate-400",
      style: JA_WRAP_STYLE
    }, jaWrap('ONにすると、助手がときどき自分でデッキを組み直します。OFFでも助手のデッキは少しずつ変わります'))), CARD_SETTING_GROUPS.map(g => React.createElement(React.Fragment, {
      key: g.title
    }, g.title === '表示' && bgmPanel, React.createElement("div", {
      "data-card-setting-group": g.title,
      className: SCREEN_PANEL_CLASS
    }, React.createElement("div", {
      className: "text-[13px] font-black text-white"
    }, g.title), g.items.map(item => {
      const cur = item.bool ? save.settings[item.key] ? 'ON' : 'OFF' : save.settings[item.key];
      return React.createElement("div", {
        key: item.key,
        "data-card-setting": item.key,
        className: "mt-2.5 border-t border-white/10 pt-2.5"
      }, React.createElement("b", {
        className: "block text-[12px] font-black text-slate-200"
      }, item.title, item.only === 'cpu' && React.createElement("small", {
        className: "ml-1 text-[10px] font-bold text-slate-400"
      }, "(フリー対戦)")), React.createElement("p", {
        className: "mt-1 text-[10px] font-bold leading-relaxed text-slate-400",
        style: JA_WRAP_STYLE
      }, cardJaWrap(item.desc)), React.createElement("div", {
        className: `mt-2 grid gap-1.5 ${item.options.length >= 5 ? 'grid-cols-5' : item.options.length === 4 ? 'grid-cols-4' : item.options.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`
      }, item.options.map(o => React.createElement("button", {
        key: o.id,
        type: "button",
        "data-card-setting-option": o.id,
        "aria-pressed": cur === o.id,
        onClick: () => {
          Audio_.fgSe.tap();
          void persist({
            settings: normalizeCardSettings({
              ...save.settings,
              [item.key]: item.bool ? o.id === 'ON' : o.id
            })
          });
        },
        className: `flex min-h-[48px] flex-col items-center justify-center rounded-xl px-0.5 py-1 text-[11px] font-black leading-tight active:scale-95 ${cur === o.id ? 'border border-amber-300 bg-amber-500/30 text-amber-50' : 'border border-white/10 bg-slate-950 text-slate-300'}`
      }, React.createElement("span", {
        className: "block whitespace-pre-line text-center"
      }, o.label), React.createElement("small", {
        className: "mt-0.5 block text-center text-[11px] font-bold leading-tight opacity-80"
      }, o.note)))));
    }), g.title === '演出' && packFxPanel, g.title === '自動' && quickAutoPanel, g.title === '助手' && startLevelPanel)))));
  }
  if (view === 'ranking') {
    return React.createElement(CardRankingBoard, {
      onBack: () => setView('top'),
      renderBreederIcon: rank && rank.renderBreederIcon,
      selfName: rank && rank.profile && rank.profile.name || '',
      record: save.record,
      dex: cardDexCounts(db, save.collection),
      sendOn: !!(rank && rank.send) && !debug,
      syncArgs: rank && rank.profile ? {
        db,
        record: save.record,
        collection: save.collection,
        profile: rank.profile
      } : null
    });
  }
  const topAssistantShown = topAssistant;
  const assistShown = !!topAssistant && (assist.modeSelectArt || assist.modeSelectComment);
  const go = v => () => {
    Audio_.fgSe.tap();
    setNotice('');
    setView(v);
  };
  const bigCards = [{
    key: 'cpu',
    attr: {
      'data-card-cpu': ''
    },
    label: '対戦',
    sub: 'フリー対戦・マルチ対戦',
    mark: 'BATTLE',
    ico: '⚔️',
    grad: 'from-orange-200 via-orange-400 to-rose-500',
    disabled: !activeDeck,
    onClick: () => {
      closeFirstGlow();
      go('mode')();
    }
  }, {
    key: 'decks',
    attr: {
      'data-card-decks': ''
    },
    label: 'デッキ編成',
    sub: 'デッキを組む・選ぶ',
    mark: 'DECK',
    ico: '🃏',
    grad: 'from-yellow-200 via-amber-300 to-orange-400',
    onClick: go('decks')
  }, {
    key: 'market',
    attr: {
      'data-card-market-open': ''
    },
    label: 'マーケット',
    sub: 'パック・スターターキット',
    mark: 'MARKET',
    ico: '🛒',
    grad: 'from-sky-200 via-sky-400 to-blue-500',
    onClick: () => {
      Audio_.fgSe.tap();
      setNotice('');
      onOpenMarket && onOpenMarket();
    }
  }, {
    key: 'ranking',
    attr: {
      'data-card-ranking-open': ''
    },
    label: 'ランキング',
    sub: '勝ち数・連勝・図鑑',
    mark: 'RANKING',
    ico: '🏆',
    grad: 'from-lime-200 via-emerald-300 to-teal-500',
    onClick: go('ranking')
  }];
  const smallButtons = [{
    key: 'dex',
    attr: {
      'data-card-dex-open': ''
    },
    label: 'カード図鑑',
    ico: '📖',
    tone: 'text-sky-100',
    onClick: go('dex')
  }, {
    key: 'rules',
    attr: {
      'data-card-rules-open': ''
    },
    label: 'ルール',
    sub: '練習試合',
    ico: '📘',
    tone: 'text-emerald-100',
    onClick: go('rules')
  }, {
    key: 'record',
    attr: {
      'data-card-record-open': ''
    },
    label: '記録',
    ico: '📊',
    tone: 'text-amber-100',
    onClick: go('record')
  }, {
    key: 'options',
    attr: {
      'data-card-options-open': ''
    },
    label: 'オプション',
    sub: 'BGM・演出',
    ico: '⚙️',
    tone: 'text-fuchsia-100',
    onClick: go('options')
  }];
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-card-top": "top",
    className: "mhms-stage relative flex h-full min-h-0 flex-1 flex-col overflow-hidden text-white"
  }, React.createElement(RhythmModeSelectStage, {
    notes: false
  }), rankOpen && rankXp !== null && React.createElement(CardRankDetail, {
    xp: rankXp,
    onClose: () => setRankOpen(false)
  }), React.createElement("header", {
    className: "relative z-10 flex shrink-0 items-center gap-1.5 border-b border-fuchsia-300/20 bg-slate-950/55 px-2 py-1 backdrop-blur-sm"
  }, React.createElement("button", {
    type: "button",
    "aria-label": exitLabel,
    onClick: onExit,
    className: "min-h-[44px] min-w-[44px] shrink-0 rounded-xl text-lg font-black text-slate-300 active:scale-90"
  }, "←"), React.createElement("div", {
    className: "min-w-0 flex-1 leading-none"
  }, React.createElement("small", {
    className: "block truncate text-[8px] font-black tracking-[0.2em] text-fuchsia-300"
  }, "MF BATTLE CARD ・ TOP"), React.createElement("b", {
    className: "mhms-title block truncate text-lg font-black leading-tight tracking-wider"
  }, "MFバトルカード"), React.createElement("small", {
    className: "block truncate text-[9px] font-black text-slate-300/90"
  }, debug ? 'デバッグ専用(まだ公開していません)' : 'カードで助手やブリーダーと対戦しよう')), rankXp !== null && React.createElement(CardRankChip, {
    xp: rankXp,
    onOpen: () => setRankOpen(true),
    showName: false,
    cls: assistShown && assist.modeSelectArt ? 'hidden landscape:inline-flex' : ''
  }), React.createElement("span", {
    "data-card-point-pill": true,
    className: "shrink-0 rounded-full border border-amber-300/50 bg-slate-950/70 px-2.5 py-1 text-[11px] font-black text-amber-100"
  }, React.createElement("span", {
    "aria-hidden": "true"
  }, "🎟️"), " ", React.createElement("span", {
    "data-card-point": true
  }, save.point))), React.createElement("div", {
    className: `relative z-[1] flex min-h-0 flex-1 flex-col overflow-y-auto landscape:flex-row landscape:overflow-hidden ${assistShown && assist.modeSelectArt ? '' : 'portrait:justify-center'}`
  }, React.createElement(ModeSelectAssistantPanel, {
    assistant: topAssistantShown,
    showArt: assist.modeSelectArt,
    showComment: assist.modeSelectComment,
    onToggle: toggleAssist
  }), rankXp !== null && assistShown && assist.modeSelectArt && React.createElement(CardRankChip, {
    xp: rankXp,
    onOpen: () => setRankOpen(true),
    cls: "absolute right-4 top-3 z-10 landscape:hidden"
  }), React.createElement("div", {
    "data-card-top-menu": true,
    className: "shrink-0 space-y-2 p-3 landscape:flex landscape:min-h-0 landscape:flex-1 landscape:shrink landscape:flex-col landscape:overflow-y-auto landscape:py-2 landscape:[&>*:first-child]:mt-auto landscape:[&>*:last-child]:mb-auto [@media(orientation:landscape)_and_(max-height:360px)]:space-y-1.5"
  }, !assistShown && topAssistant && React.createElement(ModeSelectAssistToggles, {
    assistant: topAssistant,
    showArt: assist.modeSelectArt,
    showComment: assist.modeSelectComment,
    onToggle: toggleAssist,
    cls: "justify-end",
    withLabel: true
  }), activeDeck && React.createElement("button", {
    type: "button",
    "data-card-active-deck": true,
    onClick: go('decks'),
    className: "mhms-glass mhms-in flex w-full min-w-0 items-center gap-2 rounded-xl px-2.5 py-1.5 text-left active:scale-[.98] [@media(orientation:landscape)_and_(max-height:360px)]:py-1"
  }, React.createElement("small", {
    className: "shrink-0 text-[10px] font-black text-slate-400"
  }, "いまのデッキ"), React.createElement("b", {
    className: "min-w-0 flex-1 truncate text-[12px] font-black text-white"
  }, activeDeck.name), React.createElement("span", {
    "aria-hidden": "true",
    className: "flex shrink-0 -space-x-2"
  }, activeDeck.monsters.map(no => {
    const m = cardMonsterOf(db, no);
    return m ? React.createElement("img", {
      key: no,
      src: CARD_IMG(m.img),
      alt: "",
      className: "h-8 w-6 [@media(orientation:landscape)_and_(max-height:360px)]:h-6 [@media(orientation:landscape)_and_(max-height:360px)]:w-[18px] rounded-[3px] border border-white/40 object-cover"
    }) : null;
  }))), weekly.map(w => React.createElement(CardRewardBand, {
    key: w.id,
    tag: "weekly",
    busy: weeklyBusy,
    onClaim: () => {
      void claimWeekly(w);
    },
    title: `${w.key.slice(5).replace('-', '/')}からの週の週間報酬`,
    lines: [`MASTER の勝ち数 ${w.wins}勝・${w.place}位`, `ビートP +${w.point.toLocaleString()}`]
  })), deckRewards.length > 0 && React.createElement(CardRewardBand, {
    tag: "deck",
    busy: deckRewardBusy,
    onClaim: () => {
      void claimDeckRewards();
    },
    title: "デッキ登録の報酬",
    lines: [`あなたのデッキが戦われた・借りられた ${deckRewards.reduce((a, r) => a + r.uses, 0)}回ぶん`, `ビートP +${deckRewards.reduce((a, r) => a + r.amount, 0).toLocaleString()}`]
  }), notice && React.createElement("p", {
    "data-card-top-notice": true,
    className: `text-[12px] font-bold text-amber-200 [@media(orientation:landscape)_and_(max-height:420px)]:truncate [@media(orientation:landscape)_and_(max-height:420px)]:text-[11px] [@media(orientation:landscape)_and_(max-height:420px)]:leading-snug`,
    style: JA_LABEL_STYLE,
    title: notice
  }, jaWrap(notice)), firstGlow && React.createElement("p", {
    "data-card-first-glow-note": true,
    className: "text-center text-[12px] font-black text-yellow-200",
    style: JA_LABEL_STYLE
  }, "まずはここ！コンピューターと対戦してみよう ▼"), React.createElement("div", {
    "data-card-top-cards": true,
    className: "grid grid-cols-2 gap-2"
  }, bigCards.map((c, idx) => {
    const glow = firstGlow && c.key === 'cpu';
    const btn = React.createElement("button", _extends({
      type: "button"
    }, c.attr, glow ? {
      'data-card-first-glow': ''
    } : {}, {
      disabled: !!c.disabled,
      onClick: c.onClick,
      className: `${glow ? 'w-full ' : ''}mhms-card mhms-in flex min-h-[84px] min-w-0 flex-col items-start justify-center gap-1 bg-gradient-to-br ${c.grad} px-3 text-left text-slate-950 active:scale-[.97] disabled:opacity-50 landscape:min-h-[76px] [@media(orientation:landscape)_and_(max-height:360px)]:min-h-[58px] [@media(orientation:landscape)_and_(max-height:330px)]:min-h-[46px] [@media(orientation:landscape)_and_(max-height:360px)]:gap-0`,
      style: {
        animationDelay: `${0.05 + idx * 0.06}s`
      }
    }), React.createElement("span", {
      "aria-hidden": "true",
      className: "mhms-mark"
    }, c.mark), React.createElement("span", {
      "aria-hidden": "true",
      className: "mhms-ico relative text-3xl leading-none [@media(orientation:landscape)_and_(max-height:330px)]:hidden"
    }, c.ico), React.createElement("span", {
      className: "relative min-w-0"
    }, React.createElement("b", {
      className: "block text-[18px] font-black italic leading-tight"
    }, c.label), React.createElement("small", {
      className: "block text-[10px] font-black leading-tight text-slate-900/80"
    }, c.sub)));
    return glow ? React.createElement("div", {
      key: c.key,
      className: "mhcard-first-glow flex"
    }, btn) : React.createElement(React.Fragment, {
      key: c.key
    }, btn);
  })), React.createElement("div", {
    "data-card-top-shortcuts": true,
    className: "mhms-in grid grid-cols-4 gap-1.5",
    style: {
      animationDelay: '.28s'
    }
  }, smallButtons.map(b => React.createElement("button", _extends({
    key: b.key,
    type: "button"
  }, b.attr, {
    onClick: b.onClick,
    className: `mhms-glass flex min-h-[52px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 leading-none active:scale-95 [@media(orientation:landscape)_and_(max-height:360px)]:min-h-[40px] [@media(orientation:landscape)_and_(max-height:360px)]:flex-row [@media(orientation:landscape)_and_(max-height:360px)]:gap-1 ${b.tone}`
  }), React.createElement("span", {
    "aria-hidden": "true",
    className: "text-lg"
  }, b.ico), React.createElement("b", {
    className: "text-[11px] font-black"
  }, b.label), b.sub && React.createElement("small", {
    className: "text-[9px] font-black text-slate-300/90 [@media(orientation:landscape)_and_(max-height:360px)]:hidden"
  }, b.sub)))), debug && React.createElement("div", {
    className: `${SCREEN_PANEL_FLAT_CLASS} space-y-1`
  }, React.createElement("div", {
    className: "grid grid-cols-2 gap-1"
  }, React.createElement("button", {
    type: "button",
    "data-card-pack-art-demo": true,
    className: "mh-button mh-button-secondary min-h-[40px] rounded-xl border border-white/20 bg-slate-800 text-[11px] font-black",
    onClick: () => {
      Audio_.fgSe.tap();
      setView('packArt');
    }
  }, "パックの絵の見本"), React.createElement("button", {
    type: "button",
    "data-card-pack-open-demo": true,
    className: "mh-button mh-button-secondary min-h-[40px] rounded-xl border border-white/20 bg-slate-800 text-[11px] font-black",
    onClick: () => {
      const a = cardOpenPack(db, 'p1', {
        collection: {},
        pity: {}
      }, Math.random);
      const b = cardOpenPack(db, 'p1', {
        collection: a.collection,
        pity: {}
      }, Math.random);
      const alt = Object.values(db.monsters).find(m => cardPackIdOf(db, m.no) === 'p1' && /別絵/.test(m.variant || ''));
      const kira = Object.values(db.monsters).find(m => cardPackIdOf(db, m.no) === 'p1' && m.variant === 'キラ');
      a.cards[a.cards.length - 1] = {
        no: alt.no,
        slot: 'mon',
        rarity: 'alt',
        dup: false,
        point: 0
      };
      b.cards[b.cards.length - 1] = {
        no: kira.no,
        slot: 'mon',
        rarity: 'kira',
        dup: false,
        point: 0
      };
      setPackDemo({
        packId: 'p1',
        packs: [a.cards, b.cards],
        dupPoint: 0,
        cost: 0,
        demo: true
      });
      setView('packOpen');
    }
  }, "パックを開ける見本")), React.createElement("div", {
    className: "grid grid-cols-5 gap-1",
    "data-card-raid-debug": true
  }, CARD_RAID_TIERS.map((t, i) => React.createElement("button", {
    key: i,
    type: "button",
    "data-card-raid-debug-tier": i,
    className: "mh-button mh-button-secondary min-h-[40px] rounded-xl border border-red-400/40 bg-slate-800 text-[10px] font-black",
    onClick: () => {
      Audio_.fgSe.tap();
      setRaid(null);
      setRaidDone(null);
      const rc = {
        debug: true,
        tierIndex: i,
        tierName: `段階${i + 1}`,
        onStart: async () => true,
        onResult: async () => ({
          ok: false,
          debug: true
        }),
        onClose: () => {}
      };
      setRaid(rc);
      setDeckPick({
        next: 'raid',
        pick: {
          who: 'raid',
          level: t.level,
          raid: rc
        }
      });
      setView('deckPick');
    }
  }, "ボス", i + 1))), React.createElement("button", {
    type: "button",
    "data-card-event-bonus-debug": true,
    className: "mh-button mh-button-secondary min-h-[40px] w-full rounded-xl border border-emerald-400/40 bg-slate-800 text-[11px] font-black",
    onClick: () => {
      Audio_.fgSe.tap();
      cardEventBonusForce = !cardEventBonusForce;
      setNotice(cardEventBonusForce ? `${CARD_EVENT_BONUS.name}の倍を入れました(次の対戦から・読み込み直すと切れます)` : `${CARD_EVENT_BONUS.name}の倍を切りました`);
    }
  }, "イベントの倍(入/切)"), React.createElement("select", {
    "data-card-result-demo-who": true,
    value: demoWho,
    onChange: e => setDemoWho(e.target.value),
    className: "w-full rounded-lg border border-white/20 bg-slate-800 px-2 py-1 text-[12px] font-bold text-white"
  }, allAssistants.filter(x => CARD_AI_HABITS[x.id] && cardFoeReleased(x.id)).map(x => React.createElement("option", {
    key: x.id,
    value: x.id
  }, "見本の相手: ", x.name))), React.createElement("div", {
    className: "grid grid-cols-2 gap-1"
  }, [['in', '結果の見本(周回が入る)'], ['out', '結果の見本(入らない)']].map(([k, label]) => React.createElement("button", {
    key: k,
    type: "button",
    "data-card-result-demo": k,
    className: "mh-button mh-button-secondary min-h-[40px] rounded-xl border border-white/20 bg-slate-800 text-[11px] font-black",
    onClick: () => {
      const facts = {
        ownTurns: 8,
        kos: 2
      };
      const reward = cardCpuReward(cardNormalizeDaily(null, cardTodayJst()), 'normal', 'win', facts);
      setResult({
        demo: true,
        outcome: 'win',
        reward,
        opened: null,
        saved: true,
        who: demoWho,
        level: 'normal',
        loops: cardCpuLoops('normal', 'win', facts),
        quick: k === 'in' ? {
          quickDifficulty: 'Normal'
        } : null,
        facts,
        rankGain: k === 'in' && typeof cardLevelAfter === 'function' ? cardLevelAfter({
          xp: 310
        }, {
          kind: 'cpu',
          level: 'normal',
          outcome: 'win',
          today: 'demo'
        }) : null
      });
      setView('result');
    }
  }, label))), React.createElement("div", {
    className: "text-[11px] font-bold text-slate-400"
  }, "デバッグ: MFバトルカードの記録(mh_card_* の新しいキーだけ)"), React.createElement("button", {
    type: "button",
    "data-card-motion-demo": true,
    className: "mh-button mh-button-secondary min-h-[44px] w-full rounded-xl border border-white/20 bg-slate-800 text-[12px] font-black",
    onClick: () => {
      const demo = cardMotionDemo(db);
      setResult(null);
      setGame({
        key: `demo-${Date.now()}`,
        st: demo.st,
        who: 'mua',
        level: 'easy',
        demo: {
          steps: demo.steps
        }
      });
      onBgm && onBgm(CARD_AI_BGM.mua);
      onNavigate('CARD_BATTLE');
    }
  }, "技の動きの見本を流す(保存しない)"), React.createElement("button", {
    type: "button",
    className: "mh-button mh-button-danger min-h-[44px] w-full rounded-xl text-[12px] font-black",
    onClick: () => setConfirmReset(true)
  }, "MFバトルカードの記録を消して、スターター選びからやり直す")))), detail && React.createElement(CardDetailModal, {
    db: db,
    no: detail,
    onClose: () => setDetail(null)
  }), confirmReset && React.createElement(ConfirmSheet, {
    title: "MFバトルカードの記録を消しますか？",
    message: '持っているカード・デッキ・ビートP・戦績・スターターの印を消します。\nほかのモードの保存データには触れません。',
    confirmLabel: "消す",
    danger: true,
    onCancel: () => setConfirmReset(false),
    onConfirm: async () => {
      setConfirmReset(false);
      await Promise.all(Object.values(CARD_SAVE_KEYS).map(k => storeSet(k, null)));
      setNotice('');
      await load();
    }
  }));
};
