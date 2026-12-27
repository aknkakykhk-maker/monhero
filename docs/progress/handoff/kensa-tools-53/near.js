// near.js <写し> : 全曲・全難易度で、位置30〜75秒の3〜6.5秒先にノーツが2つ無い所を数える(観戦の検査の赤の訳)
const W=process.argv[2];process.chdir(W);process.env.CHECK_ROOT=W;process.env.SHOT_DSF='1';
const L=require(W+'/tools/ui/window-look-shoot.js'),pw=require(W+'/tools/node_modules/playwright');
(async()=>{const s=await L.openPage(pw,'tate'),p=s.page;
 const r=await p.evaluate(async()=>{const get=async f=>{for(let k=0;k<4;k++){try{return f();}catch(e){if(e&&typeof e.then==='function')await e;else return null;}}return null;};
  const out={};for(const x of RHYTHM_SONGS){for(const d of Object.keys(x.difficulties||{})){const ch=await get(()=>x.difficulties[d]);const n=ch&&await get(()=>{const q=ch.notes;q&&q.length&&q[0].timeMs;return q;});if(!n||!n.length)continue;const t=n.map(z=>z.timeMs);let bad=0,all=0;for(let pos=30000;pos<=75000;pos+=250){if(pos+6500>ch.durationMs)break;all++;if(t.filter(v=>v>pos+3000&&v<pos+6500).length<2)bad++;}(out[d]=out[d]||[]).push([x.songId,n.length,bad,all]);}}
  return out;});
 for(const [d,l] of Object.entries(r)){const b=l.filter(z=>z[2]>0).sort((a,b)=>b[2]/b[3]-a[2]/a[3]);console.log(d,'曲',l.length,'足りない所がある曲',b.length,'平均の割合',(l.reduce((a,z)=>a+(z[3]?z[2]/z[3]:0),0)/l.length*100).toFixed(1)+'%');console.log('   ',b.slice(0,6).map(z=>`${z[0]}(${z[1]}音 ${z[2]}/${z[3]})`).join(' '));const q=l.filter(z=>z[1]===177);if(q.length)console.log('    ★177音:',JSON.stringify(q));}
 await s.close();})().catch(e=>{console.error(String(e).slice(0,400));process.exit(1);});
