'use strict';
const vm=require('node:vm'),fs=require('node:fs'),{webcrypto}=require('node:crypto'),assert=require('node:assert/strict');
const names=process.argv.slice(2);
const dir=__dirname;
const src=[names[0]||dir+'/before.jsx',names[1]||dir+'/after.jsx',names[2]||dir+'/mhsave-backup.js'].map(f=>fs.readFileSync(f,'utf8'));
const py=fs.readFileSync(dir+'/restore-races.py','utf8');const stubs=py.split("+\"\"\"\n const cloudLsGet=")[1].split(' \"\"\"')[0];const mockSource='const cloudLsGet='+stubs;
const cases=[['baseline','none','none'],['changed on download','download','gold'],['during backup','backup','gold'],['during IDB','idb','gold'],['add key','idb','add'],['del key','idb','del'],['tool data','idb','extra'],['owner switch','download','uid'],['logout','idb','logout'],['private metadata','idb','meta'],['unrelated data','idb','other'],['empty to populated','download','emptyAdd'],['partial restore','none','quota'],['after apply','none','post']];
const results=[]; const uid='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
async function run(version,s,stage,act) {
 if(version==='candidate-on')s=s.replace('const BQ_QUICK_RESTORE_PREFLIGHT = false','const BQ_QUICK_RESTORE_PREFLIGHT = true');
 function cut(a,b){return s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+1));}
 const parts=cut('const CLOUD_BACKUP_STATE_KEY','// ---- 通信')+cut('const cloudPutLocalTo =','// いま預ける')+cut(version==='main'?'async function mhCloudRestore':'const BQ_QUICK_RESTORE_PREFLIGHT =','// 食い違いで「この端末」')+mockSource;
 const mem=new Map([['mh_cloud_lab_uid',uid]]);if(act!=='emptyAdd'){mem.set('mh_diamonds','100');mem.set('mh_xp','5');}
 const localStorage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>{if(k==='mh_xp'&&act==='quota')throw Error('quota');mem.set(k,String(v))},removeItem:k=>mem.delete(k),key:i=>[...mem.keys()][i]??null,get length(){return mem.size}};
 const barrier=async p=>{
 if(p!==stage)return;
 if(act==='gold'||act==='emptyAdd')mem.set('mh_diamonds','125');
 if(act==='add')mem.set('mh_bonus_fixture','1');
 if(act==='del')mem.delete('mh_xp');
 if(act==='extra')mem.set('lmf_hiden_v1','7');
 if(act==='uid')mem.set('mh_cloud_lab_uid','bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb');
 if(act==='logout')mem.delete('mh_cloud_lab_uid');
 if(act==='meta')mem.set('mh_cloud_test_meta','7');
 if(act==='other')mem.set('other_app','a');
 };
 const w={crypto:webcrypto,localStorage,barrier}; const ctx=vm.createContext({window:w,localStorage,TextEncoder,TextDecoder,Blob,Response,CompressionStream,DecompressionStream});
 let actualRestore=src[2].slice(0,src[2].indexOf('  function fileStamp'))+'})();';vm.runInContext(actualRestore,ctx);vm.runInContext(parts,ctx);
 await w.prepare();const result=await w.testRestore();
 if(act==='post')mem.set('mh_diamonds','125');
 const reject=version==='candidate-on'&&['gold','add','del','extra','uid','logout','emptyAdd'].includes(act);
 assert.equal(result.ok,!reject && act!=='quota');assert.equal(!!mem.get('mh_cloud_restore_done_v1'),result.ok); if(reject){assert.equal(result.reason,'restore_local_changed');assert.ok(['100','125'].includes(mem.get('mh_diamonds')));}
 else if(act==='quota'){assert.equal(result.reason,'apply_failed');assert.equal(mem.get('mh_diamonds'),'900');assert.equal(mem.get('mh_xp'),'5');}
 else assert.equal(mem.get('mh_diamonds'),act==='post'?'125':'900');return {result:result.reason||'restored',gold:mem.get('mh_diamonds'),xp:mem.get('mh_xp')??null,done:!!mem.get('mh_cloud_restore_done_v1')};
}
(async()=>{for(const [i,version] of ['main','candidate-off','candidate-on'].entries())for(const [label,stage,act] of cases) results.push({version,case:label,...await run(version,src[i?1:0],stage,act)});console.log(JSON.stringify({engine:process.version,environment:'actual Google restore entry, real format and apply function, simulated storage/transport; not Google or browser',runs:results.length,results},null,2));})().catch(e=>{console.error(e);process.exitCode=1;});

