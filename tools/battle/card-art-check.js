#!/usr/bin/env node
// 行動カードの絵(2026-10-15 社長「バトルカードの変更も進めて」)の作りを見る。
//
//   node tools/battle/card-art-check.js
//
//   ① 種類ごとの枠の色: 攻撃=赤・距離撃=青・守り=緑・支援=紫・固有技=金(弱いガード=緑)
//   ② 技のマークと段階の札: 攻撃は BASE_ATK_EVOLUTION・守りは GUARD_EVOLUTION の何番目か、距離撃は間合いのメダル+RANGE_EVOLUTION の段階
//   ③ 絵は軽い形式(webp)で images/ui/(よく使う画面の画像=事前ダウンロード)に置き、原本より小さい
//   ④ 公開の印は真(2026-10-15 公開)。デバッグ設定に切り替えがあり、ゲームに入ったら1回読み込む
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..', '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

const battle = read('monster-hero/src/parts/71-screen-battle.jsx');
const slice = (a, b) => battle.slice(battle.indexOf(a), battle.indexOf(b));
const ctx = { RELEASE_FLAGS: { battleCardArt: false }, localStorage: { getItem: () => null, setItem() {}, removeItem() {} } };
vm.createContext(ctx);
vm.runInContext(read('monster-hero/data/skills.js').replace(/^const /gm, 'var '), ctx);
vm.runInContext(read('monster-hero/data/breeder.js').match(/const BATTLE_CARD_ART = Object\.freeze\(\{[\s\S]*?\n\}\);/)[0].replace('const ', 'var '), ctx);
vm.runInContext('var RANGE_LABELS = ["零","近","中","遠"];' + slice('const BATTLE_CARD_ART_DEBUG = ', '// バトルが始まる前に、枠とマークを読み込んでおく').replace(/^const /gm, 'var '), ctx);
const A = ctx.BATTLE_CARD_ART, of = ctx.battleCardArtOf;
const strip = (p) => (p || '').split('?')[0];

// ①②
const atk = (i) => of({ type: 'atk', ...ctx.BASE_ATK_EVOLUTION[i] });
check('① 攻撃は赤・段階ごとのマークと I〜IX', [0, 4, 8].every((i) => atk(i).frame === A.frames.red && strip(atk(i).mark).endsWith(`atk-${i + 1}.webp`) && atk(i).roman === ['I', 'V', 'IX'][[0, 4, 8].indexOf(i)]));
const gd = (i) => of({ type: 'guard', ...ctx.GUARD_EVOLUTION[i] });
check('① 守りは緑・段階ごとのマークと I〜IX', [0, 8].every((i) => gd(i).frame === A.frames.green && strip(gd(i).mark).endsWith(`guard-${i + 1}.webp`)) && gd(1).roman === 'II');
const rg = of({ type: 'range_atk', rangeIdx: 2, name: `中${ctx.RANGE_EVOLUTION[3].name}` });
check('① 距離撃は青・間合いのメダル(中)・段階は RANGE_EVOLUTION から(IV)', rg.frame === A.frames.blue && strip(rg.mark).endsWith('range-2.webp') && rg.roman === 'IV', JSON.stringify(rg));
const wg = of({ type: 'weak_guard', name: '弱ガード' }), un = of({ type: 'unique' }), bf = of({ type: 'buff' }), hl = of({ type: 'heal' });
check('① 弱いガードは緑(守りの1段目・札なし)・固有技は金(丸の型 gold・今のアイコン)・支援/回復は紫(今のアイコン)',
  wg.frame === A.frames.green && strip(wg.mark).endsWith('guard-1.webp') && wg.roman === '' && un.mark === null
  && bf.frame === A.frames.purple && un.frame === A.frames.gold && un.shape === 'gold' && atk(0).shape === 'std' && bf.mark === null && hl.frame === A.frames.purple);

// ③
const files = [...Object.values(A.frames), ...A.atk, ...A.guard, ...A.range, ...Object.values(A.plates || {}), ...Object.values(A.rules || {})].map(strip);
const missing = files.filter((f) => !fs.existsSync(path.join(root, 'monster-hero', f)));
check('③ 絵がすべて実在し、webp で images/ui/ に置いてある', missing.length === 0 && files.every((f) => /^images\/ui\/battle-cards\/.+\.webp$/.test(f)), missing.join(', '));
const total = files.reduce((n, f) => n + (fs.existsSync(path.join(root, 'monster-hero', f)) ? fs.statSync(path.join(root, 'monster-hero', f)).size : 0), 0);
check('③ 37枚(枠5・マーク22・名札5・飾り線5)の合計が 600KB 以下(原本のまま入れていない)', files.length === 37 && total <= 600 * 1024, `${Math.round(total / 1024)}KB`);
check('③ images/ui/ は事前ダウンロードのよく使う画面の画像に入る', /const ASSET_CORE_PREFIXES = \[[^\]]*'images\/ui\/'/.test(read('monster-hero/src/parts/25-asset-cache.jsx')));

