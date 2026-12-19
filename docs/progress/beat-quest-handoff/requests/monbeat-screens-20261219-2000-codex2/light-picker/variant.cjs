// Apply the same small list-only change in memory to the existing bundle (default) or the JSX (source=true).
module.exports=function trial(text,source=false){
  function once(old,next){
    if(text.split(old).length!==2)throw Error('Source changed: '+old);
    text=text.replace(old,()=>next);
  }
  const useObserver=`
  // 先頭12行と選択中は従来通り。残りの小さい絵だけ、枠の上下約12行まで来たら読む。
  // いちど読んだ札と、縮小版が無い時の元絵への切り替えはそのまま。
  React.useLayoutEffect(()=>{
    const list=listRef.current;
    if(!list)return;
    const pending=list.querySelectorAll('img[data-rhythm-thumb-src]:not([src])');
    if(!pending.length)return;
    const load=img=>{if(!img.hasAttribute('src'))img.src=img.getAttribute('data-rhythm-thumb-src');};
    let observer;
    try{
      observer=new IntersectionObserver(entries=>{
        for(const e of entries)if(e.isIntersecting&&list.contains(e.target)){
          observer.unobserve(e.target);
          load(e.target);
        }
      },{root:list,rootMargin:'720px 0px'});
      pending.forEach(img=>observer.observe(img));
      return ()=>observer.disconnect();
    }catch{
      if(observer)observer.disconnect();
      pending.forEach(load);
    }
  },[songRowsList]);`;
  if(source){
    once('const RhythmSongArt=({song,','const RhythmSongArt=({song,deferThumb=false,');
    once('?<img src={shownSrc} alt=""','?<img key={deferThumb?shownSrc:undefined} data-rhythm-thumb-src={deferThumb?shownSrc:undefined} src={deferThumb?undefined:shownSrc} alt=""');
    once('rows.map(row=>{\n          const entry=row.entry;','rows.map((row,index)=>{\n          const entry=row.entry;');
    once('<RhythmSongArt song={entry} marked={main}',"<RhythmSongArt deferThumb={index>=12&&!selected&&typeof IntersectionObserver==='function'} song={entry} marked={main}");
    const end='songRowsSpotKey,RHYTHM_BEAT_RANK_PASS.on]);';
    once(end,end+useObserver);
  }else{
    once('const RhythmSongArt = ({','const RhythmSongArt = ({\n  deferThumb = false,');
    once('    src: shownSrc,\n    alt: ""','    key: deferThumb ? shownSrc : undefined,\n    "data-rhythm-thumb-src": deferThumb ? shownSrc : undefined,\n    src: deferThumb ? undefined : shownSrc,\n    alt: ""');
    once('rows.map(row => {\n    const entry = row.entry;\n    const main = copy === 1;', 'rows.map((row,index) => {\n    const entry = row.entry;\n    const main = copy === 1;');
    once('React.createElement(RhythmSongArt, {\n      song: entry,','React.createElement(RhythmSongArt, {\n      deferThumb: index >= 12 && !selected && typeof IntersectionObserver === "function",\n      song: entry,');
    const end='songRowsSpotKey, RHYTHM_BEAT_RANK_PASS.on]);';
    once(end,end+useObserver);
  }
  return text;
};
