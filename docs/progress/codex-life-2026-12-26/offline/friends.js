// 置き手紙のオフライン検証。通信は外へ出さず、画面・画像は手元の配信物、相手は架空。
const NOW=Date.parse('2026-12-26T15:00:00+09:00');
const date=mins=>new Date(NOW-mins*60000).toISOString();
const names=['あおい','ゆうと','みお','いちか','まこと','なな','れん','そら','ひなた','すず'];
const friends=async (page,count=10,config={})=>{
  const list=Array.from({length:count},(_,i)=>({id:'test'+String(i+1).padStart(3,'0')+'-friend',name:names[i]||('ともだち'+(i+1))}));
  const db={list,visits:[],blocked:new Set(),closed:new Set(),failed:new Set(),pending:0,max:0,posts:[],patches:[],day:'2026-12-26',...config};
  const houses=list.map((f,i)=>({breeder_id:f.id,updated_at:date(60+i),open:true,house:{v:1,ids:['mua','kiki','dra','atsu'],r:{mua:{at:'home',d:'snack',m:'happy',fu:{c:'lantern',w:'starpic',f:'sofa'}},kiki:{at:'home',d:'cards',m:'happy'},atsu:{at:'out',d:'read',m:'happy'},dra:{at:'home',d:'idle',m:'happy'}}}}));
  await page.addInitScript(({ids})=>{
    window.__mhSupabaseStubbed=['assistant_life_friend'];
    if(ids[0])localStorage.setItem('mh_alf_sent_notes_v1',JSON.stringify([{host:ids[0],day:'2026-12-25',at:Date.parse('2026-12-25T15:00:00+09:00'),name:'あおい',word:12,note:'昨日はありがとう！'}]));
  },{ids:list.map(f=>f.id)});
  await page.route(/supabase|functions\/v1/, async r=>{
    const u=new URL(r.request().url()),path=u.pathname.split('/').pop(),q=u.searchParams,method=r.request().method();
    const json=(row,status=200)=>r.fulfill({status,contentType:'application/json',body:typeof row==='string'?row:JSON.stringify(row)});
    const id=(q.get('or')||'').match(/(?:requester_id|host_id)\.eq\.([\w-]+)/)?.[1];
    if(id&&!db.self){
      db.self=id;
      db.visits.push(...list.slice(0,db.incoming??3).map((f,i)=>({id:100+i,visitor_id:f.id,kind:'player',host_id:id,word:12,day:db.day,assistants:[],note:['昨日の演奏、すてきだった！','ききのお部屋がお気に入り！','今日もよろしくね'][i%3],note_to:null,thanks:null,created_at:date(30*(i+1))})));
    }
    if(path==='assistant_life_friend_switch')return json([{mode:'on'}]);
    if(path==='assistant_life_friend_houses')return method!=='GET'?json('',201):json(houses.map(h=>({...h,open:!db.closed.has(h.breeder_id)})));
    if(path==='friend_links'){
      const self=db.self;
      const pair=q.get('or')?.includes('and(');
      if(db.offline)return r.abort();
      return json(list.filter(f=>!db.blocked.has(f.id)&&(!pair||q.get('or').includes(f.id))).map(f=>({requester_id:self,target_id:f.id,status:'accepted',blocked_by:null,created_at:date(10000),updated_at:date(5)})));
    }
    if(['friend_profiles','breeder_profiles'].includes(path))return json(list.map(f=>({breeder_id:f.id,user_name:f.name,last_seen_at:date(60)})));
    if(path==='assistant_life_friend_visits'){
      if(method==='GET'){
        if(db.offline)return r.abort();
        const rows=db.visits.filter(v=>['host_id','visitor_id','kind','day','id'].every(k=>!q.get(k)?.startsWith('eq.')||v[k]==q.get(k).slice(3)));
        return json(rows.slice(0,Number(q.get('limit')||1000)));
      }
      const body=r.request().postDataJSON();
      db.pending++;db.max=Math.max(db.max,db.pending);
      try{
        await new Promise(done=>setTimeout(done,db.delay||12));
        if(method==='PATCH'){
          const v=db.visits.find(v=>'eq.'+v.id===q.get('id'));
          db.patches.push(v?.id);
          if(!v||db.offline)return r.abort();
          if(q.get('thanks')==='is.null'&&v.thanks!==null)return json([]);
          v.thanks=body.thanks;
          return r.request().headers().prefer?.includes('representation')?json([v]):json('',204);
        }
        if(method==='POST'){
          const addr=body.host_id;
          if(body.kind==='player')db.posts.push(body);
          if(db.offline||db.failed.has(addr))return r.abort();
          if(db.blocked.has(addr))return json({message:'フレンドではありません'},400);
          if(db.closed.has(addr))return json({message:'切にしています'},400);
          if(db.visits.some(v=>['visitor_id','host_id','day','kind'].every(k=>v[k]===body[k])))return json({message:'duplicate'},409);
          db.visits.unshift({...body,id:db.visits.length+800,created_at:date(0),thanks:null});
          if(addr===db.dropAfter){db.dropAfter=null;db.offline=!!db.cut;return r.abort()}
          return json('',201);
        }
      }finally{db.pending--}
    }
    if(path==='assistant-chat')return json({ok:false,kind:'tired'});
    return json([]);
  });
  return db;
};
module.exports={friends};
