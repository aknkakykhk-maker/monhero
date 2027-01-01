#!/usr/bin/env node
// モンヒロサクセス(育成の画面・回2)を本物のブラウザで開き、画面ごとの止め絵を撮る。あわせて「真っ白にならない・字が枠からはみ出さない」を見る。
// あわせて、押せる大きさ・字の小ささ・横画面・大きい文字の見張りは success-layout-check.js が回す。
//
//   node tools/success/success-shoot.js                 … 縦390×844 で全部の画面を開いて確かめる(撮らない)
//   SHOT_SIZES=base,land … 大きさの名札を並べると、その大きさだけ撮る
//   SHOT_DIR=<フォルダ> node tools/success/success-shoot.js … 縦390×844・横844×390・幅320×568 で撮る
//
// 入口はデバッグ設定だけなので、ここでは画面の部品(MonheroSuccessScreen)を直接置いて開く。
// 途中の育成は、芯(data/monhero-success.js)で決まった手を打って作り、保存のキー(mh_monsuc_run_v1)へ入れてから開く。
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
// SHOT_REV=<コミット> … ゲームの画面だけその版から配る(社長の指摘の較正。tools/browser/serve-rev.js)
const serveRev = require('../browser/serve-rev');
const FROM_REV = serveRev.make(ROOT);
const beta4 = require('./beta4-copy'); // MSX_B4=1 … 印 monsucBeta4 を入れた写しで見る
// 撮った止め絵ごとに大きさの釣り合いを測り、置き場の _measure.jsonl に残す(tools/browser/ui-measure.js。UI_MEASURE=0 で止める)
const uiMeasure = require('../browser/ui-measure');
const SHOT_DIR = process.env.SHOT_DIR || '';
// SHOT_STABLE=<時刻のミリ秒> … 撮り比べ(tools/browser/visual-compare-check.js)から呼ばれたとき。時計と乱数を固定し、動く所を控えて撮る(tools/browser/stable-shot.js)
const STABLE = Number(process.env.SHOT_STABLE) || 0;
const stableShot = require('../browser/stable-shot');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
let chromium;
try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
const { quietBootSeed, updateNoticeSeed } = require(path.resolve(__dirname, '..', 'boot', 'quiet-boot-seed'));
const { scanTextWrap } = require(path.resolve(__dirname, '..', 'playbot', 'lib', 'text-wrap')); // 言葉・値の途中の折れ(r1114-077)
const { measureBtnPixels } = require('./msx-btn-pixel'); // 実際に描いた画素で、ボタンの字・記号の真ん中を測る(r1115-066)
const { msxUiRulesMeasure, msxScrollStripTexts, BLANK_MAX } = require('./msx-ui-rules'); // 画面の決まり(docs/spec/MONSUC_UI.md)の見張り
const PORT = Number(process.env.SHOT_PORT) || 8971; // ほかの検査と同時に回すときは SHOT_PORT で替える
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' };

// ページの中で: 芯を読み、決まった手で途中の育成を作る(kind で場面を選ぶ)
const makeRun = async (kind) => {
  /* global msxLoad, msxSuc, MSX_KEYS */
  await msxLoad();
  const SUC = msxSuc.SUC;
  const team = ['Tiger', 'Undine', 'Golem', 'Pixie', 'Suezo', 'Kyubi'].filter((x) => SUC.speciesList.includes(x)).map((species) => ({ kind: 'base', species }));
  let s = SUC.newRun({ id: 'shot-run-1', species: 'Mocchi', aid: kind === 'atsu' ? 'atsu' : 'mua', team, aidBondLv: 4, carry: ['dango', 'kibidango'], bag: { juice: 1 } });
  const goal = kind === 'early' ? 1 : 21;
  let guard = 0;
  while (s.turn < goal && !s.over && guard++ < 200) {
    const v = SUC.peek(s);
    if (kind === 'ki' && v.period && v.period.at === 1 && v.period.index > 0) break; // 章の終わり: 期が替わった最初のターンで止める
    let a;
    if (v.can.includes('cond')) a = { kind: 'cond' };
    else if (v.can.includes('retry')) a = { kind: 'retry' };
    else if (s.hp < s.hpMax * 0.45) a = { kind: 'rest' };
    else {
      const keys = Object.keys(v.cards).filter((k) => k.startsWith('light:') || k.startsWith('train:'));
      keys.sort((x, y) => (v.cards[y].mult - v.cards[x].mult));
      a = { kind: v.cards[keys[0]].kind, stat: v.cards[keys[0]].stat };
    }
    s = SUC.act(s, a).state;
    if (s.last && ['train', 'light', 'heavy', 'shugyo'].includes(s.last.kind)) s = SUC.react(s, 'praise').state;
    if (SUC.peek(s).issa) s = SUC.issa(s, 'none').state;
    s = SUC.endTurn(s).state;
    let g2 = 0; while (s.battle && g2++ < 5) { const opp = SUC.opponents(s); s = SUC.settle(s, opp.map(() => true)).state; }
  }
  // 能力の上限アップ(r1115-103): 999 を超えた能力の子(4桁の数がはみ出さないか・ゲージの紫の帯)
  if (kind === 'over') s = { ...s, cap: { life: 1500, pow: 999, wise: 1800, hit: 3200, eva: 1200, tough: 999 }, stats: { ...s.stats, hit: 3123, wise: 1789, life: 1234, eva: 1001 } };
  if (kind === 'crowd' && !SUC.__crowd) { const orig = SUC.peek; msxSuc = { ...msxSuc, SUC: { ...SUC, __crowd: 1, peek: (st) => { const v = orig(st); Object.values(v.cards || {}).forEach((c) => { if (c.stat) { c.members = st.team.map((m, i) => i); c.aid = true; } }); return v; } } }; } // 仲間が最大人数(編成全員+助手)集まった札の並び(r1208 社長「集まったモンスターがはみ出してる」)。芯は凍っているので写しを置く。見た目を撮るだけ
  if (kind === 'yosu') s = { ...s, yosu: { sabori: { visits: 0 } } };
  if (kind === 'buff') s = { ...s, hirameki: true, ev: { ...s.ev, buff: [{ k: 'yaruki', left: 2 }, { k: 'neboke', left: 1 }] } }; // ひとときの状態の札(r1119-029): 良い=緑・悪い=赤・💡コツをつかんだ
  if (kind === 'ama14') s = { ...s, ama: 14, fear: 10 }; // 甘え度が少し多い所からほめる: 差が5になって育成方針が「甘い」に変わる(r1115-059)
  if (kind === 'bagall') s = { ...s, bag: Object.fromEntries(Object.keys(SUC.ITEMS).filter((k) => SUC.ITEMS[k].use === 'during').map((k) => [k, 1])) }; // 持ち物の升目に育成中に使う物を全部並べる(名前の折れを見る)
  if (kind === 'ki') { const pv = SUC.peek(s).period.index - 1; const pw = SUC.evaluate(s).power; s = { ...s, fameTotal: Math.max(s.fameTotal || 0, 1000) }; return { v: 1, id: s.id, s, nick: 'もちまる', colors: [], from: { base: 'Mocchi' }, items: [], used: 0, phase: 'turn', out: null, log: [], startAt: 1, ki: { p: pv, fame: 0, power: Math.max(0, pw - 616) } }; }
  const run = { v: 1, id: s.id, s, nick: 'もちまる', colors: [], from: { base: 'Mocchi' }, items: ['juice', 'dango'], used: 0, phase: 'main', out: null, log: [], startAt: 1 };
  return run;
};

