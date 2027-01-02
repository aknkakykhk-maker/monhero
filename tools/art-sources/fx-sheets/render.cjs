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

const stone=['#3a2130','#67403f','#ab6541','#edac65','#ffe9ad']
const mint=['#124756','#058278','#41de95','#bafa61','#fff']
const water=['#132975','#1258cf','#10b9ef','#84faff','#faffff']
const air=['#11565e','#00918e','#52ecc8','#d3ffb2','#fff']
const ice=['#393380','#586be1','#69cdff','#cafaff','#fff']
const dusk=['#180c36','#30204b','#883cde','#f551ff','#ffceff']
const volt=['#472061','#c55c16','#ffc600','#fff571','#fff']
function rock(p) {
  ink('M-40 -14 L-22 -36 8 -43 37 -24 45 7 17 38 -18 32 -44 13Z',p[1],p[0],5)
  ink('M-40 -14 L-22 -36 8 -43 37 -24 7 -6 -23 0',p[3])
  ink('M-22 1 L7 -6 18 35 -15 29 M12 -5 L37 -24 41 6 23 14',p[2])
  ink('M-39 -13 L-22 -36 8 -43 -15 -31 -9 -27 M-23 0 L6 -8 24 -14 8 -4 14 17 4 -3',p[4])
  ink('M-21 3 L-12 11 -14 18 -5 25 -18 20 -17 13',p[1])
}
function rubble(t,n,r) {
  orbit(n,t*.14,(i,a,x,y)=>{
    const k=.34+.18*sin(i*29)
    at(x*(r+55*t),y*r*.67+204*t*t-86*t,a+4*t,k,k,()=>rock(stone))
  })
}
function spiral(p) {
  ink('M-133 75 C-246 -41 -73 -219 106 -152 L70 -168 Q164 -149 188 -42 L154 -87 C205 85 9 142 -62 65 C64 118 125 -9 49 -43 Q-65 -96 -133 75Z',grad(-162,104,p[1],p[2],p[0]),p[0],5)
  ink('M-127 24 Q-88 -168 76 -118 Q152 -95 136 2 Q119 -109 -19 -73 L15 -92 Q-60 -90 -127 24 M153 -35 Q150 65 48 85 Q168 78 153 -35',p[3])
  ink('M-136 -17 Q-66 -190 93 -120 Q-47 -171 -136 -17 M-90 -24 Q-26 -101 66 -66 Q-14 -84 -90 -24',p[4])
}
add('slash-cross','十字',(t,f)=>{
  for(const s of [-1,1]) at(0,0,.76*s,max(.25,min(1,5*t+(s<0?1:0))),.72-.49*f,()=>crescent(s>0?gold:blade))
  glint(0,0,2-f,.2,blade)
})
add('slash-thrust','突き',(t,f)=>{
  at(0,0,-.13,1,1-.8*f,()=>{
    ink('M-225 -47 L-94 -23 -141 -62 38 -19 -5 -76 229 0 12 67 46 23 -179 55 -95 27 -231 18 -119 3Z',grad(-70,66,blade[1],blade[3],blade[1]),blade[0],6)
    ink('M-210 12 L-59 -3 -98 -21 77 -5 41 -36 222 0 60 28 84 5',blade[4])
    for(let i=0;i<3;i++)at(-108+105*i+t*80,0,0,.72,1.42-i*.2,()=>ink('M-36 -92 Q57 -8 -36 92 Q19 0 -36 -92',blade[3],blade[0],3))
  })
})
add('slash-claws','三本爪',(t,f)=>{
  for(let i=-1;i<=1;i++)at(i*73,i*21,-.67+i*.09,.59-f*.34,1-.16*abs(i),()=>{
    ink('M-28 -208 Q88 -34 4 198 L8 126 -24 187 Q-13 101 -28 20 L-38 44 Q-7 -115 -28 -208',grad(-209,182,music[4],music[2],music[1]),music[0],7)
    ink('M-14 -153 Q34 -17 -4 137 L-6 20 -21 37 Q8 -38 -14 -153',music[4])
    glint(3,346*t-129,1,.2,music)
  })
})
add('slash-spin','回転',t=>{
  orbit(3,t*6,(i,a,x,y)=>at(x*122,y*122,a+PI/2,.71,.67,()=>crescent(blade)))
  sparks(t,blade,12,127)
})
function impact(p){
  ink('M-215 -33 L-84 -50 -133 -147 -29 -82 24 -207 53 -90 180 -157 103 -48 218 -11 99 27 159 147 49 89 -16 213 -52 83 -182 165 -102 46 -164 31 -93 9Z',grad(-170,180,p[3],p[2],p[1]),p[0],7)
  ink('M-164 -31 L-49 -31 -91 -97 -2 -49 20 -145 32 -49 120 -99 67 -22 159 -9 66 12 113 96 19 54 -7 149 -33 52 -114 103 -58 15',p[3])
  ink('M-101 -21 L-19 -22 14 -96 18 -20 84 -57 47 1 92 16 19 21 -8 80 -23 19 -72 67 -38 5',p[4])
}
add('hit-star','打撃の星',(t,f)=>{
  at(0,0,.52*t,1-f,1-f,()=>impact(gold))
  sparks(t,fire,17,200)
})
function shock(p) {
  ink('M-217 5 Q-209 -82 -60 -79 Q-196 -55 -180 0 Q-149 61 47 46 Q228 21 153 -43 L120 -62 Q218 -47 221 13 Q199 132 -97 93 L-73 83 Q-189 84 -230 28 L-182 50 Q-209 32 -217 5Z',grad(-78,97,p[1],p[3],p[2]),p[0],5)
  ink('M-202 13 Q-124 99 94 51 Q209 21 198 -17 Q192 68 -9 76 Q-147 79 -202 13',p[4])
}
add('hit-shock','重い衝撃波',(t,f)=>{
  at(0,-45,0,.52-f*.22,.57,()=>impact(stone))
  at(0,10+38*t,0,1,.82+.57*t,()=>shock(gold))
  rubble(t,10,161)
})
function fissure(a,p,t) {
  at(0,0,a,1,.84+.22*cos(a*7+t),()=>{
    const d='M-19 11 L-2 -62 -24 -85 18 -124 0 -153 42 -222 14 -151 40 -123 20 -104 81 -120 105 -148 88 -113 41 -93 58 -70 21 -89 1 -77 21 -58 12 -22 42 9Z'
    ink(d,p[0],p[2],3)
    ink('M-7 0 L7 -63 -12 -82 28 -122 4 -82 13 -62',p[3])
  })
}
add('hit-fissure','地割れ',t=>{
  orbit(7,.3,(i,a)=>fissure(a,fire,t))
  rubble(t,9,86)
})
add('hit-debris','石のかけら',t=>{
  orbit(8,.5,(i,a,x,y)=>{
    const k=.63+.45*cos(11*i)
    at(x*(116+88*t),y*121+202*t*t-117*t,t*(i%2?5:-4),k,k,()=>rock(stone))
  })
  rubble(t,13,159)
})
function puff(p) {
  ink('M-86 34 Q-123 -8 -69 -32 C-63 -87 -18 -85 9 -63 Q67 -72 68 -17 Q113 -10 89 31 Q76 66 22 53 Q-15 87 -43 51 Q-65 58 -86 34',grad(-70,64,p[3],p[2],p[1]),p[0],4)
  ink('M-95 2 Q-93 -26 -61 -26 Q-60 -71 -13 -66 Q-52 -53 -46 -15 Q-77 -20 -95 2 M8 -53 Q48 -65 60 -19 Q44 -40 8 -53',p[4])
  ink('M-72 32 Q-45 49 -31 28 Q-20 64 24 41 Q-22 72 -41 42 Q-60 50 -72 32 M34 24 Q65 20 69 -4 Q86 32 34 24',p[1])
}
add('hit-dust','土けむり',t=>{
  for(let i=-2;i<=2;i++){
    const k=1.15-.21*abs(i)
    at(i*(67+31*t),-56+abs(i)*54-76*t,i*t,k,k,()=>puff(stone))
  }
  rubble(t,10,164)
})
add('fire-vortex','炎の渦',(t,f)=>{
  for(let i=0;i<2;i++)at(0,0,t*5+i*PI,1-i*.45,1-i*.45,()=>spiral(fire))
  orbit(4,t*5,(i,a,x,y)=>at(159*x,159*y,a,.3,.54-f*.2,()=>flame(fire,41)))
})
add('fire-embers','火の粉',t=>{
  orbit(14,t*.4,(i,a,x,y)=>{
    const k=.13+.29*(.5+.5*sin(i*17+t*4))
    at(x*(96+72*cos(i*7)),y*120+56-161*t,.48*sin(8*t+i),k,k,()=>flame(fire,24*cos(i+t*7)))
  })
  sparks(t,fire,17,196)
})