// ⑤ 名札(2026-10-15)
const plateOf = (c) => of(c).plate && strip(of(c).plate);
check('⑤ 名札は枠と同じ色(攻撃=赤・距離撃=青・守り=緑・支援=紫・固有技=金)',
  plateOf({ type: 'atk', ...ctx.BASE_ATK_EVOLUTION[0] }).endsWith('plate-red.webp') && plateOf({ type: 'range_atk', rangeIdx: 0, name: `零${ctx.RANGE_EVOLUTION[0].name}` }).endsWith('plate-blue.webp')
  && plateOf({ type: 'guard', ...ctx.GUARD_EVOLUTION[0] }).endsWith('plate-green.webp') && plateOf({ type: 'buff' }).endsWith('plate-purple.webp') && plateOf({ type: 'unique' }).endsWith('plate-gold.webp'));
const htmlSrc = read('monster-hero/index.html');
check('⑤ 名札は9分割で真ん中だけ伸ばす(border-image)・金の名札は濃い字', /border-image-source: var\(--mh-plate\); border-image-slice: 11 27 fill;/.test(htmlSrc) && /\[data-card-plate="gold"\] \[data-card-name\] \{ color: #2e1802/.test(htmlSrc));
// ⑦ 文字の置き場(2026-10-15 社長「枠にかぶらないように」)。はみ出さないかは card-name-fit-browser-check.js が420件を置いて見る
check('⑦ 名前の欄は左右をカード幅の10%ずつ下げた置き場(中の面の宝石より内側)・大きさの基準・下に飾り線の場所 6px',
  /\[data-card-plate\] \[data-card-name\] \{[^}]*padding: 0 10cqw !important;[^}]*container-type: size;/.test(htmlSrc)
  && /\[data-card-plate\] \[data-card-name\]::after \{ content: ''; flex: none; width: 100%; height: var\(--mh-rule-h\); background: var\(--mh-name-rule, none\)/.test(htmlSrc));
check('⑦ 金の枠の置き場は、大きい丸の下の飾り(高さの約42.5%)より下', /\[data-card-art="gold"\] > \[data-decoration\] \+ div \{ top: calc\(43% \+ 1px\); \}/.test(htmlSrc));
check('⑦ 名前は全部同じ大きさ(1行6字ぶんが赤青緑紫の置き場に収まる大きさ。金も --mh-name-ratio で同じ)。6字ぶんを超える行の名前だけ小さく',
  /fontSize: `max\(5px, min\(calc\(\(100cqw \* var\(--mh-name-ratio, 1\) - 1\.5px\) \/ \$\{longest\.toFixed\(2\)\}\), calc\(\(100cqh - var\(--mh-rule-h, 6px\)\) \/ \$\{tall\}\)\)\)`/.test(battle)
  && /const longest = Math\.max\(BATTLE_CARD_NAME_PER_LINE, \.\.\.lines\.map\(battleCardNameUnits\)\);/.test(battle) && /const BATTLE_CARD_NAME_PER_LINE = 6;/.test(battle)
  && /\[data-card-plate="gold"\] \[data-card-name\] \{ padding: 0 6cqw !important; --mh-name-ratio: 0\.8919; \}/.test(htmlSrc)
  && /<span data-card-name-text style=\{battleCardNameFit\(c\.name\)\}>/.test(battle));
// ⑧ 手札の幅と高さ(2026-10-15 社長「カードが小さくなって見にくい」「移動するときにカードが潰れる」)
check('⑧ 絵のカードは見た目だけ拡大して、太い縁の外側を前の手札の外寸にそろえる(並び・押せる場所はそのまま)', /\[data-hand-card\]\[data-card-art\] \{ scale: 1\.126 1\.08; \}/.test(htmlSrc));
check('⑧ 運んでいる間は scale を外し、同じ拡大を transform の中で掛ける(指からずれない)', /\[data-hand-card\]\[data-card-art\]\[data-dragging-card\] \{ scale: none; \}/.test(htmlSrc) && /transform:cardArt\?'translate\(-50%,-50%\) rotate\(-3deg\) scale\(1\.2949,1\.242\)'/.test(battle));
check('⑧ 運んでいる間も、押した瞬間のカードの幅・高さのまま(潰れない)', /setDragState\(\{cardIndex:i, x:pt\.clientX, y:pt\.clientY, active:false, card:c, w:w0, h:h0\}\)/.test(battle)
  && /width:dragState\.w\?`\$\{dragState\.w\}px`:'72px',\.\.\.\(dragState\.h\?\{height:`\$\{dragState\.h\}px`\}:\{\}\)/.test(battle));
check('⑤ 名札・飾り線もバトル前に読み込む', /\.\.\.Object\.values\(BATTLE_CARD_ART\.plates \|\| \{\}\), \.\.\.Object\.values\(BATTLE_CARD_ART\.rules \|\| \{\}\)\]/.test(battle));
check('⑤ 飾り線は枠と同じ色(rule-赤/青/緑/紫/金)を --mh-name-rule で渡す', ['red', 'blue', 'green', 'purple', 'gold'].every((k) => strip(A.rules && A.rules[k]).endsWith(`rule-${k}.webp`)) && /'--mh-name-rule':`url\("\$\{cardArt\.rule\}"\)`/.test(battle));

// ⑥ 名前の折り返し(2026-10-15 社長「言葉の切れ目で折って」)。手札に出る名前を全部折ってみる
{
  const nameCtx = {};
  vm.createContext(nameCtx);
  vm.runInContext(slice('const BATTLE_CARD_NAME_PER_LINE', 'const BATTLE_CARD_ROMAN = Object.freeze(').replace(/^const /gm, 'var '), nameCtx);
  const ally = read('monster-hero/data/ally-monsters.js'), skills = read('monster-hero/data/skills.js'), breederSrc = read('monster-hero/data/breeder.js');
  const strs = (t) => [...t.matchAll(/"([^"]+)"|'([^']+)'/g)].map((m) => m[1] || m[2]);
  const names = new Set();
  const atkSrc = ally.slice(0, ally.indexOf('};', ally.indexOf('const HERO_ATK_NAMES')));
  for (const m of atkSrc.matchAll(/\[([^\]]*)\]/g)) strs(m[1]).forEach((x) => names.add(x));
  for (const m of ally.matchAll(/names:\s*\[([^\]]*)\]/g)) strs(m[1]).forEach((x) => names.add(x));
  const ge = skills.slice(skills.indexOf('const GUARD_EVOLUTION'), skills.indexOf('const RANGE_EVOLUTION'));
  for (const m of ge.matchAll(/name:"([^"]+)"/g)) names.add(m[1]);
  const re = skills.slice(skills.indexOf('const RANGE_EVOLUTION'), skills.indexOf('const TYPE_COLORS'));
  for (const m of re.matchAll(/name:"([^"]+)"/g)) ['零', '近', '中', '遠'].forEach((l) => names.add(l + m[1]));
  const be = breederSrc.slice(breederSrc.indexOf('const BREEDER_EVO_NAMES'), breederSrc.indexOf('};', breederSrc.indexOf('const BREEDER_EVO_NAMES')));
  for (const m of be.matchAll(/"([^"]+)"/g)) names.add(m[1]);
  const all = [...names].map((n) => [n, nameCtx.battleCardNameLines(n)]);
  const badHead = all.filter(([, l]) => l.slice(1).some((x) => nameCtx.BATTLE_CARD_NO_BREAK_BEFORE.test(x)));
  // 2026-10-15 社長「長い名前だけ3行を許す」: 1行に入る名前(6字ぶんまで)は1行、入らない名前は言葉の切れ目で2行、2行に入らない名前だけ3行
  const unitsOf = (t) => [...t].reduce((n, ch) => n + (/[\x20-\x7e]/.test(ch) ? 0.62 : 1), 0);
  const over = all.filter(([, l]) => l.some((x) => unitsOf(x) > 6));
  check('⑥ 1行6字ぶんを超える行は、言葉を割れない数件だけ(その名前だけ字を小さくする)', over.length <= 3, over.map(([n, l]) => l.join('/')).join(' '));
  check('⑥ 手札に出る名前を全部折れる(小さい字・長音で行が始まらない)', all.length > 300 && badHead.length === 0, `${all.length}件 ${badHead.slice(0, 3).map(([n, l]) => l.join('/')).join(' ')}`);
  const four = all.filter(([, l]) => l.length > 3);
  check('⑥ どの名前も3行まで', four.length === 0, four.slice(0, 3).map(([n, l]) => l.join('/')).join(' '));
  const foldedShort = all.filter(([n, l]) => l.length > 1 && unitsOf(n) <= 6);
  check('⑥ 1行に入る名前(6字ぶんまで)は1行のまま', foldedShort.length === 0, foldedShort.slice(0, 3).map(([n, l]) => l.join('/')).join(' '));
  const want = { 'ニコラオの力': 'ニコラオの力', 'ライトニング': 'ライトニング', 'ぞうさん頭突き': 'ぞうさん/頭突き', 'メロメロハート': 'メロメロ/ハート', 'ディープキッス': 'ディープ/キッス',
    'ドリルコンビネーション': 'ドリル/コンビ/ネーション', 'スターバースト・ストリーム': 'スター/バースト・/ストリーム', 'ナイトメアらっきょうボム': 'ナイトメア/らっきょう/ボム', 'ムーンサルトメロディー': 'ムーンサルト/メロディー' };
  const miss = Object.entries(want).filter(([n, w]) => nameCtx.battleCardNameLines(n).join('/') !== w);
  check('⑥ 1行に入る名前は折らず、入らない名前は言葉の切れ目で折る', miss.length === 0, miss.map(([n]) => `${n}→${nameCtx.battleCardNameLines(n).join('/')}`).join(' '));
  console.log(`   1行 ${all.filter(([, l]) => l.length === 1).length}件・2行 ${all.filter(([, l]) => l.length === 2).length}件・3行 ${all.filter(([, l]) => l.length === 3).length}件`);
  if (process.env.CARD_NAME_LIST) fs.writeFileSync(process.env.CARD_NAME_LIST, all.map(([n, l]) => `${n}\t${l.join(' / ')}`).join('\n') + '\n');
}