(async () => {
  const server = await new Promise((r) => { const s = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (f.startsWith(ROOT) && serveRev.serve(FROM_REV, ROOT, f, res, TYPES[path.extname(f)])) return;
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); const on = beta4.body(f); if (on !== null) { res.end(on); return; } fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errors = [];
  // [幅, 高さ, 名札, 文字の倍率]。大きい文字設定は、画面の中の文字を 1.3 倍にして真似る
  const sizesAll = process.env.SHOT_QUICK ? [[390, 844, '']] : [[390, 844, ''], [390, 664, 'ip'], [844, 390, 'land'], [667, 375, 'land667'], [320, 568, 's320'], [390, 844, 'big', 1.3], [844, 390, 'landbig', 1.3], [320, 568, 's320big', 1.3]];
  // SHOT_SIZES=land,big のように名札を並べると、その大きさだけ撮る(縦390の名札は空なので "base")。success-layout-check が大きさごとに分けて同時に回すために使う
  const onlySizes = (process.env.SHOT_SIZES || '').split(',').map((x) => x.trim()).filter(Boolean);
  // s568 = 小さい横 568×320(見た目の点検 visual-shoot.js --monsuc-deep が名指しするときだけ撮る。r1119-014 PR3 の続き)
  // pc = PC 1280×800(名指ししたときだけ。モンサクは縦と PC を見る r1119-026)
  // a360 = Android 縦 360×800(名指ししたときだけ。テストの人の端末 r1208)
  const sizes = onlySizes.length ? [...sizesAll, [568, 320, 's568'], [1280, 800, 'pc'], [360, 800, 'a360']].filter(([, , tag]) => onlySizes.includes(tag || 'base')) : sizesAll;
  // [名前, 作る育成, 開いたあとの操作]
  // H0・H1 はモンサクのホーム(育成なし・途中の育成あり。2026-11-14 作り直し)
  const SHOTS_ALL = [
    ['H0', null, []], ['H1', 'mid', []],
    ['RW1', 'mid', ['cont', 'wait:3300']], ['RW2', 'mid', ['cont', 'wait:7800']], ['RW3', 'mid', ['cont', 'wait:11500']], ['RW4', 'mid', ['cont', 'wait:15000']], ['RW5', 'mid', ['cont', 'wait:19600']], // 育成ホームの歩き回り(r1115-052)
    ['OV1', 'over', ['cont']], ['OV2', 'over', ['cont', 'train']], ['OV3', 'over', ['cont', 'stats']], ['OV4', 'over', ['cont', 'detail']], ['OV5', 'over', ['cont', 'train', 'go', 'next']], // 上限アップ(r1115-103)
    ['DX4', null, ['seeall', 'dexopen', 'dexrow:0']], ['DX5', null, ['seeall', 'dexopen', 'dexrow:0', 'dexch:0']], ['DX6', null, ['seeall', 'dexopen', 'dexrow:0', 'dexch:0', 'dexback']], ['DX7', null, ['seeall', 'dexopen', 'dexrow:0', 'dexch:0', 'dexback', 'dexback']], // 図鑑の読む画面: 押す前・押した後・戻った後・一覧へ(r1115-144)
    ['DX1', null, ['seeall', 'dexopen', 'dextab:daily']], ['DX2', null, ['seeall', 'dexopen', 'dextab:daily', 'dexrow:0']], ['DX3', null, ['seeall', 'dexopen', 'dextab:team', 'dexrow:0']], // イベント図鑑(r1115-144・145)
    ['HB1', null, ['basemon']], ['HB4', null, ['basemon', 'scrollend']], ['HB2', null, ['basemon', 'bmpick:Snegurochka']], ['HB3', null, ['basemon', 'bmpick:Snegurochka', 'scrollend']], // ホームのベースモン(r1115-043)
    ['S0', null, ['new']], ['S0D', null, ['new', 'scndetail']], // ストーリー選択(2026-11-14)。S1〜S6 はその「次へ」のあと
    ['TP1', null, ['new', 'next', 'pickmon:Snegurochka', 'detail']], ['TP2', null, ['new', 'next', 'pickmon:Snegurochka', 'detail', 'cell:2-1', 'altopen']], ['TP3', null, ['new', 'next', 'pickmon:Snegurochka', 'detail', 'cell:2-1', 'altopen', 'altopt:sk-0480']], // 技の升の選び(被った升の ⇄ → 窓 → 選ぶ)
    ['S1', null, ['new', 'next']], ['S1U', null, ['unlockall', 'new', 'next']], ['S1UG', null, ['unlockall', 'new', 'next', 'pickmon:Golem']], ['S1D', null, ['new', 'next', 'detail']], ['S1A', null, ['new', 'next', 'detail', 'scrollend']], ['S1F', null, ['new', 'next', 'detail', 'tab:feat']], ['S1Z', null, ['seedfuse', 'new', 'next', 'tabfuse', 'pickfirst']], ['S1ZD', null, ['seedfuse', 'new', 'next', 'tabfuse', 'pickfirst', 'detail']],
    ['S2', null, ['new', 'next', 'next']], ['S2P', null, ['new', 'next', 'next', 'slot:1']], ['S2B', null, ['new', 'next', 'next', 'slot:1', 'base:Golem']], ['S2G', null, ['new', 'next', 'next', 'gather']], ['S2E', null, ['new', 'next', 'next', 'effects']], ['S2F', null, ['new', 'next', 'next', 'slot:5']], ['S2FL', null, ['new', 'next', 'next', 'slot:5', 'friendtab']], ['S2FD', null, ['new', 'next', 'next', 'slot:5', 'friendtab', 'fpdetail']], ['S2FT', null, ['new', 'next', 'next', 'slot:5', 'friendtab', 'fpdetail', 'tabtech']], ['S2FX', null, ['new', 'next', 'next', 'slot:5', 'friendtab', 'fpdetail2', 'tabassist']], ['S2T', null, ['seedteam', 'new', 'next', 'next', 'teamauto']], ['S2TP', null, ['seedteam', 'new', 'next', 'next', 'teamauto', 'slot:0']], ['S2EA', null, ['seedteam', 'new', 'next', 'next', 'teamauto', 'effects']], ['S2EB', null, ['seedteam', 'new', 'next', 'next', 'teamauto', 'effects', 'efrow:0']], ['S2EC', null, ['seedteam', 'new', 'next', 'next', 'teamauto', 'effects', 'efmon']], ['S2TD', null, ['seedteam', 'new', 'next', 'next', 'teamauto', 'slot:0', 'tpdetail']], ['S2TD2', null, ['seedteam', 'new', 'next', 'next', 'teamauto', 'slot:0', 'tpdetail', 'asdcard']], // アシスト詳細(r1119-011) // 効果のある編成(④段2) // 編成の選ぶ画面・効果一覧・フレンドの一覧(r1115-096)
    ['S3', null, ['new', 'next', 'next', 'next']], ['S4', null, ['new', 'next', 'next', 'next', 'next']], ['S4L', null, ['new', 'next', 'next', 'next', 'next', 'carryall', 'carry:oil']], ['S4E', null, ['new', 'next', 'next', 'next', 'next', 'scrollend']],
    ['S5', null, ['new', 'next', 'next', 'next', 'next', 'next']], ['S6', null, ['new', 'next', 'next', 'next', 'next', 'next', 'next']],
    ['BI', null, ['new', 'next', 'next', 'next', 'next', 'next', 'next', 'begin']], // 円盤石から生まれる演出の途中(右下のスキップ・2026-11-20)
    ['IN', null, ['new', 'next', 'next', 'next', 'next', 'next', 'next', 'begin', 'birthSkip']], ['IN2', null, ['new', 'next', 'next', 'next', 'next', 'next', 'next', 'begin', 'birthSkip', 'introNext', 'introNext']], // 育成の始まりの場面(2026-11-14)
    ['M1', 'mid', ['cont']], ['M1P', 'mid', ['cont', 'partyopen']], ['M2', 'yosu', ['cont']], ['M3', 'mid', ['cont', 'bag']], ['M3A', 'bagall', ['cont', 'bag']], ['T1', 'mid', ['cont', 'train']], ['T1X', 'crowd', ['cont', 'train']], ['T2', 'mid', ['cont', 'train', 'swipe']], ['T3', 'mid', ['cont', 'train', 'scrub']], ['T4', 'mid', ['cont', 'train', 'scrubup']], ['T5', 'mid', ['cont', 'train', 'cmtap']], ['Q0', 'mid', ['ki']], ['Q1', 'mid', ['ki', 'kitap']], ['R1', 'mid', ['cont', 'rest']],
    ['M1A', 'mid', ['cont', 'apt']], ['K3A', 'mid', ['cont', 'apt', 'train', 'go', 'next']], // 能力の列を押して素質の表示に(2026-11-14)
    ['K1', 'mid', ['cont', 'train', 'go']], ['K3', 'mid', ['cont', 'train', 'go', 'next']], ['K5', 'mid', ['cont', 'train', 'go', 'next', 'praise']],
    ['I1', 'mid', ['cont', 'issa']], ['I1V', 'mid', ['vidforce:alpha', 'vidrate:0.35', 'cont', 'issa', 'wait:2600', 'wait:4200', 'wait:3000']], ['I1B', 'mid', ['vidforce:bg', 'vidrate:0.35', 'cont', 'issa', 'wait:2600', 'wait:4200', 'wait:3000']], ['I1VR', 'mid', ['vidforce:alpha', 'cont', 'mark', 'issa', 'wait:5000']], ['I1BR', 'mid', ['vidforce:bg', 'cont', 'mark', 'issa', 'wait:5000']], ['P1', 'mid', ['cont', 'stats']], ['P2', 'mid', ['cont', 'stats', 'ptsup:wise', 'ptsup:pow']], ['P3', 'mid', ['cont', 'stats', 'ptsauto']], ['M1D', 'mid', ['cont', 'detail']], ['M1DT', 'mid', ['cont', 'detail', 'cell:3-1', 'wait:700']], ['M1DE', 'mid', ['cont', 'detail', 'cell:3-1', 'scrollend']], // 升を押すと、下の技の説明まで送る(M1D 2026-11-20) ['M1F', 'mid', ['cont', 'detail', 'tab:feat']],
    ['E1', 'mid', ['cont', 'event']], ['E1S', 'mid', ['cont', 'event', 'pow']], ['CLS', 'yosu', ['cont', 'clinic', 'pow']], ['E3', 'mid', ['cont', 'event', 'three']], ['E4', 'mid', ['cont', 'event', 'three', 'long']],
    // 叱る・褒める(2026-11-14 場面ごとの選択肢と、選んだあとの札)
    ['R1', 'mid', ['react:great']], ['R1b', 'mid', ['react:great', 'how:praise']], ['R2', 'mid', ['react:fail']], ['R2b', 'mid', ['react:fail', 'how:scold']],
    // トレーニングの途中で持ち物を使う → 同じトレーニングへ戻って見込みが変わる(TB1 前・TB2 持ち物・TB3 使った後)/ 声援・一撃(TB4 選ぶ所・TB5 押した後・TB6 やった後)
    ['TB1', 'bagall', ['cont', 'train']], ['TB2', 'bagall', ['cont', 'train', 'bag', 'btn:セメール']], ['TB3', 'bagall', ['cont', 'train', 'bag', 'btn:セメール', 'btn:を使う$', 'w2500', 'css:.msx-ifx', 'w900']],
    // 修行の画面の持ち物: 技を選ぶ → 持ち物 → 汁を使う → 同じ行き先と技のまま戻り、覚える率が変わる
    ['TB7', 'bagall', ['cont', 'btn:^(⚔ ?)?修行', 'w400', 'css:[data-msx-quest-bag]']], ['TB8', 'bagall', ['cont', 'btn:^(⚔ ?)?修行', 'w400', 'css:[data-msx-quest-bag]', 'btn:赤汁', 'btn:を使う$', 'w2500', 'css:.msx-ifx', 'w900']], ['TB9', 'bagall', ['cont', 'btn:^(⚔ ?)?修行', 'w400']],
    ['TB4', 'mid', ['patch:{"ax3":{"e":9,"n":0,"c":"___"}}', 'cont', 'train']], ['TB5', 'mid', ['patch:{"ax3":{"e":9,"n":0,"c":"___"}}', 'cont', 'train', 'btn:キラキラ声援']], ['TB6', 'mid', ['patch:{"ax3":{"e":9,"n":0,"c":"___"}}', 'cont', 'train', 'btn:キラキラ声援', 'go', 'w1500']],
    ['R3', 'mid', ['react:sab']], ['R3b', 'mid', ['react:sab', 'how:scold']], ['R4', 'mid', ['react:shugyo']], ['R4b', 'mid', ['react:shugyo', 'how:praise']],
    ['PL1', 'ama14', ['cont', 'train', 'go', 'next', 'praise', ...(beta4.B4 ? [] : ['next']), 'ho:read', 'pick', 'ho:read', 'next']], // (β4 は月の替わり目の1枚が無く、「次へ」が1回少ない) 方針が変わったあとのメイン画面(助手が知らせる)。ほめたあとに助手の第1話が始まるので、読む → 選ぶ → 続きを読む → 次へ
    ['KI', 'ki', ['cont']], ['CAL', 'mid', ['cal']], ['CALC', 'mid', ['calcup']], ['CL', 'yosu', ['cont', 'clinic']], // 章の終わり(数字は真ん中)・通院の結果(何が治ったかを名前で)
    // 続きの止め絵(SHOT_SEQ で名指ししたときだけ。見せ場と流れの点検 r1119-033): イベント1つ・トレーニングの1ターン
    ['PD1', 'mid', ['pmoff', 'pday', 'play']], ['PD2', 'mid', ['pmoff', 'pday', 'play', 'next']], ['PD3', 'mid', ['pmoff', 'pday', 'play', 'next', 'pick']], ['PD4', 'mid', ['pmoff', 'pday', 'play', 'next', 'pick', 'next']],
    ['PM1', 'mid', ['pmon', 'pday', 'play']], ['PM2', 'mid', ['pmon', 'pday', 'play', 'pick', 'wait:2500']], // 印を入れたとき: 遊ぶ → すぐ出来事 → まとめた結果(r1209-001 ②)。PD は印を切った今の流れ
    ['LN1', 'mid', ['tevlin:G', 'wait:2600']], ['LN2', 'mid', ['tevlin:G', 'wait:1200', 'tev:skip', 'wait:3000']], ['LN3', 'mid', ['tevlin:S', 'wait:1200', 'tev:skip', 'wait:3000']], ['LN4', 'mid', ['tevlin:K', 'wait:1200', 'tev:skip', 'wait:3000']], // 血統ごとのお話(r1209-001 ①)
    ['SQE', 'mid', ['cont', 'event', 'pick', 'next', 'next']], ['SQT', 'mid', ['cont', 'train', 'go', 'next', 'praise', 'next', 'next']], ['SQV', 'mid', ['tev', 'next', 'next']],
    ['UK3', 'mid', ['tev3', 'wait:1200', 'tev:skip', 'wait:3000']], ['UK3N', 'mid', ['tev3n', 'wait:1200', 'tev:skip', 'wait:3000']], ['TV3', 'mid', ['tev3p', 'wait:1200', 'tev:skip', 'wait:3000']], ['TV3P4b', 'mid', ['tev3p', 'wait:200', 'wait:400', 'tev:next', 'tev:next', 'tev:next', 'tev:next']], ['TV1', 'mid', ['tev']], ['TV2', 'mid', ['tevLot']], ['TV1S', 'mid', ['tev', 'wait:200', 'wait:400', 'tev:next', 'tev:next', 'tev:next', 'tev:next', 'tev:next', 'tev:next', 'tev:next']], ['TV1K', 'mid', ['tev', 'wait:1200', 'tev:skip']], ['TV2S', 'mid', ['tevLot', 'wait:600', 'tev:next', 'tev:next', 'tev:next']], ['E2', 'mid', ['cont', 'event', 'pick']], ['E5', 'mid', ['cont', 'eventDaily', 'pick']], ['BF1', 'buff', ['cont']], ['BF2', 'buff', ['cont', 'buffchip:neboke']], ['BF3', 'buff', ['cont', 'train']], // ひとときの状態の札と、押したときの説明の窓(r1119-029) // E2・E5: 選んだあとの結果の段(札が出る。E5 はふだんの出来事)
  ];
  // SHOT_ONLY=H0,H1 のように名前を並べると、その場面だけ撮る
  const only = (process.env.SHOT_ONLY || '').split(',').map((x) => x.trim()).filter(Boolean);
  // 名指ししたときだけ撮る場面(全サイズで回すと success-layout-check が 600秒を超えるため。2026-11-14)
  //   M3A = 持ち物に育成中の物を全部並べた所 / S4L = 持ちこみで升目を押した所。名前の折れは S4・M3 で全サイズ見張っている
  const OPT_IN = ['LN1', 'LN2', 'LN3', 'LN4', 'PD1', 'PD2', 'PD3', 'PD4', 'PM1', 'PM2', 'T1X', 'S0D', 'M3A', 'S4L', 'S4E', 'BF2', 'SQE', 'SQT', 'SQV', 'UK3', 'UK3N', 'TV3', 'TV3P4b']; // UK3・UK3N … 「受け継ぐもの」β3 の試しの第3話(r1119-005)・TV3・TV3P4b … 今の第3話「技を覚えた!」(まとめの札・弾ける拍で親密度の行に重ならないか)
  const SHOTS = only.length ? SHOTS_ALL.filter(([n]) => only.includes(n)) : SHOTS_ALL.filter(([n]) => !OPT_IN.includes(n));
  // SHOT_PART=1/2 … 場面を n 組に分けた i 組目だけ撮る(順に1つおき)。success-layout-check が1つの大きさを2つの子で同時に回して、
  //   1本の検査を上限(900秒)の8割に収めるため(2026-12-21)。全部の組を足すと、分けないときと同じ場面になる。名指し(SHOT_ONLY)のときは使わない
  const part = /^(\d+)\/(\d+)$/.exec(process.env.SHOT_PART || '');
  if (part && !only.length) { const [i, n] = [Number(part[1]), Number(part[2])]; for (let k = SHOTS.length - 1; k >= 0; k--) if (k % n !== i - 1) SHOTS.splice(k, 1); }
  try {
    const page0 = await browser.newPage({ viewport: { width: 390, height: 844 } });
    for (const [w, h, tag, fscale] of sizes) {
      // SHOT_RECORD=<フォルダ> … 動きを録画する(Playwright の recordVideo)。'mark' の手順の時刻を msx-<名前>.json に残し、あとで ffmpeg で切り出す
      const REC = process.env.SHOT_RECORD || '';
      const page = await browser.newPage({ viewport: { width: w, height: h }, ...(REC ? { recordVideo: { dir: REC, size: { width: w, height: h } } } : {}) });
      const recT0 = Date.now(); const recMarks = [];
      page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
      await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed());
      if (STABLE) await page.addInitScript(stableShot.stableInit, STABLE);
      if (STABLE && tag !== 'pc') await stableShot.setSafeArea(page.context(), page, w > h ? { top: 0, bottom: 21, left: 47, right: 47 } : { top: 47, bottom: 34, left: 0, right: 0 }); // 撮り比べは iPhone の切り欠きありで撮る
      // SHOT_CSS='…' … 撮る前にその CSS を足す(例: iPhone の上の帯を再現する :root{--msx-sat:47px} .msx-wrap{padding-top:47px!important})
      if (process.env.SHOT_CSS) await page.addInitScript((css) => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }); }, process.env.SHOT_CSS);
      await page.addInitScript((tut) => { try { localStorage.setItem('mh_monsuc_beta_v1', JSON.stringify({ v: 1, seen: tut ? { open: 1, firstend: 1, prep: 1, scn: 1 } : { open: 1, firstend: 1, prep: 1, team: 1, bring: 1, turn: 1, train: 1, result: 1, rest: 1, shugyo: 1, cup: 1, match: 1, rematch: 1, event: 1, awake: 1, retire: 1, scn: 1 } })); /* β版の説明の窓は monsuc-beta-browser-check.js が見る。ここは画面そのものを測る */ localStorage.setItem('mh_unlocked_monsters', JSON.stringify(['Mocchi', 'Suezo', 'Golem', 'Tiger', 'Pixie', 'Undine', 'Kyubi', 'Hare', 'Plant', 'Ghost', 'Snegurochka'])); localStorage.setItem('mh_monsuc_meta_v1', JSON.stringify({ v: 1, items: { dango: 2, mag: 1, juice: 3, loupe: 1, license: 1 } })); } catch (e) {} }, !!process.env.SHOT_TUT); // SHOT_TUT=1: ターン・トレーニング・結果の説明を未読にして撮る(説明の窓の出る所を見る。測る値は窓が重なるので見ない)
      // フレンドから借りる画面(S2FL・S2FD・S2FT)用の偽のフレンド1人と貸し出し1体。ページの中だけで返す(本番のサーバーへは送らない)
      if (SHOTS.some(([n]) => /^S2F[LDTX]/.test(n))) {
        await page.route(/\/rest\/v1\/(friend_links|friend_profiles|monsuc_lend|breeder_profiles)/, (r) => {
          const url = r.request().url();
          const self = (url.match(/(?:requester_id|target_id)\.eq\.([A-Za-z0-9_-]+)/) || [])[1] || 'self-0001';
          // 2人目(ゆうと)は、能力に比べて大きすぎるアシストを送ってくる子。端末の確かめで外れ、詳細にアシストの一覧が出ない(社長の実機 M10 と同じ状態)
          const link = (id) => ({ requester_id: self, target_id: id, status: 'accepted', blocked_by: null, created_at: '2026-11-01T00:00:00Z', updated_at: '2026-11-01T00:00:00Z' });
          const body = /breeder_profiles/.test(url) ? [] // 名前とアイコンの控え(無くても一覧は出る。前は本番が答えていた・2026-12-23)
            : /friend_links/.test(url) ? [link('aoi-0001'), link('yuto-0001')]
            : /friend_profiles/.test(url) ? [{ breeder_id: 'aoi-0001', user_name: 'あおい', last_seen_at: new Date().toISOString() }, { breeder_id: 'yuto-0001', user_name: 'ゆうと', last_seen_at: new Date().toISOString() }]
              : [{ owner_id: 'yuto-0001', version: 1, updated_at: '2026-11-19T00:00:00Z', mon: { species: 'Melody', name: 'メロディ', stats: { life: 60, pow: 60, wise: 60, hit: 60, eva: 60, tough: 60 }, assists: [{ id: 'sokoji', lv: 25, n: 25 }, { id: 'genki', lv: 25, n: 25 }, { id: 'shuugou', lv: 25, n: 25 }, { id: 'kaifuku', lv: 25, n: 25 }] } },
                { owner_id: 'aoi-0001', version: 1, updated_at: '2026-11-19T00:00:00Z', mon: { species: 'Melody', name: 'メロちゃん', stats: { life: 520, pow: 610, wise: 380, hit: 470, eva: 430, tough: 450 }, assists: [{ id: 'sokoji', lv: 3, n: 8 }, { id: 'genki', lv: 3, n: 15 }, { id: 'shuugou', lv: 2, n: 4 }] } }];
          return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
        });
      }
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
      await page.waitForFunction(() => typeof MonheroSuccessScreen === 'function' && typeof msxLoad === 'function' && typeof MASMON_CALC !== 'undefined', undefined, { timeout: 90000 });
      for (const [name, kind, steps] of SHOTS) {
        await page.evaluate(async ({ kind, mk }) => {
          // eslint-disable-next-line no-new-func
          const make = new Function(`return (${mk})`)();
          if (window.__msxRoot) { window.__msxRoot.unmount(); window.__msxRoot = null; }
          try { msxStAptView = { id: null, on: false }; } catch (e) { /* 素質の表示は撮るたびに数の表示へ戻す */ }
          if (kind) { const run = await make(kind); localStorage.setItem(MSX_KEYS.run, JSON.stringify(run)); } else localStorage.removeItem(MSX_KEYS.run);
          localStorage.removeItem(MSX_KEYS.box); // 前の場面で置いた保存枠(seedfuse)を残さない
          const el = document.getElementById('msx-shot') || Object.assign(document.createElement('div'), { id: 'msx-shot' });
          document.body.appendChild(el);
          window.__msxRoot = ReactDOM.createRoot(el);
          window.__msxRoot.render(React.createElement(MonheroSuccessScreen, { onClose() {}, callNameOf: () => 'けんささん', bondLvOf: () => 4, debug: false }));
        }, { kind, mk: makeRun.toString() });
        await page.waitForSelector('[data-msx-view="home"]', { timeout: 30000 });
        // SHOT_SEQ=E2,K5 … その場面は操作のたびに1枚撮る(続きの止め絵。見せ場と流れの点検 r1119-033)
        const seq = SHOT_DIR && (process.env.SHOT_SEQ || '').split(',').includes(name);
        let seqN = 0;
        const seqShot = async () => { if (seq) { fs.mkdirSync(SHOT_DIR, { recursive: true }); await page.screenshot({ path: path.join(SHOT_DIR, `msx-${name}~${String(seqN++).padStart(2, '0')}${tag ? `-${tag}` : ''}.png`) }); } };
        await seqShot();
        for (const st of steps) {
          if (st === 'mark') { recMarks.push((Date.now() - recT0) / 1000); continue; }
          if (st === 'ho:read') { // 助手のお話(1行ずつ送る形・56-monsuc-honpen.jsx)を、遊ぶ人と同じに ▼ を本当に押して読み切る。選ぶ札か、読み終えたあとの「次へ」が出たら終わり。読み切れなければ NG
            const look = () => page.evaluate(() => { const h = document.querySelector('[data-msx-ho]'); return h ? { i: h.dataset.msxHoI, nx: !!h.querySelector('[data-msx-ho-next]'), done: !!document.querySelector('.msx .v-opt:not([disabled])') || (h.classList.contains('end') && !!document.querySelector('.msx .v-ft .go')) } : null; });
            let at = null, n = 0; for (const t0 = Date.now(); Date.now() - t0 < 30000;) { at = await look(); if (at && at.done) break; if (at && at.nx && await page.click('[data-msx-ho-next]', { timeout: 1500 }).then(() => true, () => false)) n++; await page.waitForTimeout(120); }
            check(`${name}${tag ? `(${tag})` : ''}: お話を1行ずつ送って、読み切れる`, !!(at && at.done && n), JSON.stringify({ at, n }));
            await page.waitForTimeout(700); await seqShot(); continue; // 選ぶ札は、出てから0.6秒は受けない
          }
          const done = await page.evaluate(async (st) => {
            const btn = (re) => [...document.querySelectorAll('.msx button')].find((b) => re.test(b.innerText || '') && !b.disabled);
            const click = (re) => { const b = btn(re); if (b) b.click(); return !!b; };
            if (st === 'new') return click(/新しく育成を(?:始|はじ)める/);
            if (st === 'next') { const f = [...document.querySelectorAll('.msx .v-ft button')].filter((b) => /▶$/.test(b.innerText || '') && !b.disabled).pop(); if (f) { f.click(); return true; } return click(/▶$/); } // 下の帯の「次へ」を先に探す(3段目で、上の「詳しく ▶」を押して窓が開き、4〜6段目を見ていなかった)
            if (st === 'seedfuse') { // 合体で生まれた未育成のモンスターを保存枠に1体置いて開き直す(2026-11-14 合体の能力から始まる)
              localStorage.setItem(MSX_KEYS.box, JSON.stringify({ v: 1, mons: [{ id: 'shot-fz-1', species: 'Mitarashi', nick: 'ミタ', gen: 2, st: { life: 260, pow: 240, wise: 150, hit: 230, eva: 210, tough: 200 }, techs: [], mast: [], gt: 1, lv: 1, raised: false, parents: ['a', 'b'] }] }));
              window.__msxRoot.unmount(); const el = document.getElementById('msx-shot'); window.__msxRoot = ReactDOM.createRoot(el);
              window.__msxRoot.render(React.createElement(MonheroSuccessScreen, { onClose() {}, callNameOf: () => 'けんささん', bondLvOf: () => 4 }));
              await new Promise((r) => setTimeout(r, 800)); return true;
            }
            if (st === 'seedteam') { // アシスト効果を持つ育て終えた子を4体、保存枠に置いて開き直す(効果一覧・編成の札を撮る。④段2 2026-11-20)
              const mk = (i, sp, nick, grade, score, assists) => ({ id: `shot-tm-${i}`, species: sp, nick, gen: 1, st: { life: 420, pow: 380 + i * 20, wise: 300, hit: 360, eva: 340, tough: 330 }, techs: [], mast: [], gt: 1, lv: 20 + i, loy: 60, pop: 40, raised: true, grade, score, rank: grade.charAt(0), assists });
              localStorage.setItem(MSX_KEYS.box, JSON.stringify({ v: 1, mons: [
                mk(1, 'Tiger', 'ライ太', 'B2', 5200, [{ id: 'sokoji', lv: 3, n: 8 }, { id: 'genki', lv: 3, n: 15 }, { id: 'shuugou', lv: 2, n: 4 }]),
                mk(2, 'Undine', 'みずき', 'C1', 4100, [{ id: 'sokoji', lv: 2, n: 5 }, { id: 'genki', lv: 1, n: 5 }, { id: 'kaifuku', lv: 2, n: 4 }]),
                mk(3, 'Golem', 'いわお', 'B1', 4800, [{ id: 'hagemi', lv: 2, n: 12 }, { id: 'shuugou', lv: 3, n: 6 }]),
                mk(4, 'Pixie', 'ぴくる', 'D3', 3300, [{ id: 'kaifuku', lv: 1, n: 3 }]),
              ] }));
              window.__msxRoot.unmount(); const el = document.getElementById('msx-shot'); window.__msxRoot = ReactDOM.createRoot(el);
              window.__msxRoot.render(React.createElement(MonheroSuccessScreen, { onClose() {}, callNameOf: () => 'けんささん', bondLvOf: () => 4 }));
              await new Promise((r) => setTimeout(r, 800)); return true;
            }
            if (st === 'teamauto') { const d = document.querySelector('[data-msx-team-auto]'); if (d && !d.disabled) d.click(); return !!d; }
            if (st.startsWith('efrow:')) { const d = document.querySelectorAll('[data-msx-effect]')[Number(st.slice(6))]; if (d) d.click(); return !!d; }
            if (st === 'tpdetail') { const d = document.querySelector('[data-msx-tp-detail]'); if (d) d.click(); return !!d; }
            if (st === 'friendtab') { const b = [...document.querySelectorAll('button')].find((x) => /フレンド/.test(x.innerText || '') && /まで|体/.test(x.innerText || '')); if (b) b.click(); return !!b; } // 枠を選ぶ画面の「🤝 フレンド」のタブ
            if (st === 'tabassist') { const b = document.querySelector('[data-msx-detail-btab="assist"]'); if (b) b.click(); return true; } // 詳細の「アシスト」のタブ(無ければそのまま)
            if (st === 'tabtech') { const mo = document.querySelector('[data-msx-asd-more]'); if (mo) { mo.click(); await new Promise((ok) => setTimeout(ok, 200)); } const b = [...document.querySelectorAll('button,[role=tab]')].find((x) => (x.innerText || '').trim() === '技'); if (b) b.click(); return !!b; } // 詳細の「技」のタブ
            if (st === 'fpdetail' || st === 'fpdetail2') { let r = null; for (let i = 0; i < 20 && !r; i++) { r = document.querySelectorAll('[data-msx-fp-row]')[st === 'fpdetail2' ? 1 : 0]; if (!r) await new Promise((ok) => setTimeout(ok, 150)); } /* フレンドの一覧は読み込みを待ってから出る。行が出るまで最大3秒待つ(重いときに行の前で落ちた・2026-12-21) */ if (!r) return false; if (!r.classList.contains('on') && !document.querySelector('[data-msx-fp-detail="' + r.getAttribute('data-msx-fp-row') + '"]')) r.click(); let d = null; for (let i = 0; i < 15 && !d; i++) { await new Promise((ok) => setTimeout(ok, 150)); d = document.querySelector('[data-msx-fp-detail]'); } if (d) d.click(); return !!d; } /* 札の「効果・詳細」が出るまで待つ(重いときは 150ms で出ず落ちた・2026-12-08) */ // 2 = 2人目(アシストが外れる子) // フレンドから借りる札の「効果・詳細」
            if (st === 'asdcard') { const d = document.querySelector('[data-msx-assist-detail] [data-msx-assist-card][role=button]'); if (d) d.click(); return !!d || !!document.querySelector('[data-msx-assist-detail] [data-msx-assist-card]'); } // 上限・効く場面はたたまず最初から出す(r1119-033 窓-01)。押せる札が無くても札があれば進む
            if (st === 'partyopen') { const d = document.querySelector('[data-msx-party-open]'); if (d) d.click(); return !!d; } // 編成の列を押して7体の一覧の窓(r1119-069)
            if (st === 'cmtap') { const d = document.querySelector('[data-msx-cm]'); if (d) d.click(); return !!d; }
            if (st === 'efmon') { const d = document.querySelector('[data-msx-ef-view="mon"]'); if (d) d.click(); return !!d; }
            if (st === 'unlockall') { // ベースモンを全種解放にして開き直す(社長の実機と同じく30体ほどから選ぶ一覧を撮る。r1119 ⑦)
              localStorage.setItem('mh_unlocked_monsters', JSON.stringify(msxSuc.SUC.speciesList.filter((id) => ALL_PLAYER_MONSTERS[id])));
              window.__msxRoot.unmount(); const el = document.getElementById('msx-shot'); window.__msxRoot = ReactDOM.createRoot(el);
              window.__msxRoot.render(React.createElement(MonheroSuccessScreen, { onClose() {}, callNameOf: () => 'けんささん', bondLvOf: () => 4 }));
              await new Promise((r) => setTimeout(r, 800)); return true;
            }
            if (st === 'carryall') { const d = document.querySelector('[data-msx-carry-all]'); if (d) d.click(); return !!d; } // 持ちこみの段: 持っていない物も升目に出す(Q-3-6 で畳んだ)
            // 編成の子のイベント(6つの拍): 押すたびに1拍進む。結果の拍(5)に入ったら、弾けとハートが満ちるまで待つ(SHOT_SEQ=TV1S で押すたびの止め絵)
            if (st === 'tev:next' || st === 'tev:skip') {
              const bt = document.querySelector(st === 'tev:skip' ? '[data-msx-tev-skip]' : '[data-msx-tev-next]'); if (!bt) return false; bt.click();
              await new Promise((r) => setTimeout(r, 60)); const sc = document.querySelector('[data-msx-tev-beat]');
              if (sc && sc.getAttribute('data-msx-tev-beat') === '5') await new Promise((r) => setTimeout(r, 1100));
              return true;
            }
            // イッサ博士の登場動画(r1119-059): どちらの版を流すかを決めて開く / 流しながら決まった間隔で撮る(SHOT_SEQ=I1V,I1B。止めて時刻を飛ばすと頭なしのブラウザは透過の動画を描かない)
            if (st.startsWith('vidforce:')) { window.__msxIssaVidForce = st.slice(9); return true; }
            if (st.startsWith('vidrate:')) { window.__msxIssaVidRate = Number(st.slice(8)); return true; }
            if (st.startsWith('wait:')) { await new Promise((r) => setTimeout(r, Number(st.slice(5)))); return true; }
            if (st === 'seeall') { // 見た出来事を全部「見た」にして開き直す(図鑑の撮影用)
              const E = msxSuc.SUC.events; const ev = {}; const ch = {};
              [...Object.keys(E.BY_ID), ...Object.values(msxDexList()).flat().map((x) => x.id)].forEach((id) => { ev[id] = 1; ['a', 'b', 'c'].forEach((c) => { ch[`${id}.${c}`] = 1; }); });
              localStorage.setItem(MSX_SEEN_KEY, JSON.stringify({ v: 1, ev, ch }));
              msxSeenCache = { v: 1, ev, ch }; // 画面が先に読み終えていると、覚えた分が使われて書き足しが出ない(木の画面では先に読む)
              window.__msxRoot.unmount(); const el = document.getElementById('msx-shot'); window.__msxRoot = ReactDOM.createRoot(el);
              window.__msxRoot.render(React.createElement(MonheroSuccessScreen, { onClose() {}, callNameOf: () => 'けんささん', bondLvOf: () => 4 }));
              await new Promise((r) => setTimeout(r, 800)); return true;
            }
            if (st.startsWith('buffchip:')) { const d = document.querySelector(`[data-msx-buff-chip="${st.slice(9)}"]`); if (d) d.click(); await new Promise((r) => setTimeout(r, 300)); return !!d; }
            if (st === 'dexopen') { const d = document.querySelector('[data-msx-dex-home]'); if (d) d.click(); return !!d; }
            if (st.startsWith('dextab:')) { const d = document.querySelector(`[data-msx-dex-tab="${st.slice(7)}"]`); if (d) d.click(); return !!d; }
            if (st.startsWith('dexch:')) { const d = document.querySelectorAll('[data-msx-dex-ch]')[Number(st.slice(6))]; if (d) d.click(); return !!d; }
            if (st === 'dexback') { const d = document.querySelector('[data-msx-dex-back]'); if (d) d.click(); return !!d; }
            if (st.startsWith('dexrow:')) { const d = document.querySelectorAll('[data-msx-dex-row]')[Number(st.slice(7))]; if (d) d.click(); return !!d; }
            if (st === 'scndetail') { const d = document.querySelector('[data-msx-scenario-detail]'); if (d) d.click(); return !!d; } // ストーリー詳細の窓(2026-12-05)
            if (st === 'basemon') { const d = document.querySelector('[data-msx-home-basemon]'); if (d) d.click(); return !!d; }
            if (st.startsWith('bmpick:')) { const d = document.querySelector(`[data-msx-basemon="${st.slice(7)}"]`); if (d) d.click(); return !!d; }
            if (st === 'tabfuse') { const d = document.querySelector('[data-msx-tab-fuse]'); if (d) d.click(); return !!d; } // 横では「で生まれたモンスター」を隠すので印で押す
            if (st === 'pickfirst') { const d = document.querySelector('[data-msx-pick-mon]'); if (d) d.click(); return !!d; }
            if (st === 'detail') { const d = document.querySelector('[data-msx-detail-open]'); if (d) d.click(); return !!d; } // 選ぶ画面の「くわしく」(2026-11-14)
            if (st.startsWith('slot:')) { const d = document.querySelector(`[data-msx-slot="${st.slice(5)}"]`); if (d) d.click(); return !!d; } // 編成の枠を押す(2026-11-14)
            if (st.startsWith('base:')) { const d = document.querySelector(`[data-msx-pick-base="${st.slice(5)}"]`); if (d) d.click(); return !!d; }
            if (st === 'effects') { const d = document.querySelector('[data-msx-team-effects-open]'); if (d) d.click(); return !!d; }
            if (st === 'gather') { const d = document.querySelector('[data-msx-gather-open]'); if (d) d.click(); return !!d; }
            if (st.startsWith('pickmon:')) { const d = document.querySelector(`[data-msx-pick-mon="${st.slice(8)}"]`); if (d) d.click(); return !!d; } // 育てるモンスターを種族で選ぶ
            // 被った升を押す → 右の欄の「⇄ 覚える技を選ぶ」で窓を開く(r1115-152①。升の ⇄ は押せない印になった)
            if (st.startsWith('cell:')) { const c = document.querySelector(`[data-msx-cell="${st.slice(5)}"]`); if (c) c.click(); return !!c; }
            if (st === 'altopen') { const d = document.querySelector('[data-msx-alt-open]'); if (d) d.click(); return !!d; }
            if (st.startsWith('altopt:')) { const d = document.querySelector(`[data-msx-techpick-opt="${st.slice(7)}"]`); if (d) d.click(); return !!d; }
            if (st.startsWith('tab:')) { const d = document.querySelector(`[data-msx-detail-tab="${st.slice(4)}"]`); if (d) d.click(); return !!d; }
            if (st.startsWith('carry:')) { const d = document.querySelector(`[data-msx-carry-item="${st.slice(6)}"]`); if (d) d.click(); return !!d; } // 持ちこみの升目を押す(持っていない物も・2026-11-14)
            if (st === 'scrollend') { document.querySelectorAll('.msx *').forEach((e) => { const o = getComputedStyle(e).overflowY; if ((o === 'auto' || o === 'scroll') && e.scrollHeight > e.clientHeight) e.scrollTop = e.scrollHeight; }); return true; } // 下まで送る(最後の行が下の帯に隠れないかを見る)
            if (st === 'cont') return click(/続きから/);
            if (st.startsWith('btn:')) return click(new RegExp(st.slice(4))); // 字でボタンを押す
            if (st.startsWith('css:')) { const d = document.querySelector(st.slice(4)); if (!d || d.disabled) return false; d.click(); return true; }
            if (st.startsWith('patch:')) { // 途中の育成の状態を書き足して、開き直す(例 patch:{"ax3":{"e":9}})
              const raw = JSON.parse(localStorage.getItem(MSX_KEYS.run)); raw.s = { ...raw.s, ...JSON.parse(st.slice(6)) }; localStorage.setItem(MSX_KEYS.run, JSON.stringify(raw));
              window.__msxRoot.unmount(); const el = document.getElementById('msx-shot'); window.__msxRoot = ReactDOM.createRoot(el);
              window.__msxRoot.render(React.createElement(MonheroSuccessScreen, { onClose() {}, callNameOf: () => 'けんささん', bondLvOf: () => 4 })); await new Promise((r) => setTimeout(r, 600)); return true;
            }
            if (st === 'bag') return click(/持ち物/);
            if (/^w\d+$/.test(st)) return true; // 待つだけ(下の待ち時間で止める。例: w350)
            if (st === 'stats') return click(/^(?:📊\s*)?能力(?!\s*F)/); // 木の画面(印 monsucBeta4)のボタンは絵文字でなく描いた印なので、字だけでも探す
            if (st.startsWith('ptsup:')) { const [k, n] = st.slice(6).split('x'); const b = document.querySelector(`[data-msx-pts-row="${k}"] button[aria-label$="を上げる"]`); for (let i = 0; i < Number(n || 1); i++) if (b && !b.disabled) b.click(); return !!b; } // 能力ポイントの仮振り(r1115-044)
            if (st === 'ptsauto') return click(/おまかせで振る/);
            if (st === 'train') return click(/^(?:💪\s*)?トレーニング/);
            if (st === 'go') return click(/(?:をする|\S ▶)$/); // 2026-11-14 トレーニングのボタンは「丸太割りをする」のようにトレーニングの名前になった。12/05 の板のボタン(r1205-065)で「丸太割り ▶」に
            if (st === 'praise') { const b = document.querySelector('[data-msx-react-how="praise"]'); if (b) { b.click(); return true; } return !document.querySelector('[data-msx-react]'); } // 2026-11-14 成功のあとは叱る・褒めるの段が出ない
            if (st === 'clinic') { if (!click(/通院/)) return false; await new Promise((r) => setTimeout(r, 300)); const g = document.querySelector('[data-msx-care-go]'); if (g && !g.disabled) { g.click(); return true; } return false; } // 2026-11-18 Issue #6807 UI-2: 通院は選ぶ画面で見込みを見てから実行ボタンで確定(結果の撮影が目的のまま)
            if (st === 'begin') { // 始める前の段(助手の物語を選ぶ「◯◯編にする ▶」・持ち物・色など)が増えても、「育成を始める」が出るまで「次へ」で進める(2026-12-08)
              for (let i = 0; i < 10; i++) {
                if (click(/育成を(?:始|はじ)める/)) return true;
                if (!click(/編にする\s*▶$/) && !click(/^\s*次へ\s*▶\s*$/)) return false;
                await new Promise((ok) => setTimeout(ok, 400));
              }
              return false;
            }
            if (st === 'birthSkip') { // 円盤石から生まれる演出(56-monsuc-birth.jsx)を飛ばして「育成をはじめる」
              // 飛ばしたあと「育成をはじめる」が押せるようになるまで待つ。重いときは演出の画面が出直して飛ばしが効かないことがあるので、
              //   押せるまで飛ばしを押し直す(前は 400ms 待つだけで、押せないまま次へ進み introNext が落ちた・2026-12-08)
              let k = null, b = null;
              for (let i = 0; i < 25; i++) {
                b = document.querySelector('[data-msx-birth-next]');
                if (b && !b.disabled) break;
                const sk = document.querySelector('[data-msx-birth-skip]'); if (sk) { k = sk; sk.click(); }
                await new Promise((r) => setTimeout(r, 200));
              }
              if (b && !b.disabled) b.click(); return !!(k || b);
            }
            if (st === 'introNext') { const b = document.querySelector('[data-msx-intro-next]'); if (!b) return false; b.click(); return true; }
            if (st === 'apt') { const r = document.querySelector('.msx [data-msx-st-toggle]'); if (!r) return false; r.click(); return true; }
            if (st === 'rest') { if (!click(/^(?:🛌\s*)?休む/)) return false; await new Promise((r) => setTimeout(r, 300)); const g = document.querySelector('[data-msx-care-go]'); if (g && !g.disabled) { g.click(); return true; } return false; } // 2026-11-18 Issue #6807 UI-2: 休むも選ぶ画面から実行ボタンで確定
            if (st === 'pow') { const b = document.querySelector('[data-msx-band-pow]'); if (!b) return false; b.click(); return true; } // 上の帯の総合力の札 → 6つの能力の窓(育-215)
            if (st === 'kitap') { const k = document.querySelector('[data-msx-ki]'); if (!k) return false; k.click(); return true; }
            if (st === 'cal' || st === 'calcup') { // 月替わりの暦(期の途中の月)を開く。calcup は前の月の大会の優勝の札も出す(育-137・194・211)
              const raw = JSON.parse(localStorage.getItem(MSX_KEYS.run)); const P = msxSuc.core.PERIODS;
              const t = P[0].len + P[1].len + 3; raw.s = { ...raw.s, turn: t, acted: false }; raw.phase = 'turn'; raw.out = { from: t - 1 }; delete raw.ki;
              if (st === 'calcup') raw.log = [...(Array.isArray(raw.log) ? raw.log : []), { turn: t - 1, t: 'さざんか杯 ★★: 優勝' }];
              localStorage.setItem(MSX_KEYS.run, JSON.stringify(raw));
              window.__msxRoot.unmount(); const el = document.getElementById('msx-shot'); window.__msxRoot = ReactDOM.createRoot(el);
              window.__msxRoot.render(React.createElement(MonheroSuccessScreen, { onClose() {}, callNameOf: () => 'けんささん', bondLvOf: () => 4 }));
              await new Promise((r) => setTimeout(r, 600));
              return click(/続きから/);
            }
            if (st === 'pday') { // 決まった月(ジュニア期の2月)のターンにして開く。そこで遊ぶと「遊びの出来事」が出る(r1209-001 ②の止め絵)
              const raw = JSON.parse(localStorage.getItem(MSX_KEYS.run)); const P = msxSuc.core.PERIODS;
              const t = P[0].len + 2; raw.s = { ...raw.s, turn: t, acted: false, hp: Math.round(raw.s.hpMax * 0.55), stress: 40 }; raw.phase = 'main'; raw.out = null; delete raw.ki;
              localStorage.setItem(MSX_KEYS.run, JSON.stringify(raw));
              window.__msxRoot.unmount(); const el = document.getElementById('msx-shot'); window.__msxRoot = ReactDOM.createRoot(el);
              window.__msxRoot.render(React.createElement(MonheroSuccessScreen, { onClose() {}, callNameOf: () => 'けんささん', bondLvOf: () => 4 }));
              await new Promise((r) => setTimeout(r, 600));
              return click(/続きから/);
            }
            if (st === 'pmoff') { RELEASE_FLAGS.monsucPlayMerge = false; return true; } // PD の場面は印を切った今までの流れを撮る(ミハリ #9364)
            if (st === 'pmon') { RELEASE_FLAGS.monsucPlayMerge = true; return true; } // 決まった月の遊びをまとめて出す(公開の印 monsucPlayMerge・r1209-001 ②)
            if (st === 'play') { if (!click(/^(?:🎈\s*)?遊ぶ/)) return false; await new Promise((r) => setTimeout(r, 300)); const g = document.querySelector('[data-msx-care-go]'); if (g && !g.disabled) { g.click(); return true; } return false; } // 遊ぶ
            if (st === 'ki') { // 新しい期の1ターン目(期の区切りの「NEXT あと◯ターン」)を開く
              const raw = JSON.parse(localStorage.getItem(MSX_KEYS.run)); const P = msxSuc.core.PERIODS;
              const t = P[0].len + P[1].len + 1; raw.s = { ...raw.s, turn: t, acted: false }; raw.phase = 'turn'; raw.out = { from: t - 1 }; delete raw.ki;
              localStorage.setItem(MSX_KEYS.run, JSON.stringify(raw));
              window.__msxRoot.unmount(); const el = document.getElementById('msx-shot'); window.__msxRoot = ReactDOM.createRoot(el);
              window.__msxRoot.render(React.createElement(MonheroSuccessScreen, { onClose() {}, callNameOf: () => 'けんささん', bondLvOf: () => 4 }));
              await new Promise((r) => setTimeout(r, 600));
              return click(/続きから/);
            }
            if (st === 'swipe') { // トレーニングを選ぶ画面: 場面を左へスライドすると次のトレーニングに替わる(縦の小さな動きでは替わらない)
              const el = document.querySelector('[data-msx-train-swipe]'); if (!el) return false;
              const names = () => [...document.querySelectorAll('.msx .v-tr')].map((b) => b.classList.contains('sel'));
              const ev = (type, x, y) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 1, isPrimary: true }));
              const before = names().indexOf(true);
              ev('pointerdown', 200, 300); ev('pointerup', 190, 380); await new Promise((r) => setTimeout(r, 200));
              if (names().indexOf(true) !== before) return false; // 縦の動きでは替わらない
              ev('pointerdown', 260, 300); ev('pointerup', 120, 310); await new Promise((r) => setTimeout(r, 200));
              const after = names().indexOf(true);
              return before === 5 ? after === 5 : after === before + 1;
            }
            if (st === 'scrub' || st === 'scrubup') { // トレーニングを選ぶ画面: 下の札の列を左右になぞると指の下の札が選ばれる(r1115-002)。scrub=なぞっている途中(指を離さない)/scrubup=離したあと
              const row = document.querySelector('[data-msx-train-scrub]'); if (!row) return false;
              const r = row.getBoundingClientRect(); const y = r.top + r.height * 0.4;
              const cx = (i) => r.left + r.width * (i + 0.5) / 6;
              const ev = (type, x) => row.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: y + (Math.sin(x / 9) * 3), pointerId: 7, isPrimary: true }));
              const selIdx = () => [...document.querySelectorAll('.msx .v-tr')].findIndex((b) => b.classList.contains('sel'));
              let tapN = 0; const keep = typeof Audio_ !== 'undefined' && Audio_.fgSe ? Audio_.fgSe.tap : null; if (keep) Audio_.fgSe.tap = () => { tapN++; };
              ev('pointerdown', cx(0));
              for (let x = cx(0); x <= cx(st === 'scrub' ? 3 : 4) + 0.1; x += 5) { ev('pointermove', x); await new Promise((q) => setTimeout(q, 12)); }
              const mid = selIdx();
              if (st === 'scrubup') { ev('pointerup', cx(4)); await new Promise((q) => setTimeout(q, 80)); }
              if (keep) Audio_.fgSe.tap = keep;
              const fb = document.querySelectorAll('[data-msx-train-fail]').length;
              window.__scrubInfo = { mid, tapN, fb };
              // 「選択中」マーカー(data-msx-train-ok)は 2026-11-18 のトレーニング札の表示整理で廃止したので、ここでは見ない
              return mid === (st === 'scrub' ? 3 : 4) && tapN >= (st === 'scrub' ? 3 : 4) && fb === 1 && selIdx() === mid;
            }
            if (st === 'three') { // 選択肢を3つにして見る(撮るときだけ、最後の行を複製して字を替える)
              const box = document.querySelector('.msx .v-opts'); const last = box && box.lastElementChild; if (!last) return false;
              const cp = last.cloneNode(true); const b = cp.querySelector('.v-opt') || cp; b.firstChild.textContent = 'そっと見守る'; box.appendChild(cp); return true;
            }
            if (st === 'long') { // 選択肢の文を長く(2行に)して崩れないかを見る
              const b = document.querySelector('.msx .v-opt'); if (!b) return false;
              // 画面と同じく言葉の切れ目で折る(jaWrapPoints の折り目を <wbr> にして差しこむ)
              const tx = 'みんなで分けあって、いちばん大きいのをあの子にあげる'; const pts = typeof jaWrapPoints === 'function' ? jaWrapPoints(tx) : tx;
              const sp = document.createElement('span'); sp.style.cssText = 'word-break:keep-all;overflow-wrap:anywhere'; String(pts).split('\u200B').forEach((x, i) => { if (i) sp.appendChild(document.createElement('wbr')); sp.appendChild(document.createTextNode(x)); });
              b.firstChild.replaceWith(sp); return true;
            }
            if (st === 'pick') { const b = document.querySelector('.msx .v-opt:not([disabled])'); if (b) b.click(); return !!b; }
            if (st === 'event' || st === 'eventDaily') {
              // ランダムイベントが出るターンを芯で探して、その場面を開く(撮るときだけ id を変えて探す)
              const SUC = msxSuc.SUC; const raw = JSON.parse(localStorage.getItem(MSX_KEYS.run));
              if (!SUC.events) return false;
              let hit = false;
              for (let i = 0; i < 400 && !hit && st === 'event'; i++) { const s0 = { ...raw.s, id: `shot-ev-${i}`, acted: false }; const o = SUC.events.open(s0, 'start'); if (o.out && o.out.ev && o.out.ev.choices && o.out.ev.choices.length && st === 'event') { raw.s = o.state; raw.phase = 'event'; raw.out = { ev: o.out.ev, slot: 'start' }; hit = true; } }
              if (st === 'eventDaily') { // 社長が見た「広場で町の子どもたち」を出す(選んだあとに 人気・体力 の札)
                const s1 = SUC.events.open({ ...raw.s, acted: false }, 'start').state; s1.ev.pend = { id: 'ev.daily.kids', slot: 'start', turn: s1.turn };
                const o = SUC.events.open(s1, 'start'); hit = !!(o.out && o.out.ev); if (hit) { raw.s = o.state; raw.phase = 'event'; raw.out = { ev: o.out.ev, slot: 'start' }; }
              }
              if (!hit) return false;
              localStorage.setItem(MSX_KEYS.run, JSON.stringify(raw));
              window.__msxRoot.unmount(); const el = document.getElementById('msx-shot'); window.__msxRoot = ReactDOM.createRoot(el);
              window.__msxRoot.render(React.createElement(MonheroSuccessScreen, { onClose() {}, callNameOf: () => 'けんささん', bondLvOf: () => 4 }));
              await new Promise((r) => setTimeout(r, 600));
              return click(/続きから/);
            }
            if (st === 'tev3p') {
              // 今の第3話(β3 の印なし): 育てる子の種の技を1つ覚えた「技を覚えた!」の行(親密度の行と重ならないか)
              const SUC = msxSuc.SUC; const raw = JSON.parse(localStorage.getItem(MSX_KEYS.run)); const s0 = raw.s; const m = s0.team[0]; const k = m && m.top ? m.top[0] : 'life';
              const t = SUC.techsOf(s0.species).find((x) => !s0.techs.includes(x.id)); const before = s0.bond[0] || 0;
              raw.s = { ...s0, last: { kind: 'train', res: 'ok' }, reacted: false, acted: true, stats: { ...s0.stats, [k]: s0.stats[k] + 12 }, bond: s0.bond.map((b, i) => (i === 0 ? 100 : b)), story: s0.story.map((x, i) => (i === 0 ? 3 : x)), techs: s0.techs.concat([t.id]), mastery: { ...s0.mastery, [t.id]: 0 } };
              raw.phase = 'tevent';
              raw.out = { kind: 'train', result: 'ok', taught: t.id, event: { who: 0, story: 3, d: { stat: k, up: 12, bondFrom: before, bondTo: 100, bond: 100 - before, hp: 0, stress: 0 } } };
              localStorage.setItem(MSX_KEYS.run, JSON.stringify(raw));
              window.__msxRoot.unmount(); const el = document.getElementById('msx-shot'); window.__msxRoot = ReactDOM.createRoot(el);
              window.__msxRoot.render(React.createElement(MonheroSuccessScreen, { onClose() {}, callNameOf: () => 'けんささん', bondLvOf: () => 4 }));
              await new Promise((r) => setTimeout(r, 600));
              return click(/続きから/);
            }
            if (st === 'tev3' || st === 'tev3n') {
              // 「受け継ぐもの」β3 の試し(r1119-005)の第3話の結果: tev3 = 教える子の技そのもの(育てる子の種の表に無い技)を受け継いだ / tev3n = もう覚えていて熟練+10
              const SUC = msxSuc.SUC; const raw = JSON.parse(localStorage.getItem(MSX_KEYS.run)); const s0 = raw.s; const m = s0.team[0]; const k = m && m.top ? m.top[0] : 'life';
              const mine = SUC.techsOf(s0.species).map((t) => t.id); const ft = SUC.techsOf(m.species).filter((t) => !mine.includes(t.id)).sort((x, y) => SUC.techRank(y) - SUC.techRank(x))[0] || SUC.techsOf(m.species)[0];
              const before = s0.bond[0] || 0; const taught = st === 'tev3' && ft && !mine.includes(ft.id);
              raw.s = { ...s0, uk3: 1, last: { kind: 'train', res: 'ok' }, reacted: false, acted: true, stats: { ...s0.stats, [k]: s0.stats[k] + 12 }, bond: s0.bond.map((b, i) => (i === 0 ? 100 : b)), aidBond: Math.max(80, s0.aidBond || 0), story: s0.story.map((x, i) => (i === 0 ? 3 : x)),
                ...(taught ? { techs: s0.techs.concat([ft.id]), mastery: { ...s0.mastery, [ft.id]: 0 }, techFrom: { [ft.id]: m.species } } : { techs: s0.techs.concat(ft && !s0.techs.includes(ft.id) && mine.includes(ft.id) ? [] : []) }) };
              raw.phase = 'tevent';
              raw.out = { kind: 'train', result: 'ok', ...(taught ? { taught: ft.id } : {}), teach: { from: m.species, id: taught ? ft.id : null, want: ft ? ft.id : null, why: taught ? null : 'known' },
                event: { who: 0, story: 3, d: { stat: k, up: 12, bondFrom: before, bondTo: 100, bond: 100 - before, hp: 0, stress: 0 } } };
              localStorage.setItem(MSX_KEYS.run, JSON.stringify(raw));
              window.__msxRoot.unmount(); const el = document.getElementById('msx-shot'); window.__msxRoot = ReactDOM.createRoot(el);
              window.__msxRoot.render(React.createElement(MonheroSuccessScreen, { onClose() {}, callNameOf: () => 'けんささん', bondLvOf: () => 4 }));
              await new Promise((r) => setTimeout(r, 600));
              return click(/続きから/);
            }
            if (st.startsWith('tevlin:')) { // 血統ごとの編成の子のお話(r1209-001 ①・印 monsucLineageEvents)。G=ゴーレムのその2・S=スエゾーのその2(距離適性)・K=キュービのその1(人気)
              const C = { G: { who: 2, lin: 'golem', story: 2, d: { ups: { pow: 24 }, hp: -30, stress: 0 } }, S: { who: 4, lin: 'suezo', story: 2, d: { ups: {}, hp: -10, stress: 0, apt: [{ dist: 3, from: 'B', grade: 'S' }] } }, K: { who: 5, lin: 'kyubi', story: 1, d: { ups: {}, hp: 0, stress: -10, pop: 3 } } }[st.slice(7)];
              if (!C) return false; RELEASE_FLAGS.monsucLineageEvents = true;
              const raw = JSON.parse(localStorage.getItem(MSX_KEYS.run)); const before = raw.s.bond[C.who] || 0;
              const stats = { ...raw.s.stats }; Object.entries(C.d.ups).forEach(([k, n]) => { stats[k] += n; });
              raw.s = { ...raw.s, last: { kind: 'train', res: 'ok' }, reacted: false, acted: true, stats, story: raw.s.story.map((x, i) => (i === C.who ? C.story : x)), bond: raw.s.bond.map((b, i) => (i === C.who ? Math.min(100, before + 10) : b)) };
              raw.phase = 'tevent';
              raw.out = { kind: 'train', result: 'ok', event: { who: C.who, story: C.story, lin: C.lin, d: { stat: 'pow', up: 0, bondFrom: before, bondTo: before + 10, bond: 10, ...C.d } } };
              localStorage.setItem(MSX_KEYS.run, JSON.stringify(raw));
              window.__msxRoot.unmount(); const el = document.getElementById('msx-shot'); window.__msxRoot = ReactDOM.createRoot(el);
              window.__msxRoot.render(React.createElement(MonheroSuccessScreen, { onClose() {}, callNameOf: () => 'けんささん', bondLvOf: () => 4 }));
              await new Promise((r) => setTimeout(r, 600));
              return click(/続きから/);
            }
            if (st === 'tev' || st === 'tevLot') {
              // 編成の子とのトレーニングの出来事(結果の段): 動いた数(e.d)を入れて開く。tev=お話1話目・tevLot=ひと休み+親密度の出来事
              const raw = JSON.parse(localStorage.getItem(MSX_KEYS.run)); const k = raw.s.team[0] && raw.s.team[0].top ? raw.s.team[0].top[0] : 'life';
              const before = raw.s.bond[0] || 0;
              raw.s = { ...raw.s, last: { kind: 'train', res: 'ok' }, reacted: false, acted: true, stats: { ...raw.s.stats, [k]: raw.s.stats[k] + (st === 'tev' ? 6 : 0) }, bond: raw.s.bond.map((b, i) => (i === 0 ? Math.min(100, before + (st === 'tev' ? 10 : 5)) : b)) };
              raw.phase = 'tevent';
              raw.out = { kind: 'train', result: 'ok', event: st === 'tev' ? { who: 0, story: 1, d: { stat: k, up: 6, bondFrom: before, bondTo: before + 10, bond: 10, hp: 0, stress: 0 } } : { who: 0, lottery: 'talk', d: { stat: k, up: 0, bondFrom: before, bondTo: before + 5, bond: 5, hp: 0, stress: -10 } } };
              localStorage.setItem(MSX_KEYS.run, JSON.stringify(raw));
              window.__msxRoot.unmount(); const el = document.getElementById('msx-shot'); window.__msxRoot = ReactDOM.createRoot(el);
              window.__msxRoot.render(React.createElement(MonheroSuccessScreen, { onClose() {}, callNameOf: () => 'けんささん', bondLvOf: () => 4 }));
              await new Promise((r) => setTimeout(r, 600));
              return click(/続きから/);
            }
            if (st.startsWith('react:')) {
              const res = st.slice(6); const raw = JSON.parse(localStorage.getItem(MSX_KEYS.run));
              raw.s = { ...raw.s, last: res === 'shugyo' ? { kind: 'shugyo' } : { kind: 'train', res }, reacted: false, acted: true }; raw.phase = 'react'; raw.out = res === 'shugyo' ? { kind: 'shugyo' } : { kind: 'train', result: res };
              localStorage.setItem(MSX_KEYS.run, JSON.stringify(raw));
              window.__msxRoot.unmount(); const el = document.getElementById('msx-shot'); window.__msxRoot = ReactDOM.createRoot(el);
              window.__msxRoot.render(React.createElement(MonheroSuccessScreen, { onClose() {}, callNameOf: () => 'けんささん', bondLvOf: () => 4 }));
              await new Promise((r) => setTimeout(r, 600));
              return click(/続きから/);
            }
            if (st.startsWith('how:')) { const b = document.querySelector(`[data-msx-react-how="${st.slice(4)}"]`); if (b) b.click(); return !!b; }
            if (st === 'issa') {
              // 博士が来るターンを芯で探して、その場面を開く(ふだんは 3% なので、撮るときだけ id を変えて探す)
              const SUC = msxSuc.SUC; const raw = JSON.parse(localStorage.getItem(MSX_KEYS.run));
              for (let i = 0; i < 400; i++) { const s = { ...raw.s, id: `shot-issa-${i}`, acted: true }; if (SUC.issaComes(s)) { raw.s = s; raw.phase = 'issa'; localStorage.setItem(MSX_KEYS.run, JSON.stringify(raw)); break; } }
              window.__msxRoot.unmount(); const el = document.getElementById('msx-shot'); window.__msxRoot = ReactDOM.createRoot(el);
              window.__msxRoot.render(React.createElement(MonheroSuccessScreen, { onClose() {}, callNameOf: () => 'けんささん', bondLvOf: () => 4 }));
              await new Promise((r) => setTimeout(r, 600));
              return click(/続きから/);
            }
            return false;
          }, st);
          if (!done) check(`${name}${tag ? `(${tag})` : ''}: 「${st}」のボタンが押せる`, false, JSON.stringify(await page.evaluate(() => window.__scrubInfo || null)));
          await page.waitForTimeout(seq ? 900 : 350);
          await seqShot();
        }
        await page.waitForTimeout(steps.some((x) => String(x).startsWith("how:")) ? 1800 : (Number(process.env.SHOT_WAIT) || 900)); // 選んだあとのゲージの動きが終わるまで待つ
        if (process.env.SHOT_EVAL) console.log('EVAL', name, JSON.stringify(await page.evaluate(process.env.SHOT_EVAL)));
        if (process.env.SHOT_TINY) { // SHOT_TINY=10: この大きさ(px)より小さい字を、字と className で書き出す(添え字の 8px 探し・④ 2026-11-20)
          const tiny = await page.evaluate((lim) => { const out = new Map(); document.querySelectorAll('.msx *').forEach((e) => { const t = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim(); if (!t) return; const r = e.getBoundingClientRect(); if (!r.width) return; const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < lim) { const k = `${fs.toFixed(1)}px ${e.tagName.toLowerCase()}.${String(e.className || '').split(' ').join('.')} <${e.parentElement && String(e.parentElement.className || '').split(' ')[0]}> 「${t.slice(0, 12)}」`; out.set(k, (out.get(k) || 0) + 1); } }); return [...out].map(([k, n]) => `${k} ×${n}`); }, Number(process.env.SHOT_TINY) || 10);
          if (tiny.length) console.log(`  小さい字 ${name}${tag ? `(${tag})` : ''}:\n    ${tiny.join('\n    ')}`);
        }
        const m = await page.evaluate((fscale) => {
          const root = document.querySelector('.msx'); if (!root) return { ok: false };
          if (fscale) { // 大きい文字設定の真似: 文字の大きさを倍にする(一度だけ)
            if (!root.dataset.fs) { root.dataset.fs = '1'; const els = [root, ...root.querySelectorAll('*')]; const sz = els.map((e) => parseFloat(getComputedStyle(e).fontSize)); els.forEach((e, i) => { e.style.fontSize = `${sz[i] * fscale}px`; }); }
          }
          const R = root.getBoundingClientRect();
          const clipped = (e) => { for (let p = e.parentElement; p && p !== root; p = p.parentElement) { const o = getComputedStyle(p).overflowY; if (o === 'auto' || o === 'scroll') return true; } return false; };
          const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && cs.opacity !== '0'; };
          const lab = (e) => ((e.innerText || e.getAttribute('aria-label') || e.className || e.tagName) + '').replace(/\s+/g, ' ').slice(0, 14);
          const over = [...root.querySelectorAll('button, .v-band, .v-st, .v-act, .v-ft')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && !clipped(e) && (r.right > R.right + 1 || r.left < R.left - 1 || r.bottom > R.bottom + 1); }).map(lab);
          // 押せる物は 44px 以上(送れる欄の中の物も数える。入力欄・ボタン・role=button)
          // 押せる範囲 = 見た目の枠と、::after で広げた範囲の大きいほう
          const hit = (e) => { const r = e.getBoundingClientRect(); const a = getComputedStyle(e, '::after'); const aw = parseFloat(a.width) || 0; const ah = parseFloat(a.height) || 0; return { width: Math.max(r.width, a.content !== 'none' ? aw : 0), height: Math.max(r.height, a.content !== 'none' ? ah : 0) }; };
          const taps = [...root.querySelectorAll('button, [role=button], input, select, textarea')].filter((e) => vis(e) && e.type !== 'range' && e.type !== 'hidden' && !e.disabled).filter((e) => { const r = hit(e); return r.width < 43.5 || r.height < 43.5; }).map((e) => { const r = hit(e); return `${lab(e)}(${Math.round(r.width)}x${Math.round(r.height)})`; });
          // 字が切れる: 一行に収める枠で中身が枠より広い
          const cut = [...root.querySelectorAll('*')].filter((e) => vis(e) && e.children.length === 0 && (e.innerText || '').trim() && e.scrollWidth > e.clientWidth + 2 && ['hidden', 'clip'].includes(getComputedStyle(e).overflowX) && !clipped(e)).map(lab);
          // 字が極端に小さい(10px 未満。大きい文字設定では 13px 未満になっていないか)
          const tiny = [...root.querySelectorAll('*')].filter((e) => vis(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 10 * (fscale || 1) - 0.5).map((e) => `${lab(e)}(${Math.round(parseFloat(getComputedStyle(e).fontSize))}px)`);
          // 横画面の上の空白: 見える中身のいちばん上が、枠の上から 50px より下
          const kids = [...root.querySelectorAll('*')].filter((e) => vis(e) && (e.tagName === 'IMG' || e.tagName === 'BUTTON' || [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())));
          const topBlank = kids.length ? Math.round(Math.min(...kids.map((e) => e.getBoundingClientRect().top)) - R.top) : 0;
          // 重なり: 押せる物どうしが 6px 角以上かぶる
          const bs = [...root.querySelectorAll('button')].filter((e) => vis(e) && !clipped(e)).map((e) => ({ e, r: e.getBoundingClientRect() }));
          const lap = []; for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const a = bs[i].r, b = bs[j].r; if (bs[i].e.contains(bs[j].e) || bs[j].e.contains(bs[i].e)) continue; if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 6 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 6) lap.push(`${lab(bs[i].e)}×${lab(bs[j].e)}`); }
          // ボタン・選択肢の文が言葉の途中で折れた(2026-11-14 社長「次へ向けて気合いを入/れる」)。判定は tools/boot/ja-wrap-check.js と同じ作り:
          //   折ってよいのは <wbr> の所・空白や記号のあと・言葉の切れ目(ひらがな同士の間は、助詞のあと以外は言葉の途中)。1行に入らない長い言葉(10字以上)は数えない
          const wordCut = [];
          { const seg = new Intl.Segmenter('ja', { granularity: 'word' }); const range = document.createRange(); const hira = (c) => /[ぁ-ゖ]/.test(c || '');
            for (const btn of root.querySelectorAll('button, [role=button]')) {
              if (!vis(btn) || clipped(btn)) continue;
              for (const el of [btn, ...btn.querySelectorAll('*')]) {
                if (el.matches('[data-ja-keep]')) continue;
                const nodes = [...el.childNodes].filter((n) => n.nodeType === 3 || n.nodeName === 'WBR' || (n.nodeType === 1 && n.matches('[data-ja-keep]')));
                if (!nodes.some((n) => n.nodeType === 3 && /[぀-ヿ一-鿿]/.test(n.textContent))) continue;
                let text = ''; const tops = []; const wbrAt = new Set();
                for (const n of nodes) {
                  if (n.nodeName === 'WBR') { wbrAt.add(text.length); continue; }
                  const tn = n.nodeType === 3 ? [n] : [...n.childNodes].filter((x) => x.nodeType === 3);
                  for (const x of tn) for (let i = 0; i < x.textContent.length; i++) { range.setStart(x, i); range.setEnd(x, i + 1); const rs = range.getClientRects(); if (!rs.length) continue; text += x.textContent[i]; tops.push(Math.round(rs[0].top)); }
                }
                const breaks = []; for (let i = 1; i < tops.length; i++) if (tops[i] - tops[i - 1] > 4) breaks.push(i);
                if (!breaks.length) continue;
                const bounds = new Set([0, ...wbrAt]); let pos = 0;
                for (const s of seg.segment(text)) { pos += s.segment.length; const a = text[pos - 1], b2 = text[pos]; if (hira(a) && hira(b2) && !/[のをはがにともへ]/.test(a)) continue; bounds.add(pos); }
                for (const b of breaks) {
                  if (bounds.has(b) || /[\s・、。!?！？)）」』…〜~+＋-]/.test(text[b - 1] || '')) continue;
                  const arr = [...bounds].sort((x, y) => x - y); let st = 0, en = text.length; for (const x of arr) { if (x < b) st = x; if (x > b) { en = x; break; } }
                  if (en - st >= 10) continue;
                  wordCut.push(`${text.slice(Math.max(0, b - 6), b)}/${text.slice(b, b + 6)}`);
                }
              }
            } }
          // 育成のメイン画面: 編成の顔の列が「持ち物」のボタンに重ならない(2026-11-14 社長「持ち物と編成がかぶってる」)
          // 持ち物・くわしくは右下へ移したので、場面の中の札(編成の列・季節などの札・名前)とも重ならないことを見る。編成の列は場面の下からはみ出さない
          const inter = (a, b) => Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)) * (Math.min(a.right, b.right) > Math.max(a.left, b.left) ? 1 : 0);
          const sc = root.querySelector('.v-scene.home'); const pt = sc && sc.querySelector('.v-party');
          let partyBag = 0;
          if (sc && pt && vis(pt)) {
            const others = [...sc.querySelectorAll('.v-party, .v-chips .v-chip, .v-nm')].filter(vis);
            for (const bg of [...sc.querySelectorAll('.v-bagb')].filter(vis)) for (const o of others) partyBag = Math.max(partyBag, inter(o.getBoundingClientRect(), bg.getBoundingClientRect()));
            partyBag = Math.max(partyBag, pt.getBoundingClientRect().bottom - sc.getBoundingClientRect().bottom);
          }
          // 見た目の高さ(::after で広げた範囲を数えない)。.msx-btn は 44px 以上(2026-11-14 点検: 初期化に負けて 17〜18px に潰れていた)。ほかのボタンは見張りで出す
          const flat = [...root.querySelectorAll('.msx-btn')].filter((e) => vis(e) && !e.disabled && !clipped(e) && e.getBoundingClientRect().height < 43.5).map((e) => `${lab(e)}(${Math.round(e.getBoundingClientRect().height)}px)`);
          const lowBtn = [...root.querySelectorAll('button')].filter((e) => vis(e) && !e.disabled && e.getBoundingClientRect().height < 43.5).map((e) => `${lab(e)}(${Math.round(e.getBoundingClientRect().height)}px)`);
          // ほかの主なボタン(.msc-btn・.msc-pick・.msxm-btn・下の帯のボタン)も見た目の高さ 32px 以上(Fable ①-2: クラス1つで書いたボタンが打ち消しに負けていた)
          const flat2 = [...root.querySelectorAll('.msc-btn, .msc-pick, .msxm-btn, .v-ft button')].filter((e) => vis(e) && !e.disabled && e.getBoundingClientRect().height < 32).map((e) => `${lab(e)}(${Math.round(e.getBoundingClientRect().height)}px)`);
          // 当たり判定の横取り: ボタンの真ん中を押すと、別のボタン(の ::after で広げた範囲)が取る。取ったボタンの見た目の枠がその点を含まなければ NG
          const steal = [];
          for (const e of [...root.querySelectorAll('button, [role=button]')]) {
            if (!vis(e) || e.disabled || clipped(e)) continue;
            const r = e.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2;
            if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
            const at = document.elementFromPoint(x, y); const b = at && at.closest('button, [role=button]');
            if (!b || b === e || e.contains(b) || b.contains(e)) continue;
            // 重なった窓(.msx-ov)の中のボタンが取ったとき、その窓の外のボタンは窓の下に隠れていて押せない(窓の外を押すと窓が閉じるだけ)ので数えない
            { const ov = b.closest('.msx-ov'); if (ov && !ov.contains(e)) continue; }
            const q = b.getBoundingClientRect();
            // 取ったボタンの見た目の枠の外で、広げた範囲(枠から 22px まで)の中 = ::after の横取り。それより遠いのは上に重なった窓などで、正しく隠れているだけ
            const dx = Math.max(q.left - x, 0, x - q.right), dy = Math.max(q.top - y, 0, y - q.bottom);
            if ((dx > 0 || dy > 0) && dx <= 22 && dy <= 22) steal.push(`${lab(e)}→${lab(b)}`);
          }
          return { ok: true, text: root.innerText.length, over, taps, cut, tiny, topBlank, lap, wordCut, flat, flat2, steal, lowBtn, partyBag: Math.round(partyBag), land: window.innerWidth > window.innerHeight };
        }, fscale || 0);
        const L = `${name}${tag ? `(${tag})` : ''}`;
        const warn = (what, arr) => { if (arr && arr.length) console.log(`  見張り ${L}: ${what} ${arr.length}件 ${arr.slice(0, 4).join(' / ')}`); };
        if (m.ok) {
          check(`${L}: 押せる物が 44px 以上`, m.taps.length === 0, m.taps.slice(0, 4).join(' / '));
          check(`${L}: 字が枠で切れない`, m.cut.length === 0, m.cut.slice(0, 4).join(' / '));
          check(`${L}: 字が小さすぎない`, m.tiny.length === 0, m.tiny.slice(0, 4).join(' / '));
          check(`${L}: 押せる物が重ならない`, m.lap.length === 0, m.lap.slice(0, 3).join(' / '));
          check(`${L}: ボタン・選択肢の文が言葉の途中で折れない`, m.wordCut.length === 0, m.wordCut.slice(0, 4).join(' / '));
          check(`${L}: ほかの主なボタンが潰れていない(見た目の高さ 32px 以上)`, m.flat2.length === 0, m.flat2.slice(0, 4).join(' / '));
          // ホーム(保存枠を押すとランキングが開いていた所)は止める。ほかの画面は数を出して直しを振り分ける(重なった窓・横画面の編成の段などで残っている)
          if (/^H/.test(name)) check(`${L}: ボタンの真ん中を押すと、そのボタンが押される(下のボタンに取られない)`, m.steal.length === 0, m.steal.slice(0, 4).join(' / '));
          else warn('押す所が近くのボタンに取られる', m.steal);
          if (m.land) check(`${L}: 横画面の上に空白が無い`, m.topBlank <= 50, `${m.topBlank}px`);
          check(`${L}: .msx-btn のボタンが見た目でも 44px 以上`, !m.flat.length, m.flat.slice(0, 4).join(' / '));
          if (process.env.SHOT_LOWBTN) warn('見た目が44px未満のボタン', m.lowBtn);
          check(`${L}: 持ち物・くわしくが編成の列や札に重ならず、編成の列が場面に収まる`, !m.partyBag, `${m.partyBag}px`);
        }
        // 始める6段の場面は、名前どおりの段が開き、窓が重なっていない事を見る(3段目の「詳しく ▶」の窓を、4〜6段目だと思って見ていた・2026-12-23)
        { const want = { S1: 1, S2: 2, S3: 3, S4: 4, S4E: 4, S5: 5, S6: 6 }[name];
          if (want) { const at = await page.evaluate(() => ({ step: parseInt((document.querySelector('.msx .v-steps .on') || {}).innerText, 10) || 0, win: !!document.querySelector('.msx .msx-dt, .msx [data-msx-aid-detail]') })); check(`${L}: ${want}段目が開いている`, at.step === want && !at.win, JSON.stringify(at)); } }
        const u = await page.evaluate(msxUiRulesMeasure);
        // 演出の飾り(舞う葉っぱ・炎など、絵文字だけの粒)が画面の外へ出るのは見ない
        const strip = await page.evaluate(msxScrollStripTexts);
        const wr = (await scanTextWrap(page)).filter((x) => !(x.kind === '画面の外へはみ出した文字' && (!/[0-9A-Za-zぁ-んァ-ヶ一-龠]/.test(x.text) || strip.some((t) => t.startsWith(x.text.slice(0, 12))))));
        // 基準の大きさ(縦390・横844)では止める。小さい画面・大きい文字は、直す順番待ちの一覧として知らせるだけ(2026-11-14)
        if ((!tag || tag === 'land')) check(`${name}${tag ? `(${tag})` : ''}: 文字が値・札の途中で折れない(scanTextWrap)`, wr.length === 0, wr.slice(0, 3).map((x) => `${x.kind}「${x.text}」`).join(' / '));
        else if (wr.length) console.log(`  見張り ${name}${tag ? `(${tag})` : ''}: 文字の折れ ${wr.length}件 ${wr.slice(0, 2).map((x) => `${x.kind}「${x.text}」`).join(' / ')}`);
        if (u && u.blank != null) check(`${name}${tag ? `(${tag})` : ''}: 下に大きな空きが無い(${BLANK_MAX}px まで)`, u.blank <= BLANK_MAX, `${u.blank}px`);
        if (u) check(`${name}${tag ? `(${tag})` : ''}: 見せ場の数字(.v-num)が真ん中`, u.offNum.length === 0, u.offNum.slice(0, 3).join(' / '));
        if (u) check(`${name}${tag ? `(${tag})` : ''}: ボタンの文字・記号が上下左右とも真ん中`, u.offBtn.length === 0, u.offBtn.slice(0, 4).join(' / '));
        { const px = await measureBtnPixels(page); check(`${name}${tag ? `(${tag})` : ''}: 描いた画素でも字・記号がボタンの真ん中(±1.5px)`, px.length === 0, px.slice(0, 4).join(' / ')); }
        check(`${name}${tag ? `(${tag})` : ''}: 画面が出る`, m.ok && m.text > 20);
        check(`${name}${tag ? `(${tag})` : ''}: 枠からはみ出さない`, m.ok && m.over.length === 0, m.over && m.over.slice(0, 3).join(' / '));
        // 押した札と違う札に当たらない(2026-11-19 r1119-013 ⑥ M-6 のミハリの指摘)。見えているボタンの上の端・下の端(内側 2px)と真ん中を押して、
        //   別のボタンに当たる所を数える。押せる範囲を広げた見えない縁(::after)が隣の札に重なると、札の中を押しても隣が押される
        {
          const miss = await page.evaluate(() => {
            const out = [];
            const vis = (r) => r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
            // 入ってくる動きの途中の札は、位置が動いている最中なので数えない(撮る時刻しだいで重なって見える)
            const moving = (e) => !!e && typeof e.getAnimations === 'function' && e.getAnimations().some((x) => x.playState === 'running');
            for (const el of document.querySelectorAll('.msx button')) {
              if (el.disabled || moving(el)) continue;
              // 送り箱で切れて見えない所は数えない(送り箱の外の「閉じる」や下の帯の下に隠れているだけで、押せる所ではない)
              const r0 = el.getBoundingClientRect(); const r = { left: r0.left, right: r0.right, top: r0.top, bottom: r0.bottom };
              for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
                const c = getComputedStyle(a); if (c.overflowY === 'visible' && c.overflowX === 'visible') continue;
                const q = a.getBoundingClientRect(); r.top = Math.max(r.top, q.top); r.bottom = Math.min(r.bottom, q.bottom); r.left = Math.max(r.left, q.left); r.right = Math.min(r.right, q.right);
              }
              // 横画面の下の帯(.v-ft)は送り箱の中に貼りつけてある(position:sticky)ので、上の送り箱の切り取りでは除けない。
              //   帯の裏に隠れているだけの所も、上と同じく押せる所ではないので数えない(2026-12-21 イッサ博士の札・横667)
              for (const ft of document.querySelectorAll('.msx .v-ft, .msx .v-lmain>.v-big, .msx .v-bagw>.v-big')) { // 6段目の「育成を始める」も、横では送り箱の下に貼りつく(2026-12-23)。持ち物の「◯◯を使う」も同じ(隠れた札が送れば出る事は、すぐ下の bagEnd で見る・2027-01-01)
                if (ft.contains(el) || getComputedStyle(ft).position !== 'sticky') continue;
                const f = ft.getBoundingClientRect(); if (f.left < r.right && f.right > r.left && f.top < r.bottom && f.top > r.top) r.bottom = Math.min(r.bottom, f.top);
              }
              r.width = r.right - r.left; r.height = r.bottom - r.top; if (!vis(r)) continue;
              // 真ん中が押せるボタンだけを見る(窓の裏に隠れたボタンは数えない)
              const mid = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
              if (!mid || !(mid === el || el.contains(mid))) continue;
              for (const y of [r.top + 2, r.bottom - 2]) {
                if (y < 0 || y >= innerHeight) continue;
                const hit = document.elementFromPoint(r.left + r.width / 2, y);
                const hb = hit && hit.closest('button');
                if (hb && hb !== el && !el.contains(hb) && !hb.contains(el) && !moving(hb)) out.push(`${(el.innerText || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 12)}→${(hb.innerText || hb.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 12)}`);
              }
            }
            return out;
          });
          if (process.env.TAP_DUMP) console.log('TAP', name, tag, miss.length, miss.slice(0, 6).join(' / '));
          else check(`${L}: 札の端を押しても隣の札に当たらない`, miss.length === 0, miss.slice(0, 4).join(' / '));
        }
        // 持ち物の「◯◯を使う」は、送り箱の下に貼りつく。裏に隠れた札は、送れば最後の段まで全部見えて押せること(上で「隠れた所は数えない」とした分の見張り・2027-01-01)
        {
          const bagEnd = await page.evaluate(() => {
            const box = document.querySelector('.msx .v-bagw'); const use = box && box.querySelector(':scope>.v-big');
            if (!use || getComputedStyle(use).position !== 'sticky') return null;
            const was = box.scrollTop; box.scrollTop = 0;
            const cards = [...box.querySelectorAll('.v-bgrid button')]; const bottom = (e) => e.getBoundingClientRect().bottom; const last = cards.length ? Math.max(...cards.map(bottom)) : 0;
            const row = cards.filter((e) => bottom(e) >= last - 2);
            // 最後の段が「使う」のすぐ上に来るまで送る(そこまで送れなければ、隠れたままで落ちる)
            if (row.length) box.scrollTop += Math.max(0, bottom(row[0]) - use.getBoundingClientRect().top + 4);
            const bad = [];
            for (const e of row) {
              const r = e.getBoundingClientRect(); const x = r.left + r.width / 2;
              for (const y of [r.top + 2, r.top + r.height / 2, r.bottom - 2]) { const hit = document.elementFromPoint(x, y); if (!hit || !e.contains(hit)) { bad.push(`${(e.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 14)}(${Math.round(y)}px)`); break; } }
            }
            box.scrollTop = was; return { cards: cards.length, bad };
          });
          if (bagEnd) check(`${L}: 持ち物を送ると、最後の段の札が「使う」に隠れずに押せる`, bagEnd.cards > 0 && !bagEnd.bad.length, bagEnd.bad.join(' / ') || `札 ${bagEnd.cards}枚`);
        }
        if (SHOT_DIR) { fs.mkdirSync(SHOT_DIR, { recursive: true }); if (STABLE) await stableShot.stableShot(page, path.join(SHOT_DIR, `msx-${name}${tag ? `-${tag}` : ''}.png`)); else await page.screenshot({ path: path.join(SHOT_DIR, `msx-${name}${tag ? `-${tag}` : ''}.png`) }); await uiMeasure.record(page, path.join(SHOT_DIR, `msx-${name}${tag ? `-${tag}` : ''}.png`)); }
      }
      const recVid = REC ? page.video() : null;
      await page.close();
      if (recVid) { const p = await recVid.path(); const to = path.join(REC, `msx-rec${tag ? `-${tag}` : ''}.webm`); fs.renameSync(p, to); fs.writeFileSync(to.replace(/\.webm$/, '.json'), JSON.stringify({ marks: recMarks })); }
    }
    await page0.close();
  } finally { await browser.close(); server.close(); }
  check('ページのエラーが出ない', errors.length === 0, errors.slice(0, 3).join(' / '));
  console.log(failed ? `NG ${failed}件` : 'OK: すべて');
  process.exit(failed ? 1 : 0);
})();
