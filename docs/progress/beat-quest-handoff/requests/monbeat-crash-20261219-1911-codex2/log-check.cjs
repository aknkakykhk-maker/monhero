// A previous session is simulated in a Node VM. No storage, network, timers or real user records.
'use strict';
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync('monster-hero/src/parts/24-crash-watch.jsx','utf8').split('const crashReportSend =')[0];
assert(source.includes('const crashReportRow ='));
function restart({ago=60000,open=true,discarded=false}={}){
  const now=Date.now(), store=new Map();
  const key='mh_crash_watch_v1',log='mh_crash_log_v1';
  const prev={open,beat:now-ago,since:now-ago-300000,screen:'RHYTHM_PLAY',mem:null,trail:'390x844@3;300 RHYTHM_PLAY m? n100 i1 c1.3 g5 a7 h32',hb:{v:'v',g:0,lt:0,ln:0}};
  store.set(key,JSON.stringify(prev));
  const ctx={document:{wasDiscarded:discarded,addEventListener(){},visibilityState:'visible'},localStorage:{getItem:k=>store.get(k),setItem:(k,x)=>store.set(k,x)}};
  vm.runInNewContext(source+';globalThis.row=crashReportRow;globalThis.m=crashWatchMem();',ctx);
  assert.equal(ctx.m,null);
  const e=JSON.parse(store.get(log)||'[]')[0];
  return e ? ctx.row(e) : null;
}
const visible=restart();
assert(visible && visible.trail.includes(' m? '));
assert.equal(visible.mem_mb,0);
assert.equal(restart({open:false}),null);
assert.equal(restart({ago:21600000}),null);
assert(restart({discarded:true}).trail.startsWith('discarded;'));
console.log('Simulated page restart, previous open and 1 min old: 1 row. Hidden or 6 h old: no row. Discarded: marked. Unavailable JS memory (m?) becomes mem_mb =',visible.mem_mb);
