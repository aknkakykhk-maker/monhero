// 第12章の3話で、山場に入ってからライガーの技の選び方だけを変えて比較する。
// リポジトリ直下で C.patch と前回の measure.patch を当ててから実行。
'use strict';
const fs = require('node:fs'), path = require('node:path');
const dir = path.resolve('tools/mode');
const { Q, prepare, fieldOf, fight, recommended } = require(path.join(dir, 'beat-quest-measure.js'));
const chapter = fs.readFileSync(path.join(dir, 'beat-quest-chapter-balance.js'), 'utf8');
const profiles = new Function('Q','recommended',chapter.slice(chapter.indexOf('const lvOf'), chapter.indexOf('const rows ='))+'return PROFILES;')(Q, recommended);
// 3話での違いの切り分け。自動選択・ライガーの「かみつき」だけを山場で選ぶ場合を同じ乱数で測る。
// ライガーが「かみつき」を使えない時は自動選択へ戻す。敵、装備、ダメージや成績の計算はそのまま。
const turnNow=Q.beatQuestTurnNow, pick=Q.beatQuestPickTechFor;
let mountain=false, preferBite=false, bites=0;
Q.beatQuestTurnNow=st=>{mountain=st.foe.kind==='boss';return turnNow(st);};
Q.beatQuestPickTechFor=(m,rate)=>{
  if (!mountain || m.sp!=='Tiger') return pick(m,rate);
  const tech=Q.beatQuestTechById(m.sp,'sk-0386',m);
  const can=m.techs.includes('sk-0386') && tech?.name==='かみつき' && Q.beatQuestTechCost(tech)<=m.guts;
  const id=preferBite&&can ? 'sk-0386' : pick(m,rate);
  if(id==='sk-0386')bites++;
  return id;
};
for(const no of [111,119,120]){
  const boss=Q.beatQuestStoryBossOf(no), normal={...profiles[1].make(no),armor:'none'};
  for(const [key,opts,bite] of [['装備なし',profiles[0].make(no),false],['武器だけ',normal,false],['武器だけ・かみつき優先',normal,true]]){
    const set=prepare({field:fieldOf(no),...opts});
    preferBite=bite;bites=0;
    let wins=0;
    for(let i=0;i<60;i++){
      const r=fight(set,{boss,difficulty:2,seed:52000+no*1000+i,mean:0.8,story:no,notes:true});
      if(r.win)wins++;
    }
    console.log(no,key,wins+'勝/60回','かみつき'+bites+'回');
  }
}
