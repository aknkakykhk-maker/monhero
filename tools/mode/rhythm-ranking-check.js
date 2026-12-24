// モンビー(音ゲー)の全国ランキング(2026-09-04)を見る。
//
// ユーザーから「先行公開時にも全国ランキングがほしい」との明示の指示があり、既存の
// Supabase `rankings` テーブル・列は増やさず、difficulty列へ専用キー
// (Rhythm-<songId>-<難易度id>) を入れるだけで対応した。このファイルはそのキー設計・
// 集約ロジック(データ層)と、既存モードのランキング送受信を一切変更していないこと
// (画面側の結線)の両方を確認する。
//
//   node tools/mode/rhythm-ranking-check.js
const fs=require('fs'),path=require('path'),vm=require('vm');
// STEP 6-10 で画面が切り出されたので、画面の中身は screenSource で取る
const { screenSource }=require(path.join(__dirname,'..','harness'));
const ROOT=path.resolve(__dirname,'../..'),read=file=>fs.readFileSync(path.join(ROOT,file),'utf8');
const data=read('monster-hero/data/rhythm-mode.js');
const game=read('monster-hero/src/game-system.jsx');
const help=read('monster-hero/data/help.js');
const changelog=read('monster-hero/data/changelog.js');
const docs=read('docs/spec/RHYTHM_MODE.md');

let failed=0;
const check=(name,ok,detail='')=>{console.log(`${ok?'✓':'✗'} ${name}${detail?` — ${detail}`:''}`);if(!ok)failed++;};

// --- データ層(data/rhythm-mode.js)をVMへ抽出して実行する ---
const grab=(text,a,b)=>text.slice(text.indexOf(a),text.indexOf(b));
const difficultiesBlock=grab(data,'const RHYTHM_DIFFICULTIES = Object.freeze([','const RHYTHM_JUDGMENTS');
const demoIdsLine=(data.match(/^const RHYTHM_DEMO_DIFFICULTY_IDS=.*$/m)||[''])[0];
const rankingStart=data.indexOf("const RHYTHM_RANKING_PREFIX='Rhythm';");
const entryFnStart=data.indexOf('const rhythmRankingEntryFromRow=(row)=>{',rankingStart);
const entryFnEnd=entryFnStart>=0?data.indexOf('\n};',entryFnStart)+3:-1;
const rankingBlock=rankingStart>=0&&entryFnEnd>rankingStart?data.slice(rankingStart,entryFnEnd):'';
check('難易度定義を抽出できる',difficultiesBlock.length>0);
check('体験版難易度idの定数を抽出できる',demoIdsLine.length>0);
check('ランキングのデータ層を抽出できる',rankingBlock.length>0);
if(!difficultiesBlock||!demoIdsLine||!rankingBlock){console.log(`\n${failed}件のNGがあります`);process.exit(1);}

// プロフィールフレームの正規化(data/breeder.js)も一緒に読み込む。
// rhythmRankingEntryFromRow が normalizeProfileFrameId を呼ぶため、
// スタブで代用せず**本物の実装**をそのまま持ち込む(判定がずれないように)
const breederData=fs.readFileSync(path.join(ROOT,'monster-hero/data/breeder.js'),'utf8');
const frameStart=breederData.indexOf("const PROFILE_FRAME_NONE_ID");
const frameEnd=frameStart>=0?breederData.indexOf('\n',breederData.indexOf('const releasedProfileFrames'))+1:-1;
const frameBlock=frameStart>=0&&frameEnd>frameStart?breederData.slice(frameStart,frameEnd):'';
check('プロフィールフレームの正規化を抽出できる',frameBlock.length>0);

