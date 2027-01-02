// ===== モンヒロサクセスの素材(2026-12-22 社長「もっと頑張って仕上げてみて」) =====
// 木の看板・金の縁・印・庭を、立体から描き出した絵に替える(元の道具: tools/ui/render-kit/)。いまはメイン画面1枚の見本。
// 'a' = 並びは今と同じ / 'b' = 庭を画面の上半分いっぱいに広げ、情報を上に重ねる / 'c' = 庭を上いっぱい・情報はその下
// b と c は、助手の吹き出しを庭の下のふちに重ねる。行動のボタンの場所と順番はどれも同じ
// 公開の印 RELEASE_FLAGS.monsucKit(偽)の後ろ。見本を撮るときだけ window.__MSX_KIT = 'a' | 'b'。何も保存しない
const msxKit = () => (typeof RELEASE_FLAGS !== 'undefined' && (RELEASE_FLAGS.monsucKit || (RELEASE_FLAGS.monsucBeta4 === true ? 'b' : ''))) || (typeof window !== 'undefined' && window.__MSX_KIT) || '';
const MSX_KIT_ART = Object.freeze({ imageDir: 'images/success/scenes-3d', done: ['home-spring-day', 'home-spring-evening', 'home-spring-night', 'home-summer-day', 'home-summer-evening', 'home-summer-night', 'home-autumn-day', 'home-autumn-evening', 'home-autumn-night', 'home-winter-day', 'home-winter-evening', 'home-winter-night'] });
const msxKitBg = (name) => (msxKit() && MSX_KIT_ART.done.includes(name) ? `${MSX_KIT_ART.imageDir}/${name}.webp` : null);
// 印の並び(images/success/kit/icons.webp・横6つ)。tools/ui/render-kit/icons.py の SET と同じ順
const MSX_KIT_ICONS = ['rest', 'train', 'stats', 'clinic', 'play', 'shugyo', 'cup', 'bag', 'look', 'log', 'menu', 'pause', 'life', 'stress', 'loyal', 'pop', 'pow', 'wise', 'hit', 'eva', 'tough', 'apt', 'tag', 'peak', 'spring'];
const msxKitIcon = (k) => { const i = msxKit() ? MSX_KIT_ICONS.indexOf(k) : -1; return i < 0 ? null : <i className="msx-mk k3" aria-hidden="true" style={{ backgroundPosition: `${(i % 6) * 20}% ${Math.floor(i / 6) * 25}%` }}/>; };
// 編成の列などの小さい顔(42px以下・染色なし)は、本体と同じ範囲を先に切り取った小さい写しを使う(tools/image/make-monster-face-small.js)
const MSX_FACE_S = Object.freeze({ imageDir: 'images/monster-face-s', ids: ['Mocchi', 'Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Mia', 'Pandora', 'Monol', 'Oboro', 'Plant', 'Zan', 'Eiki', 'KenshiMocchi', 'Mitarashi', 'Ark', 'Iblis', 'Snegurochka', 'Undine', 'Yaobikuni', 'Yggdrasil', 'MelWhip', 'Melody', 'Kuromy', 'Ghost', 'Spooky', 'Illumine', 'Dreamy', 'Kyubi', 'Orihime', 'Floriel'] });
const msxFaceS = (species, colors) => (msxKit() && MSX_FACE_S.ids.includes(species) && !(Array.isArray(colors) && colors.some(Boolean)) ? `${MSX_FACE_S.imageDir}/${species}.webp` : '');
const msxFaceSm = (src) => (msxKit() && typeof mhSmallArt === 'function' ? mhSmallArt(src) : src);
// 2枚目の印(images/success/kit/icons2.webp・横6つ×5段)。tools/ui/render-kit/icons.py の set=icons2 と同じ順
const MSX_KIT_ICONS2 = ['ticket', 'coin', 'spark', 'fist', 'bow', 'scope', 'crown', 'leaf', 'moon', 'summer', 'autumn', 'winter', 'mount', 'horn', 'wall', 'ribbon', 'gem', 'flag', 'note', 'juice', 'dango', 'hour', 'rainbow', 'lock', 'candy', 'bolt', 'popper', 'whistle', 'check', 'cross'];
// 文の中の絵文字を、描いた印に替える(素材のときだけ。ほかは文をそのまま返す)
const MSX_KIT_EMO = Object.freeze({ '❤️': 'life', '🏋️': 'pow', '📖': 'wise', '🎯': 'hit', '👣': 'eva', '🛡️': 'tough', '👟': 'eva', '🥊': 'fist', '🎫': 'ticket', '💰': 'coin', '✨': 'spark', '🔥': 'peak', '🏆': 'cup', '🤜': 'fist', '👊': 'fist', '🏹': 'bow', '🔭': 'scope', '🤝': 'tag', '⚔': 'shugyo', '🧱': 'wall', '🎺': 'horn', '🌿': 'leaf', '🌑': 'moon', '🌸': 'spring', '🌻': 'summer', '🍁': 'autumn', '⛄': 'winter', '🏟': 'flag', '👑': 'crown', '🎀': 'ribbon', '🗻': 'mount', '🌅': 'crown', '🌊': 'crown', '🦁': 'crown', '🏔': 'crown', '🏮': 'life', '♦️': 'gem', '🔷': 'gem', '💚': 'gem', '🔶': 'gem', '🟣': 'gem', '📊': 'stats', '🛌': 'rest', '🎈': 'play', '🏥': 'clinic', '⭐': 'pop', '🏅': 'loyal', '🎖️': 'loyal', '🎵': 'note', '🥤': 'juice', '🍡': 'dango', '⏳': 'hour', '🌈': 'rainbow', '🔒': 'lock', '🥰': 'candy', '🍬': 'candy', '😨': 'bolt', '⚡': 'bolt', '💖': 'loyal', '🎉': 'popper', '🤗': 'tag', '🫡': 'whistle', '📣': 'whistle', '👀': 'look', '🍵': 'juice', '🌟': 'pop', '😤': 'peak', '💪': 'train', '🌱': 'leaf', '✖': 'cross', '💗': 'life', '💞': 'life', '📯': 'horn', '💥': 'fist', '🧩': 'tag', '📈': 'stats', '🎓': 'crown', '🧬': 'tag', '🔍': 'look', '🔋': 'bolt', '⭕': 'check', '❌': 'cross', '🙅': 'cross' });
const MSX_KIT_EMO_RE = new RegExp(`(${Object.keys(MSX_KIT_EMO).sort((a, b) => b.length - a.length).join('|')})`, 'g');
// 絵文字1つを、親の部品の飾り(data-ki)で描くときの名前。素材でないときは undefined(絵文字のまま)
const msxKiOf = (e) => (msxKit() && typeof e === 'string' ? MSX_KIT_EMO[e.trim()] : undefined);
// 先頭の絵文字を外した字(印は msxKiOf(先頭の絵文字) で親に付ける)
const msxKiSplit = (t) => { const m = msxKit() ? /^(\S+)\s+(.*)$/.exec(String(t)) : null; return m && MSX_KIT_EMO[m[1]] ? { ki: MSX_KIT_EMO[m[1]], t: m[2] } : { t }; };
// 「スキップ」の送りの印。絵文字の ⏭ ⏩ は端末ごとに青い箱で出るので、素材のときは字の矢印にする
const msxSkipT = (t) => (msxKit() ? `${String(t).replace(/\s*[⏭⏩]\s*/g, '')} ≫` : t);
// アシスト効果の印(id → 印の名前)。61種ぶんの絵は描かず、意味の近い今の印を使う。同じ組(タブ)の中では同じ印を2つ使わない。表に無い物は元の絵文字のまま
const MSX_KIT_AP = Object.freeze({ sokoji: 'peak', kizuna: 'loyal', hirameki: 'spark', ochitsuki: 'check', itawari: 'life', ninzu: 'tag', trainlv: 'stats', gyakkyo: 'stress', hagemi: 'bolt', haru: 'spring', natsu: 'summer', aki: 'autumn', fuyu: 'winter', ninkigreat: 'whistle', challenge: 'crown', tsuika: 'train', kaifuku: 'juice', atooshi: 'hit', miharu: 'scope', kibarashi: 'play', kaketsuke: 'horn', shutsugen: 'flag', shuugou: 'tag', shitashi: 'leaf', tagpow: 'bolt', hitonatsu: 'candy', nakayoshi: 'life', shitsuke: 'wall', shoki: 'stats', genkai: 'lock', ticket0: 'ticket', tairyoku: 'juice', kuishinbo: 'dango', trchance: 'train', shchance: 'scope', gussuri: 'rest', asobi: 'play', tsukisoi: 'clinic', genki: 'spark', shugyo: 'shugyo', shugyotoku: 'crown', waza: 'wise', chokyo: 'mount', wazakazu: 'log', shugyohp: 'life', aptq: 'apt', shokin: 'coin', ikioi: 'stats', ninki: 'pop', kokoroe: 'log', ticket: 'ticket', rivaldamashii: 'flag', event: 'popper', peak: 'peak', yobimizu: 'note', mejirushi: 'look', joshu: 'bolt', aidcome: 'look', aidtrain: 'fist', aidluck: 'rainbow', aidtrust: 'candy', aidkeisho: 'ribbon', gatsu: 'fist', miseba: 'note', mitate: 'look', kensho: 'check', mimamori: 'moon' });
const msxKitAp = (id) => (msxKit() ? MSX_KIT_AP[id] : undefined);
// 札の中の全身(幅130px以下・染色なし)に使う小さい写し(tools/image/make-monster-face-small.js)。無い種類は ''(呼ぶ側が元の絵を使う)
const MSX_BODY_S = Object.freeze({ imageDir: 'images/monster-body-s' });
const msxBodyS = (species) => (msxKit() && MSX_FACE_S.ids.includes(species) ? `${MSX_BODY_S.imageDir}/${species}.webp` : '');
const msxKe = (text) => (typeof text !== 'string' || !msxKit() ? text : text.split(MSX_KIT_EMO_RE).map((x, i) => (MSX_KIT_EMO[x] ? <i key={i} className="msx-ke" aria-hidden="true" data-ki={MSX_KIT_EMO[x]}/> : x)));
// 助手ごとの色。新しい助手も MSX_AIDLOOK に色を足せば染まる
const msxKitAidVars = () => (typeof MSX_AIDLOOK === 'object' ? Object.keys(MSX_AIDLOOK).map((a) => `.msx.kit[data-msx-aidlook="${a}"]{--lk:${MSX_AIDLOOK[a].main};--lkd:${MSX_AIDLOOK[a].deep}}`).join('') : '');
// 入った最初の画面で板や印が遅れて出ないよう、モンサクルームを開いた時に先に読んでおく(合わせて約250KB・1回だけ)
let msxKitWarmed = false;
// 見た目の決まりは <head> に1つだけ置く(画面の中に style の部品を増やさない)。庭の絵(--kg)は、その月の物
const msxKitStyle = (css, bg) => { if (typeof document === 'undefined') return null; let e = document.querySelector('style[data-msx-kit]'); if (!e) { e = document.createElement('style'); e.setAttribute('data-msx-kit', ''); document.head.appendChild(e); } const t = `${css}.msx.kit{--kg:url("${bg || 'images/success/scenes-3d/home-spring-day.webp'}")}`; if (e.textContent !== t) e.textContent = t; return null; };
//   部屋では使わないトレーニングのメダル(train)だけは、育成に入ってから読む(playing)
const msxKitWarm = (playing = false) => { if (!msxKit() || typeof Image === 'undefined') return; const get = (u) => { const i = new Image(); i.src = u; }; if (playing) { get(MSX_KIT_SKIN.art.train); return; } if (msxKitWarmed) return; msxKitWarmed = true; ['images/success/kit/icons.webp', 'images/success/kit/icons2.webp', ...Object.values(MSX_KIT_SKIN.art).filter((u) => u !== MSX_KIT_SKIN.art.train)].forEach(get); };
const MSX_KIT_H = '.msx.kit[data-msx-wood]'; // 木の見た目にする画面(msxKitWood)
// モンサクに入ってから出るまでを木にする(12/22 社長)。外の M/B管理から開いたマスモンの画面(fromOut)はほかの画面と同じ見た目のまま。入口の部屋(home)は、配置と中身は 56-monhero-success-main.jsx のまま、板とボタンの素材だけを替える
const msxKitWood = (view, fromOut) => (msxKit() && ((view === 'box' && !fromOut) || ['home', 'play', 'start', 'basemon'].includes(view)) ? '' : undefined);
// ===== 素材の表: 板・枠・ボタンの絵と、その上の字の色はここだけで替える =====
// 別の素材(木のほか)にする時は、同じ名前・同じ切る位置の絵を描いて(tools/ui/render-kit/README.md の表)、この表の置き場所と色を替える。CSS のほうは触らない
const MSX_KIT_SKIN = Object.freeze({
  art: Object.freeze({
    board: 'images/success/kit/board.webp',
    boardoff: 'images/success/kit/boardoff.webp',
    boardtag: 'images/success/kit/boardtag.webp',
    foot: 'images/success/kit/foot.webp',
    go: 'images/success/kit/go.webp',
    strip: 'images/success/kit/strip.webp',
    hero: 'images/success/kit/hero.webp',
    frame: 'images/success/kit/frame.webp',
    talk: 'images/success/kit/talk.webp',
    gauge: 'images/success/kit/gauge.webp',
    desk: 'images/success/kit/desk.webp',
    train: 'images/success/kit/train.webp',
  }),
  color: Object.freeze({ board: '#3a2010', foot: '#ffeecb', panel: '#1a0f08cc' }), // 明るい板の字 / 濃い板の字 / 中身の枠の地
});
const MSX_KIT_VARS = `.msx.kit{${Object.keys(MSX_KIT_SKIN.art).map((k) => `--k-${k}:url("${MSX_KIT_SKIN.art[k]}")`).join(';')};${Object.keys(MSX_KIT_SKIN.color).map((k) => `--kc-${k}:${MSX_KIT_SKIN.color[k]}`).join(';')}}`;
// 親の部品に data-ki="名前" を付けると、その前に印を描く(印のための部品を増やさない)
const MSX_KIT_KI = `.msx.kit [data-ki]::before{content:'';display:inline-block;flex:none;width:20px;height:20px;margin-right:2px;vertical-align:middle;background:url("images/success/kit/icons.webp") 0 0/600% 500% no-repeat}` + MSX_KIT_ICONS.map((k, i) => `.msx.kit [data-ki="${k}"]::before{background-position:${(i % 6) * 20}% ${Math.floor(i / 6) * 25}%}`).join('') + MSX_KIT_ICONS2.map((k, i) => `.msx.kit [data-ki="${k}"]::before{background-image:url("images/success/kit/icons2.webp");background-size:600% 500%;background-position:${(i % 6) * 20}% ${Math.floor(i / 6) * 25}%}`).join('') + '.msx .msx-ke{font-style:normal;display:inline-block;line-height:1}.msx.kit .msx-ke::before{width:1.35em;height:1.35em;margin:-.2em .06em -.12em 0}';
// 2つ目の印(字のうしろ): data-ki2
const MSX_KIT_KI2 = [...MSX_KIT_ICONS.map((k, i) => [k, i, 'icons', 5]), ...MSX_KIT_ICONS2.map((k, i) => [k, i, 'icons2', 5])].map(([k, i, f]) => `.msx.kit [data-ki2="${k}"]::after{content:'';display:inline-block;width:1.35em;height:1.35em;vertical-align:middle;margin:-.2em 0 -.12em .1em;background:url("images/success/kit/${f}.webp") ${(i % 6) * 20}% ${Math.floor(i / 6) * 25}%/600% 500% no-repeat}`).join('');
const MSX_KIT_CSS = MSX_KIT_VARS + MSX_KIT_KI + MSX_KIT_KI2 + `
.msx.kit .msx-mk.k3{background:url("images/success/kit/icons.webp") 0 0/600% auto no-repeat;font-style:normal;overflow:hidden;width:20px;height:20px;margin-right:1px}
H{background:linear-gradient(180deg,#0000 40%,#0006),#1c120b var(--k-desk) 50% 100%/cover no-repeat}
H .v-pf.tag::after{content:'';width:17px;height:17px;right:-7px;top:-9px;background:url("images/success/kit/icons.webp") 80% 75%/600% auto no-repeat}
H .v-ft{background:none;border-top:0}
/* 看板(角と辺を分けた1枚の絵を伸ばす) */
H .v-p:not(.main){background:none;border:12px solid;border-image:var(--k-board) 40 fill/12px stretch;border-radius:12px;box-shadow:0 5px 5px -1px #0009;padding:0;color:var(--kc-board);text-shadow:0 1px 0 #fff3d0b3;overflow:visible}
H .v-p.off.off{border-image-source:var(--k-boardoff);color:#e4e2da;text-shadow:0 1px 0 #0008;box-shadow:none;filter:none}H .v-p.off.off small{color:#dcdad2}
H .v-p:not(.main) small{color:#5a3617;font-size:11px;font-weight:800}H .v-p small.pt{color:#a3210a}
H .v-p:not(.main){margin:0;line-height:1.15}H .v-p:not(.main) .e{height:32px;margin:-5px 0 1px}H .v-p .e::before{width:40px;height:40px;margin:-6px 0 0;filter:drop-shadow(0 2px 1px #0006)}
H .v-p.off .e::before{filter:grayscale(1) brightness(.9)}
H .v-p.main:not(.worn){background:none;border:0;border-image:none;box-shadow:none;overflow:visible;isolation:isolate;font-size:20px;letter-spacing:-.03em;padding:4px 6px 0;-webkit-text-stroke:5px #7a2506;paint-order:stroke fill;text-shadow:0 3px 0 #5b1a03}
H .v-p.main:not(.worn)::before{content:'';position:absolute;z-index:-1;left:-13px;right:-13px;top:-25px;bottom:-5px;background:var(--k-hero) 0 0/100% 100% no-repeat;filter:drop-shadow(0 5px 3px #0008)}
H .v-p.main small{font-size:11px;letter-spacing:-.05em;-webkit-text-stroke:3px #7a2506;text-shadow:none}H .v-p.main small::before{width:20px;height:20px;margin:-4px 1px -2px 0;vertical-align:middle}
H .v-p.main .mt{padding-left:18px}H .v-p.main .mt::before{position:absolute;left:-10px;top:-16px;width:58px;height:58px;margin:0;filter:drop-shadow(0 2px 1px #0007)}
H .v-act{margin-top:14px;gap:8px}H .v-act+.v-act{margin-top:9px}
H .v-p:not(.main):enabled:active{transform:translateY(4px);box-shadow:0 1px 1px #000a}
H .v-p.main:not(.worn):enabled:active{transform:translateY(4px) scale(.985);box-shadow:none}
H .v-p::after{left:0;right:0;top:0;bottom:0;width:auto;transform:none;border-radius:8px;background:linear-gradient(105deg,#fff0 30%,#ffffffb3 50%,#fff0 70%) 180% 0/60% 100% no-repeat}H .v-p:enabled:active::after{animation:msxKitSweep .38s ease-out}
@keyframes msxKitSweep{from{background-position:-120% 0}to{background-position:220% 0}}
H .v-ft>button:not(.go){background:none!important;border:11px solid!important;border-image:var(--k-foot) 40 fill/12px stretch!important;box-shadow:0 4px 4px -1px #0008!important;padding:0;color:var(--kc-foot);font-size:15px!important;text-shadow:0 2px 0 #2b1405}
H .v-ft>button::before{width:28px;height:28px;margin:-7px 4px -7px 0;vertical-align:middle}
.msx.kit.land:has(.v-scene.home) :is(.v-hd,.v-band){background:#1a0f08e6}H .v-hd .bk.pause{background:none;border:10px solid;border-image:var(--k-foot) 40 fill/11px stretch;box-shadow:0 3px 3px #0007;padding:0 2px;color:var(--kc-foot);text-shadow:0 2px 0 #2b1405}H .v-hd .bk.pause::before{width:20px;height:20px;margin:-4px 1px -4px -3px;vertical-align:middle}
/* 持ち物・詳しく・編成・能力 */
H .v-under{position:relative;z-index:3}H .v-bagb{overflow:visible;background:none;border:9px solid;border-image:var(--k-board) 40 fill/10px stretch;box-shadow:0 4px 4px -1px #0008;padding:0;color:var(--kc-board)}H .v-bagb::before{position:static;border-radius:0;width:36px;height:36px;min-height:36px;margin:-16px auto -5px;display:block;filter:drop-shadow(0 2px 1px #0006)}H .v-bagb small{font-size:10.5px;white-space:nowrap}
H .v-bagb>i{z-index:2;right:-13px;top:-14px}
H .v-party.row,H .v-st{background:var(--kc-panel);border:0;border-radius:9px;box-shadow:0 0 0 1.5px #c9963f,inset 0 2px 5px #000a}
H .v-st .v-sthd{background:none;border-bottom:1px solid #c9963f66}
H .v-st>div{border-left:1px solid #c9963f40;box-shadow:none}
H .v-st small[data-ki]::before{width:15px;height:15px;margin:-3px 1px -2px 0;vertical-align:middle}H .v-st small{white-space:nowrap;letter-spacing:-.06em}
H .v-sttg{background:none;border:8px solid;border-image:var(--k-board) 40 fill/9px stretch;box-shadow:none;padding:0 1px;color:var(--kc-board)}H .v-sttg::before{width:18px;height:18px;margin:-4px 0;vertical-align:middle}
/* 助手の吹き出し・名札 */
H .v-sayrow .bub{background:none;border:10px solid;border-image:var(--k-talk) 34 fill/11px stretch;box-shadow:none;padding:0 3px;filter:drop-shadow(0 2px 2px #0007)}
H .v-scene.home .msx-roam .v-nm{bottom:calc(var(--mb,25%) - 30px)}H .v-nm{background:none;border:8px solid;border-image:var(--k-board) 40 fill/9px stretch;box-shadow:none;padding:0 5px;color:var(--kc-board);filter:drop-shadow(0 2px 2px #0008)}
H .v-chip{background:#1a0f08d9;border:0;box-shadow:0 0 0 1.5px #d9a94c;border-radius:7px}H .v-chip.hot{background:#b8330f;box-shadow:0 0 0 1.5px #ffd96a,0 2px 3px #0008}
H .v-chip::before{width:20px;height:20px;margin:-4px 1px -3px -2px;vertical-align:middle}
/* ゲージ: 金の管 */
H .v-ga .tr{height:18px;border:0;background:none;box-shadow:none;border-radius:9px;overflow:visible;isolation:isolate}
H .v-ga .tr::before{content:'';position:absolute;inset:0;z-index:-1;border:9px solid;border-image:var(--k-gauge) 26 fill/9px stretch}
H .v-ga .tr i{top:4px;bottom:4px;left:4px;height:auto;border-radius:5px;max-width:calc(100% - 8px);box-shadow:inset 0 3px 0 #ffffff80,inset 0 -3px 0 #0003}
H .v-ga .tr::after{inset:4px;border-radius:5px;background:repeating-linear-gradient(90deg,#0000 0 calc(25% - 1px),#0006 calc(25% - 1px) 25%)}
H .v-ga>span::before{width:24px;height:24px;margin:-4px 2px -4px -4px}H .v-b3 [data-ki]::before{width:20px;height:20px;margin:-4px 0}
/* 庭 */
H .v-scene.home .sh{background:none!important}H .v-scene.home .sh::after,H .v-scene.home::after{display:none!important}
H .v-scene.home .bg{object-position:50% 100%;max-width:none}
H .v-scene.home .gr{height:7%;background:radial-gradient(ellipse,#1c0d06d9 0,#1c0d0680 42%,#1c0d0600 72%)}
/* --- A: 並びは今と同じ --- */
.msx.kit-a:has(.v-scene.home) .v-hd,.msx.kit-a:has(.v-scene.home) .v-band{background:#1a0f08a6}
.msx.kit-a:has(.v-scene.home) .v-band{border-bottom:2px solid #d9a94c}
.msx.kit-a .v-scene.home{border:13px solid;border-image:var(--k-frame) 62/21px stretch;border-radius:14px;box-shadow:0 5px 6px #0008;background:none}
.msx.kit-a .v-scene.home .bg{inset:-7px;width:calc(100% + 14px);height:calc(100% + 14px);object-position:50% 68%}
/* --- B: 庭を上半分いっぱいに --- */
.msx.kit-w:has(.v-scene.home) .v-body{overflow:visible}
.msx.kit-w:not(.land):has(.v-scene.home) .v-hd,.msx.kit-w:not(.land):has(.v-scene.home) .v-band,.msx.kit-w:not(.land):has(.v-scene.home) .v-sayrow{position:relative;z-index:3;background:none;border:0;box-shadow:none}
.msx.kit-w:not(.land):has(.v-scene.home) .v-hd .ti,.msx.kit-b:has(.v-scene.home) .v-band :is(.ph,.ph small,.n,.v-pow small,.v-ga>span,.v-ga b,.v-b3 span){-webkit-text-stroke:3px #160a1c;paint-order:stroke fill}
.msx.kit-w:not(.land):has(.v-scene.home) .v-body>*{order:3}.msx.kit-w:not(.land):has(.v-scene.home) .v-body>.v-scene.home{order:1;margin:-44px -10px -14px;z-index:0;border:0;border-radius:0;box-shadow:none;overflow:visible;background:none}.msx.kit-w:not(.land):has(.v-scene.home) .v-body>.v-sayrow{order:2;margin-top:-46px;margin-bottom:2px}
.msx.kit-w:not(.land):has(.v-scene.home).kit-b .v-body>.v-band{order:0}.msx.kit-w:not(.land):has(.v-scene.home).kit-b .v-body>.v-scene.home{margin-top:-182px}.msx.kit-w:not(.land):has(.v-scene.home).kit-b .v-body>.v-sayrow{margin-bottom:8px}
.msx.kit-w:not(.land):has(.v-scene.home) .v-scene.home .bg{height:calc(100% + 10px);-webkit-mask:linear-gradient(#000 92%,#0000);mask:linear-gradient(#000 92%,#0000)}
.msx.kit-w:not(.land):has(.v-scene.home).kit-b .v-scene.home .sh{background:linear-gradient(180deg,#0d0a1f99 0,#0d0a1f8c 62px,#0d0a1fb8 100px,#0d0a1fb8 170px,#0d0a1f00 226px)!important}
.msx.kit-w:not(.land):has(.v-scene.home) .v-scene.home .v-chips{top:50px}.msx.kit-w:not(.land):has(.v-scene.home).kit-b .v-scene.home .v-chips{top:186px}
.msx.kit-w:not(.land):has(.v-scene.home):not(.s320) .v-body .v-scene.home .mon{height:47%;bottom:30%}.msx.kit-w:not(.land):has(.v-scene.home):not(.s320) .v-scene.home .gr{bottom:28.500%;width:36%}.msx.kit-w:not(.land):has(.v-scene.home):not(.s320) .v-scene.home .msx-roam .v-nm{bottom:calc(30% - 27px)}
.msx.kit-w:not(.land):has(.v-scene.home).kit-b:not(.s320) .v-body .v-scene.home .mon{height:32%;bottom:23%}.msx.kit-w:not(.land):has(.v-scene.home).kit-b:not(.s320) .v-scene.home .gr{bottom:21.500%;width:32%}.msx.kit-w:not(.land):has(.v-scene.home).kit-b:not(.s320) .v-scene.home .msx-roam .v-nm{bottom:calc(23% - 27px)}
/* 背の低い縦(320 など): 板を薄くして、庭の高さを空ける */
.msx.kit.s320:has(.v-scene.home) .v-p:not(.main){border-width:7px;border-image-width:9px;min-height:44px;height:44px;grid-template-columns:auto auto;column-gap:2px;white-space:nowrap}.msx.kit.s320:has(.v-scene.home) .v-p:not(.main) .e{height:20px;margin:0}.msx.kit.s320:has(.v-scene.home) .v-p .e::before{width:24px;height:24px;margin:-3px 0 0}.msx.kit.s320:has(.v-scene.home) .v-p:not(.main) small{font-size:10px;letter-spacing:-.08em;line-height:1.1}
.msx.kit.s320:has(.v-scene.home) .v-p.main{height:44px;min-height:44px;padding:0 4px}.msx.kit.s320:has(.v-scene.home) .v-p.main:not(.worn)::before{top:-17px;left:-8px;right:-8px}.msx.kit.s320:has(.v-scene.home) .v-p.main .mt::before{width:36px;height:36px;left:-9px;top:-16px}.msx.kit.s320:has(.v-scene.home) .v-p.main .mt{padding-left:10px}.msx.kit.s320:has(.v-scene.home) .v-p.main small{font-size:9.8px;letter-spacing:-.07em}.msx.kit.s320:has(.v-scene.home) .v-p.main small::before{width:14px;height:14px}
.msx.kit.s320:has(.v-scene.home) .v-act{margin-top:10px}.msx.kit.s320:has(.v-scene.home) .v-act+.v-act{margin-top:6px}.msx.kit.s320:has(.v-scene.home) .v-st .br,.msx.kit.s320:has(.v-scene.home) .v-st .mxv{display:none}.msx.kit.s320:has(.v-scene.home) .v-ft>button:not(.go){min-height:44px;height:44px}.msx.kit.s320:has(.v-scene.home) .v-sayrow .bub{border-width:6px;border-image-width:9px}
.msx.kit.s320:has(.v-scene.home).kit-a .v-scene.home{border-width:6px;border-image-width:11px}.msx.kit.s320:has(.v-scene.home).kit-a .v-scene.home .mon{height:86%;bottom:4%}.msx.kit.s320:has(.v-scene.home).kit-a .v-scene.home .gr{bottom:0}
.msx.kit-w.s320:not(.land):has(.v-scene.home) .v-body .v-scene.home .mon{height:42%;bottom:24%;left:36%}.msx.kit-w.s320:not(.land):has(.v-scene.home) .v-scene.home .gr{bottom:22%;left:36%;width:32%}.msx.kit-w.s320:not(.land):has(.v-scene.home).kit-b .v-body>.v-scene.home{margin-top:-160px}.msx.kit-w.s320:not(.land):has(.v-scene.home).kit-b .v-scene.home .v-chips{top:166px}.msx.kit-w.s320:not(.land):has(.v-scene.home):not(.kit-b) .v-scene.home .mon{height:52%}
H .v-under{gap:6px;padding:0 1px}H .v-party.row{flex:1 1 0;min-width:0;padding-left:5px;padding-right:4px}H .v-under .v-bagb{flex:0 0 46px;width:46px;margin:0;left:0;bottom:0;height:auto}.msx.kit.s320:has(.v-scene.home) .v-under .v-bagb{flex-basis:42px;width:42px}
H .v-st small[data-ki]{font-size:10.5px;letter-spacing:-.05em}.msx.kit.s320:has(.v-scene.home) .v-st small[data-ki]::before,.msx.kit.s320:not(.land) .v-st small[data-ki]::before{display:none}
@media (max-width:374px){.msx.kit:not(.s320) .v-st small[data-ki]::before{width:11px!important;height:11px!important;margin-right:0!important}}
.msx.kit-w.s320:not(.land):has(.v-scene.home).kit-w .v-body .v-scene.home .mon{height:30%;bottom:22%;left:40%}.msx.kit-w.s320:not(.land):has(.v-scene.home) .v-scene.home .gr{bottom:20%;left:40%}.msx.kit-w.s320:not(.land):has(.v-scene.home):not(.kit-b) .v-body .v-scene.home .mon{height:46%}
/* ===== トレーニングを選ぶ画面 ===== */
.msx.kit:has([data-msx-kw]) .v-tr .o{width:54px;height:54px;border:0;border-radius:50%;background:var(--k-train) 0 0/600% 200% no-repeat!important;box-shadow:none!important;filter:drop-shadow(0 3px 2px #0009)!important;overflow:visible}
.msx.kit:has([data-msx-kw]) .v-tr .o[data-tm=life]{background-position:0% 0!important}.msx.kit:has([data-msx-kw]) .v-tr .o[data-tm=pow]{background-position:20% 0!important}.msx.kit:has([data-msx-kw]) .v-tr .o[data-tm=wise]{background-position:40% 0!important}.msx.kit:has([data-msx-kw]) .v-tr .o[data-tm=hit]{background-position:60% 0!important}.msx.kit:has([data-msx-kw]) .v-tr .o[data-tm=eva]{background-position:80% 0!important}.msx.kit:has([data-msx-kw]) .v-tr .o[data-tm=tough]{background-position:100% 0!important}
.msx.kit:has([data-msx-kw]) .v-tr:not(.sel) .o{filter:brightness(.86) drop-shadow(0 3px 2px #0009)!important}.msx.kit:has([data-msx-kw]) .v-tr.sel .o{width:68px;height:68px;min-width:68px;margin:-12px -4px 0;filter:drop-shadow(0 0 5px #ffe27a) drop-shadow(0 4px 2px #0009)!important}.msx.kit:has([data-msx-kw]) .v-tr .o::after{display:none}
.msx.kit:has([data-msx-kw]) .v-tr .o .lv{background:#1a0f08;box-shadow:0 0 0 1.5px #e9b64c;bottom:-5px}.msx.kit:has([data-msx-kw]) .v-tr .o .tgm{background:none;border:0;width:24px;height:24px}.msx.kit:has([data-msx-kw]) .v-tr .o .tgm::before{width:24px;height:24px;margin:0}
.msx.kit:has([data-msx-kw]) .v-tr .nm{text-shadow:0 1px 0 #000,0 0 3px #000}.msx.kit:has([data-msx-kw]) .v-tr .tn.one{color:#ffe3a6;text-shadow:0 1px 0 #000}.msx.kit:has([data-msx-kw]) .v-trs{margin-top:10px;padding-top:30px}
.msx.kit:has([data-msx-kw]) .v-tr .fb{top:-34px;background:#fff6df;color:#8f1408;border-radius:6px;box-shadow:0 0 0 1.5px #96531f,0 2px 2px #0008}
.msx.kit:has([data-msx-kw]) .v-cm.v-cm{background:none;border:1px solid;border-image:var(--k-board) 40 fill/9px stretch;box-shadow:none;border-radius:0;filter:drop-shadow(0 3px 2px #0008)}.msx.kit:has([data-msx-kw]) .v-cm.v-cm.tag{border-image-source:var(--k-boardtag)}.msx.kit:has([data-msx-kw]) .v-cm .tx b{color:var(--kc-board)}.msx.kit:has([data-msx-kw]) .v-cm small::before{width:18px;height:18px;margin:-4px 1px -2px -2px}
.msx.kit:has([data-msx-kw]) .v-fx.v-fx{background:none;border:10px solid;border-image:var(--k-foot) 40 fill/12px stretch;box-shadow:none;padding:1px 6px;filter:drop-shadow(0 4px 3px #0009)}.msx.kit:has([data-msx-kw]) .v-fx.v-fx:not(.plain){border-image:var(--k-strip) 45 fill/15px stretch}.msx.kit:has([data-msx-kw]) .v-fx .t .big::before{width:26px;height:26px;margin:-6px 3px -4px -2px}
.msx.kit:has([data-msx-kw]) .v-lvx i{background:#160c06;border:0;box-shadow:0 0 0 1.5px #e9b64c;border-radius:5px}.msx.kit:has([data-msx-kw]) .v-lvx i u{border-radius:4px}
.msx.kit:has([data-msx-kw]) .v-ft .msx-go-plate.mhg-plate{background:none;border:14px solid;border-image:var(--k-go) 48 fill/17px stretch;box-shadow:none;border-radius:0;filter:drop-shadow(0 5px 3px #0009);padding:0;font-size:23px;-webkit-text-stroke:5px #7a2506;paint-order:stroke fill;text-shadow:0 3px 0 #5b1a03}.msx.kit:has([data-msx-kw]) .v-ft .msx-go-plate.mhg-plate:enabled:active{transform:translateY(4px);box-shadow:none;filter:brightness(.94)}.msx.kit:has([data-msx-kw]) .msx-go-plate::before{display:none}
.msx.kit:has([data-msx-kw]) .v-hd .bk{background:none!important;border:10px solid!important;border-image:var(--k-foot) 40 fill/11px stretch!important;box-shadow:0 3px 3px #0007!important;padding:0 3px;color:var(--kc-foot)}
.msx.kit:has([data-msx-kw]) .v-st>div.up{background:linear-gradient(180deg,#b86a12e6,#6b3a08e6);box-shadow:inset 0 2px 0 #ffd96a}
.msx.kit:has([data-msx-kw]) .v-scene .sh{background:none!important}.msx.kit:has([data-msx-kw]) .v-scene .sh::after{display:none!important}.msx.kit:has([data-msx-kw]) .v-scene .bg{max-width:none;object-position:50% 100%}.msx.kit:has([data-msx-kw]) .v-scene .gr{background:radial-gradient(ellipse,#1c0d06d9 0,#1c0d0680 42%,#1c0d0600 72%)}
.msx.kit:has([data-msx-kw]) .v-ga .tr{margin-right:33px}
.msx.kit-w:not(.land):has([data-msx-kw]) .v-body{overflow:visible}.msx.kit-w:not(.land):has([data-msx-kw]) .v-hd,.msx.kit-w:not(.land):has([data-msx-kw]) .v-band{position:relative;z-index:3;background:none;border:0;box-shadow:none}.msx.kit-w:not(.land):has([data-msx-kw]) .v-hd .ti,.msx.kit-w:not(.land):has([data-msx-kw]) .v-band :is(.ph,.ph small,.n,.v-pow small,.v-ga>span,.v-ga b,.v-b3 span){-webkit-text-stroke:3px #160a1c;paint-order:stroke fill}
/* 持ち物の金のHF進出札は、絵に重なる白文字と同じ縁取りをすると暗くなり、札の字が読めない。通常の金札と同じ色に戻す。 */
.msx.kit:has(.v-bagw) .v-band .v-turn .ph.hf,.msx.kit:has(.v-bagw) .v-band .v-turn .ph.hf small{color:#422006;-webkit-text-stroke:0;text-shadow:none}

.msx.kit-w:not(.land):has([data-msx-kw]) [data-msx-kw]{margin:-182px -10px 0;z-index:0;border:0;border-radius:0;box-shadow:none;overflow:visible;background:none}.msx.kit-w:not(.land):has([data-msx-kw]) [data-msx-kw] .bg{height:calc(100% + 14px);-webkit-mask:linear-gradient(#000 93%,#0000);mask:linear-gradient(#000 93%,#0000)}
.msx.kit-w:not(.land):has([data-msx-kw]) [data-msx-kw] .sh{background:linear-gradient(180deg,#0d0a1f99 0,#0d0a1f8c 62px,#0d0a1fb8 100px,#0d0a1fb8 170px,#0d0a1f00 226px)!important}
.msx.kit-w:not(.land):has([data-msx-kw]) .v-trov{top:188px;left:10px;right:10px;bottom:6px}.msx.kit-w:not(.land):has([data-msx-kw]):not(.s320) [data-msx-kw] .mon{height:33%!important;bottom:20%!important;left:27%!important}.msx.kit-w:not(.land):has([data-msx-kw]):not(.s320) [data-msx-kw] .gr{bottom:18.500%!important;left:27%!important;width:32%!important}
/* 状態の札(寝ぼけ など)は、上の見出しと残りターンの下・モンスターの側へ。右の仲間の札とは重ねない(助手の特別な力が無い時の決まりが抜けていて「残り◯ターン」に重なっていた) */
.msx.kit-w:not(.land):not(.lk) .v-scene[data-msx-train-swipe] .v-chips{top:188px;max-width:calc(100% - 192px);max-height:calc(100% - 196px)}.msx.kit-w:not(.land):not(.lk) .v-scene[data-msx-train-swipe] .msx-bf small[data-next]{display:none}.msx.kit-w.s320:not(.land):not(.lk) .v-scene[data-msx-train-swipe] .v-chips{top:166px;left:4px!important;max-width:136px;max-height:calc(100% - 170px)}.msx.kit-w.s320:not(.land):not(.lk) .v-scene[data-msx-train-swipe] .msx-bf{padding-inline:3px;gap:2px;font-size:10px;letter-spacing:-.06em}
.msx.kit.land:has([data-msx-kw]) :is(.v-hd,.v-band){background:#1a0f08e6}.msx.kit.land:has([data-msx-kw]) [data-msx-kw]{border:13px solid;border-image:var(--k-frame) 62/21px stretch;box-shadow:none}.msx.kit.land:has([data-msx-kw]) .v-tr.sel .o{width:56px;height:56px;min-width:56px;margin:-10px auto 0}
.msx.kit-w.s320:not(.land):has([data-msx-kw]) .v-sthd,.msx.kit-w.s320:not(.land):has([data-msx-kw]) .v-st .br{display:none}.msx.kit-w.s320:not(.land):has([data-msx-kw]) [data-msx-kw]{margin-top:-160px}.msx.kit-w.s320:not(.land):has([data-msx-kw]) .v-trov{top:152px;left:6px;right:6px;bottom:3px}.msx.kit-w.s320:not(.land):has([data-msx-kw]) [data-msx-kw] .mon{height:33%!important;bottom:19%!important;left:19%!important}.msx.kit-w.s320:not(.land):has([data-msx-kw]) [data-msx-kw] .gr{left:19%!important;bottom:18%!important}
.msx.kit-w.s320:not(.land):has([data-msx-kw]) .v-tr .o{width:44px;height:44px}.msx.kit-w.s320:not(.land):has([data-msx-kw]) .v-tr.sel .o{width:54px;height:54px;min-width:54px;margin:-9px -3px 0}.msx.kit-w.s320:not(.land):has([data-msx-kw]) .v-trs{margin-top:6px}.msx.kit-w.s320:not(.land):has([data-msx-kw]) .v-fx.v-fx{border-width:8px}.msx.kit-w.s320:not(.land):has([data-msx-kw]) .v-cm small::before,.msx.kit.land:has([data-msx-kw]) .v-cm small::before{display:none}
.msx.kit-w.s320:not(.land):has([data-msx-kw]) .v-st small[data-ki]::before{display:none}
/* ===== 助手ごとの色(β3 の育成でいつも付く・56-monsuc-aidlook.jsx)を、木の素材になじませる =====
   地はくるみの板のまま助手の色で薄く染め、ふちは細い1本。名札は上の帯の右、ゲージの帯は庭のすぐ下 */
.msx.kit.lk[data-msx-view="play"]{background:linear-gradient(180deg,color-mix(in srgb,var(--lk,#8a5a30) 34%,#0000) 40%,color-mix(in srgb,var(--lk,#8a5a30) 14%,#0000)),var(--k-desk) 50% 100%/cover no-repeat!important;box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--lk,#8a5a30) 75%,#ffd98a)!important}
.msx.kit.lk[data-msx-view="play"] .v-band{border-color:#0000!important;box-shadow:none!important}.msx.kit.lk[data-msx-view="play"].kit-a .v-band{border-bottom-color:#d9a94c!important}.msx.kit.lk[data-msx-view="play"] .v-scene.lk-sc::after{display:none!important}
.msx.kit.lk[data-msx-view="play"] .v-p.main{background:none!important;box-shadow:none!important}
.msx.kit.lk[data-msx-view="play"] .lk-name{background:color-mix(in srgb,var(--lk) 78%,#3a1a08);box-shadow:0 0 0 1.5px #ffd98a,0 2px 3px #0008;text-shadow:0 1px 1px #0009}
.msx.kit-w.lk:not(.land):has(:is(.v-scene.home,[data-msx-kw])) .lk-name{left:auto;right:12px;top:11px}.msx.kit-w.lk:not(.land):has(:is(.v-scene.home,[data-msx-kw])) [data-msx-kw] .v-chips{top:194px!important}
/* 縦のトレーニングでは右端に持ち物がある。見出しの中央を上下に分けて助手の名札を出す。 */
.msx.kit-w.lk:not(.land):has([data-msx-kw="train"] .lk-name) .v-hd:has(.msx-train-bag) .ti{align-self:flex-start;line-height:20px;text-align:center}
.msx.kit-w.lk:not(.land):has(.msx-train-bag) [data-msx-kw="train"] .lk-name{left:calc(50% - 10px);right:auto;top:22px;transform:translateX(-50%);padding:0 6px 0 2px}
.msx.kit-w.lk:not(.land):has(:is(.v-scene.home,[data-msx-kw])):has([data-msx-kw]) .v-body>*{order:3}.msx.kit-w.lk:not(.land):has(:is(.v-scene.home,[data-msx-kw])):has([data-msx-kw]) .v-body>.v-band{order:0}.msx.kit-w.lk:not(.land):has(:is(.v-scene.home,[data-msx-kw])):has([data-msx-kw]) .v-body>[data-msx-kw]{order:1}
.msx.kit.lk[data-msx-view="play"] .lk-strip{margin:7px 0 0;min-height:34px;max-height:48px;border:1.5px solid #d9a94c;border-radius:9px;background:linear-gradient(90deg,color-mix(in srgb,var(--lk) 62%,#1a0f08),#1a0f08e6);box-shadow:0 2px 3px #0007;position:relative;z-index:2}
.msx.kit.lk[data-msx-view="play"] .v-ft .lk-sp{min-height:52px;border:12px solid;border-image:var(--k-foot) 40 fill/12px stretch;border-radius:0;background:none;box-shadow:none;padding:0 4px;text-shadow:0 1px 2px #000}.msx.kit.lk[data-msx-view="play"] .v-ft .lk-sp.on{border-image-source:var(--k-boardtag);color:var(--kc-board);text-shadow:none}
.msx.kit:has([data-msx-kw]) .v-ft:has(.lk-sp,[data-msx-aidx-btn],button+.msx-go-plate) .msx-go-plate.mhg-plate{font-size:17px;letter-spacing:-.06em;-webkit-text-stroke-width:4px;white-space:nowrap;min-width:0}
.msx.kit.s320:has([data-msx-kw]) .v-trov .v-cmi:is(.n1,.n2) .v-cm.v-cm{flex:0 0 100%!important}
.msx.kit-w.lk:not(.land):not(.s320):has(.v-scene.home):has(.lk-strip).kit-b .v-body .v-scene.home .mon{height:30%;bottom:22%}.msx.kit-w.lk:not(.land):not(.s320):has(.v-scene.home):has(.lk-strip).kit-b .v-scene.home .gr{bottom:20.500%}.msx.kit-w.lk:not(.land):not(.s320):has(.v-scene.home):has(.lk-strip).kit-b .v-scene.home .msx-roam .v-nm{bottom:calc(22% - 27px)}
/* ===== 休む・遊ぶ・通院 ===== */
.msx.kit:has([data-msx-kw]) .v-tr .o[data-tm=rest]{background-position:0% 100%!important}.msx.kit:has([data-msx-kw]) .v-tr .o[data-tm=play]{background-position:20% 100%!important}.msx.kit:has([data-msx-kw]) .v-tr .o[data-tm=clinic]{background-position:40% 100%!important}
.msx.kit:has([data-msx-kw=care]) .v-tr:disabled .o{filter:grayscale(1) brightness(.8)!important}.msx.kit:has([data-msx-kw=care]) .v-tr .ke{display:none}
.msx.kit-w:not(.land):has([data-msx-kw=care]).kit-w:not(.s320) [data-msx-kw] .mon{left:50%!important;height:38%!important;bottom:15%!important}.msx.kit-w:not(.land):has([data-msx-kw=care]).kit-w:not(.s320) [data-msx-kw] .gr{left:50%!important;bottom:13.500%!important}.msx.kit-w:not(.land):has([data-msx-kw=care]).kit-w.s320 [data-msx-kw] .mon,.msx.kit-w:not(.land):has([data-msx-kw=care]).kit-w.s320 [data-msx-kw] .gr{left:50%!important}
/* ===== 育成中のほかの画面(修行・大会・能力・持ち物・結果など): 上の帯・枠・選ぶ札・行 ===== */
.msx.kit[data-msx-view="play"]:not(:has(.v-scene.home,[data-msx-kw])) :is(.v-hd,.v-band){background:#1a0f08a6}.msx.kit[data-msx-view="play"]:not(:has(.v-scene.home,[data-msx-kw])) .v-band{border-bottom:2px solid #d9a94c!important}
H .v-hd .bk:not(.pause){background:none!important;border:10px solid!important;border-image:var(--k-foot) 40 fill/11px stretch!important;box-shadow:0 3px 3px #0007!important;padding:0 3px;color:var(--kc-foot)}
H .v-hd .rt{background:#1a0f08d9;border:0;box-shadow:0 0 0 1.5px #d9a94c;color:#ffe9b8}
H :is(.v-card,.q-sec,.v-trsum,.q-td){background:var(--kc-panel);border:0;border-radius:10px;box-shadow:0 0 0 1.5px #c9963f,inset 0 2px 5px #000a}
H .v-trsum{color:#fff3d8;margin-top:10px;padding:8px 12px}H .v-trsum b{color:#ffd96a}
H .q-sec h3{color:#ffe6ac}H .q-sec h3>i{background:#c2371a;color:#fff;box-shadow:0 0 0 1.5px #ffcf5c}
/* 選ぶ札: 選んでいない=木の板 / 選んだ=金の板 */
H :is(.r3-chip,.msx-pt-bulk .chip,.msx-pttabs .chip,.v-cupmon .ar){background:none;border:1px solid;border-image:var(--k-board) 40 fill/9px stretch;border-radius:0;color:var(--kc-board);box-shadow:none;font-weight:900;filter:drop-shadow(0 2px 1px #0007)}
H :is(.r3-chip,.msx-pttabs .chip).on{border-image-source:var(--k-boardtag);color:#6b1504}H :is(.r3-chip,.msx-pt-bulk .chip,.v-cupmon .ar):disabled{border-image-source:var(--k-boardoff);color:#e4e2da;opacity:1}
H .msx-pttabs{border-bottom:0;gap:8px}H .msx-pttabs .chip{margin:0}
H .msx-ptunit .msx-ptseg{border:0;border-radius:9px;box-shadow:0 0 0 1.5px #c9963f}H .msx-ptunit .chip{background:#2b1a0e;color:#ffe9c4;border-left-color:#c9963f66}H .msx-ptunit .chip.on{background:linear-gradient(180deg,#ffe48a,#f0ab35);color:#5b1a03}
H .chip.sym{background:radial-gradient(circle at 38% 28%,#fff3b8 0,#ffcf4a 38%,#d98a1c 100%);border:0;box-shadow:0 0 0 2px #7a3f1a,0 0 0 3px #e9b64c,0 3px 2px 2px #0007}H .chip.sym.minus{background:radial-gradient(circle at 38% 28%,#d9b48a 0,#9c6a3c 42%,#5e3417 100%)}H .chip.sym:disabled{filter:grayscale(.7) brightness(.7);opacity:1}
H .msx-ab-row{border-color:#c9963f33}H .msx-ab-row .n::before{width:26px;height:26px;margin:-4px 5px -4px 0}H .h2[data-ki]::before{width:28px;height:28px;margin:-6px 5px -5px -2px}H .h2{color:#ffe6ac}
H .msx-ab-tech{background:none!important;border:1px solid!important;border-image:var(--k-board) 40 fill/9px stretch!important;color:var(--kc-board)!important}
/* 修行 */
H .q-slot{background:#0e0703;border:1.5px dashed #c9963f;color:#ffe9b8;box-shadow:inset 0 3px 6px #000c}H .r3 .q-want.need .q-slot{background:#0e0703;border-color:#ffcf5c;color:#fff0c4}H .q-slot.on,H .q-slot:has(.g){border-style:solid}
H .v-stg>div{background:#2b1a0e;border:0;box-shadow:0 0 0 1.5px #c9963f;color:#fff0cf}H .v-stg>div.last{background:linear-gradient(180deg,#8a5a12,#5b3807)}H .v-stg>i{color:#ffcf5c}H .q-pv,H .q-pv-h{background:#0e070380;border-color:#c9963f66}
H .q-say p,H .q-say>*:not(img){font-weight:800}
/* 大会の受付 */
H .v-scene.low{border:13px solid;border-image:var(--k-frame) 62/21px stretch;border-radius:12px;box-shadow:0 5px 5px #0008;background:none}
H .v-ev-h{background:none;border:1px solid;border-image:var(--k-foot) 40 fill/10px stretch;border-radius:0;box-shadow:none;color:var(--kc-foot)}
H .v-ibub{background:none;border:1px solid;border-image:var(--k-talk) 34 fill/11px stretch;border-radius:0;box-shadow:none;filter:drop-shadow(0 2px 2px #0007)}
H .v-cup{background:#1a0f08d9;border:0;border-radius:10px;box-shadow:0 0 0 1.5px #c9963f,0 0 0 4px #5e3417,0 0 0 5px #2b1405,0 5px 4px 3px #0007;margin:3px 5px 7px;opacity:1}H .v-cup.sel{background:linear-gradient(180deg,#8f5a14,#4e2c08);box-shadow:0 0 0 2px #ffd96a,0 0 0 5px #c2371a,0 0 0 6px #2b1405,0 5px 4px 3px #0007}H .v-cup.ng>*{opacity:.55}H .v-cup.rv{background:linear-gradient(90deg,#5b1510e6,#1a0f08d9)}
H .v-cupmon b{color:#ffe6ac;font-size:15px}H .v-cupnote{color:#ffe9c4}
/* 下のボタン */
H .v-ft>button.go:not(.mhg-plate),H .v-ft .mhg-plate.go{background:none!important;border:14px solid!important;border-image:var(--k-go) 48 fill/17px stretch!important;border-radius:0;box-shadow:none!important;filter:drop-shadow(0 5px 3px #0009);padding:0;color:#fff;font-size:20px;-webkit-text-stroke:5px #7a2506;paint-order:stroke fill;text-shadow:0 3px 0 #5b1a03}
H .v-ft>button.go:is(:disabled,.off){border-image:var(--k-boardoff) 40 fill/13px stretch!important;-webkit-text-stroke:0;color:#f1efe8;font-size:15px;text-shadow:0 1px 0 #0009;opacity:1;filter:none}H .v-ft>button.go:enabled:active{transform:translateY(4px)}
/* 7体集まった時などの小さい札は、右に3つずつの段で積む(モンスターの頭にかけない) */
@container msxcm (max-height:132px){.msx.kit:has([data-msx-kw]):not(.s320) .v-trov .v-cmi.n4{width:154px;max-width:none;gap:4px 4px;justify-content:flex-end}.msx.kit:has([data-msx-kw]):not(.s320) .v-trov .v-cmi.n4 .v-cm.v-cm{flex:0 0 48px}}
@container msxcm (max-height:165px){.msx.kit:has([data-msx-kw]):not(.s320) .v-trov .v-cmi.n5{width:154px;max-width:none;gap:4px 4px;justify-content:flex-end}.msx.kit:has([data-msx-kw]):not(.s320) .v-trov .v-cmi.n5 .v-cm.v-cm{flex:0 0 48px}}
@container msxcm (max-height:198px){.msx.kit:has([data-msx-kw]):not(.s320) .v-trov .v-cmi.n6{width:154px;max-width:none;gap:4px 4px;justify-content:flex-end}.msx.kit:has([data-msx-kw]):not(.s320) .v-trov .v-cmi.n6 .v-cm.v-cm{flex:0 0 48px}}
@container msxcm (max-height:231px){.msx.kit:has([data-msx-kw]):not(.s320) .v-trov .v-cmi.n7{width:154px;max-width:none;gap:4px 4px;justify-content:flex-end}.msx.kit:has([data-msx-kw]):not(.s320) .v-trov .v-cmi.n7 .v-cm.v-cm{flex:0 0 48px}}
@container msxcm (max-height:264px){.msx.kit:has([data-msx-kw]):not(.s320) .v-trov .v-cmi.n8{width:154px;max-width:none;gap:4px 4px;justify-content:flex-end}.msx.kit:has([data-msx-kw]):not(.s320) .v-trov .v-cmi.n8 .v-cm.v-cm{flex:0 0 48px}}
/* 弟子の札: 名前にかからないよう、札の上のふちに出す。小さい札では帯の色だけ */
.msx.kit:has([data-msx-kw]) .v-cm.v-cm.msx-dsc{margin-top:8px;overflow:visible}.msx.kit:has([data-msx-kw]) .v-cm .msx-dsc-b{top:-13px;right:2px;background:#1a0f08;border-color:#e9b64c}
.msx.kit:has([data-msx-kw]) .v-trov .v-cmi:is(.n4,.n5,.n6,.n7,.n8) .v-cm.msx-dsc .msx-dsc-b{font-size:0;padding:2px 4px;gap:0;line-height:8px;top:-7px;right:6px}.msx.kit:has([data-msx-kw]) .v-trov .v-cmi:is(.n4,.n5,.n6,.n7,.n8) .msx-dsc-b i{width:20px}
.msx.kit:has([data-msx-kw=care]) .v-tr .o{margin-left:auto!important;margin-right:auto!important}
H .v-ft .msx-go-plate::after{display:none!important}
H .v-ga:has(em) .tr{margin-right:33px}
H .v-cup{width:calc(100% - 14px);margin:4px 7px 8px}H .msx-scroll>.v-card{margin-left:3px;margin-right:3px}H .v-cup .e .msx-ke::before{width:40px;height:40px;margin:0}H .v-cup .e{font-size:0;width:auto;display:block}
H .chip.sym{box-shadow:inset 0 0 0 2px #7a3f1a,inset 0 0 0 4px #e9b64c;transform:scale(.9)}
H .msx-ptbtns .chip,H [data-msx-ability] .v-card>.msx-row .chip:not(.sym){background:none;border:1px solid;border-image:var(--k-board) 40 fill/10px stretch;border-radius:0;color:var(--kc-board)}H [data-msx-ability] .v-card>.msx-row .chip.on{border-image:var(--k-go) 48 fill/14px stretch;color:#fff;text-shadow:0 2px 0 #7a2506}H [data-msx-ability] .v-card>.msx-row .chip:disabled{border-image:var(--k-boardoff) 40 fill/10px stretch;color:#e4e2da;opacity:1}
.msx.kit.s320:has([data-msx-kw]) .v-trov{top:158px}.msx.kit.s320 .v-cm .afl .bd{max-width:100%;overflow:hidden}
/* 長い名前でも名札の板からはみ出さない */
H .msx-roam .v-nm{max-width:62%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:clamp(11px,3.2vw,13px)}
H .v-ft>button.go::before,H .v-ft .mhg-plate::before,H .v-ft .mhg-plate>.mhg-shine{display:none!important}
.msx.kit i.msx-ke.msx-ke{all:unset;display:inline-block;font-size:inherit;line-height:1}
H .v-cup.ng>*{opacity:.78}H .q-say .msx-kp{background:none;border:1px solid;border-image:var(--k-talk) 34 fill/10px stretch;border-radius:0;padding:4px 12px}
.msx.kit.lk[data-msx-view="play"]:not(:has(.v-scene.home,[data-msx-kw])){background:linear-gradient(180deg,color-mix(in srgb,var(--lk,#8a5a30) 12%,#0000),color-mix(in srgb,var(--lk,#8a5a30) 5%,#0000)),var(--k-desk) 50% 100%/cover no-repeat!important;box-shadow:none!important}
@media (min-height:701px){.msx.kit[data-msx-view="play"]:not(.land) .lk-mini{display:none!important}}
/* ===== 持ち物・声かけ・出来事・月替わり・窓 ===== */
H .v-scene:not(.home):not([data-msx-kw]):not(.low):not(.sm){border:13px solid;border-image:var(--k-frame) 62/21px stretch;border-radius:12px;box-shadow:0 5px 5px #0008;background:none}
H .v-scene.home>.v-bagw{background:#1a0f08e0;border-radius:0}.msx.kit-w:not(.land)[data-msx-view="play"] .v-scene.home>.v-bagw{top:180px;bottom:-2px;padding:12px 14px}.msx.kit-w.s320:not(.land)[data-msx-view="play"] .v-scene.home>.v-bagw{top:156px}
H .v-bgrid button{background:none;border:1px solid;border-image:var(--k-board) 40 fill/9px stretch;border-radius:0;box-shadow:none;color:var(--kc-board)}H .v-bgrid button :is(b,small,span){color:inherit}H .v-bgrid button.sel{border-image-source:var(--k-boardtag)}H .v-bgrid button.no{border-image-source:var(--k-boardoff);color:#f1efe8;opacity:1}
H .v-bsel{background:#0e0703cc;border:0;border-radius:10px;box-shadow:0 0 0 1.5px #e9b64c}H .v-bagw .t{color:#ffe6ac}H .v-bgrid button:not(.no)>i{color:#7a2400;font-size:13px}
.msx.kit.s320:not(.land)[data-msx-view="play"] .v-bagw .v-big{order:1;position:sticky;bottom:14px;z-index:2}.msx.kit.s320:not(.land)[data-msx-view="play"] .v-bagw .v-bnote{order:2}
H .v-big{background:none!important;border:14px solid!important;border-image:var(--k-go) 48 fill/17px stretch!important;border-radius:0;box-shadow:none!important;padding:0;font-size:16px;color:#fff;-webkit-text-stroke:4px #7a2506;paint-order:stroke fill;text-shadow:0 2px 0 #5b1a03}H .v-big:disabled{border-image:var(--k-boardoff) 40 fill/13px stretch!important;-webkit-text-stroke:0;color:#f1efe8;opacity:1}
H .v-ch{background:none;border:1px solid;border-image:var(--k-board) 40 fill/11px stretch;border-radius:0;box-shadow:none;color:var(--kc-board);padding:9px 10px;filter:drop-shadow(0 3px 2px #0008)}H .v-ch small{color:#a3210a}H .v-ch.b small{color:#17507a}H .v-ch.n{border-image-source:var(--k-foot);color:var(--kc-foot)}H .v-ch:active{transform:translateY(3px)}
H .v-q .ask,H .v-talk{background:none;border:1px solid;border-image:var(--k-talk) 34 fill/12px stretch;border-radius:0;box-shadow:none;filter:drop-shadow(0 3px 3px #0008)}H .v-talk{padding:12px 16px}H .v-talk .who{background:#b8330f;box-shadow:0 0 0 1.5px #ffd96a}
H .v-pol,H .v-gfx{background:var(--kc-panel);border:0;border-radius:10px;box-shadow:0 0 0 1.5px #c9963f,inset 0 2px 5px #000a;color:#fff3d8}H .v-log{background:none;border:1px solid;border-image:var(--k-talk) 34 fill/12px stretch;border-radius:0;box-shadow:none;padding:11px 15px}
H .v-opt{background:none!important;border:1px solid!important;border-image:var(--k-board) 40 fill/11px stretch!important;border-radius:0;box-shadow:none!important;color:var(--kc-board)!important;font-size:15px;filter:drop-shadow(0 4px 2px #0008)}H .v-opt :is(b,span){color:inherit}H .v-opt small{color:#6b3d14}H .v-opt:active{transform:translateY(3px)}H .v-opt:disabled{border-image-source:var(--k-boardoff)!important;color:#f1efe8!important}
H .msx-info.sym{background:none;border:1px solid;border-image:var(--k-foot) 40 fill/11px stretch;border-radius:0;box-shadow:none;color:#ffe9b8}
H .v-scene .v-clock{background:#1a0f08e6;border:0;border-radius:12px;box-shadow:0 0 0 1.5px #e9b64c,0 5px 12px #0009}
.msx.kit .msx-sheet{background:linear-gradient(180deg,#1a0f0866,#1a0f08a6),var(--k-desk) 50% 50%/cover;border:13px solid;border-image:var(--k-frame) 62/21px stretch;border-radius:14px;box-shadow:0 10px 24px #000c;color:#fff3d8}.msx.kit .msx-sheet h3{color:#ffe6ac}
.msx.kit .msx-sheet :is(.msx-md-panel,.msx-md-art,.msx-md-bot,.msx-md-low>div){background:#140b06c7;border-color:#c9963f80}.msx.kit .msx-sheet :is(.msx-md-tabs,.msx-md-tab) button.on{background:#e9b64c;color:var(--kc-board)}
.msx.kit .msx-dt-close{background:none!important;border:1px solid!important;border-image:var(--k-foot) 40 fill/12px stretch!important;border-radius:0;box-shadow:none;color:var(--kc-foot);min-height:46px}
.msx.kit .msx-sheet.msx-md{padding:4px 2px;border-width:9px;border-image-width:15px}.msx.kit .msx-ov{padding-left:4px;padding-right:4px}
.msx.kit .msx-md-kv b,.msx.kit .msx-md .n{color:#ffcf8a}
H .v-bsel .msx-ke::before{width:40px;height:40px;margin:0}H .v-bgrid .msx-ke::before{width:36px;height:36px;margin:0}
.msx.kit:has([data-msx-kw]) .v-trov .v-cmi:is(.n4,.n5,.n6,.n7,.n8) .v-cm.v-cm.msx-dsc{margin-top:0}.msx.kit:has([data-msx-kw]) .v-trov .v-cmi:is(.n4,.n5,.n6,.n7,.n8) .v-cm{align-self:flex-start}
@container msxcm (max-height:231px){.msx.kit:has([data-msx-kw]) .v-trov .v-cmi:is(.n6,.n7,.n8) .v-cm small::before{display:none!important}}
.msx.kit-w.s320:not(.land)[data-msx-view="play"] .v-body .v-scene.home .mon.mon{height:28%;bottom:22%}.msx.kit.s320 .lk-mini{background:var(--kc-panel)!important}.msx.kit.s320:has([data-msx-kw]) .v-trov{top:166px}
H .tev-mini{background:#1a0f08b3;border:0;border-radius:8px;box-shadow:0 0 0 1.5px #c9963f;color:var(--kc-foot)}
/* 大会の参加の窓 */
.msx.kit .v-cupwin{border:13px solid!important;border-image:var(--k-frame) 62/21px stretch!important;border-radius:14px}.msx.kit .v-cupwin .sign{background:linear-gradient(180deg,#5e3417,#2b1405);box-shadow:inset 0 0 0 1.5px #e9b64c}.msx.kit .v-cupwin .sign .msx-ke::before{width:56px;height:56px;margin:0}.msx.kit .v-cupwin .sign .e{font-size:0}
.msx.kit .v-cupwin .msx-ke::before{width:30px;height:30px;margin:0}
.msx.kit .v-cupwin .mhg-plate,.msx.kit .msx-sheet .mhg-plate{background:none!important;border:14px solid!important;border-image:var(--k-go) 48 fill/17px stretch!important;border-radius:0;box-shadow:none!important;padding:0;color:#fff;-webkit-text-stroke:4px #7a2506;paint-order:stroke fill}.msx.kit .v-cupwin .mhg-plate::before{display:none}
.msx.kit.s320 .v-body>.v-band{margin-left:-7px!important;margin-right:-7px!important}.msx.kit-w.s320:not(.land) .v-body>:is(.v-scene.home,[data-msx-kw]){margin-left:-7px!important;margin-right:-7px!important}
.msx.kit:has([data-msx-kw]) .v-trov .v-cmi:is(.n4,.n5,.n6,.n7,.n8) .v-cm .afl .w,.msx.kit.s320 .v-trov .v-cm .afl .w,.msx.kit.land .v-trov .v-cm .afl .w{display:none!important}
/* 詳しくの窓の中の地を、木の色にそろえる */
.msx.kit .msx-md :is(.msx-md-box,.msx-md-tw,.msx-md-td,.msx-md-art,.msx-md-ac:not(.gold)),.msx.kit .msx-md-scroll,.msx.kit .msx-md-scroll>div,.msx.kit .msx-md-low *:is([class*="side"],[class*="-td"],[class*="-bx"]){background:#140b06d9;border-color:#c9963f80}
.msx.kit .msx-md-tabs button{background:#3a2416;color:#ffe9c4}.msx.kit .msx-md-tabs button.on{background:linear-gradient(180deg,#ffe48a,#f0ab35);color:#5b1a03}
/* 横: 下のボタンの裏に中身が透けないように・送れる中身は今までどおり送る */
.msx.kit.land[data-msx-view="play"] .v-ft{background:#2b1708;box-shadow:0 -2px 0 #d9a94c;position:relative;z-index:4}.msx.kit.land[data-msx-view="play"]:not(:has(.v-scene.home,[data-msx-kw])) .v-body{overflow-x:hidden;overflow-y:auto}.msx.kit.land[data-msx-view="play"]:not(:has(.v-scene.home,[data-msx-kw])) .v-band{margin-top:0;border-radius:8px}.msx.kit.land[data-msx-view="play"] .v-trsum{display:grid!important;grid-template-columns:1fr 1fr;font-size:11px;padding:5px 9px;gap:1px 8px!important;margin-top:2px}
.msx.kit.land[data-msx-view="play"] .v-bagw,.msx.kit.s320 .v-bagw{overflow-y:auto}
H .v-ft>button.go:not(.mhg-plate){font-size:clamp(14px,4.7vw,20px);letter-spacing:-.03em;white-space:nowrap}
/* 縦320: 休む・トレーニングで頭が情報の行に入らない */
.msx.kit-w.s320:not(.land):has([data-msx-kw]) [data-msx-kw=train] .mon{height:27%!important;bottom:18%!important}.msx.kit-w.s320:not(.land):has([data-msx-kw]) [data-msx-kw=care] .mon{height:33%!important;bottom:2%!important}.msx.kit-w.s320:not(.land):has([data-msx-kw]) [data-msx-kw=care] .gr{bottom:0!important}.msx.kit.s320 .v-trsum{font-size:11.5px;padding:5px 9px;gap:1px!important;margin-top:4px}.msx.kit.s320:has([data-msx-kw=care]) .v-trs{padding-top:12px;padding-bottom:4px}
/* 結果の下の「どう声をかける?」: ほめる・しかるは明るい板 */
H .v-ft.msx-flow-ask>button:is(.pr,.sc):not(.go){border:1px solid!important;border-image:var(--k-board) 40 fill/11px stretch!important;color:var(--kc-board);text-shadow:none;font-size:15px!important;padding:7px 8px}H .v-ft.msx-flow-ask>button.pr small{color:#a3210a}H .v-ft.msx-flow-ask>button.sc small{color:#17507a}H .v-ft.msx-flow-ask p{color:#fff3d8;text-shadow:0 1px 2px #000}
/* 引退・アシスト効果: 紺の札を木の色に */
H .r3 :is(.v-kvs>div,.rt-kv>div,.v-as,.as-c,.as-card,.v-asp){background:var(--kc-panel);border-color:#c9963f80}
.msx.kit-w:not(.land) .v-scene.home>.msx-flow-month.msx-flow-month{top:214px}
/* 黄色・赤のラベルは、地の色もそろえる(暗い地に暗い字で読めなかった) */
H .v-chip.ylw{background:linear-gradient(180deg,#ffe48a,#f0ab35);color:#4a1a03;box-shadow:0 0 0 1.5px #7a3f1a,0 2px 3px #0008}H .v-chip.bad{background:#8f1d14;color:#fff}
/* 修行の段: 第1段の字を上に、印と名前を下の1行に。あいだの矢印は飾りで */
H .v-stg>div[data-ki]{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;column-gap:2px;position:relative}H .v-stg>div[data-ki]>small{order:-1;flex:0 0 100%}H .v-stg>div[data-ki]::before{width:16px;height:16px;margin:0 1px 0 0}H .v-stg .msx-ke::before{width:16px;height:16px;margin:0 1px 0 0}
H .v-stg{gap:14px}H .v-stg>div[data-ki]+div[data-ki]::after{content:'▶';position:absolute;left:-13px;top:50%;transform:translateY(-50%);color:#ffcf5c;font-size:11px}
H .tk[data-ki]::before{width:18px;height:18px;margin:-4px 2px -4px 0}H .v-hd .rt[data-ki]::before{width:20px;height:20px;margin:-5px 2px -4px -3px}
H .v-cup .e[data-ki]::before{width:40px;height:40px;margin:0}H .v-cup .pzc .i[data-ki]::before{width:17px;height:17px;margin:-3px 0}
H .v-ch>span[data-ki]::before{width:26px;height:26px;margin:-7px 3px -5px -2px}H .v-pol .v-ga>span::before{width:22px;height:22px}.msx.kit .msx-md-st .n[data-ki]::before{width:17px;height:17px;margin:-3px 2px -3px 0}@media (max-width:359px){.msx.kit .msx-md-st .n.n{width:5.9em;letter-spacing:-.04em}}
/* 押せないボタンの字に、主のボタンの影を残さない */
H .chip:disabled,H [data-msx-ability] .v-card>.msx-row .chip:disabled,H .v-ft>button:disabled{text-shadow:none!important;-webkit-text-stroke:0!important}
/* 字と印を合わせて真ん中に */
H .v-ft>button[data-ki=menu]{padding-right:3px}H .v-under .v-bagb::before{width:32px;height:32px;min-height:32px;margin:-4px auto -4px}H .chip.sym,H .chip.sym.minus{background-image:none;background-color:#eaa52c}H .chip.sym.minus{background-color:#7d5230}H .chip.sym{box-shadow:inset 0 0 0 2px #7a3f1a,inset 0 0 0 4px #ffd976}
/* 横: 空いた所に、その月の庭を額に入れて出す */
.msx.kit.land[data-msx-view="play"] .v-body:has(>[data-msx-ability])::before{content:'';grid-column:1;grid-row:1/-1;margin-top:5px;position:sticky;top:5px;align-self:start;height:calc(var(--mh-vh,390px) - 62px);max-height:420px;border:13px solid;border-image:var(--k-frame) 62/21px stretch;background:var(--kg) 24% 82%/cover padding-box}
.msx.kit.land[data-msx-view="play"] .v-body:has(>.v-scene>.v-bagw)::after{content:'';grid-column:2;grid-row:3/-1;margin-top:8px;min-height:0;border:13px solid;border-image:var(--k-frame) 62/21px stretch;background:var(--kg) 50% 72%/cover padding-box}
.msx.kit.land[data-msx-view="play"] .v-body:has(>.v-scene>.v-clock)>.v-scene{grid-column:1/-1;grid-row:1/-1;margin-top:0}.msx.kit.land[data-msx-view="play"] .v-body:has(>.v-scene>.v-clock)>.v-band{grid-row:1;z-index:3;align-self:start;margin-right:12px;margin-top:12px}.msx.kit.land[data-msx-view="play"] .v-scene>.v-clock{left:14px;top:12px;width:38%}.msx.kit.land[data-msx-view="play"] .v-body:has(>.v-scene>.v-clock)>.v-scene .mon{left:62%!important;height:46%!important;bottom:9%!important}.msx.kit.land[data-msx-view="play"] .v-body:has(>.v-scene>.v-clock)>.v-scene .gr{left:62%!important;bottom:7%!important}
/* 縦320の声かけ: 助手の顔が、下の選択に隠れないように */
.msx.kit.s320 .v-body2{height:auto;width:52%;top:1%;object-position:50% 0}.msx.kit.s320 .v-q .ask{font-size:12px;padding:5px 9px}.msx.kit.s320 .v-ch{padding:5px 6px;font-size:12.5px}.msx.kit.s320 .v-ch>span[data-ki]::before{display:none}.msx.kit.s320 .v-ch.n{min-height:36px}.msx.kit.s320 .v-pol>div:last-child{display:none}.msx.kit.s320 .v-q{gap:4px}.msx.kit.s320 .v-q .bt{gap:5px}
.msx.kit.s320 .v-talk{font-size:12px;line-height:1.42;padding:8px 12px}.msx.kit.s320 .v-scene:has(>.v-talk)>img:not(.bg):not(.mon){transform:translateY(-14%) scale(.92);transform-origin:50% 0}
/* 横のメイン: 下段の行動ボタンに、下の帯がかぶらない高さに収める */
.msx.kit.land[data-msx-view="play"]:has(.v-scene.home) .v-st .br{display:none}.msx.kit.land[data-msx-view="play"]:has(.v-scene.home) .v-act{margin-top:9px}.msx.kit.land[data-msx-view="play"]:has(.v-scene.home) .v-act+.v-act{margin-top:6px}.msx.kit.land[data-msx-view="play"]:has(.v-scene.home) .v-under{margin-top:5px}.msx.kit.land[data-msx-view="play"]:has(.v-scene.home) .v-st{margin-top:5px}
.msx.kit.land[data-msx-view="play"] .v-ch>span[data-ki]::before{display:none}.msx.kit.land[data-msx-view="play"] .v-ch{font-size:13px;padding:6px}
/* イッサ博士の賭けの札: 中身の枠と同じ濃い木の地に、選んだ札は金のふち */
H .v-ix{background:var(--kc-panel);border:1.5px solid #c9963f66}H .v-ix.sel{border-color:#ffd976;background:#5a3410;box-shadow:0 0 12px #ffcf5c66}H .v-ix.no{border-style:dashed}H .v-ix[data-ki]::before{width:20px;height:20px;margin:-4px 3px -4px 0}H .v-ix .ok[data-ki]::before,H .v-ix .ng[data-ki]::before{width:13px;height:13px;margin:-3px 2px -2px 0}H .n>.e[data-ki]::before{width:18px;height:18px;margin:-3px 2px -3px 0}
/* 演出の中の星とハート・持ち物の印は、字の大きさに合わせる */
.msx.kit .tagstar[data-ki]::before,.msx.kit .hrt[data-ki]::before{width:1.25em;height:1.25em;margin:0}H .v-bgrid .e[data-ki]::before{width:42px;height:42px;margin:0}H .why[data-ki]::before{width:13px;height:13px;margin:-3px 2px -2px 0}H .g.qb[data-ki]::before{width:20px;height:20px;margin:0}
.msx.kit .lk-ic[data-ki]::before{width:18px;height:18px;margin:-3px 0}.msx.kit .lk-name[data-ki]{display:flex;align-items:center}.msx.kit .lk-name[data-ki]::before{order:1;width:18px;height:18px;margin:-3px 2px}.msx.kit .lk-name[data-ki]>*{order:0}.msx.kit .lk-name[data-ki]>span{order:2}
/* 横のメイン: 記録・メニューは左の庭の下だけに置き、右の列は画面の下まで使う(背の低い横で、行動ボタンの下段が帯にかぶっていた) */
.msx.kit.land[data-msx-view="play"]:has(.v-scene.home) .v-body{position:relative;overflow:visible}
.msx.kit.land[data-msx-view="play"]:has(.v-scene.home) .v-body>.v-scene.home:not(:has(>.v-bagw)){position:absolute;grid-area:auto;left:10px;top:5px;bottom:4px;width:calc((100% - 28px)*.4);margin:0}
.msx.kit.land[data-msx-view="play"]:has(.v-scene.home) .v-body>.v-sayrow{position:absolute;grid-area:auto;left:18px;bottom:8px;width:calc((100% - 28px)*.4 - 16px);margin:0}
.msx.kit.land[data-msx-view="play"]:has(.v-scene.home) .v-ft{width:calc((100% - 28px)*.4 + 14px);padding-right:0;background:none;box-shadow:none}
.msx.kit.land[data-msx-view="play"]:has(.v-scene.home) .v-b3{gap:1px 7px;letter-spacing:-.03em}
/* 生まれる演出: 上の帯を画面の幅に収める(外へ 10px 出していた) */
.msx.kit>.v-band{margin-left:0!important;margin-right:0!important}
/* 背の低い縦のトレーニング: 仲間の札が 1〜2枚なら、押せる高さ 44px を守る。そのぶん下の板を薄くする */
/* 横のトレーニング: 「上がる量 ×1.15」が切れず、種目の名前どうしがくっつかないように */
.msx.kit.kit.land .v-trov>.v-fx.v-fx .t{gap:4px;font-size:10px}.msx.kit.kit.land .v-trov>.v-fx.v-fx .t .big{font-size:13px}.msx.kit.kit.land .v-trov>.v-fx.v-fx .t .mx{font-size:16px}
.msx.kit.kit.land .v-trs .v-tr .nm{margin-top:7px;line-height:1.1}.msx.kit.kit.land .v-trs .v-tr .tn.one{white-space:normal;letter-spacing:0;margin:0;font-size:10px;line-height:1.15}@media (min-width:760px){.msx.kit.kit.land .v-trs .v-tr .tn.one{max-height:1.2em;overflow:hidden}}
/* 続きがあるときのホーム: 絵を少し低くして、下の4つの入口を切らずに見せる */
.msx.v3.kit.kit:not(.land) .v-hm-refresh.v-body[data-msx-has-run="yes"] .v-scene.hm{height:clamp(220px,calc(var(--mh-vh) - 590px),350px)}
@media (max-height:700px){.msx.kit:not(.land):has([data-msx-kw]) .v-trov .v-cmi:is(.n1,.n2) .msx-cm-tap{min-height:44px}.msx.kit-w:not(.land):not(.s320):has([data-msx-kw]) .v-fx.v-fx{border-width:5px;padding:0 6px;margin-top:2px}.msx.kit-w:not(.land):not(.s320):has([data-msx-kw]) .v-trov{bottom:0}.msx.kit-w.s320:not(.land):has([data-msx-kw]) .v-fx.v-fx{border-width:5px;margin-top:2px}.msx.kit-w.s320:not(.land):has([data-msx-kw]) .v-trov{bottom:-2px}}
/* 縦320で仲間が2枚: 札は低いままなので、押せる範囲を上下の外側へ広げて 44px にする(2枚の範囲は重ならない) */
.msx.kit.s320:has([data-msx-kw]) .v-trov .v-cmi.n2 .msx-cm-tap::after{left:0;right:5px;width:auto;top:-8px;bottom:-2px;height:auto;transform:none;display:flex;align-items:center;justify-content:flex-end}.msx.kit.s320:has([data-msx-kw]) .v-trov .v-cmi.n2 .msx-cm-tap+.msx-cm-tap::after{top:-2px;bottom:-8px}
/* 大きい字: 体力の数字を右の端で切らない(数字の幅を字に合わせ、増減の数は重ねずに横へ並べる)・仲間の名前を途中で折らない */
.msx.kit:not(.land) .v-b2 .v-ga b{width:auto;min-width:3.9em}.msx.kit:not(.land) .v-b2 .v-ga .tr{margin-right:33px}.msx.kit:not(.land) .v-b2 .v-ga:has(em) .tr{margin-right:0}.msx.kit:not(.land) .v-b2 .v-ga em{position:static;transform:none;margin:0;min-width:29px;text-align:right}
.msx.kit:has([data-msx-kw]) .v-cm.msx-cm-tap{padding-right:12px}.msx.kit:has([data-msx-kw]) .v-cm .tx .r1 b{letter-spacing:-.08em}
/* 横のモンサクルーム: 大きい字でも、下の2つのボタンまで画面に入れる */
.msx.kit.land[data-msx-view="home"] .v-hm-tile{border-width:8px;padding-top:0;padding-bottom:0}.msx.kit.land[data-msx-view="home"] .v-hm-tile .e{font-size:18px}.msx.kit.land[data-msx-view="home"] .v-hm-new{border-width:8px;padding-top:2px;padding-bottom:2px;min-height:46px}
/* 助手を選ぶ段: 顔を大きく2段に並べ、名前を付ける(選べる事に気づかず、みゅあのまま進む人が多い) */
.msx.kit:not(.land) .v-faces[data-msx-aid-faces]{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}.msx.kit .v-faces[data-msx-aid-faces]>button{display:flex;align-items:center;gap:3px;min-height:52px;padding:2px 5px;border:1px solid;border-image:var(--k-board) 40 fill/10px stretch;filter:drop-shadow(0 3px 2px #0008)}.msx.kit .v-faces[data-msx-aid-faces]>button.on{border-image-source:var(--k-boardtag)}.msx.kit .v-faces[data-msx-aid-faces]>button img{width:38px;flex:none}.msx.kit.s320 .v-faces[data-msx-aid-faces]>button img{width:28px}.msx.kit.s320 .v-faces[data-msx-aid-faces]>button .nm.nm{font-size:11px}.msx.kit .v-faces[data-msx-aid-faces]>button .nm{flex:1;min-width:0;font-size:13px;font-weight:900;text-align:center;color:var(--kc-board);white-space:nowrap;letter-spacing:-.05em}.msx.kit:not(.land) .v-faces[data-msx-aid-faces]>.v-soon1{grid-column:1/-1;min-height:44px;padding:2px 8px}
H .hd2[data-ki]::before{width:24px;height:24px;margin:-5px 4px -4px 0}.msx.kit .msx-act .ban[data-ki]::before{width:28px;height:28px;margin:-6px 4px -5px 0}.msx.kit .msx-act .tg[data-ki]::before{width:16px;height:16px;margin:-3px 2px -2px 0}H .v-bnote .msx-ke::before{width:17px;height:17px;margin:-3px 2px -3px 0}H .msx-ab-tech[data-ki]::before{width:18px;height:18px;margin:-4px 3px -4px 0}
/* 育成の画面のモンスター(r1223-143): 場はセリフ・助手の帯の分だけ縮む。割合だけで置くと頭が体力の段の下に入るので、
   足もとはセリフの上のふち、背は体力の段の下(場の上から --kt)までの空きに合わせる(喜んで跳ぶと体の約2割上がるので、その分も空ける)。背の低い画面(760px まで)は、幅320と同じ低いボタンにして場を広げる */
.msx.kit-w.kit-b:not(.land):not(.s320):has(.v-scene.home) .v-scene.home{--kt:177px;--kb:89px}
.msx.kit-w.kit-b:not(.land):not(.s320):has(.v-scene.home) .v-body .v-scene.home .mon{bottom:var(--kb)!important;height:min(30%,calc((100% - var(--kt) - var(--kb))/1.22))!important}
.msx.kit-w.kit-b:not(.land):not(.s320):has(.v-scene.home) .v-scene.home .gr{bottom:calc(var(--kb) - 6px)!important}
.msx.kit-w.kit-b:not(.land):not(.s320):has(.v-scene.home) .v-scene.home .msx-roam .v-nm{bottom:62px!important}
.msx.kit-w.kit-b.s320:not(.land):has(.v-scene.home) .v-scene.home{--kt:158px;--kb:66px}
.msx.kit-w.kit-b.s320:not(.land):has(.v-scene.home) .v-body .v-scene.home .mon{bottom:var(--kb)!important;height:min(30%,calc((100% - var(--kt) - var(--kb))/1.22))!important}
.msx.kit-w.kit-b.s320:not(.land):has(.v-scene.home) .v-scene.home .gr{bottom:calc(var(--kb) - 5px)!important}
@media (max-height:700px){.msx.kit-w.kit-b:not(.land):not(.s320):has(.v-scene.home) .v-scene.home{--kb:64px}.msx.kit-w.kit-b:not(.land):not(.s320):has(.v-scene.home) .v-scene.home .msx-roam .v-nm{display:none}}
@media (max-height:760px){.msx.kit-w.kit-b:not(.land):not(.s320):has(.v-scene.home) .v-p:not(.main){display:grid;justify-content:center;align-content:center;align-items:center;font-size:12px;padding:2px 0}.msx.kit-w.kit-b:not(.land):not(.s320):has(.v-scene.home) .v-p:not(.main) small{grid-column:1/-1;margin:0}
.msx.kit-w.kit-b:not(.land):not(.s320):has(.v-scene.home) .v-p:not(.main){border-width:7px;border-image-width:9px;min-height:44px;height:44px;grid-template-columns:auto auto;column-gap:2px;white-space:nowrap}
.msx.kit-w.kit-b:not(.land):not(.s320):has(.v-scene.home) .v-p:not(.main) .e{height:20px;margin:0}
.msx.kit-w.kit-b:not(.land):not(.s320):has(.v-scene.home) .v-p .e::before{width:24px;height:24px;margin:-3px 0 0}
.msx.kit-w.kit-b:not(.land):not(.s320):has(.v-scene.home) .v-p:not(.main) small{font-size:10px;letter-spacing:-.08em;line-height:1.1}
.msx.kit-w.kit-b:not(.land):not(.s320):has(.v-scene.home) .v-p.main{height:44px;min-height:44px;padding:0 4px}
.msx.kit-w.kit-b:not(.land):not(.s320):has(.v-scene.home) .v-p.main:not(.worn)::before{top:-17px;left:-8px;right:-8px}
.msx.kit-w.kit-b:not(.land):not(.s320):has(.v-scene.home) .v-p.main .mt::before{width:36px;height:36px;left:-9px;top:-16px}
.msx.kit-w.kit-b:not(.land):not(.s320):has(.v-scene.home) .v-p.main .mt{padding-left:10px}
.msx.kit-w.kit-b:not(.land):not(.s320):has(.v-scene.home) .v-p.main small{font-size:9.8px;letter-spacing:-.07em}
.msx.kit-w.kit-b:not(.land):not(.s320):has(.v-scene.home) .v-p.main small::before{width:14px;height:14px}
.msx.kit-w.kit-b:not(.land):not(.s320):has(.v-scene.home) .v-act{margin-top:10px}
.msx.kit-w.kit-b:not(.land):not(.s320):has(.v-scene.home) .v-act+.v-act{margin-top:6px}
.msx.kit-w.kit-b:not(.land):not(.s320):has(.v-scene.home) .v-st .br,.msx.kit-w.kit-b:not(.land):not(.s320):has(.v-scene.home) .v-st .mxv{display:none}
.msx.kit-w.kit-b:not(.land):not(.s320):has(.v-scene.home) .v-ft>button:not(.go){min-height:44px;height:44px}}
/* 横は、セリフが場の下に重なる。セリフの高さ(--msx-sayh。MsxSay が入れる)の上に足もとを置く */
.msx.kit.land:has(.v-scene.home) .v-scene.home{--kb:max(27.5%,calc(var(--msx-sayh,56px) + 16px))}.msx.kit.land:has(.v-scene.home) .v-body .v-scene.home .mon{bottom:var(--kb)!important;height:min(48.5%,calc((100% - var(--kb) - 4px)/1.22))!important}.msx.kit.land:has(.v-scene.home) .v-scene.home .gr{bottom:calc(var(--kb) - 6px)!important}
/* 庭の動き: 花びら(季節の物)と、夜の蛍。transform と opacity だけ */
/* 夜の蛍は、札の列(はみ出しは隠す)の上から120px の所にある。札が1〜2枚だと列が短くて1画素も見えないのに、列ごと毎コマ塗り直していた。列が伸びる時(札が3枚以上・押して開いた札がある)だけ出す(2027-01-03) */
H .v-scene.home .sh{overflow:hidden}H .v-scene.home .sh::before{content:'';position:absolute;left:-200px;right:0;top:-200px;bottom:0;background:var(--pt) 0 0/200px 200px;opacity:.8;animation:msxPolFall 15s linear infinite}
.msx.kit .v-scene.home:has(>.bg[src*="-night."])>.v-chips:has(>:nth-child(3),>[aria-expanded="true"])::before{content:'';position:absolute;left:10px;top:120px;width:4px;height:4px;border-radius:50%;background:#f6ff9a;box-shadow:0 0 8px 3px #d8ff6a99,70px 34px 0 0 #f6ff9a,70px 34px 8px 3px #d8ff6a80,250px -18px 0 0 #f6ff9a,250px -18px 8px 3px #d8ff6a80,318px 44px 0 0 #f6ff9a,318px 44px 8px 3px #d8ff6a80;pointer-events:none;animation:msxKitFly 5s ease-in-out infinite alternate;will-change:transform,opacity}
/* 歩く幅をせばめて、左のラベル(ピーク中など)が顔にかからないように */
H .v-scene.home .msx-roam{animation-name:msxKitRoam}
@keyframes msxKitRoam{0%{transform:translate(9.0%,0.0%) scale(1.000)}10%{transform:translate(16.2%,0.0%) scale(1.000)}14%{transform:translate(16.2%,0.0%) scale(1.000)}15%{transform:translate(16.2%,0.0%) scale(1.000)}26%{transform:translate(7.8%,0.4%) scale(1.028)}30%{transform:translate(7.8%,0.4%) scale(1.028)}31%{transform:translate(7.8%,0.4%) scale(1.028)}40%{transform:translate(2.4%,0.3%) scale(1.021)}41%{transform:translate(2.4%,0.3%) scale(1.021)}52%{transform:translate(3.6%,-1.2%) scale(0.972)}56%{transform:translate(3.6%,-1.2%) scale(0.972)}57%{transform:translate(3.6%,-1.2%) scale(0.972)}68%{transform:translate(15.0%,-1.2%) scale(0.972)}72%{transform:translate(15.0%,-1.2%) scale(0.972)}73%{transform:translate(15.0%,-1.2%) scale(0.972)}88%{transform:translate(9.0%,0.0%) scale(1.000)}92%{transform:translate(9.0%,0.0%) scale(1.000)}93%{transform:translate(9.0%,0.0%) scale(1.000)}100%{transform:translate(9.0%,0.0%) scale(1.000)}}
@keyframes msxKitFly{from{transform:translate(0,0);opacity:.25}50%{opacity:1}to{transform:translate(14px,-22px);opacity:.4}}
@media (prefers-reduced-motion:reduce){H .v-scene.home .msx-roam,H .v-scene.home .sh::before,.msx.kit .v-scene.home>.v-chips::before{animation:none}}
/* 幅320の縦(12/24 iPhone の見回り): 重なり・切れだけを直す。K は .msx.kit.kit.s320 */
/* 仲間の札は忠誠・方針の行の下から。1〜2人の札は、名前・上がる量・親密度の3行が枠の内に入る高さ */
.msx.kit-w.kit-w.kit.s320:not(.land):has([data-msx-kw]) .v-trov.v-trov{top:167px}K:has([data-msx-kw]) .v-trov .v-cmi:is(.n1,.n2) .v-cm.v-cm{min-height:48px!important;padding:4px 5px!important}
/* 庭の状態の札は横にも並べ、吹き出しの上で終わらせる */
K:not(.land) .v-scene.home.home .v-chips{flex-flow:row wrap!important;align-content:flex-start;gap:4px;width:206px;max-width:206px}K:not(.land) .v-scene.home .v-chip.v-chip{min-height:18px;line-height:16px;padding:1px 6px;font-size:10px;letter-spacing:-.05em}K:not(.land) .v-scene.home .v-chip.v-chip::before{width:16px;height:16px}K:not(.land) .v-scene.home .v-chip.msx-bf small[data-next]{display:none}
/* イッサ博士: 吹き出しを博士の右いっぱいに広げ、題は下に1行。吹き出しの裏に隠れる装置は出さない */
K:not(.land) .msx-is.meet .v-ibub{left:62px;right:3px;top:3px;padding:4px 7px;font-size:11px;line-height:1.35}K:not(.land) .msx-is.meet .msx-is-band{bottom:2px!important;padding:0 8px 0 4px;font-size:11px;line-height:1.35}K:not(.land) .msx-is.meet .msx-is-band small,K:not(.land) .msx-is.meet .msx-is-mc{display:none}
/* 4けたの能力が隣の升へ出ない・能力の窓の名前がつながらない */
K .v-st .vl>b[data-long]{font-size:12px;letter-spacing:-.06em}K [data-msx-stat-sheet] .v-st .vl>b{font-size:13px;letter-spacing:-.04em}K [data-msx-stat-sheet] .v-st .vl>b[data-long]{font-size:10.5px}K [data-msx-stat-sheet] .v-st small[data-ki]::before{display:none}
/* 選ぶ画面の字と件数 */
K .msx-ft3.msx-ft3>.go{flex:1.9 1 0;font-size:15px!important}K .msx-ft3.msx-ft3>button:not(.go){font-size:13px}
K .msx-tp .msx-tp-tabs.msx-tp-tabs button{font-size:10.5px;letter-spacing:-.05em}K .v-tabs.v-tabs>[data-msx-tab-fuse]{flex:1.7 1 0;letter-spacing:-.05em}
K .msx-tp-bar.msx-tp-bar .msx-pt-s select{width:76px}K .mcd .mcd-num .msx-tp-pw{white-space:normal;text-align:center}
/* 始める前の確認: 札は押しつぶさず、本体ごと送る。低い画面では、つぶれて空の帯になっていた上の絵を出さない(.v-lmain は display:contents なので、中の札も本体の列の1つ)。始めるボタンは下に留める */
.msx.kit:not(.land) .v-body.lg3:has([data-msx-s6-team])>.v-lmain>*{flex-shrink:0}.msx.kit:not(.land) .v-body.lg3:has([data-msx-s6-team])>.v-scene{flex:1 0 100px!important}@media (max-height:700px){.msx.kit:not(.land) .v-body.lg3:has([data-msx-s6-team])>.v-scene{display:none}}.msx.kit:not(.land) .v-body.lg3:has([data-msx-s6-team])>.v-lmain>.v-big{position:sticky;bottom:0;z-index:3;box-shadow:0 7px 0 3px #1a0f08}K .v-body.lg3 .v-s6add{align-items:flex-start}.msx.kit:not(.land) .v-body.lg3:has([data-msx-s6-team])>.v-scene>.mon{height:78%!important;bottom:14%!important;left:42%!important}.msx.kit:not(.land) .v-body.lg3:has([data-msx-s6-team])>.v-scene>.gr{bottom:9%!important;left:42%!important}.msx.kit:not(.land) .v-body.lg3:has([data-msx-s6-team])>.v-scene>.v-nm{left:18%!important;bottom:32%!important}
K .msx-ab-row[data-msx-pts-row] .n{flex:1 0 auto;white-space:nowrap}K .msx-ab-row[data-msx-pts-row] .n+span{letter-spacing:-.05em;white-space:nowrap}
`.replace(/(^|[},])H(?=[ {])/gm, (m, a) => a + MSX_KIT_H).replace(/(^|[},])K(?=[ :-])/gm, (m, a) => a + '.msx.kit.kit.s320');
