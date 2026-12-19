const assert=require('node:assert/strict');
module.exports=(text,trial)=>{
  function once(a,b){assert.equal(text.split(a).length,2,a);text=text.replace(a,()=>b);}
  once('    if (low) watch = window.setInterval','    if (low && window.seenLow) window.seenLow.push(url);\n    if (low) watch = window.setInterval');
  once('  const marketItems = BREEDER_MARKET_ITEMS.filter','  window.marketRuns++;\n  const marketItems = BREEDER_MARKET_ITEMS.filter');
  once('  const breederPointItems = (() => {','  const breederPointItems = (() => {\n    window.iconCalls++;');
  if(trial){
    once('  const LOW_CONCURRENT = 1;', '  const LOW_CONCURRENT = 1;\n  let homeOpen = false;');
    once('    if (urgentPending.length || !pending.length','    if (!homeOpen || urgentPending.length || !pending.length');
    once('    if (!urgentPending.length && (!pending.length','    if (!urgentPending.length && (!homeOpen || !pending.length');
    once('    add(urls, {\n      urgent = false',`    setHomeOpen(on) {
      homeOpen = on;
      if (on) requestRun();
      else { yieldingSince = 0; gaveUp = false; }
    },
    add(urls, {
      urgent = false`);
    once("    imagePreloadQueue.add(rankingIconUrls);","    imagePreloadQueue.setHomeOpen(true);\n    imagePreloadQueue.add(rankingIconUrls);");
    once('    return () => clearTimeout(later);\n  }, [bootPhase, gameState, localRankings','    return () => { clearTimeout(later); imagePreloadQueue.setHomeOpen(false); };\n  }, [bootPhase, gameState, localRankings');
    const shape="  const [homeSceneShape, setHomeSceneShape] = React.useState('portrait');";
    assert.equal(text.split(shape).length,3);
    text=text.replaceAll(shape,"  const [homeSceneShape, setHomeSceneShape] = React.useState(()=>typeof window!=='undefined'&&window.innerHeight<=600&&window.innerWidth>1.2*window.innerHeight?'wide':'portrait');");
    once('  const prepareGameEntry = async () => {','  const prepareGameEntry = async () => {\n    if (onboarded) return;');
    once(`    imagePreloadQueue.add(imageUrlsFor(rosterBaseIds));
    imagePreloadQueue.add(imageUrlsFor(ownedBaseIds));
    const later = setTimeout(() => {`,`    const later = setTimeout(() => {
      imagePreloadQueue.add(imageUrlsFor(rosterBaseIds));
      imagePreloadQueue.add(imageUrlsFor(ownedBaseIds));`);
    once('  const marketItems = BREEDER_MARKET_ITEMS.filter','  const marketItems = !marketSection ? [] : BREEDER_MARKET_ITEMS.filter');
    once('  const breederPointItems = (() => {',"  const breederPointItems = marketSection !== 'breeder' ? [] : (() => {");
    once('  const giftFrameItems = (typeof releasedProfileFrames',"  const giftFrameItems = marketSection !== 'breeder' ? [] : (typeof releasedProfileFrames");
  }
  return text;
};