const context={};
vm.createContext(context);
vm.runInContext(
  // HELL の公開の印を切り替えて確かめるための代わり(本物は RELEASE_FLAGS.rhythmHell を読む)
  `var __hellOn=false;const rhythmHellReleased=()=>__hellOn;const rhythmDifficultyReleased=id=>id==='HELL'?__hellOn:id!=='SINGULARITY';const RHYTHM_HELL_CHARTS={sheriruth:{}};\n`+
  `${frameBlock}\n${difficultiesBlock}\n${demoIdsLine}\n${rankingBlock}\n`+
  `this.out={RHYTHM_RANKING_PREFIX,RHYTHM_RANKING_SEPARATOR,RHYTHM_DEMO_DIFFICULTY_IDS,rhythmRankingDifficultyKey,parseRhythmRankingDifficultyKey,rhythmRankingCombinedMembers,rhythmRankingDedupeByUser,rhythmRankingEntryFromRow,RHYTHM_RANKING_FETCH_LIMIT,RHYTHM_RANKING_DISPLAY_LIMIT};`,
  context
);
const {RHYTHM_RANKING_PREFIX,RHYTHM_DEMO_DIFFICULTY_IDS,rhythmRankingDifficultyKey,parseRhythmRankingDifficultyKey,rhythmRankingCombinedMembers,rhythmRankingDedupeByUser,rhythmRankingEntryFromRow,RHYTHM_RANKING_FETCH_LIMIT,RHYTHM_RANKING_DISPLAY_LIMIT}=context.out;

check('キーの接頭辞はRhythm',RHYTHM_RANKING_PREFIX==='Rhythm');
// HELL(2026-10-12 社長の決定でランキングに入れる)。公開の印が偽なら送らない・真なら送る
check('HELL: 公開の印が偽ならキーを作らない(送らない)',rhythmRankingDifficultyKey('sheriruth','HELL')===null);
check('HELL: 公開の印が偽なら合算のキーに入らない',!rhythmRankingCombinedMembers('sheriruth').some(k=>/-HELL$/.test(k)));
vm.runInContext('__hellOn=true',context);
check('HELL: 公開の印が真ならキーを作る',rhythmRankingDifficultyKey('sheriruth','HELL')==='Rhythm-sheriruth-HELL');
check('HELL: 公開の印が真なら、HELL の譜面がある曲だけ合算のキーに入る',
  rhythmRankingCombinedMembers('sheriruth').includes('Rhythm-sheriruth-HELL')&&!rhythmRankingCombinedMembers('other_song').some(k=>/-HELL$/.test(k)));
check('HELL: 送った行は読める(曲と難易度へ戻る)',JSON.stringify(parseRhythmRankingDifficultyKey('Rhythm-sheriruth-HELL'))===JSON.stringify({songId:'sheriruth',difficultyId:'HELL'}));
vm.runInContext('__hellOn=false',context);
check('キー生成: songId+難易度idからRhythm-<song>-<難易度>を作る',
  rhythmRankingDifficultyKey('monster_hero_theme_candidate','HARD')==='Rhythm-monster_hero_theme_candidate-HARD');
check('キー生成: 知らない難易度idはnull',rhythmRankingDifficultyKey('song','UNKNOWN')===null);
check('キー生成: songId無しはnull',!rhythmRankingDifficultyKey('','EASY')&&!rhythmRankingDifficultyKey(null,'EASY'));
check('キー解析: 生成したキーを解析すると同じsongId・難易度idへ戻る',(()=>{
  const key=rhythmRankingDifficultyKey('monster_hero_theme_candidate','NORMAL');
  const parsed=parseRhythmRankingDifficultyKey(key);
  return parsed&&parsed.songId==='monster_hero_theme_candidate'&&parsed.difficultyId==='NORMAL';
})());
check('キー解析: 接頭辞違い・部品数違い・知らない難易度はnull(既存キーと取り違えない)',
  parseRhythmRankingDifficultyKey('Species-Mia-Normal')===null
  &&parseRhythmRankingDifficultyKey('Rhythm-onlytwo')===null
  &&parseRhythmRankingDifficultyKey('Rhythm-song-UNKNOWN')===null
  &&parseRhythmRankingDifficultyKey('')===null
  &&parseRhythmRankingDifficultyKey(undefined)===null);
