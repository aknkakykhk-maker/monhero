module.exports=async(p,click,close)=>{await click('ソロライブ');await p.locator('[data-rhythm-demo-start]').first().waitFor({timeout:30000});await p.waitForTimeout(800);await close(3);await p.evaluate(()=>{const b=document.querySelector('[data-rhythm-event-notice-close]');b&&b.click()});await p.waitForTimeout(1000);
 if(process.argv.includes('--selonly'))return;
 await p.evaluate(()=>{document.querySelector('[data-rhythm-demo-start]').click()});await p.waitForFunction(()=>(window.__mhTestHooks?.rhythmSongMs?.()??-1)>3000,null,{timeout:60000,polling:250}).catch(()=>console.log('曲が進まない'));
 for(let i=0;i<6;i++){await p.evaluate(()=>{const b=document.querySelector('[data-rhythm-pause]');b&&b.click()});if(await p.locator('[data-rhythm-pause-menu]').first().waitFor({timeout:1500}).then(()=>true).catch(()=>false))break}
 await p.evaluate(()=>{const b=document.querySelector('[data-rhythm-pause-exit]');b&&b.click()});await p.waitForTimeout(2000);await close(3)};
