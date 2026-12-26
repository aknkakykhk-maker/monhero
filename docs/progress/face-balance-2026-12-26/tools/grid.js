const sharp=require('sharp'),fs=require('fs');const F='/home/user/monhero/monster-hero/images/assistant/';
const E=['normal','happy','wink','surprise','troubled','angry','crying','excited'];const n=240,g=8;
const sets=JSON.parse(process.argv[2]); // [[dir,prefix],..]
(async()=>{for(const [d,p] of sets){const c=[];for(let j=0;j<8;j++){let f=`${F}${d?d+'/':''}face/${p}_${E[j]}.PNG`;if(!fs.existsSync(f))f=f.replace(/PNG$/,'png');if(!fs.existsSync(f))continue;const x=(j%4)*(n+g),y=(j>>2)*(n+g);
c.push({input:await sharp(f).resize(n,n).png().toBuffer(),left:x,top:y});let s='';for(let k=1;k<10;k++){const v=k*n/10;const o=k==5?.95:.5;s+=`<path d="M${v} 0V${n}M0 ${v}H${n}" stroke="${k==5?'#ff0':'#fff'}" stroke-width="1" opacity="${o}"/>`;if(k%2==0)s+=`<text x="1" y="${v+4}" font-size="11" fill="#ff0" stroke="#000" stroke-width=".4">${k}</text><text x="${v-3}" y="10" font-size="11" fill="#ff0" stroke="#000" stroke-width=".4">${k}</text>`}
c.push({input:Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${n}" height="${n}">${s}</svg>`),left:x,top:y})}
await sharp({create:{width:4*(n+g),height:2*(n+g),channels:3,background:'#357'}}).composite(c).png().toFile(`${__dirname}/m/${d||'base'}_${p}.png`)}})()
