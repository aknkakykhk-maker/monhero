// せりふごとの表情の選び直し。変えた所だけ書く。
const fs=require('fs'),vm=require('vm');const F='/home/user/monhero/monster-hero/src/parts/79-xmas-special.jsx';
const book=JSON.parse(fs.readFileSync('/home/user/monhero/monster-hero/data/xmas-special-2026.json'));
let s=fs.readFileSync(F,'utf8');
const git=require('child_process').execSync('git -C /home/user/monhero show origin/main:monster-hero/src/parts/79-xmas-special.jsx',{maxBuffer:1e8}).toString();
const cut=t=>{const a=t.indexOf('const xmasSpecialExpressions = {'),b=t.indexOf('\n};\n',a)+4;return[a,b]};
const load=t=>{const [a,b]=cut(t);const c={};vm.runInNewContext(t.slice(a,b)+';this.E=xmasSpecialExpressions',c);return JSON.parse(JSON.stringify(c.E))};
const old=load(git),E=load(git);
const O={n:'normal',h:'happy',e:'excited',w:'wink',s:'surprise',t:'troubled',c:'crying',a:'angry'};
const P=JSON.parse(fs.readFileSync(__dirname+'/expr.json'));
const rows=[];
for(const [n,m] of Object.entries(P)){
  for(const [k,list] of Object.entries(m)) for(const i of list){
    const mood=O[k];if(!book[n-1][1][i][1])throw Error(n+'-'+i+' は地の文');
    const was=Object.keys(E[n]||{}).find(x=>E[n][x].includes(i))||'normal';
    if(was===mood){console.log('同じ',n,i);continue}
    if(was!=='normal')E[n][was]=E[n][was].filter(x=>x!==i);
    if(mood!=='normal')(E[n][mood]=E[n][mood]||[]).push(i),E[n][mood].sort((a,b)=>a-b);
    rows.push([+n,i,book[n-1][1][i][1],book[n-1][1][i][0],was,mood]);
  }
}
const [a,b]=cut(s);const block=s.slice(a,b).split('\n');const titles={};block.forEach(l=>{const m=l.match(/^  (\d+):\{\s*(\/\/.*)$/);if(m)titles[m[1]]=m[2]});
let out='const xmasSpecialExpressions = {\n';
for(const n of Object.keys(E)){out+=`  ${n}:{  ${titles[n]||''}\n`;for(const k of ['happy','excited','wink','surprise','troubled','crying','angry'])if(E[n][k]?.length)out+=`    ${k}:[${E[n][k].join(',')}],\n`;out+='  },\n'}
out+='};\n';
fs.writeFileSync(F,s.slice(0,a)+out+s.slice(b));
rows.sort((x,y)=>x[0]-y[0]||x[1]-y[1]);fs.writeFileSync(__dirname+'/expr-diff.json',JSON.stringify(rows));console.log('変えた',rows.length);
