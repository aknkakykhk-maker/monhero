// ===== クリスマスイベント「聖夜の名探偵」のイベントページ(台帳 r1126-006・社長 2026-11-26「この形で作る」) =====
// 上: 題・戻る・横長のポスター・開催期間の帯 / タブ: 物語・レイド・ボーナス
//  ・物語: 登場人物パネル(はじめてだれかがいなくなった話を読んでから)と話の一覧。話は選んで読む(自動では流さない)
//  ・レイド: クリスマスのレイド画面(79-screen-raid-jack.jsx の RaidJackScreen)をそのまま入れる。上の題・ポスター・タブは head で渡す
//  ・ボーナス: 期間中のボーナスの一覧(絵文字は使わずアイコン)
// 入口は App の openRaidXmas(HOME のイベントの札・デバッグ)。開始時刻まで(RELEASE_FLAGS.raidXmas が偽)は出さない。
// gameState はレイドと同じ 'RAID_JACK'(バトル・ビート・カードから戻るときに setGameState('RAID_JACK') でここへ帰る)。

// ポスター(告知用の2枚で確定・台帳 r1126-057。本番用の別の絵は使わない)。横長 1000×500
const XMAS_EVENT_POSTER_IMG = 'images/events/xmas-2026-event-wide.jpg';
// 開催中に出す絵。予告の絵には「開催予告」の文字とボスの影が入っているので開催中は出さない(2026-11-26 窓口)。
//   本番用の絵が届くまでは null にしておき、ペンションの雪景色(事件簿の背景)に題字を重ねた帯で出す
const XMAS_EVENT_POSTER_OPEN_IMG = null;
const XMAS_EVENT_TITLE_BAND_BG = 'images/story-bg/xmas_mountain_road.jpg';

const XMAS_EVENT_TABS = Object.freeze([
  // 選んでいるタブの色は3つとも同じ(束8 r1206-011・ui-rules §6「同じ役に2色を使わない」。前は タブごとに赤・緑・茶)
  { id: 'story', label: '物語', color: '#b4232c' },
  { id: 'raid', label: 'レイド', color: '#b4232c' },
  { id: 'bonus', label: 'ボーナス', color: '#b4232c' },
]);

