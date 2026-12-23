// オプションの作り直しの見本。ゲームの画面の上に、案の画面を重ねて描く(本体には入れない)。
// 石・板・枠は 42-refresh-f.jsx の道具をそのまま使う。真ん中の見本は、本物の「見てみる」の画面を撮ったコマ
const fs = require('fs'), path = require('path'); const ROOT = '/home/user/monhero';
const babel = require(path.join(ROOT, 'tools/node_modules/@babel/core'));
const src = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/42-refresh-f.jsx'), 'utf8');
const js = babel.transformSync(src, { configFile: false, babelrc: false, presets: [[require.resolve(path.join(ROOT, 'tools/node_modules/@babel/preset-react')), { runtime: 'classic' }]] }).code;
const K = new Function('homeRefreshOn', 'document', js + '\nreturn {rfbPlate,rfbStone,rfbCut,RFB_INSET,RFB_CARVE,refreshBeatFrame,refreshBeatSvg,RFB_PLATES,RFB_ST,RFB_MARKS};')(() => true, {});
const V = { gold: { rim: ['#fff3c0', '#e0ad45', '#8a5a18', '#f4d27c'], under: '#2a1c08' }, iron: { rim: ['#cfc6f2', '#8d80c4', '#4b4180', '#a99ddb'], under: '#130c33', w: 2 }, main: { rim: ['#fff8dc', '#ffe08a', '#a86f1c', '#fff0b8'], under: '#6b430f', line: '#8a5510' }, sel: { rim: ['#fff3c0', '#e0ad45', '#8a5a18', '#f4d27c'], under: '#4a3110' }, key: { rim: ['#fff3c0', '#e0ad45', '#8a5a18', '#f4d27c'], under: '#4a3110' } };
const vars = Object.entries(V).map(([k, o]) => `--rfb-${k}:${K.refreshBeatFrame({ ...o, T: K.RFB_PLATES[k][0], c: K.RFB_PLATES[k][1] })}`).join(';');
const mark = (p) => K.refreshBeatSvg(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'>${p}</svg>`);
// 8つの石。mark は線の絵
const STONES = [
  ['speed', '速さ', '6.0', "<path d='M3 5l7 7-7 7zM12 5l7 7-7 7z'/>"], ['size', '大きさ', '100%', "<path d='M3 9h18v6H3z'/>"], ['line', '線の高さ', '20%', "<path d='M2 16h20v3H2zM12 3l5 6h-3v5h-4V9H7z'/>"], ['time', 'タイミング', '0ms', "<path d='M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 3a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm-1 2h2v5l4 2-1 2-5-3z'/>"],
  ['bgm', '曲の音', '100', "<path d='M9 4l11-2v13.500a3.500 3.500 0 1 1-2.500-3.300V7L11.500 8.200v9.300A3.500 3.500 0 1 1 9 14.200z'/>"], ['tap', '叩く音', '70', "<path d='M3 9v6h4l6 5V4L7 9zM16 8a5 5 0 0 1 0 8zM17 4a9 9 0 0 1 0 16z'/>"], ['text', '判定の字', '出す', "<path d='M4 4h16v4h-6v12h-4V8H4z'/>"], ['look', '派手さ', 'ふつう', "<path d='M12 2l2.500 7.500H22l-6 4.500 2.300 8L12 17.500 5.700 22 8 14 2 9.500h7.500z'/>"],
];
const FULL = { speed: 'ノーツの速さ', size: 'ノーツの大きさ', line: '叩く線の高さ', look: '見た目の派手さ' };
const HINT = { speed: '流れてくる速さ。判定は変わらない', size: '見た目だけ。判定は変わらない', line: '上げると指が届きやすい', look: '光と動きの量を1回で決める' };
const css = `
.ox{position:fixed;inset:0;z-index:2147483000;overflow:hidden;${vars};color:#f6f0ff;background:linear-gradient(#1a1436b0,#0d0a1fdc),${K.RFB_ST} 0 0/240px,#2a2152;font-weight:900}
.ox *{box-sizing:border-box}.ox button{font:inherit;color:inherit;border:0;background:none;padding:0}
.ox header{position:relative;display:flex;align-items:center;gap:6px;height:var(--hd);padding:0 10px;background:${K.rfbStone('#352a63', 40, 10, '#ffffff14,#0000 40%,#0006')};border-bottom:3px solid #e0ad45;box-shadow:0 4px 8px #0008}
.ox .back{display:flex;align-items:center;gap:2px;min-width:74px;height:44px;font-size:13px;color:#d9d0f6}.ox .back::before{content:"";width:19px;height:19px;background:currentColor;-webkit-mask:${mark(K.RFB_MARKS.back)} center/contain no-repeat;mask:${mark(K.RFB_MARKS.back)} center/contain no-repeat}
.ox h2{margin:0;font-size:20px;letter-spacing:.03em;${K.RFB_CARVE}}
.ox .full{margin-left:auto;height:40px;padding:0 12px;font-size:12px;color:#efe8ff;${K.rfbPlate('#54479a', 120, 30, 'iron')}}
.ox .now{display:flex;align-items:center;justify-content:center;gap:12px;height:var(--nw);padding-bottom:3px}
.ox .now b{font-size:16px}.ox .now small{display:block;font-size:11px;font-weight:700;color:#cfc4f2;line-height:1.35}.ox .now strong{min-width:86px;text-align:right;font-size:32px;line-height:1;letter-spacing:-.03em;color:#ffe09a;text-shadow:0 -1.5px 0 #5b3503,0 3px 4px #000b;font-variant-numeric:tabular-nums}
.ox .mid{display:flex;align-items:center;justify-content:center;gap:9px}
.ox .phone{position:relative;flex:none;width:var(--pw);height:var(--ph);overflow:hidden;background:#05030c;box-shadow:0 0 0 2px #05030c,0 0 0 5px #8a5a18,0 0 0 6px #ffe39a,0 6px 14px #000c}
.ox .phone img{display:block;width:100%;height:100%}
.ox .pm{flex:none;display:flex;align-items:center;justify-content:center;width:var(--bw);height:var(--bh);font-size:38px;line-height:1;color:#fff6dc;${K.RFB_CARVE};${K.rfbPlate('#5b4fa0', 150, 40, 'gold')}}
.ox .pm.on{filter:brightness(1.35)}
.ox .stones{display:grid;grid-template-columns:repeat(var(--sc),minmax(0,1fr));gap:6px;padding:0 10px}
.ox .st{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;height:var(--sh);color:#d9d0f6;background:${K.RFB_INSET};box-shadow:inset 0 0 0 1px #5a4d92;clip-path:${K.rfbCut(7)}}
.ox .st b{font-size:var(--sl);line-height:1.15;white-space:nowrap;letter-spacing:-.02em}.ox .st i{font-style:normal;font-size:15px;line-height:1.1;color:#ffe09a;font-variant-numeric:tabular-nums}
.ox .st[data-on="1"]{color:#fff;clip-path:none;${K.rfbPlate('#7a6cb8', 20, 50, 'key')}}
.ox footer{position:absolute;left:0;right:0;bottom:0;display:flex;gap:9px;padding:8px 10px 9px;background:${K.rfbStone('#3b3070', 80, 60, '#ffffff1f,#0000 30%,#0007')};border-top:3px solid #e0ad45}
.ox footer button{height:var(--fh)}.ox .more{flex:1.25;font-size:15px;color:#fff6dc;${K.RFB_CARVE};${K.rfbPlate('#5b4fa0', 150, 40, 'gold')}}.ox .more small{font-size:11px;color:#d9d0f6}
.ox .save{flex:1;font-size:18px;color:#2f1b02;text-shadow:0 1px 0 #fff8;${K.rfbPlate('#e8b850', 20, 70, 'main')}}.ox .save.off{font-size:14px;color:#cfc4f2;text-shadow:none;background:${K.RFB_INSET}!important;border-image:none!important;border-width:0!important;box-shadow:inset 0 0 0 1px #5a4d92!important}
.ox .seg{display:flex;gap:6px;justify-content:center;padding:0 10px}.ox .seg button{flex:1;height:44px;font-size:14px;color:#d9d0f6;background:${K.RFB_INSET};box-shadow:inset 0 0 0 1px #5a4d92;clip-path:${K.rfbCut(7)}}.ox .seg button.on{color:#fff6d8;clip-path:none;${K.rfbPlate('#7a6cb8', 20, 50, 'key')}}
/* 横 */
.ox[data-land="1"] .wrap{display:flex;gap:10px;height:calc(100% - var(--hd));padding:6px 10px 8px}.ox[data-land="1"] .l{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:space-between}.ox[data-land="1"] .r{flex:none;width:var(--rw);display:flex;flex-direction:column;justify-content:space-between}
.ox[data-land="1"] .stones{padding:0}.ox[data-land="1"] footer{position:static;padding:0;border:0;background:none}
/* 奥の棚 */
.ox .crop{position:relative;height:var(--ch);overflow:hidden;background:#05030c;border-bottom:3px solid #e0ad45}.ox .crop img{position:absolute;left:50%;width:var(--cw);transform:translateX(-50%);bottom:var(--cb)}
.ox .rows{display:flex;flex-direction:column;gap:0;padding:4px 10px}.ox .rw{display:flex;align-items:center;gap:8px;min-height:var(--rh);padding:0 8px;border-bottom:1px solid #3a2f68;font-size:15px}.ox .rw em{margin-left:auto;font-style:normal;font-size:13px;color:#cfc4f2}.ox .rw em.ch{color:#ffe09a}.ox .rw small{font-size:11px;font-weight:700;color:#b9aede}.ox .rw::after{content:"";width:9px;height:9px;border:solid #b9aede;border-width:2px 2px 0 0;transform:rotate(45deg)}
.ox .rw[data-open="1"]{flex-wrap:wrap;padding:8px 10px 10px;margin:5px 0;border:0;${K.rfbPlate('#4d4188', 40, 20, 'sel')}}.ox .rw[data-open="1"]::after{content:none}.ox .rw .in{flex:1 0 100%;display:flex;align-items:center;gap:8px}.ox .rw .in .pm{--bw:64px;--bh:46px;font-size:28px}.ox .rw .in strong{flex:1;text-align:center;font-size:24px;color:#ffe09a}
.ox .tools{display:flex;gap:8px;padding:7px 10px 3px}.ox .find{flex:1;display:flex;align-items:center;height:40px;padding:0 12px;font-size:13px;font-weight:700;color:#a79bd0;background:#0d081f;box-shadow:inset 0 2px 4px #000,0 0 0 1px #5a4d92}.ox .chg{height:40px;padding:0 10px;font-size:12px;color:#efe8ff;${K.rfbPlate('#463a80', 60, 20, 'iron')}}
`;
const SIZE = {
  tate: { hd: 50, nw: 56, pw: 236, ph: 511, bw: 62, bh: 118, sc: 4, sh: 58, sl: '13px', fh: 48 }, s320: { hd: 46, nw: 46, pw: 168, ph: 298, bw: 58, bh: 92, sc: 4, sh: 46, sl: '11.5px', fh: 44 },
  yoko: { hd: 46, nw: 46, pw: 460, ph: 213, bw: 62, bh: 118, sc: 2, sh: 60, sl: '13px', fh: 48, rw: 208, land: 1 },
};
const html = ({ size = 'tate', on = 'speed', vals = {}, frame = '', press = '', dirty = false }) => {
  const z = SIZE[size], st = STONES.map(([id, name, v]) => `<div class="st" data-on="${id === on ? 1 : 0}"><b>${name}</b><i>${vals[id] || v}</i></div>`).join(''), cur = STONES.find((s) => s[0] === on);
  const head = `<header><button class="back">戻る</button><h2>オプション</h2><button class="full">大きく見る</button></header>`;
  const now = `<div class="now"><div><b>${FULL[on] || cur[1]}</b><small>${HINT[on] || ''}</small></div><strong>${vals[on] || cur[2]}</strong></div>`;
  const mid = `<div class="mid"><button class="pm${press === '-' ? ' on' : ''}">−</button><div class="phone"><img src="${frame}"></div><button class="pm${press === '+' ? ' on' : ''}">＋</button></div>`;
  const foot = `<footer><button class="more">くわしい設定${z.land ? '' : ' <small>82個</small>'}</button><button class="save${dirty ? '' : ' off'}">${dirty ? '保存' : '保存済み'}</button></footer>`;
  const style = Object.entries(z).filter(([k]) => k !== 'land').map(([k, v]) => `--${k}:${typeof v === 'number' && k !== 'sc' ? v + 'px' : v}`).join(';');
  const body = z.land ? `<div class="wrap"><div class="l">${now}${mid}<div style="height:2px"></div></div><div class="r"><div class="stones">${st}</div>${foot}</div></div>` : `${now}${mid}<div class="stones" style="margin-top:${size === 's320' ? 9 : 14}px">${st}</div>${foot}`;
  return `<div class="ox" data-land="${z.land || 0}" style="${style}">${head}${body}</div>`;
};
const SHELVES = [['ノーツと道', 20, 1], ['判定とコンボ', 19, 0], ['背景・曲名・歌詞', 11, 0], ['音', 8, 0], ['遊び方・みんなで', 7, 0], ['軽さと熱さ', 6, 2], ['空のノーツ', 6, 0], ['マスモン', 5, 0]];
const deep = ({ size = 'tate', frame = '', shelf = '' }) => {
  const s = size === 's320', ch = s ? 150 : 236, style = `--hd:${s ? 46 : 50}px;--ch:${ch}px;--cw:${s ? 200 : 250}px;--cb:${s ? -46 : -64}px;--rh:${s ? 44 : 48}px;--bw:64px;--bh:46px`;
  const crop = `<div class="crop"><img src="${frame}"></div>`, foot = `<footer style="--fh:${s ? 44 : 48}px"><button class="more" style="font-size:13px">最初の設定に戻す</button><button class="save off">保存済み</button></footer>`, tools = `<div class="tools"><div class="find">言葉でさがす</div><button class="chg">変えた物だけ 3</button></div>`;
  if (!shelf) return `<div class="ox" style="${style}"><header><button class="back">戻る</button><h2>くわしい設定</h2></header>${crop}${tools}<div class="rows">${SHELVES.map(([n, c, x]) => `<div class="rw">${n}<em class="${x ? 'ch' : ''}">${x ? `${x}つ変えた` : `${c}個`}</em></div>`).join('')}</div>${foot}</div>`;
  const R = [['ノーツの色', '標準'], ['ノーツの形', '標準'], ['出てくる場所', '', 1], ['奥をかくす', '0%'], ['道の形', '月蝕'], ['カメラの動き', '切'], ['ノーツの光の強さ', 'おまかせ'], ['押したレーンが光る', '控えめ']];
  return `<div class="ox" style="${style}"><header><button class="back">戻る</button><h2>ノーツと道</h2></header>${crop}<div class="rows" style="padding-top:2px">${R.map(([n, v, open]) => open ? `<div class="rw" data-open="1"><span>${n}</span><small style="margin-left:auto">手前から出す・奥から出す</small><div class="in"><button class="pm">−</button><strong>0</strong><button class="pm">＋</button></div></div>` : `<div class="rw">${n}<em>${v}</em></div>`).join('')}</div>${foot}</div>`;
};
module.exports = { css, html, deep, STONES };