function drop(p) {
  ink('M0 -40 C-7 -17 -37 7 -16 26 C7 46 37 17 16 -8 Q4 -22 0 -40',grad(-33,33,p[3],p[2],p[1]),p[0],4)
  ink('M-12 15 Q-21 1 -3 -14 Q-11 1 -12 15 M-8 23 Q9 25 15 8 Q16 27 -8 23',p[4])
}
function spray(t,n) {
  orbit(n,.34,(i,a,x,y)=>{
    const k=.48+.31*sin(i*16)
    at(x*(147+71*t),y*(142+49*t)+242*t*t-178*t,-a*.36+2*t,k,k,()=>drop(water))
  })
}
function surge(p) {
  ink('M-81 155 C-38 87 -104 49 -98 -39 Q-87 0 -65 -11 Q-89 -55 -59 -125 Q-50 -86 -42 -91 C-65 -149 13 -207 40 -164 Q3 -155 22 -104 Q65 -156 83 -125 Q54 -103 62 -45 L98 -76 Q57 -24 72 55 L92 16 Q53 103 100 154Z',grad(-152,154,p[3],p[2],p[1]),p[0],6)
  ink('M-54 141 Q-31 56 -70 12 L-45 32 Q-69 -56 -23 -119 Q-39 -48 -11 -2 Q4 -31 3 -72 Q42 -28 11 88 Q54 72 46 25 L76 143',p[3])
  ink('M-28 133 Q-9 84 -32 6 Q-3 29 -1 68 L13 32 Q3 93 29 132 M-43 -109 Q-33 -166 20 -169 Q-18 -155 -43 -109 M38 -78 Q50 -125 72 -124',p[4])
}
add('water-pillar','水柱',t=>{
  at(0,-12,.08*sin(8*t),1,1.1,()=>surge(water))
  at(0,136,0,.89,.59,()=>shock(water))
  spray(t,14)
})
add('water-wave','大波',t=>{
  at(0,0,-.3+t*.78,1,1,()=>{
    ink('M-217 146 C-87 130 -183 -101 -22 -154 Q106 -213 173 -97 Q195 -43 123 -14 Q148 -75 91 -63 C9 -49 58 133 209 73 Q154 183 -31 150 L20 175 Q-87 139 -217 146',grad(-160,157,water[3],water[2],water[1]),water[0],6)
    ink('M-178 136 C-74 88 -157 -51 -23 -118 Q-108 -41 -70 39 Q-69 -42 14 -66 C-37 24 60 135 158 115 Q8 160 -75 74 Q-97 129 -178 136',water[3])
    ink('M-99 -72 Q-59 -186 60 -158 Q141 -147 163 -78 Q132 -110 109 -94 Q51 -134 -18 -74 Q-12 -104 21 -125 Q-54 -121 -99 -72 M-62 9 Q-12 108 93 120 Q-33 118 -62 9',water[4])
  })
  spray(t,12)
})
add('water-splash','しぶき',t=>{
  orbit(9,.2,(i,a,x,y)=>{
    const h=174+36*cos(i*42)-t*34
    at(x*h*.58,y*h*.58+68*t*t,a+PI/2,.74,h/186,()=>{
      ink('M0 127 Q-4 24 -21 -36 C-55 -117 51 -123 22 -59 Q-5 -15 0 127',grad(-86,95,water[4],water[2],water[1]),water[0])
      ink('M-6 -26 Q-32 -82 4 -84 Q-12 -59 -6 -26',water[4])
    })
  })
  spray(t,18)
})
function bubble(){
  ink('M0 -47 C63 -47 63 47 0 47 C-63 47 -63 -47 0 -47',grad(-47,47,'#9cfaffcc','#4d83ef40','#c38bffdc'),water[0],7)
  ink('M0 -45 C60 -45 60 45 0 45 C-60 45 -60 -45 0 -45',null,water[3],3)
  ink('M-38 1 C-42 -29 -4 -45 1 -32 Q-25 -18 -38 1 M-11 38 Q25 32 37 4 Q34 40 -11 38 M10 -33 Q23 -31 26 -20 Q14 -19 10 -33',water[4])
}
add('water-bubbles','あわ',t=>{
  orbit(7,t*.3,(i,a,x,y)=>{
    const k=.9+.54*cos(i*23)
    at(x*131+17*sin(7*t+i),y*116+58-123*t,0,k,k,()=>bubble())
  })
  at(0,26-86*t,0,1.35,1.35,()=>bubble())
})
add('wind-twister','つむじ風',t=>{
  for(let i=0;i<5;i++) {
    const k=.33+.154*i
    at(39*sin(t*8+i),152-74*i,.17*cos(i+t*7),k,.33+.076*i,()=>shock(air))
  }
  sparks(t,air)
})
add('wind-sickle','かまいたち',t=>{
  for(let i=-1;i<=1;i++)at(i*91,0,.5+t*2,.91-abs(i)*.32,.91-abs(i)*.32,()=>{
    ink('M-87 166 Q44 3 -139 -153 L-56 -122 -82 -164 Q147 -44 32 115 L51 62 Q17 129 -87 166',grad(-146,140,air[4],air[2],air[1]),air[0],5)
    ink('M-45 133 Q58 -3 -87 -123 Q107 -13 -45 133 M-44 -134 Q90 -63 61 26 Q62 -60 -44 -134',air[4])
  })
})
function leaf(p){
  ink('M-54 18 Q-45 8 -34 -21 L-32 -10 Q-17 -39 46 -22 Q32 -15 26 6 L20 3 Q7 37 -54 18',grad(-30,24,p[3],p[2],p[1]),p[0],4)
  ink('M-65 25 Q-30 2 32 -17 L-2 -1 18 -3 -16 4 -33 15 -35 11',p[4])
}
add('wind-leaves','木の葉の舞い',t=>{
  at(0,0,-.64,.9,.56,()=>shock(air))
  orbit(12,t*3,(i,a,x,y)=>{
    const r=140+49*cos(i*11)
    at(r*x,r*y*.81-68*sin(a+t),a+6*t,.92,.83+.39*sin(i+t*8),()=>leaf(i%3?mint:gold))
  })
})
function spire(p){
  ink('M-59 115 L-68 11 -43 -44 -48 -86 6 -153 47 -96 57 -20 39 17 65 67 51 115Z',p[1],p[0],6)
  ink('M-59 70 L-58 15 -34 -48 -39 -82 6 -148 18 -39 -7 6 -1 69 -28 95',p[2])
  ink('M-42 -85 L6 -148 43 -94 16 -62 M-55 15 L-15 -23 -25 46 0 21 -24 78 -36 23',p[3])
  ink('M-42 -85 L6 -148 -6 -114 17 -63 -19 -93 M-29 -66 L-18 -52 -48 -7',p[4])
  ink('M18 -55 L23 -21 12 8 29 40 3 21 6 -9 -15 -22',p[0])
}
add('earth-rise','岩が突き出る',t=>{
  for(let i=-1;i<=1;i++)at(i*102,58-43*t,i*.48,.95,.87,()=>spire(stone))
  at(0,-11,0,1.14,1.32,()=>spire(stone))
  rubble(t,15,179)
})
add('earth-fall','落石',t=>{
  for(let i=-1;i<=1;i++)at(i*119,(i?25:-76)+200*t*t,1.7*t+i,i?1.21:2.25,i?1.21:2.25,()=>{
    ink('M-31 -8 L-36 -78 -18 -50 -2 -88 19 -41 22 -67 34 0',grad(-80,0,'#edac6500',stone[3]),stone[1],2)
    rock(stone)
  })
  rubble(t,10,172)
})
add('earth-sand','砂あらし',t=>{
  for(let i=-1;i<=1;i++)at(109*i,64*sin(i-t*4),-.38,.96,.88,()=>puff(stone))
  for(let i=-1;i<=1;i++)at(37*sin(i+t*8),60*i,-.38,.94,.24,()=>crescent(stone))
  rubble(t,11,173)
})
function bolt(p,b){
  const d=`M-28 -225 L36 -225 ${b-3} -91 ${b+39} -106 -4 -18 66 -45 -18 89 14 78 -63 224 -38 118 -68 135 -4 10 -66 33 ${b-13} -60 ${b-51} -44Z`
  ink(d,p[2],p[0],8)
  ink(`M-9 -225 H16 L${b-21} -73 ${b+16} -87 -29 3 33 -22 -42 109 -8 96 -53 198 -24 109 -55 124 14 -6 -46 17 ${b} -74 ${b-31} -60Z`,p[4])
}
add('thunder-strike','落雷',t=>{
  for(const i of [-1,1])at(i*81,-17,-i*.6,.46,.59,()=>bolt(volt,40*sin(t*10+i)))
  at(0,0,0,1,1,()=>bolt(volt,25*cos(13*t)))
  at(-37,151,0,.4,.27,()=>impact(gold))
  sparks(t,volt)
})
add('thunder-arc','横に走る稲妻',t=>{
  for(let i=-1;i<=1;i++)at(0,67*i,-PI/2+.2*i,.71,i?.79:1,()=>bolt(i?ice:volt,55*sin(12*t+i)))
  glint(325*t-112,0,1.6,.3,volt)
})
add('thunder-aura','まとう電気',t=>{
  orbit(5,t*2,(i,a,x,y)=>at(x*143,y*143,a+PI,.62,.42,()=>bolt(volt,54*sin(i+t*14))))
  sparks(t,ice,15,139)
})
function crystal(){
  ink('M0 -160 L54 -76 40 93 0 143 -49 80 -58 -83Z',grad(-150,129,ice[3],ice[2],ice[1]),ice[0],6)
  ink('M0 -155 L-9 -48 -54 -82 M-7 -45 L51 -76 37 91 0 137',ice[3])
  ink('M-9 -48 L-54 -82 -47 78 -1 138 -32 51 M0 -155 L50 -77 -8 -48',ice[1])
  ink('M0 -151 L11 -86 39 -75 -4 -53 -2 69 -13 -44 -49 -79 -12 -61 M2 18 L44 -47 42 -14 4 49 M-33 42 L-40 -36 -17 26',ice[4])
}
add('ice-pillar','氷の柱',t=>{
  for(let i=-1;i<=1;i++)at(i*112,49-51*t,.47*i,.87,.88,crystal)
  at(0,0,0,1.34,1.4,crystal)
  sparks(t,ice,14)
})
function snow(){
  orbit(6,0,(i,a)=>at(0,0,a,1,1,()=>{
    ink('M-4 0 V-21 L-18 -31 -16 -38 -4 -31 0 -53 5 -31 19 -39 17 -31 5 -20 4 0',ice[3],ice[0],3)
    ink('M0 -4 V-42',null,ice[4],2)
  }))
}
add('ice-blizzard','吹雪',t=>{
  for(let i=-1;i<=1;i++)at(45*sin(i+t*6),i*64,-.45,.86,.19,()=>crescent(ice))
  orbit(5,.28,(i,a,x,y)=>at(x*137+115*t-57,y*123+46-75*t,t*4+i,.77,.77,snow))
  at(0,0,-3*t,1.38,1.38,snow)
})
add('ice-shatter','砕ける氷',t=>{
  orbit(13,t*.6,(i,a,x,y)=>{
    const d=104+54*cos(i*17)+70*t
    at(x*d,y*d+75*t*t,a+1.26+t*2,.32+.22*sin(i*11),.37+.15*cos(i*6),crystal)
  })
  sparks(t,ice,20,190)
})

