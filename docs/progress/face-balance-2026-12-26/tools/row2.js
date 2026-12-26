const {E,faceFit,cardFit,apply,T}=require('./fit');const {face,BG,F}=require('./row');const sharp=require('sharp'),fs=require('fs');
(async()=>{const P=Object.keys(T);const mk=async(W,H,c,o)=>sharp({create:{width:W,height:H,channels:3,background:'#16241f'}}).composite(c).png().toFile(o);
 const txt=(t,w)=>Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="24"><text x="2" y="18" font-size="16" fill="#ffe9a0" font-family="sans-serif">${t}</text></svg>`);
 // ① 顔: 前(そのまま)・後 大(角丸96の2倍)・後 小(32の2倍)
 let c=[],y=0;const n=176,g=10,W=8*(n+g);
 const line=async(label,size,mode,exp,circ)=>{c.push({input:txt(label,W),left:0,top:y});y+=26;for(let i=0;i<8;i++){const b=fs.readFileSync(`${F}assistant/face/${P[i]}_${exp}.PNG`);const f=mode?faceFit(P[i],exp,mode):{s:1,x:0,y:0};c.push({input:await face(await apply(b,f,size),size,BG[P[i]],circ),left:i*(size+g),top:y})}y+=size+g};
 for(const ex of ['normal','happy']){await line(`前 大きい枠 (${ex})`,n,null,ex);await line('後 大きい枠',n,'big',ex)}
 await line('前 小さい枠 32px相当(2倍)',64,null,'normal');await line('後 小さい枠',64,'small','normal');await line('後 小さい枠(大きい枠と同じ切り取りの場合)',64,'big','normal');
 await mk(W,y,c,__dirname+'/v1.png');
 c=[];y=0;const I=['kiki','melopanman','momosuke','poltz','kyuko','sorashido','erubin','mua','atsu','dra','nicolao','cadmium','myaru'];
 const src=id=>['momosuke','kyuko','sorashido','erubin'].includes(id)?`${F}assistant/face/${id}_happy.PNG`:[`${F}breeder-icons/${id}.png`,`${F}breeder-icons/${id}.PNG`].find(fs.existsSync);
 const m=130;for(const [lab,md] of [['アシストカードの絵 そのまま',0],['後 丸枠・大',1]]){for(const part of [I.slice(0,7),I.slice(7)]){c.push({input:txt(lab,600),left:0,top:y});y+=26;for(let i=0;i<part.length;i++){const id=part[i];let b=await sharp(src(id)).resize(520,520,{fit:'contain',background:'#0000'}).png().toBuffer();const f=md?(T[id]&&!cardFit0(id)?faceFit(id,'happy','big'):cardFit(id,'big')):{s:1,x:0,y:0};c.push({input:await face(await apply(b,f,m),m,BG[id],true),left:i*(m+g),top:y})}y+=m+g}}
 function cardFit0(id){return ['kiki','mua','atsu','dra'].includes(id)}
 await mk(7*(m+g),y,c,__dirname+'/v2.png')})()
