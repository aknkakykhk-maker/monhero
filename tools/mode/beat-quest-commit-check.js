#!/usr/bin/env node
// ビートクエストの「減らして増やす」「1回だけ受け取る」が、全部1つの部品(beatQuestSaveKeys・80-screen-rhythm-quest.jsx)を通り、
// 書き込みのどこで止まっても「する前」か「した後」のどちらかに丸ごとそろう事を確かめる。本物の端末には書かない。
//   node tools/mode/beat-quest-commit-check.js [する事の名前]
//   2つの操作を続けて故障させる試しは beat-quest-commit-chain-check.js と beat-quest-commit-chain-inherit-check.js(同じファイルを「続けて」「続けて継承」で回す)・防具とアクセと武器の刻印は beat-quest-commit-craft-check.js(同じファイルを「防具とアクセ」で回す。防具とアクセを130個持つ時は beat-quest-commit-bag-check.js の「袋の外」。1つが60秒を超えないように分けている)
// 前半(見張り): 部品の外で保存を書く所があれば落ちる。BEAT_QUEST_STORE.update を呼ぶ所は下の表 CALLS にのせる。表に無い物が増えたら落ちる
//   新しい受け取りや支払いを足したら: 表に名前を足し、値を 'する事の名前' にして、jobs に同じ名前の試しを1つ書く。減る物も増える物もなければ '-' で始まる理由を書く
// 後半: 本物の保存の窓口と装備の袋をつなぎ、jobs の全部を、書き込みの全部の位置 × 止まり方3つで回す
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.resolve(__dirname, '../..'), read = (n) => fs.readFileSync(path.join(root, 'monster-hero', n), 'utf8'), DIR = path.join(root, 'monster-hero/src/parts'), part = (n) => read(`src/parts/${n}.jsx`);
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + 1); assert(i >= 0 && j > i, `切り出せない: ${a}`); return s.slice(i, j); }, json = (x) => JSON.parse(JSON.stringify(x));
let bad = 0; const ok = (name, list) => { if (list.length) bad++; console.log(`${list.length ? 'NG' : 'OK'} ${name}${list.length ? '\n   ' + list.slice(0, 12).join('\n   ') : ''}`); };

