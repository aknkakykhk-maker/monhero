const TOOLS_DIR = require('path').join(__dirname, '..'); // tools/ 直下。分類フォルダから見た1つ上
// HOME放牧設定の0体・1体・5体保存、互換初期化、表示ライフサイクルを検証する。
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const { screenSource } = require(path.join(TOOLS_DIR, 'harness'));
const source = fs.readFileSync(path.join(TOOLS_DIR, '..', 'monster-hero', 'src', 'game-system.jsx'), 'utf8');
const prefix = source.slice(0, source.indexOf('// =====================================================================\n// AUDIO:'));
const context = { BREEDER_MARKET_ITEMS: [] /* 本体が読み込み時に push するため空で用意 */, React: { Component: class { setState() {} }, PureComponent: class { setState() {} }, createElement:()=>null, useState(){}, useEffect(){}, useCallback(){}, useMemo(){}, useRef(){} } };
vm.createContext(context);
vm.runInContext(`${prefix}\nglobalThis.__pasture={normalizeHomePastureIds};`, context);
const { normalizeHomePastureIds } = context.__pasture;
let failed=0;
const check=(name,ok)=>{console.log(`${ok?'OK':'NG'}: ${name}`);if(!ok)failed++;};
const owned=Array.from({length:7},(_,i)=>({id:`m${i+1}`,baseId:i===6?'missing':'Mocchi'}));
const valid=new Set(['Mocchi']);
check('0体を保存できる', normalizeHomePastureIds([],owned,valid).length===0);
check('旧セーブは現在の1体表示で初期化する', JSON.stringify(normalizeHomePastureIds(null,owned,valid))===JSON.stringify(['m1']));
check('5体を保存し6体目は除外する', JSON.stringify(normalizeHomePastureIds(['m1','m2','m3','m4','m5','m6'],owned,valid))===JSON.stringify(['m1','m2','m3','m4','m5']));
check('重複・未所持・不明な種を除外する', JSON.stringify(normalizeHomePastureIds(['m1','m1','gone','m7'],owned,valid))===JSON.stringify(['m1']));
// HOME は 69-screen-home.jsx へ切り出した。並びが本体より前になるので「gameState==='HOME' の
// あとに homePastureMasumons.map が出てくる」では見られない。本体の呼び出しと画面の中身の2段で見る
check('HOMEだけで歩行コンポーネントを生成する', (() => {
  // HOME は時刻で前の HOME(V1)と新しい HOME(V2)を切り替える(r1126-086 追記1)。描くのは HomeScreenV2(と V1)の中
  // 2026-12-22 公開の印 homeRefresh が入ったら、HomeScreenV2 は刷新版(HomeScreenRefresh)へ渡す。どちらの中でも生成すること
  const home = screenSource('HOME', 'HomeScreenV2');
  const refresh = (source.match(/(?:function HomeScreenRefresh\s*\(|const HomeScreenRefresh\s*=)[\s\S]*?homePastureMasumons\.map\([\s\S]{0,400}?HomeWalkingMasumon/) || [''])[0];
  return /gameState==='HOME'&&\(\s*<HomeScreen/.test(source)
    && /homePastureMasumons\.map\([\s\S]*HomeWalkingMasumon/.test(home)
    // 歩くマスモンを作っているのは HOME だけ(ほかの画面へ広がっていないこと)
    && (source.match(/<HomeWalkingMasumon/g) || []).length === 3 // 前の HOME(V1)・新しい HOME(V2)・刷新版に1つずつ
    && !!refresh;
})());
check('画面離脱と非表示でタイマーを破棄する', /return \(\) => \{ mountedRef\.current = false; clearMotionTimer\(\); document\.removeEventListener\('visibilitychange'/.test(source));
check('保存キーと選択上限を実装する', source.includes("storeSet('mh_home_pasture_ids',next,false)") && /prev\.length>=5 \? prev/.test(source));
check('個体の下位置をz-indexへ反映する', source.includes('zIndex:Math.round(motion.y)'));
// ★M/B管理の並びは managementLink(形, 素材, 絵, 正式な名前, 板の字, 一言, 押したとき) の木の板(2026-12-05 r1205-045)。
//   ボタンのJSXを直接書いていた頃の文字列では見つからないので、M/B管理の画面の頭から AUTO設定 までを見る
const managementList = (() => {
  const at = source.indexOf("{gameState==='MB_MANAGEMENT'&&");
  const end = source.indexOf("'AUTO設定'", at);
  return at >= 0 && end > at ? source.slice(at, end) : '';
})();
check('M/B管理で放牧設定をモンスター編成の後に表示する',
  managementList.includes("'モンスター編成'")
    && managementList.indexOf("'モンスター編成'") < managementList.indexOf('openPastureSettings'));
check('選択中の最大5体を上部から解除できる', source.includes('aria-label="選択中の放牧マスモン"') && source.includes('Array.from({length:5}') && source.includes('を放牧から外す'));
// ★3つがそろっていればよく、書く順番は決めていない(順番で見ていたころ、
//   絞り込みを先に出す書き方へ変えただけで落ちた)
const pastureScreen = (() => {
  const at = source.indexOf("gameState==='PASTURE_SETTINGS'&&(()=>{");
  if (at < 0) return '';
  const end = source.indexOf('{gameState===', at + 10);
  return source.slice(at, end > at ? end : at + 12000);
})();
check('放牧一覧で共通の並べ替え・表示設定・詳細を使う',
  ['renderMonsterSortFilterBar({singleType:true})', 'monsterEntryMatchesDisplayFlags', 'setMasuMonDetail']
    .every(needle => pastureScreen.includes(needle)));
check('転生星を画像下中央へ共通配置する', source.includes('.mh-rebirth-stars-overlay{position:absolute;left:0;right:0;bottom:1px}') && !source.includes('className="absolute -top-1 inset-x-0"'));
process.exit(failed?1:0);
