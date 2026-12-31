// リポジトリ直下で node tools/art-sources/fx-sheets/render.cjs [素材名…]
const { createCanvas, Path2D, loadImage } = require('@napi-rs/canvas')
const sharp = require('sharp')
const fs = require('node:fs')
const { execFileSync } = require('node:child_process')
const out = 'monster-hero/images/fx/sheets'
const docs = 'docs/progress/fx-sheets-1231'
const effects = []
const add = (id, name, draw) => effects.push({id, name, draw})
const { PI, cos, sin, min, max, abs } = Math
const tau = 2*PI
let c
function at(x,y,a,w,h,draw) {
  c.save()
  c.translate(x,y)
  c.rotate(a)
  c.scale(w,h)
  draw()
  c.restore()
}
function ink(d,fill,line,width=4) {
  const p = new Path2D(d)
  if(line) {
    c.lineWidth = width
    c.strokeStyle = line
    c.stroke(p)
  }
  if(fill) {
    c.fillStyle = fill
    c.fill(p)
  }
}
function grad(y,h,...colors) {
  const g = c.createLinearGradient(0,y,0,h)
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
  return g
}
function orbit(n,a,draw) {
  for(let i=0;i<n;i++) {
    const b = a+tau*i/n
    draw(i,b,cos(b),sin(b))
  }
}

