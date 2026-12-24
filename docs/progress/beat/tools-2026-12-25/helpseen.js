// homeRefresh が入の時に、遊ぶ人に見えるヘルプの形(ほかの印は、全部入・全部切の2通り)
const fs=require('fs'),vm=require('vm');const c=vm.createContext({console});vm.runInContext(fs.readFileSync(process.argv[2],'utf8')+';this.H=HELP_CATEGORIES',c);
for(const other of [true,false]){const f=k=>k==='homeRefresh'?true:other,on=x=>!x||((!x.releaseFlag||f(x.releaseFlag))&&(!x.unreleasedFlag||!f(x.unreleasedFlag)));
const strip=o=>Array.isArray(o)?o.filter(on).map(strip):o&&typeof o==='object'?Object.fromEntries(Object.entries(o).filter(([k])=>!/^(releaseFlag|unreleasedFlag)$/.test(k)).map(([k,v])=>[k,strip(v)])):o;
const t=JSON.stringify(strip(c.H));console.log('ほかの印='+other,require('crypto').createHash('sha256').update(t).digest('hex').slice(0,16),t.length+'字');}
