const T='/tmp/claude-0/s/522633182774/scratchpad/ch2x/tools/mode/';const A=require(T+'beat-quest-port-new-arms');const {journey}=require(T+'beat-quest-port-journey');const {fight}=require(T+'beat-quest-port-run');
const D={};const [,,PK,L,P,N]=process.argv;
const measure=(s,o,st)=>{const d=D[o.no]=D[o.no]||{life:0,nb:0,one:0,on:0,sum:0,act:0,ally:0,dealt:0,ph:0,win:0,tot:0,hp:0,spd:0,def:0,big:0,nasty:0,down:0,lv:0,bw:0};let f=1;
const adn=b=>{let n=0;for(const m of b.members){const a=m.ad||{};for(const k in a){const v=a[k];if(v&&typeof v==='object')n++}}return n};
const r=fight(s,{...o,observe:b=>{if(b.foe.kind==='boss'&&f){f=0;d.nb++;d.life+=b.foe.hpMax;d.spd+=b.foe.speed;d.def+=b.foe.def;d.ph+=b.members.reduce((x,m)=>x+m.hpMax,0)}},trace:(b,a)=>{if(b.foe.kind!=='boss')return;const g=b.foe.hp-a.foe.hp;if(g>0){d.dealt+=g;d.ally++}const h=a.log.slice(b.log.length).find(x=>x.k==='foe');if(h){d.act++;h.vs.forEach(v=>{if(v>0){d.one+=v;d.on++;d.sum+=v}})}}},st);
d.tot++;d.win+=r.win?1:0;d.hp+=r.win?r.hp:0;return r};
const plan={...A.planFor(+L?'team':'direct'),laps:+L,practice:+P,measure,measureFrom:1};for(let i=0;i<+N;i++)journey(PK,plan,i);console.log(JSON.stringify(D));
