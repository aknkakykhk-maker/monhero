// 印を入れた形で、カードバトル/タクティクス × メモリ の時に、強化した演出が入るか・面が作られるか
const {openBoostBattle}=require('/home/user/monhero/tools/battle/battle-fx-boost-stage');
(async()=>{const [,,port,kind]=process.argv,classic=kind==='card';const b=await openBoostBattle({port:+port,boost:true,dpr:1,classic}),p=b.page;
const o=await p.evaluate(async()=>{const P=window.__bt.props();await new Promise(r=>setTimeout(r,1500));const on=battleFxBoostOn(),r=!!BATTLE_FX_BOOST.renderer;const cv=[...document.querySelectorAll('canvas')].length;return {tactics:Array.isArray(P.tacticsUnits),on,面:r,ex:typeof battleFxBoostExOnAny==='function'&&battleFxBoostExOnAny(),low:fxLowMemoryDevice()}});
console.log(kind,JSON.stringify(o),'誤',b.errors.length,b.errors[0]||'');await b.close()})().catch(e=>{console.log('ERR',String(e).slice(0,400));process.exit(1)});
