#!/usr/bin/env node
// 短縮再生を持ってよいのが、そのために足したデバッグ専用曲だけになっているか。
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
vm.runInNewContext(`${data}\nthis.out={RHYTHM_SONGS};`,context);
const songs=context.out.RHYTHM_SONGS;
const song=songs.find(item=>item.songId==='atsu_cup_theme_debug_short');
const chart=song?.difficulties?.HARD;
const notes=chart?.notes||[];

check('短縮DEBUG曲を専用songIdで登録',song?.displayName==='あつ杯テーマ DEBUG 60s');
check('既存あつ杯テーマ音源を再利用',song?.bgmTrackId==='atsu_cup_theme');
const matchingMp3=fs.readdirSync(path.join(ROOT,'monster-hero/audio')).filter(name=>/^bgm-atsu-cup-theme.*\.mp3$/i.test(name));
check('あつ杯テーマの重複MP3を追加しない',matchingMp3.length===1&&matchingMp3[0]==='bgm-atsu-cup-theme.mp3');
check('短縮再生時間は55〜65秒',song?.playDurationMs>=55000&&song.playDurationMs<=65000&&chart?.durationMs===song.playDurationMs);
check('4ノーツ種別を収録',['TAP','HOLD','FLICK','SLIDE'].every(type=>notes.some(note=>note.type===type)));
const widths=new Set();
notes.forEach(note=>{if(Number.isInteger(note.subLaneWidth))widths.add(note.subLaneWidth);(note.slidePoints||[]).forEach(point=>{if(Number.isInteger(point.subLaneWidth))widths.add(point.subLaneWidth);});});
check('幅1〜4をすべて収録',[1,2,3,4].every(width=>widths.has(width)));
check('0.5レーンSLIDEを収録',notes.some(note=>note.type==='SLIDE'&&(note.slidePoints||[]).some(point=>Number(point.lane)%1===.5)));
check('可変幅SLIDEを収録',notes.some(note=>note.type==='SLIDE'&&new Set((note.slidePoints||[]).map(point=>point.subLaneWidth).filter(Boolean)).size>=3));
check('HOLD中別TAPを収録',notes.some(hold=>hold.type==='HOLD'&&notes.some(note=>note.type==='TAP'&&note.timeMs>hold.timeMs&&note.timeMs<hold.endTimeMs)));
check('SLIDE中別TAPを収録',notes.some(slide=>slide.type==='SLIDE'&&notes.some(note=>note.type==='TAP'&&note.timeMs>slide.timeMs&&note.timeMs<slide.endTimeMs)));
check('短縮終了はsong固有値をaudio clock内でfallback適用',game.includes("const playEndTimeMs=Number.isFinite(Number(song.playDurationMs))?Number(song.playDurationMs):chart.durationMs")&&game.includes('songTimeMs>=playEndTimeMs||run.audio.ended()'));
// 短縮再生を持ってよいのは、そのために足したデバッグ専用曲だけ。
// (monster_note_test はモンスターノーツ確認用に足した約40秒の専用曲)
const SHORT_PLAY_SONG_IDS=['atsu_cup_theme_debug_short','monster_note_test'];
check('短縮値を持つのはデバッグ専用曲だけで、既存曲は従来chart終了を維持',
  songs.filter(item=>!SHORT_PLAY_SONG_IDS.includes(item.songId)).every(item=>item.playDurationMs===undefined));
// 2026-09-05: 曲は「画面が組み上がってから」鳴らすようになったので、
// 用意する時点では autoStart:false を渡す(鳴らし始めるのは waitUntilPlayable のあと)。
// リスタートが新しいrunを作って音と入力を捨てるところは変わっていない
check('リスタートは新run生成・入力と音声を破棄',game.includes('const restart=()=>{const startBest=runRef.current?.startBest;if(startBest)beginRun(startBest);};')// ライフ0(DOWN)の表示も、やり直しのときは一緒に戻す(2026-09-12に追加)
// 判定のたびの表示は hud(外の入れ物)へ移した(a129602・2026-09-26)。やり直しでは hud も初期値へ戻す
// 2026-10-11 f6707eed で「曲の準備中」の印(rhythmSongPrepSignal)が、捨てる所と表示を戻す所の間に入った。
// 見張るのは「前のrunを捨ててから、DOWN・表示・hud を初期値へ戻す」順番なので、その1つだけを間に許す(順番の確かめ方は変えない)
&&/disposeRun\(\);(?:rhythmSongPrepSignal\(true,song\.songId\);)?setLifeDownCount\(0\);setView\(\{\.\.\.initialView\(\),status:'loading'\}\);hudRef\.current\.set\(rhythmHudInitial\(\)\);/.test(game)
// 2026-10-10 曲が始まる前に曲名とジャケットを出す幕(#2643)が、表示を戻す所と音を用意する所の間に入った(約930文字・10行)。
// 見張りたいのは「表示を初期値へ戻してから、鳴らし始めない形で音を用意する」順番なので、間の長さだけ広げる(順番の確かめ方は変えない)
&&/hudRef\.current\.set\(rhythmHudInitial\(\)\);[\s\S]{0,1500}?const audio=await Audio_\.startRhythmTrack\(song\.bgmTrackId,settings\.bgmVolume,\{autoStart:false,chunked:song\.chunkAudio===true(?:,\.\.\.\(questAtMs>0\?\{atMs:questAtMs\}:\{\}\))?(?:,\.\.\.\(rankTrial\?\{atMs:rankTrialAtMs,skipCrashSong:true\}:\{\}\))?\}\)/.test(game));
// 2026-12-18 技ランクの試し打ち(デバッグ設定だけ・#10161): 後ろに試し打ちの位置の指定が付いてもよい(autoStart:false で用意する順番の見張りは同じ)
// どこから始めたプレイかを from で持つようにしたので 'debug' が付く(2026-09-05)。
// 2026-10-11 古い縦の一覧を外し、デバッグの演奏は全解放の曲えらびの「決定」から始める(from:'proto'・戻り先つき)。
// 音を鳴らし始めるのがボタンのonClick経路のまま(自動クリックを挟んでいない)ことは変わらない
check('音声開始は直接ボタンonClick経路',game.includes("setRhythmPlay({song,difficulty,from:'proto',backTo:'RHYTHM_DEBUG_SELECT'});setGameState('RHYTHM_PLAY');}}")&&!game.includes("data-rhythm-tap-start')?.click"));
check('DOM判定ラインを維持',game.includes('data-rhythm-judgment-line')&&!game.includes('<line data-rhythm-judgment-line'));
const formal=JSON.parse(read('monster-hero/debug/atsu-cup-theme-easy-formal-candidate-v1.json'));
check('正式EASY候補v1を未完成フル尺候補のまま維持',formal.noteCount===78&&formal.notes.length===78&&formal.typeCounts.TAP===72&&formal.typeCounts.HOLD===6&&formal.earReviewGrids.length===22&&formal.reviewRequired===true&&formal.runtimeConnected===false);

console.log(failed?`\n${failed}件のNGがあります`:'\nすべてOK');
process.exit(failed?1:0);
