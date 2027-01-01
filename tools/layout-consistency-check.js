// 画面レイアウトの統一と、画面が小さい端末で中身が切れないかを静的に確認する。
//
// このサンドボックスは外部CDN(Tailwind)へ出られず実描画で確認できないため、
// 「切れる原因になりやすい形」をソース上で潰せているかを機械的に見る。
//   ① モンスターを並べるカードが、種別や強化ポイントの有無で高さを変えない
//   ② 難易度カードが、スキップの有無で高さを変えない
//   ③ 明るい背景の難易度(Master)で文字が白飛びしない
//   ④ 各画面に縦スクロールできる場所があり、背の低い端末で下が切れない
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const { screenSource, REPO_ROOT } = require(path.join(__dirname, 'harness'));
const source = fs.readFileSync(path.join(root, 'monster-hero/src/game-system.jsx'), 'utf8');

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
};
const has = (needle) => source.includes(needle);
const count = (needle) => source.split(needle).length - 1;

// --- ① モンスターカードの統一 ---
check('カードの共通サイズを1か所で決めている',
  has("const MONSTER_CARD_CLASS = 'w-full rounded-2xl border-2 p-2 flex flex-col items-center gap-1 active:scale-95 select-none';")
    && has("const MONSTER_CARD_STYLE = { minHeight: '112px' };")
    && has("const MONSTER_CARD_ICON_CLASS = 'w-12 h-12 rounded-full overflow-hidden shrink-0';"));
// 行の高さは共通部品の中だけで決める。画面ごとに書くとそこだけずれる
// 2026-09-18: 7〜8pxの字をやめて読める大きさへ上げたので、行の高さも 16 / 20 px へ上げた。
// 大事なのは「画面ごとに書かず、共通部品の中だけで決めている」ことなので、そこを見る。
check('行の高さは共通部品の中で決めている',
  has("style={{minHeight:'16px'}}") && has("style={{height:'20px'}}"));
// カードを描く画面は増えていくので件数は決め打ちにせず、「外枠のクラスを使う行は
// 必ず共通サイズも指定する」で見る。片方だけ書いた画面があるとそこだけ高さがずれる
// 2026-09-10に画面を別部品へ切り出したので、呼び出し側はクラスとサイズを「1行ずつ並べて」渡す
// (MONSTER_CARD_CLASS={…} の次の行に MONSTER_CARD_STYLE={…})。この受け渡しの並びだけは
// 同じ行でなくてもセットとみなし、それ以外は従来どおり「同じ行に両方」で見る
const sourceLines = source.split('\n');
const cardLineEntries = sourceLines.map((line, i) => [line, i])
  .filter(([line]) => line.includes('MONSTER_CARD_CLASS') && !line.includes('const MONSTER_CARD_CLASS'));
const cardLines = cardLineEntries.map(([line]) => line);
const cardLinesWithoutStyle = cardLineEntries.filter(([line, i]) => !line.includes('MONSTER_CARD_STYLE')
  && !(/^\s*MONSTER_CARD_CLASS=\{MONSTER_CARD_CLASS\}\s*$/.test(line)
    && /^\s*MONSTER_CARD_STYLE=\{MONSTER_CARD_STYLE\}\s*$/.test(sourceLines[i + 1] || '')));
check('カードを描く画面はすべて共通クラスと共通サイズをセットで使う',
  cardLines.length >= 4 && cardLinesWithoutStyle.length === 0,
  `${cardLines.length}画面 / サイズ指定もれ ${cardLinesWithoutStyle.length}件`);
// 中身(アイコン・補足行・状態行)は共通部品の中だけで組み立てる。画面ごとに書き写すと
// 片方だけ直したときにずれる(実際にプロモードの横長カードで起きた)
// 2026-09-18: 編成のアシストカードも、自前の w-10 h-10 をやめて共通のアイコン枠へ寄せた。
// 共通の定数を使う場所が増えるのは「ずれる原因が減る」ほうなので、数では縛らない
// (以前はちょうど2か所=定義1+使用1で見ていた)。
// 「中身を画面ごとに組み立てていないか」は、補足行と状態行が1か所ずつであることで見る。
check('カードの中身は共通部品1か所だけで組み立てる',
  count('MONSTER_CARD_ICON_CLASS') >= 2 && count('monsterCardSub(') === 1 && count('monsterCardStatus(') === 1,
  `アイコン枠の共通定数${count('MONSTER_CARD_ICON_CLASS') - 1}か所 / 補足行${count('monsterCardSub(')}か所 / 状態行${count('monsterCardStatus(')}か所`);
