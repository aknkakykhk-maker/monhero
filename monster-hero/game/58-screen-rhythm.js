function RhythmInfoScreen({
  returnToHome
}) {
  return React.createElement("main", {
    "data-rhythm-info": true,
    className: "flex h-full flex-1 flex-col bg-slate-950 text-white"
  }, React.createElement("header", {
    className: "z-10 flex shrink-0 items-center gap-2 border-b border-cyan-400/15 bg-slate-950/95 px-3 py-1",
    style: {
      paddingTop: 'calc(0.25rem + var(--mh-sa-top))'
    }
  }, React.createElement("button", {
    "aria-label": "HOMEへ戻る",
    onClick: returnToHome,
    className: "flex min-h-[44px] items-center gap-0.5 px-2 text-slate-400"
  }, React.createElement(ArrowLeft, {
    size: 18
  }), React.createElement("span", {
    className: "whitespace-nowrap text-[11px] font-black"
  }, "HOMEへ戻る")), React.createElement("div", {
    className: "min-w-0"
  }, React.createElement("small", {
    className: "block text-[8px] font-black text-cyan-300"
  }, "COMING SOON"), React.createElement("h2", {
    className: "text-sm font-black tracking-widest text-cyan-200"
  }, "モンヒロビート"))), React.createElement("div", {
    className: "flex-1 overflow-y-auto mh-scroll px-4 pb-6 pt-3",
    style: {
      paddingBottom: 'calc(1.5rem + var(--mh-sa-bottom))'
    }
  }, React.createElement("div", {
    className: "my-6 text-center text-6xl"
  }, "🎵"), React.createElement("h3", {
    style: JA_WRAP_STYLE,
    className: "text-center text-xl font-black text-cyan-200"
  }, jaWrap('モンヒロビートは準備中です')), React.createElement("p", {
    style: JA_WRAP_STYLE,
    className: "mt-3 text-[11px] leading-relaxed text-slate-300"
  }, jaWrap('曲に合わせて、6つのレーンを流れてくるノーツを演奏する音ゲーのモードです。')), React.createElement("p", {
    style: JA_WRAP_STYLE,
    className: "mt-2 text-[11px] leading-relaxed text-slate-300"
  }, jaWrap('設定したマスモンが曲の途中で「モンスターノーツ」になって流れてきて、取ると血統ごとの力が働く予定です。')), React.createElement("div", {
    className: "mt-4 rounded-2xl border border-amber-300/40 bg-amber-500/10 p-3"
  }, React.createElement("b", {
    className: "text-[11px] font-black text-amber-200"
  }, "正式実装前のお知らせ"), React.createElement("small", {
    style: JA_WRAP_STYLE,
    className: "mt-1 block text-[10px] leading-relaxed text-amber-100/90"
  }, jaWrap('いまは譜面を制作している段階です。通常プレイからは開始できません。ハイスコアの記録や報酬の付与も行いません。'))), React.createElement("button", {
    onClick: returnToHome,
    className: "mt-5 min-h-[48px] w-full rounded-xl bg-slate-700 text-sm font-black"
  }, "HOMEへ戻る")));
}
const RHYTHM_SELECT_PLAY_MODES = [['assistMode', '🛟', 'アシスト', 'border-emerald-300 bg-emerald-600/80 text-white'], ['mirrorChart', '↔', 'ミラー譜面', 'border-sky-300 bg-sky-600/80 text-white']];
const rhythmDebugSelectSongs = filter => {
  const proto = typeof RHYTHM_PROTO_SONGS !== 'undefined' && Array.isArray(RHYTHM_PROTO_SONGS) ? RHYTHM_PROTO_SONGS : [];
  const playable = song => !!song && RHYTHM_PLAY_DIFFICULTIES.some(d => rhythmChartPlayable(song, d.id));
  return (filter === 'proto' ? [...proto] : [...RHYTHM_SONGS, ...proto]).filter(playable);
};
const rhythmDebugSelectRowCount = filter => new Set(rhythmDebugSelectSongs(filter).map(song => rhythmSongVersionHead(song.songId))).size;
const RHYTHM_SOLO_PICKER_CSS = `main[data-rhythm-demo-home]{--rec-paper:url("data:image/webp;base64,UklGRqABAABXRUJQVlA4IJQBAAAwGgCdASpkAeYAPpVKok2lpCMjICgAsBKJaW7gjM12cT286fYAtLZOQ99snIe+2TkPtT6eGAfbRKMyuY6iEex8x/f4nIfDsBuYABWClI2WEySfKHrPJpWo1tm7fYB8GKEG98E/zaZdEp9vJm0Srq8gsxhjjUK+JSLKwl2lTK3pQyi38GTN4gUAPuH/ba82+oFRcHV3QvqkSuzaSSA5DPfMwOu65x9PxYQYwP2b73BD7WGHpTiRREF3Zz4QNubd2vBSUhFQC1zNq7zSQGwoiDAf3605+qhatwVoAAD+9sJ/fyO92vpjiu3WXYsSwz5Cq7b8losuYaNWXWjTG/o2kQdLu51pKPeFRnG6lOBQ6O0Qh4ATZOANGnSfg+73GymP9G6Jn5dwAPiNj66y5NR0aZZV6J6CkWgeEFym5qB4QDIMetgAsukbdJSgCX93Xnd5IRHhMQZwT7Wii2bOGw5c1KxmMqlufBmo4xMNxQAWXhFXARvX43rP3sPQvKAZXsOSYkyg7nRcb0ItACg2kKgL6+eLIAAAAA==");--rec-blue:url("data:image/webp;base64,UklGRnABAABXRUJQVlA4IGQBAAAwEACdASr4AKAAPpVKoUyls6OiInK4mnASiWdu3V3DntALHNOqwukrpMwrlMrdASAkBfCwz099dvy5nUefntpgnM/wWl4wf+CnPMWmxLqqLCK3Bp1m0TAGaZ94esh38NRZECQEgJlhxDlE77fmYRWF0+qRA0sKjLZn3jFW70VwIS7M9nLfRSMd1EAA/vd+3/F3YjjFLol+InM/HL5hCiUJiNwEIkf+HeoC2zag7dXHCvN/QjW+5fkMozOI0XMy0ktl7CD5FONhByreWPt20IZ1XIxsANpccONCHhPxshBtVmLSIA5APUxLvrup1umxXV8YQymnqDaIt9u8d4IZI7v5peA33UEBX9Kpy18/Ty0FLHFQjFxrue5IyxpLCh7Kkd7j27CfljVs+FrQnRaLm7udjHJ7qOxhQXCSmeEyJgqUkujbF7u8mKKfnHaJOOPJ1MSnLYm4qjmR27T/NXngOtTe70AAAA==");--rec-dark:url("data:image/webp;base64,UklGRioBAABXRUJQVlA4IB4BAADQCgCdASqqAG4APpVKnkyvt6MioPgJgvASiWdu3VxQntANLXssrq0N01IklS5NgIxSe8LLDUwva3d5DQwV37fZmsrNEeuSNGy1dpuq2BujAxTiPJ3o2VZ4F7ob3zYoxAD+8CbQoEjT//oSf/8En//E2fCK//hWvrb+yKQw09Mgz7VL1HBd5OPeJonZcG6P0PLqYIxPh4WB4FmGnEPNaOecQ/as/L1AJTr3uAAWh+Ku8gxSkymeIBZHXtMkbToXK1TxAOuQOcboMMjRuLoVNxmo16rUdrvHUthyGPsRwePtZaGJuvnTfuimj1MTr1UC6/4jwGoqPNTwdQBm5RPu511vxWAvMg8ovK4wjtWE+3bQURq+8ptQCS9Ht8N6AAAA");--rec-panel:url("data:image/webp;base64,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");}
/* モンヒロビートのソロ曲選び。位置・操作領域は現状どおり。発光は静止素材と状態表示だけ。 */
main[data-rhythm-demo-home]{
  --mb-white:#faf7ff;--mb-glass:#1c1537;--mb-ink:#0d0a20;
  --mb-rule:#49406b;--mb-cyan:#83f7ff;--mb-violet:#c19cfe;
  background:var(--mb-ink);color:var(--mb-white);
}
main[data-rhythm-demo-home] > header{
  background:#100a24 var(--rec-paper) center/420px auto;
  border-bottom-color:#8770e0;
  box-shadow:inset 0 -2px #b8a1ff88;
}
main[data-rhythm-demo-home]>header h2 {
  color:var(--mb-white);font-weight:900;letter-spacing:.07em;
}
main[data-rhythm-demo-home]>header :is([data-rhythm-demo-options],[data-rhythm-orientation-toggle],[data-rhythm-play-mode-toggle]),
main[data-rhythm-demo-home] [data-rhythm-play-modes] :is([data-rhythm-play-mode-toggle],[data-rhythm-demo-ranking]){
  color:#efe9ff;background:#1d1833;border:1px solid #665982;border-radius:5px;
  box-shadow:inset 0 -2px #47365d8a;
}
main[data-rhythm-demo-home] [data-rhythm-play-modes] [data-rhythm-demo-ranking]::before{display:none}
main[data-rhythm-demo-home] [data-rhythm-play-mode-toggle]>span:first-child{
  width:14px;height:6px;border-radius:2px;background:#0a0917;box-shadow:inset 0 0 0 1px #a292c3;
}
main[data-rhythm-demo-home] [data-rhythm-play-mode-toggle][aria-pressed=true]{
  border-color:#a8faff!important;
}
main[data-rhythm-demo-home] [data-rhythm-play-mode-toggle][aria-pressed=true]>span:first-child{
  background:#9ffaff;box-shadow:0 0 6px #60f0ff;
}
main[data-rhythm-demo-home]>header [data-rhythm-demo-options]::before{
  content:"";display:block;width:14px;height:11px;background:#c4b1ff;
  mask:center / contain no-repeat url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 12'%3E%3Cpath stroke='black' stroke-width='1.4' d='M0 2h16M0 6h16M0 10h16'/%3E%3Cpath stroke='black' stroke-width='2.2' d='M5 0v4m6 0v4m-7 0v4'/%3E%3C/svg%3E");
}
main[data-rhythm-demo-home] [data-rhythm-song-select]{
  background:#100a24 var(--rec-paper) center/420px auto;
}
main[data-rhythm-demo-home] [data-assistant-bubble]>:nth-child(2){
  background:#211434!important;border-color:#73558b!important;border-radius:6px;
}
main[data-rhythm-demo-home] [data-assistant-bubble]>:nth-child(2)>span.absolute:not([data-bubble-text]){visibility:hidden;}
main[data-rhythm-demo-home] [data-rhythm-song-toolbar]>button{
  background:#201833;border-color:#57466f;border-radius:4px;
  box-shadow:inset 0 -2px #35264b;
}
main[data-rhythm-demo-home] [data-rhythm-song-toolbar]>button[aria-pressed=true]{border-color:#cf9ff6;color:#f0d5ff;}
main[data-rhythm-demo-home] :is([data-rhythm-song-row],[data-rhythm-song-row-loop]){
  position:relative;border-bottom-color:#423459;border-radius:2px;
}
main[data-rhythm-demo-home] :is([data-rhythm-song-row],[data-rhythm-song-row-loop])[aria-pressed=true]{
  color:var(--mb-white);
  background:#211f4e var(--rec-blue) right center / cover no-repeat;
  border-color:#80edf9;
  box-shadow:inset 4px 0 #86f6fb,inset 9px 0 15px -8px #60eaf5,0 0 6px #50d6eb55;
}
main[data-rhythm-demo-home] [data-rhythm-song-row-title] b{font-weight:850;}
main[data-rhythm-demo-home] [data-rhythm-song-row-level-tone]{border-radius:2px;box-shadow:none;}
main[data-rhythm-demo-home] [data-rhythm-song-detail]{
  background:#180f39 var(--rec-panel) right 49% / cover no-repeat !important;
  border-color:#8769b6;
  box-shadow:inset 0 2px #c192ea22;
}
main[data-rhythm-demo-home] [data-rhythm-song-detail] [style*="grid-area: title"]{text-shadow:0 2px 4px #09061a,0 2px 10px #09061a;}
main[data-rhythm-demo-home] [data-rhythm-song-detail] [style*="grid-area: stats"]{
  background:#1a1334ee;border-color:#7861a3;border-radius:4px;
}
main[data-rhythm-demo-home] [data-rhythm-difficulty] {
  --mb-diff:#d1d7ee;
  background:#1b1535; border-color:#625381;
  color:var(--mb-white);border-radius:4px;box-shadow:none;
  position:relative;
}
main[data-rhythm-demo-home] [data-rhythm-difficulty="EASY"]{--mb-diff:#8feac6;}
main[data-rhythm-demo-home] [data-rhythm-difficulty="NORMAL"]{--mb-diff:#93dcff;}
main[data-rhythm-demo-home] [data-rhythm-difficulty="HARD"]{--mb-diff:#f8d68b;}
main[data-rhythm-demo-home] [data-rhythm-difficulty="EXPERT"]{--mb-diff:#ffb0c6;}
main[data-rhythm-demo-home] [data-rhythm-difficulty="MASTER"]{--mb-diff:#ddb4ff;}
main[data-rhythm-demo-home] [data-rhythm-difficulty="HELL"]{--mb-diff:#ff8fbc;}
main[data-rhythm-demo-home] [data-rhythm-difficulty]:not(:disabled)>b{color:var(--mb-diff);text-shadow:none;}
main[data-rhythm-demo-home] [data-rhythm-difficulty]:not(:disabled)::after{
  content:"";position:absolute;inset:auto 5px 1px;height:1px;background:var(--mb-diff);pointer-events:none;
}
main[data-rhythm-demo-home] [data-rhythm-difficulty][aria-pressed=true]:not(:disabled){
  border-color:var(--mb-diff)!important;background:var(--mb-diff);color:#171329;
  box-shadow:0 0 6px color-mix(in srgb,var(--mb-diff),transparent 45%);
}
main[data-rhythm-demo-home] [data-rhythm-difficulty][aria-pressed=true]:not(:disabled)>b{color:#171329;}
main[data-rhythm-demo-home] [data-rhythm-difficulty]:disabled{color:#aaa1c0;background:#19142a;}
main[data-rhythm-demo-home] [data-rhythm-song-act]{background:transparent;}
main[data-rhythm-demo-home] [data-rhythm-song-act] .mhg-plate{
  background:#24193d;color:#eae1ff;border-radius:5px;border:1px solid #796491;box-shadow:inset 0 -3px #161027;
}
main[data-rhythm-demo-home] [data-rhythm-song-act] .mhg-plate::before{display:none;}
main[data-rhythm-demo-home] [data-rhythm-song-act] [data-rhythm-demo-start]:not(:disabled){
  color:#ecfeff; text-shadow:0 1px 3px #101746;
  background:#252987 var(--rec-dark) 50% / cover no-repeat;
  border-color:#8cf5ff;
  box-shadow:inset 0 2px #c3fdff8a,inset 0 -3px #1b164d,0 0 9px #59d8ff77;
}
main[data-rhythm-demo-home] :is([data-rhythm-song-row],[data-rhythm-difficulty],[data-rhythm-song-act] button,header button):focus-visible{
  outline:2px solid #fff;outline-offset:-3px;
}
main[data-rhythm-demo-home] [data-rhythm-song-select] {
  background-size:cover;background-repeat:no-repeat;
}

main[data-rhythm-demo-home]{--key-main:url("data:image/webp;base64,UklGRgQEAABXRUJQVlA4IPgDAABQHwCdASqkAW4APpFIn0onq6MpKRh4EXASCWU6yF/nwcEBQn5Z0sU/x73On+BgN7XL1Jfw/o6ry19OzJpQjxuvc7YE9bq1Rp1Jo1Bnk5m0xlcikUikUikUikUikT5pqtPuv2f2tcqoo+KDY42JWJDXR3DSWKCkEFE9OOh+tJY+2ZdYpIEaotcPUINOdZ2D0MaWiAcolg4K5FeBN7kSvg5ASobnAe90rf1SEQlRRzhASobliXJW94CCZlgI/VsPonAUbznqUJaOzLcB6rqkqBXX/+RjPzaJLjLEXDJ+yBQPqJw6J6i+rEOieo+qxDonqL6sQ6Jz84WPUoiWBcsle8ldnXuwAP75FjIOjh2oY51OaBnO+CnCnwsRl4dZFep/+Zvl67YepF6//xcoMy1/zFmtX1/Q3+gPL0GvfkVjqY1odzK3127ye+vsUSVnXm2D7zwdQr5gkG2PpOwh8G9b8lMv4i1JyUzg6cPrfM5HdO/vr0vznXpSa2lgkPlgI1vwMCClFtMCWe95ook6LSe9Iep5ppkwQod73nP86OkXQIRs4NAqnRqomm7New7y9LkSkrOOZEagxa0QSZvlYOpi+7nwtBUTGU6A+ginGHCkHI+s9MCJT4Uh0A3DO0W63vSENcwYhjDhQFMrvTPnrjjKiBVGIsvRv2MU0SmFK96cHyHw3wLW0/8znuMqGe+1BrqfG4lRwCbuXrFvxXVlZHTkfniJiYj7yV8tj+2+jIQWPaWqMgiIvYQAL+i+k/xAAAmu0nWNX5xloKFia7wMeXyhs52FMLXoEYBPD5HUHm6HhIoyqLRz6jcxuhEUC/xA62FPdegjnEou19AaV8bNq9bXlsQW86oDbmcaTMK1h4LrkNDM0a3/yD4e8MvM/QqAARXAALD8XIakSnjlHkpahB89UzANoXAAAACtlCpA55CaAzZ/abAoFJ8cRj6welK13/CMe+O2+JBHwM3qhwoe8//WCb/NSWGtRLwlknw82aihD4AKXRXEaB3brPIBwQYriMkueTibMUk5fSW9Q3JQMPxdCM+YyPHiutVYyqZAX7axnJA7xZvn1BBtC/wVuImXvXzyk9RawpVxVzmgPQnFC+S4Cu2VksgjQgTP2OutOHRceV4ELv0iv7HN8UkWZ/kgY4qtDhuhrGqEEM0xKQFcZyVNE68Cl9X4hYWjZNNNTvD/NkBL8BEEhIxav4IFZfzpHaDf3TFSHDdPmsmJ0qwMO8NbXS48eoqtcRzDSQEszGQeOa1/NDHsupVc6R2zeA+acnpZkS3lZrdInpHJmvC0MGf6+u/r3dae9zN8DuTXnShPeyyvn0C2SN6qwYn5zhPyyakrwZVNem3efmAAAA==");--key-aux:url("data:image/webp;base64,UklGRhwBAABXRUJQVlA4IBABAABwCwCdASq0AFoAPpFEn0slqrshpdFJO2ASCWcA0jQBCvfVkgqBWPsTIu3kaXzRcoPMfztBeGU5TTQwj8FpPePUrDJpkPlt1f4UyMA+qrVEHxYtG2byaFae8zj9FZJ5Ym7qSvwAAP73nOeTozWXH661k6S8BgA63JUB9ghqL7ztKiKSNYxRh+hBkS/JsiVsTO4v2HH50jFj1K4mFN0zcqjUoRDb5QvkSD5Yke1sKxc5PVA5OgOvEIQ/+ZYkoBqi5ZFXpBTMjRmQAI5VJuR6njz3/21bGYteN6+v668T4Tq2XyCzJYIrwHpur8CDTIV657tJEIv8irXuJTRQ5Z5ELEGRsSuVbi6H56O/TfFZUAAAAA==");--key-diff:url("data:image/webp;base64,UklGRqoAAABXRUJQVlA4IJ4AAADwBwCdASqqAFoAPpFInEylpCKiIIlYsBIJaW7dXgQArXuOdRLVcf0sQpoZAlbY9/0suFIC/cKEJkp4nLW+0YUKEtRqH0OQAAAA/vflH9WWohyO6zXxHXJkK2ilJ/zTkZCHjHtiwvAz7Ga5W0bP5kesuVpy1qtwosAZeBY693tAaMfdsaYKP/gXWuIti0C13IiH/GmJXUGsk6oZcQAAAA==");--key-console:url("data:image/webp;base64,UklGRrgAAABXRUJQVlA4IKwAAAAwCQCdASq0AFoAPpFIoUylpCMloPgIALASCWlu4OtL9ZW2kkAKaAAYkS1mi+XgLmyJTyBiwMC0YbQw/1hmWrFEVxJEAkAeekb2OgS0W1yY6mQAAP7XM493/I7CG7DlTUdLBZKMwOFgd41OOaNedcSCbcfXK6YBciM1CIAZZWwTUr6qkZaXPigZ5S8z4WH9pDwUj9Abi9694AkBIo2/c+6dAHGQK/0FflOfZgAA");}
/* 見た目だけを筐体の部品として仕上げる。既存のボタンの位置・文字・役割はそのまま。 */
main[data-rhythm-demo-home] > header :is([data-rhythm-demo-options],[data-rhythm-orientation-toggle],[data-rhythm-play-mode-toggle]),
main[data-rhythm-demo-home] [data-rhythm-play-modes] :is([data-rhythm-play-mode-toggle],[data-rhythm-demo-ranking]),
main[data-rhythm-demo-home] [data-rhythm-song-toolbar]>button {
  background:#221637 var(--key-aux) center/100% 100% no-repeat;
  color:#f4ebff;border-color:#61517b;
  box-shadow:inset 0 1px #c1a9e42e,inset 0 -2px #090714;
}
main[data-rhythm-demo-home] [data-rhythm-song-toolbar]>button[aria-pressed=true]{
  border-color:#c392f2;
}
main[data-rhythm-demo-home] [data-rhythm-difficulty]{
  background:#1a132e var(--key-diff) center/100% 100% no-repeat;
  border-color:#746398;box-shadow:inset 0 -3px #0f0a20;
}
main[data-rhythm-demo-home] [data-rhythm-difficulty]:not(:disabled)::after{
  inset:auto 5px 3px;height:2px;border-radius:1px;
  box-shadow:0 0 3px color-mix(in srgb,var(--mb-diff),transparent 40%);
}
main[data-rhythm-demo-home] [data-rhythm-difficulty][aria-pressed=true]:not(:disabled){
  background:color-mix(in srgb,var(--mb-diff),#211236 77%) var(--key-diff) center/100% 100% no-repeat;
  color:var(--mb-diff); border-color:var(--mb-diff)!important;
  box-shadow:inset 0 2px color-mix(in srgb,var(--mb-diff),transparent 50%),inset 0 -3px #100c21,0 0 5px color-mix(in srgb,var(--mb-diff),transparent 55%);
}
main[data-rhythm-demo-home] [data-rhythm-difficulty][aria-pressed=true]:not(:disabled)>b{color:var(--mb-white);}
main[data-rhythm-demo-home] [data-rhythm-difficulty][aria-pressed=true]:not(:disabled)::before {
  content:"";position:absolute;top:3px;right:3px;width:5px;height:5px;border-radius:50%;
  background:var(--mb-diff);box-shadow:0 0 4px var(--mb-diff);pointer-events:none;
}
main[data-rhythm-demo-home] [data-rhythm-song-act] .mhg-plate{
  background:#23193d var(--key-console) center/100% 100% no-repeat;
  border-color:#816d9e;
  box-shadow:inset 0 1px #9b83ba77,inset 0 -3px #0f0a1d,0 2px #090615;
}
main[data-rhythm-demo-home] [data-rhythm-song-act] [data-rhythm-demo-start]:not(:disabled){
  isolation:isolate;position:relative;
  background:#081134;border-color:#71eeff;
  box-shadow:0 0 7px #58d9ff70,0 3px #04071b;
  color:#f6ffff;
}
main[data-rhythm-demo-home] [data-rhythm-song-act] [data-rhythm-demo-start]:not(:disabled)::before{
  display:block;content:"";position:absolute;z-index:-1;inset:3px;height:auto;opacity:1;
  border-radius:3px;background:#0e2049 var(--key-main) 50% / 100% 100% no-repeat;
  border:1px solid #bbeeffa6;box-shadow:inset 0 -3px #090d3cba;
  pointer-events:none;
}
main[data-rhythm-demo-home] [data-rhythm-song-act] [data-rhythm-demo-start]:not(:disabled)::after{
  content:"";position:absolute;right:10px;top:50%;width:8px;height:8px;
  border:solid #cefcff;border-width:2px 2px 0 0;transform:translateY(-50%) rotate(45deg);
  pointer-events:none;
}
main[data-rhythm-demo-home] [data-rhythm-song-act] [data-rhythm-demo-start]:not(:disabled):active::before{
  inset:4px 3px 2px;box-shadow:inset 0 2px 4px #050c33;
}

main[data-rhythm-demo-home]{--tier-1:url("data:image/webp;base64,UklGRmoBAABXRUJQVlA4IF4BAACwCgCdASpaAFQAPnk6mUkkoyIhIOuokA8JaQDSNAHgVdVFlTjpjHyA9v75bDDcdteN7C3EgRD0gnwNKQs2CX+1BJdnNb7s4JF8RR5S8BlyWlqYFRARHdnn1jihO6xgAP70w7voH2GGvzPDFyfl+ZDhZq3pwUm/9gni2xTmFHg78xNX29sv8+yn3/9w3VirT7Vck5ehsDsjz49bPqVst/RTR+TEj316MpoWZxz5RAXQT13ACNwAYL0sOSk/nTzuOMkUzP3HqtdN89+/8VnsREb2shAGpWfFesaouPcl5njdjf/lJ5BalRi7G8sKtoUG2skUw4WMwR2FMotDOsAEWe7QNPAMIcK6pdHt/109HM8OgGKpGTZyba3tDTnMDLqiAZnkyi1iiUWTLUsw5en8a7e3zjL0z2yHw7GfmOQRF0aJmSKyr5iX/zF9+Rrj3DCOByfSfti+mZoGDWfs0AAAAA==");--tier-2:url("data:image/webp;base64,UklGRrgBAABXRUJQVlA4IKwBAACwDQCdASpaAFQAPnk4l0eko6IhKddK4JAPCWcA1AykIAOeKAIqXEIHumFHp3AqB6bAfY+Gw4vQlh7GR02AWQPWhOM63huLWuMuYHZnaIZUg0/BVm0onzUEyEDlk71nNWui37aYXkA2LrOlLgqH3+GP9cXxBiIAAP76nHK05orKwFZtKwid4k2kBWZA9/t4M3vc4A4gPIWKmda2FTlxsQtMI7BM4DIweb1ZHq+LbZYJ4xaYIm+V2FNq3Zk0z9lRVML0+Nr702E1Kg0BzCuhYfQ/e1n5/nKrOtyu8WFYpV8heqqaAFY6wkBxN0DhIZZECedUyXlKh3BHLnwz1PGOPjgOshoa/L+S2BkyDcKre+bPqbfi1lkQhgMDEQUEeN18Q9Kyqi/2Wofl8xT+/bdzUsPd4XLARp7G6yo7W2o78brBojEHJZln8SONb6EI/d+WLlGcC73NezI9GtVWQJI/H3GBeygxiHx5gD9uX9dmcMaVOoOx+H8FZm0MwqkiAEnYSJUmoX64jWQfblAK/ycXtsyRclIWy9p2gP31RFJKmmmbbajkJezipcwXaLLAAA==");--tier-3:url("data:image/webp;base64,UklGRgICAABXRUJQVlA4IPYBAADQDACdASpaAFQAPnk2lkgkoqIhKPTbYJAPCWcA0DV/pUCiP24kFi9FK2S6rlaqoh9FnCnI+fK+R+zrGvqlVK6/PDFsNEqlukJILbgCTv9ladENRprygkcybNuldeKy0vUJZmcZqNcPiNr0hJBWrgAA/vffVZQVePZxGrs4YDqjpSVFiSkBe9C5XK23wfTJI17uWRRXjlqeugILfDIPV0/MsO7+KApmTkeHi7Kic5GwbGdDQXuPaWeJbzJiVM9sPWUXt/Al1onGxuo+Q4H9ROFbBvfni1u3tDr9SagRdkmX28y/p1XuFatAVk814tcHYcpc9PS0ENa/cHmEZAlQPz1qKGevnLXJKvMh9hrwiAgzpEd/E8SLnd/0sbr+FrenqnohSXJ+xBRbyZZAB7iJZTzOQa22ml9tE8ahEV66VAP/nOF7hrIAlxXKZ3StiMLgFNoVhaRVOZQJ1p2fPW0u9j70PZN5jMER5SOig4mxPXe3HoAfNjjTFvZzH/pfiCfj8kySgkGs7yY6TMAgh2Bci3dVuGdAcCb8OKG9arSDFZdItqxuGdNwVS6oM0eI5rJ+VCNLmmj/shLMhp4l75898LLty6y4/OfUNolhNS3gV3wnsQkja9vhRa8EU33Wczc8yRWVC7Voj03HfTS/grZXSCehtONhgAAA");--tier-4:url("data:image/webp;base64,UklGRtIBAABXRUJQVlA4IMYBAAAQDACdASpaAFQAPnk0lkamoyIhLHtqiNAPCWMA0ixuAdyhTXb1lT31Rjmk+K3tVCF3cLNcD8zk1Z4V+MMDi5qNMKApjBzXe1jRYqZwwiVktL9AHGFfpWGvgMNd25ycg1ZcVEQIF9UAbywA/vncl6pGOUhhzsglyBGGaOaDIbjzrGS2WDa81RgI+ylfqtvVm+wJcwv2c31uT8k81e1Koh2oF5DRDM9FpB4JWUGm3JWspCsNQDR2YsccmGpUfKokKw28LHv3DBUTb6Bn1veTPc/R8Wt3Rjova4TXQHPGmH6QN0rjdpjTS1mUUC7DmGPpe9BKtD370W5qhiTqhoGnQGD5y2yqcnym5UlszeFDTWgYN/1rB+FAYBKgAIY7zaBwSZ3D43T/Tdm0WHdOqvgkjjROwt09cUhWtAlSLkTvUNhF/bjXBAQwD9fi/4aBa0ACk5RKvufXpPh4hR9Rsey4UkRP2a68yme7Id6mpYrBjk7PN0Pn7uTlOfMZWF3GZvnnM1lnLwiJhlgCZ/FgkR44TRPfGhgHKncEyScVrgb6UAw/yoCCDDIBkk4a9b+/rFzb0JnvXNgwYBxT3dwB1SENJPrqlYjXeuAA");--tier-5:url("data:image/webp;base64,UklGRhwCAABXRUJQVlA4IBACAADQCwCdASpaAFQAPnk6mkmkoyKhJXK5EJAPCWUA0fCy2JvREIigBXVWkWsB7285AZC0vfIj7ELjumTnAHCJQyJ6wgjITpTvcbfVg76aKCy3XQ4r4jE8f3egipdvtF+l0Pu3O22nv84AAP779ymGcEVn/Kcwa5sAvDXS2P6Ds1tt5FXaFeh5Si5agE2WAhVoPS6D+Rq/tugvMzdWtC7f7eWLkErxOwAfHpYoC1y6KtTS/KlzeFi/hnej57M2WhiERRtm8X3pLKACaIAOVVbyxyoH36hWPeVm3iyPOe5OxRMANnNrIJQuf5pn5kJfoSScwnueM5jwRw2/CUmrO4n6dhW0ATm63R8rLWO+rxS/B/duszRsEbzlS1NNiNyLxbM5mx/b386jMrI2RL4v12V9vgp6XTZmZvc21mHOQg3CcqeD/YdRtEysVAua8BAIB/CQw1oquziZ9NYFHohVXMjJlhuzh9Mr8hQysdN4UNvwB5hjeeCK8e5MGWM11iZOKQHvzdC5F9FwNnIjQr4m/XZqnUWPnESsaziUo+f4z7/CRX6WeRagzAZkm0JRcem1S4Hcy90Q+WTjlQQ56qvYi7pq3jmAJIDLYPrygekPV8ZFZVpMcVNzsoc82elay8pXsZdeaD5N/9Tw6FFO8NRU2aOoIjYlv9+YiNEKeFQ4LxuAUnuQy48H4VZsi1JqZK5BUgbMkAA=");--tier-6:url("data:image/webp;base64,UklGRloBAABXRUJQVlA4IE4BAABQCgCdASpaAFQAPnk4l0kkoyIhJHzKUJAPCWcA0cgTwBnwo6bWjp2JXv2mdjudNX5ETfmIn3Na/Yn59WDGXjtI/Zes8sqW1uSzoWhZJFlHu1GyDZyn7QI8EA8AAP79aBLTzETr8TAxdcpNI9jLz8Ahpi3FexnR38v632iN57WeeG8OqJul17wIw5QyqHpQY4A1fV9lqK7cf0TWbtTdJRi22z7e7oB8VxxlQZ+3POtxZkOJPBHz2aLqqBKVQtHGRpbkBhaBeQO8+7PGDebmKEtYuGXNJq31PYUTLwq/Qgu0I88hvhbOCSsMYQLEdDQ9V48F4YDI3EB2ztmTZrEv5ziP91+OqZPP5Vey1rXvHq1LBMOHu/IsusQwdfJn+dmo5daQeyIkcNUQP5w9LiyLhwu1mM4P9uDbcy/5U2Nk+YD6U6AwzDMq2SjJLHMA3DIA");}
/* 難易度は個別のアクリル表示器。文字・ロック・ボタン位置は既存のまま。 */
main[data-rhythm-demo-home] [data-rhythm-difficulty]{
  isolation:isolate;position:relative;
  background:none!important;box-shadow:none!important;
  border-color:transparent!important;border-radius:2px;
}
main[data-rhythm-demo-home] [data-rhythm-difficulty="EASY"]{--mb-glass-art:var(--tier-1);}
main[data-rhythm-demo-home] [data-rhythm-difficulty="NORMAL"]{--mb-glass-art:var(--tier-2);}
main[data-rhythm-demo-home] [data-rhythm-difficulty="HARD"]{--mb-glass-art:var(--tier-3);}
main[data-rhythm-demo-home] [data-rhythm-difficulty="EXPERT"]{--mb-glass-art:var(--tier-4);}
main[data-rhythm-demo-home] [data-rhythm-difficulty="MASTER"]{--mb-glass-art:var(--tier-5);}
main[data-rhythm-demo-home] [data-rhythm-difficulty="HELL"]{--mb-glass-art:var(--tier-6);}
main[data-rhythm-demo-home] [data-rhythm-difficulty]::before{
  content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;
  width:auto;height:auto;
  background:#101528 var(--mb-glass-art,var(--key-diff)) center/100% 100% no-repeat;
  border-radius:3px;border:1px solid #6a738b;
  box-shadow:inset 0 -3px #030718;
}
main[data-rhythm-demo-home] [data-rhythm-difficulty]::after{
  content:none!important;
}
main[data-rhythm-demo-home] [data-rhythm-difficulty]:not(:disabled)>b{
  color:#f3faff;font-size:clamp(20px,5cqw,25px);
  font-weight:800;letter-spacing:.025em;
  font-variant-numeric:tabular-nums;
  text-shadow:0 1px 2px #06101c;
}
main[data-rhythm-demo-home] [data-rhythm-difficulty]:not(:disabled) [data-rhythm-difficulty-name]{
  color:var(--mb-diff);font-size:9px;letter-spacing:.045em;
}
main[data-rhythm-demo-home] [data-rhythm-difficulty][aria-pressed=true]:not(:disabled){border-color:transparent!important;}
main[data-rhythm-demo-home] [data-rhythm-difficulty][aria-pressed=true]:not(:disabled)::before{
  inset:0;width:auto;height:auto;border-radius:3px;border:1px solid #d8eff8;
  background:#111b32 var(--mb-glass-art,var(--key-diff)) center/100% 100% no-repeat;
  box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--mb-diff),transparent 40%),inset 0 0 8px color-mix(in srgb,var(--mb-diff),transparent 62%);
}
main[data-rhythm-demo-home] [data-rhythm-difficulty][aria-pressed=true]:not(:disabled)::after{
  content:""!important;inset:3px auto auto 50%;width:11px;height:3px;transform:translateX(-50%);
  background:#f1fbff;box-shadow:0 0 5px var(--mb-diff);border-radius:1px;
}
main[data-rhythm-demo-home] [data-rhythm-difficulty]:disabled::before{filter:saturate(.12);opacity:.52}
main[data-rhythm-demo-home] [data-rhythm-difficulty]:disabled{color:#bcb6ce}
main[data-rhythm-demo-home] [data-rhythm-difficulty="HELL"]:not(:disabled)>b{font-size:22px}
/* ソロ曲選びの絞り込み。配置・文言・保存は元のコントロールが担当する。 */
main[data-rhythm-demo-home] [data-rhythm-song-toolbar]>:is([data-rhythm-genre-open],[data-rhythm-song-sort],[data-rhythm-song-notice-toggle]){
  border:1px solid #73638e;border-top-color:#ad98cb;border-radius:4px;
  background:#221837 var(--key-aux) center/100% 100% no-repeat;
  box-shadow:inset 0 -3px #0a061d,0 1px #140c22;
  color:#f9efff;
}
main[data-rhythm-demo-home] [data-rhythm-song-toolbar]>[data-rhythm-song-notice-toggle][aria-pressed=true]{
  border-color:#cf9cfb;box-shadow:inset 0 -3px #30204d; color:#f5d9ff;
}
main[data-rhythm-demo-home] :is([data-rhythm-genre-sheet],[data-rhythm-sort-sheet])>section{
  border-color:#b59df0;border-radius:12px 12px 0 0;
  background:#17112d var(--rec-paper) center/cover no-repeat;
  box-shadow:inset 0 2px #d2b8ff50,0 0 12px #9674ff45;
}
main[data-rhythm-demo-home] :is([data-rhythm-genre-sheet],[data-rhythm-sort-sheet])>section>h3{
  color:#f7ebff;letter-spacing:.065em;
}
main[data-rhythm-demo-home] :is([data-rhythm-genre-sheet],[data-rhythm-sort-sheet]) small{
  color:#cec2e1;
}
main[data-rhythm-demo-home] :is([data-rhythm-genre-option],[data-rhythm-sort-option],[data-rhythm-sort-desc]){
  border-radius:4px;
  border-color:#54456d;
  background:#1f1833 var(--key-aux) 50%/100% 100% no-repeat;
  box-shadow:inset 0 -2px #110b23;
}
main[data-rhythm-demo-home] :is([data-rhythm-genre-option],[data-rhythm-sort-option],[data-rhythm-sort-desc])[aria-pressed=true]{
  border-color:#83e9fa;
  background:#20234c var(--rec-blue) 70%/cover no-repeat;
  box-shadow:inset 3px 0 #8df7ff;
}
main[data-rhythm-demo-home] :is([data-rhythm-genre-close],[data-rhythm-sort-close]){
  border-radius:5px;color:#f3e9ff;
  background:#291d42 var(--key-console) center/100% 100% no-repeat;
  box-shadow:inset 0 0 0 1px #9279b6,inset 0 -3px #100924;
}
main[data-rhythm-demo-home] :is([data-rhythm-genre-sheet],[data-rhythm-sort-sheet]) button:focus-visible{
  outline:2px solid #eaffff;outline-offset:-3px;
}

/* モンヒロビート・曲選び。印刷ラベル・点灯スイッチ・演奏キーを別々の部品にする。 */
main[data-rhythm-demo-home]{--mb-key:#8df7ff;--mb-panel:#141529;--mb-silk:#b9bee0;--mb-trim:#474965;}
main[data-rhythm-demo-home] > header :is([data-rhythm-demo-options],[data-rhythm-orientation-toggle],[data-rhythm-play-mode-toggle]){
 background:none;border-color:transparent;border-inline-start-color:#444662;border-radius:0;box-shadow:none;color:#e3e7ff;
}
main[data-rhythm-demo-home] > header [data-rhythm-demo-options]::before{box-shadow:none;}
main[data-rhythm-demo-home] > header [data-rhythm-play-mode-toggle]>span:first-child{
 border:1px solid #8d96b9;background:#1a1d35;border-radius:1px;box-shadow:none;
}
main[data-rhythm-demo-home] > header [data-rhythm-play-mode-toggle][aria-pressed=true]>span:first-child{
 border-color:var(--mb-key);background:var(--mb-key);box-shadow:none;
}
main[data-rhythm-demo-home] [data-rhythm-song-toolbar]>:is([data-rhythm-genre-open],[data-rhythm-song-sort],[data-rhythm-song-notice-toggle]){
 background:#131629;border:1px solid transparent;border-bottom:2px solid #6e7598;border-radius:0;box-shadow:none;color:#e5e9fc;
}
main[data-rhythm-demo-home] [data-rhythm-song-toolbar]>[data-rhythm-song-notice-toggle][aria-pressed=true]{
 background:#1a2340;border-color:transparent;border-bottom-color:#a8f5ff;color:#e1faff;box-shadow:none;
}
main[data-rhythm-demo-home] [data-rhythm-song-detail] [data-rhythm-difficulty]::before{
 inset:0;z-index:-1;clip-path:polygon(0 0,calc(100% - 7px) 0,100% 7px,100% 100%,0 100%);
 border:0;border-radius:0;box-shadow:none;background:#16192d none;
 border-left:3px solid color-mix(in srgb,var(--mb-diff),#17192d 32%);
}
main[data-rhythm-demo-home] [data-rhythm-song-detail] [data-rhythm-difficulty][aria-pressed=true]:not(:disabled)::before{
 background:var(--mb-diff) none;border-color:#fff;box-shadow:inset 0 -3px #0003;
}
main[data-rhythm-demo-home] [data-rhythm-song-detail] [data-rhythm-difficulty][aria-pressed=true]:not(:disabled) :is(b,[data-rhythm-difficulty-name]){
 color:#111525;text-shadow:none;
}
main[data-rhythm-demo-home] [data-rhythm-song-detail] [data-rhythm-difficulty][aria-pressed=true]:not(:disabled)::after{
 content:none!important;
}
main[data-rhythm-demo-home] [data-rhythm-song-detail] [data-rhythm-difficulty]>b{font-variant-numeric:tabular-nums;font-weight:900;text-shadow:none;}
main[data-rhythm-demo-home] [data-rhythm-song-act] .mhg-plate{
 background:#151a30 none;border:1px solid #4d567a;border-radius:0;box-shadow:none;color:#e7ecff;
}
main[data-rhythm-demo-home] [data-rhythm-song-act] [data-rhythm-demo-start]:not(:disabled){
 border:1px solid transparent;background:none;box-shadow:none;color:#07152a;text-shadow:none;font-weight:950;
}
main[data-rhythm-demo-home] [data-rhythm-song-act] [data-rhythm-demo-start]:not(:disabled)::before{
 inset:0;clip-path:polygon(11px 0,100% 0,100% calc(100% - 11px),calc(100% - 11px) 100%,0 100%,0 11px);
 background:#87f5ff none;border-radius:0;border:0;box-shadow:inset 0 -4px #34a8c8;
}
main[data-rhythm-demo-home] [data-rhythm-song-act] [data-rhythm-demo-start]:not(:disabled)::after{
 width:14px;height:16px;background:#0d2942;border:0;transform:translateY(-50%);clip-path:polygon(0 0,100% 50%,0 100%);right:15px;
}
main[data-rhythm-demo-home] [data-rhythm-song-act] [data-rhythm-demo-start]:not(:disabled):active::before{
 inset:2px 0 0;background:#62d9ff;box-shadow:inset 0 -1px #246f9c;
}
main[data-rhythm-demo-home] :is([data-rhythm-genre-sheet],[data-rhythm-sort-sheet])>section{
 background:#181a2d none;box-shadow:none;border-color:#626c93;border-radius:2px 2px 0 0;
}
main[data-rhythm-demo-home] :is([data-rhythm-genre-option],[data-rhythm-sort-option],[data-rhythm-sort-desc]){
 background:none;border:1px solid transparent;border-bottom-color:#4a5069;border-radius:0;box-shadow:none;
}
main[data-rhythm-demo-home] :is([data-rhythm-genre-option],[data-rhythm-sort-option],[data-rhythm-sort-desc])[aria-pressed=true]{
 background:#1f3047 none;border-color:transparent;border-left:3px solid var(--mb-key);box-shadow:none;color:#ecffff;
}
main[data-rhythm-demo-home] :is([data-rhythm-genre-close],[data-rhythm-sort-close]){
 background:#232a45 none;border-radius:0;box-shadow:none;border:1px solid #677599;color:#f3f6ff;
}
main[data-rhythm-demo-home] :is(header,[data-rhythm-song-toolbar],[data-rhythm-song-detail]) button:focus-visible{outline:2px solid #fff;outline-offset:-3px;}
main[data-rhythm-demo-home] [data-rhythm-play-modes] :is([data-rhythm-play-mode-toggle],[data-rhythm-demo-ranking]){
 background:#141829;border:1px solid transparent;border-bottom-color:#757d9d;border-radius:0;box-shadow:none;color:#e3e7ff;
}
main[data-rhythm-demo-home] [data-rhythm-play-modes] [data-rhythm-play-mode-toggle][aria-pressed=true]{
 background:#203348;border-bottom:2px solid var(--mb-key);box-shadow:none;
}
@media (max-width:350px) and (orientation:portrait){
 main[data-rhythm-demo-home] > header h2.truncate{font-size:12px;letter-spacing:0;}
}

/* 縦は44px、既存の横52pxの絞り込み操作は縮めない。 */
main[data-rhythm-demo-home] [data-rhythm-song-toolbar] :is([data-rhythm-genre-open],[data-rhythm-song-sort],[data-rhythm-song-notice-toggle]){min-height:44px;}
@media (orientation:landscape){
 main[data-rhythm-demo-home] [data-rhythm-song-toolbar] :is([data-rhythm-genre-open],[data-rhythm-song-sort]){min-height:52px;}
}
main[data-rhythm-demo-home] :is([data-rhythm-genre-sheet],[data-rhythm-sort-sheet]) button:focus-visible{outline:2px solid #fff;outline-offset:-3px;}
`;
function RhythmSongSelectScreen({
  catchingUp,
  difficulty,
  dismissQuickRhythmBackground,
  dismissRhythmEventNotice,
  dismissRhythmSixLaneIntro,
  rhythmSixLaneIntroVisible,
  dismissRhythmLookIntro,
  rhythmLookIntroVisible,
  onTryRhythmLook,
  exitingQuickRun,
  handleGiveUp,
  mainHero,
  onExit,
  onOpenEventRanking,
  onOpenHelp,
  onOpenMulti = null,
  onOpenMonsterSlots,
  onOpenOptions,
  onOpenRanking,
  onPlaySong,
  onListenSong = null,
  onListenOptions = null,
  onToggleRhythmSetting,
  quickClearCounts,
  quickRhythmBackgroundVisible,
  quickRunDetailOpen,
  quickRunFinishReasonText,
  quickRunPendingRewards,
  quickRunProgress,
  quickRunResumable,
  quickRunStartError,
  quickRunStopConfirm,
  repeatTemplateForNewRun,
  resultProcessing,
  resumeQuickRunFromRhythm,
  returnToBackgroundRun,
  returnToHome,
  rhythmBackgroundRun,
  rhythmBestRecords,
  rhythmSettings,
  rhythmEventNotice,
  rhythmSelectView,
  rhythmSelectedDifficultyId,
  rhythmSelectedSongId,
  rhythmSongListScrollRef,
  runStage,
  runStageRef,
  saveRhythmSelectView,
  setQuickRunDetailOpen,
  setQuickRunStartError,
  setQuickRunStopConfirm,
  setRhythmSelectedDifficultyId,
  setRhythmSelectedSongId,
  spotClass,
  startQuickRunFromRhythm,
  wave,
  monsterSlots = [],
  raidChallenge = null,
  debugAll = false
}) {
  if (debugAll) {
    quickRunProgress = null;
    raidChallenge = null;
    rhythmEventNotice = null;
    quickRhythmBackgroundVisible = false;
    rhythmSixLaneIntroVisible = false;
    rhythmLookIntroVisible = false;
    exitingQuickRun = false;
  }
  const [debugSongFilter, setDebugSongFilter] = useState('all');
  const songs = debugAll ? rhythmDebugSelectSongs(debugSongFilter) : rhythmDemoSongs(RHYTHM_SONGS);
  const difficulties = debugAll ? RHYTHM_PLAY_DIFFICULTIES : rhythmDemoDifficultyList(RHYTHM_PLAY_DIFFICULTIES);
  const eventSongTitles = rhythmEventNotice ? rhythmEventDivisions(rhythmEventNotice, RHYTHM_SONGS).filter(division => division.songId).map(division => division.lockedText || rhythmSongFullName(division.song) || division.songId) : [];
  const beatPointReleased = !debugAll && RELEASE_FLAGS.rhythmEventPoints === true;
  const beatPointEvent = beatPointReleased ? rhythmLimitedEventAt(Date.now()) : null;
  const beatPointTargetSong = !!beatPointEvent && rhythmEventHasSong(beatPointEvent, rhythmSelectedSongId);
  const beatPointCampaign = beatPointReleased && !beatPointEvent ? rhythmEventPointCampaignAt(Date.now()) : null;
  const eventLoopCampaign = beatPointEvent ? rhythmLoopCampaignAt(Date.now()) : null;
  const beatPointEventEndText = beatPointEvent ? rhythmEventJstText(beatPointEvent.displayEndAt ? Date.parse(beatPointEvent.displayEndAt) : Date.parse(beatPointEvent.endAt) - 60000) : '';
  const beatPointSideCard = beatPointCampaign ? React.createElement("div", {
    "data-rhythm-beat-band-landscape": true,
    "data-rhythm-beat-point-campaign-side": true,
    className: "rounded-xl border border-amber-300/40 bg-amber-500/10 px-1.5 py-1 text-left text-[10px] font-black leading-tight text-amber-100"
  }, React.createElement("span", {
    className: "block rounded-full bg-amber-400 px-1 text-[10px] leading-4 text-slate-950"
  }, "ビートP ×", beatPointCampaign.boost), React.createElement("span", {
    className: "mt-0.5 block"
  }, "キャンペーン中"), Number(beatPointCampaign.loopBoost) > 0 && React.createElement("span", {
    className: "block"
  }, "周回 ", beatPointCampaign.loopBoost, "倍"), React.createElement("span", {
    className: "block text-amber-200/80"
  }, "〜", rhythmEventJstText(Date.parse(beatPointCampaign.displayEndAt || beatPointCampaign.endAt)))) : beatPointEvent ? React.createElement("div", {
    "data-rhythm-beat-band-landscape": true,
    "data-rhythm-beat-point-active-side": true,
    className: "rounded-xl border border-violet-400/30 bg-violet-950/25 px-1.5 py-1 text-left text-[10px] font-black leading-tight text-violet-100"
  }, React.createElement("span", {
    style: JA_WRAP_STYLE,
    className: "block text-violet-50"
  }, jaWrap('ビートP獲得期間中')), eventLoopCampaign && React.createElement("span", {
    className: "block text-amber-200"
  }, "周回 ", eventLoopCampaign.loopBoost, "倍"), React.createElement("span", {
    "data-rhythm-beat-point-event-end": true,
    className: "block text-violet-200/80"
  }, "〜", beatPointEventEndText), React.createElement("span", {
    style: JA_WRAP_STYLE,
    className: "mt-0.5 block text-violet-200/80"
  }, beatPointTargetSong ? jaWrap(`選択中のイベント対象曲は${rhythmEventTargetPointLabel(beatPointEvent)}`) : jaWrap('公開曲なら獲得できます'))) : null;
  const [beatPointBalance, setBeatPointBalance] = React.useState(null);
  const [eventNoticeOpen, setEventNoticeOpen] = React.useState(false);
  React.useEffect(() => {
    if (!beatPointReleased) return undefined;
    let alive = true;
    loadRhythmEventPoints().then(value => {
      if (alive) setBeatPointBalance(value);
    }).catch(() => {});
    return () => {
      alive = false;
    };
  }, [beatPointReleased]);
  const ownedSongs = useRhythmOwnedSongs();
  const buySong = async song => {
    const r = await rhythmSongBuy(song.songId);
    if (r && typeof r.eventPoints === 'number') setBeatPointBalance(r.eventPoints);
    return r;
  };
  const quickRunBandLabel = quickRunProgress ? quickRunProgress.finished ? `${quickRunFinishReasonText(quickRunProgress.reason)}（タップで結果へ）` : `WAVE ${wave}/10 ・ ${quickRunProgress.loops}周目${catchingUp ? ' ・ 追いつき中' : ''}` : '';
  const quickRunBandButton = quickRunProgress ? React.createElement("button", {
    type: "button",
    "data-quick-run-band": true,
    onClick: () => setQuickRunDetailOpen(open => !open),
    "aria-expanded": quickRunDetailOpen,
    "aria-label": "クイック周回の進捗",
    className: "flex min-h-[30px] w-full items-center gap-2 px-3 py-0.5 text-left active:scale-[.995]"
  }, React.createElement("span", {
    className: `shrink-0 text-[10px] font-black ${quickRunProgress.finished ? 'text-amber-200' : 'text-fuchsia-200'}`
  }, quickRunProgress.finished ? '⏹' : '⚔'), React.createElement("span", {
    className: "min-w-0 flex-1 truncate text-[10px] font-black text-slate-200"
  }, quickRunBandLabel), React.createElement("span", {
    className: "shrink-0 text-[9px] font-black text-slate-400"
  }, quickRunDetailOpen ? '▲' : '▼')) : null;
  const quickRunStartNode = !debugAll && !quickRunProgress && !runStage ? repeatTemplateForNewRun() ? React.createElement("button", {
    style: JA_WRAP_STYLE,
    type: "button",
    "data-quick-run-start-button": true,
    onClick: () => {
      if (!startQuickRunFromRhythm()) setQuickRunStartError(true);
    },
    className: "flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg border border-fuchsia-400/40 px-2 text-[10px] font-black text-fuchsia-200 active:scale-[.98]"
  }, jaWrap('裏でクイックの∞周回を始める')) : React.createElement("details", {
    "data-quick-run-start-hint": true,
    className: "group px-1 py-0.5 text-[10px] leading-relaxed text-slate-500"
  }, React.createElement("summary", {
    className: "flex min-h-[32px] cursor-pointer list-none items-center gap-1 font-black text-slate-400 [&::-webkit-details-marker]:hidden"
  }, React.createElement("span", {
    style: JA_WRAP_STYLE,
    className: "min-w-0 flex-1 truncate"
  }, jaWrap('裏でクイックの∞周回を回すには？')), React.createElement("span", {
    "aria-hidden": "true",
    className: "shrink-0 text-slate-500 group-open:rotate-180"
  }, "▾")), React.createElement("p", {
    className: "pb-1",
    style: JA_WRAP_STYLE
  }, jaWrap('クイックで1度∞周回を始めるか、M/B管理の「AUTO設定 → モンヒロビート中に回すクイック周回」で勇者モン・配置距離・難易度を決めてください。'))) : null;
  const selectNoticeShort = useRhythmShortPortrait();
  const selectNoticesOpen = rhythmSelectNoticeOpen(normalizeRhythmSelectView(rhythmSelectView), rhythmPlayedSongCount(rhythmBestRecords), selectNoticeShort);
  const quickRunStartRowVisible = !debugAll && !quickRunProgress && !runStage;
  const foldedNoticeCount = selectNoticesOpen ? 0 : [!!rhythmEventNotice, !!rhythmSixLaneIntroVisible, !!rhythmLookIntroVisible, !!quickRhythmBackgroundVisible].filter(Boolean).length;
  return React.createElement(React.Fragment, null, !debugAll && React.createElement("style", {
    "data-rhythm-solo-picker-skin": true
  }, RHYTHM_SOLO_PICKER_CSS), React.createElement("main", {
    "data-rhythm-demo-home": debugAll ? undefined : true,
    "data-rhythm-debug-select": debugAll ? true : undefined,
    className: "relative flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-slate-950 text-white"
  }, exitingQuickRun && React.createElement("div", {
    "data-rhythm-exiting-run": true,
    role: "status",
    "aria-live": "polite",
    className: "absolute inset-0 z-[90000] flex items-center justify-center bg-slate-950/60 px-6 text-center"
  }, React.createElement("b", {
    className: "text-sm font-black text-amber-200"
  }, "周回を終えています…")), React.createElement("header", {
    className: "z-10 flex shrink-0 items-center gap-1 border-b border-cyan-400/15 bg-slate-950/95 px-2 max-[359px]:px-1.5 py-1",
    style: {
      paddingTop: 'calc(0.25rem + var(--mh-sa-top))'
    }
  }, React.createElement("button", {
    "data-rhythm-song-select-back": true,
    type: "button",
    "aria-label": debugAll ? 'モンヒロビートのデバッグへ戻る' : 'モード選びへ戻る',
    title: debugAll ? 'デバッグへ戻る' : 'モード選びへ戻る',
    onClick: onExit,
    className: "flex min-h-[44px] min-w-[44px] shrink-0 items-center gap-0.5 px-1 text-slate-300"
  }, React.createElement(ArrowLeft, {
    size: 20
  }), React.createElement("span", {
    className: "whitespace-nowrap text-[11px] font-black max-[499px]:hidden"
  }, debugAll ? 'デバッグへ戻る' : 'モード選びへ戻る')), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("small", {
    className: "flex items-center gap-1.5 text-[10px] font-black leading-none text-fuchsia-300 empty:hidden"
  }, (debugAll || !(typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.rhythmGrandOpen === true)) && React.createElement("span", {
    "data-rhythm-demo-badge": true,
    "data-rhythm-debug-select-badge": debugAll ? true : undefined,
    className: "rounded-full border border-amber-300/60 bg-amber-500/15 px-1.5 py-px text-[10px] tracking-normal text-amber-200"
  }, debugAll ? '記録しない' : '体験版')), React.createElement("h2", {
    className: "truncate text-base font-black leading-tight text-white"
  }, "曲選び"), beatPointReleased && Number.isFinite(beatPointBalance) && React.createElement("small", {
    "data-rhythm-beat-point-balance": true,
    "aria-label": `所持ビートP ${beatPointBalance.toLocaleString()}`,
    className: "block truncate text-[11px] font-black leading-tight tabular-nums text-violet-100"
  }, beatPointBalance.toLocaleString(), " ", React.createElement("span", {
    className: "text-[10px] text-violet-300/80"
  }, "ビートP"))), quickRunProgress && React.createElement("div", {
    "data-quick-run-progress-header": true,
    className: "min-w-0 max-w-[260px] flex-1 rounded-lg border border-fuchsia-400/30 bg-slate-900/70"
  }, quickRunBandButton), quickRunStartNode && React.createElement("div", {
    "data-quick-run-start-header": true,
    className: "min-w-0 max-w-[260px] flex-1"
  }, quickRunStartNode), React.createElement("div", {
    "data-rhythm-header-play-modes": true,
    className: "flex shrink-0 gap-1 landscape:hidden"
  }, RHYTHM_SELECT_PLAY_MODES.map(([key, icon, name, on]) => {
    const active = !!(rhythmSettings && rhythmSettings[key]);
    return React.createElement("button", {
      key: key,
      type: "button",
      "data-rhythm-play-mode-toggle": key,
      "data-rhythm-play-mode-place": "header",
      "aria-pressed": active,
      "aria-label": `${name} ${active ? 'ON' : 'OFF'}`,
      title: name,
      onClick: () => onToggleRhythmSetting && onToggleRhythmSetting(key),
      "data-rhythm-play-mode-lamp": active ? 'on' : 'off',
      className: `flex min-h-[44px] min-w-[44px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl border px-1.5 leading-none ${active ? 'translate-y-px border-amber-200 bg-slate-800 text-white' : 'border-white/15 bg-slate-900/80 text-slate-300'}`
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: `block h-3 w-3 rounded-full ${active ? 'bg-amber-300 shadow-[inset_0_0_0_1px_#a16207,0_0_6px_1px_rgba(253,224,71,.6)]' : 'bg-slate-950 shadow-[inset_0_0_0_2px_#55618a]'}`
    }), React.createElement("span", {
      className: "text-[11px] font-black leading-none"
    }, name === 'ミラー譜面' ? 'ミラー' : name));
  })), React.createElement(RhythmOrientationButton, null), React.createElement("button", {
    "data-rhythm-demo-options": true,
    "aria-label": "オプション",
    title: "オプション",
    onClick: onOpenOptions,
    className: `flex min-h-[44px] min-w-[44px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl border border-white/15 bg-slate-900/80 px-1 leading-none text-slate-200${spotClass('options')}`
  }, React.createElement("span", {
    className: "text-[11px] font-black leading-none"
  }, "設定"))), debugAll && (() => {
    const protoCount = rhythmDebugSelectRowCount('proto'),
      allCount = rhythmDebugSelectRowCount('all');
    return React.createElement("div", {
      "data-rhythm-debug-song-filter": true,
      role: "radiogroup",
      "aria-label": "並べる曲",
      className: "grid shrink-0 grid-cols-2 gap-1.5 border-b border-amber-400/30 bg-amber-950/30 px-2 py-1.5"
    }, [['all', `全ての曲(${allCount})`], ['proto', `🧪 試作だけ(${protoCount})`]].map(([id, label]) => {
      const on = debugSongFilter === id;
      return React.createElement("button", {
        key: id,
        type: "button",
        role: "radio",
        "aria-checked": on,
        "data-rhythm-debug-song-filter-option": id,
        onClick: () => setDebugSongFilter(id),
        className: `min-h-[44px] rounded-xl border px-2 text-[12px] font-black leading-tight ${on ? 'border-amber-300 bg-amber-500/80 text-slate-950' : 'border-white/15 bg-slate-900/80 text-amber-100'}`
      }, label);
    }));
  })(), raidChallenge && React.createElement("div", {
    style: JA_WRAP_STYLE,
    "data-raid-challenge-banner": true,
    role: "status",
    className: "shrink-0 border-b border-orange-300/40 bg-orange-950/80 px-3 py-1.5 text-center text-[10px] font-black leading-snug text-orange-100"
  }, raidChallenge.icon || '🎃', " レイドバトル「", raidChallenge.tierName, jaWrap('」に挑戦中。好きな曲と難易度を選んで、最後まで遊んでください。スコアがダメージになります(決定すると挑戦回数を1回使います)')), quickRunProgress && React.createElement("div", {
    "data-quick-run-progress": true,
    className: "shrink-0 border-b border-fuchsia-400/20 bg-slate-900/80"
  }, React.createElement("div", {
    "data-quick-run-band-portrait": true
  }, quickRunBandButton), quickRunDetailOpen && React.createElement("div", {
    "data-quick-run-progress-detail": true,
    className: "border-t border-white/10 px-3 py-2"
  }, React.createElement("dl", {
    className: "grid grid-cols-2 gap-x-3 gap-y-1 text-[10px]"
  }, React.createElement("div", {
    className: "flex justify-between gap-2"
  }, React.createElement("dt", {
    className: "text-slate-400"
  }, "周回数"), React.createElement("dd", {
    className: "font-black text-white"
  }, quickRunProgress.loops, "周")), React.createElement("div", {
    className: "flex justify-between gap-2"
  }, React.createElement("dt", {
    className: "text-slate-400"
  }, "難易度"), React.createElement("dd", {
    className: "font-black text-white"
  }, quickDifficultySetting(difficulty)?.label || difficulty)), (() => {
    const pending = quickRunPendingRewards();
    return React.createElement(React.Fragment, null, React.createElement("div", {
      className: "flex justify-between gap-2"
    }, React.createElement("dt", {
      className: "text-slate-400"
    }, "経験値"), React.createElement("dd", {
      className: "font-black text-cyan-200"
    }, "+", Math.floor(quickRunProgress.xp + pending.xp).toLocaleString())), React.createElement("div", {
      className: "flex justify-between gap-2"
    }, React.createElement("dt", {
      className: "text-slate-400"
    }, "ダイヤ"), React.createElement("dd", {
      className: "font-black text-amber-200"
    }, "+", Math.floor(quickRunProgress.gold + pending.gold).toLocaleString())), (pending.xp > 0 || pending.gold > 0) && React.createElement("div", {
      style: JA_WRAP_STYLE,
      className: "col-span-2 text-[9px] text-slate-500"
    }, jaWrap('うち今の周のぶん（経験値 +'), Math.floor(pending.xp).toLocaleString(), " ／ ダイヤ +", Math.floor(pending.gold).toLocaleString(), jaWrap('）は、この周が終わったときに入ります（負けても、途中でやめても、ここまでのぶんは入ります）。')));
  })(), React.createElement("div", {
    className: "col-span-2 flex justify-between gap-2"
  }, React.createElement("dt", {
    className: "text-slate-400"
  }, "勇者モン"), React.createElement("dd", {
    className: "truncate font-black text-white"
  }, mainHero?.masuName || mainHero?.name || '—'))), React.createElement("p", {
    style: JA_WRAP_STYLE,
    className: "mt-1 text-[9px] leading-relaxed text-slate-400"
  }, quickRunProgress.finished ? quickRunResumable ? jaWrap(`${quickRunFinishReasonText(quickRunProgress.reason)}。下の「再開する」で続きから回せます。`) : jaWrap(`${quickRunFinishReasonText(quickRunProgress.reason)}。続きはないので、始めるときは1周目からになります。バトルへ戻ると結果を見られます。`) : catchingUp ? jaWrap('演奏で止まっていたぶんを取り戻しています。しばらく速く進みます（バトルへ戻ると通常の速さに戻ります）。') : rhythmPlayRunLoopsAllowed(difficulty, quickClearCounts) ? jaWrap('ここにいるあいだも周回は進みます。演奏中は止まりますが、曲を最後まで演奏すると、その曲の長さぶんの周回がクリア扱いで入ります（2分台までは4周・3分台は6周…）。イベント開催中は、その対象曲だけ3倍（2分台6周・3分台9周）になります。') : jaWrap('ここにいるあいだも周回は進みます。演奏中は止まり、そのぶんは曲のあとに速く進んで取り戻します。この難易度をクイックで1度クリアすると、演奏したぶんがそのまま周回クリアとして入るようになります。')), quickRunProgress.finished && quickRunResumable && React.createElement("button", {
    type: "button",
    "data-quick-run-resume": true,
    onClick: () => {
      resumeQuickRunFromRhythm();
    },
    className: "mt-2 min-h-[44px] w-full rounded-xl border border-emerald-300/60 bg-emerald-800/70 text-[11px] font-black text-emerald-50 active:scale-[.98]"
  }, "▶ 周回を再開する"), quickRunProgress.finished && !quickRunResumable && repeatTemplateForNewRun() && React.createElement("button", {
    style: JA_WRAP_STYLE,
    type: "button",
    "data-quick-run-restart": true,
    disabled: resultProcessing,
    onClick: () => {
      if (!startQuickRunFromRhythm()) setQuickRunStartError(true);
    },
    className: "mt-2 min-h-[44px] w-full rounded-xl border border-fuchsia-300/60 bg-fuchsia-800/70 text-[11px] font-black text-fuchsia-50 active:scale-[.98] disabled:opacity-50"
  }, resultProcessing ? '結果を記録しています…' : jaWrap('⚔ 1周目から新しく始める')), quickRunStartError && React.createElement("p", {
    style: JA_WRAP_STYLE,
    className: "mt-1 text-[9px] font-black text-red-300"
  }, jaWrap('いま周回を始められませんでした。編成のモンスターが見当たらないか、難易度がまだ解放されていません。')), React.createElement("button", {
    style: JA_WRAP_STYLE,
    type: "button",
    "data-quick-run-progress-back": true,
    onClick: () => {
      if (runStageRef.current) returnToBackgroundRun();
    },
    className: "mt-2 min-h-[44px] w-full rounded-xl border border-fuchsia-300/60 bg-fuchsia-800/70 text-[11px] font-black text-fuchsia-50 active:scale-[.98]"
  }, quickRunProgress.finished && !quickRunResumable ? jaWrap('⚔ バトルへ戻って結果を見る') : '⚔ バトルへ戻る'), !quickRunProgress.finished && quickRunResumable && (quickRunStopConfirm ? React.createElement("div", {
    "data-quick-run-stop-confirm": true,
    className: "mt-2 rounded-xl border border-amber-400/50 bg-amber-950/30 p-2"
  }, React.createElement("p", {
    style: JA_WRAP_STYLE,
    className: "text-[9px] leading-relaxed text-amber-100"
  }, jaWrap('周回をやめますか？ いまの周もここで終わり、クリアしたWAVEぶんの報酬が入ります。')), React.createElement("div", {
    className: "mt-1.5 grid grid-cols-2 gap-2"
  }, React.createElement("button", {
    type: "button",
    onClick: () => setQuickRunStopConfirm(false),
    className: "min-h-[44px] rounded-lg border border-white/20 text-[10px] font-black text-slate-300 active:scale-[.98]"
  }, "続ける"), React.createElement("button", {
    type: "button",
    "data-quick-run-stop-yes": true,
    onClick: () => {
      setQuickRunStopConfirm(false);
      void handleGiveUp();
    },
    className: "min-h-[44px] rounded-lg border border-amber-300/70 bg-amber-800/60 text-[10px] font-black text-amber-50 active:scale-[.98]"
  }, "周回をやめる"))) : React.createElement("button", {
    type: "button",
    "data-quick-run-stop": true,
    onClick: () => setQuickRunStopConfirm(true),
    className: "mt-1.5 min-h-[44px] w-full rounded-xl border border-white/15 text-[10px] font-black text-slate-400 active:scale-[.98]"
  }, "⏹ ここで周回をやめる")))), selectNoticesOpen && rhythmEventNotice && !eventNoticeOpen && React.createElement("div", {
    "data-rhythm-event-notice": true,
    "data-rhythm-event-notice-folded": true,
    className: "shrink-0 border-b border-fuchsia-400/20 bg-slate-950/90 px-2"
  }, React.createElement("div", {
    className: "flex items-center gap-1"
  }, React.createElement("button", {
    style: JA_WRAP_STYLE,
    type: "button",
    "data-rhythm-event-notice-toggle": true,
    "aria-expanded": "false",
    onClick: () => setEventNoticeOpen(true),
    className: "min-h-[44px] min-w-0 flex-1 text-left text-[11px] font-black leading-tight text-amber-200 active:scale-[.99]"
  }, "🏆 ", rhythmEventNotice.kind === 'limited' ? React.createElement(React.Fragment, null, jaWrap(rhythmEventNotice.name), " 開催中！") : jaWrap('今週の対象曲'), React.createElement("span", {
    className: "ml-1 text-[10px] text-fuchsia-200"
  }, "▼ 開く")), React.createElement("button", {
    type: "button",
    "data-rhythm-event-notice-close": true,
    onClick: dismissRhythmEventNotice,
    "aria-label": "この案内を閉じる",
    className: "min-h-[44px] min-w-[44px] shrink-0 rounded-lg text-slate-400 font-black"
  }, "×"))), selectNoticesOpen && rhythmEventNotice && eventNoticeOpen && React.createElement("div", {
    "data-rhythm-event-notice": true,
    "data-rhythm-event-notice-open-body": true,
    className: "shrink-0 border-b border-fuchsia-400/20 bg-slate-950/90 px-2 py-1"
  }, React.createElement("div", {
    className: "flex items-start gap-1"
  }, React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("button", {
    type: "button",
    "data-rhythm-event-notice-toggle": true,
    "aria-expanded": "true",
    onClick: () => setEventNoticeOpen(false),
    className: "min-h-[44px] w-full rounded-lg text-left text-[10px] font-black text-fuchsia-200 active:scale-[.99]"
  }, "▲ たたむ"), React.createElement(AssistantBubble, {
    scene: "rhythmWeeklyEvent",
    condition: rhythmEventNotice.kind === 'limited' ? 'limited' : null,
    compact: true
  }), React.createElement(RhythmEventBanner, {
    event: rhythmEventNotice,
    className: "mt-1"
  }), rhythmEventNotice.kind === 'limited' && React.createElement("p", {
    className: "mt-1 truncate text-[10px] font-black text-amber-200"
  }, "🏆 ", rhythmEventNotice.name, " 開催中！"), React.createElement("p", {
    className: "mt-1 text-[10px] font-black leading-tight text-fuchsia-100"
  }, rhythmEventSongsLabel(rhythmEventNotice), "：", eventSongTitles.join(' ／ ')), React.createElement("button", {
    style: JA_WRAP_STYLE,
    type: "button",
    "data-rhythm-event-notice-open": true,
    onClick: onOpenEventRanking,
    className: "mt-1 min-h-[44px] w-full rounded-xl border border-fuchsia-400/40 px-2 text-[10px] font-black text-fuchsia-200 active:scale-[.98]"
  }, "🏆 ", rhythmEventNotice.kind === 'limited' ? jaWrap('イベントランキングを見る') : '週間ランキングを見る')), React.createElement("button", {
    type: "button",
    "data-rhythm-event-notice-close": true,
    onClick: dismissRhythmEventNotice,
    "aria-label": "この案内を閉じる",
    className: "min-h-[44px] min-w-[44px] shrink-0 rounded-lg text-slate-400 font-black"
  }, "×"))), (beatPointCampaign || beatPointEvent) && React.createElement("div", {
    "data-rhythm-beat-band-portrait": true,
    className: "shrink-0"
  }, beatPointCampaign && React.createElement("div", {
    "data-rhythm-beat-point-campaign": true,
    className: "shrink-0 flex items-center gap-2 whitespace-nowrap border-b border-amber-300/25 bg-amber-500/10 px-3 py-0.5 text-[10px] font-black leading-5 text-amber-100"
  }, React.createElement("span", {
    className: "shrink-0 rounded-full bg-amber-400 px-2 text-[10px] font-black leading-4 text-slate-950"
  }, "ビートP ×", beatPointCampaign.boost), React.createElement("span", {
    className: "flex min-w-0"
  }, React.createElement("span", {
    className: "min-w-0 truncate"
  }, beatPointCampaign.name), React.createElement("span", {
    className: "shrink-0"
  }, Number(beatPointCampaign.loopBoost) > 0 ? `・周回 ${beatPointCampaign.loopBoost}倍` : '中')), React.createElement("span", {
    className: "ml-auto shrink-0 text-amber-200/80"
  }, "〜", rhythmEventJstText(Date.parse(beatPointCampaign.displayEndAt || beatPointCampaign.endAt)))), beatPointEvent && React.createElement("div", {
    "data-rhythm-beat-point-active": true,
    "data-target-song": beatPointTargetSong ? 'true' : 'false',
    "aria-label": "ビートP獲得期間中",
    className: "shrink-0 flex items-center gap-2 whitespace-nowrap border-b border-violet-400/20 bg-violet-950/25 px-3 py-0.5 text-[10px] font-black leading-5 text-violet-100"
  }, React.createElement("span", {
    className: "shrink-0 rounded-full bg-violet-300 px-2 text-[10px] font-black leading-4 text-slate-950"
  }, "ビートP獲得中"), React.createElement("span", {
    className: "flex min-w-0"
  }, beatPointTargetSong ? React.createElement("span", {
    className: "min-w-0 truncate"
  }, "対象曲は", Number(beatPointEvent.targetPointBoost) > 0 ? Number(beatPointEvent.targetPointBoost) : 1.5, "倍") : React.createElement("span", {
    className: "min-w-0 truncate max-[359px]:hidden"
  }, "公開曲で獲得"), eventLoopCampaign && React.createElement("span", {
    className: "shrink-0 text-amber-200"
  }, React.createElement("span", {
    className: beatPointTargetSong ? '' : 'max-[359px]:hidden'
  }, "・"), "周回 ", eventLoopCampaign.loopBoost, "倍")), React.createElement("span", {
    "data-rhythm-beat-point-event-end": true,
    className: "ml-auto shrink-0 text-violet-200/80"
  }, "〜", beatPointEventEndText))), selectNoticesOpen && rhythmSixLaneIntroVisible && React.createElement("div", {
    "data-rhythm-six-lane-intro": true,
    className: "shrink-0 border-b border-cyan-400/20 bg-slate-950/90 px-2 py-1"
  }, React.createElement("div", {
    className: "flex items-start gap-1"
  }, React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement(AssistantBubble, {
    scene: "rhythmSixLaneIntro",
    compact: true
  })), React.createElement("button", {
    type: "button",
    onClick: dismissRhythmSixLaneIntro,
    "aria-label": "この案内を閉じる",
    className: "min-h-[44px] min-w-[44px] shrink-0 rounded-lg text-slate-400 font-black"
  }, "×"))), selectNoticesOpen && rhythmLookIntroVisible && React.createElement("div", {
    "data-rhythm-look-intro": true,
    className: "shrink-0 border-b border-cyan-400/20 bg-slate-950/90 px-2 py-1"
  }, React.createElement("div", {
    "data-rhythm-look-intro-landscape": true
  }, React.createElement("div", {
    className: "flex items-start gap-1"
  }, React.createElement("p", {
    style: JA_WRAP_STYLE,
    className: "min-w-0 flex-1 pt-1 text-[11px] font-black leading-snug text-cyan-100"
  }, jaWrap('✨ モンヒロビートの見た目を、もっと華やかにできるようになりました')), React.createElement("button", {
    type: "button",
    onClick: dismissRhythmLookIntro,
    "aria-label": "この案内を閉じる",
    className: "min-h-[44px] min-w-[44px] shrink-0 rounded-lg text-slate-400 font-black"
  }, "×")), React.createElement("div", {
    className: "flex gap-2 pb-1"
  }, React.createElement("button", {
    type: "button",
    onClick: () => onTryRhythmLook && onTryRhythmLook('VIVID'),
    className: "min-h-[44px] flex-1 rounded-xl bg-cyan-400 text-[12px] font-black text-slate-950"
  }, "華やかにしてみる"), React.createElement("button", {
    type: "button",
    onClick: dismissRhythmLookIntro,
    className: "min-h-[44px] flex-1 rounded-xl border border-white/20 bg-slate-900 text-[12px] font-black text-slate-200"
  }, "いまのままにする"))), React.createElement("div", {
    "data-rhythm-look-intro-portrait": true
  }, React.createElement("div", {
    className: "flex items-start gap-1"
  }, React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement(AssistantBubble, {
    scene: "rhythmLookIntro",
    compact: true
  })), React.createElement("button", {
    type: "button",
    onClick: dismissRhythmLookIntro,
    "aria-label": "この案内を閉じる",
    className: "min-h-[44px] min-w-[44px] shrink-0 rounded-lg text-slate-400 font-black"
  }, "×")), React.createElement("div", {
    className: "mt-1 flex gap-2 pb-1"
  }, React.createElement("button", {
    type: "button",
    "data-rhythm-look-intro-try": true,
    onClick: () => onTryRhythmLook && onTryRhythmLook('VIVID'),
    className: "min-h-[44px] flex-1 rounded-xl bg-cyan-400 text-[12px] font-black text-slate-950"
  }, "華やかにしてみる"), React.createElement("button", {
    type: "button",
    onClick: dismissRhythmLookIntro,
    className: "min-h-[44px] flex-1 rounded-xl border border-white/20 bg-slate-900 text-[12px] font-black text-slate-200"
  }, "いまのままにする")))), selectNoticesOpen && quickRhythmBackgroundVisible && React.createElement("div", {
    "data-quick-rhythm-background": true,
    className: "shrink-0 border-b border-fuchsia-400/20 bg-slate-950/90 px-2 py-1"
  }, React.createElement("div", {
    className: "flex items-start gap-1"
  }, React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement(AssistantBubble, {
    scene: "quickRhythmBackground",
    compact: true
  })), React.createElement("button", {
    type: "button",
    onClick: dismissQuickRhythmBackground,
    "aria-label": "この案内を閉じる",
    className: "min-h-[44px] min-w-[44px] shrink-0 rounded-lg text-slate-400 font-black"
  }, "×"))), selectNoticesOpen && quickRunStartRowVisible && React.createElement("div", {
    "data-quick-run-start": true,
    "data-quick-run-start-portrait": true,
    className: "shrink-0 border-b border-white/10 bg-slate-900/40 px-3 py-1"
  }, quickRunStartNode, quickRunStartError && React.createElement("p", {
    style: JA_WRAP_STYLE,
    className: "mt-1 text-[9px] font-black text-red-300"
  }, jaWrap('いま周回を始められませんでした。編成のモンスターが見当たらないか、難易度がまだ解放されていません。'))), React.createElement(RhythmSongSelect, {
    soloPanel: !debugAll,
    squeezeWide: true,
    songs: songs,
    difficulties: difficulties,
    bestRecords: rhythmBestRecords,
    songId: rhythmSelectedSongId,
    difficultyId: rhythmSelectedDifficultyId,
    onSongId: setRhythmSelectedSongId,
    onDifficultyId: setRhythmSelectedDifficultyId,
    spotClass: spotClass,
    onPlay: onPlaySong,
    onListen: debugAll || raidChallenge ? null : onListenSong,
    onListenOptions: debugAll || raidChallenge ? null : onListenOptions,
    notice: debugAll ? null : React.createElement(AssistantBubble, {
      scene: "rhythmHome",
      compact: true
    }),
    unlockAll: debugAll,
    playLabel: debugAll ? '決定(記録しない)' : undefined,
    songLock: debugAll ? null : {
      owned: ownedSongs,
      balance: beatPointBalance,
      onBuy: buySong
    },
    noticeHidden: foldedNoticeCount,
    toolbarExtra: beatPointSideCard,
    view: rhythmSelectView,
    onView: saveRhythmSelectView,
    listScrollTop: rhythmSongListScrollRef ? rhythmSongListScrollRef.current : null,
    onListScrollTop: top => {
      if (rhythmSongListScrollRef) rhythmSongListScrollRef.current = top;
    },
    actionExtra: debugAll ? null : song => React.createElement("button", {
      type: "button",
      "data-rhythm-demo-ranking": true,
      "data-rhythm-ranking-place": "action",
      onClick: () => onOpenRanking(song),
      "aria-label": "この曲の全国ランキング",
      title: "全国ランキング",
      className: "mhg-plate thin min-h-[50px]",
      style: {
        width: 50,
        padding: 0
      }
    }, React.createElement("span", null, "順位")),
    footer: song => React.createElement(React.Fragment, null, React.createElement("div", {
      "data-rhythm-play-modes": true,
      className: `hidden ${debugAll ? 'grid-cols-2' : 'grid-cols-3'} gap-1.5 landscape:grid`
    }, RHYTHM_SELECT_PLAY_MODES.map(([key, icon, name, on]) => {
      const active = !!(rhythmSettings && rhythmSettings[key]);
      return React.createElement("button", {
        key: key,
        type: "button",
        "data-rhythm-play-mode-toggle": key,
        "aria-pressed": active,
        "aria-label": `${name} ${active ? 'ON' : 'OFF'}`,
        title: name,
        onClick: () => onToggleRhythmSetting && onToggleRhythmSetting(key),
        "data-rhythm-play-mode-lamp": active ? 'on' : 'off',
        className: `flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-xl border px-1 text-[11px] font-black leading-tight ${active ? 'translate-y-px border-amber-200 bg-slate-800 text-white' : 'border-white/15 bg-slate-900/80 text-slate-300'}`
      }, React.createElement("span", {
        "aria-hidden": "true",
        className: `block h-3 w-3 shrink-0 rounded-full ${active ? 'bg-amber-300 shadow-[inset_0_0_0_1px_#a16207,0_0_6px_1px_rgba(253,224,71,.6)]' : 'bg-slate-950 shadow-[inset_0_0_0_2px_#55618a]'}`
      }), React.createElement("span", {
        className: "whitespace-nowrap"
      }, name === 'ミラー譜面' ? 'ミラー' : name));
    }), !debugAll && React.createElement("button", {
      "data-rhythm-demo-ranking": true,
      onClick: () => onOpenRanking(song),
      "aria-label": "この曲の全国ランキング",
      title: "全国ランキング",
      className: "mhg-plate thin min-h-[44px]",
      style: {
        padding: 0
      }
    }, React.createElement("span", null, "順位"))), rhythmSettings && rhythmSettings.assistMode && React.createElement("p", {
      style: JA_WRAP_STYLE,
      "data-rhythm-assist-note": true,
      className: "mt-1 text-[9px] font-bold leading-snug text-emerald-200"
    }, jaWrap('アシストON：フリックはタップで取れて、コンボをガードが守ります。スコアは8割で、自己ベスト・ランキングには残りません。')))
  })));
}
const rhythmNoteDexHelpRow = entry => {
  const category = typeof helpCategoryById === 'function' ? helpCategoryById('rhythm') : null;
  const topic = (category && category.topics || []).find(x => x.id === (entry && entry.help && entry.help[0]));
  for (const block of topic && topic.blocks || []) {
    if (block.t !== 'kv') continue;
    for (const row of block.rows || []) if (Array.isArray(row) && String(row[0]).startsWith(entry.help[1])) return {
      label: String(row[0]),
      text: String(row[1] || '')
    };
  }
  return {
    label: entry ? entry.name : '',
    text: ''
  };
};
const rhythmNoteDexHelpText = entry => rhythmNoteDexHelpRow(entry).text;
const RHYTHM_PRACTICE_GUIDE_CSS = `/* モンヒロビートの練習台。譜面見本は実物の描画部品のまま、操作だけを区別。 */
main:is([data-rhythm-demo-help],[data-rhythm-note-dex]){
 --practice-ink:#111629;--practice-line:#505e7e;--practice-paper:#1b2340;--practice-lamp:#88f2ff;background:var(--practice-ink);
}
main:is([data-rhythm-demo-help],[data-rhythm-note-dex])>header{border-bottom:2px solid #636994;background:#1a1735;}
main[data-rhythm-demo-help] [data-rhythm-demo-practice]{
 clip-path:polygon(11px 0,100% 0,100% calc(100% - 11px),calc(100% - 11px) 100%,0 100%,0 11px);
 border-radius:0;background:var(--practice-lamp);color:#081527;box-shadow:inset 0 -4px #329dbb;
}
main[data-rhythm-demo-help] :is([data-rhythm-demo-note-dex],[data-rhythm-demo-help-tutorial],[data-rhythm-demo-help-list-back]){
 border-radius:0;border:1px solid var(--practice-line);background:#1b2541;color:#e6f2ff;
}
main[data-rhythm-demo-help] [data-rhythm-demo-help-tutorial]{
 border-inline:0;border-top:0;border-bottom:1px solid var(--practice-line);background:none;text-align:left;padding-inline:12px;
}
main[data-rhythm-demo-help] [data-rhythm-demo-help-group]{
 padding:.5rem .6rem .3rem;background:#192443;color:#cce1ff!important;border-bottom:2px solid #4e729e;
}
main[data-rhythm-demo-help] [data-rhythm-demo-help-open]{
 border:0;border-bottom:1px solid #455071!important;box-shadow:none;border-radius:0;
 background:#151e36!important;margin-top:0;
}
main[data-rhythm-demo-help] [data-rhythm-demo-help-open]>span:first-child{display:none;}
main[data-rhythm-note-dex] [data-rhythm-note-dex-item]{
 border-radius:0;border:0;border-left:3px solid #8899cb;background:var(--practice-paper);
}
main[data-rhythm-note-dex] [data-rhythm-note-dex-swatch]{
 display:grid;place-items:center;background:#111729;border:1px solid #7783a7;min-width:76px;min-height:60px;
}
main[data-rhythm-note-dex] [data-rhythm-note-dex-play]{
 background:#2b365a;color:#dffaff;border:0;border-radius:0;box-shadow:inset 0 -3px #151f38;align-self:end;width:auto;min-width:112px;padding-inline:15px;
}
main:is([data-rhythm-demo-help],[data-rhythm-note-dex]) button:focus-visible{
 outline:2px solid #effdff;outline-offset:-4px;
}`;
function RhythmNoteDexScreen({
  onBack,
  onPlay
}) {
  return React.createElement("main", {
    "data-rhythm-note-dex": true,
    className: "flex h-full min-h-0 flex-1 flex-col bg-slate-950 text-white"
  }, React.createElement("style", {
    "data-rhythm-practice-theme": true
  }, RHYTHM_PRACTICE_GUIDE_CSS), React.createElement("header", {
    className: "z-10 flex shrink-0 items-center gap-2 border-b border-amber-400/15 bg-slate-950/95 px-3 py-1",
    style: {
      paddingTop: 'calc(0.25rem + var(--mh-sa-top))'
    }
  }, React.createElement("button", {
    "aria-label": "戻る",
    "data-rhythm-note-dex-back": true,
    onClick: onBack,
    className: "flex min-h-[44px] items-center gap-0.5 px-2 text-slate-400"
  }, React.createElement(ArrowLeft, {
    size: 18
  }), React.createElement("span", {
    className: "whitespace-nowrap text-[11px] font-black"
  }, "戻る")), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("small", {
    className: "block text-[8px] font-black leading-none tracking-[0.2em] text-fuchsia-300"
  }, "MONBEAT"), React.createElement("h2", {
    className: "text-sm font-black leading-tight tracking-widest text-amber-200"
  }, "📒 ノーツ図鑑"))), React.createElement("div", {
    "data-rhythm-note-dex-scroll": true,
    className: "flex-1 min-h-0 overflow-y-auto mh-scroll px-3 pb-6 pt-3",
    style: {
      paddingBottom: 'calc(1.5rem + var(--mh-sa-bottom))'
    }
  }, React.createElement("p", {
    className: "text-[11px] leading-relaxed text-slate-300",
    style: JA_WRAP_STYLE
  }, jaWrap('ノーツを選ぶと、実際のプレイ画面でそのノーツが流れてきます。叩いて、判定がどう出るか試せます。記録やランキング・ビートP・ミッションには数えません。')), React.createElement("div", {
    "data-rhythm-note-dex-list": true,
    className: "mt-3 grid gap-2",
    style: {
      gridTemplateColumns: 'repeat(auto-fill,minmax(min(100%,300px),1fr))'
    }
  }, RHYTHM_NOTE_DEX.map(entry => {
    const row = rhythmNoteDexHelpRow(entry);
    return React.createElement("div", {
      key: entry.id,
      "data-rhythm-note-dex-item": entry.id,
      className: "flex flex-col gap-2 rounded-2xl border border-white/10 bg-slate-900/80 p-3"
    }, React.createElement("div", {
      className: "flex min-w-0 items-start gap-3"
    }, typeof RhythmNoteSwatch === 'function' && entry.swatch && React.createElement("span", {
      "data-rhythm-note-dex-swatch": entry.swatch,
      className: "shrink-0"
    }, React.createElement(RhythmNoteSwatch, {
      kind: entry.swatch,
      width: 64,
      height: 48
    })), React.createElement("div", {
      className: "min-w-0 flex-1"
    }, React.createElement("b", {
      "data-rhythm-note-dex-name": true,
      className: "block text-[13px] font-black text-amber-100"
    }, row.label || entry.name), row.text && React.createElement("span", {
      "data-rhythm-note-dex-text": true,
      className: "mt-1 block text-[11px] leading-relaxed text-slate-300"
    }, helpWrap(row.text)))), React.createElement("button", {
      "data-rhythm-note-dex-play": entry.id,
      onClick: () => onPlay(entry.id),
      className: "mt-auto min-h-[44px] w-full rounded-xl bg-gradient-to-r from-amber-400 to-fuchsia-500 text-[12px] font-black text-slate-950"
    }, "▶ 流して試す"));
  }))));
}
function RhythmHelpScreen({
  onBackToSongSelect,
  rhythmHelpTopicId,
  setRhythmHelpTopicId,
  startRhythmPractice,
  startRhythmTutorial,
  onOpenNoteDex
}) {
  const category = helpCategoryById('rhythm');
  const topics = category && category.topics || [];
  const topic = rhythmHelpTopicId ? topics.find(x => x.id === rhythmHelpTopicId) || null : null;
  const accent = category && category.color || '#fbbf24';
  const topicIndex = topic ? topics.findIndex(x => x.id === topic.id) : -1;
  const nextTopic = topicIndex >= 0 ? topics[topicIndex + 1] : null;
  return React.createElement("main", {
    "data-rhythm-demo-help": true,
    className: "flex h-full min-h-0 flex-1 flex-col bg-slate-950 text-white"
  }, React.createElement("style", {
    "data-rhythm-practice-theme": true
  }, RHYTHM_PRACTICE_GUIDE_CSS), React.createElement("header", {
    className: "z-10 flex shrink-0 items-center gap-2 border-b border-amber-400/15 bg-slate-950/95 px-3 py-1",
    style: {
      paddingTop: 'calc(0.25rem + var(--mh-sa-top))'
    }
  }, React.createElement("button", {
    "aria-label": "戻る",
    "data-rhythm-demo-help-back": true,
    onClick: () => {
      if (topic) setRhythmHelpTopicId(null);else onBackToSongSelect();
    },
    className: "flex min-h-[44px] items-center gap-0.5 px-2 text-slate-400"
  }, React.createElement(ArrowLeft, {
    size: 18
  }), React.createElement("span", {
    className: "whitespace-nowrap text-[11px] font-black"
  }, "戻る")), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("small", {
    className: "block text-[8px] font-black leading-none tracking-[0.2em] text-fuchsia-300"
  }, "MONBEAT"), React.createElement("h2", {
    className: "text-sm font-black leading-tight tracking-widest text-amber-200"
  }, topic ? `${topic.emoji} ${topic.title}` : '📖 遊びかた'))), React.createElement("div", {
    "data-rhythm-demo-help-scroll": true,
    className: "flex-1 min-h-0 overflow-y-auto mh-scroll px-3 pb-6 pt-3",
    style: {
      paddingBottom: 'calc(1.5rem + var(--mh-sa-bottom))'
    }
  }, React.createElement(RhythmLandscapeHint, {
    className: "mb-3"
  }), !topic && React.createElement(React.Fragment, null, React.createElement(AssistantBubble, {
    scene: "rhythmHelp"
  }), React.createElement("button", {
    "data-rhythm-demo-practice": true,
    onClick: startRhythmPractice,
    className: "mt-3 min-h-[56px] w-full rounded-2xl bg-gradient-to-r from-amber-400 to-fuchsia-500 text-sm font-black text-slate-950"
  }, "🥁 叩いて練習する"), React.createElement("p", {
    className: "mt-2 text-[10px] leading-relaxed text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap('実際のプレイ画面で、タップ・同時押し・ホールド・スライド・フリック・終点フリック・モンスターノーツを1つずつ練習します。約20秒です。スコアも自己ベストも残りません。')), onOpenNoteDex && React.createElement(React.Fragment, null, React.createElement("button", {
    "data-rhythm-demo-note-dex": true,
    onClick: onOpenNoteDex,
    className: "mt-3 min-h-[52px] w-full rounded-2xl border border-amber-300/50 bg-slate-900 text-sm font-black text-amber-100"
  }, "📒 ノーツ図鑑"), React.createElement("p", {
    className: "mt-2 text-[10px] leading-relaxed text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap('ノーツを1種類ずつ選んで、実際のプレイ画面で流して試せます。HELL の空のノーツも見られます。記録には残りません。'))), React.createElement("button", {
    style: JA_WRAP_STYLE,
    "data-rhythm-demo-help-tutorial": true,
    onClick: startRhythmTutorial,
    className: "mt-3 min-h-[52px] w-full rounded-2xl bg-gradient-to-r from-cyan-500 to-fuchsia-600 text-sm font-black text-white"
  }, jaWrap('🎓 もう1度チュートリアルを見る')), React.createElement("p", {
    className: "mt-2 text-[10px] leading-relaxed text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap('曲選びへ戻って、助手が最初から説明します。何度でも見られます。')), React.createElement("div", {
    "data-rhythm-demo-help-list": true,
    className: "mt-4 space-y-2"
  }, topics.length === 0 ? React.createElement("p", {
    className: "rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-xs text-slate-300"
  }, "説明がまだありません。") : topics.map((x, i) => React.createElement(React.Fragment, {
    key: x.id
  }, x.group && x.group !== (topics[i - 1] || {}).group && React.createElement("div", {
    "data-rhythm-demo-help-group": true,
    className: "pt-2 pb-0.5 text-[10px] font-black tracking-[0.18em]",
    style: {
      color: accent
    }
  }, x.group), React.createElement("button", {
    "data-rhythm-demo-help-open": x.id,
    onClick: () => setRhythmHelpTopicId(x.id),
    className: "flex min-h-[52px] w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left active:scale-95",
    style: {
      borderColor: `${accent}55`,
      backgroundColor: 'rgba(15,23,42,0.7)'
    }
  }, React.createElement("span", {
    className: "shrink-0 text-base leading-none"
  }, x.emoji), React.createElement("span", {
    className: "min-w-0 flex-1 text-[12px] font-black leading-tight text-white",
    style: JA_WRAP_STYLE
  }, jaWrap(x.title)), React.createElement(ChevronRight, {
    size: 16,
    className: "shrink-0 text-slate-500"
  })))))), topic && React.createElement("div", {
    "data-rhythm-demo-help-topic": topic.id,
    className: "space-y-3.5 pb-2"
  }, React.createElement("p", {
    className: "text-[10px] font-bold leading-relaxed text-cyan-200",
    style: JA_WRAP_STYLE
  }, jaWrap(topic.assistant)), renderHelpBlocks(topic.blocks, accent), React.createElement("div", {
    className: "flex gap-2 pt-1"
  }, React.createElement("button", {
    "data-rhythm-demo-help-list-back": true,
    onClick: () => setRhythmHelpTopicId(null),
    className: "min-h-[48px] flex-1 rounded-2xl border border-white/10 bg-slate-900 py-3 text-[11px] font-black text-slate-300 active:scale-95"
  }, "項目一覧へ"), nextTopic && React.createElement("button", {
    "data-rhythm-demo-help-next": true,
    onClick: () => setRhythmHelpTopicId(nextTopic.id),
    className: "min-h-[48px] flex-1 truncate rounded-2xl px-2 py-3 text-[11px] font-black text-black active:scale-95",
    style: {
      backgroundColor: accent
    }
  }, "次: ", nextTopic.title)))));
}
const RHYTHM_MONSTER_LINEUP_SKIN_CSS = `/* モンヒロビートのマスモン設定だけ。編成・能力・保存の元の処理はそのまま。 */
main[data-rhythm-demo-monsters-screen] {
  --team-floor:#0f0e1c;
  --team-board:#1a1527;
  --team-ink:#f1e9fc;
  --team-muted:#bbb1cf;
  --team-line:#534461;
  --team-hair:#3d324d;
  --team-cyan:#93eaf5;
  --team-gold:#f1c577;
  background:#0f0d1b;color:var(--team-ink);
}
main[data-rhythm-demo-monsters-screen] > header {
  background:#140f22;
  border-bottom:2px solid #665478;
  box-shadow:inset 0 -1px #9b7dbc3b;
}
main[data-rhythm-demo-monsters-screen] > header button {
  border-inline-end:1px solid #685676;
  color:var(--team-muted);
}
main[data-rhythm-demo-monsters-screen] > header h2 {
  color:var(--team-ink);font-size:18px;letter-spacing:.035em;
}
main[data-rhythm-demo-monsters-screen] > header+div {
  width:100%;max-width:1050px;margin-inline:auto;
  display:flex; flex-direction:column;gap:12px;
}
main[data-rhythm-demo-monsters-screen] > header+div > * { margin-block:0 !important; }
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slots] {
  order:-1;
  display:flex;flex-direction:column;
  background:var(--team-board);
  padding:10px 8px 8px;
  border:1px solid var(--team-line);
  border-radius:6px 6px 2px 2px;
  box-shadow:inset 0 2px #8f739b75,0 3px #080610;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slots] > div:first-child {
  align-items:center;
  margin:0 4px 8px;padding:3px 3px 8px;
  border-bottom:1px solid var(--team-line);
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slots] > div:first-child h3 {
  color:#eadcf5;font-size:14px;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-count] {
  background:#100c1c;color:#f3d499;border:1px solid #806a53;border-radius:2px;
  font-size:11px;line-height:1.35;padding:2px 6px;font-variant-numeric:tabular-nums;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slots] > ol:not([data-rhythm-monster-steps]) {
  order:1;display:grid;grid-template-columns:minmax(0,1fr);gap:5px;
  margin:0;padding:0 0 4px; align-items:start;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slots] > ol:not([data-rhythm-monster-steps]) > li {
  min-width:0;margin:0 !important;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot] {
  position:relative;color:var(--team-ink);background:#1f182d;border:0;border-radius:2px;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot]:has([data-rhythm-monster-replace]) {
  padding:6px 6px 2px 9px;
  border-left:2px solid #bc9966;
  border-bottom:1px solid #4a3b55;
  box-shadow:inset 0 1px #6b586f5c;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot]:has([data-rhythm-monster-replace]) > div:first-child {
  gap:7px;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot] > div:first-child > span:first-child,
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot-add] > span:first-child {
  border-radius:0;border:0;border-inline-end:1px solid #785e46;
  width:48px;text-align:left;padding:4px 3px 4px 0;
  color:#f1d39c;font-size:11px;line-height:1.18;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot] > div:first-child > span:first-child > span,
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot-add] > span:first-child > span {
  margin-top:3px;color:#d2b591;font-size:10px;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot] > div:first-child > div:nth-child(2) {
  width:64px;height:61px;overflow:hidden;
  background:linear-gradient(140deg,#352845 0 20%,#241b36 20% 74%,#322641 74%);
  border-radius:2px;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot] > div:first-child > div:nth-child(3) {
  min-width:0;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot] > div:first-child b {
  color:var(--team-ink);font-size:15px;line-height:1.18;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot] > div:first-child small {
  margin-top:3px;color:var(--team-muted);
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot-ability] {
  border-radius:0;border-width:0 0 0 2px;margin:5px 0 0;
  padding:3px 6px;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot]:has([data-rhythm-monster-replace]) > div:last-child {
  margin-top:1px;gap:4px;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot]:has([data-rhythm-monster-replace]) > div:last-child > button {
  border-radius:0;border-color:transparent;
  min-height:44px;
  background:transparent;box-shadow:none;color:#ddd2eb;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot]:has([data-rhythm-monster-replace]) > div:last-child > button:disabled { opacity:.45; }
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot]:has([data-rhythm-monster-replace]) > div:last-child > [data-rhythm-monster-replace] {
  border-bottom-color:#7288a9;color:#b9e7f4;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot]:has([data-rhythm-monster-replace]) > div:last-child > [data-rhythm-monster-remove] {
  color:#e3b9c8;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot-add] {
  isolation:isolate;position:relative;
  min-height:49px;padding:4px 8px;gap:8px; border-radius:0;border:1px solid transparent;
  background:transparent;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot-add]:not(:disabled)::before {
  content:"";position:absolute;inset:0;pointer-events:none;z-index:-1;
  clip-path:polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,0 100%);
  background:#233850;border-left:3px solid var(--team-cyan);
  box-shadow:inset 0 -2px #516e90;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot-add]:not(:disabled)>span:last-child { color:#d9f9ff; }
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot-add]:disabled { border-top-color:#493c56; }
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot-add]:disabled > span:last-child { color:var(--team-muted); }
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-message] {
  order:2;margin:2px 4px 0;padding-left:5px;
  border-left:2px solid var(--team-cyan);color:#c3e8ee;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-steps] {
  order:3;
  margin-top:7px;
  gap:0;
  color:#e6d9f0;
  padding-block:4px 0;
  border-top:1px solid var(--team-hair);
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-steps] > li {
  border:0;border-start-start-radius:0;border-end-start-radius:0;
  border-inline-end:1px solid var(--team-hair);
  background:transparent;padding:2px 4px 5px;line-height:1.33;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-steps] > li:last-child {
  border-inline-end:0;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-steps] > li > span {
  font-size:0; height:13px; margin-bottom:2px;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-steps] > li > span::before {
  content:"";display:inline-block;border-color:#b2a3c6;border-style:solid;
  width:10px;height:10px;vertical-align:top;border-width:1px;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-steps] > li:nth-child(2) > span::before {
  border-color:var(--team-gold);transform:rotate(45deg);width:8px;height:8px;margin-top:1px;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-steps] > li:nth-child(3) > span::before {
  width:12px;height:7px;border-top:0;border-right:0;transform:rotate(-45deg);border-color:#9bcad1;margin-top:2px;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slots] > p:not([data-rhythm-monster-message]) {
  order:4;margin:4px 4px 0;color:var(--team-muted);line-height:1.45;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-guide] details {
  border-radius:1px;border-color:#59486b;background:#1a1527;padding:4px 9px;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-guide] summary {
  color:#ede4f4;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-guide] summary > span {
  color:#bbabc8;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-ability] {
  border-radius:2px;border-width:0 0 0 2px;
}
/* 候補はジャケット一覧のように高さの揃った横レール。範囲は同じ画面の窓だけ。 */
main[data-rhythm-demo-monsters-screen] [role=dialog]:has([data-rhythm-monster-picker]) {
  background-color:#090712de !important;
}
main[data-rhythm-demo-monsters-screen] [role=dialog]:has([data-rhythm-monster-picker]) > div {
  display:flex;flex-direction:column;min-height:0;max-height:100%;
  border:1px solid #79668b;border-radius:7px 7px 2px 2px;background:#171324;
  padding:10px 10px 5px;
  box-shadow:inset 0 2px #9682a8,0 8px 28px #0706109c;
}
main[data-rhythm-demo-monsters-screen] [role=dialog]:has([data-rhythm-monster-picker]) h3 {
  flex:none;
  border-bottom:1px solid #5d4b70;padding:3px 3px 7px;text-align:left;
  color:#f2e8f8;
}
main[data-rhythm-demo-monsters-screen] [role=dialog]:has([data-rhythm-monster-picker]) h3 + p {
  flex:none;text-align:left;color:#d8c29d;padding:0 3px 0 3px;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] {
  overflow:auto;overscroll-behavior:contain;min-height:0;flex:auto;margin-top:9px;
  max-height:min(58vh,490px);
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] > li {
  margin:0 !important;
  min-width:0;border-bottom:1px solid #453c54;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] > li > button {
  display:grid; grid-template-columns:50px minmax(0,1fr);grid-template-rows:auto auto;
  gap:2px 8px;width:100%;min-height:54px;padding:4px 5px;
  background:#1c182c;color:#f1e7fa;border-color:transparent;border-radius:0;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] > li > button:not(:disabled) {
  border-left-color:var(--team-cyan);
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] > li > button:disabled {
  opacity:1;background:#151222;color:#b6a8c4;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] > li > button > div:first-child {
  width:48px;height:48px; grid-area:1 / 1 / span 2 / 2;border-radius:1px;background:#231b35;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] > li > button > div:nth-child(2) {
  grid-column:2;grid-row:1/-1;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] > li > button > div:nth-child(2) > span {
  border-radius:0;border-width:0 0 0 2px;padding:1px 4px;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] > li > button > div:nth-child(2) b {
  white-space:normal; word-break:normal;overflow-wrap:anywhere;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] > li > button:has(>small) > div:nth-child(2) { grid-row:1; }
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] > li > button > small {
  grid-area:2 / 2;text-align:left;color:#dec1d4;font-size:10px;line-height:1.25;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] + div {
  flex:none;border-top:1px solid #6a557e;padding:3px 0 0;margin-top:2px;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] + div .mhg-plate.thin {
  background:transparent;color:#e8d9f4;border-radius:0;border-color:transparent;box-shadow:none;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] + div .mhg-plate.thin::before { display:none; }
main[data-rhythm-demo-monsters-screen] :is(button,summary):focus-visible {
  outline:2px solid #c1f7fc;outline-offset:-3px;
}
@media (orientation:landscape) and (max-height:540px) {
  main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slots] > ol:not([data-rhythm-monster-steps]) { grid-template-columns:repeat(2,minmax(0,1fr)); }
  main[data-rhythm-demo-monsters-screen] [role=dialog]:has([data-rhythm-monster-picker]) > div { max-width:660px; }
  main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] { display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 9px; }
}
[data-mh-view-rotation="true"] main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slots] > ol:not([data-rhythm-monster-steps]) { grid-template-columns:repeat(2,minmax(0,1fr)); }
[data-mh-view-rotation="true"] main[data-rhythm-demo-monsters-screen] [role=dialog]:has([data-rhythm-monster-picker]) > div { max-width:660px; }
[data-mh-view-rotation="true"] main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] { display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 9px; }
@media(max-width:355px) {
  main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slots] { padding-inline:6px; }
  main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slots] > div:first-child h3 { font-size:13px; }
  main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot] > div:first-child > div:nth-child(2) { width:54px;height:55px; }
}`;
function RhythmMonstersScreen({
  applyRhythmMonsterSlots,
  masuMons,
  onBackToSongSelect,
  rhythmMonsterMessage,
  rhythmMonsterPickerOpen,
  rhythmMonsterSlotIdsInUse,
  rhythmMonsterSlots,
  setRhythmMonsterMessage,
  setRhythmMonsterPickerOpen
}) {
  return React.createElement("main", {
    "data-rhythm-demo-monsters-screen": true,
    className: "flex h-full flex-1 flex-col bg-slate-950 text-white"
  }, React.createElement("style", {
    "data-rhythm-monster-lineup-skin": true
  }, RHYTHM_MONSTER_LINEUP_SKIN_CSS), React.createElement("header", {
    className: "z-10 flex shrink-0 items-center gap-2 border-b border-fuchsia-400/15 bg-slate-950/95 px-3 py-1",
    style: {
      paddingTop: 'calc(0.25rem + var(--mh-sa-top))'
    }
  }, React.createElement("button", {
    "aria-label": "戻る",
    onClick: () => {
      setRhythmMonsterPickerOpen(false);
      onBackToSongSelect();
    },
    className: "flex min-h-[44px] items-center gap-0.5 px-2 text-slate-400"
  }, React.createElement(ArrowLeft, {
    size: 18
  }), React.createElement("span", {
    className: "whitespace-nowrap text-[11px] font-black"
  }, "戻る")), React.createElement("h2", {
    className: "text-sm font-black tracking-widest text-fuchsia-200"
  }, "👾 マスモン設定")), React.createElement("div", {
    className: "flex-1 overflow-y-auto mh-scroll px-3 pb-6 pt-3 space-y-3",
    style: {
      paddingBottom: 'calc(1.5rem + var(--mh-sa-bottom))'
    }
  }, React.createElement(RhythmLandscapeHint, null), React.createElement(AssistantBubble, {
    scene: "rhythmMonsters",
    compact: true
  }), React.createElement(RhythmMonsterSlotsPanel, {
    rhythmMonsterSlots: rhythmMonsterSlots,
    rhythmMonsterSlotIdsInUse: rhythmMonsterSlotIdsInUse,
    rhythmMonsterPickerOpen: rhythmMonsterPickerOpen,
    setRhythmMonsterPickerOpen: setRhythmMonsterPickerOpen,
    rhythmMonsterMessage: rhythmMonsterMessage,
    setRhythmMonsterMessage: setRhythmMonsterMessage,
    applyRhythmMonsterSlots: applyRhythmMonsterSlots,
    masuMons: masuMons
  }), React.createElement(RhythmMonsterNoteGuide, null)));
}
function RhythmEventRewardModal({
  prize,
  onClaim,
  claiming
}) {
  if (!prize) return null;
  const {
    event,
    prizes,
    participation
  } = prize;
  const won = Array.isArray(prizes) && prizes.length > 0;
  const weekly = event && event.kind === 'weekly';
  return React.createElement("div", {
    "data-rhythm-event-reward": true,
    className: "fixed inset-0 z-[90000] flex items-center justify-center bg-black/80 p-4"
  }, React.createElement("div", {
    className: "w-full max-w-sm rounded-3xl border-2 border-amber-300/70 bg-slate-950 p-4 shadow-2xl"
  }, React.createElement("p", {
    className: "text-center text-[10px] font-black tracking-widest text-amber-300"
  }, "RESULT"), React.createElement("h3", {
    style: JA_WRAP_STYLE,
    className: "mt-1 text-center text-base font-black text-amber-100"
  }, won ? jaWrap('入賞おめでとうございます！') : jaWrap('ご参加ありがとうございました！')), React.createElement("p", {
    className: "mt-1 text-center text-[10px] font-bold text-slate-300"
  }, event.name), React.createElement("ul", {
    className: "mt-3 space-y-2"
  }, prizes.map(entry => React.createElement("li", {
    key: entry.divisionId,
    "data-rhythm-event-reward-row": true,
    className: "rounded-2xl border border-amber-300/40 bg-amber-500/5 p-2"
  }, React.createElement("p", {
    className: "flex items-baseline gap-2 text-[10px] font-black text-amber-200"
  }, React.createElement("span", {
    className: "min-w-0 flex-1 truncate text-slate-200"
  }, entry.songId ? rhythmSongFullName(rhythmEventSong(entry.songId, RHYTHM_SONGS)) || entry.songId : weekly ? 'その週の累計スコア' : '総合'), React.createElement("b", {
    className: "shrink-0 text-sm text-amber-100"
  }, entry.rank, "位")), React.createElement("p", {
    className: "mt-1 text-[10px] leading-tight text-white"
  }, helpWrap(rhythmEventRewardText(entry.reward)))))), participation && React.createElement("div", {
    "data-rhythm-event-reward-participation": true,
    className: "mt-2 rounded-2xl border border-cyan-300/40 bg-cyan-500/5 p-2"
  }, React.createElement("p", {
    className: "text-[10px] font-black text-cyan-200"
  }, "参加報酬（", weekly ? `その週に${participation.plays}回遊びました` : `対象曲を${participation.songs}曲全て`, "）"), React.createElement("p", {
    className: "mt-1 text-[10px] leading-tight text-white"
  }, helpWrap(rhythmEventParticipationText(participation)))), React.createElement("button", {
    type: "button",
    "data-rhythm-event-reward-claim": true,
    disabled: claiming,
    onClick: onClaim,
    className: "mt-4 min-h-[52px] w-full rounded-2xl border-2 border-amber-300 bg-amber-500/20 text-sm font-black text-amber-50 active:scale-[.98] disabled:opacity-50"
  }, claiming ? '受け取っています…' : '🎁 ギフトで受け取る'), React.createElement("p", {
    style: JA_WRAP_STYLE,
    className: "mt-2 text-center text-[9px] leading-relaxed text-slate-400"
  }, jaWrap('報酬はHOMEの「ギフト」へ届きます。ギフトボックスで「受け取る」を押すと、アイテムとダイヤが入ります。'), weekly && jaWrap('勇者の証片はマーケットで20個ごとに「勇者の証」1個と交換できます。'))));
}
const RHYTHM_SONG_BOARD_CSS = `/* モンヒロビート 全国ランキング：順位は一枚の掲示板。操作・値・送信は変更しない。 */
main[data-rhythm-ranking][data-rhythm-song-board-skin]{--board:#131729;--board-rule:#474f70;--board-lamp:#91f4ff;background:#101225;}
main[data-rhythm-ranking][data-rhythm-song-board-skin]>header{background:#15132b;border-bottom:2px solid #69739b;}
main[data-rhythm-ranking][data-rhythm-song-board-skin] [data-rhythm-ranking-refresh]{
  min-height:44px; min-width:44px;border-radius:0;border:0;border-inline-start:1px solid #535b7b;
  padding-inline:10px;background:none;box-shadow:none;color:#e3eaff;
}
main[data-rhythm-ranking][data-rhythm-song-board-skin] [data-rhythm-ranking-tabs]{background:#15132b;border-color:var(--board-rule);gap:2px;}
main[data-rhythm-ranking][data-rhythm-song-board-skin] :is([data-rhythm-ranking-tab],[data-rhythm-ranking-diff]){
 border:1px solid transparent;border-bottom-color:#525a7b;border-radius:0;background:none;box-shadow:none;color:#cfd6f0;
}
main[data-rhythm-ranking][data-rhythm-song-board-skin] :is([data-rhythm-ranking-tab][class*="border-amber"],[data-rhythm-ranking-diff][aria-pressed="true"]){
 border-color:transparent;border-bottom:2px solid var(--board-lamp);background:#223249;color:#f1fcff;
}
main[data-rhythm-ranking][data-rhythm-song-board-skin] [data-rhythm-ranking-song-head]{
  border-radius:0;border:0;border-left:3px solid #8e9ae3;background:#1e2038;
}
main[data-rhythm-ranking][data-rhythm-song-board-skin] [data-rhythm-ranking-song-art]{border-radius:2px;border-color:#7480a4;}
main[data-rhythm-ranking][data-rhythm-song-board-skin] [data-rhythm-ranking-list]{
  border-block:1px solid var(--board-rule);background:var(--board);margin-top:12px;
}
main[data-rhythm-ranking][data-rhythm-song-board-skin] [data-rhythm-ranking-list]>li{
  margin:0!important;border-bottom:1px solid #343956;
}
main[data-rhythm-ranking][data-rhythm-song-board-skin] [data-rhythm-ranking-list]>li:last-child{border-bottom:0;}
main[data-rhythm-ranking][data-rhythm-song-board-skin] [data-rhythm-ranking-row]>*{border:0;border-radius:0;box-shadow:none;background:none;min-height:48px;}
main[data-rhythm-ranking][data-rhythm-song-board-skin] [data-rhythm-ranking-row]:first-child>*{background:#212b45;}
main[data-rhythm-ranking][data-rhythm-song-board-skin] [data-rhythm-ranking-row] > [data-rhythm-ranking-detail]{box-shadow:inset -2px 0 #687ca3;}
main[data-rhythm-ranking][data-rhythm-song-board-skin] [data-rhythm-ranking-row] > [data-rhythm-ranking-detail]:active{background:#2a4160;}
main[data-rhythm-ranking][data-rhythm-song-board-skin] [data-rhythm-ranking-row] > :is(b,div)>b,
main[data-rhythm-ranking][data-rhythm-song-board-skin] [data-rhythm-ranking-row] > [data-rhythm-ranking-detail]>span>b{font-variant-numeric:tabular-nums;}
main[data-rhythm-ranking][data-rhythm-song-board-skin] [data-rhythm-ranking-detail-modal]>div{
 border-radius:2px;border-color:#7984a3;background:#1b2239;
}
main[data-rhythm-ranking][data-rhythm-song-board-skin] [data-rhythm-ranking-detail-close]{
 border-radius:0;background:#293950;color:#eefaff;border:1px solid #8eacd1;box-shadow:inset 0 -3px #162437;
}
main[data-rhythm-ranking][data-rhythm-song-board-skin] button:focus-visible{outline:2px solid var(--board-lamp);outline-offset:-3px;}
main[data-rhythm-ranking][data-rhythm-song-board-skin]>header button,
main[data-rhythm-ranking][data-rhythm-song-board-skin] :is([data-rhythm-ranking-tab],[data-rhythm-ranking-diff]){min-height:44px!important;}
main[data-rhythm-ranking][data-rhythm-song-board-skin] [data-rhythm-ranking-refresh]{margin-inline-start:auto;}`;
function RhythmRankingScreen({
  loadRhythmEventRanking,
  loadRhythmRanking,
  loadRhythmTotalRanking,
  onBackToSongSelect,
  onGoToSongSelect,
  rankingBreederIcon,
  rhythmEventDivision,
  rhythmEventRanking,
  rhythmRanking,
  rhythmRankingDetail,
  rhythmRankingTab,
  rhythmTotalRanking,
  rhythmRankingPending = null,
  onResendRhythmRankingPending = null,
  setRhythmEventDivision,
  setRhythmRankingDetail,
  setRhythmRankingTab
}) {
  const [eventDetailOpen, setEventDetailOpen] = useState(false);
  const song = RHYTHM_SONGS.find(entry => entry.songId === rhythmRanking.songId) || rhythmDemoSong(RHYTHM_SONGS);
  const totalReleased = RELEASE_FLAGS.rhythmTotalRanking === true;
  const totalTab = totalReleased && rhythmRankingTab === 'total';
  const total = rhythmTotalRanking || {
    status: 'idle',
    entries: [],
    self: null
  };
  const totalSongCount = rhythmTotalRankingSongCount(RHYTHM_SONGS);
  const eventReleased = RELEASE_FLAGS.rhythmWeeklyRanking === true;
  const limitedEvent = eventReleased ? rhythmLimitedEventAt(Date.now()) : null;
  const prevEventEntry = eventReleased ? rhythmPreviousLimitedEvent(Date.now()) : null;
  const nextEventEntry = eventReleased ? rhythmNextLimitedEvent(Date.now()) : null;
  const [eventPhasePicked, setEventPhasePicked] = useState(null);
  const eventPhase = eventPhasePicked === 'prev' && !prevEventEntry ? 'now' : eventPhasePicked || (limitedEvent ? 'now' : prevEventEntry ? 'prev' : 'now');
  const eventTabOpen = eventReleased && rhythmRankingTab === 'event';
  const boardKind = rhythmRankingTab === 'weekly' ? 'weekly' : eventTabOpen ? eventPhase === 'prev' ? prevEventEntry ? 'prevEvent' : null : limitedEvent ? 'limited' : null : null;
  const boardTab = eventReleased && !!boardKind;
  const totalTabOpen = totalTab && !boardTab && !eventTabOpen;
  const songTab = !totalTabOpen && !boardTab && !eventTabOpen;
  const boards = rhythmEventRanking || {};
  const event = boardKind && boards[boardKind] || {
    status: 'idle',
    window: null,
    event: null,
    boards: {}
  };
  const eventDefinition = event.event || null;
  const eventDivisions = eventDefinition ? rhythmEventDivisions(eventDefinition, RHYTHM_SONGS) : [];
  const wantedDivision = rhythmEventDivision && boardKind && rhythmEventDivision[boardKind] || RHYTHM_EVENT_TOTAL_DIVISION;
  const eventDivisionId = eventDivisions.some(division => division.id === wantedDivision) ? wantedDivision : RHYTHM_EVENT_TOTAL_DIVISION;
  const eventBoard = event.boards && event.boards[eventDivisionId] || {
    status: 'idle',
    entries: [],
    self: null
  };
  const eventSongId = rhythmEventDivisionSongId(eventDivisionId);
  const eventRange = rhythmEventWindow(eventDefinition, event.window);
  const eventSongCount = eventDefinition ? eventDefinition.songIds.length : 0;
  const eventWeekly = boardKind === 'weekly';
  const eventRankCount = rhythmEventRewardRankCount(eventDefinition);
  const eventRewardRanks = eventDefinition ? Array.from({
    length: eventRankCount
  }, (_, index) => ({
    rank: index + 1,
    reward: rhythmEventRewardForRank(eventDefinition, eventDivisionId, index + 1)
  })).filter(entry => !!entry.reward) : [];
  const eventReward = eventRewardRanks.length > 0;
  const eventRewardsByDivision = eventDefinition ? eventDivisions.map(division => ({
    division,
    ranks: Array.from({
      length: eventRankCount
    }, (_, index) => ({
      rank: index + 1,
      reward: rhythmEventRewardForRank(eventDefinition, division.id, index + 1)
    })).filter(entry => !!entry.reward)
  })).filter(entry => entry.ranks.length > 0) : [];
  const eventParticipation = rhythmEventParticipationReward(eventDefinition);
  const eventPrev = boardKind === 'prevEvent';
  const eventLimited = boardKind === 'limited' || eventPrev;
  const [eventNowMs, setEventNowMs] = React.useState(() => Date.now());
  React.useEffect(() => {
    if (!boardTab && !eventTabOpen) return undefined;
    setEventNowMs(Date.now());
    const timer = setInterval(() => setEventNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [boardTab, eventTabOpen]);
  React.useEffect(() => {
    if (!boardTab || event.status !== 'idle') return;
    loadRhythmEventRanking && loadRhythmEventRanking(boardKind, eventDivisionId);
  }, [boardTab, boardKind, event.status, eventDivisionId]);
  const rankingTabs = [{
    id: 'song',
    label: 'この曲'
  }, ...(totalReleased ? [{
    id: 'total',
    label: '総合'
  }] : []), ...(eventReleased ? [{
    id: 'weekly',
    label: '週間'
  }] : []), ...(eventReleased ? [{
    id: 'event',
    label: 'イベント'
  }] : [])];
  const openTab = tab => {
    setRhythmRankingTab(tab);
    if (tab === 'total') loadRhythmTotalRanking && loadRhythmTotalRanking();
    const kind = tab === 'weekly' ? 'weekly' : tab === 'event' ? eventPhase === 'prev' ? prevEventEntry ? 'prevEvent' : null : limitedEvent ? 'limited' : null : null;
    if (kind) {
      const want = rhythmEventDivision && rhythmEventDivision[kind] || RHYTHM_EVENT_TOTAL_DIVISION;
      loadRhythmEventRanking && loadRhythmEventRanking(kind, want);
    }
  };
  const openEventPhase = phase => {
    setEventPhasePicked(phase);
    const kind = phase === 'prev' ? prevEventEntry ? 'prevEvent' : null : limitedEvent ? 'limited' : null;
    if (!kind) return;
    const want = rhythmEventDivision && rhythmEventDivision[kind] || RHYTHM_EVENT_TOTAL_DIVISION;
    loadRhythmEventRanking && loadRhythmEventRanking(kind, want);
  };
  const openDivision = divisionId => {
    if (!boardKind) return;
    setRhythmEventDivision && setRhythmEventDivision(prev => ({
      ...prev,
      [boardKind]: divisionId
    }));
    loadRhythmEventRanking && loadRhythmEventRanking(boardKind, divisionId);
  };
  const refresh = () => {
    if (boardTab) loadRhythmEventRanking && loadRhythmEventRanking(boardKind, eventDivisionId);else if (totalTabOpen) loadRhythmTotalRanking && loadRhythmTotalRanking();else loadRhythmRanking(song, rhythmRanking.difficultyId || 'ALL');
  };
  const eventRankScore = entry => entry && entry.baseScore !== null && entry.baseScore !== undefined ? entry.baseScore : entry?.score || 0;
  const totalRow = (entry, rank, mine) => React.createElement("div", {
    "data-rhythm-total-row": true,
    className: `flex items-center gap-2 rounded-2xl border p-2 ${mine ? 'border-amber-300/60 bg-amber-500/10' : 'border-white/10 bg-slate-900/80'}`
  }, React.createElement("b", {
    className: "w-8 shrink-0 text-center text-xs font-black text-amber-200"
  }, rank ? `${rank}` : '—'), rankingBreederIcon(entry), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("p", {
    className: "truncate text-xs font-black text-white"
  }, entry.userName), React.createElement("p", {
    className: "text-[9px] text-slate-400"
  }, entry.songCount, " / ", totalSongCount, "曲 ・ Lv.", entry.level)), React.createElement("div", {
    className: "shrink-0 text-right"
  }, React.createElement("p", {
    className: "font-mono text-sm font-black text-amber-200"
  }, entry.totalScore.toLocaleString()), React.createElement("p", {
    className: "text-[9px] text-slate-400"
  }, rhythmTotalRankingProgress(entry.totalScore, RHYTHM_SONGS).toFixed(1), "%")));
  const eventSongRow = (entry, rank, mine) => React.createElement("div", {
    "data-rhythm-event-row": true,
    className: `flex items-center gap-2 rounded-2xl border p-2 ${mine ? 'border-fuchsia-300/60 bg-fuchsia-500/10' : 'border-white/10 bg-slate-900/80'}`
  }, React.createElement("b", {
    className: "w-8 shrink-0 text-center text-xs font-black text-fuchsia-200"
  }, rank ? `${rank}` : '—'), rankingBreederIcon(entry), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("p", {
    className: "truncate text-xs font-black text-white"
  }, entry.userName), React.createElement("p", {
    className: "text-[9px] text-slate-400"
  }, React.createElement("b", {
    "data-rhythm-difficulty-name": true,
    className: `font-black ${rhythmDifficultyTextColor(entry.difficultyId)}`
  }, RHYTHM_DEMO_DIFFICULTY_LABELS[entry.difficultyId]?.name || entry.difficultyId || '-'), " ・ Lv.", entry.level)), React.createElement("div", {
    className: "shrink-0 text-right"
  }, React.createElement("p", {
    className: "font-mono text-sm font-black text-fuchsia-100"
  }, entry.score.toLocaleString()), React.createElement("p", {
    className: `text-[10px] font-black ${RHYTHM_RANK_COLORS[rhythmRankForScore(eventRankScore(entry))]}`
  }, rhythmRankForScore(eventRankScore(entry))), entry.bonusScore > 0 && React.createElement("p", {
    className: "text-[9px] font-black text-amber-300"
  }, "+", entry.bonusScore.toLocaleString(), "（", entry.playCount, "回）")), (entry.detail || entry.baseScore !== null) && React.createElement("button", {
    "data-rhythm-event-detail-row": true,
    onClick: () => setRhythmRankingDetail(entry),
    className: "shrink-0 min-h-[44px] rounded-lg border border-white/20 px-2 text-[9px] font-black text-slate-200"
  }, "詳細"));
  const eventTotalRow = (entry, rank, mine) => React.createElement("div", {
    "data-rhythm-event-row": true,
    className: `flex items-center gap-2 rounded-2xl border p-2 ${mine ? 'border-fuchsia-300/60 bg-fuchsia-500/10' : 'border-white/10 bg-slate-900/80'}`
  }, React.createElement("b", {
    className: "w-8 shrink-0 text-center text-xs font-black text-fuchsia-200"
  }, rank ? `${rank}` : '—'), rankingBreederIcon(entry), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("p", {
    className: "truncate text-xs font-black text-white"
  }, entry.userName), React.createElement("p", {
    className: "text-[9px] text-slate-400"
  }, eventWeekly ? `${entry.playCount}回 ・ ${entry.songCount}曲` : `${entry.songCount} / ${eventSongCount}曲`, " ・ Lv.", entry.level), eventWeekly && entry.lastScoredAtMs && React.createElement("p", {
    "data-rhythm-week-last": true,
    className: "text-[9px] text-slate-500"
  }, "最後の記録 ", rhythmEventJstText(entry.lastScoredAtMs))), React.createElement("div", {
    className: "shrink-0 text-right"
  }, React.createElement("p", {
    className: "font-mono text-sm font-black text-fuchsia-100"
  }, entry.totalScore.toLocaleString()), entry.bonusScore > 0 && React.createElement("p", {
    className: "text-[9px] font-black text-amber-300"
  }, "+", entry.bonusScore.toLocaleString(), "（", entry.playCount, "回）")), entry.baseScore !== null && React.createElement("button", {
    "data-rhythm-event-bonus-row": true,
    onClick: () => setRhythmRankingDetail(entry),
    className: "shrink-0 min-h-[44px] rounded-lg border border-white/20 px-2 text-[9px] font-black text-slate-200"
  }, "内訳"));
  const eventRow = (entry, rank, mine) => eventSongId ? eventSongRow(entry, rank, mine) : eventTotalRow(entry, rank, mine);
  return React.createElement("main", {
    "data-rhythm-ranking": true,
    "data-rhythm-song-board-skin": songTab ? true : undefined,
    className: "flex h-full flex-1 flex-col bg-slate-950 text-white"
  }, songTab && React.createElement("style", {
    "data-rhythm-song-board-theme": true
  }, RHYTHM_SONG_BOARD_CSS), React.createElement("header", {
    className: "z-10 flex shrink-0 items-center gap-2 border-b border-amber-400/15 bg-slate-950/95 px-3 py-1",
    style: {
      paddingTop: 'calc(0.25rem + var(--mh-sa-top))'
    }
  }, React.createElement("button", {
    "aria-label": "戻る",
    onClick: onBackToSongSelect,
    className: "flex min-h-[44px] items-center gap-0.5 px-2 text-slate-400"
  }, React.createElement(ArrowLeft, {
    size: 18
  }), React.createElement("span", {
    className: "whitespace-nowrap text-[11px] font-black"
  }, "戻る")), React.createElement("h2", {
    className: "min-w-0 truncate text-[20px] font-black leading-tight text-white max-[359px]:text-base"
  }, "全国ランキング"), React.createElement("button", {
    "aria-label": "更新",
    "data-rhythm-ranking-refresh": true,
    onClick: refresh,
    className: "mhg-chip ml-auto shrink-0"
  }, React.createElement("span", null, "更新"))), rankingTabs.length > 1 && React.createElement("div", {
    "data-rhythm-ranking-tabs": true,
    className: "flex shrink-0 gap-1 overflow-x-auto border-b border-white/10 bg-slate-950/95 px-3 pb-2 pt-1"
  }, rankingTabs.map(tab => React.createElement("button", {
    key: tab.id,
    "data-rhythm-ranking-tab": tab.id,
    onClick: () => openTab(tab.id),
    className: `min-h-[44px] min-w-fit flex-1 whitespace-nowrap rounded-xl border px-2 text-[11px] font-black ${rhythmRankingTab === tab.id ? 'border-amber-200 bg-slate-800 text-amber-100 shadow-[inset_0_0_0_1px_#fde047]' : 'border-white/10 bg-slate-900/60 text-slate-400'}`
  }, tab.label))), rhythmRankingPending && rhythmRankingPending.count > 0 && React.createElement("div", {
    "data-rhythm-ranking-pending": true,
    className: "flex shrink-0 items-center gap-2 border-b border-amber-300/25 bg-amber-500/10 px-3 py-1.5"
  }, React.createElement("p", {
    className: "min-w-0 flex-1 text-[10px] font-black leading-tight text-amber-100"
  }, "まだ届いていない記録が", rhythmRankingPending.count, "件あります", React.createElement("span", {
    style: JA_WRAP_STYLE,
    className: "block text-[9px] font-bold text-amber-200/70"
  }, jaWrap('つながると自動で送ります'), rhythmRankingPending.status ? `（エラー ${rhythmRankingPending.status}）` : jaWrap('（通信がつながらなかったようです）'))), React.createElement("button", {
    type: "button",
    "data-rhythm-ranking-pending-send": true,
    onClick: async () => {
      if (onResendRhythmRankingPending) await onResendRhythmRankingPending();
      refresh();
    },
    className: "min-h-[44px] shrink-0 rounded-lg border border-amber-300/50 bg-amber-500/20 px-3 text-[10px] font-black text-amber-50 active:scale-[.98]"
  }, "いま送る")), React.createElement("div", {
    "data-rhythm-ranking-scroll": true,
    className: "flex-1 overflow-y-auto mh-scroll px-3 pb-6 pt-3",
    style: {
      paddingBottom: 'calc(1.5rem + var(--mh-sa-bottom))'
    }
  }, totalTabOpen && React.createElement(React.Fragment, null, total.status === 'loading' && React.createElement("p", {
    "data-rhythm-total-loading": true,
    className: "rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs text-slate-300"
  }, "読み込み中…"), total.status === 'notReady' && React.createElement("p", {
    "data-rhythm-total-not-ready": true,
    className: "rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs text-slate-300",
    style: JA_WRAP_STYLE
  }, jaWrap('総合ランキングはただいま準備中です。もうしばらくお待ちください。')), total.status === 'error' && React.createElement("p", {
    "data-rhythm-total-error": true,
    className: "rounded-2xl border border-rose-400/40 bg-rose-950/30 p-4 text-center text-xs text-rose-200",
    style: JA_WRAP_STYLE
  }, jaWrap('読み込めませんでした。電波の良い場所で「更新」をお試しください。')), total.status === 'ready' && React.createElement(React.Fragment, null, total.self && total.self.songCount < totalSongCount && React.createElement("button", {
    "data-rhythm-total-remaining": true,
    onClick: onGoToSongSelect,
    className: "mb-3 w-full min-h-[44px] rounded-xl border border-amber-300/40 bg-slate-900/70 px-3 text-[10px] font-black text-amber-100"
  }, "まだ記録のない曲が ", totalSongCount - total.self.songCount, " 曲あります ▶ 曲を選ぶ"), !total.self && React.createElement("p", {
    "data-rhythm-total-self-empty": true,
    className: "mb-3 rounded-2xl border border-white/10 bg-slate-900/80 p-3 text-center text-[10px] text-slate-300",
    style: JA_WRAP_STYLE
  }, jaWrap('まだあなたの記録がありません。1曲でも遊ぶとここに載ります。')), total.entries.length === 0 && React.createElement("p", {
    style: JA_WRAP_STYLE,
    "data-rhythm-total-empty": true,
    className: "rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs text-slate-300"
  }, jaWrap('まだ記録がありません。最初の1件になってみましょう。')), total.entries.length > 0 && React.createElement("ol", {
    "data-rhythm-total-list": true,
    className: "space-y-2"
  }, total.entries.map((entry, index) => React.createElement("li", {
    key: `${entry.identityKey}-${index}`
  }, totalRow(entry, index + 1, !!total.self && entry.identityKey === total.self.identityKey)))))), eventTabOpen && React.createElement(React.Fragment, null, React.createElement("div", {
    "data-rhythm-event-phase-tabs": true,
    className: "mb-3 flex gap-1"
  }, [{
    id: 'now',
    label: '今回'
  }, {
    id: 'prev',
    label: '前回'
  }].map(phase => React.createElement("button", {
    key: phase.id,
    type: "button",
    "data-rhythm-event-phase": phase.id,
    "data-rhythm-event-phase-active": eventPhase === phase.id ? '1' : undefined,
    onClick: () => openEventPhase(phase.id),
    className: `min-h-[44px] flex-1 rounded-xl border px-2 text-[11px] font-black ${eventPhase === phase.id ? 'border-fuchsia-300/60 bg-fuchsia-500/15 text-fuchsia-100' : 'border-white/10 bg-slate-900/60 text-slate-400'}`
  }, phase.label))), eventPhase === 'now' && !limitedEvent && React.createElement("p", {
    style: JA_WRAP_STYLE,
    "data-rhythm-event-none-now": true,
    className: "rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs leading-relaxed text-slate-300"
  }, jaWrap('いま開催しているイベントはありません。'), nextEventEntry ? React.createElement(React.Fragment, null, React.createElement("br", null), "次回は ", rhythmEventJstText(nextEventEntry.startMs), " から「", nextEventEntry.event.name, "」を開催します。") : React.createElement(React.Fragment, null, React.createElement("br", null), jaWrap('次の開催をお待ちください。'), prevEventEntry && jaWrap('「前回」から、前のイベントの結果を見られます。'))), eventPhase === 'prev' && !prevEventEntry && React.createElement("p", {
    style: JA_WRAP_STYLE,
    "data-rhythm-event-none-prev": true,
    className: "rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs leading-relaxed text-slate-300"
  }, jaWrap('まだ終わったイベントがありません。'), React.createElement("br", null), jaWrap('イベントが1回終わると、ここで結果を見られるようになります。'))), boardTab && React.createElement(React.Fragment, null, event.status === 'loading' && React.createElement("p", {
    "data-rhythm-event-loading": true,
    className: "rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs text-slate-300"
  }, "読み込み中…"), event.status === 'notReady' && React.createElement("p", {
    "data-rhythm-event-not-ready": true,
    className: "rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs text-slate-300",
    style: JA_WRAP_STYLE
  }, jaWrap('週間ランキングはただいま準備中です。もうしばらくお待ちください。')), event.status === 'closed' && React.createElement("p", {
    style: JA_WRAP_STYLE,
    "data-rhythm-event-closed": true,
    className: "rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs text-slate-300"
  }, jaWrap('いま開催しているイベントはありません。次の開催をお待ちください。')), event.status === 'error' && React.createElement("p", {
    "data-rhythm-event-error": true,
    className: "rounded-2xl border border-rose-400/40 bg-rose-950/30 p-4 text-center text-xs text-rose-200",
    style: JA_WRAP_STYLE
  }, jaWrap('読み込めませんでした。電波の良い場所で「更新」をお試しください。')), event.status === 'ready' && eventDefinition && React.createElement(React.Fragment, null, React.createElement("div", {
    "data-rhythm-event-window": true,
    className: "mb-3 flex items-center gap-2 rounded-2xl border border-fuchsia-300/40 bg-slate-900/70 p-2"
  }, React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("p", {
    style: JA_WRAP_STYLE,
    className: "text-[11px] font-black leading-tight text-fuchsia-100"
  }, jaWrap(eventDefinition.name)), React.createElement("p", {
    "data-rhythm-event-period": true,
    className: "text-[9px] text-slate-400"
  }, rhythmEventPeriodText(eventDefinition, eventRange))), React.createElement("p", {
    "data-rhythm-event-remaining": true,
    className: "shrink-0 text-[10px] font-black text-fuchsia-200"
  }, helpWrap(eventRange ? rhythmEventRemainingText(eventRange.endMs - eventNowMs) : '—'))), React.createElement(TapCard, {
    "data-rhythm-event-detail-open": true,
    onClick: () => setEventDetailOpen(true),
    className: "rounded-2xl border border-amber-300/40 bg-slate-900/80 px-3 text-left",
    style: {
      minHeight: '44px',
      marginBottom: 12,
      paddingRight: 22,
      display: 'flex',
      alignItems: 'center'
    }
  }, React.createElement("span", {
    className: "block min-w-0 flex-1 truncate text-[13px] font-black text-amber-100"
  }, eventWeekly ? '週間ランキングの詳細（報酬・数え方）' : 'イベント詳細（報酬・対象曲）')), eventDivisions.length > 1 && React.createElement("div", {
    "data-rhythm-event-divisions": true,
    className: "mb-3 flex flex-wrap gap-1"
  }, eventDivisions.map(division => React.createElement("button", {
    key: division.id,
    "data-rhythm-event-division": division.id,
    onClick: () => openDivision(division.id),
    className: `min-h-[44px] flex-1 basis-[45%] rounded-xl border px-2 py-1 text-[10px] font-black leading-tight ${division.id === eventDivisionId ? 'border-fuchsia-300/60 bg-fuchsia-500/15 text-fuchsia-100' : 'border-white/10 bg-slate-900/60 text-slate-400'}`
  }, division.songId ? division.lockedText || (rhythmSongFullName(division.song) ? React.createElement(RhythmSongName, {
    song: division.song
  }) : division.songId) : '総合'))), eventBoard.status === 'loading' && React.createElement("p", {
    "data-rhythm-event-board-loading": true,
    className: "rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs text-slate-300"
  }, "読み込み中…"), eventBoard.status === 'error' && React.createElement("p", {
    "data-rhythm-event-board-error": true,
    className: "rounded-2xl border border-rose-400/40 bg-rose-950/30 p-4 text-center text-xs text-rose-200",
    style: JA_WRAP_STYLE
  }, jaWrap('この部門を読み込めませんでした。「更新」をお試しください。')), eventBoard.status === 'ready' && React.createElement(React.Fragment, null, !eventBoard.self && React.createElement("div", {
    className: "mb-3"
  }, React.createElement("p", {
    "data-rhythm-event-self-empty": true,
    className: "rounded-2xl border border-white/10 bg-slate-900/80 p-3 text-center text-[10px] text-slate-300",
    style: JA_WRAP_STYLE
  }, jaWrap(eventPrev ? 'このイベントに、あなたの記録はありませんでした。' : eventLimited ? 'まだあなたの記録がありません。対象曲を1曲でも遊ぶとここに載ります。' : '今週はまだあなたの記録がありません。どの曲でも1曲遊ぶとここに載ります。'))), eventBoard.entries.length === 0 && React.createElement("p", {
    style: JA_WRAP_STYLE,
    "data-rhythm-event-empty": true,
    className: "rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs text-slate-300"
  }, eventPrev ? jaWrap('このイベントの記録はありませんでした。') : eventLimited ? jaWrap('まだ記録がありません。最初の1件になってみましょう。') : jaWrap('今週はまだ記録がありません。最初の1件になってみましょう。')), eventBoard.entries.length > 0 && React.createElement("ol", {
    "data-rhythm-event-list": true,
    className: "space-y-2"
  }, eventBoard.entries.map((entry, index) => React.createElement("li", {
    key: `${entry.identityKey}-${index}`
  }, eventRow(entry, index + 1, !!eventBoard.self && entry.identityKey === eventBoard.self.identityKey))))))), songTab && song && (() => {
    const diffRow = (() => {
      const chartIds = rhythmDemoDifficulties(song, RHYTHM_PLAY_DIFFICULTIES).map(d => d.id);
      const ids = ['ALL', ...rhythmScoredDifficultyIds().filter(id => chartIds.includes(id))];
      const cur = rhythmRanking.difficultyId || 'ALL';
      return React.createElement("div", {
        "data-rhythm-ranking-diffs": true,
        className: "col-span-2 flex gap-1"
      }, ids.map(id => React.createElement("button", {
        key: id,
        type: "button",
        "data-rhythm-ranking-diff": id,
        "aria-pressed": cur === id,
        onClick: () => loadRhythmRanking(song, id),
        className: `min-h-[44px] min-w-0 flex-1 basis-0 rounded-lg border px-0.5 text-[10px] font-black leading-tight [container-type:inline-size] ${cur === id ? 'border-amber-200 bg-slate-800 text-amber-100 shadow-[inset_0_0_0_1px_#fde047]' : 'border-white/15 bg-slate-900/70 text-slate-300'}`
      }, id === 'ALL' ? React.createElement("span", {
        className: "break-keep"
      }, "全", React.createElement("wbr", null), "難易度") : React.createElement("span", {
        className: `inline-block whitespace-nowrap ${rhythmDifficultyTextColor(id)} [@container(max-width:44px)]:scale-x-[.8] [@container(max-width:36px)]:scale-x-[.66]`
      }, RHYTHM_DEMO_DIFFICULTY_LABELS[id]?.name || id))));
    })();
    const art = typeof rhythmSongArtSrc === 'function' ? rhythmSongArtSrc(song) : '';
    const side = 'clamp(64px, min(28vw, 22vh), 120px)';
    const credit = song.credit && typeof song.credit.text === 'string' ? song.credit.text.trim() : '';
    return React.createElement("div", {
      "data-rhythm-ranking-song-head": true,
      className: "mb-2 grid items-center gap-x-3 gap-y-2 rounded-2xl border border-white/10 bg-slate-900/80 p-2",
      style: {
        gridTemplateColumns: `${side} minmax(0,1fr)`
      }
    }, React.createElement("div", {
      "data-rhythm-ranking-song-art": true,
      className: "relative row-span-1 overflow-hidden rounded-xl border border-white/15 bg-slate-950",
      style: {
        width: side,
        height: side
      }
    }, art ? React.createElement("img", {
      src: art,
      alt: "",
      draggable: false,
      decoding: "async",
      className: "absolute inset-0 h-full w-full object-contain"
    }) : React.createElement("span", {
      className: "absolute inset-0 flex items-center justify-center text-[20px] font-black text-slate-500"
    }, "♪")), React.createElement("div", {
      "data-rhythm-ranking-song-text": true,
      className: "min-w-0 self-center"
    }, React.createElement("p", {
      "data-rhythm-ranking-song": true,
      className: "text-[16px] font-black leading-snug text-white",
      style: {
        ...JA_WRAP_STYLE,
        display: '-webkit-box',
        WebkitLineClamp: 2,
        WebkitBoxOrient: 'vertical',
        overflow: 'hidden'
      }
    }, jaWrap(rhythmSongFullName(song) || song.displayName)), credit && React.createElement("p", {
      "data-rhythm-ranking-song-credit": true,
      className: "mt-1 truncate text-[11px] font-bold text-slate-400"
    }, credit)), diffRow);
  })(), songTab && rhythmRanking.status === 'loading' && React.createElement("p", {
    "data-rhythm-ranking-loading": true,
    className: "rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs text-slate-300"
  }, "読み込み中…"), songTab && rhythmRanking.status === 'error' && React.createElement("p", {
    "data-rhythm-ranking-error": true,
    className: "rounded-2xl border border-rose-400/40 bg-rose-950/30 p-4 text-center text-xs text-rose-200",
    style: JA_WRAP_STYLE
  }, jaWrap('読み込めませんでした。電波の良い場所で「更新」をお試しください。')), songTab && rhythmRanking.status === 'ready' && rhythmRanking.entries.length === 0 && React.createElement("div", {
    "data-rhythm-ranking-empty": true,
    className: "flex flex-col items-center px-4 pb-6 pt-4 text-center"
  }, React.createElement("img", {
    src: "images/monster-icons/face/mocchi.png",
    alt: "",
    draggable: false,
    decoding: "async",
    className: "h-28 w-28 object-contain"
  }), React.createElement("p", {
    className: "mt-2 text-base font-black text-white"
  }, "まだ記録がありません"), React.createElement("p", {
    style: JA_WRAP_STYLE,
    className: "mt-1 text-[13px] font-bold text-slate-400"
  }, jaWrap('最初の1件になってみましょう'))), songTab && rhythmRanking.status === 'ready' && rhythmRanking.entries.length > 0 && React.createElement("ol", {
    "data-rhythm-ranking-list": true,
    className: "space-y-2"
  }, rhythmRanking.entries.map((entry, index) => React.createElement("li", {
    key: `${entry.userName}-${index}`,
    "data-rhythm-ranking-row": true
  }, (() => {
    const inner = React.createElement(React.Fragment, null, React.createElement("b", {
      className: `w-7 shrink-0 text-center font-black tabular-nums ${index < 3 ? 'text-[16px] text-amber-200' : 'text-[13px] text-slate-300'}`
    }, index + 1), rankingBreederIcon(entry), React.createElement("div", {
      className: "min-w-0 flex-1"
    }, React.createElement("p", {
      className: "truncate text-[13px] font-black text-white"
    }, entry.userName), React.createElement("p", {
      className: `text-[11px] font-black ${rhythmDifficultyTextColor(entry.difficultyId)}`
    }, RHYTHM_DEMO_DIFFICULTY_LABELS[entry.difficultyId]?.name || entry.difficultyId || '-')), React.createElement("div", {
      className: "shrink-0 text-right"
    }, React.createElement("p", {
      className: "font-mono text-base font-black leading-tight tabular-nums text-amber-200"
    }, entry.score.toLocaleString()), React.createElement("p", {
      className: `text-[11px] font-black ${RHYTHM_RANK_COLORS[rhythmRankForScore(entry.score)]}`
    }, rhythmRankForScore(entry.score))));
    return entry.detail ? React.createElement(TapCard, {
      "data-rhythm-ranking-detail": true,
      "aria-label": `${entry.userName}の判定の内訳`,
      onClick: () => setRhythmRankingDetail(entry),
      className: "rounded-2xl border border-white/10 bg-slate-900/80 p-2",
      style: {
        paddingRight: 16
      }
    }, React.createElement("span", {
      className: "flex items-center gap-2"
    }, inner)) : React.createElement("div", {
      className: "flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-900/80 p-2",
      style: {
        paddingRight: 16
      }
    }, inner);
  })())))), rhythmRankingDetail && (() => {
    const isTotal = rhythmRankingDetail.totalScore !== undefined && rhythmRankingDetail.totalScore !== null;
    const shownScore = Number(isTotal ? rhythmRankingDetail.totalScore : rhythmRankingDetail.score) || 0;
    const baseScore = rhythmRankingDetail.baseScore === null || rhythmRankingDetail.baseScore === undefined ? null : Number(rhythmRankingDetail.baseScore);
    const bonusScore = Number(rhythmRankingDetail.bonusScore) || 0;
    const playCount = Number(rhythmRankingDetail.playCount) || 0;
    const playCountRows = rhythmEventPlayCountRows(rhythmRankingDetail.playCounts, RHYTHM_DEMO_DIFFICULTY_IDS.concat(rhythmScoredDifficultyIds().filter(id => !RHYTHM_DEMO_DIFFICULTY_IDS.includes(id))));
    return React.createElement("div", {
      "data-rhythm-ranking-detail-modal": true,
      className: "fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-3",
      onClick: () => setRhythmRankingDetail(null)
    }, React.createElement("div", {
      className: "w-full max-w-md rounded-2xl border border-amber-300/40 bg-slate-900 p-4",
      onClick: e => e.stopPropagation()
    }, React.createElement("div", {
      className: "mb-2 flex items-center justify-between"
    }, React.createElement("h3", {
      className: "text-sm font-black text-amber-200"
    }, rhythmRankingDetail.userName, " のリザルト")), isTotal ? React.createElement("p", {
      className: "text-[10px] text-slate-400"
    }, "総合 ", rhythmRankingDetail.songCount, "曲 / スコア ", shownScore.toLocaleString()) : (() => {
      const detailRank = rhythmRankForScore(baseScore === null ? shownScore : baseScore);
      return React.createElement("p", {
        className: "text-[10px] text-slate-400"
      }, React.createElement("b", {
        "data-rhythm-difficulty-name": true,
        className: `font-black ${rhythmDifficultyTextColor(rhythmRankingDetail.difficultyId)}`
      }, RHYTHM_DEMO_DIFFICULTY_LABELS[rhythmRankingDetail.difficultyId]?.name || rhythmRankingDetail.difficultyId), ' / スコア ', shownScore.toLocaleString(), ' / ランク ', React.createElement("b", {
        "data-rhythm-rank-name": true,
        className: `font-black ${RHYTHM_RANK_COLORS[detailRank]}`
      }, detailRank));
    })(), baseScore !== null && React.createElement("dl", {
      "data-rhythm-bonus-breakdown": true,
      className: "mt-2 rounded-xl border border-fuchsia-300/30 bg-fuchsia-500/10 p-2 text-[10px]"
    }, React.createElement("div", {
      className: "flex items-center justify-between"
    }, React.createElement("dt", {
      className: "text-slate-300"
    }, "素点（ベスト）"), React.createElement("dd", {
      className: "font-mono text-white"
    }, baseScore.toLocaleString())), React.createElement("div", {
      className: "mt-1 flex items-center justify-between"
    }, React.createElement("dt", {
      className: "text-slate-300"
    }, "遊んだ回数"), React.createElement("dd", {
      className: "font-mono text-white"
    }, playCount, "回")), playCountRows.length > 0 && React.createElement("div", {
      "data-rhythm-bonus-difficulties": true,
      className: "mt-0.5 space-y-0.5 border-l border-white/15 pl-2"
    }, playCountRows.map(row => React.createElement("div", {
      key: row.id,
      className: "flex items-center justify-between text-[9px]"
    }, React.createElement("dt", {
      className: "text-slate-400"
    }, RHYTHM_DEMO_DIFFICULTY_LABELS[row.id]?.name || row.id, React.createElement("span", {
      className: "ml-1 text-fuchsia-300/80"
    }, row.rateText)), React.createElement("dd", {
      className: "font-mono text-slate-200"
    }, row.count, "回")))), React.createElement("div", {
      className: "mt-1 flex items-center justify-between"
    }, React.createElement("dt", {
      className: "text-slate-300"
    }, "回数ボーナス"), React.createElement("dd", {
      className: "font-mono font-black text-amber-300"
    }, "+", bonusScore.toLocaleString())), React.createElement("div", {
      className: "mt-1 flex items-center justify-between border-t border-white/15 pt-1"
    }, React.createElement("dt", {
      className: "font-black text-amber-200"
    }, "合計（順位に使う点）"), React.createElement("dd", {
      className: "font-mono font-black text-amber-200"
    }, shownScore.toLocaleString()))), !isTotal && React.createElement(React.Fragment, null, React.createElement("p", {
      className: "mt-1 text-[10px] text-slate-400"
    }, "最大コンボ ", React.createElement("b", {
      "data-rhythm-max-combo": true,
      className: `font-black tabular-nums ${rhythmComboTextColor(rhythmRankingDetail.detail?.maxCombo)}`
    }, rhythmRankingDetail.detail?.maxCombo ?? '-')), React.createElement("dl", {
      className: "mt-2 grid grid-cols-2 gap-x-2 gap-y-1 text-[9px]"
    }, RHYTHM_JUDGMENT_IDS.map(id => React.createElement(React.Fragment, {
      key: id
    }, id === 'MARVELOUS' && React.createElement(React.Fragment, {
      key: "precise"
    }, React.createElement("dt", {
      "data-rhythm-ranking-precise-label": true,
      "data-rhythm-judgment-row": "JUST"
    }, "JUST MARVELOUS"), React.createElement("dd", {
      "data-rhythm-ranking-precise": true,
      "data-rhythm-judgment-row": "JUST",
      className: "text-right font-mono"
    }, Number.isFinite(Number(rhythmRankingDetail.detail?.precise)) ? Math.max(0, Math.floor(Number(rhythmRankingDetail.detail.precise))) : '—')), React.createElement("dt", {
      "data-rhythm-judgment-row": id
    }, id), React.createElement("dd", {
      "data-rhythm-judgment-row": id,
      className: "text-right font-mono"
    }, rhythmJudgmentsWithNodes(rhythmRankingDetail.detail?.judgments, rhythmRankingDetail.detail?.nodeJudgments)[id] ?? 0)))), !Number.isFinite(Number(rhythmRankingDetail.detail?.precise)) && React.createElement("p", {
      style: JA_WRAP_STYLE,
      "data-rhythm-ranking-precise-missing": true,
      className: "mt-1 text-[8px] text-slate-500"
    }, jaWrap('JUST MARVELOUSの「—」は、この記録を出したときはまだ数えていなかったことを示します。')), React.createElement("p", {
      className: "mt-2 text-[9px] font-black text-amber-200"
    }, rhythmRankingDetail.detail?.allMarvelous ? 'ALL MARVELOUS!!' : rhythmRankingDetail.detail?.allExcellent ? 'ALL EXCELLENT!!' : rhythmRankingDetail.detail?.fullCombo ? 'FULL COMBO!' : '')), React.createElement("button", {
      type: "button",
      "data-rhythm-ranking-detail-close": true,
      onClick: () => setRhythmRankingDetail(null),
      className: "mt-3 min-h-[48px] w-full rounded-xl bg-slate-800 text-[13px] font-black text-slate-200 active:scale-[.98]"
    }, "閉じる")));
  })(), boardTab && eventDetailOpen && React.createElement("div", {
    "data-rhythm-event-detail": true,
    role: "dialog",
    "aria-modal": "true",
    "aria-label": "イベント詳細",
    className: "fixed inset-0 z-[80000] flex items-center justify-center bg-slate-950/95 p-4",
    style: {
      paddingTop: 'calc(1rem + var(--mh-sa-top))',
      paddingBottom: 'calc(1rem + var(--mh-sa-bottom))'
    }
  }, React.createElement("div", {
    className: "w-full max-w-md overflow-y-auto mh-scroll rounded-3xl border-2 border-amber-300/60 bg-slate-950 p-4",
    style: {
      maxHeight: RHYTHM_VIEW_ROTATION.active() && typeof window !== 'undefined' ? `calc(${window.innerWidth || 0}px - 2rem - var(--mh-sa-top) - var(--mh-sa-bottom))` : 'calc(var(--mh-vh) - 2rem - var(--mh-sa-top) - var(--mh-sa-bottom))'
    }
  }, React.createElement("p", {
    className: "mb-2 text-center text-[10px] font-black tracking-widest text-amber-300"
  }, eventWeekly ? 'WEEKLY' : 'EVENT'), React.createElement(RhythmEventBanner, {
    event: eventDefinition || (boardKind === 'limited' ? limitedEvent : null),
    className: "mb-3"
  }), eventDefinition && React.createElement("div", {
    className: "mb-3"
  }, React.createElement("p", {
    className: "text-[12px] font-black text-fuchsia-100"
  }, eventDefinition.name), React.createElement("p", {
    className: "text-[9px] text-slate-400"
  }, rhythmEventPeriodText(eventDefinition, eventRange))), eventDefinition && eventDivisions.length > 1 && React.createElement("p", {
    className: "mb-3 text-[10px] leading-tight text-fuchsia-100"
  }, React.createElement("b", {
    className: "text-fuchsia-200"
  }, rhythmEventSongsLabel(eventDefinition)), "\u3000", eventDivisions.filter(division => division.songId).map(division => division.lockedText || rhythmSongFullName(division.song) || division.songId).join(' ／ ')), eventRewardsByDivision.length > 0 && React.createElement("div", {
    "data-rhythm-event-rewards": true,
    className: "space-y-2"
  }, React.createElement("p", {
    style: JA_WRAP_STYLE,
    className: "text-[10px] font-black text-amber-200"
  }, jaWrap('部門別の報酬（終わったあとに受け取れます）')), eventRewardsByDivision.map(({
    division,
    ranks
  }) => React.createElement("div", {
    key: division.id,
    "data-rhythm-event-reward-division": division.id,
    className: "rounded-2xl border border-amber-300/40 bg-amber-500/5 p-2"
  }, React.createElement("p", {
    className: "mb-1 truncate text-[10px] font-black text-fuchsia-100"
  }, division.songId ? division.lockedText || rhythmSongFullName(division.song) || division.songId : eventWeekly ? 'その週の累計スコア' : '総合（対象曲の合計）'), React.createElement("ul", {
    className: "space-y-0.5"
  }, ranks.map(({
    rank,
    reward
  }) => React.createElement("li", {
    key: rank,
    className: "flex items-baseline gap-2 text-[10px] leading-tight"
  }, React.createElement("b", {
    className: "w-7 shrink-0 text-right font-black text-amber-200"
  }, rank, "位"), React.createElement("span", {
    className: "min-w-0 flex-1 text-slate-200"
  }, rhythmEventRewardText(reward))))))), eventParticipation && React.createElement("p", {
    "data-rhythm-event-participation": true,
    className: "rounded-2xl border border-fuchsia-300/40 bg-fuchsia-500/5 p-2 text-[10px] leading-tight text-slate-200"
  }, React.createElement("b", {
    className: "text-fuchsia-200"
  }, "参加報酬"), "\u3000", eventWeekly ? `その週に${eventParticipation.plays}回遊ぶと` : `対象曲を${eventParticipation.songs}曲全て遊ぶと`, " ", rhythmEventParticipationText(eventParticipation)), eventWeekly && React.createElement("p", {
    style: JA_WRAP_STYLE,
    "data-rhythm-week-score-rule": true,
    className: "rounded-2xl border border-fuchsia-300/40 bg-fuchsia-500/5 p-2 text-[10px] leading-tight text-slate-200"
  }, React.createElement("b", {
    className: "text-fuchsia-200"
  }, "スコアの数え方"), "\u3000その週に遊んだぶんを", React.createElement("b", {
    className: "text-white"
  }, "全て足します"), jaWrap('。曲も難易度も問わず、同じ曲を何度遊んでもそのつど積み上がります（上限なし）。満点は難易度ごとに違います（EASY 80万〜MASTER 100万）。「総合」タブが曲ごとのベストを合計するのに対し、こちらは'), React.createElement("b", {
    className: "text-white"
  }, "遊んだ量"), "で競います。"), !eventWeekly && React.createElement("p", {
    style: JA_WRAP_STYLE,
    "data-rhythm-event-loop-bonus": true,
    className: "rounded-2xl border border-amber-300/40 bg-amber-500/5 p-2 text-[10px] leading-tight text-slate-200"
  }, rhythmLoopCampaignAt(Date.now()) && RELEASE_FLAGS.rhythmEventPoints === true ? React.createElement(React.Fragment, null, React.createElement("b", {
    className: "text-amber-200"
  }, "∞周回 ×", rhythmLoopCampaignAt(Date.now()).loopScale), "\u3000", jaWrap(`キャンペーン中は、クイックの∞周回を裏で回しながらモンヒロビートを演奏すると、どの曲でも入る周回数がいつもの${rhythmLoopCampaignAt(Date.now()).loopBoost}倍になります`)) : React.createElement(React.Fragment, null, React.createElement("b", {
    className: "text-amber-200"
  }, "∞周回 ×", RHYTHM_PLAY_RUN_LOOP_EVENT_SCALE), "\u3000", jaWrap('クイックの∞周回を裏で回しながら対象曲を演奏すると、入る周回数がふだん（×'), RHYTHM_PLAY_RUN_LOOP_SCALE, "）の", RHYTHM_PLAY_RUN_LOOP_EVENT_SCALE, "倍になります")), rhythmEventPlayBonusRates(eventDefinition) && React.createElement("div", {
    style: JA_WRAP_STYLE,
    "data-rhythm-event-play-bonus": true,
    className: "rounded-2xl border border-fuchsia-300/40 bg-fuchsia-500/5 p-2 text-[10px] leading-tight text-slate-200"
  }, React.createElement("b", {
    className: "text-fuchsia-200"
  }, "回数ボーナス"), "\u3000", jaWrap('対象曲を遊んだ回数ぶん、自分のベストスコアに加点されます（上限なし）。ランキングに出ている点は加点込みで、「詳細」「内訳」から素点との内訳を見られます。'), React.createElement("ul", {
    className: "mt-1 space-y-0.5"
  }, rhythmScoredDifficultyIds().map(id => React.createElement("li", {
    key: id,
    className: "flex items-baseline gap-2"
  }, React.createElement("b", {
    className: "w-14 shrink-0 font-black text-fuchsia-200"
  }, RHYTHM_DEMO_DIFFICULTY_LABELS[id]?.name || id), React.createElement("span", {
    className: "min-w-0 flex-1 text-slate-200"
  }, rhythmEventPlayBonusPercentText(id)))))), React.createElement("p", {
    style: JA_WRAP_STYLE,
    className: "text-[9px] leading-relaxed text-slate-400"
  }, "報酬は", eventWeekly ? 'その週が終わったあと' : 'イベントが終わったあと', jaWrap('、ゲームを開いたときに受け取れます。受け取れるのは'), eventWeekly ? '切り替わりから' : '終了から', "2週間までです。順位は", eventWeekly ? '切り替わった' : '終了した', jaWrap('時点で決まるので、遅れて受け取っても内容は変わりません。'))), React.createElement("button", {
    type: "button",
    "data-rhythm-event-detail-close": true,
    onClick: () => setEventDetailOpen(false),
    className: "mt-3 w-full min-h-[50px] rounded-2xl bg-white text-sm font-black text-black active:scale-95"
  }, "閉じる"))));
}
