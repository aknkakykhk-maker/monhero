// 点が線に乗る bossAtk を求める。ライフ・防御・速さは引数の表のまま
const fs=require('fs'),{execFileSync}=require('child_process');process.chdir('/home/user/monhero');
const F='monster-hero/src/parts/39-beat-quest-turn.jsx';
const want=JSON.parse(process.argv[2]||'{}'), over=JSON.parse(process.argv[3]||'{}'); // want: {21:{hp:実数,def,speed,atk?}} / over: 線に対する倍率
const row=(no)=>new RegExp('(\\n  '+no+': Object\\.freeze\\(\\{ roadHp: )([\\d.]+)(, roadAtk: )([\\d.]+)([^\\n]*\\n    bossHp: )([\\d.]+)(, bossDef: )([\\d.]+)(, bossAtk: )([\\d.]+)(, bossSpeed: )([\\d.]+)');
const put=(no,o)=>{let s=fs.readFileSync(F,'utf8');const m=row(no).exec(s);if(!m)throw Error(no);const v={rhp:m[2],ratk:m[4],hp:m[6],def:m[8],atk:m[10],spd:m[12],...o};s=s.replace(m[0],m[1]+v.rhp+m[3]+v.ratk+m[5]+v.hp+m[7]+v.def+m[9]+v.atk+m[11]+v.spd);fs.writeFileSync(F,s);return v;};
const total=()=>{const o=`${process.env.TMPDIR||'/tmp'}/total-solve.json`;execFileSync('node',['tools/mode/beat-quest-port-total.js','--who','base','--from','21','--to','30','--game','--samples','3','--tries','4','--json',o]);const j=JSON.parse(fs.readFileSync(o));return j.base||j;};
for(const [no,o] of Object.entries(want))put(no,o);
for(let t=0;t<3;t++){const R=total();for(let no=21;no<=30;no++){const r=R[no];if(!r||!r.point){console.log(no,'測れない');continue;}const L=r.line*(over[no]||1);const cur=put(no,{});if(t<2)put(no,{atk:Math.max(.1,cur.atk*(L/r.point)**2).toFixed(2)});if(t===2)console.log(no,r.name,'HP',Math.round(r.hp),'atk',cur.atk,'点',Math.round(r.point),'線',Math.round(r.line),'比',(r.point/r.line).toFixed(2),'被害',Math.round(r.sum),'1撃%',Math.round(r.frac));}}
