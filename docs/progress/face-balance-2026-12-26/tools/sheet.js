// node sheet.js out.png size before after ids.. : 上=前 下=後
const sharp=require('sharp'),fs=require('fs');const [,,out,z,a,b,...ids]=process.argv;const [w,h]=z.split('x').map(Number);const g=8;
(async()=>{const c=[];for(let i=0;i<ids.length;i++)for(const [j,d] of [a,b].entries()){const f=`${__dirname}/shot/${d}/${z}/${ids[i]}.png`;if(fs.existsSync(f))c.push({input:f,left:w>h?j*(w+g):i*(w+g),top:w>h?i*(h+g):j*(h+g)})}
const W=w>h?2*(w+g):ids.length*(w+g),H=w>h?ids.length*(h+g):2*(h+g);await sharp({create:{width:W,height:H,channels:3,background:'#fff'}}).composite(c).png().toFile(out)})()
