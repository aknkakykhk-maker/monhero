// 本体だけを組み立てて、その場の配信物へ入れる(撮影用。公開の前は必ず node tools/build.js)
const fs=require('fs');const R='/home/user/monhero',T=R+'/tools/';const babel=require(T+'node_modules/@babel/core');const P=R+'/monster-hero/src/parts/';
const list=JSON.parse(fs.readFileSync(P+'parts.json'));const names=(Array.isArray(list)?list:list.parts).map(x=>typeof x==='string'?x:(x.file||x.name));
const src=names.map(n=>require(T+'mode/song-files/tracks').part(n,(n==='56-monsuc-boutfx-gl.jsx'&&process.env.OLD?fs.readFileSync('__S__/gl-old.jsx','utf8'):fs.readFileSync(P+n,'utf8'))).replace(/\n*$/,'\n')).join('\n');
const out=babel.transformSync(src,{filename:'game-system.jsx',presets:[[require(T+'node_modules/@babel/preset-react').default||T+'node_modules/@babel/preset-react',{runtime:'classic'}]],babelrc:false,configFile:false,compact:false,comments:false,generatorOpts:{jsescOption:{minimal:true}},sourceType:'script'});
fs.writeFileSync(process.env.OUT,out.code+'\n');console.log((out.code.length/1e6).toFixed(1)+'MB');
