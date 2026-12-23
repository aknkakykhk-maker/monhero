// どの画面にも出る窓(共通の窓)を変えたかを見分け、画面の種類ごとの代表の検査を足す(run-checks.js --changed の中で使う。2026-12-22)。
//
// きっかけ: #10555 が「ほかの画面でゲームが進んでいます」の窓を足した。CI は622本回したが、窓がマルチの部屋にも出ることは
// 選び方が知らず、mode/rhythm-multi-layout-check.js が選ばれなかった。組(#10563)に入れて初めて落ち、公開が1時間以上遅れた。
//
// 「共通の窓を変えた」とみなすのは次のどれか。変えた行で見るので、60-app.jsx のほかの所を直しただけでは足さない
//   ① 画面の本体の後ろに並べる窓の行({updateNotice}{storageTroubleNotice}… の行)を変えた
//   ② その行に並ぶ窓・知らせの中身(名前は行から読む。窓を足せば自動で増える)を変えた
//   ③ HOME の上に自動で出る窓の出し方(gameState==='HOME'&&… で開く行・ログインボーナス・今日のアドバイス・〜_HOME_NOTICE)を変えた
//   ④ 窓と押す物の共通の部品(ModalSheet・PlateButton など)を変えた
// 変えた行が分からないとき(新しいファイル・--whole-file)は、②④の定義を持つファイルなら変えたとみなす
const fs = require('fs');
const path = require('path');
const REPO_ROOT = path.resolve(__dirname, '..');
const APP = 'monster-hero/src/parts/60-app.jsx';
const PART_RE = /^monster-hero\/src\/parts\/[^/]+\.jsx$/;
const MOUNT_MARK = '{storageTroubleNotice}';
const SHARED_PARTS = ['ModalSheet', 'ModalSheetButton', 'ConfirmSheet', 'PlateButton', 'TapCard'];
const HOME_OPEN_RE = /^\s*\{.*(?:gameState\s*===\s*'HOME'\s*&&|\bloginBonusPopup&&|\bdailyMasuAdvice&&)|\b[A-Z0-9_]+_HOME_NOTICE\s*=/;

// 画面の種類ごとに短い1本ずつ(共通の窓は、どの画面でも同じ窓なので1本見れば足りる)。#10555 で回っていなかった画面から選んだ
const SCREEN_CHECKS = [
  ['マルチの部屋', 'mode/rhythm-multi-layout-check.js'],
  ['モンヒロビートの演奏', 'mode/rhythm-play-smoke-check.js'],
  ['モンヒロビートの曲選び', 'mode/rhythm-song-select-check.js'],
  ['カードの対戦', 'card/card-double-tap-browser-check.js'],
  ['カードの対人戦', 'card/card-pvp-void-browser-check.js'],
  ['レイド', 'mode/raid-jack-screen-browser-check.js'],
  ['バトル', 'battle/battle-menu-browser-check.js'],
  ['ビートクエスト', 'mode/beat-quest-hub-back-check.js'],
  ['モンサク', 'success/success-screen-browser-check.js'],
  ['フレンド', 'friends/friends-frame-fit-check.js'],
  ['助手の暮らし', 'assistant/assistant-life-sheet-close-check.js'],
  ['ランキング', 'ranking/breeder-ranking-browser-check.js'],
  ['物語', 'boot/story-sheet-buttons-browser-check.js'],
  ['はじめての案内', 'boot/onboarding-required-check.js'],
  ['2つのタブ', 'changelog/seen-across-tabs-check.js'],
];

const read = rel => { try { return fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8'); } catch { return ''; } };

// どの画面にも出る窓の名前(並べる行から読む)
function mountedNames(src) {
  const out = new Set();
  for (const line of src.split('\n')) {
    const at = line.indexOf(MOUNT_MARK);
    if (at < 0) continue;
    const from = line.lastIndexOf('</main>', at);
    const tail = line.slice(from < 0 ? 0 : from);
    for (const m of tail.matchAll(/\{([a-z]\w*(?:Notice|Tip|Popup|Dialog|Sheet))\}|<([A-Z]\w+)/g)) out.add(m[1] || m[2]);
  }
  return out;
}

// 定義の行の範囲(次の「同じか浅い字下げ」の定義の手前まで)
function defRange(lines, name) {
  const re = new RegExp(`^(\\s*)(?:const|let|function)\\s+${name}\\b`);
  for (let i = 0; i < lines.length; i++) {
    const m = re.exec(lines[i]);
    if (!m) continue;
    let end = i + 1;
    while (end < lines.length && !(/^\s*(?:const|let|var|function\*?|class|async function)\s/.test(lines[end]) && lines[end].match(/^\s*/)[0].length <= m[1].length)) end++;
    return [i + 1, end];
  }
  return null;
}

// 共通の窓を変えていれば理由の文、いなければ ''
function commonWindowReason(files, hunks, source = read) {
  const parts = files.filter(f => PART_RE.test(f));
  if (!parts.length) return '';
  const names = [...mountedNames(source(APP)), ...SHARED_PARTS];
  for (const f of parts) {
    const hunk = hunks && hunks.get(f);
    if (hunk) for (const line of hunk.text.split('\n')) {
      if (line.includes(MOUNT_MARK)) return `どの画面にも出る窓の並びを変えた(${path.basename(f)})`;
      if (HOME_OPEN_RE.test(line)) return `HOME の上に出る窓の出し方を変えた(${path.basename(f)})`;
    }
    const lines = source(f).split('\n');
    for (const n of names) {
      const r = defRange(lines, n);
      if (r && (!hunk || hunk.ranges.some(([a, b]) => a <= r[1] && b >= r[0]))) return `どの画面にも出る窓・共通の部品 ${n} を変えた(${path.basename(f)})`;
    }
  }
  return '';
}

module.exports = { commonWindowReason, mountedNames, SCREEN_CHECKS, SHARED_PARTS };
