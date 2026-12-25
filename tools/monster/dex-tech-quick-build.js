#!/usr/bin/env node
// 図鑑の部品だけを変換して本体に差しこむ早回し(約2秒。tools/build.js は約100秒)。見た目を何度も直す時だけ使い、出す前に必ず tools/build.js で作り直す
//   先に1回 tools/build.js を回しておく
const fs=require('fs'),R=require('path').resolve(__dirname,'../..')+'/',b=require(R+'tools/node_modules/@babel/core');
const h=fs.readFileSync(R+'monster-hero/index.html','utf8'),C=JSON.parse(h.match(/var GAME_CHUNKS = (\[\[.*?\]\]);/)[1]).map(c=>c[0]);
let P=JSON.parse(fs.readFileSync(R+'monster-hero/src/parts/parts.json','utf8'));P=(Array.isArray(P)?P:P.parts).map(x=>(x.file||x).replace(/\.jsx$/,''));
const k='game/57-dex-monsuc-techs.js',i=C.indexOf(k),nx=C[i+1].slice(5,-3),g=P.slice(P.indexOf('57-dex-monsuc-techs'),P.indexOf(nx));console.log(g.join(' '));
const src=g.map(n=>fs.readFileSync(R+`monster-hero/src/parts/${n}.jsx`,'utf8')).join('\n');
fs.writeFileSync(R+'monster-hero/'+k,b.transformSync(src,{filename:'x.jsx',presets:[[require.resolve(R+'tools/node_modules/@babel/preset-react'),{runtime:'classic'}]],babelrc:false,configFile:false,compact:false,comments:false,generatorOpts:{jsescOption:{minimal:true}},sourceType:'script'}).code+'\n');
if(!C.includes('game/57-screen-monster-dex.js'))fs.rmSync(R+'monster-hero/game/57-screen-monster-dex.js',{force:true}); // 前の早回しが置いた余り
fs.writeFileSync(R+'monster-hero/game-system.compiled.js',C.map(c=>fs.readFileSync(R+'monster-hero/'+c,'utf8')).join(''));