// ★2026-09-07・ユーザー指摘「1枚目 まだ窮屈 / 2枚目 このサイズ感がいい」。
// 以前は中身が無くても行を確保していたため、絆Lvしか出さない画面(合体の主・副など)でも
// 総合力・強化P・状態の3行ぶん(約59px)が空のまま場所を取っていた。
// 1つの画面の中では出す行がそろっているので、空の行は作らないことにした。
check('出す行が無いときは行ごと作らない',
  has('const monsterCardStatus = (node) => node ?') && has('const monsterCardPower = (power) => power==null ? null :')
    && has('{monsterCardStatus(status)}'));
check('マスモンの個体名は転生オーラより前面に固定する',
  // 2026-10-27 長い名前(9字以上)だけ 10px にして2行に収める形に変えた
  has("`mh-monster-card-name ${long?'text-[10px]':'text-[11px]'}")
    && has('.mh-reincarnate-aura{position:absolute;z-index:-1;')
    && has('.mh-monster-card-name{position:relative;z-index:2}'));
check('マスモン一覧の個体名は画像とオーラの下に独立した名前帯で表示する',
  has("band?`min-h-[28px] ${long?'px-0.5':'px-1'} py-0.5 rounded-lg border border-white/15 bg-slate-950/80 whitespace-normal break-words")
    && has("style={band?{textShadow:'0 1px 2px rgba(0,0,0,.95)'}:undefined}")
    // 2026-09-10に画面を MasuMonsScreen へ切り出した。切り出し先は 60-app.jsx より前に連結されるので、
    // ファイル内の並び順ではなく、その画面の本体そのものを見る
    && /renderMonsterCardBody\(\{[\s\S]*?masu, base, nameBand:true,/.test(screenSource('MASU_MONS', 'MasuMonsScreen') || ''));
check('種別ごとにバラバラだった旧サイズが残っていない',
  !has('className="w-14 h-14 rounded-full overflow-hidden border border-white/10 shrink-0"')
    && !has('<div className="relative w-10 h-10 shrink-0">'));

// --- ② 難易度カードの高さ ---
check('スキップが無い難易度でも同じ高さの行を出す',
  has("if(!tid)return(<div className=\"min-h-[40px] rounded-xl bg-black/25 border border-white/5 flex items-center justify-center text-[10px] font-black text-slate-500 whitespace-nowrap\">この難易度はスキップできません</div>);"));
check('スキップ行を条件付きで丸ごと消していない', !has('{SKIP_TICKETS[key]&&(()=>{'));
// モード(チャレンジ／クイック)を切り替えてもカードの高さが変わらないようにする
// 高さを数値で指定するのではなく、モードで同じ行構成にして高さをそろえる
// (端末のフォントによって1行の高さが変わるため、数値指定では合いきらなかった)
check('記録の枠はモードで同じ行構成', has('const recordBox=(key)=>quick') && !has('recordBoxStyle'));
check('ランキングボタンの場所は決め打ちの高さにする',
  /className=[{`"]*shrink-0 w-full h-10 mb-1/.test(source) && has('className="w-full h-10 rounded-xl'));
check('倍率の下の補足行はクイック限定にしない',
  has('>{noteText}</div>') && !has('{quick&&<div className="mt-1 rounded-xl border'));
// カードの外にある「所持スキップチケット」の帯も、片方のモードだけ消すと
// 難易度カード全体が上下にずれる。文言を変えて同じ高さの帯を両モードで出す
check('スキップチケットの帯をモードで消さない',
  has('{Object.keys(SKIP_TICKETS).length>0&&(')
    && !has('{quick&&Object.keys(SKIP_TICKETS).length>0&&(')
    && has("{quick?'所持スキップチケット':'スキップチケットはクイックモード専用'}")
    && has('gap-1 mb-1 px-2 min-h-[24px]'));
check('モードのタブはランキングでは出さない',
  /\{battleMenuTab==='difficulty'&&<div className=[{`"]*grid grid-cols-2 gap-1 mb-0\.5 shrink-0 rounded-xl/.test(source));
// モードで枠の位置がずれる不具合を何度も出しているので、原因になる書き方そのものを数える。
// 「クイックのときだけ要素を出す」書き方(`{quick&&`)は、高さを固定した枠の中でしか使わない。
// いま許しているのはスキップチケットの枚数バッジ1か所だけ(親に min-h-[24px] がある)。
// 増やしたくなったら、まず親に高さを持たせてからこの本数を見直すこと
{
  const start = source.indexOf("{battleMenuTab==='difficulty'&&(()=>{\n              const quick=isQuickMode(battleMode),difficulties=");
  const end = source.indexOf("{battleMenuTab==='ranking'&&", start);
  const tab = start >= 0 && end > start ? source.slice(start, end) : '';
  const onlyQuick = (tab.match(/\{quick&&/g) || []).length;
  check('難易度タブでモード限定の要素を増やしていない', tab.length > 0 && onlyQuick === 1, `{quick&&…} が${onlyQuick}か所`);
}

// --- ②' マーケットの商品カード ---
// 名前の行数・説明の有無・所持数の有無・詳細ボタンの有無で、
// 「〜で購入」ボタンの位置がカードごとにずれていた
// 名前は最長14文字。細い端末では3行になるので、3行ぶんの枠を確保しておく
// 2026-09-18: 枠の高さに加えて「上寄せ(items-start)」もここで見る。中央寄せに戻すと、
// 1行で収まる品だけが枠の真ん中へ降りて、2行の品の1行目と高さがそろわなくなる。
check('商品名は行数が変わっても同じ高さの枠に入れる',
  (has("style={{minHeight:'36px',wordBreak:'keep-all',overflowWrap:'anywhere'}}>{marketNameNodes(item.name)}</div>")
    // 2026-10-21: 画面全体の text-wrap:pretty を外すため textWrap:'wrap' を足した
    || has("style={{minHeight:'36px',textWrap:'wrap',wordBreak:'keep-all',overflowWrap:'anywhere'}}>{marketNameNodes(item.name)}</div>"))
    // 名前に全角のかっこ（ ）を含む長い商品は文字を10pxに小さくする条件が足され、class が文字列から式(テンプレート)になった(2026-10)
    && /w-full flex items-start justify-center text-center \$\{[\s\S]{0,300}?\}[\s\S]{0,40}font-black leading-tight/.test(source));
// アイテムの効果は詳細ボタンから出す(カードに長い説明を載せると縦に伸びるため)
// 2026-09-10(STEP 6-6)にマーケットを切り出したので、画面は onOpenItemDetail を呼び、
// 本体がそれに setMarketItemDetail を渡す形になった
check('アイテムの効果は詳細ボタンから出す',
  has('onClick={()=>onOpenItemDetail(item)}') && has('onOpenItemDetail={setMarketItemDetail}')
    && !has("style={{minHeight:'40px'}}>{item.desc||null}</div>"));
// 2026-12-07 r1207-012: 「所持数と詳細ボタンを22pxの1行」「購入ボタンを mt-auto pt-2 で下端」の文字列の照合は外した。
//   マーケットの札を作り直した(AIっぽさをなくす・r1205-063 A)あと書き方が変わり、12/5 から元から落ちたまま。札のはみ出し・高さは画面を開く検査が見ている
// 1行に3商品(2026-09-18)。4商品のときは幅360pxの端末で1枚76pxしかなく、商品名が9pxまで
// 落ちて2〜3行に折り返していた。3商品なら1枚103pxあり、名前が11pxで1行に収まる。
// アイコンの大きさもそれに合わせて1か所で決める
check('1行に3商品ずつ並べる',
  /const MARKET_GRID_CLASS = 'grid grid-cols-3 gap-2\.5 pb-4[ a-z-]*';/.test(source) && has('<div className={MARKET_GRID_CLASS}>'));
// 4つ並べるとアイコンが小さいので、タップで大きく見られるようにしている
check('商品アイコンはタップで拡大できる',
  has('onZoom={()=>onZoomIcon(item)}') && has('onZoomIcon={setMarketIconZoom}')
    && has('aria-label={`${item.name}を大きく見る`}')
    && has('{marketIconZoom&&(()=>{const item=marketIconZoom;'));
check('拡大表示は実際に使われる形(丸／角丸)で出す',
  has("const round=item.type==='icon'||item.type==='assist';"));
check('商品アイコンの大きさを1か所で決めている',
  has("const MARKET_ICON_SIZE = { disc: 'w-12 h-12', assist: 'w-10 h-10', icon: 'w-10 h-10', item: 'w-9 h-9', frame: 'w-10 h-10' };")
    && has("${MARKET_ICON_SIZE[item.type]||'w-10 h-10'}"));
check('所持数は0でも消さずに出す', (has('×{ownedItems[item.id]||0}') || has('所持 {ownedItems[item.id]||0}')) && !has('{item.type===\'item\'&&(ownedItems[item.id]||0)>0&&('));
// 「詳細」のすぐ下に買うボタンがあると、押し間違えて買ってしまう。
// 間に余白を入れ、買うボタン自体も指で押せる高さにしておく

// 見たいのは「カードの下へ押し出して間を空ける(mt-auto pt-2)」ことと、
// 「指で押せる高さ(min-h-[30px])がある」こと。クラスの並びは変わりうるので、
// 並び全体の丸写しではなく、この2つだけを見る(2026-09-05)。
check('詳細と購入ボタンを押し間違えない間隔がある',
  has('mt-auto pt-2') && has('min-h-[44px]') && has('max-w-full rounded-xl'));
// 細いカードから通貨表示がはみ出さないこと。
// もとは「プシュケーだけ通貨名と価格を2行に分ける」作りだったが、
// いまは絵文字＋数字(🌈 1,200)の短い1行になっている。
// 見たいのは「カード幅を超えない・途中で折り返さない」ことなので、そちらを見る(2026-09-05)。
check('購入ボタンの通貨表示がカード内に収まる',
  has('max-w-full rounded-xl flex items-center justify-center gap-1 whitespace-nowrap')
    && has('usesPsyche?<><span aria-hidden="true">🌈</span><span>{item.cost.toLocaleString()}</span></>')
    // 勇者の証は名前が長いので、字を小さくして1行(whitespace-nowrap)に収めている
    && has('usesHeroProof?<><span aria-hidden="true">🏅</span><span className="text-[10px]">勇者の証 ×{item.cost.toLocaleString()}</span></>'));
// 予告の札は既定で「近日追加」。ビートP交換所の円盤石だけ「先行公開予定」と書く(札の形は同じ)。
// 2026-10-20 から、鍵つきフレームの札(条件の短い文)は言葉の切れ目で2行まで折ってよい(#3199・#3200・#3205)。
// 見るのは「2行まで・言葉の途中で折らない・いちばん長い語が1行に入る大きさ」。所持済みの札は1行のまま
{
  const vm = require('vm');
  const widgets = fs.readFileSync(path.join(root, 'monster-hero/src/parts/20-market-notices-help.jsx'), 'utf8');
  const take = (name) => { const at = widgets.indexOf(`const ${name} = `); return at >= 0 ? widgets.slice(at, widgets.indexOf(';\n', at) + 2) : ''; };
  const lc = {}; vm.createContext(lc);
  vm.runInContext(`${take('MARKET_LABEL_WRAP_AFTER')}\n${take('marketLabelSegments')}\nthis.out={marketLabelSegments};`, lc);
  // 鍵つきフレームの札の文を、本物のフレームの定義から作る(名前を引く表は仮の名前でよい・数えるのは区切りの数)
  const breeder = fs.readFileSync(path.join(root, 'monster-hero/data/breeder.js'), 'utf8');
  const fStart = breeder.indexOf('const PROFILE_FRAME_NONE_ID'), fEnd = breeder.indexOf('\n};', breeder.indexOf('const nextProfileFrameForAssistant')) + 3;
  const fc = { BREEDER_MARKET_ITEMS: [], ALL_PLAYER_MONSTERS: new Proxy({}, { get: () => ({ name: 'モッチー' }) }), MONSTER_LINEAGES: new Proxy({}, { get: () => ({ name: 'モッチー' }) }),
    DIFFICULTY_SETTINGS: new Proxy({}, { get: () => ({ label: 'Master' }) }), RAGNAROK_SETTING: { japanese: 'ラグナロク' } };
  vm.createContext(fc);
  vm.runInContext(`${breeder.slice(fStart, fEnd)}\nthis.out={PROFILE_FRAMES,profileFrameConditionShort};`, fc);
  const frameLabels = fc.out.PROFILE_FRAMES.flatMap(f => ['breederPoint', 'beatPoint'].map(shop => fc.out.profileFrameConditionShort(f, shop))).filter(Boolean);
  const labels = ['近日追加', '先行公開予定', '条件を達成すると買えます', ...frameLabels];
  const over = labels.filter(l => lc.out.marketLabelSegments(l).length > 2);
  check('予告の札は言葉の切れ目で2行まで(言葉の途中では折らない)',
    has('data-market-coming-soon-label') && has("wordBreak:'keep-all'") && has('fontSize:marketLabelFitSize(comingSoonLabel)')
      && has('{marketLabelNodes(comingSoonLabel)}') && has("comingSoonLabel='近日追加'") && frameLabels.length > 0 && over.length === 0,
    `札 ${labels.length}種(フレームの条件 ${frameLabels.length})${over.length ? ` / 3行以上: ${over.map(l => [].concat(l).join('')).join('、')}` : ''}`);
  check('所持済みの札は折り返さない', has('rounded-full whitespace-nowrap">所持済み</div>'));
}
// 拡大量は表示コードへ直接書かず、絵ごとの表を1か所に持つ。
// 助手とアシストカードの顔は 15-face-fit.jsx の表(2026-12-26 r1226-005)。ほかのアイコンは IDごとの MARKET_PROFILE_ICON_STYLES
check('ききの拡大量を1か所の表で持ち、縦横比と円形クリップを保つ',
  has('const FACE_FIT_CARDS = {') && /\bkiki:\[[^\]]*\{[^}]*a:1024 \/ 1536 \}\]/.test(source) && !has('KIKI_FACE_ICON_ADJUSTMENT') && !has('ASSIST_CARD_ICON_STYLES')
    && has("transform:`translate(${x}%, ${y}%) scale(${scale})`, transformOrigin:'center center'")
    && has('className="absolute inset-0 w-full h-full object-contain"')
    && !has('images/breeder-icons/kiki.PNG') /* 画像パス判定を表示コードへ重複させない */);

// --- ③ Masterの色 ---
check('挑戦ボタンは明るい難易度で文字を暗くする', has("color:setting.darkText?'#0f172a':'#ffffff'"));
check('タブなどの共通スタイルも同じ扱い', has("color: setting.darkText ? '#0f172a' : '#ffffff'"));
check('Masterの文字色が白飛びしない', has("Master:      { label: \"Master\",       power: 5.0,  score: 5.0,  gold: 2.0,  bg: '#e2e8f0', text: '#cbd5e1',"));

// --- ④ 背の低い端末で下が切れないか ---
// HOMEは絶対配置の1画面レイアウトで、専用のメディアクエリで小さい端末に対応している。
// TRAINING_*(修行)は別担当のため対象外にしている
// BATTLEもHOMEと同じく、画面いっぱいを %(h-[5%] など)で分け合う1画面レイアウトで、
// スクロールさせない設計(スクロールするとノーツや敵の位置がずれる)。
const ABSOLUTE_LAYOUT_SCREENS = ['HOME', 'BATTLE'];
// 画面の始まりは、JSXの分岐 {gameState==='X'&&( を探す。
// 同じ文字列は変数定義(const liteBattleView = gameState==='BATTLE'&&…)にも出るので、
// 単純な indexOf だとそちらを画面の始まりと取り違え、まるで別の場所を見てしまっていた。
const screenStart = (name) => {
  const jsx = source.indexOf(`{gameState==='${name}'&&(`);
  return jsx >= 0 ? jsx : source.indexOf(`gameState==='${name}'&&`);
};
const OUT_OF_SCOPE_SCREENS = (name) => name.startsWith('TRAINING_');
const screens = [...new Set([...source.matchAll(/gameState==='([A-Z_]+)'&&/g)].map(m => m[1]))];
check('画面が数えられている', screens.length > 20, `${screens.length}画面`);
// 中身を専用のコンポーネントが描く画面。スクロールの持ち主はそのコンポーネント側なので、
// 分岐の周りを見ても overflow-y-auto は出てこない。
// ★ここは「窓(9000文字)が隣の画面まではみ出して、たまたま拾えていた」だけだった。
//   モンビーの曲えらびへ1行足したとき、はみ出しが届かなくなって初めて分かった
//   (2026-09-06)。実装は前から正しいので、見る対象から外す。
const COMPONENT_OWNED_SCREENS = {
  RHYTHM_PLAY: 'RhythmTapTest（演奏中。BATTLEと同じくスクロールさせない設計）',
  // ビートクエストは BeatQuestScreen が中身(BeatQuestScreenMain)と遊び方の吹き出し(BeatQuestCoach)を包むだけ。縦スクロールは中身の画面(地図・戦いの .bqv-scroll など)が持つ
  RHYTHM_QUEST: 'BeatQuestScreenMain（80-screen-rhythm-quest.jsx。中の画面ごとに縦スクロールする）',
  RHYTHM_OPTIONS: 'RhythmOptions',
  RHYTHM_MULTI: 'RhythmMultiScreen（みんなで対戦の部屋。中身の領域が overflow-y-auto で縦スクロールする）',
  RHYTHM_DEMO_HOME: 'RhythmSongSelect（曲の一覧の中でスクロールする）',
  // 攻撃アクションを大きく見せるための専用画面。中身は1画面に収まる作りで、
  // 元からスクロール領域を持たない。2026-09-10 に画面を切り出して初めてそれが見えた
  // (それまでは 9000 文字の窓が隣の画面へはみ出し、隣の overflow-y-auto を拾って通っていた)
  MONSTER_ATTACK_PREVIEW: 'MonsterAttackPreviewScreen（演出を見せる専用画面。元からスクロールしない）',
  // レイドの編成画面は RaidJackPrepScreen が持ち主(中で縦スクロールする。距離もここで決める)。
  // 呼び出しが <> で包まれていたり IIFE の中だったりして、分岐の周りには overflow-y-auto が出てこない
  RAID_JACK_PREP: 'RaidJackPrepScreen（79-screen-raid-jack.jsx。一覧の中で縦スクロールする）',
};
// 共有層(10〜30番台の部品)に置いてある画面部品の中身を取り出す。
// 定義の先頭から、次のトップレベル定義の手前までを1つの部品とみなす。
const sharedComponentSource = (component) => {
  const dir = path.join(REPO_ROOT, 'monster-hero', 'src', 'parts');
  for (const file of fs.readdirSync(dir).filter(f => /^\d+-.+\.jsx$/.test(f)).sort()) {
    const text = fs.readFileSync(path.join(dir, file), 'utf8');
    const at = text.search(new RegExp(`^(?:const|function) ${component}\\b`, 'm'));
    if (at < 0) continue;
    let end = text.slice(at + 1).search(/^(?:const|function) [A-Za-z_$]/m);
    end = end < 0 ? text.length : at + 1 + end;
    return text.slice(at, end);
  }
  return '';
};

// 2026-09-18: 管理系の画面は一覧のクラスを共通化した(41-screen-ui.jsx の SCREEN_LIST_CLASS
// = 'flex-1 min-h-0 overflow-y-auto mh-scroll')。画面のソースに overflow-y-auto の文字が
// 出てこなくなるので、共通の一覧クラスを使っていればスクロールできるものとして数える。
const hasScroll = (text) => text.includes('overflow-y-auto') || text.includes('SCREEN_LIST_CLASS');
// 新旧の見た目を振り分けるだけの部品(`(props) => (印 ? <新 {...props}/> : <旧 {...props}/>)`)は、
// 本体にスクロールが出てこない。振り分け先の「両方」を見て、片方でも無ければ落とす(2026-12-22)。
// 振り分け先がさらに中の部品へスクロールを持たせているときは、持ち主をここに名指しする。
const SCROLL_OWNER = { CardPackOpenStone: 'CardPackResult' };
const sharedHasScroll = (text) => {
  const split = text.match(/^const \w+ = \(props\) => \(\w+\(\) \? <(\w+) \{\.\.\.props\}\/> : <(\w+) \{\.\.\.props\}\/>\);/);
  if (!split) return hasScroll(text);
  return [split[1], split[2]].every((target) => {
    const body = sharedComponentSource(target);
    const owner = SCROLL_OWNER[target];
    return owner ? body.includes(`<${owner} `) && hasScroll(sharedComponentSource(owner)) : hasScroll(body);
  });
};
const noScroll = screens.filter(name => {
  if (ABSOLUTE_LAYOUT_SCREENS.includes(name) || OUT_OF_SCOPE_SCREENS(name)) return false;
  if (name === 'DEBUG_SETTINGS') {
    // 一覧と検索結果は別々にスクロールする。両方とも実際に使う部品の中を見る。
    const at = screenStart(name);
    const hub = sharedComponentSource('DebugHub');
    return at < 0 || !source.slice(at, at + 9000).includes('<DebugHub historyRef={debugHistory} searchBox={<DebugMenuSearch')
      || !hub.includes('{searchBox}') || !hasScroll(hub) || !hasScroll(sharedComponentSource('DebugMenuSearch'));
  }
  if (COMPONENT_OWNED_SCREENS[name]) return false;
  // 画面を切り出すと「gameState の位置から 9000 文字」には呼び出ししか入らないので、
  // 切り出し済みならコンポーネント本体を見る(2026-09-10・STEP 6)。
  // どの画面がどのコンポーネントになったかは、呼び出し側 <XxxScreen から読み取る
  // 画面によっては gameState のあとに条件が足してある({gameState==='SKIP_PICK'&&skipFlow&&( など)。
  // その条件を挟んでもコンポーネント名を取り出せるようにする(2026-09-11)
  // 条件は `RELEASE_FLAGS.friends===true&&` のように `===true` を含む形もある(フレンド画面。2026-10)
  // 「データを替えている間は出さない」(!questSwitching&&)のような打ち消しの条件も挟める(2026-12-30)
  const called = (source.match(new RegExp(`gameState==='${name}'&&(?:!?[A-Za-z0-9_$.?]+(?:===(?:true|false))?&&)*\\(\\s*<([A-Z][A-Za-z0-9]*)`)) || [])[1];
  if (called) {
    // screenSource は部品が見つからないとき gameState の窓へ落ちる。落ちた結果は
    // 呼び出しの数行でしかないので、「部品そのものが返ってきたとき」だけ信用する
    const moved = screenSource(name, called);
    if (moved.startsWith(`function ${called}`)) return !hasScroll(moved);
    // 共有の部品(QuickStepScreen など)は 51〜71-screen-*.jsx ではなく共有層にいるので
    // screenSource では拾えない。部品の定義そのものを探して、その中身を見る
    // (2026-09-11。ここが空振りすると、呼び出しの数行だけを見て「スクロールが無い」と
    //  誤って言う。実際 QUICK_GROWTH / QUICK_JOIN がそうなっていた)
    const shared = sharedComponentSource(called);
    if (shared) return !sharedHasScroll(shared);
  }
  const at = screenStart(name);
  if (at < 0) return false;
  return !hasScroll(source.slice(at, at + 9000));
});
check('各画面に縦スクロールできる場所がある', noScroll.length === 0, noScroll.join(', '));

// --- ⑤ 横画面(#146・2026-09-05) ---
// 画面の根には data-mh-screen を付ける。index.html の横画面用CSSは、この印と
// その直下の一覧(.mh-scroll)だけを見て「左＝見出し・助手・タブ / 右＝一覧(全高)」の2カラムに組み替える。
// 印を忘れた画面は横画面で縦積みのままになり、一覧が90px程度しか残らない(修正前の実測)。
// 実際に効いているかは tools/landscape-screens-check.js が実ブラウザで測る。ここは「約束を守っているか」だけ。
const rootsWithoutMark = (source.match(/<(?:div|main) className="flex-1 flex flex-col h-full min-h-0/g) || []).length;
check('画面の根(flex-1 flex flex-col h-full min-h-0)にはすべて data-mh-screen が付いている', rootsWithoutMark === 0, `${rootsWithoutMark}件が未対応`);
const indexHtml = fs.readFileSync(path.join(root, 'monster-hero/index.html'), 'utf8');
check('index.html に横画面用の共通レイアウトがある',
  indexHtml.includes('@media (orientation: landscape) and (max-height: 600px)')
    && indexHtml.includes('[data-mh-screen]:has(> .mh-scroll)')
    && indexHtml.includes('[data-mh-screen]:has(> .mh-scroll) > .mh-scroll { grid-column: 2; grid-row: 1 / -1;'));
check('神殿の一覧はスクロールできる(横画面で「限界突破」以降へ届く)',
  // 神殿のボタンは templeLink(…) で作り、一覧は共通の SCREEN_LIST_CLASS(flex-1 min-h-0 overflow-y-auto mh-scroll)を使う形になった(2026-09-22)。
  // 以前の書き方でも、今の書き方でも通す。実際に最後まで届くかは tools/landscape-screens-check.js が測る
  has('space-y-2 flex-1 min-h-0 overflow-y-auto mh-scroll"><button onClick={()=>{setRegenerationSelectedId(null)')
    || (/const SCREEN_LIST_CLASS = '[^']*overflow-y-auto[^']*mh-scroll[^']*';/.test(source)
      && (/<div className=\{`w-full max-w-md mx-auto space-y-2 [^`]*\$\{SCREEN_LIST_CLASS\}`\}>\s*\{templeLink\(/.test(source) // 横の2列の指定(r1119-080)が間に入ってもよい
        // 2026-12-05 r1205-045: 入口を石の板(PlaceRow・PlaceSteps)にした。一覧(SCREEN_LIST_CLASS)の中に板の行が入る形
        // 2026-12-06 r1206-003: 1画面に収めるため一覧は中身の高さ(flex-initial)。overflow-y-auto はそのままなので、低い画面では送れる
        || /<div className=\{`w-full max-w-md mx-auto \$\{SCREEN_LIST_CLASS\}( flex-initial)?`\}>\s*<PlaceRow[^>]*>\s*\{templeLink\(/.test(source))));
check('HOMEに横画面用の配置がある', has('@media(orientation:landscape) and (max-height:600px){.mh-home-assistant'));
check('HOMEは小さい端末向けの調整がある', has('@media(max-width:350px)') && has('@media(max-height:620px)'));
check('難易度タブは背の低い端末で縦スクロールできる',
  has('return <div className="flex-1 min-h-0 flex flex-col overflow-y-auto mh-scroll"><div className="text-center text-[8px] tracking-[.18em] text-slate-400 font-black shrink-0">左右にスワイプして難易度を選ぶ</div>'));

// --- ⑤ バトルの強化の札は、いくつ付いても高さが変わらない(2026-09-20 ユーザー指摘) ---
// ★もとは flex-wrap で何行にも伸び、強化が増えると敵の絵・「緊急」のボタン・与ダメの数字を
//   押し出していた。ふだんはアイコン1行、数値は「詳細」を押したときだけ出す
check('強化の札はふだんアイコン1行で出す',
  has('data-battle-buff-icons className="flex-1 min-w-0 flex items-center gap-1 overflow-x-auto scrollbar-hide"')
    && !has('flex flex-wrap justify-center gap-1 max-w-[340px] shrink-0 px-2 pt-1 pb-0.5 bg-slate-950'));
// ★伸びてよいのは**3段まで**(2026-09-22 ユーザー指示「最大3列ぐらいまで伸びてあとは
//   スクロールでみれるようにして」)。札は23px、2段目からの行送りは26pxなので 3段 = 75px。
//   実際に3段で止まること・その先をスクロールで読めることは tactics-browser-check が実ブラウザで見る
check('強化の詳細は3段までで、あとは中でスクロールする',
  has('data-battle-buff-list className="flex-1 min-w-0 flex flex-wrap justify-center gap-1 overflow-y-auto mh-scroll" style={{maxHeight:\'75px\'}}'));
check('強化の札は「詳細」で開け閉めできる',
  has('data-battle-buff-toggle={buffDetail?\'close\':\'open\'}')
    && has('const [buffDetail, setBuffDetail] = useState(false);'));

console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
process.exit(failed ? 1 : 0);
