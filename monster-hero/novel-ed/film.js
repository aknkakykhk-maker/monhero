/* 「Kanon」画面の合成。時刻はすべて原曲先頭からの秒。音・保存・ゲーム状態を扱わない。 */
(function (root) {
  'use strict';

  const PI = Math.PI;
  const TAU = PI * 2;
  const { min, max, abs, sin, cos, exp, pow } = Math;
  const clamp = (v, a = 0, b = 1) => max(a, min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const mod = (value, period) => ((value % period) + period) % period;
  const ease = (a, b, t) => {
    const f = clamp((t - a) / (b - a));
    return f * f * (3 - 2 * f);
  };
  const bell = x => exp(-x * x);
  const fade = (t, start, end, up, down) => ease(start, start + up, t) * ease(end, end - down, t);
  const active = (cue, t) => cue.start <= t && t < cue.end;
  const opacity = (cue, t) => fade(t, cue.start, cue.end, cue.fadeIn ?? 0.94, cue.fadeOut ?? 1.01);
  const random = (seed) => {
    let n = (seed + 18911) | 0;
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  function curve(keys, time) {
    for (let i = 1; i < keys.length; i++) {
      const [a, from] = keys[i - 1], [b, to] = keys[i];
      if (time <= b) return lerp(from, to, ease(a, b, time));
    }
    return keys[keys.length - 1][1];
  }
  function radial(ctx, x, y, w, h, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w, h);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  function linear(ctx, box, stops) {
    const g = ctx.createLinearGradient(...box);
    for (const [p, color] of stops) g.addColorStop(p, color);
    return g;
  }
  const defaultCanvas = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  function texture(factory, size, paint) {
    const c = factory(size, size);
    const ctx = c.getContext('2d');
    ctx.translate(size / 2, size / 2);
    ctx.scale(size / 600, size / 600);
    paint(ctx);
    return c;
  }
  function point(ctx, x, y, w, h, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(x, y - h);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x - w, y);
    ctx.closePath();
    ctx.fill();
  }
  function light(ctx, x, y, size, opacity) {
    if (opacity < .005) return;
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.translate(x, y);
    ctx.scale(size, size);
    radial(ctx, 0, 0, 33, 28, '#e88e3b71');
    radial(ctx, 0, 0, 80, 1.45, '#ffbf5d9e');
    radial(ctx, 0, 0, 1.25, 23, '#ffdf7ec7');
    point(ctx, 0, 0, 1.06, 14, '#ffeabe');
    point(ctx, 0, 0, 12, 1.03, '#ffeabe');
    point(ctx, 0, 0, 2.1, 2.7, '#fffce3');
    ctx.restore();
  }
  // 彫りのある金の目盛り。描き直すのは解像度を変えたときだけ。
  function makeRing(ctx) {
    const metal = linear(ctx, [-228, -178, 171, 229], [
      [0,'#664126'], [.09,'#f6ddad'], [.22,'#906040'], [.33,'#fde7ae'],
      [.47,'#935736'], [.63,'#bd8c57'], [.79,'#fff2c4'], [.91,'#aa683b'], [1,'#534332']
    ]);
    function arc(r, line, alpha, from = 0, to = TAU) {
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(0, 0, r, from, to);
      ctx.lineWidth = line;
      ctx.strokeStyle = metal;
      ctx.stroke();
    }
    arc(267, .5, .65); arc(261.8, 1.35, .58); arc(260, .5, 1);
    arc(254, .5, .75); arc(222, .71, .65); arc(219, .39, .58);
    arc(211, .65, .42); arc(155, .45, .36); arc(116, .44, .41);
    arc(282, .4, .49, -.41, 4.32); arc(277, .88, .47, 1.64, 5.92);
    for (let i = 0; i < 240; ++i) {
      const major = i % 20 === 0, middle = i % 4 === 0;
      ctx.save();
      ctx.rotate(TAU * i / 240);
      ctx.globalAlpha = major ? 1 : middle ? .81 : .5;
      ctx.fillStyle = metal;
      const t = major ? 1.65 : middle ? 1 : .56;
      ctx.fillRect(-t / 2, -253, t, major ? 24 : middle ? 14 : 5.5);
      if (middle) {
        point(ctx, 0, -215, major ? 2.3 : .94, major ? 6.6 : 1.48, '#ffda8a');
        ctx.fillRect(-.51, -259, 1.02, 2.9);
      }
      if (major) {
        point(ctx, 0, -252, 3.4, 8.4, '#f8cc82');
        point(ctx, 0, -252, 1.7, 4.2, '#563e23');
        point(ctx, 0, -271, 2.45, 5.6, '#ffecb2');
        ctx.globalAlpha = .67;
        ctx.strokeStyle = '#cca465';
        ctx.lineWidth = .68;
        for (const s of [-1,1]) {
          ctx.beginPath();
          ctx.moveTo(s * 39, -251);
          ctx.bezierCurveTo(s * 9, -255, s * 13, -229, s * 2, -226);
          ctx.stroke();
        }
        arc(197, .58, .61, -1.75, -1.39);
        for (let n = 0; n < 4; n++) point(ctx, 0, -203 + n * 5, .91, 1.48, '#ffce92');
      }
      ctx.restore();
    }
    for (let i = 0; i < 1100; ++i) {
      const a = random(i) * TAU;
      const r = 262 + pow(random(i + 800) - .5, 3) * 218;
      ctx.globalAlpha = random(i + 3003) * .61;
      const q = .46 + random(i + 101) * 1.07;
      ctx.fillStyle = '#ffcc79';
      ctx.fillRect(r * sin(a), -r * cos(a), q, q);
    }
  }
  function hand(ctx, angle, length) {
    ctx.save();
    ctx.rotate(angle);
    ctx.scale(length / 242, length / 242);
    ctx.strokeStyle = '#ebbd79';
    ctx.lineWidth = 1.18;
    ctx.beginPath();
    ctx.moveTo(0, 25); ctx.lineTo(0, -153);
    ctx.bezierCurveTo(-11,-170,-9,-185,0,-203);
    ctx.bezierCurveTo(9,-185,11,-170,0,-153);
    ctx.moveTo(0,-203); ctx.lineTo(0,-231);
    ctx.stroke();
    point(ctx, 0, -218, 3.2, 24, '#ffd289');
    point(ctx, 0, -176, 3.3, 12.6, '#ffe6a9');
    point(ctx, 0, 26, 3.5, 11, '#eab76b');
    ctx.restore();
  }
  function layer(ctx, img, x, y, w, h = w) {
    ctx.drawImage(img, x - w * .5, y - h * .5, w, h);
  }
  class Picture {
    constructor(canvas, script, options = {}) {
      this.data = script;
      this.factory = options.factory || defaultCanvas;
      this.images = options.images || new Map();
      this.letters = new Map();
      this.toolStrips = new Map();
      this.lead = options.lead === 'sorashido' ? 'sorashido' : 'atsu';
      this.shots = script.memories.filter(s => !s.lead || s.lead === this.lead);
      this.ring = texture(this.factory, 1280, makeRing);
      this.mist = texture(this.factory, 96, ctx => radial(ctx, 0, 0, 300, 300, '#ffde91'));
      this.flake = texture(this.factory, 48, ctx => radial(ctx, 0, 0, 300, 300, '#e0f0ff'));
      this.snow = Array.from({length: 512}, (_, i) => {
        const r = j => random(i * 32 + j);
        return {x:r(1),y:r(2),speed:r(3),phase:TAU*r(4),depth:r(5),shine:r(6),wave:r(7)};
      });
      this.setCanvas(canvas);
    }
    setCanvas(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', {alpha:false});
      const vertical = canvas.height > canvas.width;
      if (this.vertical !== vertical) this.clearTools();
      this.vertical = vertical;
      this.mode = this.vertical ? 'portrait' : 'landscape';
      [this.w,this.h] = this.data.base[this.mode];
      this.sx = canvas.width / this.w;
      this.sy = canvas.height / this.h;
      if (this.off) this.off.width = this.off.height = 1;
      this.off = this.factory(canvas.width, canvas.height);
      this.art = this.off.getContext('2d');
      this.art.setTransform(this.sx, 0, 0, this.sy, 0, 0);
      this.art.imageSmoothingQuality = 'medium';
      this.letters.clear();
    }
    // 終わったら、下書きに使った幕を手放す(iPhone は、大きさを残すとしばらく覚えたままになる)
    release() {
      for (const word of this.letters.values()) if (word.canvas) word.canvas.width = word.canvas.height = 1;
      this.letters.clear();
      this.clearTools();
      for (const sheet of [this.ring, this.mist, this.flake, this.off]) sheet.width = sheet.height = 1;
    }
    required(t, ahead = 0, includePast = 0) {
      const wanted = new Set(['night','amber']);
      for (const cue of this.shots) {
        if (cue.end < t - includePast || cue.start > t + ahead) continue;
        wanted.add(cue.background);
        cue.actors.forEach(a => wanted.add(a.art));
      }
      const end = this.data.epilogue;
      if (t + ahead >= end.start && t - includePast <= end.end) wanted.add(end.art);
      if (t + ahead >= this.data.title.start) wanted.add(this.data.title[this.mode]);
      return wanted;
    }
    sky(t, warmth) {
      const {ctx:c, w, h, images} = this;
      c.fillStyle = '#020716';
      c.fillRect(0, 0, w, h);
      c.save();
      const size = 994 + 58 * cos(.039 * t);
      const dx = .5 + .47 * sin(.026 * t - 1.7);
      const dy = .5 + .48 * cos(.0304 * t);
      const dark = images.get('night'), gold = images.get('amber');
      c.globalAlpha = .71 - .38 * warmth;
      if (dark) c.drawImage(dark, -(size-w)*dx, -(size-h)*dy, size, size);
      if (gold && warmth > .001) {
        c.globalAlpha = warmth;
        c.drawImage(gold, -(size-w)*(1-dx), -(size-h)*(1-dy), size,size);
      }
      c.globalAlpha = 1;
      radial(c, w*.49, h*.53, w*.64, h*.62, '#000310ab');
      const drift = 12 * sin(.083 * t);
      for (let i=0; i<355; ++i) {
        const p=this.snow[i];
        const x = mod(p.x*(w+26)+drift*p.depth - .6*t*p.wave,w+26)-13;
        const y = mod(p.y*(h+26)+cos(p.phase+t*.043)*9 + .59*t*p.depth,h+26)-13;
        const b = p.shine * (.62 + .33 * sin(.94*t+p.phase));
        if (b < .08) continue;
        const k = .38 + p.depth*.84;
        c.globalAlpha = b*.75;
        c.fillStyle = p.wave < .2 + warmth*.41 ? '#ffcd84' : '#c6e7ff';
        c.fillRect(x, y, k, k);
        if (p.depth>.913 && p.wave>.68) layer(c,this.flake,x,y,5.4);
      }
      c.restore();
    }
    dial(t) {
      const {ctx:c, w, h, vertical} = this;
      for (const params of this.data.atmosphere.dials) {
        const [a,b,lx,ly,lr,px,py,pr,opacity,origin,sweep] = params;
        if (t<=a || t>=b) continue;
        const u = (t-a)/(b-a);
        const power = fade(t,a,b,3.6,3.20) * opacity;
        const r = (vertical?pr:lr) * (1.025-.113*u);
        const x=(vertical?px:lx)*w+8*sin(PI*u);
        const y=(vertical?py:ly)*h+8*cos(PI*u);
        const rot=origin+sweep*u;
        c.save();
        c.translate(x,y);
        c.rotate(rot);
        c.globalAlpha = .60*power;
        const size=600*r/262;
        layer(c,this.ring,0,0,size);
        const quiet = a>209 || a===0;
        if (!quiet) {
          c.globalAlpha = .48*power;
          const minute = a === 79.24 ? lerp(-TAU*13/60,0,ease(91.28,97.62,t)) : TAU*mod(t-52,92)/92;
          hand(c,minute,r*.946);
          hand(c,minute/12,r*.493);
          radial(c,0,0,11,11,'#ffc458');
          point(c,0,0,2.8,3.4,'#fff3cf');
        }
        c.globalAlpha=1;
        const g = (a===79.24 ? -.32 : .75) - rot + (u-.5)*.87;
        for (let j=0;j<3;j++) {
          const phi=g+j*TAU/3, mag=j===0 ? 1 : .58;
          light(c,r*sin(phi),-r*cos(phi),mag*(.78+.21*sin(t*1.36)),.93*power);
        }
        c.restore();
      }
    }
    particles(c, t, kind, strength = 1, warmth = 0) {
      if (strength <= .001) return;
      const {w,h} = this;
      const storm=kind==='blizzard', mote=kind==='indoor', up=kind==='up';
      const count=storm ? 472 : mote ? 67 : up ? 116 : 147;
      c.save();
      for (let i=0; i<count; i++){
        const p=this.snow[i+(storm ? 0 : 187)];
        const z=.23 + 2.29*pow(p.depth,3);
        const turns=t*(.42+p.wave*.61)+p.phase;
        const drag=storm ? -131*t + 6*sin(t*.65) : (mote ? 3 : -12)*t + 14*sin(turns);
        const fall=storm ? 105 : mote ? -9.2 : 26;
        let x=mod(p.x*(w+124)+z*drag*(.54+p.speed),w+124)-62;
        let y=mod(p.y*(h+124)+z*fall*t*(.64+p.speed)+14*sin(turns*1.2),h+124)-62;
        let size=(.54 + 1.13*z + pow(z/2.52,6)*6.6) * (storm ? 1.05 : 1.2);
        const gold=mote || up || p.shine < warmth*.86;
        let alpha=(.12+.56*p.wave) * (.68+.31*sin(1.5*turns+p.phase));
        if (up) {
          x=mod(p.x*(w+200) + 15*t*(p.depth+.6),w+200)-100;
          y=h*(.695-.294*x/w+.143*sin(4*x/w+t*.146)) + 63*(p.y-.5)*(1.04+sin(p.speed*t*.26)) - 26*z;
          alpha*=.72*abs(2*x/w-1)*(.71+.28*sin(t*1.55+p.phase));
          size*=.72;
        }
        if (x < -size*2 || x>w+size*2 || y< -size*2 || y>h+size*2) continue;
        c.globalAlpha=clamp(alpha*strength*(z>1.8?.63:1));
        if (storm) {
          c.save();
          c.translate(x,y);
          c.rotate(.823+.15*sin(turns));
          layer(c,this.flake,0,0,size,size+5.2*z);
          c.restore();
        } else {
          layer(c,gold?this.mist:this.flake,x,y,size);
          if (p.speed > .85 && z>1.24) {
            c.globalAlpha*=.27;
            layer(c,gold?this.mist:this.flake,x,y,size*5);
          }
        }
      }
      c.restore();
    }
    memory(shot,t) {
      const {ctx:c, art:g, w, h, vertical:v, images} = this;
      const bg = images.get(shot.background);
      if (!bg) return;
      const f=opacity(shot,t), u=clamp((t-shot.start)/(shot.end-shot.start));
      const d=.47*u+.53*ease(0,1,u);
      const [z0,z1,x0,x1,y0,y1]=shot.camera;
      const full=shot.framing!=='left';
      const isGroup=shot.framing==='print';
      const lightMode=shot.light;
      const shift=lightMode==='solve' ? 1-pow(1-u,4) : d;
      const sw=v?w:(full?w:539);
      const sh=v?(full&&!isGroup ? 677:494):h;
      const width=bg.width, height=bg.height;
      const zoom=lerp(z0,z1,shift)*max(sw/width,sh/height);
      const bw=width*zoom, bh=height*zoom;
      const x=clamp(sw*.5-bw*lerp(x0,x1,shift),sw-bw,0);
      const y=clamp(sh*.5-bh*lerp(y0,y1,shift),sh-bh,0);
      const fire=.95+.04*sin(10*t)+.027*cos(t*15)+.03*cos(t*7.7);
      const evening=lightMode==='absence'||lightMode==='quiet'||lightMode==='attic';
      const bright=lightMode==='sun'||lightMode==='print'||lightMode==='memory';
      const subtle=shot.id==='dawn' || shot.id==='road';
      g.clearRect(0,0,w,h);
      g.save();
      g.fillStyle='#040a15';
      g.fillRect(0,0,w,h);
      g.drawImage(bg,x,y,bw,bh);
      if (!v && !full && x+bw<w) {
        // 絵の端を反射で延長。暗くぼかす部分に絵の境目を作らない。
        g.save();
        g.translate(2*(x+bw)-.45,0);
        g.scale(-1,1);
        g.drawImage(bg,x,y,bw,bh);
        g.restore();
      }
      if (v && y+bh<h) {
        g.save();
        g.translate(0,2*(y+bh)-.5);
        g.scale(1,-1);
        g.drawImage(bg,x,y,bw,bh);
        g.restore();
      }
      g.fillStyle=evening?'#05102789':bright?'#18132150':subtle?'#07143091':'#03091545';
      g.fillRect(0,0,w,h);
      if (shot.background==='hall_night') {
        radial(g,x+.339*bw,y+.614*bh,153,135,'rgba(255,112,16,'+fire*.33+')');
        radial(g,x+.341*bw,y+.631*bh,34,41,'rgba(255,211,80,'+fire*.25+')');
      }
      if (shot.background==='backdoor') {
        radial(g,x+.675*bw,y+.395*bh,sw*.25,sh*.38,'rgba(255,183,70,'+fire*.36+')');
      }
      if (shot.weather==='blizzard' || shot.weather==='snow') {
        this.particles(g,t,shot.weather,.64);
      }
      if (lightMode==='table') {
        radial(g,sw*.47,sh*.61,sw*.61,sh*.45,'#eda4485c');
      }
      if (lightMode==='dawn') {
        const a=shot.id==='road'?x+.49*bw:x+.56*bw;
        const b=shot.id==='road'?y+.465*bh:y+.602*bh;
        radial(g,a,b,sw*.35,sh*.31,'#ffdf927a');
        light(g,a,b,1.22,.26+.4*sin(PI*d));
      }
      if (lightMode==='tunnel') radial(g,x+.51*bw,y+.32*bh,sw*.25,sh*.47,'#ffb56351');
      if (lightMode==='solve') {
        radial(g,sw*.52,sh*.29,sw*.57,sh*.65,'#efac5670');
        radial(g,sw*.47,sh*.52,sw*.71,sh*.23,'#ffe7ab3d');
      }
      const actors = v && shot.portraitOrder ? shot.portraitOrder.map(i => shot.actors[i]) : shot.actors;
      for (const original of actors) {
        const actor = v && original.portrait ? { ...original, ...original.portrait } : original;
        const img=images.get(actor.art);
        if (!img) continue;
        const elapsed = t-shot.start-actor.enter;
        if (elapsed<0) continue;
        const alpha=actor.enter>0 ? ease(0,.96,elapsed) : 1;
        const factor=lightMode==='solve' ? .752+.262*shift : 1+.083*(shift-.5);
        const size=actor.h*sh*factor;
        const face=actor.art.startsWith('dra_');
        const aw=size*img.width/img.height;
        const posX=sw*(actor.x+actor.drift*(shift-.5));
        const posY=sh*actor.y+(1-factor)*sh*(face?.29:.17)-1.4*sin(t*1.6+actor.x);
        const mirror=lightMode==='glass';
        g.save();
        g.globalAlpha=alpha;
        if (!mirror && !isGroup) {
          radial(g,posX+10,posY+size*.3,aw*.689,sh*.72,'#0a0511ac');
          if (bright) radial(g,posX-16,posY+size*.1,aw*.556,sh*.44,'#ffdd9b4b');
        }
        if (mirror) {
          // 手を窓の外に置く。影はゲームの透過画像から取る。
          g.globalAlpha=alpha*.77;
        }
        g.drawImage(img,posX-aw*.5,posY,aw,size);
        g.restore();
      }
      if (lightMode==='glass') {
        g.fillStyle=linear(g,[0,0,0,sh],[[0,'#06101bd6'],[.42,'#0a264374'],[.89,'#040716f3']]);
        g.fillRect(0,0,w,h);
        this.particles(g,t,'blizzard',.78);
        radial(g,sw*.33,sh*.31,sw*.31,sh*.41,'#99caff3b');
      } else if (lightMode==='mirror') {
        g.fillStyle=linear(g,[0,sh,sw,0],[[0,'#12132e00'],[.34,'#10122200'],[.49,'#ffeaac16'],[.5,'#ffeaac04'],[1,'#12133200']]);
        g.fillRect(0,0,w,h);
      }
      if (shot.weather==='light') this.particles(g,t,'snow',.54);
      else if (!shot.weather) this.particles(g,t,'indoor',.8);
      if (lightMode==='attic') {
        radial(g,x+.495*bw,y+.292*bh,sw*.2,sh*.59,'#86caff5b');
      }
      if (lightMode==='memory'||lightMode==='home') {
        radial(g,sw*.15,sh*.42,sw*.31,sh*.72,'#ffb6544b');
      }
      // 上映面と夜空の境をなじませる。字幕はこの後に別々に合成。
      const low=lightMode==='absence' ? .45 : .65;
      g.fillStyle=linear(g,[0,0,0,sh],[[0,'#02041820'],[.22,'#02041400'],[low,'#03091600'],[.96,'#01061798'],[1,'#020916b9']]);
      g.fillRect(0,0,w,h);
      g.globalCompositeOperation='destination-in';
      if (v) {
        g.fillStyle=linear(g,[0,0,0,sh],[[0,'#000'],[.611,'#000'],[.769,'#000c'],[.945,'#0002'],[1,'#0000']]);
        g.fillRect(0,0,w,h);
      } else if (!full) {
        g.fillStyle=linear(g,[0,0,w,0],[[0,'#000'],[.357,'#000'],[.499,'#000e'],[.618,'#0007'],[.739,'#0001'],[.817,'#0000']]);
        g.fillRect(0,0,w,h);
      }
      g.restore();
      c.save();
      c.globalAlpha=f*(shot.id==='dawn'?.47:1);
      c.drawImage(this.off,0,0,w,h);
      c.restore();
      if (shot.flash) {
        c.save();
        c.globalAlpha=bell((t-shot.flash)/.132)*.79;
        c.fillStyle='#fffbeb';
        c.fillRect(0,0,w,h);
        c.restore();
      }
    }
    climax(t, frame) {
      if (!frame) return;
      const {w,h,ctx:c,art:g,vertical} = this;
      const cue = this.data.climax;
      const local = t-cue.start;
      c.save();
      c.globalAlpha = opacity(cue,t);
      if (!vertical) c.drawImage(frame,0,0,w,h);
      else {
        // ねじから遠景、足跡から背中、頬から目。縦はカットごとに視点を動かす。
        const focus = local < 5.28 ? lerp(.215,.707,ease(1.38,4.90,local))
          : local < 12.76 ? lerp(.584,.626,ease(5.28,12.76,local))
          : lerp(.649,.611,ease(14.20,19,local));
        const height = local < 5.28 ? 444 : local < 12.76 ? 577 : 506;
        const width = height * cue.width / cue.height;
        const top = (h-height)*.418;
        const x = clamp(w*.5 - width*focus,w-width,0);
        g.clearRect(0,0,w,h);
        g.save();
        g.drawImage(frame,x,top,width,height);
        g.globalCompositeOperation='destination-in';
        g.fillStyle=linear(g,[0,top,0,top+height],[[0,'#0000'],[.055,'#0006'],[.185,'#000'],[.766,'#000'],[.937,'#0005'],[1,'#0000']]);
        g.fillRect(0,top-1,w,height+2);
        g.restore();
        c.drawImage(this.off,0,0,w,h);
        this.particles(c,t,'snow',.56);
      }
      c.restore();
    }
    // 絵コンテBの二つの席。手袋と懐中時計は縦でも同じ画面の中に残す。
    epilogue(t) {
      const {ctx:c, art:g, w, h, vertical:v, data:{epilogue:cue}}=this;
      const image=this.images.get(cue.art);
      if (!image) return;
      const u=(t-cue.start)/(cue.end-cue.start);
      const width=w*lerp(...cue.zoom,ease(0,1,u));
      const height=width*image.height/image.width;
      const x=(w-width)/2;
      const y=v?h*.362-height*.5+7-14*u:(h-height)*.47;
      g.clearRect(0,0,w,h);
      g.save();
      g.drawImage(image,x,y,width,height);
      // 陶器の縁から立つ湯気に、窓から射す光が通る。
      g.translate(x,y);
      g.scale(width/844,height/390);
      const seconds=t-cue.start;
      g.globalCompositeOperation='screen';
      for (let i=0;i<2;i++) {
        const source=i===0?374:503;
        for (let k=0;k<33;k++) {
          const a=mod(k/33+seconds*.29+i*.46,1);
          const curl=sin(a*8.3-4.2*seconds+i*2.9);
          const dx=source+(13+8*a)*curl + 6*sin(a*9+1.22*seconds);
          g.globalAlpha=.064*sin(PI*a);
          layer(g,this.mist,dx,229-116*a,11+34*a,23+9*a);
        }
      }
      g.globalAlpha=1;
      radial(g,445,61,340,295,'#ffcb6256');
      light(g,200,279,.84,.74*bell((u-.38)/.091));
      g.restore();
      g.save();
      g.globalCompositeOperation='destination-in';
      const stops=v
        ? [[0,'#0000'],[.08,'#0009'],[.27,'#000'],[.815,'#000'],[1,'#0000']]
        : [[0,'#0006'],[.26,'#0005'],[.51,'#0008'],[.684,'#000f'],[.89,'#000f'],[1,'#0009']];
      g.fillStyle=linear(g,[0,y,0,y+height],stops);
      g.fillRect(0,0,w,h);
      g.restore();
      c.save();
      c.globalAlpha=opacity(cue,t);
      c.drawImage(this.off,0,0,w,h);
      c.restore();
    }
    // 本編と試写で同じ字送り・ルビ・縁のにじみを使う。字幕の原文は timeline.json に残す。
    caption(text, style, size, tracking) {
      const key=[text,style,size,tracking].join('|');
      if (this.letters.has(key)) return this.letters.get(key);
      const letters=[], readings=[];
      for (const part of text.matchAll(/\(([^)]+)\)|./gu)) {
        if (part[1]) readings.push({reading:part[1], at:letters.length-1});
        else letters.push(part[0]);
      }
      const regular=style==='speech'||style==='music';
      const font=(regular?'400 ':'700 ')+size+'px '+(regular?'KanonR':'KanonB')+', "Hiragino Mincho ProN", "Yu Mincho", serif';
      this.ctx.font=font;
      const positions=[];
      let cursor=0;
      for (const ch of letters) {
        let width=size;
        if (ch===' ') width=size*.36;
        else if (ch==='　') width=size*.70;
        else if (/^[ -~]$/.test(ch)) width=this.ctx.measureText(ch).width;
        if (/[。、]/.test(ch)) width=size*.71;
        positions.push(cursor+width/2);
        cursor+=width+tracking;
      }
      const ink=cursor-tracking;
      const isName=style==='name', isSong=style==='kanon', gold=style==='key'||isSong;
      const k=2.5;
      const canvas=this.factory(Math.ceil((ink+size*2.4)*k),Math.ceil((size*2.48+14)*k));
      const ctx=canvas.getContext('2d');
      ctx.translate(canvas.width/2, canvas.height/2);
      ctx.scale(k,k);
      ctx.textAlign='center';
      ctx.textBaseline='alphabetic';
      ctx.font=font;
      ctx.lineJoin='round';
      const baseline=size*.381;
      function pass(fill, shadow, blur, stroke) {
        ctx.fillStyle=fill; ctx.strokeStyle=stroke?'#051125':fill;
        ctx.shadowColor=shadow;
        ctx.shadowBlur=blur*k;
        for (let i=0;i<letters.length;i++) {
          const x=positions[i]-ink/2;
          if (stroke) {
            ctx.lineWidth=stroke;
            ctx.strokeText(letters[i],x,baseline);
          }
          ctx.fillText(letters[i],x,baseline);
        }
      }
      if (gold) {
        pass('#edb55e','#f5aa43b0',size*.26,0);
        pass(linear(ctx,[0,-size*.52,0,size*.51],[[0,'#ffe4a5'],[.33,'#fffced'],[.55,'#ffeabe'],[.86,'#eda352'],[1,'#ffca7e']]),'#41230f',1.5,0);
      } else if (isName) {
        pass('#f9d79e','#efae624b',6,0);
        pass(linear(ctx,[0,-size*.46,0,size*.57],[[0,'#ffdfaf'],[.52,'#fffcef'],[1,'#efd7b2']]),'#0a0c18',1.34,0);
      } else {
        const color=style==='label'?'#f4cc91':style==='lyric'?'#fffdf5':'#fff2d4';
        pass('#060813','#00030a',4.3,style==='lyric'?2.1:.73);
        pass(color,'#00030d',1.23,0);
      }
      for(const item of readings) {
        ctx.font='700 '+size*.45+'px KanonB, serif';
        ctx.shadowBlur=3*k;
        ctx.shadowColor='#050515';
        ctx.fillStyle='#fffdf4';
        ctx.lineWidth=1.14;
        ctx.strokeStyle='#070717';
        const x=positions[item.at]-ink/2;
        ctx.strokeText(item.reading,x,-size*.616);
        ctx.fillText(item.reading,x,-size*.616);
      }
      const label = {canvas, width:canvas.width/k, height:canvas.height/k, ink};
      if (this.letters.size >= 16) this.letters.delete(this.letters.keys().next().value);
      this.letters.set(key, label);
      return label;
    }
    line(text,style,x,y,size,space,maxWidth,alpha=1) {
      if (alpha < .003) return;
      const label = this.caption(text,style,size,space);
      const s=min(1,maxWidth/label.ink);
      const c=this.ctx;
      c.save();
      c.globalAlpha=clamp(alpha);
      layer(c,label.canvas,x,y,label.width*s,label.height*s);
      c.restore();
    }
    // 左右をまとめて一行の絵にする。名前・歌詞用の控えを追い出さず、今の章だけを持つ。
    clearTools() {
      for (const strip of this.toolStrips.values()) strip.width = strip.height = 1;
      this.toolStrips.clear();
      this.toolSection = null;
      this.toolRows = null;
      if (this.powered) this.powered.width = this.powered.height = 1;
      this.powered = null;
    }
    toolStrip(row) {
      if (this.toolStrips.has(row)) return this.toolStrips.get(row);
      const v=this.vertical, width=v?374:432;
      const strip=this.factory(width*2,72), c=strip.getContext('2d');
      c.translate(width,36);
      c.scale(2,2);
      c.textBaseline='alphabetic';
      c.shadowColor='#010513';
      c.shadowBlur=5;
      // 淡い文字を時計の針や雪から浮かせる。
      c.lineJoin='round';
      c.lineWidth=1.6;
      c.strokeStyle='#040a18c9';
      const ink=(text,x,y,maxWidth)=>{
        c.strokeText(text,x,y,maxWidth);
        c.fillText(text,x,y,maxWidth);
      };
      if (row.heading) {
        // 文字盤の目盛りに合わせて、見出しの両側に細い金線と菱形を置く。
        const size=v?18:19, space=5;
        c.font='700 '+size+'px KanonB, serif';
        c.fillStyle='#ffda95';
        const chars=Array.from(row.heading);
        const advances=chars.map(ch=>c.measureText(ch).width+space);
        let x=-(advances.reduce((a,b)=>a+b,0)-space)/2;
        chars.forEach((ch,i)=>{ ink(ch,x,size*.36,size); x+=advances[i]; });
        c.shadowBlur=0;
        const rule=x-space+15;
        for (const dir of [-1,1]) {
          c.save();
          c.scale(dir,1);
          c.fillStyle=linear(c,[rule,0,rule+65,0],[[0,'#efcd8f'],[1,'#efcd8f00']]);
          c.fillRect(rule,-.5,65,1);
          c.beginPath();
          c.moveTo(rule-4,0); c.lineTo(rule,-2.5);
          c.lineTo(rule+4,0); c.lineTo(rule,2.5);
          c.fill();
          c.restore();
        }
      } else {
        const size=v?17:18, seam=v?-36:-41, gap=v?9:13;
        c.font='700 '+size+'px KanonB, serif';
        c.textAlign='right';
        c.fillStyle='#f0cb98';
        ink(row.role,seam-gap,size*.35,width/2+seam-gap-6);
        c.textAlign='left';
        c.fillStyle='#fff4de';
        ink(row.tool,seam+gap,size*.35,width/2-seam-gap-6);
      }
      this.toolStrips.set(row,strip);
      return strip;
    }
    /* 道具のまとまり。横は2組を左右に並べ、縦は上下につなぐ。担当は1回だけ書き、道具だけが下へ続く。 */
    toolBlock(section) {
      const v=this.vertical, pitch=v?19:18.5, gap=v?6:5;
      // 担当と道具のいちばん長い字を測り、左右の余白が同じになる所に境目を置く
      const c=this.ctx, rows=[];
      c.save();
      c.font='700 '+(v?14.4:14)+'px KanonB, serif';
      const wide=list=>max(...list.map(text=>c.measureText(text).width));
      const stack=(columns,middles)=>columns.forEach((column,k)=>{
        const seam=middles[k]+(wide(column.map(r=>r.role))-wide(column.flatMap(r=>r.tools)))/2;
        let y=36;
        for (const {role,tools} of column) {
          tools.forEach((tool,i)=>{ rows.push({role:i?'':role,tool,y,seam}); y+=pitch; });
          y+=gap;
        }
      });
      if (v) stack([section.columns.flat()],[0]);
      else stack(section.columns,[-206,206]);
      c.restore();
      return rows;
    }
    blockStrip(row) {
      if (this.toolStrips.has(row)) return this.toolStrips.get(row);
      const v=this.vertical, size=v?14.4:14, left=v?150:130, right=v?224:240;
      const strip=this.factory((left+right)*2.5,60), c=strip.getContext('2d');
      c.scale(2.5,2.5);
      c.textBaseline='alphabetic';
      c.shadowColor='#010513';
      c.shadowBlur=4;
      c.lineJoin='round';
      c.lineWidth=1.3;
      c.strokeStyle='#040a18c9';
      c.font='700 '+size+'px KanonB, serif';
      const y=12+size*.35;
      for (const [text,align,x,color,room] of [[row.role,'right',left-7,'#dcb683',left-12],[row.tool,'left',left+7,'#f6ecd8',right-12]]) {
        if (!text) continue;
        c.textAlign=align;
        c.fillStyle=color;
        c.strokeText(text,x,y,room);
        c.fillText(text,x,y,room);
      }
      strip.offset=(right-left)/2;
      this.toolStrips.set(row,strip);
      return strip;
    }
    blockCredits(section,t) {
      const {vertical:v,ctx:c,data:{roll}}=this;
      if (!this.toolRows) this.toolRows=this.toolBlock(section);
      // 縦で歌詞が画面の中ほどに来る章は、歌詞の上だけを通す
      const above=v && section.layout==='side', [x,top,bottom]=above?[195,80,416]:roll.range[this.mode].center;
      const alpha=fade(t,section.start,section.end,1.08,1.15), base=(above?140:(top+bottom)/2)+(section.center-t)*roll.speed;
      // 縦は歌詞の手前まで空いているので、早めに浮かべてまとまりで見せる
      const low=above?bottom:v?690:318;
      const seen=y=>alpha*fade(y,top-(above?0:v?40:6),low,44,v?52:34);
      c.save();
      const head=seen(base);
      if (head>.003) {
        const strip=this.toolStrip(section);
        c.globalAlpha=head;
        layer(c,strip,x,base,strip.width/2,strip.height/2);
      }
      for (const row of this.toolRows) {
        const y=base+row.y, a=seen(y);
        if (a<.003) continue;
        const strip=this.blockStrip(row);
        c.globalAlpha=a;
        layer(c,strip,x+row.seam+strip.offset,y,strip.width/2.5,strip.height/2.5);
      }
      c.restore();
    }
    // 架空の道具の印。金の線だけで描く(1辺 100 の中)
    markArt(c,kind) {
      const line=(...p)=>{ c.beginPath(); p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y)); c.stroke(); };
      const ring=(x,y,r,a=0,b=TAU)=>{ c.beginPath(); c.arc(x,y,r,a,b); c.stroke(); };
      if (kind==='bell') {
        ring(0,-37,5);
        c.beginPath();
        c.moveTo(-34,24); c.bezierCurveTo(-22,12,-25,-4,-21,-15); c.bezierCurveTo(-17,-28,-8,-32,0,-32);
        c.bezierCurveTo(8,-32,17,-28,21,-15); c.bezierCurveTo(25,-4,22,12,34,24); c.closePath(); c.stroke();
        line([-26,16],[26,16]); ring(0,31,6.5,-.5,PI+.5);
        for (const d of [-1,1]) { ring(0,-2,42,d>0?-.5:PI-.38,d>0?.38:PI+.5); }
      } else if (kind==='box') {
        // 櫛の歯と、ピンの並ぶ筒
        c.strokeRect(-39,-2,78,34); line([-39,7],[39,7]);
        for (let i=0;i<9;i++) line([-28+i*7,13],[-28+i*7,17+((i*5)%9)]);
        line([-39,-2],[-30,-34],[30,-34],[39,-2]);
        ring(0,-17,3.4); line([3.4,-17],[3.4,-29],[10,-26]);
        line([39,17],[47,17],[47,9]); ring(47,6,3);
      } else if (kind==='mirror') {
        // 向かい合う鏡の中へ、枠が小さく続く
        for (let i=0;i<5;i++) { const k=pow(.68,i), w=36*k, h=40*k;
          c.beginPath(); c.moveTo(-w,h); c.lineTo(-w,-h*.42); c.quadraticCurveTo(-w,-h,0,-h); c.quadraticCurveTo(w,-h,w,-h*.42); c.lineTo(w,h); c.closePath(); c.stroke(); }
        for (const d of [-1,1]) line([d*36,40],[d*7.7,8.6]);
      } else if (kind==='snow') {
        for (let i=0;i<6;i++) { c.save(); c.rotate(i*PI/3);
          line([0,-7],[0,-41]); line([-10,-37],[0,-27],[10,-37]); line([-7.5,-24],[0,-16.5],[7.5,-24]);
          line([0,-7],[6.06,-3.5]); c.restore(); }
      } else {
        // 持ち手に小さな札が入った鍵
        ring(0,-22,17); c.strokeRect(-7,-29,14,14); line([-3.5,-29],[-3.5,-24],[3.5,-24],[3.5,-29]);
        line([-3,-5],[-3,40],[3,40],[3,-5]); line([3,20],[15,20],[15,27],[3,27]); line([3,32],[11,32],[11,38],[3,38]);
      }
    }
    poweredSheet() {
      if (this.powered) return this.powered;
      const {data:{powered:d},vertical:v,w,h}=this;
      const sheet=this.factory(w*2,h*2), c=sheet.getContext('2d');
      c.scale(2,2);
      const say=(text,x,y,size,color,track=0,family='KanonB',weight=700)=>{
        c.font=weight+' '+size+'px '+family+', serif';
        c.fillStyle=color;
        c.textAlign='left';
        const chars=Array.from(text), wide=chars.map(ch=>c.measureText(ch).width+track);
        let at=x-(wide.reduce((a,b)=>a+b,0)-track)/2;
        chars.forEach((ch,i)=>{ c.fillText(ch,at,y); at+=wide[i]; });
      };
      const spots=v?[[78,300],[195,300],[312,300],[136,440],[254,440]]:[0,1,2,3,4].map(i=>[422+(i-2)*150,150]);
      say(d.label,w/2,v?226:76,v?15:15,'#e9c48c',2.2);
      c.lineCap=c.lineJoin='round';
      d.marks.forEach(({mark,lines},i)=>{
        const [x,y]=spots[i];
        c.save();
        c.translate(x,y);
        c.scale(.66,.66);
        c.strokeStyle=linear(c,[-40,-42,40,42],[[0,'#fbe6b4'],[.45,'#c98f52'],[.62,'#f6d79c'],[1,'#a8713f']]);
        c.lineWidth=2.2;
        this.markArt(c,mark);
        c.restore();
        lines.forEach((text,k)=>say(text,x,y+50+k*15,12,'#f6ecd8',1.1));
      });
      d.notes[this.mode].forEach((text,i)=>say(text,w/2,(v?556:264)+i*17,v?11.6:11.4,'#c6cddb',.2,'KanonR',400));
      return this.powered=sheet;
    }
    poweredBy(t) {
      const d=this.data.powered;
      if (!d || !active(d,t)) { if (this.powered) { this.powered.width=this.powered.height=1; this.powered=null; } return; }
      const {ctx:c,w,h}=this;
      c.save();
      c.globalAlpha=opacity(d,t);
      c.drawImage(this.poweredSheet(),0,0,w,h);
      c.restore();
    }
    toolCredits(t) {
      const {vertical:v, data:{roll}, ctx:c}=this;
      const section=roll.tools?.find(s=>active(s,t));
      if (this.toolSection && this.toolSection!==section) this.clearTools();
      if (!section) return;
      this.toolSection=section;
      if (section.columns) return this.blockCredits(section,t);
      // 名前と同じ基準点と速度。時計に寄せる章だけ、横は名前の左、縦は歌詞の上を通す。
      const [x,top,bottom]=section.layout==='side'
        ? (v?[195,100,411]:[249,51,321])
        : roll.range[this.mode].center;
      const alpha=fade(t,section.start,section.end,1.08,1.15);
      const mid=(top+bottom)/2;
      // 縦の中央は歌詞まで余白があるので、次の行を早めに浮かべる。
      const margin=v && section.layout==='center'?42:0;
      // 横は歌詞のふりがなの分も空ける。消える端だけを動かし、名前との間隔は保つ。
      const lower=v?bottom+margin:309;
      const draw=row=>{
        const y=mid+(row.center-t)*roll.speed;
        const a=alpha*fade(y,top-margin,lower,48+margin*.6,v?52+margin*.6:43);
        if (a<.003) return;
        const strip=this.toolStrip(row);
        c.globalAlpha=a;
        layer(c,strip,x,y,strip.width/2,strip.height/2);
      };
      c.save();
      draw(section);
      section.rows.forEach(draw);
      c.restore();
    }
    credits(t) {
      this.toolCredits(t);
      const {vertical:v, data:{roll}}=this;
      for (const {name,center,layout,group} of roll.names) {
        const [from,to]=roll.groups[group];
        if (t<from || t>=to) continue;
        const [x,y0,y1]=roll.range[this.mode][layout];
        const y=(y0+y1)/2+(center-t)*roll.speed;
        const edge=fade(y,y0,y1,54,58)*fade(t,from,to,1.18,1.21);
        if (edge<=0) continue;
        const lum=bell((y-(y0+y1)/2)/99);
        const size=(v?26.3:29.3)+(name==='きゅうこ'?4.7:0);
        if (lum>.04) {
          const g=this.ctx;
          g.save();
          g.globalAlpha=lum*.158*edge;
          layer(g,this.mist,x,y,194,64);
          g.restore();
        }
        this.line(name,'name',x,y,size,v?4.25:5.7,v?329:311,edge*(.813+.187*lum));
      }
    }
    speech(cue,t) {
      const {vertical:v}=this;
      const a=fade(t,cue.start,cue.end,.44,.43);
      if(!a)return;
      const hero=cue.style==='declaration';
      const gold=hero||cue.style==='welcome';
      const x=v?195:659;
      const y=(v ? 574 : 178) + 3.5 - 7*ease(cue.start,cue.end,t);
      const size=hero?(v?31:32):gold?30:v?23.2:22.7;
      const gap=size*1.69;
      for(let i=0;i<cue.lines.length;i++) {
        this.line(cue.lines[i],gold?'key':'speech',x,y+(i-(cue.lines.length-1)/2)*gap,size,hero?1.5:1.27,v?330:317,a);
      }
      if (hero) light(this.ctx,x+87,y-12,.81,a*.83*bell((t-cue.start-.95)/.55));
    }
    lyric(t) {
      const {vertical:v,w}=this;
      const row=this.data.lyrics.find(cue=>active(cue,t));
      if (!row)return;
      // 同じ歌詞の途中で文字の位置を動かさない。場面の境界をまたぐ行も固定。
      const x=v?w*.5:row.position==='center'?422:258;
      const y=v?(row.position==='side'?466:730):350;
      const alpha=fade(t,row.start,row.end,.24,.20);
      const visible=row.text.replace(/\([^)]+\)/g,'');
      let lines=[row.text];
      if (v && visible.length>=14 && row.breakAt) {
        const split=row.breakAt;
        let rest=split, pos=0;
        for (const ch of row.text.matchAll(/\([^)]+\)|./gu)) {
          if (rest<=0 && ch[0][0]!=='(')break;
          pos+=ch[0].length;
          if(ch[0][0]!=='(')rest--;
        }
        lines=[row.text.slice(0,pos).trim(),row.text.slice(pos).trim()];
      }
      for (let i=0;i<lines.length;i++) {
        this.line(lines[i],'lyric',x,y+(i-(lines.length-1)/2)*33.6,v?19.0:19.6,1.08,v?344:463,alpha);
      }
    }
    music(t, row) {
      const {w,h,vertical:v}=this;
      const a=opacity(row,t);
      const y=h*.5+7-14*ease(row.start,row.end,t);
      const song=row.label==='主題歌', multi=row.lines.length>1;
      this.line(row.label,'label',w*.5,y-(multi?96:song?43:34),14.4,4.6,172,a);
      row.lines.forEach((s,i)=>{
        this.line(s,song?'kanon':'music',w*.5,y+(multi?-39+i*41:16),song?55:multi?18.2:21.4,song?5:multi?.89:1.64,v?326:429,a);
      });
      if (song) light(this.ctx,w*.5-64,y-3,.64,a*.64*bell((t-row.start-2.09)/.74));
    }
    render(t, movieFrame = null) {
      const {ctx:c,w,h,vertical:v,data} = this;
      c.setTransform(this.sx,0,0,this.sy,0,0);
      c.globalAlpha=1;
      c.globalCompositeOperation='source-over';
      c.imageSmoothingEnabled=true;
      const warmth=curve(data.atmosphere.palette,t);
      const climax=active(data.climax,t);
      const heroFull=climax && !v && opacity(data.climax,t)>.99999 && movieFrame;
      const titleFull=t>=data.title.start+data.title.fadeIn && this.images.has(data.title[this.mode]);
      const shots=this.shots.filter(shot=>active(shot,t));
      if (!heroFull && !titleFull) {
        this.sky(t,warmth);
        this.dial(t);
        this.particles(c,t,'up',.82+.56*warmth,warmth);
        for (const shot of shots) this.memory(shot,t);
        this.particles(c,t,'snow',shots.length?.35:.69,warmth);
      }
      if (climax) this.climax(t,movieFrame);
      if (active(data.epilogue,t)) this.epilogue(t);
      this.credits(t);
      for (const shot of shots) for (const cue of shot.words) if (active(cue,t)) this.speech(cue,t);
      this.lyric(t);
      for (const row of data.music) if (active(row,t)) this.music(t,row);
      this.poweredBy(t);
      const d=data.dedication;
      if (active(d,t)) {
        const f=fade(t,d.start,d.end,1.04,1.13);
        const y=(v?531:145)+62-124*(t-d.start)/(d.end-d.start);
        const lines=v ? d.lines : [d.lines.join('')];
        lines.forEach((text,i)=>this.line(text,'speech',w*.5,y+(i-(lines.length-1)*.5)*37,20.2,2.28,v?345:658,f));
      }
      const title=data.title;
      if (t>=title.start) {
        const picture=this.images.get(title[this.mode]);
        if (picture) {
          c.save();
          c.globalAlpha=ease(title.start,title.start+title.fadeIn,t);
          c.drawImage(picture,0,0,w,h);
          c.restore();
        }
      }
      if (t<2.33 || t>title.end-title.fadeOut) {
        c.fillStyle='#000';
        c.globalAlpha=1-fade(t,0,title.end,2.33,title.fadeOut);
        c.fillRect(0,0,w,h);
        c.globalAlpha=1;
      }
    }
  }
  root.KanonPicture = Picture;
})(globalThis);