// ── 前半: 見張り ──
const CALLS = {
  beatQuestRunGo: '港の贈り物', BeatQuestPortGiftSheet: '港の持ち替え',
  beatQuestItemUse: '合間の道具', beatQuestItemSetPut: '隊の道具の枠',
  beatQuestArmGiftTake: '贈り物の武器', beatQuestArmGiftLate: '贈り物の武器(あとで)', beatQuestCraftGo: '武器を作る', beatQuestUqGo: '専用武器を作る', beatQuestLootFuseGo: '武器を素材で重ねる', beatQuestSharedGo: '共有経験値を分ける', beatQuestTicketCheck: '修行チケットのごほうび', beatQuestRushSettle: 'ラッシュの受け取り',
  beatQuestArmPlus: '武器の強化', beatQuestArmFuse: '武器を重ねる', beatQuestArmMelt: '武器の分解', beatQuestTakeDrop: '落とし物を受け取る', beatQuestDiscardGear: '装備を捨てる', beatQuestEnhanceGear: '装備の強化', beatQuestEvolveGear: '装備の進化', beatQuestEnhanceWeapon: '前の武器の強化', beatQuestEvolveWeapon: '前の武器の進化',
  beatQuestAwakenMember: '覚醒', beatQuestLimitGear: '刻印の枠', beatQuestFuseGear: '合成', beatQuestInheritGear: '継承', beatQuestRerollGear: '作り直し', beatQuestSalvageGear: 'まとめて分解', beatQuestEndlessKeeper: '番人の石', beatQuestTurnDone: '今週のボスの魂', beatQuestAutoDo: 'クエストバトルの受け取り', beatQuestTrainBegin: '修行の回数とチケット',
  beatQuestGcCraftGo: '防具とアクセを作る', beatQuestGcPlusGo: '防具とアクセの強化', beatQuestGcLimitGo: '防具とアクセの限界突破', beatQuestGcMoveGo: '防具とアクセの刻印を移す', beatQuestGcRerollGo: '防具とアクセの刻印を作り直す', beatQuestAiMoveGo: '武器の刻印を移す',
  beatQuestStoneArmGo: '-かがやき石(beat-quest-hard-check.js)', beatQuestHmArmDupGo: '-強化素材(道具の袋と武器と周回の記録を1回で。どこで止まってもそろう事は beat-quest-hard-check.js)', beatQuestHmArmSlotGo: '-同じ(beat-quest-hard-check.js)', beatQuestHmArmInscGo: '-同じ(beat-quest-hard-check.js)', beatQuestHmGcSlotGo: '-同じ(beat-quest-hard-check.js)', beatQuestHmGcInscGo: '-同じ(beat-quest-hard-check.js)',
  beatQuestPerkGo: '節目の能力', beatQuestStoryMark: 'お話の印',
  beatQuestTurnRest: '-今週のボスの魂と同じ beatQuestTurnResolve', beatQuestExUse: '-同じ beatQuestTurnResolve', beatQuestTurnIdle: '-同じ beatQuestTurnResolve', beatQuestFinishBattle: '-経験値と自己ベストを足すだけ(今は使っていない前の戦い)',
  beatQuestArmGrow: '-入口。中身は上の武器の3つ', beatQuestForgeApply: '-入口。中身は上の装備と前の武器', beatQuestGcDo: '-入口。中身は上の防具とアクセ', beatQuestGcGrow: '-入口。中身は上の防具とアクセ',
  beatQuestAttackSettle: '-ビートアタックの受け取り。まとめ書きの全部の位置は beat-quest-attack-check が見る', beatQuestAttackRankSend: '-ビートアタックの順位へ送れた点を覚える(1つのキーだけ)',
  beatQuestLapBegin: '-戦いを始める(保存しない)', beatQuestLapGo: '-次の1戦(保存しない)', beatQuestTurnBegin: '-戦いを始める(保存しない)', beatQuestMugenStartGo: '-無限回廊へ入る(潜っている記録の1つのキーだけ)', beatQuestMugenRankSend: '-無限回廊の順位へ送れた階を覚える(同じ1つのキーだけ)', beatQuestMugenEnterGo: '-無限回廊の扉に入る(同じ1つのキーだけ)', beatQuestMugenDownGo: '-無限回廊の次の階へ(同じ1つのキーだけ)', beatQuestMugenPause: '-無限回廊の中断(保存しない)', beatQuestMugenOutClose: '-無限回廊の結果を閉じる(保存しない)', beatQuestMugenBackGo: '-無限回廊の続き。1つのキーか、下の持ち帰りと同じ', beatQuestMugenLeaveGo: '-無限回廊の持ち帰り。まとめ書きの全部の位置は beat-quest-mugen-check が見る', beatQuestRunAdvance: '-次の1戦(保存しない)', beatQuestStoryBegin: '-戦いを始める(保存しない)', beatQuestResumeGo: '-途中で閉じた話の戦いを組み直す(保存しない・39-beat-quest-resume.jsx)', beatQuestResumeLootGo: '-話の終わりの戦利品を選ぶ所を組み直す(保存しない・39-beat-quest-resume.jsx)', beatQuestTurnClose: '-戦いを閉じる(保存しない)', beatQuestSkipDrop: '-受け取らずに進む(増える物は無い。続きの記録だけ)', beatQuestStoryFinish: '-結果の札(保存しない)', beatQuestTripSettle: '-遠征のおまけを渡した印(戦いの中だけ・保存しない)。周は遠征の入口が入れる',
  beatQuestSetLook: '-見た目', beatQuestLookAskDone: '-名前と色を聞き終えた印(隊の記録だけ・39-beat-quest-starter.jsx)', beatQuestArmSet: '-持ち方', beatQuestArmLock: '-鍵', beatQuestArmSetLook: '-武器の名前と色(武器の1つのキーだけ)', beatQuestComboSeen: '-見た印', beatQuestSetTechs: '-技の付け方', beatQuestEquip: '-着け方', beatQuestEquip5: '-着け方', beatQuestEquipAuto5: '-着け方', beatQuestEquipAuto: '-着け方', beatQuestWield: '-持ち方', beatQuestWieldSub: '-持ち方', beatQuestSetGearLock: '-鍵', beatQuestUiPatch: '-画面の設定',
  beatQuestStarterSave: '-相棒と隊(B: 記録だけ)', beatQuestStarterJoinSave: '-仲間が入った印', beatQuestRankFlush: '-送った印', beatQuestTavernChoose: '-酒場。自分の「元へ戻す」印を持ち、袋には触らない(beat-quest-tavern-recovery-check)',
};
{
  const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.jsx')), code = (f) => fs.readFileSync(path.join(DIR, f), 'utf8').split('\n').map((l) => l.replace(/^\s*\/\/.*$/, '')), out = [], calls = new Set(), unknown = [];
  // 部品の外の書き込み。ここに足す前に、BEAT_QUEST_STORE.update で書けないかを考える
  //   PLAY(技の演出の3段)と WIELD_SEE(武器を見せるか)は、見た目だけの1つのキー。持ち物と一緒に書く物ではなく、記録を読む前の画面でも替えられるように、ここで書く
  //   WEAR_SEE(防具とアクセを部位ごとに見せるか・12/31)は、WIELD_SEE と同じ、見た目だけの1つのキー。持ち物も進み具合も書かない(beat-quest-wear-off-check)
  //   GUIDE(案内をやめたか)は、TUTORIAL(案内を見た印)と同じ、案内だけの1つのキー。持ち物や記録とは一緒に書かない(r1226-247)
  //   RESUME(途中で閉じた話の続き・12/27)は、選ぶ所を覚える・最初から始める時だけ、ここで書く。戦いの区切りの分は、持ち物と同じまとめ書きに入れる(下の「話の戦利品」)
  //   USUAL(いつもの成績の覚え書き・12/28 窓口 OK)は、無くても予測の平均の印が出ないだけ。戦いの結果のまとめ書きに入れると、これが書けない時に結果の保存まで止まるので、別に書く。持ち物・経験値・進み具合は書かない(beat-quest-predict-check)
  //   VOLUME(専用の音量・12/28)は、つまみの値だけの1つのキー。持ち物も進み具合も書かない。設定の画面など、ビートクエストの記録を読んでいない所でも替えるので、ここで書く(beat-quest-volume-check)
  //   TRIED_DONE(公開前の記録を捨て終えた印・12/29)は、捨て終えた後に1度だけ書く印。持ち物も進み具合も書かない(beat-quest-tried-drop-check)
  //   RECORD_RANK(順位へ最後に送れた数の控え・2027-01-02 r1226-822)は、上がっていない時に送らないためだけの1つのキー。持ち物・経験値・進み具合は書かない。書けなくても、次に1回送り直すだけ(beat-quest-record-rank-check)
  //   VISIT(隊を見る仕組みへ最後に送れた中身のしるし・2027-01-02 r1226-920)も、同じ中身を2回送らないためだけの1つのキー。書けなくても、次に1回送り直すだけ(beat-quest-visit-check)
  const FREE = [/^storeSet\(BEAT_QUEST_VISIT_KEY, \{ v: 1, owner: id, sum,/, /^storeSet\(BEAT_QUEST_RECORD_RANK_KEY, \{ v: 1, season, owner: me\.owner,/, /^storeSet\(BEAT_QUEST_TRIED_DONE_KEY, \{ v: 1 \}\)/, /^storeSet\(BEAT_QUEST_USUAL_KEY, next, false\)/, /^storeSet\(BEAT_QUEST_VOLUME_KEY, now, false\)/, /^storeSet\(BEAT_QUEST_RESUME_KEY, next\)/, /^storeSet\(BEAT_QUEST_PLAY_KEY,/, /^storeSet\(BEAT_QUEST_WIELD_SEE_KEY, BEAT_QUEST_WIELD_SEE\.raw,/, /^storeSet\(BEAT_QUEST_WEAR_SEE_KEY, BEAT_QUEST_WEAR_SEE\.raw, false\)/, /^storeSet\(BEAT_QUEST_TRAIN_INTRO_KEY,/, /^storeSet\(BEAT_QUEST_TUTORIAL_KEY,/, /^storeSet\(BEAT_QUEST_GUIDE_KEY,/, /^storeSet\(k, null\)/, /^storeSet\(k, v\),/, /^window\.storage\.set\(key, raw, false\)/, /^window\.localStorage\.setItem\(key, raw\)/];
  for (const f of files) {
    let top = ''; const mine = /^39-beat-quest|^80-screen-rhythm-quest/.test(f);
    code(f).forEach((l, i) => {
      const t = /^const ([A-Za-z_$][\w$]*) =/.exec(l); if (t) top = t[1]; const at = `${f}:${i + 1}`;
      if (/BEAT_QUEST_GEAR_BAG\.(apply|restore)\b/.test(l) && !/write: \(next\) => BEAT_QUEST_GEAR_BAG\.apply\(\(\) => \(BEAT_QUEST_GEAR_BAG\.armorView\(\)\.blind === !!next\.bare \? next : null\)\) \}/.test(l)) out.push(`${at} 装備の袋を直に書いている`);
      for (const m of l.matchAll(/(?:storeSet|(?:window\.)?(?:localStorage\.setItem|storage\.set))\(/g)) { const rest = l.slice(m.index); if (mine ? !FREE.some((r) => r.test(rest)) : /^[^(]*\(\s*(?:BEAT_QUEST_\w*KEY|['"`]mh_beat_quest_)/.test(rest)) out.push(`${at} ${rest.slice(0, 80)}`); }
      if (/\bbeatQuestSaveKeys\(/.test(l) && !/^const beatQuestSaveKeys/.test(l) && !/await beatQuestSaveKeys\((?:writes|\[\.\.\.writes, resume\]), io, bagMove\)/.test(l)) out.push(`${at} まとめ書きの部品を直に呼んでいる`);
      if (/BEAT_QUEST_STORE\.update\(|\bbeatQuest(?:ForgeApply|ArmGrow|GcDo|GcGrow)\(/.test(l)) { calls.add(top); if (!Object.hasOwn(CALLS, top)) unknown.push(`${at} ${top}`); }
    });
  }
  ok('保存は、まとめ書きの部品だけが書く', out); ok('BEAT_QUEST_STORE.update を呼ぶ所は、全部表にある', unknown); ok('表の名前は、今もある物だけ', Object.keys(CALLS).filter((k) => !calls.has(k)));
}

// ── 後半: 本物の窓口で、止まる位置を全部試す ──
const quest = part('80-screen-rhythm-quest'), dungeon = part('80-screen-rhythm-dungeon'), ally = read('data/ally-monsters.js'), imgs = [...new Set(ally.match(/\b[A-Z][A-Z0-9_]*_(?:IMG|ICON|FACE_ICON|URL)\b/g) || [])];
const NAMES = ['beatQuestGcFuseGo', 'beatQuestGcLootGo', 'beatQuestStoryBossOf', 'beatQuestPortGift', 'beatQuestPortGo', 'beatQuestStoryMark', 'beatQuestStarterJoinSave', 'beatQuestSetTechs', 'beatQuestTurnDone', 'beatQuestTurnRest', 'beatQuestAutoDo', 'BEAT_QUEST_TURN_LOST', 'beatQuestSceneKey', 'beatQuestTurnNow', 'beatQuestStarterJoinFor', 'beatQuestStarterMatesOf', 'beatQuestTrainDailyLeft', ...Object.keys(CALLS).filter((k) => !CALLS[k].startsWith('-')), 'BEAT_QUEST_STORE', 'BEAT_QUEST_GEAR_BAG', 'BEAT_QUEST_SAVE_KEYS', 'BEAT_QUEST_TX_KEY', 'BEAT_QUEST_RESUME_KEY', 'beatQuestTurnResolve', 'beatQuestTurnWeeklyBoss', 'beatQuestWeekKey', 'beatQuestMemberKey', 'beatQuestLapStart', 'beatQuestFieldParty', 'beatQuestEquipOf', 'beatQuestArmGiftLeft', 'beatQuestWeaponPlusMax', 'BEAT_QUEST_FORGE', 'beatQuestShardTotal', 'beatQuestPerkPick', 'BEAT_QUEST_PERK_STEPS', 'beatQuestPerkOf', 'BEAT_QUEST_TRAIN_SPOTS', 'beatQuestFuseSlots'];
const on = (f, k) => { const s = part(f), a = new RegExp(`const ${k} = \\w+;`); assert(a.test(s), k); return s.replace(a, `const ${k} = true;`); }; // 公開の印を入れた形で試す
const questContext = require('./lib/beat-quest-context');
const prog = new vm.Script([
  imgs.map((n) => `var ${n} = '${n}';`).join('\n'), ally, read('data/assistant-masmon-techs.js'), cut(read('data/assistants.js'), 'const BEAT_QUEST_ARM_GIFT_LINES', '// <beat-quest-story-ch1>'),
  part('39-beat-quest'), cut(part('39-beat-quest-starter'), 'const BEAT_QUEST_STARTER_KEY', '// ── 相棒を選ぶ画面'), cut(part('39-beat-quest-starter'), 'const beatQuestLookAskMark', '// 窓が1つ済むたびに'), part('39-rhythm-dungeon'),
  part('39-beat-quest-items').replace('const BEAT_QUEST_ITEMS_ON = true;', 'const BEAT_QUEST_ITEMS_ON = localStorage.getItem("mh_beat_quest_items_v1") !== null;'),
  part('39-beat-quest-turn').replace(/const beatQuestAwakeMatsOn = \(\) => [^\n]*/, 'const beatQuestAwakeMatsOn = () => true;').replace(/const beatQuestArmorNewDropsOn = \(\) => [\s\S]*?;/, "const beatQuestArmorNewDropsOn = () => BEAT_QUEST_GEAR_BAG.armorState() === 'ok';"), // 公開の印の後だけの受け取りも試す
  ...[part('39-beat-quest-resume').split('// 「続きから / 最初から」を聞く窓')[0]], ...['39-beat-quest-weapon', '39-beat-quest-arm', '39-beat-quest-farm', '39-beat-quest-arm-can', '39-beat-quest-auto', '39-beat-quest-song-chart', '39-beat-quest-foe-set'].map(part), on('39-beat-quest-gear-craft', 'BEAT_QUEST_GC_ON'), on('39-beat-quest-arm-insc', 'BEAT_QUEST_AI_ON'), on('39-beat-quest-unique', 'BEAT_QUEST_UQ_ON'), on('39-beat-quest-perk-ui', 'BEAT_QUEST_PERK_ON').split('// 今選べる能力が残っている数')[0], part('39-beat-quest-arm-gift').split('// 「槍を手に入れた」の札の上に')[0], ...['39-beat-quest-ex', '39-beat-quest-talent', '39-beat-quest-combo', '39-beat-gear-common'].map(part),
  cut(dungeon, 'const BEAT_GEAR_NONE', '// 保存の窓口。読み書きは1本'), quest.slice(0, quest.indexOf('const useBeatQuestStore')), 'let beatQuestArmReachNow = 10;', cut(quest, 'const beatQuestEquipOf =', '// 遠征(3戦)を始める'), cut(part('39-beat-quest-predict-ui'), 'const BEAT_QUEST_USUAL_KEY', '// ── 目盛り') /* いつもの成績の覚え書き。本物を動かす */, cut(quest, 'const BEAT_QUEST_TURN_LOST =', 'const BeatQuestKeeperNote'), part('39-beat-quest-trip'), cut(quest, 'const beatQuestStarterJoinSave =', '// 物語の遠征が終わったとき'),
  cut(quest, 'const BEAT_QUEST_TRAIN_SPOTS', '\nconst useBeatQuestTrainDailyLeft'), cut(part('39-beat-quest-auto-ui'), '// クエストバトルを始める。', '// ── 見た目 ──'), cut(part('39-beat-quest-gear-craft-ui'), 'const beatQuestGcBagOk', '\n// ── 画面'), cut(part('39-beat-quest-arm-insc-ui'), 'const beatQuestAiMoveGo', 'const beatQuestAiName'),
  `const beatQuestCut = (_opt, swap) => swap(), beatQuestCutHold = () => {}, beatQuestCutSeLoad = () => {}; /* 切り替えの演出(39-beat-quest-cut.jsx)は、渡された仕事をそのまま呼ぶ */ const beatQuestStoryLoad = async () => ({ cleared: [1,2,3,4,5,6,7,8,9,10], started: [] }), beatQuestStoryAt = (no) => ({ ch: { chapter: 1 }, ep: { no } }), beatQuestArmReachNote = (p) => p, beatQuestStoryBossOf = (no) => ({ kind: 'boss', id: 'b', sp: 'Golem', name: 'ボス', songId: 'x', hp: 900, atk: 1, speed: 50, lv: no }), beatQuestRankOn = () => false, beatQuestTurnAfter = () => {}, beatQuestAutoStop = () => {}, beatQuestSceneKey = (b) => \`\${b.run ? b.run.seed : ''}|\${b.run ? b.run.step : 0}|\${b.log.length}\`;`,
  cut(quest, 'const beatQuestStoryMark =', '// 物語の遠征を始める'), `this.Q = { ${NAMES.map((n) => `${n}: typeof ${n} === 'undefined' ? null : ${n}`).join(', ')} };`].join('\n;\n'));
const NOW = Date.UTC(2026, 11, 24, 3), boot = (disk, fail = () => false, blind = () => false, locks = null, setup = null) => { // fail … 書けない / blind … 読めない
  const sets = [], ls = { get length() { return Object.keys(disk).length; }, key: (i) => Object.keys(disk)[i] || null, getItem: (k) => { if (blind(k)) throw new Error('読めない'); return Object.hasOwn(disk, k) ? disk[k] : null; }, setItem: (k, v) => { disk[k] = String(v); }, removeItem: (k) => { delete disk[k]; } };
  const stash = (k, raw) => { if (!fail(`mh_corrupt_${k}_v1`)) disk[`mh_corrupt_${k}_v1`] ??= raw; };
  const ctx = questContext({ console, __mhBeatQuestFull: true, NOW, _memStore: {}, isStorageWriteBlocked: () => false, CORRUPT_STORE_PREFIX: 'mh_corrupt_', parseStoredOrStash: (k, r) => { try { return JSON.parse(r); } catch (e) { stash(k, r); throw e; } }, AbortController, setTimeout, clearTimeout, ...(locks ? { navigator: { locks } } : {}), stashCorruptStoreValue: stash, window: { localStorage: ls, dispatchEvent() {}, setTimeout, clearTimeout }, localStorage: ls, rhythmBuddyDayKey: (t) => new Date(t + 5 * 3600000).toISOString().slice(0, 10),
    storeGet: async (k, d) => { try { return JSON.parse(ls.getItem(k)) ?? d; } catch (_) { return d; } }, storeSet: async (k, v) => { sets.push(k); if (fail(k)) return false; disk[k] = JSON.stringify(v); return true; } });
  if (setup) setup(ctx);
  // 時刻とくじを固定する(同じ事をすれば、いつも同じ中身になる)
  vm.runInContext('{ let r = 7; Math.random = () => { r = (r * 16807) % 2147483647; return (r % 1e6) / 1e6; }; globalThis.WIN = () => { Math.random = () => 0; }; Date.now = () => NOW; }', ctx); prog.runInContext(ctx); return { ctx, ...ctx.Q, disk, sets, win: () => vm.runInContext('WIN()', ctx), S: () => ctx.Q.BEAT_QUEST_STORE.get() };
};
const sort = (v) => (Array.isArray(v) ? v.map(sort) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sort(v[k])])) : v);
// 開き直した時に見える中身の全部(まとめ書きの印と、袋の書き直しの印は比べない)
let SEEN = true; /* 図鑑の「見た」の印も比べるか */ const LOOKED = new Map(), look = (disk) => { const k = JSON.stringify(sort(disk)); if (!LOOKED.has(k)) LOOKED.set(k, look1(disk)); return LOOKED.get(k); }; // 同じ中身は1回だけ開く
const look1 = async (disk) => { const z = boot({ ...disk }); await z.BEAT_QUEST_STORE.load(); const s = z.S(); assert.equal(s.entryRead, 'ready'); assert.equal(await z.BEAT_QUEST_STORE.update((x) => ({ ui: x.ui })), true, '開き直した後に書ける'); assert.equal(JSON.parse(z.disk[z.BEAT_QUEST_TX_KEY] || 'null'), null, '印が残らない');
  const again = boot({ ...z.disk }); await again.BEAT_QUEST_STORE.load(); const see = (q) => JSON.stringify(sort(json({ armor: q.BEAT_QUEST_GEAR_BAG.armorState(), bag: SEEN ? q.BEAT_QUEST_GEAR_BAG.get() : { ...q.BEAT_QUEST_GEAR_BAG.get(), codex: 0 }, resume: JSON.parse(q.disk[q.BEAT_QUEST_RESUME_KEY] || 'null'), ...Object.fromEntries(Object.keys(q.BEAT_QUEST_SAVE_KEYS).filter((k) => k !== 'ui').map((k) => [k, q.S()[k] ?? null])) }))); assert.equal(see(again), see(z), '2回目に開いても同じ'); return see(z); };

const it = (uid, base, rarity, o = {}) => ({ uid, base, from: 'quest', rarity, ...o }), arm = (uid, form, o = {}) => ({ uid, form, rarity: 'N', tier: 1, plus: 0, dup: 0, ...o });
const RICH = Object.fromEntries(['grass', 'note', 'straw', 'vane', 'stone', 'skin', 'rock'].map((k) => [k, 99]));
const base = (bagN, lapN, more = {}) => Object.fromEntries(Object.entries({
  mh_beat_quest_open_starter_v2: { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] },
  mh_beat_quest_open_party_v2: { members: [{ sp: 'Mocchi', exp: 9000000 }, { sp: 'Tiger', exp: 500 }, { sp: 'Suezo', exp: 400 }] },
  mh_beat_quest_open_bag_v2: { v: 1, items: [it('g1', 'heavy_shield', 'R', { plus: 2, insc: [{ id: 'hp', v: 20 }] }), it('g2', 'heavy_shield', 'R'), it('g3', 'leather_vest', 'N', { insc: [{ id: 'marv', v: 12 }] }), it('g4', 'plain_charm', 'N', { plus: 10 }), it('n1', 'wood_shield', 'N'), it('n2', 'wood_shield', 'N'), it('n3', 'wood_shield', 'N')], mats: { shard: bagN, stone: 50, soul: 20, keeper: 20 } },
  mh_beat_quest_open_farm_v1: { v: 1, shard: lapN, owed: [], mats: RICH, exp: 99999, ticket: 2, later: { keep: 1 } },
  mh_beat_quest_open_weapons_v3: { v: 3, items: [arm('a1', 'spear'), arm('a2', 'spear'), arm('a3', 'spear', { rarity: 'L', plus: 1 })] },
  ...more,
}).map(([k, v]) => [k, JSON.stringify(v)]));
const STORY_WIN = (s, no) => ({ over: 'win', armed: true, dealt: 500, log: [], members: s.party.members, foe: { kind: 'boss', sp: 'Golem' }, run: { ended: true, exp: 50, bossDealt: 500, foes: [{}], step: 0, settled: 0, seed: 77, ch: 1, story: no } });
// 名前 → [する事, 元の保存への足し, { 1回で済まない時の書き込みの回数 }]。支払いのある物は、かけらが「袋だけ・周回だけ・合わせてやっと足りる」の3とおりで回す
const OW = 'mh_beat_quest_open_weapons_v2', PAY = 1, jobs = {
  武器を作る: [(z) => z.beatQuestCraftGo('hammer', 'U'), PAY], 武器の強化: [(z) => z.beatQuestArmPlus('a1'), PAY], 武器を重ねる: [(z) => z.beatQuestArmFuse('a1', 'a2')], 武器の分解: [(z) => z.beatQuestArmMelt('a2')], 武器を素材で重ねる: [(z) => z.beatQuestLootFuseGo('a1')],
  装備の強化: [(z) => z.beatQuestEnhanceGear('g1'), PAY], 装備の進化: [(z) => z.beatQuestEvolveGear('g4'), PAY], 刻印の枠: [(z) => z.beatQuestLimitGear('g1')], 継承: [(z) => z.beatQuestInheritGear('g3', 'marv', 'g1'), PAY], 作り直し: [(z) => z.beatQuestRerollGear('g1', 'hp'), PAY],
  合成: [(z) => z.beatQuestFuseGear(['n1', 'n2', 'n3'], z.beatQuestFuseSlots('N')[0])], まとめて分解: [(z) => z.beatQuestSalvageGear(['n1', 'n2'])], 'まとめて分解(武器も)': [(z) => z.beatQuestSalvageGear(['n1', 'n2'], ['a1', 'a2'])], 'まとめて分解(武器だけ)': [(z) => z.beatQuestSalvageGear([], ['a1', 'a2'])], 装備を捨てる: [(z) => z.beatQuestDiscardGear('n1')],
  覚醒: [(z) => z.beatQuestAwakenMember(z.beatQuestMemberKey(z.S().party.members[0]))], 番人の石: [(z) => z.beatQuestEndlessKeeper({ course: 'endless', cleared: 99 })],
  共有経験値を分ける: [(z) => z.beatQuestSharedGo(z.beatQuestMemberKey(z.S().party.members[1]), 20)], 修行チケットのごほうび: [(z) => z.beatQuestTicketCheck({ cleared: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] })],
  贈り物の武器: [(z) => z.beatQuestArmGiftTake(1, 'before')], '贈り物の武器(あとで)': [(z) => z.beatQuestArmGiftLate({ cleared: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] })],
  ラッシュの受け取り: [(z) => z.beatQuestRushSettle({ no: 7, kills: ['minion', 'minion', 'boss'], rate: 90, seed: 4321, loot: 1 })],
};
Object.assign(jobs, {
  '落とし物を受け取る': [async (z) => { await z.BEAT_QUEST_STORE.update(() => ({ battle: { over: 'win', run: { drop: ['plain_charm'], dropTaken: '' } } })); return z.beatQuestTakeDrop('plain_charm'); }],
  'お話の印': [(z) => z.beatQuestStoryMark('started', 2)],
  // お話に勝った決着。経験値・落ちた物・話の進みを1回で書く
  'お話の決着': [(z) => z.BEAT_QUEST_STORE.update((s) => z.beatQuestTurnResolve(s, STORY_WIN(s, 3)))],
  // 今週のボスに勝った決着を、本体の決着の更新へ通す(隊・自己ベスト・週の印と、袋の魂を一緒に書く)
  '今週のボスの魂': [(z) => { const week = z.beatQuestWeekKey(), b = z.beatQuestTurnWeeklyBoss(week); return z.BEAT_QUEST_STORE.update((s) => z.beatQuestTurnResolve(s, { over: 'win', bossId: b.id, dealt: 500, log: [], members: s.party.members, foe: { kind: 'boss', sp: b.sp }, run: { ended: true, exp: 50, bossDealt: 500, foes: [{}], step: 0, cond: { week, bossId: b.id, tier: 2 } } })); }],
  'クエストバトルの受け取り': [(z) => z.BEAT_QUEST_STORE.update((s) => { const b = z.beatQuestLapStart({ party: z.beatQuestFieldParty(s.party, s.starter), equip: z.beatQuestEquipOf(s, true), boss: { kind: 'boss', id: 'b', sp: 'Golem', name: 'ボス', songId: 'x', hp: 900, atk: 1, speed: 50, lv: 7 }, no: 7, ch: 1, seed: 77, tier: 2 }); return z.beatQuestTurnResolve(s, { ...b, over: 'win', log: [{ k: 'ally', rate: 80 }], run: { ...b.run, settled: b.run.step } }); })],
  '前の武器の強化': [(z) => z.beatQuestEnhanceWeapon('w1'), PAY, () => ({ [OW]: { v: 1, items: [{ uid: 'w1', sp: 'Mocchi', form: 'bell', rarity: 'N', tier: 1, plus: 0 }] } })],
  '前の武器の進化': [(z) => z.beatQuestEvolveWeapon('w1'), PAY, () => ({ [OW]: { v: 1, items: [{ uid: 'w1', sp: 'Mocchi', form: 'bell', rarity: 'N', tier: 1, plus: 99 }] } })],
  '修行の回数とチケット': [async (z) => { for (const spot of Object.values(z.BEAT_QUEST_TRAIN_SPOTS).flat()) if (await z.beatQuestTrainBegin(spot, 2, spot.lo, null)) return true; return false; }, 0, () => ({ mh_beat_quest_open_train_daily_v1: { day: '2026-12-24', used: 5 } })],
  '節目の能力': [(z) => { const m = z.S().party.members[0], step = +Object.keys(z.BEAT_QUEST_PERK_STEPS)[0]; return z.beatQuestPerkGo(z.beatQuestMemberKey(m), step, z.BEAT_QUEST_PERK_STEPS[step].find((x) => z.beatQuestPerkOf(m.sp, x))); }],
});
// 話の途中の戦利品。持ち物と、続きの記録(39-beat-quest-resume.jsx)が、いつもそろう
const LOOT = (step, drop, more = {}) => (z) => z.BEAT_QUEST_STORE.update((s) => ({ battle: { over: 'win', tier: 2, foe: { kind: 'minion', sp: 'Ham' }, members: s.party.members.map((m) => ({ ...m, hp: 10, hpMax: 20 })), run: { story: 3, ch: 1, firstClear: true, seed: 77, step, settled: step, exp: 40, foes: [{ sp: 'Ham' }, { sp: 'Plant' }, { sp: 'Golem' }], ended: step === 2, drop, dropTaken: '', ...more } } }));
// 港の道中2戦の後。場面の終了と持ち替えの2回の書き込みは独立に中断して確かめる。
// それぞれ操作直前の戦いを渡し、画面と同じ更新を、同じ保存の窓口で実行する。
const portUid = 'gift-11-dagger';
const portWon = (z, s, received) => ({
  ...s, battle: { ...STORY_WIN(s, 11), tier: 2, foe: { kind: 'minion', sp: 'Ham' },
    run: { story: 11, ch: 2, seed: 77, firstClear: true, step: 1, settled: 1, ended: false, exp: 40,
      foes: [{ sp: 'Plant' }, { sp: 'Ham' }, z.beatQuestStoryBossOf(11)], ...(received ? { portGift: portUid } : {}) } },
});
jobs['港の贈り物'] = [(z) => z.BEAT_QUEST_STORE.update((s) => z.beatQuestPortGift(portWon(z, s, false), 11))];
jobs['港の持ち替え'] = [(z) => z.BEAT_QUEST_STORE.update((s) => z.beatQuestPortGo(portWon(z, s, true), portUid, 'Tiger', 1)), 0,
  () => ({ mh_beat_quest_open_weapons_v3: { v: 3, items: [arm(portUid, 'dagger')], gifts: ['11:dagger'] },
    mh_beat_quest_open_wield_v3: { Mocchi: [portUid] } })];
// 新キーのある試験用データだけ印を入れ、消費と効き目をまとめて保存する全位置で止める。
jobs['合間の道具'] = [async (z) => {
  await LOOT(0, [], { itemBag: ['banana'] })(z);
  return z.beatQuestItemUse(z.S().battle, 'banana', 0);
}, 0, () => ({ mh_beat_quest_items_v1: { banana: 2 }, mh_beat_quest_open_item_run_v1: { no: 3, step: 0, seed: 77 } }), LOOT(0, [], { itemBag: ['banana'] })];
jobs['隊の道具の枠'] = [(z) => z.beatQuestItemSetPut(0, 'banana'), 0, () => ({ mh_beat_quest_items_v1: { banana: 2 } })];
const LOOT_JOB = (step, id, more) => { const put = LOOT(step, [id, 'wood_shield'], more); return [async (z) => { await put(z); return z.beatQuestTakeDrop(id, undefined, 77); }, 0, null, put, true]; }; // 終わりの true … 図鑑の「見た」の印だけは比べない(戻す途中で落ちると、印だけ先に付く。物と記録はそろう)
Object.assign(jobs, { '話の戦利品(1戦目)': LOOT_JOB(0, 'plain_charm'), '話の戦利品(終わりの戦い)': LOOT_JOB(2, 'plain_charm'), '話の戦利品(武器)': LOOT_JOB(1, 'w:Mocchi:stick:U:guard'), '話の戦利品(段のある防具)': LOOT_JOB(1, 'leather_vest', { armorOffers: [{ at: 0, base: 'leather_vest', armorTier: 2, rarity: 'R' }] }) });
// 段のある防具は、袋と別に控えも書く。拾った品(uid は bqa- で始まる)で、受け取り・強化・進化・分解を試す
const TIER = async (z) => { await z.BEAT_QUEST_STORE.update(() => ({ battle: { over: 'win', run: { drop: ['leather_vest'], dropTaken: '', armorOffer: { base: 'leather_vest', armorTier: 2, rarity: 'R' } } } })); const did = await z.beatQuestTakeDrop('leather_vest'); await z.BEAT_QUEST_STORE.update(() => ({ battle: null })); return did; };
const tierUid = (z) => z.S().gear.items.find((x) => x.armorTier).uid, UP = async (z) => { await TIER(z); const uid = tierUid(z); for (let i = 0; i < 60; i++) await z.beatQuestEnhanceGear(uid); };
// +10 の段のある防具。ここから上は控えにだけ残る。かけらは袋に無く、周回の分だけで払う(素材の数でも見分けられない)
const TEN = async (z) => { await z.BEAT_QUEST_STORE.update((s) => ({ mats: { ...s.mats, shard: 9999 } })); await z.BEAT_QUEST_STORE.update(() => ({ battle: { over: 'win', run: { drop: ['leather_vest'], dropTaken: '', armorOffer: { base: 'leather_vest', armorTier: 3, rarity: 'R' } } } })); await z.beatQuestTakeDrop('leather_vest'); await z.BEAT_QUEST_STORE.update(() => ({ battle: null })); const uid = tierUid(z), plus = () => z.S().gear.items.find((x) => x.uid === uid).plus || 0; for (let i = 0; i < 80 && plus() < 10; i++) await z.beatQuestEnhanceGear(uid); assert.equal(plus(), 10); await z.BEAT_QUEST_STORE.update((s) => ({ mats: { ...s.mats, shard: 0 } })); };
const OVER = async (z) => { z.win(); const uid = tierUid(z), did = await z.beatQuestEnhanceGear(uid); if (did) assert.equal(z.S().gear.items.find((x) => x.uid === uid).plus, 11); return did; }; // 成功に決めて、必ず +11 にする
Object.assign(jobs, { '段のある防具を受け取る': [TIER], '段のある防具の強化': [(z) => z.beatQuestEnhanceGear(tierUid(z)), PAY, null, TIER], '段のある防具の分解': [(z) => z.beatQuestSalvageGear([tierUid(z)]), 0, null, TIER], '段のある防具を上限より上へ強化': [OVER, 'lap', null, TEN], '段のある防具の進化': [(z) => z.beatQuestEvolveGear(tierUid(z)), 0, null, UP] });
// 防具とアクセ・武器の刻印。作った品は段を持つので、袋と控えと周回の記録の3つに書く
const AW = 'mh_beat_quest_open_weapons_v3', INSC = () => ({ [AW]: { v: 3, items: [arm('a1', 'spear', { rarity: 'R', insc: [{ id: 'lead', v: 6 }] }), arm('a2', 'spear', { rarity: 'R', uniq: 'later' })] } }), MADE = async (z) => { assert(await z.beatQuestGcCraftGo('leather_vest', 'R')); };
const CRAFT = {
  専用武器を作る: [(z) => z.beatQuestUqGo('u_hammer'), PAY], 防具とアクセを作る: [(z) => z.beatQuestGcCraftGo('heavy_shield', 'R'), PAY], 防具とアクセの強化: [(z) => z.beatQuestGcPlusGo('g1'), PAY],
  防具とアクセの刻印を移す: [(z) => z.beatQuestGcMoveGo('g1', 'hp', 'n1'), PAY], 防具とアクセの刻印を作り直す: [(z) => z.beatQuestGcRerollGo('g1', 'hp'), PAY], 武器の刻印を移す: [(z) => z.beatQuestAiMoveGo('a1', 'lead', 'a2'), PAY, INSC],
  '作った防具の強化': [(z) => { z.win(); return z.beatQuestGcPlusGo(tierUid(z)); }, 'lap', null, MADE], 防具とアクセの限界突破: [(z) => z.beatQuestGcFuseGo(...z.S().gear.items.filter((x) => x.armorTier).map((x) => x.uid)), 0, null, async (z) => { await MADE(z); await MADE(z); }], '作った防具をボスの素材で限界突破': [(z) => z.beatQuestGcLootGo(tierUid(z)), 0, null, MADE],
}; Object.assign(jobs, CRAFT);
// 防具とアクセを130個持つ時。袋に入りきらない品は、周回の記録の側にある(39-beat-quest-farm.jsx の beatQuestGearSplit)
const MANY = async (z) => { vm.runInContext('Math.random()', z.ctx); /* くじを1つ進める: 袋の印(時刻とくじ)が、開き直した後の1回目と同じにならないように */ const names = ['wood_shield', 'metronome', 'leather_vest', 'ribbon']; assert(await z.BEAT_QUEST_STORE.update((s) => ({ gear: { items: [...s.gear.items, ...Array.from({ length: 123 }, (_, i) => ({ uid: `bqa-m${String(i).padStart(3, '0')}`, base: names[i % 4], rarity: 'NNUR'[i % 4], armorTier: 1 + (i % 3) }))] } }))); assert.equal(JSON.parse(z.disk.mh_beat_quest_open_farm_v1).gearMore.length, 10); };
const OUTER = {
  '130個からまとめて分解(武器も)': [(z) => z.beatQuestSalvageGear([...Array.from({ length: 30 }, (_, i) => `bqa-m${String(i * 4 + 2).padStart(3, '0')}`), 'n1'], ['a1', 'a2']), 0, null, MANY],
  '130個の時に着ける': [(z) => z.BEAT_QUEST_STORE.equipStory(z.beatQuestMemberKey(z.S().party.members[0]), 'armor', 'bqa-m122').then((r) => r.ok), 0, null, MANY],
}; Object.assign(jobs, OUTER);
// 記録のそろい方(node tools/mode/beat-quest-commit-guard-check.js)
const guard = async () => {
  const PK = 'mh_beat_quest_open_party_v2', SK = 'mh_beat_quest_open_story_v2', DK = 'mh_beat_quest_open_train_daily_v1', read = (d, k) => JSON.parse(d[k] || 'null'), start = async (disk, fail, locks) => { const z = boot(disk, fail, undefined, locks); await z.BEAT_QUEST_STORE.load(); return z; }, wait = async (n) => { for (let i = 0; i < n; i++) await null; };
  const lockOf = () => { let c = Promise.resolve(); return { request: (_n, _o, f) => { const p = c.then(() => f()); c = p.catch(() => {}); return p; } }; };
  const exp = (n) => (z) => z.BEAT_QUEST_STORE.update((s) => ({ party: { ...s.party, members: s.party.members.map((x, i) => (i ? x : { ...x, exp: x.exp + n })) } })), shard = (n) => (z) => z.BEAT_QUEST_STORE.update((s) => ({ farm: { ...s.farm, shard: s.farm.shard + n } })), arms = (z) => z.BEAT_QUEST_STORE.update((s) => ({ farm: { ...s.farm, shard: s.farm.shard + 5 }, arms: { ...s.arms, items: [...s.arms.items, arm('new', 'fan')] } }));
  const sum = (d) => [read(d, PK).members[0].exp, read(d, 'mh_beat_quest_open_farm_v1').shard, read(d, 'mh_beat_quest_open_weapons_v3').items.length, (read(d, SK) || { cleared: [] }).cleared.length];
  // 1. 書く順番
  for (const [name, a, b, want] of [['経験値どうし', exp(100), exp(7), [107, 0, 0, 0]], ['かけらと武器', shard(100), arms, [0, 105, 1, 0]], ['話の印どうし', (z) => z.beatQuestStoryMark('cleared', 1), (z) => z.beatQuestStoryMark('cleared', 2), [0, 0, 0, 2]], ['決着と経験値', (z) => z.BEAT_QUEST_STORE.update((s) => ({ ...z.beatQuestTurnResolve(s, STORY_WIN(s, 1)), farm: s.farm, arms: s.arms })), exp(7), [57, 0, 0, 1]]]) {
    const ng = []; for (let k = 0; k < 240; k += 3) { const d = base(500, 500), locks = lockOf(), one = await start(d, undefined, locks), two = await start(d, undefined, locks), was = sum(d), p = a(one); await wait(k); const done = await Promise.all([p, b(two)]); const now = sum(d).map((v, i) => v - was[i]); if (!done.every(Boolean) || JSON.stringify(now) !== JSON.stringify(want)) ng.push(`${k}: ${now} ${done.map(Boolean)}`); } ok(`書く順番・${name}(80通り)`, ng);
  }
  { const ng = []; let held = 0; const d = base(500, 500), z = boot(d, undefined, undefined, { request: (_n, o) => { held++; return new Promise((_, no) => { if (o.signal.aborted) no(new Error('x')); o.signal.addEventListener('abort', () => no(new Error('x'))); }); } }), was = JSON.stringify(d); await z.BEAT_QUEST_STORE.load(); if (z.S().entryRead !== 'failed') ng.push(`読めない時の札: ${z.S().entryRead}`); if (!held || JSON.stringify(d) !== was) ng.push('書いている'); ok('書く順番・待つ時間の上限', ng); }
  { const ng = []; for (const [name, request] of [['断る', () => Promise.reject(new Error('SecurityError'))], ['投げる', () => { throw new Error('SecurityError'); }]]) { const d = base(500, 500), z = await start(d, undefined, { request }); if (z.S().entryRead !== 'ready' || !(await exp(7)(z)) || read(d, PK).members[0].exp !== 9000007) ng.push(name); }
    let calls = 0; const d = base(500, 500), z = await start(d, undefined, lockOf()); if (await z.BEAT_QUEST_STORE.update(() => { calls++; throw new Error('中で失敗'); }) || calls !== 1) ng.push(`中の失敗 ${calls}`); ok('書く順番・鍵を断る端末', ng); }
  // 1-2. 書く順番・ほかの物
  { const ng = [], S2 = 'mh_beat_quest_open_starter_v2', name = (sp, v) => (z) => z.BEAT_QUEST_STORE.update((s) => ({ party: { ...s.party, look: { ...(s.party.look || {}), [sp]: { name: v } } } })), F = 'mh_beat_quest_open_farm_v1', ticket = (z) => z.beatQuestTicketCheck({ cleared: [3] });
    const OPS = { 名前: [name('Mocchi', 'あ'), (d) => read(d, PK).look?.Mocchi?.name === 'あ'], 別の名前: [name('Tiger', 'い'), (d) => read(d, PK).look?.Tiger?.name === 'い'], 技: [(z) => z.beatQuestSetTechs('Suezo', ['x1']), (d) => read(d, PK).techs?.Suezo?.[0] === 'x1'], 経験値: [exp(9), (d) => read(d, PK).members[0].exp === 9000009],
      武器の強化: [(z) => z.beatQuestArmPlus('a1'), (d) => 1000 - (read(d, F).shard - (read(d, F).bagUsed || 0)) > 0], 装備の分解: [(z) => z.beatQuestSalvageGear(['n1']), (d) => !read(d, 'mh_beat_quest_open_bag_v2').items.some((x) => x.uid === 'n1')], チケット: [ticket, (d) => read(d, F).ticketGot?.includes(3)], 加入: [(z) => z.beatQuestStarterJoinSave(['Suezo']), (d) => read(d, S2).joined.length === 2], 話の印: [(z) => z.beatQuestStoryMark('cleared', 4), (d) => read(d, SK).cleared.includes(4)] };
    const rows = Object.entries(OPS); for (const [a, [fa, la]] of rows) for (const [b, [fb, lb]] of rows) if (a !== b) for (const k of [0, 6, 30, 90]) { const d = base(500, 1000, { [S2]: { v: 1, pick: 'Mocchi', joined: ['Tiger'] } }), locks = lockOf(), one = await start(d, undefined, locks), two = await start(d, undefined, locks), p = fa(one); await wait(k); const done = await Promise.all([p, fb(two)]); if (!done.every(Boolean) || !la(d) || !lb(d)) ng.push(`${a}+${b}・${k}: ${done.map(Boolean)} ${!!la(d)} ${!!lb(d)}`); } ok(`書く順番・ほかの物どうし(${rows.length * (rows.length - 1) * 4}通り)`, ng); }
  // 1-3. もう一度保存
  { const ng = [], lap = (s, z) => ({ battle: z.beatQuestLapStart({ party: z.beatQuestFieldParty(s.party, s.starter), equip: z.beatQuestEquipOf(s, true), boss: { kind: 'boss', id: 'b', sp: 'Golem', name: 'ボス', songId: 'x', hp: 900, atk: 1, speed: 50, lv: 7 }, no: 7, ch: 1, seed: 77, tier: 2 }) });
    let no = false; const d = base(1, 1), z = await start(d, () => no), L = z.BEAT_QUEST_TURN_LOST, b = () => z.S().battle; await z.BEAT_QUEST_STORE.update((s) => lap(s, z)); if (await z.beatQuestAutoDo('') !== true || L.key) ng.push('打てたのに知らせる');
    await z.BEAT_QUEST_STORE.update((s) => { const x = json(lap(s, z).battle); x.foe.hp = 1; x.queue = [{ who: 'ally', i: 0 }]; return { battle: x }; }); const was = JSON.stringify(b()), exp0 = read(d, PK).members[0].exp; no = true;
    if (await z.beatQuestAutoDo('') !== false) ng.push('オートが打てたと答えた'); if (JSON.stringify(b()) !== was || L.key !== z.beatQuestSceneKey(b()) || L.again) ng.push('オートの知らせ');
    const m = b().members[0], quest = { turn: true, turnKey: z.beatQuestSceneKey(b()), techId: m.techs[0] }, result = { judgments: { MARVELOUS: 20 }, cleared: true, precise: 0 }; await z.beatQuestTurnDone(result, quest); if (JSON.stringify(b()) !== was || !L.key || typeof L.again !== 'function') ng.push('演奏の知らせ'); const again = L.again; await again(); if (!L.again || JSON.stringify(b()) !== was) ng.push('まだ書けない時');
    no = false; await L.again(); if (b().over !== 'win' || L.key || L.again) ng.push(`もう一度で入らない ${b().over}`); const exp1 = read(d, PK).members[0].exp; if (!(exp1 > exp0)) ng.push('経験値'); await again(); await again(); if (read(d, PK).members[0].exp !== exp1) ng.push('2回入った');
    await wait(5); const U = 'mh_beat_quest_open_tech_rate_v1', n = (x) => ((x[U] && read(x, U).all) || []).length; if (n(d) !== 1) ng.push(`いつもの成績は、入った1手の分だけ1回 ${n(d)}`); // 書けなかった手・もう一度押した分は数えない
    // いつもの成績の覚え書きだけが書けない・読めない時も、1手はふつうに保存される
    for (const [how, fail, blind] of [['書けない', (k) => k === U, undefined], ['書く時に落ちる', (k) => { if (k === U) throw new Error('x'); return false; }, undefined], ['読めない', undefined, (k) => k === U]]) {
      const d2 = base(1, 1), y = boot(d2, fail, blind), L2 = y.BEAT_QUEST_TURN_LOST; await y.BEAT_QUEST_STORE.load(); await y.BEAT_QUEST_STORE.update((st) => { const x = json(lap(st, y).battle); x.foe.hp = 1; x.queue = [{ who: 'ally', i: 0 }]; return { battle: x }; });
      const bt = y.S().battle, before = read(d2, PK).members[0].exp; await y.beatQuestTurnDone(result, { turn: true, turnKey: y.beatQuestSceneKey(bt), techId: bt.members[0].techs[0] }); await wait(5); if (y.S().battle.over !== 'win' || L2.key || !(read(d2, PK).members[0].exp > before)) ng.push(`いつもの成績が${how}と、1手の保存まで止まる`); if (how !== '読めない' && n(d2)) ng.push(`${how}のに書けた`); }
    ok('1手を保存できない時', ng); }
  // 2. 話の印
  { const ng = []; for (const [f1, n1, f2, n2] of [['cleared', 1, 'started', 2], ['cleared', 2, 'cleared', 3], ['started', 4, 'cleared', 3]]) for (let k = 0; k < 40; k++) { const z = await start(base(1, 1)), p = z.beatQuestStoryMark(f1, n1); await wait(k); const r = await Promise.all([p, z.beatQuestStoryMark(f2, n2)]), s = read(z.disk, SK); if (!r.every(Boolean) || !s[f1].includes(n1) || !s[f2].includes(n2)) ng.push(`${f1}${n1}・${f2}${n2}・${k}`); } ok('話の印・順番', ng); }
  { const ng = []; let no = true; const z = await start(base(1, 1), () => no); if (await z.beatQuestStoryMark('cleared', 1) || await z.beatQuestStoryMark('cleared', 1)) ng.push('できたと答えた'); if (z.S().story.cleared.length || (read(z.disk, SK) || { cleared: [] }).cleared.length) ng.push('進んで見える'); no = false; if (!(await z.beatQuestStoryMark('cleared', 1)) || read(z.disk, SK).cleared.length !== 1) ng.push('できるようになっても入らない'); ok('話の印・答え方', ng); }
  // 3. 読み方
  const MORE = { [PK]: { members: [{ sp: 'Tiger', exp: 2431 }, { sp: 'Mocchi', exp: 2358 }, { sp: 'Suezo', exp: 2224 }], bank: { Tiger: 2431, Mocchi: 2358, Suezo: 2224, Ham: 777 }, techs: { Tiger: ['a1', 'a2'] }, look: { Tiger: { name: '名前' } } }, mh_beat_quest_open_starter_v2: { v: 1, pick: 'Tiger', joined: ['Mocchi', 'Suezo'] } };
  const paths = (o, p = []) => (o && typeof o === 'object' ? [...(p.length ? [p] : []), ...Object.keys(o).flatMap((k) => paths(o[k], [...p, k]))] : [p]), hurt = (o, p, how) => { const c = json(o), h = p.slice(0, -1).reduce((x, k) => x[k], c), k = p[p.length - 1]; if (how === '無い') { if (Array.isArray(h)) h.splice(+k, 1); else delete h[k]; } else h[k] = how; return c; };
  { const ng = [], win = (z) => z.BEAT_QUEST_STORE.update((s) => z.beatQuestTurnResolve(s, STORY_WIN(s, 4))), names = ['Tiger', 'Mocchi', 'Suezo', 'Ham']; let n = 0; for (const p of paths(MORE[PK])) for (const how of ['無い', null, 'x', {}, -5]) { n++; const bad = hurt(MORE[PK], p, how), d = base(1, 1, { ...MORE, [PK]: bad }), z = await start(d), hurtPart = JSON.stringify(bad); await win(z); const now = read(d, PK);
      for (const sp of names) { const had = Math.max(Number(bad.bank && bad.bank[sp]) || 0, ...(Array.isArray(bad.members) ? bad.members : []).filter((m) => m && m.sp === sp).map((m) => Number(m.exp) || 0)), got = Math.max(now.bank[sp] || 0, ...now.members.filter((m) => m.sp === sp).map((m) => m.exp)); if (got < had) ng.push(`${p.join('.')}=${JSON.stringify(how)} ${sp} ${had}→${got}`); }
      if (new Set(now.members.map((m) => m.sp)).size !== 3 || now.members.some((m) => !names.slice(0, 3).includes(m.sp))) ng.push(`${p.join('.')}=${JSON.stringify(how)} 隊が ${now.members.map((m) => m.sp)}`);
      if (p[0] === 'members' && p.length <= 2 && how !== '無い' && d[`mh_corrupt_${PK}_v1`] !== hurtPart) ng.push(`${p.join('.')} 元の中身の控えが無い`); } ok(`読み方・隊(${n}通り)`, ng); }
  { const ng = []; const last = boot({}).beatQuestStarterMatesOf('Tiger')[1]; for (const joined of [[null, last], ['x', last]]) { const z = await start(base(1, 1, { ...MORE, mh_beat_quest_open_starter_v2: { v: 1, pick: 'Tiger', joined } })); if (z.beatQuestFieldParty(z.S().party, z.S().starter).members.length !== 3 || z.beatQuestStarterJoinFor(z.S().starter, 9).length) ng.push(JSON.stringify(joined)); } ok('読み方・仲間', ng); }
  { const ng = []; for (const v of ['{', '"x"', '[]', '{"used":3}', '{"day":5,"used":3}']) { const d = { ...base(1, 1), [DK]: v }, z = await start(d); if (z.beatQuestTrainDailyLeft(z.S().trainDaily, NOW) !== 0) ng.push(`${v}: 回数が戻っている`); await exp(1)(z); if (z.beatQuestTrainDailyLeft(read(d, DK), NOW) !== 0 || z.beatQuestTrainDailyLeft(read(d, DK), NOW + 2 * 86400000) !== 5) ng.push(`${v}: 書き直していない`); } const z = await start(base(1, 1)); if (z.beatQuestTrainDailyLeft(z.S().trainDaily, NOW) !== 5) ng.push('初めての人は5回'); ok('読み方・修行の回数', ng); }
  { const ng = [], bag = JSON.parse(base(500, 1).mh_beat_quest_open_bag_v2), odd = { ...bag, items: [{ ...bag.items[0], base: '知らない品' }, ...bag.items.slice(1)] }, d = base(500, 1, { mh_beat_quest_open_bag_v2: odd }), z = await start(d); await z.BEAT_QUEST_STORE.update((s) => ({ mats: { ...s.mats, shard: s.mats.shard + 1 } })); const now = read(d, 'mh_beat_quest_open_bag_v2'); if (!bag.items.slice(1).every((x) => now.items.some((y) => y.uid === x.uid)) || now.mats.shard !== 501) ng.push('ほかの品'); if (d.mh_corrupt_mh_beat_quest_open_bag_v2_v1 !== JSON.stringify(odd)) ng.push('元の中身の控えが無い'); ok('読み方・装備の袋', ng); }
  // 4. はじめからになる知らせ
  { const ng = [], ST = 'mh_beat_quest_open_starter_v2', full = () => base(1, 1, { ...MORE, [SK]: { v: 1, started: [1, 2, 3], cleared: [1, 2] } }), same = (a, b) => JSON.stringify(a) === JSON.stringify(b), plain = (d) => Object.fromEntries(Object.entries(d).filter(([k]) => !k.startsWith('mh_corrupt_')));
    for (const d of [{}, full(), { ...full(), [SK]: 'null' }]) if ((await start(d)).S().reset) ng.push('読めているのに出る');
    for (const [k, name] of [[SK, '物語の進み具合'], [ST, '最初の相棒'], [PK, 'モンスターの経験値']]) for (const v of ['{', '', '"x"', '7', '{}', '[]']) {
      const at = `${name} ${v}`, box = `mh_corrupt_${k}_v1`, d = { ...full(), [k]: v }, was = json(d), z = await start(d), r = z.S().reset;
      if (z.S().entryRead !== 'ready' || !r || !same(r.names, [name]) || r.kept !== true) ng.push(`${at}: 知らせ ${JSON.stringify(r)}`);
      if (d[box] !== v) ng.push(`${at}: 控え`); if (!same(plain(d), was)) ng.push(`${at}: 読むだけで書いている`);
      z.BEAT_QUEST_STORE.resetSeen(); await z.BEAT_QUEST_STORE.load(); if (z.S().reset) ng.push(`${at}: 読んだ後にも出る`);
      if (!(await start(json(d))).S().reset) ng.push(`${at}: 書く前に開き直すと出ない`);
      const old = { ...json(d), [box]: '前の控え' }; await start(old); if (old[box] !== '前の控え') ng.push(`${at}: 前の控えが替わる`);
      const no = { ...was }, y = await start(no, (x) => x === box); if (y.S().entryRead !== 'failed' || await exp(1)(y) || !same(no, was)) ng.push(`${at}: 控えが無いのに進む`);
    }
    { const d = { ...full(), [SK]: '{' }, z = await start(d); z.BEAT_QUEST_STORE.resetSeen(); await z.beatQuestStoryMark('started', 1); if (!same(read(d, SK).started, [1]) || (await start(json(d))).S().reset) ng.push('書いた後にも出る'); d[SK] = '{{'; await z.BEAT_QUEST_STORE.load(); if (!z.S().reset) ng.push('もう一度の時に出ない'); }
    { const d = { ...full(), [PK]: '{"x":1}' }; delete d[ST]; const z = await start(d); if (z.S().entryRead !== 'ready' || !z.S().reset || d[`mh_corrupt_${PK}_v1`] !== '{"x":1}') ng.push('相棒がまだの時'); }
    { const z = await start({ ...full(), [SK]: '{', [ST]: '{', [PK]: '{' }); if (z.S().reset.names.length !== 3) ng.push('3つとも'); } ok('はじめからの知らせ', ng); }
};
(async () => { // 道具: 容量不足などで新しい続きの記録だけが断られた時も、勝ちは受け取って先へ進める。道具は増やさない(ミハリ 12/31)。戻す書きこみは通る
  const PK = 'mh_beat_quest_open_party_v2', RK = 'mh_beat_quest_open_resume_v1', IK = 'mh_beat_quest_items_v1', data = () => base(0, 500, { [IK]: { banana: 2 } }), ng = [], start = async (disk, fail) => { const z = boot(disk, fail); await z.BEAT_QUEST_STORE.load(); return z; }, read = (d, k) => JSON.parse(d[k] || 'null');
  const win = (z, step) => z.BEAT_QUEST_STORE.update((s) => { try { return vm.runInContext('beatQuestItemReward', z.ctx)(s, { party: { ...s.party, members: s.party.members.map((x, i) => (i ? x : { ...x, exp: x.exp + 7 })) }, battle: { over: 'win', tier: 2, foe: { kind: 'minion', sp: 'Ham' }, members: s.party.members.map((m) => ({ ...m, hp: 10, hpMax: 20 })), run: { story: 3, ch: 1, firstClear: true, seed: 77, step, settled: step, exp: 40, drop: [], dropTaken: '', foes: [{ sp: 'Ham' }, { sp: 'Plant' }, { sp: 'Golem' }], itemBag: [] } } }); } catch (e) { ng.push(String(e)); return null; } });
  for (const [name, bad, more] of [['ふつう', false, 1], ['新しい続きだけ断られる', true, 0]]) {
    let no = false; const disk = data(), z = await start(disk, (k) => { if (!no || k !== RK) return false; no = false; return true; }), count = (v) => Object.values(v || {}).reduce((a, n) => a + n, 0);
    if (!(await win(z, 0)) || count(read(disk, IK)) !== 3) ng.push(`${name}: 1勝目`);
    const exp = z.S().party.members[0].exp; no = bad;
    if (!(await win(z, 1)) || z.S().battle?.over !== 'win' || z.S().battle.run.step !== 1 || z.S().party.members[0].exp !== exp + 7 || read(disk, PK).members[0].exp !== exp + 7) ng.push(`${name}: 勝ちを受け取れない`);
    if (count(z.S().items) !== 3 + more || count(read(disk, IK)) !== 3 + more || z.S().battle?.run.itemGot.length !== more) ng.push(`${name}: 道具の数 画面${count(z.S().items)} 端末${count(read(disk, IK))}`);
    if ('itemSkip' in z.S()) ng.push(`${name}: 印が残る`);
  }
  ok('道具: 新しい続きの記録だけが断られても、道具なしで勝ちを受け取れる', ng);
})().catch((e) => ok('道具: 続きの記録だけが書けない端末', [String(e.stack || e).slice(0, 300)]));
// 続きの記録だけが書けない時も、ほかの物を受け取って先へ進む仕事
const GOES_ON = new Set(['港の贈り物']);
const HOW = { 落ちる: 0, '1回だけ書けない': 0, ずっと書けない: 0 }, only = process.argv[2];
(async () => {
  if (!only || only === 'データ選び') await require('./lib/beat-quest-slots')({ boot, base, part, cut });
  const need = new Set(Object.values(CALLS).filter((v) => !v.startsWith('-'))); ok('表の「する事」には、どれも止まる位置の試しがある', [...need].filter((k) => !jobs[k])); let runs = 0, twice = 0, later = 0, row = 0;
  for (const [name, [go, pay, more, prep, noSeen]] of Object.entries(jobs)) {
    if (SEEN === !!noSeen) { SEEN = !noSeen; LOOKED.clear(); }
    if (only === 'そろえ') continue; if (only === '防具とアクセ' ? !Object.hasOwn(CRAFT, name) : only === '袋の外' ? !Object.hasOwn(OUTER, name) : only ? only !== name : Object.hasOwn(CRAFT, name) || Object.hasOwn(OUTER, name)) continue; const ng = [], seen = { before: 0, after: 0 }; let places = 0, soft = 0;
    if (pay === 'lap') await one(0, 500); else if (!pay) await one(prep === UP ? 99999 : 500, 500); else { // 値段を測ってから、合わせてちょうど足りる分け方でも回す
      const z = boot(base(99999, 0, more ? more() : {})); await z.BEAT_QUEST_STORE.load(); if (prep) await prep(z); const had = z.beatQuestShardTotal(z.S()); await go(z); const cost = had - z.beatQuestShardTotal(z.S()); if (!(cost > 1)) ng.push(`値段が測れない(${cost})`); else for (const [b, l] of [[99999, 0], [0, 99999], [cost - 1, 1], [1, cost - 1]]) await one(b, l); }
    async function one(bagN, lapN) {
      const start = async (disk, fail) => { const z = boot(disk, fail); await z.BEAT_QUEST_STORE.load(); return z; }, disk0 = base(bagN, lapN, more ? more() : {}); if (prep) await prep(await start(disk0)); const clean = await start({ ...disk0 }), stops = [], off = clean.BEAT_QUEST_STORE.subscribe(() => stops.push({ ...clean.disk })), n0 = clean.sets.length;
      const did = await go(clean); off(); if (!did) { ng.push(`する事ができない(袋 ${bagN}・周回 ${lapN})`); return; }
      const before = await look(disk0), after = await look(clean.disk), fine = new Set([before, after]); for (const d of stops) fine.add(await look(d));
      // 進みの保存は、続きの記録だけが書けない時も止めない(本体の決まり・ミハリ 12/31)。その時の形は1つだけ: した後の中身で、続きの記録だけが前のまま。途中で閉じた時には、この形になってはいけない
      const kept = GOES_ON.has(name) ? JSON.stringify({ ...JSON.parse(after), resume: JSON.parse(before).resume }) : '', good = (x, how = '') => fine.has(x) || (!!kept && how !== '落ちる' && x === kept); if (kept && fine.has(kept)) ng.push('続きの記録を書いていない(この試しの形が古い)');
      if (before === after) { ng.push('した後も中身が同じ'); return; } const total = clean.sets.length - n0, armor = clean.sets.slice(n0).includes('mh_beat_quest_open_bag_armor_v2') /* 段の控えも書く事か */; places = Math.max(places, total);
      for (const how of Object.keys(HOW)) for (let at = 0; at < total; at++) {
        let n = 0, on = false, snap = null; const disk = { ...disk0 }, z = await start(disk, () => { if (!on) return false; const k = n++; if (how === '落ちる') { if (k === at) snap = { ...disk }; return false; } return how === 'ずっと書けない' ? k >= at : k === at; });
        on = true; const answer = !!(await go(z).catch(() => false)); on = false; runs++; HOW[how]++; const where = `${how}・${at + 1}/${total}回目の書き込み(袋 ${bagN}・周回 ${lapN})`;
        const got = await look(how === '落ちる' ? snap : disk); if (!good(got, how)) { ng.push(`${where}: 片方だけ書けている`); continue; } if (got === kept) soft++; seen[got === before ? 'before' : 'after']++;
        if (how === '落ちる') continue; if (answer && got === before) ng.push(`${where}: できたと答えたのに入っていない`); if (how === '1回だけ書けない' && !answer && got === after) ng.push(`${where}: できないと答えたのに入っている`);
        // そのまま続けて使っても、二重に受け取らない・失わない: もう一度書けるようになった後の1回で、必ず「する前」か「した後」から始まる
        if (how === '1回だけ書けない') { assert.equal(await z.BEAT_QUEST_STORE.update((s) => ({ ui: s.ui })), true); if (!good(await look(disk))) ng.push(`${where}: 続けて書くと崩れる`); }
      }
      // 戻している途中でもう一度落ちる: at 回目が書けず、その後の1〜4回目の書き込みの所で落ちる
      for (let at = 0; at < total; at++) for (let more2 = 1; more2 <= 4; more2++) { let n = 0, on = false, snap = null; const disk = { ...disk0 }, z = await start(disk, () => { if (!on) return false; const k = n++; if (k === at + more2) snap = { ...disk }; return k === at; }); on = true; await go(z).catch(() => false); on = false; if (!snap) break; twice++; if (!good(await look(snap))) ng.push(`戻す途中・${at + 1}回目が書けず${more2}つ後で落ちる(袋 ${bagN}・周回 ${lapN}): 片方だけ書けている`); }
      // 2〜4回続けて書けず、そのまま使い続ける: 答えたとおりの中身になる(できないと答えたら、前のまま。段のある防具だけは、控えが止まると戻せないので「した後」にそろう事もある)
      if (bagN === lapN || lapN === 1 || pay === 'lap') for (let at = 0; at < total; at++) for (let len = 2; len <= 4; len++) { let n = 0, on = false; const disk = { ...disk0 }, z = await start(disk, () => { if (!on) return false; const k = n++; return k >= at && k < at + len; }); on = true; const answer = !!(await go(z).catch(() => false)); on = false; row++; if (!(await z.BEAT_QUEST_STORE.update((s) => ({ ui: s.ui })))) ng.push(`続けて書けない・${at + 1}回目から${len}回(袋 ${bagN}・周回 ${lapN}): その後も保存できない`); const got = await look(disk); if (!good(got) || (!(answer && got === kept) && !((prep || armor) && !answer) && got !== (answer ? after : before))) ng.push(`続けて書けない・${at + 1}回目から${len}回(袋 ${bagN}・周回 ${lapN}): 答え ${answer} と中身が合わない`); }
      // 落ちた後: 前から開いていた別の窓が先に書く / 開き直した時に、袋か印が一時的に読めない → 読めるようになったらそろう
      if (bagN === lapN || lapN === 1 || pay === 'lap') for (let at = 1; at < total; at++) { let n = 0, on = false, snap = null; const disk = { ...disk0 }, z = await start(disk, () => { if (on && n++ === at) snap = { ...disk }; return false; }); on = true; await go(z); if (!snap) break;
        const shared = { ...disk0 }, peer = await start(shared); Object.assign(shared, snap); later++; assert.equal(await peer.BEAT_QUEST_STORE.update((s) => ({ ui: s.ui })), true); if (!fine.has(await look(shared))) ng.push(`別の窓が先に書く(${at + 1}回目で落ちた後): 片方だけ`);
        for (const key of ['mh_beat_quest_open_bag_v2', 'mh_beat_quest_open_tx_v2', ...(prep || name.startsWith('段') ? ['mh_beat_quest_open_bag_armor_v2'] : [])]) { /* 段の控えだけ読めない時は、ほかの記録は書いてよい */ let dark = true; const d = { ...snap }, y = boot(d, undefined, (k) => dark && k === key); await y.BEAT_QUEST_STORE.load(); const no = await y.BEAT_QUEST_STORE.update((s) => ({ ui: s.ui })); later++; if (no && key !== 'mh_beat_quest_open_bag_armor_v2') ng.push(`${key} が読めないのに書いた(${at + 1}回目で落ちた後)`); dark = false; assert.equal(await y.BEAT_QUEST_STORE.update((s) => ({ ui: s.ui })), true, '読めるようになったら書ける'); if (!fine.has(await look(d))) ng.push(`${key} が後で読めた時(${at + 1}回目で落ちた後): 片方だけ`); } }
    }
    if (!seen.before) ng.push('書けなかった回を1つも見ていない'); if (GOES_ON.has(name) && !soft) ng.push('続きの記録だけが書けない回を見ていない'); ok(`${name}(書き込み ${places}か所・前 ${seen.before}・後 ${seen.after})`, ng);
  }
  // 2つの操作を続け、どちらでも書けない所を作る(段のある防具を持つ)。終わりに見えるのは「どちらも前・1つ目だけ・2つ目だけ・両方」のどれかで、できたと答えた物は必ず入っている。段も控えも残る
  SEEN = true; LOOKED.clear();
  if (only === '続けて' || only === '続けて継承') for (const [nameA, goA, prep = TIER, lap = 500] of [['段を上限より上へ強化', OVER, TEN], ['段の強化', (z) => z.beatQuestEnhanceGear(tierUid(z))], ['段の防具を捨てずに覚醒', (z) => z.beatQuestAwakenMember(z.beatQuestMemberKey(z.S().party.members[0]))]]) for (const [nameB, goB] of [['装備を捨てる', (z) => z.beatQuestDiscardGear('n1')], ['継承', (z) => z.beatQuestInheritGear('g3', 'marv', 'g1')]]) { if ((nameB === '継承' && !nameA.startsWith('段の強化')) !== (only === '続けて継承')) continue; // 60秒に収めるため、2つの検査に分けて回す
    const ng = [], disk0 = nameA.startsWith('段の強化') || prep === TEN ? base(0, lap) : base(500, 0), start = async (disk, fail) => { const z = boot(disk, fail); await z.BEAT_QUEST_STORE.load(); return z; }; await prep(await start(disk0)); const states = {}; let most = [0, 0], tries = 0;
    for (const [k, a, b] of [['--', 0, 0], ['A-', 1, 0], ['-B', 0, 1], ['AB', 1, 1]]) { const d = { ...disk0 }, z = await start(d); let n = z.sets.length; if (a) { assert(await goA(z)); most[0] = z.sets.length - n; } n = z.sets.length; if (b) { assert(await goB(z)); most[1] = Math.max(most[1], z.sets.length - n); } states[await look(d)] = k; } assert.equal(Object.keys(states).length, 4);
    for (let i = 0; i < most[0]; i++) for (const lenA of [1, 3, 4]) for (let j = 0; j < most[1] + 6; j += 1) for (const [lenB, crash] of [[1, false], [2, false], [1, true]]) { let n = 0, at = -1, len = 0, snap = null; const d = { ...disk0 }, z = await start(d, () => { const k = n++, no = at >= 0 && k >= at && k < at + len; if (crash && at === j && k === j + 1 && len === lenB) snap = snap || { ...d }; return no; });
      n = 0; at = i; len = lenA; const a = !!(await goA(z).catch(() => false)); n = 0; at = j; len = lenB; if (crash && i === j && lenA === lenB) snap = null; const b = !!(await goB(z).catch(() => false)); at = -1; tries++; const got = states[await look(snap || d)], where = `1つ目 ${i + 1}回目から${lenA}回・2つ目 ${j + 1}回目から${lenB}回${crash ? '・落ちる' : ''}`;
      if (!got) ng.push(`${where}: 片方だけ書けている`); else if (!snap && ((a && got[0] !== 'A') || (b && got[1] !== 'B'))) ng.push(`${where}: できたと答えたのに入っていない(${got})`); }
    ok(`続けて ${nameA} → ${nameB}(${tries}通り)`, ng);
  }
  if (only === 'そろえ') await guard();
  if (!only) { // 残った印の読み方: 袋の控えが壊れた端末でも止まらない・形のおかしい印は使わない・窓が2つでも古い中身で書かない
    const ng = [], TX = 'mh_beat_quest_open_tx_v2', META = 'mh_beat_quest_open_bag_armor_v2', start = async (disk, fail) => { const z = boot(disk, fail); await z.BEAT_QUEST_STORE.load(); return z; }, eq = (a, b, m) => { if (JSON.stringify(sort(json(a))) !== JSON.stringify(sort(json(b)))) ng.push(`${m}: ${JSON.stringify(a).slice(0, 90)}`); };
    const tiered = base(500, 500); await TIER(await start(tiered)); const key = (z) => z.beatQuestMemberKey(z.S().party.members[0]);
    for (let at = 0; at < 6; at++) { let n = 0, on = false, snap = null; const disk = { ...tiered }, z = await start(disk, () => { if (on && n++ === at) snap = { ...disk }; return false; }); on = true; await z.beatQuestAwakenMember(key(z)); if (!snap) break;
      snap[META] = '{'; const y = await start(snap), s = y.S(), aw = (s.party.awake || {})[key(y)] || 0; eq(s.mats.soul, aw ? 17 : 20, `控えが壊れた端末 ${at}`); eq(await y.BEAT_QUEST_STORE.update((x) => ({ ui: x.ui })), true, `控えが壊れた端末でも、ほかの記録は書ける ${at}`); }
    for (const tx of ['x', [], { v: 2 }, { v: 2, set: {} }, { v: 2, set: {}, bag: { mark: 1, loadout: {}, codex: {} } }, { v: 3, set: { mh_beat_quest_open_party_v2: {} } }]) { const disk = { ...base(500, 500), [TX]: JSON.stringify(tx) }, was = await look(base(500, 500)), z = await start(disk); eq(await z.BEAT_QUEST_STORE.update((x) => ({ ui: x.ui })), true, '使えない印で止まらない'); disk[TX] = 'null'; eq(await look(disk), was, '使えない印は、何も変えない'); }
    { const disk = { ...base(500, 500), [TX]: JSON.stringify({ v: 1, set: { mh_beat_quest_open_farm_v1: { v: 1, shard: 7, owed: [] } } }) }, z = await start(disk); eq([z.S().farm.shard, JSON.parse(disk[TX])], [7, null], '前の版の印(v:1)は、今までどおり書き切る'); }
    const disk = base(500, 500), one = await start(disk), two = await start(disk); eq(await one.beatQuestAwakenMember(key(one)), true, '1つ目の窓で覚醒'); eq(await two.beatQuestAwakenMember(key(two)), true, '2つ目の窓でもう1段'); eq([two.S().mats.soul, (two.S().party.awake || {})[key(two)]], [11, 2], '2つ目の窓は、1つ目が払った後から数える'); eq(JSON.parse(disk[TX] || 'null'), null, '印が残らない');
    const less = (s) => ({ farm: { ...s.farm, shard: s.farm.shard - 10 } }), plus = (s) => ({ arms: { ...s.arms, items: s.arms.items.map((x) => ({ ...x, plus: x.plus + 1 })) } }), exp = (s) => ({ party: { ...s.party, members: s.party.members.map((x) => ({ ...x, exp: x.exp + 7 })) } });
    for (const [k, fn] of [['mh_beat_quest_open_farm_v1', less], ['mh_beat_quest_open_weapons_v3', plus], ['mh_beat_quest_open_party_v2', exp]]) { const go = (z) => z.BEAT_QUEST_STORE.update(fn); // 今読めない記録には書かない
      const d = base(0, 500); let shut = false; const p = await start(d), q = boot(d, undefined, (x) => shut && x === k); await q.BEAT_QUEST_STORE.load(); eq(!!(await go(p)), true, `${k} 1つ目`); const was = { ...d }; shut = true; eq(!!(await go(q)), false, `${k} 読めない間は断る`); eq(d, was, `${k} 何も書かない`); shut = false; eq(!!(await go(q)), true, `${k} 読めるようになれば続きから`); const see = (z) => [z.beatQuestShardTotal(z.S()), z.S().farm.mats, z.S().arms.items, z.S().party.members, z.S().party.awake, z.S().mats]; eq(see(q), see(await start(d)), `${k} 開き直しても同じ`); }
    ok('残った印の読み方(控えが壊れた端末・形のおかしい印・窓が2つ・今読めない記録)', ng);
  }
  console.log(`止めた回数 ${runs + twice + row}(戻す途中 ${twice}・続けて書けない ${row}・落ちた後の別の窓と読めない時 ${later}・${Object.entries(HOW).map(([k, v]) => `${k} ${v}`).join('・')})`); console.log(bad ? `NG ${bad}件` : 'すべて OK'); process.exit(bad ? 1 : 0);
})();
