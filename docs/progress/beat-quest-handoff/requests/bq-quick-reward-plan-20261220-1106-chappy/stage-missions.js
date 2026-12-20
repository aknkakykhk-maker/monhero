'use strict';
// GENERATED from monster-hero/src/parts/17-release-changelog-login-missions.jsx @ 7cd365384c19a5ce04fce1b69aa2861641372e1c; compare build-missions.cjs.
const stageBqQuickMissionsV1=(prior,mark,now,count)=>{
const missionRenewMark=normalizeMissionRenewMark(mark);
const missionInSwitch = (type, now=Date.now(), mark=missionRenewMark) => !!mark && mark[type] === missionPeriodOf(type, now);
const missionWithComplete = (type, normal, complete, now) => {
  const inSwitch = missionInSwitch(type, now);
  const list = [...normal];
  if (inSwitch) (MISSION_SWITCH_KEPT[type] || []).forEach(m => { if (!list.some(x => x.id === m.id)) list.push({ ...m }); });
  const target = inSwitch ? Math.min(complete.target, MISSION_SWITCH_OLD_COMPLETE[type]) : complete.target;
  const label = type === 'daily' ? 'デイリー' : type === 'weekly' ? 'ウィークリー' : 'マンスリー';
  const when = type === 'daily' ? '日' : type === 'weekly' ? '週' : '月';
  return [...list, { ...complete, target, condition:`通常${label}${list.length}個のうち${target}個を達成する${inSwitch ? `(切り替えの${when}だけ)` : ''}` }];
};
const missionDailyDefinitions = (now=Date.now()) => missionWithComplete('daily', [
  {id:'daily_login',name:'今日もMonster Hero！',condition:'今日ログインする',key:'login',target:1,rewards:[{type:'diamond',amount:2000}]},
  {id:'daily_battles',name:'好きな遊びを3回',tag:MISSION_TAG_ANY,condition:'バトル・モンヒロビート1曲・カード1戦のどれでも',key:'anyPlays',target:3,rewards:[{type:'beatPoint',amount:50}]},
  // 旧 daily_wins のIDは受取履歴互換のため維持。条件はチャレンジモードのクリア(タクティクスも含む)
  {id:'daily_wins',name:'デイリーチャレンジ',tag:MISSION_TAG_BATTLE,condition:`チャレンジモードを1回クリアする${MISSION_BATTLE_BOTH}`,key:'challengeClears',target:1,rewards:[{type:'rainbowPsyche',amount:10}]},
  {id:'daily_enhance',name:'モンスター育成',condition:'モンスターを1回強化する',key:'enhances',target:1,rewards:[{type:'diamond',amount:3000}]},
  {id:'daily_assistant',name:'助手とふれあう',tag:MISSION_TAG_ASSIST,condition:'助手と1回ふれあう(助手ライフで誘う・会う・渡す/おしゃべり/フレンドの家 のどれか)',key:'assistantTouches',target:1,rewards:[missionItemReward(MISSION_DAILY_ASSIST_ITEMS[missionPeriodWeekday(now)],1)]},
  {...DAILY_ROTATION_MISSIONS[missionPeriodWeekday(now)]},
], {id:'daily_complete',name:'デイリーコンプリート',key:'complete',target:5,rewards:[{type:'diamond',amount:5000},{type:'beatPoint',amount:100},{type:'skipTicketHa',amount:1},missionItemReward('session_ticket',1)],complete:true}, now);
const missionWeeklyDefinitions = (now=Date.now()) => missionWithComplete('weekly', [
  {id:'weekly_logins',name:'継続は力なり',condition:'5日ログインする(同じ日は1回)',key:'loginDays',target:5,rewards:[{type:'diamond',amount:10000}]},
  {id:'weekly_battles',name:'好きな遊び週間',tag:MISSION_TAG_ANY,condition:'好きな遊びを20回(バトル・モンヒロビート1曲・カード1戦のどれでも)',key:'anyPlays',target:20,rewards:[{type:'diamond',amount:10000},{type:'beatPoint',amount:500}]},
  {id:'weekly_enhance',name:'育成週間',condition:'モンスターを10回強化する',key:'enhances',target:10,rewards:[{type:'trainingTicketLarge',amount:3}]},
  // 旧 weekly_wins のIDをクイック枠へ再利用し、同期間の二重受取を防ぐ。
  {id:'weekly_wins',name:'クイック育成',tag:MISSION_TAG_BATTLE,condition:'クイックモードを5回クリアする',key:'quickClears',target:5,rewards:[{type:'rainbowPsyche',amount:50}]},
  // 旧IDは受取履歴互換のため維持。条件はチャレンジモードのクリア(タクティクスも含む)
  {id:'weekly_donations',name:'チャレンジャー',tag:MISSION_TAG_BATTLE,condition:`チャレンジモードを3回クリアする${MISSION_BATTLE_BOTH}`,key:'challengeClears',target:3,rewards:[missionItemReward('hero_proof_shard',3)]},
  {id:'weekly_beat',name:'モンヒロビート週間',tag:MISSION_TAG_BEAT,condition:'モンヒロビートを10曲遊ぶ(またはバトルを10回)',key:'beatPlays',alt:{key:'battles',target:10},target:10,rewards:[{type:'beatPoint',amount:500}]},
  {id:'weekly_card',name:'カード週間',tag:MISSION_TAG_CARD,condition:'MFバトルカードで5回勝つ(またはバトルで10回勝つ)',key:'cardWins',alt:{key:'wins',target:10},target:5,rewards:[{type:'cardPackTicket',amount:2}]},
  {id:'weekly_assistant',name:'ふれあい週間',tag:MISSION_TAG_ASSIST,condition:'助手と5日ふれあう(同じ日は1回)',key:'assistantDays',target:5,rewards:[missionItemReward(MISSION_WEEKLY_ASSIST_ITEMS[missionWeekRotationIndex(now, MISSION_WEEKLY_ASSIST_ITEMS.length)],1)]},
  {...WEEKLY_ROTATION_MISSIONS[missionWeekRotationIndex(now)]},
], {id:'weekly_complete',name:'ウィークリーコンプリート',key:'complete',target:7,rewards:[{type:'diamond',amount:30000},{type:'beatPoint',amount:1000},{type:'rainbowPsyche',amount:50},missionItemReward('hero_proof_shard',5),{type:'skipTicketKyu',amount:1},missionItemReward('session_ticket',3)],complete:true}, now);
const missionMonthlyDefinitions = (now=Date.now()) => missionWithComplete('monthly', [
  {id:'monthly_logins',name:'月間ログイン',condition:'20日ログインする(同じ日は1回)',key:'loginDays',target:20,rewards:[{type:'diamond',amount:50000}]},
  {id:'monthly_battles',name:'月間プレイ',tag:MISSION_TAG_ANY,condition:'好きな遊びを100回(バトル・モンヒロビート1曲・カード1戦のどれでも)',key:'anyPlays',target:100,rewards:[{type:'rainbowPsyche',amount:100}]},
  {id:'monthly_wins',name:'月間勝利',tag:MISSION_TAG_ANY,condition:'好きな遊びで200回勝つ(バトル・カードの勝ち・モンヒロビートのクリア)',key:'anyWins',target:200,rewards:[{type:'trainingTicketLarge',amount:10}]},
  {id:'monthly_daily_completes',name:'デイリーマスター',condition:'デイリーコンプリートを20回達成する',key:'dailyCompletes',target:20,rewards:[{type:'diamond',amount:50000}]},
  {id:'monthly_weekly_completes',name:'ウィークリーマスター',condition:'ウィークリーコンプリートを3回達成する',key:'weeklyCompletes',target:3,rewards:[{type:'rainbowPsyche',amount:200}]},
  {id:'monthly_quick_runs',name:'クイック月間',tag:MISSION_TAG_BATTLE,condition:'クイックモードを20回遊ぶ',key:'quickRuns',target:20,rewards:[{type:'skipTicketKyu',amount:2}]},
  {id:'monthly_challenge_runs',name:'チャレンジ月間',tag:MISSION_TAG_BATTLE,condition:`チャレンジモードを10回プレイする${MISSION_BATTLE_BOTH}`,key:'challengeRuns',target:10,rewards:[{type:'rainbowPsyche',amount:100}]},
  {id:'monthly_pro_clears',name:'プロ月間',tag:MISSION_TAG_BATTLE,condition:`プロモードを10回クリアする${MISSION_BATTLE_BOTH}`,key:'proClears',target:10,rewards:[missionItemReward('hero_proof_shard',10)]},
  {id:'monthly_enhances',name:'育成月間',condition:'モンスターを30回強化する',key:'enhances',target:30,rewards:[{type:'uniqueSkillResetTicket',amount:2}]},
  {id:'monthly_beat',name:'モンヒロビート月間',tag:MISSION_TAG_BEAT,condition:'モンヒロビートを50曲遊ぶ(またはバトルを50回)',key:'beatPlays',alt:{key:'battles',target:50},target:50,rewards:[{type:'beatPoint',amount:2000}]},
  {id:'monthly_card',name:'カード月間',tag:MISSION_TAG_CARD,condition:'MFバトルカードで20回勝つ(またはバトルで50回勝つ)',key:'cardWins',alt:{key:'wins',target:50},target:20,rewards:[{type:'cardPackTicket',amount:5}]},
  {id:'monthly_assistant',name:'ふれあい月間',tag:MISSION_TAG_ASSIST,condition:'助手と20日ふれあう(同じ日は1回)',key:'assistantDays',target:20,rewards:[missionItemReward('buddy_trait_seed',1)]},
], {id:'monthly_complete',name:'マンスリーコンプリート',key:'complete',target:9,rewards:[{type:'diamond',amount:100000},{type:'beatPoint',amount:3000},{type:'rainbowPsyche',amount:300},{type:'rainbowTranscendFruit',amount:1},missionItemReward('skip_ticket_kiwami',1),missionItemReward('session_ticket',10),missionItemReward(MISSION_MONTHLY_FURNITURE[missionMonthRotationIndex(now, MISSION_MONTHLY_FURNITURE.length)],1)],complete:true}, now);
const normalizeMissions = (value,now=Date.now()) => {
  const dailyPeriod=missionDailyPeriod(now), weeklyPeriod=missionWeeklyPeriod(now), monthlyPeriod=missionMonthlyPeriod(now), old=value&&typeof value==='object'?value:{};
  const dailySame=old.dailyPeriod===dailyPeriod, weeklySame=old.weeklyPeriod===weeklyPeriod, monthlySame=old.monthlyPeriod===monthlyPeriod;
  const counts=(same,v)=>{ const base=emptyMissionCounts(); if(!same||!v||typeof v!=='object')return base; const o={...base,...v}; Object.keys(base).forEach(k=>{ const n=Number(o[k]); o[k]=Number.isFinite(n)&&n>0?n:0; }); return o; };
  const state={version:2,dailyPeriod,weeklyPeriod,monthlyPeriod,daily:counts(dailySame,old.daily),weekly:counts(weeklySame,old.weekly),monthly:counts(monthlySame,old.monthly),sentDaily:dailySame&&Array.isArray(old.sentDaily)?old.sentDaily:[],sentWeekly:weeklySame&&Array.isArray(old.sentWeekly)?old.sentWeekly:[],sentMonthly:monthlySame&&Array.isArray(old.sentMonthly)?old.sentMonthly:[],weeklyLoginDays:missionDayList(weeklySame,old.weeklyLoginDays),monthlyLoginDays:missionDayList(monthlySame,old.monthlyLoginDays),monthlyDailyCompletePeriods:missionDayList(monthlySame,old.monthlyDailyCompletePeriods),monthlyWeeklyCompletePeriods:missionDayList(monthlySame,old.monthlyWeeklyCompletePeriods),
    // 助手とふれあった日(2026-11-08 に足した。同じ日は1回)
    weeklyAssistantDays:missionDayList(weeklySame,old.weeklyAssistantDays),monthlyAssistantDays:missionDayList(monthlySame,old.monthlyAssistantDays)};
  // 月途中の初導入や月替わりでは、導入前・前月中に既に終わっていた現在期間の
  // コンプリートを遡及加算しない。期間IDだけ記録し、次の新しい期間から数える。
  if(!monthlySame){
    const completed=(type)=>{ const defs=missionDefsAt(type,now), c=defs.find(m=>m.complete); return !!c&&missionValue(state,type,c,defs)>=c.target; };
    if(dailySame&&completed('daily'))state.monthlyDailyCompletePeriods=[dailyPeriod];
    if(weeklySame&&completed('weekly'))state.monthlyWeeklyCompletePeriods=[weeklyPeriod];
  }
  return state;
};
const missionDefsAt = (type, now=Date.now()) => (type === 'daily' ? missionDailyDefinitions(now) : type === 'weekly' ? missionWeeklyDefinitions(now) : missionMonthlyDefinitions(now));
const reconcileMonthlyMissionCompletions = (value,now=Date.now()) => {
  // 定義は渡された時刻のもの(日替わり・週替わりが今の期間とそろうように)
  const dailyDefs=missionDefsAt('daily',now), weeklyDefs=missionDefsAt('weekly',now);
  const state=normalizeMissions(value,now), dailyComplete=dailyDefs.find(m=>m.complete), weeklyComplete=weeklyDefs.find(m=>m.complete);
  if(dailyComplete&&missionValue(state,'daily',dailyComplete,dailyDefs)>=dailyComplete.target&&!state.monthlyDailyCompletePeriods.includes(state.dailyPeriod)){
    state.monthlyDailyCompletePeriods=[...state.monthlyDailyCompletePeriods,state.dailyPeriod];
    state.monthly.dailyCompletes=(Number(state.monthly.dailyCompletes)||0)+1;
  }
  if(weeklyComplete&&missionValue(state,'weekly',weeklyComplete,weeklyDefs)>=weeklyComplete.target&&!state.monthlyWeeklyCompletePeriods.includes(state.weeklyPeriod)){
    state.monthlyWeeklyCompletePeriods=[...state.monthlyWeeklyCompletePeriods,state.weeklyPeriod];
    state.monthly.weeklyCompletes=(Number(state.monthly.weeklyCompletes)||0)+1;
  }
  return state;
};
let state=prior;for(let i=0;i<count;i++){const next=normalizeMissions(state,now); next.daily.quickClears=(Number(next.daily.quickClears)||0)+1; next.weekly.quickClears=(Number(next.weekly.quickClears)||0)+1;state=reconcileMonthlyMissionCompletions(next,now);} return state;
};