// ④
check('④ 公開の印 battleCardArt は真(2026-10-15 社長「このまま公開する」)', /\n  battleCardArt: true,/.test(read('monster-hero/src/parts/17-release-changelog-login-missions.jsx')));
const app = read('monster-hero/src/parts/60-app.jsx');
check('④ デバッグ設定に切り替えがある', /data-battle-card-art-toggle aria-pressed=\{battleCardArtDebug\} onClick=\{\(\)=>setBattleCardArtDebug\(BATTLE_CARD_ART_DEBUG\.set\(!battleCardArtDebug\)\)\}/.test(app));
check('④ ゲームに入ったら(バトルの前に)絵を読み込む', /if \(bootPhase === 'GAME' && battleCardArtOn\(\)\) preloadBattleCardArt\(\);/.test(app));
// ⑨ 行動カードの見た目の選択(2026-10-16 社長「前のカードも選べる」)
{
  const lookCtx = { RELEASE_FLAGS: { battleCardArt: true }, localStorage: { store: {}, getItem(k) { return this.store[k] ?? null; }, setItem(k, v) { this.store[k] = String(v); }, removeItem(k) { delete this.store[k]; } } };
  vm.createContext(lookCtx);
  vm.runInContext(slice('const BATTLE_CARD_ART_DEBUG = ', 'const battleCardNameClass').replace(/^const /gm, 'var '), lookCtx);
  const on1 = lookCtx.battleCardArtOn();
  lookCtx.BATTLE_CARD_LOOK.set('classic');
  const on2 = lookCtx.battleCardArtOn(), saved = lookCtx.localStorage.store.mh_battle_card_look_v1;
  check('⑨ 既定は新しいカードの絵・「前のカード」を選ぶと絵を出さない・新しいキー mh_battle_card_look_v1 に保存', on1 === true && on2 === false && saved === 'classic');
  check('⑨ 保存値が無い・壊れているときは既定(新しいカードの絵)', lookCtx.normalizeBattleCardLook(null) === 'art' && lookCtx.normalizeBattleCardLook('xyz') === 'art' && lookCtx.normalizeBattleCardLook('classic') === 'classic');
  const settings = read('monster-hero/src/parts/51-screen-settings.jsx');
  check('⑨ 設定 → バトル設定に「行動カードの見た目」の切り替えがある', /data-battle-card-look-setting/.test(settings) && /onChange=\{id => setBattleCardLook\(BATTLE_CARD_LOOK\.set\(id\)\)\}/.test(settings) && /'data-battle-card-look': o\.id/.test(settings));
}
check('④ 手札は公開の印かデバッグの切り替えのときだけ絵にする(タクティクスの新しい手札)', /const cardArt=tacticsNewLayout&&battleCardArtOn\(\)\?battleCardArtOf\(c\):null;/.test(battle));

console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
process.exit(failed ? 1 : 0);
