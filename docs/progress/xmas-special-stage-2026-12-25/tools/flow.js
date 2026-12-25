const fs=require('fs'),vm=require('vm');const R='/home/user/monhero/monster-hero/';const babel=require('/home/user/monhero/tools/node_modules/@babel/core');
const book=JSON.parse(fs.readFileSync(R+'data/xmas-special-2026.json'));
const s=fs.readFileSync(R+'src/parts/79-xmas-special.jsx','utf8');const a=s.indexOf('const xmasSpecialExpressions'),b=s.indexOf('function XmasIllustration');
const c={};vm.runInNewContext(babel.transformSync(s.slice(a,b)+';this.P=xmasPeopleAt;this.G=xmasGuestIds;this.In=xmasIn;this.H=xmasHeld;this.S=xmasPortraitSceneStarts;this.Plan=xmasStagePlan',{presets:[['/home/user/monhero/tools/node_modules/@babel/preset-react',{runtime:'classic'}]],babelrc:false,configFile:false}).code,c);
module.exports={c,book};
if(require.main===module){for(const n of process.argv[2].split(',').map(Number)){const rows=book[n-1][1];let p='',ch=0,out=[];
 rows.forEach((r,i)=>{const q=c.P(n,rows,i).sort((x,y)=>x.lane-y.lane).map(x=>x.lane+x.id+'.'+x.mood.slice(0,2)).join(' ')+' |'+c.G(n,i).join(',')+(c.In(c.H[n],i)?' *'+c.In(c.H[n],i).slice(2).join('→'):'');const k=q.replace(/\.\w\w/g,'');if(k!==p){if(c.S[n].includes(i))out.push('--');else ch++;out.push(i+':'+q);p=k}});
 console.log('第'+n+'話 顔ぶれの変わる段落',ch,'/',rows.length,Math.round(ch/rows.length*100)+'%');if(process.argv[3])console.log(out.join('\n'))}}
