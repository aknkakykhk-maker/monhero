// WebKit の開発者道具(WEBKIT_INSPECTOR_SERVER)へ直接つなぐ。1通 = 長さ(4字・大きい順)+印(1字)+名前+終わりの0+中身(GVariant)
const net=require('net'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
exports.connect=async port=>{const so=net.connect(port,'127.0.0.1');await new Promise((ok,ng)=>{so.once('connect',ok);so.once('error',ng);});let buf=Buffer.alloc(0),conn=null,tgt=null,id=1,target=null;const wait=new Map(),events=[],seen=[];
 const raw=(name,body=Buffer.alloc(0))=>{const n=Buffer.from(name+'\0'),h=Buffer.alloc(5);h.writeUInt32BE(n.length+body.length,0);h[4]=1;so.write(Buffer.concat([h,n,body]));};
 const u64=(...v)=>{const b=Buffer.alloc(8*v.length);v.forEach((x,i)=>b.writeBigUInt64LE(BigInt(x),i*8));return b;};
 const toPage=o=>raw('SendMessageToBackend',Buffer.concat([u64(conn,tgt),Buffer.from(JSON.stringify(o)+'\0')]));
 const got=d=>{if(d.method==='Target.targetCreated'){if(d.params.targetInfo.type==='page')target=d.params.targetInfo.targetId;return;}if(d.method==='Target.dispatchMessageFromTarget'){const x=JSON.parse(d.params.message);if(x.id&&wait.has(x.id)){const {ok,ng}=wait.get(x.id);wait.delete(x.id);x.error?ng(new Error(x.error.message)):ok(x.result);}else events.push(x);return;}if(d.id&&wait.has(d.id)&&d.error){const {ng}=wait.get(d.id);wait.delete(d.id);ng(new Error(d.error.message));}};
 so.on('data',c=>{buf=Buffer.concat([buf,c]);while(buf.length>=5){const len=buf.readUInt32BE(0);if(buf.length<5+len)break;const m=buf.subarray(5,5+len),z=m.indexOf(0),name=m.subarray(0,z).toString(),b=m.subarray(z+1);buf=buf.subarray(5+len);seen.push(name);
  if(name==='SetTargetList'&&b.length>=16){conn=b.readBigUInt64LE(0);const s=b.toString('latin1');if(/WebPage|page/i.test(s))tgt=b.readBigUInt64LE(8);}else if(name==='SendMessageToFrontend'){let e=b.length;while(e>16&&b[e-1]===0)e--;try{got(JSON.parse(b.subarray(16,e).toString('utf8')));}catch(x){}}}});so.on('error',()=>{});
 raw('SetupInspectorClient',Buffer.from('\0'));for(let i=0;i<40&&tgt===null;i++)await sleep(150);if(tgt===null){so.destroy();throw new Error('頁が見つからない '+seen.join(','));}
 raw('Setup',u64(conn,tgt));for(let i=0;i<40&&!target;i++)await sleep(150);if(!target){so.destroy();throw new Error('頁につながらない '+seen.join(','));}
 const send=(method,params={})=>new Promise((ok,ng)=>{const n=id++;wait.set(n,{ok,ng});toPage({id:id++,method:'Target.sendMessageToTarget',params:{targetId:target,message:JSON.stringify({id:n,method,params})}});setTimeout(()=>{if(wait.has(n)){wait.delete(n);ng(new Error('返事が無い '+method));}},20000);});
 return {send,events,close:()=>so.destroy()};};
