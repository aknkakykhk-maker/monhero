const {open,browser,out,pick,chip,cloth}=require('./open.cjs');
const steps=async(x,mode)=>{
 const {home,p,wait,tap}=x;
 const name=async(v,rg=false)=>{let l=p.getByRole('button',{name:v,exact:!rg}).first();await l.tap({timeout:5000});await p.waitForTimeout(350)};
 await home();
 await name('M/B管理');
 if(mode==='tab'){
  await name('マスモン一覧(バトル)');await name(/ハナ/,true);await name('ハナを染色');await wait('[data-dye-sheet]');
 }else{
  await name('モンスター図鑑');await name('フロリエルの図鑑を見る');await tap('[data-dex-form-switch] [data-dye-form="after"]');await wait('[data-dex-form="after"]');await tap('[data-dex-color-try]');await wait('[data-dex-try-dye]');
 }
};
module.exports=steps;
if(require.main===module)(async()=>{const b=await browser();
 try{for(const mode of process.argv.slice(2)){
   const x=await open(b,process.env.V||'before'),p=x.p;
   try{await steps(x,mode);await x.shot('dye-'+mode,mode==='tab'?'[data-dye-sheet]':'[data-dex-try-dye]',1350);
     console.log('ok',mode,x.log.screens[0].text.slice(0,80),x.log.exceptions.slice(0,2))}
   catch(e){console.error('FAIL',mode,e.message.slice(0,510)); process.exitCode=1;
    console.log(await p.evaluate(()=>[document.body.innerText.slice(-200),[...document.querySelectorAll('button')].map(b=>b.ariaLabel||b.textContent).slice(0,14)]));await p.screenshot({path:out+'/fail-'+mode+'.png'})}
   finally{x.save('nav-'+mode);await x.context.close()}
 }}finally{await b.close()}})();
