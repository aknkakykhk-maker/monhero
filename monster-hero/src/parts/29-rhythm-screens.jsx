// ============================================================================
// 音ゲー設定(オプション)
// ============================================================================
// 【2026-09-13・ユーザー指示】「下にどんどん伸びていって使いづらい / 1画面に収まるように
//   して、いじりたいやつはタップしたら詳細変えれるとかにしたほうがいい」
//   → そのあと実際の音ゲーの画面を示して「オプションはこういうのを参考にしたい」。
//
// 参考の形に合わせて、次の3つで組み立てる。
//   ① 上のタブで大きく3つに分ける(ライブ / 音量 / システム)。1つのタブに入る量を減らす
//   ② 1項目=1枠。枠の頭に帯のラベルを置き、ON/OFFのような小さい項目は**2列**に並べる
//   ③ 数値は「粗く動かす」「細かく動かす」を左右に分けた4つのボタン(-10 -1 値 +1 +10)。
//      ±1つずつしか無いと、音量(0〜200)のような広い項目で何十回も押すことになる
// つまむスライダーも残す。指で大きく動かすときはこちらのほうが速い。
// タブは4つ(2026-10-13 社長の選択「案1 タブ4つ+よく触るものを上」)。保存キー・値は変えず、並べ替えと見出しだけ。
// id は前のまま使う(live=演奏 / volume=音 / system=軽さ・演出)。display(表示)はライブにあった表示の項目を分けたもの
// 通常ソロのジャケット・歌詞・MVの窓。操作、再生、保存の処理とは独立。
const RHYTHM_SOLO_GALLERY_CSS=`[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) :is([data-rhythm-song-art-modal],[data-rhythm-song-mv],[data-rhythm-song-lyric-full]) {
 --gallery-bg:#111222;--gallery-rule:#494462;--gallery-ink:#f0eef7;--gallery-up:#8ef5f3;--gallery-mute:#bbb7d2;
 background-color:var(--gallery-bg)!important;color:var(--gallery-ink);
}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-modal] {
 padding: max(10px,var(--mh-sa-top,0px)) max(12px,var(--mh-sa-right,0px)) max(10px,var(--mh-sa-bottom,0px)) max(12px,var(--mh-sa-left,0px));
 display:grid!important;align-content:safe center;justify-content:center!important;justify-items:stretch;align-items:start!important;
 row-gap:0;grid-auto-flow:row;grid-template-columns:minmax(0,460px);
 scrollbar-width:thin;overscroll-behavior:contain;
}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-modal]>:is(img,[data-rhythm-song-art-pages]) {
 box-sizing:border-box;padding:7px;
 width:100%;max-width:none;min-width:0;min-height:0;height:min(48cqh,100cqw - 31px,388px);
 max-height:none; margin:0;border:1px solid #4e496a;border-top:2px solid #9982d7;border-radius:0;
 background:#1c1b31;
}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-pages]{--mh-art-page-h:min(48cqh - 15px,100cqw - 45px,373px);}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-pager] {height:100%;}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-page] :is(img,button) {
 border:0;border-radius:0;min-height:0;max-width:100%;object-fit:contain;
}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-lyric-open] span {
 background:#18182d;border-radius:0;font-size:11px; color:#eff5ff;border:1px solid #9a91b5;
}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-modal]>div:last-child{
 display:grid;grid-template-columns:minmax(0,1fr);gap:0;align-items:start;justify-items:stretch;
 width:100%;max-width:none;min-width:0;padding:0 12px 9px;
 border:1px solid #4e496a;border-top:0;background:#232137;
}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-modal]>div:last-child>b{
 display:block;margin:0;padding:9px 0 7px;color:var(--gallery-ink);text-align:left;font-size:19px;letter-spacing:.015em;
 overflow-wrap:anywhere;min-width:0;
}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-dots]{margin:2px 0 0;flex-direction:row;justify-content:space-between;gap:5px;min-width:0;border-bottom:1px solid var(--gallery-rule);}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-dots]>div{gap:0;flex:none;}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-dots] p{min-width:0;flex:1;line-height:1.28;text-align:end;font-size:10.5px;color:var(--gallery-mute);}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-dots] button{
 box-sizing:border-box;min-height:44px;min-width:44px; padding:0;border:0;border-radius:0;background:transparent;color:#d0c7e6;
}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-dots] button[aria-current]{color:var(--gallery-up);}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-dots] button:not([data-rhythm-song-art-prev],[data-rhythm-song-art-next]){min-width:44px;}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-dots] button:disabled{opacity:.42;}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-credit]{margin:0 0 6px;text-align:left;color:var(--gallery-mute);overflow-wrap:anywhere;}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-credit-link] {margin:0 0 4px;justify-self:start;border-radius:0;}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-mv-panel]{display:grid;grid-template-columns:max-content minmax(0,1fr);align-items:center;gap:8px;margin:0;}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-mv-by] {margin:0;color:var(--gallery-mute);text-align:right;}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) :is([data-rhythm-song-mv-open],[data-rhythm-listen-options],[data-rhythm-song-art-close],[data-rhythm-song-mv-close],[data-rhythm-song-lyric-full-close]){
 box-sizing:border-box;display:flex;align-items:center;justify-content:center;background:#29263e;
 border-radius:0;border:1px solid #615a78;box-shadow:none;color:#f5effb;font-size:13px;font-weight:800;text-shadow:none;
}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-mv-open]{padding-inline:10px;background:transparent;border:0;border-bottom:1px solid #9681cc;color:#e6d4ff;justify-content:start;}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-listen-panel]{width:100%;max-width:none;margin:5px 0 0;padding:5px 0 0;color:var(--gallery-ink);background:transparent;border:0;border-top:1px solid var(--gallery-rule);border-radius:0;}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-listen-panel]>p:first-child{color:#bce8ef;letter-spacing:.015em;}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-listen-panel]>p:last-child{color:var(--gallery-mute);margin:3px 0 0;font-size:10px;}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-listen-diffs]{margin:4px 0 0;gap:2px;}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-listen-diff]{
 color:#dcd7ef;background:#191a2d;border:0;border-top:2px solid #69637d;border-radius:0;min-height:44px;min-width:0;padding:0;font-variant-numeric:tabular-nums;
}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-listen-diff] b {font-size:14px;}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-listen-diff] small {font-size:clamp(7.4px, 2.2cqw,9px);letter-spacing:-.02em;}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-listen-diff][aria-pressed="true"]{
 color:#101a29;background:#95eff0;border-top-color:#d0fcff;box-shadow:inset 0 -3px #51b2cb;
}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-listen-actions]{
 margin-top:6px;display:grid;grid-template-columns:minmax(0,1fr);gap:5px;
}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-listen-starts]{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) :is([data-rhythm-listen-start],[data-rhythm-listen-start-mv]) {
 box-sizing:border-box;display:block;width:100%;min-width:0;color:#0d2030;background:#91f3ef!important;
 border:0;border-radius:0;clip-path:polygon(7px 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%,0 7px);
 box-shadow:inset 0 -3px #49a9ba;padding:0 4px;font-size:13px;
}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-listen-start-mv] {background:#33294b!important;color:#eedcff;box-shadow:inset 0 0 0 1px #8c76b2,inset 0 -3px #1f1c2c;}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-listen-options]{
 min-height:44px;width:100%!important;margin:0;padding:0 8px;
}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-listen-options]::before{display:none;}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-close] {
 width:100%;max-width:none; margin:5px 0 0;min-height:52px!important;background:#151527;
}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) :is([data-rhythm-song-art-modal],[data-rhythm-song-mv],[data-rhythm-song-lyric-full]) :is(button,a):focus-visible {
 outline:2px solid #fff;outline-offset:-3px;
}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-mv] {
 gap:8px;justify-items:center;align-content:center;
}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-mv] video {
 border:1px solid #6f5e97!important;border-top:2px solid #a893df!important;border-radius:0!important;
}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-mv]>div:last-child {margin:0;align-items:start;gap:4px;}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-mv]>div:last-child>b {font-size:18px;text-align:start;}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-mv-credit]{margin:0;color:#cebbe7;text-align:left;}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-mv-close]{margin:5px 0 0;min-height:44px;}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-lyric-full] {
 background-color:#11101b!important;
}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-lyric-full-box] {
 top:max(58px,calc(var(--mh-sa-top,0px) + 52px))!important;
 bottom:max(29px,calc(var(--mh-sa-bottom,0px) + 22px))!important;
 background:#06060b;border-block:1px solid #6f5e97;
}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-lyric-full]>p{
 color:#d2cde2;font-size:11px;letter-spacing:.03em;
}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-lyric-full-close]{top:max(6px,var(--mh-sa-top,0px))!important;padding-inline:12px;}
@container (max-width:710px) and (max-height:675px) {
 [data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-modal]>:is(img,[data-rhythm-song-art-pages]){height:min(35.5cqh,100cqw - 31px,250px);}
 [data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-pages]{--mh-art-page-h:min(35.5cqh - 15px,100cqw - 45px,235px);}
 [data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-modal]>div:last-child>b{font-size:17px;padding:7px 0 5px;}
 [data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-dots] p{font-size:9.5px;}
}
@container (orientation:landscape) and (min-width:540px){
 [data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-modal]>:is(img,[data-rhythm-song-art-pages]) {
   align-self:center;width:min(44cqw,88cqh);max-width:370px;height:min(88cqh,44cqw,370px);grid-column:1;grid-row:1;
 }
 [data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-pages]{--mh-art-page-h:min(88cqh - 15px,44cqw - 15px,355px);}
 [data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-modal]>div:last-child{
   align-self:center;grid-column:2;grid-row:1;border-top:2px solid #9982d7;
 }
 [data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-listen-actions]{grid-template-columns:minmax(0,1fr) max-content;align-items:center; }
 [data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-listen-options]{min-width:48px;}
 [data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-mv]{gap:16px;}
}
/* 見えている幕そのものが横長のときに2列。縦端末の🔄横にも同じ基準を渡せる。 */
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-modal]{--gallery-landscape-1:0px;}
@media (orientation:landscape) and (min-width:548px){
 [data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-modal]{grid-template-columns:minmax(0,370px) minmax(0,390px);column-gap:10px;}
}

[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-dots] [data-rhythm-lyric-card]{
  border:1px solid #9982d7;border-radius:8px;padding:0 6px;color:#fff;white-space:nowrap;
}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-modal]:has([data-rhythm-lyric-card]) [data-rhythm-listen-diff]:not([data-rhythm-listen-diff="SINGULARITY"]){min-width:44px}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-modal]:has([data-rhythm-lyric-card]) [data-rhythm-listen-diff] small{font-size:10px;letter-spacing:-.04em;white-space:nowrap}
[data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-modal]:has([data-rhythm-lyric-card]) :is([data-rhythm-listen-diff="NORMAL"],[data-rhythm-listen-diff="EXPERT"],[data-rhythm-listen-diff="MASTER"]){flex-grow:1.35}
@container (max-width:710px) {
 [data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-dots]:has([data-rhythm-lyric-card]){justify-content:center}
 [data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-dots]:has([data-rhythm-lyric-card]) p{display:none}
}
@container (max-width:350px) {
 [data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-modal]>div:last-child{padding-inline:9px;}
 [data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-listen-diffs]{gap:1px;}
}
@container (min-width:540px) and (max-width:690px) and (orientation:landscape){
 [data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-listen-diffs]{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));}
}
@container (orientation:portrait) and (max-height:620px) {
 [data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-modal]:has([data-rhythm-lyric-card]):has([data-rhythm-listen-diff="SINGULARITY"]) [data-rhythm-song-art-pages]{height:25cqh;--mh-art-page-h:calc(25cqh - 18px)}
 [data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-modal]:has([data-rhythm-lyric-card]) [data-rhythm-song-art-page] :is(button,img){height:100%;max-height:100%}
}
@media (orientation:landscape) and (min-width:548px) and (max-width:720px) {
 [data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-modal]:has([data-rhythm-lyric-card]){grid-template-columns:minmax(0,1fr) minmax(308px,58%);column-gap:10px}
 [data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-modal]:has([data-rhythm-lyric-card])>[data-rhythm-song-art-pages]{width:100%;height:auto;aspect-ratio:1;--mh-art-page-h:100%}
}
@container (orientation:landscape) and (min-width:540px) and (max-width:690px) {
 [data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-modal]:has([data-rhythm-lyric-card]) [data-rhythm-listen-diffs]{display:flex;flex-wrap:wrap}
 [data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-modal]:has([data-rhythm-lyric-card]):has([data-rhythm-listen-diff="SINGULARITY"]) [data-rhythm-listen-panel]{margin-top:0;padding-top:0}
 [data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-modal]:has([data-rhythm-lyric-card]):has([data-rhythm-listen-diff="SINGULARITY"]) [data-rhythm-listen-panel]>p:first-child{display:none}
 [data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-modal]:has([data-rhythm-lyric-card])>div:last-child>b{font-size:13px;padding-block:3px}
 [data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-modal]:has([data-rhythm-lyric-card])>div:last-child{padding:0 6px 3px}
}
@media (orientation:portrait){
 [data-mh-view-rotation="true"] [data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-art-modal]{grid-template-columns:minmax(0,370px) minmax(0,390px);column-gap:10px;}
 [data-mh-view-rotation="true"] [data-rhythm-song-select]:has(>style[data-rhythm-solo-gallery-skin]) [data-rhythm-song-mv]{flex-direction:row;gap:16px;}
}`;
// ===== 鑑賞専用のオプションの窓(2026-12-11 r1211-032 社長「モンビーの鑑賞でもオプション設定がほしい。鑑賞専用のオプションとして扱いたい」) =====
// 曲えらびの鑑賞の札(始める前)と、鑑賞中の操作の帯から開く。値は鑑賞専用のキー(mh_rhythm_view_options_v1)にだけ書き、演奏の設定は変えない。
// 項目は社長が選んだ4つのまとまり: ①ノーツの速さ ②画面の表示 ③音 ④見た目。変えるとその場で保存する(onChange)。
//   mv … MV鑑賞の曲か(明るさの注に使う)・onCopyPlay … 演奏の設定を写し直す(押すと確かめてから)
const RHYTHM_VIEW_BRIGHT_CHOICES=Object.freeze([['AUTO','100%'],['70','70%'],['40','40%']]);
const RhythmViewOptionsSheet=({value,onChange,onClose,onCopyPlay=null,closeLabel='閉じる'})=>{
  const v=value||DEFAULT_RHYTHM_SETTINGS;
  const [askCopy,setAskCopy]=useState(false);
  const set=(key,next)=>onChange({...v,[key]:next});
  const setFx=(key,next)=>{const fx={...(v.fx||{})};if(next==='AUTO')delete fx[key];else fx[key]=next;onChange({...v,fx});};
  const bright=(v.fx&&['70','40'].includes(v.fx.stageBright))?v.fx.stageBright:'AUTO';
  const head='mt-3 mb-1 text-[16px] font-black text-cyan-100 first:mt-0';
  const sub='text-[11px] font-bold text-slate-400';
  const lamps='grid grid-cols-2 gap-2';
  // 数値: 「−粗」「−細」大きな数字「＋細」「＋粗」(演奏のオプションと同じ形・44px)
  const num=(key,label,min,max,step,fine,coarse,{decimals=0,suffix=''}={})=>{
    const cur=Number(v[key]);const show=`${decimals?cur.toFixed(decimals):cur}${suffix}`;
    const sign=a=>`${a>0?'+':'−'}${decimals?Math.abs(a).toFixed(decimals):Math.abs(a)}`;
    const b=a=><button type="button" data-rhythm-view-nudge={`${key}${a>0?'+':''}${a}`} aria-label={`${label}を${sign(a)}`} disabled={a<0?cur<=min:cur>=max}
      onClick={()=>set(key,rhythmNudgeOptionValue(cur,min,max,step,a))}
      className="min-h-[44px] min-w-0 whitespace-nowrap rounded-xl border border-[#55618a] bg-[#2a3350] px-0.5 text-[13px] font-black tabular-nums text-slate-100 shadow-[0_2px_0_#0c1020] active:translate-y-[2px] active:shadow-none disabled:opacity-35">{sign(a)}</button>;
    return <div data-rhythm-view-num={key} className="py-1.5">
      <p className="mb-1 text-[13px] font-black text-slate-100">{label}</p>
      <div className="grid grid-cols-[1fr_1fr_minmax(56px,1.3fr)_1fr_1fr] items-center gap-1">
        {b(-coarse)}{b(-fine)}
        <output className="min-h-[44px] whitespace-nowrap rounded-xl border border-amber-300/50 bg-slate-950 text-center text-[16px] font-black leading-[42px] tabular-nums text-amber-200 min-[360px]:text-[20px]">{show}</output>
        {b(fine)}{b(coarse)}
      </div>
    </div>;
  };
  // 演奏の設定と同じ物は、同じ名前で出す(新しい見た目では 42-refresh-f-options.jsx の名前)
  const nameOf=label=>homeRefreshOn()?({'描画方式':'道の形','視点演出':'カメラの動き'})[label]||label:label;
  const lamp=(key,label,enabled=v[key]!==false)=><LampToggle data-rhythm-view-lamp={key} on={enabled} onChange={on=>set(key,on)} label={nameOf(label)}/>;
  const seg=(key,label,items,pick=null,put=null)=><div data-rhythm-view-seg={key} className="py-1.5">
    <p className="mb-1 text-[13px] font-black text-slate-100">{nameOf(label)}</p>
    {/* 4つまでは1段、それより多いときは4つずつの段に折る(320幅でも字が切れない) */}
    <div className={`grid gap-1 ${items.length===3?'grid-cols-3':items.length===2?'grid-cols-2':'grid-cols-4'}`}>
      {items.map(([id,text])=>{const on=(pick!=null?pick:v[key])===id;
        return <button type="button" key={id} data-rhythm-view-choice={`${key}:${id}`} aria-pressed={on} onClick={()=>put?put(id):set(key,id)}
          className={`min-h-[44px] min-w-0 rounded-xl border px-0.5 text-[11px] font-black leading-tight ${on?'border-[#fde047] bg-[#151b30] text-[#fde047] shadow-[inset_0_3px_0_rgba(0,0,0,.45)]':'border-[#55618a] bg-[#2a3350] text-slate-100 shadow-[0_2px_0_#0c1020] active:translate-y-[2px] active:shadow-none'}`}
          style={JA_WRAP_STYLE}>{jaWrap(text)}</button>;})}
    </div>
  </div>;
  const stageChoices=rhythmStageChoices();
  const footer=<>
    {typeof onCopyPlay==='function'&&<ModalSheetButton data-rhythm-view-copy onClick={()=>setAskCopy(true)}>演奏から写す</ModalSheetButton>}
    <ModalSheetButton back kind="go" data-rhythm-view-close onClick={onClose}>{closeLabel}</ModalSheetButton>
  </>;
  return <ModalSheet title="鑑賞のオプション" onClose={onClose} footer={footer} zIndex={MODAL_Z.dialog+5} dataProps={{'data-rhythm-view-options':''}}>
    <p className={sub} style={JA_WRAP_STYLE}>{jaWrap('鑑賞だけに効きます(演奏とは別)')}</p>
    <h4 className={head}>ノーツの速さ</h4>
    {num('noteSpeed','速さ',RHYTHM_NOTE_SPEED_MIN,RHYTHM_NOTE_SPEED_MAX,RHYTHM_NOTE_SPEED_STEP,.1,1,{decimals:1})}
    <h4 className={head}>画面の表示</h4>
    <div className={lamps}>
      {lamp('judgmentTextDisplay','判定の文字')}{lamp('fastSlowDisplay','FAST・SLOW')}
      {lamp('comboDisplay','コンボ数')}{lamp('viewSongTitle','曲名')}
      {/* 歌詞(r1211-033)。歌詞のある曲だけ出る */}
      {lamp('lyricsDisplay','歌詞')}
    </div>
    <h4 className={head}>音</h4>
    {num('bgmVolume','曲の音量',0,RHYTHM_VOLUME_MAX,1,1,10,{suffix:'%'})}
    <div className="py-1.5">{lamp('noteSeEnabled','叩く音')}</div>
    {v.noteSeEnabled!==false&&num('noteSeVolume','叩く音の音量',0,RHYTHM_NOTE_SE_VOLUME_MAX,1,1,10,{suffix:'%'})}
    <h4 className={head}>見た目</h4>
    {seg('laneStyle','描画方式',RHYTHM_LANE_STYLE_CHOICES)}
    <p className={sub} style={JA_WRAP_STYLE}>{jaWrap('「月蝕」は、空中ノーツのある譜面で、長いスライドに合わせて道が傾きます。空中ノーツのない譜面と CHAIN SLIDE では動きません。傾きを止めるときは「月蝕（固定）」を選んでください。')}</p>
    {rhythmSingularityOptionNote()&&<p data-rhythm-view-singularity className={`${sub} mt-1`} style={JA_WRAP_STYLE}>{jaWrap(rhythmSingularityOptionNote())}</p>}
    {v.laneStyle!=='CLASSIC'&&<div className="py-1.5">
      {lamp('eclipseView','視点演出',v.eclipseView===true)}
      <p className={sub} style={JA_WRAP_STYLE}>{jaWrap('道を見る高さや奥の向きが変わります。「月蝕（固定）」でも使えます。')}</p>
    </div>}
    {seg('stageTheme','背景の絵',stageChoices,stageChoices.some(([id])=>id===v.stageTheme)?v.stageTheme:'NONE')}
    {seg('notePalette','ノーツの色',RHYTHM_NOTE_PALETTE_CHOICES)}
    {seg('noteShape','ノーツの形',RHYTHM_NOTE_SHAPE_CHOICES)}
    {num('noteSize','ノーツの大きさ',80,120,5,5,10,{suffix:'%'})}
    {seg('laneGlow','レーンの光',RHYTHM_LANE_GLOW_LABELS)}
    {seg('stageEffect','背景の演出',RHYTHM_STAGE_EFFECT_LABELS)}
    {seg('stageBright','背景・MVの明るさ',RHYTHM_VIEW_BRIGHT_CHOICES,bright,id=>setFx('stageBright',id))}
    <p className={`${sub} mt-1`} style={JA_WRAP_STYLE}>{jaWrap('MV鑑賞では明るさだけ効きます')}</p>
    {askCopy&&<ModalSheet title="演奏の設定を写しますか" onClose={()=>setAskCopy(false)} zIndex={MODAL_Z.dialog+6}
      footer={<><ModalSheetButton back onClick={()=>setAskCopy(false)}>キャンセル</ModalSheetButton><ModalSheetButton kind="go" data-rhythm-view-copy-ok onClick={()=>{setAskCopy(false);onCopyPlay();}}>写す</ModalSheetButton></>}>
      <p className="text-[13px] font-bold text-slate-100" style={JA_WRAP_STYLE}>{jaWrap('鑑賞のオプションを、いまの演奏の設定に合わせ直します')}</p>
    </ModalSheet>}
  </ModalSheet>;
};
const RHYTHM_OPTION_TABS=Object.freeze([['live','演奏'],['display','表示'],['volume','音'],['system','軽さ・演出']]);
// ソロの曲選びから開いたオプションだけ。台座と操作部を分け、設定の処理は共用。
const RHYTHM_SOLO_OPTIONS_DECK=`/* ソロのオプション専用。ゲームの同じ入力を、調整卓・表示一覧・音量卓・演出ストリップに組み直す。 */
main[data-rhythm-options][data-monbeat-solo-options] {
  --deck-bg:#0c0d16;
  --deck-panel:#181525;
  --deck-key:#232035;
  --deck-rail:#43405a;
  --deck-edge:#6b6480;
  --deck-white:#efebfa;
  --deck-gray:#bab4cd;
  --deck-active:#9de4ec;
  --deck-active-bg:#183440;
  --deck-glass:#0a1823;
  --deck-grid:#264252;
  background:var(--deck-bg);
  color:var(--deck-white);
}
main[data-monbeat-solo-options] [data-rhythm-options-bar] {
  background:#12111d;
  border-color:#4f4565;
  box-shadow:0 2px #080910;
}
main[data-monbeat-solo-options] [data-rhythm-options-bar]>header {
  position:relative;
  isolation:isolate;
  gap:8px;
}
main[data-monbeat-solo-options] [data-rhythm-options-bar]>header::before {
  content:"";position:absolute;z-index:-1;pointer-events:none;inset:10px 12px 8px;
  background:repeating-linear-gradient(126deg,transparent 0 12px,#5d467b26 12px 14px);
  mask-image:linear-gradient(90deg,transparent 24%,#000);
}
main[data-monbeat-solo-options] [data-rhythm-options-bar] h2 { color:var(--deck-white);letter-spacing:.02em; }
main[data-monbeat-solo-options] [data-rhythm-options-bar] [aria-label="戻る"] {
  border-radius:3px;color:#d0c6e4;box-shadow:inset 0 0 0 1px #433a58;
}
main[data-monbeat-solo-options] [data-rhythm-options-bar]>header .mhg-plate { margin-left:auto; }
main[data-monbeat-solo-options] [data-rhythm-options-tabs] { gap:0; }
main[data-monbeat-solo-options] [data-rhythm-options-tab] {
  border-radius:0;border-width:0 0 2px;border-color:#4b415a;
  background:#1b1727;color:#bdb2cf;text-align:center;
}
main[data-monbeat-solo-options] [data-rhythm-options-tab][aria-pressed="true"] {
  border-color:var(--deck-active);
  background:#202b3c;color:#d1f7fc;
}
main[data-monbeat-solo-options] [data-rhythm-options-tab][aria-pressed="true"]>span { display:none; }
main[data-monbeat-solo-options] [data-rhythm-options-tab]:focus-visible {
  outline-offset:-3px;
}
main[data-monbeat-solo-options] [data-rhythm-options-scroll] {
  background:repeating-linear-gradient(90deg,#12101c 0 2px,#0e0d18 2px 4px,#0b0c15 4px calc(100% - 4px),#0e0d18 calc(100% - 4px) calc(100% - 2px),#12101c calc(100% - 2px));
}
main[data-monbeat-solo-options] [data-rhythm-options-panel] {
  display:flex;flex-direction:column;gap:14px;
}
main[data-monbeat-solo-options] [data-rhythm-options-panel] > * {
  margin-block:0 !important;
}
main[data-monbeat-solo-options] [data-rhythm-options-group] {
  border:0;border-radius:0;box-shadow:none;background:transparent;
  padding:0;
}
main[data-monbeat-solo-options] [data-rhythm-options-group] > h3 {
  border-block-end:1px solid var(--deck-rail);padding:5px 2px 7px;color:#d3c6e1;
  font-size:14px;line-height:1.25;
}
main[data-monbeat-solo-options] [data-rhythm-options-group] > div { margin-block-start:0; }
main[data-monbeat-solo-options] [data-rhythm-option-field] {
  border-radius:0;border-width:0;background:none;padding-inline:0;
  border-color:#363047;
}
main[data-monbeat-solo-options] [data-rhythm-option-title] { color:var(--deck-white); }
main[data-monbeat-solo-options] [data-rhythm-option-title]+small,
main[data-monbeat-solo-options] [data-rhythm-option-stepper-label] small:last-child,
main[data-monbeat-solo-options] [data-rhythm-option-onoff] small { color:var(--deck-gray); }
main[data-monbeat-solo-options] [data-rhythm-option-help] {
  background:#171326;color:#d8c8e7;border-radius:3px;box-shadow:inset 2px 0 #735c8c;
}
main[data-monbeat-solo-options] [data-rhythm-option-choice-hint] { color:#b3cce0; }
main[data-monbeat-solo-options] [data-rhythm-option-stepper] output {
  background:#10121e;color:#d0f7fa;border-radius:2px;border-color:#465a6c;
  box-shadow:inset 0 -2px #172d3b;
}
main[data-monbeat-solo-options] :is([data-rhythm-option-choice],[data-rhythm-option-nudge],.mhg-chip) {
  border-color:#514660;background:var(--deck-key);color:#eae3f6;
  border-radius:3px;box-shadow:inset 0 1px #ac9bc027,inset 0 -2px #131021;
}
main[data-monbeat-solo-options] [data-rhythm-option-segments] > div:first-child {
  border-color:#504860;border-radius:3px;
}
main[data-monbeat-solo-options] [data-rhythm-option-choice] { border-radius:0; }
main[data-monbeat-solo-options] [data-rhythm-option-choice][aria-pressed="true"] {
  color:#d5faff;background:#17303c;box-shadow:inset 0 -2px var(--deck-active);
}
main[data-monbeat-solo-options] [data-rhythm-option-nudge]:disabled { opacity:.5; }
main[data-monbeat-solo-options] [data-rhythm-option-nudge]:not(:disabled):active { box-shadow:inset 0 -1px #131021; }
main[data-monbeat-solo-options] [data-rhythm-option-slider] { border-color:#516175; }
@supports (background-image:linear-gradient(90deg,#fff calc(attr(value type(<number>),0) * 1%),#000 0)) {
  main[data-monbeat-solo-options] [data-rhythm-option-slider] {
    --op-progress:calc((attr(value type(<number>), 0) - attr(min type(<number>), 0)) / (attr(max type(<number>), 1) - attr(min type(<number>), 0)) * 100%);
    background-image:linear-gradient(90deg,#5abccf var(--op-progress),#292336 var(--op-progress)) !important;
  }
  main[data-monbeat-solo-options] [data-rhythm-option-slider]::-webkit-slider-thumb { background-color:#ace9ef;border-color:#487d91;box-shadow:0 1px #12091e; }
  main[data-monbeat-solo-options] [data-rhythm-option-slider]::-moz-range-thumb { background-color:#ace9ef;border-color:#487d91;box-shadow:0 1px #12091e; }
}
main[data-monbeat-solo-options] [data-rhythm-option-field][data-rhythm-option-kind="lamp"] [data-rhythm-option-onoff] {
  padding-inline:3px 12px;background:transparent;border:0;border-radius:2px;
  box-shadow:none;color:var(--deck-white);
}
main[data-monbeat-solo-options] [data-rhythm-option-onoff] {
  background:#231d32;border-color:#504463;border-radius:3px;
  box-shadow:inset 0 -2px #13101b;
}
main[data-monbeat-solo-options] [data-rhythm-option-onoff][aria-checked="true"] {
  background:#1a2634;border-color:#4b7182;box-shadow:inset 0 -2px #122333;
}
main[data-monbeat-solo-options] .mhg-lamp-dot {
  order:2;position:relative;border-radius:999px;width:36px;height:17px;
  background:#29233a;box-shadow:inset 0 0 0 1px #625475;
}
main[data-monbeat-solo-options] .mhg-lamp-dot::after {
  content:"";position:absolute;top:4px;left:4px;width:9px;height:9px;border-radius:50%;background:#9d8eb4;
}
main[data-monbeat-solo-options] [data-rhythm-option-onoff].mhg-tag.lamp[aria-pressed="true"] > .mhg-lamp-dot {
  background:#173441;box-shadow:inset 0 0 0 1px #6cabb9;
}
main[data-monbeat-solo-options] [aria-checked="true"] > .mhg-lamp-dot::after {
  background:#adf1f5;left:auto;right:4px;
}
main[data-monbeat-solo-options] [data-rhythm-options-actions] {
  background:#141220;border-color:#544763;box-shadow:0 -3px #090910a6;
}
main[data-monbeat-solo-options] .mhg-plate.thin:not(:disabled) {
  --pl-face:#282135;--pl-face2:#201a2d;--pl-edge:#5d4f73;--pl-under:#090911;--pl-ink:#eee7f8;
  border-radius:3px;
}
main[data-monbeat-solo-options] .mhg-plate.thin::before { display:none; }
main[data-monbeat-solo-options] [data-rhythm-options-save][data-dirty="true"] {
  --pl-face:#1b3846;--pl-face2:#142b39;--pl-edge:#91d7df;--pl-under:#07131b;--pl-ink:#e5fbfd;
  border-radius:3px;
}
main[data-monbeat-solo-options] [data-rhythm-options-save][data-dirty="false"] { --pl-ink:#bbb0ce; }
main[data-monbeat-solo-options] [data-rhythm-options-leave] { background:#090811dc; }
main[data-monbeat-solo-options] [data-rhythm-options-leave] > div {
  background:#211a2d;border-color:#756887;border-radius:4px;box-shadow:0 5px #0b0712;
}
main[data-monbeat-solo-options] [data-rhythm-options-leave-save] { border-radius:3px;background:#1b3b48;color:#d2fbff;box-shadow:inset 0 0 0 1px #93d6e2; }
main[data-monbeat-solo-options] [data-rhythm-options-leave-discard] { border-radius:3px;color:#ede4f7;background:#292138;border-color:#685a83; }
main[data-monbeat-solo-options] :is(button,input):focus-visible { outline:2px solid #c4f6ff;outline-offset:-3px; }

/* 演奏：速さの実値を計器の主役に。残りの調整は隣または下にまとめる。 */
main[data-monbeat-solo-options] [data-rhythm-options-panel="live"] [data-rhythm-options-group="よく触る設定"] {
  position:relative; background:#171423;border:1px solid #5a4b70;border-radius:8px 8px 3px 3px;
}
main[data-monbeat-solo-options] [data-rhythm-options-panel="live"] [data-rhythm-options-group="よく触る設定"] > h3 {
  color:#c3dbe7;margin:0;padding:10px 12px 8px;border-bottom:0;
}
main[data-monbeat-solo-options] [data-rhythm-options-panel="live"] [data-rhythm-option-field]:has([data-rhythm-option-stepper="noteSpeed"]) {
  position:relative;
  padding:8px 12px 10px;
  background:#121e2e;
  border-block:1px solid #4a667c;
  box-shadow:inset 0 1px #344f68,inset 0 -1px #060e1b;
}
main[data-monbeat-solo-options] [data-rhythm-options-panel="live"] [data-rhythm-option-field]:has([data-rhythm-option-stepper="noteSpeed"])::before {
  content:"";display:block;position:absolute;inset:0 auto 0 0;width:3px;background:#7fcdd8;pointer-events:none;
}
main[data-monbeat-solo-options] [data-rhythm-options-panel="live"] [data-rhythm-option-field]:has([data-rhythm-option-stepper="noteSpeed"]) [data-rhythm-option-title] {
  color:#e8f7fa;font-size:15px;line-height:1.25;
}
main[data-monbeat-solo-options] [data-rhythm-option-stepper="noteSpeed"] > div:has(>output) {
  display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-template-rows:auto auto;gap:5px;
}
main[data-monbeat-solo-options] [data-rhythm-option-stepper="noteSpeed"] output {
  position:relative;grid-column:1/-1;grid-row:1;isolation:isolate;
  text-align:left;padding:2px max(14px,5%);font-size:40px;line-height:1.16;min-height:0;
  letter-spacing:.05em;overflow:hidden;color:#d8faff;
  background:var(--deck-glass);border:1px solid #506d85;
  text-shadow:0 2px #070c17;
}
main[data-monbeat-solo-options] [data-rhythm-option-stepper="noteSpeed"] output::before {
  content:"";position:absolute;z-index:-1;inset:0 0 0 min(42%,140px);
  background:
    linear-gradient(90deg,#0a1823,transparent 13%,transparent 90%,#0a1823),
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='208' height='56' viewBox='0 0 208 56'%3E%3Cpath fill='none' stroke='%23264359' d='M0 14h208m0 14H0m0 14h208M26 0v56M52 0v56M78 0v56M104 0v56M130 0v56M156 0v56M182 0v56'/%3E%3Cpath fill='none' stroke='%2330528e' stroke-width='2' d='M0 45h13l7-5h18l6-7 7 5h22l11-17h9l11 20h19l9-17h10l7 9h16l10-15h13l6-11h14'/%3E%3Cpath fill='none' stroke='%237eb6cb' d='M0 41h16l6-4h17l6-7 7 5h23l11-17h7l11 20h20l9-17h10l7 9h16l10-15h12l6-11h14'/%3E%3C/svg%3E") right center / 100% 100% no-repeat;
  pointer-events:none;
}
main[data-monbeat-solo-options] [data-rhythm-option-stepper="noteSpeed"] [data-rhythm-option-nudge] { grid-row:2; }
main[data-monbeat-solo-options] [data-rhythm-option-stepper="noteSpeed"] [data-rhythm-option-nudge]:nth-child(1),
main[data-monbeat-solo-options] [data-rhythm-option-stepper="noteSpeed"] [data-rhythm-option-nudge]:nth-child(5) {
  background:#1c2e43;border-color:#546e87;
}
main[data-monbeat-solo-options] [data-rhythm-options-panel="live"] [data-rhythm-options-group="よく触る設定"] > div > [data-rhythm-option-field]:not(:has([data-rhythm-option-stepper="noteSpeed"])) {
  padding-inline:10px;
}
main[data-monbeat-solo-options] [data-rhythm-options-panel="live"] [data-rhythm-options-group="よく触る設定"] > div:has(> [class*="bg-slate-950"]) {
  grid-template-columns:minmax(0,1.28fr) minmax(0,1fr) minmax(0,1fr);gap:8px;
  padding:7px;
}
main[data-monbeat-solo-options] [data-rhythm-options-panel="live"] [data-rhythm-options-group="よく触る設定"] > div:has(> [class*="bg-slate-950"]) [data-rhythm-option-field]:not(:has([data-rhythm-option-stepper="noteSpeed"])) {
  background:#1d172c;border:1px solid #382d49;padding:7px;
}

/* 表示：長い一覧は設定名を左、大小を変えず操作の形を右へ。 */
main[data-monbeat-solo-options] [data-rhythm-options-panel="display"] [data-rhythm-options-group] > div {
  padding-inline:3px;
}
main[data-monbeat-solo-options] [data-rhythm-options-panel="display"] [data-rhythm-options-group="よく触る設定"] {
  background:#171522;border:1px solid #49405c;border-radius:3px;
  padding-inline:9px;
}
main[data-monbeat-solo-options] [data-rhythm-options-panel="display"] [data-rhythm-options-group="よく触る設定"] > div:not([class*="grid-cols-3"]) {
  grid-template-columns:repeat(2,minmax(0,1fr));column-gap:10px;
}
main[data-monbeat-solo-options] [data-rhythm-options-panel="display"] [data-rhythm-options-group="よく触る設定"] > div:not([class*="grid-cols-3"]) > [data-rhythm-option-field]:last-child { grid-column:1/-1; }
main[data-monbeat-solo-options] [data-rhythm-options-panel="display"] [data-rhythm-options-group="よく触る設定"] > div > [data-rhythm-option-field] {
  min-width:0;
}

/* 音：BGMとタップ音の2系統が横で見比べられるミキサー。長い補足は実際の説明のまま。 */
main[data-monbeat-solo-options] [data-rhythm-options-panel="volume"] [data-rhythm-options-group="よく触る設定"] > div {
  display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:start;gap:8px;
}
main[data-monbeat-solo-options] [data-rhythm-options-panel="volume"] [data-rhythm-options-group="よく触る設定"] > div > [data-rhythm-option-field] {
  padding:7px 8px 10px;min-width:0;background:#1b1c2b;border:1px solid #51546d;border-top:2px solid #78bbd1;
}
main[data-monbeat-solo-options] [data-rhythm-options-panel="volume"] [data-rhythm-options-group="よく触る設定"] > div > [data-rhythm-option-field]:nth-child(2) {
  border-top-color:#9a8bc5;
}
main[data-monbeat-solo-options] [data-rhythm-options-panel="volume"] [data-rhythm-options-group="よく触る設定"] > div > [data-rhythm-option-field] > div:first-child {
  min-height:32px;
}
main[data-monbeat-solo-options] [data-rhythm-options-panel="volume"] [data-rhythm-volume-previews] { grid-column:1/-1; }
main[data-monbeat-solo-options] [data-rhythm-options-panel="volume"] :is([data-rhythm-option-stepper="bgmVolume"],[data-rhythm-option-stepper="noteSeVolume"]) > div:has(>output) {
  grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;
}
main[data-monbeat-solo-options] [data-rhythm-options-panel="volume"] :is([data-rhythm-option-stepper="bgmVolume"],[data-rhythm-option-stepper="noteSeVolume"]) output {
  grid-area:1 / 1 / 2 / -1;
  font-size:31px;line-height:1.4;
  background:repeating-linear-gradient(0deg,#101826 0 3px,#142232 3px 4px);
}
main[data-monbeat-solo-options] [data-rhythm-options-panel="volume"] :is([data-rhythm-option-stepper="bgmVolume"],[data-rhythm-option-stepper="noteSeVolume"]) button:nth-child(1) { grid-area:2/1; }
main[data-monbeat-solo-options] [data-rhythm-options-panel="volume"] :is([data-rhythm-option-stepper="bgmVolume"],[data-rhythm-option-stepper="noteSeVolume"]) button:nth-child(5) { grid-area:3/2; }
main[data-monbeat-solo-options] [data-rhythm-options-panel="volume"] :is([data-rhythm-option-stepper="bgmVolume"],[data-rhythm-option-stepper="noteSeVolume"]) button:nth-child(2) { grid-area:2/2; }
main[data-monbeat-solo-options] [data-rhythm-options-panel="volume"] :is([data-rhythm-option-stepper="bgmVolume"],[data-rhythm-option-stepper="noteSeVolume"]) button:nth-child(4) { grid-area:3/1; }

/* 軽さ・演出：既存の演奏見本を映写フィルムの大きなコマに。選択以外の絵はそのまま。 */
main[data-monbeat-solo-options] [data-rhythm-options-panel="system"] [data-rhythm-look-presets] > div:first-child {
  grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;
}
main[data-monbeat-solo-options] [data-rhythm-look-preset] {
  border-radius:3px;background:#211a2f;color:#ded0eb;border-color:#544366;position:relative;
}
main[data-monbeat-solo-options] [data-rhythm-look-preset] img {
  aspect-ratio:1.8;object-fit:cover;object-position:center 61%;
  box-shadow:0 1px #443752;
}
main[data-monbeat-solo-options] [data-rhythm-look-preset][aria-pressed="true"] {
  background:#1d3443;border-color:#87d4de;color:#d4faff;
  box-shadow:inset 3px 0 #87d4de;
}
main[data-monbeat-solo-options] [data-rhythm-look-preset][aria-pressed="true"]::after {
  content:"";position:absolute;top:4px;right:4px;width:6px;height:6px;border-radius:50%;background:#a9f7fa;
}
main[data-monbeat-solo-options] [data-rhythm-options-panel="system"] [data-rhythm-options-group="まとめて決める"] {
  border-bottom:1px solid #473753;
}
main[data-monbeat-solo-options] [data-rhythm-options-panel="system"] [data-rhythm-options-group="まとめて決める"] > div:has([class*="bg-slate-950"]) {
  padding:0 6px;
}

/* 見え方の切替はゲームが組んだ横向き用の行を基準にする。強制回転も同じ条件。 */
main[data-monbeat-solo-options] [data-rhythm-options-bar]:has(nav.flex-1) [data-rhythm-options-tabs] { gap:4px; }
main[data-monbeat-solo-options] [data-rhythm-options-bar]:has(nav.flex-1) [data-rhythm-options-tab] { min-height:42px; }
main[data-monbeat-solo-options] [data-rhythm-options-panel]:has([class*="grid-cols-3"]) [data-rhythm-options-group] > div > [data-rhythm-option-field] { min-width:0; }
main[data-monbeat-solo-options] [data-rhythm-options-panel="volume"] [data-rhythm-options-group="よく触る設定"] > div:has(> [class*="bg-slate-950"]) {
  align-items:center;grid-template-columns:1fr 1fr minmax(150px,.72fr);
}
main[data-monbeat-solo-options] [data-rhythm-options-panel="volume"] [data-rhythm-options-group="よく触る設定"] > div:has(> [class*="bg-slate-950"]) > [data-rhythm-volume-previews] {
  grid-column:3;grid-template-columns:1fr;
}
main[data-monbeat-solo-options] [data-rhythm-options-panel="volume"] [data-rhythm-options-group="よく触る設定"] > div:has(> [class*="bg-slate-950"]) :is([data-rhythm-option-stepper="bgmVolume"],[data-rhythm-option-stepper="noteSeVolume"]) > div:has(>output) {
  grid-template-columns:repeat(4,minmax(0,1fr));
}
main[data-monbeat-solo-options] [data-rhythm-options-panel="volume"] [data-rhythm-options-group="よく触る設定"] > div:has(> [class*="bg-slate-950"]) :is([data-rhythm-option-stepper="bgmVolume"],[data-rhythm-option-stepper="noteSeVolume"]) button { grid-area:2/auto; }
main[data-monbeat-solo-options] [data-rhythm-options-panel="system"] [class*="grid-cols-3"] [data-rhythm-look-presets] > div:first-child {
  grid-template-columns:repeat(4,minmax(0,1fr));
}
@media (max-width:355px) {
  [data-mh-view-rotation="false"] main[data-monbeat-solo-options] [data-rhythm-options-bar] h2 { font-size:19px; letter-spacing:0; }
  main[data-monbeat-solo-options] [data-rhythm-options-panel="display"] [data-rhythm-options-group="よく触る設定"] > div:not([class*="grid-cols-3"]) { grid-template-columns:1fr; }
}`;
const RHYTHM_SOLO_OPTIONS_CONTROLS=`/* ソロのオプションV2に重ねる。レイアウト、クリック面積、文言、選択や保存の処理は変えない。 */
main[data-rhythm-options][data-monbeat-solo-options] {
  --opt-key:#8df7ff;
  --opt-ink:#11182a;
  --opt-silk:#ccc6de;
  --opt-rail:#5c5b76;
  --opt-deep:#121627;
  --opt-steel:#1d2339;
  --opt-key-bed:#0e1724;
}
/* 印刷ラベル。戻る・見本・説明は、主操作のように箱で囲まない。 */
main[data-monbeat-solo-options] [data-rhythm-options-bar] [aria-label="戻る"],
main[data-monbeat-solo-options] [data-rhythm-option-preview-open].mhg-plate.thin,
main[data-monbeat-solo-options] [data-rhythm-option-help-open].mhg-chip,
main[data-monbeat-solo-options] [data-rhythm-options-actions] button:not([data-rhythm-options-save]).mhg-plate.thin {
  background:transparent;
  border-color:transparent;
  border-radius:0;
  color:var(--opt-silk);
  box-shadow:none;
}
main[data-monbeat-solo-options] [data-rhythm-options-bar] [aria-label="戻る"] { border-inline-end-color:var(--opt-rail); }
main[data-monbeat-solo-options] [data-rhythm-option-preview-open].mhg-plate.thin {
  border-bottom-color:#7c85a7;color:#e0e7fa;
}
main[data-monbeat-solo-options] :is([data-rhythm-option-preview-open],[data-rhythm-calibrator-open])>span {
  filter:saturate(0);
}
main[data-monbeat-solo-options] [data-rhythm-option-help-open].mhg-chip > span {
  text-decoration:underline solid #757192;text-underline-offset:.24em;
}
main[data-monbeat-solo-options] [data-rhythm-option-help-open].mhg-chip[aria-expanded="true"] {
  color:var(--opt-key);box-shadow:inset 0 -1px #687f9b;
}
main[data-monbeat-solo-options] [data-rhythm-options-tab] {
  background:transparent;box-shadow:none;color:var(--opt-silk);
  border-radius:0;border-bottom-color:#45485f;
}
main[data-monbeat-solo-options] [data-rhythm-options-tab][aria-pressed="true"] {
  background:transparent;color:#dcfaff;
  border-bottom-color:var(--opt-key);
}
main[data-monbeat-solo-options] [data-rhythm-options-actions] button:not([data-rhythm-options-save]).mhg-plate.thin {
  color:#d3cbe1;border-bottom-color:#706980;
}
/* 数値は一つの操作台。手前の粗調整は削り出したキー、細調整は刻印。 */
main[data-monbeat-solo-options] [data-rhythm-option-stepper] > div:has(>output) {
  background:var(--opt-key-bed);
  box-shadow:inset 0 -1px #464e65;
}
main[data-monbeat-solo-options] [data-rhythm-option-stepper] output {
  border-color:#526c85;border-radius:0;box-shadow:inset 0 -1px #28435a;
}
main[data-monbeat-solo-options] [data-rhythm-option-stepper] [data-rhythm-option-nudge] {
  isolation:isolate;position:relative;
  border-color:transparent;background:transparent;
  border-radius:0;color:#e5edf7;box-shadow:inset 0 -1px #6a718c;
}
main[data-monbeat-solo-options] [data-rhythm-option-stepper] [data-rhythm-option-nudge]:is(:nth-child(1),:nth-child(5)) {
  background:transparent;border-color:transparent;box-shadow:none;
}
main[data-monbeat-solo-options] [data-rhythm-option-stepper] [data-rhythm-option-nudge]:is(:nth-child(1),:nth-child(5))::before {
  content:"";position:absolute;inset:1px;z-index:-1;pointer-events:none;
  background:var(--opt-steel);box-shadow:inset 0 1px #5a6682,inset 0 -3px #394969;
  clip-path:polygon(0 0,calc(100% - 7px) 0,100% 7px,100% 100%,0 100%);
}
main[data-monbeat-solo-options] [data-rhythm-option-stepper] [data-rhythm-option-nudge]:nth-child(1)::before {
  clip-path:polygon(7px 0,100% 0,100% 100%,0 100%,0 7px);
}
main[data-monbeat-solo-options] [data-rhythm-option-stepper] [data-rhythm-option-nudge]:enabled:active::before {
  box-shadow:inset 0 1px #5a6682,inset 0 -1px #394969;
  background:#23334b;
}
main[data-monbeat-solo-options] [data-rhythm-option-stepper] [data-rhythm-option-nudge]:disabled { color:#a4a7b8; }
@supports (background-image:linear-gradient(90deg,#fff calc(attr(value type(<number>),0) * 1%),#000 0)) {
  main[data-monbeat-solo-options] [data-rhythm-option-slider] {
    border-radius:1px;
    background-image:linear-gradient(90deg,#4b99b8 var(--op-progress),#222a3c var(--op-progress)) !important;
  }
  main[data-monbeat-solo-options] [data-rhythm-option-slider]::-webkit-slider-thumb {
    border-radius:2px;background:#a9eef4;border-color:#527189;
    box-shadow:inset 0 -3px #558bad;
  }
  main[data-monbeat-solo-options] [data-rhythm-option-slider]::-moz-range-thumb {
    border-radius:2px;background:#a9eef4;border-color:#527189;
    box-shadow:inset 0 -3px #558bad;
  }
}
/* 設定の選択は一列の札。切替は端に寄せた小型のスライドスイッチ。 */
main[data-monbeat-solo-options] [data-rhythm-option-segments] > div:first-child {
  border-radius:0;border-color:#54566f;
}
main[data-monbeat-solo-options] [data-rhythm-option-choice] {
  background:transparent;border-color:#50536b;box-shadow:none;color:#d4cade;
}
main[data-monbeat-solo-options] [data-rhythm-option-choice][aria-pressed="true"] {
  background:#192b3c;color:#edf9fb;box-shadow:inset 0 -2px var(--opt-key);
}
main[data-monbeat-solo-options] :is([data-rhythm-option-onoff],[data-rhythm-option-onoff][aria-checked="true"]) {
  background:transparent;border-radius:0;border-color:transparent;
  border-bottom-color:#4c5069;box-shadow:none;
}
main[data-monbeat-solo-options] [data-rhythm-option-onoff].mhg-tag.lamp > .mhg-lamp-dot,
main[data-monbeat-solo-options] [data-rhythm-option-onoff].mhg-tag.lamp[aria-pressed="true"] > .mhg-lamp-dot {
  border-radius:2px;box-shadow:inset 0 0 0 1px #70708a, inset 0 2px #0a101b;
  background:#191c29;
}
main[data-monbeat-solo-options] [data-rhythm-option-onoff].mhg-tag.lamp > .mhg-lamp-dot::after {
  width:11px;top:3px;height:11px;border-radius:1px;background:#a9a0bd;
  box-shadow:inset 0 -2px #817795;
}
main[data-monbeat-solo-options] [data-rhythm-option-onoff].mhg-tag.lamp[aria-pressed="true"] > .mhg-lamp-dot::after {
  background:var(--opt-key);box-shadow:inset 0 -2px #4d9ebb;
}
main[data-monbeat-solo-options] :is([data-rhythm-calibrator-open],[data-rhythm-volume-previews] .mhg-plate.thin) {
  border-radius:0;border-color:#707e9a;background:#191f33;
  box-shadow:inset 0 -1px #535e7d;
}
main[data-monbeat-solo-options] [data-rhythm-look-preset] {
  border-radius:0;box-shadow:none;
}
main[data-monbeat-solo-options] [data-rhythm-look-preset][aria-pressed="true"] {
  box-shadow:inset 0 -2px #7bdce7;border-color:#7bdce7;
}
/* 変更した時だけ現れる一つの主キー。記録済みは光らせず状況を読む欄に。 */
main[data-monbeat-solo-options] [data-rhythm-options-save][data-dirty="true"],
main[data-monbeat-solo-options] [data-rhythm-options-leave-save] {
  position:relative;isolation:isolate;box-shadow:none;
  border-radius:0;background:transparent;color:#07152a;
  border-color:transparent;text-shadow:none;
}
main[data-monbeat-solo-options] [data-rhythm-options-save][data-dirty="true"]::before,
main[data-monbeat-solo-options] [data-rhythm-options-leave-save]::before {
  display:block;content:"";position:absolute;z-index:-1;pointer-events:none;
  inset:0;height:auto;opacity:1;border-radius:0;
  clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px);
  background:#87f5ff;box-shadow:inset 0 -4px #34a8c8;
}
main[data-monbeat-solo-options] [data-rhythm-options-save][data-dirty="true"]:active::before,
main[data-monbeat-solo-options] [data-rhythm-options-leave-save]:active::before {
  box-shadow:inset 0 -1px #246f9c;background:#66ddff;
}
main[data-monbeat-solo-options] [data-rhythm-options-save][data-dirty="false"].mhg-plate.thin {
  border-radius:0;color:#b9b4cc;background:#121521;border-color:#3d435d;box-shadow:none;
}
main[data-monbeat-solo-options] [data-rhythm-options-leave-discard] {
  background:transparent;border-radius:0;border-color:transparent;border-bottom-color:#71758f;
}
main[data-monbeat-solo-options] :is(button,input):focus-visible {
  outline:2px solid #effdff;outline-offset:-3px;
}
@media(forced-colors:active) {
  main[data-monbeat-solo-options] [data-rhythm-option-stepper] [data-rhythm-option-nudge] { border-color:ButtonText; }
  main[data-monbeat-solo-options] [data-rhythm-options-save][data-dirty="true"] { color:ButtonText;border-color:ButtonText; }
  main[data-monbeat-solo-options] [data-rhythm-options-tab][aria-pressed="true"] { color:Highlight;border-bottom-color:Highlight; }
}`;
const RhythmOptions=({value,onSave,onBack,onCalibrate=null,onLineAdjust=null,calibrationResult=null,onClearCalibration=null,onPreview=null,initialDraft=null,soloOptionsSkin=false,previewEntries=null,breederName='',onLive=null,questVolume=false})=>{
  const rfo=homeRefreshOn(); // 新しい見た目(公開の印が入の時だけ)。行の作りは下の1つのまま、並べ方だけ 42-refresh-f-options.jsx で変える
  // 「▶ 見てみる」の見本から戻ったときは、そのときの下書き(initialDraft)から続ける(保存前の変更を消さない。2026-11-11)
  const [draft,setDraft]=useState(()=>normalizeRhythmSettings(initialDraft||value));
  const [message,setMessage]=useState('');
  // 未保存のまま「戻る」を押したときの確認。それまでは何も言わずに変更が消えていた
  const [leaveAsk,setLeaveAsk]=useState(false);
  // どのタブを見ているか。これも設定ではないので保存しない
  const [tab,setTab]=useState('live');
  // HELL(空中のノーツ)の設定3つ(2026-10-13 社長「他の項目と同じ並びに普通の項目として」)。公開の印 rhythmHell が真のときだけ出す。
  // 保存は今あるキー(mh_hell_sky_hit_proto・mh_hell_sky_text_proto・mh_sky_lane_look_proto)をそのまま使い、値の意味も既定も変えない。
  // ほかの設定と同じく「保存」を押したときに書く(画面の上では下書き)
  const hellReleased=typeof rhythmHellReleased==='function'&&rhythmHellReleased();
  const hellNow=()=>({hit:RHYTHM_HELL_SKY_HIT.id,text:RHYTHM_HELL_SKY_TEXT.id,lane:RHYTHM_SKY_LANE_LOOK.id,skyNote:RHYTHM_SKY_NOTE_LOOK.id,skyLine:RHYTHM_SKY_LINE_OFFSET.pct,groundW:RHYTHM_ACCEPT_WIDTH.ground,skyW:RHYTHM_ACCEPT_WIDTH.sky,skyTop:RHYTHM_ACCEPT_WIDTH.skyTop});
  // 見本(見てみる)から戻ったときは、HELL の下書きも続きから(2026-12-22)
  const [hellDraft,setHellDraft]=useState(()=>({...hellNow(),...((initialDraft&&initialDraft.hellDraft)||{})}));
  const [hellSaved,setHellSaved]=useState(hellNow);
  const saveHell=()=>{if(!hellReleased)return;RHYTHM_HELL_SKY_HIT.set(hellDraft.hit);RHYTHM_HELL_SKY_TEXT.set(hellDraft.text);RHYTHM_SKY_LANE_LOOK.set(hellDraft.lane);RHYTHM_SKY_NOTE_LOOK.set(hellDraft.skyNote);RHYTHM_SKY_LINE_OFFSET.set(hellDraft.skyLine);RHYTHM_ACCEPT_WIDTH.set('ground',hellDraft.groundW);RHYTHM_ACCEPT_WIDTH.set('sky',hellDraft.skyW);RHYTHM_ACCEPT_WIDTH.set('skyTop',hellDraft.skyTop);const now=hellNow();setHellDraft(now);setHellSaved(now);};
  const previewRef=useRef(null);
  const scrollRef=useRef(null);
  // 【2026-09-13・ユーザー指摘】縦横ボタンで横にしたオプション画面のスクリーンショット。
  //   文字が横倒しのまま、1項目しか見えていなかった。
  // ★原因: モンビーの横画面は**端末を回していない**。器を transform:rotate(90deg) で
  //   回しているだけなので、CSSの landscape: (＝@media (orientation:landscape)) は
  //   縦のままと答える。つまり横向け指定が1つも当たっていなかった。
  // ★なので向きは**JSで決める**。orientationIsLandscape() が端末の向きと自前回転の
  //   両方を見ているので、実際に横にしたときも縦横ボタンで回したときも同じ形になる。
  const [wide,setWide]=useState(()=>orientationIsLandscape());
  // 新しい見た目では、行はいつも1列の形で作る(横でも、右の欄の1列に並べるため)。描く前に1列へそろえ、向きが変わっても変えない
  React.useLayoutEffect(()=>{if(rfo)setWide(false);},[rfo]);
  useEffect(()=>{
    if(rfo||typeof window==='undefined'||typeof window.matchMedia!=='function')return;
    const mql=window.matchMedia('(orientation: landscape)');
    const onChange=()=>setWide(orientationIsLandscape());
    onChange();
    // 自前で回したときは端末の向きが変わらないので matchMedia は鳴らない
    const unsubscribeRotation=RHYTHM_VIEW_ROTATION.subscribe(onChange);
    if(mql.addEventListener)mql.addEventListener('change',onChange);else mql.addListener?.(onChange);
    return()=>{
      unsubscribeRotation();
      if(mql.removeEventListener)mql.removeEventListener('change',onChange);else mql.removeListener?.(onChange);
    };
  },[]);
  useEffect(()=>()=>{previewRef.current?.stop();previewRef.current=null;},[]);
  const savedValue=normalizeRhythmSettings(value),dirty=JSON.stringify(draft)!==JSON.stringify(savedValue)||(hellReleased&&JSON.stringify(hellDraft)!==JSON.stringify(hellSaved));
  const set=(key,next)=>{setDraft(current=>normalizeRhythmSettings({...current,[key]:next}));setMessage('');};
  // タブを変えたら先頭から見せる(前のタブの位置に残ると、開いた先が途中から見える)
  // ページのずれ(iPhone で画面ごと上へずれて「戻る」が状態表示の下に入る)を、開いた時・タブを替えた時・保存した時にも確かめて戻す(r1119-147)
  const fixPageOffset=()=>{try{if(typeof MH_PAGE_OFFSET_GUARD!=='undefined')MH_PAGE_OFFSET_GUARD.check();}catch(_){}};
  useEffect(()=>{fixPageOffset();},[]);
  const changeTab=id=>{setTab(id);try{scrollRef.current?.scrollTo({top:0});}catch(_){}fixPageOffset();};
  // 2026-12-06 見やすく直した(社長「モンビーのオプション画面も正直みにくいしつかいづらい」)。
  // 1項目=1つの帯つきの箱 → まとまりの札の中に行を並べる一覧(縦は1列)。題は左・右に「?」(長い説明はそこで開く)・題の下に選ぶのに要る一言。
  // 入/切は行ごと押すランプ(灯ると入・ON/OFF の字は書かない)。数値は真ん中に大きな数字。選んでいる物は黄のふちでへこむ。
  const label='text-[13px] font-bold';
  const note='text-[11px] leading-relaxed text-slate-400';
  const head='text-[16px] font-black text-cyan-100';
  // 見出しは縦向きだけ(横向きは高さが足りないので、前と同じく出さない)。各タブのいちばん上の「★ よく触る設定」の枠(2026-10-13)
  const favHead='flex items-center gap-1 text-[16px] font-black text-amber-200';
  const favCard=wide?'rounded-xl border border-amber-300/40 bg-slate-900/80 p-1.5':'rounded-2xl border-2 border-amber-300/60 bg-slate-900 px-3 pb-1 pt-3';
  // 横向きのときは外枠と見出しを省く(すぐ上のタブに同じ名前が出ている)。高さをそのぶん中身へ回す
  const card=wide?'':'rounded-2xl border border-white/10 bg-slate-900/80 px-3 pb-1 pt-3';
  const row='grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-white/10 py-3 last:border-b-0';
  // 数値の項目。粗く動かす外側(coarse)と、細かく動かす内側(fine)を分ける。
  // 刻み(step)は保存する値の刻みそのもので、fine は必ずその倍数にする。
  // label … 1つの枠へ数値の行を2つ以上並べるときに、行ごとの名前を出す
  //   (2026-09-13・ユーザー指摘「コンボ数の設定の%いじりが2種類あるけど
  //    何を示してるからわからない」。%の行が名前なしで2本並ぶと見分けが付かない)
  // source / onSet を渡すと、下書き(draft)ではなくその値を読み書きする(空中の判定ラインは HELL の設定の下書き hellDraft に持つ)。
  // slider:true は横向きでもスライダーを出す(判定ラインの位置は、見本を見ながら指で動かせるように)
  const stepper=(key,min,max,step,{fine=step,coarse=step*10,suffix='',decimals=0,label='',source=null,onSet=null,slider=false}={})=>{
    if(rowSink)rowSink.step[key]={min,max,step,fine,coarse,suffix,decimals};
    const value=Number((source||draft)[key]),percent=Math.max(0,Math.min(100,((value-min)/(max-min))*100));
    const put=(k,v)=>onSet?onSet(v):set(k,v);
    const nudge=amount=>put(key,rhythmNudgeOptionValue(value,min,max,step,amount));
    const display=`${decimals>0?value.toFixed(decimals):value}${suffix}`;
    const sign=amount=>`${amount>0?'+':''}${decimals>0?Number(amount).toFixed(decimals):amount}`;
    const button=(amount,dim)=><button type="button" aria-label={`${key}を${sign(amount)}`} data-rhythm-option-nudge={`${key}${sign(amount)}`}
      disabled={amount<0?value<=min:value>=max} onClick={()=>nudge(amount)}
      className={`${wide?'min-h-[38px]':'min-h-[44px]'} rounded-xl border border-[#55618a] ${dim?'bg-[#222a44] text-slate-300':'bg-[#2a3350] text-slate-100'} min-w-0 whitespace-nowrap px-0.5 text-[13px] font-black tabular-nums tracking-tight shadow-[0_2px_0_#0c1020] active:translate-y-[2px] active:shadow-none disabled:opacity-35`}>{sign(amount)}</button>;
    return <div data-rhythm-option-stepper={key} className={wide?'':'space-y-1.5'}>
      {label&&<div data-rhythm-option-stepper-label={key} className="flex items-baseline justify-between gap-2 px-0.5 pb-0.5 leading-none">
        {/* 長い名前は言葉の切れ目で折る(2026-11-08 ミハリ S3「はみ出／し」) */}
        <small className="min-w-0 text-[11px] font-black text-slate-200" style={JA_WRAP_STYLE}>{jaWrap(label)}</small>
        <small className="shrink-0 text-[11px] font-bold tabular-nums text-slate-400">{decimals>0?min.toFixed(decimals):min}〜{decimals>0?max.toFixed(decimals):max}{suffix}</small>
      </div>}
      <div className="grid grid-cols-[1fr_1fr_minmax(52px,1.3fr)_1fr_1fr] items-center gap-1">
        {button(-coarse)}{button(-fine,true)}
        <output aria-live="polite" className={`rounded-lg border border-amber-300/50 bg-slate-950 px-1 text-center font-black tabular-nums text-amber-200 whitespace-nowrap ${wide?'min-h-[38px] text-[16px] leading-[36px]':'min-h-[44px] text-[20px] leading-[42px]'}`}>{display}</output>
        {button(fine,true)}{button(coarse)}
      </div>
      {/* つまんで動かせるスライダーも残す。指で大きく動かすときはこちらのほうが速い。
          ★横向きだけは出さない。高さが足りず、4つのボタンで同じことができる */}
      {(!wide||slider)&&<input type="range" data-rhythm-option-slider={key} aria-label={`${key}を変える`}
        min={min} max={max} step={step} value={value}
        onChange={e=>put(key,rhythmSnapOptionValue(e.target.value,min,max,step))}
        // 指を離したらフォーカスを外す。残ると iPhone のページのずれを戻す見張りが「入力中」と見て止まっていた(r1119-147)
        onPointerUp={e=>{try{e.currentTarget.blur();}catch(_){}}} onTouchEnd={e=>{try{e.currentTarget.blur();}catch(_){}}}
        className="mh-rhythm-range h-3 w-full cursor-pointer appearance-none rounded-full border border-white/15 bg-slate-950"
        style={{background:`linear-gradient(90deg,#fbbf24 0%,#fbbf24 ${percent}%,#1e2540 ${percent}%,#1e2540 100%)`}}/>}
    </div>;
  };
  // 入/切はランプの札(2026-12-06)。札ごと押すと入れ替わり、入のときは玉が灯って札が押し込まれたままになる。
  // 「ON」「OFF」の字は書かない(見た目の決まり §3-3)。text は札の字(項目の名前)・sub は2行目の一言
  const lamp=(key,text,sub='',alone=false)=><button type="button" data-rhythm-option-onoff={key} role="switch" aria-checked={draft[key]===true} aria-pressed={draft[key]===true}
    onClick={()=>set(key,draft[key]!==true)} className={`mhg-tag lamp min-w-0 ${alone?'w-full':'flex-1'}`} style={wide?{minHeight:40}:undefined}>
    <span className="mhg-lamp-dot" aria-hidden="true"/>
    <span className="mhg-tag-text"><b data-rhythm-option-title style={{...JA_WRAP_STYLE,whiteSpace:'normal'}}>{typeof text==='string'?jaWrap(text):text}</b>{sub?<small style={{...JA_WRAP_STYLE,whiteSpace:'normal'}}>{jaWrap(sub)}</small>:null}</span>
  </button>;
  // 欄の中で使うとき(コンボ数の「出す」など)。field に直に渡したときは、field が項目の名前を札の字にする
  const toggle=(key,text='出す')=>lamp(key,text,'',true);
  // onPick … 選んだ直後に呼ぶ(タップ音の種類は、選んだその場で鳴らして聞き比べられるようにする)
  // 6つは3つずつ2段。5つ並べると1つだけ次の段へこぼれる。
  // 8つで長い名前があるとき(タップ音のセット)は2つずつ4段。4つずつだと、横向きで「スタンダード」の字が切れる(2026-12-22)
  const choiceHint=(key,id)=>{const hint=key==='laneStyle'?rhythmLaneStyleHint(id):RHYTHM_OPTION_CHOICE_HINTS[key]?.[id];return rfo?rbtoWords(hint):hint;}; // 新しい画面では、前の名前を新しい名前に替えて出す
  const segments=(...args)=>{if(rowSink)rowSink.seg[args[0]]=args[1];return segmentsBase(...args);};
  const segmentsBase=(key,items,onPick=null,selected=draft[key])=><div data-rhythm-option-segments={key}><div className={`grid ${items.length===4&&items.some(([,text])=>String(text).length>=4)?'grid-cols-2 [&>button:nth-child(2n)]:border-r-0 [&>button:nth-child(-n+2)]:border-b [&>button:nth-child(-n+2)]:border-b-white/10':items.length===6?'grid-cols-3 [&>button:nth-child(3n)]:border-r-0 [&>button:nth-child(-n+3)]:border-b [&>button:nth-child(-n+3)]:border-b-white/10':items.length===8&&items.some(([,text])=>String(text).length>=5)?'grid-cols-2 [&>button:nth-child(2n)]:border-r-0 [&>button:nth-child(-n+6)]:border-b [&>button:nth-child(-n+6)]:border-b-white/10':items.length===8?'grid-cols-4 [&>button:nth-child(4n)]:border-r-0 [&>button:nth-child(-n+4)]:border-b [&>button:nth-child(-n+4)]:border-b-white/10':items.length>=5?'grid-cols-5':items.length>=4?'grid-cols-4':items.length===2?'grid-cols-2':'grid-cols-3'} overflow-hidden rounded-xl border border-[#55618a]`}>{items.map(([id,text])=><button type="button" key={id} data-rhythm-option-choice={`${key}:${id}`} aria-pressed={selected===id} onClick={()=>{set(key,id);if(onPick)onPick(id);}} className={`break-keep border-r border-white/10 ${items.length>=5?'px-0 tracking-tight':'px-1'} text-[11px] font-black leading-tight last:border-r-0 ${wide?'min-h-[38px]':'min-h-[44px]'} ${selected===id?'bg-[#151b30] text-[#fde047] shadow-[inset_0_0_0_2px_#fde047,inset_0_3px_0_rgba(0,0,0,.45)]':'bg-[#2a3350] text-slate-200'}`}>{text}</button>)}</div>{choiceHint(key,selected)&&<p data-rhythm-option-choice-hint={key} className="mt-1.5 text-[11px] font-bold leading-snug text-amber-100/90" style={JA_WRAP_STYLE}>{jaWrap(choiceHint(key,selected))}</p>}</div>;
  // HELL の設定の選び方(segments と同じ見た目で、下書き hellDraft を書き換える)
  const hellSegments=(name,items)=>{const el=hellSegmentsBase(name,items);if(!rowSink)return el;rowSink.seg[`hell:${name}`]=items;return React.cloneElement(el,{'data-rbo-hell':name});};
  const hellSegmentsBase=(name,items)=><div className={`grid ${items.length===2?'grid-cols-2':'grid-cols-3'} overflow-hidden rounded-xl border border-[#55618a]`}>{items.map(([id,text])=><button type="button" key={id} data-rhythm-option-choice={`hell-${name}:${id}`} aria-pressed={hellDraft[name]===id} onClick={()=>{setHellDraft(cur=>({...cur,[name]:id}));setMessage('');}} className={`border-r border-white/10 px-1 text-[11px] font-black leading-tight last:border-r-0 ${wide?'min-h-[38px]':'min-h-[44px]'} ${hellDraft[name]===id?'bg-[#151b30] text-[#fde047] shadow-[inset_0_0_0_2px_#fde047,inset_0_3px_0_rgba(0,0,0,.45)]':'bg-[#2a3350] text-slate-200'}`}>{text}</button>)}</div>;
  // 1項目=1枠。頭に帯のラベルを置く(参考にした画面と同じ形)。
  // ★ここは項目の「入れ物」なので、余白・字の大きさは2026-09-05に広げたまま触らない。
  // ★数値のように横幅の要る項目は wide。縦持ち(2列)ではぶち抜き、
  //   横持ち(3列)は1列が広いので1つぶんに収める。参考にした画面と同じ並び方。
  // ★数値のように横幅の要る項目は full。縦向き(2列)ではぶち抜き、
  //   横向き(3列)は1列が広いので1つぶんに収める。
  // ★横向きは高さが足りないので、帯と余白を詰め、説明(▸ くわしく)は出さない。
  //   説明は縦向きで読めるので、消したわけではない。
  // wideFull … 横のときだけ行いっぱい(3列ぶん)に広げる(中身が縦に長い欄で、同じ行の欄が引き伸ばされて空の枠にならないように・2026-11-07)
  // 項目の行。題(左)と「?」(右・長い説明を開く)、題の下に一言(RHYTHM_OPTION_HINTS)、その下に操作。
  // 入/切だけの項目(control が toggle)は、行ごと押すランプの札にする(題を札の字に・一言を2行目に)。
  // 縦は1列の一覧(行の間に細い線)。横は高さが足りないので、これまでどおり3列の小さな枠で一言は出さない。
  // full … 前は縦2列で行いっぱいにする印だった。縦は1列になったので、いまは何もしない(呼ぶ側はそのまま)
  // wideFull … 横のときだけ行いっぱい(3列ぶん)に広げる(中身が縦に長い欄で、同じ行の欄が引き伸ばされて空の枠にならないように・2026-11-07)
  // extra … 操作の下に添える物(振動の「試す」など)
  const [helpOpen,setHelpOpen]=useState('');
  const rowSink=rfo?{rows:null,fx:'',seg:{},step:{}}:null; // 新しい見た目で、行と選択肢・数の幅を集める受け皿(描くたびに作り直す)
  const field=(title,control,description=null,{full=false,wideFull=false,extra=null}={})=>{
    if(rowSink&&rowSink.rows){rowSink.rows.push({title:rowSink.fx||title,control,description,extra});return null;}
    const id=typeof title==='string'?title:String(description||'').slice(0,32);
    const hint=typeof title==='string'?(RHYTHM_OPTION_HINTS[title]||''):'';
    const open=!!description&&helpOpen===id;
    const lampKey=control&&control.props?control.props['data-rhythm-option-onoff']:null;
    const helpChip=description?<button type="button" data-rhythm-option-help-open aria-expanded={open} aria-label={`${typeof title==='string'?title:'この項目'}の説明`}
      onClick={()=>setHelpOpen(cur=>cur===id?'':id)} className="mhg-chip shrink-0" style={{paddingLeft:12,paddingRight:12}}><span>{open?'閉じる':'?'}</span></button>:null;
    const help=open&&<div data-rhythm-option-help className={`mt-2 whitespace-pre-line rounded-lg bg-slate-950/80 p-2 ${note}`} style={JA_WRAP_STYLE}>{typeof description==='string'?jaWrap(description):description}</div>;
    const box=`${wideFull&&wide?'col-span-full ':''}${wide?'rounded-xl border border-white/10 bg-slate-950/60 p-1.5':'py-3'}`;
    if(lampKey)return <div data-rhythm-option-field data-rhythm-option-kind="lamp" className={box}>
      <div className="flex items-center gap-2">{lamp(lampKey,title,wide?'':hint)}{helpChip}</div>{extra}{help}</div>;
    return <div data-rhythm-option-field className={box}>
      <div className={`flex items-center gap-2 ${wide?'mb-1':'mb-2'}`}>
        <div className="min-w-0 flex-1"><p data-rhythm-option-title className={`font-black text-white ${wide?'text-[11px]':label}`} style={JA_WRAP_STYLE}>{typeof title==='string'?jaWrap(title):title}</p>
          {hint&&!wide&&<small className="block text-[11px] font-bold leading-snug text-slate-400" style={JA_WRAP_STYLE}>{jaWrap(hint)}</small>}</div>
        {helpChip}</div>
      {control}{extra}{help}</div>;
  };
  // 横向きは幅が広いので3列。縦向きは2列のまま(1列にすると1つずつしか見えない)
  // 横は上ぞろえ(items-start): 同じ行に中身の多い欄があると、ほかの欄が同じ高さまで引き伸ばされて空の枠になっていた(2026-11-07 社長「モンビーの画面ひどくなってる」)
  // いちばん多くて3列。1列が195pxに足りない小さい画面だけ2列に減らす(数の札が切れるため・2026-12-23)
  const grid=wide?'grid grid-cols-[repeat(auto-fit,minmax(max(195px,33%_-_5px),1fr))] items-start gap-2':'grid grid-cols-1 divide-y divide-white/10';
  // 演出の組(背景・道・ノーツ・判定・コンボ)。縦は開いている組(null は全部閉じる)、横は右に出す組。設定ではないので保存しない
  const [fxGroup,setFxGroup]=useState(null);
  const fxGroupNow=fxGroup||'stage';
  const fxGroupShown=id=>rfo||!wide||fxGroupNow===id;
  const fxGroupOpen=id=>rfo||wide||fxGroup===id;
  const fxGroupCount=id=>RHYTHM_FX_ITEMS.filter(item=>item.group===id).length;
  // 記念ステージが閉じている間も、別の項目を保存するだけで選択を上書きしない。
  const stageChoices=rhythmStageChoices();
  const stageChoice=stageChoices.find(([id])=>id===draft.stageTheme)||stageChoices[0];
  const fxGroupSummary=id=>{if(id==='stage'&&stageChoice[0]!=='NONE')return stageChoice[1];const n=rhythmFxChangedCount(draft,RHYTHM_FX_ITEMS.filter(item=>item.group===id).map(item=>item.key));return n?`${n}つ変更`:'おまかせ';};
  // 横は2列。段の多い項目(4つ以上)は1列ぶち抜きにする(2026-11-01 社長「横で段の多い項目は1列」)
  const fxGrid=wide?'grid grid-cols-2 items-start gap-2':'grid grid-cols-1 divide-y divide-white/10';
  const FX_WEIGHT={l:['軽','bg-emerald-900 text-emerald-200'],m:['中','bg-amber-900 text-amber-200'],h:['重','bg-rose-900 text-rose-200']};
  const fxPicked=key=>(draft.fx&&draft.fx[key])||'AUTO';
  const fxSegments=item=><div className={`grid ${item.options.length>=5?'grid-cols-5':item.options.length===4?'grid-cols-4':'grid-cols-3'} overflow-hidden rounded-xl border border-[#55618a]`}>{item.options.map(([id,text])=><button type="button" key={id} data-rhythm-option-choice={`fx-${item.key}:${id}`} aria-pressed={fxPicked(item.key)===id}
    onClick={()=>{setDraft(current=>normalizeRhythmSettings({...current,fx:{...(current.fx||{}),[item.key]:id}}));setMessage('');}}
    className={`break-keep border-r border-white/10 ${item.options.length>=5?'px-0 tracking-tight':'px-1'} text-[11px] font-black leading-tight last:border-r-0 ${wide?'min-h-[38px]':'min-h-[44px]'} ${fxPicked(item.key)===id?'bg-[#151b30] text-[#fde047] shadow-[inset_0_0_0_2px_#fde047,inset_0_3px_0_rgba(0,0,0,.45)]':'bg-[#2a3350] text-slate-200'}`}>{text}</button>)}</div>;
  const fxField=item=>rowSink&&rowSink.rows?(rowSink.fx=`fx:${item.key}`,field(item.label,fxSegments(item),RHYTHM_FX_HELP[item.key]||null),rowSink.fx='',null):<div key={item.key} data-rhythm-fx-item={item.key} className={`${item.options.length>=4&&wide?'col-span-2':''}`}>{field(<span className="inline-flex items-center gap-1.5"><span data-rhythm-fx-weight={item.weight} className={`rounded px-1 text-[11px] font-black ${FX_WEIGHT[item.weight][1]}`}>{FX_WEIGHT[item.weight][0]}</span>{item.label}</span>,fxSegments(item),RHYTHM_FX_HELP[item.key])}</div>;
  const previewBgm=async()=>{previewRef.current?.stop();previewRef.current=null;const audio=await Audio_.startRhythmTrack('atsu_cup_theme',draft.bgmVolume);previewRef.current=audio;if(!audio)setMessage('BGMを再生できませんでした');};
  const resetDraft=()=>{setDraft(normalizeRhythmSettings(rhythmStartSettings()));/* 項目は hellNow と同じ並びで全部入れる(足りないと NaN% になっていた・2026-12-22) */setHellDraft({hit:'far',text:'below',lane:RHYTHM_SKY_LANE_LOOK_DEFAULT,skyNote:'normal',skyLine:0,groundW:100,skyW:100,skyTop:100});setMessage('画面上の値を戻しました（未保存）');};
  const saveDraft=async()=>{saveHell();const saved=await onSave(draft);setDraft(saved);setMessage('保存しました');fixPageOffset();};
  const requestBack=()=>{if(dirty){setLeaveAsk(true);return;}onBack();};
  const saveAndBack=async()=>{saveHell();await onSave(draft);setLeaveAsk(false);onBack();};
  // 【2026-09-13・ユーザー指示】「今の仕様はみにくすぎるし実用性がない / 特に横画面は終わってる /
  //   普通に実際の画面を使ってやればいい / そこで判定も合わせて出して調整するのが1番合うとおもう」。
  // ★それまでは専用の小さな画面(1本のレーンに目印が降りるだけ)だった。本番と見た目も
  //   指の置き方も違ううえ、横持ちでは器の回転を考えていなかった。
  // ★いまは**演奏画面をそのまま使う**(れんしゅうと同じ作り)。判定もFAST/SLOWもいつもどおり出る。
  // ★画面を移るので、未保存の変更は先に保存してから送る(戻ってきたときに消えていないように)。
  // 判定ラインの位置を演奏画面で合わせる(2026-10-14)。画面を移るので、未保存の変更(HELL の設定も)を先に保存してから送る
  const goLineAdjust=async()=>{
    if(!onLineAdjust)return;
    if(dirty){saveHell();const saved=await onSave(draft);setDraft(saved);}
    onLineAdjust();
  };
  const goCalibrate=async()=>{
    if(!onCalibrate)return;
    if(dirty){saveHell();const saved=await onSave(draft);setDraft(saved);}
    onCalibrate();
  };
  // 4つのタブの中身。新しい見た目では、ここで作った行を集めて(rowSink)、棚へ並べ直す
  const panels=()=>(
      <div className={wide?'space-y-2':'space-y-4'}>
        {(rfo||tab==='live')&&<div data-rhythm-options-panel="live" className={wide?'space-y-2':'space-y-4'}>
<section data-rhythm-options-group="よく触る設定" className={favCard}>
{!wide&&<h3 className={favHead}>よく触る設定</h3>}
<div className={wide?`mt-1 ${grid}`:`mt-3 ${grid}`}>
{field('ノーツの速さ',stepper('noteSpeed',RHYTHM_NOTE_SPEED_MIN,RHYTHM_NOTE_SPEED_MAX,RHYTHM_NOTE_SPEED_STEP,{fine:RHYTHM_NOTE_SPEED_STEP,coarse:1,decimals:1}),
              `1.0〜12.0を0.1刻みで調整できます。変わるのはノーツが流れてくる見た目の速さだけで、譜面のタイミング・判定窓・スコアは変わりません（現在 約${rhythmTravelMsForSpeed(draft.noteSpeed).toLocaleString()}ms）。`,{full:true})}
{field('タイミング調整',<>
              {stepper('judgmentTimingOffsetMs',-RHYTHM_TIMING_OFFSET_MAX_MS,RHYTHM_TIMING_OFFSET_MAX_MS,RHYTHM_TIMING_OFFSET_STEP_MS,{fine:1,coarse:10,suffix:'ms'})}
              {onCalibrate&&<button type="button" data-rhythm-calibrator-open onClick={goCalibrate} className="mhg-plate thin wide mt-2"><span>実際の画面で合わせる ▶</span></button>}
              {/* 合わせ終わって戻ってきたときのお知らせ。値はもう入っているので、ここは報告だけ
                  (2026-09-13・ユーザー指摘「設定にもなってない」。決めるのは測り終わった画面) */}
              {calibrationResult&&<div data-rhythm-calibrator-result className="mt-2 rounded-xl border border-amber-300/50 bg-amber-950/30 p-2 text-[11px] leading-relaxed text-amber-100">
                <p><b className="tabular-nums">{calibrationResult.offsetMs>0?'+':''}{calibrationResult.offsetMs}ms</b> にしました。叩いた{calibrationResult.usedCount}回の平均は {calibrationResult.rawMeanMs>0?'+':''}{calibrationResult.rawMeanMs}ms（ばらつき±{calibrationResult.spreadMs}ms{calibrationResult.droppedCount>0?`／${calibrationResult.droppedCount}回は外れ値として除外`:''}）でした。</p>
                {!calibrationResult.stable&&<p style={JA_WRAP_STYLE} className="mt-1 font-black text-rose-300">{jaWrap('ばらつきが大きめです。もう1度合わせると、より合った値になります。')}</p>}
                <button type="button" data-rhythm-calibrator-dismiss onClick={()=>onClearCalibration&&onClearCalibration()} className="mt-2 min-h-[44px] w-full rounded-xl border border-white/20 bg-slate-800 text-[12px] font-black">閉じる</button>
              </div>}
            </>,'判定窓の幅は変えず、表示と入力の基準を同じ量だけ補正します。1ms刻みで動かせます。数字で決めにくいときは「実際の画面で合わせる」を押してください。いつもの演奏画面が開き、判定とFAST／SLOWを見ながら2拍ごとのノーツを叩きます。初めの4回は数えず、そのあとの16回のずれから合う値を出して、その場で「この値にする」を選べます。ライフは減らず、記録にも残りません。',{full:true})}
{field('ノーツサイズ',stepper('noteSize',80,120,5,{fine:5,coarse:10,suffix:'%'}),
              'ノーツの見た目の大きさだけを変えます。入力判定の範囲・HOLD/SLIDE帯・ENDバーの位置は変わりません。',{full:true})}
</div>
</section>
<section data-rhythm-options-group="見え方" className={card}>
{!wide&&<h3 className={head}>見え方</h3>}
<div className={wide?`mt-1 ${grid}`:`mt-3 ${grid}`}>
{/* 判定ラインの高さ(2026-09-13・ユーザー依頼「タップする判定ラインの位置を
                オプションでいじれるようにしたい / 下過ぎて使いづらいという声があり」)。
                ★判定の幅(秒数)も譜面も変わらない。ノーツが流れ着く先を一緒に上げるだけ */}
{/* 判定ラインの位置(2026-10-13 社長「判定ラインを空中と地上で別々に上下にずらせるように。実際の受け付ける範囲も見ながら」)。
    レーンの見本に、地上の線・空中の線と、それぞれを実際に受け付ける範囲(地上=水色・空中=桃色・両方=しま)を重ねる。動かすとすぐ見本が動く。
    地上の行は今ある「判定ラインの高さ」(judgmentLineHeight)。空中の行は空中の線のずらし(RHYTHM_SKY_LINE_OFFSET・HELL の設定の下書き)。
    範囲は演奏と同じ式(rhythmSkyAcceptLimitWith / rhythmGroundAcceptFromWith)で数える。案A の自動の動きは人によって演奏中に足されるので、見本には入れない */}
{field('判定ラインの位置',(()=>{
              const L=1-(Number(draft.judgmentLineHeight)||0)/100,base=(rfo?orientationIsLandscape():wide)?.39:rhythmSkyLiftPortrait(),skyOn=hellReleased;
              const ratio=rhythmSkyLiftWith(base,skyOn?hellDraft.skyLine:0,L),skyY=L-ratio,skyRange=rhythmSkyLineOffsetRange(base,L),top=rhythmSkyAcceptTopWith(L,ratio,skyOn?hellDraft.skyTop:100),lim=rhythmSkyAcceptLimitWith(L,base,ratio,0,skyOn?hellDraft.skyW:100),from=rhythmGroundAcceptFromWith(L,base,skyOn?hellDraft.groundW:100);
              const pct=v=>`${(Math.max(0,Math.min(1,v))*100).toFixed(2)}%`;
              // 横(2026-11-07 社長「モンビーの画面ひどくなってる」): 縦に長くなり、同じ行の欄が空の枠に引き伸ばされていた。
              // 行いっぱいに広げ、左に道の見本と説明・右に数字の欄を2列で並べる。縦はこれまでどおり上から順に
              return <div data-rhythm-line-position className={wide?'grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] items-start gap-3':'space-y-2'}>
                <div data-rhythm-line-position-side className="space-y-2">
                <div data-rhythm-line-preview className={`relative mx-auto overflow-hidden rounded-xl border border-white/15 bg-slate-950 ${wide?'h-[120px] w-full':'h-[210px] w-[64%]'}`}>
                  <div className="absolute inset-0" style={{clipPath:'polygon(41% 0,59% 0,100% 100%,0 100%)',background:'rgba(76,29,149,.5)'}}>
                    <div data-rhythm-line-preview-ground-band className="absolute inset-x-0 bottom-0" style={{top:pct(skyOn?from:0),background:'rgba(34,211,238,.26)'}}/>
                    {skyOn&&<div data-rhythm-line-preview-sky-band className="absolute inset-x-0" style={{top:pct(top),height:pct(lim-Math.max(0,top)),background:'rgba(244,114,182,.26)'}}/>}
                    {skyOn&&lim>from&&<div data-rhythm-line-preview-both className="absolute inset-x-0" style={{top:pct(from),height:pct(lim-from),background:'repeating-linear-gradient(135deg,rgba(244,114,182,.42) 0 5px,rgba(34,211,238,.42) 5px 10px)'}}/>}
                    <div data-rhythm-line-preview-ground className="absolute inset-x-0 h-[3px] -translate-y-1/2 bg-cyan-200 shadow-[0_0_6px_rgba(165,243,252,.9)]" style={{top:pct(L)}}/>
                    {skyOn&&<div data-rhythm-line-preview-skyline className="absolute inset-x-0 h-[3px] -translate-y-1/2 bg-pink-200 shadow-[0_0_6px_rgba(251,207,232,.9)]" style={{top:pct(skyY)}}/>}
                  </div>
                </div>
                <p className="flex flex-wrap justify-center gap-x-3 gap-y-0.5 text-[10px] font-black text-slate-300">
                  <span><i className="mr-1 inline-block h-2 w-3 rounded-sm align-middle" style={{background:'rgba(34,211,238,.75)'}}/>{rfo?'地上を叩ける所':'地上を受け付ける範囲'}</span>
                  {skyOn&&<span><i className="mr-1 inline-block h-2 w-3 rounded-sm align-middle" style={{background:'rgba(244,114,182,.75)'}}/>{rfo?'空を叩ける所':'空中を受け付ける範囲'}</span>}
                  {skyOn&&<span><i className="mr-1 inline-block h-2 w-3 rounded-sm align-middle" style={{background:'repeating-linear-gradient(135deg,rgba(244,114,182,.8) 0 3px,rgba(34,211,238,.8) 3px 6px)'}}/>{rfo?'両方(近いほう)':'両方(近いほうを取る)'}</span>}
                </p>
                {onLineAdjust&&<button type="button" data-rhythm-line-adjust-open onClick={goLineAdjust} className="mhg-plate thin wide"><span>実際の画面で合わせる ▶</span></button>}
                </div>
                <div data-rhythm-line-position-steppers className={wide?'grid grid-cols-2 gap-x-3 gap-y-2':'space-y-2'}>
                {stepper('judgmentLineHeight',RHYTHM_JUDGMENT_LINE_HEIGHT_MIN,RHYTHM_JUDGMENT_LINE_HEIGHT_MAX,RHYTHM_JUDGMENT_LINE_HEIGHT_STEP,{fine:RHYTHM_JUDGMENT_LINE_HEIGHT_STEP,coarse:RHYTHM_JUDGMENT_LINE_HEIGHT_STEP*4,suffix:'%',label:rfo?'線の高さ(画面の下から)':'地上の判定ライン(画面の下からの高さ)',slider:true})}
                {skyOn&&stepper('groundW',RHYTHM_ACCEPT_WIDTH_MIN_PCT,100,RHYTHM_ACCEPT_WIDTH_STEP_PCT,{fine:RHYTHM_ACCEPT_WIDTH_STEP_PCT,coarse:RHYTHM_ACCEPT_WIDTH_STEP_PCT*2,suffix:'%',label:rfo?'線より上の、叩ける広さ':'地上を受け付ける範囲の広さ(線より上のはみ出し・100%が今の広さ)',source:hellDraft,onSet:v=>setHellDraft(d=>({...d,groundW:rhythmNormalizeAcceptWidth(v)})),slider:true})}
                {skyOn&&stepper('skyLine',skyRange.min,skyRange.max,RHYTHM_SKY_LINE_OFFSET_STEP_PCT,{fine:RHYTHM_SKY_LINE_OFFSET_STEP_PCT,coarse:2,suffix:'%',decimals:1,label:rfo?'空の線の高さ(0 が最初の位置)':'空中の判定ライン(上が＋・0が今の位置)',source:hellDraft,onSet:v=>setHellDraft(d=>({...d,skyLine:rhythmNormalizeSkyLineOffset(v)})),slider:true})}
                {skyOn&&stepper('skyW',RHYTHM_ACCEPT_WIDTH_MIN_PCT,100,RHYTHM_ACCEPT_WIDTH_STEP_PCT,{fine:RHYTHM_ACCEPT_WIDTH_STEP_PCT,coarse:RHYTHM_ACCEPT_WIDTH_STEP_PCT*2,suffix:'%',label:rfo?'空の線より下の、叩ける広さ':'空中を受け付ける範囲の広さ(線より下のはみ出し・100%が今の広さ)',source:hellDraft,onSet:v=>setHellDraft(d=>({...d,skyW:rhythmNormalizeAcceptWidth(v)})),slider:true})}
                {skyOn&&stepper('skyTop',RHYTHM_SKY_ACCEPT_TOP_MIN_PCT,RHYTHM_SKY_ACCEPT_TOP_MAX_PCT,RHYTHM_SKY_ACCEPT_TOP_STEP_PCT,{fine:RHYTHM_SKY_ACCEPT_TOP_STEP_PCT,coarse:RHYTHM_SKY_ACCEPT_TOP_STEP_PCT*5,suffix:'%',label:rfo?'空の線より上の、叩ける広さ':'空中を受け付ける上の端(線より上の幅・100%が既定)',source:hellDraft,onSet:v=>setHellDraft(d=>({...d,skyTop:rhythmNormalizeSkyAcceptTop(v)})),slider:true})}
                </div>
              </div>;
            })(),
              'タップする判定ラインを、画面の下から何％の高さに置くかです。大きくするほど上へ上がり、指が届きやすくなります（12％が2026-09-13より前の位置です）。ノーツも弾ける光も判定文字も一緒に上がります。判定の幅（秒数）・スコア・譜面は変わりません。ただしレーンは奥へ行くほど狭くなるので、上げすぎると横の幅が狭く感じられます。'+(hellReleased?'\n空中の判定ライン(HELL)は、地上の判定ラインからの高さを上下にずらします。空中の線・空中のノーツ・空中を受け付ける範囲が一緒に動きます(地上を受け付ける範囲は変わりません)。上へずらしすぎると、空中を受け付ける範囲が地上の範囲に届いたところで止まります。空中を受け付けるのは、空中の線から上へ一定の幅(画面の高さの20%×「上の端」の値)までです。それより上を押しても空中のノーツは取れません。「実際の画面で合わせる」を押すと、演奏画面に切り替わり、本番と同じ大きさのレーン・判定ライン・受け付ける範囲を見ながら、時間を気にせず合わせられます(合わせているあいだはノーツは流れません)。「保存して試す」で保存すると、ノーツがくり返し流れる画面になり、ふつうに叩いて試せます。右上の「位置を直す」でまた合わせ直せて、「終わる」でこの画面へ戻ります。「受け付ける範囲の広さ」は、地上と空中の境目の側だけを狭めます(空中は線より下へのはみ出し、地上は線より上へのはみ出し。100%が今の広さで、50%まで)。狭めると、境目のあたりを押したときにもう一方のノーツを取り違えにくくなりますが、線から離れた所を押すと空振りになります。地上の判定ラインを動かすと、空中の線も一緒に動きます。押す時刻(判定の幅)とスコアは変わりません。':''),{full:true,wideFull:true})}
{/* 【2026-09-05・ユーザー指示】「ノーツの開始位置（奥行き）もオプションで調整できるようにしたい」 */}
{field('ノーツの出る位置',stepper('noteStartPosition',-100,100,5,{fine:5,coarse:25}),
              'ノーツが画面のどのあたりから出てくるかを変えます。マイナスにすると奥（画面の上の外側）から、プラスにすると手前寄りから出てきます。判定ラインの位置・判定のタイミング・判定窓・スコアは変わりません。ノーツが流れてくる時間も変わらないので、手前から出すほど見えているあいだの動きは速く見えます。',{full:true})}
{field('レーンカバー',stepper('laneCover',RHYTHM_LANE_COVER_MIN,RHYTHM_LANE_COVER_MAX,RHYTHM_LANE_COVER_STEP,{fine:RHYTHM_LANE_COVER_STEP,coarse:10,suffix:'%'}),
              'レーンの奥を幕で隠して、ノーツが見えはじめる位置を手前へ寄せます（beatmania IIDX・SOUND VOLTEX の SUDDEN と同じものです）。0%で出しません（既定）。ノーツを速くすると、奥から出てくる細かいノーツまで見えて目が追いつかないときに使います。隠すだけなので、ノーツの速さと判定のタイミングは変わりません。',{full:true})}
{field('道の幅（横向き）',segments('roadWidth',RHYTHM_ROAD_WIDTH_LABELS),
              '横向きで遊ぶときの道の広さです。細くすると、スライドで指を動かす距離が短くなります（そのぶん1レーンは細くなります）。「広い」はこれまでの幅、「細い」は判定ラインのところで画面の約7割です。縦向きでは変わりません。',{full:true})}
{/* 空中ノーツの上がり方(2026-11-23 台帳 r1119-138 → r1119-146 社長「ABC。デフォルト(A)を1個前のやつにしてBをもともとのやつ」・C は外した)。説明文の頭に、選んでいるタイプの見え方を出す */}
{field('空のノーツの上がり方',<>{segments('skyRiseType',RHYTHM_SKY_RISE_TYPE_LABELS)}
                <p data-rhythm-sky-rise-note className={`mt-1.5 ${note}`} style={JA_WRAP_STYLE}>{jaWrap(RHYTHM_SKY_RISE_TYPE_NOTES[draft.skyRiseType]||RHYTHM_SKY_RISE_TYPE_NOTES.A)}</p></>,
              `HELL などの空のノーツが、道の奥から空の道の高さまで上がる見え方を選びます（既定はタイプAです）。タイプAは手前へ来るにつれてだんだん上がり、タイプBは少し遅れて画面の上から空の高さで出てきます。見た目だけが変わり、叩くタイミング・スコアは変わりません。演奏中には切り替わらず、次の演奏から変わります。`,{full:true})}
{/* 空中スライドの色の分け方(2026-11-23 台帳 r1119-149 追記3 社長: 新しい色分けを既定に・前の左右の手の色分けへ戻せる)。説明文の頭に、選んでいる分け方の見え方を出す */}
{field('空中スライドの色',<>{segments('skySlideColor',RHYTHM_SKY_SLIDE_COLOR_LABELS)}
                <p data-rhythm-sky-slide-color-note className={`mt-1.5 ${note}`} style={JA_WRAP_STYLE}>{jaWrap(RHYTHM_SKY_SLIDE_COLOR_NOTES[draft.skySlideColor]||RHYTHM_SKY_SLIDE_COLOR_NOTES.HEIGHT)}</p></>,
              'HELL などの空中スライドの帯の色の分け方です（既定は空中・地上で色分け）。見た目だけが変わり、判定・スコアは変わりません。',{full:true})}
</div>
</section>
<section data-rhythm-options-group="遊び方" className={card}>
{!wide&&<h3 className={head}>遊び方</h3>}
<div className={wide?`mt-1 ${grid}`:`mt-3 ${grid}`}>
{/* ===== バンドリ！アワーノーツから取り入れた遊び方(2026-09-24) ===== */}
{field('アシストモード',toggle('assistMode'),
              'リズムゲームが苦手でも気軽に遊べるモードです（バンドリ！アワーノーツのアシストモードを見習いました）。既定はOFFです。ONにすると、フリックはタップするだけで取れ、ホールド・スライドの終わりのフリックも離すだけでよくなります。BAD・MISSでコンボが切れそうなときは「コンボガード」が代わりに受け止めます（最大3回ぶん。コンボをつなぐと少しずつたまり、崩れているときほど早くたまります）。そのかわりスコアは8割になり、FULL COMBO などの称号は付かず、自己ベスト・全国ランキング・ビートPには残りません。曲選びの「アシスト」でも切り替えられます。')}
{field('ミラー譜面',toggle('mirrorChart'),
              '譜面を左右反対にして遊びます（バンドリ！アワーノーツなどにある設定です）。既定はOFFです。同じ曲でも手の動きが変わるので、苦手な配置の練習や気分転換に使えます。判定・スコア・記録はふだんどおりです。曲選びの「ミラー」でも切り替えられます。')}
{field('ラッキーラッシュ',toggle('luckyRush'),
              rhythmHudLookNow()
                ?'うまく叩くと、ジャケットを吊っている棒が左から緑に伸び、端まで届くと抽選します（バンドリ！アワーノーツの「LUCK撃奏」を見習いました）。当たると「LUCKY RUSH!!」になり、しばらくのあいだ画面のふちが金色に光って、ゲージが2倍の速さでたまり、次の抽選も当たりやすくなります。抽選のたびにラッキーptが入り、曲の終わりにおまけのビートPになります（1曲で最大10P。イベントを開いていない期間は1/5。アシストモードでは入りません）。スコア・判定・ランキングには関わりません。既定はONです。'
                :'うまく叩くと、経過時間の下の🍀ゲージがたまり、満タンで抽選します（バンドリ！アワーノーツの「LUCK撃奏」を見習いました）。当たると「LUCKY RUSH!!」になり、しばらくのあいだ画面のふちが金色に光って、ゲージが2倍の速さでたまり、次の抽選も当たりやすくなります。抽選のたびにラッキーptが入り、曲の終わりにおまけのビートPになります（1曲で最大10P。イベントを開いていない期間は1/5。アシストモードでは入りません）。スコア・判定・ランキングには関わりません。既定はONです。')}
</div>
</section>

</div>}
{(rfo||tab==='display')&&<div data-rhythm-options-panel="display" className={wide?'space-y-2':'space-y-4'}>
<section data-rhythm-options-group="よく触る設定" className={favCard}>
{!wide&&<h3 className={favHead}>よく触る設定</h3>}
<div className={wide?`mt-1 ${grid}`:`mt-3 ${grid}`}>
{field('判定文字表示',toggle('judgmentTextDisplay'))}
{field('FAST / SLOW表示',toggle('fastSlowDisplay'))}
{/* ★出す/出さないと置き場所は**同じ枠にまとめる**(2026-09-13・ユーザー指摘
                「オプションの配置もコンボを出すとコンボの位置選択から隣り合わせにないのも
                 意味わからない」)。別々の枠に置くと、あいだに関係ない項目が挟まる。 */}
{field('コンボ数',<>
              {toggle('comboDisplay')}
              {draft.comboDisplay!==false&&<>
                <div className={wide?'mt-1.5':'mt-2'}>{segments('comboPosition',RHYTHM_COMBO_POSITION_LABELS)}</div>
                {/* 大きさも選べる(2026-09-13・ユーザー依頼「コンボ数のサイズ設定もほしい」) */}
                <div className={wide?'mt-1.5':'mt-2'}>{stepper('comboSize',RHYTHM_COMBO_SIZE_MIN,RHYTHM_COMBO_SIZE_MAX,RHYTHM_COMBO_SIZE_STEP,{fine:RHYTHM_COMBO_SIZE_STEP,coarse:RHYTHM_COMBO_SIZE_STEP*2,suffix:'%',label:'字の大きさ'})}</div>
                {/* 濃さ(2026-09-13・ユーザー依頼「コンボ数表記の透過度の設定」) */}
                <div className={wide?'mt-1.5':'mt-2'}>{stepper('comboOpacity',RHYTHM_COMBO_OPACITY_MIN,RHYTHM_COMBO_OPACITY_MAX,RHYTHM_COMBO_OPACITY_STEP,{fine:RHYTHM_COMBO_OPACITY_STEP,coarse:RHYTHM_COMBO_OPACITY_STEP*3,suffix:'%',label:'濃さ（薄くすると透ける）'})}</div>
              </>}
            </>,'出す/出さないと、出す場所（おすすめ・左・中央・右・右上）、字の大きさ（70〜150%）、濃さ（30〜100%）を選べます。上から順に「出す/出さない」「場所」「字の大きさ」「濃さ」です。%の行は2つあり、上が字そのものの大きさ、下が濃さ（100%がいちばん濃く、下げるほど透けてノーツが見やすくなります）です。端へ寄せる3つは、両サイドのマスモンに重ならないところへ出ます。大きさを上げると、端に寄せたときはレーンにかかることがあります。どこに置いても判定・スコア・コンボの数え方は変わりません。',{full:true})}
</div>
</section>
<section data-rhythm-options-group="判定の表示" className={card}>
{!wide&&<h3 className={head}>判定の表示</h3>}
<div className={wide?`mt-1 ${grid}`:`mt-3 ${grid}`}>
{/* ===== 他の音ゲーから取り入れた表示(2026-09-24・ユーザー指示「設定でいじれるように」) ===== */}
{field('ずれの表示',segments('timingDisplay',RHYTHM_TIMING_DISPLAY_LABELS),
              '叩いたタイミングのずれの見せ方です。既定は「FAST/SLOW」です（osu!・Arcaea などにある表示です）。\n「FAST/SLOW」＝これまでどおり、早い・遅いだけを出します。\n「数字も」＝「FAST 23ms」のように、どれだけずれたかを数字でも出します。\n「メーターも」＝数字に加えて、判定ラインのすぐ上に「ずれメーター」を出します。真ん中の白い線がぴったりで、左が早い・右が遅いです。直近12回のずれが目盛りで並び、古いものほど薄くなります。帯の色は判定の色（金＝MARVELOUS・紫＝EXCELLENT・赤＝GREAT・緑＝GOOD・青＝BAD）です。\nFAST/SLOW表示をOFFにしているときは、数字も出ません。判定・スコアはどれでも変わりません。',{full:true})}
{/* 判定の文字を叩いた場所にも(2026-09-29・参考動画から)。既定は OFF */}
{field('叩いた場所に判定',toggle('judgmentAtTap'),
              'ノーツを叩いたとき、判定ラインのその場所にも小さく判定の文字（MARVELOUS・GREAT など）を出します。既定は「OFF」です。\nいつもの真ん中の大きな判定はそのまま出ます。左右どちらの手がずれているかを見分けたいときに使います。判定・スコアは変わりません。')}
{/* ビートクエストの演奏だけの物(r1226-151)。入口が開いている時だけ出す */}
{typeof beatQuestOpen==='function'&&beatQuestOpen()&&field('ダメージの玉',toggle('questOrb'),
              'ビートクエストの演奏で、ノーツを叩くたびに敵へ（防ぐ番は味方へ）飛んでいく光の玉です。既定は「ON」です。\n「OFF」にすると、玉だけが消えて、レーンの上が見やすくなります。ダメージの数字・モンスターの動き・叩いたときの光は、そのまま出ます。ダメージや成績は変わりません。\n演奏の途中でも、一時停止の画面で変えられます。')}
{hellReleased&&field('空中の判定の文字の位置',hellSegments('text',[['below','線の下'],['above','線の上']]),
  'HELL で空中のノーツを叩いたときの判定の文字（MARVELOUS など）を、空中の判定線の下に出すか上に出すかです。既定は「線の下」で、流れてくる空中のノーツに文字が重なりません。')}
</div>
</section>
<section data-rhythm-options-group="画面の数字と表示" className={card}>
{!wide&&<h3 className={head}>画面の数字と表示</h3>}
<div className={wide?`mt-1 ${grid}`:`mt-3 ${grid}`}>
{field('フルコンボ表示',toggle('comboStatusDisplay'),
              'フルコンボ（BAD・MISSなし）が続いているあいだはコンボ数のすぐ上に「FULL COMBO」、全部MARVELOUSのあいだは「ALL MARVELOUS」を小さく出します（プロセカ・CHUNITHM などにある表示です）。途切れたら消えます。')}
{field('自己ベスト比',toggle('paceDisplay'),
              rhythmHudLookNow()
                ?'いまのペースが自己ベストより上か下かを、残り時間の下に「ベスト比 +1,234」のように出します（beatmania IIDX のペースメーカーです）。自己ベストを「曲のここまでの割合」で割り戻した点との差で、上回っていれば緑、下回っていれば赤です。まだ記録が無い曲では出ません。'
                :'いまのペースが自己ベストより上か下かを、レーンの左のふちの経過時間の下に「ベスト比 +1,234」のように出します（beatmania IIDX のペースメーカーです）。自己ベストを「曲のここまでの割合」で割り戻した点との差で、上回っていれば緑、下回っていれば赤です。まだ記録が無い曲では出ません。')}
{/* ライフ表示の大きさ(2026-09-13・ユーザー依頼「ライフ表示が目立たないから
                もっと大きく見やくしてほしい（設定調整可能）」)。既定は150% */}
{field('ライフ表示の大きさ',stepper('lifeDisplaySize',RHYTHM_LIFE_SIZE_MIN,RHYTHM_LIFE_SIZE_MAX,RHYTHM_LIFE_SIZE_STEP,{fine:RHYTHM_LIFE_SIZE_STEP,coarse:RHYTHM_LIFE_SIZE_STEP*5,suffix:'%'}),
              rhythmHudLookNow()
                ?'画面の右上に出るライフ（♥の線と数字）の大きさです。既定は150%です。大きくすると、線が太く長くなり、数字も大きくなります。線の長さは、レーンにかからない所までで止まります。ポーズボタンの場所は変わりません。ライフの減り方・DOWN・判定は変わりません。'
                :'画面の右上に出るライフ（♥のゲージと数字）の大きさです。100%が2026-09-13より前の大きさで、既定は150%です。ゲージは長さも太さも倍率どおりに伸び、数字も大きくなります。横画面ではもともとの長さが倍あるので、そのぶん長く伸びます。ハートだけは伸びをゆるめてあります（ここが行の高さを決めていて、大きくするとポーズボタンがレーンの台形へ寄ってしまうため）。ライフの減り方・DOWNの決まりは変わりません。',{full:true})}
{/* 演奏中は曲名を薄くする(2026-09-27)。既定は ON */}
{field('演奏中は曲名を薄くする',toggle('hudSongFade'),
              '演奏が始まって4秒たつと、左上の曲名とジャケットを薄くします。目線を道に集めやすくするためです。既定は「ON」です。\nポーズ中は元の濃さに戻ります。スコア・ランク・ライフの表示は薄くなりません。')}
{/* 歌詞(2026-12-11 r1211-033)。既定は切。歌詞のある曲だけ、判定ラインの下に出る */}
{field('歌詞',toggle('lyricsDisplay'),
              '歌詞のある曲で、判定ラインの下に今の行と次の行を出します。歌っている所まで1字ずつ色が進みます。既定は「切」です。\n鑑賞のときは、鑑賞のオプションの「歌詞」で出し入れします。')}
{field('レーン発光',segments('laneGlow',RHYTHM_LANE_GLOW_LABELS),null,{full:true})}
{/* ホールド・スライドをなぞる光(2026-11-02 社長「押せてるときは道の押した光が出なくてホールドとかを綺麗になぞってるように」)。既定は ON */}
{field('ホールド・スライドをなぞる光',toggle('holdTrace'),
              'ホールド・スライドを押せているあいだ、押している指の道の光を出さず、代わりに帯そのものを指の所から奥へなぞるように光らせ、指の所に光の玉を出します。月蝕では、スライドをなぞった跡も短く光ります（軽量モードと演出量「最小」では跡を省きます）。上へ立ちのぼる光と左右の光の柱はそのまま出ます。既定は「ON」です。\n指が帯から外れると、帯の光も止まります。タップ・フリック・何もない所を押したときの道の光は、これまでどおりです。演出量「最小」や軽量モードでも出ます。判定・スコアは変わりません。\n「OFF」にすると、これまでの見た目(押している所の道が光る)に戻ります。')}
{hellReleased&&field('空中の道の見え方',hellSegments('lane',[['em','はっきり'],['el','控えめ'],['none','なし']]),
  'HELL で、空中のノーツが流れてくる空中の道をどれくらいはっきり出すかです。既定は「はっきり」です。「なし」にすると、空中の判定線だけになります。判定・スコアは変わりません。',{full:true})}
{/* 空中のノーツの見た目(2026-10-17 社長「空中を本物の3D(段階A)が1番見やすかった。これと今のを設定で選べるようにする」)。既定は「いつもの」 */}
{hellReleased&&field('空中のノーツの見た目',hellSegments('skyNote',[['normal','いつもの'],['3d','立体']]),
  'HELL の空中のノーツを、どんな形で描くかです。既定は「いつもの」です。\n「立体」＝空中のタップを光の当たる立体の箱に、空中のスライドを丸い管にします。真下の床に影が出るのは「クラシック」のときだけです。地上のノーツと道はいつもの見た目のままです。\nノーツの位置・判定・色・スコアはどちらでも変わりません。「立体」は描画方式が「WebGL」のとき(「自動」で WebGL になっているときを含む)だけ効き、「Canvas」のときはいつもの見た目で描きます。',{full:true})}
</div>
</section>
<section data-rhythm-options-group="マスモン" className={card}>
{!wide&&<h3 className={head}>マスモン</h3>}
<div className={wide?`mt-1 ${grid}`:`mt-3 ${grid}`}>
{field('両サイドのマスモン｜濃さ',segments('sideMonsterOpacity',RHYTHM_SIDE_MONSTER_OPACITY_LABELS),
              'レーンの外側の空いたところへ、設定したマスモンが出て拍に合わせて跳ねます。ノーツが見づらいときや、端末が熱くなりやすいときは薄くするか止めてください。',{full:true})}
{/* ★ここが動き方の正本。演出量では止めない(2026-09-13・ユーザー指摘
                「マスモンの動きが演出量で制御されてる / マスモンの動きは別に設定がある」) */}
{field('両サイドのマスモン｜動き',segments('sideMonsterMotion',RHYTHM_SIDE_MONSTER_MOTION_LABELS),
              'レーンの外側のマスモンが拍に合わせて跳ねる動きです。動く・動かないはここだけで決まり、「演出量」を下げても変わりません。止めたいときは「動かない」を選んでください（「軽量モード」を入れたときは、重いものをまとめて止めるためここも止まります）。',{full:true})}
{/* マスモンの項目なので、マスモンの並びへ置く(コンボ数のあいだに挟まっていた) */}
{field('マスモン｜能力中に光らせる',toggle('sideMonsterAbilityHighlight'),null,{full:true})}
{field('マスモン｜能力のカットイン',toggle('monsterCutIn'),
              rhythmHudLookNow()
                ?'マスモンの能力が出たとき、そのマスモンの足もとに、能力の名前が出ます。切っても、能力の残り時間は出ます。鑑賞では、画面の端からマスモンの絵が差し込まれます（「軽量モード」と演出量「最小」では出ません）。'
                :'マスモンの能力が出たとき、画面の端からそのマスモンの絵が差し込まれます。ノーツより後ろに出るので、ノーツは隠れません。「軽量モード」と演出量「最小」では出ません。',{full:true})}
</div>
</section>

</div>}
        {(rfo||tab==='volume')&&<div data-rhythm-options-panel="volume" className={wide?'space-y-2':'space-y-4'}>
<section data-rhythm-options-group="よく触る設定" className={favCard}>
{!wide&&<h3 className={favHead}>よく触る設定</h3>}
<div className={wide?`mt-1 ${grid}`:`mt-3 ${grid}`}>
{field('BGM音量',stepper('bgmVolume',0,RHYTHM_VOLUME_MAX,1,{fine:1,coarse:10}),<div data-rhythm-volume-help><p style={JA_WRAP_STYLE} className={`mt-1 ${note}`}>{jaWrap('この音量はメインゲームの音量設定と別に、モンヒロビートだけで使います。タイトル画面の全体ミュートのみ共通です。')}</p>
            {/* タップ音を10倍にしたので、前に合わせていた人は必ず設定し直すことになる(2026-09-12) */}
            <p style={JA_WRAP_STYLE} className={`mt-2 ${note}`}>{jaWrap('2026-09-12にタップ音を大きくしました（それまでの10倍）。以前に音量を合わせていた場合は、タップ音量を下げるかBGM音量を上げて合わせ直してください。')}</p>
            {/* 上限を200まで開けた(2026-09-12・ユーザー指示)。100の意味は今までと同じ */}
            <p style={JA_WRAP_STYLE} className={`mt-2 ${note}`}>タップ音量は0〜{RHYTHM_NOTE_SE_VOLUME_MAX}まで上げられます（{RHYTHM_VOLUME_MAX}{jaWrap('より上は100上げるごとに2倍の大きさになり、割れないように大きい音だけ丸めて鳴らします）。')}</p>
            <p style={JA_WRAP_STYLE} className={`mt-2 ${note}`}>BGM音量は0〜{RHYTHM_VOLUME_MAX}{jaWrap('まで上げられます。100はこれまでと同じ大きさです。100より上は端末の音量を上げても足りないときの逃げ道で、とくにBGM音量は上げすぎると曲の大きいところが割れて聞こえることがあります。')}</p></div>,{full:true})}
{field('タップ音量',stepper('noteSeVolume',0,RHYTHM_NOTE_SE_VOLUME_MAX,1,{fine:1,coarse:10}),null,{full:true})}
<div data-rhythm-volume-previews className={`grid grid-cols-2 gap-2 ${wide?'':'py-3'}`}>
              <button type="button" onClick={previewBgm} className="mhg-plate thin"><span>BGMを試聴</span></button>
              <button type="button" data-rhythm-se-preview="tap" onClick={()=>RHYTHM_NOTE_SE_RUNTIME.preview(draft,'tap')} className="mhg-plate thin"><span>タップ音を試聴</span></button>
            </div>
</div>
</section>
<section data-rhythm-options-group="タップ音" className={card}>
{!wide&&<h3 className={head}>タップ音</h3>}
<div className={wide?`mt-1 ${grid}`:`mt-3 ${grid}`}>
{field('タップ音',toggle('noteSeEnabled'))}
{/* タップ音のセット(2026-09-26 に種類を選べるようにし、2026-09-27 にタップ・フリック・ロングの終わりの3つの音を持つセットにした。
                ユーザー指示「タップ音を他の音ゲーを見習ってほしい / それを設定で色々変えれるようにしてほしい」)。
                同じ日の夜に音そのものを作り直し、これまでの音は「クラシック」に残した。
                選んだその場でタップの音を1回鳴らす(タップ音がOFFでも、聞き比べのために鳴らす) */}
{field('タップ音のセット',segments('noteSeType',RHYTHM_NOTE_SE_TYPES.filter(releasedForPlayers).map(item=>[item.id,item.label]),id=>RHYTHM_NOTE_SE_RUNTIME.preview({...draft,noteSeType:id,noteSeEnabled:true},'tap')),
              `ノーツを叩いたとき・フリックしたとき・ロングを取り終えたときの音が、セットごとにそろって変わります。${RHYTHM_NOTE_SE_TYPES.filter(releasedForPlayers).map(item=>`${item.label}＝${item.note}`).join('／')}。`,{full:true})}
{field('判定で音を変える',toggle('noteSeJudgeVary'),
              'ONのときは、MARVELOUS・EXCELLENTできらめく音が重なり、GREAT・GOOD・BADとずれるほど小さく・低く・短く鳴ります。耳でも当たり具合が分かります。')}
{field('空打ちの音',toggle('noteSeEmptyEnabled'),'ノーツの無いところを叩いたときの「シャッ」という音です。')}
</div>
</section>
<section data-rhythm-options-group="音ごとの大きさ" className={card}>
{!wide&&<h3 className={head}>音の種類別の大きさ</h3>}
<div className={wide?`mt-1 ${grid}`:`mt-3 ${grid}`}>
{field('フリック音の大きさ',stepper('noteSeFlickVolume',0,RHYTHM_NOTE_SE_PART_VOLUME_MAX,1,{fine:5,coarse:20,suffix:'%'}),
              'タップ音量に対する大きさです。フリックは触れた瞬間ではなく、払えたときに「シュッ」と鳴ります。0%で鳴らしません。',{full:true})}
{field('ロングの終わりの音の大きさ',stepper('noteSeEndVolume',0,RHYTHM_NOTE_SE_PART_VOLUME_MAX,1,{fine:5,coarse:20,suffix:'%'}),
              'ホールド・スライドを最後まで取れたときの音です。タップ音量に対する大きさで、0%で鳴らしません。',{full:true})}
{field('押さえている間の音の大きさ',stepper('noteSeHoldVolume',0,RHYTHM_NOTE_SE_PART_VOLUME_MAX,1,{fine:5,coarse:20,suffix:'%'}),
              'ホールド・スライドを押さえているあいだ、高く細かい「シャラシャラ」ときらめく音が鳴ります。タップ音量に対する大きさで、0%で鳴らしません。',{full:true})}
{/* 刻みの音(2026-10-17)。既定は0%(鳴らさない)。押さえている間の音のすぐ下に並べる */}
{field('ホールド・スライドの刻みの音',stepper('noteSeTickVolume',0,100,1,{fine:5,coarse:20,suffix:'%'}),
              'ホールド・スライドを押さえたまま「刻み」を通るたびに鳴る、短い「チリッ」という音の大きさです。タップ音量に対する大きさで、既定は0%(鳴らしません)。',{full:true})}
{/* 音ごとの試聴。判定ごとは MARVELOUS → GREAT → GOOD の順に続けて鳴らす */}
<div data-rhythm-se-previews className={`grid grid-cols-2 gap-2 ${wide?'col-span-3':'py-3'}`}>
              <button type="button" data-rhythm-se-preview="flick" onClick={()=>RHYTHM_NOTE_SE_RUNTIME.preview({...draft,noteSeEnabled:true},'flick')} className="mhg-plate thin">フリック音</button>
              <button type="button" data-rhythm-se-preview="end" onClick={()=>RHYTHM_NOTE_SE_RUNTIME.preview({...draft,noteSeEnabled:true},'end')} className="mhg-plate thin">ロングの終わり</button>
              <button type="button" data-rhythm-se-preview="hold" onClick={()=>RHYTHM_NOTE_SE_RUNTIME.preview({...draft,noteSeEnabled:true},'hold')} className="mhg-plate thin">押さえている間</button>
              <button type="button" data-rhythm-se-preview="judge" onClick={()=>{['MARVELOUS','GREAT','GOOD'].forEach((id,i)=>setTimeout(()=>RHYTHM_NOTE_SE_RUNTIME.preview({...draft,noteSeEnabled:true},'tap',id),i*260));}} className="min-h-[44px] rounded-xl border border-fuchsia-400/60 bg-fuchsia-950/60 text-[11px] font-black leading-tight text-fuchsia-100">判定の音<span className="block text-[10px] text-fuchsia-300">良い順に3回</span></button>
            </div>
</div>
</section>

</div>}
        {(rfo||tab==='system')&&<div data-rhythm-options-panel="system" className={wide?'space-y-2':'space-y-4'}>
<section data-rhythm-options-group="まとめて決める" className={favCard}>
{!wide&&<h3 className={favHead}>まとめて決める</h3>}
<div className={wide?`mt-1 ${grid}`:`mt-3 ${grid}`}>
{field('描画方式',segments('laneStyle',RHYTHM_LANE_STYLE_CHOICES),
              '「月蝕」は、空中ノーツのある譜面で、長いスライドに合わせて道が傾きます。空中ノーツのない譜面と CHAIN SLIDE では動きません。見本の曲には空中ノーツがないので、見本でも動きません。空中のノーツは側面に光が当たり、真下の地上に影を落としません。軽量モードや演出の自動調整でも傾きは残ります。「月蝕（固定）」で傾きを止められます。視点演出は別に選べます。「クラシック」で以前の見た目に戻せます。判定やスコアは同じです。',{wideFull:true,
              extra:rhythmSingularityOptionNote()&&<p data-rhythm-option-singularity className="mt-1 text-[11px] font-bold leading-snug text-slate-300" style={JA_WRAP_STYLE}>{jaWrap(rhythmSingularityOptionNote())}</p>})}
{draft.laneStyle!=='CLASSIC'&&field('視点演出',toggle('eclipseView'),
              '空中ノーツのある譜面で、スライドの動きに合わせて、道を上から見下ろしたり、低い位置から見たり、奥を左右に振ったりします。CHAIN SLIDE では動きません。見本の曲には空中ノーツがないので、見本でも動きません。最初は「切」です。「月蝕（固定）」で視点演出も切ると、道も視点も動きません。')}
{/* 見た目のおまかせ(2026-09-27)。見た目の設定が増えたので、1回押せばまとめて切り替わるようにする。細かい調整はこの下でできる */}
{field('見た目のおまかせ',<div data-rhythm-look-presets>
              {/* 見本の絵(その見た目で演奏しているところ)を押して選ぶ。押す前に見比べられる。横向きは高さが足りないので絵を出さない */}
              <div className="grid grid-cols-4 gap-1.5">{RHYTHM_LOOK_PRESETS.map(preset=>{const on=rhythmLookPresetOf(draft)===preset.id;return <button type="button" key={preset.id} data-rhythm-look-preset={preset.id} aria-pressed={on}
                onClick={()=>{setDraft(current=>normalizeRhythmSettings({...current,...preset.values}));setMessage(`見た目を「${rfo?RBTO_LOOKS[preset.id]:preset.label}」にしました（まだ保存していません）`);}}
                className={`overflow-hidden rounded-xl border-2 text-[11px] font-black leading-tight ${on?'border-[#fde047] bg-[#151b30] text-[#fde047]':'border-white/15 bg-slate-900 text-slate-200'}`}>
                {!wide&&<img src={preset.image} alt="" aria-hidden="true" loading="lazy" decoding="async" draggable={false} className="block aspect-[240/427] w-full object-cover"/>}
                <span className={`block px-0.5 ${wide?'py-2.5':'py-1.5'}`}>{rfo?RBTO_LOOKS[preset.id]:preset.label}</span></button>;})}</div>
              {!rhythmLookPresetOf(draft)&&<p style={JA_WRAP_STYLE} data-rhythm-look-custom className="mt-1.5 text-center text-[10px] font-bold text-cyan-100/80">{jaWrap('いまは自分で選んだ組み合わせです')}</p>}
            </div>,
              '演奏中の見た目の設定（演出量・ライブ背景・道の演出・判定の演出・ノーツの動き・コンボの節目・にじむ光）を、1回押すだけでまとめて切り替えます。絵は、それぞれの見た目で同じ曲の同じ場面を演奏しているところです。音・判定・操作・画質の設定は変わりません。切り替えたあとも、この下で1つずつ変えられます。\n「軽さ優先」＝1番軽い見た目です。端末が熱くなるとき・カクつくときに。\n「標準」＝最初の設定と同じ見た目です。\n「華やか」＝曲のジャケットの背景・サーチライト・道の演出・判定の演出・ノーツの動き・コンボの節目が加わります。\n「全部のせ」＝1番華やかな見た目です（ライブ背景「ライブ」・にじむ光も入ります。にじむ光は描画方式が WebGL のときだけ効きます）。重くなるので、カクつくときは「華やか」以下にしてください。\n押しただけではまだ保存されません。下の「保存」を押してください。',{full:true})}
{/* 何が起きるのか画面に書いていなかったので、2026-09-13に説明を足した
                (ユーザーからの質問「軽量モードはどういう効果があるの？」) */}
{field('軽量モード',toggle('lightweightMode'),
              '演出量「最小」と同じところまで演出を止めたうえで、さらに細かい動きも切ります。止まるのは、判定ラインで弾ける光と画面のフラッシュ、判定文字が弾む動きと金・虹が流れる動き、コンボ数が跳ねる動きと枠の脈動、100コンボごとのお祝いとフルコンボの大きな表示、モンスターノーツの光と能力名の弾み、判定ラインが拍に合わせて脈打つ動き、両サイドのマスモンの跳ね、明るさがじわっと変わる動きです。判定・判定窓・スコア・ライフ・譜面・音は一切変わりません。端末が熱くなるときや、演出量「標準」でもカクつくときに使ってください。',{full:true})}
{/* 「少なめ」が何を止めるのかを、ここで言い切る(2026-09-13・Android勢から
                「重い」との声)。判定文字の金の帯・虹の流れは毎フレーム字を塗り直すので、
                動きがカクつく端末ではここがいちばん効く */}
{field('演出量',segments('effectAmount',RHYTHM_EFFECT_LABELS),
              '重い順に「最大」「多め」「標準」「最小」の4段で、既定は「標準」です。判定・判定窓・スコアはどの段でも変わりません。\n「最大」＝2026-09-13より前の見た目そのまま。判定文字の金色の帯や虹が流れ、判定ラインが拍に合わせて脈打ち、コンボ数が跳ね、両サイドのマスモンも跳ねます。\n「多め」＝判定文字の流れと光のにじみだけ止めます（色・大きさはそのまま）。\n「標準」＝それに加えて、曲のあいだずっと動き続けるものを止めます。判定ラインの脈打ち、コンボ数の跳ねと枠の脈動、判定文字が出た瞬間に弾む動き、ノーツを取り切ったときの光です。判定ラインで弾ける光・100コンボごとのお祝い・フルコンボの大きな表示は残るので、手ごたえは変わりません。両サイドのマスモンの動きはここでは変わりません（専用の「両サイドのマスモン｜動き」で決めます）。\n「最小」＝ノーツ・フリックを取ったときに判定ラインで弾ける光だけを出し、ほかの演出（判定文字やコンボ数の弾み、画面のフラッシュ、100コンボごとの演出、フルコンボの大きな表示、モンスターノーツの大きな光）は出しません。モンスターノーツの光も、ふつうのノーツと同じ大きさになります。高精細な画面では、ノーツを描く細かさも3倍から2倍に下げて軽くします（見た目はほんの少しやわらかくなります）。',{full:true})}
{/* 重いときは演出を自動で控えめにする(2026-09-27)。既定は ON */}
{field('重いときは演出を自動で控えめに',toggle('autoEffectDown'),
              '演奏中にカクつきが続いたら、重い演出から順に自動で控えめにします。既定は「ON」です。保存してある設定は変わらず、アプリを開き直すと元に戻ります。判定・スコアは変わりません。\n下げる順番は、にじむ光 → ライブ背景「ライブ」を「派手」に → 道の演出・ノーツの動き → 判定の演出・コンボの節目 → ライブ背景を「控えめ」→「シンプル」です。\n画質を「自動」にしているときは、先に画質を下げ、それでもカクつくときに演出を下げます。')}
</div>
</section>
{/* 演出を組ごとに(2026-11-01 社長「演出量とか背景を別に細かく設定したい」)。組の頭にこれまでのスイッチ(土台)、その下に1つずつ選ぶ項目(fx)。
    縦は組の見出しを押して開く。横は左に組の一覧・右にその組の中身。1つずつ選ぶ項目は「おまかせ」が既定で、おまかせは上の「まとめて決める」と土台どおり */}
<div data-rhythm-fx-groups className={wide?'flex gap-2':'space-y-3'}>
{wide&&<div data-rhythm-fx-group-list className="flex w-[140px] shrink-0 flex-col gap-1.5">{RHYTHM_FX_GROUPS.map(([id,name])=><button type="button" key={id} data-rhythm-fx-group-tab={id} aria-pressed={fxGroupNow===id} onClick={()=>setFxGroup(id)} className={`flex min-h-[44px] items-center gap-1 rounded-xl border px-2 text-left text-[12px] font-black ${fxGroupNow===id?'border-fuchsia-300 bg-slate-800 text-white':'border-white/10 bg-slate-900 text-slate-300'}`}><span>{name}</span><small className="ml-auto text-[10px] font-bold text-slate-400">{fxGroupSummary(id)}</small></button>)}</div>}
<div className={wide?'min-w-0 flex-1 space-y-2':'space-y-3'}>
{fxGroupShown('stage')&&<section data-rhythm-options-group="背景" data-rhythm-fx-group="stage" className={card}>
{!wide&&<button type="button" data-rhythm-fx-group-head="stage" aria-expanded={fxGroup==='stage'} onClick={()=>setFxGroup(cur=>cur==='stage'?null:'stage')} className={`flex w-full items-center gap-2 text-left ${head}`}><span aria-hidden="true" className="text-cyan-300/80">{fxGroup==='stage'?'▼':'▶'}</span>背景<span data-rhythm-fx-group-badge className="rounded-full bg-slate-700 px-2 py-0.5 text-[11px] font-black text-slate-100">{fxGroupSummary('stage')}</span><small className="ml-auto text-[11px] font-bold text-slate-400">{fxGroupCount('stage')}項目</small></button>}
{fxGroupOpen('stage')&&<div className={wide?`mt-1 ${fxGrid}`:`mt-3 ${fxGrid}`}>
<div className={wide?'col-span-2':undefined}>
{field('背景の絵',segments('stageTheme',stageChoices,null,stageChoice[0]),
              '「おまかせ」では月蝕に「月夜の聖堂」、クラシックに「星渡りの夜」を合わせます。絵だけを選び直しても道やノーツの見た目は変わりません。',
              {extra:!wide&&rhythmMoonBackdrop(draft)?<img src={RHYTHM_ECLIPSE_ART} alt="月夜の聖堂" width="1672" height="941" decoding="async" loading="lazy" className="mx-auto mt-2 block w-full max-w-xs rounded-xl"/>:null})}
</div>
{/* 1秒に描く回数(2026-09-24)。既定は「端末に合わせる」(これまでの動き)。
                120Hz以上の画面でだけ効く。60Hz・90Hzの画面ではどちらを選んでも同じ */}
{/* 背景の演出(2026-09-24・ユーザー指示「設定ありきで派手な感じにしたい」)。既定はシンプル(操作感を変えないため) */}
{field('ライブ背景',segments('stageEffect',RHYTHM_STAGE_EFFECT_LABELS),
              '演奏中のレーンの後ろの演出です。既定は「シンプル」（これまでの見た目）です。判定・スコアはどれでも変わりません。\n「ライブ」＝「派手」に加えて、ライブ会場のようにします。サーチライトが曲の拍に合わせて明るくなり、レーザーが小節ごとに向きと色を変えて走り、道の両側には観客のペンライトが奥までずらりと並び、拍に合わせて揺れます。ペンライトの色もコンボが伸びるほど変わります。1番重い段なので、端末が熱くなるときは下げてください。絵を描くのが得意な専用の部分（GPU）が無い端末では「派手」と同じになります。\n「派手」＝曲のジャケットをぼかして背景に敷き、ノーツが判定ラインへ来るタイミングで背景が光ります。コンボが伸びるほど光の色が熱くなり（水色→桃→金→白金）、モンスターノーツでは金色に大きく光ります。左右からサーチライトが揺れ、光の粒が舞います。\n「控えめ」＝ジャケットの背景とタイミングの光だけにします（動き続けるサーチライトと光の粒は出しません）。\n「シンプル」＝これまでの見た目のままです。\n軽量モードのときは「シンプル」になります。演出量「最小」では、サーチライト・光の粒・レーザー・ペンライトは出しません。',{full:true})}
{RHYTHM_FX_ITEMS.filter(item=>item.group==='stage').map(fxField)}
</div>}
</section>}
{fxGroupShown('road')&&<section data-rhythm-options-group="道" data-rhythm-fx-group="road" className={card}>
{!wide&&<button type="button" data-rhythm-fx-group-head="road" aria-expanded={fxGroup==='road'} onClick={()=>setFxGroup(cur=>cur==='road'?null:'road')} className={`flex w-full items-center gap-2 text-left ${head}`}><span aria-hidden="true" className="text-cyan-300/80">{fxGroup==='road'?'▼':'▶'}</span>道<span data-rhythm-fx-group-badge className="rounded-full bg-slate-700 px-2 py-0.5 text-[11px] font-black text-slate-100">{fxGroupSummary('road')}</span><small className="ml-auto text-[11px] font-bold text-slate-400">{fxGroupCount('road')}項目</small></button>}
{fxGroupOpen('road')&&<div className={wide?`mt-1 ${fxGrid}`:`mt-3 ${fxGrid}`}>
{/* 道の演出(2026-09-26・ユーザー指示「重くなると思うから設定で切り替えられる前提で作って」)。既定は OFF */}
{field('道の演出',toggle('roadFx'),
              '演奏中の道(レーン)を、曲に合わせて動かします。既定は「OFF」です。判定・スコア・叩く位置は変わりません。\n曲の拍ごとに細い線が奥から流れてきて、小節の頭では明るい線になります。道の左右のふちが拍に合わせて光り、道の奥はもやに溶けて、その先の光が小節ごとに脈打ちます。\n少し重くなるので、端末が熱くなるときは OFF のままにしてください。演出量が「最小」のときと軽量モードでは出ません。\n変えた設定は、次に遊ぶ曲から使われます。')}
{/* 盛り上がりの光(2026-09-29・ユーザー指示「最初は OFF・オプションで出せる」)。既定は OFF */}
{field('盛り上がりの光',toggle('climaxFx'),
              'サビなど曲が1番盛り上がるところに入ると、道の両側に光の筋が奥から流れてきます。既定は「OFF」です。判定・スコア・叩く位置は変わりません。\n盛り上がるところは曲ごとに決まっていて、そこを抜けると光はゆっくり消えます。曲の中でもとくに盛り上がるところほど光が濃くなります。\n演出量が「最小」のときと軽量モードでは出ません。')}
{RHYTHM_FX_ITEMS.filter(item=>item.group==='road').map(fxField)}
</div>}
</section>}
{fxGroupShown('note')&&<section data-rhythm-options-group="ノーツ" data-rhythm-fx-group="note" className={card}>
{!wide&&<button type="button" data-rhythm-fx-group-head="note" aria-expanded={fxGroup==='note'} onClick={()=>setFxGroup(cur=>cur==='note'?null:'note')} className={`flex w-full items-center gap-2 text-left ${head}`}><span aria-hidden="true" className="text-cyan-300/80">{fxGroup==='note'?'▼':'▶'}</span>ノーツ<span data-rhythm-fx-group-badge className="rounded-full bg-slate-700 px-2 py-0.5 text-[11px] font-black text-slate-100">{fxGroupSummary('note')}</span><small className="ml-auto text-[11px] font-bold text-slate-400">{fxGroupCount('note')}項目</small></button>}
{fxGroupOpen('note')&&<div className={wide?`mt-1 ${fxGrid}`:`mt-3 ${fxGrid}`}>
{/* ノーツの色の組(B5・2026-11-07 社長「4つとも入れる」)。種類ごとの色分けはそのままで、色味だけ替える */}
{field('ノーツの色',segments('notePalette',RHYTHM_NOTE_PALETTE_CHOICES),
              'ノーツの色の組み合わせです。既定は「標準」（これまでの色）です。判定・スコアは変わりません。\n「パステル」＝やわらかい色。「ネオン」＝くっきり光る色。「見分けやすい」＝色の見え方に左右されにくい組み合わせで、ノーツのまわりの光を出しません。\nTAP・HOLD・SLIDE・FLICK などの種類ごとに色が分かれているのは、どれを選んでも同じです。次に演奏を始めたときから変わります。',{full:true})}
{/* ノーツの形(2026-11-07 社長「ノーツの形も何種類か作って選べるようにしたい」→ 8つ全部)。下の見本は、いま選んでいる色と形で描く(色と形の見本はここに1つ) */}
{field('ノーツの形',<>{segments('noteShape',RHYTHM_NOTE_SHAPE_CHOICES)}
  {/* 選んでいる色と形で、ノーツの種類ごとの見本を並べる(2026-11-07 社長「各ノーツごとにどうかわるか」)。描き手はゲームと同じ。選びかえるとその場で描き直す */}
  <div data-rhythm-note-look-preview={(draft.notePalette||'STANDARD')+':'+(draft.noteShape||'STANDARD')} className={`mt-1 grid ${wide?'grid-cols-3':'grid-cols-6'} gap-1 rounded-lg bg-slate-950/70 p-1`}>
    {[['TAP','TAP'],['HOLD','HOLD'],['SLIDE','SLIDE'],['FLICK','FLICK'],['FLICK_LEFT','横(左)'],['FLICK_RIGHT','横(右)']].map(([kind,label])=><div key={kind} className="flex min-w-0 flex-col items-center">
      <RhythmNoteSwatch kind={kind} width={46} height={30} look={{palette:draft.notePalette||'STANDARD',shape:draft.noteShape||'STANDARD'}}/>
      <small className="truncate text-[8px] font-bold leading-tight text-slate-400">{label}</small></div>)}
  </div></>,
              'ノーツの形です。既定は「標準」（これまでの形）です。判定・スコア・叩く位置は変わりません。\n「まる」＝両はしが丸い。「ひし形」＝まん中が厚いひし形。「Vの字」＝下向きに折れた形。「中抜き」＝太い枠だけ。「ドット」＝四角を並べた形。「宝石」＝面を切った宝石。「肉球」＝まん中に肉球のメダル。\nノーツの左右のはしとまん中の位置は、どの形でも同じです。ひし形・Vの字・宝石は、上下に少しはみ出して見えます。\nTAP・HOLD・SLIDE・FLICK などの種類ごとの色分けと、フリックの矢印は、どの形でも同じです。マスモンのノーツは形が変わりません。次に演奏を始めたときから変わります。',{full:true})}
{field('ノーツの動き',toggle('noteMotionFx'),
              'フリックの矢印と、SLIDE の帯に動きを付けます。既定は「OFF」です。判定・スコア・叩く位置は変わりません。\n上へ払うフリックは矢印が3段に重なり、光が下から上へ流れます。横へ払うフリックは、払う向きへ山形の残像が流れます。SLIDE は、帯の上を判定ラインへ向かって光の波が流れます。\n演出量が「最小」のときと軽量モードでは出ません。')}
{/* にじむ光(2026-09-26・ユーザー指示「見た目の向上＋軽量化」の3。既定は OFF)。WebGL で描いているときだけ効く */}
{field('にじむ光',toggle('noteBloom'),
              'ノーツの光や、ノーツを取ったときの光のまわりを、ふわっとにじませます。既定は「OFF」です。判定・スコアは変わりません。\n描画方式が「WebGL」のとき(「自動」で WebGL になっているときを含む)だけ効きます。「Canvas」のときは何も変わりません。\n光を小さな絵にぼかしてから重ねるので、GPU の仕事が少し増えます。端末が熱くなるときは OFF にしてください。演出量「最小」と軽量モードでは出しません。')}
{/* モンスターノーツだけを軽くしたい人向け(2026-09-13・ユーザー依頼
                「設定でモンスターノーツを踏んだときの軽量化バージョンもほしい」) */}
{field('モンスターノーツの演出',segments('monsterNoteEffect',RHYTHM_MONSTER_EFFECT_LABELS),
              'モンスターノーツを取ったときの演出の強さです。重い順に「多め」「標準」「少なめ」「最小」の4段で、既定は「標準」です。\n「多め」＝画面全体が金色に光り、粒も大きく、そのマスモンが大きく跳ねます。\n「標準」＝全画面の光をやめます（1番重いのがこの描き直しです）。粒と跳ねは残ります。\n「少なめ」＝光る粒もふつうのノーツと同じになり、跳ねもやめます。\n「最小」＝ノーツに乗るマスモンの絵を出さなくなります。この絵だけはふつうのノーツと違って、流れているあいだずっと位置と大きさを書き換えているので、ここを止めると1番効きます。さらに、取ったその瞬間に走っていた両サイドのマスモンへの反応（見た目の切り替えと700msのタイマー）も丸ごとやめます。どれがモンスターノーツかは金色の粒で分かります。能力名の大きな表示も出ません。\nどの段でも、音・振動・能力の効果はそのまま残ります（効いていることは左上のバッジでも分かります）。',{full:true})}
{RHYTHM_FX_ITEMS.filter(item=>item.group==='note').map(fxField)}
</div>}
</section>}
{fxGroupShown('judge')&&<section data-rhythm-options-group="判定" data-rhythm-fx-group="judge" className={card}>
{!wide&&<button type="button" data-rhythm-fx-group-head="judge" aria-expanded={fxGroup==='judge'} onClick={()=>setFxGroup(cur=>cur==='judge'?null:'judge')} className={`flex w-full items-center gap-2 text-left ${head}`}><span aria-hidden="true" className="text-cyan-300/80">{fxGroup==='judge'?'▼':'▶'}</span>判定<span data-rhythm-fx-group-badge className="rounded-full bg-slate-700 px-2 py-0.5 text-[11px] font-black text-slate-100">{fxGroupSummary('judge')}</span><small className="ml-auto text-[11px] font-bold text-slate-400">{fxGroupCount('judge')}項目</small></button>}
{fxGroupOpen('judge')&&<div className={wide?`mt-1 ${fxGrid}`:`mt-3 ${fxGrid}`}>
{/* 判定の演出・ノーツの動き・コンボの節目の演出(2026-09-27・ユーザー指示「全部やって」)。どれも既定は OFF */}
{field('判定の演出',toggle('judgmentFx'),
              'GREAT 以上の判定のとき、判定の文字の後ろで光がはじけ、文字が大きく弾みます。既定は「OFF」です。判定・スコアは変わりません。\n光の色は判定の色（GREAT は赤、EXCELLENT は桃紫、MARVELOUS は金）で、ぴったりの MARVELOUS では虹色の光が走ります。\n判定のたびに動くので少し重くなります。演出量が「最小」のときと軽量モードでは出ません。')}
{/* 押したときの光(2026-10-15・社長「演出量を最小にしても、フリックとかのタップ時の光は出る設定がほしい」)。既定は「おまかせ」(これまでの見た目) */}
{field('押したときの光',segments('tapLight',RHYTHM_TAP_LIGHT_LABELS),
              'ノーツを取った瞬間に判定ラインで弾ける光（TAP・フリックの炎・ホールドやスライドを押し切ったときの光）を、演出量とは別に決めます。既定は「おまかせ」です。判定・スコアは変わりません。\n「おまかせ」＝演出量に合わせます。演出量「最小」では、この光だけを出します。軽量モードでは出ません。\n「いつも出す」＝軽量モードでも、この光だけは出します。判定文字やコンボ数の弾み、画面のフラッシュ、両サイドのマスモンの跳ねなど、ほかの演出は止まったままです。モンスターノーツの光も、ふつうのノーツと同じ大きさになります。',{full:true})}
{hellReleased&&field('空中を叩いた柱の光',hellSegments('hit',[['far','奥まで'],['on','短い'],['off','出さない']]),
  'HELL で空中のノーツを叩いたとき、空中の判定線から立ち上がる光の柱です。既定は「奥まで」で、空中の道に沿って奥の端まで伸びます。「短い」は地上と同じ長さ、「出さない」で光の柱を出しません。判定・スコアは変わりません。',{full:true})}
{RHYTHM_FX_ITEMS.filter(item=>item.group==='judge').map(fxField)}
</div>}
</section>}
{fxGroupShown('combo')&&<section data-rhythm-options-group="コンボ" data-rhythm-fx-group="combo" className={card}>
{!wide&&<button type="button" data-rhythm-fx-group-head="combo" aria-expanded={fxGroup==='combo'} onClick={()=>setFxGroup(cur=>cur==='combo'?null:'combo')} className={`flex w-full items-center gap-2 text-left ${head}`}><span aria-hidden="true" className="text-cyan-300/80">{fxGroup==='combo'?'▼':'▶'}</span>コンボ<span data-rhythm-fx-group-badge className="rounded-full bg-slate-700 px-2 py-0.5 text-[11px] font-black text-slate-100">{fxGroupSummary('combo')}</span><small className="ml-auto text-[11px] font-bold text-slate-400">{fxGroupCount('combo')}項目</small></button>}
{fxGroupOpen('combo')&&<div className={wide?`mt-1 ${fxGrid}`:`mt-3 ${fxGrid}`}>
{field('コンボの節目',toggle('comboMilestoneFx'),
              'コンボが100のくぎりに届くたび（100・200・300…）、コンボ数のまわりに金の光の輪が広がります。既定は「OFF」です。判定・スコアは変わりません。\n「100 COMBO」の大きな数字は、この設定に関係なくこれまでどおり出ます。コンボ数を出さない設定のときは、光の輪も出ません。演出量が「最小」のときと軽量モードでは出ません。')}
{RHYTHM_FX_ITEMS.filter(item=>item.group==='combo').map(fxField)}
</div>}
</section>}
</div>
</div>
<section data-rhythm-options-group="端末" className={card}>
{!wide&&<h3 className={head}>端末</h3>}
<div className={wide?`mt-1 ${grid}`:`mt-3 ${grid}`}>
{field('描く回数',segments('frameRateMode',RHYTHM_FRAME_RATE_LABELS),
              '演奏中に1秒あたり何回画面を描くかです。既定は「端末に合わせる」（これまでの動き）です。端末が熱くなるときは「省電力」を試してください。\n「省電力」＝120Hz以上のなめらかな画面の端末で、描く回数を毎秒60回ほどに抑えます。端末が熱くなりにくく、電池も長持ちします。ノーツの流れは60Hzの端末と同じなめらかさになります。\n「端末に合わせる」＝画面の速さのまま描きます（毎秒120回など）。いちばんなめらかですが、そのぶん熱くなりやすくなります。\n判定の正確さはどちらでも変わりません。60Hz・90Hzの画面の端末では、どちらを選んでも同じです。',{full:true})}
{/* 画質(2026-09-26・ユーザー指示「画質の設定を入れて」)。既定は「高」(これまでの細かさ) */}
{field('画質',segments('renderQuality',RHYTHM_RENDER_QUALITY_LABELS),
              '演奏中に描くノーツ・光・背景を、どこまで細かく描くかです。既定は「高」（これまでの見た目）です。端末が熱くなるときは下げてみてください。判定・スコア・叩く位置はどれでも変わりません。\n「自動」＝「高」で始め、演奏中に動きが詰まるようなら「標準」→「省電力」と自動で下げます。下げた画質は、アプリを開き直すまで次の曲にも引き継ぎます。\n「高」＝1番細かく描きます。\n「標準」＝少しだけ粗く描きます。スマホの画面ではほとんど見分けがつかず、端末の負担が減ります。\n「省電力」＝さらに粗く描きます。ノーツのふちが少しやわらかく見えますが、端末が1番熱くなりにくくなります。')}
{/* 描画方式(2026-09-26・ユーザー指示「設定で選べるようにしてほしい」「専門用語使っていいから説明で補完しよう」)。
                既定は「自動」(2026-09-26・ユーザー指示「WebGLをデフォルトにしたい」)。ボタンは専門用語のまま、何で描くのかを説明に書く */}
{field('描画方式',<>{segments('noteDrawMode',RHYTHM_NOTE_DRAW_LABELS)}
              {/* いまの選び方で、この端末ではどちらで描くか(「自動」の結果を実機で確かめられるように)。
                  デバッグ画面の指定があればそれも含めて決める(rhythmWebglNotesActive)。見極めは初回の1回だけ */}
              <p data-rhythm-draw-mode-now className="mt-1.5 text-center text-[10px] font-bold text-cyan-100/80">この端末では「{rhythmWebglNotesActive(draft.noteDrawMode)?'WebGL':'Canvas'}」で描きます</p></>,
              'ノーツと、ノーツを取ったときの光を、何で描くかです。既定は「自動」です。形・色・判定・スコア・叩く位置はどれでも変わりません（光の輝き方と「にじむ光」だけは、WebGL のときに変わります）。\n「自動」＝端末に絵を描くのが得意な専用の部分（GPU）があれば「WebGL」、無ければ「Canvas」で描きます。\n「Canvas」＝スマホの頭脳にあたる部分（CPU）が、毎回の絵を描いて画面へ渡します。どの端末でも同じように動く、これまでの描き方です。\n「WebGL」＝GPU にノーツと光をまとめて任せて描きます。ライブ背景も GPU で1枚にまとめて描きます。演出量やライブ背景を上げたときのカクつきや、端末の熱さが減りやすい描き方です。ノーツの光や叩いたときの光は、重なるほど白く輝くように描きます（光の見え方だけが「Canvas」と少し違います）。うまく表示できない端末や、演奏の途中でうまく描けなくなったときは、自動で「Canvas」に戻ります。\n変えた描画方式は、次に遊ぶ曲から使われます。')}
</div>
</section>
<section data-rhythm-options-group="その他" className={card}>
{!wide&&<h3 className={head}>その他</h3>}
<div className={wide?`mt-1 ${grid}`:`mt-3 ${grid}`}>
{field('曲選びで試聴する',toggle('songPreviewEnabled'))}
{field('タップ時の振動',toggle('vibrationEnabled'),!RHYTHM_HAPTICS.supported()?'この端末は振動に対応していないため、入れても振動しません（音とエフェクトはそのまま出ます）。':null,{extra:<>
              {/* この端末で振動できるかを出す。iPhoneのSafariには振動のしくみが無い時期が長く、
                  「設定はあるのに何も起きない」状態になっていたため(2026-09-05の指摘) */}
              <button type="button" data-rhythm-vibration-test disabled={!RHYTHM_HAPTICS.supported()}
                onClick={()=>RHYTHM_HAPTICS.tap(26)}
                className="mhg-chip mt-2">振動を試す</button>
            </>})}
{/* 【2026-09-05・ユーザー相談】「演奏中のみ物理的に端末の通知を出さないようにすることは可能？
                オプションでオンオフできて」。できる範囲は端末とブラウザで違うので、
                何が起きるかを必ず添える(黙って効かないのがいちばん困る)。 */}
{field('演奏中は通知を出さない',toggle('quietDuringPlay'),<>{helpWrap(rhythmQuietModeSupportText())}</>)}
{/* みんなで対戦の演奏中に、ほかの人の順位・スコア・コンボの札を出すか(2026-11-11。部屋の上の帯の 📊 と同じ値) */}
{field('「みんなで遊ぶ」の演奏中に、みんなのスコアを出す',toggle('multiLiveBoard'))}
{/* 部屋のメンバー札の上の吹き出し(2026-11-23 r1119-135)。切でもチャットの欄には残る */}
{field('部屋のメンバーの吹き出しを出す',toggle('multiMemberBubble'),'切にしても、発言はチャットの欄で読めます。')}
</div>
</section>
{!RHYTHM_HAPTICS.supported()&&<p style={JA_WRAP_STYLE} data-rhythm-vibration-unsupported className={`rounded-xl border border-amber-300/30 bg-amber-950/30 px-3 py-2 ${note} text-amber-200`}>{jaWrap('この端末は振動に対応していないため、入れても振動しません（音とエフェクトはそのまま出ます）。')}</p>}
</div>}
        {!wide&&<p style={JA_WRAP_STYLE} className="rounded-xl border border-cyan-400/25 bg-cyan-950/25 px-3 py-2 text-[10px] leading-relaxed text-cyan-100">{jaWrap('判定を甘くする設定ではありません。端末ごとの見え方・音量・タイミングを調整する項目です。')}</p>}
      </div>);
  const leaveDialog=leaveAsk&&<ModalSheet title="変更が保存されていません" stone="violet" zIndex={9000} dataProps={{'data-rhythm-options-leave':'',onClick:()=>setLeaveAsk(false)}}>
      <p style={JA_WRAP_STYLE} className="mh-win-note mb-3 text-center">{jaWrap('このまま戻ると、いま変えた設定は元に戻ります。')}</p>
      <div className="mh-win-stack">
        <ModalSheetButton kind="go" data-rhythm-options-leave-save onClick={saveAndBack}>保存して戻る</ModalSheetButton>
        <ModalSheetButton data-rhythm-options-leave-discard onClick={()=>{setLeaveAsk(false);onBack();}}>保存せずに戻る</ModalSheetButton>
        <ModalSheetButton back data-rhythm-options-leave-cancel onClick={()=>setLeaveAsk(false)}>設定を続ける</ModalSheetButton>
      </div>
    </ModalSheet>;
  const collectRows=()=>{rowSink.rows=[];panels();const rows=rowSink.rows;rowSink.rows=null;return rows;};
  if(rfo)return <RefreshBeatOptions draft={draft} setDraft={setDraft} setMessage={setMessage} collectRows={collectRows} rowSink={rowSink} hellDraft={hellReleased?hellDraft:null} dirty={dirty} message={message}
    onReset={resetDraft} onSave={saveDraft} onBack={requestBack} onBig={onPreview?()=>onPreview(draft,hellDraft):null} onLive={onLive||(()=>{})}
    previewEntries={previewEntries} breederName={breederName} leaveDialog={leaveDialog} questVolume={questVolume} openPick={calibrationResult?'timing':''}/>;
  // 端末を回した横は左右に切り欠き(ノッチ)が来るので、左右の安全域も取る(縦・🔄横では0。r1119-147 の検査で見つけた)
  return <main data-rhythm-options className="flex flex-1 min-h-0 flex-col overflow-hidden bg-slate-950 text-white" data-monbeat-solo-options={soloOptionsSkin?"":undefined} style={{paddingTop:'var(--mh-sa-top)',paddingLeft:'var(--mh-sa-left, 0px)',paddingRight:'var(--mh-sa-right, 0px)'}}>
    {soloOptionsSkin&&<><style data-rhythm-solo-options-deck>{RHYTHM_SOLO_OPTIONS_DECK}</style><style data-rhythm-solo-options-controls>{RHYTHM_SOLO_OPTIONS_CONTROLS}</style></>}
    {/* ★横持ちは**高さ**が足りない(390pxしかない)。縦持ちで2段だった「見出し」と「タブ」を、
        横持ちでは**1行へ並べる**。これだけで中身へ回せる高さが50pxほど増える。
        押す場所(戻る・タブ)は44pxのまま縮めない。 */}
    <div data-rhythm-options-bar className={`z-10 shrink-0 border-b border-cyan-400/15 bg-slate-950/95 ${wide?'flex items-center gap-3':''}`}>
      <header className={`flex shrink-0 items-center gap-2 px-3 ${wide?'py-1':'py-2'}`}><button aria-label="戻る" onClick={requestBack} className="flex min-h-[44px] min-w-[44px] items-center gap-0.5 px-1 text-slate-300"><ArrowLeft size={20}/><span className="whitespace-nowrap text-[11px] font-black">戻る</span></button><h2 className={`whitespace-nowrap font-black ${wide?'text-[16px]':'text-[20px]'}`}>オプション</h2>
        {/* いまの設定(保存前)で演奏画面がどう見えるかを、本物の演奏画面の見本で見る(2026-11-11 社長「現在の設定での画面が分からないから見れるようにしたい」) */}
        {onPreview&&<button type="button" data-rhythm-option-preview-open onClick={()=>onPreview(draft,hellDraft)} aria-label="いまの設定で演奏画面を見てみる"
          className="mhg-plate thin ml-auto shrink-0 whitespace-nowrap">
          <span>見てみる ▶</span></button>}</header>
      {/* いま見ているタブだけ色を変え、下へ小さな三角を出して「ここの中身」と分かるようにする */}
      <nav data-rhythm-options-tabs className={`grid shrink-0 grid-cols-4 px-3 ${wide?'min-w-0 flex-1 gap-1.5 pb-0 pl-0 pr-3':'gap-2 pb-2'}`}>
        {RHYTHM_OPTION_TABS.map(([id,text])=><button type="button" key={id} data-rhythm-options-tab={id} aria-pressed={tab===id} onClick={()=>changeTab(id)}
            className={`relative rounded-xl border text-[13px] font-black ${wide?'min-h-[38px]':'min-h-[44px]'} ${tab===id?'border-amber-200 bg-amber-400 text-slate-950':'border-white/15 bg-slate-800 text-slate-300'}`}>
          {text}{tab===id&&!wide&&<span aria-hidden="true" className="absolute -bottom-[7px] left-1/2 -translate-x-1/2 border-x-[6px] border-t-[7px] border-x-transparent border-t-amber-300"/>}
        </button>)}
      </nav>
    </div>
    <div ref={scrollRef} data-rhythm-options-scroll className={`flex-1 min-h-0 overflow-y-auto mh-scroll ${wide?'px-3 pb-2 pt-1.5':'px-3 pb-5 pt-3'}`}>
      {panels()}
    </div>
    <footer data-rhythm-options-actions className={`z-20 shrink-0 border-t border-cyan-400/25 bg-slate-950/98 px-3 shadow-[0_-8px_24px_rgba(2,6,23,.72)] ${wide?'pt-1.5':'pt-2'}`} style={{paddingBottom:'calc(.5rem + var(--mh-sa-bottom))'}}>
      {/* 保存し忘れないように: 変えたら「まだ保存していません」の1行と、保存の厚い板。変えていないときは薄い板の「保存済み」 */}
      {message?<p role="status" className="mb-1 text-center text-[11px] font-black text-amber-300">{message}</p>
        :dirty&&<p data-rhythm-options-unsaved style={JA_WRAP_STYLE} className="mb-1 text-center text-[11px] font-black text-amber-300">{jaWrap('変えた設定はまだ保存していません')}</p>}
      {/* 横持ちでは中央寄せで細くする(横いっぱいのボタンは押しにくいだけで、場所も食う) */}
      <div className={`mx-auto grid grid-cols-[.9fr_1.1fr] items-end gap-3 ${wide?'max-w-[520px]':''}`}><button type="button" onClick={resetDraft} className="mhg-plate thin"><span>最初の設定に戻す</span></button><button type="button" onClick={saveDraft} data-rhythm-options-save data-dirty={dirty?'true':'false'} className={`mhg-plate${dirty?'':' thin'}`} style={wide&&dirty?{minHeight:44}:undefined}><span>{dirty?'変更を保存':'保存済み'}</span></button></div>
    </footer>
    {leaveDialog}
  </main>;
};
// モンスターノーツ用のマスモン設定。音ゲーデバッグ画面と体験版ホームの両方から使うため、
// 画面の中へ直接書かずにここで1つにまとめてある。中身と操作はどちらから開いても同じ。
// ============================================================================
// 曲えらび(曲選択画面)
// ============================================================================
// 2026-09-05・ユーザーが示した音ゲーの曲選択画面を参考にした構成。
//   ・真ん中に曲の一覧。1行に「楽曲Lv.」「絵」「曲名」「遊べる難易度」
//   ・選んだ曲の大きな絵と、難易度ボタン、ランダム、決定
//   ・左の「ジャンルタブ」は曲が増えてから足す(いまは曲が少ないので置かない)
//   ・オプション(音ゲー設定)とマスモン設定へはヘッダーから入る
//   ・全国ランキングは曲ごとなので、選んだ曲の欄に置く
// 縦画面では一覧が上・選んだ曲が下、横画面では左右に並ぶ(landscape:)。

// 難易度の色。EASY=緑 / NORMAL=青 / HARD=橙 / EXPERT=赤 / MASTER=紫。
// 一覧のひし形も難易度ボタンも同じ色を使い、画面のどこでも同じ意味になるようにする。
// text … 字だけに色を付けたいところ(リザルトの題名・ランキングの行・スコア詳細)用。
//   2026-09-13・ユーザー指示「マスターとかランクとかコンボ数とかも色が
//   決められてるやつは色つけたい」。off には枠の色も混ざっているので別に持つ。
const RHYTHM_DIFFICULTY_TONE=Object.freeze({
  EASY:  Object.freeze({solid:'bg-emerald-600',badge:'from-emerald-500 to-emerald-700',dot:'bg-emerald-400', on:'border-emerald-300 bg-emerald-600 text-white', off:'border-emerald-400/40 text-emerald-200', text:'text-emerald-300'}),
  NORMAL:Object.freeze({solid:'bg-sky-600',badge:'from-sky-500 to-sky-700',dot:'bg-sky-400',     on:'border-sky-300 bg-sky-600 text-white',         off:'border-sky-400/40 text-sky-200',         text:'text-sky-300'}),
  HARD:  Object.freeze({solid:'bg-amber-600',badge:'from-amber-500 to-amber-700',dot:'bg-amber-400',   on:'border-amber-300 bg-amber-600 text-white',     off:'border-amber-400/40 text-amber-200',     text:'text-amber-300'}),
  EXPERT:Object.freeze({solid:'bg-rose-600',badge:'from-rose-500 to-rose-700',dot:'bg-rose-400',    on:'border-rose-300 bg-rose-600 text-white',       off:'border-rose-400/40 text-rose-200',       text:'text-rose-300'}),
  MASTER:Object.freeze({solid:'bg-fuchsia-700',badge:'from-fuchsia-500 to-fuchsia-700',dot:'bg-fuchsia-400', on:'border-fuchsia-300 bg-fuchsia-700 text-white', off:'border-fuchsia-400/40 text-fuchsia-200', text:'text-fuchsia-300'}),
  // 6段目 HELL。バトルの難易度「Hell」と同じ色(地 #7f1d1d=red-900・字 #f87171=red-400)
  HELL:  Object.freeze({solid:'bg-red-900',badge:'from-red-800 to-red-950',dot:'bg-red-400',       on:'border-red-300 bg-red-900 text-red-100',       off:'border-red-500/70 bg-red-950/80 text-red-400',         text:'text-red-400'}),
  // 7段目 SINGULARITY(2026-12-22)。桃と橙の板に、黒い穴と光の輪の札。横いっぱいの1段は RhythmSingularityPlate が描く
  SINGULARITY:Object.freeze({solid:'bg-slate-950',badge:'from-slate-800 to-black',dot:'bg-amber-100',on:'border-amber-200 bg-slate-950 text-white',off:'border-slate-200/70 bg-black/80 text-slate-100',text:'text-amber-100'}),
});
const rhythmDifficultyTone=id=>RHYTHM_DIFFICULTY_TONE[id]||RHYTHM_DIFFICULTY_TONE.EASY;
// SINGULARITY の札(2026-12-22 社長「この形でよい」)。6枚の下に、横いっぱいの1段(曲えらび・鑑賞・部屋の3か所で同じ物)。
// 見た目は薄い板(縦36px・小さい縦と横32px・低い横24px)のまま、押す範囲だけ44pxに広げる(::after。板の形で切り抜くのは ::before だけにする)。
// 下は「決定」の段に隠れるので、下に間を取る(--sg-gap)。上へ広げるのは4pxまで(上の6枚との間のぶん)。24pxの低い札だけは7px広げる(--sg-up。曲えらびで間を足すと、6枚が1段小さい並びに変わるため)。
// すき間が2pxしかない鑑賞の窓では、札の上にも間を取る(--sg-top)
const RHYTHM_SINGULARITY_PLATE_CSS=(()=>{
  const P='.mh-sg-plate'.repeat(6);
  // 2026-12-24 r1223-184 社長「1案目」: 黒と紫のままだと背景に沈んだので、桃と橙の板にし、Lv の数字を黒い穴と光の輪(.sg-hole)に入れる。
  // 選んでいる時だけ、輪が回り(transform)、ふちの外の光(.sg-leak)がゆっくり強弱する(opacity)。ぼかしは使わない。動きを控えめにする設定では止める
  const plate=(edge,pink,wine,hole)=>`linear-gradient(90deg,${edge} 0,${pink} 9%,${wine} 23%,${hole} 49%,${wine} 79%,${pink} 92%,${edge} 100%)`,ringMask='radial-gradient(closest-side,#0000 56%,#000 61%,#000 80%,#0000 100%)';
  const cut='polygon(9px 0,calc(100% - 9px) 0,100% 9px,100% calc(100% - 9px),calc(100% - 9px) 100%,9px 100%,0 calc(100% - 9px),0 9px)';
  return `${P}{min-width:0!important;max-width:100%!important;container-type:inline-size;--sg-h:36px;--sg-up:4px;--sg-gap:0px;--sg-top:0px;position:relative;display:flex!important;flex:1 0 100%!important;grid-column:1/-1!important;flex-direction:row!important;align-items:center!important;justify-content:center!important;gap:clamp(6px,4%,14px)!important;height:var(--sg-h)!important;min-height:0!important;margin:var(--sg-top) 0 var(--sg-gap)!important;padding:0 8px!important;border:0!important;background:none!important;box-shadow:none!important;color:#fff!important;isolation:isolate;overflow:visible!important;font-weight:900;line-height:1}
@media (max-width:359px){${P}{--sg-h:32px;--sg-gap:4px}}@media (max-height:340px){${P}{--sg-h:24px;--sg-up:7px;--sg-gap:8px}}${P}[data-sg-size=wide]{--sg-h:32px;--sg-up:4px;--sg-gap:4px}${P}[data-sg-size=low]{--sg-h:24px;--sg-up:7px;--sg-gap:8px}${P}[data-rhythm-listen-diff]{--sg-top:calc(var(--sg-up) - 2px)}
${P}::before{content:""!important;position:absolute;inset:0;z-index:-1;opacity:1!important;border:0!important;border-radius:0!important;transform:none!important;filter:none!important;mask:none!important;-webkit-mask:none!important;clip-path:${cut}!important;background:${plate('#e58a35','#c4247f','#5c0f70','#0b0114')}!important;box-shadow:inset 0 0 0 2px #d8b35c,inset 0 -4px 0 #a9772a!important}
${P}[aria-pressed=true]::before{inset:-2px 0!important;background:${plate('#ffb04a','#f0359c','#7d1590','#14031f')}!important;box-shadow:inset 0 0 0 3px #fde047,inset 0 -5px 0 #ffb52e!important}
${P}::after{content:""!important;display:block!important;position:absolute!important;inset:calc(var(--sg-up)*-1) 0 calc(var(--sg-h) + var(--sg-up) - 44px)!important;z-index:1;pointer-events:auto!important;width:auto!important;height:auto!important;border:0!important;background:none!important;box-shadow:none!important;transform:none!important;animation:none!important;opacity:1!important}
${P}:active:not(:disabled)::before{transform:translateY(1px)!important}${P}:disabled::before{filter:saturate(.1) brightness(.62)!important}
${P}>:is(b,span){color:#fff!important;transform:none!important;text-shadow:0 0 1px #000,0 2px 0 #2a0f52,0 0 6px #000!important;white-space:nowrap}
${P}>span[data-rhythm-difficulty-name]{font-size:19px!important;line-height:1!important;letter-spacing:.1em!important;margin:0!important;font-weight:900!important;-webkit-text-stroke:.6px #fff}
${P}>b{--sg-w:62px;--sg-y:.72;position:relative;isolation:isolate;width:50px;text-align:center;font-size:27px!important;line-height:1!important;letter-spacing:-.03em;color:#ffe27a!important;text-shadow:0 2px 0 #000,0 0 5px #000!important}
${P}>b[data-sg-long]{--sg-w:78px;--sg-y:.58;width:62px;font-size:24px!important;letter-spacing:-.05em}
${P} .sg-hole,${P}>.sg-leak{position:absolute;margin:0;pointer-events:none}
${P} .sg-hole{z-index:-1;left:50%;top:50%;width:var(--sg-w);height:var(--sg-w);transform:translate(-50%,-50%) scaleY(var(--sg-y))}
${P} .sg-hole>i{position:absolute;inset:0;border-radius:50%;opacity:.92;background:conic-gradient(from 20deg,#fff,#ffd35c 10%,#ff5fb4 24%,#6a1fb8 36%,#ffe9b0 50%,#fff 56%,#ffab3c 66%,#ff5fb4 78%,#6a1fb8 90%,#fff);-webkit-mask:${ringMask};mask:${ringMask}}
${P} .sg-hole::before{content:"";position:absolute;inset:19%;border-radius:50%;background:#000;box-shadow:0 0 0 2.5px #fff6d8,0 0 7px 3px #ffb52e}
${P}>.sg-leak{z-index:-2;inset:1px 3px;border-radius:10px;opacity:.7;box-shadow:0 0 9px 3px #ff6fc8,0 0 3px 1px #ffe9b0}
${P}[aria-pressed=true]>.sg-leak{animation:mhSgBreath 2.4s ease-in-out infinite alternate}${P}[aria-pressed=true] .sg-hole>i{opacity:1;animation:mhSgSpin 7s linear infinite}
@keyframes mhSgSpin{to{transform:rotate(-360deg)}}@keyframes mhSgBreath{from{opacity:.55}to{opacity:1}}
${P}[data-sg-size=wide]>span[data-rhythm-difficulty-name]{font-size:18px!important}${P}[data-sg-size=wide]>b{font-size:25px!important}${P}[data-sg-size=wide]>b[data-sg-long]{font-size:23px!important}
${P}[data-sg-size=low]>span[data-rhythm-difficulty-name]{font-size:16px!important}${P}[data-sg-size=low]>b{--sg-w:54px;--sg-y:.62;font-size:22px!important}${P}[data-sg-size=low]>b[data-sg-long]{--sg-w:70px;--sg-y:.5;font-size:20px!important}
@media (max-width:359px){${P}>span[data-rhythm-difficulty-name]{font-size:16px!important}${P}>b{font-size:24px!important}}
/* 札が細い所(PC の曲選びは227px・1番小さい横は250px)は、鍵や3桁の数字まで入るように、札の幅で一段小さくする(画面の幅では決めない) */
@container (max-width:262px){${P}[data-sg-size]>span[data-rhythm-difficulty-name],${P}>span[data-rhythm-difficulty-name]{font-size:14px!important;letter-spacing:.04em!important}${P}[data-sg-size]>b,${P}>b{--sg-w:54px;--sg-y:.78;width:42px;font-size:22px!important}${P}[data-sg-size]>b[data-sg-long],${P}>b[data-sg-long]{--sg-w:66px;--sg-y:.64;width:50px;font-size:20px!important}}
${P}>[data-sg-lock]{font-size:11px!important;letter-spacing:0!important;margin:0}
${P}:disabled>:is(b,span),${P}:disabled>span[data-rhythm-difficulty-name]{color:#b9b3c9!important;-webkit-text-stroke:0;text-shadow:0 1px 2px #000!important}${P}:disabled>.sg-leak{display:none}${P}:disabled .sg-hole{filter:saturate(.1) brightness(.62)}${P}:disabled .sg-hole>i{animation:none}
@media (prefers-reduced-motion:reduce){${P}>.sg-leak,${P} .sg-hole>i{animation:none!important}}`;
})();
// attrs … 置く場所ごとの印(data-rhythm-difficulty など)。size … '' 縦 / 'wide' 横 / 'low' 低い横
function RhythmSingularityPlate({level,on,open=true,disabled=false,need='',size='',onPick,attrs=null}){
  return <><style>{RHYTHM_SINGULARITY_PLATE_CSS}</style><button type="button" {...(attrs||{})} data-sg-size={size||undefined} aria-pressed={on} disabled={!open||disabled}
    title={open?undefined:`${need}をクリアすると挑めます`} onClick={()=>{if(open)onPick();}} className="mh-sg-plate">
    <span data-rhythm-difficulty-name>SINGULARITY</span><b className="tabular-nums" data-sg-long={Number(level)>=100?'':undefined}><i className="sg-hole" aria-hidden="true"><i/></i>{level}</b><i className="sg-leak" aria-hidden="true"/>{!open&&<span data-sg-lock><svg viewBox="0 0 12 14" width="11" height="13" aria-hidden="true"><path d="M3 6V4a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" strokeWidth="1.8"/><rect x="1" y="6" width="10" height="7.4" rx="1.6" fill="currentColor"/></svg><span className="sr-only">{need}で解放</span></span>}</button></>;
}
// SINGULARITY を初めて選んだ時だけ出す一言(2026-12-22)。端末で「視差効果を減らす」を入れている人には毎回出す。
// 見た印は新しいキーだけに書く(動きそのものは弱めない。記録の条件が人で変わるため)
const RHYTHM_SINGULARITY_NOTICE_KEY='mh_rhythm_singularity_notice_v1';
const rhythmSingularityNoticeNeeded=()=>{
  try{if(typeof window!=='undefined'&&window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return true;}catch(e){}
  try{return localStorage.getItem(RHYTHM_SINGULARITY_NOTICE_KEY)!=='1';}catch(e){return false;}
};
function RhythmSingularityNotice({onPick,onListen=null,onClose}){
  const seen=next=>()=>{try{localStorage.setItem(RHYTHM_SINGULARITY_NOTICE_KEY,'1');}catch(e){}next();};
  return <ModalSheet title="SINGULARITY" onClose={onClose} zIndex={MODAL_Z.dialog+5} dataProps={{'data-rhythm-singularity-notice':''}}
    footer={<>{typeof onListen==='function'?<ModalSheetButton data-rhythm-singularity-listen onClick={seen(onListen)}>鑑賞で見る</ModalSheetButton>:<ModalSheetButton back onClick={onClose}>キャンセル</ModalSheetButton>}
      <ModalSheetButton kind="go" data-rhythm-singularity-pick onClick={seen(onPick)}>このまま選ぶ</ModalSheetButton></>}>
    {typeof onListen==='function'&&<button type="button" data-mh-back className="sr-only" onClick={onClose}>閉じる</button>}
    <p className="text-[13px] font-bold leading-relaxed" style={JA_WRAP_STYLE}>{jaWrap('HELL と同じ譜面を、激しく動く視点で遊びます。道が大きく傾いたり、1回転したりします。')}</p>
    <p className="mt-2 text-[13px] font-bold leading-relaxed" style={JA_WRAP_STYLE}>{jaWrap(typeof onListen==='function'?'画面の動きで酔いやすい方は、先に鑑賞で動きを確かめてください。':'画面の動きで酔いやすい方は、ソロの曲選びにある鑑賞で、先に動きを確かめてください。')}</p>
  </ModalSheet>;
}
// 曲えらびの詳しい欄の地(2026-12-05 r1205-045 見た目の決まり §0b-2・3): 紺〜紫のぼかしをやめ、選んでいる曲のジャケットを暗く敷く。
//   ぼかさない(重くしない)。上に暗い幕を重ねて字を読ませる。絵が無い曲は無地の暗い地のまま
const rhythmDetailBackdrop=(song)=>{
  const src=song&&typeof rhythmSongArtSrc==='function'?rhythmSongArtSrc(song):'';
  if(!src)return {};
  return {backgroundImage:`linear-gradient(rgba(2,6,23,.78),rgba(2,6,23,.92)),url("${String(src).replace(/"/g,'%22')}")`,backgroundSize:'cover',backgroundPosition:'center 30%'};
};
// 難易度の字の色だけを欲しいところへ。知らないidは灰に倒す(勝手にEASYの緑にしない)
const rhythmDifficultyTextColor=id=>RHYTHM_DIFFICULTY_TONE[id]?.text||'text-slate-300';
// コンボ数の字の色。遊んでいるときの段(rhythmComboTier)と同じ分け方で、
// 水色→黄→金→白→虹 へ上がる。最上段(7)だけは虹なのでCSSに任せる
const RHYTHM_COMBO_TIER_TEXT=Object.freeze(['text-slate-200','text-sky-100','text-cyan-200','text-amber-100','text-amber-200','text-amber-300','text-white']);
const rhythmComboTextColor=combo=>RHYTHM_COMBO_TIER_TEXT[Math.min(RHYTHM_COMBO_TIER_TEXT.length-1,Math.max(0,rhythmComboTier(combo)))];

// 一覧に並ぶひし形の色。
// 【2026-09-05・ユーザー指示】
// 「難易度毎にひし形に色分かれてるけどこれは全部同じ色にして、クリアとフルコンボと
//   オールエクセレントとオールマーベラスで色が変わる感じで（どんどん派手な色合い）」
// 難易度そのものでは色を変えない。**どこまで極めたか**だけで色が変わる。
// 上へ行くほど派手になるので、一覧を見ただけで「どの曲をどこまでやったか」が分かる。
const RHYTHM_ACHIEVEMENT_MARKS=Object.freeze({
  NONE:      Object.freeze({label:'譜面なし',
    style:Object.freeze({background:'rgba(255,255,255,.14)'})}),
  UNPLAYED:  Object.freeze({label:'まだ遊んでいない',
    style:Object.freeze({background:'rgba(203,213,225,.55)'})}),
  // 遊んだけれどライフが0になって終わった(2026-09-12に追加)。「まだ遊んでいない」と
  // 区別が付かないままにしないためだけの段で、クリアの段より下に置く
  FAILED:    Object.freeze({label:'失敗（ライフ0）',
    style:Object.freeze({background:'linear-gradient(135deg,#7f1d1d,#dc2626)'})}),
  CLEAR:     Object.freeze({label:'クリア',
    style:Object.freeze({background:'linear-gradient(135deg,#7dd3fc,#22d3ee)'})}),
  FULL_COMBO:Object.freeze({label:'フルコンボ',
    style:Object.freeze({background:'linear-gradient(135deg,#fde68a,#f59e0b)',
      boxShadow:'0 0 4px rgba(251,191,36,.8)'})}),
  ALL_EXCELLENT:Object.freeze({label:'オールエクセレント',
    style:Object.freeze({background:'linear-gradient(135deg,#f0abfc,#a855f7)',
      boxShadow:'0 0 6px rgba(232,121,249,.85)'})}),
  ALL_MARVELOUS:Object.freeze({label:'オールマーベラス',
    style:Object.freeze({background:'linear-gradient(135deg,#fde68a,#f0abfc,#67e8f9,#fde68a)',
      boxShadow:'0 0 8px rgba(240,171,252,.95),0 0 14px rgba(103,232,249,.6)'})}),
});
// 上の段から順に見て、いちばん上の達成を返す。
const rhythmAchievementMarkId=(playable,record)=>{
  if(!playable)return 'NONE';
  if(!record||!record.played)return 'UNPLAYED';
  if(!record.clear)return 'FAILED';
  if(record.allMarvelous)return 'ALL_MARVELOUS';
  if(record.allExcellent)return 'ALL_EXCELLENT';
  if(record.fullCombo)return 'FULL_COMBO';
  return 'CLEAR';
};

// 曲えらびの詳細に出す称号(フルコンボ以上を取っているときだけ)。いちばん上の1つを返す。取っていなければ null。
// クリアしていない記録は出さない(rhythmAchievementMarkId と同じ決めごと)
const RHYTHM_DETAIL_ACHIEVE_TIERS=Object.freeze({
  FULL_COMBO:Object.freeze({id:'FULL_COMBO',text:'FULL COMBO!',label:'フルコンボ'}),
  ALL_EXCELLENT:Object.freeze({id:'ALL_EXCELLENT',text:'ALL EXCELLENT!!',label:'オールエクセレント'}),
  ALL_MARVELOUS:Object.freeze({id:'ALL_MARVELOUS',text:'ALL MARVELOUS!!',label:'オールマーベラス'}),
});
const rhythmDetailAchieveTier=record=>RHYTHM_DETAIL_ACHIEVE_TIERS[rhythmAchievementMarkId(true,record)]||null;

// 曲の絵(ジャケット)の下地の色。曲idから決めるので、同じ曲はいつも同じ色になる。
// 絵(artwork)を持たない曲はこの色のタイルに曲名の頭文字が出る。絵を持つ曲でも、
// 絵が届くまでの数フレームと、data/rhythm-mode.js が読めなかったときの受け皿になる。
const rhythmSongArtHue=songId=>{
  const text=String(songId||'');
  let hash=0;
  for(let i=0;i<text.length;i++)hash=(hash*31+text.charCodeAt(i))%360;
  return hash;
};
// 横スワイプのカルーセルで、えらんだカードを中央へ寄せる。
//
// 【なぜ scrollIntoView を使わないか】
// 以前は scrollIntoView({inline:'center',block:'nearest'}) を使っていた。
// block:'nearest' は「縦は必要な分だけ」という意味で、**動かさない**ではない。
// 画面の低い端末ではカードが縦に収まりきらず、そのぶん外側まで縦スクロールしてしまい、
// 画面いちばん上の「← バトル」が上へ追い出されて、指でスクロールしないと戻れなかった
// (2026-09-05・ユーザー指摘、Galaxy Z Fold6)。
// ここでは横の位置だけを自分で計算して動かすので、縦は一切動かない。
const centerCarouselChild = (root, index, behavior = 'auto') => {
  const el = root && root.children && root.children[index];
  if (!root || !el) return;
  const rootBox = root.getBoundingClientRect();
  const box = el.getBoundingClientRect();
  const left = root.scrollLeft + (box.left - rootBox.left) - (rootBox.width - box.width) / 2;
  if (typeof root.scrollTo === 'function') root.scrollTo({ left, behavior });
  else root.scrollLeft = left;   // 古いブラウザでも位置だけは合わせる
};

// marked=false は「輪にするために置いた影の行」で使う。同じ目印が3つに増えると、
// 画面を数えて確かめている検査が本物の3倍を見てしまうため、影には目印を付けない。
// onZoom を渡すと、絵のある曲だけ「押せる絵」になる(押すと拡大して見られる)。
// 一覧の行は曲を選ぶボタンそのものなので、渡さない(ボタンの中にボタンは置けない)。
// 曲名をその幅の1行に収める字の大きさ(CSS の値)を作る(2026-09-26・ユーザー報告「曲選択画面の曲名が切れてる」)。
// 置き場所を器(container-type:inline-size)にしておき、100cqw ÷ (曲名の幅をemで見積もったもの) を上限・下限で挟む。
// 見積もりは太字のおおよその幅(漢字かな・全角=1 / 英大文字・数字=0.72 / 英小文字=0.6 / 空白=0.3)に10%の余裕を足す。
// 下限まで縮めても入らない曲名は、呼ぶ側で2行まで折り返す。cqw が使えない端末では上限の大きさのまま
const rhythmTitleFitEm=text=>{
  let em=0;
  for(const ch of String(text||'')){
    const code=ch.codePointAt(0);
    em+=code>=0x2e80?1:ch===' '?.3:/[A-Z0-9]/.test(ch)?.72:/[a-z]/.test(ch)?.6:.62;
  }
  return Math.max(1,em*1.1);
};
// minPx は数(px)か、CSS の値の文字(曲の一覧の行は狭い列で下限を下げる 'var(--rhythm-row-title-min, 12px)'・2026-11-29)
const rhythmTitleFitSize=(text,maxPx,minPx,reservePx=0)=>
  `clamp(${typeof minPx==='number'?`${minPx}px`:minPx}, calc((100cqw - ${reservePx}px) / ${rhythmTitleFitEm(text).toFixed(2)}), ${maxPx}px)`;
// 曲名の描き方(2026-11-19 あっくん指摘「曲名が変な所で折れてる」)。
// 題名と副題(版)を別のかたまり(inline-block)で描き、折れるのは境目だけにする。
// かたまりのまま1行に入らない曲名は、呼ぶ側が字を縮める(rhythmTitleFitSize)か2行に折るが、
// その折り目も境目にしか来ない(「英雄の証 ミラクル☆ミルクティ版」が「ミラクテ/ィ版」と単語の途中で割れていた)。
// かたまり自体が置き場所より長いときだけ、はみ出さないよう かたまりの中で折る(最後の手段。JA_WRAP_STYLE と同じ考え方)
// ★文字としての曲名が要る所(aria-label・並べ替え・長さの判定)は rhythmSongFullName の文字列のまま使う。ここは描く専用
// clip … 副題のある曲で、題と副題をそれぞれ1行に収め、入らない分は「…」にする(曲えらびの一覧。2026-11-23 API総点検② V5・V35:
//   副題が札の中で折れて「じゃな/い―」と言葉の途中で切れ、3行目が枠の上下で切れていた)
// 錠の説明の「クリア」は、せまい横で省けるように分けておく(省くのは 42-refresh-f.jsx の data-rhythm-lock-long)
const rhythmLockHintParts=(text)=>text.split('クリア').map((part,i)=><React.Fragment key={i}>{i>0&&<span data-rhythm-lock-long>クリア</span>}{part}</React.Fragment>);
const RhythmSongName=({song,clip=false})=>{
  const title=song&&song.displayName?String(song.displayName):'';
  const sub=song&&song.subtitle?String(song.subtitle):'';
  const chunk=clip&&sub?{display:'inline-block',maxWidth:'100%',verticalAlign:'top',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}:{display:'inline-block',maxWidth:'100%',verticalAlign:'top'};
  if(!sub)return <span style={chunk}>{title}</span>;
  return <><span style={chunk}>{title}</span>{' '}<span style={chunk}>{sub}</span></>;
};
// 原曲でない版(short ver. など)を遊んだ時に、曲名の横に添える印。原曲・版の無い曲・曲名にもう版の名前が入っている曲には出さない
const rhythmSongShortTag=song=>{
  const id=song&&song.songId,label=id&&typeof rhythmSongVersionIndex==='function'&&rhythmSongVersionIndex(id)>0?rhythmSongVersionLabel(id):'';
  return label&&!rhythmSongFullName(song).toLowerCase().includes(label.toLowerCase())?<small data-rhythm-song-version-tag className="ml-1.5 inline-block whitespace-nowrap text-[11px] font-black text-sky-200">{label}</small>:null;
};
// ===== 歌詞カードを大きく見る幕(2026-11-23 r1119-150 社長「大きく見るおしたらでかすぎてみづらい」) =====
//   前は幅 900px の原寸で開き、絵が画面からはみ出して全体が見えなかった。はじめは画面に全体が収まる大きさで出し、
//   2本の指で広げる・縮める(最大5倍)、広げたら1本の指で動かす、2回たたくと 2.5倍 ⇔ 全体 を切り替える。
//   「🔄 横」で絵を回しているときも、指の位置は RHYTHM_VIEW_ROTATION.point で絵の向きへ直してから使う
const RhythmLyricZoomView=({src,onClose,label='歌詞カード'})=>{
  const [view,setView]=React.useState({s:1,x:0,y:0});
  const viewRef=React.useRef(view);
  const boxRef=React.useRef(null);
  const pts=React.useRef(new Map());
  const gesture=React.useRef(null);
  const lastTap=React.useRef({t:0,x:0,y:0});
  const toView=(e)=>{
    const r=typeof RHYTHM_VIEW_ROTATION!=='undefined'&&RHYTHM_VIEW_ROTATION&&typeof RHYTHM_VIEW_ROTATION.point==='function'?RHYTHM_VIEW_ROTATION.point(e.clientX,e.clientY):null;
    return r&&Number.isFinite(r.x)&&Number.isFinite(r.y)?{x:r.x,y:r.y}:{x:e.clientX,y:e.clientY};
  };
  const center=()=>{
    const el=boxRef.current;if(!el)return{x:0,y:0};
    const b=el.getBoundingClientRect();
    return toView({clientX:b.left+b.width/2,clientY:b.top+b.height/2});
  };
  const apply=(v)=>{
    const s=Math.max(1,Math.min(5,Number.isFinite(v.s)?v.s:1));
    let next={s:1,x:0,y:0};
    if(s>1.001){
      // 動かせる幅は、枠ではなく実際に描かれている絵(上下・左右の黒い余白を除く)の大きさで決める。絵の外の黒だけが見える所まで動かさない
      const el=boxRef.current;const w=el?el.clientWidth:0,h=el?el.clientHeight:0;
      const img=el?el.querySelector('img'):null;
      const k=img&&img.naturalWidth&&img.naturalHeight?Math.min(w/img.naturalWidth,h/img.naturalHeight):0;
      const dw=k?img.naturalWidth*k:w,dh=k?img.naturalHeight*k:h;
      const mx=Math.max(0,(dw*s-w)/2),my=Math.max(0,(dh*s-h)/2);
      next={s,x:Math.max(-mx,Math.min(mx,v.x||0)),y:Math.max(-my,Math.min(my,v.y||0))};
    }
    viewRef.current=next;setView(next);
  };
  const begin=()=>{
    const list=[...pts.current.values()];const v=viewRef.current;
    if(list.length>=2){
      const [a,b]=list;const m={x:(a.x+b.x)/2,y:(a.y+b.y)/2};const c=center();
      gesture.current={kind:'pinch',d0:Math.max(10,Math.hypot(a.x-b.x,a.y-b.y)),s0:v.s,q:{x:(m.x-c.x-v.x)/v.s,y:(m.y-c.y-v.y)/v.s},c};
    }else if(list.length===1){
      gesture.current={kind:'pan',p0:list[0],x0:v.x,y0:v.y};
    }else gesture.current=null;
  };
  const down=(e)=>{
    const p=toView(e);pts.current.set(e.pointerId,p);
    try{e.currentTarget.setPointerCapture(e.pointerId);}catch(_){}
    if(pts.current.size===1){
      const now=Date.now(),lt=lastTap.current;
      if(now-lt.t<320&&Math.hypot(p.x-lt.x,p.y-lt.y)<40){
        lastTap.current={t:0,x:0,y:0};
        if(viewRef.current.s>1.05)apply({s:1,x:0,y:0});
        else{const c=center();const s=2.5;apply({s,x:(p.x-c.x)*(1-s),y:(p.y-c.y)*(1-s)});}
        gesture.current=null;return;
      }
      lastTap.current={t:now,x:p.x,y:p.y};
    }
    begin();
  };
  const move=(e)=>{
    if(!pts.current.has(e.pointerId))return;
    pts.current.set(e.pointerId,toView(e));
    const g=gesture.current;if(!g)return;
    const list=[...pts.current.values()];
    if(g.kind==='pinch'&&list.length>=2){
      const [a,b]=list;const m={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
      const s=Math.max(1,Math.min(5,g.s0*Math.hypot(a.x-b.x,a.y-b.y)/g.d0));
      apply({s,x:m.x-g.c.x-s*g.q.x,y:m.y-g.c.y-s*g.q.y});
    }else if(g.kind==='pan'&&list.length===1&&viewRef.current.s>1){
      apply({s:viewRef.current.s,x:g.x0+list[0].x-g.p0.x,y:g.y0+list[0].y-g.p0.y});
    }
  };
  const up=(e)=>{if(!pts.current.delete(e.pointerId))return;begin();};
  return <div data-rhythm-song-lyric-full role="dialog" aria-modal="true" aria-label={label}
    className="fixed inset-0 z-[9001] bg-black"
    style={{position:'fixed',inset:0,zIndex:9001,backgroundColor:'#000',overflow:'hidden'}}>
    <div ref={boxRef} data-rhythm-song-lyric-full-box
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      className="absolute overflow-hidden"
      style={{position:'absolute',top:'max(8px, var(--mh-sa-top, 0px))',bottom:'max(8px, var(--mh-sa-bottom, 0px))',left:'max(8px, var(--mh-sa-left, 0px))',right:'max(8px, var(--mh-sa-right, 0px))',touchAction:'none',overflow:'hidden'}}>
      <img src={src} alt={label} draggable={false} data-rhythm-song-lyric-full-img
        className="block h-full w-full select-none object-contain"
        style={{width:'100%',height:'100%',objectFit:'contain',transform:`translate(${view.x}px, ${view.y}px) scale(${view.s})`,transformOrigin:'50% 50%',willChange:'transform',userSelect:'none',WebkitUserSelect:'none',pointerEvents:'none'}}/>
    </div>
    <p aria-hidden="true" className="pointer-events-none absolute bottom-2 left-0 right-0 text-center text-[10px] font-bold text-white/60"
      style={{position:'absolute',left:0,right:0,bottom:'max(8px, var(--mh-sa-bottom, 0px))'}}>{view.s>1?'2回たたくと全体に戻ります':'2本の指で広げる・2回たたくと大きくなります'}</p>
    <button type="button" data-rhythm-song-lyric-full-close onClick={onClose}
      className="mhg-plate thin px-4"
      style={{position:'absolute',top:'max(12px, var(--mh-sa-top))',right:12,minHeight:'48px'}}>戻る</button>
  </div>;
};
// 文字を置き場所に収める(2026-11-23 r1119-142 社長「曲名のあとのてんてんがあるやつとないやつなんなの？てかできるだけちゃんとおさめてほしい」)。
// 見積もり(rhythmTitleFitSize)と CSS の line-clamp だけで切っていたので、iPhone では収まっている曲名にも「…」が付き、
// 本当に長い曲名は大きい字のまま切れていた。ここでは実際に描いた幅と高さを測って、次の順で収める。
//   ① 1行のまま maxPx → minPx まで1pxずつ小さくする / ② 入らなければ lines 行まで折る(また maxPx から小さくする)
//   ③ それでも入らないときだけ、最後の行を「…」にする(本当に収まらないとき)
// 測り直すのは、文字・置き場所の幅・高さが変わったとき。字の大きさは要素の style に直に入れる(描き直しを待たない)
// lastH … いちばん多い行数(lines)まで折った時だけ使う高さ。ほかの行数の大きさは変えずに、長い曲名だけ1行多く入れる
const useRhythmFitText=(ref,{text,maxPx,minPx,oneMinPx=minPx,lines=2,maxH=0,lastH=0,tighten=false})=>{
  const [fit,setFit]=React.useState({px:maxPx,lines:1,clip:false});
  const measure=React.useCallback(()=>{
    const el=ref.current;
    if(!el||!el.clientWidth)return;
    const keep={fontSize:el.style.fontSize,whiteSpace:el.style.whiteSpace,clamp:el.style.webkitLineClamp,display:el.style.display};
    const restore=()=>{el.style.fontSize=keep.fontSize;el.style.whiteSpace=keep.whiteSpace;el.style.webkitLineClamp=keep.clamp;el.style.display=keep.display;};
    const spacing=el.style.letterSpacing;
    if(tighten&&spacing)el.style.letterSpacing='';
    el.style.webkitLineClamp='unset';el.style.display='block';
    const fits=(px,n)=>{
      el.style.fontSize=`${px}px`;
      el.style.whiteSpace=n===1?'nowrap':'normal';
      const lh=parseFloat(getComputedStyle(el).lineHeight)||px*1.25;
      const limit=lastH&&n===lines?lastH:maxH;
      return el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=Math.ceil(lh*n)+1&&(!limit||el.scrollHeight<=limit+1);
    };
    let found=null;
    for(let n=1;n<=Math.max(1,lines)&&!found;n++){
      for(let px=maxPx;px>=(n===1?oneMinPx:minPx);px--){if(fits(px,n)){found={px,lines:n,clip:false};break;}}
    }
    // 鑑賞の長い曲名が最小の字でも2行に収まらないときだけ、字の間を少し詰める。
    // 曲や幅が変わったときは上で間隔を戻してから測り、収まる曲の字は変えない。
    if(!found&&tighten&&lines>1){
      for(const gap of ['-0.02em','-0.04em','-0.05em']){
        el.style.letterSpacing=gap;
        if(fits(minPx,lines)){found={px:minPx,lines,clip:false,gap};break;}
      }
    }
    if(tighten)el.style.letterSpacing=spacing;
    restore();
    const next=found||{px:minPx,lines:Math.max(1,lines),clip:true};
    setFit(prev=>prev.px===next.px&&prev.lines===next.lines&&prev.clip===next.clip&&prev.gap===next.gap?prev:next);
  },[ref,maxPx,minPx,oneMinPx,lines,maxH,lastH,tighten]);
  React.useLayoutEffect(()=>{measure();},[measure,text]);
  useEffect(()=>{
    const el=ref.current;
    if(!el||typeof ResizeObserver==='undefined')return undefined;
    // 描いた直後に、今の幅で測り終えている(上の useLayoutEffect)。見張りの最初の知らせでは、幅が同じなら測り直さない
    let last=el.clientWidth?`${el.clientWidth}`:'';
    const ro=new ResizeObserver(()=>{const box=`${el.clientWidth}`;if(box!==last){last=box;measure();}});
    ro.observe(el);
    // 字の読み込みで幅が変わる(iPhone の太字)ので、読み込み中なら終わった後にも測る。読み終わっている時は同じ結果なので測らない
    // (曲を1回選ぶたびに、同じ測りを3回していた・2026-12-22)
    if(document.fonts&&document.fonts.ready&&document.fonts.status!=='loaded')document.fonts.ready.then(()=>measure()).catch(()=>{});
    return()=>ro.disconnect();
  },[measure]);
  const style={fontSize:`${fit.px}px`,whiteSpace:fit.lines===1?'nowrap':'normal',overflow:'hidden'};
  if(fit.gap)style.letterSpacing=fit.gap;
  if(fit.clip){
    if(fit.lines===1)style.textOverflow='ellipsis';
    else{style.display='-webkit-box';style.WebkitBoxOrient='vertical';style.WebkitLineClamp=String(fit.lines);}
  }
  return {fit,style};
};
// 曲名(詳しい欄)と版の札の名前を、上の useRhythmFitText で収めて描く
const RhythmFitTitle=({song,maxPx,minPx,oneMinPx,lines,maxH=0,lastH=0,className=''})=>{
  const ref=React.useRef(null);
  const {fit,style}=useRhythmFitText(ref,{text:rhythmSongFullName(song),maxPx,minPx,oneMinPx,lines,maxH,lastH});
  return <b ref={ref} data-rhythm-song-title data-rhythm-title-fit={fit.clip?'clip':`${fit.px}px/${fit.lines}`} className={className} style={style}><RhythmSongName song={song}/></b>;
};
const RhythmFitLabel=({text,maxPx,minPx,lines=2,className=''})=>{
  const ref=React.useRef(null);
  const {fit,style}=useRhythmFitText(ref,{text,maxPx,minPx,lines});
  return <span ref={ref} data-rhythm-label-fit={fit.clip?'clip':`${fit.px}px/${fit.lines}`} className={className} style={style}>{text}</span>;
};
const RhythmSongArt=({song,deferThumb=false,large=false,marked=true,onZoom=null,listenMark=false,newMark=false,skin=''})=>{
  const hue=rhythmSongArtHue(song&&song.songId);
  const src=typeof rhythmSongArtSrc!=='undefined'?rhythmSongArtSrc(song):(song&&typeof song.artwork==='string'?song.artwork:'');
  // 小さい札(48px)は小さい版を出す(2026-12-05 r1205-039)。元の絵は 512〜1254 四方で、一覧に並ぶぶんだけ展開するとメモリを使い端末が熱くなる。
  // 大きい札・拡大は元の絵のまま。小さい版が読めなかったときは元の絵に戻す
  const shownSrc=!large&&src&&typeof rhythmSongArtThumbSrc!=='undefined'?rhythmSongArtThumbSrc(song):src;
  const initial=String((song&&song.displayName)||'♪').trim().charAt(0)||'♪';
  const zoomable=!!src&&typeof onZoom==='function';
  const inner=<>
    {src
      // 小さい札は画面に近づいてから読む・解く(2026-12-12 r1210-002 曲えらびの一覧で、画面の外のジャケットまで読んでいた)。箱の大きさは決まっているので並びは動かない
      // 選ぶ・外すで作り直さない。いちど出た絵は、次からその場で出す(21-kept-thumb.jsx・2027-01-01)
      ?(large?<KeptLargeArt src={src} under={typeof rhythmSongArtThumbSrc!=='undefined'?rhythmSongArtThumbSrc(song):''} className="absolute inset-0 h-full w-full object-cover"/>
        :<KeptThumb src={shownSrc} defer={deferThumb} mark="data-rhythm-thumb-src" className="absolute inset-0 h-full w-full object-cover" onError={shownSrc!==src?e=>{const el=e.currentTarget;if(el&&el.getAttribute('src')!==src)el.setAttribute('src',src);}:undefined}/>)
      :<b aria-hidden="true" className={`absolute inset-0 flex items-center justify-center font-black text-white/90 ${large?'text-5xl':'text-xl'}`}
        style={{textShadow:'0 2px 8px rgba(2,6,23,.55)'}}>{initial}</b>}
    {/* まだ一度も遊んでいない曲は、ジャケットの左上の角に「NEW」の小さな帯を出す(行の字・曲の時間・BPM には重ならない) */}
    {newMark&&<i data-rhythm-song-new aria-hidden="true" className="pointer-events-none absolute left-0 top-0 rounded-br-md px-1 text-[8px] font-black not-italic leading-[11px] tracking-wide text-slate-950"
      style={{backgroundColor:'#fbbf24'}}>NEW</i>}
    {/* 押せることが見て分かるように、右下に小さな虫めがねを出す */}
    {zoomable&&<i aria-hidden="true" className="absolute bottom-0.5 right-0.5 flex h-5 w-5 items-center justify-center rounded-md bg-slate-950/70 text-[10px] leading-none"
      style={{backgroundColor:'rgba(2,6,23,.7)'}}>🔍</i>}
    {/* 曲鑑賞(2026-11-23 r1119-112 案B)は、この拡大(曲の詳細)から始める。入口が見て分かるように左下に印を出す */}
    {zoomable&&listenMark&&<i data-rhythm-song-art-listen-mark aria-hidden="true" className="absolute bottom-0.5 left-0.5 flex h-5 items-center gap-0.5 rounded-md border border-teal-300/70 px-1 text-[10px] font-black not-italic leading-none text-teal-50"
      style={{backgroundColor:'rgba(15,61,58,.9)'}}>🎧 鑑賞</i>}
  </>;
  // 横の低い画面では大きい札のジャケットに上限を付ける。横の2列の右が広がり(2026-11-21 r1119-066③)、札のジャケットが
  // 押して開く拡大(画面の高さで頭打ち)と同じくらいの大きさになって、押しても大きくならなかった
  const shape=`relative block shrink-0 overflow-hidden rounded-lg border border-white/20 ${large?'w-full [@media(orientation:landscape)_and_(max-height:520px)]:max-w-[132px] [@media(orientation:landscape)_and_(max-height:520px)]:mx-auto':'w-12'}`;
  const box={aspectRatio:'1 / 1',background:`linear-gradient(135deg,hsl(${hue},66%,28%),hsl(${(hue+50)%360},72%,48%))`};
  if(zoomable)return <button type="button" {...(marked?{'data-rhythm-song-art':''}:{})} data-rhythm-song-art-zoom
    onClick={onZoom} aria-label={`${rhythmSongFullName(song)}のジャケットを大きく見る${listenMark?'(曲の鑑賞もここから)':''}`}
    className={shape} style={box}>{inner}</button>;
  return <span {...(marked?{'data-rhythm-song-art':''}:{})} className={shape+skin} style={box}>{inner}</span>;
};

// 曲の長さ。譜面の終わりか、曲の再生時間の指定から出す。
const rhythmSongLengthLabel=(song,chart)=>{
  const ms=Number((song&&song.playDurationMs)||(chart&&chart.durationMs)||0);
  if(!Number.isFinite(ms)||ms<=0)return '';
  const total=Math.round(ms/1000);
  return `${Math.floor(total/60)}分${String(total%60).padStart(2,'0')}秒`;
};
// 曲の長さ(ミリ秒)。並び替えの「長さ順」で使う。譜面が無い曲は 0 ではなく
// Infinity を返して**いちばん後ろ**へ回す(長さの分からない曲を先頭に集めない)。
const rhythmSongDurationMs=(song,difficulties)=>{
  const own=Number(song&&song.playDurationMs);
  if(Number.isFinite(own)&&own>0)return own;
  for(const item of (difficulties||[])){
    const chart=song&&song.difficulties&&song.difficulties[item.id];
    const ms=Number(chart&&chart.durationMs);
    if(Number.isFinite(ms)&&ms>0)return ms;
  }
  return Infinity;
};
// 曲の並び替え。**元の配列は書き換えない**(渡されたのは Object.freeze された曲データで、
// 並びそのものが「入手順」という意味を持っているため)。
// 同じ値のときは必ず入手順で決着させる。そうしないと、同じLv.の曲どうしが
// 描き直しのたびに入れ替わって見える。
const rhythmSortSongs=(songs,{sort='added',desc=false,levelOf=null,difficulties=null}={})=>{
  const list=(songs||[]).map((song,index)=>({song,index}));
  const compare=(a,b)=>{
    if(sort==='level'){
      // 並べ替えの間だけ各曲のLv.を作業用の行に控える。元の曲や譜面には書き込まない。
      if(a.level===undefined)a.level=typeof levelOf==='function'?Number(levelOf(a.song))||0:0;
      if(b.level===undefined)b.level=typeof levelOf==='function'?Number(levelOf(b.song))||0:0;
      if(a.level!==b.level)return a.level-b.level;
    }else if(sort==='name'){
      const an=rhythmSongFullName(a.song),bn=rhythmSongFullName(b.song);
      // 日本語も並べたいので localeCompare を使う。使えない環境では素の比較へ落ちる
      let diff=0;
      try{diff=an.localeCompare(bn,'ja');}catch(e){diff=an<bn?-1:an>bn?1:0;}
      if(diff!==0)return diff;
    }else if(sort==='length'){
      const av=rhythmSongDurationMs(a.song,difficulties),bv=rhythmSongDurationMs(b.song,difficulties);
      if(av!==bv)return av<bv?-1:1;
    }
    return 0;
  };
  list.sort((a,b)=>{
    const diff=compare(a,b);
    if(diff!==0)return desc?-diff:diff;
    return a.index-b.index;   // 決着がつかないときは入手順(降順でもここは崩さない)
  });
  return list.map(entry=>entry.song);
};

// 譜面が入っている難易度だけを「遊べる」とみなす(押せるのに始まらない状態を作らないため)。
const rhythmChartPlayable=(song,difficultyId)=>{
  const chart=song&&song.difficulties&&song.difficulties[difficultyId];
  // 譜面は使うときに組み立てる(data/rhythm-mode.js mhLazyNotes)。ここは数だけで見る
  if(typeof rhythmChartHasNotes==='function')return rhythmChartHasNotes(chart);
  return !!chart&&Array.isArray(chart.notes)&&chart.notes.length>0;
};

// footer は「選んでいる曲」を受け取れる。全国ランキングのように**曲ごとに違うもの**を
// 置くため。ただの要素を渡してもよい。
// 曲えらびで曲を鳴らし始めるまでの間。一覧をなぞって選び替えているあいだに
// 曲を読み込み直すと、そのたびに引っかかるので、少し止まってから鳴らす。
const RHYTHM_PREVIEW_DELAY_MS=350;
// 選んでいる曲を鳴らし続ける画面。ここに無い画面へ移ると音は止まる。
//   ・オプション(RHYTHM_OPTIONS) … 「♪ BGM試聴」と重なるので無音のまま(ユーザー指示)
//   ・演奏中(RHYTHM_PLAY)         … 自分で曲を鳴らす
//   ・モンビーの外               … HOMEなどへ戻るので止める
//   ・みんなで対戦(RHYTHM_MULTI) … 選曲中は見ている曲、シャッフル・難易度選択では決まった曲(2026-10-03・ユーザー報告「曲選択のときに音楽がなってない」)
const RHYTHM_PREVIEW_SCREENS=Object.freeze(['RHYTHM_DEMO_HOME','RHYTHM_DEMO_HELP','RHYTHM_NOTE_DEX','RHYTHM_DEMO_MONSTERS','RHYTHM_RANKING','RHYTHM_MULTI']);
// spotClass … チュートリアルで光らせる場所に付けるクラスを返す関数(省略時は光らせない)。
// 画面側が知っているキー: songList / songLevel / achievement / difficulty
// 選んでいる曲・難易度は**画面の外(App本体)**で持つ。
// 中で持っていたころは、ランキングやマスモン設定を開いてこの画面が消えるたびに選択が消え、
// 戻ってくると先頭の曲へ戻っていた。選んでいた曲を鳴らし続けるのにも、外から見える必要がある
// (2026-09-05・ユーザー指示「選んでいた音楽が鳴り続けるようにして」)。
// ===== 曲えらびの「助手のひとこと」を開いているか =====
// 曲えらびの部品(RhythmSongSelect)と、その上に案内を並べる画面(58-screen-rhythm)が同じ答えを使う。
// 2026-10-10(K3・社長の選択「💬で3つまとめて畳む」)から、💬は一覧の上の吹き出しと「裏でクイック…」の行もまとめて畳む。
// 縦が低い画面(高さ700px以下)では、ひとことを出すと曲の一覧が1行も見えなくなる
// (2026-10-07 プレイボットの小さい画面係が見つけた。幅320×高さ568で一覧の高さ16px)。
// 低い画面だけ、開け閉めを別の項目(noticeOpenShort・はじめは畳む)で持つ。💬で開けば読める
const rhythmShortPortraitNow=()=>typeof window!=='undefined'&&window.innerHeight<=700&&window.innerHeight>window.innerWidth;
const useRhythmShortPortrait=()=>{
  const [isShortScreen,setIsShortScreen]=React.useState(rhythmShortPortraitNow);
  React.useEffect(()=>{
    const onResize=()=>setIsShortScreen(rhythmShortPortraitNow());
    window.addEventListener('resize',onResize);
    return ()=>window.removeEventListener('resize',onResize);
  },[]);
  return isShortScreen;
};
// 遊んだ曲の数(どれかの難易度で最後まで演奏した、またはスコアが残っている曲)
// その曲を、どの難易度でも一度も遊んでいない(2026-11-30 社長「未プレイ曲がひとめでわかるように」)。いまの保存(スコア・遊んだ記録)を読むだけ
const rhythmSongNeverPlayed=(bestRecords,songId)=>{
  const rec=bestRecords&&typeof bestRecords==='object'?bestRecords[songId]:null;
  return !(rec&&typeof rec==='object'&&Object.values(rec).some(r=>r&&(r.played===true||Number(r.bestScore)>0)));
};
const rhythmPlayedSongCount=bestRecords=>Object.values(bestRecords&&typeof bestRecords==='object'?bestRecords:{})
  .filter(rec=>rec&&typeof rec==='object'&&Object.values(rec).some(r=>r&&(r.played===true||Number(r.bestScore)>0))).length;
// 5曲以上遊んだ人は、ひとことをはじめから畳んでおく(2026-10-09・社長の選択。390×844で曲の一覧が3行しか見えなかった)。
// 💬を押して自分で選んだ人(noticeTouched)は、その選んだほうのまま。はじめての人はこれまでどおり開いている
const rhythmSelectNoticeOpen=(state,playedSongCount,isShortScreen)=>isShortScreen
  ?state.noticeOpenShort
  :(!state.noticeTouched&&playedSongCount>=RHYTHM_NOTICE_FOLD_PLAYED_SONGS?false:state.noticeOpen);
const RhythmSongSelect=({songs,difficulties,bestRecords,onPlay,notice=null,noticeHidden=0,footer=null,actionExtra=null,emptyText='遊べる譜面がまだありません。',spotClass=null,
  songId='',difficultyId='',onSongId=null,onDifficultyId=null,view=null,onView=null,
  listScrollTop=null,onListScrollTop=null,toolbarExtra=null,playLabel='決定',playDisabled=false,hideRandom=false,roomPanel=false,unlockAll=false,songLock=null,scrollToSelected=false,detailInfoPanel=false,onListen=null,onListenOptions=null,squeezeWide=false,soloPanel=false,roomLayout=''})=>{
  const spot=name=>(typeof spotClass==='function'?spotClass(name):'');
  const rfb=(soloPanel||roomPanel)&&homeRefreshOn(); // 全画面の一新(42-refresh-f.jsx)。公開の印が切の端末では何も変わらない
  // 演奏へ入る前に、タップ音を作り置きしておく
  useEffect(()=>{RHYTHM_NOTE_SE_RUNTIME.prepare?.();},[]);
  const setView=next=>{if(typeof onView==='function')onView(next);};
  const state=normalizeRhythmSelectView(view);
  // 開け閉めの判定は上の rhythmSelectNoticeOpen(58-screen-rhythm の吹き出し・「裏でクイック…」の行も同じ答えで畳む)
  const isShortScreen=useRhythmShortPortrait();
  const playedSongCount=React.useMemo(()=>rhythmPlayedSongCount(bestRecords),[bestRecords]);
  const noticeOpen=rhythmSelectNoticeOpen(state,playedSongCount,isShortScreen);
  // 横の右の欄に助手の一言が収まるか(2026-11-23 r1119-140 社長「助手のひとことが重なってる」・iPhone の🔄横)。
  // 欄があふれると、下に貼り付けた「決定」の段(sticky)が一言の上にかぶさって読めなくなる。iPhone は HIGH SCORE の札などが
  // 検査の端末より高く、高さの決め打ち(container 300px)では見分けられなかったので、実際の欄で測る。
  //   0: そのまま / 1: 上を詰める(MAX COMBO の行を畳む・難易度の札を44px) / 2: それでも入らない → 一言を出さない(低い欄と同じ扱い)
  const detailRef=React.useRef(null);
  // 新しい見た目: 試聴が流れている間だけ、この欄の円盤を回す(印は refreshBeatListen が付ける)
  React.useLayoutEffect(()=>{if(rfb)refreshBeatListenRef(detailRef.current);});
  React.useEffect(()=>()=>{if(rfb)refreshBeatListenRef(null);},[]);
  const [noteFit,setNoteFit]=React.useState(0);
  const [noteFitKey,setNoteFitKey]=React.useState(0);
  const [sortOpen,setSortOpen]=React.useState(false);
  const [genreOpen,setGenreOpen]=React.useState(false);
  const filterSheetRef=React.useRef(null);
  const filterTriggerRef=React.useRef(null);
  const focusableFilterButtons=sheet=>Array.from(sheet?.querySelectorAll('button:not(:disabled)')||[]);
  // 下から出る窓だけキーボードの対象にし、閉じたら元の操作へ戻す。
  React.useLayoutEffect(()=>{
    const sheet=filterSheetRef.current;
    if(!soloPanel||(!sortOpen&&!genreOpen)||!sheet)return;
    const trigger=filterTriggerRef.current;
    const first=sheet.querySelector('button[aria-pressed="true"]:not(:disabled)')||focusableFilterButtons(sheet)[0];
    first?.focus({preventScroll:true});
    return ()=>requestAnimationFrame(()=>{
      if(trigger?.isConnected&&!filterSheetRef.current)trigger.focus({preventScroll:true});
    });
  },[sortOpen,genreOpen,soloPanel]);
  const onFilterKeys=e=>{
    if(!soloPanel)return;
    if(e.key==='Escape'){
      e.preventDefault();
      e.stopPropagation();
      if(genreOpen)setGenreOpen(false);else setSortOpen(false);
      return;
    }
    if(e.key!=='Tab')return;
    const buttons=focusableFilterButtons(filterSheetRef.current);
    const i=buttons.indexOf(document.activeElement);
    if(i<0||(e.shiftKey?i===0:i===buttons.length-1)){
      e.preventDefault();
      buttons[e.shiftKey?buttons.length-1:0]?.focus();
    }
  };

  // ジャケットを大きく見ているか(2026-09-08・ユーザー指示「モンビー中のジャケットをタップすると拡大画像が見れるように」)。
  // 画面(gameState)は増やさない。曲えらびの上に重ねるだけなので、閉じれば元の場所に戻る。
  const [artZoom,setArtZoom]=React.useState(false);
  // 曲鑑賞で流す難易度(詳細の窓の中だけで選ぶ。保存しない。開くたびに今の難易度から始める)
  const [listenDiffId,setListenDiffId]=React.useState('');
  // 見えている向き(🔄横で絵を回しているときも横)。版の切り替えの置き場所を決める(2026-11-22 社長「曲が選べるやつのサイズを考えてない」)
  // roomLayout … マルチの選曲だけが渡す並びの名前('wide' 広い画面 / 'slim' ふつうの縦)。中の作りを縦の形にそろえ、並べ方は 42-refresh-f.jsx の refreshBeatRoomSelectCss が決める。
  //   1人の曲選びは渡さないので、何も変わらない
  const [viewLandscape,setViewWide]=React.useState(()=>orientationIsLandscape());
  const viewWide=viewLandscape&&!roomLayout;
  useEffect(()=>{
    if(typeof window==='undefined'||typeof window.matchMedia!=='function')return undefined;
    const mql=window.matchMedia('(orientation: landscape)');
    const onChange=()=>setViewWide(orientationIsLandscape());
    onChange();
    const unsubscribeRotation=RHYTHM_VIEW_ROTATION.subscribe(onChange);
    if(mql.addEventListener)mql.addEventListener('change',onChange);else mql.addListener?.(onChange);
    return()=>{unsubscribeRotation();if(mql.removeEventListener)mql.removeEventListener('change',onChange);else mql.removeListener?.(onChange);};
  },[]);
  // 拡大画面のページ(0=ジャケット、1〜=歌詞カード)と、歌詞カードを原寸で見ている絵(2026-11-02 社長)
  const [artPage,setArtPage]=React.useState(0);
  // ソロの鑑賞では、歌詞へ送る操作が始まるまで原寸の歌詞カードを読まない。閉じるまでは残して往復時に再利用する。
  const [loadLyrics,setLoadLyrics]=React.useState(false);
  const [lyricFull,setLyricFull]=React.useState(null);
  // 曲の MV を見ている窓(r1126-106 追記3)。拡大画面の上に重ねるだけで、閉じると拡大画面に戻る
  const [mvOpen,setMvOpen]=React.useState(false);
  const artPagesRef=React.useRef(null);
  React.useEffect(()=>{if(!artZoom){setArtPage(0);setLoadLyrics(false);setLyricFull(null);setMvOpen(false);}},[artZoom]);
  const goArtPage=(i)=>{const el=artPagesRef.current;if(!el)return;if(i>0)setLoadLyrics(true);el.scrollTo({left:i*el.clientWidth,behavior:'smooth'});};
  const playable=(songs||[]).filter(song=>(difficulties||[]).some(difficulty=>rhythmChartPlayable(song,difficulty.id)));
  // 曲を選ぶ口は、いちばん新しい onSongId を呼ぶ(2026-11-28 r1126-104 案A)。
  //   下の行の組み立てと一覧(<ul>)は、中身が変わったときだけ作り直す。作り置きした一覧の行を押しても、古い口ではなく今の口を呼ぶようにする
  const onSongIdRef=React.useRef(onSongId);
  onSongIdRef.current=onSongId;
  const setSongId=id=>{const fn=onSongIdRef.current;if(typeof fn==='function')fn(id);};
  const setDifficultyId=id=>{if(typeof onDifficultyId==='function')onDifficultyId(id);};
  // SINGULARITY は、初めての時だけ「視点が激しく動く」の一言をはさむ
  const [singularityAsk,setSingularityAsk]=React.useState(false);
  const pickSingularity=()=>{if(rhythmSingularityNoticeNeeded())setSingularityAsk(true);else setDifficultyId('SINGULARITY');};
  // 選んでいる曲・難易度が無くなっても落ちないよう、毎回その場で選び直す
  // (曲を変えたときに「前の曲にしかない難易度」が残らない)。
  // 並び替えても**選んでいる曲は変わらない**(並びは見え方だけの話なので)。
  const song=playable.find(entry=>entry.songId===songId)||playable[0]||null;
  const available=song?(difficulties||[]).filter(difficulty=>rhythmChartPlayable(song,difficulty.id)):[];
  // 有料の曲(2026-11-13・39-rhythm-song-owned.jsx)。songLock={owned,balance,onBuy(song)} を渡された画面(ソロの曲えらび)だけ、
  // 持っていない有料の曲を「買う」に替える。選んで試し聴きはできるが、買うまで演奏は始められない。マルチ・デバッグは songLock を渡さないので何も変わらない
  const lockedSong=item=>!!songLock&&!unlockAll&&!!item&&typeof rhythmSongLocked==='function'&&rhythmSongLocked(item.songId,songLock.owned);
  const [buyAsk,setBuyAsk]=React.useState(null);
  const [buyBusy,setBuyBusy]=React.useState(false);
  const [buyError,setBuyError]=React.useState('');
  const doBuy=async()=>{
    if(!buyAsk||buyBusy||!songLock||typeof songLock.onBuy!=='function')return;
    setBuyBusy(true);setBuyError('');
    try{
      const r=await songLock.onBuy(buyAsk);
      if(r&&r.ok)setBuyAsk(null);else setBuyError(rhythmSongBuyReasonText(r&&r.reason));
    }catch(_){setBuyError(rhythmSongBuyReasonText('save'));}
    finally{setBuyBusy(false);}
  };
  // EXPERT・MASTERは、その曲のHARDをクリアするまで選べない(2026-09-05 に1段ずつで始め、2026-10-10 から HARD で2つとも開く)。
  // 一覧からは消さずに鍵つきで見せる。「先に何をクリアすればよいか」が分かるようにするため。
  // unlockAll … デバッグの全解放の曲えらび(RHYTHM_DEBUG_SELECT)だけが立てる。鍵を見ずに全部の難易度を選べる
  // ビートランク優待券(2026-11-30)を受け取った人は EXPERT・MASTER が最初から開く(判定は rhythmDifficultyUnlocked の中)
  const unlocked=item=>unlockAll||!song||rhythmDifficultyUnlocked(song.songId,item.id,bestRecords);
  const openList=available.filter(unlocked);
  // 曲鑑賞で選べる難易度(2026-11-24 r1119-168 社長「モンビーの鑑賞ははじめからヘルまでできるようにして」)。
  //   難易度の鍵(HARD・MASTER のクリア)に関係なく、譜面のある難易度を HELL まで全部出す。鑑賞は何も記録しないので鍵を見ない。
  //   演奏の難易度(openList・difficulty)は今のまま鍵を見る。買っていない曲は下の lockedSong で鑑賞ごと出さない(今のまま)
  const listenList=available;
  // 鍵のかかった難易度の開け方を、難易度の札の下に1行で出す(2026-11-22 r1119-094・点検 N8・V14)。
  //   札の中の「HARDで解放」は6pxで読めなかったので札から外し、10px以上の1行にまとめる。いちばん手前の条件だけ出す
  //   2026-11-23 API総点検② V10: HELL にも鍵があるのに EXPERT・MASTER の開け方しか書いていなかった。条件が2つ以上なら全部を並べる
  const lockHint=(()=>{if(!song)return '';const locked=available.filter(item=>!unlocked(item));if(!locked.length)return '';
    const groups=[];
    for(const item of locked){const need=rhythmDifficultyUnlockRequirement(item.id,song.songId);if(!need)continue;
      const group=groups.find(g=>g.need===need);if(group)group.names.push(item.id);else groups.push({need,names:[item.id]});}
    if(!groups.length)return '';
    if(groups.length===1)return `🔒 ${groups[0].need}をクリアすると ${groups[0].names.join('・')} が遊べます`;
    return `🔒 ${groups.map(g=>`${g.need}クリアで${g.names.join('・')}`).join(' ／ ')}`;})();
  const picked=available.find(entry=>entry.id===difficultyId);
  const difficulty=(picked&&unlocked(picked)?picked:null)||openList[0]||null;
  const chart=song&&difficulty?song.difficulties[difficulty.id]:null;
  // SINGULARITY の視点の動きは、選んだ時に先に読んでおく(始める時に待たせない)
  const singularityPicked=!!difficulty&&difficulty.id==='SINGULARITY';
  useEffect(()=>{if(singularityPicked&&typeof mhSingularityLoad==='function')mhSingularityLoad(true);},[singularityPicked]);
  // 曲名の下の行に出す BPM(2026-11-22 r1119-094。横の「曲の情報」の帯から移した)。拍の目盛りが無い曲は出さない
  const detailBpm=(()=>{const grid=song&&typeof rhythmSongBeatGrid==='function'?rhythmSongBeatGrid(song.songId):null;
    return grid&&Number.isFinite(grid.beatMs)&&grid.beatMs>0?Math.round(60000/grid.beatMs):0;})();
  const best=song&&difficulty?rhythmBestRecord(bestRecords,song.songId,difficulty.id):null;
  // 一覧の「楽曲Lv.」は、いま選んでいる難易度のレベル。その曲に無ければいちばん上の難易度。
  // 行ごとに「どの難易度の話か」を1か所で決める。楽曲Lv.も、行の自己ベストのランクもこれを見る
  // (別々に決めると、Lv.はHARDなのにランクはEASY、という食い違いが起きる)
  const rowDifficultyId=entry=>{
    const ids=(difficulties||[]).filter(item=>rhythmChartPlayable(entry,item.id)).map(item=>item.id);
    if(!ids.length)return null;
    return difficulty&&ids.includes(difficulty.id)?difficulty.id:ids[ids.length-1];
  };
  const rowLevel=(entry,id=rowDifficultyId(entry))=>{
    return id?Number(entry.difficulties[id].level)||0:0;
  };
  // ★イベントの対象曲は、一覧で見てすぐ分かるようにする
  //   (2026-09-11・ユーザー指示「イベント曲は見てすぐ分かるようにして」)。
  //   曲えらびの案内は初回に1度だけで、閉じるともう出ない。だから「いまどれを遊べば
  //   イベントに載るのか」を知る場所が、この一覧のほかに無かった。
  //   ★曲のidはイベントの定義から引く(ここに書き写さない)。開催していなければ何も出ない。
  const eventSongIds=(()=>{
    const released=(typeof RELEASE_FLAGS!=='undefined'&&RELEASE_FLAGS&&RELEASE_FLAGS.rhythmWeeklyRanking===true);
    const event=(released&&typeof rhythmLimitedEventAt==='function')?rhythmLimitedEventAt(Date.now()):null;
    // ショート版も「イベントの曲」に並べる(songVersions・2026-11-01)
    return new Set(rhythmEventPlaySongIds(event));
  })();
  // ジャンル(2026-09-26。押すと下から選ぶところが出る。並べるものは RHYTHM_GENRES)。
  // ★イベントは、開催していないあいだも選ぶところに出したまま押せなくする(ユーザー指示「イベントタブもなくさないで」)。
  //   保存値がイベントのままでも、開催していなければ「ALL」に倒す(一覧が空になる人を出さない)
  const eventActive=eventSongIds.size>0;
  const favoriteIds=new Set(state.favorites||[]);
  const genreUsable=item=>!item.whileEvent||eventActive;
  const genres=RHYTHM_GENRES;
  const genre=genres.find(item=>item.id===state.genre&&genreUsable(item))||genres[0];
  // ★ジャンルを増やしたら、見分け方(tag / whileEvent / favorite)は RHYTHM_GENRES の側に書く。ここは書き換えない
  const inGenre=(item,entry)=>{
    if(!item||item.id==='all')return true;
    if(item.whileEvent)return eventSongIds.has(entry.songId);
    if(item.favorite)return favoriteIds.has(entry.songId);
    if(item.tag)return rhythmSongGenreTags(entry).includes(item.tag);
    return true;
  };
  const genreMatches=entry=>inGenre(genre,entry);
  // お気に入りの付け外し。曲えらびの保存値(mh_rhythm_select_v1)の favorites に足す・消すだけ
  const toggleFavorite=id=>{
    if(!id)return;
    const next=favoriteIds.has(id)?[...favoriteIds].filter(item=>item!==id):[...favoriteIds,id];
    setView({...state,favorites:next});
  };
  // 画面に並べる順。並び替えも絞り込みも**見え方だけ**で、遊べる曲も選んでいる曲も変えない。
  const list=rhythmSortSongs(playable.filter(genreMatches),
    {sort:state.sort,desc:state.desc,levelOf:rowLevel,difficulties});
  // ★同じ曲の別の版はまとめて1行にする(2026-10-03・RHYTHM_SONG_VERSION_GROUPS)。見え方だけで、遊べる曲も選んでいる曲も変えない。
  //   絞り込みのあとで組ごとに1行へまとめ、行に出す版を決めてから、その版で並び替える
  //   (Lv.や長さの順は、行に出ている数字どおりに並ぶ)。決着がつかないときと入手順は「組の最初の版の位置」なので、
  //   入手順のまま版を切り替えても行は動かない。
  //   行に出す版: 選んでいる曲がその組ならその版、そうでなければ原曲(絞り込みで原曲が外れていれば最初に当たった版)。
  //   押したとき: その行が選んでいる組ならそのまま、ほかの組なら**いつも原曲**(ユーザー判断)
  const versionsOf=entry=>{
    const head=rhythmSongVersionHead(entry.songId);
    return playable.filter(item=>rhythmSongVersionHead(item.songId)===head)
      .sort((a,b)=>rhythmSongVersionIndex(a.songId)-rhythmSongVersionIndex(b.songId));
  };
  // 「はじめての1曲」(2026-11-07 本オープン案 A5・社長)。まだ1曲も遊んでいない人にだけ、短くてやさしい曲の行に札を出す。
  //   選び方: EASY を遊べる原曲(押すと原曲が選ばれるので、ショート版などは候補にしない)の中で、EASY の Lv. がいちばん低い曲
  //   → 同じなら短い曲 → それも同じなら一覧の順。曲の id は書き写さない(曲が増えても自動で選び直す)。1曲でも遊んだら出さない
  // 自己ベストか遊べる曲が変わったときだけ選び直す(2026-11-28 r1126-104 案A。描き直しのたびに全部の自己ベストを読み直していた)
  const firstSongId=React.useMemo(()=>{
    const recs=bestRecords&&typeof bestRecords==='object'?bestRecords:{};
    const playedAny=Object.keys(recs).some(id=>recs[id]&&typeof recs[id]==='object'
      &&Object.keys(recs[id]).some(d=>{const r=rhythmBestRecord(recs,id,d);return !!(r&&r.played);}));
    if(playedAny)return null;
    let pick=null;
    for(const entry of playable){
      if(!entry||rhythmSongVersionHead(entry.songId)!==entry.songId||!rhythmChartPlayable(entry,'EASY'))continue;
      const lv=Number(entry.difficulties.EASY.level);
      const ms=rhythmSongDurationMs(entry,difficulties);
      if(!Number.isFinite(lv)||lv<=0)continue;
      if(!pick||lv<pick.lv||(lv===pick.lv&&ms<pick.ms))pick={id:entry.songId,lv,ms};
    }
    return pick?pick.id:null;
  },[bestRecords,playable.map(entry=>entry.songId).join('|'),(difficulties||[]).map(item=>item.id).join('|')]);
  // ★行の組み立ては、中身を決める値が変わったときだけやり直す(2026-11-28 r1126-104 案A)。
  //   曲えらびは裏クイックが進むたび(毎秒数回)に親から描き直される。そのたびに全曲の組み分け・並べ替えをやり直していて、
  //   iPhone の目安(CPU 4倍遅く)で一覧にいる間 CPU がほぼ埋まっていた(docs/progress/perf-2026-11-28/README.md)。
  //   親が毎回作り直す配列(songs・difficulties)や関数(spotClass)は、中身(曲の id の並び・結果の文字)で比べる。見え方は前と同じ
  const songsKey=playable.map(entry=>entry.songId).join('|');
  const difficultiesKey=(difficulties||[]).map(item=>item.id).join('|');
  const eventKey=[...eventSongIds].join('|');
  const favoritesKey=[...favoriteIds].join('|');
  const rows=React.useMemo(()=>{
    const out=[],at=new Map();
    for(const entry of playable.filter(genreMatches)){
      const head=rhythmSongVersionHead(entry.songId);
      if(at.has(head)){out[at.get(head)].members.push(entry);continue;}
      at.set(head,out.length);out.push({head,members:[entry]});
    }
    const built=out.map(row=>{
      const current=song?row.members.find(item=>item.songId===song.songId):null;
      const original=row.members.find(item=>item.songId===row.head)||row.members[0];
      return {...row,entry:current||original,pick:original,versions:versionsOf(original).length};
    });
    const byEntry=new Map(built.map(row=>[row.entry.songId,row]));
    return rhythmSortSongs(built.map(row=>row.entry),{sort:state.sort,desc:state.desc,levelOf:rowLevel,difficulties})
      .map(entry=>byEntry.get(entry.songId));
  },[songsKey,difficultiesKey,song?song.songId:'',difficulty?difficulty.id:'',genre.id,state.sort,state.desc,eventKey,favoritesKey]);
  const sortLabel=(RHYTHM_SORT_ORDERS.find(item=>item.id===state.sort)||RHYTHM_SORT_ORDERS[0]).label;
  // 選んでいる曲を鳴らすのは App本体(rhythmPreviewTrackId)。ここでは鳴らさない。
  // この画面の中で鳴らしていたころは、ランキングやマスモン設定を開いた瞬間に
  // 画面ごと消えて音が止まっていた。
  // 外へ「いまこの曲を選んでいる」と伝えるだけにする(保存値が空・曲が入れ替わったときの保険)。
  React.useEffect(()=>{
    if(song&&song.songId!==songId)setSongId(song.songId);
  },[song?song.songId:'',songId]);
  // 絞り込み(イベント・お気に入り)で、選んでいる曲が一覧から外れたら、一覧の先頭の曲を選び直す
  //   (2026-11-23 社長の実機。右の詳細が一覧に無い曲のままだった)。ALL に戻しても選び直した曲のまま。
  //   選ぶのは曲の id だけで、保存値(mh_rhythm_select_v1)の形は変えない
  const firstRowSongId=rows.length?rows[0].entry.songId:'';
  const songInGenre=!song||genre.id==='all'||genreMatches(song);
  React.useEffect(()=>{
    if(!songInGenre&&firstRowSongId)setSongId(firstRowSongId);
  },[songInGenre,firstRowSongId,genre.id]);

  const pickRandom=()=>{
    // 買っていない有料の曲はランダムで選ばない(買うまで遊べないため)
    const pool=list.filter(item=>!lockedSong(item));
    if(!pool.length)return;
    const nextSong=pool[Math.floor(Math.random()*pool.length)];
    // ★鍵のかかった難易度は選ばない。選ぶと画面の側がいちばん下の難易度へ戻すので、
    //   「ランダムを押したのにEASYになった」ように見えていた
    // ★SINGULARITY は、選んでいる時だけ混ぜる(知らずに、激しく動く視点で始まらないように)
    const ids=(difficulties||[]).filter(item=>rhythmChartPlayable(nextSong,item.id)&&rhythmDifficultyUnlocked(nextSong.songId,item.id,bestRecords)&&(item.id!=='SINGULARITY'||(difficulty&&difficulty.id==='SINGULARITY')));
    setSongId(nextSong.songId);
    if(ids.length)setDifficultyId(ids[Math.floor(Math.random()*ids.length)].id);
  };

  // ---- 一覧を輪にする(2026-09-05・ユーザー指示
  //      「1番下にいったら止まるんじゃなくて上に戻ってくるループ式にして」) ----
  //
  // 同じ並びを前・本体・後ろの3つぶん置き、指を止めたときに**本体の同じ位置へ**
  // そっと戻す。見た目は途切れずに繋がり、実際に動いているのは常にまん中になる。
  //
  // 端まで来た瞬間に反対側へ飛ばす作りにしなかったのは、指で送っている最中に
  // 位置が跳ぶと勢い(慣性)が切れて、輪ではなく「引っかかり」に感じるため。
  // 戻すのは指が離れてスクロールが止まってからにする。
  //
  // 曲が1曲しかないときは輪にしない(同じ行が3つ並ぶだけで、かえって分かりにくい)。
  // ★並び1つぶんが一覧に収まるときも輪にしない(2026-11-23 社長の実機)。イベントで3曲に絞ると、
  //   3つ重ねたぶんだけがはみ出して輪になり、同じ曲が繰り返し並んで見えていた。
  //   1つぶんの高さが一覧の高さを超えるときだけ輪にする(測るのは下の効果。CSSが遅れて届いても測り直す)
  const [loopFits,setLoopFits]=React.useState(true);
  const loopEnabled=rows.length>=2&&loopFits;
  const listRef=React.useRef(null);
  const mainBlockRef=React.useRef(null);
  // 自前で90度回した横でも、スクロールの座標は変換前の縦方向。画面の矩形を混ぜない。
  const layoutTop=el=>{
    let y=0;
    for(let n=el;n;n=n.offsetParent)y+=n.offsetTop+(n.offsetParent?.clientTop||0);
    return y;
  };
  const rowsKey=rows.map(row=>row.entry.songId).join('|');
  React.useEffect(()=>{
    const el=listRef.current;
    if(!el||rows.length<2)return;
    const measure=()=>{
      const node=listRef.current;
      if(!node||!node.clientHeight)return;
      const main=mainBlockRef.current;
      if(!main||!main.offsetHeight)return;
      const cs=typeof getComputedStyle==='function'?getComputedStyle(node):null;
      const pad=cs?(parseFloat(cs.paddingTop)||0)+(parseFloat(cs.paddingBottom)||0):0;
      const one=main.offsetHeight,room=node.clientHeight-pad;
      // 行き来しないよう、輪をやめるときと始めるときで少し幅を持たせる
      setLoopFits(prev=>prev?one>room-4:one>room+2);
    };
    measure();
    let observer=null;
    if(typeof ResizeObserver==='function'){
      try{observer=new ResizeObserver(()=>measure());observer.observe(el);}catch(e){observer=null;}
    }
    return ()=>{if(observer)observer.disconnect();};
  },[rowsKey,loopEnabled]);
  const loopReadyRef=React.useRef(false);
  const settleRef=React.useRef(null);
  // 全国ランキングや遊びかたを見て戻ってきたとき、見ていた場所へ戻すための控え。
  // 一覧は「同じ並びを3つ重ねて輪にする」作りで、開くたびにまん中の先頭へ立たせるため、
  // 戻ると必ず先頭に見えていた(2026-09-07・ユーザー報告
  // 「スクロールが初期位置に戻るからどこまで確認してたかわかりづらくなる」)。
  // ★覚えるだけで保存はしない。リロードで消えてよい値
  const restoreTopRef=React.useRef(typeof listScrollTop==='number'&&listScrollTop>0?listScrollTop:null);
  const rememberTop=()=>{const el=listRef.current; if(el&&typeof onListScrollTop==='function')onListScrollTop(el.scrollTop);};
  // 3つぶんのうち、まん中の先頭がどこから始まるか
  const blockHeight=()=>{
    const main=mainBlockRef.current, prev=main?.previousElementSibling;
    return prev?Math.max(1,layoutTop(main)-layoutTop(prev)):0;
  };
  React.useLayoutEffect(()=>{
    const el=listRef.current;
    if(!el)return;
    if(!loopEnabled){loopReadyRef.current=false;return;}
    // 開いた直後は「まん中の先頭」に立たせる。ここが 0 のままだと、
    // 上へ送ったときに輪ではなく行き止まりになる
    const put=()=>{
      const node=listRef.current;
      if(!node)return;
      if(node.scrollHeight<=node.clientHeight){loopReadyRef.current=false;return;}   // 全部見えているなら輪は要らない
      if(loopReadyRef.current)return;                  // もう立っているなら動かさない
      // 戻ってきたときは、前に見ていた場所から始める。無ければまん中の先頭
      const saved=restoreTopRef.current;
      restoreTopRef.current=null;
      const block=blockHeight();
      if(!block)return;
      node.scrollTop=(saved!=null&&saved>0&&saved<node.scrollHeight)?saved:block;
      // scrollToSelected … 開いたとき、選んでいる曲の行(まん中のぶん)が一覧のまん中に来るよう縦だけ寄せる。
      // マルチの曲選びで、次の曲を選ぶたびに先頭へ戻っていた(2026-11-15 r1115-165)。並べ替え・ジャンルで一覧に無ければ先頭のまま
      if(scrollToSelected&&(saved==null||saved<=0)){
        const row=node.querySelector('[data-rhythm-song-row][aria-pressed="true"]');
        if(row)node.scrollTop=Math.round(layoutTop(row)-layoutTop(node)-node.clientTop-(node.clientHeight-row.offsetHeight)/2);
      }
      loopReadyRef.current=true;
      updateShadowLive();
    };
    put();
    // 一覧の高さは外部CDNのTailwindが届いてから決まる。最初に測った時点ではまだ
    // 画面いっぱいに伸びていて「スクロールできない=輪は要らない」と見えてしまい、
    // 遅れてCSSが届いても輪が始まらないままだった。大きさが決まったら置き直す。
    let observer=null;
    if(typeof ResizeObserver==='function'){
      try{observer=new ResizeObserver(()=>put());observer.observe(el);}catch(e){observer=null;}
    }
    return ()=>{if(observer)observer.disconnect();loopReadyRef.current=false;};
  },[loopEnabled,rows.length,state.sort,state.desc]);
  // 輪の前と後ろの組(影)は、本体の組の端が画面に近づくまで、同じ高さの空の箱にしておく
  //   (2026-12-12 r1210-002 Android で曲えらびの最中に落ちる件・3組ぶんの部品 約8,700個をいつも作っていた)。
  //   箱の高さは本体の組の実の高さ(mainBlockH)なので、一覧の全体の高さ・輪の継ぎ目の位置は前と同じ。測る前は格子の3段を同じ高さにして、本体の組だけで位置を決める。
  const [mainBlockH,setMainBlockH]=React.useState(0);
  const [shadowLive,setShadowLive]=React.useState('11'); // 前の影・後ろの影を作るか('1'=作る)
  const updateShadowLive=()=>{
    if(typeof ResizeObserver!=='function')return;
    const el=listRef.current,main=mainBlockRef.current;
    if(!el||!main)return;
    const start=layoutTop(main)-layoutTop(el)-el.clientTop-el.scrollTop;
    const near=Math.max(1200,el.clientHeight*2); // 速く払っても、見える前に作り終える幅
    const next=`${start>-near?1:0}${start+main.offsetHeight<el.clientHeight+near?1:0}`;
    setShadowLive(old=>old===next?old:next);
  };
  React.useLayoutEffect(()=>{
    const el=mainBlockRef.current;
    if(!el||!loopEnabled||typeof ResizeObserver!=='function')return undefined;
    const measure=()=>{const h=el.offsetHeight;setMainBlockH(old=>Math.abs(old-h)>=1?h:old);updateShadowLive();};
    measure();
    let ro=null;try{ro=new ResizeObserver(measure);ro.observe(el);}catch(e){ro=null;}
    return()=>{if(ro)ro.disconnect();};
  },[loopEnabled,rows.length]);
  const handleListScroll=()=>{
    const el=listRef.current;
    rememberTop();
    updateShadowLive();
    if(!el||!loopEnabled)return;
    // ResizeObserver が無い端末でも、動かし始めた時点で輪に入れるようにしておく
    if(!loopReadyRef.current){
      if(el.scrollHeight<=el.clientHeight)return;
      loopReadyRef.current=true;
    }
    if(settleRef.current)clearTimeout(settleRef.current);
    // 指が離れて動きが止まってから、まん中へ戻す
    settleRef.current=setTimeout(()=>{
      const node=listRef.current;
      if(!node||!loopReadyRef.current)return;
      const block=blockHeight();
      if(block<=0)return;
      const top=node.scrollTop;
      if(top<block*0.5||top>block*1.5){
        // 飛んだ先の影を先に作ってから飛ぶ(作る前に飛ぶと、一瞬空の箱が見える)
        const sync=typeof ReactDOM!=='undefined'&&ReactDOM&&typeof ReactDOM.flushSync==='function'?ReactDOM.flushSync:(f=>f());
        try{sync(()=>setShadowLive('11'));}catch(e){setShadowLive('11');}
        node.scrollTop=top<block*0.5?top+block:top-block;
      }
      rememberTop();
      updateShadowLive();
    },140);
  };
  React.useEffect(()=>()=>{if(settleRef.current)clearTimeout(settleRef.current);},[]);
  // 輪にしないとき(曲が1つ)は上の put() を通らないので、ここで戻す。
  // 高さは外部CDNのCSSが届いてから決まるので、少し遅らせてもう一度試す
  React.useEffect(()=>{
    if(loopEnabled)return;
    const saved=restoreTopRef.current;
    restoreTopRef.current=null;
    if(saved==null||saved<=0)return;
    const apply=()=>{const node=listRef.current; if(node&&node.scrollHeight>node.clientHeight)node.scrollTop=saved;};
    apply();
    const id=setTimeout(apply,160);
    return ()=>clearTimeout(id);
  },[loopEnabled]);
  // 前・本体・後ろの3つぶん。本体(copy===1)だけが検査やクリックの目印になる
  // data-rhythm-song-row を持つ。上下のぶんは「同じものの影」なので別の名前にする。
  const blocks=loopEnabled?[0,1,2]:[1];

  // 版の切り替え(原曲・short ver. など)。縦は難易度の上、横(🔄横も)は曲名の行の右に小さく並べる。
  // 横で難易度の上に置くと、その段のぶん難易度のボタンが押しつぶされ、HARD〜HELL の字と自己ベストが切れた(2026-11-22 社長の写真 docs/progress/beat/select-version-yoko-2026-11-22/)。
  // 1か所にだけ出す(検査・ボットは data-rhythm-song-version を押す)
  const versionTabs=!song?null:(()=>{const versions=versionsOf(song);if(versions.length<2)return null;
            return <div data-rhythm-song-versions data-rhythm-song-versions-inline={viewWide?'1':undefined} className={viewWide?"flex shrink-0 gap-1":"mb-1 flex gap-1"}>{versions.map(item=>{
              const on=item.songId===song.songId,eventVersion=eventSongIds.has(item.songId);
              return <button key={item.songId} type="button" data-rhythm-song-version={item.songId} aria-pressed={on}
                onClick={()=>setSongId(item.songId)}
                className={`flex min-h-[36px] min-w-0 ${viewWide?'max-w-[6.5rem] px-2 text-[11px]':'flex-1 px-1 text-[12px]'} items-center justify-center gap-0.5 rounded-lg border font-black leading-none landscape:min-h-[32px] ${on?'border-sky-200 bg-sky-400/30 text-white shadow-[0_0_8px_rgba(56,189,248,.3)]':'border-white/15 bg-slate-900/70 text-slate-300'}`}>
                <RhythmFitLabel text={rhythmSongVersionLabel(item.songId)||'原曲'} maxPx={viewWide?11:12} minPx={8} lines={2} className="block min-w-0 text-center leading-[1.15]"/>{eventVersion&&<span aria-label="イベント対象">🏆</span>}
              </button>;})}</div>;})();
  // 横の一言が欄に収まるかを測る(上の noteFit)。曲・難易度・開け閉め・欄の大きさが変わったら、詰めない形から測り直す
  // 一言を出していない時も横では測る(2026-11-24 r1119-161 社長「横画面まだかぶってるじゃん」)。版が3つある曲は曲名が2行・版の札と♡が折れて欄が高くなり、
  // iPhone の下の余白(ホームバー)も足されてあふれ、下に貼り付けた決定の段が難易度の札の下の段(自己ベストの数字)にかぶさっていた。
  //   1 = 札を詰める(難易度44px・HIGH SCORE を低く・MAX COMBO を畳む) / 2 = 一言を出さない / 3 = 曲の長さ・ノーツ数の行を畳み、決定を少し低く(index.html)
  //   4 = 曲名を1行ぶん取り、版の札と♡を次の1行に並べる(♡だけの行を作らない・index.html) / 5 = 曲名の字を縮めて行を減らし、難易度と決定をもう少し低く(小さい横 568×320 など)
  // squeezeWide … ソロの曲えらびだけ true。マルチは横で「難易度→決定→ジャケット」の順に並べて欄を送る作りなので、一言があるときだけ詰める(前のまま)
  const noteShown=!!notice&&noticeOpen;
  const noteFitShow=viewWide&&(squeezeWide||noteShown);
  const noteFitMax=squeezeWide?5:2;
  React.useLayoutEffect(()=>{setNoteFit(0);},[noteFitShow,noteShown,noteFitKey,song&&song.songId,difficulty&&difficulty.id]);
  // 欄の大きさと、中の格子の高さ(字の太さ・絵の読み込みで後から変わる)の両方を見張る。詰めた形で高さが変わったときは測り直さない
  const noteFitRo=React.useRef(null);
  const noteFitNow=React.useRef(0);noteFitNow.current=noteFitShow?noteFit:noteFitMax;
  React.useLayoutEffect(()=>{
    const el=detailRef.current;
    const grid=el&&el.querySelector('[data-rhythm-song-detail-grid]');
    if(noteFitRo.current&&grid)noteFitRo.current.observe(grid);
    if(!noteFitShow||!el||noteFit>=noteFitMax)return;
    // 一言が無い時の「2」は見た目が1と同じなので飛ばす
    if(el.scrollHeight>el.clientHeight+1)setNoteFit(noteFit===1&&!noteShown?3:noteFit+1);
  });
  useEffect(()=>{
    const el=detailRef.current;
    if(!el||typeof ResizeObserver==='undefined')return undefined;
    let lastBox='';
    const ro=new ResizeObserver(()=>{
      const box=`${el.clientWidth}x${el.clientHeight}`;
      if(box!==lastBox){lastBox=box;setNoteFitKey(k=>k+1);return;}
      // 中身が伸びて欄があふれたときだけ測り直す(詰めて縮んだときは何もしない)
      if(noteFitNow.current<noteFitMax&&el.scrollHeight>el.clientHeight+1)setNoteFitKey(k=>k+1);
    });
    noteFitRo.current=ro;
    ro.observe(el);
    return()=>{ro.disconnect();noteFitRo.current=null;};
  },[]);
  const noteTight=noteFitShow&&noteFit>=1;
  // 曲の一覧の行(2026-11-28 r1126-104 案A)。中身を決める値(行・選んでいる曲・自己ベスト・難易度・イベント・お気に入り・はじめての1曲・
  //   買った曲・案内の目印)が変わったときだけ作り直す。裏クイックの WAVE が進んだだけでは作り直さない(見え方は前と同じ)
  const songRowsSpotKey=['achievement','songLevel'].map(spot).join('|');
  // 影の組は、作るときも画面の外にある間は描かない(content-visibility)。作らないときは同じ高さの空の箱
  // 新しい見た目の行の◆(難易度ごとの達成)は、文字の列が300pxより広い時(縦の大きい画面)だけ出る。スマホでは作らない
  const rowMarks=!rfb||(typeof window!=='undefined'&&window.innerWidth>425&&window.innerHeight>window.innerWidth);
  // 高さや輪の端が変わっても、本体の行を作り直さない。前後の影では同じ行の定義を使う。
  const makeSongRows=React.useCallback(main=>rows.map((row,index)=>{
          const entry=row.entry;
          const rowId=rowDifficultyId(entry);
          const selected=!!song&&entry.songId===song.songId;
          // イベントの印は、組のどれかが対象なら出す(切り替えた先の版にも分かるよう、版のボタンにも出す)
          const eventSong=row.members.some(item=>eventSongIds.has(item.songId));
          return <li key={row.head} aria-hidden={main?undefined:'true'}>
            <button type="button" {...(main?{'data-rhythm-song-row':entry.songId}:{'data-rhythm-song-row-loop':entry.songId})}
              tabIndex={main?undefined:-1} aria-pressed={selected}
              data-rhythm-song-row-versions={row.versions}
              onClick={()=>setSongId(selected?entry.songId:row.pick.songId)}
              className={`flex w-full min-h-[58px] items-center gap-2.5 rounded-xl border px-2 py-1 text-left [container-type:inline-size] ${selected?'border-amber-200 bg-slate-800/90 shadow-[inset_0_0_0_1px_#fde047]':eventSong?'border-amber-300/50 bg-amber-500/[0.07]':'border-transparent border-b-white/10 bg-transparent'}${rfb?' rbt-row':''}`}>
              <RhythmSongArt deferThumb={index>=12&&!selected&&typeof IntersectionObserver==='function'} song={entry} marked={main} skin={rfb?' rbt-j':''} newMark={row.members.every(item=>rhythmSongNeverPlayed(bestRecords,item.songId))}/>
              {rfb&&(()=>{const record=rowId?rhythmBestRecord(bestRecords,entry.songId,rowId):null,rank=record&&record.played?rhythmRankForScore(rhythmBareScore(record.bestScore,record)):'',tier=rank?rhythmDetailAchieveTier(record):null;
                return <RefreshBeatDisc mini rank={rank} color={RHYTHM_RANK_COLORS[rank]||''} tier={tier?tier.id:''}/>;})()}
              {/* 曲名は**1行**で高さを固定する(はみ出すぶんは「…」)。行の高さがそろい、枠がずれない
                  (2026-09-05・ユーザー指摘「文字数で枠がずれるのがださい」)。
                  2026-09-26 に2行ぶんの確保をやめて1行にした(ユーザー指示「見本のほうがサイズ感が見やすい」)。
                  曲名の全部は、選んだときに下の欄へ2行で出る。 */}
              <span className="relative min-w-0 flex-1 [container-type:inline-size]">
                {/* 文字の列が細いとき(230px 以下: 小さい横・🔄横の細い端末)は、版の数を下の段の札ではなくジャケットの右下の角に小さく出す
                    (2026-11-24 ミハリの気付き: 小さい横 568×320 で、行のスコア「C 799,166」と「2つの版」の札が重なっていた)。
                    下の段の札と同じ列の幅(この span の container)で出し分けるので、両方出る・両方消えることはない */}
                {row.versions>1&&!rfb&&<small {...(main?{'data-rhythm-song-row-version-corner':row.versions}:{})} aria-hidden="true"
                  className="pointer-events-none absolute bottom-0.5 hidden whitespace-nowrap rounded border border-sky-300/60 bg-slate-950/90 px-0.5 text-[9px] font-black leading-tight text-sky-200 [@container(max-width:230px)]:block"
                  style={{right:'calc(100% + 6px)'}}>{row.versions}版</small>}
                {/* 買う前(🔒)とイベント対象(🏆)も、列が細いときは下の段から外してジャケットの右上の角に出す(1つの札にまとめて重ならないように) */}
                {(lockedSong(entry)||eventSong)&&!rfb&&<small {...(main?{'data-rhythm-song-row-corner-marks':''}:{})} aria-hidden="true"
                  className="pointer-events-none absolute top-0.5 hidden whitespace-nowrap rounded border border-amber-300/60 bg-slate-950/90 px-0.5 text-[9px] leading-tight [@container(max-width:230px)]:block"
                  style={{right:'calc(100% + 6px)'}}>{lockedSong(entry)?'🔒':''}{eventSong?'🏆':''}</small>}
                {/* 曲名は幅に合わせて15px〜12pxで1行に収める。12pxでも入らない曲名だけ2行へ折り返す。
                    高さは15pxの2行ぶん(36px)で固定し、1行の曲は上下のまん中に置く(曲名の長さで行の高さを変えない)。
                    ★折り返しと高さはインラインで持つ(CSSが届かなくても行の高さがそろうように) */}
                {/* 列が180px以下(小さい横で121px)は、字の大きさの下限を12pxから10pxへ下げる(短い曲名は今までどおり15pxまで)。12pxの2行では長い曲名が「SIX ÉTERNEL 一愛はひとつじゃ…」と切れていた(2026-11-29 API総点検 AT-2611E-008) */}
                <span {...(main?{'data-rhythm-song-row-title':''}:{})} className={`flex items-center overflow-hidden${rfb?' rbt-t':''}`}
                  style={{display:'flex',alignItems:'center',overflow:'hidden',height:'36px'}}>
                  <b className="line-clamp-2 block font-black text-white [@container(max-width:180px)]:[--rhythm-row-title-min:10px]"
                    style={{display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical',overflow:'hidden',
                      lineHeight:1.2,fontSize:rhythmTitleFitSize(rhythmSongFullName(entry),15,'var(--rhythm-row-title-min, 12px)'),
                      flex:'1 1 0',minWidth:0}}>{/* 幅は列いっぱい。中身の幅で決めると、iPhone は字の大きさが決まる前の小さい字で箱を測り、題の右が切れた(2026-12-24) */}<RhythmSongName song={entry} clip/></b>
                </span>
                <span className={`flex items-center gap-1 [@container(max-width:220px)]:gap-0.5${spot('achievement')}`}>
                  {/* 楽曲Lv.(いま選んでいる難易度のLv.)。札の色は、その難易度のボタンと同じ色にする
                      (2026-09-26・ユーザー指摘「左側の曲選択と右側の難易度の数字の色があってない」。はじめは赤で固定していた) */}
                  <span data-rhythm-song-row-level-tone={rowId||''} className={`mr-1 inline-flex shrink-0 items-baseline gap-0.5 rounded-md [@container(max-width:220px)]:mr-0 [@container(max-width:220px)]:px-1 ${(rhythmDifficultyTone(rowId)||rhythmDifficultyTone('EXPERT')).solid||'bg-rose-600'} px-1.5 py-0.5 leading-none`}>
                    <small className={`text-[10px] font-black text-white/80${rfb?' rbt-l':''}`}>Lv.</small>
                    <b {...(main?{'data-rhythm-song-row-level':''}:{})} className={`text-[14px] font-black leading-none tabular-nums text-white${spot('songLevel')}${rfb?' rbt-l':''}`}>{rowLevel(entry,rowId)}</b>
                  </span>
                  {/* HELL など5難易度の外の難易度は、その曲に譜面があるときだけ◆を出す(HELL の無い曲は今までどおり5つ) */}
                  {(rowMarks?difficulties||[]:[]).filter(item=>RHYTHM_DIFFICULTIES.some(d=>d.id===item.id)||rhythmChartPlayable(entry,item.id)).map(item=>{
                    const playable=rhythmChartPlayable(entry,item.id);
                    const markId=rhythmAchievementMarkId(playable,playable?rhythmBestRecord(bestRecords,entry.songId,item.id):null);
                    const mark=RHYTHM_ACHIEVEMENT_MARKS[markId];
                    return <i key={item.id} {...(main?{'data-rhythm-achievement':markId}:{})} title={`${item.id}: ${mark.label}`}
                      className="block h-2 w-2 rotate-45 rounded-[1px] [@container(max-width:300px)]:hidden" style={mark.style}/>;
                  })}
                  {/* 「いま選んでいる難易度」での自己ベストのランクを、行のまま見せる。
                      それまでは「5難易度」とだけ出ていて、どの曲をどこまで遊んだかは
                      1曲ずつ選び直さないと分からなかった。
                      ★Lv.と同じ難易度(rowDifficultyId)を見るので、数字とランクが食い違わない */}
                  {(()=>{
                    const record=rowId?rhythmBestRecord(bestRecords,entry.songId,rowId):null;
                    const played=!!(record&&record.played);
                    const rank=played?rhythmRankForScore(rhythmBareScore(record.bestScore,record)):'';
                    return <small {...(main?{'data-rhythm-song-row-rank':played?rank:''}:{})}
                      className={`ml-1 flex min-w-0 items-baseline gap-1 text-[10px] font-bold text-slate-400 [@container(max-width:220px)]:ml-0.5 [@container(max-width:220px)]:gap-0.5${rfb?' rbt-r':''}`}>
                      {/* 行が狭いとき(横持ちで絵を回したiPhoneなど)は、難易度の名前から先に外してスコアを切らさない
                          (2026-09-26・ユーザー報告「スコアの文字が切れてる」)。さらに狭ければ達成の印も外す。
                          スコアは「…」で切らない。7桁(100万点〜)が入るよう、行が300px以下なら◆の列を、380px以下なら「イベント対象」の字を外して「🏆」だけにする(2026-10-29) */}
                      {!rfb&&rowId&&<span className={`shrink-0 font-black [@container(max-width:350px)]:hidden ${rhythmDifficultyTextColor(rowId)}`}>{rowId}</span>}
                      {!rfb&&(()=>{const tier=played?rhythmDetailAchieveTier(record):null;
                        return tier?<span {...(main?{'data-rhythm-song-row-achieve':tier.id}:{})} data-rhythm-achieve-tone={tier.id} title={tier.label}
                          className="shrink-0 rounded px-1 py-px text-[10px] font-black italic leading-none [@container(max-width:350px)]:hidden">{tier.id==='FULL_COMBO'?'FC':tier.id==='ALL_EXCELLENT'?'AE':'AM'}</span>:null;})()}
                      {played
                        ?<>{!rfb&&<b className={`text-[12px] font-black leading-none ${RHYTHM_RANK_COLORS[rank]||'text-slate-300'}`}>{rank}</b>}
                          <span className={`shrink-0 whitespace-nowrap tabular-nums text-slate-300${rfb?' rbt-s':''}`}>{record.bestScore.toLocaleString()}</span></>
                        // 「未プレイ」は縮めずに全部見せる。狭い行では「初めての1曲」の札を🔰だけにする(点検 V7: PC で「未プ…」「未」と切れていた)
                        // 版の札がある行で列が細いとき(小さい横で121px)は「未プレイ」を外す。残すと「2つの版」の札が上に重なり「未プレ」と切れていた(2026-11-23 API総点検② V5・V35)
                        :<span className={`shrink-0 whitespace-nowrap${row.versions>1?' [@container(max-width:180px)]:hidden':''}${rfb?' rbt-s':''}`}>未プレイ</span>}
                    </small>;
                  })()}
                  {/* 版がいくつあるか(押したあと難易度の上で切り替えられる)。列が細いときはジャケットの角へ移す(上の data-rhythm-song-row-version-corner) */}
                  {row.versions>1&&<small {...(main?{'data-rhythm-song-row-version-count':row.versions}:{})}
                    className={`ml-1 shrink-0 rounded-md border border-sky-300/40 bg-sky-500/10 px-1 py-0.5 text-[10px] font-black leading-none text-sky-200 [@container(max-width:230px)]:hidden${rfb?' rbt-v':''}`}>{row.versions}つの版</small>}
                  {favoriteIds.has(entry.songId)&&<small {...(main?{'data-rhythm-song-row-favorite':''}:{})} aria-label="お気に入り" className="ml-auto shrink-0 text-[12px] leading-none text-rose-300">♥</small>}
                  {firstSongId&&row.members.some(item=>item.songId===firstSongId)&&<small {...(main?{'data-rhythm-song-first':firstSongId}:{})}
                    className="ml-auto shrink-0 rounded-md border border-emerald-300/60 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-black text-emerald-200">🔰<span className="[@container(max-width:300px)]:hidden"> 初めての1曲</span></small>}
                  {lockedSong(entry)&&<small {...(main?{'data-rhythm-song-locked':entry.songId}:{})}
                    className={`ml-auto shrink-0 rounded-md border border-amber-300/60 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-black text-amber-200 [@container(max-width:230px)]:hidden${rfb?' rbt-k':''}`}>🔒 {rhythmSongPrice(entry.songId).toLocaleString()}P</small>}{/* 列が細いときはジャケットの右上の角に🔒だけ出す(値段は右の欄の「買う」に出る・2026-11-24) */}
                  {eventSong&&<small {...(main?{'data-rhythm-song-event':entry.songId}:{})}
                    className={`ml-auto shrink-0 rounded-md border border-amber-300/60 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-black text-amber-200 [@container(max-width:230px)]:hidden${rfb?' rbt-k':''}`}>🏆<span className="[@container(max-width:380px)]:hidden"> イベント対象</span></small>}
                </span>
              </span>
            </button>
          </li>;
        }),
    [rows,song?song.songId:'',bestRecords,difficultiesKey,difficulty?difficulty.id:'',eventKey,favoritesKey,firstSongId,songLock?songLock.owned:null,unlockAll,songRowsSpotKey,RHYTHM_BEAT_RANK_PASS.on,rfb,rowMarks]);
  const mainRows=React.useMemo(()=>makeSongRows(true),[makeSongRows]);
  const measuring=loopEnabled&&!mainBlockH&&typeof ResizeObserver==='function';
  const showShadow=loopEnabled&&!measuring&&shadowLive!=='00';
  const shadowRows=React.useMemo(()=>showShadow?makeSongRows(false):null,[makeSongRows,showShadow]);
  const songRowsList=React.useMemo(()=><div className={measuring?undefined:'space-y-0.5'}
    style={measuring?{display:'grid',gridTemplateColumns:'minmax(0,1fr)',gridAutoRows:'1fr',rowGap:'2px'}:undefined}>
    {blocks.map(copy=>copy!==1&&(measuring||shadowLive[copy===0?0:1]!=='1')
      ?<div key={copy} aria-hidden="true" data-rhythm-song-block="shadow-idle" style={measuring?undefined:{height:`${mainBlockH}px`}}/>
      :<ul key={copy} ref={copy===1?mainBlockRef:undefined} data-rhythm-song-block={copy===1?'main':'shadow'} className="space-y-0.5"
        style={copy!==1&&mainBlockH>0?{contentVisibility:'auto',containIntrinsicSize:`${mainBlockH}px`}:undefined}>
        {copy===1?mainRows:shadowRows}
      </ul>)}
  </div>,[mainRows,shadowRows,blocks.length,measuring,mainBlockH,shadowLive]);
  // 選んだ曲のほかの版の絵を先に取っておく(版を替えた時にすぐ替わる)。曲を次々に替えている間は取らない
  const versionArtKey=song?versionsOf(song).filter(item=>item.songId!==song.songId).map(item=>item.songId).join(','):'';
  React.useEffect(()=>{
    if(!versionArtKey||typeof rhythmSongArtThumbSrc==='undefined')return undefined;
    let held=[];
    const timer=setTimeout(()=>{for(const item of versionsOf(song)){if(item.songId===song.songId)continue;const low=rhythmSongArtThumbSrc(item),full=rhythmSongArtSrc(item);if(low&&!keptThumbHas(low))fetchThumb(low).then(im=>{if(im)keepThumb(low,im);});if(full&&full!==low)fetchThumb(full).then(im=>{if(held)held.push(im);});}},250);
    return ()=>{clearTimeout(timer);held=null;};
  },[song?song.songId:'',versionArtKey]);
  // 落ち着いたら、残りの曲の小さい絵も少しずつ取っておく(全部で1.5MB)。ジャンルや並びを替えた時に、色だけの四角を見せない
  React.useEffect(()=>{
    const stop=typeof rhythmSongArtThumbSrc==='undefined'?()=>{}:keepThumbsIdle(playable.map(item=>rhythmSongArtThumbSrc(item)));
    return ()=>{stop();trimKeptThumbs();};
  },[]);
  // 先頭12行と選択中は従来通り。残りの小さい絵だけ、枠の上下約12行まで来たら読む。
  // いちど読んだ札と、縮小版が無い時の元絵への切り替えはそのまま。
  React.useLayoutEffect(()=>{
    const list=listRef.current;
    if(!list)return;
    const pending=list.querySelectorAll('img[data-rhythm-thumb-src]:not([src])');
    if(!pending.length)return;
    const load=img=>{if(!img.hasAttribute('src'))img.src=img.getAttribute('data-rhythm-thumb-src');};
    let observer;
    try{
      observer=new IntersectionObserver(entries=>{
        for(const e of entries)if(e.isIntersecting&&list.contains(e.target)){
          observer.unobserve(e.target);
          load(e.target);
        }
      },{root:list,rootMargin:rfb?'600px 0px':'720px 0px'}); // 新しい見た目は行が低い(60px)ので、同じ行数ぶんになるように幅も狭くする
      pending.forEach(img=>observer.observe(img));
      return ()=>observer.disconnect();
    }catch{
      if(observer)observer.disconnect();
      pending.forEach(load);
    }
  },[songRowsList]);
  return <div data-rhythm-song-select data-rhythm-song-genre={genre?genre.id:'all'} className="flex min-h-0 flex-1 flex-col landscape:flex-row">
    {/* 曲の一覧。案内(notice)はスクロールの**外**へ置き、動くのは曲の並びだけにする。
        中に入れていたときは、曲を探して指を動かすと案内も一緒に流れて場所を食っていた
        (2026-09-05・ユーザー指示「固定タブを利用して音楽だけ動かせるようにしたい」)。 */}
    {/* 2026-09-26 に見本の形へ(ユーザー指示「ジャンルとかを縦に置くと縦幅が狭くなるから見本のように横にするべき /
        見本の形がかなり理想」)。横持ちは「左の細い列(ジャンル・並び替え・助手) / 曲の一覧 / 選んだ曲」の3列にして、
        一覧の上に行を取らない。縦持ちは今までどおり一覧の上に1行で並べる */}
    <div className="flex min-h-0 min-w-0 flex-1 flex-col landscape:flex-row landscape:border-r landscape:border-white/10">
      {/* 助手のひとことは畳める。曲を探すのに使える高さがそのぶん増える
          (2026-09-05・ユーザー指摘「縦画面の楽曲選択が2曲までしか出ないのがやりづらい」)。
          畳んだかどうかは覚えるので、毎回たたみ直さなくてよい。
          横画面では右の欄(aside)の下へ移す。出す中身は同じで、置く場所だけがCSSで入れ替わる。 */}
      {/* 縦は助手の一言を1行の形にする(押すと全文が開く)。2行の吹き出しで一覧の上が約70px埋まり、曲が5曲しか見えなかった(2026-11-22 r1119-094・点検 N6)。
          助手の吹き出し(scene を持つ物)だけ。マルチの注意書きのような文はそのまま */}
      {notice&&noticeOpen&&<div data-rhythm-song-notice className="shrink-0 px-2 pt-2 landscape:hidden">{React.isValidElement(notice)&&notice.props&&notice.props.scene?React.cloneElement(notice,{oneLine:true,faceSize:28}):notice}</div>}
      {/* ジャンル・並び替え・助手の開け閉め。ジャンルは常に並べず、押すと下から選ぶところが出る
          (2026-09-26・ユーザー指示「ジャンルは常時出すより押して選べるタイプにしたい」)。
          ALL以外で絞っているあいだは色を付けて、一覧が絞られていることが分かるようにする */}
      <div data-rhythm-song-toolbar className="flex shrink-0 items-center gap-1.5 px-2 pt-2 landscape:w-[104px] landscape:flex-col landscape:items-stretch landscape:gap-2 landscape:pb-2 landscape:pr-0">
        <button type="button" data-rhythm-genre-open aria-haspopup="dialog" aria-expanded={soloPanel?genreOpen:undefined} onClick={e=>{filterTriggerRef.current=e.currentTarget;setGenreOpen(true);}}
          className={`flex min-h-[40px] w-[42%] min-w-0 items-center justify-between gap-1 rounded-xl border px-3 text-[11px] font-black landscape:min-h-[52px] landscape:w-full landscape:px-2 ${genre&&genre.id!=='all'?'border-cyan-200/80 bg-cyan-500/20 text-cyan-50':'border-white/15 bg-slate-900/80 text-slate-200'}`}>
          <span data-rhythm-genre-current={genre?genre.id:'all'} className="min-w-0 truncate landscape:flex landscape:flex-col landscape:items-start landscape:leading-tight">
            <small className="text-[11px] font-black max-[359px]:hidden landscape:text-[10px] landscape:text-slate-400">ジャンル<span className="landscape:hidden">：</span></small><b className="max-w-full truncate font-black landscape:text-[13px]">{genre&&genre.favorite?'♥ ':''}{genre?genre.label:'ALL'}</b>
          </span>
          <span aria-hidden="true" className="shrink-0 text-slate-400">▾</span>
        </button>
        <button type="button" data-rhythm-song-sort aria-haspopup={soloPanel?'dialog':undefined} aria-expanded={soloPanel?sortOpen:undefined} onClick={e=>{filterTriggerRef.current=e.currentTarget;setSortOpen(true);}}
          className="flex min-h-[40px] min-w-0 flex-1 items-center justify-between gap-1 rounded-xl border border-white/15 bg-slate-900/80 px-3 text-[11px] font-black text-slate-200 landscape:min-h-[52px] landscape:flex-none landscape:px-2">
          <span className="min-w-0 truncate landscape:flex landscape:flex-col landscape:items-start landscape:leading-tight">
            {/* 幅320ほどの画面では「並べ替え：」を外して値だけ出す(2026-10-20 改善部 M9。いまの並べ方が切れて読めなかった) */}<small className="text-[11px] font-black max-[359px]:hidden landscape:text-[10px] landscape:text-slate-400">並べ替え<span className="landscape:hidden">：</span></small><b className="max-w-full truncate font-black landscape:text-[12px]">{sortLabel}{state.desc?'（逆）':''}</b>
          </span>
          <span aria-hidden="true" className="shrink-0 text-slate-400">▾</span>
        </button>
        {notice&&<button type="button" data-rhythm-song-notice-toggle aria-pressed={noticeOpen}
          onClick={()=>setView(isShortScreen?{...state,noticeOpenShort:!noticeOpen}:{...state,noticeOpen:!noticeOpen,noticeTouched:true})}
          title={noticeOpen?'助手のひとこと: 入(押すと切)':'助手のひとこと: 切(押すと入)'}
          aria-label={noticeOpen?'助手のひとことと案内を畳む':(noticeHidden>0?`畳んである案内が${noticeHidden+1}つあります。出す`:'助手のひとことを出す')}
          className={`relative flex h-[40px] w-[52px] shrink-0 items-center justify-center gap-0.5 rounded-xl border text-[11px] font-black landscape:h-[44px] landscape:w-full ${noticeOpen?'translate-y-px border-amber-200 bg-slate-800 text-white':'border-white/15 bg-slate-900/80 text-slate-300'}`}>
          {/* 入/切が読める形にする(2026-11-23 r1119-144 社長「もんびーちゅうの助手の吹き出しのオンオフなくなった？」→「横にあるからきづけなかった」)。
              横は列の幅があるので「ひとこと」も添える。縦は幅52pxなので「💬入▲」だけ */}
          {/* 入/切は字でなくランプで見せる(2026-12-05 r1205-045 見た目の決まり §3-3。灯っている = 出している) */}
          <b data-rhythm-song-notice-state={noticeOpen?'on':'off'} aria-hidden="true" className={`block h-3 w-3 shrink-0 rounded-full ${noticeOpen?'bg-amber-300 shadow-[inset_0_0_0_1px_#a16207,0_0_6px_1px_rgba(253,224,71,.6)]':'bg-slate-950 shadow-[inset_0_0_0_2px_#55618a]'}`}/>
          <span aria-hidden="true" className="landscape:hidden">助手</span><span aria-hidden="true" className="hidden landscape:inline">ひとこと</span>
          {/* 畳んでいるあいだに、ひとこと以外の案内(一度きりの案内・週間イベントなど)も隠れているときの印 */}
          {!noticeOpen&&noticeHidden>0&&<b data-rhythm-song-notice-badge className="absolute -right-1 -top-1 min-w-[16px] rounded-full bg-fuchsia-400 px-1 text-[10px] leading-4 text-slate-950">{noticeHidden}</b>}
        </button>}
        {/* 呼ぶ側が足す小さな札(横持ちのビートPキャンペーンなど)。縦持ちで出すかどうかは呼ぶ側が決める */}
        {toolbarExtra}
      </div>
    <div ref={listRef} onScroll={handleListScroll}
      data-rhythm-song-list data-rhythm-song-loop={loopEnabled?'1':'0'}
      style={{overflowAnchor:'none'}}
      className={`min-h-0 min-w-0 flex-1 overflow-y-auto mh-scroll px-2 py-2${spot('songList')}`}>
      {list.length===0
        ?<p style={JA_WRAP_STYLE} data-rhythm-song-empty className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-xs text-slate-300">{genre&&genre.favorite?jaWrap('お気に入りの曲はまだありません。曲を選んで「♡ お気に入り」を押すと、ここに並びます。'):genre&&genre.id!=='all'?jaWrap('このジャンルの曲はまだありません。'):emptyText}</p>
        :songRowsList}
    </div>
    </div>

    {/* 選んでいる曲 */}
    <aside data-rhythm-song-detail ref={detailRef} data-rhythm-song-note-fit={noteFit}
      className="shrink-0 border-t border-white/15 bg-slate-950 px-3 py-2 landscape:w-[44%] landscape:max-w-[440px] landscape:overflow-y-auto landscape:border-l landscape:border-t-0 landscape:py-2 landscape:[container-type:size]"
      style={{paddingBottom:viewWide&&squeezeWide?'max(0.5rem, var(--mh-sa-bottom))':'calc(0.5rem + var(--mh-sa-bottom))',...rhythmDetailBackdrop(song)}}>
      {!song||!difficulty
        ?<p className="text-xs font-bold text-slate-400">遊べる曲がありません。</p>
        :<>
        {/* 2026-09-26 に見本の形へ(ユーザー指示「見本の形がかなり理想 / サイズ感も余裕ありそう」)。
            縦も横も1つの格子で並べ、置き場所だけを縦横で入れ替える。
              縦: ジャケット(左・2段ぶち抜き) | 曲名 / 自己ベスト → 難易度 → ランダム・決定 → アシスト・ミラー・ランキング
              横: ジャケット(左・2段ぶち抜き) | 自己ベスト / アシスト・ミラー・ランキング(小さな絵のボタン) → 曲名 → 難易度 → ランダム・決定
            横は高さが390pxしかないので、曲名を1行・ボタンを低めにして、スクロールせずに「決定」まで届くようにする */}
        {/* 2026-11-22 r1119-094(社長「右側の決定の押しにくさとか空きスペースとか」・点検 N1〜N5・N14・N15):
            横は欄の高さいっぱいに格子を伸ばし、「決定」の段を欄の下端に置く。余った高さはジャケットを大きくするのに使い、
            それでも余るぶんは難易度と助手の一言の間に入れる(決定の下を空けない)。
            欄の高さが540px以上(PC など)は、ジャケット・HIGH SCORE・切り替えを欄の幅いっぱいに縦へ積む。
            ★高さは @media ではなく欄そのもの(container)で測る。🔄横(絵だけ回す)は端末が縦のままで、高さの @media が逆に効くため */}
        {/* 縦は詳しい欄を細くして、上の曲の一覧を広く見せる(2026-11-24 r1119-160 社長の選択「案A 詳細の窓を細く」)。
            ジャケットを小さく(64px)曲名の左へ、ハイスコアは1行(数字・MAX COMBO・ランク)、曲の長さ・ノーツ数の行は畳む。
            見た目は index.html の [data-rhythm-detail-slim] が決める。横・🔄横(viewWide)は今のまま */}
        <div data-rhythm-detail-slim={viewWide?undefined:'1'} data-rhythm-song-detail-grid className="grid items-start gap-x-3 gap-y-1.5 landscape:gap-y-1 [grid-template-areas:'art_title'_'art_stats'_'diff_diff'_'act_act'_'foot_foot'] [grid-template-columns:7rem_minmax(0,1fr)] landscape:min-h-full landscape:[grid-template-areas:'art_stats'_'art_foot'_'title_title'_'diff_diff'_'._.'_'note_note'_'act_act'] landscape:[grid-template-columns:auto_minmax(0,1fr)] landscape:[grid-template-rows:auto_auto_auto_auto_minmax(0,1fr)_auto_auto] landscape:[@container(min-height:540px)]:[grid-template-areas:'art_art'_'stats_stats'_'foot_foot'_'title_title'_'diff_diff'_'._.'_'note_note'_'act_act'] landscape:[@container(min-height:540px)]:[grid-template-columns:minmax(0,1fr)_minmax(0,1fr)] landscape:[@container(min-height:540px)]:[grid-template-rows:auto_auto_auto_auto_auto_minmax(0,1fr)_auto_auto]">
          {/* 選んでいる難易度でフルコンボ以上を取っているときは、ジャケットへ光の枠と帯を重ねる(2026-10-07・ユーザー指示「フルコンボとかオールエクセレントとか表示して / 派手めに」)。
              選び直すたびに key が変わって、帯がもう1度ポンと出る */}
          {(()=>{const tier=rhythmDetailAchieveTier(best);
            return <div data-rhythm-song-detail-art className="relative w-28 shrink-0 self-start landscape:w-[7.5rem] landscape:[width:clamp(5.5rem,calc(100cqh_-_222px),min(46cqw,calc(100cqw_-_170px)))] landscape:[@container(min-height:540px)]:justify-self-center landscape:[@container(min-height:540px)]:[width:min(100%,max(7.5rem,calc(100cqh_-_360px)))]" style={{gridArea:'art'}} {...(tier?{'data-rhythm-detail-achieve':tier.id}:{})}>
              <RhythmSongArt song={song} large listenMark={typeof onListen==='function'&&!lockedSong(song)} onZoom={()=>{setListenDiffId('');setArtZoom(true);}}/>
              {rfb&&(()=>{const rank=best&&best.played?rhythmRankForScore(rhythmBareScore(best.bestScore,best)):'';return <RefreshBeatDisc rank={rank} color={RHYTHM_RANK_COLORS[rank]||''} tier={tier?tier.id:''}/>;})()}
              {rfb&&typeof onListen==='function'&&!lockedSong(song)&&<button type="button" className="rbt-listen" aria-label="この曲を鑑賞する" onClick={()=>{setListenDiffId('');setArtZoom(true);}}>鑑賞</button>}
              {tier&&<span key={`${song.songId}:${difficulty.id}`} aria-label={tier.label}>
                <i aria-hidden="true" data-rhythm-achieve-frame=""/>
                <b data-rhythm-achieve-ribbon="">{tier.text}</b>
                <i aria-hidden="true" data-rhythm-achieve-star="1">✦</i><i aria-hidden="true" data-rhythm-achieve-star="2">✦</i><i aria-hidden="true" data-rhythm-achieve-star="3">✦</i>
              </span>}
            </div>;})()}
          {/* 曲名は縦で2行分・横で1行分の高さを固定する。曲名の長さで下の段が上下に動かないように */}
          <div data-rhythm-song-detail-title className="min-w-0" style={{gridArea:'title'}}>
            {/* 曲名の横に「♡ お気に入り」(2026-09-26。ジャンルの「お気に入り」にまとまる) */}
            {/* 横は1行なので、幅に合わせて16px〜12pxで収める(♡のボタンぶん44pxを引く)。縦は2行・17pxのまま */}
            {/* 版の札は、曲名の横に入らない時だけ次の行へ回す(曲名を最低9remは取る。2026-11-23 r1119-142) */}
            <div className="flex flex-wrap items-start gap-x-1.5 gap-y-1 [container-type:inline-size]">
              {/* 曲名は実際に測って収める(2026-11-23 r1119-142 社長「曲名のあとのてんてんがあるやつとないやつなんなの？」)。
                  字を小さくし、入らなければ2行に折り、それでも入らないときだけ「…」。縦の低い画面(高さ700以下)は一覧の場所を残すため1行のまま */}
              {(()=>{const wideVer=viewWide&&versionsOf(song).length>1,shortTate=!viewWide;/* 縦は細い欄なので曲名は1行(入らない時だけ折る) */
                // 縦は2行ぶん(43px)の高さの中で3行まで(題と副題が別のかたまりなので)。縦の低い画面は1行、入らない曲名だけ2〜3行
                if(rfb)return <RhythmFitTitle key={song.songId} song={song} maxPx={roomLayout==='wide'?22:roomLayout==='slim'?16:viewWide?18:17} oneMinPx={roomLayout==='slim'?13:15} minPx={10} lines={roomLayout==='slim'?2:4} maxH={roomLayout==='wide'?56:roomLayout==='slim'?26:viewWide?46:isShortScreen?36:42} lastH={47} className="block min-w-0 flex-1 overflow-hidden font-black leading-[1.15] text-white"/>;
                const squeeze=viewWide&&noteFit>=5;/* 横で欄があふれる5段目: 9pxまで縮めて1行、入らなければ13px以下で2行まで(「…」にしない) */
                return <RhythmFitTitle key={`${song.songId}:${squeeze?5:0}`} song={song} maxPx={squeeze?13:shortTate?15:wideVer?14:viewWide?16:17} minPx={squeeze?9:10} lines={squeeze?2:3}
                  maxH={shortTate?38:viewWide?0:43}
                  className={`block min-w-0 flex-1 overflow-hidden font-black leading-[1.25] text-white ${viewWide||shortTate?'':'h-[43px]'} ${wideVer?'basis-[9rem]':''}`}/>;})()}
              {viewWide&&versionTabs}
              <button type="button" data-rhythm-song-favorite aria-pressed={favoriteIds.has(song.songId)}
                aria-label={favoriteIds.has(song.songId)?'お気に入りから外す':'お気に入りに入れる'}
                onClick={()=>toggleFavorite(song.songId)}
                className={`flex min-h-[34px] min-w-[38px] shrink-0 items-center justify-center rounded-lg border text-[15px] font-black leading-none landscape:min-h-[28px] ${favoriteIds.has(song.songId)?'border-rose-300 bg-rose-500/25 text-rose-200':'border-white/20 bg-slate-900/70 text-slate-300'}`}>
                {favoriteIds.has(song.songId)?'♥':'♡'}
              </button>
            </div>
            <small data-rhythm-song-meta className="mt-0.5 block text-[11px] font-bold text-slate-400 landscape:mt-0">{detailBpm?<span data-rhythm-song-bpm className="mr-1.5 tabular-nums text-slate-300">BPM {detailBpm}</span>:null}{rhythmSongLengthLabel(song,chart)}{/* Lv. は難易度の札と一覧の行に出ているので、ここには書かない(2026-11-23 API総点検② V7・V31・V33: 同じ Lv. が3か所に出ていた)。
                ノーツの数と刻みの数は、それぞれ途中で折り返さない1かたまりにする(「刻/み247」と切れていた) */}
              <span data-rhythm-demo-level data-level={chart.level} className="ml-1.5 inline-block whitespace-nowrap text-slate-300">{chart.totalNotes}ノーツ</span>{/* 刻みの数え方(2026-10-17)のときは「+ 刻み◯」も出す */}{rhythmTickRulesActive()&&difficulty&&rhythmChartTickCount(song,chart,difficulty.id)>0?<span data-rhythm-demo-ticks title="ホールド・スライドを押さえている途中で入る判定の数" className="ml-1 inline-block whitespace-nowrap text-slate-300">{/* 「長押しの刻み」と書くと縦で2行目に落ち、一覧が1行ぶん狭くなったので「刻み」のまま(2026-11-23 API総点検② V34 は見送り) */}{`+ 刻み${rhythmChartTickCount(song,chart,difficulty.id)}`}</span>:null}</small>
          </div>
          {/* 選んでいる難易度の自己ベスト・ランク・最大コンボ(2026-09-26・バンドリ！の曲えらびを参考に、文章の1行から札にした)。
              スコアを大きく、ランクは右端に大きな字で */}
          <div data-rhythm-song-stats data-uncleared={best&&best.played&&!best.clear?'1':undefined} style={{gridArea:'stats'}} className={`grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-2 rounded-xl border border-white/10 bg-slate-900/80 px-2.5 landscape:[@container(max-height:300px)]:py-1 ${noteTight?'py-1':'py-1.5'}`}>
            {/* スコアの字の大きさは、置ける幅と桁数から決める(2026-09-26・ユーザー報告「スコアの文字が切れてる」)。
                端末の字(iPhone の太字の数字)は検査の端末より幅が広く、決め打ちの22pxでは「954,0…」と切れていた。
                この列を器(container)にして、100cqw ÷ (文字数×0.72) を上限22pxで使う。cqw が使えない端末では22pxのまま */}
            <div className="min-w-0 [container-type:inline-size]">
              <small className="block whitespace-nowrap text-[10px] font-black text-slate-400">ベスト{/* 旧の数え方(刻みを数える前)の記録を出しているときの印(2026-10-17) */}{best&&difficulty&&rhythmBestShowsLegacy(song.songId,difficulty.id)&&<span data-rhythm-demo-legacy-best className="ml-1 rounded bg-slate-500/30 px-1 tracking-normal text-slate-200">旧</span>}{/* ダンジョンで出した、装備・強化を除いた点がベストのときの印(2026-12-19) */}{best&&difficulty&&typeof rhythmBestShowsDungeon==='function'&&rhythmBestShowsDungeon(song.songId,difficulty.id)&&<span data-rhythm-demo-dungeon-best className="ml-1 rounded bg-violet-500/30 px-1 tracking-normal text-violet-100">ダンジョン</span>}{best&&best.played&&!best.clear&&<span data-rhythm-demo-uncleared className="ml-1 tracking-normal text-rose-300">未クリア</span>}</small>
              {/* まだ遊んでいない難易度は「—」だけにする。一覧の「未プレイ」と同じことを別の言葉で2か所に出していた
                  (2026-11-23 API総点検② V8。前は「まだ遊んでいません」で、小さい横では2行に折れて札が高くなり、下の難易度の札が決定の段に隠れていた・V3・V4) */}
              <b data-rhythm-demo-best data-unplayed={best&&best.played?undefined:'1'} aria-label={best&&best.played?undefined:'未プレイ'} className={`block font-black tabular-nums ${best&&best.played?'truncate text-[22px] leading-tight text-amber-100':'py-px text-[15px] leading-none text-slate-500'}`}
                style={best&&best.played?{fontSize:`min(22px, calc(100cqw / ${(best.bestScore.toLocaleString().length*.72).toFixed(2)}))`}:undefined}>
                {best&&best.played?best.bestScore.toLocaleString():'—'}
              </b>
              <span data-rhythm-demo-combo className={`${noteTight?'hidden':'block'} whitespace-nowrap text-[10px] font-black text-slate-400 landscape:[@container(max-height:300px)]:hidden`}><span className="[@container(max-width:120px)]:hidden">MAX </span>COMBO <b className={`text-[12px] tabular-nums ${best&&best.played?'text-white':'text-slate-500'}`}>{best&&best.played?best.maxCombo:'—'}</b></span>
              {rfb&&(()=>{const tier=RFB_TIER[(rhythmDetailAchieveTier(best)||{}).id];return tier?<i className="rbt-fc" data-t={tier}>{RFB_TIER_TEXT[tier]}</i>:null;})()}
            </div>
            <span data-rhythm-demo-rank className="flex flex-col items-center text-[10px] font-black text-slate-400">ランク<b className={`text-[28px] italic leading-none tracking-normal landscape:text-[24px] ${best&&best.played?RHYTHM_RANK_COLORS[rhythmRankForScore(rhythmBareScore(best.bestScore,best))]||'text-white':'text-slate-500'}`}>{best&&best.played?rhythmRankForScore(rhythmBareScore(best.bestScore,best)):'—'}</b></span>
          </div>

          {/* 難易度をえらぶ。高さは固定(ロック中だけ「◯◯で解放」が2行になって、その曲だけ高くならないように) */}
          <div data-rhythm-song-detail-diff className="min-w-0" style={{gridArea:'diff'}}>
          {/* 版の切り替え(2026-10-03)。版が2つ以上ある曲だけ出す。押すと選んでいる曲がその版に変わり、
              難易度は同じものがあればそのまま(無ければ上の「選び直し」がいちばん下の難易度へ戻す)。
              高さは縦36px・横32px(2026-10-16 社長の決定。30px未満で押しにくかった) */}
          {!viewWide&&versionTabs}
          <div data-rhythm-difficulty-row className={`flex gap-1${available.some(item=>item.id==='SINGULARITY')?' flex-wrap':''}${spot('difficulty')}`}>
          {available.map(item=>{
            const tone=rhythmDifficultyTone(item.id);
            const open=unlocked(item);
            const on=!!difficulty&&item.id===difficulty.id;
            const need=rhythmDifficultyUnlockRequirement(item.id,song.songId);
            if(item.id==='SINGULARITY')return <RhythmSingularityPlate key={item.id} attrs={{'data-rhythm-difficulty':item.id,'data-rhythm-difficulty-locked':open?'0':'1'}} level={song.difficulties[item.id].level} on={on} open={open} need={need} size={viewWide?(noteFit>=4?'low':'wide'):''} onPick={pickSingularity}/>;
            // 高さは固定(h-[66px])。ロック中だけ「◯◯で解放」が2行になり、
            // その曲だけボタンが高くなって下の行までずれていた。
            return <button key={item.id} type="button" data-rhythm-difficulty={item.id} aria-pressed={on}
              data-rhythm-difficulty-locked={open?'0':'1'} disabled={!open}
              title={open?undefined:`${need}をクリアすると挑めます`}
              onClick={()=>{if(open)setDifficultyId(item.id);}}
              className={`flex h-[52px] min-w-0 flex-1 flex-col items-center justify-center rounded-lg border-2 px-0.5 font-black leading-none [container-type:inline-size] ${noteTight?'landscape:h-[44px]':'landscape:h-[48px]'} landscape:[@container(max-height:300px)]:h-[44px]${available.length>5?' gap-px':''} ${open?(on?`${tone.on} !border-amber-200 shadow-[inset_0_0_0_1px_#fde047]`:`${tone.off} bg-slate-900/70`):'border-white/10 bg-slate-900/70 text-slate-500'}`}>
              {/* Lv.の数字を大きく、難易度の名前を小さく(2026-09-26・参考: バンドリの難易度の並び) */}
              {/* HELL の Lv. は大きく・赤く出す(2026-10-21 改善部 N6。MASTER を1回クリアで開くが、MASTER と Lv. の差が25以上の曲がある) */}
              {/* 鍵のあいだは赤くしない(2026-11-23 r1119-126 社長「難易度のヘルだけ解放されてないのに色がある」)。ほかの鍵の難易度と同じ灰色で、開いたら赤 */}
              {item.id==='HELL'
                ?<b data-rhythm-hell-level className={`block text-[21px] tabular-nums landscape:text-[19px]${open?' text-rose-300 [text-shadow:0_0_8px_rgba(244,63,94,.65)]':''}`}>{song.difficulties[item.id].level}</b>
                :<b className="block text-[18px] tabular-nums">{song.difficulties[item.id].level}</b>}
              {/* 札が40px未満(小さい横で6つ並ぶと34px)は名前の字間を詰め、7pxにして札からはみ出さないようにする(2026-11-29 API総点検 AT-2611E-007) */}
              <span data-rhythm-difficulty-name className="block whitespace-nowrap text-[10px] tracking-normal [@container(max-width:44px)]:scale-x-[.8] [@container(max-width:36px)]:scale-x-[.66]">{item.id}</span>
              {/* 自己ベストは**難易度ごと**に出す。全国ランキングは難易度をまたいだ
                  合算なので、そちらとは別のものだと分かるように、ここへ並べて置く */}
              {/* ボタンが細い端末でも「1,000,000」が切れないよう、幅に合わせて8px〜6pxで収める(2026-09-26) */}
              {(()=>{const record=open?rhythmBestRecord(bestRecords,song.songId,item.id):null;
                const text=open?(record&&record.played?record.bestScore.toLocaleString():'—'):`${need}で解放`;
                // 鍵の文字は、下限の6pxでも1行に入らない細い端末(320幅の HELL「MASTERで解放」)では「…」にせず「MASTERで／解放」の2行に折る(2026-10-26)
                if(!open)return <span data-rhythm-difficulty-best={item.id} className="block text-[10px] leading-none opacity-80"><span aria-hidden="true">🔒</span><span className="sr-only">{need}で解放</span></span>;
                // 選んでいる難易度の自己ベストは、上の HIGH SCORE の箱に大きく出ているので札には書かない(2026-11-29 API総点検 AT-2611E-022:
                //   同じ数字が一覧の行・HIGH SCORE の箱・札の3か所に出ていた)。札の高さがそろうよう、場所は空けたまま「選択中」を出す。
                // 札が40px未満(小さい横)は、ほかの難易度の自己ベストも出さない。6pxまで縮めても読めなかった(AT-2611E-007)。選ぶと上の箱に出る
                if(on)return null;/* 選んでいる札は黄のふちで分かるので「選択中」の字は出さない(2026-12-05 r1205-045・8px の字をやめた) */
                return <span data-rhythm-difficulty-best={item.id} className="block max-w-full whitespace-nowrap text-[10px] font-black tabular-nums opacity-80 [@container(max-width:63px)]:hidden">{text}</span>;/* 10px で入る広い札(PC など)だけ。細い札は選ぶと上の「ベスト」に出る */})()}
            </button>;
          })}
          </div>
          {/* 条件が2つあるときは「／」の区切りで2行目へ送れるようにする。1行の truncate では小さい横で「MASTERクリアでHELL」が「MA…」と切れ、
              HELL の開け方が分からなかった(2026-11-29 API総点検 AT-2611E-008)。区切りの中は折らない。
              横で助手の一言を出しているときは、2行にすると欄があふれて一言が押し出されるので、前のとおり1行(押さえると全文) */}
          {lockHint&&(viewWide&&noteShown
            ?<p data-rhythm-difficulty-lock-hint title={lockHint} className="mt-1 truncate text-[10px] font-black leading-tight text-slate-400">{rhythmLockHintParts(lockHint)}</p>
            :<p data-rhythm-difficulty-lock-hint title={lockHint} className="mt-1 text-[10px] font-black leading-tight text-slate-400">{lockHint.split(' ／ ').map((part,i)=><React.Fragment key={i}>{i>0?' ／ ':''}<span className="inline-block max-w-full truncate align-bottom">{rhythmLockHintParts(part)}</span></React.Fragment>)}</p>)}
          </div>
          {/* 横向き(🔄横も)は、詳しい欄が中で送れる作り。決定の段は欄の下に貼り付けて、送らなくても見えるようにする
              (iPhone の🔄横は画面が低く、マルチの曲えらびで「この曲で決定」が欄の下へ隠れていた・2026-11-08 社長「下が切れてる」)。
              上下の余白は付けない(付けると欄が8px伸び、小さい横画面で下の助手の吹き出しがはみ出した・rhythm-song-notice-landscape-check) */}
          {/* 横の助手の一言は「決定」のすぐ上(欄の下のほう)に置く。決定より下に置くと、決定が欄の下端から浮いていた(2026-11-22 r1119-094) */}
          {/* 欄があふれると決定の段(sticky)が一言にかぶさる(2026-11-23 r1119-140)。上の noteFit で詰め、それでも入らないときは出さない */}
          {notice&&noticeOpen&&noteFit<2&&<div data-rhythm-song-notice-landscape className="hidden min-w-0 self-end landscape:block" style={{gridArea:'note'}}>{React.isValidElement(notice)?React.cloneElement(notice,{oneLine:true,faceSize:28}):notice}</div>}
          {/* 「決定」はいちばん強いボタンにする(高さ52px・幅は段の大半)。「ランダム」は細く・弱く(2026-11-22 r1119-094・点検 N2) */}
          {/* 縦は高さ60px(2026-11-23 API総点検② V1・V27)。横は52pxのまま(高くすると、すぐ上の助手の一言がこの段に隠れる) */}
          <div data-rhythm-song-act className="flex gap-2 landscape:sticky landscape:bottom-0 landscape:z-10 landscape:self-end landscape:bg-slate-950/95" style={{gridArea:'act'}}>
            {!hideRandom&&<button type="button" data-rhythm-song-random onClick={pickRandom} aria-label="ランダムに選ぶ"
              className="mhg-plate thin w-[22%] shrink-0 min-h-[60px] landscape:min-h-[52px] landscape:[@container(min-height:540px)]:min-h-[64px]" style={{padding:0}}><span>ランダム</span></button>}
            {lockedSong(song)
              ?(()=>{const price=rhythmSongPrice(song.songId),balance=Number(songLock&&songLock.balance),short=Number.isFinite(balance)&&balance<price?price-balance:0;
                // ビートPが足りないときは暗くして「あと◯ビートP」と出す(2026-11-22 r1119-094・点検 N9)。押すと今までどおり買う窓(足りないことの説明)が開く
                return <button type="button" data-rhythm-song-buy={song.songId} data-rhythm-song-buy-short={short>0?'1':'0'} onClick={()=>{setBuyError('');setBuyAsk(song);}}
                className={`mhg-plate${short>0?' thin':''} min-h-[60px] min-w-0 flex-1 flex-col !gap-1 landscape:min-h-[52px] landscape:[@container(min-height:540px)]:min-h-[64px]`} style={{padding:'0 6px'}}>
                  <span className="whitespace-nowrap text-[16px]">{price.toLocaleString()}<span data-rhythm-buy-long>ビート</span>Pで買う</span>
                  {short>0&&<span data-rhythm-song-buy-need className="whitespace-nowrap text-[11px] text-amber-200">あと {short.toLocaleString()}ビートP</span>}
                </button>;})()
              :<button type="button" data-rhythm-demo-start={difficulty.id} disabled={playDisabled}
              onClick={()=>onPlay(song,difficulty)}
              className="mhg-plate min-h-[60px] min-w-0 flex-1 landscape:min-h-[52px] landscape:[@container(min-height:540px)]:min-h-[64px]" style={{fontSize:String(playLabel).length>4?16:20,letterSpacing:String(playLabel).length>4?0:'.1em',padding:'0 8px'}}><span>{playLabel}</span></button>}
            {/* actionExtra … 縦画面だけ、決定の右に置く小さなボタン(ソロの曲えらびのランキング・2026-10-19)。横は footer に置く */}
            {actionExtra&&<div data-rhythm-song-action-extra className="flex shrink-0 landscape:hidden">{actionExtra(song,difficulty)}</div>}
          </div>
          {footer&&<div data-rhythm-song-footer className="min-w-0" style={{gridArea:'foot'}}>{typeof footer==='function'?footer(song,difficulty):footer}</div>}
        </div>
        </>}
      {/* 横の「曲の情報」の帯(2026-11-18)は、曲名の下の行(BPM・長さ・ノーツ数)と同じ中身の二重だったので外し、
          曲名の下の行へ BPM をまとめた(2026-11-22 r1119-094・点検 N5)。空いた高さはジャケットと「決定」に回す */}
    </aside>

    {/* 有料の曲を買う確認(ソロの曲えらびだけ)。買うとその曲は全難易度で遊べる */}
    {buyAsk&&songLock&&<ModalSheet title="曲を買いますか？" label="曲を買う" stone="violet" zIndex={9000} onClose={buyBusy?null:()=>setBuyAsk(null)} dataProps={{'data-rhythm-song-buy-modal':''}}
      footer={<>
        <ModalSheetButton back disabled={buyBusy} onClick={()=>setBuyAsk(null)}>キャンセル</ModalSheetButton>
        <ModalSheetButton kind="go" data-rhythm-song-buy-ok disabled={buyBusy} onClick={doBuy}>{buyBusy?'買っています…':'買う'}</ModalSheetButton>
      </>}>
        <p style={JA_WRAP_STYLE} className="text-center text-[16px] font-black text-white">{jaWrap(rhythmSongFullName(buyAsk))}</p>
        {/* ジャケットが版ごとに違う曲は、買う前に全部の版の絵を並べて見せる(2026-11-18 社長指示)。絵が同じ版しかない曲・版が1つだけの曲では出さない */}
        {(()=>{const bundleArts=(typeof rhythmSongBundleSongs==='function'?rhythmSongBundleSongs(buyAsk.songId):[])
          .map((entry)=>({entry,artSrc:typeof rhythmSongArtSrc!=='undefined'?rhythmSongArtSrc(entry):''})).filter((x)=>x.artSrc);
          if(bundleArts.length<2||new Set(bundleArts.map((x)=>x.artSrc.split('?')[0])).size<2)return null;
          return <div className="mt-3 flex justify-center gap-2">{bundleArts.map(({entry,artSrc})=>(
            <figure key={entry.songId} className="w-20 shrink-0">
              <img src={artSrc} alt="" className="aspect-square w-full rounded-lg border border-white/20 object-cover"/>
              <figcaption className="mt-0.5 text-center text-[10px] font-black text-slate-300">{typeof rhythmSongVersionLabel==='function'?(rhythmSongVersionLabel(entry.songId)||'原曲'):''}</figcaption>
            </figure>))}</div>;})()}
        <p style={JA_WRAP_STYLE} className="mh-win-note mt-2 text-center">{jaWrap(`買うと、全部の難易度で遊べます。${typeof rhythmSongBundleLabels==='function'&&rhythmSongBundleLabels(buyAsk.songId).length?`${rhythmSongBundleLabels(buyAsk.songId).join('・')} もいっしょに遊べます。`:''}`)}</p>
        <div className="mt-3"><WinRows rows={[['使うビートP',rhythmSongPrice(buyAsk.songId).toLocaleString(),true],['いまのビートP',songLock.balance==null?'—':Number(songLock.balance).toLocaleString()]]}/></div>
        {buyError&&<p data-rhythm-song-buy-error style={JA_WRAP_STYLE} className="mh-win-err mt-2">{jaWrap(buyError)}</p>}
    </ModalSheet>}
    {/* 並び替えのシート。行を1本増やさずに済むよう、選ぶところは下から出す。
        並びを変えても、選んでいる曲・難易度・自己ベスト・全国ランキングは何も変わらない。 */}
    {/* 通常ソロの鑑賞窓にだけ掛ける。閉じた状態、レイド、デバッグ、マルチ、演奏のスタイルにはしない。 */}
    {singularityAsk&&song&&<RhythmSingularityNotice onClose={()=>setSingularityAsk(false)} onPick={()=>{setSingularityAsk(false);setDifficultyId('SINGULARITY');}}
      onListen={typeof onListen==='function'&&!lockedSong(song)?()=>{setSingularityAsk(false);const item=available.find(entry=>entry.id==='SINGULARITY');if(item)onListen(song,item);}:null}/>}
    {artZoom&&song&&typeof onListen==='function'&&<style data-rhythm-solo-gallery-skin>{RHYTHM_SOLO_GALLERY_CSS}</style>}
    {/* ジャケットの拡大。曲えらびの上に重ねるだけで、選んでいる曲・難易度・再生中の曲は動かさない。
        Tailwindが遅れて届いても真っ黒の背景と中央寄せだけは効くよう、位置と色は style にも書く。 */}
    {/* ★大きさは画面の単位(vh・vw)ではなく、この幕の中の割合で決める(2026-09-26・ユーザー報告「ジャケットアップ画面が切れてる」)。
        「🔄 横」で絵を回したとき、vh は端末の縦の長さ(縦持ちの高さ)のままなので、高さ390pxの横長の幕へ624pxの絵が入って切れていた。
        絵の高さは「幕の74%」と「幕から下の曲名・紹介・ボタンのぶんを引いた高さ」の小さいほう。入りきらないときは幕の中でスクロールできる */}
    {artZoom&&song&&(()=>{const reserve=150+(song.credit&&song.credit.text?44:0)+(song.credit&&changelogSafeLink(song.credit.link)?52:0)+(rhythmSongMv(song)?66:0);return <div data-rhythm-song-art-modal role="dialog" aria-modal="true" aria-label={`${rhythmSongFullName(song)}のジャケット`}
      className="fixed inset-0 z-[9000] flex flex-col items-center justify-center overflow-y-auto p-4 landscape:flex-row landscape:gap-6"
      style={{position:'fixed',inset:0,backgroundColor:'rgba(0,0,0,0.92)',zIndex:9000,display:'flex',alignItems:'center',justifyContent:'center',overflowY:'auto','--mh-art-max-h':`min(74%, calc(100% - ${reserve}px))`,
        // 歌詞カードのページの絵の高さは、この幕の高さ(cqh)で決める(ページの枠の中では % が効かないため)。
        // 2026-11-23 r1119-150: 歌詞の無い曲のジャケットと同じ大きさ(縦 74%・横 88%)にそろえる。ページの印は絵の下ではなく曲名の列へ移した
        containerType:'size','--mh-art-page-h-p':`min(74cqh, calc(100cqh - ${reserve}px))`}}
      onClick={()=>setArtZoom(false)}>
      {/* 横長の幕では、絵を左に大きく、曲名・紹介・ボタンを右へ並べる(縦に積むと絵が小さくなるため) */}
      {(()=>{
        const artSrc=typeof rhythmSongArtSrc!=='undefined'?rhythmSongArtSrc(song):song.artwork;
        const lyrics=typeof rhythmSongLyricCards==='function'?rhythmSongLyricCards(song):[];
        // 歌詞カードの無い曲は今までどおり、ジャケット1枚だけ
        // ジャケットは押すと原寸の窓で大きく見られる(歌詞カードと同じ窓・閉じると戻る。社長 12/19 14:30「アップできなくなってる」)
        if(!lyrics.length)return <img src={artSrc} alt={`${rhythmSongFullName(song)}のジャケット`} data-rhythm-song-art-open role="button" tabIndex={0}
          aria-label={`${rhythmSongFullName(song)}のジャケットを大きく見る`} style={{cursor:'zoom-in'}}
          onClick={e=>{e.stopPropagation();setLyricFull(artSrc);}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setLyricFull(artSrc);}}}
          className="max-h-[var(--mh-art-max-h)] min-h-[120px] w-auto max-w-[92%] shrink-0 rounded-2xl border border-white/25 object-contain landscape:max-h-[88%] landscape:max-w-[55%]"/>;
        // 歌詞カードのある曲: ジャケット → 歌詞カード を横に並べ、指で横に送るか ◀ ▶・●○ で移る。
        //   歌詞カードは字が細かいので、押すと原寸で開き、上下左右に動かして読める
        const pages=[{src:artSrc,alt:`${rhythmSongFullName(song)}のジャケット`},...lyrics.map((src,i)=>({src,alt:`${rhythmSongFullName(song)}の歌詞カード${lyrics.length>1?` ${i+1}`:''}`,lyric:true}))];
        return <div data-rhythm-song-art-pages onClick={e=>e.stopPropagation()} className="flex w-full max-w-[92%] shrink-0 flex-col items-center [--mh-art-page-h:var(--mh-art-page-h-p)] landscape:max-w-[55%] landscape:[--mh-art-page-h:88cqh]">
          <div ref={artPagesRef} data-rhythm-song-art-pager
            onScroll={e=>{const el=e.currentTarget;const i=Math.round(el.scrollLeft/Math.max(1,el.clientWidth));if(loadLyrics!==(el.scrollLeft>0))setLoadLyrics(el.scrollLeft>0);if(i!==artPage)setArtPage(i);}}
            className="flex w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
            style={{scrollbarWidth:'none',WebkitOverflowScrolling:'touch',overflowY:'hidden',touchAction:'pan-x',overscrollBehavior:'contain'}}>
            {pages.map((page,i)=><div key={page.src} data-rhythm-song-art-page={page.lyric?'lyric':'art'}
              className="flex w-full shrink-0 snap-center items-center justify-center">
              {page.lyric
                ?<button type="button" data-rhythm-song-lyric-open onClick={()=>setLyricFull(page.src)} aria-label={`${page.alt}を大きく見る`} className="relative">
                  <img src={loadLyrics?page.src:undefined} alt={page.alt} className="max-h-[var(--mh-art-page-h)] min-h-[120px] w-auto max-w-full rounded-2xl border border-white/25 object-contain"/>
                  <span className="absolute bottom-2 right-2 rounded-full bg-black/70 px-2 py-1 text-[11px] font-black text-white">🔍 大きく見る</span>
                </button>
                :<button type="button" data-rhythm-song-art-open onClick={()=>setLyricFull(page.src)} aria-label={`${page.alt}を大きく見る`} className="relative" style={{cursor:'zoom-in'}}>
                  <img src={page.src} alt={page.alt} className="max-h-[var(--mh-art-page-h)] min-h-[120px] w-auto max-w-full rounded-2xl border border-white/25 object-contain"/>
                </button>}
            </div>)}
          </div>
        </div>;
      })()}
      <div className="flex w-full max-w-[92%] flex-col items-center landscape:w-auto landscape:max-w-[38%]">
      {/* ページの印と ◀ ▶(歌詞カードのある曲だけ)。絵の下に置くと絵が小さくなるので、曲名の列のいちばん上に置く(2026-11-23 r1119-150)。
          縦の画面では絵のすぐ下、横の画面では右の列の上になる */}
      {(()=>{
        const lyrics=typeof rhythmSongLyricCards==='function'?rhythmSongLyricCards(song):[];
        if(!lyrics.length)return null;
        const pages=[{src:'art',lyric:false},...lyrics.map(src=>({src,lyric:true}))];
        const cur=Math.min(artPage,pages.length-1);
        return <div data-rhythm-song-art-dots onClick={e=>e.stopPropagation()} className="mt-1 flex flex-col items-center landscape:mt-0 landscape:mb-1">
          <div className="flex items-center gap-1.5">
            <button type="button" data-rhythm-song-art-prev disabled={cur<=0} onClick={()=>goArtPage(cur-1)} aria-label="前のページ"
              className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 text-xs font-black text-white disabled:opacity-30">◀</button>
            <button type="button" data-rhythm-lyric-card onClick={()=>setLyricFull(lyrics[Math.max(0,cur-1)])}
              className="min-h-[44px] rounded-xl border border-white/25 bg-white/10 px-2 text-[11px] font-black text-white">歌詞カード</button>
            {pages.map((page,i)=><button key={page.src} type="button" onClick={()=>goArtPage(i)} aria-label={`${i+1}ページ目(${page.lyric?'歌詞カード':'ジャケット'})`} aria-current={i===cur?'true':undefined}
              className={`min-h-[40px] px-1 text-sm leading-none ${i===cur?'text-white':'text-white/40'}`}>{i===cur?'●':'○'}</button>)}
            <button type="button" data-rhythm-song-art-next disabled={cur>=pages.length-1} onClick={()=>goArtPage(cur+1)} aria-label="次のページ"
              className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 text-xs font-black text-white disabled:opacity-30">▶</button>
          </div>
          <p style={JA_WRAP_STYLE} className="text-[10px] font-bold text-slate-400">{jaWrap(cur===0?'横に送ると歌詞カード':'歌詞カードを押すと大きく見られます')}</p>
        </div>;
      })()}
      <b className="mt-3 max-w-full text-center text-sm font-black leading-tight text-white landscape:mt-0"><RhythmSongName song={song}/></b>
      {/* よその作品の曲のときだけ、ひとこと紹介と相手のページへのリンクを出す
          (2026-09-14・ユーザー「ジャケットを押してアップにしたときに紹介文やリンクを載せることってできる？」)。
          曲のデータ(RHYTHM_SONG_ENTRIES)に credit を書いた曲だけに出るので、ほかの曲は見た目が変わらない。
          リンクは更新履歴と同じ関門(changelogSafeLink)を通す。https だけ通り、
          target="_blank" と rel="noopener noreferrer" が付く */}
      {song.credit&&song.credit.text&&<p data-rhythm-song-credit
        className="mt-2 max-w-full text-center text-[11px] leading-relaxed text-slate-300">{helpWrap(song.credit.text)}</p>}
      {song.credit&&changelogSafeLink(song.credit.link)&&<a data-rhythm-song-credit-link
        href={changelogSafeLink(song.credit.link)} target="_blank" rel="noopener noreferrer"
        onClick={e=>e.stopPropagation()}
        className="mt-2 inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-sky-300/40 bg-sky-500/15 px-4 text-[11px] font-black text-sky-200"
        style={{minHeight:'44px'}}>
        {(song.credit.link&&song.credit.link.label)||'詳しく見る'} ↗
      </a>}
      {/* MV のある曲だけ「🎬 MVを見る」と作り手を出す(r1126-106 追記3)。押すまで動画は読み込まない */}
      {rhythmSongMv(song)&&<div data-rhythm-song-mv-panel onClick={e=>e.stopPropagation()} className="mt-2 flex flex-col items-center">
        <button type="button" data-rhythm-song-mv-open onClick={()=>setMvOpen(true)}
          className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-fuchsia-300/50 bg-fuchsia-500/20 px-5 text-sm font-black text-fuchsia-100"
          style={{minHeight:'44px'}}>🎬 MVを見る</button>
        <p data-rhythm-song-mv-by className="mt-0.5 text-[10px] font-bold text-slate-300">MV:{rhythmSongMv(song).by}{rhythmSongMv(song).label?`(${rhythmSongMv(song).label})`:''}</p>
      </div>}
      {/* ===== 曲鑑賞(2026-11-23 r1119-112 案B・社長の選択) =====
          ノーツが自動で叩かれながら曲が最後まで流れる。流せるのは譜面のある難易度すべて(鍵のついた難易度も HELL まで鑑賞できる・r1119-168。買っていない曲は出さない)。
          スコア・ランキング・自己ベスト・ビートP・ミッション・日課には何も残さない(呼ぶ側が from:'listen' で記録を全部通さない) */}
      {typeof onListen==='function'&&!lockedSong(song)&&listenList.length>0&&(()=>{
        const pick=listenList.find(item=>item.id===listenDiffId)||(difficulty&&listenList.includes(difficulty)?difficulty:listenList[0]);
        return <div data-rhythm-listen-panel onClick={e=>e.stopPropagation()} className="mt-3 w-full max-w-xs rounded-2xl border border-teal-300/50 bg-teal-950/60 p-2">
          <p className="text-[11px] font-black text-teal-100">曲を鑑賞する(ノーツが自動で叩かれます)</p>
          <div data-rhythm-listen-diffs className={`mt-1.5 flex gap-0.5 min-[360px]:gap-1${listenList.some(item=>item.id==='SINGULARITY')?' flex-wrap':''}`}>
            {listenList.map(item=>{const on=item===pick;const lv=song.difficulties&&song.difficulties[item.id]?song.difficulties[item.id].level:'';
              if(item.id==='SINGULARITY')return <RhythmSingularityPlate key={item.id} attrs={{'data-rhythm-listen-diff':item.id}} level={lv} on={on} size={viewWide?'low':''} onPick={()=>setListenDiffId(item.id)}/>;
              return <button key={item.id} type="button" data-rhythm-listen-diff={item.id} aria-pressed={on} onClick={()=>setListenDiffId(item.id)}
                className={`min-h-[44px] min-w-0 flex-1 rounded-lg border-2 px-0 text-center leading-none min-[360px]:px-0.5 ${on?'border-amber-300 bg-amber-900/70 text-white':'border-slate-500 bg-slate-900/80 text-slate-100'}`}>
                <b className="block text-sm font-black">{lv}</b><small className="mt-0.5 block text-[8px] font-black tracking-tighter min-[360px]:text-[9px] min-[360px]:tracking-normal">{/* 幅320では6つ並ぶと「NORMAL」の L が切れたので1段小さく(2026-12-10 点検 #8) */}{item.id}</small></button>;})}
          </div>
          {/* MV のある曲は「通常鑑賞」と「MV鑑賞」の2つに分ける(r1126-106 追記4・社長「通常鑑賞とMV鑑賞とわけるかんじ」)。MV の無い曲は今までどおり1つ */}
          {/* 始めるボタンと「鑑賞のオプション」(r1211-032)。縦は上下に、横の低い画面(高さ460以下)は横に並べて窓の高さを増やさない(曲名が上へ押し出されないように) */}
          <div data-rhythm-listen-actions className="mt-2 flex flex-col gap-2 [@media(max-height:460px)]:flex-row">
          {rhythmSongMv(song)?<div data-rhythm-listen-starts className="flex min-w-0 flex-1 gap-1.5">
            <button type="button" data-rhythm-listen-start onClick={()=>{setArtZoom(false);onListen(song,pick);}}
              className="mhg-plate min-w-0 flex-1 whitespace-nowrap"><span>通常鑑賞</span></button>
            <button type="button" data-rhythm-listen-start-mv onClick={()=>{setArtZoom(false);onListen(song,pick,{mv:true});}}
              className="mhg-plate min-w-0 flex-1 whitespace-nowrap"><span>MV鑑賞</span></button>
          </div>:<button type="button" data-rhythm-listen-start onClick={()=>{setArtZoom(false);onListen(song,pick);}}
            className="mhg-plate min-w-0 flex-1 whitespace-nowrap"><span className="[@media(max-height:460px)]:hidden">この譜面を鑑賞する</span><span className="hidden [@media(max-height:460px)]:inline">鑑賞する</span></button>}
          {/* 鑑賞専用のオプション(r1211-032)。始める前にここから開ける(鑑賞中は操作の帯の「設定」から)。横の低い画面では短く「設定」 */}
          {typeof onListenOptions==='function'&&<PlateButton thin wide data-rhythm-listen-options className="shrink-0 [@media(max-height:460px)]:!w-auto" onClick={()=>onListenOptions()}><span className="[@media(max-height:460px)]:hidden">鑑賞のオプション</span><span className="hidden [@media(max-height:460px)]:inline">設定</span></PlateButton>}
          </div>
          <p style={JA_WRAP_STYLE} className="mt-1 text-center text-[10px] font-bold text-teal-100/80">{jaWrap('鑑賞はスコア・ランキング・ビートPに載りません')}</p>
        </div>;})()}
      <button type="button" data-rhythm-song-art-close onClick={()=>setArtZoom(false)}
        className="mhg-plate thin mt-3 w-full max-w-xs"><span>閉じる</span></button>
      </div>
    </div>;})()}
    {/* 歌詞カードを原寸で見る幕。上下左右に動かして読む。閉じると拡大画面(歌詞カードのページ)に戻る */}
    {artZoom&&lyricFull&&<RhythmLyricZoomView src={lyricFull} label={song&&typeof rhythmSongLyricCards==='function'&&rhythmSongLyricCards(song).includes(lyricFull)?'歌詞カード':'ジャケット'} onClose={()=>setLyricFull(null)}/>}
    {artZoom&&mvOpen&&song&&<RhythmSongMvView song={song} wide={viewWide} onClose={()=>setMvOpen(false)}/>}
    {/* ジャンルのシート。並び替えと同じ形で下から出す。選んだらすぐ閉じる */}
    {genreOpen&&<div data-rhythm-genre-sheet className="fixed inset-0 z-[9000] flex items-end justify-center"
      style={{position:'fixed',inset:0,backgroundColor:'rgba(0,0,0,0.72)',zIndex:9000}}
      onClick={()=>setGenreOpen(false)}>
      <section ref={soloPanel?filterSheetRef:undefined} onKeyDown={soloPanel?onFilterKeys:undefined} onClick={e=>e.stopPropagation()} role="dialog" aria-modal={soloPanel?true:undefined} aria-label="ジャンル"
        className="max-h-[80%] w-full max-w-md overflow-y-auto rounded-t-3xl border-t border-cyan-300/60 bg-slate-900 p-4"
        style={{paddingBottom:'calc(1rem + var(--mh-sa-bottom))'}}>
        <h3 className="text-sm font-black text-white">ジャンル</h3>
        <p style={JA_WRAP_STYLE} className="mt-1 text-[10px] font-bold text-slate-400">{jaWrap('選んだジャンルの曲だけを一覧に出します。')}</p>
        <div data-rhythm-genre-tabs className="mt-3 space-y-1.5">
          {genres.map(item=>{
            const on=!!genre&&item.id===genre.id,usable=genreUsable(item);
            const count=playable.filter(entry=>inGenre(item,entry)).length;
            return <button key={item.id} type="button" data-rhythm-genre-option={item.id} aria-pressed={on} disabled={!usable}
              onClick={()=>{if(!usable)return;setView({...state,genre:item.id});setGenreOpen(false);}}
              className={`flex min-h-[52px] w-full items-center justify-between gap-2 rounded-xl border-2 px-3 text-left ${on?'border-cyan-200 bg-cyan-900/50':usable?'border-white/15 bg-slate-950/60':'border-white/10 bg-slate-950/40 opacity-60'}`}>
              <span className="min-w-0">
                <b className="block text-xs font-black text-white">{on?'● ':''}{item.favorite?'♥ ':''}{item.label}</b>
                <small style={JA_WRAP_STYLE} className="block text-[10px] font-bold text-slate-400">{usable?item.note:jaWrap('いまはイベントを開催していません')}</small>
              </span>
              <small className="shrink-0 text-[11px] font-black tabular-nums text-slate-300">{usable?`${count}曲`:'開催なし'}</small>
            </button>;
          })}
        </div>
        <button type="button" data-rhythm-genre-close onClick={()=>setGenreOpen(false)}
          className="mt-3 min-h-[52px] w-full rounded-xl bg-slate-700 text-sm font-black text-white">閉じる</button>
      </section>
    </div>}
    {sortOpen&&<div data-rhythm-sort-sheet className="fixed inset-0 z-[9000] flex items-end justify-center"
      style={{position:'fixed',inset:0,backgroundColor:'rgba(0,0,0,0.72)',zIndex:9000}}
      onClick={()=>setSortOpen(false)}>
      <section ref={soloPanel?filterSheetRef:undefined} onKeyDown={soloPanel?onFilterKeys:undefined} onClick={e=>e.stopPropagation()} role={soloPanel?'dialog':undefined} aria-modal={soloPanel?true:undefined} aria-label={soloPanel?'曲の並べ替え':undefined}
        className="max-h-[80%] w-full max-w-md overflow-y-auto rounded-t-3xl border-t border-fuchsia-400/60 bg-slate-900 p-4"
        style={{paddingBottom:'calc(1rem + var(--mh-sa-bottom))'}}>
        <h3 className="text-sm font-black text-white">曲の並べ替え</h3>
        <p style={JA_WRAP_STYLE} className="mt-1 text-[10px] font-bold text-slate-400">{jaWrap('並びを変えても、遊べる曲・自己ベスト・全国ランキングは変わりません。')}</p>
        <div className="mt-3 space-y-1.5">
          {RHYTHM_SORT_ORDERS.map(item=>{
            const on=item.id===state.sort;
            return <button key={item.id} type="button" data-rhythm-sort-option={item.id} aria-pressed={on}
              onClick={()=>{setView({...state,sort:item.id});setSortOpen(false);}}
              className={`flex min-h-[52px] w-full flex-col justify-center rounded-xl border-2 px-3 text-left ${on?'border-fuchsia-300 bg-fuchsia-900/50':'border-white/15 bg-slate-950/60'}`}>
              <b className="text-xs font-black text-white">{on?'● ':''}{item.label}</b>
              <small className="text-[10px] font-bold text-slate-400">{item.note}</small>
            </button>;
          })}
        </div>
        <button type="button" data-rhythm-sort-desc aria-pressed={state.desc}
          onClick={()=>setView({...state,desc:!state.desc})}
          className={`mt-3 flex min-h-[52px] w-full items-center justify-between rounded-xl border-2 px-3 text-xs font-black ${state.desc?'border-cyan-300 bg-cyan-900/40 text-cyan-100':'border-white/15 bg-slate-950/60 text-slate-200'}`}>
          <span>逆から並べる</span><span>{state.desc?'ON':'OFF'}</span>
        </button>
        <button type="button" data-rhythm-sort-close onClick={()=>setSortOpen(false)}
          className="mt-3 min-h-[52px] w-full rounded-xl bg-slate-700 text-sm font-black text-white">閉じる</button>
      </section>
    </div>}
  </div>;
};
// ===== 難易度 HELL の説明(2026-10-11・社長の依頼) =====
// お話「空まで届くビート」(rhythm_hell_story)のあとに1枚ずつ出す。文は data/assistants.js の RHYTHM_HELL_GUIDE_PAGES。
// ★形や色の描写に頼らない(SKY TAP の見た目は変わるかもしれない・社長)。文字だけで読めるようにする
// ★HELL はまだデバッグ専用。ここが出るのは、デバッグのボタンか、デバッグでお話を見終えたときだけ(公開の印 rhythmHell)。
//   横持ちの低い画面(640×360)でも、見出し・本文・ボタンが1画面に収まる大きさにする
// ===== HELL の説明の動画(2026-10-13 社長「動画で説明したい」) =====
// 動画は data/rhythm-mode.js の RHYTHM_HELL_GUIDE_VIDEOS から名前で引く(説明の video と、ヘルプの {t:'video'})。
// 無音・自動再生・繰り返し(iPhone でも自動で流れるよう muted playsInline)。sound のある動画だけ「音ありで見る」を出し、押すと音つきで最初から。
// 読み込み前は暗い枠、読めなかったら枠ごと出さない(文だけの今の形に戻る)
// ===== お知らせの予告動画(2026-11-02 イベント「鍵の向こう側へ」・社長「BGMを止めて公開」) =====
// 押すまで読み込まない(preload none)。再生しているあいだだけゲームの音を絞り(Audio_.setVideoHold)、
// 終わる・一時停止する・枠を閉じる(この部品が消える)と元に戻す。読めなかったら外枠(figure)ごと消す
// ===== 動画の音をゲームの音量の設定に合わせる(2026-11-14 社長「予告動画の音が、設定の音量と関係なく鳴る」iPhone の Safari) =====
// 音量は Audio_.videoGain()(BGM の音量・音を切っているかで決まる 0〜1)。0 なら消音(muted)にする。
// iPhone の Safari は video.volume を書いても効かないので、Web Audio の音量の節(GainNode)を通す。
// その節は、動画を押した手の動きの中でだけ作る(iPhone は手の動きの外で作ると音の出口が止まったままになり、つないだ動画がずっと無音になる)。作れなかったら volume だけ書く(前と同じ鳴り方)。
// 再生のあいだは 0.5秒ごとに設定を読み直す(途中で音量を変えても効く)
let mhVideoAudioCtx=null;
const mhVideoGainNow=()=>{try{if(typeof Audio_==='undefined'||!Audio_||typeof Audio_.videoGain!=='function')return 1;const g=Number(Audio_.videoGain());return Number.isFinite(g)?Math.max(0,Math.min(1,g)):1;}catch(e){return 1;}};
const useVideoVolume=(ref,key='')=>{ // key … 動画の枠が作り直される(src が替わる)たびに付け直す
  const node=useRef(null);
  const mutedByUs=useRef(false);
  const apply=()=>{
    const el=ref.current;if(!el)return;
    const g=mhVideoGainNow();
    try{el.dataset.mhVideoGain=g.toFixed(3);el.dataset.mhVideoWired=node.current?'1':'0';}catch(e){} // 検査が読む印(画面には出ない)
    // 消音は「設定が 0 なのでこちらで消した」ときだけ解く(プレイヤーが消した・ふだん無音で流す動画はそのまま)
    if(g<=0){if(!el.muted){el.muted=true;mutedByUs.current=true;}return;}
    if(mutedByUs.current){mutedByUs.current=false;el.muted=false;}
    if(node.current){try{node.current.gain.value=g;}catch(e){}try{el.volume=1;}catch(e){}return;}
    try{el.volume=g;}catch(e){}
  };
  // 押した手の動きの中で呼ぶ: 音の出口を起こし、まだなら動画を音量の節へつなぐ
  const wire=()=>{
    const el=ref.current;if(!el)return;
    // つないだあとに iPhone が音の出口を止めた(アプリの切り替え・電話など)ときも、押した手の中で起こし直す
    if(node.current){if(mhVideoAudioCtx&&mhVideoAudioCtx.state!=='running'){try{const p=mhVideoAudioCtx.resume();if(p&&typeof p.catch==='function')p.catch(()=>{});}catch(e){}}apply();return;}
    try{
      const AC=typeof window!=='undefined'?(window.AudioContext||window.webkitAudioContext):null;if(!AC)return;
      if(!mhVideoAudioCtx)mhVideoAudioCtx=new AC();
      const ctx=mhVideoAudioCtx;
      if(ctx.state!=='running'){try{const p=ctx.resume();if(p&&typeof p.catch==='function')p.catch(()=>{});}catch(e){}}
      const src=ctx.createMediaElementSource(el);const gn=ctx.createGain();gn.gain.value=mhVideoGainNow();
      src.connect(gn);gn.connect(ctx.destination);node.current=gn;
    }catch(e){node.current=null;}
    apply();
  };
  useEffect(()=>{
    const el=ref.current;if(!el)return undefined;
    apply();
    let id=0;
    const onPlay=()=>{if(mhVideoAudioCtx&&mhVideoAudioCtx.state!=='running'){try{mhVideoAudioCtx.resume();}catch(e){}}apply();clearInterval(id);id=setInterval(apply,500);};
    const stop=()=>{clearInterval(id);};
    el.addEventListener('play',onPlay);el.addEventListener('pause',stop);el.addEventListener('ended',stop);
    return ()=>{clearInterval(id);el.removeEventListener('play',onPlay);el.removeEventListener('pause',stop);el.removeEventListener('ended',stop);
      if(node.current){try{node.current.disconnect();}catch(e){}node.current=null;}mutedByUs.current=false;};
  },[key]);
  return {wire,apply};
};
const ChangelogVideo=({src,poster})=>{
  const ref=useRef(null);
  const vol=useVideoVolume(ref,src);
  const hold=(on)=>{try{if(typeof Audio_!=='undefined'&&Audio_&&typeof Audio_.setVideoHold==='function')Audio_.setVideoHold(on);}catch(e){}};
  useEffect(()=>()=>{try{if(ref.current)ref.current.pause();}catch(e){}hold(false);},[]);
  return <video ref={ref} src={src} poster={poster} controls playsInline preload="none"
    onPointerDown={vol.wire} onTouchEnd={vol.wire} onClick={vol.wire}
    onPlay={()=>hold(true)} onPause={()=>hold(false)} onEnded={()=>hold(false)}
    onError={e=>{hold(false);const f=e.currentTarget.closest('figure');if(f)f.style.display='none';}}
    style={{display:'block',width:'100%',maxWidth:'320px',margin:'0 auto',borderRadius:'12px',background:'#000'}}/>;
};
// ===== 曲の MV(2026-11-28 r1126-106 追記3・社長の選択「まず曲の画面で見られる形」) =====
// ジャケットを押して開く曲の詳しい窓に「🎬 MVを見る」を出し、押すと MV の窓で流す。押して再生するまで読み込まない(preload none)。
// 音は MV の動画が持っている音(曲と同じ版)をそのまま鳴らし、流れているあいだはゲームの音(試聴の曲)を絞る(Audio_.setVideoHold)。
// 曲と MV を別々に鳴らさないので、ずれない。音量は BGM の設定に合わせる(useVideoVolume)。
// 元の動画は tools/art-sources/song-audio/glass_crown/(HEVC。原曲版 54.8MB・short 23MB)。配るのは H.264 に作り直した版(どの端末でも再生でき、音の大きさはゲームの曲にそろえた)
// 曲の id ごとに1本(label を書くと曲名の横と作り手の行に出る)。原曲版は 3分31秒・28MB、short ver. は 1分30秒・11MB
const RHYTHM_SONG_MVS=Object.freeze({
  // lead … 曲の音源の頭にある前置き(ms)。MV の時刻 = 曲の時刻 − lead。MV鑑賞(r1126-106 追記4)で絵を曲に合わせるのに使う。
  //   2026-11-29 に音どうしの相関で測った(原曲・short ver. とも 2067ms。曲の終わり近くでもずれ 0ms)
  glass_crown:Object.freeze({src:'movies/glass-crown-mv.mp4?v=3095ff0e7f7f',by:'メロソさん',w:720,h:720,lead:2067}),
  glass_crown_short:Object.freeze({src:'movies/glass-crown-mv-short.mp4?v=bcd72c812225',by:'メロソさん',w:720,h:720,lead:2067}),
});
const rhythmSongMv=(song)=>{try{const v=song&&song.songId?RHYTHM_SONG_MVS[song.songId]:null;return v&&typeof v.src==='string'&&Number(v.w)>0&&Number(v.h)>0?v:null;}catch(e){return null;}};
const RhythmSongMvView=({song,onClose,wide=false})=>{ // wide … 見えている向きが横(🔄横も含む)。横は動画を高さいっぱいにして、曲名・閉じるを右へ
  const mv=rhythmSongMv(song);
  const ref=useRef(null);
  const [failed,setFailed]=useState(false);
  const vol=useVideoVolume(ref,mv?mv.src:'');
  const hold=(on)=>{try{if(typeof Audio_!=='undefined'&&Audio_&&typeof Audio_.setVideoHold==='function')Audio_.setVideoHold(on);}catch(e){}};
  useEffect(()=>()=>{try{if(ref.current)ref.current.pause();}catch(e){}hold(false);},[]);
  if(!mv)return null;
  const poster=typeof rhythmSongArtSrc!=='undefined'?rhythmSongArtSrc(song):song.artwork;
  const name=typeof rhythmSongFullName==='function'?rhythmSongFullName(song):song.displayName;
  return <div data-rhythm-song-mv role="dialog" aria-modal="true" aria-label={`${name}のMV`}
    className="fixed inset-0 flex flex-col items-center justify-center overflow-y-auto p-4 landscape:flex-row landscape:gap-5"
    style={{position:'fixed',inset:0,zIndex:9100,backgroundColor:'rgba(0,0,0,0.985)',display:'flex',alignItems:'center',justifyContent:'center',containerType:'size'}}
    onClick={e=>{e.stopPropagation();onClose();}}>
    <div onClick={e=>e.stopPropagation()} className="w-full shrink-0" style={{width:wide?'min(60cqw, calc(100cqh - 32px))':'min(92cqw, calc(100cqh - 150px))',maxWidth:'560px'}}>
      {failed
        ?<p style={JA_WRAP_STYLE} className="rounded-xl border border-white/20 bg-slate-900 p-4 text-center text-xs font-bold text-slate-200">{jaWrap('MVを読み込めませんでした。通信のよい所でもう一度お試しください')}</p>
        :<video ref={ref} src={mv.src} poster={poster} controls playsInline preload="none"
          onPointerDown={vol.wire} onTouchEnd={vol.wire} onClick={vol.wire}
          onPlay={()=>hold(true)} onPause={()=>hold(false)} onEnded={()=>hold(false)}
          onError={()=>{hold(false);setFailed(true);}}
          style={{display:'block',width:'100%',aspectRatio:`${mv.w} / ${mv.h}`,borderRadius:'14px',background:'#000',border:'1px solid rgba(255,255,255,.2)'}}/>}
    </div>
    <div onClick={e=>e.stopPropagation()} className="mt-3 flex flex-col items-center landscape:mt-0 landscape:max-w-[34%]">
      <b className="max-w-full text-center text-sm font-black leading-tight text-white">{name}{mv.label?` (${mv.label})`:''}</b>
      <p data-rhythm-song-mv-credit className="mt-1 text-center text-[12px] font-black text-sky-200">MV:{mv.by}</p>
      <button type="button" data-rhythm-song-mv-close onClick={onClose}
        className="mt-3 min-h-[44px] rounded-xl border border-white/25 bg-slate-800 px-6 text-sm font-black text-white" style={{minHeight:'44px'}}>閉じる</button>
    </div>
  </div>;
};
const rhythmHellGuideVideo=(id)=>{try{const v=typeof RHYTHM_HELL_GUIDE_VIDEOS!=='undefined'&&RHYTHM_HELL_GUIDE_VIDEOS?RHYTHM_HELL_GUIDE_VIDEOS[id]:null;return v&&typeof v.src==='string'&&Number(v.w)>0&&Number(v.h)>0?v:null;}catch(e){return null;}};
const RhythmHellVideo=({id})=>{
  const info=rhythmHellGuideVideo(id);
  const ref=useRef(null);
  const [failed,setFailed]=useState(false);
  const [ready,setReady]=useState(false);
  const [sound,setSound]=useState(false);
  const vol=useVideoVolume(ref,info?info.src:'');
  useEffect(()=>{setFailed(false);setReady(false);setSound(false);},[id]);
  useEffect(()=>()=>{try{if(ref.current)ref.current.pause();}catch(e){}},[]);
  if(!info||failed)return null;
  const toggleSound=()=>{
    const el=ref.current;if(!el)return;
    const next=!sound;setSound(next);el.muted=!next;
    if(next){vol.wire();vol.apply();} // 音ありにしたら、ゲームの音量の設定に合わせる(押した手の動きの中でつなぐ)
    if(next){try{el.currentTime=0;}catch(e){}}
    try{const p=el.play();if(p&&typeof p.catch==='function')p.catch(()=>{el.muted=true;setSound(false);});}catch(e){}
  };
  return <div data-rhythm-hell-video={id} style={{width:'100%'}}>
    <div style={{position:'relative',width:'100%',height:0,paddingTop:`${(info.h/info.w*100).toFixed(3)}%`,borderRadius:'12px',overflow:'hidden',background:'rgba(2,6,23,.9)',border:'1px solid rgba(148,163,184,.25)'}}>
      {/* webm(VP9)と mp4(H.264)の、再生できる方をブラウザが選ぶ。どちらも読めなかったら(最後の source の error)枠ごと消す */}
      <video ref={ref} key={info.src} muted={!sound} autoPlay loop playsInline preload="auto"
        onLoadedData={()=>setReady(true)} onError={()=>setFailed(true)}
        style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',opacity:ready?1:0,transition:'opacity .2s'}}>
        {typeof info.webm==='string'&&<source src={info.webm} type="video/webm"/>}
        <source src={info.src} type="video/mp4" onError={()=>setFailed(true)}/>
      </video>
    </div>
    {info.sound&&<button type="button" data-rhythm-hell-video-sound onClick={toggleSound} aria-pressed={sound} className="mh-win-btn mt-2 w-full">{sound?'音を消す':'音ありで見る'}</button>}
  </div>;
};
const RhythmHellGuide=({pageIndex,onPage,onClose})=>{
  const pages=typeof RHYTHM_HELL_GUIDE_PAGES!=='undefined'&&Array.isArray(RHYTHM_HELL_GUIDE_PAGES)?RHYTHM_HELL_GUIDE_PAGES:[];
  if(!pages.length)return null;
  const index=Math.max(0,Math.min(pages.length-1,Number(pageIndex)||0));
  const page=pages[index],last=index===pages.length-1;
  const video=rhythmHellGuideVideo(page.video)?page.video:null;
  // 次のページの動画は先に読み込んでおく(事前ダウンロードには入れていないため)
  const nextVideo=!last?rhythmHellGuideVideo(pages[index+1]&&pages[index+1].video):null;
  // 動画のあるページは横に広げる(横持ちでは 動画|文 の2列、狭い画面では縦に並ぶ)
  return <ModalSheet title={<>HELL の遊び方<small className="mh-gd-count">{index+1} / {pages.length}</small></>} label={`HELL の遊び方 ${index+1}/${pages.length}`} stone="violet" place="bottom" size={video?'hell':''} zIndex={77500} dataProps={{'data-rhythm-hell-guide':''}}
    footer={<>
      {index>0?<ModalSheetButton data-rhythm-hell-guide-prev onClick={()=>onPage(index-1)}>戻る</ModalSheetButton>:<ModalSheetButton className="mh-hell-gap" disabled aria-hidden="true" tabIndex={-1}>戻る</ModalSheetButton>}
      <ModalSheetButton kind="go" data-rhythm-hell-guide-next onClick={()=>last?onClose():onPage(index+1)}>{last?'閉じる':'次へ'}</ModalSheetButton>
    </>}>
    <div data-rhythm-hell-guide-card className={`mh-hell${video?' pic':''}`}>
      {video&&<RhythmHellVideo id={video}/>}
      <div>
        <h2 data-rhythm-hell-guide-title>{page.title}</h2>
        <p data-rhythm-hell-guide-text>{helpWrap(page.text)}</p>
        {/* 最後のページに、はじめての HELL の目安(Lv. がいちばん低い HELL・実データから。2026-10-21 改善部 N6) */}
        {last&&typeof rhythmHellEntryText==='function'&&rhythmHellEntryText()&&<p data-rhythm-hell-guide-entry className="mh-win-note warn">{helpWrap(`${rhythmHellEntryText()}。HELL の Lv. は曲ごとに大きく違います。ボタンの数字を見て選んでください。`)}</p>}
      </div>
    </div>
    {nextVideo&&<video key={nextVideo.src} muted playsInline preload="auto" aria-hidden="true" tabIndex={-1} style={{position:'absolute',width:'1px',height:'1px',opacity:0,pointerEvents:'none'}}>
      {typeof nextVideo.webm==='string'&&<source src={nextVideo.webm} type="video/webm"/>}
      <source src={nextVideo.src} type="video/mp4"/>
    </video>}
  </ModalSheet>;
};