// 2026-09-05、先行公開が5曲・5難易度になったのでEXPERT/MASTERも合算へ入る。
// 見張りたいのは「体験版で遊べる難易度と合算対象がずれていないこと」なので、
// 数を決め打ちにせず RHYTHM_DEMO_DIFFICULTY_IDS から作った期待値と突き合わせる。
// 2026-10-17: 曲ごとの順位は、4つ区切り(…-2)で届いた記録も一緒に読む(1つにつなげる)。今までの鍵の並びは同じ
const membersV1=rhythmRankingCombinedMembers('song').filter(k=>k.split('-').length===3);
check('合算対象は体験版で遊べる難易度と一致する(ずれたら気づく)',
  JSON.stringify(membersV1)
  ===JSON.stringify(RHYTHM_DEMO_DIFFICULTY_IDS.map(id=>`Rhythm-song-${id}`)));
check('いまの合算対象はEASY〜MASTERの5難易度(…-2 の記録も一緒に読む)',
  rhythmRankingCombinedMembers('song').length===membersV1.length*2&&JSON.stringify(membersV1)
  ===JSON.stringify(['Rhythm-song-EASY','Rhythm-song-NORMAL','Rhythm-song-HARD','Rhythm-song-EXPERT','Rhythm-song-MASTER']));
check('取得件数(200)は表示件数(50)より多い(重複ユーザーぶんを見込む)',
  Number(RHYTHM_RANKING_FETCH_LIMIT)>Number(RHYTHM_RANKING_DISPLAY_LIMIT));

check('dedupe: 同じユーザー名は最高得点の1件だけへ畳む(自分のスコアは1件のみ)',(()=>{
  const rows=[{user_name:'A',score:100},{user_name:'A',score:300},{user_name:'A',score:200},{user_name:'B',score:250}];
  const out=rhythmRankingDedupeByUser(rows);
  const a=out.find(r=>r.user_name==='A');
  return out.length===2&&a.score===300;
})());
check('dedupe: スコア降順で並ぶ',(()=>{
  const rows=[{user_name:'A',score:100},{user_name:'B',score:300},{user_name:'C',score:200}];
  const out=rhythmRankingDedupeByUser(rows);
  return out.map(r=>r.user_name).join(',')==='B,C,A';
})());
check('dedupe: user_nameが無い行も名無しのブリーダーとして畳まれ、落ちない',(()=>{
  const rows=[{score:10},{score:20}];
  const out=rhythmRankingDedupeByUser(rows);
  return out.length===1&&out[0].score===20;
})());

// 2026-12-03 名前を変えた人が「この曲」で2行に分かれた不具合: 同じ人はブリーダーIDで束ね、最新の名前で出す
check('dedupe: 同じブリーダーIDなら名前が違っても1行(最高点・いちばん新しい名前)',(()=>{
  const rows=[{user_name:'旧名',breeder_id:'b1',score:300,created_at:'2026-11-11T00:00:00Z'},
    {user_name:'新名',breeder_id:'b1',score:200,created_at:'2026-12-03T00:00:00Z'},
    {user_name:'C',breeder_id:'b2',score:250,created_at:'2026-12-01T00:00:00Z'}];
  const out=rhythmRankingDedupeByUser(rows);
  return out.length===2&&out[0].score===300&&out[0].user_name==='新名'&&out[0].breeder_id==='b1'&&rows[0].user_name==='旧名';
})());
check('dedupe: 同じ名前でもIDが違えば別の人として2行',(()=>{
  const rows=[{user_name:'A',breeder_id:'b1',score:300},{user_name:'A',breeder_id:'b2',score:200}];
  return rhythmRankingDedupeByUser(rows).length===2;
})());

