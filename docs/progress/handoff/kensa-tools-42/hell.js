const [,,dir,out]=process.argv;const vm=require('vm'),fs=require('fs');const src=fs.readFileSync(dir+'/monster-hero/data/rhythm-mode.js','utf8');const c={console};vm.createContext(c);
vm.runInContext(src+';globalThis.__h=RHYTHM_HELL_CHARTS',c);const o=JSON.parse(fs.readFileSync(out));
for(const s of ['departure','departure_short','grievous_lady']){const h=c.__h[s];if(h){o[s+'/HELL']={level:h.level,notes:JSON.parse(JSON.stringify(h.notes))};console.log(s,h.level,h.notes.length)}}
fs.writeFileSync(out,JSON.stringify(o));
