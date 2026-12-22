#!/usr/bin/env node
// プレイヤーモンスターの一覧が、通常技・血統の表と同じ顔ぶれか。初期解放8種・図鑑説明がそろっているか。
'use strict';

const fs = require('fs');
const vm = require('vm');
const { compareNames } = require('../roster-lib');

const ally = fs.readFileSync('monster-hero/data/ally-monsters.js', 'utf8');
const images = fs.readFileSync('monster-hero/data/images/images-ally.js', 'utf8');
const lineages = fs.readFileSync('monster-hero/data/lineages.js', 'utf8');
const game = fs.readFileSync('monster-hero/src/game-system.jsx', 'utf8');
const breeder = fs.readFileSync('monster-hero/data/breeder.js', 'utf8');
const changelog = fs.readFileSync('monster-hero/data/changelog.js', 'utf8');
const ctx = {};
vm.createContext(ctx);
vm.runInContext(`${images}\n${ally}\n${lineages}\nglobalThis.data={HERO_ATK_NAMES,ALL_PLAYER_MONSTERS,STARTER_MONSTER_IDS,MONSTER_LINEAGES,MONSTER_LINEAGE_MAP,MONSTER_DEX_DESCRIPTIONS};`, ctx);

const { HERO_ATK_NAMES: attacks, ALL_PLAYER_MONSTERS: monsters, STARTER_MONSTER_IDS: starters,
  MONSTER_LINEAGES: lineagesById, MONSTER_LINEAGE_MAP: lineageMap,
  MONSTER_DEX_DESCRIPTIONS: dexDescriptions } = ctx.data;
