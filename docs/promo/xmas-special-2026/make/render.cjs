// クリスマス特別編の縦動画。使い方は隣の README.md に記載。
// 720×1280 を座標の単位にし、出力サイズで文字と図形を描く。
'use strict'
const fs = require('node:fs')
const path = require('node:path')
const { once } = require('node:events')
const here = path.resolve(__dirname, '..')
const root = path.resolve(here, '../../..')
const fromTools = require('node:module').createRequire(path.join(root, 'tools/package.json'))
const { createCanvas, loadImage } = fromTools('canvas')
const sharp = fromTools('sharp')
const game = path.join(root, 'monster-hero')
const art = process.env.XMAS_ART || path.join(game, 'images/xmas-special-2026')
const width = Number(process.env.FILM_WIDTH || 1080)
const scale = width / 720
if (![720, 1080].includes(width)) throw Error('FILM_WIDTH は 720 または 1080')
const W = 720, H = 1280, frames = 900
const canvas = createCanvas(width, 1280 * scale)
let c = canvas.getContext('2d')
const tau = Math.PI * 2, cos = Math.cos, sin = Math.sin
const clip = n => Math.max(0, Math.min(1, n))
const lerp = (a,b,n) => a+(b-a)*n
const ease = n => clip(n)**2*(3-2*clip(n))
const ramp = (x,a,b) => ease((x-a)/(b-a))
const mod = (n,m) => (n%m+m)%m
let seed = 810123
function rnd () {
  seed = (Math.imul(seed,1664525)+1013904223)>>>0
  return seed/4294967296
}
const base = {}, layers = {}, captions = new Map()
const motes = Array.from({length:255}, () => ({
  x:rnd(), y:rnd(), z:rnd()**2, phase:rnd()*tau, speed:.66+rnd()*.70, angle:rnd()*tau
}))
function over (opacity, draw) {
  if (opacity < .0001) return
  c.save()
  c.globalAlpha *= clip(opacity)
  draw()
  c.restore()
}
function at (x,y,a,s,draw) {
  if (s===0) return // 特異な変換行列で後続の描画が失敗するのを防ぐ
  c.save(); c.translate(x,y); c.rotate(a); c.scale(s,s); draw(); c.restore()
}
function grad (y1,y2,pairs) {
  const g = c.createLinearGradient(0,y1,0,y2)
  pairs.forEach(([i,k])=>g.addColorStop(i,k))
  return g
}
function tint (pairs, y1=0, y2=H) {
  c.fillStyle=grad(y1,y2,pairs); c.fillRect(0,0,W,H)
}
function aura (x,y,r,center,edge) {
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,center);g.addColorStop(1,edge)
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function ellipse (x,y,a,b,k,rotation=0) {
  c.fillStyle=k;c.beginPath();c.ellipse(x,y,a,b,rotation,0,tau);c.fill()
}
function lines (points,k,d=1) {
  c.strokeStyle=k;c.lineWidth=d;c.beginPath()
  points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke()
}
function star (x,y,r,k='#fff4ca',a=0) {
  at(x,y,a,r,()=>{
    c.fillStyle=k;c.beginPath();c.moveTo(0,-1)
    c.quadraticCurveTo(.06,-.06,.74,0);c.quadraticCurveTo(.06,.06,0,1)
    c.quadraticCurveTo(-.06,.06,-.74,0);c.quadraticCurveTo(-.06,-.06,0,-1)
    c.closePath();c.fill()
  })
}
function sparkle (x,y,r,a) {
  if (r<=0) return
  aura(x,y,2*r,'#ffcb7170','#ffc46400')
  star(x,y,r,'#fff4ce',a)
  star(x,y,.48*r,'#fffbe8',a+.77)
}
function blossom (x,y,r,a,shell) {
  at(x,y,a,r,()=>{
    for (let j=0;j<5;j++){
      c.rotate(tau/5)
      c.fillStyle=grad(-1,0,[[0,shell],[.46,'#fff1de'],[1,'#ea7895']])
      c.strokeStyle='#d9945b';c.lineWidth=.03;c.beginPath()
      c.moveTo(0,0);c.bezierCurveTo(-.28,-.17,-.56,-1.04,-.1,-.98)
      c.quadraticCurveTo(0,-.97,0,-.84);c.bezierCurveTo(.4,-1.31,.51,-.26,0,0)
      c.closePath();c.fill();c.stroke()
      lines([[0,-.07],[.04,-.51]],'#cc618063',.025)
    }
    ellipse(0,0,.24,.24,'#d5843c');ellipse(-.02,-.03,.174,.174,'#ffdc71')
    ellipse(-.074,-.079,.063,.063,'#ffffd4')
  })
}
function snowflake (x,y,r,a) {
  at(x,y,a,r,()=>{
    for(let j=0;j<6;j++){
      c.rotate(tau/6)
      lines([[0,0],[0,-1]],'#fff',.046)
      lines([[-.18,-.86],[0,-.67],[.18,-.86]],'#fff',.046)
      lines([[-.13,-.56],[0,-.42],[.13,-.56]],'#fff',.034)
    }
  })
}
function layer (key,w,h,draw,m=scale) {
  const prev=c, sheet=createCanvas(Math.ceil(w*m),Math.ceil(h*m))
  c=sheet.getContext('2d');c.scale(m,m);c.lineCap='round';c.lineJoin='round';draw()
  c=prev;layers[key]=sheet
}
function particles (t,near=false,warm=false,opacity=1) {
  const n=warm?125:motes.length
  for (let i=0;i<n;i++){
    const {x,y,z,phase,speed,angle}=motes[i]
    if (near !== (z>.74)) continue
    const sx=mod(x*880+(35+z*42)*sin(t*speed*.62+phase)+19*t*speed-10,880)-80
    const sy=mod(y*1450+(warm?-1:1)*t*speed*(25+105*z)*(warm?.48:1),1450)-85
    const r=(warm?6+z*16:1.15+z*4.3)*(near&&i%3===0?2.35:1)
    const cover=warm && near && sx>120 && sx<612 && sy>285 && sy<841 ? .24 : 1
    over(cover*opacity*(.48+.23*sin(t*2.2+phase))*(warm?.74:1),()=>{
      if (near && i%7===0 && !warm) snowflake(sx,sy,10+z*7,angle+t*.48)
      else if (near||warm) c.drawImage(layers[warm?'gold':'ice'],sx-2*r,sy-2*r,4*r,4*r)
      else ellipse(sx,sy,r*.7,r*.85,'#fff',angle+t*.2)
    })
  }
}
function lineOfGold (y,len,opacity=1,flower=false) {
  over(opacity,()=>{
    for(const d of [-1,1])at(360,y,0,1,()=>{
      c.scale(d,1)
      const g=c.createLinearGradient(10,0,len,0)
      g.addColorStop(0,'#ffd884');g.addColorStop(.6,'#fff0bf');g.addColorStop(1,'#fed58400')
      lines([[22,0],[len,0]],g,1.2)
      lines([[39,-3],[len*.78,-3]],g,.65)
      ellipse(24,-.2,2.4,2.4,'#fff0c4');star(51,0,6,'#ffde93')
    })
    if(flower)blossom(360,y,13,.1,'#ffd3e4')
    else star(360,y,13,'#ffde93')
  })
}
// 小さな画面でも輪郭が残るよう、文字は出力と同じ解像度で組み置く。
function textLayer (txt,px,font='serif',hot=false) {
  const id=[txt,px,font,hot].join('|')
  if(captions.has(id))return captions.get(id)
  const height=Math.ceil(px*2.5)
  layer(id,W,height,()=>{
    c.font='bold '+px+'px "Noto '+(font==='serif'?'Serif':'Sans')+' CJK JP"'
    c.textAlign='center';c.textBaseline='middle'
    const measure=c.measureText(txt)
    if(measure.width>615)throw Error('字幕の幅 '+txt+' '+measure.width)
    const x=360+(measure.actualBoundingBoxLeft-measure.actualBoundingBoxRight)/2
    const y=height/2+(measure.actualBoundingBoxAscent-measure.actualBoundingBoxDescent)/2
    c.shadowColor='#120a25';c.shadowBlur=13*scale;c.shadowOffsetY=3*scale
    c.strokeStyle=hot?'#472223cc':'#16122cd9';c.lineWidth=4.4;c.strokeText(txt,x,y)
    c.fillStyle=grad(y-px*.5,y+px*.5,[[0,'#fffefa'],[.56,'#fff7df'],[1,hot?'#ffcd8a':'#ffe2a8']])
    c.shadowColor='#272039';c.shadowBlur=3*scale;c.shadowOffsetY=1.2*scale;c.fillText(txt,x,y)
  })
  const result=[layers[id],height];captions.set(id,result);return result
}
function words (line,y,px,progress=1,hot=false,font='serif') {
  const [map,h]=textLayer(line,px,font,hot)
  over(progress,()=>c.drawImage(map,0,y-h/2+(1-progress)*12,W,h))
}
function vignette (warm=false) {
  const k=warm?'37,10,32':'14,15,51'
  tint([[0,'rgba('+k+',.83)'],[.27,'rgba('+k+',.06)'],[.53,'rgba('+k+',0)'],[.72,'rgba('+k+',.47)'],[1,'rgba('+k+',.97)']])
}
function fit (im,x,y,w,h,p=.5,q=.5,zoom=1) {
  const f=Math.max(w/im.width,h/im.height)*zoom
  const sw=w/f, sh=h/f
  c.drawImage(im,(im.width-sw)*p,(im.height-sh)*q,sw,sh,x,y,w,h)
}
// 飛び跳ねるウサギの足跡。長い後ろ足が進む側に並び、後方に小さな前足が続く。
function track (x,y,r,a,life) {
  if(life<=0)return
  over(ramp(life,0,.07)*.86,()=>at(x,y,a,r,()=>{
    const marks=[[-14,-17,7,15,-.12],[14,-17,7,15,.12],[0,12,5,7,0],[-3,26,5,7,.1]]
    for(const [i,j,u,v,m] of marks){
      ellipse(i,j+2,u+1,v+1,'#f3f9ffbd',m)
      ellipse(i,j,u,v,grad(j-v,j+v,[[0,'#182951bd'],[1,'#8195cc8a']]),m)
    }
    for(let j=0;j<14;j++)over(1-ramp(life,0,.39),()=>{
      const a=tau*j/14,rad=14+32*life*2
      ellipse(cos(a)*rad,sin(a)*rad-38*life+90*life*life,1.9,2.5,'#fff')
    })
  }))
}
function opening (t) {
  fit(base.road,0,0,W,H,.493,.5,1+.044*t/4.8)
  tint([[0,'#111a41a6'],[.37,'#29336814'],[.58,'#ffb2cf00'],[.86,'#56427936'],[1,'#46398090']])
  aura(369,560,240,'#ffd89245','#ffba8500')
  particles(t)
  const trackPath=[[111,1242,-.51],[185,1114,-.54],[274,995,-.51],[359,898,-.31],[407,822,.06],[397,766,.28],[368,728,.29],[350,699,.14],[353,674,.03]]
  trackPath.forEach(([x,y,a],i)=>track((x-360)*(1+t*.009)+360,(y-630)*(1+t*.009)+630,1.5*.79**i,a,t-.23-i*.32))
  particles(t,true)
  over(1-ramp(t,4.41,4.76),()=>{
    lineOfGold(139,175,ramp(t,0,.65))
    words('雪道に点々と続く、',222,55,ramp(t,.08,.56))
    words('小さな足跡。',309,65,ramp(t,.88,1.44))
  })
}
function portrait (t,flowers=false) {
  const u=t-(flowers?16.8:4.8)
  const k=flowers?'flowers':'halo'
  fit(layers[flowers?'hall':'winter'],0,0,W,H,.5,.5,1.06-.016*u)
  vignette(flowers)
  if(flowers) aura(340,606,550,'#ffe6b1a3','#eb8b4300')
  if(!flowers)tint([[0,'#18204b96'],[.32,'#15275100'],[.65,'#ffccdf00'],[.87,'#21315585'],[1,'#1a2454e0']])
  particles(t,false,flowers)
  const wh=flowers?662-8*u:572+u*13, x=flowers?360:345+u*6
  const bottom=flowers?899:906
  aura(x,627,355,'#fff1cce0','#ffecd400')
  at(x,bottom-44,0,1,()=>{
    c.scale(1,.16);aura(0,0,230,'#1d1239b5','#44305a00')
  })
  c.drawImage(base[k],x-wh/2,bottom-wh,wh,wh)
  const y=bottom-wh*.891
  if(flowers){
    for(let i=0;i<11;i++){
      const a=i*tau/11
      const v=clip(.25+.76*sin(a*3+t*4.3))
      over(v,()=>sparkle(x+cos(a)*105,y+sin(a)*33,10+7*v,.2*cos(a+t)))
    }
  }else{
    over(.7+.2*sin(t*5),()=>sparkle(x+54*cos(u*2.8),y+8*sin(u*2.8),14,0))
  }
  particles(t,true,flowers,.93)
  if(flowers){
    over(1-ramp(u,2.15,2.36),()=>{
      words('「えへへ、お揃いだね♪」',1005,49,ramp(u,.01,.28),true)
      lineOfGold(1097,150,ramp(u,.11,.51),true)
    })
  }else{
    over(1-ramp(u,3.19,3.52),()=>{
      words('一歩。',185,60,ramp(u,.02,.42))
      words('もう一歩。',267,60,ramp(u,1.13,1.58))
      lineOfGold(351,142,ramp(u,.06,.53))
    })
    ;[[215,1190,-.5],[312,1060,-.29],[343,964,.1]].forEach(([x,y,a],i)=>track(x,y,[1.2,.92,.71][i],a,u-.17-i*1.04))
  }
}
function frameEdge (x,y,w,h,time) {
  for (const i of [0,1]) for(const j of [0,1])at(x+w*i,y+h*j,0,1,()=>{
    c.scale(1-2*i,1-2*j)
    c.strokeStyle='#e8b766';c.lineWidth=1.35
    c.beginPath();c.moveTo(-4,80);c.lineTo(-4,27)
    c.quadraticCurveTo(23,24,27,-4);c.lineTo(84,-4);c.stroke()
    for(let k=0;k<2;k++){
      c.strokeStyle='#ffebbc';c.beginPath();c.moveTo(2,5)
      c.bezierCurveTo(18,2,8,18,28,13)
      c.bezierCurveTo(37,8,30,1,25,6)
      c.bezierCurveTo(19,14,43,13,55,6)
      c.stroke();star(59,5,4);c.transform(0,1,1,0,0,0)
    }
    sparkle(1,1,9+3*sin(time*4+i+j),0)
  })
  for(const dy of [0,h])star(x+w/2,y+dy,7,'#ffdfa3')
}
function vignetteCard (name,t,s,y,h,z,p) {
  const warm=name==='g02', x=28,w=664
  fit(layers[name],0,0,W,H,.5,.5,1.04+.022*s)
  tint([[0,'#100d2bcc'],[.31,'#27163861'],[.55,'#2a1f485e'],[.82,warm?'#381322db':'#121737e1'],[1,'#14122df0']])
  particles(t,false,warm)
  c.save();c.shadowColor='#130b24c4';c.shadowBlur=32*scale;c.shadowOffsetY=12*scale
  c.fillStyle='#482038';c.fillRect(x,y,w,h);c.restore()
  fit(base[name],x,y,w,h,p,.5,z)
  c.strokeStyle='#fff2cc';c.lineWidth=2;c.strokeRect(x,y,w,h)
  c.strokeStyle='#eebd6c';c.lineWidth=1;c.strokeRect(x-5,y-5,w+10,h+10)
  frameEdge(x,y,w,h,t)
  particles(t,true,warm,.77)
}
function snowball (t) {
  const u=t-8.4
  vignetteCard('g01',t,u/2.4,363,374,1+.031*u/2.4,.51)
  over(1-ramp(u,2.18,2.38),()=>{
    words('ころん。',902,67,ramp(u,.01,.37))
    lineOfGold(997,135,ramp(u,.05,.41))
  })
  const run=ramp(u,.04,2.25), xBall=165+380*run
  const slope=x=>198+.082*(x-165)-12*cos(x*.012)
  c.beginPath()
  for(let x=-2;x<=722;x+=2)c.lineTo(x,slope(x))
  c.lineTo(722,332);c.lineTo(-2,332);c.closePath()
  c.fillStyle=grad(173,310,[[0,'#eef6ff9a'],[.65,'#c6d4ff22'],[1,'#d0e3ff00']]);c.fill()
  c.beginPath()
  for(let x=-2;x<=722;x+=2)c.lineTo(x,slope(x))
  c.strokeStyle='#e7efffc0';c.lineWidth=1.8;c.stroke()
  for(let j=0;j<48;j++){
    const v=motes[j], age=u-v.x*1.7-.21
    if(age<=0||age>.48)continue
    const x=165+380*ramp(u-age,.04,2.25)-age*(50+100*v.y)
    const y=slope(x)-age*(120+v.z*200)+550*age*age
    over(.8*(1-age/.48),()=>ellipse(x,y,2+v.z,2+v.z,'#f9fcff'))
  }
  at(xBall,slope(xBall),0,1,()=>{
    c.scale(1,.18);aura(0,0,82,'#6466a7db','#373d7a00')
  })
  at(xBall,slope(xBall)-48,7.8*run,1,()=>{
    // 雪玉は球を保ったまま回り、明るい側は光源の位置に固定。
    const a=7.8*run,x=-18*cos(a)-19*sin(a),y=18*sin(a)-19*cos(a)
    const g=c.createRadialGradient(x,y,3,x,y,76)
    g.addColorStop(0,'#fffef7');g.addColorStop(.42,'#f9f3ff');g.addColorStop(.85,'#b0c6ef');g.addColorStop(1,'#e2ebff')
    ellipse(0,0,49,49,g)
    for(let j=0;j<57;j++){
      const {x,y}=motes[j]
      ellipse(46*cos(tau*x)*Math.sqrt(y),46*sin(tau*x)*Math.sqrt(y),1.2,1.8,'#ffffffaa',x*tau)
    }
  })
  over(ramp(u,.12,.9),()=>sparkle(388,663,10+5*sin(u*4),.24))
}
function present (t) {
  const u=t-10.8
  vignetteCard('g05',t,u/3.6,351,390,1+.008*u,.56)
  over(1-ramp(u,3.31,3.59),()=>{
    words('「あっ……お花が',866,55,ramp(u,.02,.32))
    words('好きなんだぁ！」',955,58,ramp(u,.56,.92))
    lineOfGold(1050,156,ramp(u,.24,.65),true)
    const r=39+2*sin(4*t)
    aura(360,205,111,'#ffe5b596','#ffb87c00')
    blossom(360,205,r,.16*sin(t*2),'#ffb1d1')
    for(let j=0;j<5;j++){
      const a=t*.68+tau*j/5
      sparkle(360+75*cos(a),205+52*sin(a),6+3*cos(a*2),a)
    }
  })
  over(.5+.38*sin(t*5),()=>sparkle(360,617,18,.13))
}
function wreath (t) {
  const u=t-14.4
  fit(layers.hall,0,0,W,H,.5,.5,1.065-.022*u)
  tint([[0,'#2e102bd3'],[.45,'#301634bf'],[1,'#210d23e6']])
  particles(t,false,true)
  const s=ramp(u,-.09,1.6), y=580
  aura(360,y,390,'#ff972d69','#ff408200')
  at(360,y,.14*sin(t*1.3),1,()=>{
    for(const [r,k,w] of [[204,'#ff7b3187',12],[205,'#fffce4',3],[212,'#ffc85f',1],[193,'#ffe886',1]]){
      c.beginPath();c.lineWidth=w;c.strokeStyle=k;c.arc(0,0,r,-tau*.25,(-.25+s)*tau);c.stroke()
    }
    const a=tau*(s-.25)
    sparkle(206*cos(a),206*sin(a),25*(1-ramp(u,1.45,1.89)),a)
    for(let j=0;j<28;j++){
      const angle=tau*(j/28-.25), life=ramp(u,j*.044,j*.044+.4)
      const dist=205+9*sin(j*7)+18*(1-life)
      if(life>0)blossom(cos(angle)*dist,sin(angle)*dist,(j%2?23:30)*life,angle+.55+life*.5,j%2?'#ffe3a1':'#ffb3d1')
    }
  })
  over(ramp(u,.08,.43)*(1-ramp(u,2.14,2.38)),()=>{
    words('「プレゼント？」',y,42,1,true)
    lineOfGold(928,164,1,true)
  })
  particles(t,true,true)
}
function embrace (t) {
  const u=t-19.2
  vignetteCard('g02',t,u/4.8,278,505,1+.014*u/4.8,.46)
  over(1-ramp(u,4.38,4.78),()=>{
    words('「ずっとここに',910,55,ramp(u,0,.36),true)
    words('いていいんだよ？」',993,55,ramp(u,.63,1.05),true)
    lineOfGold(1092,155,ramp(u,.24,.66),true)
    lineOfGold(158,144,ramp(u,.04,.49))
  })
  const n=ramp(u,2.9,4.8)
  for(let i=0;i<32;i++){
    const a=motes[i]
    const y=mod(a.y*H-128*u*n,H)
    over(n*(.43+.33*sin(t*3+i)),()=>sparkle(a.x*W,y,8+8*a.z,t*.22))
  }
}
function title (t) {
  const u=t-24
  fit(layers.poster,0,0,W,H,.5,.5,1.07+.02*sin(u))
  tint([[0,'#0b1035f2'],[.31,'#222040df'],[.79,'#2c1734da'],[1,'#151331f0']])
  particles(t)
  const side=651+17*ramp(u,0,4.1)
  c.save()
  c.shadowColor='#100720df';c.shadowBlur=28*scale;c.shadowOffsetY=12*scale
  c.drawImage(base.poster,360-side/2,578-side/2,side,side)
  c.restore()
  words('モンスターヒーロー',138,44,ramp(u,-.08,.42),true)
  lineOfGold(201,215,ramp(u,0,.52))
  words('みゅあと白いうさぎの物語',1024,43,ramp(u,.51,1.03),true)
  lineOfGold(1104,170,ramp(u,.75,1.22),true)
  for(const [i,j] of [[-.465,-.448],[.458,.45],[-.449,.46],[.451,-.455]]) {
    const glow=.52+.46*sin(t*3.6+i*11+j*4)
    over(glow,()=>sparkle(360+side*i,578+side*j,15+14*glow,.2))
  }
  particles(t,true,false,.66)
}
const shots=[[0,opening],[4.8,portrait],[8.4,snowball],[10.8,present],[14.4,wreath],[16.8,t=>portrait(t,true)],[19.2,embrace],[24,title]]
function render (f) {
  const t=f/30
  const n=shots.findLastIndex(([start])=>start<=t)
  c.save(); c.scale(scale,scale)
  c.lineCap='round'; c.lineJoin='round'; c.patternQuality='good'
  shots[n][1](t)
  for(const [cut] of shots.slice(1)){
    const d=t-cut
    if(Math.abs(d)>.29)continue
    const warm=cut>=14.4
    const fade=d<0?ramp(d,-.18,0):1-ramp(d,0,.29)
    over(.42*fade,()=>{
      c.fillStyle=warm?'#ffe5bb':'#eef7ff'
      c.fillRect(0,0,W,H)
    })
    over(fade,()=>aura(360+1700*d,605,660,warm?'#ffd59fbc':'#fff4ead0','#ffefd100'))
  }
  c.restore()
}
async function prepare () {
  for(const id of ['g01','g02','g05','halo','flowers','road','hall','winter','poster']){
    const file={
      road:path.join(game,'images/story-bg/xmas_mountain_road.jpg'),
      hall:path.join(game,'images/story-bg/xmas_hall_night.jpg'),
      winter:path.join(game,'images/story-bg/xmas_snowfield_dawn.jpg'),
      poster:path.join(here,'source/notice-square.png')
    }[id]||path.join(art,id+'.webp')
    base[id]=await loadImage(await sharp(file).png().toBuffer())
    if(!['halo','flowers','road'].includes(id)){
      const blur=await sharp(file).resize(540,960,{fit:'cover'}).blur(id==='winter'?6:27).png().toBuffer()
      layers[id]=await loadImage(blur)
    }
  }
  layer('ice',80,80,()=>aura(40,40,40,'#ffffffff','#edfaff00'),1)
  layer('gold',80,80,()=>aura(40,40,40,'#ffe88eff','#ffc96500'),1)
}
async function main () {
  await prepare()
  const dest=process.argv[2]
  const wanted=dest?process.argv.slice(3).map(Number):Array.from({length:frames},(_,i)=>i)
  for(const i of wanted){
    if(!Number.isInteger(i)||i<0||i>=frames)throw Error('コマ番号 '+i)
    render(i)
    if(dest)fs.writeFileSync(path.join(dest,String(i).padStart(3,'0')+'.jpg'),canvas.toBuffer('image/jpeg',{quality:.94,chromaSubsampling:false}))
    else if(!process.stdout.write(canvas.toBuffer('raw')))await once(process.stdout,'drain')
  }
}
main().catch(e=>{ console.error(e);process.exitCode=1 })
