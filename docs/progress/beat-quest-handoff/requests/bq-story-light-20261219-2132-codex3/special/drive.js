const frame=()=>new Promise(requestAnimationFrame);
const flush=ReactDOM.flushSync;
const slot=document.getElementById('slot');
const selectors={go:'.fl-go',next:'.fl-page',prev:'.fl-prev',hide:'header button:last-child'};
const click=which=>flush(()=>slot.querySelector(selectors[which]).click());
async function mount(k,n,line) {
  if(root)root.unmount();
  writes=[];sounds=[];saved={last:13,chapter:n-1,line,thoughts:true};
  root=ReactDOM.createRoot(slot);
  flush(()=>root.render(React.createElement(mods[k].App,{onClose:()=>{}})));
  for(let j=0;!slot.querySelector('.fl-go')&&j<20;j++) await frame();
  if(!slot.querySelector('.fl-go'))throw Error('表紙');
}
async function show([k,n,i,actions]){
  await mount(k,n,i);
  for(const a of actions){click(a);await mods[k].wait()}
  await Promise.all([...document.images].map(a=>a.decode()));
  await document.fonts.ready;
  for(const a of document.getAnimations()){a.pause();a.currentTime=300}
  await frame();await frame();
  return {images:[...document.images].map(a=>a.getAttribute('src')),paper:!!slot.querySelector('.fl-paper'),
    text:slot.innerText,writes,sounds};
}
// 画像の読み込みと描画を切り離し、実際の挿絵要素の内容・属性・順序を全行で照合する。
function all(){
  const targets=[0,1].map(()=>document.implementation.createHTMLDocument().createElement('div'));
  const roots=targets.map(div=>ReactDOM.createRoot(div));
  let lines=0,repeat=0,prev=null,kNow=0;
  const counts=[0,0], create=React.createElement;
  React.createElement=function(type,props,...children){
    if(type==='div' && props?.className==='fl-frame') counts[kNow]++;
    return create(type,props,...children);
  };
  for(let c=0;c<book.length;c++){
    const rows=book[c][1],n=c+1;
    for(let i=0;i<rows.length;i++){
      const [body,who,scene]=rows[i];
      const cg=mods[0].cuts[n]?.find(([a,b])=>i>=a&&i<=b)?.[2];
      const props={n,i,scene,who,body,cg,hide:false};
      for(const k of [0,1]){kNow=k;flush(()=>roots[k].render(React.createElement(mods[k].Pic,props)))}
      const a=targets[0].innerHTML,b=targets[1].innerHTML;
      if(!a||a!==b)throw Error(n+'/'+i);
      if(i&&prev===a)repeat++;
      prev=a;lines++;
    }
  }
  roots.forEach(r=>r.unmount());
  React.createElement=create;
  if(counts[0]!==lines || counts[1]>=lines)throw Error('挿絵数 '+counts);
  return {lines,repeat,counts};
}
async function audio(){
  const groups=[];
  for(const k of [0,1]){
    const calls=[];
    for(const [n,i] of [[2,321],[5,91],[6,419],[7,19],[7,60],[7,156],[9,240]]){
      await mount(k,n,i); click('go');await mods[k].wait();
      click('next');await mods[k].wait();
      if(!sounds.some(a=>a[0]==='SE'&&a[3]))throw Error(n+'/'+i);
      calls.push({n,i,sounds:structuredClone(sounds),writes:structuredClone(writes)});
    }
    groups.push(calls);
  }
  if(JSON.stringify(groups[0])!==JSON.stringify(groups[1]))throw Error('音としおり');
  return groups[0];
}
async function batch(k){
  await mount(k,1,0);click('go');await mods[k].wait();
  const button=slot.querySelector('.fl-page');
  let actions=0;const t=performance.now();
  while(button.isConnected && actions<book[0][1].length){flush(()=>button.click());actions++}
  const ms=performance.now()-t;
  await mods[k].wait();
  if(button.isConnected||writes.length!==actions+1||!slot.querySelector('.fl-go'))throw Error('第1話');
  return {actions,ms};
}

// 画面に結び付けていない要素に、全話の挿絵の構築と差し替えを行う。
const pictures=book.flatMap(([,rows],c)=>rows.map(([body,who,scene],i)=>({
  body,who,scene,n:c+1,i,hide:false,cg:mods[0].cuts[c+1]?.find(([a,b])=>i>=a&&i<=b)?.[2]
})));
function frames(k){
  const box=document.implementation.createHTMLDocument().createElement('div');
  const r=ReactDOM.createRoot(box),pic=mods[k].Pic;
  const t=performance.now();
  for(const props of pictures)flush(()=>r.render(React.createElement(pic,props)));
  const ms=performance.now()-t;
  r.unmount();
  return ms;
}
