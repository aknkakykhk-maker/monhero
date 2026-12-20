'use strict';
// Builds only a loopback test specimen on top of the pinned durable-result proof. No product asset.
const fs=require('node:fs'),path=require('node:path');
module.exports=function compose(previous){
 const original=fs.readFileSync(path.join(previous,'result-acceptance.js'),'utf8');
 const hash=require('node:crypto').createHash('sha256').update(original).digest('hex');
 if(hash!=='6166ef6da95e710d8f03eb65e4a0b1f200f7f2946c00c67c8f4cd68d9a2f99c9')throw Error('acceptance source drift: '+hash);
 const insert=fs.readFileSync(path.join(__dirname,'settlement.inc.js'),'utf8');
 const once=(s,from,to)=>{if(s.split(from).length!==2)throw Error('patch context missing/ambiguous: '+from);return s.replace(from,()=>to);};
 let s=once(original,'makeBqDurableResultAcceptance','makeIsolatedBqReceiptFence');
 s=once(s,"'mh_bq_result_pending_candidate_v1'","'bq-science-disabled'");
 s=once(s,"'results', 'pending'","'results', 'pending', 'wallet', 'receipts', 'restore'");
 s=once(s,"  const commit = async",insert+'\n  const commit = async');
 s=once(s,"const rev=await verify(scope,stores);","const rev=await verify(scope,stores);\n      assertIsolated(rev);");
 s=once(s,"const already=await request(stores.results.get(rid));","const already=await request(stores.results.get(rid));");
 s=once(s,"guard(same(already,result),'encounter-id-collision');","const {frozen,...orig}=already;guard(same(orig,result),'encounter-id-collision');\n        const p=await request(stores.pending.get(rid)), r=await request(stores.receipts.get(rid));guard(!!p!==!!r && same(frozen,(p||r).frozen),'damaged-result');");
 s=once(s,"const pending={...result,loops:1,state:'accepted',gameRevision:rev.rev+1};",
 `const frozen=await freezeContext(stores,rev,ticket,summary);
      result.frozen=frozen;
      const pending={...result,loops:frozen.finish.count,state:'accepted',gameRevision:rev.rev+1};`);
 s=once(s,"loops===1 && state", "loops===p.frozen.finish.count && state");
 s=once(s,"return Object.freeze({commit,recover});","return Object.freeze({commit,recover,settle,queueRestore,applyQueuedRestore});");
 s=once(s,"const off = () => enabled() !== true || authorityReady() !== true;","const off = () => enabled() !== true || authorityReady() !== true || location.hostname!=='127.0.0.1' || !dbName.startsWith('isolated-bq-fence-');");
 return s;
};