function beam(p) {
  ink('M-44 -208 Q-19 -55 -73 190 Q-49 213 59 188 L34 -206',grad(-206,202,p[2]+'44',p[3],p[2]),p[0],3)
  ink('M-18 -214 L18 -214 Q7 10 39 182 L-39 182 Q-5 0 -18 -214',p[4])
  ink('M-79 -142 L-59 -114 -77 114 M49 -190 L76 111 61 137',p[3],p[0],2)
}
function stars(t,p,n=10,r=157) {
  orbit(n,t*.51,(i,a,x,y)=>{
    const d=r+37*sin(i*53)
    glint(x*d,y*d,.73+.49*sin(i*19+7*t),.17*t,p)
  })
}
add('light-pillar','光の柱',t=>{
  at(0,0,0,1.14+.32*sin(6*t),1,()=>beam(gold))
  at(0,162,0,.81,.44,()=>shock(gold))
  stars(t,gold)
})
add('light-rain','降りそそぐ光',t=>{
  for(let i=-2;i<=2;i++){
    const k=.68+.26*cos(i*8)
    at(i*72,-84+183*t+54*sin(i*9),.23,.27,k,()=>beam(gold))
    glint(i*72-41*k,-84+183*t+54*sin(i*9)+181*k,1.21*k,.24,gold)
  }
})
function feather(p) {
  ink('M-26 92 Q-61 73 -53 27 L-36 44 Q-66 -2 -24 -61 L-23 -31 Q-18 -77 56 -125 Q72 -60 48 -38 L62 -44 Q52 7 18 16 L39 12 Q15 77 -26 92Z',grad(-118,94,p[4],p[3],p[2]),p[0],5)
  ink('M-31 76 Q-24 10 45 -96 Q23 -56 26 -24 L18 -31 Q12 -4 -7 7 L4 3 Q-19 38 -26 80',p[2])
  ink('M-42 124 Q-24 0 49 -106 Q-14 -1 -30 117',p[4],p[0],2)
  ink('M-48 3 Q-40 -27 -28 -39 L-34 -7 -21 -18 -36 25 M-5 47 L16 28 -2 56',p[4])
}
add('light-feathers','羽',t=>{
  for(let i=-1;i<=1;i++)at(i*126+27*sin(6*t+i),-66+131*t+41*sin(3*t+i),.78*cos(i*2+t*5),i?.68:1.25,i?.68:1.25,()=>feather(gold))
  stars(t,gold)
})
add('dark-void','黒い渦',t=>{
  for(let i=0;i<3;i++)at(0,0,i*2.09-t*6,1,1,()=>spiral(dusk))
  ink('M0 -75 C94 -75 97 70 0 70 C-96 70 -99 -75 0 -75','#100822',dusk[2],7)
  sparks(t,dusk,11,201)
})
add('dark-grasp','影の手',(t,f)=>{
  at(0,147,0,.94,.55,()=>shock(dusk))
  at(0,8,.32*t-.25,1,1,()=>{
    const b=66*sin(t*4)
    ink(`M-123 170 C-40 85 -114 83 -130 12 Q-153 -39 -197 -41 Q-165 -88 -113 -48 L-79 -22 -107 -129 -73 -192 -88 -130 -46 -64 -39 -170 9 -223 -13 -157 5 -75 41 -161 ${103-b*.5} -191 59 -134 54 -47 103 -107 168 -108 123 -75 Q93 12 62 63 Q36 125 103 168 Q-8 135 -123 170`,grad(-210,157,dusk[2],dusk[0],dusk[1]),dusk[0],7)
    ink('M-174 -55 Q-124 -57 -99 4 Q-137 -45 -174 -55 M-91 -128 L-58 -69 -70 -72 M-25 -155 L-11 -76 -24 -55 M48 -139 L39 -43 25 -33 M121 -88 L65 -6 87 -59 M-62 115 Q-14 83 -67 20 Q-8 44 -23 115',dusk[3])
    ink('M-25 -26 Q32 6 1 72 Q17 3 -25 -26',dusk[2])
  })
})
add('dark-flame','紫の炎',t=>{
  at(0,17,.18*cos(7*t),1.32,1.49,()=>flame(dusk,35*sin(8*t)))
  for(let i of [-1,1])at(i*129,-29+72*sin(t*4+i),i*.56,i*.61,.7,()=>flame(dusk,49))
  at(0,74,-.34+t*.44,.84,.43,()=>shock(dusk))
})
add('sound-ripple','音の波紋',t=>{
  for(let i=0;i<3;i++) {
    const k=1-i*.31
    at(0,0,t*2+i*.48,k,k*.85,()=>{
      const p=i%2?blade:music
      ink("M-216 0 C-216 -260 216 -260 216 0 C216 260 -216 260 -216 0 M-195 0 C-195 222 192 230 192 0 C192 -230 -195 -222 -195 0",grad(-191,191,p[1],p[3],p[2]),p[0],5)
      ink("M-205 24 Q-195 141 -36 181 Q-191 158 -205 24 M205 -24 Q195 -141 36 -181 Q191 -158 205 -24",p[4])
    })
  }
  at(0,0,-.29+.5*t,1.34,1.34,()=>note(gold))
})
add('sound-drum','太鼓の振動',t=>{
  const h=1+.13*cos(17*t)
  at(0,0,-.23,1,h,()=>{
    ink('M-114 -42 Q-145 34 -100 88 Q0 145 100 88 Q139 21 114 -42',grad(-43,114,fire[1],fire[0],music[0]),stone[0],9)
    ink('M-106 3 L-84 94 -52 26 -7 110 36 25 65 99 109 1',null,gold[2],9)
    ink('M-117 -45 C-116 -135 117 -135 117 -45 C117 43 -117 43 -117 -45',grad(-108,18,gold[4],gold[3],stone[3]),stone[0],12)
    ink('M-92 -44 C-92 -103 92 -103 92 -44 C92 18 -92 18 -92 -44',null,stone[2],4)
    at(0,-38,0,.31,.21,()=>impact(gold))
  })
  for(const s of [-1,1])for(let j=0;j<2;j++)at(s*(149+41*j+18*sin(17*t)),0,s*PI/2,.43+.16*j,.34,()=>crescent(music))
})
add('sound-discord','ひび割れる不協和音',t=>{
  orbit(5,-.31,(i,a)=>fissure(a,music,t))
  for(let s of [-1,1])at(s*(61+65*t),s*31,s*.52,1.37,1.37,()=>{
    note(s<0?blade:music)
    ink('M-39 1 L-4 12 -15 20 16 31 -6 17 12 12',dusk[0],dusk[3],2)
  })
  sparks(t,music,16,197)
})
function heart(){
  ink('M0 -44 C-76 -144 -182 -25 0 101 C175 -29 78 -139 0 -44',grad(-83,102,mint[3],mint[2],mint[1]),mint[0],7)
  ink('M-83 -7 Q-82 -83 -22 -53 Q-69 -53 -83 -7 M-40 41 Q7 79 78 -22 Q64 29 0 88',mint[4])
}
add('aid-heal','回復の光',t=>{
  at(0,-38*t,0,1.27,1.27,heart)
  at(0,85-92*t,-.26,.94,.53,()=>shock(mint))
  stars(t,mint,13,179)
})
function halfShield(){
  ink('M0 -172 Q71 -110 155 -115 Q172 88 0 185Z',grad(-153,182,gold[4],gold[2],gold[1]),blade[0],7)
  ink('M9 -141 Q94 -91 135 -97 Q141 49 9 150Z',grad(-146,137,blade[3],blade[1],blade[0]),blade[0],4)
  ink('M18 -127 Q70 -91 123 -88 Q72 -42 19 78 M30 86 Q94 17 108 -27 Q98 46 30 86',blade[2])
  ink('M20 -123 L93 -90 23 -62 M122 -73 L117 -48 44 34',blade[4])
}
add('aid-shield','守りの盾が開く',t=>{
  for(const s of [-1,1]) at(0,0,0,s*min(1,.14+3.23*t),1,halfShield)
  glint(0,-21,2.1+.51*sin(t*5),0,gold)
  stars(t,blade,8,187)
})
function wing(p) {
  ink('M-3 54 Q9 -51 71 -57 Q146 -71 205 -162 Q214 -56 146 -28 L188 -41 Q172 19 111 24 L151 28 Q117 76 63 57 Q31 49 -3 97Z',grad(-153,85,p[4],p[3],p[2]),p[0],6)
  ink('M24 44 Q43 -31 97 -39 Q127 -44 177 -102 Q153 -36 82 -14 Q123 -12 165 -32 Q117 14 75 9 L122 32 Q76 41 55 29 Q43 25 24 44',p[4])
  ink('M38 19 Q61 -29 98 -24 Q63 -14 38 19 M62 14 Q85 28 108 30 Q73 30 62 14',p[2])
}
add('aid-rise','強化の昇る光',t=>{
  for(let i=-1;i<=1;i++)at(0,i*104+67-150*t,0,1,1,()=>{
    ink('M-127 57 L0 -59 127 57 0 3Z',grad(-57,57,gold[4],gold[2],fire[1]),fire[0],6)
    ink('M-89 33 L0 -48 72 18 0 -22',gold[4])
  })
  for(const s of [-1,1])at(s*148,32-101*t,.09*s,.22,.74,()=>beam(gold))
  stars(t,gold)
})
add('aid-sink','弱体の沈む光',t=>{
  for(let i=-1;i<=1;i++)at(i*93,137*t-64-abs(i)*49,0,.85,1,()=>{
    ink('M-34 -101 Q0 -54 35 -101 L28 18 64 3 0 115 -65 3 -28 18Z',grad(-99,113,dusk[1],dusk[2],dusk[0]),dusk[0],6)
    ink('M-16 -61 L-3 32 32 29 0 93 -35 25 -14 34',dusk[3])
  })
  at(0,109+38*t,0,.88,.48,()=>shock(dusk))
})
add('aid-revive','復活の羽',t=>{
  for(const s of [-1,1])at(0,0,s*(.28-.69*sin(4*t)),s*.98,1,()=>wing(gold))
  at(0,8-77*t,0,.61,.61,heart)
  glint(0,91-113*t,1.63,0,gold)
  stars(t,gold,10,189)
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
  for(const quality of [95,91,87,83]) {
    if(info.size<=500000) break
    info = await sharp(png).webp({quality,alphaQuality:100,smartSubsample:true,effort:5}).toFile(file)
  }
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
