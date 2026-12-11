#!/usr/bin/env node
// モンヒロビートの土台(設定の正規化・段階名の読み込み)を確かめる。
const fs=require('fs');
const path=require('path');
const vm=require('vm');
const ROOT=path.resolve(__dirname,'../..');
const read=file=>fs.readFileSync(path.join(ROOT,file),'utf8');
let failed=0;
const check=(name,ok)=>{console.log(`${ok?'✓':'✗'} ${name}`);if(!ok)failed++;};

const data=read('monster-hero/data/rhythm-mode.js');
const game=read('monster-hero/src/game-system.jsx');
const context={};
// 設定のnormalizeは、両サイドのマスモン(2026-09-05)の段階名も rhythm-mode.js から読む。
// 切り出した normalize だけをVMで動かすので、その定数もここで一緒に取り出して渡す。
vm.runInNewContext(`${data}\nthis.out={RHYTHM_LANE_COUNT,RHYTHM_NOTE_TYPES,RHYTHM_DIFFICULTIES,RHYTHM_JUDGMENTS,RHYTHM_SCORE_WEIGHTS,RHYTHM_SONGS,RHYTHM_SIDE_MONSTER_OPACITIES,RHYTHM_SIDE_MONSTER_MOTIONS};`,context);
const D=context.out;
check('6レーン・4ノーツ種別(2026-09-26 に5から6へ)',D.RHYTHM_LANE_COUNT===6&&D.RHYTHM_NOTE_TYPES.join(',')==='TAP,HOLD,FLICK,SLIDE');
// 満点は 2026-10-13 社長の決定で5万刻み(それまでは EASY 60万から10万刻み)
check('5難易度と最大スコア',JSON.stringify(D.RHYTHM_DIFFICULTIES.map(x=>[x.id,x.maxScore]))===JSON.stringify([['EASY',800000],['NORMAL',850000],['HARD',900000],['EXPERT',950000],['MASTER',1000000]]));
// 判定幅は 2026-09-05 にゆるくした（実機で「めちゃくちゃむずい」という指摘）。
// スコア率は変えていない。BADの200msは入力を結びつける窓と同じ値なので動かさない。
check('判定幅とスコア率',JSON.stringify(D.RHYTHM_JUDGMENTS.map(x=>[x.id,x.windowMs,x.scoreRate]))===JSON.stringify([['MARVELOUS',55,1],['EXCELLENT',100,.98],['GREAT',150,.9],['GOOD',170,.7],['BAD',185,.3],['MISS',null,0]]));
check('判定90%＋コンボ10%',D.RHYTHM_SCORE_WEIGHTS.judgment===.9&&D.RHYTHM_SCORE_WEIGHTS.combo===.1);
const song=D.RHYTHM_SONGS[0];
// 2026-09-05、ユーザー指示で音源の名前を「あつ杯テーマ」→「MF × ICHIKA MIX」へ改称した。
// track ID(atsu_cup_theme)は保存データが持つので変えない。見張るのはそこ。
check('あつ杯テーマ(現MF × ICHIKA MIX)を既存track IDでテスト登録',D.RHYTHM_SONGS.length>=1&&song.displayName==='あつ杯テーマ'&&song.bgmTrackId==='atsu_cup_theme'&&game.includes("id:'atsu_cup_theme', name:'MF × ICHIKA MIX'"));
check('全難易度に正式譜面フィールド',D.RHYTHM_SONGS.every(song=>D.RHYTHM_DIFFICULTIES.every(x=>song.difficulties[x.id]&&'level' in song.difficulties[x.id]&&Array.isArray(song.difficulties[x.id].notes)&&song.difficulties[x.id].totalNotes===song.difficulties[x.id].notes.length)));

