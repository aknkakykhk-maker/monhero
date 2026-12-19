'use strict';
// Apply each edit to JSX or the matching code in the local browser response. No files are rewritten.
const assert=require('node:assert/strict');
const watch=`
  // 持ち物の先頭12品はすぐ読む。以降は枠の上下144pxに来たら読む。
  // タブ・絞り込み・並べ替えで一覧が変われば未読の絵だけを登録し直す。
  const bagRef = React.useRef(null);
  React.useLayoutEffect(() => {
    const root = bagRef.current;
    if (!root) return;
    const pending = root.querySelectorAll('img[data-bq-bag-art]:not([src])');
    if (!pending.length) return;
    const load = img => { if (!img.hasAttribute('src')) img.src = img.dataset.bqBagArt; };
    let observer;
    try {
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting && root.contains(entry.target)) {
          observer.unobserve(entry.target);
          load(entry.target);
        }
      }, { root, rootMargin: '144px 0px' });
      pending.forEach(img => observer.observe(img));
      return () => observer.disconnect();
    } catch {
      if (observer) observer.disconnect();
      pending.forEach(load);
    }
  });`;
function apply(text,kind,source=false){
  function once(a,b){
    assert.equal(text.split(a).length,2,a);text=text.replace(a,()=>b);
  }
  if(kind==='gear'){
    const start="  const [view, setView] = React.useState('loadout');"+(source?' // loadout | inv':'');
    once(start,start+watch);
    if(source){
      once("const BeatQuestItemArt = ({ baseId, rank = 0,", "const BeatQuestItemArt = ({ baseId, deferArt = false, rank = 0,");
      once('return <img className={`wart${className ? ` ${className}` : \'\'}`} src={src}',
           'return <img className={`wart${className ? ` ${className}` : \'\'}`} key={src} data-bq-bag-art={deferArt ? src : undefined} src={deferArt ? undefined : src}');
      once('const BeatQuestGearTile = ({ it,','const BeatQuestGearTile = ({ it, deferArt = false,');
      once('<BeatQuestItemArt baseId={b.id} rank={bqgRank(it)} />','<BeatQuestItemArt baseId={b.id} rank={bqgRank(it)} deferArt={deferArt} />');
      once('<div className="mhqg-list">\n          {tab ===', '<div className="mhqg-list" ref={bagRef}>\n          {tab ===');
      once('{list.map((it) => <BeatQuestGearTile key={it.uid}',"{list.map((it, index) => <BeatQuestGearTile key={it.uid} deferArt={index >= 12 && typeof IntersectionObserver === 'function'}");
    }else{
      once('const BeatQuestItemArt = ({\n  baseId,','const BeatQuestItemArt = ({\n  baseId, deferArt = false,');
      const a='    className: `wart${className ? ` ${className}` : \'\'}`,\n    src: ';
      once(a+'src,',a+'deferArt ? undefined : src, key: src, "data-bq-bag-art": deferArt ? src : undefined,');
      once('const BeatQuestGearTile = ({\n  it,','const BeatQuestGearTile = ({\n  it, deferArt = false,');
      once('    baseId: b.id,\n    rank: bqgRank(it)\n  }), owner ?', '    baseId: b.id, deferArt,\n    rank: bqgRank(it)\n  }), owner ?');
      once('className: "mhqg-list"\n    }, tab ===','className: "mhqg-list", ref: bagRef\n    }, tab ===');
      once('}, list.map(it => React.createElement(BeatQuestGearTile, {\n      key: it.uid,',"}, list.map((it, index) => React.createElement(BeatQuestGearTile, {\n      key: it.uid, deferArt: index >= 12 && typeof IntersectionObserver === 'function',");
    }
  }else if(kind==='tavernCall'){
    if(source)once('masuColors: cs }, px);','masuColors: cs, loadedBase: img }, px);');
    else once('masuColors: cs\n      }, px);','masuColors: cs, loadedBase: img\n      }, px);');
  }else if(kind==='tavernLoad'){
    if(source)once('const _bakeDyedMonsterCanvasRaw = async ({ baseId, src, masuColors }, size) => {','const _bakeDyedMonsterCanvasRaw = async ({ baseId, src, masuColors, loadedBase }, size) => {');
    else once('const _bakeDyedMonsterCanvasRaw = async ({\n  baseId,\n  src,\n  masuColors','const _bakeDyedMonsterCanvasRaw = async ({\n  baseId,\n  src,\n  masuColors, loadedBase');
    once('    const img = await _loadDyeArtImage(url);',`    // 顔の寸法を測った元絵があれば、同じ絵をもう一度読むのを省く。染め絵や型は従来どおり。
    const img = url === src && loadedBase ? loadedBase : await _loadDyeArtImage(url);`);
  }else if(kind==='map'){
    const anchor='  const chList = beatQuestStoryChapterList();';
    once(anchor,anchor+`
  // 進み具合を読む前の仮の最終章では絵を読まない。1章だけのときはすぐ読む。
  const mapArtReady = !!(p || fail || chPick || chList.length <= 1);`);
    for(const expr of ["map.terrain || (typeof mhSmallArt === 'function' ? mhSmallArt(map.pic) : map.pic)","typeof mhSmallArt === 'function' ? mhSmallArt(sp.pic) : sp.pic"]){
      const head=source?'src={':'src: ';
      once(head+expr,head+'mapArtReady ? ('+expr+') : undefined');
    }
  }else throw Error('unexpected variant '+kind);
  return text;
}
module.exports=apply;
