// 印を入れて組んだ版で、カードのブラウザ検査を全部(4本ずつ・同じポートの物は重ねない)。使い方は docs/progress/handoff/card-2026-12-23.md
const fs=require('fs'),cp=require('child_process');const W=process.argv[2],OUT=process.argv[3],only=process.argv[4];fs.mkdirSync(OUT,{recursive:true});
const dir=W+'/tools/card/';let files=fs.readdirSync(dir).filter(f=>/-check\.js$/.test(f)&&/playwright/.test(fs.readFileSync(dir+f,'utf8')));if(only)files=only.split(',');
const times=JSON.parse(fs.readFileSync(W+'/tools/run-checks-times.json'));const T=(f)=>Number((times.times||times)['card/'+f])||60;
const port=(f)=>{const s=fs.readFileSync(dir+f,'utf8');const m=s.match(/PORT\s*=\s*[^;\n]*?(\d{4})/)||s.match(/listen\((\d{4})/);return m?m[1]:f};
files.sort((a,b)=>T(b)-T(a));const busy=new Set();let run=0;const t0=Date.now();console.log(files.length+'本');
const next=()=>{while(run<4){const i=files.findIndex(f=>!busy.has(port(f)));if(i<0)break;const f=files.splice(i,1)[0],p=port(f);busy.add(p);run++;const s=Date.now();const o=fs.openSync(OUT+'/'+f+'.log','w');const c=cp.spawn('timeout',['600','node','tools/card/'+f],{cwd:W,stdio:['ignore',o,o]});c.on('exit',k=>{run--;busy.delete(p);fs.appendFileSync(OUT+'/sum.txt',`${k===0?'OK':'NG'+k} ${((Date.now()-s)/1000).toFixed(0)}秒 ${f}\n`);next()})}if(!run&&!files.length)console.log('全部終わり '+((Date.now()-t0)/60000).toFixed(1)+'分')};next();
