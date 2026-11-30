#!/usr/bin/env node
// ビートマスター優待券(2026-11-30 社長「ビートランク80以上で優待券」「モンビーの曲がはじめからマスターまで解放される」)の決まりを見張る。
//   node tools/mode/beat-rank-pass-check.js
// ・ビートランク80に届いた人の HOME で、お話「ビートマスターへの招待状」を一度だけ流す(最後まで見ても飛ばしても受け取る)
// ・見た印は新しいキー mh_rhythm_rank_pass_seen_v1。自己ベスト(mh_rhythm_best_v1)には何も書かない
// ・印が立っていると、全曲の EXPERT・MASTER が最初から開く。HELL は今までどおり MASTER のクリアで開く
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const ROOT=path.resolve(__dirname,'..','..');
const read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
let failed=0;
const ok=(name,cond,detail='')=>{console.log(`${cond?'OK':'NG'}: ${name}${detail?` — ${detail}`:''}`);if(!cond)failed++;};

// 判定(data/rhythm-mode.js から関数のまわりだけ切り出す。全文は大きいので開かない)
const mode=read('monster-hero/data/rhythm-mode.js');
const from=mode.indexOf('const RHYTHM_DIFFICULTY_UNLOCK_BY=');
const to=mode.indexOf('\n};',mode.indexOf('const rhythmDifficultyUnlocked='))+3;
ok('判定の場所を切り出せた',from>0&&to>from);
const ctx={};vm.createContext(ctx);
vm.runInContext(`${mode.slice(from,to)}\nthis.out={RHYTHM_BEAT_RANK_PASS_RANK,RHYTHM_BEAT_RANK_PASS,rhythmDifficultyUnlocked,rhythmBeatRankPassOpens};`,ctx);
const M=ctx.out;
ok('優待券はビートランク80から',M.RHYTHM_BEAT_RANK_PASS_RANK===80);
ok('はじめは閉じた側(印を読むまで開けない)',M.RHYTHM_BEAT_RANK_PASS.on===false);
const none={};
const hardCleared={s:{HARD:{clear:true}}};
const masterCleared={s:{MASTER:{clear:true}}};
const u=(d,rec)=>M.rhythmDifficultyUnlocked('s',d,rec);
ok('券なし: 何もクリアしていなければ EXPERT・MASTER・HELL は閉じている',!u('EXPERT',none)&&!u('MASTER',none)&&!u('HELL',none));
ok('券なし: HARD のクリアで EXPERT・MASTER が開く(今までどおり)',u('EXPERT',hardCleared)&&u('MASTER',hardCleared)&&!u('HELL',hardCleared));
M.RHYTHM_BEAT_RANK_PASS.on=true;
ok('券あり: 何もクリアしていなくても EXPERT・MASTER が開く',u('EXPERT',none)&&u('MASTER',none)&&u('EASY',none)&&u('HARD',none));
ok('券あり: HELL は開かない(MASTER のクリアが要る)',!u('HELL',none)&&!u('HELL',hardCleared)&&u('HELL',masterCleared));
ok('券あり: 記録が壊れていても EXPERT・MASTER は開き、HELL は閉じる',u('MASTER',null)&&!u('HELL','x'));
ok('券で開くのは EXPERT・MASTER だけ',M.rhythmBeatRankPassOpens('EXPERT')&&M.rhythmBeatRankPassOpens('MASTER')&&!M.rhythmBeatRankPassOpens('HELL'));

// お話
const as=read('monster-hero/data/assistants.js');
const s0=as.indexOf('const BEAT_RANK_PASS_STORY = [');
const story=as.slice(s0,as.indexOf('];',s0));
ok('お話の台本がある',s0>0&&story.length>100);
ok('お話の中で優待券が届く',story.includes('ビートマスター優待券が届きました'));
// 呼び方(changelog-help-update スキル): みゅあ・ドラは「モンビー」、ももすけは「モンビート」、ききは「モンヒロビート」
ok('呼び方: 「モンビー」はみゅあ・ドラ、「モンビート」はももすけだけ',story.split('\n').filter(l=>/モンビー(?!ト)/.test(l)).every(l=>/who:'(mua|dra)'/.test(l))&&story.split('\n').filter(l=>l.includes('モンビート')).every(l=>/who:'momosuke'/.test(l)));
ok('イベント回想に入っていて、見た人だけ見直せる',/id: 'beat_rank_pass_2026_11'[^\n]*unlockedKey: 'beatRankPassSeen'/.test(as));

// 本体
const parts=['17-release-changelog-login-missions.jsx','60-app.jsx','30-rhythm-play.jsx'].map(f=>read(`monster-hero/src/parts/${f}`)).join('\n');
ok('見た印は新しいキー mh_rhythm_rank_pass_seen_v1',parts.includes("BEAT_RANK_PASS_SEEN_KEY = 'mh_rhythm_rank_pass_seen_v1'"));
ok('ランクが80に届いてからだけ流す',/Number\(beatRankNow\) >= RHYTHM_BEAT_RANK_PASS_RANK/.test(parts));
ok('最後まで見ても、飛ばしても印を立てる(本編のときだけ)',
  /event\.id===BEAT_RANK_PASS_STORY_ID&&eventReplay\.live&&!eventReplay\.debug\) markBeatRankPassSeen/.test(parts)
  &&/live&&!eventReplay\.debug&&event&&event\.id===BEAT_RANK_PASS_STORY_ID\) markBeatRankPassSeen/.test(parts));
ok('判定の印は保存の印から決める',parts.includes('RHYTHM_BEAT_RANK_PASS.on = beatRankPassSeenFlag === true'));
ok('券で先に開いた難易度を、結果で「解放されました」と出さない',parts.includes('!rhythmBeatRankPassOpens(id)'));
ok('起動のときにビートランクを読む(経験値の多いほうを残す・書きこまない)',/normalizeBeatRank\(await storeGet\(BEAT_RANK_KEY, null, false\)\); setBeatRank\(\(prev\) => \(prev && prev\.xp >= savedRank\.xp \? prev : savedRank\)\)/.test(parts));

// 資料・ヘルプ・更新履歴
ok('保存の資料に新しいキーがある',read('docs/spec/SAVE_DATA.md').includes('`mh_rhythm_rank_pass_seen_v1`'));
ok('ヘルプの「EXPERT以上の解放」に優待券の説明がある',read('monster-hero/data/help.js').includes("title:'ビートマスター優待券'"));
ok('更新履歴がある',read('monster-hero/data/changelog.js').includes('ビートマスター優待券'));
console.log(failed?`\n${failed}件のNGがあります`:'\nすべてOK');
process.exit(failed?1:0);
