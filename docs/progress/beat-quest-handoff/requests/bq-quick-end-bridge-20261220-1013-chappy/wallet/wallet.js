// ISOLATED PROOF ONLY; not a production store, payment source, or migration.
(() => {
  'use strict';
  const clone=x=>structuredClone(x);
  const consistent=(a,b)=>JSON.stringify(Object.entries(a).sort(([x],[y])=>x<y?-1:x>y?1:0))===JSON.stringify(Object.entries(b).sort(([x],[y])=>x<y?-1:x>y?1:0));
  const names=['state','receipts','checkpoints'], protectedKeys=['mh_gold','mh_breeder_xp','mh_assistant_partner_v1'];
  const walletKeys=[...protectedKeys,'mh_breeder_name'];
  const validWallet=w=>w && typeof w==='object' && Object.keys(w).length===walletKeys.length && walletKeys.every(k=>typeof w[k]==='string') &&
    ['mh_gold','mh_breeder_xp'].every(k=>{try{const v=JSON.parse(w[k]);return Number.isSafeInteger(v)&&v>=0}catch{return false}}) &&
    (()=>{try{const o=JSON.parse(w.mh_assistant_partner_v1);return o.v===1&&o.mode==='all'&&o.first===null&&Array.isArray(o.unlocked)&&Array.isArray(o.noticed)&&typeof JSON.parse(w.mh_breeder_name)==='string'}catch{return false}})();
  const view=s=>({owner:s.owner,lineage:s.lineage,epoch:s.epoch,rev:s.rev});
  const live=(s,t)=>s&&s.authority==='exclusive-lab-v1'&&t&&s.owner===t.owner&&s.lineage===t.lineage&&s.epoch===t.epoch&&s.rev===t.rev;
  const keyOk=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,60}$/.test(x);
  window.newLedger=async dbName=>{
    if(!/^lab-bq-wallet-next-[a-zA-Z0-9_-]{1,60}$/.test(dbName)) throw Error('isolated database required');
    const db=await new Promise((yes,no)=>{const r=indexedDB.open(dbName,1);r.onupgradeneeded=()=>names.forEach(n=>r.result.createObjectStore(n));r.onsuccess=()=>yes(r.result);r.onerror=()=>no(r.error)});
    const req=r=>new Promise((yes,no)=>{r.onsuccess=()=>yes(r.result);r.onerror=()=>no(r.error)});
    function transaction(mode,work) {
      return new Promise((resolve,reject)=>{
        let tx,result,failed;
        try {tx=db.transaction(names,mode,mode==='readwrite'?{durability:'strict'}:undefined);
          if(mode==='readwrite'&&tx.durability!=='strict'){tx.abort();throw Error('strict-durability-unavailable')}
        } catch(e){reject(e);return}
        tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(failed||tx.error||Error('aborted'));
        const table=Object.fromEntries(names.map(n=>[n,tx.objectStore(n)]));
        Promise.resolve().then(()=>work(table)).then(r=>{result=r},e=>{failed=e;try{tx.abort()}catch{}});
      });
    }
    const get=(t,k)=>req(t.get(k)), put=(t,k,v)=>req(t.put(v,k)), add=(t,k,v)=>req(t.add(v,k));
    const sread=t=>get(t.state,'singleton'),sput=(t,s)=>put(t.state,'singleton',s);
    const projected=s=>({token:view(s),wallet:clone(s.wallet),n:s.n,authority:s.authority});
    function checked(v,code){if(!v)throw Error(code)}
    const beginChecks=(s,t)=>checked(live(s,t),'inactive-or-stale-generation');
    const fixture=(wallet,active=true)=>transaction('readwrite',async t=>{
      checked(validWallet(wallet),'bad-fixture');const s={owner:'fixture-owner',lineage:'fixture-lineage',authority:active?'exclusive-lab-v1':'legacy-unmigrated',epoch:1,rev:0,n:0,wallet:clone(wallet)};
      await add(t.state,'singleton',s);return projected(s);
    });
    const state=()=>transaction('readonly',async t=>projected(await sread(t)));
    const receipt=id=>transaction('readonly',t=>get(t.receipts,id));
    // Positive terminal proof is represented by the caller in this lab only; not derived from the app.
    const qualify=(tk,o)=>transaction('readwrite',async t=>{
      const s=await sread(t);beginChecks(s,tk);
      checked(keyOk(o.id)&&keyOk(o.run)&&o.id!==o.run&&['story','training'].includes(o.kind)&&o.won===true&&o.loops===1,'ineligible');
      checked(!(await get(t.receipts,o.id)),'receipt-exists');
      await add(t.receipts,o.id,{id:o.id,run:o.run,kind:o.kind,status:'pending',owner:s.owner,lineage:s.lineage,epoch:s.epoch});return 'pending';
    });
    const pay=(tk,id,run,breakAfter)=>transaction('readwrite',async t=>{
      const s=await sread(t);beginChecks(s,tk);
      const r=await get(t.receipts,id);checked(r&&r.run===run&&r.status==='pending'&&r.owner===s.owner&&r.lineage===s.lineage&&r.epoch===s.epoch,'not-pending-current');
      // Only a fixture plan; use actual main key names and string JSON; deliberately not an award model.
      s.wallet.mh_gold=JSON.stringify(JSON.parse(s.wallet.mh_gold)+7);s.wallet.mh_breeder_xp=JSON.stringify(JSON.parse(s.wallet.mh_breeder_xp)+4);
      checked(validWallet(s.wallet),'invalid-wallet');s.rev++;s.n++;
      await sput(t,s);if(breakAfter==='wallet')throw Error('fault-after-wallet');
      await put(t.receipts,id,{...r,status:'paid',serial:s.n});if(breakAfter==='receipt')throw Error('fault-after-receipt');
      return {paid:true,serial:s.n}; // delivered to caller only by tx.oncomplete
    });
    const checkpoint=(tk,id)=>transaction('readwrite',async t=>{
      const s=await sread(t);beginChecks(s,tk);checked(keyOk(id),'bad-checkpoint-id');
      const p={v:1,id,owner:s.owner,lineage:s.lineage,epoch:s.epoch,n:s.n,data:clone(s.wallet),rev:s.rev};
      await add(t.checkpoints,id,p);return p;
    });
    const rename=(tk,name)=>transaction('readwrite',async t=>{const s=await sread(t);beginChecks(s,tk);s.wallet.mh_breeder_name=JSON.stringify(name);checked(validWallet(s.wallet),'bad-wallet');s.rev++;await sput(t,s);return projected(s)});
    // main's pure restore projection is run against an object, never against real localStorage.
    // Permanently remember even a write error swallowed by old restore; don't trust its return alone.
    function project(input,keys,base,inject) {
      const staged=clone(base);let writeFault=false;
      const fake={getItem:k=>Object.hasOwn(staged,k)?staged[k]:null,setItem(k,v){if(k===inject){writeFault=true;throw Error('injected-quota')}staged[k]=v},removeItem(k){if(k===inject){writeFault=true;throw Error('injected-quota')}delete staged[k]}};
      const apply=window.mainApplyRestoreOn(fake);apply(input,keys);checked(!writeFault,'shadow-write-failed');return staged;
    }
    const restore=(tk,env,decoded,breakAfter)=>transaction('readwrite',async t=>{
      const s=await sread(t);beginChecks(s,tk);
      checked(env&&env.v===1&&keyOk(env.id)&&env.owner===s.owner&&env.lineage===s.lineage&&env.epoch===s.epoch,'no-trusted-envelope');
      const p=await get(t.checkpoints,env.id);
      checked(p&&p.owner===s.owner&&p.lineage===s.lineage&&p.epoch===s.epoch&&p.n===s.n&&p.rev<=s.rev,'unknown-or-older-than-payment');
      checked(decoded&&validWallet(decoded.data)&&consistent(decoded.data,p.data),'checkpoint-body-mismatch');
      const plan=project(decoded.data,walletKeys,s.wallet,breakAfter==='shadow'?'mh_breeder_xp':'');
      checked(validWallet(plan)&&protectedKeys.every(k=>plan[k]===s.wallet[k]),'unsafe-reward-domain');
      const all=await req(t.receipts.getAll());checked(!all.some(r=>r.status==='pending'),'pending-exists');
      // Local checkpoint book and paid receipts NEVER imported from a snapshot. A new generation fences stale writers.
      s.wallet=plan;s.rev++;s.epoch++;
      await sput(t,s);if(breakAfter==='state')throw Error('fault-after-restore-state');
      return {restored:true,token:view(s)};
    });
    return {fixture,state,qualify,pay,receipt,rename,checkpoint,restore,project,close:()=>db.close()};
  };
})();