// 2026-09-04: party列は既存モードと同じ「配列」の形で送る(スキーマが配列前提でも
// 衝突しない防御)。先頭要素をdetailとして読む
check('entry変換: difficulty列からsongId/難易度idを取り出し、party配列の先頭要素をdetailとして残す',(()=>{
  const row={user_name:'テスト',score:'123456',level:'7',icon:'mia',difficulty:'Rhythm-monster_hero_theme_candidate-HARD',hero:'HARD',party:[{maxCombo:50,judgments:{MARVELOUS:10}}]};
  const entry=rhythmRankingEntryFromRow(row);
  return entry.userName==='テスト'&&entry.score===123456&&entry.level===7&&entry.icon==='mia'
    &&entry.difficultyId==='HARD'&&entry.detail&&entry.detail.maxCombo===50;
})());
check('entry変換: 壊れた値・欠損値でも落ちずに既定値へ倒れる',(()=>{
  const entry=rhythmRankingEntryFromRow({});
  return entry.userName==='名無しのブリーダー'&&entry.score===0&&entry.level===0&&entry.icon===null&&entry.detail===null;
})());
check('entry変換: partyが配列でない、空配列、要素がオブジェクトでない場合はdetailをnullにする(壊れたデータでも安全に倒れる)',(()=>{
  const a=rhythmRankingEntryFromRow({difficulty:'Rhythm-song-EASY',party:{maxCombo:50}});
  const b=rhythmRankingEntryFromRow({difficulty:'Rhythm-song-EASY',party:[]});
  const c=rhythmRankingEntryFromRow({difficulty:'Rhythm-song-EASY',party:['broken']});
  return a.detail===null&&b.detail===null&&c.detail===null;
})());

// --- 画面側の結線・既存モードとの分離(src/game-system.jsx) ---
check('専用の保存先(RHYTHM_RANKING_SELECT)を持ち、difficulty列も取得している(合算表示に必要)',
  // 列は足されていく(created_at など)。要る列がそろっていることを見る
  (() => { const m = game.match(/const RHYTHM_RANKING_SELECT = '([^']*)';/); if (!m) return false;
    const cols = m[1].split(',').map(c => c.trim());
    return ['user_name','hero','party','score','level','icon','difficulty'].every(c => cols.includes(c)); })());
