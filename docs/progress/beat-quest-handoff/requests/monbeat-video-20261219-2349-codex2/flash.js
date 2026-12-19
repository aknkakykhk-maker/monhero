 // A prepainted amber bloom, with a broken orbit and a white hot centre.
 const sparks=[];
 function flash(c,h,p,y,cssW,dpr){
  if(!(p>=0&&p<1))return;
  const x=h.center*cssW,span=Math.max(42,Math.min(120,h.width*cssW*1.25)),t=1-(1-p)**3;
  if(!sparks.length){
   for(const type of ['glow','orbit','star']){
    const a=document.createElement('canvas');a.width=448;a.height=240;
    const g=a.getContext('2d');g.scale(2,2);g.translate(112,60);
    if(type==='glow'){
     g.scale(1,.55);
     const beam=g.createRadialGradient(0,0,1,0,0,102);
     for(const [s,k] of [[0,'#fffefa'],[.19,'#fff7b8'],[.37,'#ffce4eeb'],[.58,'#ffb32383'],[1,'#ff851000']])beam.addColorStop(s,k);
     g.fillStyle=beam;g.fillRect(-105,-105,210,210);
    }else if(type==='orbit'){
     g.lineCap='round';
     for(const [r,a] of [[96,.95],[84,.71]]){
      g.beginPath();g.ellipse(0,0,r,r*.32,0,0,Math.PI*2);
      g.strokeStyle='#ff9825';g.globalAlpha=a*.65;g.lineWidth=9;g.stroke();
      g.strokeStyle='#fff291';g.globalAlpha=a;g.lineWidth=4.5;g.stroke();
      g.strokeStyle='white';g.lineWidth=1.6;g.stroke();
     }
    }else{
     g.shadowColor='#ffa514';g.shadowBlur=12;
     g.strokeStyle='#ffce58';g.lineWidth=2;g.fillStyle='#fffde1';
     for(const [xx,yy,s] of [[0,-1,29],[-65,-21,12],[72,-31,11],[47,21,7],[-37,28,5]]){
      g.save();g.translate(xx,yy);
      g.beginPath();g.moveTo(-s*1.45,0);g.lineTo(-s*.16,-s*.14);g.lineTo(0,-s);g.lineTo(s*.16,-s*.14);
      g.lineTo(s*1.45,0);g.lineTo(s*.16,s*.14);g.lineTo(0,s);g.lineTo(-s*.16,s*.14);g.closePath();g.stroke();g.fill();g.restore();
     }
    }
    sparks.push(a);
   }
  }
  const put=(i,w,h,opacity,dy=0)=>{c.globalAlpha=Math.min(1,Math.max(0,opacity));c.drawImage(sparks[i],x-w/2,y-h/2+dy,w,h)};
  c.save();c.setTransform(dpr,0,0,dpr,0,0);
  put(0,span*(1.6+t*.72),72+29*t,(1-p)**2);
  put(1,span*(.83+t*1.68),34+t*60,(1-p)**1.65);
  put(2,span*(1.4+t*.62),77+44*t,(1-p)**2,-p*24);
  c.restore();
 }
