#!/usr/bin/env node
// スネグーラチカの絶氷の楔(距離条件・自動ガッツ回復率の加算と上限)。
const fs = require('fs');
const ally = fs.readFileSync('monster-hero/data/ally-monsters.js', 'utf8');
const breeder = fs.readFileSync('monster-hero/data/breeder.js', 'utf8');
const game = fs.readFileSync('monster-hero/src/game-system.jsx', 'utf8');
const help = fs.readFileSync('monster-hero/data/help.js', 'utf8');
const images = fs.readFileSync('monster-hero/data/images/images-ally.js', 'utf8');
const faceIcons = fs.readFileSync('tools/image/make-face-icons.js', 'utf8');
const iceRulerRate = (currentRate, heroId, iceLockActive, heroDist, enemyDist) => ['Snegurochka', 'Undine', 'Yaobikuni'].includes(heroId)
  && iceLockActive
  && heroDist === enemyDist
  ? Math.min(1, currentRate + 0.5)
  : currentRate;
const targetHeroes = ['Snegurochka', 'Undine', 'Yaobikuni'];
const waterMotionSource = game.slice(game.indexOf('const WATER_BURST_SHOTS'), game.indexOf('const PandoraDualThunder'));
const waterShotCount = (waterMotionSource.match(/\{ left:/g) || []).length;

const conditionCasesPass = targetHeroes.every(heroId => [
  [0.05, heroId, false, 1, 1, 0.05], // 楔なし
  [0.05, heroId, false, 1, 1, 0.05], // 楔準備中（iceLockActive=false）
  [0.05, heroId, true, 1, 2, 0.05],  // 楔発動中・別距離
  [0.05, heroId, true, 1, 1, 0.55],  // 楔発動中・同距離
].every(([current, id, active, heroDist, enemyDist, expected]) => iceRulerRate(current, id, active, heroDist, enemyDist) === expected));
const rateCases = [
  [0.05, 'Snegurochka', true, 1, 1, 0.55],
  [0.5, 'Undine', true, 2, 2, 1],
  [0.8, 'Yaobikuni', true, 3, 3, 1],
  [0.05, 'Mocchi', true, 1, 1, 0.05], // 供モンに対象種がいても勇者IDが対象外なら発動しない
  [0.05, undefined, true, 1, 1, 0.05],
];
const checks = [
  ['対象3体の楔状態・距離条件', conditionCasesPass],
  ['自動ガッツ回復率の加算・上限・勇者限定', rateCases.every(([current, hero, active, heroDist, enemyDist, expected]) => iceRulerRate(current, hero, active, heroDist, enemyDist) === expected)],
  ['対象3体のtraitDesc', (ally.match(/traitDesc:"勇者モンにすると：絶氷の楔発動中かつ敵と同じ距離の場合、自動ガッツ回復率\+50%（上限100%）"/g) || []).length === 3],
  ['基礎能力・適性・合流値', /Snegurochka:[\s\S]*?baseHp:400, baseGuts:150, baseAtk:135, baseDef:80[\s\S]*?plusStats:\{hp:150,atk:40,def:10,guts:40\}[\s\S]*?distAptitude:\['D','E','B','A'\]/.test(ally)],
  ['通常技9段階', /Snegurochka: \["アイスブレード"[\s\S]*?"ジングルベル"\]/.test(ally)],
  ['固有技9段階・倍率・消費', /name:"アイスアロー"[\s\S]*?baseMult:2\.2,baseGuts:44[\s\S]*?"メリークリスマス"/.test(ally)],
  ['マーケット150000ダイヤ', /id:'Snegurochka'[\s\S]*?type:'disc'[\s\S]*?cost:150000/.test(breeder)],
  ['専用円盤石画像を商品に使用', /const SNEGUROCHKA_DISC_ICON = "images\/disc-icons\/snegurochka-disc\.PNG\?v=[a-f0-9]{12}"/.test(breeder) && /id:'Snegurochka'[\s\S]*?type:'disc'[\s\S]*?icon:SNEGUROCHKA_DISC_ICON/.test(breeder)],
  ['円盤石の商品詳細も共通表示を使用', game.includes('marketDiscIcon:item.icon') && game.includes('detailOpts.marketDiscIcon')],
  // 2026-10-05: スエゾーのEX「サイコロックオン」も同じ枝で移動を止める(iceLockTurns と並べて || で見る)
  ['移動封印は有効中のMOVEを失敗し行動済みを維持', /intent\.type==='MOVE' && \(?getWaveBuff\('iceLockTurns'\)>0(\|\|tacticsExPsychoLockNow\(\)\.active\))?\)?[\s\S]*?移動できない！/.test(game)],
  ['付与ターンは減算せず次ターンから5ターン', /iceLockTurns:5/.test(game) && /getWaveBuff\('iceLockTurns'\)>0 && !immediateEffects\.iceLockRefreshed/.test(game) && /iceLockTurns:Math\.max\(0,\(p\.iceLockTurns\|\|0\)-1\)/.test(game)],
  ['初回付与ターンは準備中として次ターンに解除', /iceLockPreparing:\(p\.iceLockTurns\|\|0\)<=0/.test(game) && /iceLockRefreshed\) setWaveBuffs\(p=>\(\{\.\.\.p,iceLockPreparing:false\}\)\)/.test(game)],
  ['消費ガッツ3%累積・安全な下限', /Math\.max\(0\.1, 1 - 0\.03\*getPermaBuff\('snegurochkaGutsDiscountStacks'\)\)/.test(game)],
  ['発動中だけ敵の最終与ダメージを30%減少', /iceLockActive = iceLockTurns>0 && !iceLockPreparing/.test(game) && /iceLockEnemyDamageMult = iceLockActive \? 0\.7 : 1\.0/.test(game) && /dmgBase[\s\S]*?getPermaBuff\('dmgCutPct'\)[\s\S]*?\*iceLockEnemyDamageMult/.test(game)],
  // 絶氷の楔と氷海の支配者は対象IDだけを共有し、効果処理は分離する。
  ['氷海の支配者は対象3体の勇者だけに自動ガッツ回復率+50%', game.includes("const ICE_LOCK_MONSTER_IDS = Object.freeze(['Snegurochka', 'Undine', 'Yaobikuni'])")
    && game.includes('applyIceRulerAutoGutsRecovery(currentAutoGutsRecovery,mainHero?.id,iceLockActive,heroDist,enemyDistAfterTurn)')
    && game.includes('&& iceLockActive')
    && game.includes('&& heroDist===enemyDist')
    && game.includes('? Math.min(1, currentRate + 0.5)')],
  ['旧与ダメージ1.5倍処理を削除', !game.includes('iceRulerMult') && !game.includes('isIceRulerActive') && !game.includes('data-ice-ruler-active')],
  ['準備中は特性を発動しない', game.includes('const iceLockActive = iceLockTurns>0 && !iceLockPreparing') && !game.includes('activatesIceLock') && !/getDmg\([^\n]*activatedIceLockThisTurn/.test(game)],
  ['敵情報欄に絶氷の準備・残りターン・軽減を維持', /add\('ice'[\s\S]*?iceLockPreparing \? '準備' : `残り\$\{iceLockTurns\}T`[\s\S]*?30%/.test(game) /* 2026-10-06 から、絶氷の表示は敵の名前の横の簡易表示(敵の状態)へまとめた */ && /'❄️', '絶氷の楔'/.test(game)],
  ['専用水攻撃モーション', /atkMotion:'waterBurst'/.test(ally) && /@keyframes waterBurstAttack/.test(game) && /@keyframes waterBurstLunge/.test(game)],
  ['固有技の共通タメは専用モーションより先に下沈みを行う', game.includes('setAttackAnim({slotIndex: animSlot, charge:true});')
    && !game.includes("setAttackAnim({slotIndex: animSlot, charge:true, ...((motion==='waterBurst'||motion==='arkHolyRain')?{motion}: {})});")
    // 画像デバッグ・図鑑の確認は、共通の手順 attackMotionUniquePreviewSequence(タメ650msだけ → 専用の動き)へまとめ直した
    && (game.includes('setMonsterImageDebugMotionPlaying({charge:true});')
      || /const attackMotionUniquePreviewSequence = [\s\S]{0,1200}?\{anim:\{charge:true\},ms:650\},\s*\{\s*anim:\{charge:false,motion,/.test(game))
    && !game.includes("setMonsterImageDebugMotionPlaying({charge:true, ...((atkMotion==='waterBurst'||atkMotion==='arkHolyRain')?{motion:atkMotion}: {})});")
    && game.includes('setAttackAnim({slotIndex: animSlot, charge:false, motion, twinBlade:isKenshiTwin, sakura:')],
  ['水攻撃は距離枠を動かさず本体だけ横移動', game.includes("if (anim.motion==='waterBurst') return undefined")
    && game.includes('const WaterBurstMotion =')
    // 2026-09-24: 左右の滑りを敵のいる側(--atk-side)へ寄せた。端の枠で画面の外へはみ出して消えて見えたため
    && game.includes('translate3d(calc(-44px + var(--atk-side) * 30px),-2px,0)')
    && game.includes('translate3d(calc(46px + var(--atk-side) * 30px),-8px,0)')],
  ['水弾は3発・着弾飛沫つき', waterShotCount === 3
    && game.includes('water-burst-motion__impact-core')
    && game.includes('water-burst-motion__impact-ring')],
  ['本番バトルでも専用水演出を描画', game.includes("isAnimating&&attackAnim.motion==='waterBurst'")
    && game.includes('<WaterBurstMotion')
    && game.includes("motion==='waterBurst'?WATER_BURST_MOTION_MS")],
  ['ヘルプに特性・固有効果と全発動条件', help.includes('勇者特性「氷海の支配者」') && help.includes('「絶氷の楔」が発動中（準備中を除く）かつ勇者モンと敵が同じ距離')],
  // 立ち絵は他のモンスターと同じ正方形・同じ余白へそろえる(import-monster-art.jsの出力)。
  // 元絵は縦長(1024x1536)のままだったため、丸いアイコンや一覧では上下が切れ、
  // ほかのモンスターと頭身がそろわなかった
  ['立ち絵は正方形にそろえた画像を使う', /const SNEGUROCHKA_IMG = "images\/monsters\/snegurochka\.png(\?v=[a-f0-9]{12})?"/.test(images)],
  ['一覧アイコンは立ち絵と同じ画像', /const SNEGUROCHKA_ICON = SNEGUROCHKA_IMG;/.test(images)],
  // 顔アイコンに立ち絵を流用すると、プロフィール選択などで全身が小さく縮んで見える
  ['顔アイコンは専用の顔クロップ', /const SNEGUROCHKA_FACE_ICON = "images\/monster-icons\/face\/snegurochka\.png(\?v=[a-f0-9]{12})?"/.test(images)
    && /SNEGUROCHKA: \[/.test(faceIcons)],
  // 染色もどきは7部位(2026-12-22 に3部位から増やした)。部位の数の控えと、配信マスクの両方が要る。無いと全身一括の1枠しか出ない
  ['染色もどきは7部位に分かれる', /\n  Snegurochka: Array\.from\(\{ length: 7 \}/.test(game) && /Snegurochka:SNEGUROCHKA_DYE_MASK/.test(game)],
];
const failed = checks.filter(([, ok]) => !ok);
for (const [name, ok] of checks) console.log(`${ok ? 'OK' : 'NG'}: ${name}`);
if (failed.length) process.exit(1);
