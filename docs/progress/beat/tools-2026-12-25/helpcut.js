// help.js のビートの頁から、unreleasedFlag:'homeRefresh' の項目だけを外す(構文木で範囲を求める)
const fs=require('fs'),path=require('path'),W=process.argv[2],F=path.join(W,'monster-hero/data/help.js');const {parse}=require(path.join('/home/user/monhero/tools/node_modules/@babel/parser'));
let src=fs.readFileSync(F,'utf8');const ast=parse(src,{sourceType:'script'});const prop=(o,k)=>o.properties.find(p=>p.key&&(p.key.name===k||p.key.value===k)),val=(o,k)=>{const p=prop(o,k);return p&&p.value.value;};
const cuts=[],seen={};let cat='';const walk=(n,ctx)=>{if(!n||typeof n!=='object')return;if(Array.isArray(n)){n.forEach(x=>walk(x,ctx));return;}
 if(n.type==='ObjectExpression'){const id=val(n,'id'),tp=prop(n,'topics');const c=tp?{cat:id}:ctx;if(prop(n,'blocks'))c.topic=val(n,'title')||id;
  if(val(n,'unreleasedFlag')==='homeRefresh'){const k=(c&&c.cat)||'?';seen[k]=(seen[k]||0)+1;if(k===process.argv[3]&&!prop(n,'blocks')&&!prop(n,'topics'))cuts.push([n.start,n.end,(c&&c.topic)||'']);return;}
  for(const p of n.properties)walk(p.value,{...c});return;}
 for(const k of Object.keys(n))if(k!=='loc'&&k!=='leadingComments'&&k!=='trailingComments'&&n[k]&&typeof n[k]==='object')walk(n[k],ctx);};walk(ast.program,{});
console.log('頁ごとの数',JSON.stringify(seen));if(!process.argv[3])process.exit(0);
cuts.sort((a,b)=>b[0]-a[0]);for(const [a,b] of cuts){let s=a,e=b;if(src[e]===',')e++;while(src[e]===' ')e++;while(s>0&&(src[s-1]===' '||src[s-1]==='\t'))s--;if(src[s-1]==='\n'&&src[e]==='\n')e++;src=src.slice(0,s)+src.slice(e);}
fs.writeFileSync(F,src);console.log('外した',cuts.length,'つ');