// 日時を「12/1(火) 4:00」の形で(日本時間)
const XMAS_EVENT_WEEK = ['日', '月', '火', '水', '木', '金', '土'];
const xmasEventDateLabel = (iso, withYear = false) => {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '';
  const d = new Date(ms + 9 * 3600000);
  const y = withYear ? `${d.getUTCFullYear()}/` : '';
  return `${y}${d.getUTCMonth() + 1}/${d.getUTCDate()}(${XMAS_EVENT_WEEK[d.getUTCDay()]}) ${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
};
// 終わりは 4:00 ちょうどなので、画面には1分前の 3:59 と出す(ポスター・告知と同じ)
// 終わりの「3:59」が夜か朝か紛らわしかった(総点検 AT-2611E-418)。午前0〜9時台は「午前」を付ける
//  withYear=false は 320 幅の帯の1行に収める版(束8 r1206-011。年を付けると「午/前3:59」と折れていた)
const xmasEventPeriodText = (withYear = true) => `${xmasEventDateLabel(RAID_XMAS_EVENT.startAt, withYear)} 〜 ${String(xmasEventDateLabel(new Date(Date.parse(RAID_XMAS_EVENT.endAt) - 60000).toISOString())).replace(/ (\d:\d\d)$/, ' 午前$1')}`;

// ボーナスのアイコン(10-core.jsx の _icon に無い形だけ、ここで描く)
const XMAS_EVENT_ICON_PATHS = {
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  shirt: '<path d="M20.4 3.5 16 2a4 4 0 0 1-8 0L3.6 3.5a2 2 0 0 0-1.3 2.2l.6 3.5a1 1 0 0 0 1 .8H6v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V10h2.2a1 1 0 0 0 1-.8l.6-3.5a2 2 0 0 0-1.4-2.2z"/>',
  picture: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
};
const XmasEventIcon = ({ name, size = 22 }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: XMAS_EVENT_ICON_PATHS[name] || '' }} />
);

const XMAS_EVENT_BONUSES = Object.freeze([
  { id: 'rhythm', icon: () => <XmasEventIcon name="music" />, tone: 'border-fuchsia-300/50 bg-fuchsia-950/40 text-fuchsia-100',
    title: 'モンヒロビート', big: '5倍', body: '11/30(月) 0:00 から、もらえるビートPと、クイックの∞周回を回しながら遊ぶと入る周回数が5倍になります' },
  { id: 'card', icon: () => <Layers size={22} />, tone: 'border-sky-300/50 bg-sky-950/40 text-sky-100',
    title: 'MFバトルカード', big: '1.5倍', body: '対戦のごほうび(ビートP・カードランクの経験値・クイック周回)が1.5倍になります' },
  { id: 'battle', icon: () => <Sword size={22} />, tone: 'border-orange-300/50 bg-orange-950/40 text-orange-100',
    title: 'モンヒロバトル', big: '1.5倍', body: 'バトルでもらえる経験値とダイヤが1.5倍になります' },
  { id: 'costume', icon: () => <XmasEventIcon name="shirt" />, tone: 'border-rose-300/50 bg-rose-950/40 text-rose-100',
    title: '助手のクリスマスきせかえ', big: '', body: '助手8人のクリスマスのきせかえが、ビートP交換所の「着替え」に並びます(ソラシドとあつは探偵の衣装です)' },
  { id: 'art', icon: () => <XmasEventIcon name="picture" />, tone: 'border-emerald-300/50 bg-emerald-950/40 text-emerald-100',
    title: 'ホーム・タイトルのクリスマスの絵', big: '', body: 'ホームとタイトルがクリスマスの絵になります(設定の「ホーム画面アレンジ」で選べます)' },
]);

// ---- 見た目(クリスマスの飾り・台帳 r1126-006 社長「作りをもっと丁寧に」) ----
//  雪(背景の粒・ゆっくり落ちる)・柊・金の縁・リボンの帯。ハロウィンのレイド画面と同じ画面の骨組み(SCREEN_SHELL_CLASS・ScreenHead・ScreenTabs)の上に飾りだけ足す。
//  動きは prefers-reduced-motion で止める。CSS は <head> に1回だけ入れる(画面の DOM に <style> を混ぜない)
// ---- Android の軽い表示(2026-12-12 r1210-002 追記4・社長「事件簿で落ちまくってゲームになってない」) ----
//  Android の Chrome では、事件簿とクリスマスのイベント画面を開いたままにすると描画(GPU・合成)が重くなって落ちる。
//  JS のメモリは横ばいなので、常に動く全面の飾りが疑わしい。Android では最初から html に mh-lite-fx を付け、
//  ①「動きを減らす」設定のときと同じ止め方 ②ずっと繰り返す(infinite)動き ③ざらつき・ノイズの層・背景をぼかす層 を止める。
//  字・絵・押せる物・話の中身は変えない。Android 以外は何も変わらない
const MH_LITE_FX = (() => { try { return typeof navigator !== 'undefined' && /Android/i.test(String(navigator.userAgent || '')); } catch (e) { return false; } })();
const mhLiteFxMark = () => { try { if (MH_LITE_FX && typeof document !== 'undefined') document.documentElement.classList.add('mh-lite-fx'); } catch (e) { /* 印が付かなくても遊べる */ } };
// CSS の文字から、軽い表示で上に重ねる規則を作る(html.mh-lite-fx が付いているときだけ当たる)
const mhLiteFxScope = (sel) => {
  const out = []; let depth = 0, cur = '';
  for (const ch of sel) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && depth === 0) { out.push(cur); cur = ''; } else cur += ch; }
  out.push(cur);
  return out.map((x) => x.trim()).filter(Boolean).map((x) => (/^html(?![\w-])/.test(x) ? x.replace(/^html/, 'html.mh-lite-fx') : `html.mh-lite-fx ${x}`)).join(', ');
};
const mhLiteFxBlocks = (css) => {
  const list = []; let i = 0;
  while (i < css.length) {
    const open = css.indexOf('{', i); if (open < 0) break;
    let depth = 1, j = open + 1;
    while (j < css.length && depth > 0) { if (css[j] === '{') depth++; else if (css[j] === '}') depth--; j++; }
    list.push({ pre: css.slice(i, open).trim(), body: css.slice(open + 1, j - 1) }); i = j;
  }
  return list;
};
const mhLiteFxCss = (css) => {
  const src = String(css || '').replace(/\/\*[\s\S]*?\*\//g, '');
  const out = [];
  const walk = (text, reduced) => mhLiteFxBlocks(text).forEach(({ pre, body }) => {
    if (/^@keyframes/i.test(pre)) return;
    if (/^@media/i.test(pre)) { walk(body, reduced || /prefers-reduced-motion\s*:\s*reduce/i.test(pre)); return; }
    if (!pre || pre[0] === '@') return;
    if (reduced) out.push(`${mhLiteFxScope(pre)} {${body}}`);
    else if (/\binfinite\b/.test(body)) out.push(`${mhLiteFxScope(pre)} { animation: none !important; }`);
  });
  walk(src, false);
  return out.join('\n');
};
const MH_LITE_FX_EXTRA_CSS = `
html.mh-lite-fx .mh-nv-noise, html.mh-lite-fx .mh-nv::before { display: none !important; }
html.mh-lite-fx .mh-nv-vision .blur { -webkit-backdrop-filter: none !important; backdrop-filter: none !important; }
html.mh-lite-fx .mh-nv-body-dim { -webkit-backdrop-filter: none !important; backdrop-filter: none !important; background-color: rgba(0,0,0,.45); }
`;
const XMAS_EVENT_CSS = `
.mh-fl-entry {display:block;width:100%;overflow:hidden;isolation:isolate;text-align:left;border:1px solid #ba995c;border-radius:12px;background:#142238;color:#fff3da;box-shadow:0 3px 0 #614b2f}
.mh-fl-entry:active {transform:translateY(2px);box-shadow:0 1px 0 #614b2f}
.mh-fl-entry-art {display:block;position:relative;background:#142238;min-width:0}
.mh-fl-entry-art img {display:block;width:100%;height:auto;aspect-ratio:2/1;object-fit:contain}
.mh-fl-new {position:absolute;right:8px;top:8px;background:#872730;color:#fff4da;border:1px solid #e8c67c;border-radius:4px;padding:2px 8px;font-size:11px;line-height:1.4}
.mh-fl-entry-foot {display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px 10px;min-height:60px;border-top:1px solid #806948}
.mh-fl-entry-detail {display:block;min-width:0;line-height:1.4}
.mh-fl-entry-detail small,.mh-fl-entry-detail strong {display:block}
.mh-fl-entry-detail small {font-size:11px;color:#e0c78f}.mh-fl-entry-detail strong {font-size:13px;color:#fff0db}
.mh-fl-entry-go {display:inline-flex;flex:none;align-items:center;justify-content:center;gap:4px;min-height:44px;padding:0 12px;font-size:14px;font-weight:900;border-radius:8px;color:#fff2df;background:#932931;border:1px solid #dbad76;box-shadow:0 2px 0 #541f23}
@media (orientation:landscape) and (max-height:520px) {
  .mh-fl-entry {display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);align-items:center}
  .mh-fl-entry-foot {display:grid;align-content:center;justify-content:center;border-top:none;gap:12px}
  .mh-fl-entry-detail strong {font-size:16px}
}

.mh-xmas-shell { position: relative; isolation: isolate; background: radial-gradient(120% 60% at 50% 0%, #17305f 0%, #0b1733 45%, #060b1c 100%); }
/* 雪は層ごと transform で動かす(background-position を動かすと画面全体を毎コマ描き直す・r1210-002 追記)。
   左へ40px・上へ260px広げ、模様の原点を background-position で戻す。見える雪の位置は前と同じ */
.mh-xmas-shell::before { content: ''; position: absolute; inset: -260px 0 0 -40px; background-position: 40px 260px; z-index: -1; pointer-events: none; opacity: .55;
  background-image: radial-gradient(1.6px 1.6px at 12% 18%, #fff 50%, transparent 51%), radial-gradient(1.2px 1.2px at 32% 62%, #fff 50%, transparent 51%),
    radial-gradient(2px 2px at 58% 28%, #fff 50%, transparent 51%), radial-gradient(1.3px 1.3px at 78% 74%, #fff 50%, transparent 51%),
    radial-gradient(1.7px 1.7px at 90% 12%, #fff 50%, transparent 51%), radial-gradient(1.1px 1.1px at 45% 90%, #fff 50%, transparent 51%);
  background-size: 220px 260px; animation: mh-xmas-snow 26s linear infinite; }
@keyframes mh-xmas-snow { from { transform: translate(0, 0); } to { transform: translate(40px, 260px); } }
/* 横の低い画面は外枠がスクロールするので、動く層が下へはみ出してスクロールが伸びないよう、前の動かし方のまま */
@keyframes mh-xmas-snow-bg { from { background-position: 0 0; } to { background-position: 40px 260px; } }
@media (orientation: landscape) and (max-height: 520px) { .mh-xmas-shell::before { inset: 0; background-position: 0 0; animation-name: mh-xmas-snow-bg; } }
.mh-xmas-title { background: linear-gradient(180deg, #fff6d6 0%, #f3cf72 55%, #c8923a 100%); -webkit-background-clip: text; background-clip: text; color: transparent; text-shadow: none; letter-spacing: .04em; }
.mh-xmas-frame { border: 2px solid #e6c068; box-shadow: 0 0 0 2px #5c1414, 0 0 0 3px #e6c06866, 0 6px 16px #0008; }
.mh-xmas-ribbon { position: relative; background: #9b1c24; border-top: 1.5px solid #f0c96c; border-bottom: 1.5px solid #f0c96c;
  clip-path: polygon(0 0, 100% 0, calc(100% - 10px) 50%, 100% 100%, 0 100%, 10px 50%); }
.mh-xmas-card { background: linear-gradient(180deg, #13213f 0%, #0c162d 100%); border: 1px solid #e6c06855; }
.mh-xmas-card[data-status="locked"], .mh-xmas-card[data-status="waiting"] { background: #0a1124; border-color: #ffffff12; }
.mh-xmas-medal { background: radial-gradient(circle at 35% 30%, #fff3c4 0%, #e6c068 45%, #a87424 100%); color: #3a1d05; box-shadow: 0 0 0 2px #5c1414, 0 2px 4px #0008; }
.mh-xmas-medal[data-dim] { background: #1c2742; color: #64748b; box-shadow: 0 0 0 1px #ffffff1a; }
.mh-xmas-new { background: linear-gradient(180deg, #e11d48, #9f1239); box-shadow: 0 0 0 1px #f0c96c; }
@media (prefers-reduced-motion: reduce) { .mh-xmas-shell::before { animation: none; } }
@keyframes mh-xmas-cast-fade { from { filter: none; } to { filter: grayscale(1) brightness(.7); } }
@keyframes mh-xmas-cast-stamp { 0% { opacity: 0; transform: rotate(-14deg) scale(2.2); } 60% { opacity: 1; transform: rotate(-14deg) scale(.92); } 100% { opacity: 1; transform: rotate(-14deg) scale(1); } }
[data-xmas-cast-face][data-away] img { filter: grayscale(1) brightness(.7); }
[data-xmas-cast-face][data-away][data-newly] img { animation: mh-xmas-cast-fade 1.2s ease-out both; }
[data-xmas-cast-stamp] { transform: rotate(-14deg); }
[data-xmas-cast-face][data-newly] [data-xmas-cast-stamp] { animation: mh-xmas-cast-stamp .5s 1.1s ease-out both; }
@media (prefers-reduced-motion: reduce) { [data-xmas-cast-face] img, [data-xmas-cast-stamp] { animation: none !important; } }
/* 物語タブ(台帳 r1126-115 追記17): 事件簿の入口を、起動画面と同じ「傷んだ事件ファイル」と雪の夜のペンションの絵で */
.mh-xmas-case { position: relative; display: block; width: 100%; overflow: hidden; border-radius: 14px; text-align: left; color: #e2d9c4;
  background: #050407; box-shadow: 0 0 0 1px rgba(155,28,40,.75), 0 0 0 3px rgba(5,4,7,.9), 0 0 0 4px rgba(226,217,196,.18), 0 10px 24px #000a; }
.mh-xmas-case-bg { position: absolute; inset: 0; background-size: cover; background-position: 10% 35%; filter: saturate(.55) brightness(.55) hue-rotate(-8deg); }
.mh-xmas-case-bg::after { content: ''; position: absolute; inset: 0;
  background: radial-gradient(22% 18% at 15% 24%, rgba(220,40,40,.5), transparent 70%), linear-gradient(180deg, rgba(4,8,26,.55) 0%, rgba(6,6,14,.35) 40%, rgba(3,2,4,.92) 100%),
    radial-gradient(120% 90% at 50% 40%, transparent 45%, rgba(0,0,0,.85) 100%); }
.mh-xmas-case-glow { position: absolute; left: 7%; top: 14%; width: 70px; height: 50px; border-radius: 50%; background: radial-gradient(circle, rgba(255,70,60,.55), transparent 70%); animation: mh-xmas-case-glow 3.2s ease-in-out infinite; pointer-events: none; }
@keyframes mh-xmas-case-glow { 0%, 100% { opacity: .35; } 45% { opacity: .9; } 50% { opacity: .5; } 55% { opacity: .95; } }
.mh-xmas-case-file { position: relative; margin: 0 12px; padding: 12px 14px 12px; background: linear-gradient(180deg, rgba(26,20,16,.92), rgba(14,11,9,.94));
  box-shadow: 0 0 0 1px rgba(109,11,18,.65), inset 0 0 40px rgba(0,0,0,.55); clip-path: polygon(0 0, 100% 0, 100% 86%, 97% 100%, 0 100%); }
.mh-xmas-case-tab { display: inline-block; margin: 0 0 -1px 12px; padding: 3px 10px; font-size: 10px; letter-spacing: .3em; color: #a59c87; background: #18120f; box-shadow: 0 0 0 1px rgba(109,11,18,.6); }
.mh-xmas-case-series { color: #e2d9c4; text-shadow: 0 0 1px rgba(163,22,31,.85), 0 2px 6px rgba(109,11,18,.8); }
.mh-xmas-case-rule { height: 1px; margin: 6px 0; background: linear-gradient(90deg, #a3161f, transparent); }
.mh-xmas-case-seal { position: absolute; right: 12px; top: 10px; width: 46px; height: 46px; border: 2.5px solid #9b1c28; border-radius: 50%; display: grid; place-items: center; color: #c0242f; font-size: 12px; font-weight: 900; letter-spacing: .1em; transform: rotate(-12deg); opacity: .85; }
.mh-xmas-case-go { display: inline-flex; align-items: center; gap: 4px; min-height: 48px; padding: 0 16px; border-radius: 12px; font-weight: 900; color: #fff1e6;
  background: linear-gradient(180deg, #b3202a 0 50%, #8f1520 50% 100%); border: 2px solid #e2d9c4aa; box-shadow: inset 0 1px 0 #ffffff40, 0 4px 0 #3a0508; }
.mh-xmas-case:active .mh-xmas-case-go { transform: translateY(3px); box-shadow: inset 0 1px 0 #ffffff40, 0 1px 0 #3a0508; }
.mh-xmas-case:disabled .mh-xmas-case-go { background: #2a2226; color: #8b8378; border-color: #ffffff22; box-shadow: 0 2px 0 #000; }
.mh-xmas-paper { background: linear-gradient(180deg, rgba(20,15,13,.94), rgba(10,8,9,.96)); box-shadow: 0 0 0 1px rgba(109,11,18,.55), inset 0 0 30px rgba(0,0,0,.5); color: #e2d9c4; }
.mh-xmas-mincho { font-family: 'Hiragino Mincho ProN', 'Yu Mincho', 'Noto Serif JP', serif; }
.mh-xmas-pip { display: grid; place-items: center; height: 22px; border-radius: 3px; font-size: 11px; font-weight: 900; color: #5b5048; background: #17110f; box-shadow: inset 0 0 0 1px rgba(226,217,196,.12); }
.mh-xmas-pip[data-on] { color: #fff1e6; background: linear-gradient(180deg, #8f1520, #4a070d); box-shadow: inset 0 0 0 1px rgba(240,180,160,.35), 0 0 6px rgba(200,30,40,.45); }
@media (prefers-reduced-motion: reduce) { .mh-xmas-case-glow { animation: none !important; } }
`;
const useXmasEventCss = () => {
  useEffect(() => {
    if (typeof document === 'undefined' || document.getElementById('mh-xmas-event-css')) return;
    const tag = document.createElement('style'); tag.id = 'mh-xmas-event-css'; tag.textContent = XMAS_EVENT_CSS + (MH_LITE_FX ? `\n${mhLiteFxCss(XMAS_EVENT_CSS)}` : ''); document.head.appendChild(tag); mhLiteFxMark();
  }, []);
};
// 柊(葉2枚と実3つ)。飾りなので読み上げない
const XmasHolly = ({ size = 22, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className={className}>
    <path d="M15 17 C11 9 5 9 2 12 C5 13 5 16 3 18 C7 17 9 20 9 22 C11 19 14 19 15 17Z" fill="#15803d" stroke="#0b4d24" strokeWidth="1" />
    <path d="M17 17 C21 9 27 9 30 12 C27 13 27 16 29 18 C25 17 23 20 23 22 C21 19 18 19 17 17Z" fill="#16a34a" stroke="#0b4d24" strokeWidth="1" />
    <circle cx="13.5" cy="18.5" r="3" fill="#dc2626" stroke="#7f1d1d" strokeWidth=".8" />
    <circle cx="18.5" cy="18.5" r="3" fill="#ef4444" stroke="#7f1d1d" strokeWidth=".8" />
    <circle cx="16" cy="14.5" r="3" fill="#dc2626" stroke="#7f1d1d" strokeWidth=".8" />
    <circle cx="15" cy="13.6" r=".9" fill="#fff" opacity=".7" />
  </svg>
);
// 小見出し(柊+金の字)。物語・ボーナスの区切りに使う
//  見出しの頭の柊・金のぼかしの線は飾りなのでやめた(束8 r1206-011・ui-rules §0b-3・5)
const XmasSectionTitle = ({ children, right = null }) => (
  <div className="mb-1.5 flex items-center gap-1.5 px-0.5">
    <span className="mh-xmas-title min-w-0 flex-1 text-[13px] font-black">{children}</span>
    {right}
  </div>
);

// ---- 登場人物パネル(推理ドラマの登場人物パネル風・台帳 r1125-063) ----
//  no: 読み終えた話の番号。はじめてだれかがいなくなる話より前は何も出さない(社長 2026-11-26)
//  いなくなった人は白黒+「行方不明」のはんこ。帯に「のこった人 ◯人 / 空になった箱 ◯つ」(10人みんなを数える)
//  animate: その話でいなくなった人だけ、色が抜けてはんこが押される動き(お話の終わりで使う。一覧では動かさない)
const XmasCastPanel = ({ no, animate = false, compact = false }) => {
  useXmasEventCss();
  const at = xmasStoryCastAt(no);
  if (!at.shown) return null;
  return (
    <section data-xmas-cast-panel={no} aria-label="登場人物" className="mh-xmas-frame rounded-2xl bg-[#0a1430]/95 px-2 pb-2 pt-1.5">
      <XmasSectionTitle>登場人物</XmasSectionTitle>
      <div className="grid grid-cols-5 gap-x-1.5 gap-y-1">
        {XMAS_STORY_CAST.map((c) => {
          const away = at.missing.includes(c.id);
          const newly = animate && at.newly.includes(c.id);
          return (
            <div key={c.id} data-xmas-cast-face={c.id} data-away={away ? '' : undefined} data-newly={newly ? '' : undefined} className="min-w-0 text-center">
              <div className={`relative mx-auto aspect-square w-full overflow-hidden rounded-md border-2 ${away ? 'border-slate-600 bg-slate-800' : 'border-[#f3e3b3] bg-[#2a3a62]'} ${compact ? 'max-w-[48px]' : 'max-w-[66px]'}`}>
                <img src={xmasCastFaceOf(c)} alt="" className="h-full w-full object-cover object-top" />
                {away && (
                  <span data-xmas-cast-stamp aria-label="行方不明" className="absolute inset-0 m-auto flex h-max w-max flex-col items-center rounded border-2 border-rose-500 bg-white/85 px-0.5 text-[10px] font-black leading-none text-rose-600"><span className="py-px">行方</span><span className="py-px">不明</span></span>
                )}
              </div>
              <div className={`mt-0.5 truncate text-[10px] font-black ${away ? 'text-slate-500' : 'text-amber-50'}`}>{c.name}</div>
            </div>
          );
        })}
      </div>
      <div data-xmas-cast-band className="mh-xmas-ribbon mt-1.5 py-1 text-center text-[11px] font-black text-amber-50">
        のこった人 <b className="text-[13px] text-white">{at.left}</b>人 ／ 空になった箱 <b className="text-[13px] text-white">{at.emptyBoxes}</b>つ
      </div>
    </section>
  );
};

// ---- 物語タブ ----
const xmasStoryHasScript = (chapter) => typeof EVENT_REPLAYS !== 'undefined' && Array.isArray(EVENT_REPLAYS)
  && EVENT_REPLAYS.some((e) => e && e.id === chapter.scriptId);
const XMAS_STORY_WAY_LABELS = Object.freeze({ battle: 'モンヒロバトル', rhythm: 'モンヒロビート', card: 'MFバトルカード' });
const XmasTypeTag = ({ type, dim = false }) => (
  <span className={`inline-flex min-h-[22px] shrink-0 items-center gap-0.5 rounded-full px-2 text-[10px] font-black ${type === 'fight' ? 'bg-orange-700 text-orange-50' : 'bg-indigo-700 text-indigo-50'} ${dim ? 'opacity-40' : ''}`}>
    {type === 'fight' ? <Sword size={11} /> : <BookOpen size={11} />}{type === 'fight' ? '戦う' : '読む'}
  </span>
);

// ---- 物語タブの事件簿の入口・あらすじ・影・あなたの記録(台帳 r1126-115 追記17) ----
//  入口の絵は事件簿の背景(雪原の崖の上のペンション)を夜の色に沈め、窓に赤い光。表紙は起動画面と同じ「事件記録 No.13」の傷んだファイル
const XMAS_STORY_CASE_BG = 'images/story-bg/xmas_snowfield_cliff.jpg';
//  登場人物の影: 立ち絵から作った影だけの帯(だれが誰かは出さない)
const XMAS_STORY_SHADOWS_IMG = 'images/events/xmas-novel-cast-shadows.webp';
//  あらすじ(序章で分かることだけ・ネタバレなし。台帳 r1126-115 追記8)
const XMAS_STORY_SYNOPSIS = '差出人のない小包に入っていた、古いゲーム。セーブデータは1件だけ。画面の中の雪山のペンションで、聖夜の事件の幕が上がる。';
//  読んだ章の印: 序章〜終章の10個(後半の別の道 C10・C11 は第八章・終の印に数える)
const XMAS_STORY_PIPS = Object.freeze([
  { label: '序', ids: ['C0'] }, { label: '一', ids: ['C1'] }, { label: '二', ids: ['C2'] }, { label: '三', ids: ['C3'] }, { label: '四', ids: ['C4'] },
  { label: '五', ids: ['C5'] }, { label: '六', ids: ['C6'] }, { label: '七', ids: ['C7'] }, { label: '八', ids: ['C8', 'C10'] }, { label: '終', ids: ['C9', 'C11'] },
]);
//  事件簿の保存(mh_xmas_novel_v1)から読むだけ。書かない(⑦)。エンドの数は出さない(台帳 r1126-112 追記5)
const xmasStoryNovelRecord = (save) => {
  const S = typeof XMAS_NOVEL_SCRIPT !== 'undefined' ? XMAS_NOVEL_SCRIPT : null;
  const sv = save && typeof save === 'object' ? save : {};
  const read = Array.isArray(sv.read) ? sv.read : [];
  const scenes = S && Array.isArray(S.scenes) ? S.scenes : [];
  const chOfScene = {};
  scenes.forEach((sc) => { if (sc && sc.id) chOfScene[sc.id] = sc.chapter; });
  const chRead = new Set();
  read.forEach((k) => { const sid = String(k).split(':')[0]; if (chOfScene[sid]) chRead.add(chOfScene[sid]); });
  Object.keys(sv.snaps && typeof sv.snaps === 'object' ? sv.snaps : {}).forEach((k) => chRead.add(k));
  const pips = XMAS_STORY_PIPS.map((p) => ({ label: p.label, on: p.ids.some((id) => chRead.has(id)) }));
  let last = null;
  const cur = sv.cur && typeof sv.cur === 'object' ? sv.cur : null;
  const scene = cur && scenes.find((sc) => sc && sc.id === cur.scene);
  if (scene && S) {
    const ch = (S.chapters || []).find((c) => c && c.id === scene.chapter);
    const chLabel = ch && typeof xmasNovelChapterLabel === 'function' ? xmasNovelChapterLabel(ch) : '';
    const chTitle = ch && !ch.outside && typeof xmasNovelChapterTitle === 'function' ? xmasNovelChapterTitle(S, ch, read) : '';
    const place = typeof xmasNovelPlaceLabel === 'function' ? xmasNovelPlaceLabel(scene.bg) : '';
    last = { chapter: [chLabel, chTitle ? `「${chTitle}」` : ''].filter(Boolean).join(' '), place: place && place !== chTitle ? place : '' };
  }
  const ends = sv.endAt && typeof sv.endAt === 'object' ? Object.values(sv.endAt).filter((t) => typeof t === 'string' && Number.isFinite(Date.parse(t))) : [];
  const lastEndAt = ends.length ? ends.reduce((a, b) => (Date.parse(b) > Date.parse(a) ? b : a)) : '';
  const ribbons = typeof xmasNovelBookmarks === 'function' ? xmasNovelBookmarks(sv.endings).map((id) => (typeof xmasNovelBookmarkOf === 'function' ? xmasNovelBookmarkOf(id) : null)).filter(Boolean) : [];
  //  真グッド(END-G)を見たか。結末のあとの一言を分ける(バッドエンドのあとに「読み終えた」と出さない・台帳 r1126-115 追記35)
  const trueEnd = Array.isArray(sv.endings) && sv.endings.includes('END-G');
  return { started: read.length > 0 || !!cur || ends.length > 0, pips, last, lastEndAt, ribbons, trueEnd };
};
const XmasStoryRecord = ({ save }) => {
  const r = xmasStoryNovelRecord(save);
  return (
    <section data-xmas-story-record className="mh-xmas-paper rounded-xl px-3 pb-3 pt-2">
      <div className="mb-1.5 flex items-center gap-2">
        <span className="mh-xmas-mincho text-[13px] font-black tracking-[0.2em]">あなたの記録</span>
        <span className="h-px flex-1 bg-gradient-to-r from-[#a3161f] to-transparent" aria-hidden="true" />
      </div>
      {!r.started ? (
        <p data-xmas-story-record-empty className="mh-xmas-mincho py-2 text-[12px] leading-relaxed text-[#cfc5ae]" style={JA_LABEL_STYLE}>{jaWrap('まだ一頁も開かれていない。この記録の最初の読み手は、あなたです。')}</p>
      ) : (
        <div className="space-y-2">
          <div data-xmas-story-record-last>
            <div className="text-[11px] font-bold tracking-[0.15em] text-[#b9af9b]">最後に読んだ所</div>
            {r.last ? (
              <div className="mh-xmas-mincho mt-0.5 text-[13px] font-black leading-snug" style={JA_LABEL_STYLE}>{jaWrap(r.last.chapter || '事件簿の外側')}{r.last.place ? <span className="ml-1.5 text-[11px] font-bold text-[#a59c87]">{r.last.place}</span> : null}</div>
            ) : (
              <div data-xmas-story-record-ended className="mh-xmas-mincho mt-0.5 text-[12px] font-bold text-[#a59c87]" style={JA_LABEL_STYLE}>{jaWrap(r.trueEnd ? '続きの頁はありません(結末まで読みました)' : '結末の一つに辿り着きました。事件簿から、別の頁を開き直せます')}</div>
            )}
            {r.lastEndAt && typeof xmasNovelDateText === 'function' ? <div className="mt-0.5 text-[11px] font-bold text-[#b9af9b]">最後に結末を見た日 {xmasNovelDateText(r.lastEndAt)}</div> : null}
          </div>
          <div data-xmas-story-record-chapters>
            <div className="mb-1 text-[11px] font-bold tracking-[0.15em] text-[#b9af9b]">読んだ章</div>
            <div className="grid grid-cols-10 gap-1">
              {r.pips.map((p) => <span key={p.label} className="mh-xmas-pip mh-xmas-mincho" data-on={p.on ? '' : undefined}>{p.label}</span>)}
            </div>
          </div>
          {r.ribbons.length > 0 && (
            <div data-xmas-story-record-ribbons className="flex items-end gap-1.5">
              {r.ribbons.map((b) => <span key={b.id} title={b.name} style={{ display: 'block', width: 8, height: 28, background: b.tone, clipPath: 'polygon(0 0,100% 0,100% 100%,50% 82%,0 100%)', boxShadow: '0 2px 4px rgba(0,0,0,.6)' }} />)}
              <span className="mh-xmas-mincho ml-1 text-[10px] tracking-[0.1em] text-[#a59c87]">持っている栞(事件簿の「栞帳」で詳しく見られます)</span>
            </div>
          )}
        </div>
      )}
    </section>
  );
};


const XMAS_SPECIAL_ENTRY_ART = 'images/events/xmas-special-2026-notice-wide.jpg';
const XMAS_SPECIAL_ENTRY_TITLE = '光の輪に花が咲くまで';
const xmasSpecialPartName = n => n < 12 ? `第${n + 1}話` : n === 12 ? 'エピローグ' : 'エピソードゼロ';
// last は読了数ではなく「開いたいちばん先の話」。過去の読み返し、最終話読了と先頭ページを取り違えない。
function xmasSpecialEntryProgress(b) {
  if (!b) return 'しおりを確認中';
  if (b.last === 0) return b.line > 0 ? '第1話を読書中' : '第1話から';
  return b.last === 13 ? 'エピローグまで読了' : `第${b.last}話まで読了`;
}
function XmasSpecialEntryCard({ bookmark, newPart, onOpen }) {
  return <button type="button" data-xmas-special-entry onClick={onOpen} className="mh-fl-entry" aria-label={`特別編　${XMAS_SPECIAL_ENTRY_TITLE}　${xmasSpecialEntryProgress(bookmark)}　物語を進める`}>
    <span className="mh-fl-entry-art">
      <img src={XMAS_SPECIAL_ENTRY_ART} alt={XMAS_SPECIAL_ENTRY_TITLE} width="1000" height="500"/>
      {newPart != null && <b className="mh-fl-new" aria-label={`${xmasSpecialPartName(newPart)}が新しく開きました`}>NEW</b>}
    </span>
    <span className="mh-fl-entry-foot">
      <span className="mh-fl-entry-detail"><strong>{XMAS_SPECIAL_ENTRY_TITLE}</strong><small>{xmasSpecialEntryProgress(bookmark)}</small></span>
      <span className="mh-fl-entry-go">物語を進める<ChevronRight size={16}/></span>
    </span>
  </button>;
}

const XmasStoryTab = ({ onSpecialBgm, version = 0, allOpen = false, fightWays = [], onRead, onFight }) => {
  const [progress, setProgress] = useState(null);
  const [sel, setSel] = useState(null);
  const [special,setSpecial] = useState(false);
  const [specialBookmark, setSpecialBookmark] = useState(null);
  const [specialNew, setSpecialNew] = useState(null);
  const previousBookmark = useRef(null);
  useEffect(() => {
    if (special || !XMAS_SPECIAL_OPEN || (!allOpen && Date.now() < Date.parse(RAID_XMAS_EVENT.startAt))) return;
    let alive = true;
    xmasReadBookmark().then(b => {
      if (!alive) return;
      // 実際にこの画面から読んで last が進んだ時だけ。先頭のしおりだけでは、初読と読み返しは識別できない。
      if (previousBookmark.current && b.last > previousBookmark.current.last && b.chapter === b.last && b.line === 0) setSpecialNew(b.last);
      previousBookmark.current = b; setSpecialBookmark(b);
    }).catch(() => { if (alive) setSpecialBookmark(null); });
    return () => { alive = false; };
  }, [special, version, allOpen]);

  const [novelSave, setNovelSave] = useState(null);
  const nowMs = Date.now();
  useEffect(() => {
    let alive = true;
    xmasStoryLoad().then((p) => { if (alive) setProgress(p); });
    // 事件簿の記録は読むだけ(書かない)
    const loadNovel = () => { if (typeof xmasNovelLoad === 'function') xmasNovelLoad().then((sv) => { if (alive) setNovelSave(sv); }).catch(() => {}); };
    loadNovel();
    // 事件簿はこの画面の上に重ねて開くので、閉じてもこのタブは作り直されない。閉じたら読み直す(台帳 r1126-115 追記35・
    //   前は開いたときに一度だけ読み、エンドを見て戻っても「まだ一頁も」のままだった)。閉じる時の書き込みを待つため、少しあとにもう一度読む
    const timers = [];
    const onPresence = () => {
      if (typeof xmasNovelPresence !== 'undefined' && xmasNovelPresence.open) return;
      loadNovel(); timers.push(setTimeout(loadNovel, 600));
    };
    const evName = typeof XMAS_NOVEL_PRESENCE_EVENT !== 'undefined' ? XMAS_NOVEL_PRESENCE_EVENT : '';
    if (evName && typeof window !== 'undefined') window.addEventListener(evName, onPresence);
    return () => { alive = false; timers.forEach((t) => clearTimeout(t)); if (evName && typeof window !== 'undefined') window.removeEventListener(evName, onPresence); };
  }, [version]);
  if (!progress) return <div className="py-6 text-center text-[11px] text-slate-300">読み込み中…</div>;
  const reached = xmasStoryReachedNo(progress);
  const chapter = sel ? XMAS_STORY_CHAPTERS.find((c) => c.id === sel) : null;
  // 本編の開幕(11/28 10:00)より前は序章だけを見せる(台帳 r1126-022・本編はひとつのコンテンツで 11/28 に出る・r1126-063 で 11/30 から前倒し。毎日1話ずつ開く形はやめた)
  const preMain = !allOpen && !(nowMs >= Date.parse(RAID_XMAS_EVENT.startAt));
  // 本編はミステリーノベル『モンヒロ事件簿』(79-screen-xmas-novel.jsx の openXmasNovel)。ここに並べるのは序章だけ(台帳 r1126-022)
  const shownChapters = XMAS_STORY_CHAPTERS.filter((c) => c.prologue);
  const storyNote = preMain
    ? `${xmasEventDateLabel(XMAS_STORY_PROLOGUE_OPEN_AT)} から序章が読めます。本編は ${xmasEventDateLabel(RAID_XMAS_EVENT.startAt)} から始まります`
    : '序章は、期間中いつでも読み返せます';
  // 本編の入口: 開幕から期間の終わりまで(デバッグの強制表示では、期間の外でも開く)
  const novelOpen = typeof openXmasNovel === 'function' && (allOpen || (typeof xmasNovelPlayableAt === 'function' && xmasNovelPlayableAt(nowMs)));
  const novelEnded = !allOpen && typeof XMAS_NOVEL_CLOSE_AT !== 'undefined' && nowMs >= Date.parse(XMAS_NOVEL_CLOSE_AT);
  const select = (c) => {
    setSel(c.id);
    // 開いた印(NEW を消す)。押した話だけ
    void xmasStoryMarkSeen(c.id).then((p) => setProgress(p));
  };
  if (XMAS_SPECIAL_OPEN && !preMain && special) return <XmasSpecial onSpecialBgm={onSpecialBgm} onClose={()=>setSpecial(false)}/>;
  return (
    <div data-xmas-story className="space-y-3">
      {XMAS_SPECIAL_OPEN && !preMain && <XmasSpecialEntryCard bookmark={specialBookmark} newPart={specialNew} onOpen={()=>{ setSpecialNew(null); setSpecial(true); }}/>}
      {!preMain && (
        <section data-xmas-novel-entry>
          <button type="button" data-xmas-novel-open disabled={!novelOpen} onClick={() => { if (novelOpen) openXmasNovel({ force: allOpen }); }}
            aria-label="事件簿を開く" className="mh-xmas-case pb-3 pt-[84px] [@media(orientation:landscape)_and_(max-height:520px)]:pt-[20px] active:scale-[0.99] disabled:opacity-70 disabled:active:scale-100">
            <span className="mh-xmas-case-bg" style={{ backgroundImage: `url(${XMAS_STORY_CASE_BG})` }} aria-hidden="true" />
            <span className="mh-xmas-case-glow" aria-hidden="true" />
            <span className="mh-xmas-case-file block">
              {/* 判子の「記録」は押せるボタンに見えるので置かない(総点検 AT-2611E-419) */}
              <span className="mh-xmas-case-series mh-xmas-mincho block text-[22px] font-black leading-tight">{typeof XMAS_NOVEL_GAME !== 'undefined' ? XMAS_NOVEL_GAME.series : '事件簿'}</span>
              <span className="mh-xmas-mincho mt-0.5 block text-[13px] font-bold text-[#a59c87]">{typeof XMAS_NOVEL_GAME !== 'undefined' ? `―${XMAS_NOVEL_GAME.title}―` : ''}</span>
              <span className="mh-xmas-case-rule block" aria-hidden="true" />
              <span className="mh-xmas-mincho block text-[12px] tracking-[0.12em] text-[#e2d9c4]" style={JA_LABEL_STYLE}>{jaWrap(novelEnded ? '遊べる期間は終わりました(記録は残っています)' : '推理のノベルゲーム。選んだ道で結末が変わります')}</span>
              <span className="mt-2.5 flex justify-end">
                <span className="mh-xmas-case-go mh-xmas-mincho text-[14px]">事件簿を開く<ChevronRight size={18} /></span>
              </span>
            </span>
          </button>
          <p data-xmas-story-synopsis className="mh-xmas-mincho mt-2.5 px-1 text-[12px] font-bold leading-relaxed text-[#e2d9c4]" style={JA_LABEL_STYLE}>{jaWrap(XMAS_STORY_SYNOPSIS)}</p>
        </section>
      )}
      {!preMain && (
        <section data-xmas-story-shadows className="mh-xmas-paper relative overflow-hidden rounded-xl">
          {/* 見出しは影絵の上に重ねる(札の上の帯を1段減らす)。地のぼかしの飾りはやめた(束8 r1206-011・ui-rules §0b-3) */}
          <img src={XMAS_STORY_SHADOWS_IMG} alt="登場人物の影" loading="lazy" className="block h-auto w-full" style={{ filter: 'drop-shadow(0 0 1px rgba(226,217,196,.35))' }} />
          <span className="mh-xmas-mincho absolute left-3 top-2 text-[13px] font-black tracking-[0.12em]" style={{ textShadow: '0 1px 3px #000, 0 0 6px #000' }}>その夜、ペンションにいた人たち</span>
          <p className="truncate px-3 pb-2 pt-1 text-[11px] font-bold text-[#cfc5ae]">名前と顔は「人物調書」で明かされます</p>
        </section>
      )}
      {!preMain && novelSave && <XmasStoryRecord save={novelSave} />}
      <XmasCastPanel no={reached} compact />
      <section>
        <XmasSectionTitle>{preMain ? 'ミステリーノベル『モンヒロ事件簿』' : '序章を読み返す'}</XmasSectionTitle>
        <p className="mb-2 px-0.5 text-[10px] font-bold leading-relaxed text-slate-300" style={JA_LABEL_STYLE}>{jaWrap(storyNote)}</p>
        <ol data-xmas-story-list className="space-y-1.5">
          {shownChapters.map((c) => {
            const st = xmasStoryStatusOf(c, progress, nowMs, allOpen);
            const locked = st === 'locked';
            const can = !locked && st !== 'waiting';
            const prev = xmasStoryPrevOf(c);
            return (
              <li key={c.id}>
                <button type="button" data-xmas-story-chapter={c.id} data-status={st} disabled={!can} onClick={() => select(c)}
                  className={`mh-xmas-card relative flex w-full min-h-[56px] items-center gap-2.5 overflow-hidden rounded-xl px-2.5 py-2 text-left ${can ? 'shadow-[0_3px_0_#0c1020] active:translate-y-[2px] active:shadow-[0_1px_0_#0c1020]' : ''}`}>
                  {/* 押せる話は右下の角の印と下の影で分からせる(「›」の矢印はやめた・束8 r1206-011・ui-rules §3-4) */}
                  {can && <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 h-[18px] w-[18px]" style={{ background: 'linear-gradient(135deg, transparent 0 50%, #f3d494 50% 100%)' }} />}
                  <span className="mh-xmas-medal flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-full leading-none" data-dim={can ? undefined : ''}>
                    {c.prologue ? <b className="text-[12px] font-black">序章</b> : <><small className="text-[10px] font-black">第</small><b className="text-[14px] font-black">{c.no}</b></>}
                  </span>
                  <span className="min-w-0 flex-1">
                    {/* まだ開いていない話は、題も「読む/戦う」も出さない(ネタバレになるため・社長 2026-11-26) */}
                    <span className={`block truncate text-[14px] font-black ${can ? 'text-white' : 'text-slate-500'}`}>{locked ? `${c.prologue ? '序章' : `第${c.no}話`} 〜？？？〜` : c.title}</span>
                    {locked && <span className="mt-0.5 flex items-center gap-1 text-[10px] font-bold text-slate-400"><Lock size={11} />{xmasEventDateLabel(c.openAt)} に開きます</span>}
                    {st === 'waiting' && <span className="mt-0.5 flex items-center gap-1 text-[10px] font-bold text-slate-400"><Lock size={11} />前の話を{prev && prev.type === 'fight' ? '進める' : '読む'}と選べます</span>}
                    {can && <span className="mt-1 flex items-center gap-1.5"><XmasTypeTag type={c.type} /></span>}
                  </span>
                  {!locked && st === 'waiting' && <XmasTypeTag type={c.type} dim />}
                  <span className="flex w-12 shrink-0 justify-center text-[10px] font-black">
                    {st === 'cleared' ? <span data-xmas-story-done className="flex flex-col items-center text-emerald-300"><Check size={16} />{c.type === 'fight' ? 'クリア' : '読んだ'}</span>
                      : st === 'new' ? <span className="mh-xmas-new rounded px-1.5 py-0.5 text-white">NEW</span>
                      : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>
      {chapter && (
        <div data-xmas-story-sheet={chapter.id} className="fixed inset-0 z-[80] flex items-end justify-center bg-black/65 p-3 sm:items-center" onClick={() => setSel(null)}>
          <div role="dialog" aria-label={chapter.prologue ? chapter.title : `第${chapter.no}話 ${chapter.title}`} className="mh-xmas-frame w-full max-w-md rounded-2xl bg-gradient-to-b from-[#16264a] to-[#0b1530] p-4" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center gap-3">
              <span className="mh-xmas-medal flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-full leading-none">{chapter.prologue ? <b className="text-[13px] font-black">序章</b> : <><small className="text-[10px] font-black">第</small><b className="text-[17px] font-black">{chapter.no}</b></>}</span>
              <div className="min-w-0">
                <div className="mb-0.5"><XmasTypeTag type={chapter.type} /></div>
                <div className="mh-xmas-title text-[18px] font-black leading-tight" style={JA_LABEL_STYLE}>{jaWrap(chapter.title)}</div>
              </div>
              <XmasHolly size={28} className="ml-auto shrink-0" />
            </div>
            {xmasStoryHasScript(chapter) ? (
              <button type="button" data-xmas-story-read onClick={() => { setSel(null); onRead && onRead(chapter); }}
                className="mb-2 flex w-full min-h-[50px] items-center justify-center gap-1.5 rounded-xl border-2 border-indigo-200/70 bg-indigo-700 text-[14px] font-black text-white active:scale-95">
                <BookOpen size={18} />お話を読む
              </button>
            ) : (
              <div data-xmas-story-pending className="mb-2 rounded-xl border border-white/10 bg-black/30 p-3 text-center text-[11px] font-bold text-slate-300">この話のお話は準備中です</div>
            )}
            {chapter.type === 'fight' && (
              <div data-xmas-story-ways className="mb-2 space-y-1.5">
                <div className="text-[11px] font-bold text-amber-100" style={JA_LABEL_STYLE}>{jaWrap('好きな遊びを選んで、勝つと次の話へ進めます')}</div>
                {['battle', 'rhythm', 'card'].map((way) => {
                  const ready = fightWays.includes(way);
                  return (
                    <button type="button" key={way} data-xmas-story-way={way} disabled={!ready} onClick={() => { setSel(null); onFight && onFight(chapter, way); }}
                      className="flex w-full min-h-[46px] items-center justify-center gap-1.5 rounded-xl border-2 border-orange-200/70 bg-orange-700 text-[13px] font-black text-white active:scale-95 disabled:border-white/10 disabled:bg-slate-800 disabled:text-slate-400">
                      <Sword size={15} />{XMAS_STORY_WAY_LABELS[way]}で戦う{ready ? '' : '(準備中)'}
                    </button>
                  );
                })}
              </div>
            )}
            <button type="button" data-xmas-story-sheet-close onClick={() => setSel(null)}
              className="w-full min-h-[44px] rounded-xl border border-white/15 bg-slate-800 text-[12px] font-black text-slate-200 active:scale-95">閉じる</button>
          </div>
        </div>
      )}
    </div>
  );
};

// ---- ボーナスタブ ----
// 札を押すと、その遊び・画面へ行ける(総点検 AT-2611E-313・393)。行き先の無い札は今までどおりの説明だけ
const XMAS_BONUS_GO = Object.freeze({ rhythm: 'モンヒロビートへ', card: 'MFバトルカードへ', battle: 'モンヒロバトルへ', costume: 'ビートP交換所へ', art: '設定を開く' });
const XmasBonusTab = ({ onGo = null, goable = [] }) => (
  <div data-xmas-bonus className="space-y-2">
    <XmasSectionTitle>期間中のボーナス</XmasSectionTitle>
    <p className="px-0.5 text-[12px] font-bold leading-relaxed text-slate-200" style={JA_LABEL_STYLE}>{jaWrap('イベントの期間中は、どれも自動でかかります。モンヒロビートの5倍だけは 11/30(月) 0:00 からです')}</p>
    {XMAS_EVENT_BONUSES.map((b) => {
      const can = typeof onGo === 'function' && goable.includes(b.id) && !!XMAS_BONUS_GO[b.id];
      const Tag = can ? 'button' : 'div';
      return (
      <Tag key={b.id} {...(can ? { type: 'button', onClick: () => onGo(b.id), 'data-xmas-bonus-go': b.id } : {})} data-xmas-bonus-item={b.id} className={`flex w-full items-center gap-3 rounded-2xl border-2 p-3 text-left shadow-lg shadow-black/30 ${can ? 'active:scale-[0.99]' : ''} ${b.tone}`}>
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-amber-200/40 bg-black/35">{b.icon()}</span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[13px] font-black text-white" style={JA_LABEL_STYLE}>{jaWrap(b.title)}</span>
            {b.big && <b className="mh-xmas-title shrink-0 text-[20px] font-black">{b.big}</b>}
          </div>
          <p className="mt-0.5 text-[12px] font-bold leading-snug" style={JA_LABEL_STYLE}>{jaWrap(b.body)}</p>
          {can && <span className="mt-1.5 flex items-center justify-end gap-0.5 text-[12px] font-black text-amber-100">{XMAS_BONUS_GO[b.id]}<ChevronRight size={16} /></span>}
        </div>
      </Tag>
      );
    })}
  </div>
);

// ---- ページ ----
//  tab / onTab … いまのタブ(App が持つ。バトルなどから戻ったときも同じタブに帰る)
//  raid        … RaidJackScreen へそのまま渡す物(ev・ways・onChallenge など)
//  storyVersion… 読んだ印が変わったら App が増やす(物語タブが読み直す)
//  preOpen     … 開幕(11/28 10:00)より前。序章だけ読める。レイド・ボーナスのタブは「11/28 10:00 から」と出す(台帳 r1126-014)
// バトルカードで挑めるか(スターターを受け取ったか)。カードの保存を読むだけ(書かない)。読めないときは挑ませる(カードの画面が確かめ直す)
const xmasCardStarterReady = async () => {
  if (typeof CARD_SAVE_KEYS === 'undefined' || typeof cardNormalizeStarter !== 'function') return true;
  try { return !!cardNormalizeStarter(await storeGet(CARD_SAVE_KEYS.starter, null)); } catch (e) { return true; }
};
const XmasEventScreen = ({ onSpecialBgm, tab = 'story', onTab, onBack, forced = false, preOpen = false, raid = null, storyVersion = 0, fightWays = [], onReadChapter, onFightChapter, onGoBonus = null, bonusGoable = [] }) => {
  useXmasEventCss();
  // レイドの中身を出しているか(開幕の前は「11/28 10:00 から」の札だけ)
  const raidShown = tab === 'raid' && !!raid && !preOpen;
  // 開催中(またはデバッグの強制表示)は、予告の絵の代わりに題字の帯を出す
  const posterOpen = !preOpen;
  // バトルカードで挑む前に、スターターを受け取ったかを確かめる。無い人はカードの画面が開いてすぐ閉じ、押しても何も起きないように見えていた(2026-11-26 動線の点検)
  const [notice, setNotice] = useState('');
  const cardCheckingRef = useRef(false);
  const onChallenge = (kind, tierIndex, way) => {
    if (!raid || typeof raid.onChallenge !== 'function') return;
    if (way !== 'card') { raid.onChallenge(kind, tierIndex, way); return; }
    if (cardCheckingRef.current) return;
    cardCheckingRef.current = true;
    void xmasCardStarterReady().then((ok) => {
      cardCheckingRef.current = false;
      if (ok) raid.onChallenge(kind, tierIndex, way);
      // スターターが無い人: 案内から MFバトルカードのスターター選びへ行ける(受け取ったらそのままボスに挑み、終わるとレイドへ戻る。2026-11-27 開幕前の点検 r1126-061)
      else setNotice({ text: 'バトルカードで挑むには、MFバトルカードのスターターが要ります。「MFバトルカードへ」からスターターを受け取ると、そのままボスに挑めます', go: () => raid.onChallenge(kind, tierIndex, way) });
    });
  };
  const noticeSheet = notice ? (
    <div data-xmas-event-notice className="fixed inset-0 z-[80] flex items-center justify-center bg-black/65 p-4" onClick={() => setNotice('')}>
      <div role="dialog" aria-label="お知らせ" className="mh-xmas-frame w-full max-w-sm rounded-2xl bg-gradient-to-b from-[#16264a] to-[#0b1530] p-4 text-center" onClick={(e) => e.stopPropagation()}>
        <XmasHolly size={32} className="mx-auto mb-1" />
        <p className="mb-3 text-left text-[13px] font-bold leading-relaxed text-amber-50" style={JA_LABEL_STYLE}>{jaWrap(typeof notice === 'string' ? notice : notice.text)}</p>
        {typeof notice === 'object' && typeof notice.go === 'function' && <button type="button" data-xmas-event-notice-go onClick={() => { const go = notice.go; setNotice(''); go(); }}
          className="mb-2 w-full min-h-[44px] rounded-xl border border-sky-300/70 bg-sky-800 text-[13px] font-black text-white active:scale-95">MFバトルカードへ</button>}
        <button type="button" data-xmas-event-notice-close onClick={() => setNotice('')}
          className="w-full min-h-[44px] rounded-xl border border-white/15 bg-slate-800 text-[13px] font-black text-slate-100 active:scale-95">閉じる</button>
      </div>
    </div>
  ) : null;
  const head = (
    // 看板・期間の帯・タブの段は、どのタブでも同じ大きさ・同じ位置(台帳 r1126-097 追記1・社長「タブごとに位置が変わるのやだ」)。
    //  高さは前のレイドのタブくらいにそろえ、ボスの一覧を広く見せる(r1126-097)。背の低い横画面では、どのタブでも看板を出さない
    <div data-xmas-event-head className="mx-auto w-full shrink-0">
      <ScreenHead title={<span className="mh-xmas-title whitespace-nowrap">聖夜の名探偵</span>}
        onBack={onBack} compact note={forced ? '(デバッグ表示・開始前でも見えます)' : ''} />
      <div data-xmas-event-poster className="mh-xmas-frame mx-auto mb-1.5 w-fit max-w-full overflow-hidden rounded-xl bg-slate-950 [@media(orientation:landscape)_and_(max-height:520px)]:hidden">
        {posterOpen ? (
          // 開催中: 「開催予告」の文字とボスの影が入った予告の絵は出さず、ペンションの雪景色に題字を重ねた帯にする(本番用の絵が届いたら XMAS_EVENT_POSTER_OPEN_IMG に差し替える)
          <div data-xmas-event-title-band className="relative overflow-hidden" style={{ width: 'min(100vw - 32px, 26vh)', aspectRatio: '2 / 1' }}>
            <img src={XMAS_EVENT_POSTER_OPEN_IMG || XMAS_EVENT_TITLE_BAND_BG} alt="" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: '50% 40%' }} />
            {!XMAS_EVENT_POSTER_OPEN_IMG && (
              <span className="absolute inset-0 flex flex-col items-center justify-center text-center" style={{ background: 'radial-gradient(80% 70% at 50% 55%, #0b1733cc 0%, #0b173388 55%, transparent 100%)' }}>
                <span className="text-[10px] font-black text-amber-100" style={{ letterSpacing: '.12em', textShadow: '0 1px 3px #000' }}>クリスマスイベント</span>
                <b className="mh-xmas-title whitespace-nowrap text-[20px] leading-tight" style={{ fontFamily: "'Hiragino Mincho ProN', 'Yu Mincho', serif", filter: 'drop-shadow(0 2px 2px #000) drop-shadow(0 0 6px #000a)' }}>聖夜の名探偵</b>
                <span className="whitespace-nowrap text-[10px] font-bold text-amber-50" style={{ textShadow: '0 1px 3px #000' }}>～十三番目の鐘が鳴る夜～</span>
              </span>
            )}
          </div>
        ) : <img src={XMAS_EVENT_POSTER_IMG} alt="クリスマスイベント 聖夜の名探偵" className="block h-auto w-auto max-w-full max-h-[13vh]" />}
      </div>
      <div data-xmas-event-period className="mh-xmas-ribbon mx-auto mb-1.5 max-w-md whitespace-nowrap px-5 py-0.5 text-center text-[11px] font-black text-amber-50">
        <span className="max-[359px]:hidden">開催期間 {xmasEventPeriodText()}</span>
        <span className="hidden max-[359px]:inline">{xmasEventPeriodText(false)}</span>
      </div>
      <ScreenTabs items={XMAS_EVENT_TABS} value={tab} onChange={(id) => onTab && onTab(id)} />
    </div>
  );
  if (raidShown) return <><RaidJackScreen key="raid-xmas" {...raid} onChallenge={onChallenge} head={head} shellClass="mh-xmas-shell" />{noticeSheet}</>;
  return (
    <div className={`${SCREEN_SHELL_CLASS} mh-xmas-shell overflow-hidden [@media(orientation:landscape)_and_(max-height:520px)]:overflow-y-auto mh-scroll`} data-xmas-event={tab}>
      {head}
      <div className={`${SCREEN_LIST_CLASS} [@media(orientation:landscape)_and_(max-height:520px)]:flex-none [@media(orientation:landscape)_and_(max-height:520px)]:overflow-visible`}>
        <div className="mx-auto w-full max-w-2xl pb-2">
          {preOpen && tab !== 'story' ? (
            <div data-xmas-event-preopen={tab} className="mh-xmas-frame mt-2 rounded-2xl bg-[#0a1430]/95 px-4 py-6 text-center">
              <XmasHolly size={40} className="mx-auto mb-2" />
              <div className="mh-xmas-title text-[18px] font-black">{xmasEventDateLabel(RAID_XMAS_EVENT.startAt)} から</div>
              <p className="mt-2 text-[12px] font-bold leading-relaxed text-slate-200" style={JA_LABEL_STYLE}>{jaWrap(tab === 'raid' ? 'レイドはイベントの開幕と同時に始まります。いまは「物語」の序章が読めます' : '期間中のボーナスは、イベントの開幕と同時にかかります(モンヒロビートの5倍は 11/30(月) 0:00 から)')}</p>
            </div>
          ) : tab === 'bonus' ? <XmasBonusTab onGo={onGoBonus} goable={bonusGoable} />
            : <XmasStoryTab onSpecialBgm={onSpecialBgm} version={storyVersion} allOpen={forced} fightWays={fightWays} onRead={onReadChapter} onFight={onFightChapter} />}
        </div>
      </div>
    </div>
  );
};

// ---- HOME の入口(台帳 r1126-014・社長「目立つように作ったほうがいい」) ----
//  ひと目でクリスマスのイベントと分かる札。ポスターの絵を切り抜き、金の縁・柊・ゆっくり光るきらめきを付ける。
//  形は「上の大きな帯」(社長の選択 2026-11-26・案A)。細バナーの場所に置き、右の丸ボタンの列にはかからない幅にする。
//  背の低い横画面では、ボスの頭にかからないよう、右の丸ボタンの列の左の空きへ小さく置く
//  出すのは 11/28 10:00(序章が開く)から 12/31 4:00 まで。11/28 10:00 までは「序章公開中」と出す
// イベントページを開けるか: 序章が開く時刻から、イベントの終わりまで
const xmasEventPageOpenAt = (nowMs) => {
  const at = Date.parse(XMAS_STORY_PROLOGUE_OPEN_AT);
  return Number.isFinite(nowMs) && nowMs >= at && raidXmasWindowAt(nowMs) !== 'after';
};
const XMAS_HOME_ENTRY_CSS = `
.mh-xmas-entry { position: relative; display: block; overflow: hidden; padding: 0; border: 2px solid #f0c96c; border-radius: 12px; background: #0b1733;
  box-shadow: 0 0 0 2px #6b1218, 0 0 14px #f0c96c66, 0 4px 10px #000a; color: #fff; text-align: left; touch-action: manipulation; transition: transform .1s, filter .1s; }
.mh-xmas-entry:active { transform: scale(.96); filter: brightness(1.2); }
.mh-xmas-entry img.mh-xmas-entry-art { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; pointer-events: none; }
.mh-xmas-entry::after { content: ''; position: absolute; inset: 0; pointer-events: none; background: linear-gradient(105deg, transparent 35%, #fff6 48%, transparent 60%);
  transform: translateX(-120%); animation: mh-xmas-entry-shine 4.5s ease-in-out 1s infinite; }
@keyframes mh-xmas-entry-shine { 0%, 70% { transform: translateX(-120%); } 100% { transform: translateX(120%); } }
.mh-xmas-entry-spark { position: absolute; width: 8px; height: 8px; pointer-events: none; background: radial-gradient(circle, #fff 0 18%, #fde68a 30%, transparent 62%);
  clip-path: polygon(50% 0, 61% 39%, 100% 50%, 61% 61%, 50% 100%, 39% 61%, 0 50%, 39% 39%); animation: mh-xmas-entry-twinkle 2.4s ease-in-out infinite; }
@keyframes mh-xmas-entry-twinkle { 0%, 100% { opacity: .15; transform: scale(.6); } 50% { opacity: 1; transform: scale(1.15); } }
.mh-xmas-entry-title { font-weight: 900; letter-spacing: .04em; background: linear-gradient(180deg, #fff8dc 0%, #f6d37a 55%, #d39a3e 100%);
  -webkit-background-clip: text; background-clip: text; color: transparent; filter: drop-shadow(0 1px 0 #5c1414) drop-shadow(0 0 4px #000c); }
.mh-xmas-entry-sub { display: inline-block; border-radius: 999px; background: #a51c24; border: 1px solid #f0c96c; color: #fff7d6; font-weight: 900; white-space: nowrap; }
@media (prefers-reduced-motion: reduce) { .mh-xmas-entry::after, .mh-xmas-entry-spark { animation: none; } }
/* 背の低い横画面: 帯は右の丸ボタンの列の左の空きへ小さく置く(ボスの頭・みゅあの吹き出し・施設の札にかけない) */
@media (orientation: landscape) and (max-height: 520px) {
  [data-home-xmas-entry-strip] { position: absolute !important; left: auto !important; right: 112px; top: calc(62px + env(safe-area-inset-top)); width: 176px !important; margin: 0 !important; }
  .mh-xmas-entry[data-home-xmas-entry="banner"] { height: 54px !important; }
  .mh-xmas-entry[data-home-xmas-entry="banner"] [data-xmas-entry-kicker] { display: none; }
  .mh-xmas-entry[data-home-xmas-entry="banner"] .mh-xmas-entry-title { font-size: 16px; }
  .mh-xmas-entry[data-home-xmas-entry="banner"] .mh-xmas-entry-sub { font-size: 9px; padding: 0 6px; }
  /* ほかのイベントの細い帯(11/29 までのハナウタ・ノートなど)が上に並ぶときは、その帯の下へずらす(題が帯に隠れて切れていた・2026-11-26 動線の点検) */
  [data-home-xmas-entry-strip]:has(~ [data-home-event-strip]) { top: calc(102px + env(safe-area-inset-top)); }
}
`;

const XMAS_SPECIAL_HOME_NOTICE = 'xmas_special_2026_home_v1';
// 既存の更新案内の既読配列に、この案内そのものの既読だけを足す。登録型の起動通知は
// 初心者・あふれた通知を表示しなくても既読にするため使用しない。しおりを見て既読にもしない。
let xmasSpecialGuideWriting = Promise.resolve();
function XmasSpecialHomeGuide({ onOpen }) {
  const [phase, setPhase] = useState('checking');
  const [routeError, setRouteError] = useState(false);
  const done = useRef(false);
  useEffect(() => {
    let alive = true, timer;
    (async () => {
      await xmasSpecialGuideWriting;
      const ids = normalizeSeenUpdateNoticeIds(await storeGet(UPDATE_NOTICE_SEEN_KEY, [], false));
      if (!alive || ids.includes(XMAS_SPECIAL_HOME_NOTICE)) return;
      // ホームの他の窓は先。まだ閉じられていない時だけ、閉じるのを待つ。
      const reveal = () => {
        if (!alive) return;
        if (document.querySelector('.mh-msheet,[role="dialog"][aria-modal="true"],dialog[open]')) { timer = setTimeout(reveal, 450); return; }
        setPhase('open');
      };
      timer = setTimeout(reveal, 250);
    })().catch(() => {});
    return () => { alive = false; clearTimeout(timer); };
  }, []);
  const finish = async go => {
    if (done.current) return;
    done.current = true;
    if (go) {
      let opened = false;
      try { opened = await onOpen(); } catch (_) {}
      if (!opened) { done.current = false; setRouteError(true); return; }
    }
    setPhase('done');
    xmasSpecialGuideWriting = xmasSpecialGuideWriting.then(async () => {
      const ids = normalizeSeenUpdateNoticeIds(await storeGet(UPDATE_NOTICE_SEEN_KEY, [], false));
      if (!ids.includes(XMAS_SPECIAL_HOME_NOTICE)) await storeSet(UPDATE_NOTICE_SEEN_KEY, [...ids, XMAS_SPECIAL_HOME_NOTICE], false);
    }).catch(() => {});
  };
  if (phase !== 'open') return null;
  return <ModalSheet title="クリスマス特別編" label={XMAS_SPECIAL_ENTRY_TITLE} onClose={() => finish(false)}
    dataProps={{'data-xmas-special-home-guide':'1'}}
    footer={<div className="flex w-full gap-2"><PlateButton thin className="flex-1" onClick={() => finish(false)}>閉じる</PlateButton><PlateButton className="flex-1" onClick={() => finish(true)}>物語へ</PlateButton></div>}>
    <img src={XMAS_SPECIAL_ENTRY_ART} width="1000" height="500" alt={XMAS_SPECIAL_ENTRY_TITLE}
      style={{display:'block', width:'100%', height:'auto', maxHeight:'32dvh', objectFit:'contain', borderRadius:8}}/>
    <p className="mt-2 text-[14px] font-black" style={JA_LABEL_STYLE}>{XMAS_SPECIAL_ENTRY_TITLE}</p>
    <p className="text-[13px] font-bold leading-relaxed" style={JA_LABEL_STYLE}>イベントの「物語」から、しおりの続きも読めます。</p>
    {routeError && <p role="alert" className="text-[12px]">開けませんでした。もう一度お試しください。</p>}
  </ModalSheet>;
}

const HomeXmasEventEntry = ({ onOpen, preOpen = false }) => {
  useEffect(() => {
    if (typeof document === 'undefined' || document.getElementById('mh-xmas-home-entry-css')) return;
    const tag = document.createElement('style'); tag.id = 'mh-xmas-home-entry-css'; tag.textContent = XMAS_HOME_ENTRY_CSS; document.head.appendChild(tag);
  }, []);
  const sub = preOpen ? `序章公開中・${xmasEventDateLabel(RAID_XMAS_EVENT.startAt).replace(/\(.\)/, '')} 開幕` : '開催中 〜12/31 3:59';
  const sparks = [[8, 18, 0], [62, 12, .8], [88, 64, 1.6], [30, 78, 1.2]];
  const label = `クリスマスイベント 聖夜の名探偵 ${sub}`;
  return (
    <button type="button" data-home-xmas-entry="banner" className="mh-xmas-entry w-full" onClick={onOpen} aria-label={label} style={{ height: 80 }}>
      {/* 告知用ポスター(台帳 r1126-057)の題字は上にあるので、題字の下(時計・人物・黒いサンタの影)を切り抜く。入口の文字と題字が重ならないように */}
      <img className="mh-xmas-entry-art" src={XMAS_EVENT_POSTER_IMG} alt="" style={{ objectPosition: '70% 50%' }} />
      <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, #0b1733f2 0%, #0b1733cc 42%, transparent 72%)' }} />
      <XmasHolly size={24} className="absolute -left-1 -top-1" />
      {sparks.map(([x, y, d], i) => <span key={i} aria-hidden="true" className="mh-xmas-entry-spark" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }} />)}
      <span style={{ position: 'absolute', left: 14, top: 6, right: 8, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
        <span data-xmas-entry-kicker className="block text-[10px] font-black text-amber-100" style={{ textShadow: '0 1px 2px #000' }}>クリスマスイベント</span>
        <b className="mh-xmas-entry-title block whitespace-nowrap text-[22px] leading-none">聖夜の名探偵</b>
        {/* 日付と時刻のあいだの空白は小さい字だと潰れて「12/313:59」と読めた(#7857 点検の3)。改行されない空白に字の幅の間を足す */}
        <span className="mh-xmas-entry-sub px-2 py-px text-[10px]">{preOpen ? sub : <>開催中 〜12/31<span style={{ marginLeft: '.3em' }}>{'\u00a0'}</span>3:59</>}</span>
      </span>
    </button>
  );
};

// 広場からの事件資料室。現在の一作品を並べ、読書処理・開催期間・セーブは本編に任せる。
// イベントの「特別編」「レイド」「序章」には手を加えない。
const HOME_REFRESH_CASE_CSS = `
.mh-case-landing{background:#1c2925;color:#f3e9ca;min-height:0;overflow:hidden}
.mh-case-landing .mh-case-scroll{min-height:0;flex:1;overflow:auto;padding:0 0 12px}
.mh-case-landing .mh-case-view{width:100%;max-width:580px;margin:0 auto;display:grid;gap:12px}
.mh-case-landing .mh-case-banner{position:relative;isolation:isolate;display:flex;align-items:flex-end;margin:0;height:clamp(130px,29dvh,260px);border:1px solid #aa9660;border-radius:16px;overflow:hidden;background:#292c21 url('images/home-refresh/scenes/case.webp') center 51%/cover no-repeat}
.mh-case-landing .mh-case-banner img{position:absolute;right:8%;bottom:3%;width:40%;height:90%;object-fit:contain;object-position:bottom right}
.mh-case-landing .mh-case-banner figcaption{z-index:1;position:relative;max-width:60%;margin:8px;padding:8px 12px;border-radius:8px;background:#1f3028ed;font-family:serif}
.mh-case-landing .mh-case-banner strong{font-size:20px;font-weight:900}.mh-case-landing .mh-case-banner span{display:block;font:700 11px/1.5 sans-serif}
.mh-case-landing .mh-case-row{display:grid;grid-template-columns:44px minmax(0,1fr) 16px;align-items:center;gap:8px;min-height:64px;width:100%;padding:8px 12px;border:1px solid #a08b56;border-radius:12px;background:#3a3e2e;color:#f3e9ca;text-align:left;box-shadow:0 2px #101b18}
.mh-case-landing .mh-case-row>img{width:44px;height:44px;object-fit:cover;border-radius:8px}
.mh-case-landing .mh-case-row:active{transform:translateY(1px);box-shadow:none}
.mh-case-landing .mh-case-row b{display:block;font-size:16px}.mh-case-landing .mh-case-row small{display:block;font-size:11px}
.mh-case-landing .mh-case-detail{border:1px solid #a08b56;border-radius:12px;background:#343a2e;padding:12px}
.mh-case-landing .mh-case-detail h2{font-size:16px;font-weight:900}.mh-case-landing .mh-case-detail p{font-size:13px;line-height:1.5}
.mh-case-landing .mh-case-read-btn{display:block;min-height:44px;width:100%;border:1px solid #a08b56;border-radius:12px;background:#d1b675;color:#241f15;font-size:16px;font-weight:900}
.mh-case-landing .mh-case-read-btn:disabled{opacity:.6}
`;
function HomeRefreshCaseScreen({ onClose, onHomeRefreshNavigate = null }) {
  const [selected, setSelected] = React.useState(false);
  const [save, setSave] = React.useState(null);
  const [reading, setReading] = React.useState(false);
  const [again, reload] = React.useReducer((n) => n + 1, 0);
  React.useEffect(() => {
    let alive = true;
    if (typeof xmasNovelLoad === 'function') xmasNovelLoad().then((v) => { if (alive) setSave(v); }).catch(() => {});
    return () => { alive = false; };
  }, [again]);
  const game = typeof XMAS_NOVEL_GAME !== 'undefined' ? XMAS_NOVEL_GAME : null;
  const playNow = typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.raidXmas === true && typeof openXmasNovel === 'function' && typeof xmasNovelPlayableAt === 'function' && xmasNovelPlayableAt(Date.now());
  const record = xmasStoryNovelRecord(save);
  const title = game?.series || 'モンヒロ事件簿';
  const goRead = () => {
    if (!playNow || reading) return;
    // 日付が変わった瞬間の可否も openXmasNovel 内部が守る。force は渡さない。
    const opened = openXmasNovel({ onClose: () => { setReading(false); reload(); } });
    if (opened) setReading(true);
    else reload();
  };
  return <><div data-mh-screen data-home-refresh-case={selected ? 'file' : 'shelf'} className="mh-case-landing flex h-full min-h-0 flex-1 flex-col p-4 pb-0">
    <style>{HOME_REFRESH_CASE_CSS}</style>
    <ScreenHead title={title} onBack={selected ? () => { setSelected(false); } : onClose}
      backLabel={selected ? '事件資料室へ戻る' : 'ホームへ戻る'}/>
    <div className="mh-case-scroll mh-scroll">
      <div className="mh-case-view">
        {!selected && <figure className="mh-case-banner">
          <img src="images/home-refresh/characters/sorashido-case.webp" alt="" draggable={false}/>
          <figcaption><strong>事件資料室</strong><span>収録シナリオを選ぶ</span></figcaption>
        </figure>}
        {!selected && game && <button type="button" data-home-case-file onClick={() => setSelected(true)} className="mh-case-row">
          <img src="images/home-refresh/cards/case.webp" alt="" width="20" height="20" draggable={false}/><span><b>{game.sub}</b><small>{game.title}</small></span><ChevronRight size={16} aria-hidden="true"/>
        </button>}
        {selected && game && <>
          <section className="mh-case-detail"><h2>{game.sub}</h2><p style={JA_LABEL_STYLE}>{jaWrap(XMAS_STORY_SYNOPSIS)}</p></section>
          {!playNow && <p className="text-[13px] font-bold">公開期間外です。読んだ記録は残ります。</p>}
          <button type="button" className="mh-case-read-btn" data-home-case-open disabled={!playNow || reading} onClick={goRead}>
            {record.started ? '記録を開く' : '物語を開く'}
          </button>
          <XmasStoryRecord save={save}/>
        </>}
      </div>
    </div>
  </div>
    {/* 骨組みの外に置く(中だと横画面で左の列に割り込む) */}
    {!reading && <HomeRefreshNav onNavigate={onHomeRefreshNavigate}/>}
  </>;
}
