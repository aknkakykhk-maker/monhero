#!/usr/bin/env node
// デバッグバトルが通常プレイと混ざらないか(敵の使い回し・BGM経路・画面遷移・通常モードへの復帰)。
const fs = require('fs');
const assert = require('assert');
const source = fs.readFileSync('monster-hero/src/game-system.jsx', 'utf8');
const enemySource = fs.readFileSync('monster-hero/data/enemy-monsters.js', 'utf8');

const section = (from, to) => {
  const start = source.indexOf(from);
  const end = source.indexOf(to, start + from.length);
  assert(start >= 0 && end > start, `section not found: ${from}`);
  return source.slice(start, end);
};

const difficulties = section('const DIFFICULTY_SETTINGS = {', '\n};').match(/^\s{2}[A-Za-z]+:/gm) || [];
assert.strictEqual(difficulties.length, 9, 'all existing difficulties must remain available');
// デバッグ戦はモード(クラシック／タクティクス)ごとに、そのモードの敵の並びから作る(2026-09-25 ユーザー指示
// 「デバッグで各モード難易度でどの敵からも戦えるやつ作って」)。別の一覧を手で持たないことは変わらない
assert(source.includes('const sequence = tactics ? TACTICS_ENEMY_SEQUENCE : ENEMY_SEQUENCE;')
  && source.includes('[...new Set(sequence)]'), 'debug enemies must derive from the normal enemy sequence');
assert(source.includes('const table = tactics ? TACTICS_ENEMY_DATA : ENEMY_DATA;') && source.includes('enemy: table[key]'), 'debug enemies must reuse existing enemy definitions');
assert(enemySource.includes('Durahan:') && enemySource.includes('Moo:'), 'Dullahan and Moo must remain valid enemy definitions');
assert(source.includes("if (enemyId === 'Durahan' || currentWave === 9) return bgmArrangement[modeBgm.dullahan];"), 'Dullahan must use its mode-specific BGM route');
assert(source.includes("if (enemyId === 'Moo' || enemyId === 'Jack' || currentWave === 10) return bgmArrangement[modeBgm.moo];"), 'debug Moo and normal WAVE 10 must use the mode-specific Moo BGM');
assert(/!debugBattleRef\.current\s*&&\s*currentWave\s*===\s*10/.test(source), 'debug victory must remain excluded from the clear BGM route');
assert(source.includes("hp <= 0 || gaveUp"), 'defeat and give-up must use the game-over BGM route');

const startDebug = section('const startDebugBattle = (extreme=false) => {', '\n  };');
assert(!/storeSet|submitRunScoreOnce|awardRunRewards|recordClearOnce/.test(startDebug), 'debug start must not persist or submit data');
assert(startDebug.includes('getActiveMonsterList()') && startDebug.includes('getActiveTeachingCards()'), 'debug party must reuse saved formations');
const defeatEffect = section('// Save score on game end', '\n\n  // 編成の中の');
assert(defeatEffect.indexOf('debugBattleRef.current') < defeatEffect.indexOf('awardRunRewards'), 'debug defeat must branch before reward processing');
const giveUp = section('const handleGiveUp = useCallback', '\n\n  const handleRetry');
assert(giveUp.indexOf('debugBattleRef.current') < giveUp.indexOf('awardRunRewards'), 'debug give-up must branch before reward processing');
const nextWave = section('const handleNextWave = async () => {', '\n  };');
assert(nextWave.indexOf('debugBattleRef.current') < nextWave.indexOf('awardRunRewards'), 'debug victory must branch before reward processing');
assert(/debugBattleRef\.current\s*=\s*false;[^\n]+setDebugBattle\(false\)/.test(source), 'normal battle entry must clear debug mode');
assert(/debugBattleRef\.current = false;[\s\S]{0,120}debugResultRef\.current = false;/.test(source), 'leaving a debug battle must clear synchronous flags');
assert(source.includes("debugBattle&&!isRaidJackMode(runMode)&&<span") /* レイドは debugBattle を立てるが札は出さない(2026-12-07 #9184) */ && source.includes('>DEBUG</span>'), 'battle HUD must identify debug mode');
assert(source.includes('同じ条件でもう1度') /* 数は算用数字(r1126-080) */ && source.includes('デバッグ設定へ戻る') && source.includes('ヘルプへ戻る'), 'debug result actions must all be present');
assert(source.includes('>💊</button>'), 'hidden help entry must use the pill emoji');
assert(source.includes("name:'🛠 デバッグ最強モン'"), 'debug battle must provide the strongest runtime monster');
for (const stat of ['baseHp','baseAtk','baseDef','baseGuts']) {
  assert(new RegExp(`${stat}:9999`).test(source), `${stat} must be 9999 on the debug monster`);
}
assert(source.includes("distAptitude:['M','M','M','M']"), 'all debug monster distance aptitudes must be M');
assert(source.includes('...ALL_PLAYER_MONSTERS.Mocchi') && source.includes('debugOnly:true'), 'debug monster must reuse a formal monster only at runtime');
// 勇者モンえらびは 67-screen-pick.jsx へ切り出した。画面は gameState を知らない約束なので、
// 出し分けは pickMode('hero' / 'ally')という props になっている(綴りだけの違い)
assert(source.includes("const rawList=pickMode==='hero'?debugHeroMonsterList(savedRawList):savedRawList"), 'ULTIMATE debug hero selection must include the debug monster');
assert(source.includes('data-debug-strongest-monster'), 'direct debug battle must allow selecting the debug monster');
// デバッグ設定の ⚔️ バトルモードから入ったときも一覧へ出す(難易度の「この難易度で挑戦」が
// debugBattleRef を必ず false へ戻すため、専用のしるしを別に持っている)。
// 通常プレイではどちらも false なので、これまでどおり出ない
assert(source.includes('if (!debugBattleRef.current && !debugMonsterPreviewRef.current) return list'), 'normal hero selection must not include the debug monster');
assert(/data-debug-battle-mode[\s\S]{0,200}?debugMonsterPreviewRef\.current=true/.test(source), 'debug mode select must flag the preview list');
assert(/returnToHome = \(\) => \{[\s\S]{0,900}?debugMonsterPreviewRef\.current = false;/.test(source), 'returning home must clear the preview flag');
assert(source.includes('if (debugBattle || mainHero?.debugOnly) return null'), 'debug monster must not expose Masu registration');
assert(!enemySource.includes('デバッグ最強モン'), 'debug monster must not enter formal enemy data');
console.log('OK: debug battle isolation, enemy reuse, BGM routes, navigation, and normal-mode reset');
