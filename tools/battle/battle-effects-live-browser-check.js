require('../shared-serve'); // :8899 が無ければ立てる
// タクティクスバトルの効果が、本物の戦いの中で説明どおりに働くかを確かめる(2026-12-22)。
//
//   node tools/battle/battle-effects-live-browser-check.js
//
// デバッグの戦いを開き、画面のボタンと同じ処理(敵の番・カードを使う)を走らせて、盤面のライフなどを比べる。
// 配る JS に1行だけ足し(配信の途中で差し込む。ファイルは変えない)、画面の中の処理を名前で呼べるようにしている(wallet-screens-browser-check.js と同じ)。
//   ・天河の契りの分け合い ・九尾幻灯の狐火の盾 ・スエゾーの眼力 ・供モンのオリヒメのEX ・あつの挑発でたまる黒音符
const { chromium } = require('playwright');
const { passTitle } = require('../boot/pass-boot');
const { eventStorySeed } = require('../boot/quiet-boot-seed');
const URL = process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html';
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const PARTY_A = ['Orihime', 'Suezo', 'Kyubi', 'Golem'], PARTY_B = ['Suezo', 'Orihime', 'Kuromy', 'Golem'];

(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.route(/\/(game\/60-app|game-system\.compiled)\.js/, async (route) => {
    const res = await route.fetch();
    await route.fulfill({ response: res, body: (await res.text()).replace(/const claimGiftIds\s*=\s*async/, (m) => `window.__APP=(code)=>eval(code);${m}`) });
  });
  await page.route(/supabase\.co/, (r) => r.abort());
  await page.addInitScript((ids) => {
    window.__rnd = Math.random;
    const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    ['mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_kiki_intro_seen_v1', 'mh_momosuke_intro_seen_v1', 'mh_inherited_unique_level_compensation_v1', 'mh_masu_migrated'].forEach((k) => put(k, true));
    put('mh_breeder_name', '効果の確かめ'); put('mh_breeder_icon', 'Mocchi'); put('mh_unlocked_monsters', ['Mocchi', ...ids]);
  }, [...new Set([...PARTY_A, ...PARTY_B])]);
  await page.addInitScript(eventStorySeed());
  // body は (g) => … の文字列。g(名前) はいまの画面が持っている処理や値
  const op = (body) => page.evaluate((c) => (0, eval)(`(async()=>{const g=(n)=>window.__APP(n),wait=(ms)=>new Promise(r=>setTimeout(r,ms)),U=()=>g('tacticsUnitsRef').current.map(u=>u&&u.hp);${c}})()`), body);
  // 戦いを始めてから、敵の予告を「slot の子への通常攻撃」に決める
  const start = (party) => op(`g('setDebugBattle')(true);g('setRunMode')('tacticsPro');g('setBattleMode')('tacticsPro');g('setDifficulty')('Normal');g('setDebugBattleModeId')('tacticsPro');
    g('setDebugPartyIds')(${JSON.stringify(party)});g('setDebugEnemyKey')('Lamia');await wait(400);g('startDebugBattle')(false);await wait(2200);`);
  const AIM = `const aim=async(slot)=>{let a=null;for(let i=0;i<500&&!(a&&a.actionId==='normal');i++)a=g('getNextEnemyAction')(g('enemy'),0,null,{definitions:g('enemyActionDefinitionsFor')('tacticsPro',g('enemy').id,'Normal')});g('setEnemyIntent')({...a,targetSlot:slot});await wait(250);};`;
  // 敵の番だけを走らせる。乱数は「どの抽選にも外れる」値にそろえる
  const enemyTurn = (slot, before = '') => op(`${AIM}await aim(${slot});${before}await wait(150);const log=[];const from=U();Math.random=()=>0.999;const orig=g('tacticsUnitsRef').current;let low=[...from];
    const t=setInterval(()=>U().forEach((v,i)=>{low[i]=Math.min(low[i],v);}),10);await g('handleEnemyTurn')('none',{guardBySlot:{}});clearInterval(t);Math.random=window.__rnd;await wait(300);return {from,low,fires:(g('kyubiRef').current.kitsunebi['2']||{}).fires};`);
  // 手札の1枚目を差し替えて使う
  const play = (find, slot, rnd) => op(`${AIM}await aim(0);const card={...(${find}),uid:Math.random()};g('setHand')(p=>[card,...p.slice(1)]);await wait(200);const from=U(),e=g('enemy').hp;let low=[...from];
    const t=setInterval(()=>U().forEach((v,i)=>{low[i]=Math.min(low[i],v);}),10);Math.random=()=>${rnd};await g('processTurn')([{card:g('hand')[0],handIndex:0,slotIdx:${slot}}]);clearInterval(t);Math.random=window.__rnd;await wait(300);
    return {from,low,dealt:e-g('enemy').hp,turn:g('turnCount'),note:g('sweetStackAt')(2)};`);
  try {
    await page.goto(URL, { waitUntil: 'load', timeout: 60000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await passTitle(page, { timeout: 40000 });
    await page.waitForFunction(() => window.__APP && window.__APP('dataLoaded') && window.__APP('gameState') === 'HOME', null, { timeout: 40000 });
    await start(PARTY_A);
    const lost = (r, i) => r.from[i] - r.low[i];
    const alone = await enemyTurn(0);
    const share = await enemyTurn(0, `g('writeOrihime')('partner','0',3);`);
    check('分け合い: 相方との間合いの差が3なら、2体で半分ずつ受ける(合計は同じ)', lost(alone, 0) > 0 && lost(alone, 3) === 0 && lost(share, 3) > 0 && Math.abs(lost(share, 0) - lost(share, 3)) <= 1 && Math.abs(lost(share, 0) + lost(share, 3) - lost(alone, 0)) <= 1, `前 ${lost(alone, 0)} / 分けて ${lost(share, 0)}+${lost(share, 3)}`);
    await start(PARTY_A);
    const plan = await op(`${AIM}g('writeOrihime')('partner','0',3);await aim(0);await wait(400);return [...document.querySelectorAll('[data-tactics-aimed-damage]')].map(e=>[e.closest('[data-slot-index]')?.dataset.slotIndex||e.parentElement.closest('[data-slot-index]')?.dataset.slotIndex,Number(e.dataset.tacticsAimedDamage),!!e.querySelector('[data-aim-share-mark]')]);`);
    const at = (i) => (plan.find((p) => Number(p[0]) === i) || [])[1];
    check('分け合い: 予定の量が、狙われた子と相方の両方の枠に出る', at(0) === lost(share, 0) && at(3) === lost(share, 3) && plan.some((p) => Number(p[0]) === 3 && p[2]), JSON.stringify(plan));
    const guts = await enemyTurn(0, `g('writeOrihime')('partner','0',3);g('commitTacticsUnits')(g('tacticsUnitsRef').current.map((u,i)=>i===3?{...u,hp:10}:u));const now=g('tacticsExLiveRef').current.now;
      let st=g('applyTacticsExUse')(g('createTacticsExState')(),{def:g('tacticsExDefOf')('Undine'),slot:1,monId:'Suezo',now,target:3});st=g('setTacticsExSpringKind')(st,1,true);g('commitTacticsExState')(st);`);
    check('分け合い: 相方の根性が働き、ライフ1で踏ん張る', guts.low[3] === 1, `10 → ${guts.low[3]}`);
    await start(PARTY_A);
    const bare = await enemyTurn(2);
    await start(PARTY_A);
    const fire = await enemyTurn(2, `g('writeKyubi')('kitsunebi','2',{active:true,fires:3,regen:0,buffTurns:0});`);
    check('狐火の盾: 狐火1つを使って、受けるダメージが半分になる', lost(bare, 2) > 0 && lost(fire, 2) === Math.floor(lost(bare, 2) / 2) && fire.fires === 2, `${lost(bare, 2)} → ${lost(fire, 2)}・残り${fire.fires}`);
    const ATK = `[...g('hand'),...g('deck')].find(c=>c.type==='atk')`;
    await start(PARTY_B);
    const miss = await play(ATK, 0, 0.6);
    await start(PARTY_B);
    const hit = await play(ATK, 0, 0.3);
    check('眼力: 当たったターンは敵が攻撃してこない。外れたら攻撃を受ける', miss.dealt > 0 && lost(miss, 0) > 0 && hit.dealt > 0 && lost(hit, 0) === 0 && hit.turn === 2, `外れ −${lost(miss, 0)} / 当たり −${lost(hit, 0)}`);
    check('供モンのオリヒメは、供モン用のEXになる', (await op(`return g('tacticsExInfo')(1).def.name;`)) === '焦がれ待つ天ノ河');
    await start(PARTY_B);
    const note = await play(`{...g('TEACHING_CARDS').find(c=>c.id==='atsu'),name:'あつの挑発'}`, 2, 0.9);
    check('あつの挑発: クロミーに置いて当てると、黒音符がたまる', note.dealt > 0 && note.note >= 1, `ダメージ ${note.dealt}・黒音符 ${note.note}`);
    check('実行時エラーが出ない', errors.length === 0, errors.slice(0, 2).join(' / '));
    // クラシック: AIコピーも、味方のカードと同じ消費ガッツを自分のガッツから払う
    const pay = await op(`g('setDebugBattle')(true);g('setRunMode')('challenge');g('setBattleMode')('challenge');g('setDebugBattleModeId')('challenge');g('setDebugPartyIds')(${JSON.stringify(PARTY_A)});await wait(300);
      g('setDebugEnemyKey')(g('getDebugEnemyOptions')('challenge')[0].key);await wait(300);g('startDebugBattle')(false);await wait(1500);const slots=g('slots');
      const deck=g('buildDeck')(slots,7,0,g('ownedUniques').map(u=>({...u,evoLevel:7})),[],0),atk=deck.find(c=>c.type==='atk'),uniq=deck.find(c=>c.type==='unique'&&c.ownerSlotIdx===0);
      const need=[atk,uniq].map(c=>g('getCardGuts')(c,0)),payable=(guts)=>g('classicAiCopyPayable')({srcSlot:0,guts,picks:[atk,uniq]}).map(x=>x.cost);
      const plan=(guts)=>{const c=g('planClassicAiCopy')({srcSlot:0,level:2,atk:100,def:50,guts,maxGuts:500,deck:[atk,uniq],discard:[],hand:[],picks:[]});return c.picks.map(x=>x.type);};
      return {need,all:payable(need[0]+need[1]),one:payable(need[0]+need[1]-1),none:payable(0),plan0:plan(0),planAll:plan(500)};`);
    check('AIコピー(クラシック): 攻撃カードも強化した固有技も、味方と同じガッツを払う', pay.need[0] > 0 && pay.need[1] > pay.need[0] && String(pay.all) === String(pay.need) && String(pay.one) === String([pay.need[0]]) && pay.none.length === 0, JSON.stringify(pay));
    check('AIコピー(クラシック): ガッツが足りないカードは選ばず、足りれば選ぶ', pay.plan0.length === 0 && pay.planAll.length === 2);
  } catch (e) { check('最後まで確かめられた', false, String(e).slice(0, 300)); } finally { await browser.close(); }
  console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
