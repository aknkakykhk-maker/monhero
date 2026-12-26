const {E,faceFit,cardFit,apply,T}=require('./fit');const sharp=require('sharp'),fs=require('fs');const F='/home/user/monhero/monster-hero/images/';
const BG={myua:['#ffdcec','#f8b3d5'],atsu:['#ffdccb','#f4a78f'],kiki:['#ffe0d6','#ffb3a0'],dra:['#dff7d2','#a4e3a0'],momosuke:['#c79be0','#a873c8'],kyuko:['#fff0cf','#ffd68f'],sorashido:['#d3f7f0','#8fe0d6'],erubin:['#fbeccb','#e8c98c'],melopanman:['#fff0cf','#ffd68f'],poltz:['#d3f7f0','#8fe0d6'],mua:['#ffdcec','#f8b3d5'],nicolao:['#e3e6ff','#b9bff0'],cadmium:['#d9ecff','#a9cdf0'],myaru:['#ffe6c8','#f3bd86']};
async function face(buf,n,bg,circle){const r=circle?n/2:n*.22;const svg=s=>Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${n}" height="${n}">${s}</svg>`);
 const b=svg(`<rect width="${n}" height="${n}" fill="${bg[0]}"/><path d="M${n*.62} 0H${n}V${n}H${n*.4}Z" fill="${bg[1]}"/>`);
 const m=await sharp(b).composite([{input:buf}]).png().toBuffer();return sharp(m).composite([{input:svg(`<rect width="${n}" height="${n}" rx="${r}" fill="#fff"/>`),blend:'dest-in'}]).png().toBuffer()}
module.exports={face,BG,F};
if(require.main===module)(async()=>{const P=Object.keys(T);const n=150,g=8,c=[];
 // 8人×8表情 の後
 for(let i=0;i<8;i++)for(let j=0;j<8;j++){const b=fs.readFileSync(`${F}assistant/face/${P[i]}_${E[j]}.PNG`);c.push({input:await face(await apply(b,faceFit(P[i],E[j]),n),n,BG[P[i]],j%2),left:j*(n+g),top:i*(n+g)})}
 await sharp({create:{width:8*(n+g),height:8*(n+g),channels:3,background:'#16241f'}}).composite(c).png().toFile(__dirname+'/r1.png')})()