const plant = monsters.Plant;
const oboro = monsters.Oboro;
// 体数を書かず、別々に書いてある表と名前で突き合わせる(2026-12-23)。1体足したときは、入れ忘れた表だけが名前つきで落ちる
const byAttack = compareNames(['通常技の名前の表', Object.keys(attacks)], ['モンスターの一覧', Object.keys(monsters)]);
const byLineage = compareNames(['血統の表', Object.keys(lineageMap)], ['モンスターの一覧', Object.keys(monsters)]);
const checks = [
  ['Plantがプレイヤーモンスターに存在', plant?.id === 'Plant' && plant.name === 'プラント'],
  ['プレイヤーモンスターは、通常技の名前の表と同じ顔ぶれ', byAttack.ok, byAttack.text],
  ['プレイヤーモンスターは、血統の表と同じ顔ぶれ', byLineage.ok, byLineage.text],
  // 初期解放は「はじめから使える子を何体にするか」の決まりなので、モンスターを足しても変わらない。数を固定したままにする
  ['初期解放は8種を維持', starters.length === 8],
  ['全種に図鑑説明が存在', Object.keys(monsters).every(id => typeof dexDescriptions[id] === 'string' && dexDescriptions[id].trim())],
  ['Plant図鑑説明は指定文どおり', dexDescriptions.Plant === '非力だが多彩な攻撃手段を持っている\nほかの地域と比べると、IMa地方のプラントは弱いと言われているようだ'],
  ['基礎能力', plant?.baseHp === 930 && plant.baseAtk === 100 && plant.baseDef === 65 && plant.baseGuts === 120],
  ['合流ボーナス', JSON.stringify(plant?.plusStats) === JSON.stringify({ hp:620, atk:10, def:0, guts:15 })],
  ['距離適性', JSON.stringify(plant?.distAptitude) === JSON.stringify(['C','D','F','A'])],
  ['通常技9種がOboroと共通', attacks.Plant?.length === 9 && JSON.stringify(attacks.Plant) === JSON.stringify(attacks.Oboro)],
  ['固有技9段階がOboroと共通', plant?.unique.names.length === 9 && JSON.stringify(plant.unique.names) === JSON.stringify(oboro.unique.names)],
  ['固有倍率・消費・ドレイン', plant?.unique.baseMult === 2 && plant.unique.baseGuts === 40 && plant.unique.effectDesc === oboro.unique.effectDesc],
  ['勇者特性「吸収」', plant?.trait === '吸収' && plant.traitDesc === oboro.traitDesc],
  ['Plantも吸収の実効果対象', game.includes("existingAbsorb:(mainHero?.id==='Oboro'||mainHero?.id==='Plant')?30:0")],
  ['Plantもドレインの実効果対象', game.includes("card.monId==='Oboro'||card.monId==='Plant'")],
  // 2026-10-27 社長: 顔アイコンはマーケットの寄り方(A)で作った専用の絵にした(全部の画面で同じ寄り方)
  ['本体画像を立ち絵・アイコンで再利用し、顔アイコンは専用の絵', plant?.imgUrl === plant?.iconUrl && /plant\.PNG\?v=[0-9a-f]{12}/.test(plant.imgUrl) && /monster-icons\/face\/plant\.png\?v=[0-9a-f]{12}/.test(plant?.faceIconUrl || '')],
  ['Plantはプラント純血', lineageMap.Plant?.main === 'plant' && lineageMap.Plant?.sub === 'plant'],
  ['プラント血統の代表はPlant', lineagesById.plant?.monId === 'Plant'],
  ['主血統プラントの対象はPlantとOboro', JSON.stringify(Object.keys(monsters).filter(id => lineageMap[id]?.main === 'plant').sort()) === JSON.stringify(['Oboro', 'Plant'])],
  ['Oboroの定義を維持', oboro?.baseHp === 900 && oboro.baseAtk === 90 && oboro.baseDef === 60 && oboro.baseGuts === 115 && lineageMap.Oboro?.main === 'plant' && lineageMap.Oboro?.sub === 'gel'],
  ['Plantが3領域染色対応', /Plant: \[\s*\[\s*\{ hue: 350[\s\S]*?\{ hue: \[108, 158\][\s\S]*?\{ posBbox: \[\[0\.35,0\.49[\s\S]*?\n  \],/.test(game)],
  ['Plantは汎用マスクエディタ対象', game.includes('Object.values(ALL_PLAYER_MONSTERS).map(monster => ({') && game.includes('hasMask:Array.isArray(MASU_COLOR_REGION_HUES[monster.id])')],
  ['Plantの背景を色相だけで染めない', /Plant: \[[\s\S]*?bbox: \[0\.08,0\.26,0\.92,0\.76\][\s\S]*?posBbox: \[\[0\.35,0\.49,0\.65,0\.80\][\s\S]*?\n  \],/.test(game)],
  ['Plantは初期解放しない', !starters.includes('Plant')],
  ['Plant円盤石画像参照', /const PLANT_DISC_ICON = "images\/disc-icons\/plant-disc\.PNG\?v=[0-9a-f]{12}"/.test(breeder)],
  ['プラントの通常アイコンは1pt(顔アイコンの絵)', /id:'plant_icon', name:"プラントのアイコン", type:'icon', icon:PLANT_FACE_ICON, cost:1/.test(breeder)],
  ['プラントの円盤石アイコンは1pt', /id:'plant_disc_icon', name:"プラントの円盤石アイコン", type:'icon', icon:PLANT_DISC_ICON, cost:1/.test(breeder)],
  ['プラントの円盤石は購入可能・150000ダイヤ', /id:'Plant', name:"プラントの円盤石", type:'disc', icon:PLANT_DISC_ICON, cost:150000/.test(breeder) && !/id:'Plant'[^\n]*available:false/.test(breeder)],
  ['円盤石購入は既存キーへ解放IDを保存', game.includes("if (item.type === 'disc')") && game.includes("storeSet('mh_unlocked_monsters', next, false)")],
  ['購入済み円盤石の二重購入を防止', game.includes("if (item.type === 'disc') return unlockedMonsterIds.includes(item.id);") && game.includes('if (isMarketItemOwned(item)) return false;')],
  ['既存円盤石商品の価格を維持', [
    // 2026-09-28 円盤石はどれも150,000ダイヤへそろえた(ユーザー指示で100倍)
    ['Zan',150000], ['Mitarashi',150000], ['Ark',150000], ['Iblis',150000], ['Snegurochka',150000], ['Undine',150000], ['Yaobikuni',150000],
  ].every(([id,cost]) => new RegExp(`id:'${id}'[^\\n]*type:'disc'[^\\n]*cost:${cost}`).test(breeder))],
  ['Plant更新履歴は1件だけ', (changelog.match(/title: '新モンスター「プラント」を追加しました'/g) || []).length === 1],
  ['Plant助手告知IDは1件だけ', (changelog.match(/update_notice_plant_market_v1/g) || []).length === 1],
];

let failed = 0;
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
}
if (failed) process.exit(1);