const logic=game.match(/const RHYTHM_SETTINGS_KEY = [\s\S]*?const rhythmBestRecord = \(records,songId,difficultyId\) => normalizeRhythmBestRecord\(records\?\.\[songId\]\?\.\[difficultyId\]\);/)?.[0];
check('normalizeロジックを抽出できる',!!logic);
// 音量の上限は data/rhythm-mode.js が持つ(0〜200)。切り出したnormalizeが参照するので、
// 実データからそのまま渡す(検査へ数値を書き写さない)
// ★渡す定数を手で並べると、設定が増えるたび(タップ音量の上限 RHYTHM_NOTE_SE_VOLUME_MAX など)に ReferenceError で止まる
//   (2026-09-27 まで止まっていた)。normalize が参照していて、データ側にだけ定義がある RHYTHM_* をすべて拾って渡す
// データ側の関数(rhythmNoteSeTypeOf など)も同じように拾う
const dataConsts=logic?[...new Set(logic.match(/\b(?:RHYTHM_[A-Z0-9_]+|rhythm[A-Z][A-Za-z0-9]*)\b/g)||[])]
  .filter(name=>!new RegExp(`const ${name}\\s*=`).test(logic)&&new RegExp(`const ${name}\\s*=`).test(data)):[];
const dataValues=(()=>{if(!dataConsts.length)return {};const x={};vm.runInNewContext(`${data}\nthis.out={${dataConsts.join(',')}};`,x);return x.out;})();
if(logic){const c={...dataValues,RHYTHM_SONGS:D.RHYTHM_SONGS,RHYTHM_DIFFICULTIES:D.RHYTHM_DIFFICULTIES,
  RHYTHM_SIDE_MONSTER_OPACITIES:D.RHYTHM_SIDE_MONSTER_OPACITIES,RHYTHM_SIDE_MONSTER_MOTIONS:D.RHYTHM_SIDE_MONSTER_MOTIONS};vm.runInNewContext(`${logic}\nthis.out={DEFAULT_RHYTHM_SETTINGS,normalizeRhythmSettings,normalizeRhythmBestRecord,normalizeRhythmBestRecords};`,c);const L=c.out;
  const settings=L.normalizeRhythmSettings({noteSpeed:'bad',noteSize:999,fastSlowDisplay:'yes',effectAmount:'MAX'});
  // ★並び順ではなく中身で比べる。normalize は項目を足した順に組み直すので、
  //   JSON.stringify をそのまま突き合わせると、値は同じなのに落ちる
  const sameSettings=(a,b)=>{const keys=new Set([...Object.keys(a||{}),...Object.keys(b||{})]);
    return [...keys].every(key=>JSON.stringify(a?.[key])===JSON.stringify(b?.[key]));};
  check('設定normalizeが欠損・不正値を既定値へ戻す',sameSettings(settings,L.DEFAULT_RHYTHM_SETTINGS));
  const record=L.normalizeRhythmBestRecord({bestScore:-1,maxCombo:'12.9',clear:1,MARVELOUS:'7',judgments:{MISS:-3}});
  check('BEST normalizeが型・負数を安全化',record.bestScore===0&&record.maxCombo===12&&record.clear===false&&record.judgments.MARVELOUS===7&&record.judgments.MISS===0);
  const all=L.normalizeRhythmBestRecords(null);
  check('未プレイのsongId×難易度を生成',D.RHYTHM_DIFFICULTIES.every(x=>all[song.songId][x.id].bestScore===0));
}
const index=read('monster-hero/index.html');
const rhythmScript=index.indexOf('<script src="data/rhythm-mode.js?');
// 本体を動かすのは index.html の runGame(切れ端をつないだもの・丸ごとの本体のどちらも。2026-12-11)
const gameScript=index.indexOf('function runGame(');
check('データファイルを本体より先に読み込む',rhythmScript>0&&gameScript>rhythmScript);
check('入口はデバッグ設定だけ',game.includes('data-debug-rhythm-mode')&&game.includes("gameState==='RHYTHM_DEBUG'")&&!/gameState==='HOME'[\s\S]{0,1200}data-debug-rhythm-mode/.test(game));
// 2026-09-05のプレオープンで公開した。うっかり非公開へ戻っていないかを見張る
check('プレオープンで公開されている',game.includes('const RHYTHM_MODE_PUBLIC_RELEASE = true'));
check('独立した新規保存キー',game.includes("'mh_rhythm_settings_v1'")&&game.includes("'mh_rhythm_best_v1'"));

console.log(failed?`\n${failed}件のNGがあります`:'\nすべてOK');
process.exit(failed?1:0);