// 色は輪郭・影・中間色・照り・芯の順
const blade=['#162665','#4350ea','#16cfff','#96ffff','#fff']
const fire=['#7b132b','#e92e0c','#ff8514','#ffeb47','#fffde0']
const music=['#4e175f','#b32298','#fe59be','#ffb7eb','#fff']
const gold=['#872c35','#f47c19','#ffcc32','#fff491','#fff']
function glint(x,y,k,a,p) {
  at(x,y,a,k,k,()=>{
    ink('M0 -32 Q3 -3 23 0 Q3 3 0 32 Q-3 3 -23 0 Q-3 -3 0 -32',p[3],p[0],2)
    ink('M0 -17 L3 -2 13 0 2 2 0 16 -2 2 -12 0 -2 -2',p[4])
  })
}
function sparks(t,p,n=12,r=177) {
  orbit(n,t*.7,(i,a,x,y)=>{
    const d=(.7+.29*sin(i*67)+.24*t)*r
    at(d*x,d*y,a,.45+.29*cos(i*43),.45,()=>{
      ink('M-44 0 Q10 -4 22 -12 L14 -4 36 -4 Q10 12 -44 0',p[2],p[0],3)
      ink('M-17 0 L23 -4 9 2',p[4])
    })
  })
}
function crescent(p) {
  ink('M-223 42 C-138 -34 -45 -59 54 -40 L24 -40 Q142 -32 227 55 Q158 6 81 12 L122 20 Q-36 -1 -157 48 L-106 20 Q-177 29 -223 42Z',grad(-42,48,p[1],p[2],p[0]),p[0],6)
  ink('M-207 35 Q-20 -109 207 40 Q70 -41 -88 18 L-54 0 Q-148 17 -207 35',p[3])
  ink('M-179 23 Q-9 -84 192 32 Q72 -19 7 -5 L34 -12 Q-62 -12 -179 23',p[4])
  ink('M-201 3 Q-82 -96 90 -51 Q-62 -84 -201 3 M-124 51 Q-41 12 70 20 Q-20 22 -124 51',p[3],p[0],2)
}
add('slash-sweep','横なぎ',(t,f)=>{
  at(0,0,.23-.56*t,1,1-.79*f,()=>crescent(blade))
  glint(330*t-100,-20,1.15-f,.34,blade)
  sparks(t,blade,9,140)
})
add('slash-diagonal','斜め',(t,f)=>{
  at(0,0,-.95+.39*t,1,1-f*.7,()=>{
    ink('M-234 32 L-111 -5 -145 -12 78 -26 52 -40 232 -12 131 12 149 19 -129 36 -71 18Z',grad(-32,36,blade[3],blade[2],blade[1]),blade[0],6)
    ink('M-198 26 L-43 -2 -97 -5 222 -12 46 5 87 8 -83 20 -50 12',blade[4])
    ink('M-218 -5 L-88 -36 60 -49 -69 -29 M-20 43 L137 27 191 30',blade[3],blade[0],2)
    glint(162*t,-8,1.7-f,-.12,blade)
    sparks(t,blade,11,119)
  })
})
function flame(p,b) {
  ink(`M0 95 C-82 80 -70 16 -46 -18 Q-51 15 -34 10 C-51 -51 ${b-14} -73 ${b} -122 Q${b+1} -63 26 -38 Q41 -24 35 -6 Q51 -19 47 -40 C83 19 76 87 0 95Z`,grad(-122,95,p[2],p[1],p[0]),p[0],4)
  ink(`M-9 85 Q-59 59 -46 11 Q-43 35 -25 34 Q-36 -14 ${b} -82 C${b-8} -32 48 -13 24 35 Q45 30 52 0 Q65 62 -9 85`,p[2])
  ink(`M-4 84 Q-42 60 -22 22 Q-21 41 -12 37 Q-15 9 ${b/2} -26 Q8 12 21 27 Q48 72 -4 84`,p[3])
  ink('M-6 79 Q-26 57 3 27 Q1 41 14 49 Q19 70 -6 79',p[4])
  ink('M-63 12 Q-72 -11 -54 -45 Q-54 -25 -63 12 M23 -54 Q8 -73 25 -95 Q20 -76 23 -54',p[2],p[0],2)
}
add('fire-pillar','火柱',(t,f)=>{
  for(const s of [-1,1]) at(74*s,60-63*t,.35*s,s*.85,.96-f*.55,()=>flame(fire,25*sin(12*t+s)))
  at(0,-15,0,1.22-f*.76,1.72,()=>flame(fire,16*sin(13*t)))
  sparks(t,fire,16,188)
})
add('fire-burst','火球の爆発',(t,f)=>{
  orbit(6,t*.46,(i,a,x,y)=>{
    const d=81+50*t
    at(x*d,y*d,a+PI/2,.95-.53*f,.75+.23*cos(i*9+t*5),()=>flame(fire,34*sin(t*5+i)))
  })
  at(0,0,-t*3,1-f,1-f,()=>{
    ink('M-116 -63 Q-72 -48 -55 -69 L-28 -129 -9 -69 92 -114 61 -40 144 13 72 23 73 94 2 65 -73 135 -65 39 -143 51 -76 -12',fire[3])
    ink('M-101 -47 L-28 -34 54 -71 39 -18 92 12 18 19 -41 87 -27 17 -74 23 -48 -8',fire[4])
  })
  sparks(t,fire,17,208)
})
function note(p,pair=false) {
  const d=pair?'M-29 13 V-46 L46 -62 V23 C45 51 -4 56 2 30 Q9 11 35 15 V-35 L-18 -23 V26 C-21 52 -70 59 -63 32 Q-57 14 -29 13Z':'M-6 12 V-61 C5 -49 51 -42 28 -4 Q30 -23 6 -28 V23 C4 50 -49 58 -44 28 Q-39 9 -6 12Z'
  ink(d,grad(-56,45,p[3],p[2],p[1]),p[0],8)
  ink(d,null,p[4],2.5)
  ink(pair?'M-57 35 Q-55 18 -33 22 M9 34 Q10 21 31 21 M-23 -39 L40 -56 -23 -33':'M-38 32 Q-36 17 -14 19 M0 -48 Q24 -38 25 -23 Q22 -31 0 -39',p[4])
}
add('sound-notes','音符の爆発',(t,f)=>{
  sparks(t,gold,16,202)
  orbit(5,-.7+t*.85,(i,a,x,y)=>{
    const d=109+t*63
    at(x*d,y*d,.55*cos(i*7+t*5),.74,.74,()=>note(i%2?blade:gold))
  })
  at(0,0,.3-t,1.58-f,1.58-f,()=>note(music,true))
  glint(60,-65,1-f,.1,gold)
})
add('sound-staff','五線譜の帯',(t,f)=>{
  for(let i=-2;i<=2;i++) at(0,i*20,-.27,1,1,()=>{
    const h=154+58*cos(6*t)
    const d=`M-220 35 C-85 ${-h} 74 ${h} 220 -35 Q216 -27 211 -16 C68 ${h+12} -88 ${12-h} -220 35Z`
    ink(d,i%2?music[3]:gold[3],music[0],3)
  })
  for(let i=-2;i<=2;i++){
    const x=i*77+72*t-26,y=45*sin(x/70)*(1+.35*cos(6*t))-x*.29
    at(x,y,-.3*cos(t*6+i),.74,.74,()=>note(i%2?music:blade,i===0))
    glint(x-22,y-52,.5,.22,gold)
  }
})
async function render({id,draw}) {
  const sheet = createCanvas(2048,2048)
  const ctx = sheet.getContext('2d')
  // 原点は固定。下描きの全フレームを計測し、同じ倍率を全コマに適用する。
  const frames = []
  let radius = 212
  for(let i=0;i<15;i++) {
    const t = i/15, fade = max(0,(i-4)/11)
    const size = [0.18,0.43,0.72,0.91,1][i] ?? (1-0.36*fade)
    const pad = createCanvas(768,768)
    c = pad.getContext('2d')
    c.lineJoin = c.lineCap = 'round'
    at(384,384,0,size,size,()=>draw(t,fade))
    const pixels = c.getImageData(0,0,768,768).data
    for(let j=3;j<pixels.length;j+=4) if(pixels[j]) {
      const k = j>>2
      radius = max(radius,abs(k%768-384),abs(Math.floor(k/768)-384))
    }
    frames.push({size,t,fade})
  }
  if(radius>=383) throw Error(id+' 範囲外')
  const z = 233/radius
  frames.forEach(({size,t,fade},i)=>{
    ctx.globalAlpha = 1-Math.pow(max(0,(i-4)/11),1.55)
    const cell = createCanvas(512,512)
    c = cell.getContext("2d")
    c.lineJoin = c.lineCap = "round"
    at(256,256,0,size*z,size*z,()=>draw(t,fade))
    ctx.drawImage(cell,(i%4)*512,Math.floor(i/4)*512)
  })
  const file = out+'/'+id+'.webp'
  const png = sheet.toBuffer("image/png")
  let info = await sharp(png).webp({lossless:true,effort:4}).toFile(file)
  if(info.size>490000) info = await sharp(png).webp({quality:95,alphaQuality:100,smartSubsample:true,effort:5}).toFile(file)
  console.log(id,info.size)
  const img = await loadImage(file)
  const preview = createCanvas(320,320)
  const p = preview.getContext('2d')
  const movie = []
  for(let i=0;i<16;i++) {
    p.fillStyle = '#192137'
    p.fillRect(0,0,320,320)
    p.drawImage(img,i%4*512,Math.floor(i/4)*512,512,512,0,0,320,320)
    movie.push(Buffer.from(p.getImageData(0,0,320,320).data))
  }
  execFileSync('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','320x320','-r','24','-i','-','-c:v','libx264','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',docs+'/'+id+'.mp4'],{input:Buffer.concat(movie)})
}
async function main() {
  for(const dir of [out,docs]) fs.mkdirSync(dir,{recursive:true})
  const ids = process.argv.slice(2)
  for(const fx of effects) if(!ids.length || ids.includes(fx.id)) await render(fx)
}
main().catch(e=>{console.error(e); process.exitCode=1})
