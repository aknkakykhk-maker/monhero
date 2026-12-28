// ===== クリスマスのミステリーノベル「聖夜の名探偵」の再生画面(台帳 r1126-022) =====
// 進め方の計算は 79-xmas-novel-engine.jsx、台本のデータは 79-xmas-novel-script.jsx(tools/novel/xmas-novel-build.js が SCRIPT.md から作る)。
// 入口は openXmasNovel(opts) の関数1つ(イベントページの物語タブなどから呼ぶ)。App の状態は使わず、自分で body に重ねて開き、閉じたら片づける。
//   opts.playerName … 台詞の {name} に入れる名前 / opts.onClose() … 閉じたあと / opts.force … 期間の外でも開く(デバッグ・検査だけ)
//   開幕(11/28 10:00)からずっと読める(xmasNovelReadableAt・2026-12-22 から常設)。開幕の前は開かずに false を返す
// 保存は新しいキー mh_xmas_novel_v1 と、分岐の地図の読み直しの mh_xmas_novel_route_v1(r1126-102)と、事件簿の中だけの音量の mh_xmas_novel_volume_v1(r1126-116)だけ(⑦)。ほかに読むのは、台詞の {name} に入れるブリーダー名(mh_breeder_name)だけ。形は xmasNovelNormalize。
// 見た目: 暗めの紺と雪・金の細い縁・明朝寄りの見出し。縦・横・タブレットで、立ち絵と文の箱の置き方を変える。動きは prefers-reduced-motion で止める

// 紙の字体(手書き風・丸い字)の版。tools/novel/xmas-novel-paper-fonts.js が書き換える(台帳 r1126-115 追記10③)
const XMAS_NOVEL_PAPER_FONT_V = '5ae2820a27';
const XMAS_NOVEL_CSS = `
/* 事件簿を開いているあいだ、下に隠れた画面(HOME・イベントページ)のアニメを止める(台帳 r1126-115 追記11③)。
   見えないのに毎コマ動いて、送りのたびのスタイルの計算を重くしていた。閉じれば続きから動く */
/* 全面を覆った後だけ、背後のイベントを描画対象から外す。DOM・スクロール位置・アニメの停止位置はそのまま。 */
html.mh-nv-open body:has(> [data-xmas-novel-host] > .mh-nv) .mh-xmas-shell { visibility: hidden; }
html.mh-nv-open body > :not([data-xmas-novel-host]), html.mh-nv-open body > :not([data-xmas-novel-host]) *,
html.mh-nv-open body > :not([data-xmas-novel-host]) *::before, html.mh-nv-open body > :not([data-xmas-novel-host]) *::after { animation-play-state: paused !important; }
.mh-nv { --nv-sat: env(safe-area-inset-top, 0px); --nv-top: max(16px, calc(var(--nv-sat) + 4px)); /* 上の帯の上端。ノッチ・ステータスバーの下に4px、安全域が0の端末でも16px(手がかりの数の印が上にはみ出す分も欠けない) */ position: fixed; inset: 0; z-index: 140; background: #02050d; color: #eef2ff; overflow: hidden; user-select: none; -webkit-user-select: none;
  font-family: 'Hiragino Kaku Gothic ProN', 'Noto Sans JP', sans-serif; -webkit-tap-highlight-color: transparent; }
.mh-nv-serif { font-family: 'Hiragino Mincho ProN', 'Yu Mincho', 'YuMincho', 'Noto Serif JP', 'Shippori Mincho', serif; }
.mh-nv-stage { position: absolute; inset: 0; }
.mh-nv-bg { position: absolute; inset: 0; background-size: cover; background-position: center; transition: opacity .6s ease; }
.mh-nv-bg[data-xmas-novel-bg="past"] { filter: sepia(.75) saturate(.7) contrast(.92) brightness(.92); }
/* 影だけの夜(ピンクの栞): 部屋の絵を1色に沈め、四隅を暗く落とす(2026-12-01 社長が見せた参考の雰囲気)。色の組は XMAS_NOVEL_PINK_LOOK(79-xmas-novel-sil-art.jsx) */
.mh-nv-bg[data-xmas-novel-pink] { filter: brightness(.92) contrast(1.08); }
.mh-nv-bg[data-xmas-novel-pink]::before { content: ''; position: absolute; inset: 0; background: var(--pk-bg, rgb(214,38,152)); mix-blend-mode: color; }
.mh-nv-bg[data-xmas-novel-pink]::after { background: radial-gradient(115% 80% at 50% 44%, var(--pk-v1, rgb(255,205,232)) 26%, var(--pk-v2, rgb(190,70,150)) 62%, var(--pk-v3, rgb(40,2,32)) 100%); mix-blend-mode: multiply; }
.mh-nv[data-nv-pinklook='teal'] { --pk-bg: rgb(214,38,152); --pk-v1: rgb(255,205,232); --pk-v2: rgb(190,70,150); --pk-v3: rgb(40,2,32); --pk-rim: rgba(225,255,255,.95); --pk-glow: rgba(80,220,235,.35); }
.mh-nv[data-nv-pinklook='glow'] { --pk-bg: rgb(104,34,168); --pk-v1: rgb(226,206,255); --pk-v2: rgb(112,62,170); --pk-v3: rgb(16,2,36); --pk-rim: rgba(255,245,250,.95); --pk-glow: rgba(255,170,215,.5); }
.mh-nv[data-nv-pinklook='rose'] { --pk-bg: rgb(36,62,160); --pk-v1: rgb(205,222,255); --pk-v2: rgb(64,86,168); --pk-v3: rgb(4,8,36); --pk-rim: rgba(255,225,240,.95); --pk-glow: rgba(255,120,180,.42); }
/* 台詞は枠を薄くして、白い文字を画面に重ねる */
.mh-nv[data-nv-pink] .mh-nv-box { background: linear-gradient(180deg, rgba(8,0,10,0), rgba(8,0,10,.38) 40%, rgba(8,0,10,.5)); box-shadow: none; color: #fff; text-shadow: 0 1px 2px rgba(0,0,0,.95), 0 0 10px rgba(20,0,20,.85); }
.mh-nv[data-nv-pink] .mh-nv-box::before { display: none; }
.mh-nv[data-nv-pink] .mh-nv-name { background: transparent; box-shadow: none; color: #fff; text-shadow: 0 0 8px var(--pk-glow, rgba(80,220,235,.6)), 0 1px 2px #000; }
.mh-nv-bokeh { position: absolute; inset: 0; pointer-events: none; overflow: hidden; z-index: 1; }
.mh-nv-bokeh i { position: absolute; border-radius: 50%; background: radial-gradient(closest-side, rgba(255,190,225,.55), rgba(255,140,200,.22) 60%, transparent); filter: blur(2px); animation: mh-nv-bokeh 20s ease-in-out infinite; }
@keyframes mh-nv-bokeh { 0%, 100% { transform: translate(0, 0); opacity: .55; } 33% { transform: translate(14px, -22px); opacity: .9; } 66% { transform: translate(-12px, -8px); opacity: .7; } }
@media (prefers-reduced-motion: reduce) { .mh-nv-bokeh i { animation: none; } }
/* 影だけの夜の入口の題: ふちが光る丸い字と、光るハート */
.mh-nv-pinktitle { position: absolute; left: 0; right: 0; top: calc(var(--nv-top, 56px) + 8%); height: 34%; z-index: 6; pointer-events: none; display: flex; flex-direction: column; align-items: center; justify-content: center; animation: mh-nv-pt-in 1.6s ease-out both; }
.mh-nv-pinktitle .ttl { font-family: 'MH Paper Round', 'Hiragino Maru Gothic ProN', 'Zen Maru Gothic', 'M PLUS Rounded 1c', 'Rounded Mplus 1c', sans-serif; font-weight: 900; font-size: clamp(38px, 11vw, 64px); letter-spacing: .14em; padding-left: .14em; color: #ffe6f2;
  -webkit-text-stroke: 1.5px #ff7fc0; text-shadow: 0 0 6px #ff6fb8, 0 0 16px rgba(255,90,170,.8), 0 0 32px rgba(255,60,150,.55); }
.mh-nv-pinktitle .sub { margin-top: 6px; font-size: 13px; font-weight: 800; letter-spacing: .4em; color: #ffd0e6; text-shadow: 0 0 8px rgba(255,90,170,.9); }
.mh-nv-pinktitle .heart { position: absolute; fill: #ff9fd0; filter: drop-shadow(0 0 4px #ff5fb0) drop-shadow(0 0 10px rgba(255,80,170,.7)); opacity: 0; animation: mh-nv-pt-heart 3.2s ease-in-out infinite; }
@keyframes mh-nv-pt-in { from { opacity: 0; transform: scale(.96); filter: blur(4px); } to { opacity: 1; transform: none; filter: none; } }
@keyframes mh-nv-pt-heart { 0%, 100% { opacity: .35; transform: translateY(0) scale(.92); } 50% { opacity: 1; transform: translateY(-6px) scale(1.04); } }
@media (prefers-reduced-motion: reduce) { .mh-nv-pinktitle, .mh-nv-pinktitle .heart { animation: none; opacity: 1; } }
.mh-nv-fig.pink svg { filter: drop-shadow(0 0 10px rgba(80,220,235,.45)); }
/* 影だけの夜の影絵(79-xmas-novel-sil-art.jsx): 青緑〜水色の半透明の影。輪郭はくっきり、縁に細い明るい光 */
.mh-nv-fig.pinksil img { filter: url(#mh-nv-sil-pink) drop-shadow(0 0 .6px var(--pk-rim, rgba(225,255,255,.95))) drop-shadow(0 0 10px var(--pk-glow, rgba(80,220,235,.35))) !important; animation: mh-nv-in .6s ease !important; }
/* 2人の絵は濃淡: 地=青緑(明るさのむら)・人の境目と線=明るい水色の細い光(誰と誰か分かるように) */
.mh-nv-fig.pinksil.tone img { filter: url(#mh-nv-sil-pinktone) drop-shadow(0 0 .6px var(--pk-rim, rgba(225,255,255,.95))) drop-shadow(0 0 10px var(--pk-glow, rgba(80,220,235,.35))) !important; }
.mh-nv-fig.ghostsil img { filter: url(#mh-nv-sil-ghost) drop-shadow(0 0 1px rgba(235,245,255,.95)) drop-shadow(0 0 12px rgba(170,205,255,.55)) drop-shadow(0 0 32px rgba(120,160,230,.35)) !important; animation: mh-nv-ghost-in 1.4s ease both, mh-nv-ghost-breath 5.5s ease-in-out 1.4s infinite !important; } /* カノンの亡霊の白い影(r1202-013) */
@keyframes mh-nv-ghost-in { 0% { opacity: 0; transform: translateY(6px); } 100% { opacity: .9; transform: none; } }
@keyframes mh-nv-ghost-breath { 0%, 100% { opacity: .9; } 50% { opacity: .68; } }
@media (prefers-reduced-motion: reduce) { .mh-nv-fig.ghostsil img { animation: none !important; opacity: .88; } }
.mh-nv-bg::after { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, transparent 55%, rgba(0,0,0,.42) 100%), radial-gradient(130% 90% at 50% 40%, transparent 40%, rgba(0,0,0,.72) 100%); }
/* 雪は background-position を動かすと毎コマ全面を描き直す(Android の描画が重くなる・r1210-002 追記)。
   層ごと transform で動かす。左へ40px・上へ260px広げ、模様の原点を background-position で戻すので、見える雪の位置は前と同じ */
.mh-nv-snow { position: absolute; inset: calc(-10% - 260px) 0 0 -40px; background-position: 40px 260px; pointer-events: none; opacity: .55;
  background-image: radial-gradient(1.6px 1.6px at 10% 20%, #fff 50%, transparent 51%), radial-gradient(1.2px 1.2px at 30% 70%, #fff 50%, transparent 51%),
    radial-gradient(2px 2px at 55% 35%, #fff 50%, transparent 51%), radial-gradient(1.3px 1.3px at 75% 80%, #fff 50%, transparent 51%),
    radial-gradient(1.8px 1.8px at 90% 15%, #fff 50%, transparent 51%), radial-gradient(1.1px 1.1px at 45% 90%, #fff 50%, transparent 51%);
  background-size: 260px 260px; animation: mh-nv-snow 14s linear infinite; }
.mh-nv-snow.b { background-size: 170px 170px; opacity: .35; animation-duration: 9s; }
@keyframes mh-nv-snow { from { transform: translate(0, 0); } to { transform: translate(40px, 260px); } }
/* 立ち絵の置き場(r1126-067)。上の端から文字の箱の上(名札の上)までの帯で、絵はその中に場面の見せ方(寄り・ふだん・引き)で置き、下の縁で切ってぼかす。
   大きさと位置は useXmasNovelPlace が決める(置くまでは見せない) */
.mh-nv-fig { position: absolute; left: 0; right: 0; top: 0; height: 78%; overflow: hidden; pointer-events: none;
  -webkit-mask-image: linear-gradient(180deg, #000 calc(100% - 26px), transparent); mask-image: linear-gradient(180deg, #000 calc(100% - 26px), transparent); }
.mh-nv-fig:not([data-placed]) > * { visibility: hidden; }
.mh-nv-fig img { position: absolute; object-fit: contain; filter: drop-shadow(0 6px 18px rgba(0,0,0,.6)); animation: mh-nv-in .35s ease; }
.mh-nv-fig.face img { border-radius: 50%; }
.mh-nv-fig.sil img { filter: brightness(0) drop-shadow(0 0 10px rgba(150,220,255,.55)) !important; }
.mh-nv-fig.dim img, .mh-nv-fig.dim svg { filter: brightness(.55) drop-shadow(0 6px 18px rgba(0,0,0,.6)); }
@keyframes mh-nv-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
.mh-nv-box { position: absolute; left: 50%; transform: translateX(-50%); bottom: max(10px, env(safe-area-inset-bottom)); width: min(calc(100% - 20px), 880px); min-height: 132px;
  border-radius: 14px; padding: 22px 18px 14px; background: linear-gradient(180deg, rgba(10,20,48,.92), rgba(5,10,28,.95));
  box-shadow: 0 0 0 1px rgba(232,196,106,.75), 0 0 0 4px rgba(10,20,48,.9), 0 0 0 5px rgba(232,196,106,.35), 0 12px 30px rgba(0,0,0,.55); }
.mh-nv-name { position: absolute; top: -15px; left: 16px; padding: 3px 16px; border-radius: 6px; font-size: 15px; font-weight: 800; letter-spacing: .08em;
  background: linear-gradient(180deg, #1b2c5c, #0c1636); color: #f8e3a4; box-shadow: 0 0 0 1px rgba(232,196,106,.85); }
.mh-nv-rb { position: relative; display: inline; }
.mh-nv-rt { position: absolute; left: 50%; bottom: calc(100% + .04em); transform: translateX(-50%); font-size: .5em; line-height: 1; font-weight: 700; letter-spacing: .02em; text-indent: 0; white-space: nowrap; pointer-events: none; opacity: .92; }
.mh-nv-text { font-size: 17px; line-height: 1.75; font-weight: 600; white-space: pre-wrap; min-height: 3.5em; text-align: left; word-break: normal; line-break: normal; overflow-wrap: anywhere; text-wrap: wrap; }
.mh-nv-plain { text-align: left; word-break: normal; line-break: normal; overflow-wrap: anywhere; text-wrap: wrap; }
/* 幅 340 未満(320 など)は1行 14字しか入らず、ひらがなの長い言葉が途中で折れるので、1段だけ小さくして 15字入れる */
@media (max-width: 339px) { .mh-nv-text { font-size: 16px; } }
/* 章の札・題の札の文も左寄せ(事件簿の中の文は左寄せ・r1126-048。折るのは文節の切れ目だけ・XmasNovelWrap・r1126-071。飾りの見出しは起動画面の題字とエンドの札だけ) */
.mh-nv-cardtext { width: min(100%, 560px); }
/* 幅 390 より狭い端末では、題の字を枠の幅に合わせて縮める(1行に入る字数を 390 と同じにして、題を言葉の途中で折らない) */
@media (max-width: 389px) {
  .mh-nv-card .mh-nv-card-title.mh-nv-serif, .mh-nv-card .mh-nv-endclose-name.mh-nv-serif { font-size: calc((100vw - 48px) / 11.4); }
  .mh-nv-card .mh-nv-card-end.mh-nv-serif { font-size: calc((100vw - 48px) / 12.8); }
}
/* 結末の締め: 暗転 → 題がゆっくり浮かぶ → 少し置いて「おしまい」 → タップの案内(XMAS_NOVEL_END_CLOSE_HOLD_MS までタップで閉じない) */
.mh-nv-card:has(.mh-nv-endclose) { background: #000; animation: mh-nv-endclose-dark 1.1s ease-out both; }
.mh-nv-endclose { text-align: center; margin: 0 auto; }
/* 歌つきのED(79-xmas-novel-ed.jsx)。流している間、下の事件簿は描かない */
.mh-nv[data-nv-ed] > :not(.mh-nv-ed) { visibility: hidden !important; }
.mh-nv-ed { position: absolute; inset: 0; z-index: 60; background: #020616; overflow: hidden; }
.mh-nv-ed-in { position: absolute; inset: 0; }
.mh-nv-ed-guard { position: absolute; inset: 0; z-index: 60; }
.mh-nv-ed-wait { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; color: #fff2d6; font-size: 15px; letter-spacing: .12em; }
.mh-nv-ed-skip { position: absolute; top: max(7px, env(safe-area-inset-top)); right: max(10px, env(safe-area-inset-right)); }
.mh-nv-endclose-rule { height: 1px; margin: 14px auto; width: min(78%, 360px); background: linear-gradient(90deg, transparent, rgba(220,60,60,.7), transparent); }
.mh-nv-endclose > * { opacity: 0; animation: mh-nv-endclose-in 1.8s ease-out forwards; }
.mh-nv-endclose .mh-nv-endclose-head { animation-delay: .9s; }
.mh-nv-endclose > .mh-nv-endclose-rule { animation-delay: 1.2s; }
.mh-nv-endclose .mh-nv-endclose-name { animation-duration: 2.4s; animation-delay: 1.3s; }
.mh-nv-endclose .mh-nv-endclose-close { animation-delay: 3.6s; }
.mh-nv-endclose .mh-nv-endclose-hint { animation-duration: .8s; animation-delay: 4.6s; }
.mh-nv-endclose.fast > * { animation-duration: .01s; animation-delay: 0s; }
@keyframes mh-nv-endclose-dark { from { background: rgba(0,0,0,0); } to { background: #000; } }
@keyframes mh-nv-endclose-in { from { opacity: 0; transform: translateY(6px); filter: blur(2px); } to { opacity: 1; transform: none; filter: none; } }
@media (prefers-reduced-motion: reduce) { .mh-nv-endclose > * { animation-duration: .01s; animation-delay: 0s; } }
.mh-nv-cardtext .mh-nv-rule { margin: 14px 0; }
.mh-nv-text.say .mh-nv-say-body { display: block; padding-left: 1em; text-indent: -1em; }
.mh-nv-text.say .mh-nv-say-lead { display: block; font-size: 13px; color: #b9c6e8; line-height: 1.5; margin-bottom: 2px; }
.mh-nv-text.say .mh-nv-say-lead.only { font-size: inherit; color: #d6def5; margin: 0; }
.mh-nv-text.se { text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; }
.mh-nv-se-sound { display: block; font-size: 21px; font-weight: 800; letter-spacing: .14em; color: #f3e6c0; text-shadow: 0 0 12px rgba(232,196,106,.35); }
.mh-nv-se-note { display: block; font-size: 12px; font-weight: 600; letter-spacing: .02em; color: #a9b6da; line-height: 1.55; }
.mh-nv-text.band { text-align: left; color: #c9d3ee; font-style: normal; }
.mh-nv-text.band.letter { color: #ff8a8a; }
/* 予告の手紙(帯の頭の「(手紙)」・r1126-058): 紙に赤い字。にじみながら、ゆっくり浮かぶ。置き場は紙と同じ「絵の場所」の真ん中(.mh-nv-paper-area) */
.mh-nv-letter { position: relative; width: min(100%, 440px); padding: 1.4em 1.3em; border-radius: 2px;
  background: radial-gradient(120% 90% at 50% 40%, #e9dfc6 0%, #d6c59c 70%, #b49b6c 100%);
  box-shadow: inset 0 0 40px rgba(60,30,10,.35), 0 18px 40px rgba(0,0,0,.75);
  color: #8e060c; font-weight: 900; font-size: var(--pp-fs, 20px); line-height: 1.9; letter-spacing: .08em; white-space: pre-line; text-align: center;
  text-shadow: 0 0 1px rgba(140,0,0,.7), 0 1px 7px rgba(170,0,0,.45); transform: rotate(-1.5deg); animation: mhNvLetterIn 2.4s ease both; }
.mh-nv-letter::before { content: ''; position: absolute; inset: 0; pointer-events: none; background: radial-gradient(40% 26% at 82% 88%, rgba(110,8,14,.22), transparent 70%), radial-gradient(30% 20% at 12% 14%, rgba(70,40,15,.25), transparent 70%); }
@keyframes mhNvLetterIn { 0% { opacity: 0; filter: blur(7px); transform: translateY(14px) rotate(-3deg); } 55% { opacity: 1; filter: blur(1.5px); } 100% { opacity: 1; filter: none; transform: rotate(-1.5deg); } }
.mh-nv-note { margin-top: 2px; font-size: 11px; color: #9fb0d8; }
.mh-nv-next { position: absolute; right: 14px; bottom: 8px; width: 0; height: 0; border-left: 7px solid transparent; border-right: 7px solid transparent; border-top: 9px solid #e8c46a; animation: mh-nv-bob 1s ease-in-out infinite; }
@keyframes mh-nv-bob { 50% { transform: translateY(4px); } }
.mh-nv-top { position: absolute; top: var(--nv-top); left: 8px; right: 8px; display: flex; align-items: center; gap: 6px; z-index: 6; }
.mh-nv-where { min-width: 0; flex: 1; font-size: 12px; color: #c9d4f2; text-shadow: 0 1px 3px #000; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
/* 縦では、章と場面の題を2行に分ける(1行だと「第七章　ひとつ…」と章の名前まで切れた・2026-11-28 総点検 4番)。それぞれ入らないときだけ「…」 */
/* 縦では、題をボタンの段の下に1段で出し、画面の幅いっぱいを使う(右のボタン5つに押されて「第一章 ペンシ…」と切れた・台帳 r1126-091)。
   いちばん長い題(「第一章　ペンション・シュプール　/　ホールのもみの木」26字)も 12px で1行に入る。入らない端末だけ「…」 */
@media (orientation: portrait) {
  .mh-nv-top { flex-wrap: wrap; row-gap: 4px; }
  .mh-nv-top > .mh-nv-where { order: 2; flex: 0 0 100%; font-size: 12px; padding: 0 2px; }
  .mh-nv-top > .mh-nv-where + .mh-nv-btn { margin-left: auto; }
  /* 読む画面の縦(台帳 r1129 社長「上部のボタンを1行に」): メニューと道具6つを1行に。章と場面の名前は帯に出さず、メニューの窓の頭に出す。
     ボタンは44px・すき間4px(390幅に7つ入る) */
  .mh-nv-top[data-xmas-novel-readbar] { flex-wrap: nowrap; column-gap: 4px; }
  .mh-nv-top[data-xmas-novel-readbar] > .mh-nv-btn { flex: 1 1 0; min-width: 44px; padding: 0 2px; }
  .mh-nv-top[data-xmas-novel-readbar] > .mh-nv-btn .lbl, .mh-nv-top[data-xmas-novel-readbar] .mh-nv-menu-lbl { font-size: 10px; }
}
/* 幅 360 未満(320 など)は7つが入りきらず「音量」が右で切れていた。すき間をなくして1本の板につなげる(押せる幅 44px は保ち、隣と重ねない・r1205-063 G) */
@media (orientation: portrait) and (max-width: 359px) {
  .mh-nv-top[data-xmas-novel-readbar] { left: 4px; right: 4px; column-gap: 0; }
  .mh-nv-top[data-xmas-novel-readbar] > .mh-nv-btn { border-radius: 0; }
  .mh-nv-top[data-xmas-novel-readbar] > .mh-nv-btn:first-child { border-radius: 10px 0 0 10px; }
  .mh-nv-top[data-xmas-novel-readbar] > .mh-nv-btn:last-child { border-radius: 0 10px 10px 0; }
}
/* オート・スキップの入と切は、名前を替えず右上のランプで見せる(オートは ふつう=1つ・はやい=2つ灯る。§3-3・r1205-063 G) */
.mh-nv-lamps { position: absolute; top: 4px; right: 4px; display: flex; gap: 2px; pointer-events: none; }
.mh-nv-lamps i { width: 6px; height: 6px; border-radius: 50%; background: rgba(0,0,0,.55); box-shadow: inset 0 0 0 1px rgba(232,196,106,.55); }
.mh-nv-lamps i.on { background: #fff1b8; box-shadow: 0 0 0 1px rgba(26,18,5,.85), 0 0 5px #ffd36b; }
/* メニューのボタンは字を添える(ログの「≡」と見分けがつかなかった・総点検 AT-2611E-349・425)。背の低い横は場所が無いので印だけ */
.mh-nv-menu-lbl { display: inline; }
@media (orientation: landscape) and (max-height: 560px) { .mh-nv-menu-lbl { display: none; } }
.mh-nv-btn { min-height: 44px; min-width: 44px; padding: 0 10px; border-radius: 10px; display: inline-flex; align-items: center; justify-content: center; gap: 4px; font-size: 12px; font-weight: 800;
  color: #f3e3b0; background: rgba(8,16,40,.82); box-shadow: 0 0 0 1px rgba(232,196,106,.55); }
.mh-nv-btn[data-on] { background: #b8892e; color: #1a1205; }
/* 上の段の道具: 絵の下に短い名前を必ず出す。手がかり帳の数は右上の丸に(総点検 AT-2611E-379・426) */
.mh-nv-btn.tool { position: relative; flex-direction: column; gap: 1px; padding: 2px 5px; font-size: 10px; line-height: 1.05; white-space: nowrap; }
.mh-nv-btn.tool .lbl { display: block; }
.mh-nv-btn.tool .cnt { position: absolute; top: -5px; right: -5px; min-width: 18px; height: 18px; padding: 0 4px; border-radius: 9px; display: grid; place-items: center; font-size: 11px; color: #1a1205; background: #e8c46a; box-shadow: 0 1px 3px #000; }
/* 突きつけの「今回の候補/全件」(r1206-019): 同じ幅の2つ。押している方が金。数は右に小さく */
.mh-nv-present-tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.mh-nv-present-tabs .mh-nv-btn { min-height: 40px; font-size: 13px; white-space: nowrap; }
@media (max-height: 640px) { .mh-nv-present-tabs .mh-nv-btn { min-height: 34px; font-size: 12px; } .mh-nv-present-tabs { gap: 4px; } }
.mh-nv-present-tabs .mh-nv-btn .n { margin-left: 6px; font-size: 11px; opacity: .8; font-variant-numeric: tabular-nums; }
.mh-nv-btn:active { transform: scale(.95); }
.mh-nv-btn.wide { min-height: 50px; width: 100%; font-size: 15px; border-radius: 12px; }
.mh-nv-btn:disabled { opacity: .4; }
.mh-nv-fx { position: absolute; inset: 0; pointer-events: none; z-index: 4; }
/* ---- 襲われる・死に近づく場面の演出(〔演出:…〕・docs/progress/event-xmas-2026/assault-fx/README.md) ---- */
.mh-nv-vision, .mh-nv-ax { position: absolute; inset: 0; z-index: 4; pointer-events: none; }
.mh-nv-vision > div { position: absolute; inset: 0; }
.mh-nv-vision .blur { -webkit-backdrop-filter: blur(1.6px); backdrop-filter: blur(1.6px); }
.mh-nv-vision .blur[data-lv='2'] { -webkit-backdrop-filter: blur(3px); backdrop-filter: blur(3px); }
.mh-nv-vision .blur[data-lv='3'] { -webkit-backdrop-filter: blur(4.5px); backdrop-filter: blur(4.5px); }
.mh-nv-vision .dim { background: #000; opacity: .25; animation: mh-nv-ax-in 2.2s ease both; }
.mh-nv-vision .dim[data-lv='2'] { opacity: .45; }
.mh-nv-vision .dim[data-lv='3'] { opacity: .65; }
.mh-nv-vision .tun { background: radial-gradient(ellipse 70% 60% at 50% 42%, rgba(0,0,0,0) 38%, rgba(0,0,0,.9) 100%); animation: mh-nv-ax-in 1.6s ease both; }
.mh-nv-vision .tun[data-lv='2'] { background: radial-gradient(ellipse 52% 44% at 50% 42%, rgba(0,0,0,0) 30%, rgba(0,0,0,.95) 100%); }
.mh-nv-vision .tun[data-lv='3'] { background: radial-gradient(ellipse 36% 30% at 50% 42%, rgba(0,0,0,0) 22%, rgba(0,0,0,.97) 100%); }
.mh-nv-vision .beat { background: radial-gradient(ellipse 75% 65% at 50% 45%, rgba(60,0,6,0) 45%, rgba(80,0,8,.6) 100%); animation: mh-nv-ax-beat 1.1s ease-in-out infinite; }
.mh-nv-vision .beat[data-lv='2'], .mh-nv-vision .beat[data-lv='3'] { animation-duration: .8s; }
@keyframes mh-nv-ax-in { from { opacity: 0; } }
@keyframes mh-nv-ax-beat { 0%, 100% { opacity: .3; } 12% { opacity: .75; } 24% { opacity: .4; } 34% { opacity: .65; } 55% { opacity: .3; } }
.mh-nv-bg, .mh-nv-fig { transition: opacity .6s ease, rotate 1.6s ease, scale 1.6s ease; }
.mh-nv[data-ax-tilt] .mh-nv-bg, .mh-nv[data-ax-tilt] .mh-nv-fig { rotate: -2.5deg; scale: 1.06; }
.mh-nv[data-ax-tilt='2'] .mh-nv-bg, .mh-nv[data-ax-tilt='2'] .mh-nv-fig, .mh-nv[data-ax-tilt='3'] .mh-nv-bg, .mh-nv[data-ax-tilt='3'] .mh-nv-fig { rotate: -5deg; scale: 1.12; }
/* 一瞬の演出: 光は1度だけ・0.55秒・明るさは半分まで */
.mh-nv-ax .flash { position: absolute; inset: 0; opacity: 0; animation: mh-nv-ax-flash .55s ease-out both; }
.mh-nv-ax .flash.red { background: radial-gradient(ellipse at 50% 45%, rgba(170,10,20,.55), rgba(90,0,8,.8)); }
.mh-nv-ax .flash.white { background: radial-gradient(ellipse at 50% 45%, rgba(255,255,255,.9), rgba(220,225,240,.7)); }
@keyframes mh-nv-ax-flash { 0% { opacity: 0; } 18% { opacity: .5; } 100% { opacity: 0; } }
.mh-nv-ax .crack { position: absolute; inset: 0; animation: mh-nv-ax-crack 1.6s ease-out both; }
.mh-nv-ax .crack svg { width: 100%; height: 100%; display: block; }
@keyframes mh-nv-ax-crack { 0% { opacity: 0; transform: scale(.96); } 10% { opacity: 1; transform: none; } 60% { opacity: .8; } 100% { opacity: 0; } }
.mh-nv-ax .culprit { position: absolute; left: -14%; bottom: 16%; height: 84%; aspect-ratio: 200 / 300; filter: blur(.5px) drop-shadow(0 0 1.5px rgba(190,200,225,.55)) drop-shadow(0 0 10px rgba(150,165,200,.28)); animation: mh-nv-ax-culprit 1.5s cubic-bezier(.2,.8,.3,1) both; }
.mh-nv-ax .culprit svg { width: 100%; height: 100%; display: block; }
@keyframes mh-nv-ax-culprit { 0% { opacity: 0; transform: translateX(-40%); } 22% { opacity: .92; transform: translateX(0); } 70% { opacity: .9; transform: translateX(6%); } 100% { opacity: 0; transform: translateX(10%); } }
.mh-nv-ax .hand { position: absolute; right: -10%; bottom: 14%; width: min(70vw, 460px); rotate: -28deg; aspect-ratio: 1; filter: blur(.4px) drop-shadow(0 0 1.5px rgba(190,200,225,.55)) drop-shadow(0 0 10px rgba(150,165,200,.28)); animation: mh-nv-ax-hand 1.5s cubic-bezier(.2,.8,.3,1) both; }
.mh-nv-ax .hand svg { width: 100%; height: 100%; display: block; }
@keyframes mh-nv-ax-hand { 0% { opacity: 0; transform: translate(35%, 35%); } 30% { opacity: .95; transform: translate(0, 0); } 72% { opacity: .9; transform: translate(-4%, -4%); } 100% { opacity: 0; transform: translate(-6%, -6%); } }
/* 最後の思い: 文の枠を消し、暗闇の中に一行だけ浮かぶ */
.mh-nv-last { position: absolute; inset: 0; z-index: 8; display: flex; align-items: center; justify-content: center; padding: 0 9vw; background: #000; pointer-events: none; animation: mh-nv-ax-in 1.4s ease both; }
.mh-nv-last .in { max-width: 30em; color: #cfc6b4; font-size: 18px; line-height: 2; letter-spacing: .06em; text-align: center; text-shadow: 0 0 10px rgba(207,198,180,.25); animation: mh-nv-ax-in 2.4s ease .5s both; }
.mh-nv[data-ax-last] .mh-nv-box { opacity: 0; }
/* 遠のく行: 文が出きったら、字がにじんでゆっくり薄れる */
.mh-nv[data-ax-fadetext] .mh-nv-text { animation: mh-nv-ax-textfade 3.2s ease-in .4s both; }
@keyframes mh-nv-ax-textfade { to { opacity: .4; filter: blur(1.4px); } }
@media (prefers-reduced-motion: reduce) {
  .mh-nv-vision .beat { animation: none; opacity: .45; }
  .mh-nv-ax .culprit, .mh-nv-ax .hand { animation-name: mh-nv-ax-still; }
  .mh-nv-ax .flash { animation-duration: .9s; }
  .mh-nv[data-ax-tilt] .mh-nv-bg, .mh-nv[data-ax-tilt] .mh-nv-fig { rotate: none; scale: none; }
}
/* 血しぶき: 一度に飛び、その行のあいだ残って垂れる(光らせない) */
.mh-nv-ax .splat { position: absolute; inset: 0; mix-blend-mode: multiply; }
.mh-nv-ax .splat svg { width: 100%; height: 100%; display: block; }
.mh-nv-ax .splat .drops { transform-origin: 50% 45%; animation: mh-nv-ax-splat .22s cubic-bezier(.2,1.4,.4,1) both; }
.mh-nv-ax .splat .runs { clip-path: inset(0 0 100% 0); animation: mh-nv-ax-run 6s ease-in .5s forwards; }
@keyframes mh-nv-ax-splat { from { opacity: 0; transform: scale(.6); } to { opacity: 1; transform: none; } }
@keyframes mh-nv-ax-run { to { clip-path: inset(0 0 0 0); } }
@keyframes mh-nv-ax-still { 0%, 100% { opacity: 0; } 30%, 70% { opacity: .9; } }
.mh-nv-fx.dark { background: #000; animation: mh-nv-fade .5s ease both; }
.mh-nv-fx.white { background: #fff; animation: mh-nv-flash .9s ease both; }
.mh-nv-fx.red { background: #b0101a; mix-blend-mode: screen; animation: mh-nv-flash .45s ease both; }
.mh-nv-fx.light { background: #fff; animation: mh-nv-flash 1.4s ease both; }
@keyframes mh-nv-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes mh-nv-flash { 0% { opacity: 0; } 25% { opacity: .9; } 100% { opacity: 0; } }
.mh-nv-shake { animation: mh-nv-shake .5s ease; }
@keyframes mh-nv-shake { 10%, 90% { transform: translate(-2px, 1px); } 20%, 80% { transform: translate(4px, -2px); } 30%, 50%, 70% { transform: translate(-6px, 2px); } 40%, 60% { transform: translate(6px, -1px); } }
.mh-nv-card { position: absolute; inset: 0; z-index: 7; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 24px; padding-top: var(--nv-art-top, 24px); justify-content: safe center; overflow-y: auto;
  background: radial-gradient(120% 70% at 50% 45%, rgba(18,32,72,.9), rgba(2,5,14,.97)); animation: mh-nv-fade .6s ease both; }
.mh-nv-rule { width: min(70vw, 360px); height: 1px; background: linear-gradient(90deg, transparent, #e8c46a, transparent); margin: 14px auto; }
.mh-nv-gold { color: #f3d98e; text-shadow: 0 0 12px rgba(232,196,106,.35), 0 2px 2px rgba(0,0,0,.6); }
.mh-nv-vol-row { padding: 8px 10px; border-radius: 10px; background: rgba(255,255,255,.04); box-shadow: inset 0 0 0 1px rgba(232,196,106,.25); }
.mh-nv-sheet { position: absolute; inset: 0; z-index: 9; display: flex; align-items: flex-end; justify-content: center; background: rgba(0,0,0,.6); animation: mh-nv-fade .2s ease both; }
.mh-nv-panel { width: min(100%, 720px); max-height: 92%; display: flex; flex-direction: column; border-radius: 16px 16px 0 0; padding: 14px 14px calc(16px + env(safe-area-inset-bottom));
  background: linear-gradient(180deg, #13214a, #070e26); box-shadow: 0 0 0 1px rgba(232,196,106,.7); }
@media (min-width: 700px), (orientation: landscape) { .mh-nv-sheet { align-items: center; } .mh-nv-panel { border-radius: 16px; max-height: 88%; } }
.mh-nv-scroll { overflow-y: auto; -webkit-overflow-scrolling: touch; min-height: 0; }
.mh-nv-clue { border-radius: 10px; padding: 10px 12px; background: rgba(4,10,30,.75); box-shadow: 0 0 0 1px rgba(232,196,106,.35); text-align: left; width: 100%; }
.mh-nv-clue[data-pick] { box-shadow: 0 0 0 2px #e8c46a; }
.mh-nv-get { position: absolute; left: 50%; top: 22%; transform: translateX(-50%); z-index: 8; width: min(86vw, 380px); padding: 14px 16px; border-radius: 12px; text-align: center;
  background: linear-gradient(180deg, #1c2d61, #0a1435); box-shadow: 0 0 0 1px #e8c46a, 0 0 30px rgba(232,196,106,.35); animation: mh-nv-get .7s cubic-bezier(.2,1.4,.4,1) both; }
@keyframes mh-nv-get { from { opacity: 0; transform: translate(-50%, -20px) scale(.85); } to { opacity: 1; transform: translate(-50%, 0) scale(1); } }
.mh-nv-cast { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 6px; }
.mh-nv-person { position: relative; display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 4px 2px; border-radius: 10px; background: rgba(4,10,30,.6); box-shadow: 0 0 0 1px rgba(232,196,106,.3); font-size: 10px; font-weight: 800; }
.mh-nv-person .ph { width: 100%; aspect-ratio: 1; border-radius: 8px; overflow: hidden; background: #0b1533; display: flex; align-items: center; justify-content: center; }
.mh-nv-person .ph img { width: 100%; height: 100%; object-fit: cover; object-position: top; }
.mh-nv-person[data-st='missing'] .ph { filter: grayscale(1) brightness(.75); }
.mh-nv-person .stamp { position: absolute; top: 34%; left: 50%; transform: translateX(-50%) rotate(-12deg); padding: 0 4px; border: 2px solid #d33; color: #f55; font-size: 9px; background: rgba(0,0,0,.4); white-space: nowrap; }
.mh-nv-person .tag { position: absolute; top: 4px; right: 4px; padding: 0 4px; border-radius: 4px; background: #f0f0f0; color: #a11; font-size: 9px; }
.mh-nv-person[data-st='santa'] .ph { filter: grayscale(1) brightness(.25); }
.mh-nv-person .santa { position: absolute; top: 12%; left: 50%; width: 70%; transform: translateX(-50%) rotate(-10deg); }
.mh-nv-person[data-fresh=''] { animation: mh-nv-fresh 1.1s ease; }
.mh-nv-person[data-fresh] .stamp, .mh-nv-person[data-fresh] .santa { animation: mh-nv-stamp .5s cubic-bezier(.2,1.6,.4,1) both; }
@keyframes mh-nv-fresh { 0% { transform: scale(1); } 30% { transform: scale(1.08); } 100% { transform: scale(1); } }
@keyframes mh-nv-stamp { from { opacity: 0; scale: 2.2; } to { opacity: 1; scale: 1; } }
@keyframes mh-nv-laugh { 50% { transform: translateY(-4px) scaleY(1.03); } }
/* 亡くなった人: 遺影の形(死の見せ方の作り直し)。顔は本人のまま、色が抜けて冷たく沈む。名前の字はかすれる。枠は黒く */
.mh-nv-person[data-st='dead'] { background: rgba(6,5,8,.85); box-shadow: 0 0 0 1px rgba(70,62,58,.55); }
.mh-nv-person[data-st='dead'] .ph { position: relative; filter: none; background: #121114; }
.mh-nv-person[data-st='dead'] .ph img { filter: grayscale(1) sepia(.2) contrast(1.2) brightness(.52); }
.mh-nv-person[data-st='dead'] > .mh-nv-serif { color: #8d8475; text-shadow: 0 0 2px rgba(0,0,0,.9), 0 0 4px rgba(141,132,117,.35); letter-spacing: .04em; }
.mh-nv-person .mourn { position: absolute; left: 0; top: 0; right: 0; aspect-ratio: 1; margin: 4px 2px 0; border-radius: 8px; overflow: hidden; pointer-events: none; }
.mh-nv-cast.big .mh-nv-person .mourn { margin: 5px 3px 0; }
.mh-nv-person .mourn svg { display: block; }
/* 亡くなった人が並びにいる間は、生きている人の顔も明るすぎないように少し沈める(サンタ服の明るさとの落差を詰める) */
/* 顔の色合い(社長の選択・死の見せ方の作り直し 追記): 生きている人もサンタ服の明るい色のままにせず、怖い場面に合う沈んだ色合いにかぶせる(絵は替えない)。
   ふだん: 彩度と明るさを落とし、写真の縁を暗くする / 夜の場面(背景の名前に 夜・ろうそく・明け方・停電): さらに暗く冷たく / 亡くなった人が並びにいる間: いちばん沈める */
.mh-nv-person:not([data-st]) .ph { position: relative; filter: saturate(.58) brightness(.84) contrast(1.06); }
.mh-nv-person:not([data-st]) .ph::after { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; box-shadow: inset 0 0 12px 3px rgba(0,0,0,.6); background: linear-gradient(180deg, rgba(10,14,30,0) 55%, rgba(4,4,10,.45)); }
[data-nv-night] .mh-nv-person:not([data-st]) .ph { filter: saturate(.45) brightness(.7) contrast(1.08); }
[data-nv-night] .mh-nv-person:not([data-st]) .ph::after { background: linear-gradient(180deg, rgba(20,34,70,.18), rgba(4,4,10,.55)); }
.mh-nv-cast[data-mourn] .mh-nv-person:not([data-st]) .ph { filter: saturate(.38) brightness(.66) contrast(1.06); }
.mh-nv-person[data-pick] .ph { filter: saturate(.85) brightness(.98); } /* 選んだ人は分かるように少し戻す */
.mh-nv-cast[data-mourn] .mh-nv-person:not([data-st]) { box-shadow: 0 0 0 1px rgba(150,140,120,.25); }
/* 新しく亡くなった人(金の枠の代わり): 枠が赤黒くにじみ、写真の明かりがまたたいて消え → ひび → 血の指の跡が上から下へ → 喪章が落ちる。音は鳴らさない */
.mh-nv-person[data-fresh='dead'] { animation: mh-nv-mourn-frame 3.6s ease-out both; box-shadow: 0 0 0 1px rgba(122,10,20,.85), inset 0 0 14px rgba(110,0,10,.45); }
.mh-nv-person[data-fresh='dead'] .ph img { animation: mh-nv-mourn-out 1.5s steps(1, end) both, mh-nv-mourn-drain 1.1s ease-in .9s both; }
.mh-nv-person[data-fresh='dead'] .mourn .dim { animation: mh-nv-mourn-show .8s ease-in 1.2s both; }
.mh-nv-person[data-fresh='dead'] .mourn .crack { animation: mh-nv-mourn-crack .18s ease-out 1.9s both; }
.mh-nv-person[data-fresh='dead'] .ph { animation: mh-nv-mourn-jolt .28s ease-out 1.9s both; }
.mh-nv-person[data-fresh='dead'] .mourn .blood { animation: mh-nv-mourn-drag 1.2s cubic-bezier(.45,.1,.6,1) 2.35s both; }
.mh-nv-person[data-fresh='dead'] .mourn .drip { animation: mh-nv-mourn-drip 1.4s ease-in 3.2s both; }
.mh-nv-person[data-fresh='dead'] .mourn .ribbon { animation: mh-nv-mourn-ribbon .5s cubic-bezier(.3,1.3,.5,1) 3.9s both; }
.mh-nv-person[data-fresh='dead'] > .mh-nv-serif { animation: mh-nv-mourn-name 1.6s ease-in 1s both; }
/* 亡くなった人以外で変わった人(行方不明・けが・戻ってきた): 金でなく、冷たい白い縁 */
.mh-nv-person[data-fresh=''] { box-shadow: 0 0 0 2px rgba(200,206,222,.75); }
@keyframes mh-nv-mourn-drag { from { clip-path: inset(0 0 100% 0); } to { clip-path: inset(0 0 0 0); } }
@keyframes mh-nv-mourn-out { 0% { filter: none; } 22% { filter: brightness(.25); } 30% { filter: none; } 44% { filter: brightness(.18); } 50% { filter: brightness(.85); } 58% { filter: brightness(.08); } 100% { filter: brightness(.08); } }
@keyframes mh-nv-mourn-drain { from { filter: grayscale(1) brightness(.08); } to { filter: grayscale(1) sepia(.2) contrast(1.2) brightness(.52); } }
@keyframes mh-nv-mourn-show { from { opacity: 0; } to { opacity: 1; } }
@keyframes mh-nv-mourn-crack { 0% { opacity: 0; transform: scale(.94); transform-origin: 86% 84%; } 100% { opacity: 1; transform: none; } }
@keyframes mh-nv-mourn-jolt { 0% { transform: none; } 30% { transform: translate(-1.5px, 1px); } 60% { transform: translate(1px, -1px); } 100% { transform: none; } }
@keyframes mh-nv-mourn-drip { 0% { opacity: 0; transform: translateY(-6px); } 30% { opacity: 1; } 100% { opacity: 1; transform: none; } }
@keyframes mh-nv-mourn-ribbon { 0% { opacity: 0; transform: translate(14%, -14%); } 100% { opacity: 1; transform: none; } }
@keyframes mh-nv-mourn-name { from { color: #f3e7cf; text-shadow: none; } to { color: #8d8475; text-shadow: 0 0 2px rgba(0,0,0,.9), 0 0 4px rgba(141,132,117,.35); } }
@keyframes mh-nv-mourn-frame { 0% { box-shadow: 0 0 0 1px rgba(232,196,106,.3); } 45% { box-shadow: 0 0 0 1px rgba(60,50,45,.6); } 70% { box-shadow: 0 0 0 1px rgba(150,14,24,.95), inset 0 0 18px rgba(130,0,12,.55); } 100% { box-shadow: 0 0 0 1px rgba(122,10,20,.85), inset 0 0 14px rgba(110,0,10,.45); } }
@media (prefers-reduced-motion: reduce) { .mh-nv-person[data-fresh='dead'], .mh-nv-person[data-fresh='dead'] * { animation: none !important; } }
.mh-nv-choice { width: 100%; min-height: 52px; padding: 10px 14px; border-radius: 12px; font-size: 15px; font-weight: 800; color: #fff3d0; text-align: left; word-break: normal; line-break: normal; overflow-wrap: anywhere; text-wrap: wrap;
  background: linear-gradient(180deg, rgba(27,44,92,.95), rgba(10,20,52,.95)); box-shadow: 0 0 0 1px #e8c46a, 0 6px 16px rgba(0,0,0,.45); }
.mh-nv-choice:active { transform: scale(.98); }
.mh-nv-choice-hint { display: block; margin-top: 3px; font-size: 12px; font-weight: 600; line-height: 1.5; opacity: .78; }
.mh-nv-curtain { position: absolute; inset: 0; z-index: 4; pointer-events: none; transform: translateY(-102%);
  background: repeating-linear-gradient(90deg, #5a0710 0px, #9e1424 22px, #c62a3a 34px, #9e1424 46px, #5a0710 68px);
  box-shadow: inset 0 -26px 0 #c99a3c, inset 0 -30px 0 #6b4a14, 0 10px 30px rgba(0,0,0,.6); }
.mh-nv-curtain::before { content: ''; position: absolute; left: 0; right: 0; top: 0; height: 14%; background: linear-gradient(180deg, #4a050c, #8e1220 70%, #c99a3c 72%, #6b4a14 76%, transparent 77%); }
.mh-nv-curtain[data-st='down'] { animation: mh-nv-curtain-down 1.6s cubic-bezier(.45,.05,.3,1) both; }
.mh-nv-curtain[data-st='up'] { animation: mh-nv-curtain-up 1.6s cubic-bezier(.45,.05,.3,1) both; }
@keyframes mh-nv-curtain-down { from { transform: translateY(-102%); } to { transform: translateY(0); } }
@keyframes mh-nv-curtain-up { from { transform: translateY(0); } to { transform: translateY(-102%); } }
@media (prefers-reduced-motion: reduce) { .mh-nv-curtain[data-st='down'] { animation: none; transform: none; } .mh-nv-curtain[data-st='up'] { animation: none; } }
.mh-nv-fx.bleed { background:
    radial-gradient(60% 45% at 0% 10%, rgba(150,0,12,.85), transparent 70%), radial-gradient(55% 40% at 100% 30%, rgba(130,0,10,.8), transparent 70%),
    radial-gradient(70% 45% at 15% 100%, rgba(140,0,12,.85), transparent 70%), radial-gradient(50% 35% at 95% 95%, rgba(120,0,8,.75), transparent 70%);
  animation: mh-nv-bleed 2.4s ease-out both; }
@keyframes mh-nv-bleed { 0% { opacity: 0; transform: scale(1.35); filter: blur(6px); } 25% { opacity: 1; transform: scale(1); filter: blur(0); } 70% { opacity: .9; } 100% { opacity: 0; } }
.mh-nv-fallen { position: absolute; left: 50%; bottom: max(24%, calc(var(--nv-art-bottom, 172px) + 4px)); width: min(80vw, 520px); transform: translateX(-50%); z-index: 4; filter: drop-shadow(0 0 2px rgba(190,200,230,.35)); pointer-events: none; animation: mh-nv-fade 1.2s ease both; }
.mh-nv-body { position: absolute; inset: 0; z-index: 4; pointer-events: none; }
.mh-nv-body.noblood .pool { display: none; }
.mh-nv-body-dim { position: absolute; inset: 0; -webkit-backdrop-filter: grayscale(.9) brightness(.55); backdrop-filter: grayscale(.9) brightness(.55);
  background: radial-gradient(70% 34% at var(--fx, 50%) var(--fy, 74%), rgba(120,0,14,.42), rgba(120,0,14,0) 72%), radial-gradient(120% 90% at 50% 40%, rgba(6,10,34,.35), rgba(0,0,4,.88)); animation: mh-nv-fade 1.4s ease both; }
.mh-nv-body-lie { position: absolute; }
.mh-nv-body-lie > img { position: absolute; left: 50%; top: 50%; max-width: none; object-fit: fill; transform: translate(-50%, -50%) rotate(-90deg); animation: mh-nv-body-in 1.6s ease-out both !important;
  filter: brightness(0) drop-shadow(0 0 1px rgba(210,30,40,.75)) drop-shadow(0 0 16px rgba(110,0,12,.6)) !important; }
.mh-nv-body-lie > img.cut { -webkit-mask-image: linear-gradient(180deg, #000 50%, transparent 88%); mask-image: linear-gradient(180deg, #000 50%, transparent 88%); }
.mh-nv-body-lie.sit > img { left: 0; top: 0; transform: none; transform-origin: 50% 100%; -webkit-mask-image: linear-gradient(180deg, #000 62%, transparent 100%); mask-image: linear-gradient(180deg, #000 62%, transparent 100%); }
.mh-nv-body-lie > img.sil { position: absolute; inset: 0; left: 0; top: 0; width: 100%; height: 100%; max-width: none; object-fit: fill; transform: none; -webkit-mask-image: none; mask-image: none; animation: mh-nv-body-in 1.6s ease-out both !important;
  filter: url(#mh-nv-sil-black) drop-shadow(0 0 1.2px rgba(255,96,104,.95)) drop-shadow(0 0 3px rgba(220,40,52,.7)) drop-shadow(0 0 18px rgba(150,10,22,.65)) !important; } /* 死の場面の影の絵: 黒く塗り、縁に赤い光 */
.mh-nv-body.noblood .mh-nv-body-lie > img.sil { filter: url(#mh-nv-sil-black) drop-shadow(0 0 1.5px rgba(225,235,255,.95)) drop-shadow(0 0 3px rgba(200,215,250,.6)) drop-shadow(0 0 20px rgba(140,170,230,.55)) !important; }
.mh-nv-body-lie .ground { position: absolute; left: -12%; right: -12%; bottom: -10%; height: 34%; border-radius: 50%; background: radial-gradient(50% 50% at 50% 50%, rgba(0,0,0,.72), rgba(0,0,0,0) 100%); }
.mh-nv-body-lie .drift { position: absolute; left: -45%; bottom: -12%; width: 190%; height: 52%; pointer-events: none; filter: blur(1.5px); animation: mh-nv-body-in 1.6s ease-out both; }
.mh-nv-body-lie.sit.prone .pool { left: -55%; bottom: -6%; width: 120%; height: 30%; }
.mh-nv-body-lie .pool { position: absolute; left: -20%; bottom: -14%; width: 82%; height: 46%; transform-origin: 30% 50%; filter: drop-shadow(0 0 6px rgba(140,0,16,.55));
  animation: mh-nv-pool 3.2s cubic-bezier(.2,.6,.3,1) .5s both; }
.mh-nv-body-lie.sit .pool { left: -30%; bottom: -8%; width: 160%; height: 22%; transform-origin: 50% 50%; }
@keyframes mh-nv-body-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes mh-nv-pool { from { transform: scale(.08, .05); opacity: .6; } to { transform: scale(1); opacity: 1; } }
.mh-nv-body.again .mh-nv-body-dim, .mh-nv-body.again img, .mh-nv-body.again .pool { animation-duration: .25s !important; animation-delay: 0s !important; }
@media (prefers-reduced-motion: reduce) { .mh-nv-body-dim, .mh-nv-body-lie img, .mh-nv-body-lie .pool { animation: none !important; } }
.mh-nv-boss { position: relative; height: 86%; aspect-ratio: 985 / 1347; max-width: 100%; }
.mh-nv-boss img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; filter: brightness(0) drop-shadow(0 0 10px rgba(180,0,20,.55)) !important; animation: none !important; }
.mh-nv-boss .eye { position: absolute; top: 34.5%; width: 7%; height: 3.2%; border-radius: 50%; transform: translate(-50%, -50%);
  background: radial-gradient(circle, #fff3f3 0%, #ff2a3a 35%, rgba(255,0,30,.0) 75%); box-shadow: 0 0 18px 6px rgba(255,20,40,.75); animation: mh-nv-eye 2.6s ease-in-out infinite; }
@keyframes mh-nv-eye { 0%, 100% { opacity: .85; } 50% { opacity: 1; } 92% { opacity: .1; } }
@media (prefers-reduced-motion: reduce) { .mh-nv-fx.bleed { animation-duration: .01s; } .mh-nv-boss .eye { animation: none; } }
.mh-nv-card:has(.mh-nv-gameover) { background: radial-gradient(120% 70% at 50% 45%, rgba(70,0,8,.92), rgba(4,0,2,.98)); }
.mh-nv-gameover-title { font-family: 'Hiragino Mincho ProN', 'Yu Mincho', serif; font-size: min(44px, 10vw); white-space: nowrap; font-weight: 900; letter-spacing: .08em; color: #e0192e;
  text-shadow: 0 0 18px rgba(255,0,30,.6), 2px 0 rgba(255,80,80,.4), -2px 0 rgba(120,0,0,.6); margin-bottom: 10px; animation: mh-nv-gameover 1.6s ease both; }
@keyframes mh-nv-gameover { 0% { opacity: 0; filter: blur(6px); transform: scale(1.3); } 60% { opacity: 1; filter: blur(0); transform: none; } }
.mh-nv-red { color: #ff5a64; text-shadow: 0 0 12px rgba(255,0,30,.45), 0 2px 2px rgba(0,0,0,.6); }
.mh-nv-boot { background: #030407; }
/* 最大移動幅は親の9.8%。余白20%→10%。160pxタイルの原点は親の-10%だけ補正。
   背景位置の%は「幅 - 160px」基準なので160pxを加味する。移動率は140/120倍。 */
.mh-nv-noise { position: absolute; inset: -10%; background-position: calc((-100% - 160px) / 12) calc((-100% - 160px) / 12); pointer-events: none; opacity: .13; z-index: 1;
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='160' height='160' filter='url(%23n)' opacity='.9'/></svg>");
  animation: mh-nv-noise .35s steps(3) infinite; }
@keyframes mh-nv-noise { 0% { transform: translate(0, 0); } 33% { transform: translate(-8.166667%, 4.666667%); } 66% { transform: translate(5.833333%, -7%); } 100% { transform: translate(0, 0); } }
.mh-nv-scan { position: absolute; inset: 0; pointer-events: none; z-index: 2; background: repeating-linear-gradient(0deg, rgba(0,0,0,.38) 0 1px, transparent 1px 3px); }
.mh-nv-boot > .absolute { z-index: 3; }
.mh-nv-boot .mh-nv-top { z-index: 6; } /* 閉じるボタンを本文の層より上に(押せるように) */
/* 起動画面の本文は、iPhone の時計・電池(画面の上端)と、上の帯(音量・閉じる)の下から始める */
.mh-nv-bootbody { padding-top: calc(var(--nv-top) + 60px); }
.mh-nv-boot-logo { animation: mh-nv-flicker 4s infinite; }
/* 320幅で「モンヒロ事/件簿」と言葉の途中で折れた(2026-12-09 点検)。縦は入る幅(画面幅−76px)に7字が収まるよう狭い画面だけ字を縮め(390幅以上は 40px のまま)、
   それでも入らない所(小さい横)は「モンヒロ/事件簿」の切れ目でだけ折る(keep-all と台の側の切れ目) */
.mh-nv-boot-series { font-size: min(40px, calc((100vw - 76px) / 7.6)); word-break: keep-all; font-weight: 900; letter-spacing: .08em; color: #ece6d6; line-height: 1.15;
  text-shadow: 2px 0 rgba(255,20,60,.55), -2px 0 rgba(0,200,255,.45), 0 0 18px rgba(255,255,255,.25); }
.mh-nv-boot-title { margin-top: 6px; font-size: 15px; font-weight: 800; letter-spacing: .12em; color: #c9b38a; }
.mh-nv-boot-sub { font-size: 26px; font-weight: 900; letter-spacing: .2em; color: #f3d98e; text-shadow: 0 0 14px rgba(232,196,106,.4); }
.mh-nv-boot-press { color: #9aa3b8; animation: mh-nv-blink 1.4s steps(2) infinite; }
.mh-nv-boot-btn { background: rgba(0,0,0,.65); color: #ece6d6; box-shadow: 0 0 0 1px rgba(200,180,130,.6); }
@keyframes mh-nv-flicker { 0%, 92%, 100% { opacity: 1; transform: none; } 93% { opacity: .55; transform: translateX(2px); } 95% { opacity: 1; transform: translateX(-1px); } 97% { opacity: .8; } }
@keyframes mh-nv-blink { 50% { opacity: .2; } }
.mh-nv-history { padding: 10px 12px; }
.mh-nv-crt { position: absolute; inset: 0; pointer-events: none; z-index: 3; background: repeating-linear-gradient(0deg, rgba(0,0,0,.18) 0 1px, transparent 1px 3px);
  box-shadow: inset 0 0 90px rgba(0,0,0,.55); }
.mh-nv-transit { position: absolute; inset: 0; z-index: 8; pointer-events: none; overflow: hidden; background: #000; }
.mh-nv-transit .scr { position: absolute; left: 50%; top: 45%; width: 70vmin; height: 52vmin; transform: translate(-50%, -50%); border-radius: 10px;
  background: radial-gradient(circle, rgba(200,230,255,.9), rgba(60,90,140,.6) 60%, rgba(0,0,0,.9)); box-shadow: 0 0 0 6px #222, 0 0 40px rgba(150,200,255,.5); }
.mh-nv-transit[data-dir='in'] { animation: mh-nv-tin 1.1s ease both; }
.mh-nv-transit[data-dir='in'] .scr { animation: mh-nv-zoom-in 1.1s cubic-bezier(.6,0,.4,1) both; }
.mh-nv-transit[data-dir='out'] { animation: mh-nv-tin 1.1s ease both; }
.mh-nv-transit[data-dir='out'] .scr { animation: mh-nv-zoom-out 1.1s cubic-bezier(.6,0,.4,1) both; }
@keyframes mh-nv-tin { 0% { opacity: 0; } 15% { opacity: 1; } 80% { opacity: 1; } 100% { opacity: 0; } }
@keyframes mh-nv-zoom-in { 0% { transform: translate(-50%, -50%) scale(.6); } 100% { transform: translate(-50%, -50%) scale(4); opacity: .2; } }
@keyframes mh-nv-zoom-out { 0% { transform: translate(-50%, -50%) scale(4); opacity: .2; } 100% { transform: translate(-50%, -50%) scale(.6); opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .mh-nv-noise, .mh-nv-boot-logo, .mh-nv-boot-press { animation: none; } .mh-nv-transit { animation-duration: .01s !important; } }
@media (orientation: landscape) and (max-height: 560px) {
  /* 選択肢・推理の窓・GAME OVER の札は、上の帯(ボタンの列)の下から出す(上のボタンに重なった・2026-11-28 総点検 9番) */
  .mh-nv-sheet { padding-top: calc(var(--nv-top) + 46px); }
  .mh-nv-sheet.q { padding-top: 0; }
  .mh-nv-sheet .mh-nv-panel { max-height: 100%; }
  .mh-nv-card { padding-top: calc(var(--nv-top) + 48px); padding-bottom: 12px; justify-content: safe center; overflow-y: auto; }
  .mh-nv-fig { left: 0; right: auto; width: min(42vw, 460px); }
  .mh-nv-fig.pair { width: min(37vw, 400px); } /* 2人の影絵は横長なので、右の文字の窓にかからない幅に */
  .mh-nv-box { left: auto; right: 10px; transform: none; width: min(calc(60vw - 10px), 760px); min-height: 110px; padding-top: 20px; }
  .mh-nv-text { font-size: 15px; line-height: 1.65; }
  .mh-nv-cast { grid-template-columns: repeat(12, minmax(0, 1fr)); }
  /* 起動画面: 背の低い横では題の上と「一発で当てた数」が画面の端で切れた(#7857 点検の8)。字とボタンを縮め、上下中央は余るときだけにする */
  .mh-nv-boot > .absolute { justify-content: flex-start; padding-top: 10px; padding-bottom: 10px; }
  .mh-nv-boot > .absolute > * { margin-top: auto; margin-bottom: auto; }
  .mh-nv-boot-series { font-size: 28px; }
  .mh-nv-boot-title { margin-top: 2px; font-size: 13px; }
  .mh-nv-boot .mh-nv-rule { margin: 6px auto; }
  .mh-nv-boot-sub { font-size: 20px; }
  .mh-nv-boot [data-xmas-novel-title] .mh-nv-boot-press { margin-top: 8px; }
  .mh-nv-boot [data-xmas-novel-title] .mh-nv-btn.wide { min-height: 44px; }
  .mh-nv-boot [data-xmas-novel-perfect] { margin-top: 8px; }
}
@media (min-width: 900px) and (min-height: 700px) { .mh-nv-text { font-size: 19px; } .mh-nv-box { min-height: 150px; } }
/* ---- 場面の切り替えと人物の登場の演出(台帳 r1126-094)。暗い側に合わせ、光らせない・跳ねさせない ----
   切り替え(.mh-nv-sw): place=場所が替わる(暗い幕が横に流れて明ける) / time=時間が飛ぶ(暗転して、ゆっくり明ける) /
   past=過去編へ入る(色あせた光がにじんで、古い写真の色になる) / open=章の札のあと・読み始め(黒から明ける)。
   既読・オートは .fast で短く、スキップ中は出さない。札(.mh-nv-place)は場所の名前 */
.mh-nv-sw { position: absolute; inset: 0; z-index: 4; pointer-events: none; }
.mh-nv-sw.place { background: linear-gradient(90deg, transparent 0%, rgba(0,0,0,.85) 14%, #000 26%, #000 100%); animation: mh-nv-sw-wipe 1.15s cubic-bezier(.55,.05,.35,1) both; }
@keyframes mh-nv-sw-wipe { 0% { transform: translateX(-26%); opacity: 1; } 100% { transform: translateX(105%); opacity: 1; } }
.mh-nv-sw.time { background: #000; animation: mh-nv-sw-time 2.1s ease-in both; }
@keyframes mh-nv-sw-time { 0%, 30% { opacity: 1; } 100% { opacity: 0; } }
.mh-nv-sw.open { background: #000; animation: mh-nv-sw-time 1.5s ease-in both; }
.mh-nv-sw.past { background: radial-gradient(80% 70% at 50% 45%, rgba(214,182,128,.55) 0%, rgba(90,60,24,.8) 60%, rgba(12,7,2,1) 100%); animation: mh-nv-sw-past 2.6s ease-out both; }
.mh-nv-sw.past::after { content: ''; position: absolute; inset: 0; background: repeating-linear-gradient(90deg, rgba(0,0,0,.18) 0 1px, transparent 1px 7px); animation: mh-nv-sw-film .18s steps(2) 8; }
@keyframes mh-nv-sw-past { 0% { opacity: 1; filter: blur(10px); } 35% { opacity: .92; filter: blur(4px); } 100% { opacity: 0; filter: none; } }
@keyframes mh-nv-sw-film { 50% { transform: translateX(3px); opacity: .5; } }
.mh-nv-sw.fast { animation-duration: .45s; }
.mh-nv-sw.fast.place { animation-duration: .5s; }
.mh-nv-sw.fast::after { animation: none; }
/* 背景の絵は、替わったときにゆっくり寄る(押し込みすぎない) */
.mh-nv-bg.in-place { animation: mh-nv-bg-push 2.2s ease-out both; }
.mh-nv-bg.in-time, .mh-nv-bg.in-open { animation: mh-nv-bg-push 3s ease-out both; }
.mh-nv-bg.in-past { animation: mh-nv-bg-push 3.4s ease-out both; }
.mh-nv-bg.fast { animation-duration: .5s; }
@keyframes mh-nv-bg-push { from { transform: scale(1.06); } to { transform: none; } }
.mh-nv-place { position: absolute; left: 14px; top: calc(var(--nv-top) + 50px); z-index: 5; pointer-events: none; max-width: calc(100% - 28px);
  padding: 6px 14px 6px 12px; border-left: 2px solid rgba(232,196,106,.8); background: linear-gradient(90deg, rgba(0,0,0,.72), rgba(0,0,0,0));
  color: #e6dcc0; font-size: 14px; font-weight: 800; letter-spacing: .14em; text-shadow: 0 1px 3px #000; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  animation: mh-nv-place 3.2s ease both; }
.mh-nv-place.past { border-left-color: rgba(196,150,90,.85); color: #e2cfa6; }
.mh-nv-place.fast { animation-duration: 1.4s; }
@keyframes mh-nv-place { 0% { opacity: 0; transform: translateX(-12px); } 18% { opacity: 1; transform: none; } 78% { opacity: 1; } 100% { opacity: 0; } }
@media (orientation: portrait) { .mh-nv-place { top: calc(var(--nv-top) + 72px); } }
/* 章の札: 黒から明けて、章の名前が字の間を詰めながら浮かび、線が中から伸び、題がにじみから浮かぶ */
.mh-nv-card.open { animation: mh-nv-fade 1s ease both; background: radial-gradient(110% 70% at 50% 45%, rgba(26,22,40,.92), rgba(1,2,6,.99)); }
.mh-nv-card.open .mh-nv-card-label { animation: mh-nv-card-label 1.6s ease-out both; }
.mh-nv-card.open .mh-nv-rule { animation: mh-nv-card-rule 1.1s ease-out .35s both; }
.mh-nv-card.open .mh-nv-card-title { animation: mh-nv-card-title 1.5s ease-out .6s both; }
.mh-nv-card.open .mh-nv-card-hint { animation: mh-nv-fade .8s ease 1.9s both; }
.mh-nv-card.open .mh-nv-card-ghost { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; overflow: hidden;
  font-size: min(26vw, 220px); font-weight: 900; color: rgba(160,20,30,.08); letter-spacing: -.02em; white-space: nowrap; animation: mh-nv-card-ghost 4s ease-out both; }
.mh-nv-cardtext { position: relative; }
@keyframes mh-nv-card-label { from { opacity: 0; letter-spacing: 1.2em; } to { opacity: 1; letter-spacing: .5em; } }
@keyframes mh-nv-card-rule { from { transform: scaleX(0); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes mh-nv-card-title { 0% { opacity: 0; filter: blur(8px); transform: translateY(8px); } 100% { opacity: 1; filter: none; transform: none; } }
@keyframes mh-nv-card-ghost { from { opacity: 0; transform: scale(1.08); } to { opacity: 1; transform: none; } }
/* 人物の登場: first=その人が初めて出る(影の姿から浮かぶ) / swap=話し手が替わる(少し寄って出る) / face=表情だけ替わる(すっと替わる)。fast は短く */
.mh-nv-fig.enter-first img { animation: mh-nv-enter-first 1.5s ease-out both; }
.mh-nv-fig.enter-swap img { animation: mh-nv-enter-swap .5s cubic-bezier(.2,.7,.3,1) both; }
.mh-nv-fig.enter-face img { animation: mh-nv-enter-face .22s ease both; }
.mh-nv-fig.fast img { animation-duration: .3s; }
@keyframes mh-nv-enter-first {
  0% { opacity: 0; transform: translateY(10px) scale(.985); filter: brightness(0) blur(4px) drop-shadow(0 6px 18px rgba(0,0,0,.6)); }
  40% { opacity: 1; transform: none; filter: brightness(0) blur(1px) drop-shadow(0 0 6px rgba(180,190,220,.35)); }
  100% { opacity: 1; transform: none; filter: brightness(1) blur(0) drop-shadow(0 6px 18px rgba(0,0,0,.6)); } }
@keyframes mh-nv-enter-swap { from { opacity: 0; transform: translateX(-16px) scale(.97); filter: brightness(.7) drop-shadow(0 6px 18px rgba(0,0,0,.6)); } to { opacity: 1; transform: none; filter: brightness(1) drop-shadow(0 6px 18px rgba(0,0,0,.6)); } }
@keyframes mh-nv-enter-face { from { opacity: .55; } to { opacity: 1; } }
/* 初めて出る人の名札: 立ち絵の左上に、金の線が左から伸びてから肩書きと名前が浮かぶ。しばらくして消える */
.mh-nv-intro { position: absolute !important; left: 6%; top: 18%; display: flex; flex-direction: column; align-items: flex-start; gap: 2px; padding: 0 18px 8px 2px; pointer-events: none; z-index: 2;
  animation: mh-nv-intro 3.6s ease both; }
.mh-nv-intro .bar { position: absolute; left: 0; right: 0; bottom: 0; height: 1px; background: linear-gradient(90deg, #e8c46a, rgba(232,196,106,.6) 70%, transparent); transform-origin: left; animation: mh-nv-intro-bar .7s ease-out both; }
.mh-nv-intro .nm { font-size: clamp(24px, 6.4vw, 32px); font-weight: 900; letter-spacing: .16em; line-height: 1.2; color: #f1e6c8; white-space: nowrap; text-shadow: 0 0 12px rgba(0,0,0,.95), 0 2px 3px #000; animation: mh-nv-intro-nm 1.1s ease-out .3s both; }
.mh-nv-intro .role { font-size: 12px; font-weight: 800; letter-spacing: .3em; color: #d2b272; white-space: nowrap; text-shadow: 0 0 8px #000, 0 1px 3px #000; animation: mh-nv-intro-nm .9s ease-out .15s both; }
.mh-nv-intro .nm:has(.mh-nv-rb) { padding-top: .5em; }
.mh-nv-intro .nm .mh-nv-rt { font-size: .42em; letter-spacing: .12em; color: #d2b272; }
.mh-nv-intro.fast { animation-duration: 1.6s; }
.mh-nv-intro.fast .bar, .mh-nv-intro.fast .nm, .mh-nv-intro.fast .role { animation-duration: .3s; animation-delay: 0s; }
@keyframes mh-nv-intro { 0% { opacity: 1; } 82% { opacity: 1; } 100% { opacity: 0; } }
@keyframes mh-nv-intro-bar { from { transform: scaleX(0); } to { transform: none; } }
@keyframes mh-nv-intro-nm { from { opacity: 0; filter: blur(6px); transform: translateX(-10px); } to { opacity: 1; filter: none; transform: none; } }
@media (orientation: landscape) and (max-height: 560px) { .mh-nv-intro { left: 4%; top: 22%; } .mh-nv-intro .nm { font-size: 24px; } }
/* 遺体・倒れた影を見つける行(台帳 r1126-094 追記1): 文のあいだは暗転(dark)、文が出きって一拍おいてから、ゆっくり明ける(show)。影はその下から浮かぶ */
.mh-nv-veil { position: absolute; inset: 0; z-index: 4; pointer-events: none; background: #000; }
.mh-nv-veil.dark { animation: mh-nv-fade .35s ease both; }
.mh-nv-veil.show { animation: mh-nv-veil-lift 1.8s ease-in both; }
.mh-nv-veil.fast.show { animation-duration: .5s; }
@keyframes mh-nv-veil-lift { 0%, 12% { opacity: 1; } 16% { opacity: .55; } 19% { opacity: 1; } 27% { opacity: .7; } 30% { opacity: .96; } 100% { opacity: 0; } }
/* 血を見せない影(白瀬など)は、真っ黒で見えなかった(社長「白瀬の死亡シーンって出てた？」)。冷たい光を当て、縁を白く光らせて形を見せる */
.mh-nv-body.noblood .mh-nv-body-dim { background: radial-gradient(42% 30% at var(--fx, 50%) var(--fy, 74%), rgba(150,180,235,.30), rgba(150,180,235,0) 75%), radial-gradient(120% 90% at 50% 40%, rgba(6,10,34,.35), rgba(0,0,4,.88)) !important; }
.mh-nv-body.noblood .mh-nv-body-lie img { filter: brightness(0) drop-shadow(0 0 1.5px rgba(225,235,255,.95)) drop-shadow(0 0 3px rgba(200,215,250,.6)) drop-shadow(0 0 20px rgba(140,170,230,.55)) !important; }
/* 大事な選択の「選んだ状態」と決定の札(台帳 r1126-113)。光らせすぎず、真鍮の縁と赤い印で示す */
.mh-nv-person[data-pick] { box-shadow: 0 0 0 2px #e8c46a, 0 0 16px rgba(232,196,106,.35); background: rgba(40,30,10,.8); }
.mh-nv-person[data-pick]::after { content: '✓'; position: absolute; top: 2px; left: 4px; width: 18px; height: 18px; border-radius: 50%; background: #b0101a; color: #fff; font-size: 11px; line-height: 18px; text-align: center; }
.mh-nv-clue[data-pick] { box-shadow: 0 0 0 2px #e8c46a, 0 0 16px rgba(232,196,106,.25); }
.mh-nv-choice[data-pick] { box-shadow: 0 0 0 2px #e8c46a, 0 0 18px rgba(232,196,106,.3); background: linear-gradient(180deg, rgba(60,44,14,.95), rgba(24,18,8,.95)); }
.mh-nv-decide { margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(232,196,106,.35); }
.mh-nv-decide-what { margin-bottom: 6px; font-size: 13px; font-weight: 800; color: #f3e3b0; text-align: left; word-break: normal; overflow-wrap: anywhere; }
/* 背の低い横では、窓の全体を1つに流し(人の並び・手がかりが0の高さにつぶれた)、決定の札は下に貼りつける */
@media (orientation: landscape) and (max-height: 560px) {
  .mh-nv-sheet .mh-nv-panel { overflow-y: auto; -webkit-overflow-scrolling: touch; }
  .mh-nv-sheet .mh-nv-panel > .mh-nv-scroll { flex: none; overflow: visible; }
  .mh-nv-decide { position: sticky; bottom: calc(-1 * max(14px, env(safe-area-inset-bottom))); z-index: 2; margin-left: -14px; margin-right: -14px; padding: 8px 14px 10px; background: #0d0807; }
  .mh-nv-decide .mh-nv-btn.wide { min-height: 44px; }
}
.mh-nv-decide .mh-nv-btn:not(:disabled) { background: #8f1d24; color: #fff3e0; box-shadow: 0 0 0 1px #e8c46a; }
/* 人物の並びの置き場(登場人物の行・カーテンコール): 上の帯(ボタンと章の題)と文字の箱のあいだの、まん中(台帳 r1126-094 追記4。上に寄せた枠が章の題の帯にかぶっていた) */
.mh-nv-panelwrap { position: absolute; left: 0; right: 0; top: var(--nv-art-top, calc(var(--nv-top) + 54px)); bottom: var(--nv-art-bottom, 172px); z-index: 5; display: flex; align-items: center; justify-content: center; padding: 0 3vw; pointer-events: none; }
.mh-nv-panelin { width: min(100%, 640px); max-height: 100%; }
.mh-nv-panelbox { border-radius: 16px; padding: 12px 12px 14px; background: radial-gradient(120% 90% at 50% 30%, rgba(14,20,44,.92), rgba(3,5,14,.95)); box-shadow: 0 0 0 1px rgba(232,196,106,.75), 0 18px 40px rgba(0,0,0,.6); }
.mh-nv-panelhead { text-align: center; font-size: 17px; font-weight: 900; letter-spacing: .5em; padding-left: .5em; }
.mh-nv-panelrule { height: 1px; margin: 8px auto 10px; width: 70%; background: linear-gradient(90deg, transparent, #e8c46a, transparent); }
.mh-nv-cast.big .mh-nv-person { font-size: 11px; }
.mh-nv-panelbox:has(.mh-nv-cast[data-mourn]) { box-shadow: 0 0 0 1px rgba(110,16,24,.8), 0 18px 40px rgba(0,0,0,.7); background: radial-gradient(120% 90% at 50% 30%, rgba(14,14,22,.94), rgba(2,2,6,.97)); }
.mh-nv-panelbox:has(.mh-nv-cast[data-mourn]) .mh-nv-panelhead { color: #cfc6b4; text-shadow: 0 2px 2px rgba(0,0,0,.7); }
.mh-nv-panelbox:has(.mh-nv-cast[data-mourn]) .mh-nv-panelrule { background: linear-gradient(90deg, transparent, rgba(140,20,28,.9), transparent); }
@media (orientation: portrait) {
  .mh-nv-cast.big { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
  .mh-nv-cast.big .mh-nv-person { font-size: 12px; padding: 5px 3px 6px; }
}
@media (orientation: landscape) and (max-height: 560px) { .mh-nv-panelwrap { padding: 0 2vw; } .mh-nv-panelin { width: min(100%, 760px); } .mh-nv-panelbox { padding: 8px 10px 10px; } .mh-nv-panelhead { font-size: 14px; } .mh-nv-panelrule { margin: 5px auto 7px; } }
/* 紹介の動き: 枠が暗がりから開き → 見出しの字の間が詰まり → 1人ずつ(0.16秒おき)影の姿から色が戻って名前と入る → そろったら全員に金の光が1度走る */
.mh-nv-panelbox.intro { animation: mh-nv-panel-open .7s ease-out both; }
.mh-nv-panelbox.intro .mh-nv-panelhead { animation: mh-nv-card-label 1.1s ease-out both; }
.mh-nv-panelbox.intro .mh-nv-panelrule { animation: mh-nv-card-rule .9s ease-out .25s both; }
.mh-nv-panelbox.intro .mh-nv-person { animation: mh-nv-cast-in .75s cubic-bezier(.2,.7,.3,1) calc(.55s + var(--i, 0) * .16s) both, mh-nv-cast-glow 1.2s ease-out 2.75s both; }
.mh-nv-panelbox.intro .mh-nv-person:not([data-st]) .ph img { animation: mh-nv-cast-face .75s ease-out calc(.55s + var(--i, 0) * .16s) both; }
.mh-nv-panelbox.intro.fast .mh-nv-person { animation: mh-nv-cast-in .3s ease-out calc(.1s + var(--i, 0) * .04s) both, mh-nv-cast-glow .8s ease-out .7s both; }
.mh-nv-panelbox.intro.fast .mh-nv-person:not([data-st]) .ph img { animation: mh-nv-cast-face .3s ease-out calc(.1s + var(--i, 0) * .04s) both; }
.mh-nv-panelbox.intro.fast, .mh-nv-panelbox.intro.fast .mh-nv-panelhead, .mh-nv-panelbox.intro.fast .mh-nv-panelrule { animation-duration: .3s; animation-delay: 0s; }
.mh-nv-panelbox.intro.done, .mh-nv-panelbox.intro.done *, .mh-nv-panelbox.intro.done .mh-nv-person .ph img { animation: none !important; }
@keyframes mh-nv-panel-open { from { opacity: 0; transform: scale(.96); filter: brightness(.3); } to { opacity: 1; transform: none; filter: none; } }
@keyframes mh-nv-cast-in { 0% { opacity: 0; transform: translateY(12px) scale(.94); } 60% { opacity: 1; } 100% { opacity: 1; transform: none; } }
@keyframes mh-nv-cast-face { 0% { filter: brightness(0) blur(3px); } 45% { filter: brightness(0) blur(0); } 100% { filter: none; } }
@keyframes mh-nv-cast-glow { 0% { box-shadow: 0 0 0 1px rgba(232,196,106,.3); } 35% { box-shadow: 0 0 0 1px rgba(232,196,106,.95), 0 0 14px rgba(232,196,106,.35); } 100% { box-shadow: 0 0 0 1px rgba(232,196,106,.3); } }
@media (prefers-reduced-motion: reduce) {
  .mh-nv-panelbox.intro, .mh-nv-panelbox.intro * { animation: none !important; }
  .mh-nv-veil { animation-duration: .01s !important; }
  .mh-nv-sw, .mh-nv-sw::after, .mh-nv-bg.in-place, .mh-nv-bg.in-time, .mh-nv-bg.in-open, .mh-nv-bg.in-past, .mh-nv-card.open *, .mh-nv-fig.enter-first img, .mh-nv-fig.enter-swap img, .mh-nv-fig.enter-face img, .mh-nv-intro, .mh-nv-intro * { animation-duration: .01s !important; animation-delay: 0s !important; }
}
@media (prefers-reduced-motion: reduce) { .mh-nv-snow, .mh-nv-next, .mh-nv-shake, .mh-nv-get, .mh-nv-fig img { animation: none !important; } }

/* ===================== ホラーの見た目(台帳 r1126-112 追記3・社長が選んだホラー案 #8082) =====================
   墨の黒・暗い紙・にじむ暗い赤・ちらつき・傷んだ紙・ゆっくり寄る黒いサンタの影。字の大きさ・押せる大きさは変えない(色・縁・背景・動きだけ)。
   明るく光らせない(r1126-093 追記1)。動きを減らす設定では、ちらつき・影の寄り・垂れる赤・闇の息・ざらつきの動きを止める */
.mh-nv { --hr-ink: #030304; --hr-paper: #120e0b; --hr-paper2: #18120f; --hr-bone: #e2d9c4; --hr-bone2: #a59c87; --hr-red: #6d0b12; --hr-red2: #a3161f; background: var(--hr-ink); }
.mh-nv::before { content: ''; position: absolute; inset: -3%; z-index: 30; pointer-events: none; opacity: .14;
  /* 最大移動幅2.4%。余白10%→3%。原点を親の-7%だけ補正し、移動率は120/106倍。 */
  background-position: calc((-100% - 160px) * 7 / 106) calc((-100% - 160px) * 7 / 106);
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2'/></filter><rect width='160' height='160' filter='url(%23n)'/></svg>");
  animation: mh-hr-grain .45s steps(3) infinite; }
@keyframes mh-hr-grain { 33% { transform: translate(-2.264151%, 1.132075%); } 66% { transform: translate(1.132075%, -2.264151%); } }
.mh-nv-stage::after { content: ''; position: absolute; inset: 0; z-index: 3; pointer-events: none;
  background: linear-gradient(180deg, rgba(0,0,0,.5), transparent 28%, transparent 62%, rgba(0,0,0,.6)), radial-gradient(40% 25% at 0% 0%, rgba(110,8,14,.30), transparent 70%), radial-gradient(45% 30% at 100% 100%, rgba(110,8,14,.26), transparent 70%);
  animation: mh-hr-breathe 7s ease-in-out infinite; }
@keyframes mh-hr-breathe { 50% { opacity: .7; } }
.mh-nv-bg { filter: saturate(.45) brightness(.62) contrast(1.1) sepia(.18); }
.mh-nv-bg[data-xmas-novel-bg="past"] { filter: sepia(.85) saturate(.55) contrast(.92) brightness(.72); }
.mh-nv-bg::after { background: linear-gradient(180deg, transparent 50%, rgba(0,0,0,.55) 100%), radial-gradient(120% 85% at 50% 40%, transparent 34%, rgba(0,0,0,.86) 100%); }
/* 字の色: 金 → 古い紙の白、にじむ暗い赤 */
.mh-nv-gold { color: var(--hr-bone); text-shadow: 0 0 1px rgba(163,22,31,.85), 0 2px 6px rgba(109,11,18,.8), 1px 0 0 rgba(109,11,18,.55); }
.mh-nv-red { color: #c7323b; text-shadow: 0 0 1px rgba(80,0,6,.9), 0 2px 8px rgba(109,11,18,.85); }
.mh-nv-rule { background: linear-gradient(90deg, transparent, var(--hr-red2), transparent); }
.mh-hr-flick { animation: mh-hr-flick 5s steps(1) infinite; }
@keyframes mh-hr-flick { 0%, 88%, 92%, 100% { opacity: 1; } 89% { opacity: .35; } 90% { opacity: .9; } 91% { opacity: .2; } }
/* 傷んだ紙(しみ)・欠けた縁 */
.mh-hr-stain { background-image: radial-gradient(18% 12% at 22% 30%, rgba(70,20,12,.38), transparent 70%), radial-gradient(10% 7% at 80% 64%, rgba(60,16,10,.42), transparent 70%), radial-gradient(28% 16% at 60% 90%, rgba(20,10,6,.5), transparent 70%); }
.mh-hr-torn { clip-path: polygon(0 3%, 6% 0, 14% 2%, 23% 0, 31% 1.5%, 44% 0, 52% 2%, 63% .5%, 74% 2.5%, 86% 0, 94% 1.5%, 100% 0, 100% 97%, 93% 100%, 81% 98%, 70% 100%, 57% 98.5%, 45% 100%, 33% 98%, 20% 100%, 9% 98.5%, 0 100%); }
.mh-hr-drip { position: absolute; width: 3px; background: linear-gradient(180deg, var(--hr-red), #3a0508); border-radius: 0 0 3px 3px; transform-origin: top; pointer-events: none; animation: mh-hr-drip 5s ease-in infinite; }
@keyframes mh-hr-drip { 0%, 30% { transform: scaleY(.2); } 100% { transform: scaleY(1); } }
/* ゆっくり寄る黒いサンタの影(レイドのボスの絵を黒く塗る。目だけ暗い赤) */
.mh-hr-stalker { position: absolute; pointer-events: none; z-index: 0; }
.mh-hr-stalker img { width: 100%; display: block; opacity: .7; filter: brightness(0) drop-shadow(0 0 2px rgba(130,12,20,.75)) drop-shadow(0 0 18px rgba(90,6,12,.5)); }
.mh-hr-stalker { animation: mh-hr-creep 14s ease-in-out infinite alternate; }
.mh-hr-stalker .eye { position: absolute; top: 34.5%; width: 3.2%; height: 1.4%; border-radius: 50%; background: #7a0d14; box-shadow: 0 0 6px 2px rgba(122,13,20,.55); animation: mh-hr-blink 6s steps(1) infinite; }
@keyframes mh-hr-creep { from { transform: translateX(-10px) scale(.97); } to { transform: translateX(6px) scale(1.03); } }
@keyframes mh-hr-blink { 0%, 93%, 100% { opacity: 1; } 94%, 96% { opacity: 0; } }
/* 上の帯のボタン */
.mh-nv-btn { color: var(--hr-bone); background: rgba(6,4,4,.82); box-shadow: 0 0 0 1px rgba(109,11,18,.75); }
.mh-nv-btn[data-on] { background: var(--hr-red); color: var(--hr-bone); }
/* 章の題: 暗い背景や影絵に埋もれて読めなかった(総点検 AT-2611E-136・350・372・429)。明るい骨色・13px・濃い影で縁どる */
.mh-nv-where { color: var(--hr-bone); font-size: 13px; font-weight: 700; text-shadow: 0 0 3px #000, 0 0 6px #000, 0 1px 2px #000, 0 0 12px rgba(0,0,0,.9); }
/* 文字の窓: 墨の黒、上だけ暗い赤の細い線。名札は左に赤い刻み */
.mh-nv-box { border-radius: 4px; background: linear-gradient(180deg, rgba(16,11,10,.95), rgba(4,3,3,.97));
  box-shadow: 0 -1px 0 rgba(109,11,18,.95), inset 0 1px 0 rgba(0,0,0,.6), 0 3px 0 -2px rgba(109,11,18,.35), 0 18px 40px rgba(0,0,0,.75); }
.mh-nv-box::before { content: ''; position: absolute; inset: 0; pointer-events: none; border-radius: inherit; background-image: radial-gradient(18% 30% at 82% 70%, rgba(60,16,10,.28), transparent 70%), radial-gradient(12% 40% at 10% 20%, rgba(40,12,8,.3), transparent 70%); }
.mh-nv-name { border-radius: 2px; background: #120d0b; color: var(--hr-bone); box-shadow: 0 0 0 1px rgba(109,11,18,.9); padding-left: 20px; }
.mh-nv-name::before { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 5px; background: var(--hr-red2); }
.mh-nv-name::after { content: ''; position: absolute; left: 7px; top: 100%; width: 3px; height: 16px; background: linear-gradient(180deg, var(--hr-red), #3a0508); border-radius: 0 0 3px 3px; transform-origin: top; animation: mh-hr-drip 5s ease-in infinite; }
.mh-nv-text, .mh-nv-text.say .mh-nv-say-lead.only { color: var(--hr-bone); }
.mh-nv-text.band { color: #c8bfab; }
.mh-nv-text.say .mh-nv-say-lead { color: var(--hr-bone2); }
.mh-nv-se-sound { color: var(--hr-bone); text-shadow: 0 0 1px rgba(163,22,31,.85), 0 2px 8px rgba(109,11,18,.8); }
.mh-nv-se-note { color: var(--hr-bone2); }
.mh-nv-next { border-top-color: var(--hr-red2); animation: mh-nv-bob 1s ease-in-out infinite, mh-hr-flick 2.2s steps(1) infinite; }
.mh-nv-place { border-left-color: var(--hr-red2); color: var(--hr-bone2); }
/* 選ぶ窓(行動・突きつけ・名指し): 墨の板。札は左に赤い線と欠けた縁 */
.mh-nv-sheet { background: rgba(2,1,1,.74); }
/* 選択肢・推理の窓の暗い幕は、上の帯の下から(影や幕がボタンを暗くしない・台帳 r1129) */
.mh-nv-sheet.q { top: calc(var(--nv-art-top, 8px) - 8px); padding-top: 0; }
.mh-nv-panel { position: relative; background: linear-gradient(180deg, #120d0b, #060404); box-shadow: 0 0 0 1px rgba(109,11,18,.85), 0 -10px 40px rgba(0,0,0,.6); }
.mh-nv-panel > * { position: relative; z-index: 1; }
.mh-nv-choice { border-radius: 3px; color: var(--hr-bone); background: linear-gradient(180deg, #19120f, #0b0807); box-shadow: inset 3px 0 0 var(--hr-red2), 0 0 0 1px rgba(109,11,18,.55), 0 6px 16px rgba(0,0,0,.5); }
.mh-nv-choice[data-pick] { background: linear-gradient(180deg, #2a0d0f, #120506); box-shadow: inset 3px 0 0 var(--hr-red2), 0 0 0 2px var(--hr-red2), inset 0 0 24px rgba(109,11,18,.4); }
.mh-nv-clue { border-radius: 3px; background: rgba(14,9,8,.85); box-shadow: inset 3px 0 0 var(--hr-red), 0 0 0 1px rgba(109,11,18,.45); }
.mh-nv-clue[data-pick] { box-shadow: inset 3px 0 0 var(--hr-red2), 0 0 0 2px var(--hr-red2); }
.mh-nv-person { background: rgba(14,9,8,.8); box-shadow: 0 0 0 1px rgba(109,11,18,.45); }
.mh-nv-person .ph img { filter: saturate(.6) contrast(1.05) brightness(.9) sepia(.12); }
.mh-nv-person[data-pick] { background: rgba(48,8,12,.9); box-shadow: 0 0 0 2px var(--hr-red2), inset 0 0 16px rgba(109,11,18,.45); }
.mh-nv-decide { border-top-color: rgba(109,11,18,.6); }
.mh-nv-decide-what { color: var(--hr-bone); }
.mh-nv-decide .mh-nv-btn:not(:disabled) { background: var(--hr-red); color: var(--hr-bone); box-shadow: 0 0 0 1px var(--hr-red2); }
.mh-nv-q { background: rgba(70,6,12,.4) !important; box-shadow: 0 0 0 1px rgba(163,22,31,.7) !important; }
.mh-nv-qtag { display: inline-block; margin-bottom: 4px; padding: 1px 8px; font-size: 11px; letter-spacing: .3em; color: var(--hr-bone); background: var(--hr-red); }
.mh-nv-get { background: linear-gradient(180deg, #19110e, #080505); box-shadow: 0 0 0 1px var(--hr-red2), 0 14px 34px rgba(0,0,0,.6); }
/* 人物紹介 */
.mh-nv-panelbox { background: radial-gradient(120% 90% at 50% 30%, rgba(20,12,10,.94), rgba(3,2,2,.96)); box-shadow: 0 0 0 1px rgba(109,11,18,.8), 0 18px 40px rgba(0,0,0,.65); }
.mh-nv-panelrule { background: linear-gradient(90deg, transparent, var(--hr-red2), transparent); }
@keyframes mh-nv-cast-glow { 0% { box-shadow: 0 0 0 1px rgba(109,11,18,.45); } 35% { box-shadow: 0 0 0 1px rgba(163,22,31,.95), inset 0 0 14px rgba(109,11,18,.5); } 100% { box-shadow: 0 0 0 1px rgba(109,11,18,.45); } }
/* 章の札・題の札 */
.mh-nv-card { background: radial-gradient(90% 60% at 50% 45%, rgba(24,10,10,.95), rgba(2,1,1,.995)); }
.mh-nv-card.open { background: radial-gradient(90% 60% at 50% 45%, rgba(24,10,10,.95), rgba(2,1,1,.995)); }
.mh-nv-card.open .mh-nv-card-ghost { color: rgba(109,11,18,.16); filter: blur(1px); }
[data-xmas-novel-title] > *:not(.mh-hr-stalker) { position: relative; z-index: 1; }
/* 名前を伏せた声(？？？): 影は出さず、名札を暗い赤ににじませて小さく震わせる(笑い声のときだけ揺れを強く) */
.mh-nv-name[data-xmas-novel-unknown] { color: #e9b3b3; box-shadow: 0 0 0 1px rgba(150,14,24,.95), 0 0 14px rgba(150,14,24,.45); animation: mh-nv-unknown 2.6s ease-in-out infinite; }
/* 〔白い静寂〕(2026-12-02・亡霊ルート): 暗転ではなく雪の白。絵と背景を覆い、文字の窓(z 5)と上の帯は上に残る。次の行でゆっくり戻る */
.mh-nv-snowwhite { position: absolute; inset: 0; z-index: 4; pointer-events: none; background: radial-gradient(ellipse at 50% 42%, #ffffff 0%, #f3f6fa 52%, #dfe6ef 100%); animation: mh-nv-snowwhite-in .9s ease-out both; }
.mh-nv-snowwhite.out { animation: mh-nv-snowwhite-out 1.5s ease-in both; }
.mh-nv-snowwhite.fast { animation-duration: .2s; }
@keyframes mh-nv-snowwhite-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes mh-nv-snowwhite-out { from { opacity: 1; } to { opacity: 0; } }
/* 主人公が替わる行の名札: 前の名前が霜になって溶け、新しい名前が白から浮かぶ。〔間〕(1秒)の白が戻る間に替わりきり、台詞は新しい名前で出る */
.mh-nv-name.mh-nv-povswap { overflow: hidden; }
.mh-nv-povswap .from { position: absolute; left: 20px; top: 3px; white-space: nowrap; animation: mh-nv-pov-from 1.3s ease-in both; }
.mh-nv-povswap .to { display: inline-block; animation: mh-nv-pov-to 1.3s ease-out both; }
@keyframes mh-nv-pov-from { 0%, 25% { opacity: 1; filter: none; letter-spacing: .08em; color: inherit; } 75% { opacity: .5; filter: blur(2px); letter-spacing: .3em; color: #eef4fb; } 100% { opacity: 0; filter: blur(4px); letter-spacing: .4em; color: #fff; } }
@keyframes mh-nv-pov-to { 0%, 55% { opacity: 0; filter: blur(4px); color: #fff; } 100% { opacity: 1; filter: none; } }
/* 主人公が替わっている間: 名札の刻みと選択肢の枠を、その人の色に(きゅうこ = 雪の青) */
.mh-nv[data-xmas-novel-pov='kyuko'] { --nv-pov: #8fc4e8; }
.mh-nv[data-xmas-novel-pov] .mh-nv-name::before { background: var(--nv-pov); }
.mh-nv[data-xmas-novel-pov] .mh-nv-q { background: rgba(14,40,64,.45) !important; box-shadow: 0 0 0 1px var(--nv-pov) !important; }
.mh-nv-name[data-xmas-novel-unknown='laugh'] { animation: mh-nv-tx-fear .16s steps(2) 8; }
/* 名前を伏せた声の影: 話す間だけ輪郭がにじんで息づく・画面の端が暗く寄る(誰の声かは見せない) */
.mh-nv-fig.voice .mh-nv-boss { animation: mh-nv-voice 3.4s ease-in-out infinite; }
.mh-nv-fig.voice.laugh .mh-nv-boss { animation: mh-nv-laugh .25s ease-in-out 6, mh-nv-voice 3.4s ease-in-out infinite; }
@keyframes mh-nv-voice { 0%, 100% { filter: blur(0); opacity: .92; transform: scale(1); } 50% { filter: blur(1.4px); opacity: 1; transform: scale(1.012); } }
.mh-nv-voice-vig { position: absolute; inset: 0; pointer-events: none; z-index: 1; background: radial-gradient(ellipse 75% 65% at 50% 45%, transparent 55%, rgba(4,2,4,.55) 100%); animation: mh-nv-vig-in .9s ease-out both; }
@keyframes mh-nv-vig-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes mh-nv-unknown { 0%, 100% { opacity: 1; } 47% { opacity: .78; } 50% { opacity: 1; transform: translateX(.6px); } 53% { transform: none; } }
/* エンドの札: 上から赤が垂れ、斜めの「記録終了」の判 */
.mh-nv-card:has(.mh-nv-gameover) { background: radial-gradient(90% 60% at 50% 40%, rgba(40,4,6,.95), rgba(2,1,1,.995)); }
.mh-nv-card[data-xmas-novel-card="ending"] { background: radial-gradient(90% 60% at 50% 40%, rgba(34,4,6,.95), rgba(2,1,1,.995)); }
.mh-hr-stamp { display: inline-block; margin-bottom: 14px; padding: 4px 14px; border: 3px solid var(--hr-red); color: var(--hr-red2); font-size: 20px; font-weight: 900; letter-spacing: .3em; transform: rotate(-6deg); filter: blur(.3px); animation: mh-hr-stamp .5s cubic-bezier(.2,1.6,.4,1) .2s both; }
@keyframes mh-hr-stamp { from { opacity: 0; transform: rotate(-6deg) scale(1.8); } to { opacity: .92; transform: rotate(-6deg) scale(1); } }
.mh-nv-gameover-title { color: #b8121f; text-shadow: 0 0 1px rgba(60,0,4,.9), 0 3px 10px rgba(109,11,18,.85), 2px 0 rgba(120,0,0,.5); }
.mh-hr-drips { position: absolute; left: 0; right: 0; top: 0; height: 0; pointer-events: none; }
/* 起動画面: 傷んだ事件ファイルの表紙と、番号つきの目次 */
.mh-nv-boot { background: radial-gradient(90% 60% at 50% 30%, #1a1310, #030304 70%); }
.mh-hr-folder { position: relative; padding: 30px 22px 24px; text-align: left; background: linear-gradient(180deg, #1a1410, #0e0b09); box-shadow: 0 0 0 1px rgba(109,11,18,.55), 0 30px 60px rgba(0,0,0,.6), inset 0 0 60px rgba(0,0,0,.5); }
.mh-hr-tab { display: inline-block; margin-bottom: -1px; padding: 4px 12px; font-size: 11px; letter-spacing: .3em; color: var(--hr-bone2); background: #18120f; box-shadow: 0 0 0 1px rgba(109,11,18,.55); }
.mh-hr-seal { position: absolute; right: 14px; bottom: 12px; width: 64px; height: 64px; border: 3px double var(--hr-red); border-radius: 50%; display: grid; place-items: center; color: var(--hr-red2); font-size: 15px; font-weight: 900; letter-spacing: .1em; transform: rotate(-12deg); opacity: .5; filter: blur(.5px); pointer-events: none; -webkit-mask-image: repeating-linear-gradient(115deg, #000 0 5px, rgba(0,0,0,.45) 5px 7px); mask-image: repeating-linear-gradient(115deg, #000 0 5px, rgba(0,0,0,.45) 5px 7px); } /* かすれた判子(押せない飾り・総点検 AT-2611E-345) */
.mh-nv-boot .mh-nv-boot-series { color: var(--hr-bone); text-shadow: 0 0 1px rgba(163,22,31,.85), 0 2px 6px rgba(109,11,18,.8), 1px 0 0 rgba(109,11,18,.55); letter-spacing: .04em; }
.mh-nv-boot .mh-nv-boot-title { color: var(--hr-bone2); }
.mh-nv-boot .mh-nv-boot-sub { color: var(--hr-bone); text-shadow: 0 2px 6px rgba(109,11,18,.7); letter-spacing: .12em; }
.mh-nv-boot .mh-nv-rule { margin-left: 0; background: linear-gradient(90deg, var(--hr-red2), transparent); }
.mh-nv-boot-btn { justify-content: flex-start; gap: 12px; border-radius: 2px; color: var(--hr-bone); background: transparent; box-shadow: none; border-bottom: 1px solid rgba(109,11,18,.45); }
.mh-nv-boot-btn .no { width: 18px; color: var(--hr-red2); font-size: 13px; }
.mh-nv-boot-btn .lead { flex: 1; align-self: center; border-bottom: 1px dotted rgba(165,156,135,.35); }
.mh-nv-boot-btn .cnt { font-size: 12px; color: var(--hr-bone2); }
/* 遺された影: 新しく見た死があるとき、ふちが一度だけ赤く灯る(r1126-115 追記34)。動きを減らす設定では灯ったまま止める */
.mh-nv-boot-btn[data-glow] { animation: mh-nv-deaths-glow 2.4s ease-out 1 both; }
@keyframes mh-nv-deaths-glow { 0% { box-shadow: 0 0 0 1.5px rgba(163,22,31,0); } 35% { box-shadow: 0 0 0 1.5px rgba(163,22,31,.95), 0 0 16px rgba(163,22,31,.55); } 100% { box-shadow: 0 0 0 1px rgba(163,22,31,.6), 0 0 6px rgba(163,22,31,.25); } }
@media (prefers-reduced-motion: reduce) { .mh-nv-boot-btn[data-glow] { animation: none; box-shadow: 0 0 0 1px rgba(163,22,31,.6); } }
/* 綴じた結末の背表紙(見た分だけ下から赤く染まる)と、一発で解いた鍵の印(r1126-112 追記5) */
.mh-nv-spine { position: relative; flex: none; width: 15px; height: 34px; border-radius: 1px 1px 0 0; overflow: hidden; background: linear-gradient(90deg, #2a221c, #3a2f26 45%, #221b16); box-shadow: 0 0 0 1px rgba(165,156,135,.35), 2px 2px 4px rgba(0,0,0,.6); }
.mh-nv-spine .ink { position: absolute; left: 0; right: 0; bottom: 0; background: linear-gradient(180deg, rgba(163,22,31,.75), var(--hr-red) 40%, #3a0508); box-shadow: 0 -2px 4px rgba(163,22,31,.45); }
.mh-nv-spine .band { position: absolute; left: 0; right: 0; height: 1px; background: rgba(226,217,196,.35); }
.mh-nv-spine .b1 { top: 5px; } .mh-nv-spine .b2 { bottom: 5px; }
.mh-nv-keys { display: inline-flex; flex-direction: column; gap: 4px; }
.mh-nv-keys .row { display: inline-flex; gap: 8px; }
.mh-nv-keys .lbl { font-size: 12px; letter-spacing: .15em; color: var(--hr-bone2); }
.mh-nv-keys .lbl .cnt { color: var(--hr-bone); font-weight: 900; letter-spacing: .05em; }
.mh-nv-marks-btn { display: flex; flex-direction: column; align-items: flex-start; width: 100%; padding: 8px 10px; text-align: left; background: rgba(0,0,0,.35); box-shadow: 0 0 0 1px rgba(109,11,18,.45); border-radius: 2px; }
.mh-nv-marks-more { margin-top: 6px; align-self: flex-end; font-size: 12px; color: var(--hr-red2); text-decoration: underline; text-underline-offset: 3px; }
.mh-nv-marks-note { margin-top: 6px; padding: 8px 10px; font-size: 12px; line-height: 1.7; color: var(--hr-bone); background: rgba(0,0,0,.6); box-shadow: 0 0 0 1px rgba(200,180,130,.35); }
.mh-nv-bm-book { padding: 8px 10px; background: rgba(0,0,0,.35); box-shadow: 0 0 0 1px rgba(109,11,18,.45); border-radius: 2px; }
.mh-nv-bm-slot { display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 6px 2px 5px; background: rgba(0,0,0,.3); box-shadow: 0 0 0 1px rgba(200,180,130,.18); border-radius: 2px; }
.mh-nv-bm-slot[data-picked] { box-shadow: 0 0 0 1.5px var(--hr-red2); }
.mh-nv-bm-slot .nm { font-size: 11px; line-height: 1.2; color: #7d776c; }
.mh-nv-bm-slot[data-on] .nm { color: var(--hr-bone); }
.mh-nv-bm-slot .st { font-size: 10px; color: #6f695f; }
.mh-nv-bm-slot[data-on] .st { color: #c9b98f; }
.mh-nv-bm-rib { display: block; clip-path: polygon(0 0,100% 0,100% 100%,50% 82%,0 100%); }
.mh-nv-bm-rib:not([data-on]) { opacity: .7; }
.mh-nv-key { stroke: rgba(165,156,135,.38); }
.mh-nv-key.lit { stroke: #f0dcae; filter: drop-shadow(0 0 3px rgba(240,200,120,.75)) drop-shadow(0 0 6px rgba(163,22,31,.6)); }
.mh-nv-boot-btn:disabled { opacity: .55; }
.mh-nv-boot-btn.primary { min-height: 52px; font-size: 18px; font-weight: 900; color: #fff4e6; background: linear-gradient(90deg, rgba(155,28,40,.85), rgba(109,11,18,.55)); box-shadow: 0 0 0 1px rgba(226,140,120,.75), 0 0 14px rgba(155,28,40,.45); border-bottom: 0; }
.mh-nv-boot-btn.primary .no { color: #fff4e6; }
.mh-nv-boot-btn.primary .lead { border-bottom-color: rgba(255,244,230,.4); }
.mh-nv-boot-btn [data-xmas-novel-off-hint] { font-size: 11px; letter-spacing: 0; white-space: nowrap; }
.mh-nv-boot-press { color: var(--hr-bone2); }
.mh-hr-scratch { position: absolute; height: 1px; pointer-events: none; background: linear-gradient(90deg, transparent, rgba(226,217,196,.22), transparent); }
.mh-nv .overflow-y-auto, .mh-nv-scroll, .mh-nv-card { overflow-x: hidden; } /* 影がはみ出して横に動くのを止める */
.mh-nv-boot-stalker { left: 38%; top: 30%; width: min(90vw, 420px); }
@media (orientation: landscape) and (max-height: 560px) {
  .mh-hr-folder { padding: 14px 16px 14px; }
  .mh-hr-seal { width: 48px; height: 48px; font-size: 12px; }
  .mh-nv-boot-stalker { left: -6%; top: 34%; width: min(34vw, 260px); opacity: .7; }
  /* 横では表紙(左)と目次(右)の2列にする。縦積みだと「人物調書」から下と鍵の欄が画面の外に出て、続きがあるとも分からなかった
     (総点検 AT-2611E-130・340)。右上の音と閉じるに目次がかぶらないよう、右に 120px あける */
  .mh-nv-boot [data-xmas-novel-title] { max-width: min(calc(100% - 120px), 720px); margin-left: 0; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    grid-template-areas: "tab sel" "folder list" "keys list" "rib list"; grid-template-rows: auto auto auto 1fr; column-gap: 24px; align-items: start; }
  .mh-nv-boot [data-xmas-novel-title] > .mh-hr-tab { grid-area: tab; justify-self: start; }
  .mh-nv-boot [data-xmas-novel-title] > .mh-hr-folder { grid-area: folder; }
  .mh-nv-boot [data-xmas-novel-title] > .mh-nv-boot-press { grid-area: sel; margin-top: 0; align-self: end; }
  /* 目次は右上の音と閉じる(上から約60px)の下から始める。項目名は折らず、狭いときは右の添え書きのほうを折る(568幅で「館/の/間/取/り」と縦に折れた・2026-12-09 点検) */
  .mh-nv-boot [data-xmas-novel-title] > [data-xmas-novel-menu-list] { grid-area: list; margin-top: 56px; }
  .mh-nv-boot [data-xmas-novel-menu-list] .mh-nv-boot-btn > span:nth-child(2) { white-space: nowrap; flex-shrink: 0; }
  .mh-nv-boot [data-xmas-novel-menu-list] .mh-nv-boot-btn > .cnt { min-width: 0; text-align: right; line-height: 1.3; }
  .mh-nv-boot [data-xmas-novel-title] > [data-xmas-novel-menu-list] > * + * { margin-top: 4px !important; }
  /* 鍵の欄は [data-xmas-novel-marks]、栞帳は [data-xmas-novel-bookmarks] に替わっていて、ここの指定が当たらず先頭の段へ入り、
     横で開くと題と「はじめから」が画面の下の外へ押し出されていた(2026-12-09 点検)。今の印も同じ場所へ置く */
  .mh-nv-boot [data-xmas-novel-title] > [data-xmas-novel-perfect], .mh-nv-boot [data-xmas-novel-title] > [data-xmas-novel-marks] { grid-area: keys; }
  .mh-nv-boot [data-xmas-novel-title] > [data-xmas-novel-ribbons], .mh-nv-boot [data-xmas-novel-title] > [data-xmas-novel-bookmarks] { grid-area: rib; }
}
@media (orientation: landscape) and (max-height: 420px) {
  .mh-hr-tab { display: none; }
  .mh-hr-folder { padding: 8px 14px 8px; }
  .mh-hr-seal { width: 40px; height: 40px; font-size: 11px; right: 10px; bottom: 8px; }
  .mh-nv-boot .mh-nv-boot-press { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .mh-nv::before, .mh-nv-stage::after, .mh-hr-flick, .mh-hr-drip, .mh-hr-stalker, .mh-hr-stalker .eye, .mh-nv-name::after, .mh-hr-stamp, .mh-nv-name[data-xmas-novel-unknown], .mh-nv-fig.voice .mh-nv-boss, .mh-nv-voice-vig { animation: none !important; }
  .mh-nv-next { animation: none !important; }
}
/* ---- 文字の出方(台帳 r1126-115 追記10②): 古い事件ファイルの墨が、紙ににじんで浮かぶように1字ずつ ----
   出たばかりの字(.mh-nv-ink)だけ、にじみから浮かぶ。字送りの速さは今のまま。押したら全部出る(にじみも止まる) */
.mh-nv-ink { animation: mh-nv-ink .3s ease-out backwards; }
@keyframes mh-nv-ink { 0% { opacity: 0; text-shadow: 0 0 .45em currentColor, 0 0 .9em rgba(109,11,18,.85); } 55% { opacity: .9; } 100% { opacity: 1; } }
/* 驚き: 出だしで字がぐっと大きく寄り、白く光って戻る */
.mh-nv-text[data-tx='shock'] { transform-origin: 12% 60%; animation: mh-nv-tx-shock .46s cubic-bezier(.2,1.6,.4,1) both; font-weight: 800; }
.mh-nv-text[data-tx='shock'] .mh-nv-ink { animation-name: mh-nv-ink-shock; animation-duration: .26s; }
@keyframes mh-nv-tx-shock { 0% { transform: scale(1.16); } 100% { transform: none; } }
@keyframes mh-nv-ink-shock { 0% { opacity: 0; text-shadow: 0 0 .5em #fff, 0 0 1em rgba(255,240,220,.8); } 100% { opacity: 1; } }
/* 恐怖: 字が出ているあいだ小さく震え、赤い影がずれて重なる */
.mh-nv-text[data-tx='fear'] { text-shadow: .06em 0 0 rgba(163,22,31,.42), -.04em 0 0 rgba(40,50,80,.35); }
.mh-nv-text[data-tx='fear'][data-typing] { animation: mh-nv-tx-fear .13s steps(2) infinite; }
.mh-nv-text[data-tx='fear'] .mh-nv-ink { animation-name: mh-nv-ink-fear; animation-duration: .42s; }
@keyframes mh-nv-tx-fear { 0% { transform: translate(.6px, -.4px); } 50% { transform: translate(-.6px, .5px); } 100% { transform: translate(.3px, .3px); } }
@keyframes mh-nv-ink-fear { 0% { opacity: 0; text-shadow: 0 0 .5em rgba(163,22,31,.95); } 40% { opacity: .55; } 100% { opacity: 1; } }
/* 囁き: 色を落として、霧から浮かぶように遅れてにじむ */
.mh-nv-text[data-tx='whisper'], .mh-nv-text.say[data-tx='whisper'] .mh-nv-say-lead.only { color: #b7ae9a; }
.mh-nv-text[data-tx='whisper'] .mh-nv-ink { animation-name: mh-nv-ink-whisper; animation-duration: .55s; }
@keyframes mh-nv-ink-whisper { 0% { opacity: 0; text-shadow: 0 0 .7em rgba(226,217,196,.7); } 100% { opacity: 1; } }
/* 独白(心の中の声): 色を替え、左に細い縦の線 */
.mh-nv-text[data-tx='mono'], .mh-nv-text.say[data-tx='mono'] .mh-nv-say-lead.only, .mh-nv-text.say[data-tx='mono'] .mh-nv-say-lead { color: #a9b8cf; }
.mh-nv-text[data-tx='mono'] { border-left: 2px solid rgba(169,184,207,.38); padding-left: .55em; }
.mh-nv-text[data-tx='mono'] .mh-nv-ink { animation-name: mh-nv-ink-mono; animation-duration: .45s; }
@keyframes mh-nv-ink-mono { 0% { opacity: 0; text-shadow: 0 0 .5em rgba(150,175,215,.85); } 100% { opacity: 1; } }
/* オート・既読の早送り中は控えめ(大きくならない・震えない)。スキップ中は動きなし */
.mh-nv-text[data-pace='soft'][data-tx='shock'] { animation-duration: .22s; }
.mh-nv-text[data-pace='soft'][data-tx='fear'][data-typing] { animation: none; }
.mh-nv-text[data-pace='skip'], .mh-nv-text[data-pace='skip'] .mh-nv-ink { animation: none !important; }
/* 場面が替わったら、文字の窓の頁がめくれる(右の端から古い紙がめくれて、左へ抜ける) */
.mh-nv-pageturn { position: absolute; inset: 0; pointer-events: none; border-radius: inherit; overflow: hidden; z-index: 1; }
.mh-nv-pageturn::before { content: ''; position: absolute; top: 0; bottom: 0; width: 46%; right: -50%; background: linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(30,22,16,.95) 30%, rgba(58,44,30,.96) 72%, rgba(120,98,66,.55) 92%, rgba(0,0,0,0) 100%);
  box-shadow: -18px 0 22px rgba(0,0,0,.6); animation: mh-nv-pageturn .62s cubic-bezier(.55,.06,.4,1) both; }
@keyframes mh-nv-pageturn { 0% { right: -50%; transform: skewX(-8deg); } 100% { right: 110%; transform: skewX(6deg); } }
.mh-nv-pageturn.off::before { animation: none; display: none; }

/* ---- 書かれた物を読む場面(台帳 r1126-115 追記10③): 紙が開いて手前に寄り、紙の上に字が書かれていく ----
   台本の〔紙:招待状〕〔紙:手紙〕など。物で紙と字体を替える(手書き風 / 丸い字 / 活字)。字は文字の窓の字送りに合わせて書かれる */
.mh-nv-paper-area { position: absolute; left: 0; right: 0; top: 64px; height: 40%; z-index: 4; pointer-events: none; display: flex; align-items: center; justify-content: center;
  padding: 0 16px; box-sizing: border-box; perspective: 1000px; }
.mh-nv-paper-area:not([data-placed]) { visibility: hidden; }
/* 横・背の低い画面: 紙を横に広げ、行の間と余白を少しつめる(字を小さくしすぎない) */
.mh-nv-paper-area[data-short] .sheet { line-height: 1.65; padding-top: .9em; padding-bottom: .9em; }
.mh-nv-paper-area[data-short] .ln { min-height: 1.65em; }
.mh-nv-paper-area[data-short] .mh-nv-paper[data-kind='invite'] .sheet, .mh-nv-paper-area[data-short] .mh-nv-paper[data-kind='invite-black'] .sheet { padding-bottom: 2.1em; }
/* 紙のうしろだけ、場を少し暗く沈める(紙に目が行くように・暗い雰囲気 r1126-093 追記1) */
.mh-nv-paper-dim { position: absolute; inset: 0; z-index: 3; pointer-events: none; background: radial-gradient(80% 60% at 50% 42%, rgba(0,0,0,.5), rgba(0,0,0,.18) 70%, rgba(0,0,0,0)); animation: mh-nv-paper-dim .6s ease-out both; }
.mh-nv-paper-dim.out { animation: mh-nv-paper-dim .45s ease-in reverse both; }
@keyframes mh-nv-paper-dim { from { opacity: 0; } to { opacity: 1; } }
.mh-nv-paper { position: relative; width: min(100%, calc(var(--pp-max, 460px) * var(--pp-wk, 1))); --pp-rot: -1.2deg; transform: rotate(var(--pp-rot));
  animation: mh-nv-paper-in .8s cubic-bezier(.18,.85,.25,1) both; filter: drop-shadow(0 18px 26px rgba(0,0,0,.75)) drop-shadow(0 2px 2px rgba(0,0,0,.5)); }
.mh-nv-paper.out { animation: mh-nv-paper-out .42s cubic-bezier(.5,0,.75,.4) both; }
.mh-nv-paper .sheet { position: relative; padding: 1.25em 1.35em 1.15em; border-radius: 2px; transform-origin: 50% 0%; animation: mh-nv-paper-open .8s cubic-bezier(.2,.8,.3,1) both;
  font-size: var(--pp-fs, 19px); line-height: 1.85; white-space: pre-line; text-align: left; overflow-wrap: anywhere; }
/* 紙の古び(ふちの焼け・しみ)と、開いた直後の折り目の影 */
.mh-nv-paper .sheet::before { content: ''; position: absolute; inset: 0; pointer-events: none; border-radius: inherit;
  background: radial-gradient(120% 100% at 50% 50%, transparent 58%, rgba(70,40,12,.28) 100%), radial-gradient(18% 12% at 86% 82%, rgba(90,55,20,.18), transparent 70%), radial-gradient(14% 10% at 10% 18%, rgba(90,55,20,.14), transparent 70%); }
.mh-nv-paper .sheet::after { content: ''; position: absolute; inset: 0; pointer-events: none; border-radius: inherit; background: linear-gradient(180deg, rgba(0,0,0,.22), rgba(0,0,0,0) 26%, rgba(0,0,0,0) 74%, rgba(0,0,0,.16)); animation: mh-nv-paper-crease 1s ease-out both; }
.mh-nv-paper .ln { position: relative; display: block; min-height: 1.85em; }
.mh-nv-paper .head { display: block; font-size: .7em; letter-spacing: .14em; opacity: .7; margin-bottom: .3em; }
/* 結びの名前(「——」から): 右へ寄せて、少し大きく */
.mh-nv-paper .ln.sign { text-align: right; margin-top: .35em; font-size: 1.04em; letter-spacing: .06em; }
/* 字の無い(読めない)頁: 薄い走り書きの線だけ */
.mh-nv-paper .ln.scrib::before { content: ''; position: absolute; left: 0; top: 50%; width: var(--sw, 80%); height: .2em; border-radius: .2em; background: currentColor; opacity: .2;
  -webkit-mask-image: repeating-linear-gradient(90deg, #000 0 .5em, transparent .5em .62em, #000 .62em 1.3em, transparent 1.3em 1.5em); mask-image: repeating-linear-gradient(90deg, #000 0 .5em, transparent .5em .62em, #000 .62em 1.3em, transparent 1.3em 1.5em); }
.mh-nv-paper .ln.scrib.cross::after { content: ''; position: absolute; left: -.2em; top: 50%; width: calc(var(--sw, 80%) + .4em); height: 1.5px; background: currentColor; opacity: .55; transform: rotate(-1.2deg); }
@keyframes mh-nv-paper-in { 0% { opacity: 0; transform: translateY(36px) scale(.86) rotate(calc(var(--pp-rot) * 3)); } 50% { opacity: 1; } 100% { opacity: 1; transform: rotate(var(--pp-rot)); } }
@keyframes mh-nv-paper-out { 0% { opacity: 1; transform: rotate(var(--pp-rot)); } 100% { opacity: 0; transform: translateY(28px) scale(.92) rotate(calc(var(--pp-rot) * 2.5)); } }
@keyframes mh-nv-paper-open { 0% { transform: rotateX(72deg); filter: brightness(.35); } 60% { filter: brightness(.85); } 100% { transform: none; filter: none; } }
@keyframes mh-nv-paper-crease { 0% { opacity: 1; background-color: rgba(0,0,0,.35); } 100% { opacity: .55; background-color: rgba(0,0,0,0); } }
.mh-nv-paper.fast, .mh-nv-paper.fast .sheet, .mh-nv-paper.fast .sheet::after { animation-duration: .32s; }
.mh-nv-paper.still, .mh-nv-paper.still .sheet, .mh-nv-paper.still .sheet::after, .mh-nv-paper.still .mh-nv-ink, .mh-nv-paper-dim.still { animation: none !important; }
.mh-nv-paper .mh-nv-ink { animation-name: mh-nv-ink-paper; animation-duration: .5s; }
@keyframes mh-nv-ink-paper { 0% { opacity: 0; text-shadow: 0 0 .35em currentColor; } 100% { opacity: 1; } }
/* 字体: 手書き風 / 丸い字 / 活字 */
@font-face { font-family: 'MH Paper Hand'; src: url('vendor/fonts/xmas-paper-hand.woff2?v=${XMAS_NOVEL_PAPER_FONT_V}') format('woff2'); font-weight: 600; font-display: swap; }
@font-face { font-family: 'MH Paper Round'; src: url('vendor/fonts/xmas-paper-round.woff2?v=${XMAS_NOVEL_PAPER_FONT_V}') format('woff2'); font-weight: 700; font-display: swap; }
.mh-nv-paper .sheet.hand { font-family: 'MH Paper Hand', 'Klee', 'Klee One', 'YuKyokasho', 'Yu Kyokasho', 'UD Digi Kyokasho NK-R', 'UD Digi Kyokasho N-R', 'Zen Kurenaido', 'Hiragino Mincho ProN', serif; font-weight: 600; }
.mh-nv-paper .sheet.round { font-family: 'MH Paper Round', 'Hiragino Maru Gothic ProN', 'Zen Maru Gothic', 'M PLUS Rounded 1c', 'Rounded Mplus 1c', 'BIZ UDGothic', 'Yu Gothic', sans-serif; font-weight: 700; }
.mh-nv-paper .sheet.print { font-family: 'Hiragino Mincho ProN', 'Yu Mincho', 'YuMincho', 'Noto Serif JP', 'Shippori Mincho', serif; font-weight: 700; letter-spacing: .06em; }
/* 紙: 招待状(上等な厚い便箋。ふちを手で切った耳・金の二重線・雪の封蝋) */
.mh-nv-paper[data-kind='invite'] { --pp-rot: -.8deg; }
.mh-nv-paper[data-kind='invite'] .sheet { background: radial-gradient(120% 90% at 50% 30%, #efe5cb 0%, #dccaa0 72%, #bfa576 100%); color: #3a2812; text-align: center; padding: 1.7em 1.6em 2.3em; letter-spacing: .05em;
  box-shadow: inset 0 0 0 .45em rgba(0,0,0,0), inset 0 0 0 calc(.45em + 1px) rgba(146,108,40,.85), inset 0 0 0 .7em rgba(0,0,0,0), inset 0 0 0 calc(.7em + 1px) rgba(146,108,40,.5);
  clip-path: polygon(0 1%, 4% 0, 9% .6%, 15% 0, 22% .7%, 30% 0, 38% .5%, 46% 0, 54% .6%, 62% 0, 70% .5%, 78% 0, 86% .7%, 93% 0, 100% .8%, 99.4% 10%, 100% 22%, 99.5% 35%, 100% 50%, 99.4% 64%, 100% 78%, 99.5% 90%, 100% 99%, 94% 100%, 86% 99.4%, 77% 100%, 68% 99.5%, 58% 100%, 48% 99.4%, 38% 100%, 28% 99.5%, 18% 100%, 9% 99.4%, 0 100%, .5% 88%, 0 75%, .6% 62%, 0 48%, .5% 34%, 0 20%, .6% 9%); }
.mh-nv-paper[data-kind='invite'] .ln:first-child::before { content: 'ご 招 待'; display: block; font-size: .62em; letter-spacing: .5em; color: rgba(146,108,40,.95); margin-bottom: .5em; font-style: italic; }
.mh-nv-paper[data-kind='invite'] .seal, .mh-nv-paper[data-kind='invite-black'] .seal { position: absolute; left: 50%; bottom: .55em; width: 2.1em; height: 2.1em; margin-left: -1.05em; border-radius: 47% 53% 50% 50%;
  background: radial-gradient(circle at 38% 34%, #b8343a, #7a0f16 62%, #4a070c); box-shadow: 0 1px 2px rgba(0,0,0,.5), inset 0 0 0 .22em rgba(0,0,0,.18); display: grid; place-items: center; }
.mh-nv-paper[data-kind='invite'] .seal::before, .mh-nv-paper[data-kind='invite-black'] .seal::before { content: ''; width: 1.1em; height: 1.1em; opacity: .55;
  background: conic-gradient(from 0deg, transparent 0 13deg, #f3d6b0 13deg 17deg, transparent 17deg 43deg, #f3d6b0 43deg 47deg, transparent 47deg 73deg, #f3d6b0 73deg 77deg, transparent 77deg 103deg, #f3d6b0 103deg 107deg, transparent 107deg 133deg, #f3d6b0 133deg 137deg, transparent 137deg 163deg, #f3d6b0 163deg 167deg, transparent 167deg 193deg, #f3d6b0 193deg 197deg, transparent 197deg 223deg, #f3d6b0 223deg 227deg, transparent 227deg 253deg, #f3d6b0 253deg 257deg, transparent 257deg 283deg, #f3d6b0 283deg 287deg, transparent 287deg 313deg, #f3d6b0 313deg 317deg, transparent 317deg 343deg, #f3d6b0 343deg 347deg, transparent 347deg);
  -webkit-mask-image: radial-gradient(circle, #000 64%, transparent 66%); mask-image: radial-gradient(circle, #000 64%, transparent 66%); }
/* 黒い招待状(黒い厚紙・金と暗い赤の縁・黒い封蝋) */
.mh-nv-paper[data-kind='invite-black'] .sheet { background: radial-gradient(120% 90% at 50% 35%, #1c1714 0%, #0b0908 80%); color: #e2d6bc; text-align: center; padding: 1.7em 1.6em 2.3em; letter-spacing: .06em;
  box-shadow: inset 0 0 0 .45em rgba(0,0,0,0), inset 0 0 0 calc(.45em + 1px) rgba(150,112,40,.6), inset 0 0 0 .7em rgba(0,0,0,0), inset 0 0 0 calc(.7em + 1px) rgba(109,11,18,.85); text-shadow: 0 0 6px rgba(163,22,31,.35); }
.mh-nv-paper[data-kind='invite-black'] .sheet::before { background: radial-gradient(120% 100% at 50% 50%, transparent 55%, rgba(0,0,0,.6) 100%); }
.mh-nv-paper[data-kind='invite-black'] .seal { background: radial-gradient(circle at 38% 34%, #3a1416, #140405 62%, #050101); box-shadow: 0 0 10px rgba(109,11,18,.6), inset 0 0 0 .22em rgba(163,22,31,.35); }
/* 手紙(便箋の罫線・青みの墨・左の余白) */
.mh-nv-paper[data-kind='letter'] .sheet { background: repeating-linear-gradient(180deg, transparent 0 calc(1.85em - 1px), rgba(70,90,130,.3) calc(1.85em - 1px) 1.85em), linear-gradient(180deg, #ece2cb, #dccdab); background-position: 0 1.25em, 0 0; color: #1f2740; padding-left: 1.6em; }
/* 紙切れ・書き置き(上の縁を手で破った紙。折りたたんだ跡が十字に残る) */
.mh-nv-paper[data-kind='memo'] .sheet { padding-top: 1.6em;
  background: linear-gradient(90deg, rgba(0,0,0,0) calc(50% - 1px), rgba(60,40,20,.16) 50%, rgba(255,255,255,.18) calc(50% + 1px), rgba(0,0,0,0) calc(50% + 2px)),
    linear-gradient(180deg, rgba(0,0,0,0) calc(50% - 1px), rgba(60,40,20,.14) 50%, rgba(255,255,255,.16) calc(50% + 1px), rgba(0,0,0,0) calc(50% + 2px)),
    linear-gradient(170deg, #e6dbc0, #d2c198); color: #2a1d12;
  clip-path: polygon(0 4.5%, 3% 2.2%, 6% 4%, 9% 1%, 12% 3.4%, 15% 1.6%, 19% 4.2%, 22% .6%, 26% 3%, 29% 1.4%, 33% 3.8%, 36% .4%, 40% 2.6%, 44% 1%, 47% 4%, 51% 1.6%, 54% 3.2%, 58% .2%, 61% 2.8%, 65% 1.2%, 68% 4.4%, 72% 1.8%, 75% 3.4%, 79% .8%, 82% 3%, 86% 1.4%, 89% 4%, 93% 1.2%, 96% 3.2%, 100% 1.8%, 100% 100%, 0 100%); }
.mh-nv-paper[data-kind='memo'] .sheet::before { background: radial-gradient(120% 100% at 50% 50%, transparent 55%, rgba(70,40,12,.32) 100%), linear-gradient(180deg, rgba(255,250,235,.35), transparent 1.2em); }
/* カード(白い封筒のカード・丸い字) / 黒いカード(黒地に骨の色の活字・赤い縁) */
.mh-nv-paper[data-kind='card'] { --pp-wk: .84; }
.mh-nv-paper[data-kind='card'] .sheet { background: #eee8da; color: #2b2a34; border-radius: 6px; box-shadow: inset 0 0 0 1px rgba(0,0,0,.18), inset 0 0 0 .5em rgba(0,0,0,0), inset 0 0 0 calc(.5em + 1px) rgba(120,90,60,.3); text-align: center; }
.mh-nv-paper[data-kind='card'] .sheet, .mh-nv-paper[data-kind='card-black'] .sheet { animation-name: mh-nv-paper-flip; transform-origin: 50% 50%; }
.mh-nv-paper[data-kind='card-black'] { --pp-rot: -2deg; --pp-wk: .84; }
.mh-nv-paper[data-kind='card-black'] .sheet { background: linear-gradient(160deg, #15110f, #050404); color: #ddd3bd; border-radius: 3px; box-shadow: inset 0 0 0 1px rgba(163,22,31,.75), 0 0 22px rgba(109,11,18,.45); text-shadow: 0 0 1px rgba(163,22,31,.8), 0 0 8px rgba(109,11,18,.6); text-align: center; letter-spacing: .08em; }
.mh-nv-paper[data-kind='card-black'] .sheet::before { background: radial-gradient(120% 100% at 50% 50%, transparent 50%, rgba(0,0,0,.55) 100%); }
@keyframes mh-nv-paper-flip { 0% { transform: rotateY(84deg); filter: brightness(.3); } 100% { transform: none; filter: none; } }
/* ノート(罫線と赤い余白線・鉛筆) / 日記(古い帳面・丸い字) */
.mh-nv-paper[data-kind='note'] .sheet, .mh-nv-paper[data-kind='diary'] .sheet { background: linear-gradient(90deg, transparent 0 1.1em, rgba(163,22,31,.42) 1.1em calc(1.1em + 1px), transparent calc(1.1em + 1px)), repeating-linear-gradient(180deg, transparent 0 calc(1.85em - 1px), rgba(60,90,120,.26) calc(1.85em - 1px) 1.85em), linear-gradient(180deg, #e8dfca, #d7c9a8); background-position: 0 0, 0 1.25em, 0 0; color: #23263a; padding-left: 1.7em; }
.mh-nv-paper[data-kind='note'] .sheet { color: #2a2c3e; }
.mh-nv-paper[data-kind='diary'] .sheet { background-color: #d9c79e; color: #3a2614; }
/* 宿帳(縦の罫・古い墨。13行目の字はにじむ) */
.mh-nv-paper[data-kind='ledger'] .sheet { background: repeating-linear-gradient(90deg, transparent 0 calc(33.3% - 1px), rgba(80,50,20,.35) calc(33.3% - 1px) 33.3%), repeating-linear-gradient(180deg, transparent 0 calc(1.85em - 1px), rgba(80,50,20,.3) calc(1.85em - 1px) 1.85em), linear-gradient(180deg, #e0d0aa, #c6af80); background-position: 0 0, 0 1.25em, 0 0; color: #2d1a0c; }
.mh-nv-paper[data-kind='ledger'] .sheet .ln:not(.head) { text-shadow: 0 0 2px rgba(45,26,12,.55), 0 0 7px rgba(60,30,20,.35); }
/* 本の頁(白紙に字が浮かぶ・のどの影) */
.mh-nv-paper[data-kind='page'] .sheet { background: linear-gradient(90deg, rgba(0,0,0,.22), rgba(0,0,0,0) 9%, rgba(0,0,0,0) 92%, rgba(0,0,0,.1)), radial-gradient(110% 90% at 50% 45%, #ebe1c8 0%, #d6c59c 85%, #b69a69 100%); color: #3a2a18; text-align: center; padding: 1.8em 1.6em; letter-spacing: .06em; }
.mh-nv-paper[data-kind='page'] .mh-nv-ink { animation-duration: .9s; }
/* 彫り文字(古い板。字は彫った溝) */
.mh-nv-paper[data-kind='carve'] { --pp-rot: 0deg; }
.mh-nv-paper[data-kind='carve'] .sheet { background: repeating-linear-gradient(92deg, rgba(0,0,0,.12) 0 3px, rgba(0,0,0,0) 3px 11px), linear-gradient(180deg, #4a3220, #2a1b10); color: #1a0f07; text-align: center; padding: 1.5em; border-radius: 4px;
  text-shadow: 0 1px 0 rgba(255,220,170,.28), 0 -1px 0 rgba(0,0,0,.6); animation-name: mh-nv-paper-light; }
@keyframes mh-nv-paper-light { 0% { filter: brightness(.1); } 100% { filter: none; } }
/* ---- 書き手の字(data-hand)。紙の種類はそのまま、墨の色・太さ・傾き・字の間で書いた人を見せる ---- */
/* イチーカ: 整った活字のような字・セピアの墨 */
.mh-nv-paper[data-hand='ichika'] .sheet { color: #3d2a10; }
/* 黒いサンタ: 骨の色の字が、赤くにじむ */
.mh-nv-paper[data-hand='santa'] .sheet { letter-spacing: .1em; }
/* きき: 鉛筆。黒鉛の灰色で、少しかすれる */
.mh-nv-paper[data-hand='kiki'] .sheet { color: #3b3e49; text-shadow: 0 0 .5px rgba(40,42,52,.9), .5px .5px 0 rgba(60,62,72,.25); }
/* きゅうこ: 細いペンの黒に近い青。少し右上がり */
.mh-nv-paper[data-hand='kyuko'] .sheet { color: #18223e; letter-spacing: .04em; }
.mh-nv-paper[data-hand='kyuko'] .ln { transform: rotate(-.8deg); transform-origin: 0 50%; }
/* もちまる: 丸い字・茶色の墨 */
.mh-nv-paper[data-hand='mochimaru'] .sheet { color: #4a2a12; }
/* 白瀬: 書きかけの手紙。墨が震えて、ところどころにじむ */
.mh-nv-paper[data-hand='shirase'] .sheet { color: #1c2440; text-shadow: .4px 0 0 rgba(28,36,64,.45), -.4px .3px 0 rgba(28,36,64,.3), 0 0 3px rgba(28,36,64,.25); }
/* カノン・母: やわらかい、うすい茶の墨 */
.mh-nv-paper[data-hand='kanon'] .sheet, .mh-nv-paper[data-hand='mother'] .sheet { color: #4b3320; letter-spacing: .05em; }
.mh-nv-paper[data-hand='thin'] .sheet { color: #4b3a2a; letter-spacing: .1em; }
/* 名の無い紙(楽譜を返す): 定規で引いたような角ばった字。誰の字か分からない */
.mh-nv-paper[data-hand='anon'] .sheet { color: #26262b; letter-spacing: .22em; text-align: center; }
/* イッサ博士: 走り書き(大きく傾く) / びっしり小さい数 */
.mh-nv-paper[data-hand='issa'] { --pp-rot: 4deg; }
.mh-nv-paper[data-hand='issa'] .ln { transform: rotate(-2.5deg) skewX(-6deg); transform-origin: 0 50%; }
.mh-nv-paper[data-hand='tiny'] .sheet { font-size: calc(var(--pp-fs, 19px) * .72); letter-spacing: -.02em; }
.mh-nv-paper[data-hand='mystery'] .sheet { color: #20202a; letter-spacing: .12em; text-align: center; }
/* 文の枠: 紙の中身は紙に出し、枠には地の文だけ。地の文が無い行は紙の名前を小さく */
.mh-nv-paper-cap { display: block; text-align: center; font-size: 13px; letter-spacing: .4em; padding-left: .4em; color: var(--hr-bone2, #a59c87); opacity: .9; }
/* 新聞(灰色の紙・活字) */
.mh-nv-paper[data-kind='news'] .sheet { background: linear-gradient(180deg, #dcd8cc, #c6c0b0); color: #1c1c1c; }
/* しおりを手に入れた瞬間(r1126-115 追記12①): 古い本へ、色のリボンが上から落ちて挟まり、ふっと光る。名前はそのあとに浮かぶ */
.mh-nv-ribbon-got { display: flex; align-items: center; justify-content: center; gap: 12px; margin-top: 14px; text-align: left; }
.mh-nv-ribbon-got .book { position: relative; flex: none; width: 46px; height: 60px; border-radius: 2px 4px 4px 2px; background: linear-gradient(90deg, #1a0f0c 0 6px, #2b1a14 6px 100%);
  box-shadow: inset 0 0 0 1px rgba(170,130,60,.55), 0 6px 14px rgba(0,0,0,.6); opacity: 0; animation: mh-nv-rb-book .5s ease-out var(--rb-d) both; }
.mh-nv-ribbon-got .book::after { content: ''; position: absolute; right: 3px; top: 3px; bottom: 3px; width: 3px; background: repeating-linear-gradient(180deg, #e7dcc0 0 1px, #b9a98a 1px 2px); }
.mh-nv-ribbon-got .rb { position: absolute; left: 22px; top: -4px; width: 7px; height: 76px; background: var(--rb); clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 90%, 0 100%);
  box-shadow: 0 0 10px var(--rb); transform-origin: top; animation: mh-nv-rb-fall .9s cubic-bezier(.3,1.4,.5,1) calc(var(--rb-d) + .35s) both, mh-nv-rb-glow 1.6s ease-out calc(var(--rb-d) + 1.2s) both; }
.mh-nv-ribbon-got .txt { opacity: 0; animation: mh-nv-rb-txt .7s ease-out calc(var(--rb-d) + 1.05s) both; }
.mh-nv-ribbon-got .nm { color: var(--rb); color: color-mix(in srgb, var(--rb) 55%, #f3ead3); font-size: 15px; font-weight: 900; text-shadow: 0 0 8px rgba(0,0,0,.9); }
.mh-nv-ribbon-got .sub { color: #c8bfab; font-size: 12px; margin-top: 2px; }
/* ピンクの栞: 花柄の桃色の栞(小さな花の模様)に、上の穴から桃色のリボン。うしろでぼけたハートが光る */
.mh-nv-ribbon-got.pink .pinkbm { position: relative; flex: none; width: 54px; height: 82px; }
.mh-nv-ribbon-got.pink .card { position: absolute; left: 12px; top: 6px; width: 30px; height: 72px; border-radius: 4px; opacity: 0; animation: mh-nv-pbm-in .8s cubic-bezier(.3,1.3,.5,1) var(--rb-d) both, mh-nv-rb-glow 1.6s ease-out calc(var(--rb-d) + .9s) both; --rb: #ff8cc6;
  background: radial-gradient(circle at 30% 22%, #fff 0 2px, transparent 2.5px), radial-gradient(circle at 68% 40%, #ffe0ef 0 2.5px, transparent 3px), radial-gradient(circle at 34% 62%, #fff 0 2px, transparent 2.5px), radial-gradient(circle at 70% 82%, #ffe0ef 0 2.5px, transparent 3px),
    radial-gradient(circle at 50% 50%, rgba(255,255,255,.35) 0 4px, transparent 4.5px) 0 0 / 15px 15px, linear-gradient(180deg, #ff9fcf, #f06aa8);
  box-shadow: inset 0 0 0 1.5px rgba(255,240,248,.85), 0 0 14px rgba(255,110,180,.6); }
.mh-nv-ribbon-got.pink .card::before { content: ''; position: absolute; left: 50%; top: 6px; width: 6px; height: 6px; margin-left: -3px; border-radius: 50%; background: #7a1d4a; }
.mh-nv-ribbon-got.pink .tie { position: absolute; left: 22px; top: -6px; width: 10px; height: 22px; opacity: 0; animation: mh-nv-rb-fall .8s cubic-bezier(.3,1.4,.5,1) calc(var(--rb-d) + .45s) both;
  background: linear-gradient(90deg, #ff5fa8 0 4px, transparent 4px 6px, #ff5fa8 6px); clip-path: polygon(0 0, 100% 0, 100% 100%, 75% 85%, 50% 100%, 25% 85%, 0 100%); transform-origin: top; }
.mh-nv-ribbon-got.pink .bh { position: absolute; fill: #ff8cc6; filter: blur(2.5px); opacity: 0; animation: mh-nv-pbm-heart 2.6s ease-in-out calc(var(--rb-d) + .6s) infinite; }
.mh-nv-ribbon-got.pink .bh.h0 { left: -14px; top: 4px; width: 24px; } .mh-nv-ribbon-got.pink .bh.h1 { left: 40px; top: -8px; width: 18px; animation-delay: calc(var(--rb-d) + 1s); }
.mh-nv-ribbon-got.pink .bh.h2 { left: 44px; top: 50px; width: 26px; animation-delay: calc(var(--rb-d) + 1.4s); } .mh-nv-ribbon-got.pink .bh.h3 { left: -6px; top: 56px; width: 16px; animation-delay: calc(var(--rb-d) + 1.8s); }
@keyframes mh-nv-pbm-in { 0% { opacity: 0; transform: translateY(-18px) rotate(-8deg); } 100% { opacity: 1; transform: rotate(-4deg); } }
@keyframes mh-nv-pbm-heart { 0%, 100% { opacity: .25; transform: scale(.9); } 50% { opacity: .85; transform: scale(1.08); } }
@keyframes mh-nv-rb-book { 0% { opacity: 0; transform: translateY(8px); } 100% { opacity: 1; transform: none; } }
@keyframes mh-nv-rb-fall { 0% { transform: translateY(-46px) scaleY(.4); opacity: 0; } 40% { opacity: 1; } 100% { transform: none; opacity: 1; } }
@keyframes mh-nv-rb-glow { 0% { box-shadow: 0 0 22px 4px var(--rb); } 100% { box-shadow: 0 0 6px var(--rb); } }
@keyframes mh-nv-rb-txt { 0% { opacity: 0; transform: translateX(-6px); filter: blur(3px); } 100% { opacity: 1; transform: none; filter: none; } }
/* 真エンドのあとの一言の予告: 少し遅れて、にじんで浮かぶ */
.mh-nv-teaser { color: #c8bfab; letter-spacing: .06em; opacity: 0; animation: mh-nv-rb-txt 1.4s ease-out 1.6s both; }
@media (prefers-reduced-motion: reduce) {
  .mh-nv-ribbon-got .book, .mh-nv-ribbon-got .rb, .mh-nv-ribbon-got .txt, .mh-nv-teaser, .mh-nv-ribbon-got.pink .card, .mh-nv-ribbon-got.pink .tie, .mh-nv-ribbon-got.pink .bh { animation: none !important; opacity: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .mh-nv-ink, .mh-nv-text[data-tx], .mh-nv-pageturn::before, .mh-nv-paper, .mh-nv-paper .sheet, .mh-nv-paper .sheet::after { animation: none !important; }
  .mh-nv-pageturn::before { display: none; }
}
`;
const useXmasNovelCss = () => {
  useCasebookSkin();
  useEffect(() => {
    if (typeof document === 'undefined' || document.getElementById('mh-xmas-novel-css')) return;
    const tag = document.createElement('style');
    tag.id = 'mh-xmas-novel-css';
    // Android の軽い表示(79-screen-xmas-event.jsx の mhLiteFxCss)。Android 以外は今までと同じ
    tag.textContent = XMAS_NOVEL_CSS + (MH_LITE_FX ? `\n${mhLiteFxCss(XMAS_NOVEL_CSS)}\n${MH_LITE_FX_EXTRA_CSS}` : '');
    mhLiteFxMark();
    document.head.appendChild(tag);
  }, []);
};

// ---- 背景 ----
//  台本の「背景: ◯◯」の名前から。今ある絵の名前(monhero_plaza など)は images/story-bg の絵。
//  ペンションの中・雪山は、チャッピーで作った16枚(r1126-035・元の絵は tools/art-sources/promo/xmas-2026/received/novel-bg/)。
//  朝・夜・ろうそく・停電は、絵の上に色と暗さをかぶせて出し分ける(tint)。上から順に、名前に当たった最初の行を使う
const XMAS_NOVEL_BG_IMG = Object.freeze({
  hall_day: 'images/story-bg/xmas_hall_day.jpg', hall_night: 'images/story-bg/xmas_hall_night.jpg',
  backdoor: 'images/story-bg/xmas_backdoor.jpg', attic: 'images/story-bg/xmas_attic.jpg',
  attic_party: 'images/story-bg/xmas_attic_party.jpg', dining: 'images/story-bg/xmas_dining.jpg',
  kitchen: 'images/story-bg/xmas_kitchen.jpg', locked_room: 'images/story-bg/xmas_locked_room.jpg',
  mirror_hall: 'images/story-bg/xmas_mirror_hall.jpg', snowfield_cliff: 'images/story-bg/xmas_snowfield_cliff.jpg',
  secret_passage: 'images/story-bg/xmas_secret_passage.jpg', mountain_road: 'images/story-bg/xmas_mountain_road.jpg',
  study: 'images/story-bg/xmas_study.jpg', stairs_candle: 'images/story-bg/xmas_stairs_candle.jpg',
  guest_room: 'images/story-bg/xmas_guest_room.jpg', corridor_2f: 'images/story-bg/xmas_corridor_2f.jpg',
  // カノンの亡霊(r1202-013)だけで使う絵。台本の背景に絵の名前(xmas_snowfield_dawn など)で書く。足あととリボンが描かれているので、本編の「朝の雪原」には使わない
  snowfield_dawn: 'images/story-bg/xmas_snowfield_dawn.jpg', end_kg1_backdoor: 'images/story-bg/xmas_end_kg1_backdoor.jpg',
});
//  かぶせる色。morning=朝の白い光 / night=昼の絵を夜にする / candle=ろうそくの灯りだけ / storm=吹雪の青 / blackout=停電(ほぼ真っ暗)
const XMAS_NOVEL_TINT = Object.freeze({
  morning: 'linear-gradient(180deg, rgba(214,230,255,.30) 0%, rgba(255,244,228,.14) 55%, rgba(255,244,228,0) 100%)',
  night: 'linear-gradient(180deg, rgba(6,12,38,.62) 0%, rgba(8,12,34,.5) 100%)',
  candle: 'radial-gradient(60% 55% at 50% 45%, rgba(255,170,70,.16) 0%, rgba(20,10,4,.35) 55%, rgba(4,2,1,.7) 100%)',
  storm: 'linear-gradient(180deg, rgba(40,70,130,.28) 0%, rgba(10,20,50,.18) 100%)',
  blackout: 'radial-gradient(45% 35% at 50% 40%, rgba(2,4,12,.8) 0%, rgba(0,0,0,.94) 70%)',
  // 12年前(過去編・r1126-046): 古い写真の色。ふちを暗くして、色あせた茶色をかぶせる
  past: 'radial-gradient(80% 70% at 50% 45%, rgba(120,84,40,.18) 0%, rgba(70,44,18,.38) 70%, rgba(30,18,6,.72) 100%)',
});
const XMAS_NOVEL_BG = Object.freeze([
  { re: /停電|まっくら|真っ暗|暗転/, img: 'hall_night', tint: 'blackout' },
  { re: /山道|外観/, img: 'mountain_road', snow: true },
  { re: /薪小屋/, img: 'secret_passage' }, // 薪小屋の絵は無いので、板壁の暗い小部屋(通り道の絵)で出す(r1126-065 追記2)
  { re: /雪原|雪の庭|庭|森|足あと|崖/, img: 'snowfield_cliff', snow: true },
  { re: /屋根裏の会場|会場/, img: 'attic_party' },
  { re: /屋根裏|暗がり/, img: 'attic' },
  { re: /通り道|壁の中|はしご/, img: 'secret_passage' },
  { re: /鏡/, img: 'mirror_hall', pos: '58% center' },
  { re: /開かずの部屋/, img: 'locked_room' },
  { re: /2階の廊下|二階の廊下|廊下/, img: 'corridor_2f' },
  { re: /裏口/, img: 'backdoor' },
  { re: /台所/, img: 'kitchen' },
  { re: /食堂/, img: 'dining', day: true },
  { re: /書斎/, img: 'study' },
  { re: /階段/, img: 'stairs_candle' },
  { re: /客室|部屋/, img: 'guest_room', day: true },
  { re: /夜のホール|ホール.*(夜|ろうそく|停電)|暖炉/, img: 'hall_night' },
  { re: /ホール|柱時計|時計/, img: 'hall_day' },
]);
const XMAS_NOVEL_BG_DEFAULT = { grad: 'radial-gradient(120% 80% at 50% 0%, #17305f 0%, #0b1733 50%, #050a1a 100%)', snow: true };
//  時間の言葉 → かぶせる色。昼の絵(day)だけ夜で暗くする(夜の絵にはかぶせない)
const xmasNovelTintOf = (n, b) => {
  if (/12年前/.test(n)) return 'past';
  if (b.tint) return b.tint;
  if (/ろうそく/.test(n) && b.img !== 'hall_night') return 'candle';
  if (/夜/.test(n) && b.day) return 'night';
  if (/朝/.test(n)) return 'morning';
  if (/吹雪/.test(n)) return 'storm';
  return '';
};
const xmasNovelBgOf = (name) => {
  const n = String(name || '').split('→')[0]; // 「A→B」は A から始める(B へ変わる行は XMAS_NOVEL_BG_SHIFT)
  // 「monhero_plaza(画面のわくの中)」のように、絵の名前のうしろに説明が付く物も、頭の絵の名前で出す(無地になっていた・2026-11-26 窓口)
  const raw = n.match(/^([a-z0-9_]+)(?=$|[(（])/);
  if (raw) return { img: `images/story-bg/${raw[1]}.jpg` };
  // 外側の場面「ゲーム機をかこむ助手たち」は、台本の最初の外側の場面(monhero_plaza_evening)と同じ広場で出す。夜は夜の広場
  if (/ゲーム機をかこむ/.test(n)) return { img: `images/story-bg/${/夜/.test(n) ? 'monhero_night' : 'monhero_plaza_evening'}.jpg` };
  const b = XMAS_NOVEL_BG.find((x) => x.re.test(n));
  if (!b) return XMAS_NOVEL_BG_DEFAULT;
  const tint = xmasNovelTintOf(n, b);
  return { img: XMAS_NOVEL_BG_IMG[b.img], key: b.img, pos: b.pos, tint: tint ? XMAS_NOVEL_TINT[tint] : '', tintKind: tint, snow: !!(b.snow || /吹雪/.test(n)) };
};
//  1つの場面の途中で背景が変わる所(台本の「A→B」)。場面ID → [その行から先, 背景の名前]
const XMAS_NOVEL_BG_SHIFT = Object.freeze({
  // カノンの亡霊の結末(r1202-013): 母と向き合う所は一枚絵「開けた裏口」→ 鐘・暖炉はホール → 朝のホール → 雪原の足あとは明け方の雪原
  'END-KG1': [['KG1-7', 'xmas_end_kg1_backdoor'], ['KG1-12', '夜のホール'], ['KG1-16', 'ペンションのホール(朝)'], ['KG1-25', 'xmas_snowfield_dawn']],
  'C10-3': [['10-3-4', 'ペンションのホール(朝)'], ['10-3-7', '朝の雪原(裏口の外)'], ['10-3-12', 'ペンションのホール(朝)']],
  // 亡くなっているのが見つかる行は、文の場所の絵にする(r1126-065 追記2・社長「倒れてる位置が絵とあってない」)
  'C5-4': [['5-4-2', '朝の鏡の廊下'], ['5-4-5', '鏡の裏の通り道']],
  'C10-1': [['10-1-2', 'えるびんの部屋(朝)']],
  'C10-2': [['10-2-7', '朝の通り道(はしごの下)']],
  'C2-X': [['2-X-6a', '夜の裏口(ろうそく)']],
  'C6-X': [['6-X-10a', '明け方の雪原(裏口の外・吹雪)']],
  'C2-Y': [['2-Y-10', '裏の階段(夜)'], ['2-Y-11', '夜のホール'], ['2-Y-13a', '裏の階段の下']],
  'END-M2': [['M2-2', '朝の暖炉の前'], ['M2-3', '朝の雪原'], ['M2-4', '朝の薪小屋の中']],
  'END-G': [['G-10', 'ペンションのホール(朝)']], // G-10 から先はホール(もみの木の下の箱を開ける・雰囲気の点検 MOOD.md)
  'END-K1': [['K1-5', 'きゅうこの部屋']], // 箱が消えた朝のホール → きゅうこの部屋の書き置き(背景の洗い直し)
  // r1126-108 第2弾の強制バッド: 影を追ってホールへ・明け方の雪原・開かずの部屋の中
  'C1-X': [['1-X-4', '夜のホール'], ['1-X-7', 'ペンションのホール(柱時計)']],
  'C3-X': [['3-X-6', '朝の雪原(崖)']],
  'C4-X': [['4-X-3', '開かずの部屋']],
  // r1126-108 第3弾の真相のその先: 吹雪の裏口から、明け方の雪原へ
  'C9-X': [['9-X-6', '朝の雪原(崖)']],
  'C9-Y': [['9-Y-6', '朝の雪原(崖)']],
  // 通し点検(WALK.md mech): 文の場所と絵を合わせる
  'C1-M': [['1-M-4', '黒羽の部屋(夜)']],
  'C5-5': [['5-5-4b', '白瀬の部屋(夜)']],
  'END-M6': [['M6-4', '2階の廊下(朝)']],
  'WZ-3': [['WZ-3-2', '朝の裏口'], ['WZ-3-2d', 'ペンションのホール(朝)']],
  'JS-2': [['JS-2-5', '2階の廊下(朝)'], ['JS-2-11', '開かずの部屋']], // 探して回る → 開かずの部屋の前 → 扉が開く(MOOD.md)
});
const xmasNovelSceneBgName = (scene, idx) => {
  if (!scene) return '';
  const shifts = XMAS_NOVEL_BG_SHIFT[scene.id];
  let name = scene.bg || '';
  if (!shifts || !Array.isArray(scene.rows)) return name;
  const at = Number.isFinite(idx) ? idx : 0;
  shifts.forEach(([rowId, bg]) => {
    const i = scene.rows.findIndex((r) => r && r.id === rowId);
    if (i >= 0 && at >= i) name = bg;
  });
  return name;
};

// ---- 場面の切り替えの演出(台帳 r1126-094) ----
//  背景の名前の移り変わりから、どの切り替えかを決める(純粋な計算。検査からも呼ぶ)
//  '' = 出さない / 'open' = 読み始め / 'past' = 過去編(12年前)へ入る / 'time' = 時間が飛ぶ・過去編から戻る / 'place' = 場所が替わる
const xmasNovelTimeOf = (n) => (/12年前/.test(n) ? 'past' : /明け方|朝/.test(n) ? 'morning' : /夜|ろうそく|停電|暗転/.test(n) ? 'night' : 'day');
const xmasNovelSwitchKind = (prevName, nextName) => {
  const a = String(prevName || '').split('→')[0];
  const b = String(nextName || '').split('→')[0];
  const tb = xmasNovelTimeOf(b);
  if (prevName == null) return tb === 'past' ? 'past' : 'open';
  if (a === b) return '';
  const ta = xmasNovelTimeOf(a);
  if (tb === 'past' && ta !== 'past') return 'past';
  if (ta !== tb) return 'time';
  const ia = xmasNovelBgOf(a);
  const ib = xmasNovelBgOf(b);
  if ((ia.img || ia.grad) === (ib.img || ib.grad) && (ia.tint || '') === (ib.tint || '')) return '';
  return 'place';
};
//  場所の札に出す名前(「夜の裏口(吹雪」→「夜の裏口　吹雪」)。外側の広場など、絵の名前そのままの物は出さない
const xmasNovelPlaceLabel = (name) => {
  const n = String(name || '').split('→')[0].trim();
  if (!n || /^[a-z0-9_]+(?=$|[(（])/.test(n) || /ゲーム機をかこむ/.test(n)) return '';
  const m = n.match(/^([^(（]+)(?:[(（]([^)）]*)[)）]?)?/);
  if (!m) return n;
  const base = m[1].trim();
  const inner = (m[2] || '').trim();
  return inner ? `${base}　${inner}` : base;
};

//  人ごとに、台本でいちばん初めに話す行(名札と「影から浮かぶ」はこの行だけ。つづきから読んでも、もう出た人には出さない)
const XMAS_NOVEL_FIRST_LINE_CACHE = new WeakMap();
const xmasNovelFirstLines = (script) => {
  if (!script || typeof script !== 'object') return {};
  if (XMAS_NOVEL_FIRST_LINE_CACHE.has(script)) return XMAS_NOVEL_FIRST_LINE_CACHE.get(script);
  const out = {};
  (Array.isArray(script.scenes) ? script.scenes : []).forEach((s) => (Array.isArray(s.rows) ? s.rows : []).forEach((r) => {
    const w = xmasNovelRowWho(r, s); // 12年前の人(名札だけの行)も、12年前の場面で初めて出る行に名札を出す
    if (w && !out[w]) out[w] = r.id;
  }));
  XMAS_NOVEL_FIRST_LINE_CACHE.set(script, out);
  return out;
};

// ---- 先の展開が分かる題を伏せる(台帳 r1126-094 追記3・社長「ところどころのタイトルで展開が見えるから出し方かえたほうがいい」) ----
//  場面の題: その場面を1度読み終えるまでは出さない(上の帯は章だけ。場所は場所の札で分かる)
//  章の題: 先が分かる章(遺体が見つかる・最初の推理がはずれる・人が減っていく)は、その先の章を読むまで別の題で出す
const XMAS_NOVEL_CHAPTER_VEIL = Object.freeze({ C3: '白い朝', C8: 'ひとつずつ', C10: '長い夜' });
const XMAS_NOVEL_CH_KEYS_CACHE = new WeakMap();
const xmasNovelChapterDone = (script, ch, read) => {
  if (!script || !ch) return false;
  let keys = XMAS_NOVEL_CH_KEYS_CACHE.get(script);
  if (!keys) {
    keys = {};
    (Array.isArray(script.scenes) ? script.scenes : []).forEach((s) => { (keys[s.chapter] = keys[s.chapter] || []).push(...(Array.isArray(s.rows) ? s.rows : []).map((r) => r && r.k).filter(Boolean)); });
    XMAS_NOVEL_CH_KEYS_CACHE.set(script, keys);
  }
  const set = read instanceof Set ? read : new Set(Array.isArray(read) ? read : []);
  return (Array.isArray(script.chapters) ? script.chapters : []).some((c) => c && !c.past && !c.outside && c.no > ch.no && c.no < 90 && (keys[c.id] || []).some((k) => set.has(k)));
};
const xmasNovelChapterTitle = (script, ch, read) => {
  if (!ch) return '';
  const veil = XMAS_NOVEL_CHAPTER_VEIL[ch.id];
  return veil && !xmasNovelChapterDone(script, ch, read) ? veil : (ch.title || '');
};
const xmasNovelSceneDone = (scene, read) => {
  const rows = scene && Array.isArray(scene.rows) ? scene.rows : [];
  const last = [...rows].reverse().find((r) => r && r.k);
  return !!(last && Array.isArray(read) && read.includes(last.k));
};
// ---- 場面ごとの揺れ(台帳 r1126-094 追記3・社長「場面場面の振動とかそういうのちゃんとして」) ----
//  行ID → 強さ(1 小さく / 2 ふつう / 3 強く)。音の帯は音と同時、遺体を見つける行は暗転が明けるときに 1。
//  端末の振動は、navigator.vibrate がある端末(Android)だけ短く。iPhone は画面の揺れと音で伝える。動きを減らす設定の端末では、どちらも出さない
const XMAS_NOVEL_SHAKE = Object.freeze({
  '1-3-1': 2, '2-1-10': 1, '2-3-4': 1, '2-3-7': 1, '2-3-9b': 1, '2-3-9c': 2, '2-5-1': 2, '5-4-4': 1, '6-5-1': 3, '6-7-4b': 2,
  '7-P1-13': 1, '7-P3-11': 1, '7-P3-12': 1, '7-W-8': 1, '9-1-4': 1, '10-2-6': 2,
  '2-X-2': 3, '5-X-3': 3, '6-X-4': 3, '6-X-5': 2, '6-X-8': 2, '2-Y-9': 3, '2-Y-17': 1, '10-X-8': 3,
  'B-2': 1, 'B-3': 1, 'B-4': 2, 'B-13': 2, '1-O-22': 1, '12-3-2': 1, '12-4-2': 1, '12-4-5': 1,
});
const XMAS_NOVEL_SHAKE_PX = [0, 2.5, 5, 9];
const XMAS_NOVEL_BUZZ = [0, 20, 45, [70, 40, 90]];
const xmasNovelQuake = (el, lv) => {
  const a = XMAS_NOVEL_SHAKE_PX[lv] || 0;
  if (!a) return;
  try { if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) { /* 分からなければ揺らす */ }
  if (el && typeof el.animate === 'function') {
    try {
      el.animate([{ transform: 'none' }, { transform: `translate(${-a}px, ${a / 2}px)` }, { transform: `translate(${a}px, ${-a / 3}px)` }, { transform: `translate(${-a * 0.6}px, ${a / 3}px)` },
        { transform: `translate(${a * 0.35}px, 0)` }, { transform: 'none' }], { duration: 240 + lv * 100, easing: 'ease-out' });
    } catch (e) { /* 揺れなくても続ける */ }
  }
  try { if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(XMAS_NOVEL_BUZZ[lv]); } catch (e) { /* ふるえなくても続ける */ }
};

// ---- 立ち絵 ----
//  助手はサンタのきせかえの立ち絵(stand-santa。ドラは顔の絵なので santa の顔)。イチーカ・もちまるは絵が1枚。謎の客2人・？？？は影
const XMAS_NOVEL_FACES = Object.freeze(['normal', 'happy', 'wink', 'surprise', 'troubled', 'angry', 'crying', 'excited']);
// 台詞の行の立ち絵の人。ふだんは w。名札(n)だけの12年前の人(カノン・祖父など)は、その行の背景が「12年前」のときだけ絵を出す
//   (12年前の場面の外では名札だけ。幼いきゅうこの絵を早い章で出さない)。scene が無いときは出さない
const xmasNovelRowWho = (row, scene) => {
  if (!row || row.t !== 'line' || row.n === '？？？') return '';
  if (row.w) return row.w;
  const id = typeof XMAS_NOVEL_PAST_FIGURES !== 'undefined' ? XMAS_NOVEL_PAST_FIGURES[row.n] : '';
  if (!id || !scene || !Array.isArray(scene.rows)) return '';
  const i = scene.rows.indexOf(row);
  if (!/12年前/.test(xmasNovelSceneBgName(scene, i >= 0 ? i : 0))) return '';
  const alt = typeof XMAS_NOVEL_PAST_FACE_ALT !== 'undefined' && XMAS_NOVEL_PAST_FACE_ALT[id] ? XMAS_NOVEL_PAST_FACE_ALT[id][row.e] : '';
  return alt || id;
};
// Android の軽い表示(r1210-002 追記5): 立ち絵・ドラの顔は、出す大きさに合わせた小さい版(images/small-art/・tools/image/make-small-art.js)を使う。
//   原寸の立ち絵は1枚ほどくと 13MB あり、読み進めるとほどいた絵がたまって Android の描画が落ちていた。
// ★iPhone・iPad でも小さい版を使う(2026-12-14 社長 OK・台帳 r1210-002 追記12)。iPhone は元の絵のままで、事件簿を80秒読むと
//   絵の置き場が 297MB(小さい版なら 148MB)まで増えた(docs/progress/crash-routes-2026-12-13/stage2/novel-images/README.md)。
//   ほかの軽い表示(mh-lite-fx の CSS)は Android だけのまま。パソコンは元の絵のまま
const XMAS_NOVEL_SMALL_ART_IOS = (() => { try { if (typeof navigator === 'undefined') return false; const ua = String(navigator.userAgent || ''); return /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && Number(navigator.maxTouchPoints) > 1); } catch (e) { return false; } })();
const xmasNovelLiteSrc = (src) => (((typeof MH_LITE_FX !== 'undefined' && MH_LITE_FX) || XMAS_NOVEL_SMALL_ART_IOS) && typeof mhSmallArt === 'function' ? mhSmallArt(src) : src);
const xmasNovelFigureSrc = (who, e) => {
  const c = xmasNovelCastOf(who);
  if (!c) return null;
  // 眠った顔(sleep)はドラの顔の絵だけにある(santa/dra_sleep.PNG・r1126-077 眠りのドラ)。ほかの人は normal に戻す
  const face = XMAS_NOVEL_FACES.includes(e) || (who === 'dra' && e === 'sleep') ? e : 'normal';
  if (c.kind === 'assistant') {
    const dir = typeof STORY_OUTFIT_DIRS !== 'undefined' && STORY_OUTFIT_DIRS && STORY_OUTFIT_DIRS.santa ? STORY_OUTFIT_DIRS.santa : '';
    if (!dir) return null;
    if (who === 'dra') return { src: xmasNovelLiteSrc(typeof assistantArtFile === 'function' ? assistantArtFile(`${dir}/dra_${face}.PNG`) : `${dir}/dra_${face}.PNG`), face: true };
    const art = (p) => (typeof assistantArtFile === 'function' ? assistantArtFile(p) : p); // 重い絵は WebP(r1126-095)
    return { src: xmasNovelLiteSrc(art(`${dir.replace(/\/santa$/, '/stand-santa')}/${who}_${face}.png`)), fallback: art(`${dir}/${who}_${face}.PNG`) };
  }
  if (c.kind === 'monster' || c.kind === 'guest') return { src: c.art };
  // ワトソンくんの表情差分(記録中・驚き・考え中・ひらめき・乱れ)。指定が無い行は「ふつう」
  if (c.kind === 'laptop' && c.faceArt && c.faceArt.normal) {
    const wf = Object.prototype.hasOwnProperty.call(c.faceArt, e) ? e : 'normal';
    return { src: c.faceArt[wf], fallback: wf === 'normal' ? '' : c.faceArt.normal };
  }
  return null;
};
// deep … 影の外側の色 / gid … 色のちがう影が同じ画面に並んでも混ざらないよう、色ごとに別の id(ピンクの影・2026-11-30)
const XmasNovelShadow = ({ tone = '#2a3350', label = '', hat = false, deep = '#05070e', gid = 'mh-nv-shadow-g' }) => (
  <svg viewBox="0 0 200 300" style={{ height: '92%', maxWidth: '100%' }} aria-label={label}>
    <defs>
      <radialGradient id={gid} cx="50%" cy="30%" r="70%"><stop offset="0%" stopColor={tone} /><stop offset="100%" stopColor={deep} /></radialGradient>
    </defs>
    <circle cx="100" cy="78" r="44" fill={`url(#${gid})`} stroke="rgba(232,196,106,.35)" strokeWidth="1.5" />
    {hat && <><path d="M54 66 C70 18 120 6 150 40 L146 52 C130 40 116 44 108 58 Z" fill="#05070e" stroke="rgba(200,40,40,.55)" strokeWidth="1.5" /><circle cx="152" cy="44" r="9" fill="#05070e" stroke="rgba(200,40,40,.55)" strokeWidth="1.5" /></>}
    <path d="M20 300 C24 200 60 140 100 136 C140 140 176 200 180 300 Z" fill={`url(#${gid})`} stroke="rgba(232,196,106,.35)" strokeWidth="1.5" />
  </svg>
);
const XmasNovelLaptop = () => (
  <svg viewBox="0 0 240 170" style={{ width: 'min(54vw, 260px)', marginBottom: '22%' }} aria-label="ワトソンくん">
    <rect x="30" y="10" width="180" height="118" rx="8" fill="#0b1430" stroke="#e8c46a" strokeWidth="2" />
    <rect x="40" y="20" width="160" height="98" rx="4" fill="#123a5c" />
    <text x="120" y="66" textAnchor="middle" fontSize="20" fill="#9ee7ff" fontWeight="700">W</text>
    <rect x="70" y="80" width="100" height="4" rx="2" fill="#9ee7ff" opacity=".6"><animate attributeName="opacity" values=".2;.8;.2" dur="1.6s" repeatCount="indefinite" /></rect>
    <path d="M8 140 L232 140 L218 158 L22 158 Z" fill="#1b2a52" stroke="#e8c46a" strokeWidth="2" />
  </svg>
);
// シルエットの笑い(名前を伏せた声で「ふふ」「あはは」)。笑い声は audio/se-xmas-novel-laugh.mp3(XMAS_NOVEL_LAUGH_SE)で鳴らす
const xmasNovelIsSilhouette = (row) => !!(row && /黒いサンタのシルエット|黒いサンタの影/.test(row.x || ''));
const xmasNovelIsLaugh = (row) => !!(row && /ふふ|あはは|ははは/.test(row.x || ''));
// ---- 立ち絵の見せ方(r1126-067) ----
//  寄り(close): 胸から上を大きく / ふだん(normal): 頭から腰 / 引き(far): 全身を小さめ。台本の〔立ち:寄り〕〔立ち:引き〕の印(行 f > 場面 frame > ふだん)。
//  絵ごとに描かれている範囲が違う(助手は頭〜太もも、謎の客2人とモンスターは全身)ので、絵の上から何割の所に胸・腰があるか(chest・waist)と、
//  左右の透明な余白を除いた絵の範囲(l・r)を持つ。文字の箱の上の縁(名札の上)で絵を切って下をぼかすので、箱の裏に体が透けず、名札も手や顔にかからない。
//  横長の画面で箱が右に寄り重ならないときは、画面の下の縁で切る。絵の縦横の比率は変えない
const XMAS_NOVEL_FRAMES = Object.freeze(['close', 'normal', 'far']);
const XMAS_NOVEL_MARKS = Object.freeze({
  atsu: { chest: 0.62, waist: 0.9, l: 0.15, r: 0.76, eye: 0.316, chin: 0.437, ar: 1.082 },
  myua: { chest: 0.6, waist: 0.82, l: 0.03, r: 0.97, eye: 0.35, chin: 0.441, ar: 0.811 },
  sorashido: { chest: 0.6, waist: 0.86, l: 0.01, r: 0.84, eye: 0.292, chin: 0.437, ar: 1.018 },
  kiki: { chest: 0.6, waist: 0.81, l: 0.01, r: 0.93, eye: 0.348, chin: 0.443, ar: 0.5935 },
  momosuke: { chest: 0.62, waist: 0.76, l: 0.12, r: 0.93, eye: 0.335, chin: 0.43, ar: 0.946 },
  kyuko: { chest: 0.6, waist: 0.77, l: 0.28, r: 0.9, eye: 0.349, chin: 0.45, ar: 1.259 },
  erubin: { chest: 0.65, waist: 0.94, l: 0.09, r: 0.76, eye: 0.306, chin: 0.445, ar: 1.501 },
  // 謎の客2人は全身の絵1枚(r1126-076。胸から上の *_stand.png は事件簿では使わない)。表情の差分が無いので、助手と同じく寄り・ふだん・引きで切り分ける。
  //   全身の幅(コート・杖・裾)で大きさが頭打ちになり、寄りでも顔が小さかった(r1126-115 追記15)→ 寄りは肩が置き場の外へはみ出してよい幅(closeW)まで大きくする
  kuroba: { chest: 0.22, waist: 0.42, l: 0.04, r: 0.96, closeW: 1.9, eye: 0.0896, chin: 0.133, ar: 0.334, kl: 0.2, kr: 0.8 },
  shirase: { chest: 0.24, waist: 0.38, l: 0.03, r: 0.97, closeW: 1.6, eye: 0.126, chin: 0.177, ar: 0.3306, kl: 0.2, kr: 0.8 },
  // 12年前の人(全身の絵1枚・2026-11-29)。s … 大きさ(子どもは元の絵でも大人の7〜8割の背で描かれているので、その比で小さく出す。切れ目の高さはそのまま)
  kanon: { chest: 0.24, waist: 0.42, l: 0.03, r: 0.97, closeW: 1.6 },
  kyuko_child: { chest: 0.3, waist: 0.52, l: 0.03, r: 0.97, closeW: 1.5, s: 0.76 },
  grandfather: { chest: 0.25, waist: 0.4, l: 0.03, r: 0.97, closeW: 1.4 },
  momosuke_child: { chest: 0.32, waist: 0.52, l: 0.03, r: 0.97, closeW: 1.5, s: 0.8 },
  momosuke_mother: { chest: 0.22, waist: 0.4, l: 0.03, r: 0.97, closeW: 1.6 },
  ichika_child: { chest: 0.27, waist: 0.45, l: 0.03, r: 0.97, closeW: 1.5, s: 0.86 }, // 12年前のイチーカ(9歳くらい・人魚の尾びれまで全身)
  ichika_child_cry: { chest: 1, waist: 1, l: 0.05, r: 0.95 }, // 同じ子の胸から上の泣き顔(全身の絵は無いので、切らずに出す)
  ghostwin: { chest: 1, waist: 1, l: 0.03, r: 0.97 }, // 亡霊の白い影(窓の外に立つ全身・カノンの亡霊 r1202-013)
  ghostkneel: { chest: 1, waist: 1, l: 0.03, r: 0.97 }, // 亡霊の白い影(眠る子の枕もとに膝をつく・横長)
  ichika: { chest: 0.42, waist: 0.66, l: 0.32, r: 0.68, eye: 0.231, chin: 0.287, ar: 1 },
  mochimaru: { chest: 0.5, waist: 0.75, l: 0.18, r: 0.82 },
  dra: { chest: 1, waist: 1, l: 0.1, r: 0.9 }, // 顔だけの絵なので顔の長さはそろえない(そろえると小さな顔が浮く・AT-2611E-137)
  shadow: { chest: 0.58, waist: 0.82, l: 0.1, r: 0.9 },
  pinkpair: { chest: 1, waist: 1, l: 0.03, r: 0.97 }, // ピンクの栞の話の2人の絵(全身を切らずに出す)
  pinkclose: { chest: 0.56, waist: 0.8, l: 0.08, r: 0.92 }, // 2人の絵の寄り(上半身を画面いっぱいに。下は切る)
  boss: { chest: 0.5, waist: 0.72, l: 0.05, r: 0.95 },
  watson: { chest: 0.62, waist: 0.94, l: 0.11, r: 0.915 }, // 絵(1024×1024)の描かれた範囲は左72〜右937・下959。左はキーボードの台だけが張り出すので、画面(ふた)が真ん中に来るよう 0.11。寄りは画面とちょうつがいまで、ふだんは本体の下の縁まで
});
// <stand-spans> 作り直し: python3 tools/novel/xmas-novel-stand-spans.py --write(手で直さない)
//   人 → 表情 → [寄りの左, 右, ふだんの左, 右, 引きの左, 右](絵の幅に対する割合。見せ方の切れ目より上に描かれている所)
const XMAS_NOVEL_STAND_SPANS = Object.freeze({
  atsu: { normal: [0.232, 0.75, 0.153, 0.756, 0.153, 0.756], happy: [0.044, 0.756, 0.044, 0.756, 0.044, 0.756], wink: [0.179, 0.835, 0.029, 0.871, 0.029, 0.871], surprise: [0.124, 0.991, 0.044, 0.991, 0.044, 0.991], troubled: [0.009, 0.774, 0.009, 0.785, 0.009, 0.803], angry: [0.191, 0.788, 0.185, 0.788, 0.185, 0.788], crying: [0.179, 0.785, 0.126, 0.791, 0.126, 0.791], excited: [0.091, 0.75, 0.065, 0.891, 0.065, 0.891] },
  myua: { normal: [0.032, 0.965, 0.032, 0.965, 0.032, 0.965], happy: [0.007, 0.993, 0.007, 0.993, 0.007, 0.993], wink: [0.032, 0.97, 0.032, 0.97, 0.032, 0.97], surprise: [0.035, 0.978, 0.035, 0.978, 0.035, 0.978], troubled: [0.035, 0.973, 0.035, 0.973, 0.035, 0.973], angry: [0.035, 0.978, 0.035, 0.978, 0.035, 0.978], crying: [0.037, 0.968, 0.037, 0.968, 0.037, 0.968], excited: [0.032, 0.975, 0.032, 0.975, 0.032, 0.975] },
  sorashido: { normal: [0.264, 0.803, 0.01, 0.829, 0.01, 0.837], happy: [0.212, 0.943, 0.096, 0.961, 0.093, 0.961], wink: [0.225, 0.99, 0.114, 0.99, 0.104, 0.99], surprise: [0.023, 0.79, 0.023, 0.876, 0.023, 0.876], troubled: [0.104, 0.92, 0.104, 0.92, 0.104, 0.92], angry: [0.223, 0.782, 0.199, 0.782, 0.199, 0.782], crying: [0.269, 0.795, 0.264, 0.795, 0.264, 0.795], excited: [0.155, 0.907, 0.111, 0.907, 0.111, 0.907] },
  kiki: { normal: [0.064, 0.838, 0.051, 0.855, 0.014, 0.932], happy: [0.068, 0.831, 0.068, 0.858, 0.041, 0.953], wink: [0.074, 0.845, 0.074, 0.845, 0.044, 0.878], surprise: [0.068, 0.973, 0.068, 0.973, 0.041, 0.973], troubled: [0.057, 0.926, 0.057, 0.929, 0.034, 0.986], angry: [0.064, 0.909, 0.037, 0.966, 0.03, 0.966], crying: [0.064, 0.892, 0.064, 0.892, 0.03, 0.959], excited: [0.061, 0.905, 0.061, 0.905, 0.037, 0.956] },
  momosuke: { normal: [0.223, 0.864, 0.124, 0.864, 0.124, 0.918], happy: [0.007, 0.941, 0.007, 0.941, 0.007, 0.941], wink: [0.2, 0.873, 0.2, 0.901, 0.143, 0.901], surprise: [0.052, 0.993, 0.052, 0.993, 0.052, 0.993], troubled: [0.237, 0.859, 0.237, 0.859, 0.19, 0.88], angry: [0.207, 0.892, 0.207, 0.908, 0.195, 0.908], crying: [0.228, 0.862, 0.228, 0.862, 0.228, 0.862], excited: [0.11, 0.965, 0.11, 0.965, 0.11, 0.965] },
  kyuko: { normal: [0.404, 0.828, 0.35, 0.842, 0.302, 0.903], happy: [0.209, 0.838, 0.209, 0.849, 0.209, 0.979], wink: [0.311, 0.993, 0.29, 0.993, 0.285, 0.993], surprise: [0.297, 0.849, 0.297, 0.849, 0.232, 0.849], troubled: [0.374, 0.807, 0.325, 0.807, 0.288, 0.807], angry: [0.325, 0.814, 0.309, 0.852, 0.218, 0.974], crying: [0.376, 0.831, 0.339, 0.831, 0.267, 0.842], excited: [0.007, 0.872, 0.007, 0.891, 0.007, 0.891] },
  erubin: { normal: [0.204, 0.737, 0.124, 0.753, 0.089, 0.753], happy: [0.041, 0.73, 0.007, 0.755, 0.007, 0.767], wink: [0.229, 0.773, 0.098, 0.792, 0.087, 0.792], surprise: [0.156, 0.993, 0.096, 0.993, 0.078, 0.993], troubled: [0.158, 0.741, 0.076, 0.744, 0.076, 0.744], angry: [0.105, 0.748, 0.03, 0.81, 0.03, 0.815], crying: [0.19, 0.76, 0.135, 0.783, 0.135, 0.794], excited: [0.089, 0.934, 0.062, 0.934, 0.037, 0.934] },
});
// </stand-spans>
// 見せ方ごとの「切れ目(絵の上から何割)」・見える高さ(箱の上の空きに対する割合)・絵の幅の上限(置き場の幅に対する割合)
const XMAS_NOVEL_FRAME_FIT = Object.freeze({
  close: { cut: 'chest', vis: 0.84, maxW: 1.12 },
  normal: { cut: 'waist', vis: 0.74, maxW: 0.94 },
  far: { cut: 'all', vis: 0.6, maxW: 0.66 },
  pair: { cut: 'all', vis: 0.6, maxW: 0.92 }, // 2人の影絵(横長の絵を、横幅いっぱい・切らずに)
  pairclose: { cut: 'chest', vis: 0.92, maxW: 2.3 }, // 2人の影絵の寄り(横は画面からはみ出してよい)
});
const xmasNovelFrameOf = (row, scene) => {
  const f = (row && row.f) || (scene && scene.frame) || 'normal';
  return XMAS_NOVEL_FRAMES.includes(f) ? f : 'normal';
};
// 顔の大きさをそろえる(AT-2611E-137)。eye・chin … 絵の上から何割の所に目(両目の真ん中)・顎があるか / ar … 絵の 幅÷高さ / kl・kr … 画面の中に残す横の範囲(既定は l・r)。
//   助手は表情ごとにポーズが違うので、残す範囲は表 XMAS_NOVEL_STAND_SPANS(見せ方の切れ目より上に描かれている所)から取る。
//   顔の印を持つ人は、目から顎の長さが同じになる高さで描く。長さは、その画面で印を持つ全員が「頭が上のボタン列にかからない・ふだんの表情の残す範囲が置き場から
//   はみ出ない」に収まる最大の値(見せ方ごとに XMAS_NOVEL_FACE を上限に、寄り ≥ ふだん ≥ 引き)。腕・指を広げた表情でそれでもはみ出すときだけ、その絵を縮める。
//   顔の印の無い人(もちまる・ワトソンくん・影・12年前の人)は前の置き方のまま
const XMAS_NOVEL_FACE = Object.freeze({ close: 0.1, normal: 0.075, far: 0.035 }); // 目から顎の長さ ÷ 箱の上の空き(大きすぎる画面での上限)
const xmasNovelKeepSpan = (who, m, frame, face) => {
  const k = XMAS_NOVEL_FRAMES.indexOf(frame) * 2;
  const tb = typeof XMAS_NOVEL_STAND_SPANS !== 'undefined' && XMAS_NOVEL_STAND_SPANS[who];
  if (tb) {
    const v = tb[face] || tb.normal;
    if (v) return [v[k], v[k + 1]];
  }
  return [m.kl != null ? m.kl : m.l, m.kr != null ? m.kr : m.r];
};
// 大きさをそろえる基準の幅: その人のふだんの表情の残す範囲(みゅあの羽は端で切れてよいので体の幅)。腕を広げた表情がはみ出すときは、その絵だけ縮める
const XMAS_NOVEL_FACE_KEEP = Object.freeze({ myua: [0.2, 0.8] });
const xmasNovelKeepBase = (who, m, frame) => {
  const [l, r] = XMAS_NOVEL_FACE_KEEP[who] || xmasNovelKeepSpan(who, m, frame, 'normal');
  return r - l;
};
const xmasNovelFaceTarget = (stageW, avail) => {
  const out = {};
  let prev = Infinity;
  XMAS_NOVEL_FRAMES.forEach((frame) => {
    const fit = XMAS_NOVEL_FRAME_FIT[frame];
    let t = Math.min(prev, avail * XMAS_NOVEL_FACE[frame]);
    Object.entries(XMAS_NOVEL_MARKS).forEach(([who, m]) => {
      if (!(m.chin > m.eye) || !(m.ar > 0)) return;
      const face = m.chin - m.eye;
      const cutF = fit.cut === 'all' ? 1 : Math.min(1, Math.max(0.2, m[fit.cut]));
      const keep = Math.max(0.2, xmasNovelKeepBase(who, m, frame));
      t = Math.min(t, (face * avail) / cutF, (face * stageW) / (m.ar * keep));
    });
    out[frame] = t;
    prev = t;
  });
  return out;
};
// 置き場(.mh-nv-fig)の大きさと文字の箱から、絵の大きさと位置を決める(純粋な計算。検査からも呼ぶ)
//   stageW/H: 置き場の幅・画面の高さ / top: 上のボタン列の下 / cutY: 絵を切る高さ / ar: 絵の 幅÷高さ / who・face: 人と表情(残す範囲の表を引く)
const xmasNovelPlaceFig = ({ stageW, top, cutY, ar, mark, frame, who = '', face = 'normal' }) => {
  const fit = XMAS_NOVEL_FRAME_FIT[frame] || XMAS_NOVEL_FRAME_FIT.normal;
  const m = mark || XMAS_NOVEL_MARKS.shadow;
  const cutF = fit.cut === 'all' ? 1 : Math.min(1, Math.max(0.2, m[fit.cut]));
  const avail = Math.max(60, cutY - top);
  if (m.chin > m.eye && m.ar > 0) {
    const fr = XMAS_NOVEL_FRAME_FIT[frame] ? frame : 'normal';
    let h = xmasNovelFaceTarget(stageW, avail)[fr] / (m.chin - m.eye);
    if (h * cutF > avail) h = avail / cutF;
    const [kl0, kr0] = XMAS_NOVEL_FACE_KEEP[who] && face === 'normal' ? XMAS_NOVEL_FACE_KEEP[who] : xmasNovelKeepSpan(who, m, fr, face);
    const [kl, kr] = XMAS_NOVEL_FACE_KEEP[who] ? [Math.max(kl0, XMAS_NOVEL_FACE_KEEP[who][0]), Math.min(kr0, XMAS_NOVEL_FACE_KEEP[who][1])] : [kl0, kr0];
    if (h * ar * (kr - kl) > stageW) h = stageW / (ar * (kr - kl)); // 腕・指を広げた表情は、切れないところまで縮める
    const w = h * ar;
    let left = stageW / 2 - w * ((m.l + m.r) / 2); // ふだんは体の真ん中を置き場の真ん中に(表情が替わっても体が動かない)
    if (w * (kr - kl) <= stageW + 1) left = Math.max(-w * kl, Math.min(stageW - w * kr, left)); // 残す範囲(立てた指・広げた腕)が端で切れないよう寄せる
    return { w: Math.round(w), h: Math.round(h), left: Math.round(left), top: Math.round(cutY - h * cutF) };
  }
  const span = Math.max(0.2, (m.r - m.l)); // 透明な余白を除いた絵の幅(絵の幅に対する割合)
  let h = (avail * fit.vis) / cutF;
  const maxH = (stageW * ((frame === 'close' && m.closeW) || fit.maxW)) / (ar * span); // closeW … 寄りだけの幅の上限(全身の絵の人)
  if (h > maxH) h = maxH;
  if (h * cutF > avail) h = avail / cutF; // 頭が上のボタン列にかからない
  if (m.s > 0 && m.s < 1) h *= m.s; // 子どもは小さく(切れ目は同じ高さのまま、頭が下がる)
  const w = h * ar;
  const left = stageW / 2 - w * ((m.l + m.r) / 2); // 描かれている所の真ん中を置き場の真ん中に
  return { w: Math.round(w), h: Math.round(h), left: Math.round(left), top: Math.round(cutY - h * cutF) };
};
const useXmasNovelPlace = (who, frame, artKey) => {
  const ref = useRef(null);
  useEffect(() => {
    const fig = ref.current;
    if (!fig) return undefined;
    let raf = 0;
    const fit = () => {
      raf = 0;
      const art = fig.firstElementChild;
      const stage = fig.parentElement;
      if (!art || !stage) return;
      let ar = 0;
      if (art.tagName === 'IMG') { if (!art.naturalWidth || !art.naturalHeight) return; ar = art.naturalWidth / art.naturalHeight; }
      else {
        const vb = art.tagName === 'svg' && art.viewBox && art.viewBox.baseVal;
        ar = vb && vb.width && vb.height ? vb.width / vb.height : (art.classList.contains('mh-nv-boss') ? 985 / 1347 : 0.7);
      }
      const s = stage.getBoundingClientRect();
      const f = fig.getBoundingClientRect();
      const box = document.querySelector('[data-xmas-novel-box]');
      const bar = document.querySelector('.mh-nv-top');
      const b = box ? box.getBoundingClientRect() : null;
      const overlapX = b && b.height ? Math.min(f.right, b.right) - Math.max(f.left, b.left) > f.width * 0.3 : false;
      // 名札は箱の上の縁から 15px はみ出るので、その上で切る
      const cutY = overlapX ? b.top - s.top - 20 : s.height;
      const top = bar ? bar.getBoundingClientRect().bottom - s.top + 8 : 56;
      const fm = art.tagName === 'IMG' ? String(art.currentSrc || art.src || '').match(new RegExp(`/${who}_([a-z]+)\\.`)) : null; // 表情(残す範囲の表を引く)
      const p = xmasNovelPlaceFig({ stageW: f.width, top, cutY, ar, mark: XMAS_NOVEL_MARKS[who], frame, who, face: fm ? fm[1] : 'normal' });
      fig.style.height = `${Math.max(0, Math.round(cutY))}px`;
      Object.assign(art.style, { position: 'absolute', left: `${p.left}px`, top: `${p.top}px`, width: `${p.w}px`, height: `${p.h}px`, maxWidth: 'none', maxHeight: 'none', margin: '0' });
      fig.setAttribute('data-placed', '');
      fig.setAttribute('data-xmas-novel-frame', frame);
    };
    const later = () => { if (!raf) raf = requestAnimationFrame(fit); };
    later();
    const art = fig.firstElementChild;
    if (art && art.tagName === 'IMG') art.addEventListener('load', later);
    const box = document.querySelector('[data-xmas-novel-box]');
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(later) : null;
    if (ro) { if (box) ro.observe(box); if (fig.parentElement) ro.observe(fig.parentElement); }
    window.addEventListener('resize', later);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      if (art && art.tagName === 'IMG') art.removeEventListener('load', later);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', later);
    };
  }, [who, frame, artKey]);
  return ref;
};
// ピンクの栞の話の2人の絵(79-xmas-novel-sil-art.jsx)。地の文に合わせて、絵の2人を桃色の影で出す
const XmasNovelPinkPair = ({ tab, dim = false }) => {
  const ref = useXmasNovelPlace(tab.close ? 'pinkclose' : 'pinkpair', tab.close ? 'pairclose' : 'pair', `${tab.key}-${tab.close ? 'c' : 'f'}`);
  return (
    <div ref={ref} className={`mh-nv-fig pinksil pair${tab.close ? ' close' : ''}${tab.tone ? ' tone' : ''}${dim ? ' dim' : ''}`} data-xmas-novel-pink-art={tab.key} data-xmas-novel-pink-frame={tab.close ? 'close' : 'far'}>
      <img src={tab.src} alt="" draggable={false} />
    </div>
  );
};
const XmasNovelGhostSil = ({ gh, dim }) => {
  const ref = useXmasNovelPlace(gh.mark, gh.frame, gh.key);
  return (
    <div ref={ref} className={`mh-nv-fig ghostsil${dim ? ' dim' : ''}`} data-xmas-novel-ghost-art={gh.key}>
      <img src={gh.src} alt="" draggable={false} />
    </div>
  );
};
const XmasNovelFigure = (props) => {
  const { row } = props;
  // カノンの亡霊の白い影(r1202-013)。行の表(XMAS_NOVEL_GHOST_ROWS)に当たる行だけ
  const gh = typeof xmasNovelGhostFor === 'function' ? xmasNovelGhostFor(props.scene, row) : null;
  // 結末の一枚絵(背景の名前が xmas_end_ で始まる絵)には人物が描かれているので、その間は立ち絵を出さない(r1202-013 END-KG1)
  if (props.scene && Array.isArray(props.scene.rows) && /^xmas_end_/.test(xmasNovelSceneBgName(props.scene, Math.max(0, props.scene.rows.indexOf(row))))) return null;
  if (gh) return <XmasNovelGhostSil gh={gh} dim={props.dim} key={`ghost-${gh.key}`} />;
  const tab = props.scene && props.scene.pink && typeof xmasNovelPinkTabFor === 'function' ? xmasNovelPinkTabFor(props.scene, row) : null;
  if (tab) return <XmasNovelPinkPair tab={tab} dim={props.dim} key={`pink-${tab.key}-${tab.close ? 'c' : 'f'}`} />;
  if (props.scene && props.scene.pink && row && row.t === 'band') return null;
  const pw = row && row.t === 'line' && !row.w ? xmasNovelRowWho(row, props.scene) : ''; // 名札だけの12年前の人
  const r2 = pw ? { ...row, w: pw } : row;
  const who = !row ? '' : (row.t === 'band' ? 'boss' : (row.n === '？？？' ? 'boss' : (r2.w || '')));
  // 影だけの夜は、話し手も全身の影(寄りだと桃色の塊になって誰か分からない)
  return <XmasNovelFigureArt {...props} row={r2} who={who} frame={props.scene && props.scene.pink ? 'far' : xmasNovelFrameOf(row, props.scene)} key={`${who}-${(row && row.e) || ''}`} />;
};
//  初めて出る人の名札。肩書きは台本で本人や周りが名乗る物だけ(助手たちは名前だけ)。名前は名札と同じ呼び名(フルネームは本人が名乗るまで出さない)
const XMAS_NOVEL_INTRO_ROLE = Object.freeze({ ichika: 'ペンションのオーナー', mochimaru: 'ペンションの世話役', kuroba: '招かれざる客', shirase: '招かれざる客' });
const XmasNovelIntro = ({ c, fast, ruby }) => (c ? (
  <div className={`mh-nv-intro mh-nv-serif${fast ? ' fast' : ''}`} data-xmas-novel-intro={c.id}>
    {XMAS_NOVEL_INTRO_ROLE[c.id] && <span className="role">{XMAS_NOVEL_INTRO_ROLE[c.id]}</span>}
    <span className="nm">{xmasNovelRubyText(c.name, ruby)}</span>
    <span className="bar" />
  </div>
) : null);
const XmasNovelFigureArt = ({ row, dim = false, who = '', frame = 'normal', enter = null, scene = null }) => {
  const [broken, setBroken] = useState(0);
  const ek = enter && enter.kind ? ` enter-${enter.kind}${enter.fast ? ' fast' : ''}` : '';
  const ref = useXmasNovelPlace(who, frame, `${row ? row.id : ''}-${broken}`);
  if (row && row.t === 'band' && xmasNovelIsSilhouette(row)) return <div ref={ref} className={`mh-nv-fig${dim ? ' dim' : ''}`} key={`band-${row.id}`}><XmasNovelBossShadow /></div>;
  if (!row || row.t !== 'line') return null;
  const key = `${row.w || row.n}-${row.e || ''}`;
  // 名前を伏せた話し手(？？？)には影を出さない。声と文の見た目(震え・赤み)だけで見せる(台帳 r1129 影は本当に現れた場面だけ)
  // 名前を伏せた話し手(？？？)が実際に話す行だけ、黒いサンタの影(目だけ赤)。話す間は輪郭がにじんで息づく。笑い声は揺れる。
  //   選択肢を待つ間・危ない選択の飾りには出さない(どれが死ぬ選択か分かってしまうため・台帳 r1129 言い直し)
  if (row.n === '？？？') return <div ref={ref} className={`mh-nv-fig voice${dim ? ' dim' : ''}${xmasNovelIsLaugh(row) ? ' laugh' : ''}`} key={key} data-xmas-novel-voice-shadow><XmasNovelBossShadow /></div>;
  if (!row.w) return null;
  const c = xmasNovelCastOf(row.w);
  const fig = xmasNovelFigureSrc(row.w, row.e);
  const intro = enter && enter.kind === 'first' && enter.intro ? <XmasNovelIntro c={c} fast={enter.fast} ruby={enter.ruby} /> : null;
  // ピンクの栞の話(見出しの「影絵: 桃」)は、人物を桃色の影で出す。2人の場面は XmasNovelPinkPair(描き下ろしの絵)、
  //   それ以外の話し手(カーテンのこちら側の人)は、その人の立ち絵を桃色の影にする(前は名前の無い丸い人影・2026-12-01 社長)
  const pk = !!(scene && scene.pink);
  const pkOld = pk && typeof XMAS_NOVEL_PINK_OLD_SCENES !== 'undefined' && XMAS_NOVEL_PINK_OLD_SCENES.includes(scene.id);
  if (pk && (pkOld || !fig || broken >= 2)) return <div ref={ref} className={`mh-nv-fig pink${dim ? ' dim' : ''}${ek}`} key={key} data-xmas-novel-pink-shadow={row.w}><XmasNovelShadow tone="#7fd8e0" deep="#1d6c78" gid="mh-nv-shadow-pink" label={c ? c.name : ''} />{intro}</div>;
  // ワトソンくんの絵が読めないときだけ、前の図形のノートパソコンで出す
  if (row.w === 'watson' && (!fig || broken >= 2)) return <div ref={ref} className="mh-nv-fig" key={key}><XmasNovelLaptop /></div>;
  if (!fig || broken >= 2) return <div ref={ref} className={`mh-nv-fig${dim ? ' dim' : ''}`} key={key}><XmasNovelShadow tone={(c && c.tone) || '#2a3350'} label={c ? c.name : ''} />{intro}</div>;
  const src = broken === 1 && fig.fallback ? fig.fallback : fig.src;
  return (
    <div ref={ref} className={`mh-nv-fig${fig.face ? ' face' : ''}${c && c.sil ? ' sil' : ''}${pk ? ' pinksil' : ''}${dim ? ' dim' : ''}${ek}`} key={key} data-xmas-novel-enter={enter && enter.kind ? enter.kind : undefined} data-xmas-novel-pink-shadow={pk ? row.w : undefined}>
      <img src={src} alt={c ? c.name : ''} draggable={false} onError={() => setBroken((b) => (b === 0 && fig.fallback ? 1 : 2))} />
      {intro}
    </div>
  );
};
const xmasNovelFaceOf = (id) => {
  const c = xmasNovelCastOf(id);
  if (!c) return '';
  if (c.kind === 'assistant') {
    const dir = typeof STORY_OUTFIT_DIRS !== 'undefined' && STORY_OUTFIT_DIRS && STORY_OUTFIT_DIRS.santa ? STORY_OUTFIT_DIRS.santa : '';
    return dir ? (typeof assistantArtFile === 'function' ? assistantArtFile(`${dir}/face/${id}_normal.PNG`) : `${dir}/face/${id}_normal.PNG`) : '';
  }
  return c.face || '';
};

// ---- 人の並び(パネル・人を選ぶ問い) ----
// 倒れた影(死ぬ場面。死体の絵は使わず、人型の影が横たわる)
const XmasNovelFallen = () => (
  <svg className="mh-nv-fallen" viewBox="0 0 300 80" aria-label="倒れた影" data-xmas-novel-fallen>
    <defs><radialGradient id="mh-nv-fallen-g" cx="50%" cy="60%" r="60%"><stop offset="0%" stopColor="rgba(0,0,0,.95)" /><stop offset="100%" stopColor="rgba(0,0,0,.55)" /></radialGradient></defs>
    <ellipse cx="150" cy="66" rx="140" ry="12" fill="rgba(0,0,0,.45)" />
    <circle cx="42" cy="46" r="17" fill="url(#mh-nv-fallen-g)" />
    <path d="M60 40 C90 30 160 30 200 38 L262 44 C274 46 274 56 262 58 L200 60 C160 66 92 66 60 56 Z" fill="url(#mh-nv-fallen-g)" />
    <path d="M110 58 C120 70 150 72 165 66" stroke="rgba(0,0,0,.8)" strokeWidth="9" fill="none" strokeLinecap="round" />
  </svg>
);
// 亡くなっているのが見つかる行(台本の〔遺体:黒羽〕・r1126-065)。その人の絵を真っ黒の影にして横に倒し、床に血だまりが広がる。
//   色を持つのは血だけ(手本の作品の見せ方・r1126-065 追記1)。背景は暗く冷たくし、床の近くだけ赤くさす。新しい絵は作らない。
//   助手はサンタのきせかえの全身の絵、謎の客2人・もちまるはいまの画面の絵。lead / partner は A1 で選んだ方 / 選ばなかった方
let xmasNovelBodyLast = { k: '', at: -9 };
const xmasNovelBodyWho = (body, flags) => {
  const lead = flags && flags.f_A1 === 2 ? 'sorashido' : 'atsu';
  if (body === 'lead') return lead;
  if (body === 'partner') return lead === 'atsu' ? 'sorashido' : 'atsu';
  return body || '';
};
// 同じ画面に並べる遺体(2026-11-29 社長「二人で死んでるときはふたりの絵も入れたほうがいいよ。1画面に1人とか決めなくていい」)。
//   ① その行の〔遺体:あつ・きゅうこ〕(body と bodyWith)
//   ② 前後3行の遺体の行の人で、この行の文に名前が出ている人(「あつと、きゅうこが、折り重なって倒れていた」)。
//      別の夜・別の場所で見つかった人は、名前が文に出ないので並ばない。分かれ道の条件(c)が違う行は数えない
//   場面で先に出た人が手前。4人まで。遺された影(79-xmas-novel-deaths.jsx)も同じ決め方
const xmasNovelBodiesOf = (rows, i0, flags) => {
  const row = Array.isArray(rows) ? rows[i0] : null;
  if (!row || !row.body) return [];
  const res = (b) => xmasNovelBodyWho(b, flags);
  const own = (r) => [r.body, ...(Array.isArray(r.bodyWith) ? r.bodyWith : [])].map(res).filter(Boolean);
  const list = [];
  own(row).forEach((w) => { if (!list.includes(w)) list.push(w); });
  const cs = JSON.stringify(row.c || null);
  const tx = String(row.x || '');
  for (let j = Math.max(0, i0 - 3); j <= Math.min(rows.length - 1, i0 + 3); j += 1) {
    const r = rows[j];
    if (j === i0 || !r || r.t !== 'band' || !r.body) continue;
    if (r.c && JSON.stringify(r.c) !== cs) continue;
    own(r).forEach((w) => { const c = xmasNovelCastOf(w); if (c && c.name && tx.includes(c.name) && !list.includes(w)) list.push(w); });
  }
  // 並び順は場面で先に出た人から(続く行で手前と奥が入れ替わって絵が跳ばないように)
  const first = (w) => { for (let j = Math.max(0, i0 - 3); j <= Math.min(rows.length - 1, i0 + 3); j += 1) { const r = rows[j]; if (r && r.body && (j === i0 || !r.c || JSON.stringify(r.c) === cs) && own(r).includes(w)) return j; } return i0; };
  return list.map((w, k) => ({ w, k, at: first(w) })).sort((a, b) => a.at - b.at || a.k - b.k).map((x) => x.w).slice(0, 4);
};
const xmasNovelBodySrc = (who) => {
  const c = xmasNovelCastOf(who);
  if (!c) return '';
  if (c.kind === 'assistant') {
    const dir = typeof STORY_OUTFIT_DIRS !== 'undefined' && STORY_OUTFIT_DIRS && STORY_OUTFIT_DIRS.santa ? STORY_OUTFIT_DIRS.santa : '';
    return dir ? (typeof assistantArtFile === 'function' ? assistantArtFile(`${dir}/${who}_normal.PNG`) : `${dir}/${who}_normal.PNG`) : '';
  }
  return c.art || '';
};
// 背景の絵ごとの床(r1126-065 追記2・社長「倒れてる位置が絵とあってない」)。絵(1536×1024)の中の割合で、
//   x = 倒れている所の左右の中ほど / y = 床・地面の線(体の下がここに来る) / s = 大きさ(奥なら小さく)。
//   画面は絵を cover で敷くので、縦と横で切り取られ方が違う。置く所は XmasNovelBody が画面の大きさから計算し、
//   見えない所・文字の枠の下に入るときは、同じ床の上で左右・上へずらす
const XMAS_NOVEL_BODY_FLOOR = Object.freeze({
  backdoor: { x: 0.5, y: 0.83 }, kitchen: { x: 0.5, y: 0.84 },
  snowfield_cliff: { x: 0.5, y: 0.82, snow: true }, mountain_road: { x: 0.5, y: 0.86, snow: true },
  secret_passage: { x: 0.52, y: 0.84 }, mirror_hall: { x: 0.5, y: 0.88, s: 0.9 },
  guest_room: { x: 0.57, y: 0.64, s: 0.8, lift: true }, // えるびんはベッドの上(横は文字の枠に隠れるので、枕のほうへ上げる)
  study: { x: 0.5, y: 0.82, desk: { x: 0.47, y: 0.585 } }, // 机に突っ伏す人は天板の上 stairs_candle: { x: 0.36, y: 0.82 }, corridor_2f: { x: 0.5, y: 0.86 },
  hall_day: { x: 0.5, y: 0.86 }, hall_night: { x: 0.5, y: 0.86 }, attic: { x: 0.5, y: 0.86 }, attic_party: { x: 0.5, y: 0.86 },
  dining: { x: 0.5, y: 0.86 }, locked_room: { x: 0.5, y: 0.86 },
});
const XMAS_NOVEL_BODY_FLOOR_DEFAULT = { x: 0.5, y: 0.84 };
//  倒れ方。sit = 壁にもたれて座りこんでいる(白瀬・名指しエンド M5)/ slump = 机に突っ伏している(書斎)。ほかは横たわる
const XMAS_NOVEL_BODY_POSE = Object.freeze({ 'C5-4': 'sit', 'END-M5': 'sit', 'C5-X': 'slump' });
const xmasNovelBodyPlace = ({ W, H, bg, pose, kind, ar, sil = false }) => {
  const f = (bg && XMAS_NOVEL_BODY_FLOOR[bg.key]) || XMAS_NOVEL_BODY_FLOOR_DEFAULT;
  const land = W > H;
  const sc = Math.max(W / 1536, H / 1024);
  const dw = 1536 * sc; const dh = 1024 * sc;
  const pxm = String((bg && bg.pos) || '').match(/^(\d+)%/);
  const px = pxm ? Number(pxm[1]) / 100 : 0.5;
  const ox = (W - dw) * px; const oy = (H - dh) / 2;
  const k = f.s || 1;
  let w; let h;
  // 死の場面の影の絵(79-xmas-novel-sil-art.jsx): 座る・机に伏せる・うずくまる絵は、絵の全体を床に立てて置く(下を沈めない)。ar は 幅/高さ
  if (sil && pose === 'sit') {
    h = Math.min((kind === 'monster' ? 0.24 : 0.3) * dh * k, H * (land ? 0.46 : 0.32)); w = h * ar;
    if (w > W * (land ? 0.34 : 0.88)) { w = W * (land ? 0.34 : 0.88); h = w / ar; } // 横の画面は右の文字の枠にかからない大きさに
    return { ...xmasNovelBodyClamp({ X: ox + f.x * dw, Y: oy + f.y * dh, w, hv: h, W, H, land }), w, h, vis: 1, snow: !!f.snow };
  }
  if (pose === 'slump') {
    // 机に突っ伏している: 頭と肩(絵の上の3割)だけを、机の天板の上に伏せて見せる。下は机の手前の板に隠れる
    const d = f.desk || { x: f.x, y: f.y };
    h = Math.min(0.55 * dh * k, H * (land ? 1.1 : 0.62));
    w = h * ar;
    return { ...xmasNovelBodyClamp({ X: ox + d.x * dw, Y: oy + d.y * dh, w, hv: h * 0.22, W, H, land, lift: true }), w, h, vis: 0.22, snow: false };
  }
  if (pose === 'sit') {
    const vis = kind === 'guest' ? 0.95 : 0.45; // 半身の絵はほぼ全部、全身の絵は腰から上だけ見せる(下は床の暗がりに沈める)
    h = (kind === 'guest' ? 0.27 : 0.5) * dh * k; // 絵の全体の高さ
    h = Math.min(h, H * (land ? 0.62 : 0.34) / vis);
    w = h * ar;
    return { ...xmasNovelBodyClamp({ X: ox + f.x * dw, Y: oy + f.y * dh, w, hv: h * vis, W, H, land }), w, h, vis, snow: !!f.snow };
  }
  if (kind === 'guest') {
    // 胸から上の絵で横たわる人(黒羽): 横に倒さず、頭と肩だけを手前に向けて低くつぶして見せる(うつ伏せの頭と肩)。
    //   胸の切れ目は、雪の吹きだまり(外)か床の暗がり(中)に沈める(r1126-065 追記3)
    h = Math.min(0.26 * dh * k, H * (land ? 0.5 : 0.3));
    w = h * ar;
    return { ...xmasNovelBodyClamp({ X: ox + f.x * dw, Y: oy + f.y * dh, w, hv: h * 0.5, W, H, land }), w, h, vis: 0.5, snow: !!f.snow };
  }
  const len = (kind === 'monster' ? 0.17 : 0.27) * dw * k * (sil ? 1.15 : 1);
  w = Math.min(len, W * (land ? 0.4 : 0.86));
  if (sil && ar > 0.5) w *= Math.max(0.75, 0.5 / ar); // 厚みのある絵(丸くなる・2人)は、画面を覆わないよう少し短く
  h = w * ar; // 横に倒すので、絵の幅が体の厚み
  return { ...xmasNovelBodyClamp({ X: ox + f.x * dw, Y: oy + f.y * dh, w, hv: h, W, H, land, lift: f.lift }), w, h, vis: 1, snow: !!f.snow };
};
const xmasNovelBodyClamp = ({ X, Y, w, hv, W, H, land, lift }) => {
  const boxTop = H - (land ? 140 : 170); // 文字の枠の上の端(だいたい)
  let y = Math.min(Y, land && !lift ? H - 10 : boxTop);
  let x = X;
  if (land && y > boxTop) x = Math.min(x, W * 0.4 - w / 2 - 6); // 横は文字の枠が右側。床の高さはそのままで左へ
  x = Math.max(w / 2 + 8, Math.min(W - w / 2 - 8, x));
  y = Math.max(hv + 50, y);
  return { left: x - w / 2, bottom: H - y };
};
// noBlood: 血だまりと床の赤みを出さない(台本の〔血なし〕。凍えて・首を絞められて亡くなった場面・2026-11-28 総点検 5番)
// 台詞・地の文の枠(と上の帯)の位置を測る。文が長いと枠は上へ伸びるので、大きさが変わるたびに測り直す(2026-11-30 社長「死んでるシーンがちょこちょこコメントとかぶってる」)
const useXmasNovelBoxRect = () => {
  const [rect, setRect] = useState(null);
  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const root = document.querySelector('.mh-nv[data-xmas-novel="read"]');
      if (!root) return;
      const r = root.getBoundingClientRect();
      const box = root.querySelector('[data-xmas-novel-box]');
      const bar = root.querySelector('.mh-nv-top');
      const b = box ? box.getBoundingClientRect() : null;
      const next = { top: b && b.height ? Math.round(b.top - r.top) : null, left: b && b.width ? Math.round(b.left - r.left) : null, right: b && b.width ? Math.round(b.right - r.left) : null,
        barBottom: bar ? Math.round(bar.getBoundingClientRect().bottom - r.top) : 56 };
      setRect((v) => (v && v.top === next.top && v.left === next.left && v.right === next.right && v.barBottom === next.barBottom ? v : next));
    };
    const later = () => { if (!raf) raf = requestAnimationFrame(measure); };
    later();
    window.addEventListener('resize', later);
    const root = document.querySelector('.mh-nv[data-xmas-novel="read"]');
    const box = root && root.querySelector('[data-xmas-novel-box]');
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(later) : null;
    if (ro) { if (root) ro.observe(root); if (box) ro.observe(box); }
    const t = setInterval(later, 400); // 枠が作り直されたとき(行が替わったとき)も拾う
    return () => { if (raf) cancelAnimationFrame(raf); window.removeEventListener('resize', later); if (ro) ro.disconnect(); clearInterval(t); };
  }, []);
  return rect;
};
//  slot … 並べるときの何人目か { i, n }(i=0 が手前)。dim … 画面を暗くする幕(並べるときは、いちばん先に描く奥の人だけ。手前の幕が奥の人を暗くしないように)
//  art … 死の場面の影の絵(79-xmas-novel-sil-art.jsx の xmasNovelDeathArtFor)。あれば立ち絵を回した寝姿の代わりにこの絵を黒い影で出す
const XmasNovelBody = ({ who, scene = '', at = 0, bg = null, noBlood = false, slot = null, dim = true, art = null }) => {
  const k = `${scene}:${who}`;
  // 同じ場面で同じ人の影がすぐまた出るとき(間に台詞が1〜2行)は、血が広がり直さないようにする
  const [again] = useState(() => xmasNovelBodyLast.k === k && Math.abs(at - xmasNovelBodyLast.at) <= 4);
  const [ar, setAr] = useState(0);
  const [broken, setBroken] = useState(false);
  const [vp, setVp] = useState(() => ({ W: typeof window !== 'undefined' ? window.innerWidth : 390, H: typeof window !== 'undefined' ? window.innerHeight : 844 }));
  const boxRect = useXmasNovelBoxRect();
  useEffect(() => { xmasNovelBodyLast = { k, at }; }, [k, at]);
  useEffect(() => {
    const on = () => setVp({ W: window.innerWidth, H: window.innerHeight });
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  const c = xmasNovelCastOf(who);
  const src = xmasNovelBodySrc(who);
  // 謎の客2人も全身の絵になったので、倒れ方は助手と同じ(r1126-076)。胸から上の絵の扱い(bust)は、全身の絵が無い客のときだけ
  const bust = !art && !!(c && c.kind === 'guest' && !/_full\.(?:png|webp)$/.test(c.art || ''));
  const kind = c ? (c.kind === 'guest' && !bust ? 'assistant' : c.kind) : '';
  const pose = art ? (art.up ? 'sit' : 'lie') : (XMAS_NOVEL_BODY_POSE[scene] || 'lie');
  const slump = pose === 'slump';
  const sit = pose === 'sit';
  const prone = slump || (!sit && bust);
  // 絵は横たわる姿は 厚み/長さ、立てて置く姿は 幅/高さ
  const r = art ? (art.up ? art.w / art.h : art.h / art.w) : (ar || (bust ? 1 : kind === 'monster' ? 1 : 0.4));
  let p = xmasNovelBodyPlace({ W: vp.W, H: vp.H, bg, pose, kind: kind === 'monster' || who === 'dra' ? 'monster' : kind, ar: r, sil: !!art });
  // 2人以上: 少し小さくして並べる。横たわる人は、2人目から奥(上)へ左右交互に。座る・机に伏せる人は横に並べる。画面の外へは出さない
  if (slot && slot.n > 1) {
    const n = slot.n; const i = slot.i;
    const k2 = (n === 2 ? 0.84 : n === 3 ? 0.72 : 0.62) * (i === 0 ? 1 : 0.92);
    const w2 = p.w * k2; const h2 = p.h * k2;
    const cx = p.left + p.w / 2;
    let dx = 0; let dy = 0;
    if (sit || slump) dx = (i - (n - 1) / 2) * w2 * 1.05;
    else if (i > 0) { dx = (i % 2 === 1 ? 1 : -1) * Math.min(vp.W * 0.26, w2 * 0.55); dy = Math.max(h2 * 0.85, 34) * Math.ceil(i / 2); }
    else { dx = -Math.min(vp.W * 0.05, w2 * 0.1); dy = 10; } // 手前の人も、文の枠にかからないよう少し上げる
    const left = Math.max(8, Math.min(vp.W - w2 - 8, cx + dx - w2 / 2));
    p = { ...p, left, bottom: p.bottom + dy, w: w2, h: h2 };
  }
  // 台詞の枠と重ねない: 血だまり・床の影は体の箱の下へ 14% ほどはみ出すので、そのぶんも含めて枠の上端より上に置く。
  //  横の画面で枠が右にあり、体が枠の左にあるときは重ならないので下げたままでよい。上の帯にかかるほど狭いときは、小さくして収める
  if (boxRect && Number.isFinite(boxRect.top)) {
    const hBox = sit || prone ? p.h * p.vis : p.h;
    const spread = p.w * (sit ? 0.32 : 0.14); // 床の影・血だまりが体の箱の左右へはみ出す分(座る姿の血だまりは左右へ3割)
    let overlapX = boxRect.left == null || (p.left - spread < boxRect.right && p.left + p.w + spread > boxRect.left);
    // 横の画面などで枠が右に寄っているときは、まず左へ寄せて枠から離す(寄せきれなければ上げる)
    if (overlapX && boxRect.left != null && boxRect.left > vp.W * 0.25) {
      const want = boxRect.left - 6 - spread - p.w;
      if (want >= 8) { p = { ...p, left: Math.min(p.left, want) }; overlapX = false; }
    }
    const floorY = (overlapX ? boxRect.top : vp.H) - 8; // 枠(か画面の下)の上 8px
    const needBottom = vp.H - floorY + hBox * 0.18;
    if (p.bottom < needBottom) p = { ...p, bottom: needBottom };
    const topY = vp.H - p.bottom - hBox;
    const roomTop = (boxRect.barBottom || 56) + 6;
    if (topY < roomTop) {
      const k3 = Math.max(0.5, (vp.H - p.bottom - roomTop) / hBox);
      const cx = p.left + p.w / 2;
      p = { ...p, w: p.w * k3, h: p.h * k3, left: cx - (p.w * k3) / 2 };
    }
  }
  const boxH = sit || prone ? p.h * p.vis : p.h;
  const fx = `${Math.round(((p.left + p.w / 2) / vp.W) * 100)}%`;
  const fy = `${Math.round(((vp.H - p.bottom) / vp.H) * 100)}%`;
  const fade = sit && !art ? `linear-gradient(180deg, #000 ${Math.round(p.vis * 70)}%, transparent ${Math.round(p.vis * 100)}%)` : '';
  return (
    <div className={`mh-nv-body${again ? ' again' : ''}${noBlood ? ' noblood' : ''}`} data-xmas-novel-fallen data-xmas-novel-body={who} data-xmas-novel-body-pose={pose} aria-label={c ? `${c.name}の倒れた影` : '倒れた影'} style={{ '--fx': fx, '--fy': fy }}>
      {dim && <div className="mh-nv-body-dim" />}
      <div className={`mh-nv-body-lie${sit ? ' sit' : prone ? ' sit prone' : ''}`} style={{ left: p.left, bottom: p.bottom, width: p.w, height: boxH }}>
        <div className="ground" />
        <svg className="pool" viewBox="0 0 300 60" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <radialGradient id="mh-nv-pool-g" cx="30%" cy="42%" r="70%"><stop offset="0%" stopColor="#9a0716" /><stop offset="45%" stopColor="#6a020e" /><stop offset="100%" stopColor="#300006" /></radialGradient>
          </defs>
          <path d="M14 30 C8 20 30 14 52 16 C64 8 96 6 118 13 C136 9 160 12 170 19 C188 17 204 22 198 28 C214 27 246 30 262 33 C274 35 272 39 258 39 C236 40 214 38 200 40 C206 48 184 54 160 51 C146 57 112 58 92 53 C70 58 38 55 30 48 C16 46 6 38 14 30 Z" fill="url(#mh-nv-pool-g)" />
        </svg>
        {art && <img className="sil" src={art.src} alt="" draggable={false} style={art.flip ? { transform: 'scaleX(-1)' } : undefined} data-xmas-novel-death-art={art.key} />}
        {!art && src && !broken && (
          <img src={src} alt="" draggable={false}
            style={sit
              ? { width: p.w, height: p.h, transform: `rotate(${pose === 'slump' ? 16 : 5}deg)`, WebkitMaskImage: fade, maskImage: fade }
              : slump ? { width: p.w, height: p.h, transformOrigin: '50% 0', transform: 'scaleY(.7) rotate(-3deg)', WebkitMaskImage: 'linear-gradient(180deg, #000 20%, transparent 31%)', maskImage: 'linear-gradient(180deg, #000 20%, transparent 31%)' }
              : prone ? { width: p.w, height: p.h, transformOrigin: '50% 0', transform: 'scaleY(.62) rotate(-4deg)', WebkitMaskImage: 'linear-gradient(180deg, #000 48%, transparent 74%)', maskImage: 'linear-gradient(180deg, #000 48%, transparent 74%)' }
              // モンスターの絵(もっち)は左右に余白が多く、倒すと体が床から浮くので、余白のぶん床へ下ろす
              : { width: p.h, height: p.w, ...(kind === 'monster' ? { transform: `translateY(${Math.round(p.h * 0.17)}px) translate(-50%, -50%) rotate(-90deg)` } : {}) }}
            onLoad={(e) => { const im = e.currentTarget; if (im.naturalWidth && im.naturalHeight) setAr(im.naturalWidth / im.naturalHeight); }}
            onError={() => setBroken(true)} />
        )}
        {!art && (!src || broken) && <XmasNovelFallen />}
        {prone && !slump && !art && (
          // 胸から上の絵の切れ目(体の右の端)は、雪の吹きだまり(外)か床の暗がり(中)に沈めて隠す(r1126-065 追記3)
          <svg className="drift" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="mh-nv-drift-g" x1="0" y1="0" x2="0" y2="1">
                {p.snow
                  ? <><stop offset="0%" stopColor="#5f6574" stopOpacity="0" /><stop offset="22%" stopColor="#5f6574" /><stop offset="100%" stopColor="#3c404b" /></>
                  : <><stop offset="0%" stopColor="#000" stopOpacity=".2" /><stop offset="40%" stopColor="#000" stopOpacity=".9" /><stop offset="100%" stopColor="#000" stopOpacity="0" /></>}
              </linearGradient>
            </defs>
            <path d="M0 40 C10 30 22 22 36 20 C46 16 56 16 66 19 C80 22 92 30 100 40 Z" fill="url(#mh-nv-drift-g)" />
          </svg>
        )}
      </div>
    </div>
  );
};
// ゆっくり寄る黒いサンタの影(ホラーの見た目・台帳 r1126-112 追記3)。レイドのボスの絵を黒く塗り、目だけ暗い赤。絵が無ければ出さない
const XmasNovelStalker = ({ className = '', eyes = true }) => {
  const src = typeof RAID_XMAS_BOSS_IMG !== 'undefined' ? RAID_XMAS_BOSS_IMG : '';
  if (!src) return null;
  return (
    <div className={`mh-hr-stalker ${className}`} aria-hidden="true" data-xmas-novel-stalker>
      <img src={src} alt="" draggable={false} />
      {eyes && <><span className="eye" style={{ left: '41%' }} /><span className="eye" style={{ left: '58%' }} /></>}
    </div>
  );
};
// 黒いサンタの影(バッドエンドのシルエット)。レイドのボスの絵を黒く塗りつぶし、目だけ赤く光らせる。絵が無ければ簡単な影
const XmasNovelBossShadow = () => {
  const src = typeof RAID_XMAS_BOSS_IMG !== 'undefined' ? RAID_XMAS_BOSS_IMG : '';
  if (!src) return <XmasNovelShadow tone="#000" hat label="黒いサンタ" />;
  return (
    <div className="mh-nv-boss" data-xmas-novel-boss-shadow aria-label="黒いサンタの影">
      <img src={src} alt="" draggable={false} />
      <span className="eye" style={{ left: '41%' }} /><span className="eye" style={{ left: '58%' }} />
    </div>
  );
};
// 黒いサンタの判(バッドエンド。赤い丸の中に、黒いサンタの影)
const XmasNovelSantaStamp = () => (
  <svg viewBox="0 0 40 40" width="100%" height="100%" aria-hidden="true">
    <circle cx="20" cy="20" r="17" fill="none" stroke="#d22" strokeWidth="3" />
    <path d="M12 17 L22 7 L28 15 Z" fill="#0a0a0a" /><circle cx="28" cy="15" r="2.4" fill="#0a0a0a" />
    <circle cx="20" cy="20" r="5" fill="#0a0a0a" /><path d="M11 33 C12 25 16 24 20 24 C24 24 28 25 29 33 Z" fill="#0a0a0a" />
  </svg>
);
// 亡くなった人の印: 遺影の形(死の見せ方の作り直し・docs/progress/event-xmas-2026/death-look/)。
//  社長「死んだときの演出もなんか怖さが足りない。いわかんもある」(赤いバツが落書き・記号に見え、灰色ののっぺりした顔で誰か分からない)。
//  顔は本人のまま色が抜けて沈み(.mh-nv-person[data-st='dead'] の CSS)、その上に 額のガラスのひび・血の指の跡(上から引きずった4本と滴)・角に喪章の黒いリボン。
//  血は赤黒い・かすれ・にじみ・端から垂れる滴(台帳 r1126-053 追記1 の血の見せ方)。傷や遺体は描かない(全年齢)。
//  新しく亡くなった行では、写真の明かりがまたたいて消え → ひびが入り → 指の跡が上から下へ引かれ → リボンが落ちる(.mh-nv-person[data-fresh])
const XmasNovelMourn = ({ rid = 'a' }) => (
  <svg viewBox="0 0 100 100" width="100%" height="100%" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <filter id={`mh-nv-blood-rough-${rid}`} x="-10%" y="-10%" width="120%" height="130%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="3" xChannelSelector="R" yChannelSelector="G" result="d" />
        <feGaussianBlur in="d" stdDeviation="0.45" />
      </filter>
      <linearGradient id={`mh-nv-blood-g-${rid}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="rgba(92,0,8,.95)" /><stop offset="45%" stopColor="rgba(112,4,12,.85)" /><stop offset="80%" stopColor="rgba(100,2,10,.55)" /><stop offset="100%" stopColor="rgba(90,0,8,.25)" />
      </linearGradient>
      <linearGradient id={`mh-nv-mourn-dark-${rid}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="rgba(4,6,14,0)" /><stop offset="62%" stopColor="rgba(4,6,14,.25)" /><stop offset="100%" stopColor="rgba(2,2,6,.8)" />
      </linearGradient>
    </defs>
    <rect className="dim" x="0" y="0" width="100" height="100" fill={`url(#mh-nv-mourn-dark-${rid})`} />
    <g className="crack" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M90 88 L83 77 L80 66 L74 58 M90 88 L77 86 L66 91 L56 100 M90 88 L100 79 M90 88 L94 100 M83 77 L76 76 M77 86 L74 96 M80 66 L86 60 M87 85 L91 83 L93 88 L89 91 Z" stroke="rgba(0,0,0,.5)" strokeWidth="1.3" />
      <path d="M90 88 L83 77 L80 66 L74 58 M90 88 L77 86 L66 91 L56 100 M90 88 L100 79 M90 88 L94 100 M83 77 L76 76 M77 86 L74 96 M80 66 L86 60 M87 85 L91 83 L93 88 L89 91 Z" stroke="rgba(210,216,228,.4)" strokeWidth=".55" />
    </g>
    <g className="blood" filter={`url(#mh-nv-blood-rough-${rid})`} fill={`url(#mh-nv-blood-g-${rid})`}>
      <path d="M4.4 6.0 L5.6 14.7 L6.9 23.3 L7.8 32.0 L9.9 40.7 L11.3 49.3 L12.0 58.0 Q13.0 60.4 13.9 58.0 L14.2 49.3 L14.3 40.7 L13.3 32.0 L14.2 23.3 L14.3 14.7 L13.9 6.0 Q9.0 -0.3 4.4 6.0 Z" />
      <path d="M14.2 3.0 L15.5 14.2 L16.6 25.3 L19.1 36.5 L20.5 47.7 L21.8 58.8 L22.4 70.0 Q23.5 72.4 24.6 70.0 L24.8 58.8 L24.7 47.7 L24.4 36.5 L24.3 25.3 L23.2 14.2 L23.9 3.0 Q19.0 -3.6 14.2 3.0 Z" />
      <path d="M24.7 5.0 L26.1 13.2 L26.6 21.3 L28.3 29.5 L29.1 37.7 L30.9 45.8 L32.5 54.0 Q33.4 56.4 34.3 54.0 L34.2 45.8 L33.6 37.7 L33.7 29.5 L33.6 21.3 L34.2 13.2 L32.7 5.0 Q29.0 -0.9 24.7 5.0 Z" />
      <path d="M34.6 10.0 L35.4 14.0 L36.1 18.0 L36.8 22.0 L38.2 26.0 L39.6 30.0 L40.0 34.0 Q40.8 36.4 41.6 34.0 L42.0 30.0 L41.4 26.0 L41.2 22.0 L41.5 18.0 L40.9 14.0 L41.1 10.0 Q38.0 5.1 34.6 10.0 Z" />
    </g>
    <g className="drip" fill="rgba(96,0,8,.9)" filter={`url(#mh-nv-blood-rough-${rid})`}>
      <path d="M24.2 70 C 24.2 75, 25.8 79, 25.4 82 C 25 84.6, 22.8 84.6, 23 82 C 23.2 79, 23.4 75, 23.6 70 Z" />
      <circle cx="24.3" cy="83" r="1.9" />
      <path d="M13.2 58 C 13.3 62, 14.4 65, 14 67 C 13.6 69, 12 69, 12.2 67 C 12.4 65, 12.6 62, 12.8 58 Z" />
    </g>
    <g className="ribbon">
      <path d="M50 0 L74 0 L100 26 L100 50 Z" fill="#060506" />
      <path d="M50 0 L52 0 L100 48 L100 50 Z M72 0 L74 0 L100 26 L100 28 Z" fill="rgba(170,166,176,.32)" />
    </g>
  </svg>
);
// ==== 襲われる・死に近づく場面の演出(2026-11-29 社長「死ぬまでの描写があっさり」・一覧 docs/progress/event-xmas-2026/assault-fx/README.md) ====
//  台本の〔演出:…〕→ 行の ax。その行だけ: hit 衝撃(赤) / hitW 衝撃(白) / culprit 犯人の影 / hand 手 / last 最後の思い
//  続く(場面の終わりか clear まで。重ねるほど強く): tunnel 視界が狭まる / blur ぼやける / tilt 傾く / pulse 鼓動 / fade 遠のく
//  splat 血しぶき(2026-11-29 社長「怖さも全年齢の範囲に収めなくていい」で足した。画面に血が飛び、その行のあいだ垂れていく)。
//  光は1行に1度だけ・0.5秒以上かけて・明るさは半分まで(点滅に弱い人への配慮)。視差効果を減らす設定では揺れ・動きを止める
const XMAS_NOVEL_AX_MOMENT = Object.freeze(['hit', 'hitW', 'culprit', 'hand', 'splat']);
const XMAS_NOVEL_AX_KEEP = Object.freeze(['tunnel', 'blur', 'tilt', 'pulse', 'fade']);
// その場面の頭から idx の行までの〔演出〕を重ねて、いまの視界を決める(読み直し・既読飛ばし・保存から開いても同じになる)
const xmasNovelVisionAt = (scene, idx) => {
  let v = {};
  const rows = scene && Array.isArray(scene.rows) ? scene.rows : [];
  const at = Number.isFinite(idx) ? idx : -1;
  for (let i = 0; i <= at && i < rows.length; i += 1) {
    const ax = rows[i] && Array.isArray(rows[i].ax) ? rows[i].ax : [];
    ax.forEach((a) => { if (a === 'clear') v = {}; else if (XMAS_NOVEL_AX_KEEP.includes(a)) v = { ...v, [a]: Math.min(3, (v[a] || 0) + 1) }; });
  }
  return v;
};
// 襲った者の影(誰とも分からない人の形。顔・服の形は描かない)と、伸びてくる手
const XmasNovelAxCulprit = () => (
  <svg viewBox="0 0 200 300" preserveAspectRatio="xMinYMax meet" aria-hidden="true">
    <path d="M70 22 C 54 20 44 36 47 54 C 49 68 57 77 66 82 C 46 86 28 98 20 120 C 12 142 8 196 4 300 L 30 292 L 46 300 L 66 290 L 88 300 L 106 292 L 120 300 C 116 250 112 212 116 182 C 130 170 150 162 168 157 L 187 150 C 193 148 197 153 192 157 L 177 163 L 195 161 C 201 161 201 167 195 168 L 175 171 L 191 173 C 197 174 196 180 190 180 L 168 179 C 150 183 132 187 118 195 C 117 160 113 122 105 105 C 97 93 89 87 82 83 C 92 77 99 64 96 49 C 94 33 84 23 70 22 Z" fill="#020203" />
  </svg>
);
const XmasNovelAxHand = () => (
  <svg viewBox="0 0 200 200" aria-hidden="true">
    <path d="M200 200 L130 128 C 122 118 118 104 120 92 L 112 52 C 110 42 122 40 125 50 L 133 82 L 130 34 C 129 23 143 22 144 33 L 147 80 L 151 28 C 152 17 166 18 165 29 L 162 82 L 170 40 C 172 30 185 33 183 43 L 175 96 L 190 76 C 196 68 207 75 202 84 Z" fill="#020203" />
  </svg>
);
const XmasNovelAxSplat = () => (
  <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <filter id="mh-nv-splat-rough" x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="3" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="1.4" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </defs>
    <g className="drops" filter="url(#mh-nv-splat-rough)">
      <g fill="rgba(74,0,6,.92)">
      <path d="M37.8 35.5 Q38.5 36.0 38.4 36.7 Q38.2 37.5 37.7 38.1 Q37.1 38.7 36.0 38.3 Q34.9 37.9 34.5 38.5 Q34.0 39.1 33.4 38.8 Q32.7 38.6 32.1 38.3 Q31.5 38.1 31.6 37.5 Q31.6 36.8 31.5 36.4 Q31.3 36.0 31.1 35.5 Q30.9 34.9 31.5 34.6 Q32.0 34.3 32.4 33.9 Q32.7 33.4 33.4 33.7 Q34.0 34.1 34.5 34.1 Q34.9 34.1 35.9 33.8 Q36.8 33.6 36.9 34.3 Q37.0 34.9 37.8 35.5 Z" />
      <path d="M63.9 29.7 Q64.3 30.0 64.4 30.4 Q64.5 30.9 64.0 31.1 Q63.5 31.2 63.0 31.2 Q62.6 31.2 62.3 31.8 Q62.0 32.4 61.5 32.1 Q61.1 31.9 60.6 31.7 Q60.2 31.5 59.9 31.2 Q59.7 30.8 59.3 30.4 Q58.9 30.0 59.5 29.7 Q60.1 29.3 60.1 28.8 Q60.1 28.4 60.6 28.4 Q61.2 28.4 61.6 28.2 Q62.0 27.9 62.5 28.0 Q63.0 28.0 63.2 28.4 Q63.4 28.8 63.5 29.1 Q63.5 29.5 63.9 29.7 Z" />
      <path d="M53.0 57.4 Q52.8 58.0 52.9 58.5 Q53.1 59.1 52.6 59.5 Q52.2 59.8 51.6 60.0 Q51.1 60.2 50.5 60.4 Q50.0 60.7 49.6 60.2 Q49.1 59.8 48.8 59.5 Q48.4 59.3 48.0 59.1 Q47.7 58.8 47.1 58.4 Q46.5 58.0 47.2 57.6 Q47.9 57.3 48.2 57.0 Q48.5 56.7 48.9 56.6 Q49.2 56.4 49.6 56.4 Q50.0 56.4 50.5 56.2 Q50.9 56.1 51.5 56.1 Q52.1 56.2 52.7 56.5 Q53.3 56.8 53.0 57.4 Z" />
      <path d="M75.6 49.7 Q75.4 50.0 75.3 50.2 Q75.3 50.5 75.1 50.6 Q74.9 50.8 74.7 50.9 Q74.5 51.0 74.3 51.3 Q74.0 51.6 73.7 51.4 Q73.4 51.2 73.2 51.0 Q73.1 50.8 73.0 50.6 Q73.0 50.4 72.6 50.2 Q72.2 50.0 72.3 49.7 Q72.4 49.4 72.5 49.1 Q72.7 48.9 73.1 48.9 Q73.5 49.0 73.8 48.8 Q74.0 48.7 74.4 48.5 Q74.8 48.4 75.0 48.7 Q75.2 49.0 75.5 49.2 Q75.9 49.3 75.6 49.7 Z" />
      <path d="M39.3 43.6 Q39.5 45.1 40.4 45.7 Q40.4 44.6 39.3 43.6 Z" />
      <path d="M41.3 36.8 Q44.4 38.2 46.6 37.6 Q44.7 36.5 41.3 36.8 Z" />
      <path d="M37.0 29.2 Q38.8 26.9 38.6 24.9 Q37.2 26.2 37.0 29.2 Z" />
      <path d="M34.0 34.3 Q34.5 30.2 33.9 27.6 Q33.5 30.2 34.0 34.3 Z" />
      <path d="M34.7 37.2 Q35.2 39.8 36.2 41.2 Q36.0 39.5 34.7 37.2 Z" />
      <path d="M43.1 32.7 Q44.9 32.2 45.9 31.4 Q44.7 31.6 43.1 32.7 Z" />
      <path d="M31.5 35.7 Q28.9 34.4 27.0 34.9 Q28.6 35.9 31.5 35.7 Z" />
      <path d="M33.9 38.5 Q33.3 42.3 33.8 44.8 Q34.4 42.3 33.9 38.5 Z" />
      <path d="M29.7 41.0 Q27.1 43.6 26.5 45.9 Q28.4 44.5 29.7 41.0 Z" />
      <path d="M32.4 33.2 Q31.9 29.9 30.4 28.3 Q30.5 30.5 32.4 33.2 Z" />
      <path d="M31.6 33.8 Q30.6 31.8 29.4 31.1 Q29.8 32.5 31.6 33.8 Z" />
      <path d="M34.8 31.6 Q35.9 28.9 35.4 27.0 Q34.4 28.7 34.8 31.6 Z" />
      <path d="M39.4 39.5 Q40.7 41.4 42.2 41.8 Q41.5 40.4 39.4 39.5 Z" />
      <path d="M35.0 35.1 Q37.3 31.8 38.4 29.4 Q36.8 31.4 35.0 35.1 Z" />
      <path d="M58.6 28.9 Q57.0 27.6 55.7 27.7 Q56.6 28.8 58.6 28.9 Z" />
      <path d="M60.3 30.2 Q56.9 30.5 54.9 31.2 Q57.0 31.0 60.3 30.2 Z" />
      <path d="M58.2 33.0 Q56.4 33.6 56.2 34.9 Q57.6 34.7 58.2 33.0 Z" />
      <path d="M63.3 33.5 Q63.3 35.4 64.2 36.3 Q64.4 35.1 63.3 33.5 Z" />
      <path d="M62.2 29.7 Q59.0 30.7 57.4 32.2 Q59.5 31.7 62.2 29.7 Z" />
      <path d="M61.0 28.2 Q60.4 25.4 59.2 23.9 Q59.4 25.8 61.0 28.2 Z" />
      <path d="M60.2 34.7 Q59.0 35.9 59.5 37.1 Q60.5 36.4 60.2 34.7 Z" />
      <path d="M63.2 29.2 Q66.0 27.0 67.0 24.9 Q65.0 26.1 63.2 29.2 Z" />
      <path d="M60.4 29.1 Q58.9 27.4 57.6 26.9 Q58.4 28.2 60.4 29.1 Z" />
      <path d="M47.5 63.8 Q46.3 65.8 46.4 67.3 Q47.3 66.1 47.5 63.8 Z" />
      <path d="M44.5 60.4 Q41.9 61.1 40.7 62.5 Q42.5 62.2 44.5 60.4 Z" />
      <path d="M49.9 60.9 Q49.4 62.4 49.8 63.4 Q50.2 62.4 49.9 60.9 Z" />
      <path d="M49.4 63.1 Q48.9 65.7 49.1 67.5 Q49.5 65.8 49.4 63.1 Z" />
      <path d="M48.8 58.1 Q45.9 58.3 44.2 59.2 Q46.1 59.3 48.8 58.1 Z" />
      <path d="M50.9 57.5 Q53.5 54.9 54.7 52.8 Q52.9 54.4 50.9 57.5 Z" />
      <path d="M56.2 57.4 Q57.7 58.1 58.5 57.2 Q57.5 56.5 56.2 57.4 Z" />
      <path d="M49.3 61.2 Q48.3 62.7 48.9 63.9 Q49.9 63.0 49.3 61.2 Z" />
      <path d="M55.0 60.5 Q56.7 62.4 58.4 62.7 Q57.4 61.3 55.0 60.5 Z" />
      <path d="M50.0 57.4 Q48.3 61.0 48.3 63.5 Q49.6 61.3 50.0 57.4 Z" />
      <path d="M53.0 62.0 Q54.5 65.6 56.0 67.6 Q55.2 65.3 53.0 62.0 Z" />
      <path d="M55.8 58.6 Q57.4 59.5 58.5 58.9 Q57.5 58.0 55.8 58.6 Z" />
      <path d="M72.6 50.2 Q69.6 50.0 67.9 51.1 Q69.9 51.5 72.6 50.2 Z" />
      <path d="M74.4 49.6 Q76.1 47.2 76.5 45.3 Q75.3 46.8 74.4 49.6 Z" />
      <path d="M72.9 48.5 Q75.1 51.6 77.0 53.1 Q75.7 51.1 72.9 48.5 Z" />
      <path d="M74.1 49.7 Q71.1 50.6 69.7 52.0 Q71.6 51.6 74.1 49.7 Z" />
      <path d="M74.7 49.6 Q76.7 48.2 77.0 46.7 Q75.6 47.4 74.7 49.6 Z" />
      <path d="M73.9 47.8 Q74.7 45.6 73.8 44.3 Q73.0 45.6 73.9 47.8 Z" />
      </g>
      <g fill="rgba(128,10,20,.45)">
      <path d="M35.6 34.9 Q36.0 35.5 35.8 36.1 Q35.5 36.7 34.7 36.7 Q33.9 36.6 33.4 36.7 Q32.9 36.9 32.3 36.7 Q31.6 36.6 31.4 36.0 Q31.1 35.5 31.8 35.1 Q32.4 34.8 32.7 34.4 Q32.9 34.0 33.5 33.9 Q34.1 33.7 34.7 34.0 Q35.3 34.3 35.6 34.9 Z" />
      <path d="M62.7 29.4 Q62.9 29.6 62.7 29.9 Q62.5 30.1 62.2 30.4 Q62.0 30.6 61.7 30.5 Q61.4 30.3 61.1 30.3 Q60.7 30.2 60.6 29.9 Q60.4 29.6 60.4 29.3 Q60.4 28.9 60.8 28.7 Q61.2 28.6 61.6 28.6 Q62.0 28.7 62.2 28.9 Q62.5 29.1 62.7 29.4 Z" />
      <path d="M50.8 57.2 Q50.9 57.5 51.0 58.0 Q51.0 58.4 50.5 58.6 Q50.0 58.8 49.6 58.7 Q49.2 58.5 48.6 58.5 Q48.0 58.5 47.9 58.0 Q47.9 57.6 47.9 57.0 Q47.8 56.5 48.4 56.4 Q49.0 56.2 49.6 56.2 Q50.1 56.2 50.4 56.5 Q50.8 56.8 50.8 57.2 Z" />
      <path d="M74.4 49.6 Q74.7 49.8 74.7 50.0 Q74.6 50.3 74.4 50.5 Q74.1 50.7 73.8 50.6 Q73.5 50.5 73.3 50.3 Q73.1 50.2 73.1 50.0 Q73.2 49.8 73.0 49.5 Q72.9 49.2 73.2 49.2 Q73.5 49.1 73.8 49.1 Q74.0 49.1 74.1 49.3 Q74.2 49.5 74.4 49.6 Z" />
      </g>
    </g>
    <g className="runs" fill="rgba(70,0,6,.85)" filter="url(#mh-nv-splat-rough)">
      <path className="run" d="M33.5 37.8 C 33.4 45.0, 33.9 50.4, 34.0 55.8 C 34.5 56.9, 34.6 46.8, 34.5 37.8 Z" />
      <path className="run" d="M61.5 31.2 C 61.4 36.0, 61.9 39.6, 62.0 43.2 C 62.5 43.9, 62.6 37.2, 62.5 31.2 Z" />
      <path className="run" d="M49.5 59.5 C 49.4 65.5, 49.9 70.0, 50.0 74.5 C 50.5 75.4, 50.6 67.0, 50.5 59.5 Z" />
    </g>
  </svg>
);
const XmasNovelAxCrack = () => (
  <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M50 46 L36 30 L28 8 M50 46 L70 34 L94 26 M50 46 L74 56 L100 60 M50 46 L58 70 L62 100 M50 46 L34 62 L10 74 M50 46 L18 44 L0 40 M36 30 L22 28 M74 56 L82 72 M34 62 L30 84" stroke="rgba(0,0,0,.55)" strokeWidth=".9" vectorEffect="non-scaling-stroke" />
      <path d="M50 46 L36 30 L28 8 M50 46 L70 34 L94 26 M50 46 L74 56 L100 60 M50 46 L58 70 L62 100 M50 46 L34 62 L10 74 M50 46 L18 44 L0 40 M36 30 L22 28 M74 56 L82 72 M34 62 L30 84" stroke="rgba(225,230,240,.5)" strokeWidth=".45" vectorEffect="non-scaling-stroke" />
    </g>
  </svg>
);
// 合図(音の担当が聞ける口): 窓へ 'mh-xmas-novel-ax-cue' を出す(detail: { ax, row })
const xmasNovelAxCue = (list, row) => { try { if (typeof window !== 'undefined' && typeof CustomEvent === 'function') window.dispatchEvent(new CustomEvent('mh-xmas-novel-ax-cue', { detail: { ax: list, row: row ? row.id : '' } })); } catch (e) { /* 合図が出せなくても読み進める */ } };
// 遺影の印の読み上げ
const XMAS_NOVEL_MOURN_LABEL = '亡くなった(写真に喪章)';
const XmasNovelCast = ({ states = {}, changed = [], onPick = null, big = false, picked = '', guided = '', guideLabel = '案内' }) => (
  <div className={`mh-nv-cast${big ? ' big' : ''}`} data-mourn={Object.values(states).some((v) => v === 'dead' || v === 'santa') ? '' : undefined}>
    {XMAS_NOVEL_CAST.map((c, i) => {
      const st = states[c.id] || '';
      const fresh = changed.includes(c.id);
      const face = xmasNovelFaceOf(c.id);
      const inner = (
        <>
          <span className="ph">{face ? <img src={face} alt="" draggable={false} /> : <XmasNovelShadow tone={c.tone} />}</span>
          <span className="mh-nv-serif" style={{ lineHeight: 1.2 }}>{c.name}</span>
          {st === 'missing' && <span className="stamp">行方不明</span>}
          {st === 'hurt' && <span className="tag">けが</span>}
          {st === 'dead' && <span className="mourn" aria-label={XMAS_NOVEL_MOURN_LABEL}><XmasNovelMourn rid={c.id} /></span>}
          {st === 'santa' && <span className="santa" aria-label="黒いサンタの判"><XmasNovelSantaStamp /></span>}
        </>
      );
      return onPick
        ? <button type="button" key={c.id} data-xmas-novel-person={c.id} data-st={st || undefined} data-pick={picked === c.id ? '' : undefined} aria-pressed={picked === c.id} data-xmas-novel-guide-mark={guided && guided === c.id ? '' : undefined} style={guided && guided === c.id ? { boxShadow: '0 0 0 2px #7fe0b8, 0 0 14px rgba(127,224,184,.65)', borderRadius: 10 } : undefined} className="mh-nv-person active:scale-95" onClick={() => onPick(c.id)}>{inner}{guided && guided === c.id ? <span data-xmas-novel-guide-tag className="mh-nv-plain text-[10px] font-black" style={{ color: '#7fe0b8' }}>{guideLabel}</span> : null}</button>
        : <div key={c.id} data-xmas-novel-cast={c.id} data-st={st || undefined} data-fresh={fresh ? (st === 'dead' ? 'dead' : '') : undefined} className="mh-nv-person" style={{ '--i': i }}>{inner}</div>;
    })}
  </div>
);
// 登場人物の状態は、いまの場所から表で求め直す(xmasNovelCastAt・r1201-018)。古い書き方(missing / hurt / dead に人を並べる行)も表の側で当てる
// 登場人物の窓の下の文の枠(行の文が空のとき)。前は「登場人物」とだけ出て、文が空に見えた(死の見せ方の作り直し)。
//  その行で変わった人を書き、のこった人数で締める。変わった人がいなければ、のこった人数だけ。窓に出ていることしか書かない(ネタバレにしない)
const xmasNovelNamesJoin = (ids) => {
  const n = ids.map((id) => { const c = xmasNovelCastOf(id); return c ? c.name : ''; }).filter(Boolean);
  return n.length <= 1 ? (n[0] || '') : `${n.slice(0, -1).join('、')}と${n[n.length - 1]}`;
};
// panel 行の下の文。台本の見出しの「登場人物 12人」は、全員そろっている時(人物紹介)だけそのまま出し、
//   誰かが欠けた後は、表から求めた「のこったのは◯人」にする(前は第八章の終わり・結末でも「12人」と出ていた)
const xmasNovelPanelText = (row, states, changed) => {
  const x = row && typeof row.x === 'string' ? row.x.trim() : '';
  const s = states || {};
  if (x && !/^登場人物\s*\d+人$/.test(x)) return x;
  if (x && XMAS_NOVEL_CAST.every((c) => !s[c.id])) return `登場人物 ${XMAS_NOVEL_CAST.length}人`;
  return xmasNovelPanelLine(s, changed);
};
const xmasNovelPanelLine = (states, changed) => {
  const s = states || {};
  const ch = Array.isArray(changed) ? changed : [];
  const of = (st) => ch.filter((id) => (s[id] || '') === st);
  const parts = [];
  if (of('dead').length) parts.push(`${xmasNovelNamesJoin(of('dead'))}の写真から、色が消えた`);
  if (of('santa').length) parts.push(`${xmasNovelNamesJoin(of('santa'))}の写真に、黒いサンタの判`);
  if (of('missing').length) parts.push(`${xmasNovelNamesJoin(of('missing'))}が、どこにもいない`);
  if (of('hurt').length) parts.push(`${xmasNovelNamesJoin(of('hurt'))}が、けがをした`);
  if (of('').length) parts.push(`${xmasNovelNamesJoin(of(''))}が、戻ってきた`);
  const left = XMAS_NOVEL_CAST.filter((c) => !['dead', 'santa', 'missing'].includes(s[c.id])).length;
  parts.push(left > 0 ? `ここにのこったのは、${left}人` : 'ここには、もう誰もいない');
  return parts.join('。');
};

// ---- 小さな部品 ----
const XMAS_NOVEL_KANJI = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
const xmasNovelChapterLabel = (ch) => {
  if (!ch) return '';
  if (ch.outside) return ''; // 外側(ゲームの外)は章の名前を出さない
  if (ch.disp) return ch.disp;
  if (ch.id === 'END') return 'エンディング';
  if (ch.no === 0) return '序章';
  if (ch.no === 9 && /終章/.test(ch.label)) return '終章';
  return `第${XMAS_NOVEL_KANJI[ch.no] || ch.no}章`;
};
// 通しで見る時の章の名前(外側の場面・結末にも短い名前を付ける)
const xmasNovelThroughChName = (ch) => (!ch ? '' : ch.id === 'END' ? '結末' : ch.outside ? '幕間' : xmasNovelChapterLabel(ch));
const xmasNovelNameOf = (row) => {
  if (!row || row.t !== 'line') return '';
  if (row.n) return row.n;
  const c = xmasNovelCastOf(row.w);
  return c ? c.name : '';
};
// {name} … プレイヤーの名前 / {犯人にした人} … 推理で選んだ人(xmasNovelFillCtx で渡す)
let xmasNovelFillCtx = { accused: '' };
const xmasNovelFill = (text, playerName) => String(text || '').replace(/\{name\}/g, playerName || 'あなた').replace(/\{犯人にした人\}/g, xmasNovelFillCtx.accused || '……');
// シルエットの笑い声(tools/novel/xmas-novel-laugh.py で合成した音・鳴らすときに初めて読む)
const XMAS_NOVEL_LAUGH_SE = 'audio/se-xmas-novel-laugh.mp3';
const XMAS_NOVEL_SE_LIB_DIRECT = Object.freeze({
  clue: [['L.pageTurn', 0, 0, { vol: 1 }], ['L.thudHeavy', 0, 90, { vol: 0.22 }]],
  ok: [['L.clockChime', 1, 0, { vol: 0.9 }]],
  ng: [['L.thudHeavy', 0, 0, { vol: 0.6 }], ['nvDread', 0, 140]],
  tap: [['L.pageTurn', 0, 0, { vol: 0.8 }]],
  impact: [['L.thudHeavy', 0, 0, { hard: true }]],
});
const xmasNovelSe = (kind) => {
  try {
    if (typeof Audio_ === 'undefined' || !Audio_ || !Audio_.se) return;
    // 表の画面の音の口(fgSe・fgPlaySeFile)から鳴らす。裏クイックが回っているあいだは裏のバトルの音を止める印が立つので、
    //   se・playSeFile だと事件簿の音まで消える(r1126-072)。口が無い古い作りなら今までの口へ
    const playFile = typeof Audio_.fgPlaySeFile === 'function' ? Audio_.fgPlaySeFile : Audio_.playSeFile;
    if (kind === 'laugh' && typeof playFile === 'function') { void playFile(XMAS_NOVEL_LAUGH_SE); return; }
    // r1129(社長「SEも俺が言ったやつ以外にも改良できそうなやつは変えてね」): ゲームのほかの遊びの音(バトル・育成)を借りていた所を、事件簿の素材庫の音へ。
    //   手がかりを拾う = 手帳をめくって書き留める重み / 推理の正解 = 柱時計の鐘が一つ / はずれ = 重く沈む衝撃と不穏な一音 /
    //   場面の出入り = ページをめくる / 調書の判 = 重い衝撃
    const lib = XMAS_NOVEL_SE_LIB_DIRECT[kind];
    if (lib) { lib.forEach(([name, n, delay, opts]) => { const go = () => (/^nv/.test(name) ? ((Audio_.fgSe || Audio_.se)[name] || (() => {}))() : xmasNovelLibPlay(name, n || 0, opts && opts.vol, opts)); if (delay > 0) setTimeout(go, delay); else go(); }); return; }
    // 2026-11-28 社長「SEとかも明るすぎる」(台帳 r1126-093 追記1): 明るい・軽い音をやめ、手持ちの低く重い・静かな音へ。
    //   物音(tap・clap)= 低いこもった「コトッ」(trainingDice)/ オルゴール(music)= 下がっていく2音(trainingFail)/ 手がかり = 低い2音(enemyMove)/
    //   正解 = 重い「ドン」(attack。前の victory はファンファーレで、曲まで止めていた)/ はずれ = 低いうなり(trainingBad)/ 衝撃 = 今のまま(enemyAttack)
    // 手がかり・正解・はずれ・衝撃・物音は上の素材庫の音(XMAS_NOVEL_SE_LIB_DIRECT)、笑い声はファイルで鳴る。ここに残すのは素材庫に無い物だけ(対応表に鳴らない音を載せない)
    const map = { clap: 'trainingDice', music: 'trainingFail' };
    const fn = (Audio_.fgSe || Audio_.se)[map[kind] || 'trainingDice'];
    if (typeof fn === 'function') fn();
  } catch (e) { /* 音が出せなくても読み進める */ }
};
// 台本の〔音:鐘〕〔音:時計〕〔音:手紙〕の行の音(r1126-066)。手持ちの効果音だけを使う(新しい音は作らない)。
//   鐘 = 金属の音(guard)に、低く下がる余韻(trainingFail)を重ねた「ボーン」/ 時計・手紙は下の表(r1126-093 追記1 で暗い音へ替えた)。
//   効果音の音量(seBus)を通るので設定どおりの大きさ。BGM は止めない。
//   連打しても重ねない: 次の行へ進んだら残りの回数は鳴らさず、同じ音を前の音のすぐあと(hold の間)には鳴らし直さない
//  録音を1打ごとに替える(r1129・同じ音の繰り返しに聞こえないように)。'F.名前*' → この並びを順に
const XMAS_NOVEL_SE_ROTATE = Object.freeze({
  'F.knock-wood*': ['F.knock-wood-1', 'F.knock-wood-2', 'F.knock-wood-3'],
  'F.knock-heavy*': ['F.knock-heavy-1', 'F.knock-heavy-2'],
  'F.door-close*': ['F.door-close', 'F.door-close-2'],
});
let xmasNovelSeRotateN = 0;
const xmasNovelSeRotate = (name) => { const list = XMAS_NOVEL_SE_ROTATE[name]; if (!list) return name; xmasNovelSeRotateN += 1; return list[xmasNovelSeRotateN % list.length]; };
const XMAS_NOVEL_SE_SEQ = Object.freeze({
  //   r1129(社長「柱時計の音もしょぼい。なんで予告動画みたいないい感じの音にしないの？」): 鐘は予告編と同じ作り方の柱時計の鐘(素材庫の clockChime)。
  //   打つ間は予告編と同じ 0.7 秒で、前の打の残りに次が重なる。前はゲームの効果音(guard・trainingFail)だった
  //   r1129 追記(社長「とけいの音も全然怖い感じの音じゃないね」): 低く長い鐘を、鳴る前に 0.45 秒の間を置いて、1.6 秒おきにゆっくり打つ
  bell: { gap: 1600, hold: 3200, play: [['L.clockChime', 1, 450]] },
  //   r1126-093 追記2(雰囲気): 時計 = 柱時計のチク(nvTick)/ 手紙 = 不穏な一音(nvDread)。下は帯の文から選び直した音(xmasNovelSeKindOf)。
  //   play の1つは '名前' か [名前, 引数, 遅らせるミリ秒]。音そのものは 14-audio.jsx の fgSe.nv*(その場で合成・小さく低い)
  tick: { gap: 1000, hold: 900, play: [['L.clockHeavy', 0, 0, { count: 2 }]] }, // r1129: 前は小さなチク(nvTick)。r1130: 帯の行からは鳴らさない(xmasNovelRowSe が録音の振り子で鳴らす)。ほかから1回鳴らすときの残り
  letter: { gap: 0, hold: 1500, play: ['nvDread'] },
  //   r1126-115 追記13(社長「SEのレベルがひくい。ドアを叩く音がかるい。もっと重いどんどん！」): 叩く・ぶつかる・倒れる・閉まる音は
  //   素材庫(79-xmas-novel-se.jsx)の重い音へ。'L.名前' は合成・'F.名前' はファイル(xmasNovelLibPlay で鳴らす。2つめは回数)
  //   r1129(社長「外の、ゲームに使ってよいと許された録音の効果音を使ってよい」): 木の扉・重い扉は録音(CC0)を1打ごとに替えて鳴らし、
  //   その下に合成の胴鳴りを小さく重ねる(録音の生々しさ+胸に来る低音)。'F.名前*' は XMAS_NOVEL_SE_ROTATE の順に替わる
  //   r1130(社長「ドアを叩くおとももっと荒々しくどん！どん！」): 扉を叩く音は合成の荒々しい一打(knockPound)を主にし、録音は下に小さく。
  //   帯の行からは xmasNovelKnockPound が本文の回数・強さで不揃いに叩く(下の2つは、ほかから1打だけ鳴らすとき)
  knock: { gap: 800, hold: 600, play: [['L.knockPound', 0, 0, { count: 1 }], ['F.knock-wood*']] },
  knockHeavy: { gap: 950, hold: 700, play: [['L.knockPound', 0, 0, { count: 1, heavy: true }], ['F.knock-heavy*']] },
  knockSoft: { gap: 420, hold: 300, play: [['L.knock', 1, 0, { kind: 'soft' }]] },
  knockGlass: { gap: 600, hold: 450, play: [['L.knockGlass', 1]] },
  thud: { gap: 520, hold: 400, play: ['L.thudHeavy'] },
  impact: { gap: 0, hold: 600, play: [['L.thudHeavy', 0, 0, { hard: true }]] }, // 前はバトルの攻撃の音(enemyAttack)
  creak: { gap: 0, hold: 1000, play: [['L.doorCreak', 0, 0, { len: 0.8, vol: 1.4 }]] }, // r1129: 前は短い合成(nvCreak)
  creakGlass: { gap: 0, hold: 1200, play: ['nvCreak', ['nvGlass', undefined, 650]] },
  glass: { gap: 0, hold: 500, play: ['nvGlass'] },
  windGlass: { gap: 0, hold: 1500, play: ['nvWind', ['nvGlass', undefined, 500], ['nvGlass', undefined, 1100]] },
  slamLock: { gap: 0, hold: 900, play: ['F.door-close*', ['L.thudHeavy', 0, 0, { vol: 0.45 }], ['nvTick', true, 520], ['nvTick', false, 610]] },
  lock: { gap: 0, hold: 900, play: ['L.lockTurn'] }, // r1129: 前は時計のチクを2つ
  rustle: { gap: 0, hold: 500, play: [['L.pageTurn', 0, 0, { vol: 1 }]] }, // r1129: 前は短い雑音(nvRustle)
  dread: { gap: 0, hold: 1500, play: ['nvDread'] },
  lightsOut: { gap: 0, hold: 1500, play: ['L.thudHeavy', ['nvDread', undefined, 120]] },
  musicbox: { gap: 0, hold: 1800, play: ['L.musicBox'] }, // r1130: 前は fgSe.nvMusicBox(-26.9dB で吹雪の環境音に埋もれた・ミハリの点検 #8426)。節は同じ
  clap: { gap: 0, hold: 1200, play: ['nvRustle', ['nvRustle', undefined, 650]] },
  fire: { gap: 0, hold: 1500, play: ['nvFire'] },
  wind: { gap: 0, hold: 2500, play: ['F.wind-gust-long'] }, // r1205-055: 前は合成(nvWind)
  //   r1126-093 追記3: 足音・駆ける・殴られる・倒れる・悲鳴の手前の息・扉・吹きこむ風
  steps: { gap: 0, hold: 1700, play: ['F.steps-wood'] }, // r1205-055: 前は合成(L.stepWood)。CC0 の録音の木の床の足音
  run: { gap: 0, hold: 1300, play: ['nvRun'] },
  hit: { gap: 0, hold: 600, play: [['L.thudHeavy', 0, 0, { hard: true }]] },
  hitFall: { gap: 0, hold: 1400, play: [['L.thudHeavy', 0, 0, { hard: true }], ['F.fall-heavy', 0, 420]] },
  fall: { gap: 0, hold: 1200, play: ['F.fall-heavy'] },
  scream: { gap: 0, hold: 1500, play: ['nvGasp', ['nvDread', undefined, 260]] },
  door: { gap: 0, hold: 1500, play: ['F.door-creak'] },
  doorGust: { gap: 0, hold: 1500, play: ['F.door-creak', ['F.gust', 0, 200]] }, // r1205-055: 吹きこむ風を録音へ
  glassBreak: { gap: 0, hold: 1500, play: ['F.glass-break'] },
  gust: { gap: 0, hold: 1500, play: ['F.gust'] }, // r1205-055: 前は合成(nvGust)
  glassKnock: { gap: 600, hold: 450, play: [['L.knockGlass', 1]] }, // r1129: 前は小さなガラスの音(nvGlass)
  winding: { gap: 900, hold: 800, play: [['L.clockWind', 0, 0, { count: 5 }]] }, // r1129: 前は時計のチクを2つ。ねじの歯止めが落ちる「ジリ……」
  //   r1130(社長「死ぬまでの描写があっさり」): 人が倒れる音を、倒れた所で替える(xmasNovelFallKind)。木の床は体の合成(膝・胴・腕)の下に前の「ドサッ」の録音を重ねる
  fallFloor: { gap: 0, hold: 1500, play: [['L.fallFloor', 0, 0, { vol: 0.85 }], ['F.fall-heavy', 0, 240]] },
  fallSnow: { gap: 0, hold: 1300, play: ['L.fallSnow'] },
  fallStairs: { gap: 0, hold: 2800, play: ['L.fallStairs'] },
});
//  倒れた所(r1130): 文と場面の背景に「階段」= 階段を落ちる / 「雪」= 雪に倒れる / 棚・椅子など物 = 前の「ドサッ」のまま / ほか = 人が木の床へ
const xmasNovelFallKind = (text) => {
  const x = String(text || '');
  if (/階段|段を|転げ落ち|突き落/.test(x)) return 'fallStairs';
  if (/棚|本が|家具|椅子|額縁|燭台|ランタンが|時計が倒/.test(x)) return 'fall';
  if (/雪/.test(x)) return 'fallSnow';
  return 'fallFloor';
};
//  〔音:鼓動〕〔音:心臓〕を、その行の様子で替える(r1130): 意識が遠のく(〔演出:遠のく〕・「遅く」「弱く」「遠の」)= 弱まっていく心臓 /
//    衝撃・視界が狭まる(〔演出:衝撃〕〔演出:視界狭まる〕・「速く」「早鐘」「激しく」)= 速く強く打つ心臓 / ほかは今までの心臓
const xmasNovelHeartKind = (row) => {
  const ax = row && Array.isArray(row.ax) ? row.ax : [];
  const x = String((row && row.x) || '');
  if (ax.includes('fade') || /遅く|弱く|弱ま|遠の|止まりそう|間遠/.test(x)) return 'L.heartbeatFade';
  if (ax.includes('hit') || ax.includes('hitW') || ax.includes('tunnel') || /速く|早鐘|激しく|暴れ|跳ね/.test(x)) return 'L.heartbeatRace';
  return 'L.heartbeat';
};
//  場面の背景の名前(倒れた所を選ぶとき、文に場所が無い行のため)。読む画面が背景の替わるたびに入れる
let xmasNovelSeWhere = '';
//  いまの場面の環境音(時計の層を足す前)。〔音:時計〕の行で、環境音の時計の層がチクタクを受け持つなら、帯の「コッ……コッ」は鳴らさない
//    (r1130 社長「時計音が二重に聞こえる」: 帯の時計と環境音の時計が、別々の速さで同時に鳴っていた)
let xmasNovelSeAmbBase = 'none';
const xmasNovelAmbHasClock = (base) => base === 'clock' || Object.prototype.hasOwnProperty.call(XMAS_NOVEL_AMBIENT_WITH_CLOCK, base);
//  効果音の印の無い帯にも、文に合わせて1回鳴らす所(r1126-093 追記3)。行ID → [音, 回数]。a/s の2つある行は両方に書く
const XMAS_NOVEL_SE_ROW = Object.freeze({
  '2-L-12': ['knock', 2], '2-M-15': ['windGlass'], '2-5-2': ['doorGust'], '2-5-6b': ['gust'],
  '4-4-1': ['winding', 3], '4-M-16': ['steps'], '5-4-1': ['knock', 2],
  '5-X-4a': ['run'], '5-X-4s': ['run'], '6-X-6': ['run'], '2-Y-7': ['steps'], '2-Y-10': ['hitFall'], '2-Y-11': ['fall'],
  '6-7-4': ['doorGust'], '7-P1-8': ['doorGust'], '9-1-2': ['winding', 2], '9-1-5': ['doorGust'], '6-X-1a': ['doorGust'], '6-X-1s': ['doorGust'],
  '10-3-9': ['fall'], 'M5-2': ['steps'], 'B-13': ['fall'], 'G-3': ['winding', 3], 'N-3': ['winding', 2], '1-O-19': ['winding', 2],
  '12-2-9': ['lock'], '12-3-6': ['knock', 3], '12-5-3': ['glassKnock', 3],
  // 入れ替えの試し(r1205-055・3場面): CC0 の録音。荷物を2階へ(木の階段の足音)・羽目板のすき間風(細い笛)・裏口が開く・雪を踏みしめる・倒れた影(暗転の間の心臓の音)
  '1-2-8f': ['F.steps-wood-stairs'], '1-2-8g': ['F.wind-whistle'], '3-1-2b': ['F.door-creak'], '3-1-6': ['F.steps-snow'], '3-1-4': ['F.heartbeat-slow'],
});
//  帯の効果音を、文に合わせて選び直す(台本データの印は 物音(tap)・衝撃(impact)・拍手・オルゴールの4つだけで、どれも同じ音だった・r1126-093 追記2)
//  叩く音を、叩いた物で選び分ける(r1129 社長「ドアだか窓だかを叩く音もしょぼい」)。窓・ガラスを「コン」= 窓ガラスを指で /
//    「ドン」で玄関・戸・重い扉・扉の外・力いっぱい = 重い扉 / ほかの「ドン」= 木の扉を拳で / 「コン」だけ = 壁や板の向こうの小さな音
const xmasNovelKnockKind = (text) => {
  const x = String(text || '');
  const hard = /ドン|どん/.test(x);
  if (!hard && /窓|ガラス/.test(x)) return 'knockGlass';
  if (hard) return /玄関|戸を|重い|扉の外|力いっぱい/.test(x) ? 'knockHeavy' : 'knock';
  return 'knockSoft';
};
//  扉を叩く(r1130 社長「ドアを叩くおとももっと荒々しくどん！どん！みたいなかんじがいいね」)。本文で回数と強さを決め、人らしく不揃いな間で叩く。
//    回数 = 台本の〔音:ノック×N〕か、本文の「ドン」の数(書いていなければ2)。「激しく」「何度も」「叩き続け」など = 連打(6〜8回・速く・途中で一息)/
//    「静かに」「そっと」「小さく」 = 小さく。一覧 docs/progress/event-xmas-2026/se-quality/KNOCK-POUND.md
const xmasNovelKnockPlan = (kind, row, times) => {
  const x = String((row && row.x) || '');
  const fury = /激し|乱暴|叩き続け|連打|何度も|狂った|めちゃくちゃ|ドンドンドン|どんどんどん/.test(x);
  const quiet = !fury && /静か|そっと|小さく|控えめ|ためらいがち/.test(x);
  const m = x.match(/ドン|どん/g);
  let n = Number.isFinite(times) && times > 0 ? times : m ? m.length : 2;
  if (fury) n = Math.max(n, 6);
  n = Math.max(1, Math.min(fury ? 8 : 4, n));
  //   「弱く」「途切れ」「下りていく」「ずるずる」 = 1打ごとに弱く・間が広がる(力が尽きていく)
  const fade = /弱く|弱ま|途切れ|下りていく|ずるずる|力なく/.test(x);
  return { n, every: fury ? 400 : kind === 'knockHeavy' ? 950 : 800, jitter: fury ? 0.4 : 0.34, hard: fury || /力いっぱい|強く|激し/.test(x), vol: quiet ? 0.55 : fury ? 1.1 : 1, quiet, fade };
};
const xmasNovelKnockPound = (kind, row, times) => {
  const p = xmasNovelKnockPlan(kind, row, times);
  const heavy = kind === 'knockHeavy';
  const rec = heavy ? 'F.knock-heavy*' : 'F.knock-wood*';
  let at = 0;
  for (let i = 0; i < p.n; i += 1) {
    const v = p.fade ? p.vol * Math.pow(0.72, i) : p.vol;
    const go = () => { xmasNovelLibPlay('L.knockPound', 0, v, { count: 1, heavy, hard: p.hard && i === 0 }); if (!p.quiet && !(p.fade && i > 0)) xmasNovelLibPlay(xmasNovelSeRotate(rec), 0); };
    if (at <= 0) go(); else xmasNovelSeTimers.push(setTimeout(go, at));
    at += Math.round(p.every * (p.fade ? Math.pow(1.3, i) : 1) * (1 + (Math.random() - 0.5) * p.jitter));
    if (p.n >= 5 && i === 2) at += 380; // 連打は途中で一息
  }
  xmasNovelSeLast = { kind, at: Date.now() };
};
const xmasNovelSeKindOf = (kind, row) => {
  if (kind === 'bell' || kind === 'tick' || kind === 'letter') return kind;
  if (kind === 'music') return 'musicbox';
  if (kind === 'clap') return 'clap';
  const x = String((row && row.x) || '');
  if (/声|悲鳴|叫び|きゃ|うわ|っ！/.test(x)) return 'scream';
  if (/ピー/.test(x)) return 'dread';
  if (/ブツン|停電/.test(x)) return 'lightsOut';
  if (/(ギィ|ギシ)[\s\S]*(ガシャン|割れ)/.test(x)) return 'creakGlass';
  if (/吹雪[\s\S]*ガラス|ガラス[\s\S]*吹雪/.test(x)) return 'windGlass';
  if (/ギィ|ギシ|きしむ|開く音/.test(x)) return 'creak';
  if ((/叩/.test(x) && /コン|ドン|どん/.test(x)) || (/コン|コツ/.test(x) && /窓|ガラス/.test(x))) return xmasNovelKnockKind(x); // 「ガラスを叩く」を割れる音にしない
  if (/割れ|ガシャン|ガシャーン/.test(x)) return 'glassBreak'; // r1129: ガラスが割れる音は録音(CC0)
  if (/ガシャン|ガラス|カシャ|割れ/.test(x)) return 'glass';
  if (/バタン[\s\S]*(カチャリ|鍵)/.test(x)) return 'slamLock';
  if (/カチリ|カチャリ|留め金|鍵の音/.test(x)) return 'lock';
  if (/封|カサ|プシュッ/.test(x)) return 'rustle';
  if (/叩く|打ちつける|ドン、ドン|コン、コン|どん、どん/.test(x)) return xmasNovelKnockKind(x);
  if (/ガタッ[\s\S]*ゴッ/.test(x)) return 'hitFall';
  if (/ドサッ/.test(x)) return 'fall';
  if (/^ゴッ|ゴッ[(（]|鈍い音/.test(x)) return 'hit';
  if (/ドサッ|ゴッ|ゴトン|ガタ|重い|ドン/.test(x)) return 'thud';
  return kind === 'impact' ? 'impact' : 'thud';
};
//  叩く音の回数は、文の「ドン」「コン」の数(3回まで)
//  鐘・時を打つ回数を本文から読む(r1130 社長「柱時計が1回なるとかなのになり続けてる」)。「1回鳴る」「12回」「9つ鳴る」「1度だけ」「1つめの鐘」。
//    数が書いていなければ null(台本の〔音:鐘×N〕の回数のまま)。「十三番目の鐘」のような題・順番は回数にしない。13打まで。一覧 docs/progress/event-xmas-2026/BELL-COUNTS.md
const XMAS_NOVEL_KANJI_NUM = Object.freeze({ 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 十一: 11, 十二: 12, 十三: 13 });
const xmasNovelBellCountOf = (text) => {
  const x = String(text || '').replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
  const m = x.match(/(\d+|十[一二三]?|[一二三四五六七八九])\s*(回|度|つ)(?!め|目)/);
  if (!m) return null;
  const n = /^\d+$/.test(m[1]) ? Number(m[1]) : XMAS_NOVEL_KANJI_NUM[m[1]];
  return Number.isFinite(n) && n >= 1 ? Math.min(13, n) : null;
};
const xmasNovelSeTimesOf = (kind, row, times) => {
  if (kind === 'bell') { const c = xmasNovelBellCountOf(row && row.x); if (c) return c; }
  if (Number.isFinite(times)) return times;
  const knock = /^knock|^glassKnock/.test(kind);
  if (!knock && kind !== 'thud') return 1;
  const m = String((row && row.x) || '').match(/ドン|コン|コツ|どん/g);
  return knock && m ? Math.min(3, m.length) : 1;
};
let xmasNovelSeTimers = [];
let xmasNovelSeLast = { kind: '', at: 0 };
const xmasNovelSeStop = () => { xmasNovelSeTimers.forEach((t) => clearTimeout(t)); xmasNovelSeTimers = []; if (typeof xmasNovelLibCancel === 'function') xmasNovelLibCancel(); };
const xmasNovelSeFn = (name) => { try { const fn = (Audio_.fgSe || Audio_.se)[name]; return typeof fn === 'function' ? fn : null; } catch (e) { return null; } };
const xmasNovelSeHit = (kind) => {
  try {
    if (typeof Audio_ === 'undefined' || !Audio_ || !Audio_.se) return;
    const seq = XMAS_NOVEL_SE_SEQ[kind];
    xmasNovelSeLast = { kind, at: Date.now() };
    // 表の画面の口(fgSe)から鳴らす(裏クイックの音を止める印を受けない・r1126-072。上の xmasNovelSe と同じ)
    seq.play.forEach((item) => {
      const [name, arg, delay, opts] = Array.isArray(item) ? item : [item];
      if (/^[LF]\./.test(name)) { const go = () => xmasNovelLibPlay(xmasNovelSeRotate(name), Number(arg) || 0, opts && opts.vol, opts); if (delay > 0) xmasNovelSeTimers.push(setTimeout(go, delay)); else go(); return; }
      const fn = xmasNovelSeFn(name);
      if (!fn) return;
      if (delay > 0) xmasNovelSeTimers.push(setTimeout(() => fn(arg), delay)); else fn(arg);
    });
  } catch (e) { /* 音が出せなくても読み進める */ }
};
// 死の瞬間の合図(死の見せ方の作り直し・docs/progress/event-xmas-2026/death-look/)。
//  'dark' … 遺体・倒れた影を見つける行に着き、画面が暗転した(文が出る間。環境音はこの間消える)
//  'show' … 文が出きって一拍(既読でなければ 1.1 秒)おき、明ける瞬間。ここで低い一音(dread)と画面のかすかな揺れ
//  行に自分の音(se・文に合わせた1回の音)がある行は、一音を足さない。音の中身は効果音の会話が、曲・環境音は曲の会話が受け持つ。
//  ほかの所から聞けるよう、窓へ 'mh-xmas-novel-death-cue' を出す(detail: { stage, row })
const xmasNovelDeathCue = (stage, row) => {
  if (stage === 'show' && row && !row.se && !(typeof XMAS_NOVEL_SE_ROW !== 'undefined' && XMAS_NOVEL_SE_ROW[row.id]) && !xmasNovelSeQuiet) xmasNovelSeHit('dread');
  try { if (typeof window !== 'undefined' && typeof CustomEvent === 'function') window.dispatchEvent(new CustomEvent('mh-xmas-novel-death-cue', { detail: { stage, row: row ? row.id : '' } })); } catch (e) { /* 合図が出せなくても読み進める */ }
};
//  既読飛ばしの間は、帯の1回の音を鳴らさない(つぎつぎ重なるため・r1126-093 追記3)。画面が skip に合わせて立てる
let xmasNovelSeQuiet = false;
const xmasNovelRowSe = (kindIn, times, row) => {
  xmasNovelSeStop();
  if (xmasNovelSeQuiet) return;
  // 素材庫の音(L. 合成・F. ファイル)は 79-xmas-novel-se.jsx が鳴らす。S. は手持ちの音を文から選び直さずにそのまま(r1126-115 追記7③)
  // 台本の〔音:ノック〕も、文で叩いた物を選び分ける(r1129。小さな「……コン」が重い「ドン」で鳴っていた)
  if (kindIn === 'L.knock') { const kk = xmasNovelKnockKind(row && row.x); if (XMAS_NOVEL_SE_SEQ[kk]) { xmasNovelRowSe('S.' + kk, Number(times) || undefined, row); return; } }
  if (kindIn === 'L.heartbeat') { xmasNovelLibPlay(xmasNovelHeartKind(row), Number(times) || 0); return; }
  // 台本が録音を名指しした叩く音(〔音:扉を叩く録音〕など)も、荒々しく叩く音へ(r1130「叩く系の音すべて」)。釘を打つ音は録音のまま
  if (/^F\.knock-(wood|heavy)-/.test(String(kindIn)) && !/釘/.test(String((row && row.x) || ''))) { xmasNovelKnockPound(/heavy/.test(kindIn) ? 'knockHeavy' : 'knock', row, Number(times) || undefined); return; }
  if (kindIn === 'F.fall-heavy') { const fk = xmasNovelFallKind(`${(row && row.x) || ''} ${xmasNovelSeWhere}`); if (fk !== 'fall') { xmasNovelSeHit(fk); return; } }
  if (kindIn === 'F.clock-strike') { xmasNovelLibPlay(kindIn, xmasNovelBellCountOf(row && row.x) || Number(times) || 0); return; }
  if (/^[LF]\./.test(String(kindIn))) { xmasNovelLibPlay(kindIn, Number(times) || 0); return; }
  // Q. = 予約の名前(襲われる場面の音・2026-11-29)。合成の部品にその名前ができていれば鳴らし、無ければ黙って進む
  if (/^Q\./.test(String(kindIn))) {
    const id = String(kindIn).slice(2);
    try { const lib = typeof window !== 'undefined' && window.MH_SE_SYNTH; if (lib && Array.isArray(lib.list) && lib.list.some((x) => x && x.id === id)) xmasNovelLibPlay(`L.${id}`, Number(times) || 0); } catch (e) { /* 無ければ鳴らさない */ }
    return;
  }
  const kind = /^S\./.test(String(kindIn)) ? String(kindIn).slice(2) : xmasNovelSeKindOf(kindIn, row);
  if (kind === 'fall' || kind === 'hitFall') {
    const fk = xmasNovelFallKind(`${(row && row.x) || ''} ${xmasNovelSeWhere}`);
    if (fk !== 'fall') { if (kind === 'hitFall') { xmasNovelSeHit('hit'); xmasNovelSeTimers.push(setTimeout(() => xmasNovelSeHit(fk), 420)); } else xmasNovelSeHit(fk); return; }
  }
  if (kind === 'tick' && xmasNovelAmbHasClock(xmasNovelSeAmbBase)) return; // 環境音の柱時計の層が鳴らす(1つの時計だけ)
  //   環境音に時計が無い所は、前の合成の「コッ……コッ」(clockHeavy)ではなく録音の振り子を「チク・タク」と2打(r1130 社長「カチカチ音って変えてないんだっけ？」)
  if (kind === 'tick') { xmasNovelClockTick(false); xmasNovelSeTimers.push(setTimeout(() => xmasNovelClockTick(true), XMAS_NOVEL_CLOCK_EVERY)); xmasNovelSeLast = { kind, at: Date.now() }; return; }
  if (kind === 'knock' || kind === 'knockHeavy') { xmasNovelKnockPound(kind, row, times); return; } // r1130 荒々しく叩く
  const seq = XMAS_NOVEL_SE_SEQ[kind];
  if (!seq) { xmasNovelSe(kind); return; }
  const n = Math.max(1, Math.min(kind === 'bell' ? 13 : 3, xmasNovelSeTimesOf(kind, row, times)));
  const wait = xmasNovelSeLast.kind === kind ? Math.max(0, seq.hold - (Date.now() - xmasNovelSeLast.at)) : 0;
  for (let i = 0; i < n; i += 1) {
    const at = wait + i * seq.gap;
    if (at <= 0) xmasNovelSeHit(kind);
    else xmasNovelSeTimers.push(setTimeout(() => xmasNovelSeHit(kind), at));
  }
};
//  場所の環境音(ずっと小さく鳴る・r1126-093 追記3)。背景の名前で決め、場面・背景が替わったらつなぎ目なく替える(14-audio.jsx の nvAmbient)
//    外側(助手たちの前)・エンドの札(背景なし)は鳴らさない。下の表は背景と話が合わない所だけ
//    C1-1 は「雪が、音を全部吸いこんでるみたい」と言う静かな山道なので静かな風。最初の夜(C1-6)・赤い字の手紙(C2-L)は夜のホール
//  2026-12-05 台帳 r1205-055(社長「事件簿のSEや環境音や場面によっては音楽ももっと雰囲気出るように変えることはできる？」→「案→動画→全部」→ 社長「A」= 全場面へ):
//    環境音は場所ごとの層(14-audio.jsx の NV_AMB_LAYERS)を CC0 の録音へ替えた。曲は鳴らす場面・行は今のまま、中身だけを下の XMAS_NOVEL_BGM_SWAP で替える。
//    ここは場面の頭の曲だけを替える所(ペンションの暖かい場面 = Snowfall)。案と動画: docs/progress/xmas-novel-sound-2026-12-05/README.md
//    ネタバレにしない: 曲を鳴らす所(発見の行・推理を語り出す行)は変えない。先の場面の曲を早く鳴らさない
const XMAS_NOVEL_SOUND_TRY = Object.freeze({
  'C1-2': { bgm: 'nv_snowfall' },
  'C12-1': { bgm: 'nv_snowfall' },
});
//  曲の中身の入れ替え(鳴らす所はそのまま): 発見の曲 → Forgotten Tombs / 推理の曲 → Insistent / 推理の -Another- → I swear I saw it
const XMAS_NOVEL_BGM_SWAP = Object.freeze({
  melo_dullahan_steel_ghost: 'nv_forgotten_tombs', melo_dullahan_steel_ghost_alt: 'nv_forgotten_tombs',
  melo_dullahan_clockwork: 'nv_insistent', melo_dullahan_clockwork_alt: 'nv_iswear',
});
//  入れ替えで使う曲(CC0)。BGMアレンジなどの一覧(BGM_TRACKS)には出さず、鳴らす口(BGM_TRACK_BY_ID)にだけ足す(試作曲と同じ扱い)
const XMAS_NOVEL_EXTRA_TRACKS = Object.freeze([
  { id: 'nv_snowfall', name: 'Snowfall', creator: 'kistol (CC0)', src: 'audio/bgm-nv-snowfall.mp3', gain: 1, loop: true },
  { id: 'nv_forgotten_tombs', name: 'Forgotten Tombs', creator: 'halafi (CC0)', src: 'audio/bgm-nv-forgotten-tombs.mp3', gain: 1, loop: true },
  { id: 'nv_insistent', name: 'Insistent', creator: 'yd (CC0)', src: 'audio/bgm-nv-insistent.mp3', gain: 1, loop: true },
  { id: 'nv_iswear', name: 'I swear I saw it', creator: 'yd (CC0)', src: 'audio/bgm-nv-iswear.mp3', gain: 1, loop: true },
]);
if (typeof BGM_TRACK_BY_ID !== 'undefined') XMAS_NOVEL_EXTRA_TRACKS.forEach((t) => { if (!BGM_TRACK_BY_ID[t.id]) BGM_TRACK_BY_ID[t.id] = t; });
const XMAS_NOVEL_AMBIENT_SCENE = Object.freeze({ 'C1-5': 'hearth', 'C1-1': 'snowCalm', 'C2-M': 'wind', 'C12-2': 'wind', 'END-G3': 'wind', 'C2-L': 'hallNight', 'C1-6': 'hallNight' });
//  2026-11-29 r1126-115 追記11②: 場所と時刻で音を重ねる(ホールは柱時計と暖炉・夜は壁越しの吹雪・屋根裏は梁のきしみ・壁の中は水滴)。
//    夜 = 背景の名前に「夜・ろうそく・明け方・停電」がある所。12年前の場面も同じ決め方(あの夜も吹雪)
const xmasNovelAmbientOf = (scene, bgName) => {
  if (!scene || scene.outside) return 'none';
  if (Object.prototype.hasOwnProperty.call(XMAS_NOVEL_AMBIENT_SCENE, scene.id)) return XMAS_NOVEL_AMBIENT_SCENE[scene.id];
  const bg = String(bgName || scene.bg || '');
  if (!bg || /助手たち|monhero_/.test(bg)) return 'none';
  const night = /夜|ろうそく|明け方|停電/.test(bg);
  if (/吹雪/.test(bg)) return 'blizzard';
  if (/雪原|雪の山道|崖/.test(bg)) return /朝/.test(bg) && !night ? 'snowCalm' : 'wind';
  if (/暖炉/.test(bg)) return 'hearth';
  if (/柱時計|ホール/.test(bg)) return night ? 'hallNight' : 'hall';
  if (/屋根裏/.test(bg)) return 'attic';
  if (/壁の中|通り道|鏡の裏/.test(bg)) return 'passage';
  if (/台所/.test(bg)) return 'kitchen';
  if (/廊下|階段/.test(bg)) return night ? 'corridorNight' : 'corridor'; // 廊下・階段: 古い床がときどき鳴る(2026-11-29 曲を減らした分、場所の音を増やす)
  return night ? 'roomNight' : 'room';
};
//  時計の音は、話の上で時計に意味がある所だけ(r1129 社長「ずっと時計のカチカチ音なってるのが気になる。ストーリー上ひつようなとこだけにしたほうがいい」)。
//    鳴らすのは ①背景が柱時計の前 ②時計の音(鐘・時計・ねじ・時を打つ・振り子)の行 ③時計に触れる文(柱時計・振り子・ねじを巻く・時を打つ)の行
//    の、その行から XMAS_NOVEL_CLOCK_SPAN 行先まで。ほかでは館の中でも時計は鳴らさない。入りと抜けは環境音のつなぎ(1.5 秒で大きく・1.2 秒で小さく)で静かに
const XMAS_NOVEL_CLOCK_SPAN = 5;
const XMAS_NOVEL_CLOCK_SE = /^(bell|tick)$|winding|clock|pendulum/;
const XMAS_NOVEL_CLOCK_TEXT = /柱時計|振り子|ねじを巻|時を打/;
const XMAS_NOVEL_BELL_SE = /^bell$|clockChime|clock-strike|bell-toll|bellToll/;
const xmasNovelClockRowsCache = new WeakMap();
const xmasNovelClockRows = (scene) => {
  let set = xmasNovelClockRowsCache.get(scene);
  if (set) return set;
  set = new Set();
  (scene.rows || []).forEach((r, i) => {
    if (!r) return;
    // 鐘を打つ行(鐘・時を打つ・不吉な鐘)は鐘だけを鳴らし、チクタクは呼び込まない(r1130 社長「柱時計が1回鳴るとこも直ってないよ。ずっと鳴ってる」:
    //   1回の鐘のあと、時計の層のチクタクが5行先まで鳴り続け、前は1打ごとに鐘と同じ高さの胴鳴りも重なって、鐘が鳴り続けているように聞こえた)
    if (typeof r.se === 'string' && XMAS_NOVEL_BELL_SE.test(r.se)) return;
    if ((typeof r.se === 'string' && XMAS_NOVEL_CLOCK_SE.test(r.se)) || XMAS_NOVEL_CLOCK_TEXT.test(String(r.x || ''))) for (let k = i; k <= i + XMAS_NOVEL_CLOCK_SPAN; k += 1) set.add(k);
  });
  xmasNovelClockRowsCache.set(scene, set);
  return set;
};
const xmasNovelClockAt = (scene, idx, bgName) => {
  if (!scene || scene.outside) return false;
  if (/柱時計/.test(String(bgName || scene.bg || ''))) return true;
  return xmasNovelClockRows(scene).has(Number.isFinite(idx) ? idx : 0);
};
//  館の中の環境音 → 時計に意味がある所で使う、時計の層つきの物
const XMAS_NOVEL_AMBIENT_WITH_CLOCK = Object.freeze({ hall: 'hallClock', hallNight: 'hallNightClock', hearth: 'hearthClock', hallWarm: 'hallWarmClock' });
//  選ぶのを待つ間は、待つ間の柱時計とかぶらないよう、柱時計の層を抜いた物にする
const XMAS_NOVEL_AMBIENT_NO_CLOCK = Object.freeze({ clock: 'none', hallClock: 'hall', hallNightClock: 'hallNight', hearthClock: 'hearth', hallWarmClock: 'hallWarm' });
const xmasNovelSetAmbient = (kind) => { try { if (typeof Audio_ !== 'undefined' && Audio_ && typeof Audio_.nvAmbient === 'function') void Audio_.nvAmbient(kind || 'none'); } catch (e) { /* 音が出せなくても読み進める */ } };
//  事件簿の曲(2026-11-28 社長「音楽で声有りはやめて」「ちゃんとばめんにあったやつに」「音無しとかばめんによって」「全体的に暗く」・台帳 r1126-093)。
//    歌(声)の入った曲は使わない。声の有無は声の分離器で測った(表と測り方: docs/progress/event-xmas-2026/NOVEL-BGM-R1126-093.md)。
//    r1126-093 追記3(社長「BGM を明るいとこ以外は極力静かなやつか音無しにいれて SE で表現」): 明るい場面と静かな曲(ピアノ・プロフィール・ゲームオーバー)だけ残し、
//    不穏・怖い・推理の曲は音無しにして、場所の環境音(xmasNovelAmbientOf)と帯の音で表す。
//    'silence' は曲を止める(死の場面・張りつめた所・静かな独白)。台本データ(79-xmas-novel-script.jsx)の曲より、この表が勝つ
const XMAS_NOVEL_BGM_SCENE = Object.freeze({
  'OUT-0-1': 'original_profile', 'OUT-0-2': 'silence', 'C0-1': 'original_profile', 'C0-2': 'original_profile',
  'OUT-1': 'silence', 'C1-1': 'original_profile', 'C1-2': 'close_to_your_heart_alt', 'C1-3': 'silence',
  'C1-4': 'silence', 'C1-5': 'close_to_your_heart_alt', 'C1-6': 'silence', 'C1-M': 'silence',
  'C2-1': 'silence', 'C2-L': 'silence', 'C2-M': 'silence', 'C2-2': 'original_profile',
  'C2-3': 'silence', 'C2-4': 'silence', 'C2-5': 'silence', 'C3-1': 'silence',
  'C3-2': 'silence', 'C3-3': 'silence', 'C3-4': 'silence', 'C3-5': 'melo_erfolg_piano',
  'C3-M': 'melo_erfolg_piano', 'C4-1': 'silence', 'C4-2': 'silence', 'C4-3': 'silence',
  'C4-4': 'silence', 'C4-5': 'silence', 'C4-M': 'silence', 'C5-1': 'melo_erfolg_piano',
  'C5-2': 'silence', 'C5-3': 'silence', 'C5-4': 'silence', 'C5-5': 'silence',
  'C5-M': 'silence', 'C6-1': 'silence', 'C6-2': 'silence',
  'C6-3': 'silence', 'C6-4': 'silence', 'C6-5': 'silence',
  'C6-6': 'silence', 'C6-7': 'silence', 'C6-8': 'melo_erfolg_piano', 'C6-9': 'silence',
  'C6-M': 'melo_erfolg_piano', 'C7-1': 'silence', 'C7-2': 'silence', 'C7-A': 'melo_erfolg_piano',
  'C7-B': 'silence', 'C7-P1': 'silence', 'C7-P2': 'melo_erfolg_piano', 'C7-P3': 'silence',
  'C7-4a': 'melo_erfolg_piano', 'C7-4b': 'silence', 'C7-5a': 'melo_erfolg_piano', 'C7-5b': 'silence',
  'C7-W': 'silence', 'C8-1': 'silence', 'C8-2': 'silence', 'C8-3': 'melo_erfolg_piano',
  'C9-1': 'silence', 'C9-2': 'silence', 'C10-1': 'silence', 'C10-2': 'silence',
  'C10-3': 'silence', 'C10-4': 'silence', 'C11-1': 'silence',
  'C11-N': 'melo_erfolg_piano', 'C11-A': 'melo_erfolg_piano', 'C11-B': 'silence', 'C2-X': 'silence',
  'END-X1': 'original_game_over', 'C5-X': 'silence', 'END-X2': 'original_game_over', 'C6-X': 'silence',
  'END-X3': 'original_game_over', 'C2-Y': 'silence', 'END-X4': 'original_game_over', 'C10-X': 'silence',
  'END-X5': 'original_game_over', 'END-M1': 'original_game_over', 'END-M2': 'silence', 'END-M3': 'silence',
  'END-M4': 'original_game_over', 'END-M5': 'silence', 'END-G': 'melo_erfolg_piano', 'OUT-G': 'close_to_your_heart_alt',
  'END-N': 'melo_erfolg_piano', 'OUT-N': 'melo_erfolg_piano', 'END-A': 'silence', 'OUT-A': 'silence',
  'END-B': 'silence', 'OUT-B': 'silence', 'C1-O': 'original_profile', 'END-O': 'original_profile',
  'OUT-O': 'original_profile', 'END-O2': 'close_to_your_heart_alt', 'OUT-O2': 'close_to_your_heart_alt', 'C12-1': 'close_to_your_heart_alt',
  'C12-2': 'melo_erfolg_piano', 'C12-3': 'silence', 'C12-4': 'silence', 'C12-5': 'silence',
  'C12-6': 'silence', 'C12-7': 'melo_erfolg_piano',
  // 雰囲気の点検(MOOD.md): 怖い・悲しい山場の頭から明るい曲を鳴らさない。曲は抱きとめる所・ほっとした所から(下の切り替え)
  'C9-2e': 'silence', 'C9-2k': 'silence', 'C9-2m': 'silence', 'PQ-14': 'silence', 'PO-6': 'silence', 'END-PO2': 'melo_erfolg_piano', 'OUT-JS': 'silence',
  // 亡霊ルート(2026-12-02 社長「良い展開かもだけど、死にまくったのに音楽が明るすぎる」): 母に語りかける所は静かな短調のピアノ、朝になってから少しだけ温かい曲へ(下の切り替え)
  'END-KG1': 'melo_erfolg_piano',
  // 閉じこもりの朝(ききが亡くなりドラが消えた翌朝・ミハリの点検 13): 頭は無音、「無差別では、なかった」から推理の曲
  'C11-K': 'silence',
});
//  2026-11-29 社長「BGMを多く使いすぎてる。もっと環境音やSEで演出をしたほうがいい」: 推理サウンドノベルの手本どおり、曲は「ここぞ」の場面だけで鳴らす。
//    鳴らすのは: 結末の札(END-*)・外側(画面の前で)・環境音の無い場所(町・助手たち)・下の表の場面。ほかの場面は曲を止め、場所の環境音(xmasNovelAmbientOf)と帯の音で空気を作る。
//    表の値は鳴らす理由(数え: docs/progress/event-xmas-2026/bgm-ambient/README.md)。鳴らす場面の曲は、上の表 → 台本データの順で決まる(今まで通り)
const XMAS_NOVEL_BGM_CUE = Object.freeze({
  'C0-1': '序章の頭', 'C1-2': 'ペンションに着いて人と会う', 'C3-1': '事件の発見(遺体が見える行から)', 'C7-1': '推理の始まり(推理を語り出す行から)',
  'C7-A': '偽りの解決', 'C7-K': 'すれちがう推理', 'C7-4a': '推理の決め手', 'C7-5a': '推理の決め手', 'C7-H': '推理(鐘を早めた手)',
  'C8-3': '12年前の真相', 'C9-2': '結末(子守歌)', 'C11-N': '遅すぎた真相', 'C11-A': '偽りの解決(2回目)', 'C12-1': '過去編の頭(オルゴール)', 'C12-7': '過去編の結末',
  'DE-7-M5': '推理(手が挙がる)', 'DK-7-M': '推理(手が挙がる)', 'DM-7-5': '推理(手が挙がる)', 'C9-2e': '結末(子守歌)', 'C9-2k': '結末(子守歌)', 'C9-2m': '結末(子守歌)',
  'C11-K': '推理(閉じこもりの朝・「無差別では、なかった」から)', 'C11-Nk': '遅すぎた真相', 'C11-Nm': '遅すぎた真相', 'GH-0-1': '真相のその先の結末',
  'IF1-3': 'もしもの道の結末', 'IF2-4': 'もしもの道の結末', 'IF3-4': 'もしもの道の結末', 'HJ-6': 'もしもの道の結末', 'JS-6': '推理(名前)', 'JS-P2': '視点の編の結末',
  'PD-4': '推理(名指しの前)', 'PE-6': '視点の編の結末', 'PK-6': '視点の編の結末', 'PM-5': '視点の編の結末', 'PM-Y': 'もしもの道の結末', 'PO-5': '視点の編の結末', 'PO-6': '視点の編の結末',
  'PQ-13': '推理(正しい針)', 'PQ-14': '視点の編の結末', 'RW-1': '場面の中で鳴るピアノ', 'RW-4': '場面の中で踊るワルツ', 'TK-5': '場面の中のオルゴール', 'UW-5': 'もしもの道の結末',
  'YL-5A': 'もしもの道の結末', 'WZ-8A': 'もしもの道の結末',
});
const xmasNovelBgmCued = (scene) => !!scene && (!!scene.outside || !!scene.ending || /^END-/.test(String(scene.id || '')) || /助手たち|monhero_/.test(String(scene.bg || ''))
  || Object.prototype.hasOwnProperty.call(XMAS_NOVEL_BGM_CUE, scene.id));
//  場面の途中で曲を変える・止める所。場面ID → [その行から先, 曲の鍵](a/s の2つある行は、前の方の行に付ける)
const XMAS_NOVEL_BGM_SHIFT = Object.freeze({
  'C2-3': [['2-3-7', 'silence']],
  'C3-1': [['3-1-4', 'melo_dullahan_steel_ghost']], // 雪の上の影が遺体だと分かった所で曲が入る(それまでは静かな雪原の風だけ)
  'C7-1': [['7-1-5a', 'melo_dullahan_clockwork']], // 「この中にいます」までは無音、推理を語り出すと曲が入る
  'C5-4': [['5-4-5', 'silence']],
  'C6-5': [['6-5-3', 'silence']],
  'C7-W': [['7-W-14', 'silence']],
  'C10-1': [['10-1-5', 'silence']],
  'C10-2': [['10-2-7', 'silence']],
  'C10-3': [['10-3-7', 'silence']],
  'C2-X': [['2-X-6a', 'silence']],
  'C5-X': [['5-X-4a', 'silence']],
  'C6-X': [['6-X-8', 'silence']],
  'C2-Y': [['2-Y-10', 'silence']],
  'C10-X': [['10-X-8', 'silence']],
  'END-M2': [['M2-4', 'silence']],
  'END-M5': [['M5-5a', 'silence']],
  'END-B': [['B-3', 'silence']],
  'END-G': [['G-10', 'close_to_your_heart_alt']],
  'C12-4': [['12-4-5', 'silence']],
  // 雰囲気の点検(MOOD.md): 子守歌は吹雪の中に単独で聞かせ、曲は抱きとめる帯・ほっとした所から
  'C9-2': [['9-2-26', 'close_to_your_heart_alt']], 'C9-2e': [['DE-9-2-12b', 'close_to_your_heart_alt']],
  'C9-2k': [['DK-9-2-9b', 'close_to_your_heart_alt']], 'C9-2m': [['DM-9-2-12b', 'close_to_your_heart_alt']],
  'PQ-14': [['PQ-14-9', 'melo_erfolg_piano']], 'OUT-JS': [['OUT-JS-2', 'close_to_your_heart_alt']], 'END-G3': [['G3-7', 'silence']],
  'END-KG1': [['KG1-16', 'close_to_your_heart_alt']], // 母が眠り、吹雪がやんだ朝から少しだけ温かく
  'C11-K': [['11-K-7', 'melo_dullahan_clockwork_alt']],
});
//  歌の入った曲を、まちがって鳴らさないための網(台本データの古い曲の鍵が残っていても、声の無い曲へ替える)
const XMAS_NOVEL_VOCAL_BGM = Object.freeze({
  kaze_ga_soyogu: 'original_profile', melo_kiss_mystery: 'melo_dullahan_steel_ghost_alt', melo_kiss_mystery_short: 'melo_dullahan_steel_ghost_alt',
  melo_sad_song: 'melo_erfolg_piano', melo_sad_song_short: 'melo_erfolg_piano', melo_dear_santa: 'close_to_your_heart_alt', melo_dear_santa_short: 'close_to_your_heart_alt',
  melo_winter_fall: 'close_to_your_heart_alt', melo_winter_fall_short: 'close_to_your_heart_alt', close_to_your_heart: 'close_to_your_heart_alt',
});
//  いまの行で鳴らす曲: 場面の曲(上の表 → 台本データ)→ その場面のいまの行までの切り替え(あとのものが勝つ)。
//    上の表にある場面は、台本データの行の曲(歌の入った新曲を指していた)を使わない
const xmasNovelBgmAt = (scene, idx) => {
  if (!scene) return '';
  if (!xmasNovelBgmCued(scene)) return 'silence'; // 「ここぞ」でない場面は曲を止める(環境音は鳴る)
  const tr = XMAS_NOVEL_SOUND_TRY[scene.id] && XMAS_NOVEL_SOUND_TRY[scene.id].bgm ? XMAS_NOVEL_SOUND_TRY[scene.id] : null; // 入れ替えの試し(r1205-055)が先
  const fixed = !!tr || Object.prototype.hasOwnProperty.call(XMAS_NOVEL_BGM_SCENE, scene.id);
  let key = tr ? tr.bgm : fixed ? XMAS_NOVEL_BGM_SCENE[scene.id] : (scene.bgm || '');
  const rows = Array.isArray(scene.rows) ? scene.rows : [];
  const at = Number.isFinite(idx) ? idx : 0;
  const shifts = (tr && tr.shift) || XMAS_NOVEL_BGM_SHIFT[scene.id] || [];
  for (let i = 0; i <= at && i < rows.length; i += 1) {
    const r = rows[i];
    if (!fixed && r && r.bgm) key = r.bgm;
    shifts.forEach(([rowId, k]) => { if (r && r.id === rowId) key = k; });
    if (r && (r.hush || r.ws)) key = 'silence'; // 〔白い静寂〕も同じ(2026-12-02)。〔無音〕の札(r1126-115 追記26 C1): その行から場面の終わりまで曲を切る(環境音は残る)
  }
  const k2 = XMAS_NOVEL_VOCAL_BGM[key] || key;
  return XMAS_NOVEL_BGM_SWAP[k2] || k2; // r1205-055 曲の中身の入れ替え
};
const xmasNovelBgm = (keyIn) => {
  let key = keyIn;
  try {
    if (typeof Audio_ === 'undefined' || !Audio_) return;
    if (!key) return;
    key = XMAS_NOVEL_VOCAL_BGM[key] || key; // 歌の入った曲は鳴らさない(r1126-093)
    key = XMAS_NOVEL_BGM_SWAP[key] || key; // r1205-055 曲の中身の入れ替え
    if (key === 'silence') { if (typeof Audio_.fadeOutBGM === 'function') Audio_.fadeOutBGM(1200); else Audio_.stopBGM(); return; } // 曲を止めて環境音だけへ: 1.2 秒で小さくしてから
    if (typeof Audio_.fadeToBGM === 'function') Audio_.fadeToBGM(key, 700); else Audio_.playBGM(key);
  } catch (e) { /* 曲が鳴らせなくても読み進める */ }
};
// ==== 改行の位置(台帳 r1126-071)ここから。検査 tools/novel/xmas-novel-wrap-check.js がこの間をそのまま取り出して使う ====
//  社長「改行位置がめちゃくちゃ、きになる。特にセリフじゃない部分」(「灰色のコー／トの影が」「染みこんでい／く」「黒いサン／タ」)。
//  前の決め(r1126-048)の「1文字単位で折る」をやめ、文節(言葉のまとまり)の切れ目だけで折る。左寄せ・ぶら下げ・音の行の中央(r1126-052)はそのまま。
//  ・折ってよい所は、ほかの画面と同じ部品 jaWrapPoints(41-screen-ui.jsx)が決める所と空白
//  ・そのうえで、名前・固有名詞・手がかりの名前・かぎかっこの中の短い名前・日時・数と単位・「……」の中では折らない
//  ・折ってよい所と所のあいだは、折らない枠(white-space: nowrap)で包む。ブラウザがほかの所で折れないようにするため
//  ・文字送りの途中も、文の全部を置いて、まだの字を見えなくするだけ(字が出るたびに改行の位置が動かない)
const XMAS_NOVEL_KEEP_BASE = [
  '黒いサンタ', '聖夜のロンド', '十三番目の鐘', '十二の鐘', 'ペンション・シュプール', '聖夜の名探偵', '名探偵', '手がかり帳', '12年前の聖夜', '12年前', '12年後',
  'ワトソンくん', 'エンドヒストリー', '綴じた結末', 'ほかの探偵たち', 'しおりから', 'セーブデータ', 'ノートパソコン', 'メリークリスマス', 'クリスマス会', 'クリスマス', 'モンヒロ', 'オルゴール', 'ミステリーノベル',
  '呪いのセーブデータ', 'モンヒロ事件簿', 'ポロロン', 'ローズ色', '銀の音符', '懐中時計', '子守歌', '招待状', 'サンタの帽子',
  // お知らせの吹き出しでも使う(2026-11-28 r1126 ミハリの総点検「MF／バトルカード」)
  'MFバトルカード', 'モンヒロビート', 'モンヒロバトル', 'ビートP', 'カードポイント',
];
// 長い枠は1行に入らず、字が枠の外へ出る。包むのはこの字数まで(縦の台詞で1行約18.6字・お知らせの吹き出しで約19字。2026-11-28 16→18)
const XMAS_NOVEL_KEEP_MAX = 18;
// 枠の幅(px)と字の大きさから、1行に入る字数。せまい端末(幅 390 未満)では 18 より少なくなる。indent は字下げの字数
const xmasNovelFitMax = (width, size, indent = 0) => {
  const n = Math.floor(width / size - indent);
  return Number.isFinite(n) && n > 0 ? Math.max(6, Math.min(XMAS_NOVEL_KEEP_MAX, n)) : XMAS_NOVEL_KEEP_MAX;
};
let _xmasNovelKeepWords = null;
const xmasNovelKeepWords = () => {
  if (_xmasNovelKeepWords) return _xmasNovelKeepWords;
  const set = new Set(XMAS_NOVEL_KEEP_BASE);
  try {
    // 台本から: 手がかりの名前・章の題・エンドの名前・人の名前(フルネームも)
    const S = typeof XMAS_NOVEL_SCRIPT !== 'undefined' ? XMAS_NOVEL_SCRIPT : null;
    if (S) {
      (S.chapters || []).forEach((c) => { if (c && c.title) set.add(c.title); });
      (S.scenes || []).forEach((sc) => {
        if (sc && sc.ending && sc.ending.name) set.add(sc.ending.name);
        (sc && sc.rows || []).forEach((r) => { if (r && r.t === 'clue' && r.clue) set.add(r.clue); });
      });
    }
    if (typeof XMAS_NOVEL_CAST !== 'undefined') XMAS_NOVEL_CAST.forEach((c) => { if (c.name) set.add(c.name); if (c.full) set.add(c.full); });
    if (S && Array.isArray(S.ruby)) S.ruby.forEach((x) => { if (x && x.b) set.add(x.b); }); // ふりがなを付ける字は割らない(r1126-117)
  } catch (e) { /* 一覧が作れなくても、決まりの分だけで折る */ }
  _xmasNovelKeepWords = [...set].filter((w) => typeof w === 'string' && [...w].length >= 2 && [...w].length <= XMAS_NOVEL_KEEP_MAX).sort((a, b) => b.length - a.length);
  return _xmasNovelKeepWords;
};
// 形で決まる「割らない所」
const XMAS_NOVEL_KEEP_RES = [
  // 日時(11/28(土) 10:00・12/25・0:00)
  /\d{1,2}\/\d{1,2}(?:[(（][月火水木金土日](?:・祝)?[)）])?(?:[ 　]?\d{1,2}:\d{2})?/g,
  /\d{1,2}:\d{2}/g,
  // かぎかっこの中の短い名前は、かっこごと(「黒いサンタ」『聖夜のロンド』【二通目の招待状】)
  //   長さは使う所の枠(max)で決める(見た目の幅で数える。「Kissからはじまるミステリー」2026-11-28)
  /[「『【][^「」『』【】\n]{1,24}[」』】]/g,
  // 数と単位(30センチ・3人・0じ)。前の「約」「第」「残り 」も
  //   続いた単位(4分12秒・1時間30分)もひとかたまり
  /(?:約|第|残り[ 　]?)?(?:[0-9０-９]+(?:[.．][0-9０-９]+)?[ 　]?(?:センチ|メートル|キロ|ミリ|時間|人目|番目|通目|号室|人|年|時|分|秒|個|つ|回|日|月|歳|才|枚|本|通|度|階|号|じ|倍|cm|m|%|％))+/g,
  // 数とそのあとのカタカナの言葉(2バージョン・3ステージ)
  /[0-9０-９]+[ァ-ヶー]{2,}/g,
  // 英字の並び(BPM 170・short ver.・Dear Santa)。空白をはさんでもひとかたまり(枠に入る長さのときだけ)
  /[A-Za-z][A-Za-z0-9#.'&!?-]*(?:[ ][A-Za-z0-9#.'&!?-]+)+/g,
  /[一二三四五六七八九十百千]+(?:番目|人目|通目|時間|人|年|つ|回|度|階|日|分|時|本|枚|個|通)/g,
  // 三点リーダー・ダッシュの並び(「……」「——」)と、そのすぐあとの句読点
  /(?:…|‥|—|―){2,}[、。！？!?]*/g,
  // 「〜届いたゲーム〜」のような題の飾り
  /[〜～][^〜～\s]{1,12}[〜～]/g,
];
// 文の組み立てで切れ目になる所(助詞のあと・「て」のあと・「です」「ように」「こと」の手前など)。ひらがなの続きの中でも、ここなら折ってよい
const xmasNovelGramBreak = (s, i) => {
  const b = s.slice(0, i), a = s.slice(i);
  if (/ほど$/.test(b) && /^[けい]/.test(a)) return false; // 「ほどけた」「ほどいた」の途中(「これほど」の ほど ではない)
  return (/て$/.test(b) && /^[^るたはぁぃぅぇぉっゃゅょー]/.test(a))
    || /[A-Za-z0-9０-９ァ-ヶー」』）)一-龯々][はがをにもへとでのや]$/.test(b)
    || (/^[はがをにもへのとや]/.test(a) && /[ぁ-ゖー]{2}$/.test(b) && !/[はがをにもへ]$/.test(b)) || (/で$/.test(b) && /^[^すしきもはるぁぃぅぇぉっゃゅょー]/.test(a))
    // 「って」は引用の「って」だけ(漢字のすぐあとの「入って|る」は動詞の途中・r1126 総点検)
    || /(?:から|まで|けど|ので|のに|ても|でも|には|では|とは|(?<![一-龯々])って|たら|れば|ながら|けれど|より|だけ|ほど|など|ように|ような|という|か|を)$/.test(b)
    || /^(?:です|でし|でしょ|だっ|だった|だよ|だね|だろ|じゃ|ように|ような|こと|もの|ため|わけ|はず|べき|かも|かな|なの|なん|ちゃん|くん|さん|ん[だでじ]|の(?:た|に|で|だ|か))/.test(a)
    || (/[くし]$/.test(b) && /^(?:な[るりっられ]|し[たてよま])/.test(a))
    || (/が$/.test(b) && /^[一-龯々ァ-ヶ]/.test(a)) // 「お母さんが|閉め出された」
    || (/(?:もっと|ぜーんぶ)$/.test(b) && !/^も/.test(a)) // ようすを表す言葉のあと(せまい端末で「もっときらきらし|てる」と折れた)
    || (/^[おご]/.test(a) && /[ぁ-ゖ一-龯]/.test(s[i + 1] || ''));
};
// かっこの名前を守るか: すぐあとの句読点(離せない)も合わせて枠(max)に入るとき
const xmasNovelBracketFits = (s, m, max) => { let e = m.index + m[0].length; while (e < s.length && /[、。！？!?]/.test(s[e])) e++; return xmasNovelWidth(s.slice(m.index, e)) <= max; };
const xmasNovelWidth = (t) => [...String(t)].reduce((n, c) => n + (/[\x20-\x7e]/.test(c) ? 0.55 : 1), 0);
const xmasNovelIsKana = (s, i) => /[ぁ-ゖゝゞ]/.test(s[i] || '') || (s[i] === 'ー' && i > 0 && /[ぁ-ゖ]/.test(s[i - 1]));
// 道具(Intl.Segmenter)の言葉の区切り。Map(始まりの位置 → 言葉)。道具が無い端末では空(決まりの分だけで見る)
let _xmasNovelSeg;
const xmasNovelSegments = (s) => {
  const m = new Map();
  try {
    if (_xmasNovelSeg === undefined) _xmasNovelSeg = (typeof Intl !== 'undefined' && Intl.Segmenter) ? new Intl.Segmenter('ja', { granularity: 'word' }) : null;
    if (_xmasNovelSeg) for (const x of _xmasNovelSeg.segment(s)) m.set(x.index, x.segment);
  } catch (e) { /* 区切りが取れなくても折れる */ }
  return m;
};
// ここで折ると言葉の途中になるか: 道具の言葉の切れ目でない所(「巻いて|いない」の「てい」)・ひらがなの言葉の途中(「しまいこ|まれて」)・
//   漢字・カタカナ・閉じかっこのすぐあとの助詞の手前(「暖炉の前|の」「スピーカー|から、」「(カノン)|と、」。助詞は前の言葉と同じ文節・r1126-077 の点検)
const xmasNovelBadBreak = (s, b, segAt) => {
  if (segAt && segAt.size && !segAt.has(b)) return true;
  // 小さい字・長音で始まる行(「ドラ|っちー」。道具が切れ目にしても、行の頭には置かない・2026-12-08)
  if (/^[ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶー]/.test(s.slice(b))) return true;
  if (xmasNovelIsKana(s, b - 1) && xmasNovelIsKana(s, b) && !xmasNovelGramBreak(s, b)) return true;
  const w = segAt && segAt.get(b);
  return /[一-龯々ァ-ヶー」』）)A-Za-z0-9０-９]$/.test(s.slice(0, b)) && !!w && /^(?:の|は|が|を|に|へ|と|で|も|や|から|まで|より)$/.test(w);
};
const XMAS_NOVEL_PLAN_CACHE = new Map();
// 文を「折らない枠」に分ける。[{ t: 字, keep: 包むか, space: 空白か }]。max は1つの枠の字数の上限(1行に入る字数より少なく。大きい字の札は小さく)
const xmasNovelWrapPlan = (text, max = XMAS_NOVEL_KEEP_MAX) => {
  const s = String(text ?? '');
  if (!s) return [];
  const ck = `${max}|${s}`;
  const hit = XMAS_NOVEL_PLAN_CACHE.get(ck);
  if (hit) return hit;
  const br = new Set();
  let marked = s;
  try { marked = typeof jaWrapPoints === 'function' ? jaWrapPoints(s) : s; } catch (e) { marked = s; }
  if (typeof marked !== 'string' || marked.replace(/\u200B/g, '') !== s) marked = s;
  let pos = 0;
  for (const ch of marked) { if (ch === '\u200B') br.add(pos); else pos += ch.length; }
  for (const m of s.matchAll(/\s+/g)) { br.add(m.index); br.add(m.index + m[0].length); }
  // 長さは見た目の幅で数える(半角の英数字・記号は全角の約半分。「「Battle #5」を追加しました。」2026-11-28 総点検)
  const len = (a, b) => xmasNovelWidth(s.slice(a, b));
  const spans = [];
  // かぎかっこの中の名前は、枠(max)に入るときだけかっこごと包む。入らないときは、名前の一覧と言葉の切れ目に任せる
  for (const re of XMAS_NOVEL_KEEP_RES) for (const m of s.matchAll(re)) if (!/^[「『【]/.test(m[0]) || xmasNovelBracketFits(s, m, max)) spans.push([m.index, m.index + m[0].length]);
  for (const w of xmasNovelKeepWords()) if ([...w].length <= max) for (let i = s.indexOf(w); i >= 0; i = s.indexOf(w, i + 1)) spans.push([i, i + w.length]);
  for (const b of [...br]) if (b <= 0 || b >= s.length || spans.some(([a, e]) => b > a && b < e)) br.delete(b);
  const segAt = xmasNovelSegments(s);
  // ひらがなの続きの途中(「しまいこ|まれてた」「いてく|れた」)は、文の組み立ての切れ目でなければ外す。つないでも枠に入るときだけ(迷ったら折らない)
  for (const b of [...br].sort((x, y) => x - y)) {
    if (!xmasNovelBadBreak(s, b, segAt)) continue;
    const sorted = [0, ...[...br].sort((x, y) => x - y), s.length];
    const k = sorted.indexOf(b), lo = sorted[k - 1], hi = sorted[k + 1];
    if (len(lo, hi) <= max) { br.delete(b); continue; }
    // つなぐと長すぎるときは、同じかたまりの中の文の組み立ての切れ目(「ねじを|巻いていない」)へ移す。どちらの側も枠に入る所のうち、元の所にいちばん近い所
    let best = -1;
    for (let q = lo + 1; q < hi; q++) {
      if (q === b || spans.some(([x, e]) => q > x && q < e) || /^[、。，．,.」』）)】〕〉》…‥ー〜～・：；ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ！？!?]/.test(s.slice(q)) || /[「『（(]$/.test(s.slice(0, q))) continue;
      if (xmasNovelBadBreak(s, q, segAt)) continue;
      if (len(lo, q) > max || len(q, hi) > max) continue;
      if (best < 0 || Math.abs(q - b) < Math.abs(best - b)) best = q;
    }
    if (best >= 0) { br.delete(b); br.add(best); }
  }
  // 枠(max)より長いかたまりは、中の言葉の切れ目で枠に入る長さずつに分ける(ブラウザの好きな所で折らせない・r1126-078 の点検「「お気に入りの魔／法」」)
  //   分ける所が無いとき(守るかっこの名前とあとの字で枠を超える「『〜みなさまへ』でつ」)だけ、かっこの中の言葉の切れ目でも分ける
  const NO_START = /^[、。，．,.」』）)】〕〉》…‥ー〜～・：；ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ！？!?]/;
  const okAt = (q, inSpanOk) => segAt.has(q) && !xmasNovelBadBreak(s, q, segAt) && !NO_START.test(s.slice(q)) && !/[「『（(【]$/.test(s.slice(0, q))
    && !spans.some(([x, e]) => q > x && q < e && (!inSpanOk || !/^[「『【]/.test(s.slice(x, e))));
  // 助詞の手前(「みなさま|へ』」)は、ほかに分ける所が無い時だけ
  const particleAt = (q) => /^(?:の|は|が|を|に|へ|と|で|も|や|から|まで|より)$/.test(segAt.get(q) || '');
  for (const inSpanOk of [false, true]) {
    const sorted = [0, ...[...br].sort((x, y) => x - y), s.length];
    for (let k = 1; k < sorted.length; k++) {
      const lo = sorted[k - 1], hi = sorted[k];
      if (len(lo, hi) <= max || /^\s+$/.test(s.slice(lo, hi))) continue;
      // 分ける所は、句読点のあと・文の組み立ての切れ目(lastGood)を先に選ぶ。無ければ言葉の切れ目(lastOk)
      //   かっこの中で分けるとき(2回目)は、かっこの中の句読点のあと(「『夜になったら、|ちゃんと話します』って」)を先に選ぶ(「ここ|にいる」にしない・2026-12-08)
      let start = lo, lastOk = -1, lastGood = -1, lastPunct = -1;
      const pick = () => (inSpanOk && lastPunct > start ? lastPunct : lastGood > start ? lastGood : lastOk);
      for (let q = lo + 1; q < hi; q++) {
        if (len(start, q) > max) { const c = pick(); if (c > start) { br.add(c); start = c; } else break; }
        if (okAt(q, inSpanOk)) { lastOk = q; if (/[、。！？!?」』）)]$/.test(s.slice(0, q)) || (xmasNovelGramBreak(s, q) && !particleAt(q))) lastGood = q; if (/[、。！？!?]$/.test(s.slice(0, q))) lastPunct = q; }
      }
      // 最後の字で初めて枠を超えるとき(「「0時の鐘、なんだか早かったっちー」。」)も分ける
      if (len(start, hi) > max) { const c = pick(); if (c > start) br.add(c); }
    }
  }
  const cuts = [0, ...[...br].sort((a, b) => a - b), s.length];
  const plan = [];
  for (let i = 1; i < cuts.length; i++) {
    const t = s.slice(cuts[i - 1], cuts[i]);
    if (!t) continue;
    if (/^\s+$/.test(t)) plan.push({ t, keep: false, space: true });
    else plan.push({ t, keep: xmasNovelWidth(t) <= max, space: false });
  }
  if (XMAS_NOVEL_PLAN_CACHE.size > 600) XMAS_NOVEL_PLAN_CACHE.clear();
  XMAS_NOVEL_PLAN_CACHE.set(ck, plan);
  return plan;
};
// ==== 改行の位置ここまで ====
const XMAS_NOVEL_NOWRAP = Object.freeze({ whiteSpace: 'nowrap' });
const XMAS_NOVEL_HIDE = Object.freeze({ visibility: 'hidden' });
//  shown: 見せる字の数(文字送り)。省くと全部
// ---- ふりがな(台帳 r1126-117): 台本の ruby の表の字に、その読み始めで初めて出た所だけ付ける ----
//  読みは字の上に重ねて置く(行の高さ・文字の箱の大きさは変えない)。字が出きるまで読みも見せない
const XmasNovelRuby = ({ b, r, vis = Infinity }) => {
  const n = Math.max(0, Math.min(b.length, vis));
  return (
    <span className="mh-nv-rb" data-xmas-novel-ruby={b}>{n >= b.length ? b : (<>{b.slice(0, n)}<span style={XMAS_NOVEL_HIDE}>{b.slice(n)}</span></>)}<span className="mh-nv-rt" aria-hidden="true" style={n >= b.length ? undefined : XMAS_NOVEL_HIDE}>{r}</span></span>
  );
};
//  文の中で、ふりがなを付ける所 [{ at, b, r }](表の字ごとに、文の最初の1か所)
const xmasNovelRubyAt = (s, ruby) => {
  const out = [];
  (Array.isArray(ruby) ? ruby : []).forEach((x) => {
    const at = x && x.b ? s.indexOf(x.b) : -1;
    if (at >= 0 && !out.some((o) => at < o.at + o.b.length && o.at < at + x.b.length)) out.push({ at, b: x.b, r: x.r });
  });
  return out.sort((a, b) => a.at - b.at);
};
//  名札・名前の帯のような短い字(折り返さない)にふりがなを付ける
const xmasNovelRubyText = (t, ruby) => {
  const s = String(t || ''); const marks = xmasNovelRubyAt(s, ruby);
  if (!marks.length) return s;
  const out = []; let p = 0;
  marks.forEach((m, i) => { if (m.at > p) out.push(s.slice(p, m.at)); out.push(<XmasNovelRuby key={i} b={m.b} r={m.r} />); p = m.at + m.b.length; });
  if (p < s.length) out.push(s.slice(p));
  return out;
};
//  ひとつの枠(折らない字のかたまり)の中身。a: 文の中の枠の始まり / vis: 枠の中で見せる字の数
const xmasNovelPieceBody = (t, a, vis, marks) => {
  const inside = marks.filter((m) => m.at >= a && m.at + m.b.length <= a + t.length);
  if (!inside.length) return vis >= t.length ? t : (<>{t.slice(0, vis)}<span style={XMAS_NOVEL_HIDE}>{t.slice(vis)}</span></>);
  const out = []; let p = 0;
  const plain = (x, y) => { if (y <= x) return; const v = Math.max(0, Math.min(y - x, vis - x)); out.push(v >= y - x ? t.slice(x, y) : <React.Fragment key={`h${x}`}>{t.slice(x, x + v)}<span style={XMAS_NOVEL_HIDE}>{t.slice(x + v, y)}</span></React.Fragment>); };
  inside.forEach((m) => { const x = m.at - a; plain(p, x); out.push(<XmasNovelRuby key={`r${x}`} b={m.b} r={m.r} vis={vis - x} />); p = x + m.b.length; });
  plain(p, t.length);
  return <>{out}</>;
};
// 出たばかりの字(文字送りの最後の XMAS_NOVEL_INK_N 字)を1字ずつの span にして、にじみから浮かばせる(台帳 r1126-115 追記10②)。
//  字ごとに文の中の位置で key を付けるので、字送りが進んでも同じ字の動きは途切れない。全部出たら(shown が尽きたら)ただの字に戻る
const XMAS_NOVEL_INK_N = 24;
const xmasNovelInkBody = (t, a, vis, lim) => {
  const from = Math.max(0, Math.min(vis, lim - XMAS_NOVEL_INK_N - a));
  if (from >= vis) return vis >= t.length ? t : (<>{t.slice(0, vis)}<span style={XMAS_NOVEL_HIDE}>{t.slice(vis)}</span></>);
  const out = [];
  if (from > 0) out.push(<React.Fragment key="p">{t.slice(0, from)}</React.Fragment>);
  for (let j = from; j < vis;) {
    const c = t.codePointAt(j); const w = c > 0xffff ? 2 : 1;
    out.push(<span key={`c${a + j}`} className="mh-nv-ink">{t.slice(j, j + w)}</span>);
    j += w;
  }
  if (vis < t.length) out.push(<span key="h" style={XMAS_NOVEL_HIDE}>{t.slice(vis)}</span>);
  return <>{out}</>;
};
// 字送りの字数の置き場(2026-12-05 社長「事件簿の文字の流れもカクつく」)。
//  字数を画面全体の state に置くと、38ms ごとに背景・立ち絵まで描き直しになるので、ここに置き、
//  字を出す所(XmasNovelTyped の中)だけが描き直す。画面全体は「字送り中かどうか」が替わったときだけ描き直す
const xmasNovelTyper = () => {
  const t = { n: 0, subs: new Set() };
  t.sub = (f) => { t.subs.add(f); return () => { t.subs.delete(f); }; };
  t.set = (v) => { const n = typeof v === 'function' ? v(t.n) : v; if (n === t.n) return; t.n = n; t.subs.forEach((f) => f()); };
  return t;
};
// children は (字数) => 中身。字数が進むたびに、この中だけを描き直す
const XmasNovelTyped = ({ typer, children }) => {
  const [, bump] = React.useReducer((x) => x + 1, 0);
  const drawn = useRef(0);
  drawn.current = typer.n;
  // 描いてから見張りを付けるまでに進んだ分も拾う
  useEffect(() => { const off = typer.sub(bump); if (typer.n !== drawn.current) bump(); return off; }, [typer]);
  return children(typer.n);
};
// 字送りの時計: 字数が進むたびに描き直し(何も描かない)、描き終えてから次の一歩を予約する
const XmasNovelTypeClock = ({ typer, step }) => (
  <XmasNovelTyped typer={typer}>{(n) => <XmasNovelTypeTick typer={typer} step={step} n={n} />}</XmasNovelTyped>
);
const XmasNovelTypeTick = ({ typer, step, n }) => {
  const text = step ? step.text : '', skip = !!(step && step.skip), slowRow = !!(step && step.slowRow);
  useEffect(() => {
    if (!step) return undefined;
    const id = setTimeout(() => typer.set((v) => Math.min(text.length, v + (skip ? 99999 : slowRow ? 1 : 2))), skip ? 0 : slowRow ? 110 : 38);
    return () => clearTimeout(id);
  }, [!!step, n, text, skip, slowRow]);
  return null;
};
const XmasNovelWrap = ({ text, shown, max, ruby, ink }) => {
  const plan = xmasNovelWrapPlan(text, max);
  const lim = typeof shown === 'number' && Number.isFinite(shown) ? shown : Infinity;
  const marks = ruby && ruby.length ? xmasNovelRubyAt(String(text ?? ''), ruby) : [];
  let pos = 0;
  return plan.map((p, i) => {
    const a = pos; pos += p.t.length;
    const vis = Math.max(0, Math.min(p.t.length, lim - a));
    const inkHere = ink && lim !== Infinity && !(marks.length && marks.some((m) => m.at >= a && m.at < a + p.t.length));
    const body = inkHere ? xmasNovelInkBody(p.t, a, vis, lim) : marks.length ? xmasNovelPieceBody(p.t, a, vis, marks) : vis >= p.t.length ? p.t : (<>{p.t.slice(0, vis)}<span style={XMAS_NOVEL_HIDE}>{p.t.slice(vis)}</span></>);
    const prev = plan[i - 1];
    return (<React.Fragment key={i}>{i > 0 && !p.space && !(prev && prev.space) && <wbr />}{p.keep ? <span data-nv-keep="" style={XMAS_NOVEL_NOWRAP}>{body}</span> : body}</React.Fragment>);
  });
};
// 大きい字の札(章の札・題の札・エンドの札)は1行に入る字が少ないので、枠を小さく(縦 390 で 30px の字は約11字)
const xmasNovelWrap = (text, max) => <XmasNovelWrap text={text} max={max} />;
// ---- 文の置き方(台帳 r1126-052): 台詞・地の文・効果音で分ける ----
//  効果音の帯(台本の「(効果音)」の印 = fx に se): 真ん中寄せ・大きめ・字間をあける。うしろの(説明書き)は小さい2行目に
const XMAS_NOVEL_END_CLOSE_HOLD_MS = 4000; // 結末の締めの札: 「おしまい」が出るまでタップで閉じない
const xmasNovelIsSeRow = (row) => !!(row && row.t === 'band' && Array.isArray(row.fx) && row.fx.includes('se'));
const xmasNovelSplitSe = (s) => {
  const i = String(s || '').search(/[(（]/);
  if (i < 0) return [String(s || ''), ''];
  return [s.slice(0, i), s.slice(i + 1).replace(/[)）]\s*$/, '')];
};
const XmasNovelSeText = ({ text, shown, ruby, fit }) => {
  const [sound, note] = xmasNovelSplitSe(text);
  const vis = Math.max(0, shown);
  const rbS = (ruby || []).filter((x) => sound.includes(x.b)), rbN = (ruby || []).filter((x) => !sound.includes(x.b));
  return (<>
    {sound && <span className="mh-nv-se-sound"><XmasNovelWrap text={sound} shown={vis} ruby={rbS} max={fit && fit.se} /></span>}
    {note && vis > sound.length && <span className="mh-nv-se-note"><XmasNovelWrap text={note} shown={vis - sound.length - 1} ruby={rbN} /></span>}
  </>);
};
//  台詞: 「」の中身として出し、2行目からは「の分だけ下げてそろえる(ぶら下げ)。頭の(しぐさ)は小さい前置きの行に。全部が(しぐさ)なら「」を付けない
const xmasNovelSplitLead = (s) => {
  const m = String(s || '').match(/^[(（][^)）]*[)）]/);
  return m ? [m[0], s.slice(m[0].length)] : ['', String(s || '')];
};
const XmasNovelSayText = ({ text, shown, ruby, ink, fit }) => {
  const [lead, body] = xmasNovelSplitLead(text);
  const vis = Math.max(0, shown);
  if (!body.trim()) return <span className="mh-nv-say-lead only"><XmasNovelWrap text={text} shown={vis} ruby={ruby} ink={ink} max={fit && fit.text} /></span>;
  const rbL = (ruby || []).filter((x) => lead.includes(x.b)), rbB = (ruby || []).filter((x) => !lead.includes(x.b));
  const bodyVis = body.slice(0, Math.max(0, vis - lead.length));
  // 「」も文といっしょに置き、まだの字と閉じかっこは見えなくしておく(改行の位置が字送りの途中で動かない・r1126-071)
  return (<>
    {lead && <span className="mh-nv-say-lead"><XmasNovelWrap text={lead} shown={vis} ruby={rbL} ink={ink} max={fit && fit.lead} /></span>}
    {(bodyVis || !lead || vis > lead.length) && <span className="mh-nv-say-body"><XmasNovelWrap text={`「${body}」`} shown={vis >= text.length ? Infinity : 1 + bodyVis.length} ruby={rbB} ink={ink} max={fit && fit.say} /></span>}
  </>);
};
// 文の箱の実幅から、文の種類ごとの1行の字数を決める(枠より長いかたまりを作らない)。字の大きさは箱の見た目(CSS)に合わせて読む。
//  描く前に測り直すので、はみ出した形は見えない。箱の幅は端末の向きが変わった時だけ変わる
const XMAS_NOVEL_FIT_NONE = Object.freeze({ text: undefined, say: undefined, lead: undefined, se: undefined });
const xmasNovelFitOf = (el) => {
  const cs = window.getComputedStyle(el);
  const w = el.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0), fs = parseFloat(cs.fontSize) || 17;
  if (!(w > 0)) return XMAS_NOVEL_FIT_NONE;
  return { text: xmasNovelFitMax(w, fs), say: xmasNovelFitMax(w, fs, 1), lead: xmasNovelFitMax(w, 13), se: xmasNovelFitMax(w, 21 * 1.14) }; // 前置きの行 13px・音の行 21px+字間 .14em
};
const useXmasNovelFit = (ref, key) => {
  const [fit, setFit] = useState(XMAS_NOVEL_FIT_NONE);
  const measure = () => {
    if (!ref.current) return;
    const next = xmasNovelFitOf(ref.current);
    setFit((v) => (['text', 'say', 'lead', 'se'].every((k) => v[k] === next[k]) ? v : next));
  };
  React.useLayoutEffect(measure, [key]);
  useEffect(() => { window.addEventListener('resize', measure); return () => window.removeEventListener('resize', measure); }, []);
  return fit;
};
// ---- 文字の出方の種類(台帳 r1126-115 追記10②) ----
//  台本の〔字:驚き/恐怖/囁き/独白〕(行の tx)が先。印の無い行は、ここで決める(〔字:ふつう〕で外せる)
//   独白 = (心の中で) / 囁き = (小声で)(ささやく) / 恐怖 = 正体の分からない声(？？？)・遺体や赤の帯 / 驚き = 驚いた顔で「！」
const xmasNovelTextFx = (row) => {
  if (!row || (row.t !== 'line' && row.t !== 'band')) return '';
  if (row.tx) return row.tx === 'plain' ? '' : row.tx;
  if (row.t === 'band') return !xmasNovelIsSeRow(row) && (row.body || (Array.isArray(row.fx) && row.fx.some((f) => f === 'bleed' || f === 'red' || f === 'fallen'))) ? 'fear' : '';
  const x = String(row.x || '');
  if (/^[(（]心の中/.test(x)) return 'mono';
  if (/^[(（](小声|ささや|囁)/.test(x)) return 'whisper';
  if (row.n === '？？？') return 'fear';
  if (row.e === 'surprise' && /[！!]/.test(x)) return 'shock';
  return '';
};
// ---- 書かれた物を読む場面(台帳 r1126-115 追記10③): 台本の〔紙:…〕(行の paper) ----
//  紙に出す字: 印に書いた文(「／」で改行。宿帳は1行目を欄の名前に)か、行の『』の中。字は文字の窓の字送りに合わせて書かれる
const XMAS_NOVEL_PAPER_FONT = { invite: 'print', 'invite-black': 'print', letter: 'hand', memo: 'hand', card: 'round', 'card-black': 'print', note: 'hand', diary: 'round', ledger: 'hand', page: 'print', carve: 'print', news: 'print' };
//  書き手(行の k → 字の見た目)。台本の文は変えず、墨・太さ・傾きで「誰の字か」を見せる。書いた人が伏せてある紙は 'anon'(誰の字か分からない字)のまま
//  字体を替える行(XMAS_NOVEL_PAPER_ROW_FONT)は tools/novel/xmas-novel-paper-fonts.js の ROW_FONT と同じにする
const XMAS_NOVEL_PAPER_HAND = (() => {
  const h = {
    'C0-1:0-29': 'ichika', 'C1-3:1-3-9': 'santa', 'C5-3:5-3-4': 'santa', 'IF1-1:IF1-1-8': 'santa',
    'C2-4:2-4-2b': 'anon', 'PQ-4:PQ-4-6': 'anon', 'OUT-G:OUT-G-5': 'mystery',
    'C4-Z1:4-Z1-3': 'mochimaru', 'HJ-6:HJ-6-3': 'mochimaru', 'HJ-6:HJ-6-4': 'mochimaru', 'END-H3:H3-3': 'mochimaru',
    'C5-4:5-4-13': 'shirase', 'IF2-4:IF2-4-4': 'kanon', 'TK-6a:TK-6a-11': 'mother', 'TK-3:TK-3-9': 'mother', 'JS-6a:JS-6a-7': 'thin',
    'JS-6b:JS-6b-3': 'kyuko', 'GH-0-2:GH-0-2-6': 'kyuko', 'DK-1-Z:DK-1-Z-6': 'issa', 'DK-1-Y:DK-1-Y-17': 'tiny',
  };
  return h;
})();
const XMAS_NOVEL_PAPER_ROW_FONT = { 'HJ-6:HJ-6-3': 'round', 'HJ-6:HJ-6-4': 'round', 'END-H3:H3-3': 'round', 'C2-4:2-4-2b': 'print', 'PQ-4:PQ-4-6': 'print', 'OUT-G:OUT-G-5': 'print' };
const xmasNovelPaperHand = (row) => {
  if (!row || !row.paper) return '';
  if (XMAS_NOVEL_PAPER_HAND[row.k]) return XMAS_NOVEL_PAPER_HAND[row.k];
  return row.paper.k === 'note' ? 'kiki' : '';
};
//  紙の名前(文の枠に地の文が残らない行で、枠に小さく出す)
const XMAS_NOVEL_PAPER_CAP = { invite: '招待状', 'invite-black': '招待状', letter: '手紙', memo: '紙切れ', card: 'カード', 'card-black': '黒いカード', note: 'ノート', diary: '帳面', ledger: '宿帳', page: '本の頁', carve: '彫り文字', news: '新聞', fxletter: '手紙' };
//  文の枠に出す範囲: 紙に書いてある『…』のうち、文の終わりに置かれた物(後ろが 文末・。・次の『)は紙だけに出して、枠からは外す。
//  「欄の『まだ』が」のように文の途中にある物は枠にも残す。返すのは [始め, 終わり) の並び
const xmasNovelPaperBoxRanges = (row, text) => {
  const s = String(text || '');
  if (!row || !row.paper) return [[0, s.length]];
  const cut = [];
  for (const m of s.matchAll(/『[^』]*』/g)) {
    const st = m.index; let en = st + m[0].length;
    const nx = s.charAt(en);
    if (!(nx === '' || nx === '。' || nx === '『')) continue;
    if (s.charAt(st - 1) === 'の') continue;
    if (nx === '。' && /[。」]$/.test(s.slice(0, st).replace(/[\s　]+$/, '')) ) en += 1;
    cut.push([st, en]);
  }
  if (!cut.length) return [[0, s.length]];
  const out = []; let at = 0;
  for (const [st, en] of cut) { if (st > at) out.push([at, st]); at = Math.max(at, en); }
  if (at < s.length) out.push([at, s.length]);
  // 外した所の前に残る「——」と空白は落とす(「招待状——」→「招待状」)
  const cutAt = new Set(cut.map(([c]) => c));
  return out.map(([x, y]) => { let e = y; if (cutAt.has(y)) while (e > x && /[—―\s　]/.test(s.charAt(e - 1))) e -= 1; return [x, e]; }).filter(([x, y]) => y > x);
};
const xmasNovelPaperBox = (row, text, shown) => {
  const s = String(text || '');
  const rs = xmasNovelPaperBoxRanges(row, s);
  const t = rs.map(([x, y]) => s.slice(x, y)).join('');
  const lim = typeof shown === 'number' && Number.isFinite(shown) ? shown : Infinity;
  const vis = lim === Infinity ? Infinity : rs.reduce((n, [x, y]) => n + Math.max(0, Math.min(y, lim) - x), 0);
  return { t, vis };
};
//  紙に出す字: 印に書いた文(「／」で改行。宿帳は1行目を欄の名前に)か、行の『』の中。字は文字の窓の字送りに合わせて書かれる。
//  『』が無い行(ノートをめくる・頁を開く等)は、地の文を紙に写さず、読めない走り書きの線だけにする(紙の上に「ききは〜」と出ていた)
const xmasNovelPaperSign = (lines) => {
  const out = [];
  lines.forEach((ln) => {
    const j = ln.t.lastIndexOf('——');
    const tail = j > 0 ? ln.t.slice(j) : '';
    if (!tail || tail.length > 22 || /[。！？]/.test(tail)) { out.push(ln); return; }
    const vis = ln.vis;
    out.push({ ...ln, t: ln.t.slice(0, j).replace(/[\s　]+$/, ''), vis: vis === Infinity ? Infinity : Math.min(vis, j) });
    out.push({ t: tail, vis: vis === Infinity ? Infinity : Math.max(0, vis - j), sign: true });
  });
  return out;
};
const xmasNovelPaperLines = (row, text, shown, fill) => {
  const p = row && row.paper; if (!p || !p.k) return [];
  const lim = typeof shown === 'number' && shown < text.length ? Math.max(0, shown) : Infinity;
  if (p.x) {
    const src = String(fill(p.x)).split('／');
    const total = src.reduce((n, t) => n + t.length, 0);
    let left = lim === Infinity ? Infinity : Math.floor(total * lim / Math.max(1, text.length));
    return src.map((t, i) => { const vis = left === Infinity ? Infinity : Math.max(0, Math.min(t.length, left)); if (left !== Infinity) left -= t.length; return { t, vis, head: p.k === 'ledger' && i === 0 && src.length > 1 }; });
  }
  const out = [];
  for (const m of String(text).matchAll(/『([^』]*)』/g)) {
    const at = m.index + 1;
    m[1].split('／').reduce((pos, t) => { out.push({ t, vis: lim === Infinity ? Infinity : Math.max(0, Math.min(t.length, lim - pos)) }); return pos + t.length + 1; }, at);
  }
  if (!out.length) {
    // 読めない頁: 行の id から決まった長さの線を 4〜5 本(名前の頁なら線で消した跡も)
    const seed = [...String(row.k || row.id || '')].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
    const cross = /線|消え|印/.test(String(text));
    const n = 4 + (seed % 2);
    return Array.from({ length: n }, (_, i) => ({ t: '', vis: 0, scrib: 48 + ((seed >> (i * 3)) % 40), cross: cross && i % 2 === 1 }));
  }
  return xmasNovelPaperSign(out);
};
//  置き場: 上のボタンの帯の下から、文の枠(名札のはみ出しを含む)の上までの「絵の場所」。その真ん中に置き、入らなければ字を小さくする
const useXmasNovelPaperArea = (key) => {
  const ref = useRef(null);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let raf = 0;
    const fit = () => {
      raf = 0;
      const stage = el.parentElement; if (!stage) return;
      const s = stage.getBoundingClientRect();
      const root = el.closest('.mh-nv') || document;
      const bar = root.querySelector('.mh-nv-top[data-xmas-novel-readbar]') || root.querySelector('.mh-nv-top');
      const box = root.querySelector('[data-xmas-novel-box]');
      const bb = box && box.getBoundingClientRect().height ? box.getBoundingClientRect() : null;
      const top = Math.round(bar ? bar.getBoundingClientRect().bottom - s.top + 10 : 64);
      const sheet = el.querySelector('.sheet, .mh-nv-letter');
      const base = Math.max(15, Math.min(21, Math.round(Math.min(s.width, 460) * 0.05)));
      // 置き方の候補: ①文の枠の上(横いっぱい) ②文の枠が右に寄っているとき(横の画面)は、その左の縦長の空き。字が大きく入る方を選ぶ
      const cands = [{ left: 0, width: s.width, top, bottom: bb ? Math.round(bb.top - s.top - 24) : Math.round(s.height - 16) }];
      if (bb && bb.left - s.left > s.width * 0.3) cands.push({ left: 0, width: Math.round(bb.left - s.left - 4), top, bottom: Math.round(s.height - 12) });
      const tryOne = (c) => {
        const h = Math.max(80, c.bottom - c.top);
        const short = h < 330 || s.width > s.height * 1.2;
        Object.assign(el.style, { left: `${c.left}px`, right: 'auto', width: `${c.width}px`, top: `${c.top}px`, height: `${h}px` });
        el.style.setProperty('--pp-max', `${short && c.width > s.width * 0.6 ? Math.min(760, Math.round(c.width * 0.84)) : 470}px`);
        el.toggleAttribute('data-short', short);
        let fs = base; el.style.setProperty('--pp-fs', `${fs}px`);
        for (let i = 0; i < 14 && sheet && sheet.offsetHeight > h - 12 && fs > 11; i += 1) { fs -= 1; el.style.setProperty('--pp-fs', `${fs}px`); }
        return fs;
      };
      let fs = tryOne(cands[0]);
      if (cands[1]) { const fs2 = tryOne(cands[1]); if (fs2 <= fs) fs = tryOne(cands[0]); else fs = fs2; }
      el.setAttribute('data-placed', '');
      el.setAttribute('data-xmas-novel-paper-fs', String(fs));
    };
    fit();
    const later = () => { if (!raf) raf = requestAnimationFrame(fit); };
    const root = el.closest('.mh-nv') || document;
    const box = root.querySelector('[data-xmas-novel-box]');
    const bar = root.querySelector('.mh-nv-top');
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(later) : null;
    if (ro) { if (box) ro.observe(box); if (bar) ro.observe(bar); if (el.parentElement) ro.observe(el.parentElement); }
    window.addEventListener('resize', later);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(later).catch(() => {});
    return () => { if (raf) cancelAnimationFrame(raf); if (ro) ro.disconnect(); window.removeEventListener('resize', later); };
  }, [key]);
  return ref;
};
const XmasNovelPaperArea = ({ k, children, out, still }) => {
  const ref = useXmasNovelPaperArea(k);
  return (<>
    <div className={`mh-nv-paper-dim${out ? ' out' : ''}${still ? ' still' : ''}`} aria-hidden="true" />
    <div ref={ref} className="mh-nv-paper-area" data-xmas-novel-paper-area={out ? 'out' : 'in'} aria-hidden="true">{children}</div>
  </>);
};
const XmasNovelPaper = ({ row, text, shown, fill, fast, still, out }) => {
  const lines = xmasNovelPaperLines(row, text, shown, fill);
  if (!lines.length) return null;
  const k = row.paper.k;
  const hand = xmasNovelPaperHand(row);
  const font = XMAS_NOVEL_PAPER_ROW_FONT[row.k] || XMAS_NOVEL_PAPER_FONT[k] || 'hand';
  return (
    <XmasNovelPaperArea k={`${row.k || row.id}-${out ? 'o' : 'i'}`} out={out} still={still}>
      <div className={`mh-nv-paper${fast ? ' fast' : ''}${still ? ' still' : ''}${out ? ' out' : ''}`} data-kind={k} data-hand={hand || undefined} data-xmas-novel-paper={k}>
        <div className={`sheet ${font}`}>
          {lines.map((ln, i) => (
            <span key={i} className={`ln${ln.head ? ' head' : ''}${ln.sign ? ' sign' : ''}${ln.scrib ? ' scrib' : ''}${ln.cross ? ' cross' : ''}`} style={ln.scrib ? { '--sw': `${ln.scrib}%` } : undefined}>
              {ln.t ? <XmasNovelWrap text={ln.t} shown={ln.vis} ink={!out} /> : null}
            </span>
          ))}
          {(k === 'invite' || k === 'invite-black') && <span className="seal" />}
        </div>
      </div>
    </XmasNovelPaperArea>
  );
};
//  紙の出し入れ: 次の行で紙が替わる・無くなるときは、前の紙を下へしまう動き(.42秒)のあいだ残す。早送り中は残さない
const XmasNovelPaperLayer = ({ row, text, shown, fill, fast, still }) => {
  const cur = row && row.paper ? row : null;
  const curKey = cur ? (cur.k || cur.id) : '';
  const prevRef = useRef(null);
  const timer = useRef(0);
  const [gone, setGone] = useState(null);
  useEffect(() => {
    const prev = prevRef.current;
    prevRef.current = cur ? { key: curKey, row: cur, text } : null;
    if (prev && prev.key !== curKey && !still) {
      clearTimeout(timer.current);
      setGone({ ...prev, n: Date.now() });
      timer.current = setTimeout(() => setGone(null), 460);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [curKey]);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (<>
    {gone && gone.key !== curKey && <XmasNovelPaper key={`paper-out-${gone.key}-${gone.n}`} row={gone.row} text={gone.text} shown={Infinity} fill={fill} fast still={false} out />}
    {cur && <XmasNovelPaper key={`paper-${curKey}`} row={cur} text={text} shown={shown} fill={fill} fast={fast} still={still} />}
  </>);
};
const XmasNovelIcon = ({ d, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: d }} />
);
const XMAS_NOVEL_ICONS = {
  auto: '<polygon points="6 4 16 12 6 20 6 4"/><line x1="19" y1="5" x2="19" y2="19"/>',
  skip: '<polygon points="4 5 12 12 4 19 4 5"/><polygon points="12 5 20 12 12 19 12 5"/>',
  log: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><circle cx="12" cy="10" r="3"/><line x1="14.2" y1="12.2" x2="16.5" y2="14.5"/>',
  map: '<polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21 3 6"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/>',
  vol: '<polygon points="4 9 8 9 13 5 13 19 8 15 4 15 4 9"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8.5 8.5 0 0 1 0 12"/>',
  menu: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
};

// ---- 事件簿の専用の音量(2026-11-28 社長「読んでる最中に専用の音量設定がほしい」・台帳 r1126-116) ----
//  新しいキー mh_xmas_novel_volume_v1 に { v:1, bgm, se, amb, clock }(どれも 0〜100 の整数)。無い・壊れているときは 100(今までの聞こえ方)。
//  ゲーム全体の音量(mh_bgm_volume・mh_se_volume など)は読まない・書かない。ここの値は倍率(14-audio.jsx の setNovelVolume)。
//  事件簿の中はゲーム全体の音量を掛けない別枠(r1126-116 追記1): 100 = ゲームの音量 100 の大きさ。ゲーム側が 0(消音)のときだけ鳴らさない
const XMAS_NOVEL_VOLUME_KEY = 'mh_xmas_novel_volume_v1';
const XMAS_NOVEL_VOLUME_KINDS = Object.freeze([
  { k: 'bgm', label: '曲', icon: '🎵', note: '流れる曲', gradient: 'from-fuchsia-500 to-pink-500', ring: 'border-fuchsia-400' },
  { k: 'se', label: '効果音', icon: '🔔', note: '扉・足音・鐘などの1回の音', gradient: 'from-cyan-500 to-indigo-500', ring: 'border-indigo-400' },
  { k: 'amb', label: '環境音', icon: '🌬️', note: '風・吹雪・暖炉・きしみなど、ずっと鳴る音', gradient: 'from-emerald-500 to-teal-500', ring: 'border-emerald-400' },
  { k: 'clock', label: '時計', icon: '🕰️', note: '柱時計の振り子と、選ぶのを待つ間のチクタク', gradient: 'from-amber-500 to-orange-500', ring: 'border-amber-400' },
]);
const xmasNovelVolumeNormalize = (raw) => {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const out = { v: 1 };
  XMAS_NOVEL_VOLUME_KINDS.forEach(({ k }) => { const n = Number(src[k]); out[k] = Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : 100; });
  return out;
};
//  0〜100 → 倍率(100 = 1倍 = ゲームの音量 100 の大きさ。0 は消す)。
//  2026-11-29 社長「音量が1でもでかすぎる」: 前は 100 から下へ 30dB の幅しかなく、1 でも 100 の約3%の大きさで鳴っていた。
//  人の耳に合わせて小さい側ほど細かく効く「目盛り/100 の k 乗」にした(1 はほとんど聞こえない)。
//  効果音・環境音・時計は 3乗(50 で約 -18dB。ゲームの効果音の 50 = -20dB とほぼ同じ)、曲は 4乗(50 で約 -24dB。ゲームの BGM の 50 = -27.5dB とほぼ同じ)
const XMAS_NOVEL_VOLUME_CURVE = Object.freeze({ bgm: 4, se: 3, amb: 3, clock: 3 });
const xmasNovelVolumeScale = (pct, k = 3) => (pct <= 0 ? 0 : Math.pow(Math.min(100, pct) / 100, k));
const xmasNovelVolumeScales = (vol) => { const v = xmasNovelVolumeNormalize(vol); return Object.fromEntries(['bgm', 'se', 'amb', 'clock'].map((k) => [k, xmasNovelVolumeScale(v[k], XMAS_NOVEL_VOLUME_CURVE[k])])); };
// 雪の栞の知らせ(r1202-013・エンジンの部品から移した。中身は同じ): 更新の前に真エンドを見ていた人へ、題の画面で1回だけ「新しい栞」を知らせた印。
//  新しいキー mh_xmas_novel_ghost_notice_v1(値は '1')。mh_xmas_novel_v1 は形も中身も変えない(⑦)。'1' 以外(無い・壊れている)は「まだ知らせていない」。
//  端末の保存が使えない(読むと例外)ときは、毎回出さないよう「知らせた」とみなす
const XMAS_NOVEL_SNOW_NOTICE_KEY = 'mh_xmas_novel_ghost_notice_v1';
const xmasNovelSnowNoticeDone = () => { try { return window.localStorage.getItem(XMAS_NOVEL_SNOW_NOTICE_KEY) === '1'; } catch (e) { return true; } };
const xmasNovelSnowNoticeMark = () => { try { window.localStorage.setItem(XMAS_NOVEL_SNOW_NOTICE_KEY, '1'); } catch (e) { /* 書けない端末は何もしない */ } };
// 題の画面で知らせるか: 雪の栞を持っていて(真エンドを見た)、まだ知らせていない
const xmasNovelSnowNoticeDue = (endings) => xmasNovelBookmarks(endings).includes('snow') && !xmasNovelSnowNoticeDone();
const xmasNovelVolumeLoad = async () => { try { return xmasNovelVolumeNormalize(await storeGet(XMAS_NOVEL_VOLUME_KEY, null, false)); } catch (e) { return xmasNovelVolumeNormalize(null); } };
const xmasNovelVolumeStore = async (vol) => { try { await storeSet(XMAS_NOVEL_VOLUME_KEY, xmasNovelVolumeNormalize(vol), false); return true; } catch (e) { return false; } };
const xmasNovelVolumeApply = (vol) => { try { if (typeof Audio_ !== 'undefined' && Audio_ && typeof Audio_.setNovelVolume === 'function') Audio_.setNovelVolume(vol ? xmasNovelVolumeScales(vol) : null); } catch (e) { /* 音が出せなくても読み進める */ } };
//  音量の窓。起動画面と読む画面の上の帯の「音量」から開く。動かすとその場で鳴っている音に効く
const XmasNovelVolumeSheet = ({ vol, onChange, onClose }) => {
  const v = xmasNovelVolumeNormalize(vol);
  const last = useRef({});
  const set = (k, n) => { if (n > 0) last.current[k] = n; onChange({ ...v, [k]: n }); };
  return (
    <div className="mh-nv-sheet" data-xmas-novel-sheet="volume" onClick={onClose}>
      <div className="mh-nv-panel" onClick={(e) => e.stopPropagation()}>
        <div className="mh-nv-serif mh-nv-gold mb-1 text-center text-[18px] font-black">音量</div>
        <div className="mh-nv-plain mb-3 text-center text-[11px] font-bold text-slate-300">事件簿の中だけの音量です(ゲーム全体の音量とは別。100 でゲームの音量 100 と同じ大きさ)</div>
        <div className="space-y-3">
          {XMAS_NOVEL_VOLUME_KINDS.map(({ k, label, note, gradient, ring }) => (
            <div key={k} data-xmas-novel-volume={k} className="mh-nv-vol-row">
              <div className="mh-nv-plain text-[11px] font-bold text-slate-400">{note}</div>
              {/* ゲームの音量設定と同じ部品(VolumeSlider・16-ranking-detail-and-widgets.jsx)。0〜100 を1ずつ。−／＋でも1ずつ動く(2026-11-29 社長「1単位で細かく」「他の音量と同じように」) */}
              <div className="mt-1 flex items-center gap-1.5">
                <div className="min-w-0 flex-1"><VolumeSlider label={label} icon={null} value={v[k]} onChange={(n) => set(k, Math.max(0, Math.min(100, Math.round(Number(n) || 0))))} gradient={gradient} thumbRing={ring} /></div>
                <button type="button" className="mh-nv-btn sm shrink-0" data-xmas-novel-volume-mute={k} data-on={v[k] <= 0 ? '' : undefined}
                  onClick={() => set(k, v[k] > 0 ? 0 : (last.current[k] || 100))}>{v[k] > 0 ? '消す' : '戻す'}</button>
              </div>
            </div>
          ))}
        </div>
        <button type="button" className="mh-nv-btn wide mt-4" data-xmas-novel-volume-close onClick={onClose}>閉じる</button>
      </div>
    </div>
  );
};

// ---- 保存 ----
const xmasNovelLoad = async (script = XMAS_NOVEL_SCRIPT, caseId = xmasNovelCaseId) => {
  try { return xmasNovelNormalize(await storeGet(xmasNovelKeyOf(XMAS_NOVEL_STORAGE_KEY, caseId), null, false), script); }
  catch (e) { return xmasNovelNormalize(null, script); }
};
// 書く直前に端末の記録を読み、合わせてから書く。書けたら合わせた記録、書けなければ null を返す
//  sync … { base, text } この画面が前に読んだ・書いた記録と、その時に端末へ書いた文。書けなかった時は進めない(次に書く時、この画面で変えた物として扱う)
//    端末の文が前に書いた時のままなら、合わせる物が無いので、そのまま書く(送るたびに読み直して重くしない)
//  ふつうの端末では、読んでから書くまでに待ちをはさまない(閉じた直後に読む画面が、書く前の記録を読まないように)
const xmasNovelWrite = async (key, sync, value, normalize, merge, pack = (v) => v) => {
  const at = sync || { base: null }; const mine = normalize(value);
  if (at.saved === undefined) at.saved = at.base; // 最後に本当に読めた・書けた記録。書けなかった時はここへ戻す
  try {
    let disk = null; let same = false;
    if (hasWinStorage()) disk = await storeGet(key, null, false);
    else {
      try {
        const text = window.localStorage.getItem(key); same = text !== null && text === at.text;
        disk = text === null || same ? null : parseStoredOrStash(key, text);
      } catch (e) { disk = null; } // 壊れていた物は退避ずみ。この画面の記録で書き直す
    }
    const both = !same && disk && typeof disk === 'object' && !Array.isArray(disk); // 無い・壊れている時は、この画面の記録のまま
    const next = both ? normalize(merge(at.base, mine, normalize(disk))) : mine;
    const out = pack(next);
    at.base = mine; at.text = null;
    if (await storeSet(key, out, false) !== false && !isStorageWriteBlocked()) {
      at.saved = mine;
      if (at.base === mine && (!both || xmasNovelSame(next, mine))) at.text = JSON.stringify(out); // 読み返さない(その間に端末の文が変わっていても取り違えない)
      return next;
    }
  } catch (e) { /* 下で「書けなかった」にする */ }
  if (at.base === mine) at.base = at.saved;
  return null;
};
const xmasNovelStore = (save, script = XMAS_NOVEL_SCRIPT, sync = null) => xmasNovelWrite(xmasNovelKeyOf(XMAS_NOVEL_STORAGE_KEY), sync, save, (v) => xmasNovelNormalize(v, script), xmasNovelMergeSave);
// 周ごとの一発正解(2026-12-01): 新しいキー mh_xmas_novel_runs_v1。形は xmasNovelRunsNormalize。無い・壊れていたら既定値(1周目)
const xmasNovelRunsLoad = async () => {
  try { const raw = await storeGet(xmasNovelKeyOf(XMAS_NOVEL_RUNS_KEY), null, false); return { runs: xmasNovelRunsNormalize(raw), had: !!(raw && typeof raw === 'object') }; }
  catch (e) { return { runs: xmasNovelRunsNormalize(null), had: false }; }
};
const xmasNovelRunsStore = (runs) => xmasNovelWrite(xmasNovelKeyOf(XMAS_NOVEL_RUNS_KEY), null, runs, xmasNovelRunsNormalize, xmasNovelMergeRuns);
// 分岐の地図の読み直し(r1126-102): 新しいキー mh_xmas_novel_route_v1。形は xmasNovelRouteNormalize
const xmasNovelRouteLoad = async (script = XMAS_NOVEL_SCRIPT) => {
  try { return xmasNovelRouteNormalize(await storeGet(xmasNovelKeyOf(XMAS_NOVEL_ROUTE_KEY), null, false), script); }
  catch (e) { return xmasNovelRouteNormalize(null, script); }
};
// 書くのは軽くした形 v2(読むのは v1・v2 とも)
const xmasNovelRouteStore = (route, script = XMAS_NOVEL_SCRIPT, sync = null) => xmasNovelWrite(xmasNovelKeyOf(XMAS_NOVEL_ROUTE_KEY), sync, route, (v) => xmasNovelRouteNormalize(v, script), xmasNovelMergeRoute, xmasNovelRoutePack);
// 起動画面の物(台帳 r1126-112 追記5「静かな言葉+物で見せる」): 数は出さず、背表紙の赤と鍵の灯りで集めた量を見せる
//   背表紙 … 見た結末の割合だけ下から赤く染まる(1つでも見たら少しは染まる)。数は「綴じた結末」の中で出す
const XmasNovelSpine = ({ seen, total }) => {
  const r = total > 0 ? Math.min(1, seen / total) : 0;
  const fill = seen > 0 ? Math.max(0.08, r) : 0;
  return (
    <span className="mh-nv-spine" aria-hidden="true" data-xmas-novel-spine={Math.round(fill * 100)}>
      <span className="ink" style={{ height: `${Math.round(fill * 100)}%` }} />
      <span className="band b1" /><span className="band b2" />
    </span>
  );
};
//   鍵の印 … 推理の問いの数だけ並び、一発で当てた数だけ灯る
const XmasNovelKeyMark = ({ lit }) => (
  <svg viewBox="0 0 12 24" width="12" height="24" className={`mh-nv-key${lit ? ' lit' : ''}`} aria-hidden="true">
    <circle cx="6" cy="5" r="3.6" fill="none" strokeWidth="1.6" />
    <path d="M6 8.6 V21.5 M6 15.5 H9.2 M6 19 H8.4" fill="none" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);
const XmasNovelKeys = ({ got, total, label = '一発で解いた鍵' }) => (
  <div className="mh-nv-keys" data-xmas-novel-keys={got} aria-label={`${label} ${got} / ${total}`}>
    <span className="row">{Array.from({ length: total }, (_, i) => <XmasNovelKeyMark key={i} lit={i < got} />)}</span>
    <span className="mh-nv-serif lbl">{label}　<b className="cnt">{got} / {total}</b></span>
  </div>
);
// 起動画面の鍵: 押すと何の印かを開く(総点検 AT-2611E-319・343)
//   best … { n: 最高の数, run: その周 } / now … { run: いまの周, got, done }(周ごとの一発正解・2026-12-01)
const XmasNovelBootMarks = ({ got, total, best = null, now = null }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-4" data-xmas-novel-marks>
      <button type="button" className="mh-nv-marks-btn" data-xmas-novel-marks-toggle aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <span data-xmas-novel-perfect data-best-run={best ? best.run : undefined}><XmasNovelKeys got={got} total={total} label={best ? `一発で解いた鍵(${best.run}周目)` : undefined} /></span>
        {now && now.done > 0 && <span className="mh-nv-serif mt-1 text-[11px] tracking-[0.1em] text-slate-400" data-xmas-novel-run-now>{`いまの周(${now.run}周目)　当てた ${now.got} / 答えた ${now.done}`}</span>}
        <span className="mh-nv-marks-more mh-nv-serif">{open ? '閉じる' : 'これは何？'}</span>
      </button>
      {open && (
        <div className="mh-nv-marks-note mh-nv-plain" data-xmas-novel-marks-note>
          <p>{xmasNovelWrap(`鍵は、物語の大事な謎です。全部で${total}本。選び直さずに一度で解くと、その鍵が灯ります。「はじめから」で挑み直すと、周ごとに数え直し、最も良い周が残ります(いま${got}本${best ? `・${best.run}周目` : ''})。`)}</p>
        </div>
      )}
    </div>
  );
};
// ---- しおり帳(2026-11-30 社長「持っているしおりが分かりづらい・栞の意味もわからない」) ----
//  栞の数だけ枠を並べ、持っている物は色つき、まだの物は伏せた枠。押すと、まだの物は手に入れる手がかり(真エンドの推理に触れない程度)、
//  持っている物は、開いた選択肢のある章と、そこから行ける結末を何個見たか。持っているかは見たエンドから毎回数える(保存は増やさない・⑦)
const XMAS_NOVEL_BOOKMARK_HINTS = Object.freeze({
  red: '真グッドの結末を見たうえで、犯人を名指しする結末をいくつも見る',
  ash: '真グッドの結末を見たうえで、強制バッドの結末を集める',
  green: '真グッドの結末を見たうえで、おまけの結末を集める',
  silver: '真グッドの結末を見たうえで、迷宮入りの結末と、真相の先にあるもう一つの結末を見る',
  white: '紅・灰・緑・銀の4本の栞をそろえる',
  pink: '真グッドの結末を見たうえで、仮面の夜の結末を全部見る',
  snow: '真グッドの結末を見る(閉じこもった夜。誰かのノートに、もう1行)',
});
// しおりで開く選択肢がある章の名前(台本の選択肢の条件 bm_* から。保存は使わない)
let xmasNovelBookmarkWhereCache = null;
const xmasNovelBookmarkWhere = (script, id) => {
  if (!xmasNovelBookmarkWhereCache || xmasNovelBookmarkWhereCache.script !== script) {
    const map = {};
    const chs = xmasNovelChapters(script);
    xmasNovelScenes(script).forEach((s) => (s.rows || []).forEach((r) => {
      if (!r || r.t !== 'q' || !Array.isArray(r.options)) return;
      r.options.forEach((o) => {
        const m = JSON.stringify(o.c || '').match(/bm_([a-z]+)/);
        if (!m) return;
        const ch = chs.find((c) => c.id === s.chapter);
        const name = !ch || ch.id === 'END' || ch.outside ? '真相のあとの話の中' : xmasNovelChapterLabel(ch);
        if (!map[m[1]]) map[m[1]] = [];
        if (name && !map[m[1]].includes(name)) map[m[1]].push(name);
      });
    }));
    xmasNovelBookmarkWhereCache = { script, map };
  }
  return xmasNovelBookmarkWhereCache.map[id] || [];
};
const XmasNovelBookmarkRibbon = ({ tone, on, w = 14, h = 44 }) => (
  <span aria-hidden="true" className="mh-nv-bm-rib" data-on={on ? '' : undefined}
    style={{ width: w, height: h, background: on ? tone : 'rgba(255,255,255,.06)', boxShadow: on ? '0 2px 5px rgba(0,0,0,.65)' : 'inset 0 0 0 1px rgba(200,180,130,.35)' }} />
);
const XmasNovelBookmarkBook = ({ script, endings }) => {
  const [pick, setPick] = useState(null);
  const owned = xmasNovelBookmarks(endings);
  const seen = Array.isArray(endings) ? endings : [];
  const endsOf = typeof xmasNovelEndsBookmarkOf === 'function' ? xmasNovelEndsBookmarkOf(script) : {};
  const cur = pick ? xmasNovelBookmarkOf(pick) : null;
  const curOn = !!cur && owned.includes(cur.id);
  const curEnds = cur ? Object.keys(endsOf).filter((e) => endsOf[e] === cur.id) : [];
  const curWhere = cur ? xmasNovelBookmarkWhere(script, cur.id) : [];
  return (
    <div className="mh-nv-bm-book mt-3" data-xmas-novel-bookmarks data-owned={owned.length}>
      <div className="flex items-baseline justify-between">
        <span className="mh-nv-serif text-[14px] tracking-[0.25em] text-[color:var(--hr-bone)]">栞帳</span>
        <span className="mh-nv-serif text-[12px] text-slate-300">持っている　<b className="text-[color:var(--hr-bone)]">{owned.length} / {XMAS_NOVEL_BOOKMARKS.length}</b> 本</span>
      </div>
      <p className="mh-nv-plain mt-1 text-[12px] leading-relaxed text-slate-300" data-xmas-novel-bookmarks-about>
        {xmasNovelWrap('栞は、結末を集めると本に挟まる特別な印です。手に入れると、物語のどこかに新しい選択肢(もしもの話)が開きます。')}
      </p>
      <div className="mt-2 grid grid-cols-3 gap-1.5" role="list">
        {XMAS_NOVEL_BOOKMARKS.map((b) => {
          const on = owned.includes(b.id);
          return (
            <button type="button" role="listitem" key={b.id} className="mh-nv-bm-slot" data-xmas-novel-bookmark={b.id} data-on={on ? '' : undefined}
              data-picked={pick === b.id ? '' : undefined} aria-expanded={pick === b.id} onClick={() => setPick((p) => (p === b.id ? null : b.id))}>
              <XmasNovelBookmarkRibbon tone={b.tone} on={on} />
              <span className="mh-nv-serif nm">{b.name}</span>
              <span className="st">{on ? '持っている' : 'まだ'}</span>
            </button>
          );
        })}
      </div>
      {cur && (
        <div className="mh-nv-marks-note mh-nv-plain" data-xmas-novel-bookmark-note={cur.id}>
          <p className="mh-nv-serif font-bold" style={{ color: curOn ? cur.tone : undefined }}>{cur.name}{curOn ? '' : '(まだ持っていません)'}</p>
          {curOn ? (
            <>
              {curWhere.length > 0 && <p className="mt-1">{xmasNovelWrap(`${curWhere.join('・')}のどこかに、この栞で開いた選択肢があります。`)}</p>}
              {curEnds.length > 0 && <p className="mt-1" data-xmas-novel-bookmark-ends>{xmasNovelWrap(`その先の結末　${curEnds.filter((e) => seen.includes(e)).length} / ${curEnds.length} 見た`)}</p>}
            </>
          ) : (
            <p className="mt-1" data-xmas-novel-bookmark-hint>{xmasNovelWrap(`手がかり: ${XMAS_NOVEL_BOOKMARK_HINTS[cur.id] || '結末を集める'}`)}</p>
          )}
        </div>
      )}
    </div>
  );
};
// ほかの画面から読む口: 見たエンディング(日時つき)・一発で当てた数(記録だけ)
const xmasNovelRecordState = async () => {
  const save = await xmasNovelLoad();
  return { endings: save.endings, endAt: save.endAt, count: xmasNovelPerfectCount(XMAS_NOVEL_SCRIPT, save), total: xmasNovelScoreGroups(XMAS_NOVEL_SCRIPT).length };
};
// エンドヒストリーの日時(日本時間 2026/12/03 21:15)
const xmasNovelDateText = (iso) => {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '';
  const d = new Date(ms + 9 * 3600000);
  const p2 = (n) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}/${p2(d.getUTCMonth() + 1)}/${p2(d.getUTCDate())} ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`;
};

// ---- 画面 ----
// ---- 絵の先読み(台帳 r1126-115 追記11③・社長「ページ送りごとに画像の読み込み？か、なんかで流れが悪い。ダウンロードしてるのになんで？」) ----
//  ゲーム内ダウンロードは端末に「ファイル」を置くだけで、画面に出すときの読み込み・decode(絵をほどく)は、その絵を初めて出す送りで起きていた。
//  そこで、これから数行のうちに出る立ち絵・背景(場面の終わりでは次の場面の頭も)を、送りの合間に先に読んで decode しておく。
//  置き場(ダウンロード済み)から読むのはブラウザと Service Worker のふだんの取り方のまま。見た目・演出は変えない
// Android の軽い表示では4枚まで(ほどいた絵が描画のメモリにたまって落ちていた・r1210-002 追記5)
const XMAS_NOVEL_WARM_MAX = typeof MH_LITE_FX !== 'undefined' && MH_LITE_FX ? 4 : 12; // 手元に持つ数(ほどいた絵はメモリを食うので、近いぶんだけ)
const XMAS_NOVEL_WARM_AHEAD = 8; // 何行先まで見るか
const xmasNovelWarmed = new Map(); // src → Image(古い順)
const xmasNovelWarm = (src) => {
  if (!src || typeof src !== 'string' || typeof Image === 'undefined') return;
  const had = xmasNovelWarmed.get(src);
  if (had) { xmasNovelWarmed.delete(src); xmasNovelWarmed.set(src, had); return; }
  try {
    const im = new Image();
    im.decoding = 'async';
    im.src = src;
    // Android の軽い表示では、取ってくるだけでほどかない(ほどいた絵が描画のメモリにたまって落ちていた・r1210-002 追記5)
    if (typeof im.decode === 'function' && !(typeof MH_LITE_FX !== 'undefined' && MH_LITE_FX)) im.decode().catch(() => { /* 読めない絵は、出すときの今までの扱い(影の形)に任せる */ });
    xmasNovelWarmed.set(src, im);
  } catch (e) { return; }
  while (xmasNovelWarmed.size > XMAS_NOVEL_WARM_MAX) xmasNovelWarmed.delete(xmasNovelWarmed.keys().next().value);
};
//  場面 scene の idx 行目から先で出る絵の src(出る順)
const xmasNovelWarmList = (scene, idx, ahead = XMAS_NOVEL_WARM_AHEAD) => {
  const out = [];
  if (!scene || !Array.isArray(scene.rows)) return out;
  const from = Math.max(0, Number(idx) || 0);
  const add = (src) => { if (src && !out.includes(src)) out.push(src); };
  for (let i = from; i < Math.min(scene.rows.length, from + ahead); i++) {
    const r = scene.rows[i];
    const bg = xmasNovelBgOf(xmasNovelSceneBgName(scene, i));
    if (bg && bg.img) add(bg.img);
    const rw = xmasNovelRowWho(r, scene);
    if (rw && rw !== 'watson') {
      const f = xmasNovelFigureSrc(rw, r.e);
      if (f && f.src) add(f.src);
    }
  }
  return out;
};
const XMAS_NOVEL_AUTO_MS = [0, 1800, 1000];
// script … 検査で仮の台本を渡すときだけ(ふだんは渡さない)
// 目次の頁(お話のほかに見られる物)。起動画面の目次と、事件のページ(79-casebook.jsx)の両方がここを読む。押せない条件と数の出し方はここだけに書く
//   key … 画面の mode と同じ名前。openXmasNovel({ page: key }) で直接開ける / sub … 事件のページで添える短い言葉 / inTitle … 起動画面では目次に並べず、下にそのまま出ている物
const xmasNovelPages = ({ script = null, save, deathsSeen = null }) => {
  const S = script || XMAS_NOVEL_SCRIPT, seen = Array.isArray(save && save.endings) ? save.endings : [];
  const ends = xmasNovelScenes(S).filter((s) => s.ending).map((s) => s.ending);
  const deaths = typeof XmasNovelDeaths === 'function' ? xmasNovelDeathsCount(S, save) : null;
  return [
    { key: 'endings', label: '綴じた結末', sub: '見た結末を読み返す', spine: { seen: ends.filter((e) => seen.includes(e.id)).length, total: ends.length }, attr: { 'data-xmas-novel-endings': '' } },
    // 見取り図(r1126-112 追記6): 見た所を押すと、そこから読み始められる。1度も読んでいなければ押せない
    typeof XmasNovelMap === 'function' ? { key: 'map', label: '分岐図', sub: '途中から読み直す', attr: { 'data-xmas-novel-map-open': '' }, off: !(save.read && save.read.length), offHint: '1度読むと開きます' } : null,
    typeof XmasNovelProfile === 'function' ? { key: 'profile', label: '人物調書', sub: '登場人物', attr: { 'data-xmas-novel-profile-open': '' } } : null,
    // 館の間取り(r1202-018): ペンションの全体像。読んだ場面の所だけ描き足す。第1章のはじめを読むまで押せない
    typeof XmasNovelFloor === 'function' ? { key: 'floor', label: '館の間取り', sub: '見た部屋の地図', attr: { 'data-xmas-novel-floor-open': '' }, off: !xmasNovelFloorOpen(save), offHint: '読みはじめると開きます' } : null,
    // 遺された影(見た死の図鑑・r1126-115 追記34)。1つも見ていない間は押せない。新しく見た死があると、ふちが一度だけ赤く灯る
    deaths ? { key: 'deaths', label: '遺された影', sub: '見た死の記録', cnt: deaths.open.length ? `${deaths.open.length}頁` : '', attr: { 'data-xmas-novel-deaths-open': '', 'data-glow': deathsSeen && deaths.open.some((id) => !deathsSeen.includes(id)) ? '' : undefined }, off: !deaths.open.length, offHint: '死を見ると綴じられます' } : null,
    typeof XmasNovelRank === 'function' ? { key: 'ranking', label: 'ほかの探偵たち', sub: 'ランキング', attr: { 'data-xmas-novel-ranking': '' } } : null,
    { key: 'bookmarks', label: '栞帳', sub: '集めた栞', cnt: `${xmasNovelBookmarks(seen).length} / ${XMAS_NOVEL_BOOKMARKS.length}`, attr: {}, inTitle: true },
  ].filter(Boolean);
};

// page … 起動画面を通らずに開く頁(xmasNovelPages の key)。'continue' は続きから読む。押せない頁・続きが無いときは起動画面を出す
const XmasNovelScreen = ({ playerName: playerNameProp = '', onClose, script = null, rankOff = false, page = '' }) => {
  useXmasNovelCss();
  // 台詞の {name}: 渡されなければブリーダー名を読むだけ(書かない)
  const [playerName, setPlayerName] = useState(playerNameProp);
  useEffect(() => {
    if (playerNameProp) return undefined;
    let alive = true;
    storeGet('mh_breeder_name', '', false).then((n) => { if (alive && typeof n === 'string' && n.trim()) setPlayerName(n.trim().slice(0, 24)); }).catch(() => {});
    return () => { alive = false; };
  }, [playerNameProp]);
  const S = script || XMAS_NOVEL_SCRIPT;
  // ランキング(r1126-107): 開いたときに、ためていた分と、ランキングを入れる前の記録(1回だけ)を送る。待たない・落ちない
  useEffect(() => { if (!rankOff && typeof xmasNovelRankFlush === 'function') void xmasNovelRankFlush(S); }, []);
  const [save, setSave] = useState(null);
  const [mode, setMode] = useState('title'); // title / read / endings / chapters / ranking(r1126-107)
  const [pageWait, setPageWait] = useState(!!page); // 直接開く頁を出すまでのあいだ(起動画面を一瞬も出さない)
  const directRef = useRef(false); // 直接開いた頁を見ている間。戻ると、起動画面でなく開いた元の画面へ帰る
  // 遺された影で前に見た死(目次のふちを灯すかどうか)。題の画面へ戻るたびに読み直す(図鑑を開くと見た物になる・r1126-115 追記34)
  const [deathsSeen, setDeathsSeen] = useState(null);
  // 雪の栞の知らせ(r1202-013): 更新の前に真エンドを見ていた人へ、題の画面で1回だけ。出したらすぐ印を付ける
  const [snowNotice, setSnowNotice] = useState(false);
  useEffect(() => {
    if (mode !== 'title' || !save || typeof xmasNovelSnowNoticeDue !== 'function') return;
    if (xmasNovelSnowNoticeDue(save.endings)) { setSnowNotice(true); xmasNovelSnowNoticeMark(); }
  }, [mode, save]);
  useEffect(() => {
    if (mode !== 'title' || typeof xmasNovelDeathsSeenLoad !== 'function') return undefined;
    let alive = true;
    xmasNovelDeathsSeenLoad().then((s) => { if (alive) setDeathsSeen(s.ids); });
    return () => { alive = false; };
  }, [mode]);
  const [st, setSt] = useState(null); // xmasNovelSettle の結果(いまの行)
  const [reply, setReply] = useState(null); // { list:[行], i, then, q } 問いの返しを読んでいるところ
  const typerRef = useRef(null);
  if (!typerRef.current) typerRef.current = xmasNovelTyper();
  const typer = typerRef.current; // 文字送りで出した字数(typer.n)。画面全体の state にしない(上の xmasNovelTyper)
  const setShown = typer.set;
  const [fx, setFx] = useState(null); // { kind, n }
  const [axNow, setAxNow] = useState(null); // { list, n } 襲われる場面の一瞬の演出(衝撃・影・手)
  const [curtain, setCurtain] = useState(null);
  const [ed, setEd] = useState(null); // 真エンドのあとの歌つきのED { flags, n }(79-xmas-novel-ed.jsx)。出ている間は、先へ進む道を全部止める
  const [transit, setTransit] = useState(null); // { dir:'in'|'out', n } 外側⇔ゲームの中の切り替え(画面に吸い込まれる/画面から引く) // 'down'(下りて閉じたまま)/ 'up'(上がっていく)
  const [edGuard, setEdGuard] = useState(false); // 「飛ばす」を続けて押した2回目が、下の事件簿(最初の行・上のボタン)に当たらないように、終わった直後だけ受け止める
  const replayRef = useRef(false);
  const endsReadRef = useRef(null); // 読んでいる途中の「綴じた結末」から見返したときの、見返す前の保存(見返しの終わりの「読んでいた所へ戻る」でこれに戻す)
  const lastSceneRef = useRef(null); // エンディングの記録から見返している(進み具合・記録は書かない)
  const replayBaseRef = useRef(null); // 見返す前の保存(r1204-043)。見返しの間はメモリの保存が見返しの位置になるので、抜けるときにこれへ戻す
  const [cards, setCards] = useState([]); // 札の並び { kind:'chapter'|'title'|'band'|'ending', ... }。先頭を出す
  const card = cards[0] || null;
  const setCard = (c) => setCards((list) => (c ? [...list, c] : []));
  const [sheet, setSheet] = useState(null); // 'book' / 'log' / 'menu' / { kind:'present'|'person'|'action', q }
  const [presentAllQ, setPresentAllQ] = useState(null); // 突きつけで「全件」を見ている問いの id(問いが替われば「今回の候補」へ戻る・保存しない・r1206-019)
  const clockHereRef = useRef(false); // いま読んでいる所が、時計に意味がある所か(r1129・下の環境音の所で毎回入れる)
  // 選択肢・推理の問い・名指しを待っている間は、柱時計のチク・タクを小さく繰り返す。選ぶ・窓を閉じると止まる(社長「選択肢の待ち時間はチクタクって時計おとが流れる」・r1126-093 追記2)
  useEffect(() => {
    if (!sheet || typeof sheet !== 'object' || !sheet.q) return undefined;
    if (!clockHereRef.current) return undefined; // r1129: 時計に意味がある所で選ぶ時だけ(xmasNovelClockAt)
    let high = true;
    // 重い振り子の柱時計を1秒に1打(79-xmas-novel-se.jsx の xmasNovelClockTick・r1126-115 追記13。前は 0.64 秒おきのチクタク)
    const tick = () => { xmasNovelClockTick(!high); high = !high; };
    xmasNovelClockWaiting = true; // 環境音の柱時計の層は、この間は打たない(r1130 二重)
    const id = setInterval(tick, XMAS_NOVEL_CLOCK_EVERY);
    const first = setTimeout(tick, 250);
    return () => { clearInterval(id); clearTimeout(first); xmasNovelClockWaiting = false; };
  }, [sheet]);
  const [got, setGot] = useState(null); // 手に入れた手がかり { n, d, add }
  const [skip, setSkip] = useState(false);
  const [log, setLog] = useState([]);
  const [confirmNew, setConfirmNew] = useState(false);
  const [runs, setRuns] = useState(null); // 周ごとの一発正解(mh_xmas_novel_runs_v1・2026-12-01)
  const runsRef = useRef(null);
  const putRuns = (next) => {
    if (!next) return;
    runsRef.current = next; setRuns(next);
    void xmasNovelRunsStore(next).then((w) => { if (w && runsRef.current === next && !xmasNovelSame(w, next)) { runsRef.current = w; setRuns(w); } });
  };
  // 絵の場所(台帳 r1129): 上の帯の下から、下の文の枠の名札の上まで。手紙・紙・大きな影・選択肢の枠は、この中に収める(CSS 変数 --nv-art-top / --nv-art-bottom)。
  //  背景だけは帯の後ろに広がる。立ち絵は useXmasNovelPlace が同じ範囲を自分で測って置く
  useEffect(() => {
    const root = document.querySelector('.mh-nv[data-xmas-novel="read"]');
    if (!root) return undefined;
    let raf = 0;
    const measure = () => {
      raf = 0;
      const bar = root.querySelector('.mh-nv-top');
      const box = root.querySelector('[data-xmas-novel-box]');
      const r = root.getBoundingClientRect();
      const top = bar ? Math.round(bar.getBoundingClientRect().bottom - r.top + 8) : 56;
      const bottom = box && box.getBoundingClientRect().height ? Math.round(r.bottom - box.getBoundingClientRect().top + 20) : 172;
      root.style.setProperty('--nv-art-top', `${top}px`);
      root.style.setProperty('--nv-art-bottom', `${bottom}px`);
    };
    const later = () => { if (!raf) raf = requestAnimationFrame(measure); };
    later();
    window.addEventListener('resize', later);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(later) : null;
    if (ro) { ro.observe(root); const b = root.querySelector('[data-xmas-novel-box]'); if (b) ro.observe(b); }
    return () => { if (raf) cancelAnimationFrame(raf); window.removeEventListener('resize', later); if (ro) ro.disconnect(); };
  });
  // 事件簿の専用の音量(mh_xmas_novel_volume_v1・r1126-116)。読み込むまでは既定(今までどおり)。動かしたらすぐ鳴っている音に効かせ、少し落ち着いてから保存
  const [vol, setVol] = useState(() => xmasNovelVolumeNormalize(null));
  const [volOpen, setVolOpen] = useState(false);
  const fitRef = useRef(null);
  const volTimer = useRef(null);
  useEffect(() => {
    let alive = true;
    xmasNovelVolumeLoad().then((v) => { if (alive) setVol(v); });
    return () => { alive = false; if (volTimer.current) clearTimeout(volTimer.current); xmasNovelVolumeApply(null); };
  }, []);
  useEffect(() => { xmasNovelVolumeApply(vol); }, [vol]);
  const changeVol = (next) => {
    const v = xmasNovelVolumeNormalize(next);
    setVol(v);
    if (volTimer.current) clearTimeout(volTimer.current);
    volTimer.current = setTimeout(() => { void xmasNovelVolumeStore(v); }, 300);
  };
  const volBtn = (<button type="button" className="mh-nv-btn tool" data-xmas-novel-volume-open onClick={() => setVolOpen(true)} aria-label="音量"><XmasNovelIcon d={XMAS_NOVEL_ICONS.vol} /><span className="lbl">音量</span></button>);
  const volSheet = volOpen ? <XmasNovelVolumeSheet vol={vol} onChange={changeVol} onClose={() => { if (volTimer.current) { clearTimeout(volTimer.current); volTimer.current = null; } void xmasNovelVolumeStore(vol); setVolOpen(false); }} /> : null;
  const saveRef = useRef(null);
  const syncRef = useRef({ save: { base: null }, route: { base: null }, through: { base: null } }); // この画面が前に読んだ・書いた記録(書く前に端末の記録と合わせるため)
  const [route, setRoute] = useState(null); // 分岐の地図の読み直し(mh_xmas_novel_route_v1・r1126-102)
  const routeRef = useRef(null);
  const lastBgm = useRef(null);
  const lastChapter = useRef(null);
  const prevBgm = useRef(null);
  // 読む画面の外(題の画面・エンドの一覧・章から・地図・人物調書・ランキング)は曲なし(柱時計の環境音だけ)。
  //   エンドの曲や場面の曲を鳴らしたまま戻らない。また読み始めた時に場面の曲を鳴らし直せるよう、覚えている曲を忘れる(r1126-115 追記11④)
  const modeBgmRef = useRef('title');
  useEffect(() => {
    const was = modeBgmRef.current; modeBgmRef.current = mode;
    if (mode === 'read' || was !== 'read') return;
    lastBgm.current = null;
    xmasNovelBgm('silence');
  }, [mode]);
  const storeTimer = useRef(null);
  const unreadRef = useRef(false); // いまの行が、着く前はまだ読んでいなかったか(既読スキップを止める)
  // 場面の切り替えと人物の登場の演出(台帳 r1126-094)
  const [sw, setSw] = useState(null); // { kind:'place'|'time'|'past'|'open', fast, place, n } 背景が替わった所
  const [figEnter, setFigEnter] = useState(null); // { kind:'first'|'swap'|'face', fast, intro, n } 立ち絵の出かた
  const lastBgRef = useRef(null); // 前の行の背景の名前(null = 読み始め)
  const pendingSwRef = useRef(null); // 章の札を閉じたあとに出す切り替え
  const seenWhoRef = useRef(new Set()); // この読み始めから立ち絵が出た人
  const rubyRef = useRef({ seen: new Set(), at: new WeakMap() }); // ふりがな(r1126-117): この読み始めで出た字 / 行ごとの付け方 { name:[], text:[] }
  const lastWhoRef = useRef('');
  // 出すタイミング(台帳 r1126-094 追記1): 「文が出る → 一拍 → 演出」。遺体の影は、見つける文のあいだ暗転させ、文が出きってから明けて出す
  const [hold, setHold] = useState(null); // { id, ms } 〔間〕の札の行: 文を出す前の一拍(r1126-115 追記26 C1)。タップで抜ける
  const holdFireRef = useRef(null); // 一拍のあとに鳴らす効果音・演出
  const [reveal, setReveal] = useState(null); // { id, stage:'dark'|'show' } 遺体・倒れた影を見つける行
  const pendingFxRef = useRef(null); // 文が出きってから出す演出 { id, vis, bleedAfter, shake }
  const lastBodyRef = useRef('');
  const fireFx = (p) => {
    if (!p) return;
    if (p.bleedAfter) setTimeout(() => setFx({ kind: 'bleed', n: Date.now() }), 380); // 赤く光ってから、にじむ
    setFx(p.vis ? { kind: p.vis, n: Date.now() } : null);
    if (p.shake) xmasNovelQuake(stageRef.current, 2);
  };
  const stageRef = useRef(null);
  const pendingQuakeRef = useRef(0);
  // 大事な選択は「押して選ぶ → 決定で確かめる」(台帳 r1126-113)。{ qid, key, label }
  const [pick, setPick] = useState(null);
  // 案内つきで読む(79-xmas-novel-guide.jsx・2026-12-01): { e, at, picks:{ 問いID: 選ぶ物 } }。保存はしない(買った印は mh_xmas_novel_guide_v1)
  const [guide, setGuide] = useState(null);
  const guideRef = useRef(null);
  const guideKeepRef = useRef(false); // 案内を始める読み直しの start では、案内を消さない
  const putGuide = (g) => { guideRef.current = g; setGuide(g); };
  // 見た結末を初めから通しで見る(2026-12-23): guide.through = 道の上の章の並び。続きの場所だけ mh_xmas_novel_through_v1 に書く
  const [through, setThrough] = useState(null);
  const throughRef = useRef(null); // 読み込む前は null(既定値で上書きしない)
  const throughTimer = useRef(null);
  const flushThrough = () => { if (!throughTimer.current) return; clearTimeout(throughTimer.current); throughTimer.current = null; void xmasNovelThroughStore(throughRef.current, syncRef.current.through); };
  const markThrough = (id, at) => { // at が無ければ、その結末の続きを消す(最後まで見た)
    if (!throughRef.current) return;
    const list = { ...throughRef.current.at };
    if (at) list[id] = at; else delete list[id];
    throughRef.current = { ...throughRef.current, at: list }; setThrough(throughRef.current);
    if (throughTimer.current) clearTimeout(throughTimer.current);
    throughTimer.current = setTimeout(flushThrough, 400);
  };
  useEffect(() => {
    let alive = true;
    xmasNovelThroughLoad().then((v) => { if (alive) { syncRef.current.through.base = v; throughRef.current = v; setThrough(v); } });
    return () => { alive = false; flushThrough(); };
  }, []);
  const [guideOff, setGuideOff] = useState(null); // 案内から外れる選択の確かめ { q, key }
  const [panelIntro, setPanelIntro] = useState(null); // { id, fast, done, at } 人物紹介の行
  // 〔白い静寂〕の行(2026-12-02・亡霊ルート): { id, stage:'quiet'|'sound'|'done', beats, out, n }。白は次の白くない行で out にして、ゆっくり戻す
  const [snow, setSnow] = useState(null);
  // 〔主人公:きゅうこ〕で主人公が替わった行: { id, from, to, n }。その行の名札が、前の主人公の名前から替わる
  const [povSwap, setPovSwap] = useState(null);
  const [titleOk, setTitleOk] = useState(false); // いまの場面を前に読み終えているか(場面の題を出すか)
  const fxFast = (unread) => !unread || !!(saveRef.current && saveRef.current.auto);
  const fireSw = (v) => {
    if (!v) { setSw(null); return; }
    const n = Date.now();
    setSw({ ...v, n });
    setTimeout(() => setSw((x) => (x && x.n === n ? null : x)), v.fast ? 1500 : 3400);
  };

  useEffect(() => {
    let alive = true;
    try { prevBgm.current = typeof Audio_ !== 'undefined' && Audio_.currentBgmKey ? Audio_.currentBgmKey() : null; } catch (e) { prevBgm.current = null; }
    xmasNovelLoad(S).then((s) => {
      if (!alive) return;
      syncRef.current.save.base = s; saveRef.current = s; setSave(s);
      // 分岐の地図の読み直し(r1126-102): 別のキーから読み、地図より前に通った分かれ道は今の保存から1回だけ作る
      // 周ごとの一発正解: 無ければ今の first を「1周目の記録」として作る(最高は多い方を取るだけなので、何度作っても二重に数えない)
      xmasNovelRunsLoad().then(({ runs: rn, had }) => {
        if (!alive) return;
        if (runsRef.current) return; // 読み込みより先に「はじめから」が読んで書いていたら、それを残す
        const init = had ? rn : { ...rn, best: xmasNovelRunBest(S, s, rn) };
        runsRef.current = init; setRuns(init);
        if (!had) void xmasNovelRunsStore(init);
      });
      xmasNovelRouteLoad(S).then((r) => {
        if (!alive) return;
        const seeded = r.seeded === 1 ? r : xmasNovelRouteSeed(S, s, r);
        syncRef.current.route.base = r; routeRef.current = seeded; setRoute(seeded);
        if (seeded !== r) void xmasNovelRouteStore(seeded, S, syncRef.current.route);
      });
    });
    xmasNovelBgm('silence'); // 開いた所(題の画面)は曲なしで、柱時計の環境音(r1126-093 追記3)。前: 呪われた騎士の時計仕掛け。歌の入った Kiss からはじまるミステリーをやめ、柱時計の不穏な曲に(r1126-093)
    return () => { alive = false; xmasNovelSeStop(); xmasNovelLibStopAll(); if (storeTimer.current) clearTimeout(storeTimer.current); };
  }, []);
  const putRoute = (next) => {
    if (!next) return;
    routeRef.current = next; setRoute(next);
    void xmasNovelRouteStore(next, S, syncRef.current.route);
  };
  // 地図の「↺ ここから読み直す」: 読み直す前の続きを back に逃がしてから(すでにあれば、一番はじめの続きを残す)、その分かれ道の状態で始める
  const redoFrom = (cur) => {
    leaveReplay();
    const r = routeRef.current || xmasNovelRouteNormalize(null, S);
    const now = saveRef.current && saveRef.current.cur;
    putRoute({ ...r, back: r.back || now || null });
    setSheet(null);
    start(cur);
  };
  // 案内つきで読む: 読み直しと同じく今の続きを残してから、その結末へ分かれる最初の選択の直前から始める
  // 直接開く頁(事件のページから)。保存と分岐の地図を読み終えてから1回だけ
  useEffect(() => {
    if (!pageWait || !save || !route) return;
    if (page === 'continue') { if (save.cur) start(save.cur); }
    else if (xmasNovelPages({ script: S, save }).some((p) => p.key === page && !p.off)) { directRef.current = true; setMode(page); }
    setPageWait(false);
  }, [pageWait, save, route]);
  const toTitle = () => { setSheet(null); setCard(null); setEd(null); leaveReplay(); persist(saveRef.current, true); setSt(null); setMode('title'); };
  const backToTitle = () => { if (directRef.current) close(); else setMode('title'); };
  const startGuide = (plan) => {
    if (!plan || !plan.start || !plan.picks) return;
    putGuide({ e: plan.e, at: plan.at, picks: plan.picks });
    guideKeepRef.current = true;
    redoFrom(plan.start);
  };
  const backFromRedo = () => {
    const r = routeRef.current;
    if (!r || !r.back) return;
    const b = r.back;
    putRoute({ ...r, back: null });
    setSheet(null);
    start(b);
  };
  // 既読飛ばしの間は帯の1回の音を止める(r1126-093 追記3)
  useEffect(() => { xmasNovelSeQuiet = !!skip; if (skip) { xmasNovelSeStop(); xmasNovelLibStopAll(); } }, [skip]);
  useEffect(() => { if (!axNow || axNow.list.includes('splat')) return undefined; const id = setTimeout(() => setAxNow((v) => (v && v.n === axNow.n ? null : v)), 1800); return () => clearTimeout(id); }, [axNow]);
  // 場所の環境音: 読んでいる場面の背景で決め、題の画面は柱時計。選択肢を待つ間のチクタクとかぶる柱時計は、その間だけ止める。
  //   既読飛ばしで場面がつぎつぎ替わっても重ねないよう、0.35 秒落ち着いてから替える。閉じたら止める
  const ambSceneId = st && st.scene ? st.scene.id : '';
  //  場面が変わったら、鳴っている鐘など素材庫の音を、残響ごと 0.8 秒で静かに抜く(r1130 社長「柱時計が1回なるとかなのになり続けてる」)
  const seSceneRef = useRef('');
  useEffect(() => { if (seSceneRef.current && seSceneRef.current !== ambSceneId) xmasNovelLibStopAll(0.8); seSceneRef.current = ambSceneId; }, [ambSceneId]);
  const ambBg = st && st.scene ? xmasNovelSceneBgName(st.scene, st.cur ? st.cur.idx : 0) : '';
  xmasNovelSeWhere = ambBg; // 倒れた所を選ぶとき、文に場所が無い行のため(r1130)
  xmasNovelSeAmbBase = mode === 'read' ? xmasNovelAmbientOf(st && st.scene, ambBg) : 'none'; // 帯の時計と環境音の時計を重ねない(r1130)
  const ambWait = !!(sheet && typeof sheet === 'object' && sheet.q);
  //  遺体・倒れた影を見つける行の暗転のあいだは、環境音も消して無音の間にする(死の見せ方の作り直し)。明けて低い一音が鳴ったあと、1.6 秒おいて戻す
  const ambClock = mode === 'read' && !!(st && st.scene) && xmasNovelClockAt(st.scene, st.cur ? st.cur.idx : 0, ambBg);
  clockHereRef.current = ambClock;
  const snowHere = !!(snow && !snow.out && st && st.row && snow.id === st.row.id);
  const snowQuiet = snowHere && snow.stage === 'quiet' && !skip;
  const ambHush = !!(reveal && reveal.stage === 'dark' && st && st.row && reveal.id === st.row.id && !skip) || (snowHere && !skip);
  const ambHushWas = useRef(false);
  useEffect(() => {
    // 題の画面は時計を鳴らさず、壁の向こうの吹雪だけ(r1129。前は柱時計のチク・タク)
    let kind = mode === 'read' ? xmasNovelAmbientOf(st && st.scene, ambBg) : mode === 'title' ? 'stormIn' : 'none';
    if (mode === 'read' && ambClock && Object.prototype.hasOwnProperty.call(XMAS_NOVEL_AMBIENT_WITH_CLOCK, kind)) kind = XMAS_NOVEL_AMBIENT_WITH_CLOCK[kind];
    if (ambWait && Object.prototype.hasOwnProperty.call(XMAS_NOVEL_AMBIENT_NO_CLOCK, kind)) kind = XMAS_NOVEL_AMBIENT_NO_CLOCK[kind];
    if ((ambHush && mode === 'read') || ed) kind = 'none';
    const back = ambHushWas.current && !ambHush;
    ambHushWas.current = ambHush;
    const id = setTimeout(() => xmasNovelSetAmbient(kind), ambHush ? 0 : back ? 1600 : 350);
    return () => clearTimeout(id);
  }, [mode, ambSceneId, ambBg, ambWait, ambHush, ambClock, ed]);
  useEffect(() => () => { xmasNovelSeQuiet = false; xmasNovelSetAmbient('none'); }, []);
  // 端末へ書く。端末の方にだけあった結末・読んだ印・答えは、この画面にも足す
  const storeSave = (value) => {
    void xmasNovelStore(value, S, syncRef.current.save).then((w) => {
      if (!w || !saveRef.current || replayRef.current) return;
      const grown = xmasNovelGrowSave(saveRef.current, w);
      if (grown !== saveRef.current) { saveRef.current = grown; setSave(grown); }
    });
  };
  const persist = (next, now = false) => {
    saveRef.current = next; setSave(next);
    if (replayRef.current) return; // 見返しは保存しない
    if (storeTimer.current) clearTimeout(storeTimer.current);
    if (now) { storeSave(next); return; }
    storeTimer.current = setTimeout(() => storeSave(saveRef.current), 400);
  };
  // 綴じた結末から見返す(r1126-115 追記23)。見返しの間はメモリの保存が見返しの位置になるので、
  //   始める前に待っている書き込みを済ませ(見返しの位置が端末に書かれないように)、読んでいる途中なら見返す前の保存を取っておく
  //   how === 'branch' … 分かれ道の少し手前から(r1204-043 社長「選択肢の分岐のあたりから」)。道は案内と同じ探し方(xmasNovelGuideReplayPlan)で、
  //   その先はこの結末へ続く選択だけを選べる(案内の光と同じ見せ方・ほかは選べない)。道が見つからない頁は結末だけ
  const replayEnding = (id, fromRead, how) => {
    if (storeTimer.current) { clearTimeout(storeTimer.current); storeTimer.current = null; storeSave(saveRef.current); }
    const base = replayRef.current && replayBaseRef.current ? replayBaseRef.current : saveRef.current; // 見返しの途中から見返す時も、見返す前の保存から
    const keep = fromRead && base && base.cur ? base : null;
    if (replayRef.current && base) { saveRef.current = base; setSave(base); }
    replayBaseRef.current = base;
    let plan = null;
    if (how === 'branch' && typeof xmasNovelGuideReplayPlan === 'function') {
      try { plan = xmasNovelGuideReplayPlan(S, xmasNovelSeenOf(base), id, typeof xmasNovelEndsBranchQs === 'function' ? xmasNovelEndsBranchQs(S, id) : []); } catch (e) { plan = null; }
    }
    if (how === 'through' || how === 'resume') {
      const seen = xmasNovelSeenOf(base);
      const p = xmasNovelThroughPlan(S, seen, id);
      if (p) {
        const at = how === 'resume' && throughRef.current ? xmasNovelThroughAt(S, p, seen, throughRef.current.at[id]) : null;
        startThrough({ e: id, picks: p.picks, replay: true, through: p.chapters }, at || p.start);
        endsReadRef.current = keep;
        return;
      }
    }
    if (plan) { putGuide({ e: id, at: plan.at, picks: plan.picks, replay: true }); guideKeepRef.current = true; start(plan.start, true); }
    else start({ ...xmasNovelFreshCur(S), scene: id, idx: 0 }, true);
    endsReadRef.current = keep;
  };
  const startThrough = (g, cur) => { putGuide(g); guideKeepRef.current = true; start(cur, true); }; // 通しで見る(初めから・続きから・章へ飛ぶ)
  // 見返しを抜ける(ほかの所から読む・タイトルへ): 見返す前の保存に戻し、見返しの光を消す
  const leaveReplay = () => {
    flushThrough();
    if (!replayRef.current) return;
    replayRef.current = false;
    const b = replayBaseRef.current; replayBaseRef.current = null;
    if (b) { saveRef.current = b; setSave(b); }
    if (guideRef.current && guideRef.current.replay) putGuide(null);
  };
  const close = () => {
    flushThrough();
    if (storeTimer.current) { clearTimeout(storeTimer.current); storeSave(saveRef.current); }
    // 開く前の曲へゆっくり戻す。開く前に曲が無かった時も、事件簿の曲(エンドの曲など)を鳴らしたままにしない(r1126-115 追記11④)
    try {
      if (typeof Audio_ !== 'undefined') {
        if (prevBgm.current && typeof Audio_.fadeToBGM === 'function') Audio_.fadeToBGM(prevBgm.current, 700);
        else if (prevBgm.current) Audio_.playBGM(prevBgm.current);
        else Audio_.stopBGM();
      }
    } catch (e) { /* 戻せなくても閉じる */ }
    onClose && onClose();
  };

  // 台詞の {犯人にした人}: いちばんあとの「人を選ぶ」推理で選んだ人の名前
  { const acc = st && st.cur ? xmasNovelAccusedOf(S, st.cur) : null; const c = acc ? xmasNovelCastOf(acc) : null; xmasNovelFillCtx = { accused: c ? c.name : '' }; }
  // いまの行(返しを読んでいる間は返しの行)
  const row = reply ? reply.list[reply.i] : st && st.row;
  const text = row ? xmasNovelFill(row.x, playerName) : '';
  const typing = row && (row.t === 'line' || row.t === 'band') && typer.n < text.length;
  // 字送りが終わった・始まった(字数が文の長さに届いた/戻った)ときだけ、画面全体を描き直す
  const [, bumpTyping] = React.useReducer((x) => x + 1, 0);
  const typedFullRef = useRef(false);
  const textLenRef = useRef(0);
  typedFullRef.current = typer.n >= text.length; textLenRef.current = text.length;
  useEffect(() => typer.sub(() => { const full = typer.n >= textLenRef.current; if (full !== typedFullRef.current) { typedFullRef.current = full; bumpTyping(); } }), [typer]);
  const holding = !!(hold && row && hold.id === row.id && !reply);
  const releaseHold = () => { const fn = holdFireRef.current; holdFireRef.current = null; setHold(null); if (fn) fn(); };

  // 遺体・倒れた影の行の鍵。並ぶ人ぜんぶで作る(「あつと、きゅうこが」の次の「2人とも」で暗転し直さない)
  const bodyKeyOf = (r, s0) => {
    if (!r || r.t !== 'band') return '';
    if (!r.body) return Array.isArray(r.fx) && r.fx.includes('fallen') ? `fallen-${r.id}` : '';
    const sc0 = s0 && s0.cur ? xmasNovelSceneById(S, s0.cur.scene) : null;
    const rows0 = sc0 && Array.isArray(sc0.rows) ? sc0.rows : [];
    const ws = xmasNovelBodiesOf(rows0, rows0.indexOf(r), s0 && s0.cur && s0.cur.flags);
    return ws.length ? [...ws].sort().join('+') : r.body;
  };
  // 行に着いたとき: 読んだ印・演出・手がかり・ログ
  const arriveRow = (r, base, opts = {}) => {
    if (!r) return base;
    let s = base;
    unreadRef.current = !!(r.k && !s.read.includes(r.k));
    if (r.k && !s.read.includes(r.k) && !(guideRef.current && guideRef.current.through)) s = { ...s, read: [...s.read, r.k] };
    // 〔間〕の札: 曲を切ったあと一拍おいてから、文・効果音・演出を出す(既読スキップ中・章の札の下・返しの行は飛ばす)
    const holdMs = !skip && !opts.quiet && !opts.held && !opts.instant && (r.t === 'line' || r.t === 'band') && Number.isFinite(r.wait) && r.wait > 0 ? Math.min(1500, r.wait) : 0;
    const later = [];
    const soon = (fn) => { if (holdMs) later.push(fn); else fn(); };
    // 遺体・倒れた影が初めて出る行(暗転して明ける行)は、一音を明ける瞬間へ回す(死の瞬間の間・下の xmasNovelDeathCue)
    const deathReveal = !skip && !opts.quiet && r.t === 'band' && !!bodyKeyOf(r, s) && bodyKeyOf(r, s) !== lastBodyRef.current;
    xmasNovelSeStop();
    soon(() => {
      if (r.t === 'band' && r.se && !r.ws) xmasNovelRowSe(r.se, r.seN, r); // 白い静寂の行の音は、拍のあと(下の snow)
      if (!opts.quiet && r.t === 'band' && !r.se && XMAS_NOVEL_SE_ROW[r.id]) xmasNovelRowSe(XMAS_NOVEL_SE_ROW[r.id][0], XMAS_NOVEL_SE_ROW[r.id][1], r); // 文に合わせた1回の音(r1126-093 追記3)
      else if (!opts.quiet && !xmasNovelSeQuiet && !deathReveal && r.t === 'band' && !r.se && Array.isArray(r.fx) && r.fx.includes('fallen')) xmasNovelSeHit('dread'); // 倒れた人が見つかった帯に、不穏な一音(r1126-093 追記2)
    });
    // 〔白い静寂〕: 雪の白に溶け、鳴っている音も消す(曲は xmasNovelBgmAt・環境音は ambHush)。返しの行・既読飛ばしは白を一瞬だけ
    if (r.t === 'band' && r.ws) {
      if (!skip && !opts.quiet) xmasNovelLibStopAll(0.6);
      setSnow({ id: r.id, stage: skip || opts.quiet ? 'done' : 'quiet', beats: r.ws, out: false, n: Date.now() });
    } else setSnow((v) => (v && !v.out ? { ...v, out: true, n: Date.now() } : v));
    // 章の札の下で着いた行は、札を閉じてから揺らす(札に隠れて見えなかった)
    pendingQuakeRef.current = 0;
    if (XMAS_NOVEL_SHAKE[r.id] && !skip) { if (opts.held) pendingQuakeRef.current = XMAS_NOVEL_SHAKE[r.id]; else xmasNovelQuake(stageRef.current, XMAS_NOVEL_SHAKE[r.id]); }
    // 結末の締め(最後の「—— おしまい」の行): 暗転して題がゆっくり浮かび、少し置いて「おしまい」(本文の前の題は出さない・xmasNovelEndTitleRow)
    if (r.t === 'band' && typeof r.k === 'string') {
      const esc = xmasNovelSceneById(S, r.k.split(':')[0]);
      if (esc && xmasNovelIsEndCloseRow(esc, r)) {
        const tr = xmasNovelEndTitleRow(esc);
        const m = /^(?:.*?\s)?(エンディング)「(.+)」\s*$/.exec(String(tr.x || ''));
        pendingFxRef.current = null; setFx(null);
        setCard({ kind: 'endClose', head: m ? m[1] : 'エンディング', name: m ? m[2] : ((esc.ending && esc.ending.name) || ''), text: xmasNovelFill(r.x, playerName), at: Date.now() });
        setShown(99999);
        setLog((l) => [...l.slice(-299), { who: '', text: xmasNovelFill(tr.x, playerName) }, { who: '', text: xmasNovelFill(r.x, playerName) }]);
        return s;
      }
    }
    if (r.t === 'band' && Array.isArray(r.fx)) {
      const vis = r.fx.find((f) => ['dark', 'white', 'red', 'light', 'bleed'].includes(f));
      const p = { id: r.id, vis, bleedAfter: r.fx.includes('bleed') && r.fx.includes('red'), shake: r.fx.includes('shake') };
      // 音の行(ドン・ギィ など)と暗転は文と同時。様子を書いた行の赤・にじみ・揺れは、文が出きって一拍おいてから
      if (xmasNovelIsSeRow(r) || vis === 'dark' || skip || (!vis && !p.shake)) { pendingFxRef.current = null; if (holdMs) { setFx(null); later.push(() => fireFx(p)); } else fireFx(p); } else { pendingFxRef.current = p; setFx(null); }
      if (r.fx.includes('curtainDown')) setCurtain('down');
      if (r.fx.includes('curtainUp')) { setCurtain('up'); setTimeout(() => setCurtain((c) => (c === 'up' ? null : c)), 1700); }
      if (r.fx.includes('title') || r.fx.includes('chapter')) { setCard({ kind: r.fx.includes('title') ? 'title' : 'band', text: r.x }); setShown(99999); return s; }
    } else { pendingFxRef.current = null; setFx((f) => (f && f.kind === 'dark' ? null : f)); }
    // 襲われる場面の一瞬の演出(〔演出:衝撃〕〔演出:犯人の影〕〔演出:手〕)。既読飛ばし中は出さない。〔間〕のある行は間のあとに
    {
      const mo = Array.isArray(r.ax) ? r.ax.filter((a) => XMAS_NOVEL_AX_MOMENT.includes(a)) : [];
      if (mo.length && !skip) {
        const go = () => { setAxNow({ list: mo, n: Date.now() }); if (mo.includes('hit') || mo.includes('hitW')) xmasNovelQuake(stageRef.current, 2); xmasNovelAxCue(mo, r); };
        if (holdMs) later.push(go); else go();
      } else {
        setAxNow(null); // 血しぶきは次の行で消える
        if (Array.isArray(r.ax) && r.ax.length && !skip) xmasNovelAxCue(r.ax, r);
      }
    }
    // 遺体・倒れた影が初めて出る行: 文のあいだは暗転、出きってから明けて出す(同じ人が続く行はそのまま)
    {
      const bodyKey = bodyKeyOf(r, s);
      if (bodyKey && bodyKey !== lastBodyRef.current) { setReveal({ id: r.id, stage: skip ? 'show' : 'dark', fast: !unreadRef.current, n: Date.now() }); if (!skip && !opts.quiet) xmasNovelDeathCue('dark', r); }
      else setReveal(null);
      if (bodyKey) lastBodyRef.current = bodyKey; // 台詞をはさんで同じ人の影に戻るときは、暗転させない(場面が替わったら忘れる)
    }
    // 行の曲(台本データ)は、返しの行のときだけここで鳴らす。本筋の行は下の xmasNovelBgmAt(場面の曲の表)が決める(r1126-093)
    if (opts.quiet && r.bgm && (XMAS_NOVEL_VOCAL_BGM[r.bgm] || r.bgm) !== lastBgm.current) { lastBgm.current = XMAS_NOVEL_VOCAL_BGM[r.bgm] || r.bgm; xmasNovelBgm(r.bgm); }
    // 人物紹介(印の付かない「登場人物」の行): 1人ずつ入る。既読・オートは短く、スキップ中はそろった所から
    if (r.t === 'panel' && !r.stamp && /登場人物/.test(String(r.x || ''))) setPanelIntro({ id: r.id, fast: !unreadRef.current || !!(saveRef.current && saveRef.current.auto), done: !!skip, at: Date.now() });
    else if (r.t !== 'panel') setPanelIntro(null);
    if (r.t === 'clue') { setGot({ n: r.clue, d: r.x, add: !!r.add }); xmasNovelSe('clue'); }
    if (r.t === 'line' && r.n === '？？？' && xmasNovelIsLaugh(r)) xmasNovelSe('laugh');
    // ふりがな(r1126-117 追記14): 章ごとに、その章で最初に出た所へ付ける。名札・選択肢・手がかり帳は付けたことにしない。
    //  姓と名を続けて名乗る所(黒羽宗一郎など)は、どちらかがまだなら両方に付ける
    if ((r.t === 'line' || r.t === 'band') && !rubyRef.current.at.has(r)) {
      const R = rubyRef.current, nm = r.t === 'line' ? xmasNovelNameOf(r) : '', tx = xmasNovelFill(r.x, playerName);
      const tbl = (Array.isArray(S.ruby) ? S.ruby : []).filter((x) => x && x.b);
      const name = tbl.filter((x) => !R.seen.has(x.b) && nm.includes(x.b));
      const want = new Set(tbl.filter((x) => !R.seen.has(x.b) && tx.includes(x.b)).map((x) => x.b));
      tbl.forEach((x) => tbl.forEach((y) => { if (x !== y && (!R.seen.has(x.b) || !R.seen.has(y.b)) && tx.includes(x.b) && tx.includes(y.b) && new RegExp(`${x.b}[ 　・]?${y.b}`).test(tx)) { want.add(x.b); want.add(y.b); } }));
      const body = tbl.filter((x) => want.has(x.b));
      body.forEach((x) => R.seen.add(x.b));
      R.at.set(r, { name, text: body });
    }
    if (r.t === 'line') {
      // 立ち絵の出かた: その人が初めて出る / 話し手が替わる / 表情だけ替わる。スキップ中は演出なし
      const rs = s && s.cur ? xmasNovelSceneById(S, s.cur.scene) : null; // この行の場面(名札だけの12年前の人を引くため)
      const who = r.n === '？？？' ? '？？？' : xmasNovelRowWho(r, rs && Array.isArray(rs.rows) && rs.rows.includes(r) ? rs : null);
      const first = !!(who && who !== '？？？' && who !== 'watson' && !seenWhoRef.current.has(who) && xmasNovelFirstLines(S)[who] === r.id);
      if (who) seenWhoRef.current.add(who);
      const kind = first ? 'first' : who !== lastWhoRef.current ? 'swap' : 'face';
      lastWhoRef.current = who;
      setFigEnter(skip ? null : { kind, fast: fxFast(unreadRef.current), intro: first, ruby: (rubyRef.current.at.get(r) || {}).name, n: Date.now() });
    } else if (r.t === 'band') lastWhoRef.current = '';
    if (r.t === 'line' || r.t === 'band') setLog((l) => [...l.slice(-299), { who: r.t === 'line' ? xmasNovelNameOf(r) : '', text: xmasNovelFill(r.x, playerName) }]);
    if (r.t === 'q' && !opts.quiet && !opts.held) setSheet({ kind: r.kind, q: r });
    setShown(opts.instant || (r.pace === 'fast' && !holdMs) ? 99999 : 0);
    holdFireRef.current = holdMs ? () => { later.forEach((fn) => fn()); if (r.pace === 'fast') setShown(99999); } : null;
    setHold(holdMs ? { id: r.id, ms: holdMs, n: Date.now() } : null);
    return s;
  };
  // 場所が決まった(settle の結果)。場面の曲・章の札・エンディング・保存
  const arrive = (next, baseSave) => {
    let s = baseSave || saveRef.current;
    setReply(null);
    if (!next.row && next.ending) {
      const scene = next.scene;
      const ending = next.ending;
      // 「選び直す」はエンディングの「次」が問いの行(Q7a)のときだけ。場面(カーテンコール)へは settle が続けて入る
      const after = !replayRef.current && scene && scene.next && !xmasNovelSceneById(S, scene.next) && xmasNovelFindRow(S, scene.next) ? xmasNovelRetryCur(S, next.cur, scene.next, xmasNovelSeenOf(saveRef.current), routeRef.current) : null; // 戻る先の問いに着いた時の状態へ丸ごと戻す(死の分岐の印を残さない・2026-12-01)
      if (replayRef.current) { if (guideRef.current && guideRef.current.through) markThrough(guideRef.current.e, null); if (guideRef.current) putGuide(null); setSt(next); setSkip(false); setSheet(null); setCard({ kind: 'ending', ending, replay: true }); return; }
      const firstTime = !s.endings.includes(ending.id); const marksBefore = xmasNovelBookmarks(s.endings); // 特別なしおり(r1126-115)は見たエンドから数えるだけ(保存は増やさない)
      s = { ...xmasNovelRecordEnding(s, ending.id, new Date().toISOString()), cur: after };
      if (typeof xmasNovelRankNote === 'function') xmasNovelRankNote({ k: 'end', id: ending.id }, { off: rankOff, script: S }); // ランキング(r1126-107)。見返すときは通らない
      if (guideRef.current) putGuide(null); // 結末に着いたら、案内はおしまい
      const marksNew = xmasNovelBookmarks(s.endings).filter((id) => !marksBefore.includes(id));
      if (marksNew.includes('snow') && typeof xmasNovelSnowNoticeMark === 'function') xmasNovelSnowNoticeMark(); // 結末の札で知らせたので、題の画面では出さない(r1202-013)
      persist(s, true);
      setSt(next); setSkip(false); setSheet(null);
      setCard({ kind: 'ending', ending, retry: !!after, fresh: firstTime, count: xmasNovelRunBest(S, s, runsRef.current).n, countRun: xmasNovelRunBest(S, s, runsRef.current).run, total: xmasNovelScoreGroups(S).length, marks: marksNew });
      return;
    }
    if (!next.row) { persist({ ...s, cur: null }, true); setSt(null); setMode('title'); return; }
    const scene = next.scene;
    let chapterCard = false;
    // 外側(助手たち本人)⇔ゲームの中が切り替わったら、画面に吸い込まれる/画面から引く
    if (lastSceneRef.current !== (scene || null)) { lastBodyRef.current = ''; setTitleOk(xmasNovelSceneDone(scene, s.read)); }
    const transitNow = !!(scene && lastSceneRef.current && !!lastSceneRef.current.outside !== !!scene.outside);
    if (transitNow) { setTransit({ dir: scene.outside ? 'out' : 'in', n: Date.now() }); xmasNovelSe('tap'); }
    // カーテンコールの場面を出たら、下りていた幕を上げる
    if (scene && lastSceneRef.current && lastSceneRef.current.curtain && !scene.curtain) { setCurtain((c) => (c === 'down' ? 'up' : c)); setTimeout(() => setCurtain((c) => (c === 'up' ? null : c)), 1700); }
    lastSceneRef.current = scene || null;
    if (scene && scene.curtain) setCurtain((c) => c || 'down'); // カーテンコールは幕の前(途中から読んでも幕を下ろしておく)
    { const want = xmasNovelBgmAt(scene, next.cur ? next.cur.idx : 0); if (want && want !== lastBgm.current) { lastBgm.current = want; xmasNovelBgm(want); } }
    if (scene && scene.chapter !== lastChapter.current) {
      const ch = xmasNovelChapters(S).find((c) => c.id === scene.chapter);
      const opening = lastChapter.current !== null || next.cur.idx === 0;
      lastChapter.current = scene.chapter;
      rubyRef.current = { seen: new Set(), at: new WeakMap() }; // ふりがなは章ごとに付け直す(r1126-117 追記14)
      if (ch && ch.id !== 'END' && !ch.outside) {
        if (!s.snaps[ch.id] || next.cur.idx === 0) s = { ...s, snaps: { ...s.snaps, [ch.id]: { scene: scene.id, idx: 0, flags: next.cur.flags, clues: next.cur.clues, ans: next.cur.ans, panel: next.cur.panel || {} } } };
        if (opening) { setCard({ kind: 'chapter', label: xmasNovelChapterLabel(ch), title: xmasNovelChapterTitle(S, ch, s.read) }); setSkip(false); chapterCard = true; }
      }
    }
    // 背景が替わった所の切り替え(外側⇔ゲームの中は吸い込まれる演出があるので出さない・章の札のあとは札を閉じてから)
    {
      const bgNow = xmasNovelSceneBgName(scene, next.cur ? next.cur.idx : 0);
      const kind = xmasNovelSwitchKind(lastBgRef.current, bgNow);
      lastBgRef.current = bgNow;
      const unread = !!(next.row && next.row.k && !s.read.includes(next.row.k));
      const bodyRow = !!(next.row && next.row.t === 'band' && (next.row.body || (Array.isArray(next.row.fx) && next.row.fx.includes('fallen'))));
      const v = kind && !skip && !bodyRow ? { kind, fast: fxFast(unread), place: scene && !scene.outside ? xmasNovelPlaceLabel(bgNow) : '' } : null;
      if (chapterCard) { pendingSwRef.current = v ? { ...v, kind: v.kind === 'place' ? 'open' : v.kind } : { kind: 'open', fast: false, place: '' }; fireSw(null); } else if (v && !transitNow) fireSw(v);
    }
    let cur = next.cur;
    let panelChanged = [];
    if (typeof next.row.pov === 'string') { // 主人公を替える行(〔主人公:きゅうこ〕)
      const was = xmasNovelPovWho(cur.flags);
      cur = xmasNovelApplyRow(cur, next.row);
      const now = xmasNovelPovWho(cur.flags);
      const nm = (w) => { const c = xmasNovelCastOf(w); return c ? c.name : ''; };
      setPovSwap(was !== now && !skip ? { id: next.row.id, from: nm(was), to: nm(now), n: Date.now() } : null);
    }
    if (next.row.t === 'clue' || next.row.t === 'flag' || next.row.t === 'panel') {
      cur = xmasNovelApplyRow(cur, next.row);
      // 変わった人は、表(いまの場所から求め直す登場人物・r1201-018)のこの行の前と後で比べる。持ち歩いた cur.panel は見ない
      if (next.row.t === 'panel') { panelChanged = xmasNovelPanelChanged(xmasNovelCastAt(S, cur, { before: true }), xmasNovelCastAt(S, cur)); if (next.row.stamp) xmasNovelSe('impact'); }
    }
    const settled = { ...next, cur, panelChanged };
    if (replayRef.current && guideRef.current && guideRef.current.through && scene) markThrough(guideRef.current.e, { s: scene.id, i: next.cur.idx, c: scene.chapter || '' });
    if (next.row.t === 'q' && !replayRef.current && routeRef.current) putRoute(xmasNovelRouteRecord(routeRef.current, S, cur)); // 分かれ道の状態(r1126-102)
    s = arriveRow(next.row, { ...s, cur }, { held: chapterCard });
    setSt(settled);
    persist(s);
    // フラグの行は見せずに次へ
    if (next.row.t === 'flag') setTimeout(() => arrive(xmasNovelStep(S, cur, xmasNovelSeenOf(saveRef.current))), 0);
  };
  // 「はじめから」: 周を1つ進めてから(いまの周で1問も答えていなければ進めない・2026-12-01)
  //   周の記録をまだ読み込んでいなければ、読んでから進める(既定値で上書きしない・ミハリ #8512)
  const newGame = () => {
    const sv = saveRef.current;
    if (runsRef.current) putRuns(xmasNovelRunNext(S, sv, runsRef.current));
    else void xmasNovelRunsLoad().then(({ runs: rn, had }) => { const base = runsRef.current || (had ? rn : { ...rn, best: xmasNovelRunBest(S, sv, rn) }); putRuns(xmasNovelRunNext(S, sv, base)); });
    start(xmasNovelFreshCur(S));
  };
  const start = (cur, replay = false) => {
    if (!replay) leaveReplay();
    replayRef.current = replay;
    if (!guideKeepRef.current) putGuide(null); // ほかの所から読み始めたら、案内はおしまい
    guideKeepRef.current = false; setGuideOff(null);
    if (!replay) endsReadRef.current = null;
    setCurtain(null); setTransit(null); setEd(null);
    lastBgm.current = null; lastChapter.current = null;
    setLog([]); setCard(null); setSheet(null); setGot(null); setFx(null); setSkip(false);
    lastBgRef.current = null; pendingSwRef.current = null; seenWhoRef.current = new Set(); rubyRef.current = { seen: new Set(), at: new WeakMap() }; lastWhoRef.current = ''; setSw(null); setFigEnter(null);
    setReveal(null); pendingFxRef.current = null; lastBodyRef.current = ''; setPanelIntro(null); setSnow(null); setPovSwap(null);
    directRef.current = false;
    setMode('read');
    arrive(xmasNovelSettle(S, cur, xmasNovelSeenOf(saveRef.current)));
  };

  // すすめる(タップ・オート・スキップ)
  const advance = () => {
    if (ed) return;
    if (card) {
      if (card.kind === 'ending') return;
      // 結末の締めは、題が浮かびきるまでのタップでは閉じない(余韻を飛ばさない。既読スキップ中は止めない)
      if (card.kind === 'endClose' && !skip && Date.now() - (card.at || 0) < XMAS_NOVEL_END_CLOSE_HOLD_MS) return;
      setCards((list) => list.slice(1));
      // 章の札を閉じたら、黒から場面が明ける(既読スキップ中は出さない)
      if (card.kind === 'chapter' && cards.length === 1 && pendingSwRef.current) { const v = pendingSwRef.current; pendingSwRef.current = null; if (!skip) fireSw(v); }
      if (cards.length === 1 && pendingQuakeRef.current) { const lv = pendingQuakeRef.current; pendingQuakeRef.current = 0; if (!skip) setTimeout(() => xmasNovelQuake(stageRef.current, lv), 250); }
      // 題字・帯の札は、その行そのもの。札を閉じたら次の行へ(章の札は行ではないので、閉じるだけ)
      if ((card.kind === 'title' || card.kind === 'band' || card.kind === 'endClose') && cards.length === 1) { if (card.kind === 'endClose' && xmasNovelEdDue(S, st && st.scene, row)) startEd(); else goNext(); }
      return;
    }
    goNext();
  };
  // 真エンドのED(79-xmas-novel-ed.jsx)。既読飛ばしは切り、鳴っている物を全部止めてから始める。終わっても飛ばしても、次の行へ1回だけ進む
  const startEd = () => {
    const base = replayRef.current && replayBaseRef.current ? replayBaseRef.current : saveRef.current;
    setSkip(false); setSheet(null); setFx(null); setGot(null);
    xmasNovelSeStop(); xmasNovelLibStopAll(0.6);
    lastBgm.current = 'silence'; xmasNovelBgm('silence');
    xmasNovelWarmed.clear(); // 先に広げておいた事件簿の絵を手放して、EDの絵の場所を空ける
    setEd({ flags: xmasNovelEdFlags(st.cur, base), n: Date.now() });
  };
  const endEd = () => { setEd(null); setEdGuard(true); setTimeout(() => setEdGuard(false), 600); arrive(xmasNovelStep(S, st.cur, xmasNovelSeenOf(saveRef.current))); };
  // 指で叩いて進めた時(オート・既読飛ばしは advance を直接呼ぶので鳴らない)。次の行へ進む時だけ紙をめくる音(r1126-115 追記10①)
  const tapAdvance = () => {
    if (!card && !sheet && row && !typing && row.t !== 'q' && !(saveRef.current && saveRef.current.auto) && !skip) xmasNovelPageSe();
    advance();
  };
  const goNext = () => {
    if (sheet || !row) return;
    if (holding) { releaseHold(); return; } // 一拍はタップで抜ける
    if (snowQuiet) { setSnow({ ...snow, stage: 'sound', n: Date.now() }); return; } // 白い静寂の拍はタップで抜けて、音へ
    if (typing) { setShown(text.length); if (sw && !sw.fast) setSw(null); return; }
    if (panelIntro && row && panelIntro.id === row.id && !panelIntro.done && Date.now() - panelIntro.at < (panelIntro.fast ? 900 : 3200)) { setPanelIntro({ ...panelIntro, done: true }); return; } // 人物紹介の途中は、まず全員そろえる
    if (!reply && reveal && row && reveal.id === row.id && reveal.stage === 'dark') { setReveal({ ...reveal, stage: 'show' }); xmasNovelQuake(stageRef.current, 1); xmasNovelDeathCue('show', row); return; } // 暗いままで進めない(見つける所を必ず見せる)
    if (got) setGot(null);
    if (reply) {
      if (reply.i + 1 < reply.list.length) {
        const r = reply.list[reply.i + 1];
        const cur = xmasNovelApplyRow(st.cur, r);
        setSt({ ...st, cur });
        setReply({ ...reply, i: reply.i + 1 });
        arriveRow(r, saveRef.current, { quiet: true });
        return;
      }
      finishReply(reply.then, reply.q, st.cur);
      return;
    }
    if (row.t === 'q') { setSheet({ kind: row.kind, q: row }); return; }
    arrive(xmasNovelStep(S, st.cur, xmasNovelSeenOf(saveRef.current)));
  };
  const finishReply = (then, q, cur) => {
    setReply(null);
    if (then === 'retry') { setSheet({ kind: q.kind, q }); setShown(99999); return; }
    if (then && then.to) { const seen = xmasNovelSeenOf(saveRef.current); arrive(xmasNovelSettle(S, xmasNovelJump(S, cur, then.to, seen), seen)); return; }
    arrive(xmasNovelStep(S, cur, xmasNovelSeenOf(saveRef.current)));
  };
  // 答える
  const answer = (q, pick) => {
    setPick(null); setGuideOff(null);
    const g = guideRef.current;
    const guided = !!(g && g.picks && Object.prototype.hasOwnProperty.call(g.picks, q.id));
    if (guided && String(g.picks[q.id]) !== String(pick)) putGuide(null); // 案内から外れた(確かめは guardAnswer)
    const res = xmasNovelAnswer(S, st.cur, q, pick, (saveRef.current && saveRef.current.endings) || [], (saveRef.current && saveRef.current.read) || []);
    let s = saveRef.current;
    // 案内つきで答えた問いは「一発で当てられなかった」として記録する(答えを見て解いたため・ミハリ #8530)。
    //   空のままだと、あとでふつうに答え直したときに一発正解として記録されてしまう。すでに記録がある問いは上書きしない(一番はじめの答えだけ)
    if (q.score && replayRef.current) xmasNovelSe(res.ok ? 'ok' : 'ng'); // 見返しは読み返すだけ。一発正解・周・ランキングに数えない(r1204-043)
    else if (q.score) {
      const firstOk = guided ? false : !!res.ok;
      const rn = runsRef.current || xmasNovelRunsNormalize(null);
      // ランキングへ: 1周目は一番はじめの答えだけ(r1126-107)。2周目からは、その周で最初の答えを周の番号つきで(2026-12-01)
      const sendFirst = rn.run > 1 ? !rn.ans[q.id] : !(s.first && s.first[q.id]);
      if (sendFirst && typeof xmasNovelRankNote === 'function') xmasNovelRankNote(rn.run > 1 ? { k: 'first', id: q.id, ok: firstOk, run: rn.run } : { k: 'first', id: q.id, ok: firstOk }, { off: rankOff, script: S });
      s = xmasNovelRecordFirst(s, q.id, firstOk); xmasNovelSe(res.ok ? 'ok' : 'ng');
      if (runsRef.current) putRuns(xmasNovelRunRecord(S, s, rn, q.id, firstOk)); // 周の記録を読み込む前は書かない(保存してある周を既定値で上書きしない・ミハリ #8512)
    }
    setSheet(null);
    persist({ ...s, cur: res.cur });
    const list = (res.replies || []);
    if (!list.length) { setSt({ ...st, cur: res.cur }); finishReply(res.then, q, res.cur); return; }
    const cur = xmasNovelApplyRow(res.cur, list[0]);
    setSt({ ...st, cur });
    setReply({ list, i: 0, then: res.then, q });
    arriveRow(list[0], saveRef.current, { quiet: true });
  };

  // 通しで見る間は、問いの窓を出して「この道」を光らせ、読める間をおいてから自動で決める(押せばすぐ進む)。ほかの窓を開いている間は止まる
  const throughQ = guide && guide.through && sheet && typeof sheet === 'object' && sheet.q && !guideOff && !volOpen ? sheet.q : null;
  useEffect(() => {
    if (!throughQ || !Object.prototype.hasOwnProperty.call(guide.picks, throughQ.id)) return undefined;
    const key = guide.picks[throughQ.id];
    const opt = (throughQ.options || []).find((o) => o.i === key) || (throughQ.extra || []).find((x) => x.key === key);
    const who = throughQ.kind === 'person' && !opt ? xmasNovelCastOf(key) : null;
    const label = String(opt ? xmasNovelFill(opt.x, playerName) : who ? who.name : key).replace(/[「」]/g, '');
    const ms = xmasNovelThroughWait(skip, save && save.auto, String(throughQ.x || '').length + label.length);
    const el = document.querySelector('[data-xmas-novel-sheet] [data-xmas-novel-guide-mark]');
    // 光る物が下に隠れていたら、窓の中の送れる所だけを動かす(画面ごとずれないように)
    let box = el && el.parentElement;
    while (box && box.scrollHeight <= box.clientHeight + 1 && !box.hasAttribute('data-xmas-novel-sheet')) box = box.parentElement;
    if (el && box) { const e = el.getBoundingClientRect(); const b = box.getBoundingClientRect(); if (e.top < b.top || e.bottom > b.bottom) box.scrollTop += e.top - b.top - Math.max(0, (b.height - e.height) / 2); }
    const a = setTimeout(() => setPick({ qid: throughQ.id, key, label }), ms * 0.6);
    const b = setTimeout(() => answer(throughQ, key), ms);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [throughQ, skip, save && save.auto]);

  // 文字送り
  //  〔ゆっくり〕の行は一字ずつ遅く(r1126-115 追記26 C1)
  const slowRow = !!(row && row.pace === 'slow');
  //  次の一歩は、前の字を描き終えてから予約する(前と同じ間合い)。字数で描き直すのは XmasNovelTypeClock(何も描かない)だけ
  const typeStep = (!typing || holding) ? null : { text, skip, slowRow };
  // 〔間〕の一拍(1.5秒まで)。既読スキップを押したら、すぐ抜ける
  useEffect(() => {
    if (!holding) return undefined;
    if (skip) { releaseHold(); return undefined; }
    const id = setTimeout(releaseHold, hold.ms);
    return () => clearTimeout(id);
  }, [holding, skip, hold && hold.n]);
  // 〔白い静寂〕の行(2026-12-02・亡霊ルート): 白に溶ける 0.9 秒 + 無音の拍(1拍 0.75 秒)→ 行の音を1回 → 少しおいて次の行へ。
  //   オートでなくても進む(白い間そのものが演出)。既読飛ばしは上のスキップがそのまま進める
  useEffect(() => {
    if (!snowHere || skip) return undefined;
    const sn = snow.n;
    const to = (stage, ms) => { const id = setTimeout(() => setSnow((v) => (v && v.n === sn ? { ...v, stage, n: Date.now() } : v)), ms); return () => clearTimeout(id); };
    if (snow.stage === 'quiet') return to('sound', 900 + snow.beats * 750);
    if (snow.stage === 'sound') {
      const r = st && st.row;
      if (r && r.se) { xmasNovelRowSe(r.se, r.seN, r); return to('done', 1700); }
      return to('done', 400);
    }
    if (snow.stage === 'done') goNext();
    return undefined;
  }, [snowHere, snow && snow.n, skip]);
  // 絵の先読み(r1126-115 追記11③): 行が進んだら、送りの合間(描き終えたあと)に、この先の数行と次の場面の頭の絵を読んでほどいておく
  const warmScene = st && st.scene ? st.scene : null;
  const warmIdx = st && st.cur ? st.cur.idx : 0;
  useEffect(() => {
    if (mode !== 'read' || !warmScene) return undefined;
    const run = () => {
      const list = xmasNovelWarmList(warmScene, warmIdx);
      if (warmScene.rows && warmIdx + XMAS_NOVEL_WARM_AHEAD >= warmScene.rows.length) {
        try {
          const sv = saveRef.current || save;
          const nx = xmasNovelNextScene(S, warmScene, xmasNovelCtx(S, st.cur, sv && sv.endings, sv && sv.read));
          xmasNovelWarmList(nx, 0, 4).forEach((u) => { if (!list.includes(u)) list.push(u); });
        } catch (e) { /* 次の場面が分からなくても、今の場面の分は読む */ }
      }
      list.forEach(xmasNovelWarm);
    };
    const idle = typeof window !== 'undefined' && window.requestIdleCallback;
    const id = idle ? idle(run, { timeout: 400 }) : setTimeout(run, 120);
    return () => { if (idle && window.cancelIdleCallback) window.cancelIdleCallback(id); else clearTimeout(id); };
  }, [mode, warmScene, warmIdx]);
  // 文が出きったら: 一拍おいて遺体の影を明ける / 様子の演出を出す
  const rowKey = row ? row.id : '';
  const revealDark = !!(reveal && reveal.id === rowKey && reveal.stage === 'dark');
  useEffect(() => {
    if (mode !== 'read' || !rowKey || typing) return undefined;
    if (revealDark) {
      const id = setTimeout(() => { setReveal((v) => (v && v.id === rowKey && v.stage === 'dark' ? { ...v, stage: 'show' } : v)); if (!skip) { xmasNovelQuake(stageRef.current, 1); xmasNovelDeathCue('show', row); } }, reveal.fast || skip ? 150 : 1100);
      return () => clearTimeout(id);
    }
    const p = pendingFxRef.current;
    if (p && p.id === rowKey) {
      const id = setTimeout(() => { if (pendingFxRef.current === p) { pendingFxRef.current = null; fireFx(p); } }, reveal && reveal.id === rowKey ? 1300 : 300);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [mode, rowKey, typing, revealDark]);
  // EDの曲と再生の道具は、真エンドの本文を読んでいる間に取っておく(ほかの結末では何も読まない)。既読飛ばしで通る時は、着いてから
  const edNear = mode === 'read' && !skip && !!st && xmasNovelEdNear(S, st.scene);
  useEffect(() => {
    if (!edNear) return undefined;
    const id = setTimeout(xmasNovelEdWarm, 1200);
    return () => clearTimeout(id);
  }, [edNear]);
  useEffect(() => () => xmasNovelEdDrop(), []);
  // オート・スキップ(スキップは読んだ行だけ。まだ読んでいない行・問い・札で止まる)
  const autoLevel = save ? save.auto : 0;
  useEffect(() => {
    if (mode !== 'read' || !row || sheet || typing || ed) return undefined;
    if (card && card.kind === 'ending') return undefined;
    if (revealDark && !skip) return undefined; // 明けるのを待つ
    if (snowHere && !skip) return undefined; // 白い静寂は自分で進む
    if (card && !skip) return undefined;
    if (skip) {
      if ((row.t === 'q' && !reply) || (unreadRef.current && !reply)) { setSkip(false); return undefined; }
      const id = setTimeout(() => advance(), card ? 120 : 60);
      return () => clearTimeout(id);
    }
    if (!autoLevel || card || row.t === 'q') return undefined;
    const ms = XMAS_NOVEL_AUTO_MS[autoLevel] + Math.min(2400, text.length * 45);
    const id = setTimeout(() => advance(), ms);
    return () => clearTimeout(id);
  });
  // 既読スキップ: 押した行が既読のときだけ動く(まだ読んでいない行で押しても進まない)
  const toggleSkip = () => { if (skip) { setSkip(false); return; } if (!unreadRef.current || reply) { setSkip(true); setShown(99999); } };

  // 文の箱の幅に合わせた1行の字数(せまい端末で台詞が枠の外へ出ないように)
  const fit = useXmasNovelFit(fitRef, `${mode}|${rowKey}|${reply ? reply.i : ''}`);
  // ブラウザ・端末の「戻る」: いちばん上の窓 → 開いている頁 → 読んでいる画面 の順に閉じる(読んでいた所は残る)
  useMhBackLayer(() => {
    if (volSheet) { volSheet.props.onClose(); return; }
    if (guideOff) { setGuideOff(null); return; }
    if (confirmNew) { setConfirmNew(false); return; }
    if (typeof sheet === 'string' && sheet) { setSheet(null); return; }
    if (mode === 'title' || pageWait || !save) { close(); return; }
    if (mode !== 'read') { backToTitle(); return; }
    if (page) { close(); return; }
    toTitle();
  }, true, '[data-xmas-novel-host]');

  if (!save || pageWait) return <div className="mh-nv" data-xmas-novel="loading"><div className="mh-nv-card"><div className="mh-nv-serif mh-nv-gold">読み込み中…</div></div></div>;

  const scene = st && st.scene;
  const bgName = xmasNovelSceneBgName(scene, st && st.cur ? st.cur.idx : 0);
  const bg = xmasNovelBgOf(bgName);
  const chapter = scene ? xmasNovelChapters(S).find((c) => c.id === scene.chapter) : null;
  const clues = (st && st.cur && st.cur.clues) || [];
  const endingsAll = xmasNovelScenes(S).filter((s) => s.ending).map((s) => s.ending);
  const perfectTotal = xmasNovelScoreGroups(S).length;
  const inside = !!(scene && !scene.outside); // ゲームの中の場面(外側は助手たち本人)

  // ---- 起動画面(届いたゲーム)・エンドヒストリー・章 ----
  //  古いゲームの起動画面: 黒地・走査線・ちらつくノイズ・シリーズ名+副題(XMAS_NOVEL_GAME を差し替えて使い回す)
  if (mode !== 'read') {
    return (
      <div className="mh-nv mh-nv-boot" data-xmas-novel={mode}>
        <div className="mh-nv-noise" /><div className="mh-nv-scan" />
        {mode === 'title' && confirmNew && (
        <div className="mh-nv-sheet" onClick={() => setConfirmNew(false)}>
          <div className="mh-nv-panel mb-auto mt-auto max-w-sm text-center" onClick={(e) => e.stopPropagation()}>
            <div className="mh-nv-serif mh-nv-gold mb-2 text-[17px] font-black">はじめから遊びますか？</div>
            <p className="mh-nv-plain mb-3 text-[12px] leading-relaxed text-slate-200">{xmasNovelWrap('いまの続きの場所は消えます。綴じた結末・読んだ印はそのまま残ります。一発で解いた鍵は新しい周で数え直し、最も良い周の記録が残ります')}</p>
            <div className="space-y-2">
              <button type="button" className="mh-nv-btn wide" data-on="" data-xmas-novel-new-ok onClick={() => { setConfirmNew(false); newGame(); }}>はじめから</button>
              <button type="button" className="mh-nv-btn wide" onClick={() => setConfirmNew(false)}>やめる</button>
            </div>
          </div>
        </div>
      )}
        {mode !== 'map' && mode !== 'endings' && mode !== 'deaths' && mode !== 'floor' && <div className="mh-nv-top"><span className="mh-nv-where" />{volBtn}<button type="button" className="mh-nv-btn" data-xmas-novel-close onClick={close} aria-label="閉じる"><X size={18} /></button></div>}
        {/* 長い一覧(エンドヒストリー15件など)が上ではみ出さないよう、中央寄せは子の my-auto で(justify-center だと上が切れてスクロールで戻れない) */}
        <div className="mh-nv-bootbody absolute inset-0 flex flex-col items-center overflow-y-auto px-4 pb-16">
          {mode === 'title' && (
            <div className="relative my-auto w-full max-w-sm text-left" data-xmas-novel-title>
              {/* ホラーの見た目(台帳 r1126-112 追記3): 傷んだ事件ファイルの表紙。後ろに黒いサンタの影がゆっくり寄る */}
              <XmasNovelStalker className="mh-nv-boot-stalker" />
              <div className="mh-hr-tab mh-nv-serif">事件記録　No.13</div>
              <div className="mh-nv-boot-logo mh-hr-folder mh-hr-torn mh-hr-stain" data-xmas-novel-game={XMAS_NOVEL_GAME.series}>
                <div className="mh-nv-serif mh-nv-boot-series mh-hr-flick">{String(XMAS_NOVEL_GAME.series).replace(/^モンヒロ/, 'モンヒロ\u200b')}</div>
                <div className="mh-nv-serif mh-nv-boot-title">{XMAS_NOVEL_GAME.title}</div>
                <div className="mh-nv-rule" />
                <div className="mh-nv-serif mh-nv-boot-sub">{XMAS_NOVEL_GAME.sub}</div>
                <div className="mh-hr-seal mh-nv-serif" aria-hidden="true">極秘</div>
              </div>
              <div className="mh-nv-boot-press mt-5 text-[11px] tracking-[0.3em]">SELECT</div>
              <div className="mt-3 space-y-2.5" data-xmas-novel-menu-list>
                {(() => {
                  // 目次: 番号・項目・点線・数(押せる大きさは前のまま)
                  const items = [
                    save.cur ? { key: 'continue', label: 'つづきから', attr: { 'data-xmas-novel-continue': '' }, on: () => start(save.cur) } : null,
                    { key: 'new', label: 'はじめから', attr: { 'data-xmas-novel-new': '' }, on: () => (save.cur ? setConfirmNew(true) : newGame()) },
                    ...xmasNovelPages({ script: S, save, deathsSeen }).filter((p) => !p.inTitle).map((p) => ({ ...p, spine: p.spine ? <XmasNovelSpine {...p.spine} /> : null, on: () => setMode(p.key) })),
                  ].filter(Boolean);
                  // いちばん上(つづきから/はじめから)だけを大きく赤い帯にし、次に押す所をひと目で分かるようにする(総点検 AT-2611E-341)
                  return items.map((it, i) => (
                    <button type="button" key={it.key} className={`mh-nv-btn wide mh-nv-serif mh-nv-boot-btn${i === 0 ? ' primary' : ''}`} data-xmas-novel-primary={i === 0 ? '' : undefined} {...it.attr} disabled={!!it.off} onClick={it.on}>
                      <span className="no">{i + 1}</span><span>{it.label}</span><span className="lead" />{it.off && it.offHint ? <span className="cnt" data-xmas-novel-off-hint>{it.offHint}</span> : it.cnt ? <span className="cnt">{it.cnt}</span> : null}{it.spine || null}
                    </button>
                  ));
                })()}
              </div>
              {(() => { const b = xmasNovelRunBest(S, save, runs); const nw = xmasNovelRunNow(S, save, runs); return <XmasNovelBootMarks got={b.n} total={perfectTotal} best={b} now={{ run: (runs && runs.run) || 1, ...nw }} />; })()}
              {snowNotice && (() => { const b = xmasNovelBookmarkOf('snow'); return b ? (
                <div className="mh-nv-ribbon-got" style={{ '--rb': b.tone, '--rb-d': '0.2s' }} data-xmas-novel-snow-notice="">
                  <div className="book" aria-hidden="true"><span className="rb" /></div>
                  <div className="txt">
                    <div className="mh-nv-serif nm" style={JA_LABEL_STYLE}>{jaWrap(`新しい栞が挟まりました: ${b.name}`)}</div>
                    <div className="mh-nv-serif sub" style={JA_LABEL_STYLE}>{jaWrap(b.got)}</div>
                  </div>
                </div>
              ) : null; })()}
              <XmasNovelBookmarkBook script={S} endings={save.endings} />
                          </div>
          )}
          {mode === 'map' && typeof XmasNovelMap === 'function' && (
            <XmasNovelMap script={S} save={save} route={route} playerName={playerName} onRedo={redoFrom} onGuide={startGuide} onBack={backFromRedo} onClose={backToTitle} />
          )}
          {mode === 'profile' && typeof XmasNovelProfile === 'function' && <XmasNovelProfile save={save} onBack={backToTitle} />}
          {mode === 'floor' && typeof XmasNovelFloor === 'function' && <XmasNovelFloor save={save} onBack={backToTitle} />}
          {mode === 'deaths' && typeof XmasNovelDeaths === 'function' && <XmasNovelDeaths script={S} save={save} route={route} onBack={backToTitle} onJump={redoFrom} />}
          {mode === 'bookmarks' && <div className="my-auto w-full max-w-sm text-left" data-xmas-novel-bookmarks-page><XmasNovelBookmarkBook script={S} endings={save.endings} /></div>}
          {mode === 'ranking' && typeof XmasNovelRank === 'function' && <XmasNovelRank script={S} off={rankOff} onBack={backToTitle} />}
          {/* 綴じた結末(台帳 r1126-115 追記23): 種類ごとの頁の束。部品は 79-xmas-novel-ends.jsx。戻るは左上に固定 */}
          {mode === 'endings' && typeof XmasNovelEndShelf === 'function' && (
            <XmasNovelEndShelf script={S} save={save} route={route} through={through} onBack={backToTitle}
              onReplay={(id, how) => replayEnding(id, false, how)} onJump={redoFrom} />
          )}
        </div>
        {volSheet}
      </div>
    );
  }

  // ---- 読む画面 ----
  const isBand = row && row.t === 'band';
  const isLine = row && row.t === 'line';
  // 襲われる・死に近づく場面の視界(場面の頭からいまの行までの〔演出〕を重ねる)と、この行だけの演出
  const vision = mode === 'read' && scene && st && st.cur ? xmasNovelVisionAt(scene, st.cur.idx) : {};
  const rowAx = row && Array.isArray(row.ax) ? row.ax : [];
  const axLast = rowAx.includes('last') && (isLine || isBand);
  const axFadeText = rowAx.includes('fade') && !typing;
  const darkNow = fx && fx.kind === 'dark';
  const name = isLine ? xmasNovelNameOf(row) : '';
  const povNow = st && st.cur ? xmasNovelPovOf(st.cur.flags) : ''; // 主人公が替わっている間(〔主人公:きゅうこ〕)は、名札の刻みと選択肢の枠がその人の色
  const rowRuby = (row && rubyRef.current.at.get(row)) || null; // ふりがな(r1126-117)
  const textFx = xmasNovelTextFx(row); // 文字の出方(r1126-115 追記10②)
  const q = sheet && typeof sheet === 'object' ? sheet.q : null;
  // 大事な選択(人を名指し・手がかりを突きつける・一発で当てる/やり直せない行動)は、押すと選んだ状態になり、下の「決定」で確かめる(台帳 r1126-113)
  const picked = pick && q && pick.qid === q.id ? pick : null;
  const choose = (key, label) => setPick({ qid: q.id, key, label });
  // 案内つき: この問いで選ぶ物(無ければ undefined)。案内と違う物を選んだら、一言たしかめてから
  const guidePick = guide && q && guide.picks && Object.prototype.hasOwnProperty.call(guide.picks, q.id) ? guide.picks[q.id] : undefined;
  const isGuided = (key) => guidePick !== undefined && String(guidePick) === String(key);
  const guardAnswer = (qq, key) => { if (guidePick !== undefined && !isGuided(key)) { setGuideOff({ q: qq, key }); return; } answer(qq, key); };
  const guideMark = <span data-xmas-novel-guide-tag className="mr-1.5 inline-block rounded px-1 align-[1px] text-[10px] font-black leading-[16px]" style={{ color: '#06231a', background: '#7fe0b8' }}>{guide && guide.replay ? 'この道' : '案内'}</span>;
  const guideGlow = { boxShadow: '0 0 0 2px #7fe0b8, 0 0 14px rgba(127,224,184,.65)' };
  const decideBar = (verb) => (
    <div className="mh-nv-decide" data-xmas-novel-decide-bar>
      <div className="mh-nv-decide-what mh-nv-serif">{picked ? `「${picked.label}」${verb}` : '選んでから、決定を押そう'}</div>
      <button type="button" className="mh-nv-btn wide mh-nv-serif" data-xmas-novel-decide disabled={!picked} onClick={() => { if (picked) guardAnswer(q, picked.key); }}>決定</button>
    </div>
  );
  // 候補を絞る問い(r1126-099 追記1)。はじめは「今回の候補」、切り替えると取った手がかりを全部(r1206-019)。
  //   案内つきで選ぶ物が候補に無いときは、はじめから全件。正解の判定・成績・保存は変えない(見せる範囲だけ)
  const presentNarrow = q && q.kind === 'present' ? xmasNovelPresentable(q, clues) : clues;
  const presentCanSwitch = !!(q && q.kind === 'present' && presentNarrow.length < clues.length);
  const presentAll = presentCanSwitch && (presentAllQ === q.id || (guidePick !== undefined && !presentNarrow.some((c) => String(c.n) === String(guidePick))));
  const presentList = presentCanSwitch && !presentAll ? presentNarrow : clues;
  const switchPresent = (all) => {
    setPresentAllQ(all ? q.id : null);
    if (!all && picked && !presentNarrow.some((c) => c.n === picked.key)) setPick(null); // 見えなくなった物は選び直し
  };
  return (
    <div className="mh-nv" data-xmas-novel="read" data-nv-ed={ed ? '' : undefined} data-xmas-novel-pov={povNow || undefined} data-scene={scene ? scene.id : ''} data-nv-pink={scene && scene.pink ? '' : undefined} data-nv-pinklook={scene && scene.pink && typeof XMAS_NOVEL_PINK_LOOK !== 'undefined' ? XMAS_NOVEL_PINK_LOOK : undefined} data-row={row ? row.id : ''} data-nv-night={ambBg && /夜|ろうそく|明け方|停電/.test(ambBg) ? '' : undefined}
      data-ax-tilt={vision.tilt || undefined} data-ax-last={axLast ? '' : undefined} data-ax-fadetext={axFadeText ? '' : undefined}>
      <div ref={stageRef} className="mh-nv-stage" onClick={tapAdvance}>
        <div className={`mh-nv-bg${sw ? ` in-${sw.kind}${sw.fast ? ' fast' : ''}` : ''}`} key={bgName || (scene ? scene.id : 'bg')} data-xmas-novel-bg={bg.tintKind || ''} data-xmas-novel-pink={scene && scene.pink ? '1' : undefined} style={bg.img ? { backgroundImage: `${bg.tint ? `${bg.tint}, ` : ''}url(${bg.img})`, backgroundPosition: bg.pos || 'center' } : { background: bg.grad }} />
        {(bg.snow || !bg.img) && <><div className="mh-nv-snow" />{bg.snow && <div className="mh-nv-snow b" />}</>}
        {!darkNow && (isLine || (isBand && xmasNovelIsSilhouette(row))) && <XmasNovelFigure row={row} scene={scene} enter={isLine ? figEnter : null} />}
        {/* 影だけの夜(ピンクの栞の話)の地の文の行は、その文の2人の絵(79-xmas-novel-sil-art.jsx)。選択肢の行には出さない */}
        {!darkNow && isBand && !xmasNovelIsSilhouette(row) && scene && scene.pink && <XmasNovelFigure row={row} scene={scene} enter={null} />}
        {/* カノンの亡霊の白い影(r1202-013): 地の文の行でも、影の表(XMAS_NOVEL_GHOST_ROWS)にある行は出す */}
        {!darkNow && isBand && !xmasNovelIsSilhouette(row) && !(scene && scene.pink) && typeof xmasNovelGhostFor === 'function' && xmasNovelGhostFor(scene, row) && <XmasNovelFigure row={row} scene={scene} enter={null} />}
        {typeof XmasNovelSilDefs === 'function' && <XmasNovelSilDefs />}
        {scene && scene.pink && typeof XmasNovelPinkBokeh === 'function' && <XmasNovelPinkBokeh />}
        {scene && scene.pink && row && typeof XMAS_NOVEL_PINK_TITLE_ROW !== 'undefined' && row.id === XMAS_NOVEL_PINK_TITLE_ROW && <XmasNovelPinkTitle key={`pt-${row.id}`} />}
        {sw && <div key={`sw-${sw.n}`} className={`mh-nv-sw ${sw.kind}${sw.fast ? ' fast' : ''}`} data-xmas-novel-switch={sw.kind} />}
        {sw && sw.place && <div key={`place-${sw.n}`} className={`mh-nv-place mh-nv-serif${sw.kind === 'past' ? ' past' : ''}${sw.fast ? ' fast' : ''}`} data-xmas-novel-place>{sw.place}</div>}
        {isBand && row.body && !revealDark && (() => {
          const rows = scene && Array.isArray(scene.rows) ? scene.rows : [];
          const ws = xmasNovelBodiesOf(rows, rows.indexOf(row), st && st.cur && st.cur.flags);
          const list = ws.length ? ws : [xmasNovelBodyWho(row.body, st && st.cur && st.cur.flags)];
          // 奥の人から描いて、手前(1人目)を上に重ねる
          // 死の場面の影の絵(79-xmas-novel-sil-art.jsx)。2人を1枚に描いた絵(あつ×きゅうこ)は1枚だけ出す
          const fl = st && st.cur && st.cur.flags;
          const arts = list.map((w) => (typeof xmasNovelDeathArtFor === 'function' ? xmasNovelDeathArtFor(w, rows, fl, list) : null));
          const shown = list.map((w, i) => ({ w, a: arts[i] })).filter((x, i, all) => !x.a || !x.a.pair || all.findIndex((y) => y.a && y.a.key === x.a.key) === i);
          return shown.map((x, i) => ({ ...x, i })).reverse().map(({ w, a, i }) => (
            <XmasNovelBody key={`body-${w}`} bg={bg} who={w} scene={scene ? scene.id : ''} at={st && st.cur && Number.isFinite(st.cur.idx) ? st.cur.idx : 0} noBlood={!!row.noBlood} slot={{ i, n: shown.length }} dim={i === shown.length - 1} art={a} />
          ));
        })()}
        {isBand && !row.body && !revealDark && Array.isArray(row.fx) && row.fx.includes('fallen') && <XmasNovelFallen />}
        {reveal && reveal.id === rowKey && <div key={`veil-${reveal.n}`} className={`mh-nv-veil ${reveal.stage}${reveal.fast ? ' fast' : ''}`} data-xmas-novel-veil={reveal.stage} />}
        {isLine && row.n === '？？？' && !darkNow && <div key={`vvig-${row.id}`} className="mh-nv-voice-vig" data-xmas-novel-voice-vig aria-hidden="true" />}
        {fx && <div key={fx.n} className={`mh-nv-fx ${fx.kind}`} />}
        {(vision.tunnel || vision.blur || vision.pulse || vision.fade) && (
          <div className="mh-nv-vision" aria-hidden="true" data-xmas-novel-vision={Object.keys(vision).join(' ')}>
            {vision.blur && <div className="blur" data-lv={vision.blur} />}
            {vision.fade && <div key={`dim-${vision.fade}`} className="dim" data-lv={vision.fade} />}
            {vision.tunnel && <div key={`tun-${vision.tunnel}`} className="tun" data-lv={vision.tunnel} />}
            {vision.pulse && <div className="beat" data-lv={vision.pulse} />}
          </div>
        )}
        {axNow && (
          <div key={`ax-${axNow.n}`} className="mh-nv-ax" aria-hidden="true" data-xmas-novel-ax={axNow.list.join(' ')}>
            {axNow.list.includes('hit') && <><div className="flash red" /><div className="crack"><XmasNovelAxCrack /></div></>}
            {axNow.list.includes('hitW') && <><div className="flash white" /><div className="crack"><XmasNovelAxCrack /></div></>}
            {axNow.list.includes('culprit') && <div className="culprit"><XmasNovelAxCulprit /></div>}
            {axNow.list.includes('hand') && <div className="hand"><XmasNovelAxHand /></div>}
            {axNow.list.includes('splat') && <div className="splat"><XmasNovelAxSplat /></div>}
          </div>
        )}
        {axLast && (
          <div key={`last-${row.id}`} className="mh-nv-last mh-nv-serif" data-xmas-novel-last>
            <div className="in"><XmasNovelTyped typer={typer}>{(shown) => <XmasNovelWrap text={text} shown={shown} ruby={null} />}</XmasNovelTyped></div>
          </div>
        )}
        <XmasNovelTypeClock typer={typer} step={typeStep} />
        <XmasNovelTyped typer={typer}>{(shown) => <XmasNovelPaperLayer row={(isBand || isLine) ? row : null} text={text} shown={shown} fill={(x) => xmasNovelFill(x, playerName)} fast={fxFast(unreadRef.current)} still={skip} />}</XmasNovelTyped>
        {isBand && Array.isArray(row.fx) && row.fx.includes('letter') && <XmasNovelPaperArea key={`letter-${row.id}`} k={`letter-${row.id}`} still={skip}><div className="mh-nv-letter mh-nv-serif" data-xmas-novel-letter>{String(text).replace(/／/g, '\n')}</div></XmasNovelPaperArea>}
        {inside && <div className="mh-nv-crt" data-xmas-novel-inside />}
        {transit && <div key={transit.n} className="mh-nv-transit" data-dir={transit.dir} data-xmas-novel-transit={transit.dir} onAnimationEnd={(e) => { if (e.target === e.currentTarget) setTransit(null); }}><div className="scr" /><div className="mh-nv-noise" /><div className="mh-nv-scan" /></div>}
        {curtain && <div key={`curtain-${curtain}`} className="mh-nv-curtain" data-st={curtain} data-xmas-novel-curtain={curtain} />}
        {scene && scene.curtain && curtain === 'down' && !(row && row.t === 'panel') && (
          <div className="mh-nv-panelwrap" data-xmas-novel-lineup>
            <div className="mh-nv-panelin"><XmasNovelCast states={{}} big /></div>
          </div>
        )}
        {row && row.t === 'panel' && (
          <div className="mh-nv-panelwrap">
            {/* 人物紹介(「登場人物 12人」の行・台帳 r1126-094 追記4): まん中に、1人ずつ影から浮かんで名前と入り、最後に全員がそろって光る。タップで全員そろった所へ */}
            <div key={`panel-${row.id}`} className={`mh-nv-panelin mh-nv-panelbox${panelIntro && panelIntro.id === row.id ? ` intro${panelIntro.fast ? ' fast' : ''}${panelIntro.done ? ' done' : ''}` : ''}`} data-xmas-novel-panel data-xmas-novel-intro-panel={panelIntro && panelIntro.id === row.id ? (panelIntro.done ? 'done' : 'play') : undefined}>
              <div className="mh-nv-panelhead mh-nv-serif mh-nv-gold">登場人物</div>
              <div className="mh-nv-panelrule" />
              <XmasNovelCast states={xmasNovelCastAt(S, st && st.cur)} changed={(st && st.panelChanged) || []} big />
            </div>
          </div>
        )}
        {snow && <div key={`snow-${snow.id}`} className={`mh-nv-snowwhite${snow.out ? ' out' : ''}${skip ? ' fast' : ''}`} aria-hidden="true" data-xmas-novel-snowwhite={snow.out ? 'out' : snow.stage} onAnimationEnd={(e) => { if (e.target === e.currentTarget && snow.out) setSnow((v) => (v && v.out && v.id === snow.id ? null : v)); }} />}
        {(isLine || isBand || (row && (row.t === 'clue' || row.t === 'panel' || row.t === 'q'))) && !(card && card.kind !== 'band') && !(isBand && row.ws && !text) && (
          <div className="mh-nv-box" style={{ zIndex: 5 }} data-xmas-novel-box>
            {scene && <div key={`turn-${scene.id}`} className={`mh-nv-pageturn${skip ? ' off' : ''}`} aria-hidden="true" data-xmas-novel-pageturn />}
            {povSwap && row && povSwap.id === row.id && !reply ? (
              // 主人公が替わる行(〔主人公:きゅうこ〕): 前の主人公の名前が雪に溶けて消え、新しい名前が白から浮かぶ
              <div key={`pov-${povSwap.n}`} className="mh-nv-name mh-nv-serif mh-nv-povswap" data-xmas-novel-povswap={povSwap.to}>
                <span className="from" aria-hidden="true">{povSwap.from}</span><span className="to">{povSwap.to}</span>
              </div>
            ) : name && <div className="mh-nv-name mh-nv-serif" data-xmas-novel-unknown={row.n === '？？？' ? (xmasNovelIsLaugh(row) ? 'laugh' : '1') : undefined}>{rowRuby && rowRuby.name.length ? xmasNovelRubyText(name, rowRuby.name) : name}</div>}
            <div className={`mh-nv-text${isBand ? (xmasNovelIsSeRow(row) ? ' se mh-nv-serif' : ` band mh-nv-serif${Array.isArray(row.fx) && row.fx.includes('letter') ? ' letter' : ''}`) : ''}${isLine ? ' say' : ''}`} ref={fitRef} data-xmas-novel-text data-xmas-novel-kind={isBand ? (xmasNovelIsSeRow(row) ? 'se' : 'band') : isLine ? 'line' : row.t}
              key={`text-${row.id}-${reply ? reply.i : ''}`} data-tx={textFx || undefined} data-typing={typing ? '' : undefined} data-xmas-novel-hold={holding ? '' : undefined} data-pace={skip ? 'skip' : fxFast(unreadRef.current) ? 'soft' : undefined}>
              {row.t === 'clue' ? xmasNovelWrap(`手がかり帳に「${row.clue}」を書きとめた`, fit.text)
                : row.t === 'panel' ? xmasNovelWrap(xmasNovelPanelText(row, xmasNovelCastAt(S, st && st.cur), (st && st.panelChanged) || []), fit.text)
                : row.t === 'q' ? xmasNovelWrap(xmasNovelFill(row.x, playerName), fit.text)
                : <XmasNovelTyped typer={typer}>{(shown) => (isBand && xmasNovelIsSeRow(row) ? <XmasNovelSeText text={text} shown={shown} ruby={rowRuby && rowRuby.text} fit={fit} />
                : isLine ? <XmasNovelSayText text={text} shown={shown} ruby={rowRuby && rowRuby.text} ink={!skip} fit={fit} />
                : isBand && Array.isArray(row.fx) && row.fx.includes('letter') ? <span className="mh-nv-paper-cap" data-xmas-novel-paper-cap>{XMAS_NOVEL_PAPER_CAP.fxletter}</span>
                : isBand && row.paper ? (() => { const bx = xmasNovelPaperBox(row, text, shown); return bx.t ? <XmasNovelWrap text={bx.t} shown={bx.vis} ruby={rowRuby && rowRuby.text} ink={!skip} max={fit.text} /> : <span className="mh-nv-paper-cap" data-xmas-novel-paper-cap>{XMAS_NOVEL_PAPER_CAP[row.paper.k] || ''}</span>; })()
                : <XmasNovelWrap text={text} shown={shown} ruby={rowRuby && rowRuby.text} ink={!skip} max={fit.text} />)}</XmasNovelTyped>}
            </div>
            {isLine && row.note && !typing && <div className="mh-nv-note">({row.note})</div>}
            {!typing && row.t !== 'q' && <span className="mh-nv-next" />}
          </div>
        )}
      </div>
      <div className="mh-nv-top" data-xmas-novel-readbar>
        <button type="button" className="mh-nv-btn tool" data-xmas-novel-menu onClick={() => setSheet('menu')} aria-label="メニュー"><XmasNovelIcon d={XMAS_NOVEL_ICONS.menu} /><span className="mh-nv-menu-lbl">メニュー</span></button>
        <button type="button" className="mh-nv-btn tool" data-xmas-novel-open-book onClick={() => setSheet('book')} aria-label={`手がかり帳(${clues.length}件)`}><XmasNovelIcon d={XMAS_NOVEL_ICONS.book} /><span className="lbl">手がかり</span>{clues.length > 0 && <b className="cnt" aria-hidden="true">{clues.length}</b>}</button>
        <button type="button" className="mh-nv-btn tool" data-xmas-novel-log onClick={() => setSheet('log')} aria-label="ログ"><XmasNovelIcon d={XMAS_NOVEL_ICONS.log} /><span className="lbl">ログ</span></button>
        <button type="button" className="mh-nv-btn tool" data-xmas-novel-auto data-on={autoLevel ? '' : undefined} onClick={() => persist({ ...saveRef.current, auto: (autoLevel + 1) % 3 }, true)} aria-label={autoLevel === 2 ? 'オート(はやい)' : 'オート'}>
          <XmasNovelIcon d={XMAS_NOVEL_ICONS.auto} /><span className="lbl">オート</span><span className="mh-nv-lamps" aria-hidden="true"><i className={autoLevel >= 1 ? 'on' : ''} /><i className={autoLevel >= 2 ? 'on' : ''} /></span>
        </button>
        <button type="button" className="mh-nv-btn tool" data-xmas-novel-skip data-on={skip ? '' : undefined} onClick={toggleSkip} aria-label="既読スキップ"><XmasNovelIcon d={XMAS_NOVEL_ICONS.skip} /><span className="lbl">スキップ</span><span className="mh-nv-lamps" aria-hidden="true"><i className={skip ? 'on' : ''} /></span></button>
        <button type="button" className="mh-nv-btn tool" data-xmas-novel-open-map onClick={() => setSheet('map')} aria-label="分岐図"><XmasNovelIcon d={XMAS_NOVEL_ICONS.map} /><span className="lbl">分岐図</span></button>
        {volBtn}
      </div>
      {guide && guide.through && (() => {
        const n = guide.through.findIndex((c) => scene && c.id === scene.chapter);
        return (
          <button type="button" data-xmas-novel-through-on onClick={() => setSheet('through')} aria-label="通しで見ている章の一覧" className="flex items-start justify-end" style={{ position: 'absolute', top: 'calc(var(--nv-art-top, 64px) + 2px)', right: 10, zIndex: 6, minWidth: 44, minHeight: 44 }}>
            <span className="rounded px-1.5 text-[11px] font-black leading-[22px]" style={{ color: '#06231a', background: '#7fe0b8', boxShadow: '0 2px 0 #2f7f61' }}>{n >= 0 ? `${xmasNovelThroughChName(chapter)} ${n + 1}/${guide.through.length}` : '通し'} ▼</span>
          </button>
        );
      })()}
      {guide && !guide.through && <span data-xmas-novel-guide-on className="rounded px-1.5 text-[11px] font-black leading-[20px]" style={{ position: 'absolute', top: 'calc(var(--nv-art-top, 64px) + 2px)', right: 10, zIndex: 6, color: '#06231a', background: '#7fe0b8', pointerEvents: 'none' }}>{guide.replay ? '見返し中' : '案内つき'}</span>}
      {guideOff && (
        <div className="mh-nv-sheet q" data-xmas-novel-guide-off style={{ zIndex: 40 }} onClick={() => setGuideOff(null)}>
          <div className="mh-nv-panel" onClick={(e) => e.stopPropagation()}>
            {guide && guide.replay ? (<>
              <div className="mh-nv-serif mh-nv-gold mb-2 text-[16px] font-black">{xmasNovelWrap('いまは見返しの途中です')}</div>
              <p className="mh-nv-plain mb-3 text-[12px] leading-relaxed text-slate-200">{xmasNovelWrap('見返しでは、この結末へ続く選択だけを選べます。ほかの道は、ふつうに読むときに選べます。')}</p>
              <button type="button" className="mh-nv-btn wide" data-xmas-novel-guide-off-back onClick={() => setGuideOff(null)}>見返しに戻る</button>
            </>) : (<>
            <div className="mh-nv-serif mh-nv-gold mb-2 text-[16px] font-black">{xmasNovelWrap('この道は、案内から外れます')}</div>
            <p className="mh-nv-plain mb-3 text-[12px] leading-relaxed text-slate-200">{xmasNovelWrap('選ぶと、ここから先の案内はなくなります。支払いずみの頁は、分岐図からまた案内つきで読み直せます。')}</p>
            <button type="button" className="mh-nv-btn wide" data-xmas-novel-guide-off-go onClick={() => { const x = guideOff; setGuideOff(null); putGuide(null); answer(x.q, x.key); }}>それでも選ぶ</button>
            <button type="button" className="mh-nv-btn wide mt-2" data-xmas-novel-guide-off-back onClick={() => setGuideOff(null)}>案内の道に戻る</button>
            </>)}
          </div>
        </div>
      )}

      {got && (
        <div className="mh-nv-get" data-xmas-novel-got={got.n} onClick={() => setGot(null)}>
          <div className="text-[11px] font-black tracking-widest text-amber-200">{got.add ? '手がかり帳に書き足した' : '手がかりを手に入れた'}</div>
          <div className="mh-nv-serif mh-nv-gold mt-1 text-[20px] font-black">【{got.n}】</div>
          <p className="mh-nv-plain mt-1 whitespace-pre-wrap text-[12px] leading-relaxed text-slate-100">{xmasNovelWrap(got.d)}</p>
        </div>
      )}

      {card && (
        <div key={`card-${card.kind}-${card.label || card.text || ''}`} className={`mh-nv-card${card.kind !== 'ending' ? ' open' : ''}`} data-xmas-novel-card={card.kind} onClick={advance}>
          {card.kind === 'chapter' && card.label && <div className="mh-nv-card-ghost mh-nv-serif" aria-hidden="true">{card.label}</div>}
          {card.kind === 'chapter' && (<div className="mh-nv-plain mh-nv-cardtext">
            <div className="mh-nv-card-label mh-nv-serif text-[15px] tracking-[0.5em] text-slate-200">{card.label}</div>
            <div className="mh-nv-rule" />
            <div className="mh-nv-card-title mh-hr-flick mh-nv-serif mh-nv-gold text-[30px] font-black leading-tight sm:text-[38px]">{xmasNovelWrap(card.title, 10)}</div>
            <div className="mh-nv-rule" />
            <div className="mh-nv-card-hint mt-6 text-[11px] text-slate-400">タップで進む</div>
          </div>)}
          {card.kind === 'endClose' && (<div className={`mh-nv-plain mh-nv-cardtext mh-nv-endclose${skip ? ' fast' : ''}`} data-xmas-novel-end-close>
            <div className="mh-nv-endclose-head mh-nv-serif text-[14px] tracking-[0.5em] text-slate-300">{card.head}</div>
            <div className="mh-nv-endclose-rule" />
            <div className="mh-nv-endclose-name mh-nv-serif mh-nv-gold text-[30px] font-black leading-tight sm:text-[40px]">{xmasNovelWrap(`「${card.name}」`, 10)}</div>
            <div className="mh-nv-endclose-rule" />
            <div className="mh-nv-endclose-close mh-nv-serif mt-5 text-[15px] tracking-[0.2em] text-slate-200">{card.text}</div>
            <div className="mh-nv-endclose-hint mt-6 text-[11px] text-slate-400">タップで進む</div>
          </div>)}
          {(card.kind === 'title' || card.kind === 'band') && (<div className="mh-nv-plain mh-nv-cardtext">
            <div className="mh-nv-rule" />
            <div className="mh-nv-card-title mh-nv-serif mh-nv-gold text-[30px] font-black leading-tight sm:text-[40px]">{xmasNovelWrap(card.text, 10)}</div>
            <div className="mh-nv-rule" />
          </div>)}
          {card.kind === 'ending' && (() => {
            const kind = { ...(XMAS_NOVEL_ENDING_KINDS[card.ending.kind] || XMAS_NOVEL_ENDING_KINDS.normal), ...(card.ending.label ? { label: card.ending.label } : {}) };
            return (
              <div className={`w-full max-w-sm${card.ending.kind === 'forced' ? ' mh-nv-gameover' : ''}`} data-xmas-novel-ending-card={card.ending.id}>
                <div className="mh-hr-drips" aria-hidden="true">{[[8, 120, 0], [26, 70, .8], [74, 160, 2], [90, 60, 1.2]].map(([x, hgt, d]) => <span key={x} className="mh-hr-drip" style={{ left: `${x}%`, height: hgt, animationDelay: `${d}s` }} />)}</div>
                <div className="mh-hr-stamp mh-nv-serif" data-xmas-novel-stamp>記録終了</div>
                {card.ending.kind === 'forced' && <div className="mh-nv-gameover-title" data-xmas-novel-gameover>GAME OVER</div>}
                <div className="mh-nv-serif text-[13px] tracking-[0.4em]" style={{ color: kind.tone }}>{/エンド$/.test(kind.label) ? kind.label : `${kind.label} END`}</div>
                <div className="mh-nv-rule" />
                <div className={`mh-nv-card-end mh-nv-serif text-[28px] font-black leading-tight ${card.ending.kind === 'forced' ? 'mh-nv-red' : 'mh-nv-gold'}`}>{xmasNovelWrap(`「${card.ending.name}」`, 10)}</div>
                <div className="mh-nv-rule" />
                {!card.replay && <div className="text-[12px] text-slate-200">{card.fresh ? 'この結末を綴じました' : 'もう綴じてある結末'}</div>}
                {!card.replay && <div className="mt-2 flex justify-center"><XmasNovelKeys got={card.count} total={card.total} label={card.countRun ? `一発で解いた鍵(${card.countRun}周目)` : undefined} /></div>}
                {/* しおりを手に入れた瞬間(台帳 r1126-115 追記12①): 事件簿の本に色のリボンが落ちて挟まり、名前が出る。見たエンドの前後の差で決まるので一度きり(保存は増やさない)。どこで何が開くかは書かない */}
                {!card.replay && (card.marks || []).map((id, i) => { const b = xmasNovelBookmarkOf(id); return b ? (
                  <div key={id} className={`mh-nv-ribbon-got${id === 'pink' ? ' pink' : ''}`} style={{ '--rb': b.tone, '--rb-d': `${0.5 + i * 1.3}s` }} data-xmas-novel-mark-got={id}>
                    {/* ピンクの栞だけは、花柄の桃色の栞にリボン、うしろにぼけたハート(2026-12-01 社長が見せた参考の雰囲気) */}
                    {id === 'pink'
                      ? <div className="pinkbm" aria-hidden="true">{[0, 1, 2, 3].map((k) => <svg key={k} className={`bh h${k}`} viewBox="0 0 32 30"><path d="M16 29 C6 21 1 15 1 9 C1 4 5 1 9 1 C12 1 14.5 3 16 5.5 C17.5 3 20 1 23 1 C27 1 31 4 31 9 C31 15 26 21 16 29 Z" /></svg>)}<span className="card" /><span className="tie" /></div>
                      : <div className="book" aria-hidden="true"><span className="rb" /></div>}
                    <div className="txt">
                      <div className="mh-nv-serif nm" style={JA_LABEL_STYLE}>{jaWrap(`${b.name}を手に入れた`)}</div>
                      <div className="mh-nv-serif sub" style={JA_LABEL_STYLE}>{jaWrap(`頁のあいだに、${b.color}リボンが挟まっていた`)}</div>
                      {b.got ? <div className="mh-nv-serif sub" style={JA_LABEL_STYLE} data-xmas-novel-mark-got-note>{jaWrap(b.got)}</div> : null}
                    </div>
                  </div>
                ) : null; })}
                {/* 真エンドを初めて見た時だけ、一言の予告(r1126-115 追記12②)。答えや仕掛けは書かない */}
                {!card.replay && card.fresh && card.ending.id === 'END-G' && <div className="mh-nv-serif mh-nv-teaser mt-4 text-[13px]" data-xmas-novel-teaser style={JA_LABEL_STYLE}>{jaWrap('……もう一度読むと、あの夜が、違って見えるかもしれない')}</div>}
                {!card.replay && card.ending.id === 'END-G' && xmasNovelChapters(S).some((c) => c.past) && <div className="mh-nv-serif mh-nv-gold mt-3 text-[13px] font-black" data-xmas-novel-past-open style={JA_LABEL_STYLE}>{jaWrap('過去編「12年前の聖夜」が、「分岐図」から読めるようになりました')}</div>}
                <div className="mt-5 space-y-2">
                  {card.retry && <button type="button" className="mh-nv-btn wide mh-nv-serif" data-xmas-novel-retry onClick={() => { setCard(null); start(saveRef.current.cur); }}>{card.ending && card.ending.kind === 'forced' ? '選択の直前からやり直す' : '選び直す'}</button>}
                  {card.replay
                    ? <>{endsReadRef.current && endsReadRef.current.cur && <button type="button" className="mh-nv-btn wide mh-nv-serif" data-xmas-novel-replay-back onClick={() => { const sv = endsReadRef.current; leaveReplay(); saveRef.current = sv; setSave(sv); setCard(null); start(sv.cur); }}>読んでいた所へ戻る</button>}<button type="button" className="mh-nv-btn wide mh-nv-serif" data-xmas-novel-to-endings onClick={() => { setCard(null); setSt(null); leaveReplay(); xmasNovelLoad(S).then((v) => { saveRef.current = v; setSave(v); }); setMode('endings'); }}>綴じた結末へ</button></>
                    : <button type="button" className="mh-nv-btn wide mh-nv-serif" data-xmas-novel-to-title onClick={() => { setCard(null); setSt(null); setMode('title'); }}>タイトルへ</button>}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {sheet === 'map' && save && (
        <XmasNovelMap script={S} save={save} route={route} playerName={playerName} onRedo={redoFrom} onGuide={startGuide} onBack={backFromRedo} onClose={() => setSheet(null)} />
      )}
      {/* 読んでいる途中の「綴じた結末」(≡ から)。閉じると読んでいた行へ。見返しは保存しないので続きの場所は動かない */}
      {sheet === 'endings' && save && typeof XmasNovelEndShelf === 'function' && (
        <XmasNovelEndShelf script={S} save={save} route={route} through={through} inRead onBack={() => setSheet(null)}
          onReplay={(id, how) => replayEnding(id, true, how)} onJump={redoFrom} />
      )}
      {/* 読んでいる途中の「遺された影」(≡ から)。閉じると読んでいた行へ */}
      {sheet === 'deaths' && save && typeof XmasNovelDeaths === 'function' && (
        <XmasNovelDeaths script={S} save={save} route={route} inRead onBack={() => setSheet(null)} onJump={redoFrom} />
      )}
      {/* 読んでいる途中の「館の間取り」(≡ から・r1202-018)。閉じると読んでいた行へ */}
      {sheet === 'floor' && save && typeof XmasNovelFloor === 'function' && (
        <XmasNovelFloor save={save} inRead onBack={() => setSheet(null)} />
      )}
      {volSheet}
      {sheet && sheet !== 'map' && sheet !== 'endings' && sheet !== 'deaths' && sheet !== 'floor' && (
        <div className={`mh-nv-sheet${q ? ' q' : ''}`} data-xmas-novel-sheet={typeof sheet === 'string' ? sheet : sheet.kind}
          onClick={() => { if (typeof sheet === 'string') setSheet(null); }}>
          {/* 選択肢を待つ間は、黒いサンタの影を出さない(危ない選択の飾りにしない・台帳 r1129) */}
          <div className="mh-nv-panel" onClick={(e) => e.stopPropagation()}>
            {sheet === 'through' && guide && guide.through && (<>
              <div className="mh-nv-serif mh-nv-gold mb-2 text-center text-[18px] font-black">この結末までの章</div>
              <div className="mh-nv-scroll flex-1 space-y-2 p-0.5" data-xmas-novel-through-list>
                {guide.through.map((c) => {
                  const ch = xmasNovelChapters(S).find((x) => x.id === c.id) || null;
                  const here = !!(scene && scene.chapter === c.id);
                  const title = ch && ch.id !== 'END' ? xmasNovelChapterTitle(S, ch, save.read) : '';
                  return (
                    <button type="button" key={c.id} className="mh-nv-btn wide mh-nv-serif" style={{ justifyContent: 'flex-start', gap: 10, minHeight: 44, fontSize: 13, textAlign: 'left' }} data-xmas-novel-through-ch={c.id} data-on={here ? '' : undefined} aria-current={here ? 'true' : undefined}
                      onClick={() => startThrough(guide, c.cur)}>
                      <span className="shrink-0" style={{ width: 52 }}>{xmasNovelThroughChName(ch)}</span><span className="min-w-0 flex-1">{xmasNovelWrap(title)}</span>{here ? <span className="shrink-0 text-[11px]">いまここ</span> : null}
                    </button>
                  );
                })}
              </div>
              <button type="button" className="mh-nv-btn wide mt-3" onClick={() => setSheet(null)}>閉じる</button>
            </>)}
            {sheet === 'log' && (<>
              <div className="mh-nv-serif mh-nv-gold mb-2 text-[18px] font-black">ログ</div>
              <div className="mh-nv-scroll flex-1 space-y-2 pr-1" ref={(el) => { if (el) el.scrollTop = el.scrollHeight; }}>
                {log.length ? log.map((l, i) => (
                  <div key={i} className="text-[13px] leading-relaxed">
                    {l.who && <div className="mh-nv-serif text-[11px] font-black text-amber-200">{l.who}</div>}
                    <div className={`mh-nv-plain ${l.who ? 'text-slate-100' : 'text-slate-300'}`}>{xmasNovelWrap(l.text)}</div>
                  </div>
                )) : <div className="text-[12px] text-slate-400">まだありません</div>}
              </div>
              <button type="button" className="mh-nv-btn wide mt-3" onClick={() => setSheet(null)}>閉じる</button>
            </>)}
            {(sheet === 'book' || (q && q.kind === 'present')) && (<>
              <div className="mh-nv-serif mh-nv-gold text-[18px] font-black">手がかり帳 <span className="text-[12px] text-slate-300">{presentList.length}個</span></div>
              {q && <div data-xmas-novel-question={q.id} className="mh-nv-q mt-2 rounded-lg p-2 text-[13px] font-bold leading-relaxed" style={{ background: 'rgba(120,20,30,.35)', boxShadow: '0 0 0 1px rgba(232,120,120,.6)' }}>
                {q.label && <div className="mh-nv-serif text-[11px] font-black text-rose-200">{q.label}</div>}
                {xmasNovelWrap(xmasNovelFill(q.x, playerName))}
                <div className="mt-1 text-[11px] text-rose-100">{presentCanSwitch && !presentAll ? `候補を${presentList.length}つに絞った。突きつける手がかりを1つ選ぼう` : '突きつける手がかりを1つ選ぼう'}</div>
                {q.pass && <div data-xmas-novel-pass className="mh-nv-plain mt-1 text-[11px] text-rose-200">外しても、仲間が拾って話は進む。一発で当てると成績に残る</div>}
                {q.once && <div data-xmas-novel-once className="mh-nv-plain mt-1 text-[11px] font-bold text-rose-200">決定したら、やり直しはできません</div>}
              </div>}
              {presentCanSwitch && <div className="mh-nv-present-tabs mt-2" role="group" aria-label="出す手がかり" data-xmas-novel-present-tabs>
                <button type="button" className="mh-nv-btn" data-xmas-novel-present-view="narrow" data-on={!presentAll ? '' : undefined} aria-pressed={!presentAll} onClick={() => switchPresent(false)}>今回の候補<span className="n">{presentNarrow.length}</span></button>
                <button type="button" className="mh-nv-btn" data-xmas-novel-present-view="all" data-on={presentAll ? '' : undefined} aria-pressed={presentAll} onClick={() => switchPresent(true)}>全件<span className="n">{clues.length}</span></button>
              </div>}
              <div className="mh-nv-scroll mt-2 flex-1 space-y-2 pr-1">
                {presentList.length ? presentList.map((c) => (
                  <div key={c.n} className="mh-nv-clue" data-xmas-novel-clue={c.n} data-pick={picked && picked.key === c.n ? '' : undefined} data-xmas-novel-guide-mark={q && isGuided(c.n) ? '' : undefined} style={q && isGuided(c.n) ? guideGlow : undefined}>
                    <div className="flex items-center gap-2">
                      <div className="mh-nv-serif mh-nv-gold min-w-0 flex-1 text-[15px] font-black">{q && isGuided(c.n) ? guideMark : null}【{c.n}】</div>
                      {q && <button type="button" className="mh-nv-btn sm shrink-0" data-xmas-novel-present={c.n} data-on={picked && picked.key === c.n ? '' : undefined} aria-pressed={!!(picked && picked.key === c.n)} onClick={() => choose(c.n, c.n)}>{picked && picked.key === c.n ? '選んだ' : 'これを選ぶ'}</button>}
                    </div>
                    <p className="mh-nv-plain mt-1 whitespace-pre-wrap text-[12px] leading-relaxed text-slate-200">{xmasNovelWrap(c.d)}</p>
                  </div>
                )) : <div className="text-[12px] text-slate-400">まだ手がかりはありません</div>}
              </div>
              {!q && <button type="button" className="mh-nv-btn wide mt-3" onClick={() => setSheet(null)}>閉じる</button>}
              {q && decideBar('を突きつける')}
              {q && <button type="button" className="mh-nv-btn wide mt-2" onClick={() => { setPick(null); setSheet(null); }}>話をもう1度見る</button>}
            </>)}
            {q && q.kind === 'person' && (<>
              <div data-xmas-novel-question={q.id} className="mh-nv-q mb-3 rounded-lg p-2 text-[13px] font-bold leading-relaxed" style={{ background: 'rgba(120,20,30,.35)', boxShadow: '0 0 0 1px rgba(232,120,120,.6)' }}>
                {q.label && <div className="mh-nv-serif text-[11px] font-black text-rose-200">{q.label}</div>}
                {xmasNovelWrap(xmasNovelFill(q.x, playerName))}
                {typeof XmasNovelSplitNote === 'function' && <XmasNovelSplitNote script={S} q={q} cur={st.cur} />}
              </div>
              <div className="mh-nv-scroll"><XmasNovelCast picked={picked ? picked.key : ''} guided={guidePick !== undefined ? String(guidePick) : ''} guideLabel={guide && guide.replay ? 'この道' : '案内'} onPick={(id) => { const c = xmasNovelCastOf(id); choose(id, c ? c.name : id); }} /></div>
              {(q.extra || []).map((x) => (
                <button type="button" key={x.key} className="mh-nv-choice mh-nv-serif mt-2" data-xmas-novel-extra={x.key} data-pick={picked && picked.key === x.key ? '' : undefined} aria-pressed={!!(picked && picked.key === x.key)} data-xmas-novel-guide-mark={isGuided(x.key) ? '' : undefined} style={isGuided(x.key) ? guideGlow : undefined} onClick={() => choose(x.key, String(x.x || '').replace(/[「」]/g, ''))}>{isGuided(x.key) ? guideMark : null}{xmasNovelWrap(x.x)}</button>
              ))}
              {q.once && <div className="mh-nv-plain mt-2 text-[11px] font-bold text-rose-200">決定したら、やり直しはできません</div>}
              {decideBar(q.extra && q.extra.some((x) => picked && picked.key === x.key) ? 'に決める' : 'を名指しする')}
              <button type="button" className="mh-nv-btn wide mt-2" onClick={() => { setPick(null); setSheet(null); }}>話をもう1度見る</button>
            </>)}
            {q && q.kind === 'action' && (<>
              <div data-xmas-novel-question={q.id} className="mh-nv-plain mh-nv-serif mh-nv-gold mb-3 text-[17px] font-black">{xmasNovelWrap(xmasNovelFill(q.x, playerName))}</div>
              {typeof XmasNovelSplitNote === 'function' && <XmasNovelSplitNote script={S} q={q} cur={st.cur} below />}
              <div className="space-y-2.5">
                {(() => {
                  const opts = xmasNovelOptionsOf(q, xmasNovelCtx(S, st.cur, save.endings, save.read));
                  // 読んだ先の印(r1126-115 追記26 A1): 行き先を読んだ選択肢は淡く、まだの物に小さな印。
                  //   初めて来た問い(この問いの行を前に読んでいない)には何も付けない(全部に印が並ぶと目障り)
                  const seen = xmasNovelSeenOf(save); const rs = xmasNovelReadScenes(seen.read);
                  const marks = q.score || q.once ? {} : Object.fromEntries(opts.map((o) => [o.i, xmasNovelOptionSeen(S, st.cur, o, seen, rs)]));
                  const anyRead = !unreadRef.current || Object.values(marks).includes('read');
                  return opts.map((o) => {
                  const readMark = anyRead ? marks[o.i] : '';
                  // 一度見た強制バッドの選択肢には「見たエンド」の印(r1126-099 追記1)
                  const endAhead = !q.once && o.to ? xmasNovelEndingAhead(S, o.to) : null;
                  const seenEnd = endAhead && Array.isArray(save.endings) && save.endings.includes(endAhead) ? xmasNovelSceneById(S, endAhead) : null;
                  return (
                    <button type="button" key={o.i} className="mh-nv-choice mh-nv-serif" data-xmas-novel-option={o.i} data-pick={picked && picked.key === o.i ? '' : undefined} aria-pressed={!!(picked && picked.key === o.i)}
                      data-xmas-novel-option-seen={readMark || undefined} data-xmas-novel-guide-mark={isGuided(o.i) ? '' : undefined} style={isGuided(o.i) ? guideGlow : readMark === 'read' ? { opacity: 0.58 } : undefined}
                      onClick={(e) => (q.score || q.once ? choose(o.i, xmasNovelFill(o.x, playerName)) : (casebookSealGhost(e.currentTarget), guardAnswer(q, o.i)))}>
                      {isGuided(o.i) ? guideMark : null}
                      {readMark === 'new' && !o.mark ? <span data-xmas-novel-option-new className="mr-1 inline-block align-middle" style={{ width: 7, height: 7, borderRadius: 9, background: '#8fd0ff', boxShadow: '0 0 6px rgba(143,208,255,.8)', transform: 'translateY(-2px)' }} aria-label="まだ読んでいない先" /> : null}
                      {/* 新しく出た選択肢の印は「新」の札(✦ は見取り図で名指しの印なので使わない・総点検 AT-2611E-385) */}{o.mark ? <span data-xmas-novel-option-mark className="mr-1.5 inline-block rounded px-1 align-[1px] text-[10px] font-black leading-[16px]" style={{ color: '#1a1205', background: '#e8c873' }} aria-label="新しい選択肢">新</span> : null}{o.gold ? <span data-xmas-novel-option-gold className="mh-nv-gold">{xmasNovelWrap(xmasNovelFill(o.x, playerName))}</span> : (() => {
                        // 行動のあとの「(ヒント)」を小さな添え書きにする(行動とヒントが同じ大きさで続き、読みにくかった・総点検 AT-2611E-421)
                        const full = xmasNovelFill(o.x, playerName);
                        const m = /^([\s\S]*?[^\s])\s*([(（][^()（）]+[)）])$/.exec(String(full || ''));
                        return m ? <>{xmasNovelWrap(m[1])}<span className="mh-nv-choice-hint" data-xmas-novel-option-hint>{xmasNovelWrap(m[2])}</span></> : xmasNovelWrap(full);
                      })()}
                      {o.gold && <span className="mh-nv-plain mt-1 block text-[11px] font-bold" style={{ color: '#d8bd72' }}>なぜか、そうしなければいけない気がする</span>}
                      {seenEnd && <span data-xmas-novel-seen-end={endAhead} className="mh-nv-plain mt-1 block text-[12px] font-bold text-rose-100">見たエンド: {seenEnd.ending && seenEnd.ending.name ? `「${seenEnd.ending.name}」` : 'バッドエンド'}</span>}
                    </button>
                  );
                  });
                })()}
              </div>
              {q.once && <div className="mh-nv-plain mt-2 text-[11px] font-bold text-rose-200">決定したら、やり直しはできません</div>}
              {q.score || q.once ? decideBar('に決める') : <CasebookMore key={q.id} />}
            </>)}
            {sheet === 'menu' && (<>
              <div className="mh-nv-serif mh-nv-gold mb-1 text-center text-[18px] font-black">メニュー</div>
              {/* いまの場所(台帳 r1129 社長「章や題は押したときに見える所へ」)。エンドの場面のあいだは章名だけ(台帳 r1126-087)・場面の題は1度読み終えてから(r1126-094 追記3) */}
              {(() => {
                const chTitle = chapter && !chapter.outside ? xmasNovelChapterTitle(S, chapter, save.read) : '';
                const showScene = !!(titleOk && scene && scene.title && !(scene.ending || (chapter && chapter.id === 'END') || /^END-/.test(String(scene.next || ''))));
                if (!(chapter && !chapter.outside)) return null;
                // 章と場面は、それぞれの途中で折らない(縦320で「夕/ごはん」と割れた)。入らない時は場面だけ次の行へ
                return (
                  <div className="mh-nv-serif mb-3 flex flex-wrap justify-center gap-x-3 text-center text-[12px] text-slate-300" data-xmas-novel-where>
                    <span className="whitespace-nowrap">いまの場所: {`${xmasNovelChapterLabel(chapter)}${chTitle ? `　${chTitle}` : ''}`}</span>
                    {showScene ? <span style={JA_LABEL_STYLE}>{xmasNovelWrap(scene.title)}</span> : null}
                  </div>
                );
              })()}
              <div className="space-y-2">
                {/* 「続きを読む」と「閉じる」が同じに見え、閉じると事件簿をやめるのか分からなかった(総点検 AT-2611E-348)。
                    続きを読むを主にし、ほかは行き先を書く。続きが残る注記は下に1回だけ */}
                <button type="button" className="mh-nv-btn wide" data-on="" onClick={() => setSheet(null)}>続きを読む</button>
                {typeof XmasNovelEndShelf === 'function' && (
                  <button type="button" className="mh-nv-btn wide vol" data-xmas-novel-menu-endings onClick={() => setSheet('endings')}>
                    綴じた結末<XmasNovelSpine seen={endingsAll.filter((e) => save.endings.includes(e.id)).length} total={endingsAll.length} />
                  </button>
                )}
                {typeof XmasNovelDeaths === 'function' && xmasNovelDeathsCount(S, save).open.length > 0 && (
                  <button type="button" className="mh-nv-btn wide vol" data-xmas-novel-menu-deaths onClick={() => setSheet('deaths')}>遺された影</button>
                )}
                {typeof XmasNovelFloor === 'function' && xmasNovelFloorOpen(save) && (
                  <button type="button" className="mh-nv-btn wide vol" data-xmas-novel-menu-floor onClick={() => setSheet('floor')}>館の間取り</button>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" className="mh-nv-btn wide" data-xmas-novel-menu-title onClick={toTitle}>事件簿のタイトルへ</button>
                  <button type="button" className="mh-nv-btn wide" data-xmas-novel-menu-close onClick={close}>事件簿を閉じる</button>
                </div>
              </div>
              <div className="mh-nv-plain mt-2 text-center text-[12px] text-slate-300">どれを選んでも、読んでいた所は残ります</div>
            </>)}
          </div>
        </div>
      )}
      {ed && <XmasNovelEd key={ed.n} flags={ed.flags} onDone={endEd} />}
      {edGuard && !ed && <div className="mh-nv-ed-guard" aria-hidden="true" />}
    </div>
  );
};

// ---- 入口(イベントページの物語タブなどから呼ぶ関数1つ) ----
//  App の画面の上に重ねて開く。2回呼んでも1つだけ。閉じたら片づけて opts.onClose を呼ぶ
let xmasNovelHost = null;
// 開いているか・最後に人が触れた時刻(r1126-072)。App はこれを見て、遠征(印が切の時は裏クイック)を3倍にする・事件簿の曲を触らない。
//   触れた = 人の操作(タップ・キー・ホイール。isTrusted)だけ。オート送り・スキップで勝手に進むあいだは数えない。保存はしない
const xmasNovelPresence = { open: false, openedAt: 0, touchedAt: 0 };
const XMAS_NOVEL_PRESENCE_EVENT = 'mh-xmas-novel-presence';
const xmasNovelPresenceEmit = () => {
  try { if (typeof window !== 'undefined') window.dispatchEvent(new Event(XMAS_NOVEL_PRESENCE_EVENT)); } catch (e) { /* 知らせられなくても読み進める */ }
};
const openXmasNovel = (opts = {}) => {
  if (typeof document === 'undefined' || typeof ReactDOM === 'undefined' || !ReactDOM.createRoot) return false;
  if (xmasNovelHost) return true;
  if (!opts.force && !xmasNovelReadableAt(Date.now())) return false; // 開幕の前は開かない
  const caseId = xmasNovelCaseSet(opts.caseId); // 保存は事件ごとに分ける
  if (!caseId) return false;
  const el = document.createElement('div');
  el.setAttribute('data-xmas-novel-host', '');
  document.body.appendChild(el);
  const root = ReactDOM.createRoot(el);
  const touch = (e) => { if (e && e.isTrusted && !e.repeat) xmasNovelPresence.touchedAt = Date.now(); };
  const TOUCH_EVENTS = ['pointerdown', 'keydown', 'wheel'];
  TOUCH_EVENTS.forEach((t) => { try { document.addEventListener(t, touch, { capture: true, passive: true }); } catch (e) { /* 数えられなくても読める */ } });
  xmasNovelHost = { el, root };
  try { document.documentElement.classList.add('mh-nv-open'); } catch (e) { /* 印が付かなくても読める */ }
  xmasNovelPresence.open = true; xmasNovelPresence.openedAt = xmasNovelPresence.touchedAt = Date.now();
  xmasNovelPresenceEmit();
  const done = () => {
    const h = xmasNovelHost; xmasNovelHost = null;
    try { document.documentElement.classList.remove('mh-nv-open'); } catch (e) { /* 同上 */ }
    TOUCH_EVENTS.forEach((t) => { try { document.removeEventListener(t, touch, { capture: true }); } catch (e) { /* 同上 */ } });
    xmasNovelPresence.open = false;
    xmasNovelPresenceEmit();
    setTimeout(() => { try { h.root.unmount(); } catch (e) { /* 片づけに失敗しても画面は消す */ } try { h.el.remove(); } catch (e) { /* 同上 */ } }, 0);
    try { opts.onClose && opts.onClose(); } catch (e) { /* 呼び出し元の失敗は持ちこまない */ }
  };
  root.render(<XmasNovelScreen playerName={opts.playerName || ''} onClose={done} script={opts.script || null} page={opts.page || ''} rankOff={!!opts.force || caseId !== XMAS_NOVEL_CASE_FIRST} />);
  return true;
};
