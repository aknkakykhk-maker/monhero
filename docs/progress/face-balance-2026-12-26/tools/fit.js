// [頭の中心x, 頭の上端(耳・飾りを除く), あご] を絵の大きさ100で
const E=['normal','happy','wink','surprise','troubled','angry','crying','excited'];
const T={
 myua:{o:{noTopGap:1,max:1.06},normal:[49.5,24,83],happy:[50.5,24,80.5],wink:[49.5,24,82],surprise:[49.5,24,82],troubled:[49.5,26,82],angry:[50,24,82],crying:[49.5,24,82],excited:[50,26,80]},
 kiki:{o:{orn:0,max:1.04},normal:[49,23,79],happy:[51,25,79],wink:[50,24,78],surprise:[50,25,79],troubled:[50,24,80],angry:[49.5,23,79],crying:[51,25,79],excited:[50,25,80]},
 momosuke:{o:{max:1,min:1,dy:.02},normal:[49,14,76],happy:[50,15,77],wink:[50,15,76],surprise:[49,16,76],troubled:[49,16,76],angry:[50,14,78],crying:[49,14,77],excited:[50,15,76]},
 dra:{o:{free:1,h:.70},normal:[50,22,97],happy:[51,22,97],wink:[50,22,97],surprise:[51,22,97],troubled:[50,22,97],angry:[50,22,97],crying:[50,22,97],excited:[50,22,97]},
 atsu:{o:{h:.665},normal:[45,14,77],happy:[49,13,76],wink:[50,12,77],surprise:[50,16,78],troubled:[42,12,76],angry:[47,13,77],crying:[48,13,80],excited:[43,18,80]},
 kyuko:{o:{},normal:[50,10,78],happy:[47,2,81],wink:[48,1,81],surprise:[50,11,82],troubled:[46,10,82],angry:[51,1,80],crying:[48,1,81],excited:[45,8,83,{R:1}]},
 sorashido:{o:{h:.695},normal:[51,10,79],happy:[52,13,80],wink:[50,13,79],surprise:[52,13,80],troubled:[49,7,80,{L:1}],angry:[52,6,80],crying:[50,6,81],excited:[47,10,82]},
 erubin:{o:{h:.76},normal:[50,7,88],happy:[49,15,89],wink:[49,14,82],surprise:[52,14,88],troubled:[50,14,89],angry:[48,3,93],crying:[50,3,93,{L:1}],excited:[50,5,92]},
};
const C={ // アシストカード・プロフィールの絵(正方形に収めた時の100分率)
 kiki:[50.5,31,54,{orn:17.5,max:2.1}],poltz:[50,16,83,{orn:1}],melopanman:[51,20,92,{min:1.05,max:1.05,dy:.048}],mua:[51,14,85,{min:1,max:1,noTopGap:1}],atsu:[48,12,76,{}],dra:[50,12,97,{free:1,h:.76}],
 nicolao:[46,2,92,{min:1,max:1,noTopGap:1}],cadmium:[49,5,103,{h:.9}],myaru:[46,2,95,{min:1,max:1,noTopGap:1}]};
const HT={big:.655,small:.76};
function fit(cx,t,c,o={},mode='big'){const H=(c-t)/100;let s=(o.h?o.h*(mode==='small'?1.15:1):HT[mode])/H;const small=mode==='small';
 if(o.max)s=Math.min(s,o.max*(small?1.14:1));if(o.min)s=Math.max(s,o.min);if(!o.max)s=Math.min(s,small?1.2:1.06);
 let x=.5-cx/100*s,y=.515-(t+c)/200*s;
 if(o.orn!=null&&!small)y=Math.max(y,.02-o.orn/100*s);   // 飾りの先を枠の中へ
 if(o.orn!=null&&small)y=Math.max(y,-.04-o.orn/100*s);
 if(!o.free){y=Math.max(y,1-s);}                        // 服の下の切り口を見せない
 if(o.noTopGap)y=Math.min(y,0);
 if(o.dy&&mode!=='small')y+=o.dy;if(o.L)x=Math.min(x,0);if(o.R)x=Math.max(x,1-s);
 if(s>=1){x=Math.min(0,Math.max(1-s,x))}
 return {s,x,y}}
const faceFit=(p,e,m)=>{const a=T[p]&&(T[p][e]||T[p].normal);return a?fit(a[0],a[1],a[2],{...T[p].o,...(a[3]||{})},m):{s:1,x:0,y:0}};
const cardFit=(id,m)=>{const a=C[id];return a?fit(a[0],a[1],a[2],a[3],m):{s:1,x:0,y:0}};
const sharp=require('sharp');
async function apply(buf,f,n){const w=Math.max(1,Math.round(n*f.s));const im=await sharp(buf).resize(w,w,{fit:'contain',background:'#0000'}).png().toBuffer();const X=Math.round(f.x*n),Y=Math.round(f.y*n);
 const sx=Math.max(0,-X),sy=Math.max(0,-Y),dx=Math.max(0,X),dy=Math.max(0,Y),cw=Math.min(w-sx,n-dx),ch=Math.min(w-sy,n-dy);const cut=await sharp(im).extract({left:sx,top:sy,width:cw,height:ch}).toBuffer();
 return sharp({create:{width:n,height:n,channels:4,background:'#0000'}}).composite([{input:cut,left:dx,top:dy}]).png().toBuffer()}
module.exports={E,T,C,faceFit,cardFit,apply};
