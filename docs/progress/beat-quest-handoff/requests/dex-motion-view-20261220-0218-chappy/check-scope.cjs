'use strict';
// node check-scope.cjs path/to/option-a.patch path/to/option-b.patch
const A=require('node:assert/strict');const fs=require('node:fs');
const dex='monster-hero/src/parts/57-screen-monster-dex.jsx';
for(const p of process.argv.slice(2)){
 const s=fs.readFileSync(p,'utf8');
 let paths=[...s.matchAll(/^diff --git a\/(\S+) b\/(\S+)$/gm)];
 if(!paths.length){const old=[...s.matchAll(/^--- a\/(\S+)$/gm)],to=[...s.matchAll(/^\+\+\+ b\/(\S+)$/gm)];paths=old.map((a,i)=>[null,a[1],to[i]?.[1]]);}
 A.equal(paths.length,1,'Only one production file should be touched for each option');
 A.equal(paths[0][1],dex);A.equal(paths[0][2],dex);
 const added=s.split('\n').filter(l=>/^\+(?!\+\+)/.test(l));
 A(added.every(l=>!/(?:\bstore(Set|Get)\b|localStorage|sessionStorage|ranking\b|\bfetch\(|\bmh_\w+|setTimeout\(|setInterval\()/.test(l)),p+' writes storage/ranking/network or creates new animation timing');
 const starts=added.filter(l=>l.includes('onPlayPreview(mon'));
 A(starts.length<=1,'Do not add another playback path');
 if(starts.length)A(starts[0].includes('onPlayPreview(mon,kind,atkMotion,skillName)'),'Do not reconfigure the scene');
 console.log('PASS',p.split('/').at(-1));
}
