// 読み方によらず、本体の一か所を書きかえて配る
const fs=require('fs'),{Readable}=require('stream');const LIST=process.env.MUT.split('&&&').map(x=>x.split('=>>')),[A]=LIST[0],hit=f=>/game-system\.compiled\.js$/.test(String(f));let c;const raw=fs.readFileSync;
const body=f=>{if(!c){const t=raw.call(fs,f,'utf8');let u=t;for(const [a,b] of LIST){if(!new RegExp(a).test(u)){console.log('外す所が無い',a);process.exit(2)}u=u.replace(new RegExp(a),b)}c=Buffer.from(u);console.log('書きかえて配る')}return c};
fs.readFileSync=function(f,...a){return hit(f)?body(f):raw.call(this,f,...a)};
const rf=fs.readFile;fs.readFile=function(f,...a){return hit(f)?a[a.length-1](null,body(f)):rf.call(this,f,...a)};
const cr=fs.createReadStream;fs.createReadStream=function(f,...a){return hit(f)?Readable.from([body(f)]):cr.call(this,f,...a)};
const p=fs.promises.readFile;fs.promises.readFile=async function(f,...a){return hit(f)?body(f):p.call(this,f,...a)};
const st=fs.statSync;fs.statSync=function(f,...a){const s=st.call(this,f,...a);if(hit(f))s.size=body(f).length;return s};