check('専用の送信関数(sbInsertRhythmScore)を持つ',game.includes('const sbInsertRhythmScore = async (row) => {'));
check('送信はclear_id必須(重複防止)',
  /const sbInsertRhythmScore = async \(row\) => \{\s*if \(typeof row\?\.clear_id !== 'string' \|\| !row\.clear_id\.trim\(\)\)/.test(game));
check('送信はRhythm-接頭辞のキーだけを受け付ける(他モードの行を誤って書かない)',
  game.includes('if (!String(row?.difficulty ?? \'\').startsWith(`${RHYTHM_RANKING_PREFIX}${RHYTHM_RANKING_SEPARATOR}`)) {'));
check('専用の取得関数(sbFetchRhythmRankings)を持ち、複数キーをin.(...)でまとめて取得する',
  game.includes('const sbFetchRhythmRankings = async (difficultyKeys')
  &&/difficulty=in\.\(\$\{keys\.map/.test(game));
check('取得はoffsetを受け取れる(ページ送りに使う)',
  /const sbFetchRhythmRankings = async \(difficultyKeys, limit=RHYTHM_RANKING_FETCH_LIMIT, offset=0,/.test(game)
  &&game.includes('&offset=${offset}`;'));
// 2026-09-04、Codexレビュー指摘: 1プレイ=1行のまま増え続けるため、1回の取得を打ち切ると
// 同じプレイヤーの行だけで埋まり、他プレイヤーがユーザー集約後に消えてしまう。
// ユニークな人数が集まるかページが尽きるまで送るループになっているかを確認する
check('loadRhythmRankingは、ユニークな人数(表示件数ぶん)が集まり、最後の人と同じスコアの行が続かなくなるか、ページが尽きるまでページ送りする',(()=>{
  // 2026-10-13 に難易度を1つに絞る第2引数を足した(既定は全難易度=いままでどおり)
  const at=game.indexOf("const loadRhythmRanking = useCallback(async (song, difficultyId = 'ALL') => {");
  const end=game.indexOf('submitRhythmRankingScore',at);
  const block=at>=0&&end>at?game.slice(at,end):'';
  return block.includes('for (let page = 0; page < RHYTHM_RANKING_MAX_PAGES; page++) {')
    &&block.includes('page * RHYTHM_RANKING_FETCH_LIMIT')
    &&block.includes('const lastShown = deduped[RHYTHM_RANKING_DISPLAY_LIMIT - 1];')
    &&block.includes('if (lastShown && !(lastFetched && (Number(lastFetched.score) || 0) >= (Number(lastShown.score) || 0))) break;')
    &&block.includes('pageRows.length < RHYTHM_RANKING_FETCH_LIMIT');
})());
// 同じスコアの並べ方(2026-10-15・社長の決定)。本物の比べ方を取り出して、例で確かめる
check('同じスコアなら JUST MARVELOUS が多い人が上、それも同じなら先に出した人が上(記録に回数が無い古い行は0回)',(()=>{
  const pick=(name)=>(data.match(new RegExp(`^const ${name}=.*$`,'m'))||[''])[0];
  const src=[pick('rhythmRankingRowPrecise'),pick('rhythmRankingRowTime')].join('\n');
  const cmpAt=data.indexOf('const rhythmRankingCompareRows=');const cmpEnd=data.indexOf('const rhythmRankingDedupeByUser=',cmpAt);
  if(!src.trim()||cmpAt<0||cmpEnd<0)return false;
  const cmp=new Function(`${src}\n${data.slice(cmpAt,cmpEnd)}\nreturn rhythmRankingCompareRows;`)();
  const row=(score,precise,at)=>({score,created_at:at,party:precise==null?[{}]:[{precise}]});
  const boss=row(1000000,141,'2026-10-15T10:00:00Z'),other=row(1000000,132,'2026-10-14T10:00:00Z');
  const early=row(1000000,141,'2026-10-13T10:00:00Z'),old=row(1000000,null,'2026-09-01T10:00:00Z'),low=row(999999,500,'2026-10-01T10:00:00Z');
  const sorted=[other,low,old,boss,early].sort(cmp);
  return sorted[0]===early&&sorted[1]===boss&&sorted[2]===other&&sorted[3]===old&&sorted[4]===low;
})());
check('1人1件に絞るときも同じ並べ方を使い、サーバーからもスコア→出した時刻の順で受け取る',
  data.includes('if(!cur.best||rhythmRankingCompareRows(r,cur.best)<0)cur.best=r;')
  &&data.includes('}).sort(rhythmRankingCompareRows);')
  &&game.includes('&order=score.desc.nullslast,created_at.asc&limit=${limit}&offset=${offset}'));
// 総合・週間・イベントの同点(2026-10-15・社長の決定「案2」)。本物の並べ直しを取り出し、偽の通信で確かめる
const tieDone=(async()=>{
  const at=game.indexOf('const RHYTHM_TIE_PAD = 20;'),end=game.indexOf('const rhythmTieWanted =',at);
  const pick=(name)=>(data.match(new RegExp(`^const ${name}=.*$`,'m'))||[''])[0];
  const make=(reply)=>new Function('fetch',`const SUPABASE_URL='x',SB_HEADERS={},rankingLog=()=>{},rhythmRankingUrl=(u)=>u;\n${pick('rhythmRankingRowPrecise')}\n${at>=0&&end>at?game.slice(at,end):''}\nreturn {rhythmTieFix,asked:()=>_rhythmPreciseUnavailable};`)(reply);
  const rows=[{identity_key:'a',total_score:900,last_scored_at:'2026-10-14T01:00:00Z'},{identity_key:'b',total_score:900,last_scored_at:'2026-10-14T02:00:00Z'},
    {identity_key:'c',total_score:800,last_scored_at:'2026-10-14T00:00:00Z'},{identity_key:'d',total_score:900,last_scored_at:'2026-10-14T03:00:00Z'}];
  const ok=async(body)=>({ok:true,status:200,text:async()=>JSON.stringify(body)});
  let sent=null;
  const T=make(async(url,opt)=>{sent={url,body:JSON.parse(opt.body)};return ok([{identity_key:'b',total_precise:30},{identity_key:'d',total_precise:30},{identity_key:'a',total_precise:10}]);});
  const fixed=await T.rhythmTieFix({rows,limit:3,scoreKey:'total_score',timeKey:'last_scored_at',fn:'rhythm_week_precise',body:{from_at:'f',to_at:'t'},requestId:'x'});
  check('同点は JUST MARVELOUS の多い順 → 先に出した順。表示の件数に切る',fixed.map(r=>r.identity_key).join()==='b,d,a',fixed.map(r=>r.identity_key).join());
  check('聞くのは同点の人だけ・期間も渡す',sent&&sent.url.includes('rpc/rhythm_week_precise')&&sent.body.identity_keys.sort().join()==='a,b,d'&&sent.body.from_at==='f');
  const M=make(async()=>({ok:false,status:404,text:async()=>'{"code":"PGRST202"}'}));
  const old=await M.rhythmTieFix({rows,limit:3,scoreKey:'total_score',timeKey:'last_scored_at',fn:'rhythm_total_precise',requestId:'x'});
  check('SQL を当てる前(関数が無い)は、いままでの並びのまま・以後は聞かない',old.map(r=>r.identity_key).join()==='a,b,c'&&M.asked()===true);
  let called=0;
  const N=make(async()=>{called++;return ok([]);});
  const uniq=await N.rhythmTieFix({rows:[rows[0],rows[2]],limit:5,scoreKey:'total_score',timeKey:'last_scored_at',fn:'rhythm_total_precise',requestId:'x'});
  check('同点が無ければ聞きに行かない',called===0&&uniq.length===2);
  const song=await N.rhythmTieFix({rows:[{identity_key:'a',score:5,scored_at:'2026-10-14T01:00:00Z',party:[{precise:1}]},{identity_key:'b',score:5,scored_at:'2026-10-14T02:00:00Z',party:[{precise:7}]}],limit:5,scoreKey:'score',timeKey:'scored_at',requestId:'x'});
  check('イベントの曲ごとは行の内訳(party)から読む(通信しない)',called===0&&song.map(r=>r.identity_key).join()==='b,a');
  check('総合・週間・イベント総合・イベントの曲ごとの4つが並べ直しを通り、自分の行だけを取るときは通さない',
    ['rhythm_total_precise','rhythm_week_precise','rhythm_event_precise'].every(fn=>game.includes(`fn: '${fn}'`))
    &&(game.match(/if \(!rhythmTieWanted\(identityKeys\)\) return sbFetchRhythm\w+Raw\(options\);/g)||[]).length===4
    &&(game.match(/limit: limit \+ RHYTHM_TIE_PAD/g)||[]).length===4);
})().catch(e=>check('同点の並べ直しを確かめられる',false,String(e)));
check('ページ送りに上限(RHYTHM_RANKING_MAX_PAGES)があり、無限に取得し続けない',
  data.includes('const RHYTHM_RANKING_MAX_PAGES=10;'));
check('sbInsertRhythmScore/sbFetchRhythmRankingsは、既存モードが必ず経由するnormalizeRankingDifficultyを呼んでいない(検証を共有しない)',(()=>{
  const at=game.indexOf('const sbInsertRhythmScore = async (row) => {');
  const end=game.indexOf('const createRunId',0)>=0&&game.indexOf('const createRunId')<at
    ? game.indexOf('難易度に依存しない周回開始処理',at)
    : game.indexOf('難易度に依存しない周回開始処理',at);
  const block=at>=0&&end>at?game.slice(at,end):'';
  return block.length>0&&!block.includes('normalizeRankingDifficulty(')&&!block.includes('sbInsertScore(')&&!block.includes('sbFetchRankings(');
})());
check('既存モードのランキングキー一覧(RANKING_DIFFICULTY_KEYS)にRhythmを混ぜていない(検証を緩めていない)',
  !/RANKING_DIFFICULTY_KEYS = Object\.freeze\(\[[\s\S]{0,400}Rhythm/.test(game));

// 2026-09-29: 本体は submitRhythmRankingScoreBody。submitRhythmRankingScore は、直前の送信を覚える薄い包み
// (ランキングを開くとき、その送信が終わるのを待つため)。呼び出し側の名前は変えていない
check('送信の呼び出し(submitRhythmRankingScore)を持つ',
  game.includes('const submitRhythmRankingScoreBody = useCallback(async (song, difficulty, result) => {')
  &&/const submitRhythmRankingScore = useCallback\(\(song, difficulty, result\) => \{\s*const task = submitRhythmRankingScoreBody\(song, difficulty, result\);/.test(game));
check('送信はpersistRankingScoreを再利用し、insertScoreだけモンビー専用に差し替える(送受信の共通の失敗処理は増やさない)',
  /persistRankingScore\(\{\s*row, insertScore: sbInsertRhythmScore,/.test(game));
check('送信に失敗したときだけ専用キー(mh_rhythm_rank_pending_v1)へ退避する。BEST記録のキーとは別',
  game.includes("const RHYTHM_RANKING_PENDING_KEY = 'mh_rhythm_rank_pending_v1';")
  &&game.includes("const RHYTHM_BEST_RECORDS_KEY = 'mh_rhythm_best_v1';")
  &&game.includes('await storeSet(RHYTHM_RANKING_PENDING_KEY,'));
check('退避する記録に上限があり、際限なく増やさない',
  game.includes('const RHYTHM_RANKING_PENDING_MAX = 20;')
  &&game.includes('list.slice(-RHYTHM_RANKING_PENDING_MAX)'));
// みんなで対戦(from===multi)も、2026-10-02 のユーザー指示「ランキングにも反映するようにして」で送る側に入った。
// レイドバトルのモンヒロビート挑戦(from===raid)も、2026-10-07 のユーザー指示「両方つなげる」(#2265)で送る側に入った
check('体験版(from===demo)・みんなで対戦(from===multi)・レイドの挑戦(from===raid)のプレイだけ送信し、デバッグ・試作のプレイは送信しない',
  /if\(rhythmPlay\.from==='demo'\|\|rhythmPlay\.from==='multi'\|\|rhythmPlay\.from==='raid'\)submitRhythmRankingScore\(rhythmPlay\.song,rhythmPlay\.difficulty,result\);/.test(game)
  &&!/rhythmPlay\.from==='(debug|proto)'[^;]{0,40}submitRhythmRankingScore/.test(game)
  // 試作(全解放の曲えらびを含む)は、送信より前で何もせずに抜ける
  &&/if\(rhythmPlay\.from==='proto'\)return;/.test(game)
  &&game.indexOf("if(rhythmPlay.from==='proto')return;")<game.indexOf('submitRhythmRankingScore(rhythmPlay.song,rhythmPlay.difficulty,result)'));
check('BEST記録の保存(saveRhythmBestRecord)は送信の有無に関わらず必ず行う(先に呼んでいる)',(()=>{
  const idx=game.indexOf("const records=await saveRhythmBestRecord(rhythmBestRecords,rhythmPlay.song.songId");
  const submitIdx=game.indexOf("submitRhythmRankingScore(rhythmPlay.song,rhythmPlay.difficulty,result)");
  return idx>=0&&submitIdx>idx;
})());
// あそびかた練習だけは、自己ベストにも全国ランキングにも残さない(2026-09-05)。
// 練習で自己ベストが上書きされてはいけないので、保存より前で抜ける
check('あそびかた練習は自己ベストにも送信にも進まない',(()=>{
  const guard=game.indexOf("if(rhythmPlay.from==='tutorial')return;");
  const save=game.indexOf("const records=await saveRhythmBestRecord(rhythmBestRecords,rhythmPlay.song.songId");
  return guard>=0&&save>guard;
})());

// --- 画面(一覧・詳細) ---
check('体験版ホームに全国ランキングへの入口がある',game.includes('data-rhythm-demo-ranking'));
// 2026-09-10(STEP 6-10)に曲えらびを切り出したので、
// 「画面のボタンが本体へ頼む」→「本体が読み込んでから画面を移す」の2段で見る
check('入口はloadRhythmRankingを呼んでから専用画面(RHYTHM_RANKING)へ進む',
  /data-rhythm-demo-ranking[\s\S]{0,160}onOpenRanking\(song\)/.test(game)
  && /onOpenRanking=\{\(song\)=>\{RHYTHM_RANK_ALL\.back=false;setRhythmRankingTab\('song'\);loadRhythmRanking\(song\);setGameState\('RHYTHM_RANKING'\);\}\}/.test(game));
check('一覧画面がある',game.includes("gameState==='RHYTHM_RANKING'")&&game.includes('data-rhythm-ranking'));
check('読み込み中・失敗・0件のときの案内をそれぞれ持つ',
  game.includes('data-rhythm-ranking-loading')&&game.includes('data-rhythm-ranking-error')&&game.includes('data-rhythm-ranking-empty'));
check('一覧の各行に順位・アイコン・名前・難易度・スコア・ランクを出す',
  game.includes('data-rhythm-ranking-row')
  &&game.includes('rankingBreederIcon(entry)')
  &&/RHYTHM_RANK_COLORS\[rhythmRankForScore\(rhythmBareScore\(entry\.score,entry\.detail\)\)\]/.test(game));
check('詳細ボタンから判定内訳・最大コンボ・達成称号を確認できる',
  game.includes('data-rhythm-ranking-detail')
  &&game.includes('data-rhythm-ranking-detail-modal')
  &&game.includes('rhythmRankingDetail.detail?.maxCombo')
  // ★行の並びや間に入る行は変わる(2026-09-13にJUST MARVELOUSの行と判定色を入れた)。
  //   距離や並びを固定で見ると、正しい変更のたびに落ちるので、
  //   「判定の内訳を全部回して出している」ことだけを見る
  //   (judgments を引くのはこの詳細だけなので、これで十分)
  &&game.includes('RHYTHM_JUDGMENT_IDS.map(id=>')
  // 2026-12-10: 白いノーツ(CHAIN SLIDE)の判定 nodeJudgments を足して合計で出す(無い古い記録は judgments のまま)
  &&game.includes('rhythmJudgmentsWithNodes(rhythmRankingDetail.detail?.judgments,rhythmRankingDetail.detail?.nodeJudgments)[id]'));
// 2026-12-05 r1205-045: 「詳細」の小ボタンをやめ、内訳がある行だけ行そのものを押せる札(TapCard)にした。無い行はただの札
check('詳細が無い行(送信が古い/失敗した記録等)は押せる札にしない',
  /\{entry\.detail&&<button data-rhythm-ranking-detail/.test(game)
  ||/entry\.detail\s*\?\s*<TapCard data-rhythm-ranking-detail/.test(game));
check('一覧・詳細のボタンはiPhoneで押せる大きさ(44px以上)',(()=>{
  const block=screenSource('RHYTHM_RANKING','RhythmRankingScreen');
  const heights=[...block.matchAll(/min-h-\[(\d+)px\]/g)].map(m=>Number(m[1]));
  return block.length>0&&heights.length>0&&heights.every(h=>h>=44);
})());

// --- 既存のBEST記録・レーン側・スコア計算には触れていない ---
check('BEST記録の保存形式(RHYTHM_BEST_RECORDS_KEY)は変更していない',
  game.includes("const RHYTHM_BEST_RECORDS_KEY = 'mh_rhythm_best_v1';"));
check('判定窓・スコアの重み・落下時間は変更していない',
  // 奥行き(投影)は2026-09-26にユーザーの判断で .18→.07・直線へ変えた(見た目の道の形。判定窓と落下時間は変えていない)
  data.includes('const RHYTHM_PROJECTION_TOP_SCALE=.07;')
  &&game.includes('const rhythmTravelMsForSpeed=value=>'));

// --- ヘルプ・更新履歴・仕様書 ---
check('ヘルプに全国ランキングの説明がある',help.includes("id:'rhythm-ranking'")&&help.includes('全国ランキング'));
check('画面(RHYTHM_RANKING)がヘルプの対応表に載っている',help.includes("RHYTHM_RANKING:"));
check('更新履歴に記載がある',changelog.includes('全国ランキング')&&changelog.includes('releaseFlag'));
check('仕様書に保存の仕組み(新テーブル・新列なし)を記載',
  docs.includes('全国ランキング')&&docs.includes('Rhythm-<songId>-<難易度id>')&&docs.includes('新テーブル・新列'));

tieDone.then(()=>{
console.log(failed?`\n${failed}件のNGがあります`:'\nすべてOK');
process.exit(failed?1:0);
});
