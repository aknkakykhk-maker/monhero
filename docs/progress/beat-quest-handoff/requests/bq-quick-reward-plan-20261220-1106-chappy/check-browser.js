window.__inspectCandidate=async({baseline,finish})=>{
 const original=structuredClone({baseline,finish});
 const die=()=>{throw Error('unexpected ambient call');};
 const hit=[];const deny=k=>()=>{hit.push(k);die()};
 const APIs=[[Storage.prototype,'setItem'],[Storage.prototype,'getItem'],[Storage.prototype,'removeItem'],[IDBFactory.prototype,'open'],[IDBObjectStore.prototype,'put'],[window,'fetch'],[Date,'now'],[Math,'random'],[window,'setTimeout']];
 const originals=APIs.map(([obj,k])=>obj[k]);
 const freeze=x=>{if(!x||typeof x!=='object')return;Object.freeze(x);Object.values(x).forEach(freeze);};freeze(baseline);freeze(finish);
 try{
  // The pinned live mission renewal context is deliberately different: the candidate must not read this global.
  setMissionRenewMark(baseline.mh_mission_renew_v1?null:missionRenewMarkAt(finish.acceptedAt));
  APIs.forEach(([obj,k])=>obj[k]=deny(k));
  const one=stageBqQuickCoreV1({values:baseline},finish), two=stageBqQuickCoreV1({values:baseline},finish);
  const full=stageBqQuickInspectV1({values:baseline},finish), fullAgain=stageBqQuickInspectV1({values:baseline},finish);
  const noEntropy=stageBqQuickInspectV1({values:baseline},{...finish,hintRolls:null});
  const noGifts={...baseline};delete noGifts.mh_gifts;
  const noGroup=stageBqQuickInspectV1({values:noGifts},finish);
  const negative=[...['won','final'].map(k=>stageBqQuickCoreV1({values:baseline},{...finish,[k]:false})),
    stageBqQuickCoreV1({values:baseline},{...finish,kind:'weekly'}),stageBqQuickCoreV1({values:baseline},{...finish,count:Infinity}),stageBqQuickCoreV1({values:baseline},{...finish,difficulty:'missing'}),
    stageBqQuickCoreV1({values:{...baseline,mh_gold:undefined}},finish),stageBqQuickCoreV1({values:baseline},{...finish,count:33})].map(x=>[x.status,x.payable]);
  return {one,full,fullStable:JSON.stringify(full)===JSON.stringify(fullAgain),noGroup:noGroup.reason,noEntropy:noEntropy.reason,stable:JSON.stringify(one)===JSON.stringify(two),mutation:JSON.stringify({baseline,finish})!==JSON.stringify(original),ambientCalls:hit,negative};
 }finally{APIs.forEach(([obj,k],i)=>obj[k]=originals[i]);}
};
