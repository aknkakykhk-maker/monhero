// 主な画面の短い字(題名・タブ・16字までの札)が、言葉の途中で折れていないかを数える(2026-10-20 改善部の見直し M3)。
//
//   node tools/boot/ja-wrap-check.js               … 幅320と390
//   node tools/boot/ja-wrap-check.js --part w320   … その幅だけ(CI の台はこの小分けで回す。1本では混んだ台で上限の600秒に近づいた・2026-12-26)
//
// 「継/承」「攻/撃」「スネグーラチ/カ」のように、日本語は既定だとどの文字の間でも折れる。
// 画面の字を1文字ずつの位置で見て行の変わり目を出し、Intl.Segmenter の言葉の切れ目と合わない所を数える。
//   ・数えるのは 30字までの字のうち、題名(h1〜h4)・タブ、または16字までの札。長い文(説明・助手の吹き出し)は
//     日本語ではどこで折れても読めるので数えない。1行に入らないほど長い言葉(10字以上)・英数字だけの言葉も数えない
//   ・最後の行に1〜2字だけ落ちたもの(「ジャック大王があらわれ／た！」)も数える(単語の切れ目だけでは拾えないため)
//   ・ジャックのセリフの吹き出し([data-home-raid-say])は長い文なので数えない。レイドの札(「ジャック大王が／あらわれた！」)は数える(2026-10-20)
//   ・2026-10-21 社長の指示で広げた: 30字より長い文・助手の吹き出しも「最後の行に1〜2字だけ落ちた」は数える(160字まで)。
//     作り手が <wbr> で決めた折り目は、言葉の切れ目として扱う
//     jaWrap が「……」を含む短いかたまりを包む折らない枠([data-ja-keep])の字は、外側の文の一部として数える(2026-10-24)
//   ・見る画面: ヘルプ・プロフィール・マーケットの全部の売り場とタブ・モンヒロビート・曲えらび・HOME・マーケット・ダイヤショップ・
//     神殿・ギフト(長い題名のギフトを並べて)・ミッション・M/B管理・設定・モンヒロバトル(幅320と390。PC の1280は ja-wrap-pc-check.js・2026-12-22)
// 直し方: 字を言葉の切れ目で折る(41-screen-ui.jsx の jaWrap と JA_WRAP_STYLE、マーケットの札は marketNameForWrap)
const { passTitle } = require('./pass-boot');
const { eventStorySeed } = require('./quiet-boot-seed');
const { eachPage } = require('../browser/each-page'); // 大きさ・場面ごとの回を同時に進める(待ちが重なるだけ。確かめる項目は同じ・2026-12-06 ブラウザ検査の見直し)
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..'), WIDTHS = process.env.JA_WRAP_WIDTHS ? process.env.JA_WRAP_WIDTHS.split(',').map(Number) : require('../ci/parts').pick(['w320', 'w390']).map((w) => Number(w.slice(1))); // PC の 1280 は ja-wrap-pc-check.js から
let PORT = 0; // 空いている番号を使う(PC の分と並べて回してもぶつからないように)
let failed = 0;
const ok = (name, cond, detail = '') => { console.log(`${cond ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!cond) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const serve = () => new Promise(r => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(ROOT, u);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(0, () => { PORT = s.address().port; r(s); }); });
const SCAN=()=>{const seg=new Intl.Segmenter('ja',{granularity:'word'});const out=[];
const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);const range=document.createRange();
const visible=(el)=>{const st=getComputedStyle(el);if(st.visibility==='hidden'||st.display==='none'||Number(st.opacity)===0)return false;const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight;};
const byEl=new Map();
for(let n=walker.nextNode();n;n=walker.nextNode()){const t=n.textContent;if(!t||!/[぀-ヿ一-鿿]/.test(t))continue;let el=n.parentElement;if(el&&el.matches('[data-ja-keep]'))el=el.parentElement;if(!el||!visible(el))continue;if(!byEl.has(el))byEl.set(el,[]);byEl.get(el).push(n);}
for(const [el,nodes] of byEl){let text='';const tops=[];
const wbrAt=new Set();for(const n of nodes){const s=n.textContent;if(n.previousSibling&&n.previousSibling.nodeName==='WBR')wbrAt.add(text.length);for(let i=0;i<s.length;i++){range.setStart(n,i);range.setEnd(n,i+1);const rs=range.getClientRects();if(!rs.length){continue;}text+=s[i];tops.push(Math.round(rs[0].top));}}
const plain=text.replace(/\u200B/g,'');const longText=plain.length>30;if(plain.length>160)continue;const inBubble=!!el.closest('[data-bubble-text],[class*="bubble"],[class*="speech"],[data-home-raid-say]');const labelLike=!longText&&!inBubble&&(el.closest('h1,h2,h3,h4,[role=tab]')||plain.length<=16);
// 行の変わり目(文字の上端が大きく下がった所)
const breaks=[];for(let i=1;i<tops.length;i++){if(tops[i]-tops[i-1]>4)breaks.push(i);}
if(!breaks.length)continue;
// 最後の行に1〜2字だけ落ちた(「ジャック大王があらわれ／た！」)。単語の切れ目の道具は「あらわれ」と「た」を別の語として扱うので、
// 言葉の切れ目だけでは拾えない。句読点・かっこ・記号は数えない
{const last=breaks[breaks.length-1];const rest=[...text.slice(last).replace(/[\u200B\s]/g,'')];
 // 見た目の字数(句読点も含む)で2字以下、かつ8字以上の文だけ。「フレーム／なし」のような短い札の折り方は数えない
 if(plain.length>=8&&rest.length>0&&rest.length<=2)out.push({kind:longText||inBubble?'文の最後':'札',fs:getComputedStyle(el).fontSize,w:Math.round(el.getBoundingClientRect().width),word:'(最後の字だけ落ちた)',at:text.slice(Math.max(0,last-8),last)+'/'+text.slice(last),cls:''});}
// 言葉の切れ目
// ひらがな同士の間(「書い|て」「ませ|ん」)は、言葉の切れ目の道具が切れ目と言っても言葉の途中として数える(2026-10-21「まだ書い／ていません」を見逃した)。
// 「の」「を」などの助詞のあとと、<wbr> の所は折ってよい
const hira=c=>/[ぁ-ゖ]/.test(c||'');const bounds=new Set([0,...wbrAt]);let pos=0;for(const s of seg.segment(text)){pos+=s.segment.length;const a=text.slice(0,pos).replace(/\u200B+$/,'').slice(-1),b=text.slice(pos).replace(/^\u200B+/,'')[0];if(hira(a)&&hira(b)&&!/[のをはがにともへ]/.test(a))continue;bounds.add(pos);}
for(const b of breaks){if(!labelLike)break;if(bounds.has(b))continue;// 言葉の途中
// その言葉が1行に入らないほど長いなら数えない(折るしかない)
let st=b,en=b;const arr=[...bounds].sort((a,c)=>a-c);for(const x of arr){if(x<b)st=x;if(x>b){en=x;break;}}
const word=text.slice(st,en).replace(/​/g,'');if(word.length>=10)continue;
if(/^[\x00-\x7f]+$/.test(word))continue;
out.push({fs:getComputedStyle(el).fontSize,w:Math.round(el.getBoundingClientRect().width),word,at:text.slice(Math.max(0,b-8),b)+'/'+text.slice(b,b+8),cls:(el.className&&String(el.className).slice(0,40))||el.tagName});}}
// 商品名の字の並び(2026-10-21「スキップ　・序／チケット」)。名前の字を、画面の上から・左からの順に並べ直しても、元の順と同じか
for(const el of document.querySelectorAll('[data-market-name-text]')){if(!el.parentElement||!visible(el.parentElement))continue;const cs=[];const w2=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
 for(let n=w2.nextNode();n;n=w2.nextNode()){for(let i=0;i<n.textContent.length;i++){range.setStart(n,i);range.setEnd(n,i+1);const rs=range.getClientRects();if(rs.length)cs.push({c:n.textContent[i],top:Math.round(rs[0].top),left:rs[0].left});}}
 const sorted=[...cs].sort((a,b)=>Math.abs(a.top-b.top)>4?a.top-b.top:a.left-b.left);
 if(sorted.map(x=>x.c).join('')!==cs.map(x=>x.c).join(''))out.push({kind:'字の並びが崩れた',fs:getComputedStyle(el).fontSize,w:0,word:'',at:sorted.map(x=>x.c).join(''),cls:''});}
// 画面の文に折り返し用の見えない文字(U+200B)が残っていない(2026-10-21: コピーすると混ざり、文を照らす検査も一致しなくなる。折り目は <wbr> で描く)
{const t=document.body.innerText||'';const k=t.indexOf('\u200B');if(k>=0)out.push({kind:'見えない文字(U+200B)が画面の文にある',fs:'',w:0,word:'',at:t.slice(Math.max(0,k-8),k+8).replace(/\u200B/g,'|'),cls:''});}
// ハロウィンの飾りのかぼちゃ(画面の枠の下の余白の左右の角)の上に、見えている字が乗っていない(2026-10-21 窓口「プロフィールの『助手』の見出しがかぼちゃにかかる」)。
// かぼちゃは枠の下の余白の中だけに描くので、余白の左右の角(左40px・右32px)に見えている字があれば NG。
// 見えているかは、字のうち余白に入った所の1点で elementFromPoint を引いて確かめる(スクロールの枠で切れて余白に出ていない字は数えない)
for(const sh of document.querySelectorAll('[data-mh-theme="halloween"] .mh-screen-shell')){if(!visible(sh))continue;const R=sh.getBoundingClientRect(),pb=parseFloat(getComputedStyle(sh).paddingBottom)||0,top=R.bottom-Math.max(pb,30);
 const w3=document.createTreeWalker(sh,NodeFilter.SHOW_TEXT);
 for(let n=w3.nextNode();n;n=w3.nextNode()){const t=n.textContent;if(!t||!t.trim())continue;for(let i=0;i<t.length;i++){if(!t[i].trim())continue;range.setStart(n,i);range.setEnd(n,i+1);const rs=range.getClientRects();if(!rs.length)continue;const c=rs[0];
  if(c.bottom<=top+1||c.top>=R.bottom)continue;const inCorner=c.left<R.left+40||c.right>R.right-32;if(!inCorner)continue;const py=Math.max((c.top+c.bottom)/2,top+2);if(py>=c.bottom)continue;const hit=document.elementFromPoint((c.left+c.right)/2,py);
  if(hit&&(hit===n.parentElement||n.parentElement.contains(hit))){out.push({kind:'かぼちゃの上に字',fs:'',w:0,word:'',at:`${t.slice(Math.max(0,i-4),i+4)}@${Math.round(c.left)},${Math.round(c.top)}(枠の下${Math.round(R.bottom)}・余白${pb})`,cls:''});break;}}}}
// 短い札(8字以下)が「…」で切れて読めない(2026-10-21「アイコン えらびな…」)
for(const el of document.querySelectorAll('b,small,span,div,button')){const t=(el.innerText||'').replace(/[\u200B\s]/g,'');if(!t||t.length>8||!/[぀-ヿ一-鿿]/.test(t)||el.children.length)continue;
 const st=getComputedStyle(el);if(st.textOverflow!=='ellipsis'||!visible(el))continue;if(el.scrollWidth>el.clientWidth+1)out.push({kind:'「…」で切れた',fs:st.fontSize,w:Math.round(el.clientWidth),word:t,at:t,cls:''});}
return out;};
const SALE_DAY=Date.parse((fs.readFileSync(path.join(ROOT,'monster-hero/data/breeder.js'),'utf8').match(/const ASSISTANT_COSTUME_XMAS_END_AT = '([^']+)'/)||[])[1])-3*86400000;
if(!Number.isFinite(SALE_DAY))throw new Error('クリスマスの衣装の販売の終わり(ASSISTANT_COSTUME_XMAS_END_AT)を読めませんでした');
(async()=>{let chromium;try{({chromium}=require(path.join(ROOT,'tools/node_modules/playwright')));}catch{console.log('SKIP: playwright が入っていないので確認できません');process.exit(0);}const server=await serve();const browser=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
await eachPage(WIDTHS, async (W) => {const page=await browser.newPage({viewport:{width:W,height:W===320?568:W===1280?800:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
await page.addInitScript(eventStorySeed({except:['login_bonus']})); // 期間中のお話・HOME の案内が、押したい所を覆わないように
await page.addInitScript(()=>{if(sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
put('mh_breeder_name','テスト');put('mh_breeder_icon','🐣');put('mh_intro_done',true);put('mh_onboarded',true);put('mh_tutorial_seen_v1',true);put('mh_battle_tutorial_seen_v1',true);put('mh_battle_tutorial_guide_shown_v1',true);
put('mh_assistant_selected_v1','mua');put('mh_assistant_unlock_seen_v1',true);put('mh_update_notice_seen_v1',true);put('mh_rhythm_tutorial_seen_v1',true);put('mh_inherited_unique_level_compensation_v1',true);put('mh_masu_level_cap_compensation_notice_seen_v1',true);
// ギフトボックスに長い題名のギフトを並べる(2026-10-21 窓口「ききとの仲良し度 Lv25 のごほ／うび」)。助手4人の仲良し度・お詫び・ログインボーナス・ミッション・イベントの報酬
const r=[{type:'diamond',amount:1}];const g=(id,title,source)=>({id:'jawrap_'+id,title,source,rewards:r,createdAt:new Date().toISOString(),claimedAt:null});
put('mh_gifts',[...['みゅあ','きき','ももすけ','ドラ'].flatMap(n=>[22,25,28,30].map(lv=>g(n+lv,`${n}との仲良し度 Lv${lv} のごほうび`,'assistantBond'))),g('apology','お詫びのしるし','compensation'),g('login','ログインボーナス 7日目','loginBonus'),g('mission','ミッション報酬「ウィークリーコンプリート」','mission'),g('event','第3回 異世界交響祭 の報酬','rhythmEvent')]);});
await page.goto(`http://localhost:${PORT}/monster-hero/index.html`,{waitUntil:'load',timeout:60000});
await page.waitForFunction(()=>document.body?.innerText.includes('TAP TO START'),{timeout:40000});
await page.getByRole('button',{name:'TAP TO START'}).click({force:true});await passTitle(page, {timeout:30000});
await page.waitForFunction(()=>!!document.querySelector('main.mh-home-scene'),{timeout:40000});
const dismiss=async()=>{for(let i=0;i<14;i++){const did=await page.evaluate(()=>{const inO=el=>{for(let e=el;e&&e!==document.body;e=e.parentElement){const s=getComputedStyle(e);if(s.position==='fixed'||(s.position==='absolute'&&Number(s.zIndex)>=40))return true;}return false;};const l=[...document.querySelectorAll('button')].filter(b=>inO(b)&&/^(確認|閉じる|OK|受け取る|次へ|(?:分|わ)かった|はい|スキップ|あとで読む)$/.test((b.innerText||'').replace(/\s+/g,' ').trim()));if(!l.length)return false;l[0].click();return true;});if(!did)break;await page.waitForTimeout(300);}};
await dismiss();
// 新しい見た目のホームの看板は、字が絵や分けた字で、名前は aria-label にある。字で見つからない時は名前で探す(2026-12-23)
const clickText=re=>page.evaluate(p=>{const q=new RegExp(p),all=[...document.querySelectorAll('button')],b=all.find(x=>q.test((x.innerText||'').replace(/\s+/g,' ').trim()))||all.find(x=>q.test((x.getAttribute('aria-label')||'').trim()));if(b)b.click();return !!b;},re);
const screens=[['ヘルプ',[]],['プロフィール',['^テスト']],['ダイヤ・アシスト',['^マーケット','ダイヤ ?ショップ','^アシスト$']],['ダイヤ・アイテム',['^マーケット','ダイヤ ?ショップ','^アイテム$']],['ダイヤ・着替え',['^マーケット','ダイヤ ?ショップ','^着替え$']],['ブリーダーP',['^マーケット','ブリーダーP']],['ブリーダーP・フレーム',['^マーケット','ブリーダーP','^フレーム$']],['交換所',['^マーケット','アイテム ?交換']],['ビートP・円盤石',['^マーケット','ビートP ?交換']],['ビートP・アイテム',['^マーケット','ビートP ?交換','^アイテム$']],['ビートP・強化素材',['^マーケット','ビートP ?交換','^強化素材$']],['ビートP・アイコン',['^マーケット','ビートP ?交換','^アイコン$']],['ビートP・着替え',['^マーケット','ビートP ?交換','^着替え$']],['モンヒロビート',['^モンヒロビート( |$)']],['曲えらび',['モンヒロビート$','ソロライブ']],['HOME',[]],['マーケット',['^マーケット']],['ダイヤショップ',['^マーケット','ダイヤ ?ショップ']],['神殿',['^神殿']],['ギフト',['^ギフト']],['ミッション',['^ミッション']],['M/B管理',['^M/B管理']],['M/B管理・助手が1人来ている',['^M/B管理']],['M/B管理・助手が大勢来ている',['^M/B管理']],['設定',[]],['モンヒロバトル',['^モンヒロバトル( |$)']]];
// ビートP交換所の「アイコン」「着替え」は、行事の衣装を売っている間だけ出るタブ。販売が終わった日(2026-12-31 4:00)から「ボタンが無い」と落ちたので、
//   この2つだけは、売っている日(クリスマスの販売が終わる3日前。日付は本体から読む)の時計で開く。ほかの画面は今日のまま
const SALE_TABS=['ビートP・アイコン','ビートP・着替え'];
await page.addInitScript(()=>{const m=/^mh-check-clock:(\d+)$/.exec(window.name);if(!m)return;const D=Date,gap=Number(m[1])-D.now();window.Date=class extends D{constructor(...a){if(a.length)super(...a);else super(D.now()+gap);}static now(){return D.now()+gap;}};});
for(const [name,steps] of screens){await page.evaluate(v=>{window.name=v;},SALE_TABS.includes(name)?`mh-check-clock:${SALE_DAY}`:'');await page.goto(`http://localhost:${PORT}/monster-hero/index.html`).catch(()=>{});
await page.waitForFunction(()=>document.body?.innerText.includes('TAP TO START'),{timeout:40000});await page.getByRole('button',{name:'TAP TO START'}).click({force:true});await passTitle(page, {timeout:30000});await page.waitForFunction(()=>!!document.querySelector('main.mh-home-scene'),{timeout:40000});await dismiss();
if(name==='設定')await page.evaluate(()=>document.querySelector('button[aria-label="設定"]')?.click());
// ヘルプは設定の画面の下のほうにある。「^ヘルプ」の字では押せず設定の画面で止まっていた(2026-11-14 クラフト21。目次の札の折れを見逃していた)。見える所へ出してから押す
if(name==='ヘルプ'){await page.evaluate(()=>document.querySelector('button[aria-label="設定"]')?.click());await page.waitForTimeout(1000);const hb=page.getByRole('button',{name:/^ヘルプ/}).first();/* 名前が「ヘルプ」で始まる札。助手の吹き出し(「更新履歴とヘルプ…」)にも字があり、最後の1つを押すと吹き出しを押していた(2026-12-09 夜の全検査) *//* 台が遅いと、ホームで始まるお話が設定を開いたあとに出て、ヘルプにかぶさる(2026-12-24 CI。CPUを4倍遅くすると毎回)。閉じてから押し直す */for(let k=0;k<3;k++){await hb.scrollIntoViewIfNeeded().catch(()=>{});if(await hb.click({timeout:5000}).then(()=>true,()=>false)&&await page.waitForFunction(()=>document.body.innerText.includes('攻略情報局'),undefined,{timeout:10000}).then(()=>true,()=>false))break;await dismiss();}await page.waitForTimeout(1200);}
// 助手が M/B管理に来ている時の帯は、日と時間で出たり出なかったりする(2026-12-22: CI でだけ「(あと／1人)」が落ちていた)。来ている状態を作って、いつでも同じ物を見る
const guests=name.includes('1人来ている')?1:name.includes('大勢来ている')?99:0;
for(const st of steps){if(!(await clickText(st)))ok(`幅${W} ${name}: 「${st}」のボタンが見つかる`,false);await page.waitForTimeout(900);await dismiss();}
// 助手の暮らしとマスモンの保存は M/B管理を開いた時に読まれる。開いたまま状態を作り、帯に描き直しの合図(AMGR_STORE.subs)を送る。
// 測る間に暮らしが読み直されても同じになるように、測る直前にもう一度作る(putGuests)
const putGuests=()=>page.evaluate(n=>{const life=ASSISTANT_LIFE_STORE.state.life;if(!life)return 0;life.groups=[];life.solo={};let k=0;for(const id of ASSISTANT_LIFE_HOUSE_ORDER){life.solo[id]={place:'ranch',doing:'walk',reason:null};if(!assistantMasmonRanchRowInfo(id)||++k>n)delete life.solo[id];}AMGR_STORE.subs.forEach(f=>f());return assistantMasmonRanchIds().length;},guests);
if(guests){await page.waitForFunction(()=>{const l=ASSISTANT_LIFE_STORE.state.life;return l&&Number.isInteger(l.abs)&&ASSISTANT_LIFE_HOUSE_ORDER.some(id=>amgrRowsOf(id).length>0);},undefined,{timeout:20000}).catch(()=>{});await page.waitForTimeout(800);await putGuests();await page.waitForFunction(n=>{const b=document.querySelector('[data-amgr-band-open]'),g=document.querySelectorAll('[data-amgr-band-guests] span').length;return !!b&&(n>1||(/あと/.test(b.innerText)?/あと1人/.test(b.innerText):g===1));},guests,{timeout:5000}).catch(()=>{});await putGuests();}
await page.waitForTimeout(600);const r=await page.evaluate(SCAN);
if(guests)ok(`幅${W} ${name}: 助手が来ている帯のボタンが出ている`,await page.evaluate(n=>{const b=document.querySelector('[data-amgr-band-open]'),g=document.querySelectorAll('[data-amgr-band-guests] span').length;if(!b)return false;/* 新しい見た目(HOME_REFRESH)のボタンは「チケットを使う」だけで、人数を書かない。上に並ぶ名前の数で見る */if(/^チケットを使う$/.test(b.innerText.trim()))return n>1?g>1:g===1;return (n>1?/あと[2-9]人/:/あと1人/).test(b.innerText);},guests),await page.evaluate(()=>`${document.querySelector('[data-amgr-band-open]')?.innerText||''}・名前 ${document.querySelectorAll('[data-amgr-band-guests] span').length}`));
// ボタンの名前が変わると、HOME のまま測って「OK」になっていた(2026-12-22)
if(name==='モンヒロビート'||name==='モンヒロバトル')ok(`幅${W} ${name}: その画面まで開いた(HOME で止まっていない)`,await page.evaluate(()=>!document.querySelector('main.mh-home-scene')));
if(name==='ヘルプ')ok(`幅${W} ヘルプ: ヘルプの画面まで開いた(設定の画面で止まっていない)`,await page.evaluate(()=>document.body.innerText.includes('攻略情報局')));
// ギフトは長い題名のギフトが画面の下にも並ぶので、1枚ずつ見える所へ出して数える(2026-10-21)
if(name==='ギフト'){const n=await page.evaluate(()=>document.querySelectorAll('.mh-gift-card,.rfb-gift').length);const seen=new Set(r.map(x=>x.at));
  for(let i=0;i<n;i++){await page.evaluate(i=>document.querySelectorAll('.mh-gift-card,.rfb-gift')[i]?.scrollIntoView({block:'center'}),i);await page.waitForTimeout(80);
    for(const x of await page.evaluate(SCAN)){if(!seen.has(x.at)){seen.add(x.at);r.push(x);}}}
  ok(`幅${W} ギフト: 長い題名のギフトまで見た`,n>=20,`${n}枚`);}
// JA_WRAP_SHOTS=<フォルダ> を付けると、画面ごとの写しを残す(直す前後を見比べる用)
if(process.env.JA_WRAP_SHOTS){fs.mkdirSync(process.env.JA_WRAP_SHOTS,{recursive:true});await page.screenshot({path:path.join(process.env.JA_WRAP_SHOTS,`${W}-${name.replace(/[\/・]/g,'-')}.jpg`),type:'jpeg',quality:60});}
// HOME のレイドの札は、いまの段階の文しか出ないので、段階ごとの文(男爵〜大王・ぱんぷきん)に差し替えて数える(2026-10-20)
if(name==='HOME'){const titles=['ジャック男爵','ジャック子爵','ジャック伯爵','ジャック公爵','ジャック大王'].map(n=>[n,'あらわれた！']).concat([['ぱんぷきん','遊びに来た！']]);
  const has=await page.evaluate(()=>!!document.querySelector('[data-home-raid-jack-title]'));
  if(has){for(const [who,rest] of titles){const rr=await page.evaluate(([who,rest,scanSrc])=>{const el=document.querySelector('[data-home-raid-jack-title]');el.innerHTML='';el.append(who+'が',document.createElement('wbr'),rest);return (new Function('return ('+scanSrc+')'))()();},[who,rest,SCAN.toString()]);
    ok(`幅${W} HOME のレイドの札「${who}が${rest}」が言葉の途中で折れていない`,rr.length===0,rr.map(x=>`「${x.at}」`).join(' / '));}}}
// 時期や日によって出る文が変わる物は、出うる文を全部、本物の部品で描いて見る(2026-12-22)
//   お話の窓の上の題(「～落ちたひと／つ～」)/ M/B管理の帯の助手のひとこと(「育てたい／でつ」。助手8人 × 文3通り × 能力 × 名前の長さ)/ 帯の「○○が来ています」(来ている顔ぶれ全部)
if(name==='ミッション'){const all=(kind)=>page.evaluate(async([scanSrc,W,kind])=>{const scan=(new Function('return ('+scanSrc+')'))();
  const items=kind==='title'?[...new Set(EVENT_REPLAYS.flatMap(e=>[e.title,e.titleSecret]).filter(Boolean))].flatMap(title=>['','回想・'].map(prefix=>[StoryTitleLine,{prefix,title}]))
    :kind==='guests'?Array.from({length:(1<<ASSISTANT_LIFE_HOUSE_ORDER.length)-1},(_,m)=>[AmgrBandGuests,{names:ASSISTANT_LIFE_HOUSE_ORDER.filter((_,b)=>(m+1)>>b&1).map(assistantLifeName)}])
    :Object.keys(AMGR_ASK_VOICE).flatMap(id=>[0,1,2].flatMap(abs=>AMG_STATS.flatMap(st=>['モチ','イブちゃん','ほいっぷちゃん'].map(nick=>[AmgrBandAsk,{name:assistantLifeName(id),text:assistantMasmonRanchAskText(id,{nick,stat:st[1]},abs)}]))));
  const wide=kind==='title'?[Math.min(W,448),16,'0 2px']:[W-32,10,'1px'];
  const box=document.createElement('div');box.style.cssText=`position:fixed;left:0;top:0;width:${wide[0]}px;box-sizing:border-box;padding:${wide[1]}px;border:0 solid;border-width:${wide[2]};z-index:2147483647;background:#020617;color:#fff`;document.body.appendChild(box);const root=ReactDOM.createRoot(box);const bad=[];
  for(let i=0;i<items.length;i+=10){ReactDOM.flushSync(()=>root.render(items.slice(i,i+10).map(([C,props],k)=>React.createElement(C,{key:k,...props}))));await new Promise(r=>requestAnimationFrame(r));
    const inBox=box.innerText.replace(/\s/g,'');for(const x of scan()){const w=String(x.at).replace(/[\/\s]/g,'');if(inBox.includes(w))bad.push(x);}}
  root.unmount();box.remove();return {n:items.length,bad};},[SCAN.toString(),W,kind]);
  for(const [kind,label] of [['title','お話の題'],['ask','M/B管理の帯の助手のひとこと'],['guests','M/B管理の帯の「○○が来ています」']]){const res=await all(kind);
    ok(`幅${W} ${label} ${res.n}通りが、言葉の途中や最後の1〜2字だけで折れていない`,res.n>=20&&res.bad.length===0,res.bad.slice(0,6).map(x=>`「${x.at}」`).join(' / '));}}
// ミッションの報酬は曜日・週で替わり、その日の物しか画面に出ない(「ほかほかおにぎ／り」が土曜にだけ落ちた。2026-12-26)。報酬になる物の名前を全部、本物の札の形で描いて見る
if(name==='ミッション'){const res=await page.evaluate(async(scanSrc)=>{const scan=(new Function('return ('+scanSrc+')'))(),E=React.createElement;
  const rs=[...Object.keys(GIFT_REWARD_LABELS).map(type=>({type,amount:1})),...[...BREEDER_MARKET_ITEMS.filter(i=>i.type==='item'),HERO_PROOF_ITEM,HERO_PROOF_SHARD_ITEM].map(i=>({type:'gameItem',itemId:i.id,amount:1}))];
  const box=document.createElement('div');box.className='rfb-list';document.querySelector('.rfb-list').prepend(box);const root=ReactDOM.createRoot(box),bad=[];let drawn=0;
  for(const n of [1,4])for(let i=0;i<rs.length;i+=n){ReactDOM.flushSync(()=>root.render(E('article',{key:n+'-'+i,className:'rfb-quest'+(n>1?' multi':''),'data-mission-state':'open'},E('div',{className:'rfb-gets'},rs.slice(i,i+n).map((r,k)=>E(RfReward,{key:k,reward:r,size:n>1?36:44}))))));
    box.scrollIntoView({block:'center'});drawn+=box.querySelectorAll('.rfb-rname').length;const inBox=box.innerText.replace(/\s/g,'');for(const x of scan())if(inBox.includes(String(x.at).replace(/[\/\s]/g,'')))bad.push(x);}
  root.unmount();box.remove();return {drawn,n:rs.length,bad};},SCAN.toString());
  ok(`幅${W} ミッションの報酬の名前 ${res.n}通りが、言葉の途中や最後の1〜2字だけで折れていない`,res.n>=50&&res.drawn===res.n*2&&res.bad.length===0,res.bad.slice(0,6).map(x=>`「${x.at}」`).join(' / '));}
ok(`幅${W} ${name}: 札が言葉の途中で折れず、文の最後の1〜2字だけが次の行へ落ちていない`,r.length===0,r.slice(0,4).map(x=>`[${x.kind||'言葉の途中'}]「${x.at}」(${x.fs})`).join(' / '));}
await page.close();});
await browser.close();server.close();
console.log(failed===0?'\nすべてOK':`\n${failed}件NG`);process.exit(failed===0?0:1);})();
