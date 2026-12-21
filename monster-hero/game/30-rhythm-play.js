const RHYTHM_HAPTICS = (() => {
  let holder = null,
    built = false,
    toggled = false;
  const canVibrate = () => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  const iosSwitch = () => {
    if (built) return holder;
    built = true;
    if (typeof document === 'undefined' || !document.body) return null;
    try {
      const input = document.createElement('input');
      input.type = 'checkbox';
      if (!('switch' in input)) return null;
      input.setAttribute('switch', '');
      input.setAttribute('aria-hidden', 'true');
      input.tabIndex = -1;
      const label = document.createElement('label');
      label.setAttribute('aria-hidden', 'true');
      label.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
      label.appendChild(input);
      document.body.appendChild(label);
      holder = {
        label,
        input
      };
    } catch {
      holder = null;
    }
    return holder;
  };
  return {
    supported: () => canVibrate() || !!iosSwitch(),
    fallback: () => !canVibrate() && !!iosSwitch(),
    tap: (ms = 12) => {
      if (canVibrate()) {
        try {
          navigator.vibrate(ms);
        } catch {}
        return;
      }
      const entry = iosSwitch();
      if (!entry) return;
      try {
        toggled = !toggled;
        entry.input.checked = toggled;
        entry.label.click();
      } catch {}
    }
  };
})();
const RHYTHM_SIDE_CHEER_MS = 700;
const RHYTHM_HALO_KEYS = Object.freeze([['MISS', ''], ['BAD', ''], ['GOOD', ''], ['GREAT', ''], ['EXCELLENT', ''], ['MARVELOUS', ''], ['MARVELOUS', '1']]);
const rhythmParseDropShadows = filter => {
  const text = String(filter || '').trim();
  if (!text || text === 'none') return [];
  const list = [];
  const rest = text.replace(/drop-shadow\(((?:[^()]|\([^()]*\))*)\)/g, (_, body) => {
    const color = (body.match(/rgba?\([^)]*\)|#[0-9a-fA-F]{3,8}/) || ['rgb(0, 0, 0)'])[0];
    const nums = body.replace(color, '').match(/-?[\d.]+px/g) || [];
    list.push({
      color,
      x: parseFloat(nums[0]) || 0,
      y: parseFloat(nums[1]) || 0,
      blur: parseFloat(nums[2]) || 0
    });
    return '';
  }).trim();
  return rest ? null : list;
};
const rhythmBakeJudgmentHalos = async (textEl, maxScale = 2) => {
  const host = textEl && textEl.parentElement;
  if (!host || typeof document === 'undefined' || typeof window === 'undefined') return null;
  try {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
  } catch (e) {}
  const dpr = Math.min(Math.max(1, Number(maxScale) || 2), Math.max(1, Number(window.devicePixelRatio) || 1));
  const baked = [];
  const fail = () => {
    baked.forEach(item => URL.revokeObjectURL(item.url));
    return fail();
  };
  for (const [judgment, precise] of RHYTHM_HALO_KEYS) {
    const probe = document.createElement('b');
    probe.className = textEl.className;
    probe.setAttribute('data-rhythm-judgment-text', '');
    probe.dataset.judgment = judgment;
    if (precise) probe.dataset.judgmentPrecise = precise;
    probe.textContent = judgment;
    probe.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;transition:none;animation:none';
    host.appendChild(probe);
    const cs = getComputedStyle(probe);
    const shadows = rhythmParseDropShadows(cs.filter);
    const fs = parseFloat(cs.fontSize) || 26,
      ls = parseFloat(cs.letterSpacing) || 0;
    const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const range = document.createRange();
    range.selectNodeContents(probe);
    const domWidth = range.getBoundingClientRect().width;
    host.removeChild(probe);
    if (!shadows) return fail();
    if (shadows.length < 2) continue;
    const measure = document.createElement('canvas').getContext('2d');
    if (!measure) return fail();
    measure.font = font;
    const metrics = measure.measureText(judgment);
    const ascent = Number.isFinite(metrics.fontBoundingBoxAscent) ? metrics.fontBoundingBoxAscent : metrics.actualBoundingBoxAscent;
    const descent = Number.isFinite(metrics.fontBoundingBoxDescent) ? metrics.fontBoundingBoxDescent : metrics.actualBoundingBoxDescent;
    const runWidth = metrics.width + ls * judgment.length;
    if (!(Math.abs(runWidth - domWidth) <= 2) || !Number.isFinite(ascent) || !Number.isFinite(descent)) return fail();
    const sigma = Math.sqrt(shadows.reduce((sum, s) => sum + s.blur * s.blur, 0));
    const offset = shadows.reduce((max, s) => Math.max(max, Math.abs(s.x), Math.abs(s.y)), 0);
    const margin = Math.ceil(2.5 * sigma + offset + 2);
    const cssW = runWidth + margin * 2,
      cssH = fs + margin * 2,
      W = Math.ceil(cssW * dpr),
      H = Math.ceil(cssH * dpr);
    const make = () => {
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      return c;
    };
    const glyph = make(),
      gctx = glyph.getContext('2d');
    if (!gctx) return fail();
    gctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    gctx.font = font;
    gctx.textBaseline = 'alphabetic';
    gctx.fillStyle = '#000';
    const baseline = margin + (fs - (ascent + descent)) / 2 + ascent;
    for (let i = 0; i < judgment.length; i++) gctx.fillText(judgment[i], margin + measure.measureText(judgment.slice(0, i)).width + ls * i, baseline);
    const halo = make(),
      hctx = halo.getContext('2d'),
      source = make(),
      sctx = source.getContext('2d'),
      shadow = make(),
      shctx = shadow.getContext('2d');
    if (!hctx || !sctx || !shctx) return fail();
    sctx.drawImage(glyph, 0, 0);
    const far = W + H + 1000;
    for (const s of shadows) {
      shctx.clearRect(0, 0, W, H);
      shctx.shadowColor = s.color;
      shctx.shadowBlur = s.blur * 2 * dpr;
      shctx.shadowOffsetX = s.x * dpr + far;
      shctx.shadowOffsetY = s.y * dpr;
      shctx.drawImage(source, -far, 0);
      hctx.globalCompositeOperation = 'destination-over';
      hctx.drawImage(shadow, 0, 0);
      sctx.globalCompositeOperation = 'destination-over';
      sctx.drawImage(shadow, 0, 0);
    }
    const url = await new Promise(resolve => {
      try {
        halo.toBlob(blob => resolve(blob ? URL.createObjectURL(blob) : null), 'image/png');
      } catch (e) {
        resolve(null);
      }
    });
    if (!url) return fail();
    baked.push({
      judgment,
      precise,
      url,
      width: cssW / fs,
      height: cssH / fs
    });
  }
  return baked.length ? baked : null;
};
const RHYTHM_STAGE_BEAM_COLORS = Object.freeze(['rgba(103,232,249,.22)', 'rgba(232,121,249,.24)', 'rgba(251,191,36,.24)', 'rgba(255,255,255,.26)']);
const RHYTHM_STAGE_SPARKS = Object.freeze([{
  duration: 16000,
  opacity: .55,
  core: 1,
  mid: 2,
  end: 4,
  dots: [[8, 12], [27, 63], [41, 30], [58, 85], [73, 18], [88, 52], [15, 90], [64, 45]]
}, {
  duration: 9000,
  opacity: .7,
  core: 2,
  mid: 3,
  end: 5,
  dots: [[5, 40], [21, 8], [36, 77], [80, 33], [93, 70], [50, 58]]
}]);
const rhythmDrawStageBeam = (g, left, top, bw, bh, angleDeg, color, alpha = .75) => {
  g.save();
  g.translate(left + bw / 2, top);
  g.rotate(angleDeg * Math.PI / 180);
  g.translate(-bw / 2, 0);
  g.beginPath();
  g.moveTo(.44 * bw, 0);
  g.lineTo(.56 * bw, 0);
  g.lineTo(bw, bh);
  g.lineTo(0, bh);
  g.closePath();
  const grad = g.createLinearGradient(0, 0, 0, bh);
  grad.addColorStop(0, color);
  grad.addColorStop(.78, color.replace(/[\d.]+\)$/, '0)'));
  g.globalAlpha = alpha;
  g.fillStyle = grad;
  g.fill();
  g.restore();
};
const rhythmStageSparkSprite = (layer, scale) => {
  const r = layer.end,
    size = Math.ceil(r * 2 * scale) + 2,
    c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  if (!g) return c;
  const cx = size / 2,
    grad = g.createRadialGradient(cx, cx, 0, cx, cx, r * scale);
  grad.addColorStop(0, 'rgba(236,254,255,.95)');
  grad.addColorStop(layer.core / r, 'rgba(236,254,255,.95)');
  grad.addColorStop(layer.mid / r, 'rgba(103,232,249,.35)');
  grad.addColorStop(1, 'rgba(103,232,249,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
};
const RHYTHM_STAGE_GL_KEY = 'mh_rhythm_stage_gl_v1';
const rhythmStageGlPreference = () => {
  try {
    if (typeof localStorage === 'undefined') return '';
    const value = localStorage.getItem(RHYTHM_STAGE_GL_KEY);
    return value === 'css' || value === 'webgl' ? value : '';
  } catch {
    return '';
  }
};
const rhythmStageGlSetPreference = value => {
  const next = value === 'css' || value === 'webgl' ? value : '';
  try {
    if (typeof localStorage !== 'undefined') {
      if (next) localStorage.setItem(RHYTHM_STAGE_GL_KEY, next);else localStorage.removeItem(RHYTHM_STAGE_GL_KEY);
    }
  } catch {}
  return next;
};
const rhythmStageGlActive = webglNotes => {
  const pref = rhythmStageGlPreference();
  if (pref) return pref === 'webgl';
  return !!webglNotes;
};
const rhythmCubicBezier = (x1, y1, x2, y2) => {
  const at = (a, b, t) => ((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t * t + 3 * a * t;
  return x => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0,
      hi = 1,
      t = x;
    for (let i = 0; i < 20; i++) {
      const v = at(x1, x2, t);
      if (Math.abs(v - x) < 1e-5) break;
      if (v < x) lo = t;else hi = t;
      t = (lo + hi) / 2;
    }
    return at(y1, y2, t);
  };
};
const rhythmStageEaseInOut = rhythmCubicBezier(.42, 0, .58, 1),
  rhythmStageEaseOut = rhythmCubicBezier(0, 0, .58, 1);
const RHYTHM_STAGE_GL_DOTS = RHYTHM_STAGE_SPARKS.flatMap((layer, index) => layer.dots.map(([x, y]) => [x / 100, y / 100, index]));
const RHYTHM_STAGE_GL_BEAM_RGBA = RHYTHM_STAGE_BEAM_COLORS.map(color => (color.match(/[\d.]+/g) || []).map(Number));
const RHYTHM_STAGE_LIVE_PENS = Object.freeze([[[103, 232, 249], [244, 114, 182]], [[232, 121, 249], [34, 211, 238]], [[251, 191, 36], [244, 114, 182]], [[253, 224, 71], [167, 139, 250]]]);
const RHYTHM_STAGE_LIVE_LASERS = Object.freeze([{
  x: -.02,
  y: 1.02,
  base: -62,
  swing: 22
}, {
  x: 1.02,
  y: 1.02,
  base: -118,
  swing: 22
}, {
  x: .12,
  y: -.02,
  base: 70,
  swing: 26
}, {
  x: .88,
  y: -.02,
  base: 110,
  swing: 26
}]);
const RHYTHM_STAGE_LIVE_LASER_COLORS = Object.freeze([[34, 211, 238], [232, 121, 249], [251, 191, 36], [167, 139, 250], [74, 222, 128]]);
const RHYTHM_STAGE_GL_VS = 'attribute vec2 aPos;uniform vec2 uSize;varying vec2 vP;void main(){vP=vec2((aPos.x+1.)*.5*uSize.x,(1.-aPos.y)*.5*uSize.y);gl_Position=vec4(aPos,0.,1.);}';
const RHYTHM_STAGE_GL_FS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vP;
uniform vec2 uSize,uRes;uniform sampler2D uArt,uStatic;uniform float uArtA,uFx,uMode;
uniform vec4 uBeamL,uBeamR,uBeamC;uniform vec2 uBeamBox;
uniform float uLive,uPulse,uBeats,uPenKeep;uniform vec3 uPenA,uPenB;uniform vec4 uLas[4],uLasC[4];
vec4 over(vec4 c,vec4 s){return s+c*(1.-s.a);}
vec4 tint(vec3 rgb,float a){return vec4(rgb*a,a);}
float hash(float n){return fract(sin(n*127.1)*43758.5453);}
vec4 lasers(){vec4 s=vec4(0.);for(int i=0;i<4;i++){vec4 L=uLas[i],C=uLasC[i];if(C.a<.01)continue;vec2 v=vP-L.xy;float along=dot(v,L.zw);if(along<0.)continue;
  float perp=abs(v.x*L.w-v.y*L.z);if(perp*perp>480.)continue;float k=(exp(-perp*perp/1.4)*.9+exp(-perp*perp/40.)*.3)*C.a*exp(-along/(1.6*uSize.y));s+=vec4(C.rgb*k,k);}return s;}
// 観客のペンライト。道の両側に、奥(上)ほど小さく詰まった列で地平線まで並ぶ(道そのものはレーンが上に重なって隠す)。
// 列は奥から18本。画素ごとに近い2列・左右1つずつの席だけを見る。席ごとに高さ・明るさを散らし、拍に合わせて傾いて揺れ、拍の頭で明るくなる
vec4 pens(){
  float y=vP.y/uSize.y;if(y<.16)return vec4(0.);
  float fi=18.*pow((y-.16)/.84,1./1.5);vec4 s=vec4(0.);
  for(int k=0;k<2;k++){float row=floor(fi)+float(k),ry=.16+.84*pow(row/18.,1.5),sc=mix(.35,1.,ry),cell=26.*sc,r=7.*sc,by=ry*uSize.y,i=floor(vP.x/cell);
    for(int j=-1;j<=1;j++){float n=i+float(j)+row*37.,h=hash(n);if(hash(n*3.1)>uPenKeep)continue;
      float sw=sin(uBeats*3.14159+h*6.2832),cs=cos(sw*.35),sn=sin(sw*.35);
      vec2 q=vP-vec2((i+float(j)+.5)*cell+(h-.5)*cell*.5+sw*r*.8,by-r*1.5+(hash(n*7.7)-.5)*r*1.6);q=vec2(cs*q.x+sn*q.y,-sn*q.x+cs*q.y);q.y*=.38;float d=dot(q,q)/(r*r);if(d>9.)continue;
      float a=(exp(-d/.06)*.95+exp(-d/.7)*.3)*mix(.45,1.,sc)*(.55+.45*hash(n*9.1))*(.5+.5*uPulse);s+=vec4((hash(n*5.3)<.5?uPenA:uPenB)*a,a);}}
  return s;}
float beam(vec4 b){vec2 d=vP-b.zw;vec2 l=vec2(b.x*d.x+b.y*d.y,-b.y*d.x+b.x*d.y);
  float hw=mix(.06,.5,clamp(l.y/uBeamBox.y,0.,1.))*uBeamBox.x;
  return clamp(hw-abs(l.x)+.5,0.,1.)*clamp(l.y+.5,0.,1.)*clamp(1.-l.y/(.78*uBeamBox.y),0.,1.);}
// uMode … 0: 動かない部分(ジャケット・暗幕)を焼く / 1: 焼いた絵にサーチライト・レーザーを重ねる / 2: ペンライト(足し算で重ねる)
//         3: 拍の頭の色みだけ(ペンライトの無い画面の上の帯。pens() はそこで0を返すので、2 と同じ色になる)
void main(){
  if(uMode>2.5){gl_FragColor=vec4(uPenA*.05*uPulse,.05*uPulse);return;}
  if(uMode>1.5){gl_FragColor=pens()+vec4(uPenA*.05*uPulse,.05*uPulse);return;}
  if(uMode>.5){
    vec4 c=texture2D(uStatic,gl_FragCoord.xy/uRes);
    if(uFx>.5){
      float beamA=uBeamC.a*(1.+uLive*uPulse*.9);
      c=over(c,tint(uBeamC.rgb,min(1.,beamA*beam(uBeamL))));
      c=over(c,tint(uBeamC.rgb,min(1.,beamA*beam(uBeamR))));
      if(uLive>.5)c=min(c+lasers(),vec4(1.));
    }
    gl_FragColor=c;return;
  }
  vec4 c=vec4(0.);
  vec2 uv=(vP-vec2(-.12,-.08)*uSize)/(vec2(1.24,1.16)*uSize);
  vec4 art=texture2D(uArt,uv);c=art*uArtA;
  float y=vP.y/uSize.y;
  float lin=y<.12?mix(.62,.3,y/.12):y<.35?mix(.3,.05,(y-.12)/.23):y<.7?mix(.05,.2,(y-.35)/.35):mix(.2,.55,(y-.7)/.3);
  vec3 dark=vec3(3.,4.,11.)/255.;
  c=over(c,tint(dark,lin));
  float t=length((vP-vec2(.5,.45)*uSize)/(vec2(.7,.55)*uSize));
  float rad=t<.7?mix(.62,.18,t/.7):t<1.?mix(.18,0.,(t-.7)/.3):0.;
  c=over(c,tint(dark,rad));
  gl_FragColor=c;
}`;
const RHYTHM_STAGE_GL_SPARK_VS = 'attribute vec2 aPos;uniform vec2 uSize;uniform vec4 uDot;varying vec2 vL;void main(){vL=aPos*uDot.z;vec2 p=uDot.xy+vL;gl_Position=vec4(p.x/uSize.x*2.-1.,1.-p.y/uSize.y*2.,0.,1.);}';
const RHYTHM_STAGE_GL_SPARK_FS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vL;uniform vec4 uLayer;
vec4 spark(float r,float core,float mid,float end){
  vec4 a=vec4(vec3(236.,254.,255.)/255.*.95,.95),b=vec4(vec3(103.,232.,249.)/255.*.35,.35);
  if(r<=core)return a;if(r<=mid)return mix(a,b,(r-core)/(mid-core));if(r<end)return mix(b,vec4(0.),(r-mid)/(end-mid));return vec4(0.);}
void main(){gl_FragColor=spark(length(vL),uLayer.x,uLayer.y,uLayer.z)*uLayer.w;}`;
const rhythmCreateStageGL = canvas => {
  if (!canvas || typeof canvas.getContext !== 'function') return null;
  const attrs = {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: false
  };
  let gl = null;
  try {
    gl = canvas.getContext('webgl', attrs) || canvas.getContext('experimental-webgl', attrs);
  } catch (e) {
    gl = null;
  }
  if (!gl) return null;
  const shader = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const vs = shader(gl.VERTEX_SHADER, RHYTHM_STAGE_GL_VS),
    fs = shader(gl.FRAGMENT_SHADER, RHYTHM_STAGE_GL_FS);
  const svs = shader(gl.VERTEX_SHADER, RHYTHM_STAGE_GL_SPARK_VS),
    sfs = shader(gl.FRAGMENT_SHADER, RHYTHM_STAGE_GL_SPARK_FS);
  if (!vs || !fs || !svs || !sfs) return null;
  const link = (a, b) => {
    const p = gl.createProgram();
    gl.attachShader(p, a);
    gl.attachShader(p, b);
    gl.bindAttribLocation(p, 0, 'aPos');
    gl.linkProgram(p);
    return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
  };
  const prog = link(vs, fs),
    sparkProg = link(svs, sfs);
  if (!prog || !sparkProg) return null;
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  gl.disable(gl.BLEND);
  gl.disable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);
  const u = {};
  ['uSize', 'uRes', 'uArt', 'uStatic', 'uArtA', 'uFx', 'uMode', 'uBeamL', 'uBeamR', 'uBeamC', 'uBeamBox', 'uLive', 'uPulse', 'uBeats', 'uPenA', 'uPenB', 'uLas', 'uLasC', 'uPenKeep'].forEach(name => {
    u[name] = gl.getUniformLocation(prog, name);
  });
  gl.uniform1i(u.uArt, 0);
  gl.uniform1i(u.uStatic, 1);
  const su = {};
  ['uSize', 'uDot', 'uLayer'].forEach(name => {
    su[name] = gl.getUniformLocation(sparkProg, name);
  });
  const staticTex = gl.createTexture(),
    fbo = gl.createFramebuffer();
  let staticKey = '',
    artVersion = 0;
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, staticTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.activeTexture(gl.TEXTURE0);
  const lasers = new Float32Array(16),
    laserColors = new Float32Array(16);
  const gpuTimer = typeof rhythmCreateGpuTimer === 'function' ? rhythmCreateGpuTimer(gl, 'stage') : null;
  return {
    setArt(source) {
      try {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        artVersion++;
        return true;
      } catch (e) {
        return false;
      }
    },
    draw(options) {
      if (gl.isContextLost()) return;
      if (gpuTimer) gpuTimer.begin();
      try {
        this.drawFrame(options);
      } finally {
        if (gpuTimer) gpuTimer.end();
      }
    },
    drawFrame({
      w,
      h,
      scale,
      timeMs,
      artA,
      fx,
      tier,
      live = null,
      beam = true,
      sparks = 'MANY',
      laser = true,
      pens = 'MANY'
    }) {
      const pw = Math.max(1, Math.round(w * scale)),
        ph = Math.max(1, Math.round(h * scale));
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      gl.viewport(0, 0, pw, ph);
      gl.useProgram(prog);
      gl.disable(gl.BLEND);
      gl.uniform2f(u.uSize, w, h);
      gl.uniform2f(u.uRes, pw, ph);
      gl.uniform1f(u.uArtA, artA);
      gl.uniform1f(u.uFx, fx ? 1 : 0);
      const key = `${pw}x${ph}|${artA.toFixed(3)}|${artVersion}`;
      if (key !== staticKey) {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, staticTex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, pw, ph, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.bindTexture(gl.TEXTURE_2D, null);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, staticTex, 0);
        gl.uniform1f(u.uMode, 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        staticKey = key;
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, staticTex);
        gl.activeTexture(gl.TEXTURE0);
      }
      gl.uniform1f(u.uMode, 1);
      if (fx) {
        const bw = .38 * w,
          bh = 1.35 * h,
          top = -.12 * h;
        const swing = offset => {
          const p = (timeMs + offset) / 7000 % 2;
          return rhythmStageEaseInOut(p > 1 ? 2 - p : p);
        };
        const put = (loc, deg, cx) => {
          const a = deg * Math.PI / 180;
          gl.uniform4f(loc, Math.cos(a), Math.sin(a), cx, top);
        };
        put(u.uBeamL, -22 + 28 * swing(0), -.1 * w + bw / 2);
        put(u.uBeamR, 22 - 28 * swing(3500), w + .1 * w - bw / 2);
        const rgba = RHYTHM_STAGE_GL_BEAM_RGBA[tier] || RHYTHM_STAGE_GL_BEAM_RGBA[0];
        gl.uniform4f(u.uBeamC, rgba[0] / 255, rgba[1] / 255, rgba[2] / 255, beam ? (rgba[3] || 0) * .75 : 0);
        gl.uniform2f(u.uBeamBox, bw, bh);
      }
      const liveOn = !!(fx && live);
      gl.uniform1f(u.uLive, liveOn ? 1 : 0);
      if (liveOn) {
        const beats = Number(live.beats) || 0,
          bar = Math.max(1, Number(live.bar) || 4),
          pulse = Math.max(0, Math.min(1, Number(live.pulse) || 0));
        gl.uniform1f(u.uPulse, pulse);
        gl.uniform1f(u.uBeats, beats);
        const pens = RHYTHM_STAGE_LIVE_PENS[tier] || RHYTHM_STAGE_LIVE_PENS[0];
        gl.uniform3f(u.uPenA, pens[0][0] / 255, pens[0][1] / 255, pens[0][2] / 255);
        gl.uniform3f(u.uPenB, pens[1][0] / 255, pens[1][1] / 255, pens[1][2] / 255);
        const barIndex = Math.floor(Math.max(0, beats) / bar),
          pattern = Math.floor(barIndex / 4) % 3,
          sweep = beats / (bar * 2) * Math.PI;
        RHYTHM_STAGE_LIVE_LASERS.forEach((laser, i) => {
          const on = pattern === 1 || (pattern === 0 ? i < 2 : i >= 2);
          const deg = laser.base + laser.swing * Math.sin(sweep + i * 1.3),
            a = deg * Math.PI / 180;
          lasers[i * 4] = laser.x * w;
          lasers[i * 4 + 1] = laser.y * h;
          lasers[i * 4 + 2] = Math.cos(a);
          lasers[i * 4 + 3] = Math.sin(a);
          const color = RHYTHM_STAGE_LIVE_LASER_COLORS[(barIndex + i) % RHYTHM_STAGE_LIVE_LASER_COLORS.length];
          laserColors[i * 4] = color[0] / 255;
          laserColors[i * 4 + 1] = color[1] / 255;
          laserColors[i * 4 + 2] = color[2] / 255;
          laserColors[i * 4 + 3] = on && laser ? (.3 + .7 * pulse) * .8 : 0;
        });
        gl.uniform4fv(u.uLas, lasers);
        gl.uniform4fv(u.uLasC, laserColors);
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!fx) return;
      gl.useProgram(sparkProg);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform2f(su.uSize, w, h);
      for (const layer of sparks === 'NONE' ? [] : sparks === 'FEW' ? [1] : [0, 1]) {
        const spec = RHYTHM_STAGE_SPARKS[layer],
          end = spec.end,
          off = timeMs / spec.duration % 1 * h;
        gl.uniform4f(su.uLayer, spec.core, spec.mid, end, spec.opacity);
        for (const [x, y, index] of RHYTHM_STAGE_GL_DOTS) {
          if (index !== layer) continue;
          for (const cy of [y * h - off, y * h - off + h]) {
            if (cy < -end - 1 || cy > h + end + 1) continue;
            gl.uniform4f(su.uDot, x * w, cy, end + 1, 0);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          }
        }
      }
      if (liveOn) {
        gl.useProgram(prog);
        gl.blendFunc(gl.ONE, gl.ONE);
        const top = Math.max(0, Math.min(ph, Math.floor(.16 * ph - .5)));
        gl.enable(gl.SCISSOR_TEST);
        if (top > 0) {
          gl.uniform1f(u.uMode, 3);
          gl.scissor(0, ph - top, pw, top);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
        gl.uniform1f(u.uPenKeep, pens === 'FEW' ? .35 : .8);
        gl.uniform1f(u.uMode, pens === 'NONE' ? 3 : 2);
        gl.scissor(0, 0, pw, ph - top);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.disable(gl.SCISSOR_TEST);
      }
      gl.disable(gl.BLEND);
    },
    release() {
      try {
        if (gpuTimer) gpuTimer.dispose();
        gl.deleteTexture(tex);
        gl.deleteTexture(staticTex);
        gl.deleteFramebuffer(fbo);
        gl.deleteBuffer(buf);
        gl.deleteProgram(prog);
        gl.deleteProgram(sparkProg);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        gl.deleteShader(svs);
        gl.deleteShader(sfs);
        const lose = gl.getExtension('WEBGL_lose_context');
        if (lose) lose.loseContext();
      } catch (e) {}
    }
  };
};
const rhythmAutoQualityMemory = {
  level: 'HIGH'
};
const RHYTHM_HEAT_DPR_CAP = 1.5,
  RHYTHM_HEAT_BASE_FROM_MS = 5000,
  RHYTHM_HEAT_BASE_TO_MS = 35000,
  RHYTHM_HEAT_WINDOW_MS = 15000,
  RHYTHM_HEAT_RATIO = 1.25,
  RHYTHM_HEAT_PLUS_MS = 2.5,
  RHYTHM_HEAT_COOL_MS = 600000;
const rhythmHeatMemory = {
  capped: false,
  until: 0
};
const rhythmHeatCappedNow = () => {
  if (rhythmHeatMemory.capped && rhythmHeatMemory.until > 0 && Date.now() > rhythmHeatMemory.until) {
    rhythmHeatMemory.capped = false;
    rhythmHeatMemory.until = 0;
  }
  return rhythmHeatMemory.capped;
};
const rhythmHeatStep = (h, frameNowMs, gap) => {
  if (h.done || !(gap > 0 && gap < 250)) return false;
  if (!h.first) {
    h.first = frameNowMs;
    return false;
  }
  const t = frameNowMs - h.first;
  if (t < RHYTHM_HEAT_BASE_FROM_MS) return false;
  if (t < RHYTHM_HEAT_BASE_TO_MS) {
    h.bn = (h.bn || 0) + 1;
    h.bs = (h.bs || 0) + gap;
    return false;
  }
  if (!h.base) {
    if (!(h.bn >= 60)) {
      h.done = true;
      return false;
    }
    h.base = h.bs / h.bn;
    h.ws = frameNowMs;
    h.wn = 0;
    h.wsum = 0;
    h.hot = 0;
  }
  h.wn++;
  h.wsum += gap;
  if (frameNowMs - h.ws < RHYTHM_HEAT_WINDOW_MS) return false;
  const avg = h.wn ? h.wsum / h.wn : 0;
  h.hot = h.wn >= 30 && avg > h.base * RHYTHM_HEAT_RATIO && avg > h.base + RHYTHM_HEAT_PLUS_MS ? h.hot + 1 : 0;
  h.ws = frameNowMs;
  h.wn = 0;
  h.wsum = 0;
  if (h.hot >= 2) {
    h.done = true;
    h.at = t;
    h.avg = Math.round(avg * 10) / 10;
    return true;
  }
  return false;
};
const RHYTHM_FACE_BOX = 42,
  RHYTHM_FACE_ZOOM = 1.28,
  RHYTHM_FACE_PAD = 12;
const rhythmBakeMonsterFace = async (monster, dpr) => {
  if (!monster || !monster.imageUrl || typeof document === 'undefined') return null;
  const ratio = RHYTHM_FACE_ZOOM * Math.max(1, Number(dpr) || 1);
  const art = await bakeDyedMonsterCanvas({
    baseId: monster.baseId,
    src: monster.imageUrl,
    masuColors: monster.colors
  }, Math.round(RHYTHM_FACE_BOX * ratio));
  if (!art) return null;
  const pad = Math.ceil(RHYTHM_FACE_PAD * ratio),
    full = art.width + pad * 2;
  const canvasOf = () => {
    const c = document.createElement('canvas');
    c.width = full;
    c.height = full;
    return c;
  };
  const plain = canvasOf(),
    plainCtx = plain.getContext('2d');
  if (!plainCtx) return null;
  plainCtx.drawImage(art, pad, pad);
  const shaded = canvasOf(),
    shadedCtx = shaded.getContext('2d');
  const glow = canvasOf(),
    glowCtx = glow.getContext('2d');
  if (!shadedCtx || !glowCtx) return null;
  shadedCtx.shadowColor = 'rgba(0,0,0,.58)';
  shadedCtx.shadowOffsetY = 1 * ratio;
  shadedCtx.shadowBlur = 4 * ratio;
  shadedCtx.drawImage(art, pad, pad);
  glowCtx.shadowColor = 'rgba(253,224,71,.55)';
  glowCtx.shadowBlur = 8 * ratio;
  glowCtx.drawImage(shaded, 0, 0);
  return {
    glow,
    plain,
    box: full / art.width
  };
};
const RHYTHM_RESUME_COUNTDOWN_STEPS = Object.freeze(['3', '2', '1']);
const RHYTHM_SOLO_PAUSE_CSS = `[data-rhythm-pause-menu][data-rhythm-pause-solo-skin]{
 --mb-action-key:#87f5ff;
 --mb-action-key-depth:#34a8c8;
 --mb-action-panel:#171a2c;
 --mb-action-edge:#686989;
 --mb-action-text:#eef2ff;
 --mb-action-cut:polygon(9px 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%,0 9px);
}
/* 一時停止: PAUSE は情報面、再開は押し鍵、やり直しは板、離脱はラベル。 */
[data-rhythm-pause-menu][data-rhythm-pause-solo-skin]{background:#100d20f0}
[data-rhythm-pause-menu][data-rhythm-pause-solo-skin]>h3{color:#f1edff;letter-spacing:.09em;text-shadow:none}
[data-rhythm-pause-menu][data-rhythm-pause-solo-skin]>[data-rhythm-pause-info]{
 border-radius:2px;background:#19182d;border-color:#62607d;color:var(--mb-action-text);
 box-shadow:inset 3px 0 #9b92b5;
}
[data-rhythm-pause-menu][data-rhythm-pause-solo-skin]>[data-rhythm-pause-info] i{
 border-radius:0;background:var(--mb-action-key);
}
[data-rhythm-pause-menu][data-rhythm-pause-solo-skin]>p{color:#bcc3db;letter-spacing:0}
[data-rhythm-pause-menu][data-rhythm-pause-solo-skin]>button{
 position:relative;isolation:isolate;border-radius:0;background:none;box-shadow:none;color:var(--mb-action-text);
 text-shadow:none;
}
[data-rhythm-pause-menu][data-rhythm-pause-solo-skin]>button::before{
 content:"";position:absolute;inset:0;pointer-events:none;z-index:-1;
}
[data-rhythm-pause-menu][data-rhythm-pause-solo-skin]>[data-rhythm-pause-resume]{
 color:#101e33;font-weight:950;
}
[data-rhythm-pause-menu][data-rhythm-pause-solo-skin]>[data-rhythm-pause-resume]::before{
 clip-path:var(--mb-action-cut);background:var(--mb-action-key);box-shadow:inset 0 -4px var(--mb-action-key-depth);
}
[data-rhythm-pause-menu][data-rhythm-pause-solo-skin]>[data-rhythm-pause-resume]::after{
 content:"";position:absolute;left:calc(50% - 38px);top:50%;width:9px;height:11px;
 background:#10213a;clip-path:polygon(0 0,100% 50%,0 100%);transform:translateY(-50%);pointer-events:none;
}
[data-rhythm-pause-menu][data-rhythm-pause-solo-skin]>[data-rhythm-pause-resume]:active::before{
 inset:2px 0 0;background:#65d6ee;box-shadow:inset 0 -1px #2881a4;
}
[data-rhythm-pause-menu][data-rhythm-pause-solo-skin]>[data-rhythm-pause-restart]::before{
 background:var(--mb-action-panel);border:1px solid var(--mb-action-edge);box-shadow:inset 0 -3px #0d0e1a;
}
[data-rhythm-pause-menu][data-rhythm-pause-solo-skin]>[data-rhythm-pause-restart]:active::before{
 background:#272840;box-shadow:inset 0 -1px #0d0e1a;
}
[data-rhythm-pause-menu][data-rhythm-pause-solo-skin]>[data-rhythm-pause-exit]{
 color:#ebcbd8;font-size:14px;
}
[data-rhythm-pause-menu][data-rhythm-pause-solo-skin]>[data-rhythm-pause-exit]::before{
 border-bottom:1px solid #564559;
}
[data-rhythm-pause-menu][data-rhythm-pause-solo-skin]>[data-rhythm-pause-exit]:active::before{
 background:#302438;
}
[data-rhythm-pause-menu][data-rhythm-pause-solo-skin]>button:focus-visible{outline:2px solid #fff;outline-offset:-3px}
@media(forced-colors:active){
 [data-rhythm-pause-menu][data-rhythm-pause-solo-skin]>button{outline:1px solid ButtonText;outline-offset:-2px}
 [data-rhythm-pause-menu][data-rhythm-pause-solo-skin]>button:focus-visible{outline-width:2px}
}`;
const RHYTHM_SONG_INTRO_MS = 3000;
const rhythmSongIntroNow = () => typeof performance !== 'undefined' ? performance.now() : Date.now();
const RHYTHM_SONG_INTRO_RETRY_MS = 1400;
const RHYTHM_SONG_INTRO_MAX_MS = 6000;
const RHYTHM_PREPARE_WAIT_MAX_MS = 3000;
const rhythmSongSignal = (flag, eventBase, on, songId) => {
  try {
    if (typeof window === 'undefined') return;
    const next = !!on;
    if (!!window[flag] === next) return;
    window[flag] = next;
    if (typeof document !== 'undefined' && document.documentElement) {
      const root = document.documentElement;
      if (window.__mhSongPrepBusy || window.__mhSongPlaying) root.dataset.mhSongActive = '1';else delete root.dataset.mhSongActive;
    }
    if (typeof CustomEvent === 'function') window.dispatchEvent(new CustomEvent(`${eventBase}-${next ? 'start' : 'end'}`, {
      detail: {
        songId: songId || ''
      }
    }));
  } catch (e) {}
};
const rhythmSongPrepSignal = (on, songId) => rhythmSongSignal('__mhSongPrepBusy', 'mh:song-prep', on, songId);
const rhythmSongPlaySignal = (on, songId) => rhythmSongSignal('__mhSongPlaying', 'mh:song-play', on, songId);
const RHYTHM_SONG_INTRO_CLOSE_MS = 240;
let rhythmSongIntroHolds = null;
const rhythmSongIntroHold = promise => {
  const holds = rhythmSongIntroHolds;
  if (!holds || !promise || typeof promise.then !== 'function') return false;
  const entry = {
    done: false
  };
  holds.add(entry);
  Promise.resolve(promise).then(() => {
    entry.done = true;
  }, () => {
    entry.done = true;
  });
  return true;
};
const rhythmSongIntroHoldsDone = holds => !holds || [...holds].every(entry => entry.done);
let rhythmSongIntroLastKey = '';
const RHYTHM_SONG_INTRO_DIFFICULTY_COLORS = Object.freeze({
  EASY: '#059669',
  NORMAL: '#0284c7',
  HARD: '#d97706',
  EXPERT: '#e11d48',
  MASTER: '#a21caf',
  HELL: '#7f1d1d'
});
const rhythmSongIntroVisible = settings => !!settings && !settings.lightweightMode && settings.effectAmount !== 'MINIMAL';
const rhythmSongIntroCredit = song => {
  if (!song) return '';
  if (typeof song.composer === 'string' && song.composer.trim()) return `作曲: ${song.composer.trim()}`;
  return song.credit && typeof song.credit.text === 'string' ? song.credit.text : '';
};
const rhythmClockLabel = ms => {
  const total = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};
const RHYTHM_TAP_REJUDGE_MOVE_SUBLANES = .20;
const rhythmAbilityEmoji = abilityId => abilityId === 'GENKI' ? '💚' : abilityId === 'MUTEKI' ? '🛡️' : abilityId === 'GAMAN' ? '🧱' : abilityId === 'KONJO' ? '🔥' : abilityId === 'HISSHI' ? '🎯' : abilityId === 'ITAZURA' ? '👻' : '✨';
const rhythmAbilityTone = abilityId => abilityId === 'GENKI' ? 'border-emerald-300/50 bg-emerald-950/40 text-emerald-100' : abilityId === 'MUTEKI' ? 'border-cyan-300/50 bg-cyan-950/40 text-cyan-100' : abilityId === 'GAMAN' ? 'border-amber-300/50 bg-amber-950/40 text-amber-100' : abilityId === 'KONJO' ? 'border-rose-300/50 bg-rose-950/40 text-rose-100' : abilityId === 'HISSHI' ? 'border-lime-300/50 bg-lime-950/40 text-lime-100' : abilityId === 'ITAZURA' ? 'border-violet-300/50 bg-violet-950/40 text-violet-100' : 'border-white/20 bg-slate-900/60 text-slate-300';
const rhythmAbilityRows = () => Object.values(RHYTHM_MONSTER_ABILITIES).map(ability => {
  const {
    lineages,
    monsters
  } = rhythmAbilityHolderNames(ability.id);
  return {
    ability,
    lineages: [...lineages, ...monsters]
  };
});
const rhythmSlotAbility = masu => masu && masu.baseId ? rhythmMonsterAbilityForMonster(masu.baseId) : null;
function rhythmSkyPlane(eclipse) {
  const line = RHYTHM_JUDGMENT_LINE_Y.ratio,
    steps = 24,
    top = .03,
    pts = [];
  for (let i = 0; i <= steps; i++) {
    const y = top + (line - top) * i / steps;
    pts.push({
      y: (y - rhythmSkyLiftRatio(y)) * 100,
      l: rhythmProjectBoundary(0, y) * 100,
      r: rhythmProjectBoundary(RHYTHM_LANE_COUNT, y) * 100,
      gy: y * 100
    });
  }
  const f = v => v.toFixed(2);
  const left = pts.map(p => `${f(p.l)},${f(p.y)}`),
    right = pts.map(p => `${f(p.r)},${f(p.y)}`).reverse();
  const last = pts[pts.length - 1];
  const dividers = Array.from({
    length: RHYTHM_LANE_COUNT - 1
  }, (_, k) => pts.map(p => {
    const y = p.gy / 100;
    return `${f(rhythmProjectBoundary(k + 1, y) * 100)},${f(p.y)}`;
  }).join(' '));
  const floorL = pts.map(p => `${f(p.l)},${f(p.gy)}`),
    floorR = pts.map(p => `${f(p.r)},${f(p.gy)}`).reverse();
  return {
    eclipse,
    floor: [...floorL, ...floorR].join(' '),
    poly: [...left, ...right].join(' '),
    leftEdge: left.join(' '),
    rightEdge: pts.map(p => `${f(p.r)},${f(p.y)}`).join(' '),
    dividers,
    front: {
      l: last.l,
      r: last.r,
      y: last.y,
      gy: last.gy,
      roadL: rhythmProjectBoundary(0, Math.max(0, last.y / 100)) * 100,
      roadR: rhythmProjectBoundary(RHYTHM_LANE_COUNT, Math.max(0, last.y / 100)) * 100
    },
    markers: Array.from({
      length: RHYTHM_LANE_COUNT + 1
    }, (_, k) => rhythmProjectBoundary(k, last.gy / 100) * 100),
    posts: [[last.l, last.gy, last.l, last.y], [last.r, last.gy, last.r, last.y]].map(a => a.map(f)),
    farPosts: (p => [[p.l, p.gy, p.l, p.y], [p.r, p.gy, p.r, p.y]].map(a => a.map(f)))(pts[Math.round(steps * .4)])
  };
}
function RhythmSkyStage({
  plane,
  still = false
}) {
  const theme = rhythmSkyTheme();
  if (theme.fx) Object.assign(RHYTHM_SKY_FX, theme.fx);
  const c = '221,214,254',
    f = v => Number(v).toFixed(2),
    fr = plane.front;
  const skyLaneLook = RHYTHM_SKY_LANE_LOOK.id,
    mk = Array.isArray(plane.markers) ? plane.markers : [];
  const skyLineX = rhythmSkyLineX(plane);
  if (plane.eclipse) return React.createElement("svg", {
    "data-rhythm-sky-stage": "",
    "data-eclipse-air": "",
    viewBox: "0 0 100 100",
    preserveAspectRatio: "none",
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      inset: 0,
      width: '100%',
      height: '100%',
      pointerEvents: 'none',
      overflow: 'visible',
      zIndex: 2
    }
  }, React.createElement("defs", null, React.createElement("linearGradient", {
    id: "mhEclipseGlass",
    x1: "0",
    y1: "0",
    x2: "0",
    y2: "1"
  }, React.createElement("stop", {
    offset: "0",
    stopColor: "#143775",
    stopOpacity: "0"
  }), React.createElement("stop", {
    offset: ".78",
    stopColor: "#146b9d",
    stopOpacity: ".23"
  }), React.createElement("stop", {
    offset: "1",
    stopColor: "#009ed8",
    stopOpacity: ".42"
  }))), React.createElement("polygon", {
    points: plane.poly,
    fill: "url(#mhEclipseGlass)"
  }), plane.dividers.map((pts, i) => React.createElement("polyline", {
    key: i,
    points: pts,
    stroke: "#83edff",
    strokeOpacity: ".3",
    strokeWidth: "1",
    fill: "none",
    vectorEffect: "non-scaling-stroke"
  })), [plane.leftEdge, plane.rightEdge].map((pts, i) => React.createElement("g", {
    key: i
  }, React.createElement("polyline", {
    points: pts,
    stroke: "#05132d",
    strokeOpacity: ".65",
    strokeWidth: "3",
    fill: "none",
    vectorEffect: "non-scaling-stroke"
  }), React.createElement("polyline", {
    points: pts,
    stroke: "#8df6ff",
    strokeOpacity: ".88",
    strokeWidth: "1.25",
    fill: "none",
    vectorEffect: "non-scaling-stroke"
  }))), ['#03112c', '#00bfdf', '#efffff'].map((col, i) => React.createElement("line", {
    key: col,
    x1: fr.l,
    x2: fr.r,
    y1: fr.y,
    y2: fr.y,
    stroke: col,
    strokeWidth: [9, 5, 2][i],
    vectorEffect: "non-scaling-stroke"
  })), mk.map((x, i) => React.createElement("g", {
    key: i,
    transform: `translate(${x} ${fr.y})`
  }, React.createElement("path", {
    d: "M-.55 0 0 -1.5 .55 0 0 1.5Z",
    stroke: "#021736",
    strokeWidth: "1.4",
    fill: "#91ffff",
    vectorEffect: "non-scaling-stroke"
  }), i > 0 && React.createElement("path", {
    transform: `translate(${(mk[i - 1] - x) / 2} 0)`,
    d: "M-.72 1.26 0 1.93 .72 1.26",
    stroke: "#bffbff",
    strokeWidth: "1.35",
    fill: "none",
    vectorEffect: "non-scaling-stroke"
  }))));
  const skyLaneD = (() => {
    if (!/^d[12][lm]$/.test(skyLaneLook)) return null;
    const SKY_LANE_DEPTH = .14,
      line = RHYTHM_JUDGMENT_LINE_Y.ratio,
      base = rhythmProjectionScale(line),
      steps = 8,
      ys = [];
    for (let i = 0; i <= steps; i++) ys.push(line - SKY_LANE_DEPTH + SKY_LANE_DEPTH * i / steps);
    const lift = y => (y - rhythmSkyLiftRatio(y)) * 100;
    const at = (k, y) => `${f(rhythmProjectBoundary(k, y) * 100)},${f(lift(y))}`;
    const surface = [...ys.map(y => at(0, y)), ...ys.slice().reverse().map(y => at(RHYTHM_LANE_COUNT, y))].join(' ');
    const dividers = Array.from({
      length: RHYTHM_LANE_COUNT + 1
    }, (_, k) => ys.map(y => at(k, y)).join(' '));
    const k = skyLaneLook.endsWith('m') ? {
      fill: '.1',
      div: '.22',
      edge: '.45',
      postOuter: '.32',
      postInner: '.1'
    } : {
      fill: '.055',
      div: '.13',
      edge: '.28',
      postOuter: '.2',
      postInner: '.06'
    };
    return {
      surface,
      dividers,
      k,
      allPosts: skyLaneLook.startsWith('d2')
    };
  })();
  const skyELook = skyLaneLook === 'em' ? {
    fill: '.13',
    div: '.32',
    edge: '.6'
  } : skyLaneLook === 'el' || skyLaneLook === 'elp' ? {
    fill: '.06',
    div: '.16',
    edge: '.32',
    posts: skyLaneLook === 'elp'
  } : null;
  return React.createElement("svg", {
    "data-rhythm-sky-stage": true,
    "data-rhythm-sky-still": still ? '1' : undefined,
    viewBox: "0 0 100 100",
    preserveAspectRatio: "none",
    style: {
      position: 'absolute',
      inset: 0,
      width: '100%',
      height: '100%',
      pointerEvents: 'none',
      overflow: 'visible',
      zIndex: 2
    }
  }, React.createElement("style", null, `[data-rhythm-sky-still] *{animation:none!important}@keyframes mhSkyFlow{from{transform:translateY(-12px)}to{transform:translateY(${f(fr.y)}px)}}[data-rhythm-sky-flow]{animation:mhSkyFlow 1.3s linear infinite}[data-rhythm-sky-flow="2"]{animation-delay:-.65s}@keyframes mhSkyPulse{0%,100%{opacity:.55}50%{opacity:1}}[data-rhythm-sky-pulse]{animation:mhSkyPulse 1.3s ease-in-out infinite}@media (prefers-reduced-motion:reduce){[data-rhythm-sky-flow],[data-rhythm-sky-pulse]{animation:none}}`), React.createElement("defs", null, React.createElement("linearGradient", {
    id: "mhSkyFill",
    x1: "0",
    y1: "0",
    x2: "0",
    y2: "1"
  }, React.createElement("stop", {
    offset: "0",
    stopColor: `rgb(${c})`,
    stopOpacity: "0"
  }), React.createElement("stop", {
    offset: ".55",
    stopColor: `rgb(${c})`,
    stopOpacity: ".04"
  }), React.createElement("stop", {
    offset: "1",
    stopColor: `rgb(${c})`,
    stopOpacity: ".2"
  })), React.createElement("linearGradient", {
    id: "mhSkyBand",
    x1: "0",
    y1: "0",
    x2: "0",
    y2: "1"
  }, React.createElement("stop", {
    offset: "0",
    stopColor: `rgb(${c})`,
    stopOpacity: "0"
  }), React.createElement("stop", {
    offset: ".5",
    stopColor: `rgb(${c})`,
    stopOpacity: ".22"
  }), React.createElement("stop", {
    offset: "1",
    stopColor: `rgb(${c})`,
    stopOpacity: "0"
  })), React.createElement("linearGradient", {
    id: "mhSkyPost",
    x1: "0",
    y1: "1",
    x2: "0",
    y2: "0"
  }, React.createElement("stop", {
    offset: "0",
    stopColor: `rgb(${c})`,
    stopOpacity: "0"
  }), React.createElement("stop", {
    offset: "1",
    stopColor: `rgb(${c})`,
    stopOpacity: ".55"
  })), React.createElement("linearGradient", {
    id: "mhSkyFloor",
    x1: "0",
    y1: "0",
    x2: "0",
    y2: "1"
  }, React.createElement("stop", {
    offset: "0",
    stopColor: `rgb(${RHYTHM_SKY_LOOK.floor.topRgb})`,
    stopOpacity: RHYTHM_SKY_LOOK.floor.topAlpha
  }), React.createElement("stop", {
    offset: "1",
    stopColor: `rgb(${RHYTHM_SKY_LOOK.floor.bottomRgb})`,
    stopOpacity: RHYTHM_SKY_LOOK.floor.bottomAlpha
  })), React.createElement("clipPath", {
    id: "mhSkyClip"
  }, React.createElement("polygon", {
    points: plane.poly
  }))), React.createElement("polygon", {
    points: plane.floor,
    fill: "url(#mhSkyFloor)"
  }), skyLaneLook === 'a' && React.createElement("g", {
    "data-rhythm-sky-lane-look": "a"
  }, React.createElement("rect", {
    x: f(mk[0]),
    y: f(fr.y - 2.4),
    width: f(mk[mk.length - 1] - mk[0]),
    height: "3.6",
    fill: "rgb(226,232,240)",
    fillOpacity: ".07"
  }), React.createElement("line", {
    x1: f(mk[0]),
    y1: f(fr.y - 2.4),
    x2: f(mk[mk.length - 1]),
    y2: f(fr.y - 2.4),
    stroke: "rgb(226,232,240)",
    strokeOpacity: ".2",
    strokeWidth: "1",
    vectorEffect: "non-scaling-stroke"
  }), mk.map((x, k) => React.createElement("line", {
    key: k,
    x1: f(x),
    y1: f(fr.y - 2.4),
    x2: f(x),
    y2: f(fr.y + 1.2),
    stroke: "rgb(226,232,240)",
    strokeOpacity: k === 0 || k === mk.length - 1 ? '.35' : '.14',
    strokeWidth: "1",
    vectorEffect: "non-scaling-stroke"
  }))), skyLaneLook === 'b' && React.createElement("g", {
    "data-rhythm-sky-lane-look": "b"
  }, mk.map((x, k) => React.createElement("line", {
    key: k,
    x1: f(x),
    y1: f(fr.y - 3),
    x2: f(x),
    y2: f(fr.y + 1.4),
    stroke: "rgb(226,232,240)",
    strokeOpacity: k === 0 || k === mk.length - 1 ? '.5' : '.28',
    strokeWidth: k === 0 || k === mk.length - 1 ? '1.6' : '1.1',
    vectorEffect: "non-scaling-stroke"
  }))), skyLaneLook === 'c' && React.createElement("g", {
    "data-rhythm-sky-lane-look": "c"
  }, mk.map((x, k) => React.createElement("line", {
    key: k,
    x1: f(x),
    y1: f(fr.gy),
    x2: f(x),
    y2: f(fr.y),
    stroke: "rgb(226,232,240)",
    strokeOpacity: k === 0 || k === mk.length - 1 ? '.16' : '.07',
    strokeWidth: "1",
    vectorEffect: "non-scaling-stroke"
  }))), skyLaneD && React.createElement("g", {
    "data-rhythm-sky-lane-look": skyLaneLook
  }, React.createElement("polygon", {
    points: skyLaneD.surface,
    fill: "rgb(226,232,240)",
    fillOpacity: skyLaneD.k.fill
  }), skyLaneD.dividers.map((pts, k) => React.createElement("polyline", {
    key: k,
    points: pts,
    fill: "none",
    stroke: "rgb(226,232,240)",
    strokeOpacity: k === 0 || k === skyLaneD.dividers.length - 1 ? skyLaneD.k.edge : skyLaneD.k.div,
    strokeWidth: "1",
    vectorEffect: "non-scaling-stroke"
  })), mk.map((x, k) => (skyLaneD.allPosts || k === 0 || k === mk.length - 1) && React.createElement("line", {
    key: `p${k}`,
    x1: f(x),
    y1: f(fr.gy),
    x2: f(x),
    y2: f(fr.y),
    stroke: "rgb(226,232,240)",
    strokeOpacity: k === 0 || k === mk.length - 1 ? skyLaneD.k.postOuter : skyLaneD.k.postInner,
    strokeWidth: "1",
    vectorEffect: "non-scaling-stroke"
  }))), skyELook && React.createElement("g", {
    "data-rhythm-sky-lane-look": skyLaneLook
  }, React.createElement("polygon", {
    points: plane.poly,
    fill: "rgb(226,232,240)",
    fillOpacity: skyELook.fill
  }), plane.dividers.map((pts, k) => React.createElement("polyline", {
    key: k,
    points: pts,
    fill: "none",
    stroke: "rgb(226,232,240)",
    strokeOpacity: skyELook.div,
    strokeWidth: ".8",
    vectorEffect: "non-scaling-stroke"
  })), [plane.leftEdge, plane.rightEdge].map((pts, k) => React.createElement("polyline", {
    key: `e${k}`,
    points: pts,
    fill: "none",
    stroke: "rgb(226,232,240)",
    strokeOpacity: skyELook.edge,
    strokeWidth: "1.2",
    vectorEffect: "non-scaling-stroke"
  })), skyELook.posts && plane.farPosts.map((a, k) => React.createElement("line", {
    key: `p${k}`,
    x1: a[0],
    y1: a[1],
    x2: a[2],
    y2: a[3],
    stroke: "rgb(226,232,240)",
    strokeOpacity: skyELook.edge,
    strokeWidth: "1",
    vectorEffect: "non-scaling-stroke"
  }))), React.createElement("line", {
    x1: f(skyLineX[0]),
    y1: f(fr.y),
    x2: f(skyLineX[1]),
    y2: f(fr.y),
    stroke: `rgb(${RHYTHM_SKY_LOOK.line.bandRgb})`,
    strokeOpacity: RHYTHM_SKY_LOOK.line.bandAlpha,
    strokeWidth: RHYTHM_SKY_LOOK.line.bandPx,
    vectorEffect: "non-scaling-stroke"
  }), React.createElement("line", {
    x1: f(skyLineX[0]),
    y1: f(fr.y),
    x2: f(skyLineX[1]),
    y2: f(fr.y),
    stroke: `rgb(${RHYTHM_SKY_LOOK.line.coreRgb})`,
    strokeOpacity: RHYTHM_SKY_LOOK.line.coreAlpha,
    strokeWidth: RHYTHM_SKY_LOOK.line.corePx,
    vectorEffect: "non-scaling-stroke"
  }));
}
function rhythmSkyLineX(plane) {
  const fr = plane.front;
  return plane.eclipse || RHYTHM_SKY_LOOK.line.span === 'sky' ? [fr.l, fr.r] : [fr.roadL - RHYTHM_SKY_LOOK.line.marginPct, fr.roadR + RHYTHM_SKY_LOOK.line.marginPct];
}
const RHYTHM_SKY_COVER_DIM = .15;
function rhythmSkyCoverShape(plane) {
  if (!plane) return null;
  const nums = str => String(str).trim().split(/\s+/).flatMap(q => q.split(',').map(Number));
  const look = RHYTHM_SKY_LANE_LOOK.id,
    L = RHYTHM_SKY_LOOK.line,
    [x0, x1] = rhythmSkyLineX(plane);
  const k = look === 'em' ? {
      fill: .13,
      div: .32,
      edge: .6
    } : look === 'el' || look === 'elp' ? {
      fill: .06,
      div: .16,
      edge: .32
    } : null,
    c = '226,232,240';
  return {
    key: `${look}|${plane.poly}`,
    poly: k ? nums(plane.poly) : null,
    dividers: k ? plane.dividers.map(nums) : [],
    edges: k ? [nums(plane.leftEdge), nums(plane.rightEdge)] : [],
    fill: k ? `rgba(${c},${k.fill})` : '',
    div: k ? `rgba(${c},${k.div})` : '',
    divPx: .8,
    edge: k ? `rgba(${c},${k.edge})` : '',
    edgePx: 1.2,
    line: {
      x0,
      x1,
      y: plane.front.y,
      band: `rgba(${L.bandRgb},${L.bandAlpha})`,
      bandPx: L.bandPx,
      core: `rgba(${L.coreRgb},${L.coreAlpha})`,
      corePx: L.corePx
    },
    dim: k ? `rgba(10,5,30,${RHYTHM_SKY_COVER_DIM})` : ''
  };
}
function RhythmSkyLiftSwitch() {
  const read = () => {
    try {
      const v = Number(localStorage.getItem('mh_sky_lift_portrait_proto'));
      return v === 25 || v === 39 ? v : 16;
    } catch (e) {
      return 16;
    }
  };
  const [value, setValue] = useState(read);
  const pick = v => {
    try {
      if (v === 16) localStorage.removeItem('mh_sky_lift_portrait_proto');else localStorage.setItem('mh_sky_lift_portrait_proto', String(v));
    } catch (e) {}
    setValue(v);
  };
  return React.createElement("section", {
    "data-rhythm-sky-lift-switch": true,
    className: "mb-3 rounded-2xl border border-rose-400/50 bg-rose-950/25 p-3"
  }, React.createElement("h3", {
    className: "text-xs font-black text-rose-100"
  }, "縦画面の空中の高さの差(試作・見比べ用)"), React.createElement("p", {
    className: "mt-1 text-[10px] font-bold text-rose-200/80"
  }, "空中と地上の判定ラインの差(画面の高さに対する割合)。横画面は39%のまま。ここで選んだ値は縦画面の試作の HELL だけに効きます。"), React.createElement("div", {
    className: "mt-2 grid grid-cols-3 gap-2"
  }, [16, 25, 39].map(v => React.createElement("button", {
    key: v,
    type: "button",
    "data-rhythm-sky-lift": v,
    "aria-pressed": value === v,
    onClick: () => pick(v),
    className: `min-h-[44px] rounded-xl text-sm font-black ${value === v ? 'bg-rose-600 text-white ring-2 ring-rose-200' : 'bg-slate-800 text-slate-300'}`
  }, v, "%", v === 16 ? '(いま)' : ''))));
}
function RhythmSkyReachAdaptSwitch() {
  const [on, setOn] = useState(() => !!RHYTHM_SKY_REACH_ADAPT.on);
  const set = v => {
    try {
      localStorage.setItem('mh_sky_reach_adapt_proto', v ? '1' : '0');
    } catch (e) {}
    RHYTHM_SKY_REACH_ADAPT.on = v;
    RHYTHM_SKY_REACH_ADAPT.reset();
    setOn(v);
  };
  return React.createElement("section", {
    "data-rhythm-sky-reach-adapt": true,
    className: "mb-3 rounded-2xl border border-rose-400/50 bg-rose-950/25 p-3"
  }, React.createElement("h3", {
    className: "text-xs font-black text-rose-100"
  }, "空中の受け付けを構えに合わせる(試作・見比べ用)"), React.createElement("p", {
    className: "mt-1 text-[10px] font-bold text-rose-200/80"
  }, "親指で判定ラインより下を押す人は、空中へ指を上げきれずに空中のノーツが取れないことがあります。入(既定)のときは、地上を押す深さのぶんだけ空中の受け付けの境目を下げます。空中のある HELL だけに効きます。"), React.createElement("div", {
    className: "mt-2 grid grid-cols-2 gap-2"
  }, [[false, '切'], [true, '入(既定)']].map(([v, label]) => React.createElement("button", {
    key: label,
    type: "button",
    "data-rhythm-sky-reach-adapt-pick": v ? 'on' : 'off',
    "aria-pressed": on === v,
    onClick: () => set(v),
    className: `min-h-[44px] rounded-xl text-sm font-black ${on === v ? 'bg-rose-600 text-white ring-2 ring-rose-200' : 'bg-slate-800 text-slate-300'}`
  }, label))));
}
function RhythmHellVisSwitch() {
  const [value, setValue] = useState(() => RHYTHM_HELL_VIS.id);
  const pick = v => {
    RHYTHM_HELL_VIS.set(v);
    setValue(RHYTHM_HELL_VIS.id);
  };
  return React.createElement("section", {
    "data-rhythm-hell-vis-switch": true,
    className: "mb-3 rounded-2xl border border-rose-400/50 bg-rose-950/25 p-3"
  }, React.createElement("h3", {
    className: "text-xs font-black text-rose-100"
  }, "HELL の見やすさ(試作・見比べ用)"), React.createElement("p", {
    className: "mt-1 text-[10px] font-bold text-rose-200/80"
  }, "空中の判定線の長さ・空中の板の明るさ・空中スライドの色・板の影をまとめて切り替えます。地上の5難易度は変わりません。演奏を始め直すと効きます。"), React.createElement("div", {
    className: "mt-2 grid grid-cols-3 gap-2"
  }, Object.keys(RHYTHM_HELL_VIS_LABELS).map(v => React.createElement("button", {
    key: v,
    type: "button",
    "data-rhythm-hell-vis-pick": v,
    "aria-pressed": value === v,
    onClick: () => pick(v),
    className: `min-h-[44px] rounded-xl text-[11px] font-black ${value === v ? 'bg-rose-600 text-white ring-2 ring-rose-200' : 'bg-slate-800 text-slate-300'}`
  }, RHYTHM_HELL_VIS_LABELS[v]))));
}
function RhythmHellSkyHitSwitch() {
  const [value, setValue] = useState(() => RHYTHM_HELL_SKY_HIT.id),
    [text, setText] = useState(() => RHYTHM_HELL_SKY_TEXT.id);
  const pick = v => {
    RHYTHM_HELL_SKY_HIT.set(v);
    setValue(RHYTHM_HELL_SKY_HIT.id);
  };
  const pickText = v => {
    RHYTHM_HELL_SKY_TEXT.set(v);
    setText(RHYTHM_HELL_SKY_TEXT.id);
  };
  const btn = (on, label, onClick, key) => React.createElement("button", {
    key: key,
    type: "button",
    "aria-pressed": on,
    onClick: onClick,
    className: `min-h-[44px] rounded-xl text-[11px] font-black ${on ? 'bg-rose-600 text-white ring-2 ring-rose-200' : 'bg-slate-800 text-slate-300'}`
  }, label);
  return React.createElement("section", {
    "data-rhythm-hell-sky-hit-switch": true,
    className: "mb-3 rounded-2xl border border-rose-400/50 bg-rose-950/25 p-3"
  }, React.createElement("h3", {
    className: "text-xs font-black text-rose-100"
  }, "空中を叩いたときの手ごたえ(試作・見比べ用)"), React.createElement("p", {
    className: "mt-1 text-[10px] font-bold text-rose-200/80"
  }, "柱の光: 空中の線の高さにレーンの柱の光(白紫)。既定は空中のレーンの奥まで伸ばす形(短い柱も選べる)。判定の文字: 既定は空中の線のすぐ下。地上の5難易度は変わりません。演奏を始め直すと効きます。"), React.createElement("div", {
    className: "mt-2 grid grid-cols-3 gap-2",
    "data-rhythm-hell-sky-hit-row": true
  }, [['off', '柱の光 切'], ['on', '短い柱'], ['far', '奥まで(既定)']].map(([v, l]) => React.createElement("span", {
    key: v,
    "data-rhythm-hell-sky-hit-pick": v,
    className: "contents"
  }, btn(value === v, l, () => pick(v), v)))), React.createElement("div", {
    className: "mt-2 grid grid-cols-2 gap-2",
    "data-rhythm-hell-sky-text-row": true
  }, [['below', '文字 線の下(既定)'], ['above', '文字 線の上(前)']].map(([v, l]) => React.createElement("span", {
    key: v,
    "data-rhythm-hell-sky-text-pick": v,
    className: "contents"
  }, btn(text === v, l, () => pickText(v), v)))));
}
function RhythmJudgeTextPosSwitch() {
  const [value, setValue] = useState(() => RHYTHM_JUDGE_TEXT_POS.id);
  const pick = v => {
    RHYTHM_JUDGE_TEXT_POS.set(v);
    setValue(RHYTHM_JUDGE_TEXT_POS.id);
  };
  return React.createElement("section", {
    "data-rhythm-judge-text-pos-switch": true,
    className: "mb-3 rounded-2xl border border-cyan-400/50 bg-cyan-950/25 p-3"
  }, React.createElement("h3", {
    className: "text-xs font-black text-cyan-100"
  }, "地上の判定の文字の置き場所(試作・見比べ用)"), React.createElement("p", {
    className: "mt-1 text-[10px] font-bold text-cyan-200/80"
  }, "叩く直前のノーツが判定の文字の下を通らないようにする案です。EASY〜MASTER に効きます(空中のある譜面ではいまのまま)。判定は変わりません。演奏を始め直すと効きます。"), React.createElement("div", {
    className: "mt-2 grid grid-cols-2 gap-2"
  }, Object.keys(RHYTHM_JUDGE_TEXT_POS_LABELS).map(v => React.createElement("button", {
    key: v,
    type: "button",
    "data-rhythm-judge-text-pos-pick": v,
    "aria-pressed": value === v,
    onClick: () => pick(v),
    className: `min-h-[44px] rounded-xl text-[11px] font-black ${value === v ? 'bg-cyan-700 text-white ring-2 ring-cyan-200' : 'bg-slate-800 text-slate-300'}`
  }, RHYTHM_JUDGE_TEXT_POS_LABELS[v]))));
}
function RhythmSkyTapDistinctSwitch() {
  const [value, setValue] = useState(() => RHYTHM_SKY_TAP_DISTINCT.id);
  const [skyColor, setSkyColor] = useState(() => RHYTHM_SKY_NOTE_COLOR.id);
  const pick = v => {
    RHYTHM_SKY_TAP_DISTINCT.set(v);
    setValue(RHYTHM_SKY_TAP_DISTINCT.id);
  };
  const pickSkyColor = v => {
    RHYTHM_SKY_NOTE_COLOR.set(v);
    setSkyColor(RHYTHM_SKY_NOTE_COLOR.id);
  };
  const [monsterLook, setMonsterLook] = useState(() => RHYTHM_MONSTER_GOLD_ID);
  const pickMonsterLook = v => {
    try {
      if (v === RHYTHM_MONSTER_GOLD_DEFAULT) localStorage.removeItem('mh_monster_note_gold_proto');else localStorage.setItem('mh_monster_note_gold_proto', v);
    } catch (e) {}
    setMonsterLook(v);
  };
  const btn = (on, label, onClick, key, attr) => React.createElement("button", _extends({
    key: key,
    type: "button"
  }, attr, {
    "aria-pressed": on,
    onClick: onClick,
    className: `min-h-[44px] rounded-xl text-[11px] font-black ${on ? 'bg-rose-600 text-white ring-2 ring-rose-200' : 'bg-slate-800 text-slate-300'}`
  }), label);
  return React.createElement("section", {
    "data-rhythm-sky-tap-distinct-switch": true,
    className: "mb-3 rounded-2xl border border-rose-400/50 bg-rose-950/25 p-3"
  }, React.createElement("h3", {
    className: "text-xs font-black text-rose-100"
  }, "空中のタップと上フリックの見分け(試作・見比べ用)"), React.createElement("p", {
    className: "mt-1 text-[10px] font-bold text-rose-200/80"
  }, "上から、空中のタップの板/空中のノーツの色の組(タップ・右手の長押し。組は板の案より先に効く)/マスモンのノーツの金色。上の2つは演奏を始め直すと、金色は読み込み直すと効きます。上フリックはピンクのままで、水色・青・緑・紫・オレンジ・黄緑・金とはぶつけていません。"), React.createElement("div", {
    className: "mt-2 grid grid-cols-2 gap-2"
  }, Object.keys(RHYTHM_SKY_TAP_DISTINCT_LABELS).map(v => btn(value === v, RHYTHM_SKY_TAP_DISTINCT_LABELS[v], () => pick(v), v, {
    'data-rhythm-sky-tap-distinct-pick': v
  }))), React.createElement("div", {
    className: "mt-2 grid grid-cols-2 gap-2"
  }, Object.keys(RHYTHM_SKY_NOTE_COLOR_LABELS).map(v => btn(skyColor === v, RHYTHM_SKY_NOTE_COLOR_LABELS[v], () => pickSkyColor(v), v, {
    'data-rhythm-sky-note-color-pick': v
  }))), React.createElement("div", {
    className: "mt-2 grid grid-cols-3 gap-2"
  }, Object.keys(RHYTHM_MONSTER_GOLD_LABELS).map(v => btn(monsterLook === v, RHYTHM_MONSTER_GOLD_LABELS[v], () => pickMonsterLook(v), v, {
    'data-rhythm-monster-gold-pick': v
  }))));
}
function RhythmHellPreviewSwitch({
  onChange
}) {
  const [on, setOn] = useState(() => typeof rhythmHellPreviewOn === 'function' && rhythmHellPreviewOn());
  const set = v => {
    try {
      if (v) localStorage.setItem(RHYTHM_HELL_PREVIEW_KEY, '1');else localStorage.removeItem(RHYTHM_HELL_PREVIEW_KEY);
    } catch (e) {}
    setOn(v);
    onChange && onChange();
  };
  const resetSeen = () => {
    try {
      localStorage.removeItem(RHYTHM_HELL_STORY_SEEN_PREVIEW_KEY);
    } catch (e) {}
    onChange && onChange();
  };
  return React.createElement("div", {
    "data-rhythm-hell-preview": true,
    className: "mt-3 border-t border-pink-400/30 pt-2"
  }, React.createElement("p", {
    className: "text-[10px] font-bold text-pink-200/90"
  }, "公開の印が真だったら(試す)。入にすると、HELL のある曲で MASTER をクリアすると HELL が開き、初めてならお話 → 説明が出ます。本番の印は変わりません。"), React.createElement("div", {
    className: "mt-2 grid grid-cols-3 gap-2"
  }, React.createElement("button", {
    type: "button",
    "data-rhythm-hell-preview-pick": "off",
    "aria-pressed": !on,
    onClick: () => set(false),
    className: `min-h-[44px] rounded-xl text-xs font-black ${!on ? 'bg-pink-700 text-white ring-2 ring-pink-200' : 'bg-slate-800 text-slate-300'}`
  }, "切(いま)"), React.createElement("button", {
    type: "button",
    "data-rhythm-hell-preview-pick": "on",
    "aria-pressed": on,
    onClick: () => set(true),
    className: `min-h-[44px] rounded-xl text-xs font-black ${on ? 'bg-pink-700 text-white ring-2 ring-pink-200' : 'bg-slate-800 text-slate-300'}`
  }, "入"), React.createElement("button", {
    type: "button",
    "data-rhythm-hell-preview-reset": true,
    onClick: resetSeen,
    className: "min-h-[44px] rounded-xl bg-slate-700 text-[10px] font-black text-white"
  }, "試したお話を未読に")));
}
const RHYTHM_SKY_LANE_LOOK_DEFAULT = 'em';
const RHYTHM_SKY_LANE_LOOK_LABELS = Object.freeze({
  none: 'なし',
  a: '案A 判定線に薄い帯',
  b: '案B 区切りの目盛り',
  c: '案C 地上から細い柱',
  d1l: '案D1 面+端の柱(薄め)',
  d1m: '案D1 面+端の柱(やや見える)',
  d2l: '案D2 面+全部の柱(薄め)',
  d2m: '案D2 面+全部の柱(やや見える)',
  el: '案E 空中の道(薄め)',
  em: '案E 空中の道(はっきり・既定)',
  elp: '案E 空中の道(薄め)+奥の柱'
});
const RHYTHM_SKY_LANE_LOOK = {
  id: (() => {
    try {
      const v = typeof localStorage !== 'undefined' ? localStorage.getItem('mh_sky_lane_look_proto') : '';
      return v && RHYTHM_SKY_LANE_LOOK_LABELS[v] ? v : RHYTHM_SKY_LANE_LOOK_DEFAULT;
    } catch (e) {
      return RHYTHM_SKY_LANE_LOOK_DEFAULT;
    }
  })(),
  set(id) {
    const v = RHYTHM_SKY_LANE_LOOK_LABELS[id] ? id : RHYTHM_SKY_LANE_LOOK_DEFAULT;
    this.id = v;
    try {
      if (v === RHYTHM_SKY_LANE_LOOK_DEFAULT) localStorage.removeItem('mh_sky_lane_look_proto');else localStorage.setItem('mh_sky_lane_look_proto', v);
    } catch (e) {}
  }
};
function RhythmSkyLaneLookSwitch() {
  const [value, setValue] = useState(() => RHYTHM_SKY_LANE_LOOK.id);
  const pick = v => {
    RHYTHM_SKY_LANE_LOOK.set(v);
    setValue(RHYTHM_SKY_LANE_LOOK.id);
  };
  return React.createElement("section", {
    "data-rhythm-sky-lane-look-switch": true,
    className: "mb-3 rounded-2xl border border-rose-400/50 bg-rose-950/25 p-3"
  }, React.createElement("h3", {
    className: "text-xs font-black text-rose-100"
  }, "空中のレーンの見せ方(試作・見比べ用)"), React.createElement("p", {
    className: "mt-1 text-[10px] font-bold text-rose-200/80"
  }, "ここで選んだ見せ方は試作の HELL だけに効きます。演奏の始めに1回置くだけで、重さは変わりません。"), React.createElement("div", {
    className: "mt-2 grid grid-cols-2 gap-2"
  }, Object.keys(RHYTHM_SKY_LANE_LOOK_LABELS).map(v => React.createElement("button", {
    key: v,
    type: "button",
    "data-rhythm-sky-lane-look-pick": v,
    "aria-pressed": value === v,
    onClick: () => pick(v),
    className: `min-h-[44px] rounded-xl px-1 text-xs font-black ${value === v ? 'bg-rose-600 text-white ring-2 ring-rose-200' : 'bg-slate-800 text-slate-300'}`
  }, RHYTHM_SKY_LANE_LOOK_LABELS[v]))));
}
function RhythmSkyBoxLookSwitch() {
  const [value, setValue] = useState(() => RHYTHM_SKY_BOX_VARIANT.id);
  const pick = v => {
    RHYTHM_SKY_BOX_VARIANT.set(v);
    setValue(RHYTHM_SKY_BOX_VARIANT.id);
  };
  return React.createElement("section", {
    "data-rhythm-sky-box-look-switch": true,
    className: "mb-3 rounded-2xl border border-rose-400/50 bg-rose-950/25 p-3"
  }, React.createElement("h3", {
    className: "text-xs font-black text-rose-100"
  }, "SKY TAP の見た目(試作・見比べ用)"), React.createElement("p", {
    className: "mt-1 text-[10px] font-bold text-rose-200/80"
  }, "ここで選んだ見た目は試作の HELL だけに効きます。描く数は変わりません。"), React.createElement("div", {
    className: "mt-2 grid grid-cols-2 gap-2"
  }, Object.keys(RHYTHM_SKY_BOX_LOOKS).map(v => React.createElement("button", {
    key: v,
    type: "button",
    "data-rhythm-sky-box-look": v,
    "aria-pressed": value === v,
    onClick: () => pick(v),
    className: `min-h-[44px] rounded-xl px-1 text-xs font-black ${value === v ? 'bg-rose-600 text-white ring-2 ring-rose-200' : 'bg-slate-800 text-slate-300'}`
  }, RHYTHM_SKY_BOX_LOOK_LABELS[v]))));
}
const RhythmMonsterNoteGuide = () => {
  const ratios = rhythmMonsterNoteBaseRatios(RHYTHM_MONSTER_SLOT_MAX).map(ratio => `${Math.round(ratio * 100)}%`);
  return React.createElement("section", {
    "data-rhythm-monster-guide": true,
    className: "space-y-3"
  }, React.createElement("details", {
    className: "rounded-2xl border border-amber-300/40 bg-amber-500/10 p-4"
  }, React.createElement("summary", {
    className: "flex min-h-[44px] cursor-pointer list-none items-center justify-between text-sm font-black text-amber-100"
  }, "モンスターノーツとは", React.createElement("span", {
    "aria-hidden": "true",
    className: "text-[11px] text-amber-200/80"
  }, "詳しく ▼")), React.createElement("p", {
    className: "mt-2 text-[11px] font-bold leading-relaxed text-amber-50/90",
    style: JA_WRAP_STYLE
  }, jaWrap('ここで設定したマスモンは、曲の途中で金色の「モンスターノーツ」になって流れてきます。ノーツの真ん中には、そのマスモンの染色を反映した絵が出ます。')), React.createElement("ul", {
    className: "mt-2 space-y-1 text-[11px] font-bold leading-relaxed text-amber-50/90",
    style: JA_WRAP_STYLE
  }, React.createElement("li", null, jaWrapParts('・設定した順に、', React.createElement("b", null, jaWrap(`1体につき1回・最大${RHYTHM_MONSTER_SLOT_MAX}回`)), '出てきます。')), React.createElement("li", null, jaWrap(`・出てくるのは曲のだいたい ${ratios.join(' / ')} あたりです（曲の切れ目に合わせるので前後します）。`)), React.createElement("li", null, jaWrapParts('・', React.createElement("b", null, RHYTHM_MONSTER_ABILITY_JUDGMENTS.join('・')), ' で取ると、そのマスモンの能力が出ます。GOOD・BAD・MISSでは出ません。')), React.createElement("li", null, jaWrap('・判定の幅・スコアの計算・コンボの数え方は、ふつうのノーツとまったく同じです。')), React.createElement("li", null, jaWrap('・いまはTAPのノーツだけがモンスターノーツになります。')))), React.createElement("details", {
    className: "rounded-2xl border border-white/15 bg-slate-900/70 p-4"
  }, React.createElement("summary", {
    className: "flex min-h-[44px] cursor-pointer list-none items-center justify-between text-sm font-black text-white"
  }, "どの能力が付くか（能力の一覧）", React.createElement("span", {
    "aria-hidden": "true",
    className: "text-[11px] text-slate-400"
  }, "詳しく ▼")), React.createElement("p", {
    className: "mt-1 text-[10px] font-bold leading-relaxed text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrapParts('能力は', React.createElement("b", {
    className: "text-slate-200"
  }, "主血統"), 'で決まります。副血統では変わりません。育成・染色でも変わりません。')), React.createElement("ul", {
    "data-rhythm-ability-table": true,
    className: "mt-2 space-y-2"
  }, rhythmAbilityRows().map(({
    ability,
    lineages
  }) => React.createElement("li", {
    key: ability.id,
    "data-rhythm-ability": ability.id,
    className: `rounded-xl border p-2.5 ${rhythmAbilityTone(ability.id)}`
  }, React.createElement("div", {
    className: "flex items-baseline gap-1.5"
  }, React.createElement("span", {
    "aria-hidden": "true",
    className: "text-sm leading-none"
  }, rhythmAbilityEmoji(ability.id)), React.createElement("b", {
    className: "text-[12px] font-black leading-none"
  }, ability.name)), React.createElement("p", {
    className: "mt-1.5 text-[11px] font-bold leading-relaxed"
  }, helpWrap(rhythmAbilityEffectText(ability))), React.createElement("p", {
    className: "mt-1 text-[10px] font-bold leading-relaxed opacity-80",
    style: JA_WRAP_STYLE
  }, "主血統: ", lineages.join(' / '))))), React.createElement("p", {
    className: "mt-2 text-[10px] font-bold leading-relaxed text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap('無敵と我慢は効果の長さが違うので、それぞれの残り時間で別々に動きます。 両方効いているあいだは無敵が勝ち、無敵が切れたら我慢の軽減に変わります。 必死のあいだは、GREAT・EXCELLENTもMARVELOUSとして数えます（GOOD・BAD・MISSは変わりません）。 いたずらのあいだは、BAD・MISSでもライフが減らず、コンボも切れません（判定そのものは変わりません）。 残り時間と根性を持っているかは、演奏中の画面の右上に出ます。'))));
};
const RhythmMonsterSlotsPanel = ({
  rhythmMonsterSlots,
  rhythmMonsterSlotIdsInUse,
  rhythmMonsterPickerOpen,
  setRhythmMonsterPickerOpen,
  rhythmMonsterMessage,
  setRhythmMonsterMessage,
  applyRhythmMonsterSlots,
  masuMons
}) => {
  const [pickerTarget, setPickerTarget] = React.useState(0);
  const ratios = RHYTHM_MONSTER_NOTE_BASE_RATIOS;
  const openPicker = index => {
    setPickerTarget(Math.min(index, rhythmMonsterSlots.length));
    setRhythmMonsterMessage('');
    setRhythmMonsterPickerOpen(true);
  };
  const target = Math.min(pickerTarget, rhythmMonsterSlots.length);
  const targetMasu = rhythmMonsterSlots[target] || null;
  const candidates = masuMons.filter(masu => masu && ALL_PLAYER_MONSTERS[masu.baseId]);
  const slotOf = masu => rhythmMonsterSlotIdsInUse.indexOf(String(masu.id));
  return React.createElement("section", {
    "data-rhythm-monster-slots": true,
    className: "rounded-2xl border border-fuchsia-400/40 bg-fuchsia-950/20 p-4"
  }, React.createElement("div", {
    className: "flex items-center justify-between gap-2"
  }, React.createElement("h3", {
    className: "text-sm font-black text-fuchsia-200"
  }, "モンスターノーツ用マスモン"), React.createElement("span", {
    "data-rhythm-monster-count": true,
    className: "shrink-0 rounded-full border border-fuchsia-300/50 px-2 py-0.5 text-[10px] font-black text-fuchsia-200"
  }, rhythmMonsterSlots.length, " / ", RHYTHM_MONSTER_SLOT_MAX, "体")), React.createElement("ol", {
    "data-rhythm-monster-steps": true,
    className: "mt-2 grid grid-cols-3 gap-1.5 text-center text-[10px] font-black leading-snug text-fuchsia-50/90",
    style: JA_WRAP_STYLE
  }, React.createElement("li", {
    className: "rounded-lg border border-fuchsia-300/25 bg-slate-950/50 px-1.5 py-2"
  }, React.createElement("span", {
    className: "block text-base leading-none"
  }, "👾"), "マスモンを", React.createElement("br", null), "枠に選ぶ"), React.createElement("li", {
    className: "rounded-lg border border-amber-300/30 bg-slate-950/50 px-1.5 py-2"
  }, React.createElement("span", {
    className: "block text-base leading-none"
  }, "🌟"), "曲の途中で", React.createElement("br", null), jaWrap('金色のノーツに')), React.createElement("li", {
    className: "rounded-lg border border-emerald-300/30 bg-slate-950/50 px-1.5 py-2"
  }, React.createElement("span", {
    className: "block text-base leading-none"
  }, "✨"), RHYTHM_MONSTER_ABILITY_JUDGMENTS[RHYTHM_MONSTER_ABILITY_JUDGMENTS.length - 1], "以上で", React.createElement("br", null), "取ると能力")), React.createElement("p", {
    className: "mt-2 text-[10px] font-bold leading-relaxed text-fuchsia-100/80",
    style: JA_WRAP_STYLE
  }, jaWrap(`上の枠から順に登場します。同じモンスターは別の個体でも重ねて設定できません。同じ能力は${RHYTHM_MONSTER_SAME_ABILITY_MAX}体までです。${RHYTHM_MONSTER_SLOT_MAX}体そろえる必要はなく、1〜3体でも遊べます。`)), React.createElement("ol", {
    className: "mt-3 space-y-2"
  }, Array.from({
    length: RHYTHM_MONSTER_SLOT_MAX
  }, (_, index) => {
    const masu = rhythmMonsterSlots[index] || null,
      base = masu ? ALL_PLAYER_MONSTERS[masu.baseId] : null;
    const lineage = masu ? monsterLineageOf(masu.baseId).main : null;
    const ability = rhythmSlotAbility(masu);
    const timing = React.createElement("span", {
      className: "block text-[10px] font-bold text-fuchsia-200/70"
    }, "曲の約", Math.round((ratios[index] || 0) * 100), "%");
    if (!masu) {
      const next = index === rhythmMonsterSlots.length;
      return React.createElement("li", {
        key: index,
        "data-rhythm-monster-slot": index + 1
      }, React.createElement("button", {
        type: "button",
        "data-rhythm-monster-slot-add": index + 1,
        disabled: !next,
        onClick: () => openPicker(index),
        className: `flex min-h-[64px] w-full items-center gap-2.5 rounded-xl border-2 border-dashed p-2.5 text-left ${next ? 'border-fuchsia-300/60 bg-fuchsia-900/20 active:scale-[.98]' : 'border-white/10 bg-slate-900/40 opacity-50'}`
      }, React.createElement("span", {
        className: "w-12 shrink-0 rounded-lg border border-fuchsia-300/40 py-1 text-center text-[11px] font-black leading-tight text-fuchsia-200"
      }, index + 1, "番目", timing), React.createElement("span", {
        className: "min-w-0 flex-1 text-[12px] font-black text-fuchsia-100"
      }, next ? '＋ マスモンを選ぶ' : '未設定')));
    }
    return React.createElement("li", {
      key: index,
      "data-rhythm-monster-slot": index + 1,
      className: "rounded-xl border border-white/10 bg-slate-900/80 p-2.5"
    }, React.createElement("div", {
      className: "flex items-center gap-2.5"
    }, React.createElement("span", {
      className: "w-12 shrink-0 rounded-lg border border-fuchsia-300/40 py-1 text-center text-[11px] font-black leading-tight text-fuchsia-200"
    }, index + 1, "番目", timing), React.createElement("div", {
      className: "h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-slate-950"
    }, base && React.createElement(DyedMonsterImage, {
      baseId: masu.baseId,
      src: masuDisplayImageUrl(base),
      alt: masu.name,
      masuColors: getMasuColors(masu),
      draggable: false,
      className: "h-full w-full object-contain"
    })), React.createElement("div", {
      className: "min-w-0 flex-1"
    }, React.createElement("b", {
      className: "block truncate text-[13px] font-black"
    }, masu.name), React.createElement("small", {
      className: "block truncate text-[10px] text-slate-400"
    }, base?.name || masu.baseId, lineage ? ` / ${lineage.name}血統` : ''))), React.createElement("p", {
      "data-rhythm-monster-slot-ability": ability ? ability.id : 'none',
      className: `mt-2 rounded-lg border px-2 py-1.5 text-[11px] font-bold leading-relaxed ${rhythmAbilityTone(ability ? ability.id : '')}`
    }, ability ? React.createElement(React.Fragment, null, React.createElement("b", {
      className: "font-black"
    }, rhythmAbilityEmoji(ability.id), " ", ability.name), " — ", rhythmAbilityEffectText(ability)) : React.createElement(React.Fragment, null, "この血統の能力はまだ決まっていません。モンスターノーツにはなりますが、能力は出ません。")), React.createElement("div", {
      className: "mt-2 grid grid-cols-4 gap-1.5"
    }, React.createElement("button", {
      type: "button",
      "aria-label": `${index + 1}枠目を前へ`,
      disabled: index === 0,
      onClick: () => applyRhythmMonsterSlots(moveRhythmMonsterSlot(rhythmMonsterSlotIdsInUse, index, -1), '登場順を入れ替えました'),
      className: "min-h-[44px] rounded-lg border border-white/20 text-[12px] font-black text-slate-200 disabled:opacity-30"
    }, "↑ 前へ"), React.createElement("button", {
      type: "button",
      "aria-label": `${index + 1}枠目を後ろへ`,
      disabled: index >= rhythmMonsterSlots.length - 1,
      onClick: () => applyRhythmMonsterSlots(moveRhythmMonsterSlot(rhythmMonsterSlotIdsInUse, index, 1), '登場順を入れ替えました'),
      className: "min-h-[44px] rounded-lg border border-white/20 text-[12px] font-black text-slate-200 disabled:opacity-30"
    }, "↓ 後へ"), React.createElement("button", {
      type: "button",
      "data-rhythm-monster-replace": index + 1,
      "aria-label": `${index + 1}枠目の${masu.name}を入れ替える`,
      onClick: () => openPicker(index),
      className: "min-h-[44px] rounded-lg border border-fuchsia-300/50 text-[11px] font-black text-fuchsia-100"
    }, "入れ替え"), React.createElement("button", {
      type: "button",
      "data-rhythm-monster-remove": true,
      "aria-label": `${masu.name}を外す`,
      onClick: () => applyRhythmMonsterSlots(removeRhythmMonsterSlot(rhythmMonsterSlotIdsInUse, masu.id), `${masu.name}を外しました`),
      className: "min-h-[44px] rounded-lg border border-rose-300/50 text-[11px] font-black text-rose-200"
    }, "外す")));
  })), rhythmMonsterMessage && React.createElement("p", {
    "data-rhythm-monster-message": true,
    role: "status",
    className: "mt-2 text-[11px] font-bold text-amber-200"
  }, rhythmMonsterMessage), rhythmMonsterPickerOpen && React.createElement(ModalFrame, {
    label: "モンスターノーツにするマスモンを選ぶ",
    border: "border-fuchsia-400/70",
    onClose: () => setRhythmMonsterPickerOpen(false)
  }, React.createElement("h3", {
    className: "text-center text-base font-black text-fuchsia-100"
  }, target + 1, "番目に出すマスモン"), React.createElement("p", {
    className: "mt-1 text-center text-[10px] font-bold text-slate-400"
  }, "曲の約", Math.round((ratios[target] || 0) * 100), "%あたりで出ます", targetMasu ? `（いまは ${targetMasu.name}）` : ''), React.createElement("ul", {
    "data-rhythm-monster-picker": true,
    className: "mh-scroll mt-3 max-h-[55vh] [[data-mh-view-rotation=true]_&]:max-h-[55vw] space-y-1.5 overflow-y-auto"
  }, candidates.map(masu => {
    const base = ALL_PLAYER_MONSTERS[masu.baseId],
      issue = rhythmMonsterSlotReplaceIssue(rhythmMonsterSlotIdsInUse, target, masu.id, masuMons);
    const ability = rhythmSlotAbility(masu),
      at = slotOf(masu);
    const current = at === target;
    const label = at >= 0 && !current ? `${at + 1}番目に設定中` : issue ? RHYTHM_MONSTER_SLOT_ISSUE_TEXT[issue] : '';
    return React.createElement("li", {
      key: masu.id
    }, React.createElement("button", {
      type: "button",
      disabled: !!issue || current,
      onClick: () => {
        const next = replaceRhythmMonsterSlot(rhythmMonsterSlotIdsInUse, target, masu.id, masuMons);
        applyRhythmMonsterSlots(next, targetMasu ? `${target + 1}番目を ${masu.name} に入れ替えました` : `${masu.name}を${target + 1}番目に設定しました`);
        setRhythmMonsterPickerOpen(false);
      },
      className: `flex min-h-[56px] w-full items-center gap-2.5 rounded-xl border p-2 text-left ${issue || current ? 'border-white/10 bg-slate-900/40 opacity-50' : 'border-white/20 bg-slate-900/80 active:scale-[.98]'}`
    }, React.createElement("div", {
      className: "h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-slate-950"
    }, React.createElement(DyedMonsterImage, {
      baseId: masu.baseId,
      src: masuDisplayImageUrl(base),
      alt: "",
      masuColors: getMasuColors(masu),
      draggable: false,
      className: "h-full w-full object-contain"
    })), React.createElement("div", {
      className: "min-w-0 flex-1"
    }, React.createElement("b", {
      className: "block truncate text-[12px] font-black"
    }, masu.name, React.createElement("small", {
      className: "ml-1 text-[10px] font-bold text-slate-400"
    }, base.name)), React.createElement("span", {
      className: `mt-0.5 inline-block max-w-full truncate rounded-md border px-1.5 py-0.5 text-[10px] font-black ${rhythmAbilityTone(ability ? ability.id : '')}`
    }, ability ? `${rhythmAbilityEmoji(ability.id)}${ability.name}` : '能力なし')), (label || current) && React.createElement("small", {
      className: "shrink-0 text-right text-[10px] font-bold text-rose-300"
    }, current ? 'この枠のモンスター' : label)));
  }), candidates.length === 0 && React.createElement("li", {
    className: "rounded-xl border border-white/10 p-4 text-center text-[11px] font-bold text-slate-500"
  }, "設定できるマスモンがいません")), React.createElement("div", {
    className: "mt-3"
  }, React.createElement(ModalCloseButton, {
    onClick: () => setRhythmMonsterPickerOpen(false)
  }))));
};
const RHYTHM_PLAY_LOG_DEVICE_KEY = 'mh_rhythm_play_log_device_v1';
const RHYTHM_PLAY_LOG_VERSION = 1;
const rhythmPlayLogEncode = notes => (Array.isArray(notes) ? notes : []).map(note => {
  const judgment = note && note._rhythmFinalJudgment;
  if (!judgment) return '--';
  if (judgment === 'MISS') return 'zz';
  const held = (note.type === 'HOLD' || note.type === 'SLIDE') && note.holdJudgment && Number.isFinite(Number(note.holdDeltaMs));
  const delta = held ? Number(note.holdDeltaMs) : note._rhythmDeltaMs;
  if (typeof delta !== 'number' || !Number.isFinite(delta)) return '__';
  return Math.max(0, Math.min(1200, Math.round(delta) + 600)).toString(36).padStart(2, '0');
}).join('');
const rhythmPlayLogDeviceKey = async () => {
  const saved = await storeGet(RHYTHM_PLAY_LOG_DEVICE_KEY, null);
  if (typeof saved === 'string' && /^[0-9a-z]{8,40}$/.test(saved)) return saved;
  const made = Array.from({
    length: 20
  }, () => Math.floor(Math.random() * 36).toString(36)).join('');
  await storeSet(RHYTHM_PLAY_LOG_DEVICE_KEY, made);
  return made;
};
const rhythmPlayLogSend = async ({
  song,
  difficulty,
  rawChart,
  notes,
  settings,
  mirror,
  cleared
}) => {
  try {
    if (typeof sbSendRhythmPlayLog !== 'function') return false;
    if (typeof RHYTHM_DEMO_SONG_IDS === 'undefined' || !RHYTHM_DEMO_SONG_IDS.includes(song?.songId)) return false;
    const deltas = rhythmPlayLogEncode(notes);
    if (!deltas || deltas.length > 12000) return false;
    const deviceKey = await rhythmPlayLogDeviceKey();
    return await sbSendRhythmPlayLog({
      song_id: song.songId,
      difficulty: String(difficulty?.id || ''),
      fingerprint: rhythmChartFingerprint(rawChart),
      app_build: typeof BUILD_DATE === 'string' ? BUILD_DATE : '',
      device_key: deviceKey,
      judge_offset_ms: Math.round(Number(settings?.judgmentTimingOffsetMs) || 0),
      note_count: Array.isArray(notes) ? notes.length : 0,
      mirror: !!mirror,
      cleared: !!cleared,
      deltas,
      schema_version: RHYTHM_PLAY_LOG_VERSION
    });
  } catch {
    return false;
  }
};
const RHYTHM_TOUCH_DIAG_KEY = 'mh_rhythm_touch_diag_v1';
const RHYTHM_TOUCH_DIAG_KEEP = 20;
const RHYTHM_TOUCH_DIAG_VERSION = 1;
const RHYTHM_OUTSIDE_SLIDE_IN_SUBLANES = 1;
const rhythmTouchDiagPlayId = () => {
  let id = '';
  for (let i = 0; i < 12; i++) id += '0123456789abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 36)];
  return id;
};
const rhythmTouchDiagOf = ({
  song,
  difficulty,
  notes,
  inputTimes,
  inputLog,
  releaseLog,
  assist,
  mirror,
  cleared,
  frame
}) => {
  const bridge = RHYTHM_TOUCH_BRIDGE.snapshot(),
    miss = rhythmTouchNoInputMisses(notes, inputTimes);
  let perfTouch = null;
  try {
    perfTouch = RHYTHM_PERF.snapshot().touch || null;
  } catch {
    perfTouch = null;
  }
  return {
    song_id: String(song?.songId || ''),
    difficulty: String(difficulty?.id || ''),
    note_count: Array.isArray(notes) ? notes.length : 0,
    platform: rhythmTouchPlatform(),
    standalone: !!rhythmTouchStandalone(),
    stats: {
      ...bridge,
      inputs: Array.isArray(inputTimes) ? inputTimes.length : 0,
      misses: miss.misses,
      noInputMisses: miss.noInput,
      tapMiss: rhythmTapMissBreakdown(notes, inputLog),
      tapMissAlt: rhythmTapMissAltBreakdown(notes, inputLog),
      tapRel: rhythmTapReleaseBreakdown(notes, inputLog, releaseLog),
      outside: perfTouch?.outside || 0,
      ignored: perfTouch?.ignored || 0,
      gestures: perfTouch?.gestures || 0,
      assist: !!assist,
      mirror: !!mirror,
      cleared: !!cleared,
      playId: rhythmTouchDiagPlayId(),
      fixes: rhythmTouchFixesActive(),
      timing: RHYTHM_TIMING_DIAG.snapshot(),
      ...(frame && typeof frame === 'object' ? {
        frame
      } : {}),
      ...(typeof MH_SCREEN_TRAIL !== 'undefined' ? {
        scr: MH_SCREEN_TRAIL.compact(MH_SCREEN_TRAIL.sinceLast('play', 'start'))
      } : {})
    }
  };
};
const RHYTHM_TOUCH_DIAG_MON_MAX = RHYTHM_TOUCH_DIAG_STATS_MAX;
const rhythmTouchDiagWithMon = (diag, mon) => {
  if (!diag || !diag.stats || !Array.isArray(mon) || !mon.length) return diag;
  const list = mon.map(m => ({
    ...m
  }));
  const size = () => rhythmJsonbSizeEstimate({
    ...diag.stats,
    mon: list
  });
  for (let i = list.length - 1; i >= 0 && size() > RHYTHM_TOUCH_DIAG_MON_MAX; i--) {
    delete list[i].c;
    if (size() > RHYTHM_TOUCH_DIAG_MON_MAX) delete list[i].i;
  }
  while (list.length && size() > RHYTHM_TOUCH_DIAG_MON_MAX) list.pop();
  return list.length ? {
    ...diag,
    stats: {
      ...diag.stats,
      mon: list
    }
  } : diag;
};
const rhythmLifeBegin = (run, doc) => {
  if (!run) return;
  const s = run._touchLife || (run._touchLife = {
    g: 0,
    m: 0,
    h: 0,
    p: 0,
    e: 0,
    u: 0,
    r: 0,
    away: false
  });
  s.visible = doc.visibilityState === 'visible';
  s.last = null;
};
const rhythmLifeFrame = (s, now) => {
  if (!s.visible || s.away) return;
  if (s.last !== null) {
    const gap = now - s.last;
    if (gap >= 1000) {
      s.g++;
      s.m = Math.max(s.m, Math.round(gap));
    }
  }
  s.last = now;
};
const rhythmLifeLayout = (run, prev, next) => {
  if (prev !== next && run?._touchLife && !run.finished && !run.paused) run._touchLife.r++;
};
const rhythmLifeObserve = (readRun, win, doc) => {
  const observe = ev => {
    const run = readRun(),
      s = run?._touchLife;
    if (!s || run.finished) return;
    switch (ev.type) {
      case 'visibilitychange':
        s.visible = doc.visibilityState === 'visible';
        s.last = null;
        if (doc.visibilityState === 'hidden') s.h++;
        break;
      case 'pagehide':
        s.away = true;
        s.last = null;
        s.p++;
        break;
      case 'pageshow':
        s.away = false;
        s.visible = doc.visibilityState === 'visible';
        s.last = null;
        break;
      case 'error':
        if (!run.paused && ev.target === win) s.e++;
        break;
      case 'unhandledrejection':
        if (!run.paused) s.u++;
        break;
    }
  };
  const types = ['pagehide', 'pageshow', 'error', 'unhandledrejection'];
  for (const type of types) win.addEventListener(type, observe);
  doc.addEventListener('visibilitychange', observe);
  return () => {
    for (const type of types) win.removeEventListener(type, observe);
    doc.removeEventListener('visibilitychange', observe);
  };
};
const rhythmLifeLines = new WeakMap();
const rhythmLifeRemember = (diag, run, dungeon) => {
  try {
    const s = run._touchLife,
      scr = diag.stats.scr;
    if (!s || !Array.isArray(scr) || !scr.length || scr.length >= 10 || !scr[0].startsWith('0:play:start:')) return;
    const items = MH_SCREEN_TRAIL.sinceLast('play', 'start');
    if (items.length !== scr.length) return;
    const elapsed = Math.round((Date.now() - items[0].t) / 100) / 10;
    if (!Number.isFinite(elapsed) || elapsed < 0) return;
    const n = v => Math.min(99, v);
    const q = dungeon?.quest ? 2 : dungeon ? 1 : 0;
    const line = elapsed + ':life1:g' + n(s.g) + ',m' + Math.min(60000, s.m) + ',h' + n(s.h) + ',p' + n(s.p) + ',e' + n(s.e) + ',u' + n(s.u) + ',r' + n(s.r) + ',q' + q;
    if (line.length <= 60 && scr.reduce((len, v) => len + v.length, line.length) <= 400) rhythmLifeLines.set(diag, line);
  } catch {}
};
const rhythmLifeForPost = diag => {
  try {
    const line = rhythmLifeLines.get(diag);
    if (line) {
      const stats = {
        ...diag.stats,
        scr: [...diag.stats.scr, line]
      };
      if (rhythmJsonbSizeEstimate(stats) <= RHYTHM_TOUCH_DIAG_STATS_MAX) return {
        ...diag,
        stats
      };
    }
  } catch {}
  return diag;
};
const rhythmTouchDiagRecord = async diag => {
  try {
    const saved = await storeGet(RHYTHM_TOUCH_DIAG_KEY, []);
    const list = Array.isArray(saved) ? saved.filter(item => item && typeof item === 'object') : [];
    list.push({
      ...diag,
      at: Date.now()
    });
    await storeSet(RHYTHM_TOUCH_DIAG_KEY, list.slice(-RHYTHM_TOUCH_DIAG_KEEP));
  } catch {}
  try {
    if (typeof sbSendRhythmTouchDiag !== 'function' || !RHYTHM_DEMO_SONG_IDS.includes(diag.song_id)) return false;
    diag = rhythmLifeForPost(diag);
    const deviceKey = await rhythmPlayLogDeviceKey();
    return await sbSendRhythmTouchDiag({
      device_key: deviceKey,
      app_build: typeof BUILD_DATE === 'string' ? BUILD_DATE : '',
      platform: diag.platform,
      standalone: diag.standalone,
      song_id: diag.song_id,
      difficulty: diag.difficulty,
      note_count: Math.max(1, diag.note_count),
      stats: rhythmTouchDiagFitStats(diag.stats),
      schema_version: RHYTHM_TOUCH_DIAG_VERSION
    });
  } catch {
    return false;
  }
};
const rhythmTouchDiagReport = async report => {
  if (!report || !report.playId) return false;
  try {
    const saved = await storeGet(RHYTHM_TOUCH_DIAG_KEY, []);
    if (Array.isArray(saved)) {
      const list = saved.filter(item => item && typeof item === 'object');
      const hit = list.find(item => item.stats && item.stats.playId === report.playId);
      if (hit) {
        hit.reported = true;
        await storeSet(RHYTHM_TOUCH_DIAG_KEY, list.slice(-RHYTHM_TOUCH_DIAG_KEEP));
      }
    }
  } catch {}
  try {
    if (typeof sbSendRhythmTouchDiag !== 'function' || !RHYTHM_DEMO_SONG_IDS.includes(report.song_id)) return false;
    const deviceKey = await rhythmPlayLogDeviceKey();
    return await sbSendRhythmTouchDiag({
      device_key: deviceKey,
      app_build: typeof BUILD_DATE === 'string' ? BUILD_DATE : '',
      platform: report.platform,
      standalone: !!report.standalone,
      song_id: report.song_id,
      difficulty: report.difficulty,
      note_count: Math.max(1, report.note_count),
      stats: {
        kind: 'report',
        playId: report.playId
      },
      schema_version: RHYTHM_TOUCH_DIAG_VERSION
    });
  } catch {
    return false;
  }
};
const rhythmTouchDiagStray = async info => {
  try {
    if (!info || typeof sbSendRhythmTouchDiag !== 'function' || !RHYTHM_DEMO_SONG_IDS.includes(info.song_id)) return false;
    const deviceKey = await rhythmPlayLogDeviceKey();
    const scr = typeof MH_SCREEN_TRAIL !== 'undefined' ? MH_SCREEN_TRAIL.compact(MH_SCREEN_TRAIL.list().slice(-12)) : [];
    return await sbSendRhythmTouchDiag({
      device_key: deviceKey,
      app_build: typeof BUILD_DATE === 'string' ? BUILD_DATE : '',
      platform: rhythmTouchPlatform(),
      standalone: !!rhythmTouchStandalone(),
      song_id: info.song_id,
      difficulty: info.difficulty,
      note_count: 1,
      stats: {
        kind: 'stray',
        to: String(info.to || '').slice(0, 60),
        scr
      },
      schema_version: RHYTHM_TOUCH_DIAG_VERSION
    });
  } catch {
    return false;
  }
};
const RHYTHM_CHART_NOTES_KEY = 'mh_rhythm_chart_notes_v1';
const RHYTHM_CHART_NOTE_SEGMENT_MS = 8000;
const RHYTHM_CHART_NOTE_MARKS = ['', 'good', 'bad'];
const normalizeRhythmChartNotes = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
const rhythmChartFingerprint = chart => {
  const notes = Array.isArray(chart?.notes) ? chart.notes : [];
  const times = notes.map(note => Number(note.timeMs)).filter(Number.isFinite).sort((a, b) => a - b);
  return `${notes.length}:${times.length ? Math.round(times[0]) : 0}:${times.length ? Math.round(times[times.length - 1]) : 0}`;
};
const RHYTHM_SOLO_RESULT_CSS = `/* 適用はソロ通常演奏だけ。変更するのは見た目で、DOM・成績・操作はそのまま。 */
[data-rhythm-result][data-mb-ticket=solo] {
 --bqt-night:#101126;--bqt-ink:#121629;--bqt-line:#444b67;--bqt-text:#eef1ff;--bqt-paper:#e9ebfd;--bqt-frost:#92f4fd;
 background:#111225;color:var(--bqt-text);
}
[data-mb-ticket=solo] [data-rhythm-result-backdrop] {opacity:.09}
[data-mb-ticket=solo] [data-rhythm-result-scroll] {padding-inline:clamp(9px,2.6cqw,18px);}
[data-mb-ticket=solo] [data-rhythm-result-song] {
 position:relative;isolation:isolate; background:linear-gradient(115deg,#303161 0%,#252355 54%,#322359 100%);
 border:0; border-radius:0; padding:10px 12px; min-width:0;
}
[data-mb-ticket=solo] [data-rhythm-result-song]::before {
 content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;
 background:repeating-linear-gradient(-62deg,transparent 0 13px,#9380ff12 13px 14px);
 clip-path:polygon(64% 0,100% 0,100% 100%,48% 100%);
}
[data-mb-ticket=solo] [data-rhythm-result-jacket] {border:1px solid #9391bc88;border-radius:0;box-shadow:3px 3px #101225;}
[data-mb-ticket=solo] [data-rhythm-result-song-name] {font-size:clamp(15px,4.2cqw,22px);font-weight:900;}
[data-mb-ticket=solo] [data-rhythm-result-rank] {
 transform:none; border:0;border-left:1px solid #a7a7ed7a;border-radius:0;
 width:clamp(54px,17cqw,80px);height:65px; font-size:43px;line-height:1; background:transparent;box-shadow:none;
}
[data-mb-ticket=solo] [data-rhythm-result-title-ribbon] {
 transform:none;bottom:-1px;right:-1px;box-shadow:none;background:#ffcd54;
 font-size:8px;padding:2px 4px;border-radius:0;
}
[data-mb-ticket=solo] [data-rhythm-result-score-card] {
 color:#101629; margin-top:0; padding:9px 12px 10px;border:0;border-radius:0;
 background:var(--bqt-paper);border-bottom:4px solid #aaa8d5;position:relative;
}
[data-mb-ticket=solo] [data-rhythm-result-score-card] > div:first-child small:first-child {color:#424765;font-style:normal;letter-spacing:.2em;}
[data-mb-ticket=solo] [data-rhythm-result-score]{--mh-result-score-max:55px;color:#121629;text-shadow:none; font-weight:950;letter-spacing:-.045em;line-height:.99;}
[data-mb-ticket=solo] [data-rhythm-result-score-card] [data-rhythm-result-clear] {border:0;border-radius:0;padding:0;background:none;column-gap:7px;margin-block:4px 2px;}
[data-mb-ticket=solo] [data-rhythm-result-score-card] [data-rhythm-result-clear] b{background:#096958;color:white;-webkit-text-fill-color:white;border-radius:0;padding:3px 7px;letter-spacing:.06em;font-size:12px;line-height:1;text-shadow:none;filter:none;}
[data-mb-ticket=solo] [data-rhythm-result-score-card] [data-rhythm-result-clear] small {color:#2c3c52;font-size:10px;}
[data-mb-ticket=solo] [data-rhythm-result-score-card] [data-rhythm-result-clear][data-cleared=false] b {background:#8c1850;}
[data-mb-ticket=solo] [data-rhythm-result-score-card] [data-rhythm-record-prev]{color:#493023}
[data-mb-ticket=solo] [data-rhythm-result-score-card] [data-rhythm-record-gain]{color:#173f33;background:#d8f4e5;border-color:#527b6b;}
[data-mb-ticket=solo] [data-rhythm-result-score-card]>div:has(>[data-rhythm-result-best]) { border-color:#aaaac8; padding-top:5px; }
[data-mb-ticket=solo] [data-rhythm-result-score-card]>div:has(>[data-rhythm-result-best]) > * {color:#252d49;}
[data-mb-ticket=solo] [data-rhythm-next-rank] {color:#354460;}
[data-mb-ticket=solo] [data-rhythm-next-rank] b{color:#53318a;}
[data-mb-ticket=solo] [data-rhythm-result-vs-best] [data-rhythm-best-diff]{color:#70305b;}
[data-mb-ticket=solo] [data-rhythm-result-vs-best] [data-rhythm-best-diff][data-reached="1"]{color:#155c4f;}
[data-mb-ticket=solo] [data-rhythm-result-vs-best-gauge]{background:#b9bddb;border-radius:0;height:4px;}
[data-mb-ticket=solo] [data-rhythm-result-vs-best-fill]{background:#5e49ac;box-shadow:none;border-radius:0;}
[data-mb-ticket=solo] [data-rhythm-result-vs-best-mark]{background:#271f58;box-shadow:none;}
[data-mb-ticket=solo] [data-rhythm-result-vs-best-mark] small {color:#392e54}
[data-mb-ticket=solo] [data-rhythm-result-ratio]{height:3px;border-radius:0;margin-bottom:0;}
[data-mb-ticket=solo] [data-rhythm-result-judgments]{gap:0;border-color:transparent;background:#17182e;min-width:0;}
[data-mb-ticket=solo] [data-rhythm-result-judgment-table]{border:0;background:none;border-radius:0;gap:0;padding:5px 9px;align-content:stretch;font-size:12px;font-style:normal;line-height:1.3;}
[data-mb-ticket=solo] [data-rhythm-result-judgment-table] :is(dt,dd){padding-block:3px;border-bottom:1px solid #343752;align-content:center;min-width:0;}
[data-mb-ticket=solo] [data-rhythm-result-judgment-table] :is(dt,dd):nth-last-child(-n+2){border:0;}
[data-mb-ticket=solo] [data-rhythm-result-judgment-table] dt {letter-spacing:.015em;}
[data-mb-ticket=solo] [data-rhythm-result-judgment-table] dd {font-weight:800;}
[data-mb-ticket=solo] [data-rhythm-result-combo]{border-radius:0;background:#26233e;border:0;border-left:1px solid #67617d;width:36%;padding:8px;}
[data-mb-ticket=solo] [data-rhythm-result-combo]>small:first-child {color:#f3defc;font-size:10px;letter-spacing:.07em;}
[data-mb-ticket=solo] [data-rhythm-max-combo] {font-size:34px;color:#fff5ff;}
[data-mb-ticket=solo] [data-rhythm-result-combo] :is([data-rhythm-result-fast],[data-rhythm-result-slow]){border-radius:0;background:none;text-align:start;border-top:2px solid currentColor;padding-top:2px;font-size:9px;}
[data-mb-ticket=solo] [data-rhythm-result-combo] [data-rhythm-result-fast]{color:#a1efff;}
[data-mb-ticket=solo] [data-rhythm-result-combo] [data-rhythm-result-slow]{color:#f0b4ff;}
[data-mb-ticket=solo] [data-rhythm-result-actions]{background:#131529;border-top:1px solid #666280;}
[data-mb-ticket=solo] [data-rhythm-result-actions] .mhg-plate{position:relative;isolation:isolate;background:transparent;border:0;border-radius:0;box-shadow:none;color:#081c2c;text-shadow:none;}
[data-mb-ticket=solo] [data-rhythm-result-actions] .mhg-plate:not(.thin)::before{
 display:block;content:"";position:absolute;z-index:-1;inset:0;width:auto;height:auto;background:var(--bqt-frost);border:0;border-radius:0;opacity:1;
 clip-path:polygon(9px 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%,0 9px);
 box-shadow:inset 0 -3px #4cb7cf;
}
[data-mb-ticket=solo] [data-rhythm-result-actions] .mhg-plate:not(.thin) span{color:#081c2c;text-shadow:none;}
[data-mb-ticket=solo] [data-rhythm-result-actions] .mhg-plate.thin{background:#15182b;color:#dbe8ff;border:1px solid #626987;}
[data-mb-ticket=solo] [data-rhythm-result-actions] .mhg-plate.thin::before{display:none;}
[data-mb-ticket=solo] [data-rhythm-result-actions] .mhg-plate.thin span{color:#dbe8ff;}
[data-mb-ticket=solo] [data-rhythm-result-actions] .mhg-plate:active{transform:translateY(1px);}
[data-mb-ticket=solo] [data-rhythm-result-actions] button:focus-visible{outline:2px solid white;outline-offset:-3px;}
@container (min-width:680px){
 [data-mb-ticket=solo] [data-rhythm-result-song]{padding-block:5px;}
 [data-mb-ticket=solo] [data-rhythm-result-score-card]{min-height:190px;}
 [data-mb-ticket=solo] [data-rhythm-result-score]{--mh-result-score-max:39px;}
 [data-mb-ticket=solo] [data-rhythm-result-judgment-table]{font-size:12px;}
 [data-mb-ticket=solo] [data-rhythm-result-combo]{width:36%;}
}
@container (max-width:350px){
 [data-mb-ticket=solo] [data-rhythm-result-scroll]{padding-inline:8px;}
 [data-mb-ticket=solo] [data-rhythm-result-score-card]{padding-inline:9px;}
 [data-mb-ticket=solo] [data-rhythm-result-judgment-table]{font-size:11.5px;}
 [data-mb-ticket=solo] [data-rhythm-result-combo]{width:37%;}
}
/* 縦はスコアの下を目標2列に分け、自己ベスト線と「次のランク」を区別して読む。 */
@container (max-width:679px) {
 [data-mb-ticket=solo] [data-rhythm-result-score-card] {display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:0 13px;}
 [data-mb-ticket=solo] [data-rhythm-result-score-card]>div:first-child{grid-column:1/-1;padding-bottom:5px;}
 [data-mb-ticket=solo] [data-rhythm-result-score-card]>div:has(>[data-rhythm-result-best]){
  grid-column:1;grid-row:2;display:flex;align-items:flex-start;flex-direction:column;justify-content:start;gap:0;margin:0;
 }
 [data-mb-ticket=solo] [data-rhythm-result-score-card] [data-rhythm-result-best]{font-size:16px;}
 [data-mb-ticket=solo] [data-rhythm-result-score-card] [data-rhythm-next-rank]{grid-row:3;grid-column:1;line-height:1.25;font-size:10px;}
 [data-mb-ticket=solo] [data-rhythm-result-score-card] [data-rhythm-result-vs-best]{grid-column:2;grid-row:2/span 2;border-top:1px solid #aaaac8;margin:0;padding:9px 4px 0 5px;}
 [data-mb-ticket=solo] [data-rhythm-result-score-card] [data-rhythm-best-diff]{font-size:10.5px;line-height:1.4;}
 [data-mb-ticket=solo] [data-rhythm-result-score-card]:not(:has([data-rhythm-result-vs-best])) [data-rhythm-next-rank]{grid-column:1/-1;}
}
[data-mb-ticket=solo] [data-rhythm-result-score-card][data-new-record="1"] [data-rhythm-result-score]{background:none;color:#46247a;-webkit-text-fill-color:currentColor;filter:none;}
[data-mb-ticket=solo] [data-rhythm-result-score-card][data-new-record="1"]{border-bottom-color:#8062a0;}`;
const RhythmResultMoreHint = ({
  label,
  inline = false
}) => {
  const [more, setMore] = React.useState(false);
  React.useEffect(() => {
    const box = document.querySelector('[data-rhythm-result-scroll]');
    if (!box) return undefined;
    const update = () => {
      const targets = [...box.querySelectorAll('[data-rhythm-result-beat-points],[data-rhythm-live-log]')];
      const last = targets[targets.length - 1];
      const seen = !!last && last.getBoundingClientRect().top < box.getBoundingClientRect().bottom - 28;
      setMore(!seen && box.scrollHeight - box.scrollTop - box.clientHeight > 24);
    };
    update();
    box.addEventListener('scroll', update, {
      passive: true
    });
    window.addEventListener('resize', update);
    const t = setTimeout(update, 600);
    return () => {
      box.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      clearTimeout(t);
    };
  }, []);
  if (!more) return null;
  if (inline) return React.createElement("div", {
    "data-rhythm-result-more": "inline",
    "aria-hidden": "true",
    className: "pointer-events-none hidden w-[4.5rem] shrink-0 items-center justify-center self-stretch rounded-xl border border-white/15 bg-slate-900 px-1 text-center text-[10px] font-black leading-tight text-slate-200 landscape:flex"
  }, "▼ 下に", String(label).split('・').map(item => React.createElement(React.Fragment, {
    key: item
  }, React.createElement("br", null), item)));
  return React.createElement("div", {
    "data-rhythm-result-more": true,
    "aria-hidden": "true",
    className: "pointer-events-none mb-1 flex justify-center landscape:hidden"
  }, React.createElement("span", {
    className: "rounded-full border border-white/15 bg-slate-900 px-3 py-0.5 text-[10px] font-black leading-4 text-slate-200"
  }, "▼ 下に ", label));
};
const RhythmChartNotePanel = ({
  song,
  difficulty,
  chart
}) => {
  const durationMs = Math.max(RHYTHM_CHART_NOTE_SEGMENT_MS, Number(song?.playDurationMs) || Number(chart?.durationMs) || 0);
  const count = Math.ceil(durationMs / RHYTHM_CHART_NOTE_SEGMENT_MS);
  const key = `${song?.songId || ''}|${difficulty?.id || ''}`;
  const fingerprint = rhythmChartFingerprint(chart);
  const [marks, setMarks] = useState(() => Array.from({
    length: count
  }, () => ''));
  const [memo, setMemo] = useState('');
  const [status, setStatus] = useState('');
  useEffect(() => {
    let alive = true;
    storeGet(RHYTHM_CHART_NOTES_KEY, {}).then(value => {
      if (!alive) return;
      const saved = normalizeRhythmChartNotes(value)[key];
      if (!saved || saved.fingerprint !== fingerprint) return;
      const list = Array.isArray(saved.marks) ? saved.marks : [];
      setMarks(Array.from({
        length: count
      }, (_, i) => RHYTHM_CHART_NOTE_MARKS.includes(list[i]) ? list[i] : ''));
      setMemo(typeof saved.memo === 'string' ? saved.memo : '');
    });
    return () => {
      alive = false;
    };
  }, [key, fingerprint, count]);
  const entry = () => ({
    songId: song?.songId || '',
    displayName: song?.displayName || '',
    difficulty: difficulty?.id || '',
    level: Number(chart?.level) || 0,
    fingerprint,
    segmentMs: RHYTHM_CHART_NOTE_SEGMENT_MS,
    marks,
    memo: memo.slice(0, 1000),
    savedAt: new Date().toISOString()
  });
  const save = async () => {
    const all = normalizeRhythmChartNotes(await storeGet(RHYTHM_CHART_NOTES_KEY, {}));
    const ok = await storeSet(RHYTHM_CHART_NOTES_KEY, {
      ...all,
      [key]: entry()
    });
    setStatus(ok ? '保存しました' : '保存できませんでした');
  };
  const copy = async () => {
    const text = JSON.stringify({
      kind: 'monhero-rhythm-chart-note',
      version: 1,
      ...entry()
    });
    try {
      await navigator.clipboard.writeText(text);
      setStatus('コピーしました。チャットへ貼ってください');
    } catch {
      setStatus('コピーできませんでした');
    }
  };
  const cycle = i => setMarks(list => list.map((mark, k) => k !== i ? mark : RHYTHM_CHART_NOTE_MARKS[(RHYTHM_CHART_NOTE_MARKS.indexOf(mark) + 1) % RHYTHM_CHART_NOTE_MARKS.length]));
  return React.createElement("div", {
    "data-rhythm-chart-note": true,
    className: "mx-auto my-3 max-w-md rounded-2xl border border-amber-300/50 bg-slate-900/80 p-3 text-left"
  }, React.createElement("div", {
    className: "flex items-baseline justify-between"
  }, React.createElement("b", {
    className: "text-[11px] font-black tracking-wider text-amber-200"
  }, "譜面メモ（DEBUG）"), React.createElement("small", {
    className: "text-[9px] font-bold text-slate-400"
  }, "区間を押すたびに 👍 → 👎 → なし")), React.createElement("div", {
    className: "mt-2 grid grid-cols-6 gap-1"
  }, marks.map((mark, i) => React.createElement("button", {
    key: i,
    "data-rhythm-chart-note-segment": i,
    "data-mark": mark || 'none',
    onClick: () => cycle(i),
    className: `min-h-[40px] rounded-lg border text-[9px] font-black tabular-nums ${mark === 'good' ? 'border-emerald-300 bg-emerald-800/70 text-emerald-50' : mark === 'bad' ? 'border-rose-300 bg-rose-900/70 text-rose-50' : 'border-white/15 bg-slate-800/70 text-slate-300'}`
  }, React.createElement("span", {
    className: "block"
  }, rhythmClockLabel(i * RHYTHM_CHART_NOTE_SEGMENT_MS)), React.createElement("span", {
    className: "block text-[11px]"
  }, mark === 'good' ? '👍' : mark === 'bad' ? '👎' : '・')))), React.createElement("textarea", {
    "data-rhythm-chart-note-memo": true,
    value: memo,
    onChange: e => setMemo(e.target.value),
    maxLength: 1000,
    rows: 2,
    placeholder: "気になったところ（例: 1:20 のフリックが音と合っていない）",
    className: "mt-2 w-full rounded-lg border border-white/15 bg-slate-950/80 p-2 text-[11px] font-bold text-slate-100"
  }), React.createElement("div", {
    className: "mt-2 grid grid-cols-2 gap-2"
  }, React.createElement("button", {
    "data-rhythm-chart-note-save": true,
    onClick: save,
    className: "min-h-[44px] rounded-xl bg-amber-700 text-[12px] font-black"
  }, "保存"), React.createElement("button", {
    "data-rhythm-chart-note-copy": true,
    onClick: copy,
    className: "min-h-[44px] rounded-xl bg-slate-700 text-[12px] font-black"
  }, "コピー")), status && React.createElement("p", {
    "data-rhythm-chart-note-status": true,
    className: "mt-1 text-center text-[10px] font-bold text-amber-100"
  }, status));
};
const rhythmHudInitial = () => ({
  score: 0,
  combo: 0,
  last: '',
  lastPrecise: false,
  fastSlow: '',
  lastDeltaMs: null,
  skyLast: '',
  skyLastPrecise: false,
  skyFastSlow: '',
  skyDeltaMs: null,
  counts: null,
  life: RHYTHM_LIFE_MAX,
  tickBroken: false,
  nodeCap: false
});
const rhythmNoteIsSky = note => rhythmNoteSkyHeight(note) > 0 || rhythmSlideHasSky(note);
const RHYTHM_PLAY_WATCH = {
  hud: null,
  songId: '',
  timeMs: 0,
  frames: 0,
  jd: null,
  jx: null
};
const RHYTHM_PLAY_WATCH_CODES = {
  MARVELOUS: 0,
  EXCELLENT: 1,
  GREAT: 2,
  GOOD: 3,
  BAD: 4,
  MISS: 5
};
const rhythmCreateHud = () => {
  let state = rhythmHudInitial();
  const subs = new Set();
  return {
    get: () => state,
    set(patch) {
      state = {
        ...state,
        ...patch
      };
      subs.forEach(fn => fn());
    },
    subscribe(fn) {
      subs.add(fn);
      return () => {
        subs.delete(fn);
      };
    }
  };
};
const useRhythmHud = hud => React.useSyncExternalStore(hud.subscribe, hud.get);
const useRhythmHudPick = (hud, pick) => React.useSyncExternalStore(hud.subscribe, () => pick(hud.get()));
const rhythmHudCountsState = (c, h) => {
  if (!c) return '';
  if (h && h.tickBroken) return 'broken';
  if ((Number(c.BAD) || 0) + (Number(c.MISS) || 0) > 0) return 'broken';
  return (Number(c.EXCELLENT) || 0) + (Number(c.GREAT) || 0) + (Number(c.GOOD) || 0) > 0 || h && h.nodeCap ? 'FC' : 'AM';
};
const rhythmHudScoreSize = big => big ? 'clamp(18px,5.4cqw,22px)' : 'clamp(20px,6.2cqw,24px)';
const RhythmHudScore = ({
  hud,
  maxScore,
  bestScore,
  rankFx = true
}) => {
  const rank = useRhythmHudPick(hud, h => rhythmRankForScore(h.score)),
    big = useRhythmHudPick(hud, h => h.score >= 1000000);
  const rankBadgeRef = useRef(null),
    rankRingRef = useRef(null),
    rankPopRef = useRef(null),
    rankSeenRef = useRef(rank),
    scoreRef = useRef(null);
  const writeScore = useCallback(() => {
    const el = scoreRef.current;
    if (!el) return;
    const text = Number(hud.get().score || 0).toLocaleString();
    if (el._mhText !== text) {
      rhythmHudSetText(el, text);
      el._mhText = text;
    }
  }, [hud]);
  const setScoreRef = useCallback(el => {
    scoreRef.current = el;
    if (el) writeScore();
  }, [writeScore]);
  React.useLayoutEffect(() => hud.subscribe(writeScore), [hud, writeScore]);
  React.useLayoutEffect(() => {
    writeScore();
  });
  useEffect(() => {
    const prev = rankSeenRef.current;
    rankSeenRef.current = rank;
    if (!rankFx || prev === rank) return;
    const order = id => RHYTHM_RANKS.findIndex(item => item.id === id);
    if (!(order(rank) >= 0 && order(rank) < order(prev) && order(rank) <= order('S'))) return;
    try {
      const badge = rankBadgeRef.current,
        ring = rankRingRef.current,
        pop = rankPopRef.current;
      if (badge && typeof badge.animate === 'function') badge.animate([{
        transform: 'scale(1)'
      }, {
        transform: 'scale(1.4)',
        offset: .28
      }, {
        transform: 'scale(1)'
      }], {
        duration: 620,
        easing: 'cubic-bezier(.2,.9,.3,1.2)'
      });
      if (ring && typeof ring.animate === 'function') ring.animate([{
        opacity: 1,
        transform: 'scale(.8)'
      }, {
        opacity: 0,
        transform: 'scale(2.4)'
      }], {
        duration: 760,
        easing: 'ease-out'
      });
      if (pop && typeof pop.animate === 'function') {
        pop.textContent = `${rank} RANK!`;
        pop.animate([{
          opacity: 0,
          transform: 'translateY(4px) scale(.7)'
        }, {
          opacity: 1,
          transform: 'translateY(0) scale(1.1)',
          offset: .18
        }, {
          opacity: 1,
          transform: 'translateY(0) scale(1)',
          offset: .75
        }, {
          opacity: 0,
          transform: 'translateY(-6px) scale(1)'
        }], {
          duration: 1500,
          easing: 'ease-out'
        });
      }
    } catch (_) {}
  }, [rank, rankFx]);
  return React.createElement("div", {
    className: "flex items-center gap-1.5"
  }, React.createElement("div", {
    ref: rankBadgeRef,
    "data-rhythm-rank-badge": true,
    className: `relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-current bg-slate-950/85 landscape:h-8 landscape:w-8 ${RHYTHM_RANK_COLORS[rank]}`,
    style: {
      boxShadow: '0 2px 0 rgba(2,6,23,.9)'
    }
  }, React.createElement("b", {
    "data-rhythm-rank": true,
    className: "text-base font-black leading-none"
  }, rank), rankFx && React.createElement(React.Fragment, null, React.createElement("i", {
    ref: rankRingRef,
    "data-rhythm-rank-ring": true,
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      inset: -3,
      borderRadius: '9999px',
      border: '2px solid currentColor',
      boxShadow: '0 0 12px currentColor',
      opacity: 0,
      pointerEvents: 'none'
    }
  }), React.createElement("b", {
    ref: rankPopRef,
    "data-rhythm-rank-pop": true,
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      left: -2,
      top: '100%',
      marginTop: 2,
      zIndex: 2,
      whiteSpace: 'nowrap',
      fontSize: 11,
      fontWeight: 900,
      fontStyle: 'italic',
      lineHeight: 1,
      padding: '2px 6px',
      borderRadius: 9999,
      background: 'rgba(2,6,23,.88)',
      boxShadow: '0 0 10px currentColor',
      textShadow: '0 0 6px currentColor',
      opacity: 0,
      pointerEvents: 'none'
    }
  }))), React.createElement("b", {
    ref: setScoreRef,
    "data-rhythm-score": true,
    className: "block min-w-0 font-black leading-none tabular-nums",
    style: {
      fontSize: rhythmHudScoreSize(big),
      letterSpacing: '.01em',
      textShadow: '0 2px 0 rgba(2,6,23,.9)'
    }
  }));
};
const RhythmHudCombo = ({
  hud,
  settings,
  assistOn,
  comboPosition,
  isLandscape,
  comboRef,
  comboRingRef,
  stageOk = false
}) => {
  const comboOn = useRhythmHudPick(hud, h => h.combo > 0),
    comboTier = useRhythmHudPick(hud, h => h.combo > 0 ? rhythmComboTier(h.combo) : 0),
    countsState = useRhythmHudPick(hud, h => rhythmHudCountsState(h.counts, h));
  const numRef = useRef(null);
  const writeNum = useCallback(() => {
    const el = numRef.current;
    if (!el) return;
    const v = Number(hud.get().combo) || 0,
      stage = stageOk && RHYTHM_STAGE_HUD.active;
    if (el._mhStage !== stage) {
      if (stage) el.setAttribute('data-stage-hud', '1');else el.removeAttribute('data-stage-hud');
      el._mhStage = stage;
    }
    const text = stage ? v > 0 ? '0'.repeat(String(v).length) : '' : String(v);
    if (el._mhText !== text) {
      rhythmHudSetText(el, text);
      el._mhText = text;
    }
    if (stage) RHYTHM_STAGE_HUD.combo(el, v, v > 0 ? rhythmComboTier(v) : 0);
  }, [hud, stageOk]);
  const setNumRef = useCallback(el => {
    numRef.current = el;
    if (typeof comboRef === 'function') comboRef(el);else if (comboRef) comboRef.current = el;
    if (el) writeNum();else if (stageOk && RHYTHM_STAGE_HUD.active) RHYTHM_STAGE_HUD.combo(null, 0, 0);
  }, [comboRef, writeNum, stageOk]);
  React.useLayoutEffect(() => hud.subscribe(writeNum), [hud, writeNum]);
  React.useLayoutEffect(() => {
    writeNum();
    if (stageOk) RHYTHM_STAGE_HUD.dirty();
  });
  if (settings.comboDisplay === false || !comboOn) return null;
  const comboStatus = settings.comboStatusDisplay === false || assistOn || !countsState || countsState === 'broken' ? '' : countsState;
  return React.createElement("div", {
    "data-rhythm-combo-box": true,
    "data-combo-status": comboStatus,
    "data-combo-tier": String(comboTier),
    "data-combo-pos": comboPosition,
    "data-combo-wide": isLandscape ? '1' : '',
    "aria-hidden": "true",
    style: {
      '--mh-combo-opacity': rhythmFiniteInRange(settings.comboOpacity, RHYTHM_COMBO_OPACITY_MIN, RHYTHM_COMBO_OPACITY_MAX, 100) / 100
    },
    className: "pointer-events-none absolute z-[2] text-center"
  }, React.createElement("b", {
    ref: setNumRef,
    "data-rhythm-combo": true,
    "data-combo-tier": String(comboTier),
    className: "block font-black leading-none tabular-nums text-white",
    style: {
      '--mh-combo-scale': rhythmComboTierScale(comboTier),
      '--mh-combo-size': rhythmFiniteInRange(settings.comboSize, RHYTHM_COMBO_SIZE_MIN, RHYTHM_COMBO_SIZE_MAX, 100) / 100
    }
  }), settings.comboMilestoneFx === true && React.createElement("i", {
    ref: comboRingRef,
    "data-rhythm-combo-ring": true,
    "aria-hidden": "true"
  }), React.createElement("span", {
    "data-rhythm-combo-label": true,
    className: "mt-1 block font-black leading-none tracking-[0.36em]"
  }, "COMBO"), comboStatus && React.createElement("span", {
    "data-rhythm-combo-status-mark": comboStatus,
    className: "block font-black leading-none"
  }, comboStatus === 'AM' ? 'ALL MARVELOUS' : 'FULL COMBO'));
};
const RhythmHudLife = ({
  hud,
  settings,
  isLandscape,
  lifeBoxRef,
  lifeDamageRef
}) => {
  const life = useRhythmHudPick(hud, h => Math.ceil(Number(h.life) || 0));
  const lifeRatio = rhythmLifeRatio(life),
    lifeState = rhythmLifeState(life);
  return React.createElement("div", {
    ref: lifeBoxRef,
    "data-rhythm-life": true,
    "data-life-state": lifeState,
    "data-life-wide": isLandscape ? '1' : '',
    style: {
      '--mh-life-scale': rhythmFiniteInRange(settings.lifeDisplaySize, RHYTHM_LIFE_SIZE_MIN, RHYTHM_LIFE_SIZE_MAX, 150) / 100
    },
    className: "relative flex flex-nowrap items-center justify-end gap-x-1"
  }, React.createElement("span", {
    "aria-hidden": "true",
    "data-rhythm-life-heart": true,
    className: "leading-none text-rose-400",
    style: {
      textShadow: '0 1px 0 rgba(2,6,23,.92)'
    }
  }, lifeState === 'down' ? '💔' : '♥'), React.createElement("div", {
    "data-rhythm-life-track": true,
    className: "relative rounded-full border bg-slate-950/80"
  }, React.createElement("i", {
    "data-rhythm-life-bar": true,
    "aria-hidden": "true",
    className: "absolute inset-y-0 left-0 rounded-full",
    style: {
      width: '100%',
      backgroundColor: lifeRatio > .5 ? '#2dd4bf' : lifeRatio > .25 ? '#fbbf24' : '#f43f5e',
      clipPath: `inset(0 ${(100 - lifeRatio * 100).toFixed(1)}% 0 0 round 999px)`,
      transition: settings.lightweightMode ? 'none' : 'clip-path 140ms linear'
    }
  })), React.createElement("b", {
    "data-rhythm-life-value": true,
    className: "font-black leading-none tabular-nums text-slate-200",
    style: {
      textShadow: '0 2px 0 rgba(2,6,23,.9)'
    }
  }, lifeState === 'down' ? 'DOWN' : life), React.createElement("b", {
    ref: lifeDamageRef,
    "data-rhythm-life-damage": true,
    "aria-hidden": "true",
    className: "pointer-events-none absolute right-0 top-full mt-0.5 text-[11px] font-black leading-none tabular-nums"
  }));
};
const rhythmHudSetText = (el, text) => {
  const t = String(text ?? '');
  const n = el.firstChild;
  if (!t) {
    if (n) el.textContent = '';
    return;
  }
  if (n && n.nodeType === 3 && !n.nextSibling) {
    if (n.data !== t) n.data = t;
    return;
  }
  el.textContent = t;
};
const rhythmHudJudgmentFastSlowClass = (settings, fastSlow) => `mt-1 block min-h-[16px] text-xs font-black tracking-[0.24em] ${!settings.fastSlowDisplay ? 'text-transparent' : fastSlow === 'FAST' ? 'text-cyan-300' : fastSlow === 'SLOW' ? 'text-fuchsia-300' : 'text-transparent'}`;
const RhythmHudJudgment = ({
  hud,
  settings,
  status,
  haloKeys,
  timingDisplay,
  judgmentTextRef,
  sky = false,
  stageOk = false
}) => {
  const textRef = useRef(null),
    smallRef = useRef(null),
    propsRef = useRef(null);
  propsRef.current = {
    settings,
    status,
    haloKeys,
    timingDisplay,
    sky,
    stageOk
  };
  const write = useCallback(() => {
    const el = textRef.current,
      sm = smallRef.current,
      p = propsRef.current;
    if (!el || !sm || !p) return;
    const h = hud.get(),
      {
        settings,
        status,
        haloKeys,
        timingDisplay
      } = p;
    const last = p.sky ? h.skyLast : h.last,
      lastPrecise = p.sky ? h.skyLastPrecise : h.lastPrecise,
      fastSlow = p.sky ? h.skyFastSlow : h.fastSlow,
      lastDeltaMs = p.sky ? h.skyDeltaMs : h.lastDeltaMs;
    const judgment = last || '',
      precise = lastPrecise ? '1' : '',
      halo = haloKeys && settings.judgmentTextDisplay && last && status !== 'error' && status !== 'loading' && haloKeys.has(`${last}|${lastPrecise ? '1' : ''}`) ? '1' : null;
    const text = status === 'error' ? '音源を再生できません' : status === 'loading' ? typeof beatQuestQuietLoading === 'function' && beatQuestQuietLoading() ? '' : 'LOADING…' : settings.judgmentTextDisplay ? last : '';
    const smallClass = rhythmHudJudgmentFastSlowClass(settings, fastSlow),
      smallText = settings.fastSlowDisplay ? fastSlow ? timingDisplay !== 'STANDARD' && typeof lastDeltaMs === 'number' ? `${fastSlow} ${Math.round(Math.abs(lastDeltaMs))}ms` : fastSlow : '—' : '—';
    const stage = p.stageOk && RHYTHM_STAGE_HUD.active && status !== 'error' && status !== 'loading';
    if (el._mhStage !== stage) {
      if (stage) el.setAttribute('data-stage-hud', '1');else el.removeAttribute('data-stage-hud');
      el._mhStage = stage;
    }
    if (stage) {
      if (el._mhJudgment !== '') {
        el.setAttribute('data-judgment', '');
        el._mhJudgment = '';
      }
      if (el._mhPrecise !== '') {
        el.setAttribute('data-judgment-precise', '');
        el._mhPrecise = '';
      }
      if (el._mhHalo !== null) {
        el.removeAttribute('data-halo');
        el._mhHalo = null;
      }
      if (el._mhText !== '') {
        rhythmHudSetText(el, '');
        el._mhText = '';
      }
      const still = rhythmHudJudgmentFastSlowClass(settings, '');
      if (sm._mhClass !== still) {
        sm.className = still;
        sm._mhClass = still;
      }
      if (sm._mhText !== '—') {
        rhythmHudSetText(sm, '—');
        sm._mhText = '—';
      }
      RHYTHM_STAGE_HUD.judgment(el, p.sky, settings.judgmentTextDisplay ? judgment : '', precise, settings.fastSlowDisplay && fastSlow ? smallText : '', fastSlow);
      return;
    }
    if (el._mhJudgment !== judgment) {
      el.setAttribute('data-judgment', judgment);
      el._mhJudgment = judgment;
    }
    if (el._mhPrecise !== precise) {
      el.setAttribute('data-judgment-precise', precise);
      el._mhPrecise = precise;
    }
    if (el._mhHalo !== halo) {
      if (halo) el.setAttribute('data-halo', halo);else el.removeAttribute('data-halo');
      el._mhHalo = halo;
    }
    if (el._mhText !== text) {
      rhythmHudSetText(el, text);
      el._mhText = text;
    }
    if (sm._mhClass !== smallClass) {
      sm.className = smallClass;
      sm._mhClass = smallClass;
    }
    if (sm._mhText !== smallText) {
      rhythmHudSetText(sm, smallText);
      sm._mhText = smallText;
    }
  }, [hud]);
  const setTextRef = useCallback(el => {
    textRef.current = el;
    if (typeof judgmentTextRef === 'function') judgmentTextRef(el);else if (judgmentTextRef) judgmentTextRef.current = el;
    if (!el && stageOk) RHYTHM_STAGE_HUD.judgment(null, sky, '', '', '', '');
  }, [judgmentTextRef, sky, stageOk]);
  React.useLayoutEffect(() => hud.subscribe(write), [hud, write]);
  React.useLayoutEffect(() => {
    write();
    if (stageOk) RHYTHM_STAGE_HUD.dirty();
  });
  return React.createElement(React.Fragment, null, React.createElement("b", {
    ref: setTextRef,
    "data-rhythm-judgment-text": true,
    className: "block text-[26px] font-black leading-none tracking-wide text-white"
  }), React.createElement("small", {
    ref: smallRef
  }));
};
const rhythmAutoEffectMemory = {
  level: 0
};
const rhythmResetAutoEffect = () => {
  rhythmAutoEffectMemory.level = 0;
};
const RhythmLineAdjustBands = ({
  tick
}) => {
  const L = RHYTHM_JUDGMENT_LINE_Y.ratio,
    lim = rhythmSkyAcceptLimit(),
    from = rhythmGroundAcceptFrom(),
    top = rhythmSkyAcceptTop();
  const pct = v => `${(Math.max(0, Math.min(1, v)) * 100).toFixed(2)}%`;
  return React.createElement("div", {
    "data-rhythm-line-adjust-bands": true,
    "data-tick": tick,
    "aria-hidden": "true",
    className: "pointer-events-none absolute inset-0 z-[4]"
  }, React.createElement("div", {
    "data-rhythm-line-adjust-sky": true,
    className: "absolute inset-x-0",
    style: {
      top: pct(top),
      height: pct(lim - Math.max(0, top)),
      background: 'rgba(244,114,182,.2)',
      borderBottom: '2px dashed rgba(251,207,232,.85)',
      borderTop: top > 0 ? '2px dashed rgba(251,207,232,.85)' : undefined
    }
  }), React.createElement("div", {
    "data-rhythm-line-adjust-ground": true,
    className: "absolute inset-x-0 bottom-0",
    style: {
      top: pct(from),
      background: 'rgba(34,211,238,.18)',
      borderTop: '2px dashed rgba(165,243,252,.85)'
    }
  }), lim > from && React.createElement("div", {
    "data-rhythm-line-adjust-both": true,
    className: "absolute inset-x-0",
    style: {
      top: pct(from),
      height: pct(lim - from),
      background: 'repeating-linear-gradient(135deg,rgba(244,114,182,.3) 0 8px,rgba(34,211,238,.3) 8px 16px)'
    }
  }));
};
const rhythmSetText = (el, text) => {
  if (!el) return;
  const value = String(text),
    node = el.firstChild;
  if (node && node.nodeType === 3 && !node.nextSibling) {
    if (node.nodeValue !== value) node.nodeValue = value;
    return;
  }
  el.textContent = value;
};
const RHYTHM_LISTEN_HIDE_CSS = '[data-rhythm-pace],[data-rhythm-timing-meter],[data-rhythm-song-clock],[data-rhythm-hud-right],[data-rhythm-ability-badge]{visibility:hidden!important}[data-rhythm-hud-left]>:not([data-rhythm-hud-songline]){display:none!important}[data-rhythm-hud-right]{position:absolute!important;right:0}';
const rhythmListenClock = ms => {
  const t = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};
const RHYTHM_LISTEN_HUD_KEY = 'mh_rhythm_listen_hud_v1';
const rhythmListenHudRead = settings => {
  try {
    const v = typeof localStorage !== 'undefined' ? localStorage.getItem(RHYTHM_LISTEN_HUD_KEY) : null;
    if (v === '1') return true;
    if (v === '0') return false;
  } catch {}
  return !!settings && (settings.judgmentTextDisplay !== false || settings.comboDisplay !== false);
};
const rhythmListenHudWrite = on => {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(RHYTHM_LISTEN_HUD_KEY, on ? '1' : '0');
  } catch {}
};
const RHYTHM_LISTEN_JUDGE_KEY = 'mh_rhythm_listen_judge_v1';
const RHYTHM_LISTEN_COMBO_KEY = 'mh_rhythm_listen_combo_v1';
const rhythmListenFlagRead = (key, settings) => {
  try {
    const v = typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
    if (v === '1') return true;
    if (v === '0') return false;
  } catch {}
  return rhythmListenHudRead(settings);
};
const rhythmListenFlagWrite = (key, on) => {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, on ? '1' : '0');
  } catch {}
};
const RhythmListenSongTitle = ({
  song,
  difficulty,
  isLandscape,
  mv = null
}) => {
  const ref = React.useRef(null);
  const text = `♪ ${rhythmSongFullName(song)}`;
  const [tight, setTight] = React.useState(false);
  React.useLayoutEffect(() => {
    setTight(false);
  }, [text]);
  const {
    fit,
    style
  } = useRhythmFitText(ref, {
    text,
    maxPx: isLandscape ? 13 : 14,
    minPx: tight ? 8 : 9,
    lines: 2
  });
  React.useLayoutEffect(() => {
    if (fit.clip && !tight) setTight(true);
  }, [fit.clip, tight]);
  return React.createElement("div", {
    "data-rhythm-listen-songbox": true,
    className: "flex min-w-0 flex-1 flex-col items-start gap-1"
  }, React.createElement("div", {
    ref: ref,
    "data-rhythm-hud-song": true,
    "data-rhythm-listen-title-fit": fit.clip ? 'clip' : `${fit.px}px/${fit.lines}`,
    className: "block w-full min-w-0 font-black text-slate-100",
    style: {
      ...style,
      lineHeight: '1.25',
      textShadow: '0 1px 4px rgba(2,6,23,.92)'
    }
  }, text), !isLandscape && React.createElement("span", {
    "data-rhythm-listen-badge": true,
    className: "max-w-full truncate rounded-full border border-teal-700 bg-slate-900/85 px-2 py-0.5 text-[10px] font-black leading-tight text-teal-200"
  }, mv ? '🎬 MV鑑賞中' : '🎧 鑑賞中', "・", difficulty && difficulty.id), mv && React.createElement("span", {
    "data-rhythm-listen-mv-credit": true,
    className: "max-w-full truncate text-[10px] font-black leading-tight text-fuchsia-100",
    style: {
      textShadow: '0 1px 4px rgba(2,6,23,.92)'
    }
  }, "MV:", mv.by));
};
const RhythmListenMvBack = ({
  runRef,
  mv,
  bright = 'AUTO'
}) => {
  const ref = useRef(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const lead = (Number(mv && mv.lead) || 0) / 1000;
    const id = setInterval(() => {
      const v = ref.current,
        run = runRef.current,
        a = run && run.audio;
      if (!v || !a) return;
      if (v.seeking) return;
      const playing = !run.finished && !run.paused && !(typeof a.paused === 'function' && a.paused()) && !(typeof a.ended === 'function' && a.ended());
      const target = (Number(a.songTimeMs && a.songTimeMs()) || 0) / 1000 - lead;
      const dur = Number(v.duration);
      if (target < 0) {
        if (!v.paused) v.pause();
        if (v.currentTime > 0.05) v.currentTime = 0;
        return;
      }
      if (Number.isFinite(dur) && target >= dur - 0.05) {
        if (!v.paused) v.pause();
        return;
      }
      if (!playing) {
        if (!v.paused) v.pause();
        if (Math.abs(v.currentTime - target) > 0.1) v.currentTime = target;
        return;
      }
      const diff = v.currentTime - target;
      if (Math.abs(diff) > 0.15) {
        v.currentTime = target;
        v.playbackRate = 1;
      } else v.playbackRate = Math.abs(diff) > 0.02 ? diff > 0 ? 0.95 : 1.05 : 1;
      if (v.paused) {
        try {
          const p = v.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } catch (e) {}
      }
    }, 100);
    return () => {
      clearInterval(id);
      const v = ref.current;
      if (v) {
        try {
          v.pause();
        } catch (e) {}
      }
    };
  }, [runRef, mv]);
  if (!mv) return null;
  return React.createElement("div", {
    "data-rhythm-listen-mv": true,
    "data-failed": failed ? '1' : undefined,
    "aria-hidden": "true",
    className: "pointer-events-none absolute inset-0 overflow-hidden",
    style: {
      zIndex: -1,
      background: '#000'
    }
  }, !failed && React.createElement("video", {
    ref: ref,
    src: mv.src,
    muted: true,
    playsInline: true,
    preload: "auto",
    disablePictureInPicture: true,
    onError: () => setFailed(true),
    style: {
      position: 'absolute',
      inset: 0,
      width: '100%',
      height: '100%',
      objectFit: 'contain'
    }
  }), React.createElement("style", null, 'main[data-rhythm-listen-mv-on],main[data-rhythm-listen-mv-on] [data-rhythm-play-area]{background:none!important}main[data-rhythm-listen-mv-on] [data-rhythm-play-area]::before{opacity:.5}main[data-rhythm-listen-mv-on] [data-rhythm-lane-svg]>polygon:first-of-type{fill-opacity:.08}main[data-rhythm-listen-mv-on] [data-rhythm-lane-svg]>polygon[fill="url(#rhythmLaneSvgFill)"]{fill-opacity:.3}'), React.createElement("div", {
    "data-rhythm-listen-mv-dim": bright,
    className: "absolute inset-0",
    style: {
      background: `rgba(2,6,23,${bright === '40' ? .62 : bright === '70' ? .36 : .12})`
    }
  }), React.createElement("p", {
    "data-rhythm-listen-mv-by": true,
    className: "absolute whitespace-nowrap text-[9px] font-black text-white/70",
    style: {
      right: 'calc(var(--mh-sa-right,0px) + 6px)',
      bottom: 'calc(var(--mh-sa-bottom,0px) + 4px)',
      textShadow: '0 1px 3px #000'
    }
  }, "MV:", mv.by), failed && React.createElement("p", {
    className: "absolute inset-x-0 top-1/2 px-4 text-center text-[11px] font-bold text-slate-300"
  }, "MVを読み込めませんでした"));
};
const rhythmSongLyricsOf = song => {
  try {
    const id = song && song.bgmTrackId;
    const v = typeof RHYTHM_SONG_LYRICS === 'object' && RHYTHM_SONG_LYRICS && id ? RHYTHM_SONG_LYRICS[id] : null;
    return Array.isArray(v) && v.length ? v : null;
  } catch (_) {
    return null;
  }
};
const RHYTHM_LYRIC_LEAD_MS = 400,
  RHYTHM_LYRIC_HOLD_MS = 2500;
const RhythmLyrics = ({
  runRef,
  lines,
  isLandscape
}) => {
  const [idx, setIdx] = useState(-1);
  const boxRef = useRef(null),
    curRef = useRef(null),
    doneRef = useRef(-1),
    idxRef = useRef(-1);
  const [bottom, setBottom] = useState(null),
    [top, setTop] = useState(null);
  useEffect(() => {
    let raf = 0,
      lastPos = 0;
    const loop = now => {
      raf = requestAnimationFrame(loop);
      const run = runRef.current,
        a = run && run.audio;
      const ms = a && typeof a.songTimeMs === 'function' ? Number(a.songTimeMs()) || 0 : -1;
      let i = -1;
      for (let k = 0; k < lines.length; k++) {
        if (lines[k][0] - RHYTHM_LYRIC_LEAD_MS <= ms) i = k;else break;
      }
      if (i >= 0) {
        const l = lines[i],
          end = l[0] + (l[2].length ? l[2][l[2].length - 1] : 0) + RHYTHM_LYRIC_HOLD_MS;
        const nx = lines[i + 1];
        if (ms > end && (!nx || ms < nx[0] - RHYTHM_LYRIC_LEAD_MS)) i = -1;
      }
      if (i !== idxRef.current) {
        idxRef.current = i;
        doneRef.current = -1;
        setIdx(i);
      }
      if (i >= 0 && curRef.current) {
        const l = lines[i];
        let n = 0;
        for (let k = 0; k < l[2].length; k++) {
          if (l[0] + l[2][k] <= ms) n = k + 1;else break;
        }
        if (n !== doneRef.current) {
          doneRef.current = n;
          const kids = curRef.current.children;
          for (let k = 0; k < kids.length; k++) {
            const on = k < n;
            if (kids[k]._on !== on) {
              kids[k]._on = on;
              kids[k].style.color = on ? '#fde047' : '';
            }
          }
        }
      }
      if (now - lastPos > 500) {
        lastPos = now;
        const bar = document.querySelector('[data-rhythm-listen-bar]:not([data-layout="side"])');
        const b = bar ? Math.round(window.innerHeight - bar.getBoundingClientRect().top + 8) : null;
        setBottom(p => p === b ? p : b);
        if (isLandscape) {
          const hl = document.querySelector('[data-rhythm-hud]>*');
          const ck = document.querySelector('[data-rhythm-song-clock]');
          let t = hl ? hl.getBoundingClientRect().bottom : 0;
          if (ck) {
            const r = ck.getBoundingClientRect();
            if (r.left < window.innerWidth * 0.4 && r.height > 0) t = Math.max(t, r.bottom);
          }
          const tt = t > 0 ? Math.round(t + 6) : null;
          setTop(p => p === tt ? p : tt);
        }
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [runRef, lines, isLandscape]);
  if (idx < 0) return null;
  const l = lines[idx],
    nx = lines[idx + 1];
  const pos = isLandscape ? {
    left: 'calc(var(--mh-sa-left,0px) + 12px)',
    top: top != null ? `${top}px` : 'calc(var(--mh-sa-top,0px) + 64px)',
    width: '34vw'
  } : {
    left: 0,
    right: 0,
    bottom: bottom != null ? `${bottom}px` : 'calc(var(--mh-sa-bottom,0px) + 10px)'
  };
  return React.createElement("div", {
    "data-rhythm-lyrics": true,
    "data-layout": isLandscape ? 'side' : 'bottom',
    "aria-hidden": "true",
    className: `pointer-events-none absolute z-[34] flex ${isLandscape ? 'justify-start' : 'justify-center px-3'}`,
    style: pos
  }, React.createElement("div", {
    ref: boxRef,
    className: `max-w-[min(100%,640px)] rounded-xl border border-white/10 px-3 py-1.5 ${isLandscape ? 'text-left' : 'text-center'}`,
    style: {
      background: 'rgba(2,6,23,.72)'
    }
  }, React.createElement("div", {
    ref: curRef,
    key: idx,
    "data-rhythm-lyric-now": true,
    className: `font-black leading-snug text-white ${isLandscape ? 'text-[15px]' : 'text-[16px] max-[359px]:text-[13px]'}`,
    style: {
      wordBreak: 'keep-all',
      overflowWrap: 'anywhere',
      textShadow: '0 1px 3px rgba(2,6,23,.9)'
    }
  }, [...l[1]].map((c, k) => React.createElement("span", {
    key: k
  }, c))), nx && React.createElement("div", {
    "data-rhythm-lyric-next": true,
    className: "mt-0.5 truncate text-[11px] font-bold leading-tight text-slate-400"
  }, nx[1])));
};
const RhythmListenBar = ({
  runRef,
  song,
  difficulty,
  mv = null,
  onSeek,
  onPause,
  onClose,
  isLandscape,
  paused = false,
  judgeOn = true,
  comboOn = true,
  onToggleJudge = null,
  onToggleCombo = null,
  onHide = null,
  onOptions = null
}) => {
  const [now, setNow] = useState({
    ms: 0,
    total: 0
  });
  useEffect(() => {
    const id = setInterval(() => {
      const run = runRef.current;
      const a = run && run.audio;
      if (!a) return;
      const ms = Number(a.songTimeMs && a.songTimeMs()) || 0;
      const total = Number(a.durationMs) || 0;
      setNow(p => Math.abs(p.ms - ms) < 120 && p.total === total ? p : {
        ms,
        total
      });
    }, 250);
    return () => clearInterval(id);
  }, [runRef]);
  const pct = now.total > 0 ? Math.max(0, Math.min(100, now.ms / now.total * 100)) : 0;
  const btn = 'flex min-h-[44px] items-center justify-center rounded-xl border border-slate-500 bg-slate-800 font-black text-white';
  const flagBtn = (key, label, on, onToggle, hideLabel, showLabel) => typeof onToggle === 'function' ? React.createElement("button", {
    type: "button",
    "data-rhythm-listen-toggle": key,
    "data-state": on ? 'on' : 'off',
    "aria-pressed": on,
    onClick: onToggle,
    "aria-label": on ? hideLabel : showLabel,
    className: `flex min-h-[44px] min-w-0 flex-1 flex-col items-center justify-center rounded-xl border px-0.5 leading-none ${on ? 'border-cyan-300 bg-cyan-900/80 text-cyan-50' : 'border-slate-600 bg-slate-800/90 text-slate-400'}`
  }, React.createElement("small", {
    className: "whitespace-nowrap text-[9px] font-black"
  }, label), React.createElement("b", {
    className: "mt-1 text-[13px] font-black"
  }, on ? '入' : '切')) : null;
  const judgeToggle = flagBtn('judge', '判定', judgeOn, onToggleJudge, '判定の文字を隠す', '判定の文字を出す');
  const comboToggle = flagBtn('combo', 'コンボ', comboOn, onToggleCombo, 'コンボ数を隠す', 'コンボ数を出す');
  const hideBtn = typeof onHide === 'function' ? React.createElement("button", {
    type: "button",
    "data-rhythm-listen-hide": true,
    onClick: onHide,
    "aria-label": "操作を隠して、演奏する時と同じ画面にする",
    className: "flex min-h-[44px] min-w-0 flex-1 flex-col items-center justify-center rounded-xl border border-slate-500 bg-slate-800 px-0.5 leading-none text-white"
  }, React.createElement("small", {
    className: "whitespace-nowrap text-[9px] font-black text-slate-300"
  }, "操作"), React.createElement("b", {
    className: "mt-1 whitespace-nowrap text-[12px] font-black"
  }, "隠す")) : null;
  return React.createElement(React.Fragment, null, React.createElement("style", null, RHYTHM_LISTEN_HIDE_CSS), !paused && React.createElement(React.Fragment, null, React.createElement("div", {
    "data-rhythm-listen-top": true,
    className: "pointer-events-auto absolute z-[35] flex items-center gap-1.5",
    style: {
      top: 'calc(var(--mh-sa-top,0px) + 8px)',
      right: 'calc(var(--mh-sa-right,0px) + 10px)'
    }
  }, isLandscape && React.createElement("span", {
    "data-rhythm-listen-badge": true,
    className: "max-w-[220px] truncate rounded-full border border-teal-700 bg-slate-900/85 px-2.5 py-1 text-[11px] font-black text-teal-200"
  }, mv ? '🎬 MV鑑賞中' : '🎧 鑑賞中', "・", difficulty && difficulty.id), React.createElement("button", {
    type: "button",
    "data-rhythm-listen-close": true,
    onClick: onClose,
    "aria-label": "鑑賞をやめて曲選びへ戻る",
    className: "flex h-11 w-11 items-center justify-center rounded-full border border-slate-500 bg-slate-900/85 text-base font-black text-white"
  }, "✕")), isLandscape ? React.createElement("div", {
    "data-rhythm-listen-bar": true,
    "data-layout": "side",
    className: "pointer-events-auto absolute z-[35] flex w-[96px] flex-col items-stretch gap-1.5 rounded-2xl border border-slate-600 bg-slate-900/90 p-1.5",
    style: {
      right: 'calc(var(--mh-sa-right,0px) + 8px)',
      top: 'calc(var(--mh-sa-top,0px) + 62px)'
    }
  }, React.createElement("span", {
    "data-rhythm-listen-time": true,
    className: "text-center text-[10px] font-black tabular-nums leading-tight text-slate-200"
  }, rhythmListenClock(now.ms), React.createElement("br", null), React.createElement("small", {
    className: "text-[9px] text-slate-400"
  }, "/ ", rhythmListenClock(now.total))), React.createElement("div", {
    className: "relative h-1.5 rounded-full bg-slate-700"
  }, React.createElement("div", {
    className: "absolute inset-y-0 left-0 rounded-full bg-teal-400",
    style: {
      width: `${pct}%`
    }
  })), React.createElement("div", {
    className: "grid grid-cols-2 gap-1"
  }, React.createElement("button", {
    type: "button",
    "data-rhythm-listen-seek": "-10000",
    onClick: () => onSeek(-10000),
    "aria-label": "10秒戻す",
    className: `${btn} min-w-0 px-0.5 text-[11px]`
  }, "-10秒"), React.createElement("button", {
    type: "button",
    "data-rhythm-listen-seek": "10000",
    onClick: () => onSeek(10000),
    "aria-label": "10秒送る",
    className: `${btn} min-w-0 px-0.5 text-[11px]`
  }, "+10秒")), React.createElement("button", {
    type: "button",
    "data-rhythm-listen-pause": true,
    onClick: onPause,
    "aria-label": "止める",
    className: "flex h-12 items-center justify-center rounded-xl border border-teal-300/60 text-lg font-black text-white",
    style: {
      background: 'linear-gradient(180deg,#14b8a6,#0e7490)'
    }
  }, "Ⅱ"), React.createElement("div", {
    className: "flex gap-1"
  }, judgeToggle, comboToggle), React.createElement("div", {
    className: "flex gap-1"
  }, typeof onOptions === 'function' && React.createElement("button", {
    type: "button",
    "data-rhythm-listen-options": true,
    onClick: onOptions,
    "aria-label": "鑑賞のオプションを開く",
    className: `${btn} min-w-0 flex-1 px-0.5 text-[11px]`
  }, "設定"), hideBtn)) : React.createElement("div", {
    "data-rhythm-listen-bar": true,
    className: "pointer-events-auto absolute z-[35] rounded-2xl border border-slate-600 bg-slate-900/90 px-3 py-2",
    style: {
      left: '10px',
      right: '10px',
      bottom: 'calc(var(--mh-sa-bottom,0px) + 8px)'
    }
  }, React.createElement("div", {
    className: "flex items-center gap-2 text-[10px] font-black tabular-nums text-slate-200"
  }, React.createElement("span", {
    "data-rhythm-listen-time": true
  }, rhythmListenClock(now.ms)), React.createElement("div", {
    className: "relative h-1.5 flex-1 rounded-full bg-slate-700"
  }, React.createElement("div", {
    className: "absolute inset-y-0 left-0 rounded-full bg-teal-400",
    style: {
      width: `${pct}%`
    }
  })), React.createElement("span", null, rhythmListenClock(now.total)), typeof onOptions === 'function' && React.createElement("button", {
    type: "button",
    "data-rhythm-listen-options": true,
    onClick: onOptions,
    "aria-label": "鑑賞のオプションを開く",
    className: "flex min-h-[44px] shrink-0 items-center justify-center rounded-xl border border-slate-500 bg-slate-800 px-3 text-[11px] font-black text-white"
  }, "設定")), React.createElement("div", {
    className: "mt-1.5 flex items-center justify-center gap-1.5"
  }, React.createElement("button", {
    type: "button",
    "data-rhythm-listen-seek": "-10000",
    onClick: () => onSeek(-10000),
    "aria-label": "10秒戻す",
    className: `${btn} min-w-0 flex-1 px-0.5 text-[11px]`
  }, "-10秒"), React.createElement("button", {
    type: "button",
    "data-rhythm-listen-pause": true,
    onClick: onPause,
    "aria-label": "止める",
    className: "flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-teal-300/60 text-lg font-black text-white",
    style: {
      background: 'linear-gradient(180deg,#14b8a6,#0e7490)'
    }
  }, "Ⅱ"), React.createElement("button", {
    type: "button",
    "data-rhythm-listen-seek": "10000",
    onClick: () => onSeek(10000),
    "aria-label": "10秒送る",
    className: `${btn} min-w-0 flex-1 px-0.5 text-[11px]`
  }, "+10秒"), judgeToggle, comboToggle, hideBtn))));
};
const RhythmListenReveal = ({
  onShow,
  paused = false
}) => paused ? null : React.createElement("button", {
  type: "button",
  "data-rhythm-listen-reveal": true,
  onClick: onShow,
  "aria-label": "鑑賞の操作を出す",
  className: "pointer-events-auto absolute inset-0 z-[35] cursor-default bg-transparent",
  style: {
    WebkitTapHighlightColor: 'transparent'
  }
});
const RhythmLineAdjustPanel = ({
  adjust,
  onBump,
  isLandscape
}) => {
  const read = () => ({
    ground: Number(adjust.ground),
    skyLine: RHYTHM_SKY_LINE_OFFSET.pct,
    groundW: RHYTHM_ACCEPT_WIDTH.ground,
    skyW: RHYTHM_ACCEPT_WIDTH.sky,
    skyTop: RHYTHM_ACCEPT_WIDTH.skyTop
  });
  const [vals, setVals] = useState(read);
  const apply = next => {
    RHYTHM_SKY_LINE_OFFSET.pct = next.skyLine;
    RHYTHM_ACCEPT_WIDTH.ground = next.groundW;
    RHYTHM_ACCEPT_WIDTH.sky = next.skyW;
    RHYTHM_ACCEPT_WIDTH.skyTop = next.skyTop;
    setVals(next);
    onBump();
  };
  const change = (key, v) => {
    if (key === 'ground') {
      const g = rhythmFiniteStep(v, RHYTHM_JUDGMENT_LINE_HEIGHT_MIN, RHYTHM_JUDGMENT_LINE_HEIGHT_MAX, RHYTHM_JUDGMENT_LINE_HEIGHT_STEP);
      setVals(x => ({
        ...x,
        ground: g
      }));
      adjust.onGround(g);
      return;
    }
    const norm = key === 'skyLine' ? rhythmNormalizeSkyLineOffset(v) : key === 'skyTop' ? rhythmNormalizeSkyAcceptTop(v) : rhythmNormalizeAcceptWidth(v);
    apply({
      ...vals,
      [key]: norm
    });
  };
  const skyRange = rhythmSkyLineOffsetRange(RHYTHM_SKY_LIFT.base, RHYTHM_JUDGMENT_LINE_Y.ratio);
  const rows = [['ground', '地上の判定ライン', RHYTHM_JUDGMENT_LINE_HEIGHT_MIN, RHYTHM_JUDGMENT_LINE_HEIGHT_MAX, RHYTHM_JUDGMENT_LINE_HEIGHT_STEP, '%', 0], ['groundW', '地上の受付の広さ', RHYTHM_ACCEPT_WIDTH_MIN_PCT, 100, RHYTHM_ACCEPT_WIDTH_STEP_PCT, '%', 0], ['skyLine', '空中の判定ライン', skyRange.min, skyRange.max, RHYTHM_SKY_LINE_OFFSET_STEP_PCT, '%', 1], ['skyW', '空中の受付の広さ(下側)', RHYTHM_ACCEPT_WIDTH_MIN_PCT, 100, RHYTHM_ACCEPT_WIDTH_STEP_PCT, '%', 0], ['skyTop', '空中の受付の上の端', RHYTHM_SKY_ACCEPT_TOP_MIN_PCT, RHYTHM_SKY_ACCEPT_TOP_MAX_PCT, RHYTHM_SKY_ACCEPT_TOP_STEP_PCT, '%', 0]];
  if (adjust.preview) return React.createElement("div", {
    "data-rhythm-option-preview-panel": true,
    className: `pointer-events-auto absolute z-[35] flex flex-col items-end gap-1 ${isLandscape ? 'right-1 top-[54px]' : 'right-2 top-[76px]'}`
  }, React.createElement("button", {
    type: "button",
    "data-rhythm-option-preview-back": true,
    onClick: adjust.onEnd,
    className: "min-h-[44px] rounded-xl border border-white/30 bg-slate-900/90 px-3 text-[12px] font-black text-white"
  }, "設定へ戻る"), React.createElement("span", {
    "data-rhythm-option-preview-note": true,
    className: "max-w-[160px] rounded-lg bg-violet-900/85 px-2 py-1 text-right text-[10px] font-bold leading-snug text-violet-50"
  }, "見本(自動で叩きます)", React.createElement("br", null), "保存前の設定で表示中"));
  if (adjust.phase === 'try') return React.createElement("div", {
    "data-rhythm-line-adjust-panel": true,
    "data-phase": "try",
    className: `pointer-events-auto absolute z-[35] flex flex-col items-end gap-1 ${isLandscape ? 'right-1 top-[54px]' : 'right-2 top-[76px]'}`
  }, React.createElement("button", {
    type: "button",
    "data-rhythm-line-adjust-fix": true,
    onClick: adjust.onFix,
    className: "min-h-[40px] rounded-lg border border-white/25 bg-slate-900/90 px-2 text-[11px] font-black text-cyan-100"
  }, "位置を直す"), React.createElement("button", {
    type: "button",
    "data-rhythm-line-adjust-end": true,
    onClick: adjust.onEnd,
    className: "min-h-[40px] rounded-lg border border-white/25 bg-slate-900/90 px-2 text-[11px] font-black text-white"
  }, "終わる"));
  return React.createElement("div", {
    "data-rhythm-line-adjust-panel": true,
    "data-phase": "set",
    className: `pointer-events-auto absolute z-[35] overflow-y-auto rounded-xl border border-white/20 bg-slate-950/95 p-1.5 text-white shadow-[0_6px_18px_rgba(0,0,0,.5)] ${isLandscape ? 'left-1 top-1 bottom-1 w-[300px]' : 'inset-x-2 top-[76px] max-h-[62%]'}`
  }, React.createElement("b", {
    className: "block px-0.5 text-[11px] font-black leading-tight text-amber-200"
  }, "判定ラインの位置を合わせる"), !isLandscape && React.createElement("small", {
    className: "block px-0.5 text-[9px] font-bold leading-snug text-slate-300"
  }, "水色=地上・桃色=空中を受け付ける範囲。「保存して試す」でノーツを流して叩けます"), rows.map(([key, label, min, max, step, suffix, dec]) => {
    const v = Number(vals[key]);
    const shown = `${dec ? v.toFixed(dec) : v}${suffix}`;
    return React.createElement("div", {
      key: key,
      "data-rhythm-line-adjust-row": key,
      className: "mt-0.5"
    }, React.createElement("div", {
      className: "flex items-baseline justify-between px-0.5"
    }, React.createElement("small", {
      className: "text-[10px] font-black text-cyan-100"
    }, label), React.createElement("output", {
      "data-rhythm-line-adjust-value": key,
      className: "text-[11px] font-black tabular-nums text-white"
    }, shown)), React.createElement("div", {
      className: "grid grid-cols-[40px_1fr_40px] items-center gap-1"
    }, React.createElement("button", {
      type: "button",
      "data-rhythm-line-adjust-nudge": `${key}-`,
      disabled: v <= min,
      onClick: () => change(key, v - step),
      className: "min-h-[40px] rounded-lg bg-slate-100 text-[14px] font-black text-slate-900 disabled:opacity-35"
    }, "−"), React.createElement("input", {
      type: "range",
      "data-rhythm-line-adjust-slider": key,
      "aria-label": `${label}を変える`,
      min: min,
      max: max,
      step: step,
      value: v,
      onChange: e => change(key, Number(e.target.value)),
      className: "w-full accent-cyan-300"
    }), React.createElement("button", {
      type: "button",
      "data-rhythm-line-adjust-nudge": `${key}+`,
      disabled: v >= max,
      onClick: () => change(key, v + step),
      className: "min-h-[40px] rounded-lg bg-slate-100 text-[14px] font-black text-slate-900 disabled:opacity-35"
    }, "＋")));
  }), React.createElement("div", {
    className: "mt-1.5 grid grid-cols-[1fr_auto] gap-1"
  }, React.createElement("button", {
    type: "button",
    "data-rhythm-line-adjust-save": true,
    onClick: adjust.onSaveTry,
    className: "min-h-[40px] rounded-lg bg-amber-400 px-2 text-[12px] font-black text-slate-950"
  }, "保存して試す"), React.createElement("button", {
    type: "button",
    "data-rhythm-line-adjust-cancel": true,
    onClick: adjust.onCancel,
    className: "min-h-[40px] rounded-lg border border-white/25 bg-slate-800 px-3 text-[12px] font-black"
  }, "キャンセル")));
};
function RhythmMoonBackdrop() {
  return React.createElement("i", {
    "aria-hidden": "true",
    "data-eclipse-backdrop": ""
  }, React.createElement("img", {
    "data-eclipse-scene": "",
    draggable: false,
    alt: "",
    decoding: "async",
    src: RHYTHM_ECLIPSE_ART
  }));
}
function RhythmGrandStage({
  settings
}) {
  return React.createElement("div", {
    "data-rhythm-grand-stage": true,
    "data-still": settings.effectAmount === 'MINIMAL' || settings.lightweightMode ? '1' : undefined,
    "aria-hidden": "true"
  }, React.createElement("style", null, `[data-rhythm-grand-stage]{position:absolute;inset:0;z-index:-1;pointer-events:none;overflow:hidden;background:radial-gradient(ellipse 70% 38% at 50% 0%,rgba(255,196,64,.42),rgba(255,196,64,0) 70%),linear-gradient(180deg,rgba(255,214,102,.10),rgba(255,214,102,0) 45%)}[data-rhythm-grand-stage] i{position:absolute;top:-4%;width:1.2vmin;height:2.2vmin;border-radius:2px;opacity:.9;animation:mhGrandConfetti linear infinite}[data-rhythm-grand-stage][data-still] i{animation:none}[data-rhythm-grand-stage] b{position:absolute;left:0;right:0;top:24%;text-align:center;font:900 7vmin/1 system-ui,sans-serif;letter-spacing:.12em;color:rgba(255,220,120,.16)}@keyframes mhGrandConfetti{from{transform:translateY(0) rotate(0deg)}to{transform:translateY(110vh) rotate(540deg)}}`), React.createElement("b", null, "GRAND OPEN"), RHYTHM_GRAND_STAGE_CONFETTI.map((c, k) => React.createElement("i", {
    key: k,
    style: {
      left: `${c.x}%`,
      background: c.color,
      animationDuration: `${c.dur}s`,
      animationDelay: `${c.delay}s`,
      top: settings.effectAmount === 'MINIMAL' || settings.lightweightMode ? `${c.y}%` : undefined
    }
  })));
}
const RHYTHM_GRAND_STAGE_CONFETTI = Object.freeze(Array.from({
  length: 48
}, (_, k) => Object.freeze({
  x: k * 37 % 100,
  y: k * 53 % 90,
  dur: 6 + k * 7 % 6,
  delay: -(k * 13 % 11),
  color: ['#ffd45e', '#ff9ec4', '#8fd8ff', '#ffffff', '#ffc061'][k % 5]
})));
const RHYTHM_CELEBRATE_MS = 1800;
const RHYTHM_CELEBRATE_TITLES = Object.freeze({
  fc: 'FULL COMBO!',
  ae: 'ALL EXCELLENT!!',
  am: 'ALL MARVELOUS!!'
});
const rhythmCelebrateTierOf = a => !a ? null : a.allMarvelous ? 'am' : a.allExcellent ? 'ae' : a.fullCombo ? 'fc' : null;
const RHYTHM_CELEBRATE_RAINBOW = Object.freeze(['#f0abfc', '#fde68a', '#86efac', '#67e8f9', '#c4b5fd', '#fb7185']);
const RHYTHM_CELEBRATE_AE = Object.freeze(['#67e8f9', '#fde68a']);
const RHYTHM_RESULT_COUNT = Object.freeze({
  scoreAt: 300,
  scoreMs: 2120,
  janAt: 2420,
  rowAt: 300,
  rowStep: 260,
  rowMs: 250,
  comboAt: 2120,
  comboMs: 300,
  stampAt: 2490,
  ribbonAt: 2750,
  restAt: 2750,
  endAt: 3300
});
const rhythmResultCountAnimOn = settings => !!settings && rhythmFxOn(settings, 'resultCount', true);
const rhythmCountEase = k => 1 - Math.pow(1 - k, 3);
const rhythmCountEaseSoft = k => 1 - (1 - k) * (1 - k);
const rhythmResultCrossMs = (previous, score) => {
  const prev = Number(previous) || 0,
    to = Number(score) || 0;
  if (!(prev > 0) || !(to > prev)) return null;
  return Math.round(RHYTHM_RESULT_COUNT.scoreAt + (1 - Math.cbrt(1 - prev / to)) * RHYTHM_RESULT_COUNT.scoreMs);
};
const rhythmBestDiffText = (value, prev) => {
  const diff = value - prev;
  return diff > 0 ? `前の自己ベストから +${diff.toLocaleString()}` : diff === 0 ? '自己ベストと同じスコア' : `自己ベストまで あと ${(-diff).toLocaleString()}`;
};
const RhythmCelebrateFx = ({
  tier,
  maxCombo,
  sparksOn,
  onSkip
}) => {
  const rootRef = useRef(null);
  const [lineRatio, setLineRatio] = useState(.88);
  React.useLayoutEffect(() => {
    const host = rootRef.current && rootRef.current.parentElement;
    if (!host || typeof getComputedStyle !== 'function') return;
    const pct = parseFloat(getComputedStyle(host).getPropertyValue('--mh-judgment-line-bottom'));
    if (Number.isFinite(pct) && pct > 0 && pct < 60) setLineRatio(1 - pct / 100);
  }, []);
  const t = RHYTHM_CELEBRATE_TITLES[tier] ? tier : 'fc';
  const lanes = Array.from({
    length: RHYTHM_LANE_COUNT
  }, (_, i) => {
    const at = rhythmProjectLane(i, lineRatio);
    return {
      left: at.center * 100,
      width: Math.max(4, at.width * 100 * .86)
    };
  });
  const color = i => t === 'am' ? RHYTHM_CELEBRATE_RAINBOW[i % 6] : t === 'ae' ? RHYTHM_CELEBRATE_AE[i % 2] : '#fde68a';
  const sparkCount = !sparksOn ? 0 : t === 'am' ? 30 : t === 'ae' ? 22 : 16;
  const rings = t === 'am' ? 3 : t === 'ae' ? 1 : 0;
  return React.createElement("div", {
    ref: rootRef,
    "data-rhythm-celebrate": true,
    "data-tier": t,
    role: "button",
    "aria-label": `${RHYTHM_CELEBRATE_TITLES[t]} 結果へ進む`,
    onClick: onSkip
  }, React.createElement("i", {
    "data-rhythm-celebrate-dim": true,
    "aria-hidden": "true"
  }), React.createElement("i", {
    "data-rhythm-celebrate-line": true,
    "aria-hidden": "true"
  }), lanes.map((lane, i) => React.createElement("i", {
    key: i,
    "data-rhythm-celebrate-pillar": true,
    "aria-hidden": "true",
    style: {
      left: `${lane.left.toFixed(2)}%`,
      width: `${lane.width.toFixed(2)}%`,
      '--c': color(i),
      '--d': `${Math.round(150 + Math.abs(i - (RHYTHM_LANE_COUNT - 1) / 2) * 60)}ms`
    }
  })), t === 'am' && React.createElement("i", {
    "data-rhythm-celebrate-flash": true,
    "aria-hidden": "true"
  }), React.createElement("div", {
    "data-rhythm-celebrate-center": true,
    "aria-hidden": "true"
  }, React.createElement("i", {
    "data-rhythm-celebrate-rays": true
  }), Array.from({
    length: rings
  }, (_, i) => React.createElement("i", {
    key: `r${i}`,
    "data-rhythm-celebrate-ring": true,
    style: {
      '--c': ['#ffffff', '#f0abfc', '#67e8f9'][t === 'ae' ? 2 : i],
      '--d': `${330 + i * 160}ms`
    }
  })), Array.from({
    length: sparkCount
  }, (_, i) => {
    const angle = i * 137.5 * Math.PI / 180,
      radius = 110 + i % 5 * 34;
    return React.createElement("i", {
      key: `s${i}`,
      "data-rhythm-celebrate-spark": true,
      style: {
        '--x': `${Math.round(Math.cos(angle) * radius * 1.2)}px`,
        '--y': `${Math.round(Math.sin(angle) * radius)}px`,
        '--d': `${450 + i % 6 * 50}ms`,
        '--s': `${5 + i % 4 * 2}px`,
        '--c': t === 'am' ? RHYTHM_CELEBRATE_RAINBOW[i % 6] : t === 'ae' ? RHYTHM_CELEBRATE_AE[i % 2] : i % 3 ? '#fde68a' : '#ffffff'
      }
    });
  })), React.createElement("div", {
    "data-rhythm-celebrate-title": true
  }, React.createElement("b", {
    "data-rhythm-celebrate-slam": true
  }, RHYTHM_CELEBRATE_TITLES[t]), React.createElement("small", {
    "data-rhythm-celebrate-combo": true
  }, "MAX COMBO ", maxCombo)));
};
const rhythmCelebrateSeWhen = (title, failed, showCelebrate) => !title || failed ? null : showCelebrate ? 'celebrate' : 'result';
const rhythmCountdownCueOf = step => /^[1-9]$/.test(String(step));
const RHYTHM_RECORD_SE_AFTER_FULLCOMBO_MS = 800;
const rhythmRecordSeDelayOf = (isNewRecord, failed, practice, celebrateSeWhen) => !isNewRecord || failed || practice ? null : celebrateSeWhen === 'result' ? RHYTHM_RECORD_SE_AFTER_FULLCOMBO_MS : 0;
const rhythmFullComboBandMode = settings => {
  const v = rhythmFxPick(settings, 'fullComboBig');
  if (v === 'OFF' || v === 'NONE') return 'off';
  return 'full';
};
const RHYTHM_FULLCOMBO_CONFETTI = Object.freeze(Array.from({
  length: 22
}, (_, k) => Object.freeze({
  x: k * 37 % 100 + .5,
  h: k * 47 % 360,
  d: k * 13 % 9 / 20,
  s: .8 + k * 7 % 5 / 10,
  r: k * 29 % 2 ? 1 : -1
})));
const RhythmTapTest = ({
  song,
  difficulty,
  settings: settingsIn,
  bestRecord,
  monsterEntries,
  onComplete,
  onExit,
  raidPlay = false,
  holdResultCount = false,
  quickRunAward = null,
  beatRankAward = null,
  onRankBarFull = null,
  onRankBarDone = null,
  onRankBarStart = null,
  debugPlay = false,
  tutorial = false,
  calibrating = false,
  onApplyCalibration = null,
  multi = false,
  multiRewardScale = 1,
  lineAdjust = null,
  breederName = '',
  rankTrialAtMs = 0,
  regularSolo = false,
  dungeon = null
}) => {
  const dungeonCursedSettings = useMemo(() => dungeon && Array.isArray(dungeon.curses) && dungeon.curses.length && typeof rhythmDungeonCurseSettings === 'function' ? rhythmDungeonCurseSettings(settingsIn, dungeon.curses, dungeon.coverHalf === true) : settingsIn, [settingsIn, dungeon]);
  settingsIn = dungeonCursedSettings;
  const dungeonRef = useRef(dungeon);
  dungeonRef.current = dungeon;
  const dungeonPopRef = useRef(null);
  const questMsGetter = useCallback(() => {
    const r = runRef.current;
    return r && r.audio && typeof r.audio.songTimeMs === 'function' ? r.audio.songTimeMs() : 0;
  }, []);
  const dungeonStartLife = dungeon && Number.isFinite(Number(dungeon.startLife)) ? Math.max(1, Math.min(RHYTHM_LIFE_MAX, Number(dungeon.startLife))) : RHYTHM_LIFE_MAX;
  const rankTrial = debugPlay && Number.isFinite(rankTrialAtMs) && rankTrialAtMs > 0;
  const tutorialProp = tutorial;
  tutorial = tutorial || !!lineAdjust || rankTrial;
  const lineAdjustRef = useRef(lineAdjust);
  lineAdjustRef.current = lineAdjust;
  const listenMode = !!(lineAdjust && lineAdjust.listen);
  const listenMv = listenMode && lineAdjust.mv && typeof rhythmSongMv === 'function' ? rhythmSongMv(song) : null;
  const questBack = !!(dungeon && dungeon.quest && dungeon.quest.turn && typeof BeatQuestPlayBack === 'function');
  const previewHands = !!(lineAdjust && (lineAdjust.preview || lineAdjust.listen));
  const lyricLines = useMemo(() => rhythmSongLyricsOf(song), [song]);
  const lineHeightOverride = lineAdjust && Number.isFinite(Number(lineAdjust.ground)) ? Number(lineAdjust.ground) : null;
  const [effectCap, setEffectCap] = useState(() => rhythmAutoEffectMemory.level);
  const listenView = listenMode && lineAdjust.viewOptions ? lineAdjust.viewOptions : null;
  React.useLayoutEffect(() => {
    if (listenView) return RHYTHM_NOTE_SE_RUNTIME.bindListenSettings(listenView);
  }, [listenView]);
  const listenViewPatchRef = useRef(null);
  listenViewPatchRef.current = listenMode && typeof lineAdjust.onViewPatch === 'function' ? lineAdjust.onViewPatch : null;
  const [listenJudge, setListenJudge] = useState(() => listenView ? listenView.judgmentTextDisplay !== false : rhythmListenFlagRead(RHYTHM_LISTEN_JUDGE_KEY, settingsIn));
  const [listenCombo, setListenCombo] = useState(() => listenView ? listenView.comboDisplay !== false : rhythmListenFlagRead(RHYTHM_LISTEN_COMBO_KEY, settingsIn));
  const toggleListenJudge = useCallback(() => setListenJudge(v => {
    const next = !v;
    rhythmListenFlagWrite(RHYTHM_LISTEN_JUDGE_KEY, next);
    const put = listenViewPatchRef.current;
    if (put) setTimeout(() => put({
      judgmentTextDisplay: next
    }), 0);
    return next;
  }), []);
  const toggleListenCombo = useCallback(() => setListenCombo(v => {
    const next = !v;
    rhythmListenFlagWrite(RHYTHM_LISTEN_COMBO_KEY, next);
    const put = listenViewPatchRef.current;
    if (put) setTimeout(() => put({
      comboDisplay: next
    }), 0);
    return next;
  }), []);
  const [listenBarHidden, setListenBarHidden] = useState(false);
  const listenLook = listenMode && !listenBarHidden;
  const settingsBase = useMemo(() => {
    const lined = lineHeightOverride === null || !settingsIn ? settingsIn : {
      ...settingsIn,
      judgmentLineHeight: lineHeightOverride
    };
    return listenMode && lined ? {
      ...lined,
      judgmentTextDisplay: listenJudge,
      comboDisplay: listenCombo,
      ...(listenJudge ? {} : {
        fastSlowDisplay: false
      })
    } : lined;
  }, [settingsIn, lineHeightOverride, listenMode, listenJudge, listenCombo]);
  const settings = useMemo(() => settingsBase && settingsBase.autoEffectDown !== false ? rhythmCapEffects(settingsBase, effectCap) : settingsBase, [settingsBase, effectCap]);
  useState(() => {
    try {
      if (typeof rhythmApplyNotePalette === 'function') rhythmApplyNotePalette(settingsIn?.notePalette);
    } catch (e) {}
    try {
      if (typeof rhythmApplyNoteShape === 'function') rhythmApplyNoteShape(settingsIn?.noteShape);
    } catch (e) {}
    try {
      if (typeof RHYTHM_SKY_RISE_MODE === 'object') RHYTHM_SKY_RISE_MODE.set(settingsIn?.skyRiseType);
    } catch (e) {}
    try {
      if (typeof RHYTHM_SKY_SLIDE_COLOR_MODE === 'object') RHYTHM_SKY_SLIDE_COLOR_MODE.set(settingsIn?.skySlideColor);
    } catch (e) {}
    return 0;
  });
  const settingsLiveRef = useRef(settings);
  settingsLiveRef.current = settings;
  useEffect(() => {
    RHYTHM_NOTE_SE_RUNTIME.prepare?.();
    if (typeof setTimeout !== 'function') return undefined;
    const install = () => {
      try {
        rhythmRestartStylesInstall();
      } catch {}
    };
    const first = setTimeout(install, 250),
      again = setInterval(install, 400),
      stop = setTimeout(() => clearInterval(again), 8000);
    return () => {
      clearTimeout(first);
      clearInterval(again);
      clearTimeout(stop);
    };
  }, []);
  const stepEffectCapRef = useRef(null);
  const [effectCapNotice, setEffectCapNotice] = useState(() => settingsIn && settingsIn.autoEffectDown !== false && rhythmAutoEffectMemory.level > 0 ? 1 : 0);
  stepEffectCapRef.current = () => {
    const base = RHYTHM_CANVAS_RENDERER.backend === 'webgl' ? settingsIn : {
      ...settingsIn,
      noteBloom: false
    };
    const next = rhythmNextEffectCap(base, effectCap);
    if (next === null) return false;
    rhythmAutoEffectMemory.level = next;
    setEffectCap(next);
    setEffectCapNotice(value => value + 1);
    return true;
  };
  useEffect(() => {
    if (!effectCapNotice) return undefined;
    const timer = setTimeout(() => setEffectCapNotice(0), 2500);
    return () => clearTimeout(timer);
  }, [effectCapNotice]);
  const monsterNoteEffect = RHYTHM_MONSTER_EFFECT_LEVELS.includes(settings.monsterNoteEffect) ? settings.monsterNoteEffect : DEFAULT_RHYTHM_SETTINGS.monsterNoteEffect;
  const monsterFaceHidden = rhythmMonsterEffectAtMost(monsterNoteEffect, 'NONE');
  const assistOn = !!settings.assistMode && !tutorial && !calibrating && !debugPlay && !multi,
    mirrorOn = !!settings.mirrorChart && !tutorial && !calibrating;
  const rawChart = song.difficulties[difficulty.id];
  const dungeonChartCurses = dungeon && Array.isArray(dungeon.curses) ? dungeon.curses.filter(c => c === 'swap' || c === 'onehand').join(',') : '';
  const transformedChart = useMemo(() => {
    const base = assistOn || mirrorOn ? rhythmTransformChart(song.difficulties[difficulty.id], {
      mirror: mirrorOn,
      assist: assistOn
    }) : null;
    if (!dungeonChartCurses || typeof rhythmDungeonTransformChart !== 'function') return base;
    return rhythmDungeonTransformChart(base || song.difficulties[difficulty.id], dungeonChartCurses.split(','));
  }, [song.songId, difficulty.id, assistOn, mirrorOn, dungeonChartCurses]);
  const chart = transformedChart || rawChart,
    laneRefs = useRef([]),
    runRef = useRef(null),
    frameRef = useRef(null),
    heldNotesRef = useRef([]),
    playAreaRef = useRef(null),
    judgmentLineRef = useRef(null),
    judgmentBandRef = useRef(null),
    judgmentTimerRef = useRef(null),
    judgmentRevisionRef = useRef(0),
    startLockRef = useRef(false),
    generationRef = useRef(0),
    mountedRef = useRef(false),
    glowNodesRef = useRef(null),
    liveTouchSubLanesRef = useRef([]),
    liveTouchSkySubLanesRef = useRef([]);
  const [judgmentSnap] = useState(() => rhythmJudgmentSnapActive());
  const [judgeTextPos] = useState(() => RHYTHM_JUDGE_TEXT_POS.id);
  const tutorialBannerRef = useRef(null),
    tutorialStepRef = useRef(null);
  useEffect(() => {
    if (!tutorialProp) return undefined;
    const place = () => {
      const banner = tutorialBannerRef.current,
        area = banner && banner.offsetParent;
      if (!area) return;
      const hud = document.querySelector('[data-rhythm-hud]');
      if (!hud) return;
      const rectOf = el => typeof RHYTHM_VIEW_ROTATION !== 'undefined' && RHYTHM_VIEW_ROTATION.rectOf ? RHYTHM_VIEW_ROTATION.rectOf(el) : el.getBoundingClientRect();
      const ar = rectOf(area);
      let bottom = rectOf(hud).bottom;
      for (const el of hud.children) {
        const r = rectOf(el);
        if (r.height > 0) bottom = Math.max(bottom, r.bottom);
      }
      const below = Math.ceil(bottom - ar.top + 6);
      if (!Number.isFinite(below)) return;
      const top = `max(14%, ${below}px)`;
      if (banner.style.top !== top) banner.style.top = top;
    };
    place();
    const timers = [setTimeout(place, 250), setTimeout(place, 1200)];
    window.addEventListener('resize', place);
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(place) : null;
    const hud = document.querySelector('[data-rhythm-hud]');
    if (ro && hud) ro.observe(hud);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener('resize', place);
      if (ro) ro.disconnect();
    };
  }, [tutorialProp]);
  const calibrationBannerRef = useRef(null),
    calibrationTapsRef = useRef(-1);
  const hasHold = chart.notes.some(note => note.type === 'HOLD');
  const debugChartLabel = chart.notes.some(note => note.type === 'FLICK' || note.type === 'SLIDE') ? 'MIX TEST' : hasHold ? 'HOLD TEST' : 'TAP TEST';
  const monsters = Array.isArray(monsterEntries) ? monsterEntries : [];
  const monstersRef = useRef(monsters);
  monstersRef.current = monsters;
  const monsterSignature = monsters.map(m => m ? `${m.baseId}|${m.imageUrl}|${JSON.stringify(m.colors || null)}` : '-').join(',');
  const canvasNotes = useState(() => rhythmCanvasNotesActive(RELEASE_FLAGS.rhythmCanvasNotes))[0];
  const stageCanvas = useState(() => canvasNotes && !debugPlay && !tutorial && !calibrating && rhythmStageCanvasWanted())[0];
  const stageIdleRef = useRef(null);
  useEffect(() => {
    RHYTHM_STAGE_CANVAS.start(stageCanvas, () => {
      if (stageIdleRef.current) stageIdleRef.current();
    }, RHYTHM_LANE_PRESS_GRADIENT);
    return () => RHYTHM_STAGE_CANVAS.stop();
  }, []);
  const prepareOn = useState(() => rhythmPrepareActive())[0];
  const prepareRef = useRef(null);
  const rhythmFrameDiagOf = () => {
    try {
      const area = typeof document !== 'undefined' ? document.querySelector('[data-rhythm-play-area]') : null,
        rect = area ? area.getBoundingClientRect() : null;
      return RHYTHM_FRAME_DIAG.snapshot({
        draw: !canvasNotes ? 'dom' : RHYTHM_CANVAS_RENDERER.gpuBand ? 'gpu' : String(RHYTHM_CANVAS_RENDERER.backend || 'canvas'),
        gpu: rhythmWebglRendererName(),
        dpr: typeof window !== 'undefined' ? Math.round((window.devicePixelRatio || 1) * 100) / 100 : 1,
        w: rect ? Math.round(rect.width) : 0,
        h: rect ? Math.round(rect.height) : 0,
        cores: typeof navigator !== 'undefined' && Number.isFinite(navigator.hardwareConcurrency) ? navigator.hardwareConcurrency : 0,
        effect: String(settings?.stageEffect || ''),
        fps: String(settings?.frameRateMode || ''),
        light: !!settings?.lightweightMode,
        heat: heatCappedRef.current ? rhythmHeatCappedAtStartRef.current ? 2 : 1 : 0,
        skyHit: typeof RHYTHM_HELL_SKY_HIT === 'object' ? String(RHYTHM_HELL_SKY_HIT.id || '') : '',
        ...(stageCanvas ? {
          stage: 'on'
        } : null),
        prep: prepareOn ? 1 : 0,
        prepMs: prepareRef.current ? prepareRef.current.ms : null,
        prepWaitMs: prepareRef.current ? prepareRef.current.waitMs : null,
        drawMode: String(settings?.noteDrawMode || ''),
        gpuPref: rhythmGpuBandPreference() || 'default',
        webglWanted: webglWanted ? 1 : 0,
        fallback: webglWanted && (webglLost || RHYTHM_CANVAS_RENDERER.backend !== 'webgl') ? 1 : 0,
        bandFallback: webglWanted && RHYTHM_CANVAS_RENDERER.backend === 'webgl' && rhythmGpuBandActive() && !RHYTHM_CANVAS_RENDERER.gpuBand ? 1 : 0
      });
    } catch (e) {
      return null;
    }
  };
  const skyChart = useMemo(() => rhythmChartHasSky(chart?.notes), [chart]);
  RHYTHM_ROAD_WIDTH.set(orientationIsLandscape() ? RHYTHM_ROAD_WIDTHS[settings.roadWidth] || 1 : 1);
  const eclipse = !listenMv && !questBack && rhythmEclipseOn(settings);
  const moonBackdrop = !listenMv && !questBack && rhythmMoonBackdrop(settings);
  const [eclipseStillByLoad, setEclipseStillByLoad] = useState(false);
  const eclipseMove = eclipse && !eclipseStillByLoad && canvasNotes && !calibrating && (!lineAdjust || previewHands) && rhythmEclipseCanMove(settings) && !(settings.autoEffectDown !== false && effectCap > 0);
  const eclipseCam = useMemo(() => eclipseMove ? rhythmEclipseCamera(chart?.notes) : null, [eclipseMove, chart]);
  const eclipseCamRef = useRef(null);
  eclipseCamRef.current = eclipseCam;
  React.useLayoutEffect(() => eclipseCam ? RHYTHM_VIEW_ROTATION.bindLaneCamera(eclipseCam) : undefined, [eclipseCam]);
  const cameraDeep = useState(() => rhythmCameraDeepActive())[0];
  RHYTHM_PROJECTION_CAMERA.set(cameraDeep);
  const [skyLineTick, setSkyLineTick] = useState(0);
  if (skyChart) RHYTHM_SKY_LIFT.set(orientationIsLandscape());
  const skyPlane = skyChart ? rhythmSkyPlane(eclipse) : null;
  const skyCoverRef = useRef(null),
    skyDeferRef = useRef([]);
  if (canvasNotes && skyPlane) {
    if (!skyCoverRef.current || skyCoverRef.current.key !== `${RHYTHM_SKY_LANE_LOOK.id}|${skyPlane.poly}`) skyCoverRef.current = rhythmSkyCoverShape(skyPlane);
  } else skyCoverRef.current = null;
  useEffect(() => {
    RHYTHM_GESTURE_RUNTIME.setSlideSwapListener?.((keyA, keyB, noteA, noteB) => {
      RHYTHM_INPUT_REC.event('swap', {
        note: noteA?.index,
        other: noteB?.index,
        key: keyA,
        otherKey: keyB
      });
      const run = runRef.current;
      if (!run || run.finished || run.paused) return false;
      const indexA = run.activePointers.get(keyA),
        indexB = run.activePointers.get(keyB);
      if (indexA === undefined || indexB === undefined || run.notes[indexA] !== noteA || run.notes[indexB] !== noteB) return false;
      run.activePointers.set(keyA, indexB);
      run.activePointers.set(keyB, indexA);
      noteA.activePointerId = keyB;
      noteB.activePointerId = keyA;
      return true;
    });
    return () => RHYTHM_GESTURE_RUNTIME.setSlideSwapListener?.(null);
  }, []);
  useEffect(() => {
    RHYTHM_SKY_INPUT.active = skyChart;
    RHYTHM_SKY_REACH_ADAPT.reset();
    return () => {
      RHYTHM_SKY_INPUT.active = false;
      RHYTHM_SKY_REACH_ADAPT.reset();
    };
  }, [skyChart]);
  const scrollChanges = rawChart?.scrollChanges || (dungeon && Array.isArray(dungeon.scroll) ? dungeon.scroll : null),
    scrollGroups = rawChart?.scrollGroups || null;
  useEffect(() => {
    rhythmScrollSet(scrollChanges, rhythmTravelMsForSpeed(settings.noteSpeed), scrollGroups);
    return () => rhythmScrollSet(null);
  }, [scrollChanges, scrollGroups, settings.noteSpeed]);
  const [autoQuality, setAutoQuality] = useState(() => rhythmAutoQualityMemory.level);
  const autoQualityAtStart = useState(() => rhythmAutoQualityMemory.level)[0];
  const autoQualityLevelRef = useRef(autoQuality);
  autoQualityLevelRef.current = autoQuality;
  const renderQualityNow = rhythmEffectiveRenderQuality(settings.renderQuality, autoQuality);
  const renderQualityStill = rhythmEffectiveRenderQuality(settings.renderQuality, autoQualityAtStart);
  const stepAutoQualityRef = useRef(null);
  stepAutoQualityRef.current = () => setAutoQuality(level => {
    const index = RHYTHM_RENDER_QUALITY_STEPS.indexOf(level);
    const next = RHYTHM_RENDER_QUALITY_STEPS[Math.min(RHYTHM_RENDER_QUALITY_STEPS.length - 1, Math.max(0, index) + 1)];
    rhythmAutoQualityMemory.level = next;
    return next;
  });
  const [heatCapped, setHeatCapped] = useState(() => rhythmHeatCappedNow());
  const heatCappedRef = useRef(heatCapped);
  heatCappedRef.current = heatCapped;
  const rhythmHeatCappedAtStartRef = useRef(heatCapped);
  const noteCanvasMaxDpr = Math.min(settings.effectAmount === 'MINIMAL' ? 2 : RHYTHM_NOTE_CANVAS_MAX_DPR, rhythmRenderQualityCap(renderQualityNow, RHYTHM_NOTE_CANVAS_MAX_DPR), heatCapped ? RHYTHM_HEAT_DPR_CAP : RHYTHM_NOTE_CANVAS_MAX_DPR);
  const noteCanvasMaxDprRef = useRef(noteCanvasMaxDpr);
  noteCanvasMaxDprRef.current = noteCanvasMaxDpr;
  const noteCanvasRef = useRef(null);
  const webglWanted = useState(() => canvasNotes && rhythmWebglNotesActive(settings.noteDrawMode))[0];
  const [webglLost, setWebglLost] = useState(false);
  const webglNotes = webglWanted && !webglLost;
  useEffect(() => {
    if (!canvasNotes) return undefined;
    RHYTHM_CANVAS_RENDERER.attach(noteCanvasRef.current, {
      eclipse,
      webgl: webglNotes,
      gpuBand: rhythmGpuBandActive()
    });
    const canvas = noteCanvasRef.current;
    if (canvas) canvas.dataset.rhythmNoteBackend = RHYTHM_CANVAS_RENDERER.backend;
    if (webglNotes && canvas && RHYTHM_CANVAS_RENDERER.ready === false) {
      setWebglLost(true);
      return () => {
        RHYTHM_CANVAS_RENDERER.release();
      };
    }
    const onLost = () => setWebglLost(true);
    if (canvas && RHYTHM_CANVAS_RENDERER.backend === 'webgl') canvas.addEventListener('webglcontextlost', onLost);
    RHYTHM_CANVAS_RENDERER.enableHits(RHYTHM_CANVAS_RENDERER.backend === 'webgl' || rhythmCanvasHitsActive() ? playAreaRef.current : null);
    RHYTHM_CANVAS_RENDERER.enableSkyHits(playAreaRef.current);
    return () => {
      if (canvas) canvas.removeEventListener('webglcontextlost', onLost);
      RHYTHM_CANVAS_RENDERER.release();
    };
  }, [canvasNotes, webglNotes]);
  const noteElements = useMemo(() => canvasNotes ? null : chart.notes.map((note, index) => {
    const monsterSlot = rhythmNoteMonsterSlot(note),
      monster = monsterSlot ? monsters[monsterSlot - 1] || null : null;
    return React.createElement("div", {
      key: index,
      ref: el => laneRefs.current[index] = el,
      "data-rhythm-note": true,
      "data-note-type": note.type,
      "data-rhythm-note-wide": rhythmNoteIsWide(note) ? '1' : undefined,
      "data-rhythm-monster-note": monster ? monsterSlot : undefined,
      className: "absolute top-0 h-5",
      style: {
        left: `calc(${note.lane * 20}% + 5px)`,
        width: 'calc(20% - 10px)',
        pointerEvents: 'none'
      }
    }, note.type === 'HOLD' && React.createElement("span", {
      "data-rhythm-hold-body": true,
      className: "absolute left-[18%] right-[18%] bottom-1/2 rounded-t-lg bg-gradient-to-t from-cyan-500/90 to-cyan-200/70",
      style: {
        height: 'var(--rhythm-hold-body, 0px)'
      }
    }), (note.type === 'HOLD' || note.type === 'SLIDE') && React.createElement("span", {
      "data-rhythm-end-bar": true,
      "data-rhythm-end-flick": note.endFlick === true ? '1' : undefined,
      "aria-hidden": "true",
      className: "absolute z-[2] h-2 rounded-full border border-white/80 bg-gradient-to-r from-fuchsia-400 via-cyan-100 to-fuchsia-400 shadow-[0_0_10px_#67e8f9,0_0_18px_#d946ef]",
      style: {
        pointerEvents: 'none',
        transform: 'scaleY(var(--rhythm-end-depth-scale, 1))',
        boxShadow: settings.lightweightMode || settings.effectAmount === 'MINIMAL' ? 'none' : settings.effectAmount === 'LOW' ? '0 0 7px #67e8f9' : '0 0 10px #67e8f9,0 0 18px #d946ef'
      }
    }), React.createElement("span", {
      "data-rhythm-note-head": true,
      className: `absolute inset-0 rounded-full ${monster ? 'bg-gradient-to-b from-amber-100 to-amber-500 ring-2 ring-amber-200' : note.type === 'HOLD' ? 'border-2 border-white/90 bg-gradient-to-b from-cyan-50 to-cyan-400' : 'bg-gradient-to-b from-amber-200 to-fuchsia-500'}`,
      style: {
        boxShadow: settings.lightweightMode || settings.effectAmount === 'MINIMAL' ? 'none' : settings.effectAmount === 'LOW' ? '0 2px 6px rgba(15,23,42,.45)' : '0 10px 15px -3px rgba(0,0,0,.24)'
      }
    }, !monster && note.type === 'HOLD' && React.createElement("i", {
      "data-rhythm-hold-head-mark": true,
      "aria-hidden": "true",
      className: "pointer-events-none absolute left-[24%] right-[24%] top-1/2 block h-[2px] -translate-y-1/2 rounded-full bg-sky-950/55"
    }), note.type === 'FLICK' && React.createElement("i", {
      "data-rhythm-flick-arrow": true,
      "aria-hidden": "true"
    })), monster && !monsterFaceHidden && React.createElement("span", {
      "data-rhythm-monster-face": true,
      "aria-hidden": "true",
      className: "absolute left-1/2 top-1/2 flex h-[42px] w-[42px] items-center justify-center",
      style: {
        transform: 'translate(-50%,-50%) scale(var(--rhythm-note-depth-scale, 1))'
      }
    }, monster.imageUrl && React.createElement(DyedMonsterImage, {
      baseId: monster.baseId,
      src: monster.imageUrl,
      alt: "",
      masuColors: monster.colors,
      draggable: false,
      className: "h-full w-full object-contain"
    })));
  }), [chart.notes, monsterSignature, settings.lightweightMode, settings.effectAmount, monsterFaceHidden]);
  const [sideArtUrls, setSideArtUrls] = useState([]);
  const partnerLineRef = useRef(null);
  useEffect(() => {
    let cancelled = false;
    const made = [];
    const deviceDpr = typeof window !== 'undefined' && window.devicePixelRatio > 0 ? window.devicePixelRatio : 1;
    const px = Math.round(180 * Math.min(3, Math.max(1, deviceDpr)));
    const toUrl = canvas => new Promise(resolve => {
      try {
        canvas.toBlob(blob => resolve(blob ? URL.createObjectURL(blob) : null), 'image/png');
      } catch (e) {
        resolve(null);
      }
    });
    Promise.all(monsters.map(monster => monster && monster.imageUrl ? bakeDyedMonsterCanvas({
      baseId: monster.baseId,
      src: monster.imageUrl,
      masuColors: monster.colors
    }, px).then(canvas => canvas ? toUrl(canvas) : null) : Promise.resolve(null))).then(list => {
      list.forEach(url => {
        if (url) made.push(url);
      });
      if (cancelled) {
        made.forEach(url => URL.revokeObjectURL(url));
        return;
      }
      setSideArtUrls(list);
    });
    return () => {
      cancelled = true;
      made.forEach(url => URL.revokeObjectURL(url));
    };
  }, [monsterSignature]);
  const faceBitmapsRef = useRef([]);
  useEffect(() => {
    if (!canvasNotes || monsterFaceHidden) {
      faceBitmapsRef.current = [];
      return undefined;
    }
    let cancelled = false;
    const deviceDpr = typeof window !== 'undefined' && window.devicePixelRatio > 0 ? window.devicePixelRatio : 1;
    const dpr = Math.min(deviceDpr, noteCanvasMaxDpr);
    monsters.forEach((monster, index) => {
      rhythmBakeMonsterFace(monster, dpr).then(face => {
        if (!cancelled && face) {
          faceBitmapsRef.current[index] = face;
          RHYTHM_CANVAS_RENDERER.preloadImage(face.plain);
          RHYTHM_CANVAS_RENDERER.preloadImage(face.glow);
        }
      });
    });
    return () => {
      cancelled = true;
    };
  }, [canvasNotes, monsterSignature, monsterFaceHidden, settings.lightweightMode, settings.effectAmount, noteCanvasMaxDpr]);
  const RHYTHM_LANE_PRESS_GRADIENT = 'linear-gradient(to bottom,rgba(56,189,248,.05) 0%,rgba(56,189,248,.1) 42%,rgba(56,189,248,.24) 58%,rgba(125,211,252,.5) calc(100% - var(--mh-judgment-line-bottom,20%) - 14%),rgba(224,242,254,.74) calc(100% - var(--mh-judgment-line-bottom,20%) - 3%),rgba(248,250,252,.9) calc(100% - var(--mh-judgment-line-bottom,20%)),rgba(56,189,248,.72) calc(100% - var(--mh-judgment-line-bottom,20%) + 4%),rgba(37,99,235,.55) 100%)';
  const laneElements = useMemo(() => React.createElement(React.Fragment, null, React.createElement("div", {
    className: "pointer-events-none absolute inset-0 grid",
    style: {
      gridTemplateColumns: `repeat(${RHYTHM_LANE_COUNT},minmax(0,1fr))`
    }
  }, Array.from({
    length: RHYTHM_LANE_COUNT
  }, (_, lane) => React.createElement("div", {
    key: lane,
    "data-rhythm-lane": lane,
    "data-pressed": "false",
    "aria-hidden": "true",
    className: "relative border-r border-white/20 bg-slate-900/40",
    style: {
      transition: settings.lightweightMode ? 'none' : 'background-color 60ms linear, box-shadow 60ms linear, border-color 60ms linear',
      borderBottom: '3px solid transparent',
      boxSizing: 'border-box'
    }
  }))), React.createElement("div", {
    className: "pointer-events-none absolute inset-0",
    "aria-hidden": "true"
  }, Array.from({
    length: RHYTHM_LANE_COUNT
  }, (_, index) => React.createElement("i", {
    key: index,
    "data-rhythm-sublane-boundary": ""
  }))), React.createElement("div", {
    className: "pointer-events-none absolute inset-0",
    "aria-hidden": "true",
    "data-rhythm-lane-press-layer": "",
    style: {
      "--mh-lane-glow": settings.laneGlow === 'NONE' ? '0' : settings.laneGlow === 'LOW' ? '.35' : '1',
      ...(skyChart ? {
        zIndex: 3
      } : null)
    }
  }, Array.from({
    length: RHYTHM_SUB_LANE_COUNT
  }, (_, subLane) => React.createElement("i", {
    key: subLane,
    "data-rhythm-sublane-feedback": subLane,
    "data-pressed": "false",
    className: "absolute inset-0 opacity-0",
    style: {
      clipPath: rhythmSubLanePolygon(subLane),
      background: RHYTHM_LANE_PRESS_GRADIENT
    }
  })))), [settings.lightweightMode, settings.effectAmount, settings.laneGlow, skyChart]);
  const monsterForNote = note => {
    const slot = rhythmNoteMonsterSlot(note);
    return slot ? monstersRef.current[slot - 1] || null : null;
  };
  const fullComboBandRef = useRef(null),
    sideMonsterRefs = useRef([]),
    screenFlashRef = useRef(null),
    touchSweepRef = useRef(null),
    judgmentTextRef = useRef(null),
    skyJudgmentTextRef = useRef(null),
    skyJudgmentBurstRef = useRef(null),
    comboRef = useRef(null),
    judgmentBurstRef = useRef(null),
    comboRingRef = useRef(null);
  const hudRef = useRef(null);
  if (!hudRef.current) hudRef.current = rhythmCreateHud();
  useEffect(() => {
    const hud = hudRef.current;
    RHYTHM_PLAY_WATCH.hud = hud;
    RHYTHM_PLAY_WATCH.songId = song && song.songId || '';
    RHYTHM_PLAY_WATCH.timeMs = 0;
    return () => {
      if (RHYTHM_PLAY_WATCH.hud === hud) {
        RHYTHM_PLAY_WATCH.jd = null;
        RHYTHM_PLAY_WATCH.jx = null;
        RHYTHM_PLAY_WATCH.hud = null;
        RHYTHM_PLAY_WATCH.songId = '';
        RHYTHM_PLAY_WATCH.timeMs = 0;
      }
    };
  }, []);
  const [haloKeys, setHaloKeys] = useState(null);
  useEffect(() => {
    let cancelled = false,
      made = null;
    setHaloKeys(null);
    const textEl = judgmentTextRef.current;
    if (!textEl || typeof document === 'undefined') return undefined;
    rhythmBakeJudgmentHalos(textEl, rhythmRenderQualityCap(renderQualityStill, 2)).then(baked => {
      if (!baked) return;
      if (cancelled) {
        baked.forEach(item => URL.revokeObjectURL(item.url));
        return;
      }
      made = baked;
      let style = document.querySelector('style[data-rhythm-judgment-halo-style]');
      if (!style) {
        style = document.createElement('style');
        style.setAttribute('data-rhythm-judgment-halo-style', '');
        document.head.appendChild(style);
      }
      style.textContent = baked.map(item => `[data-rhythm-judgment-text][data-halo="1"][data-judgment="${item.judgment}"]${item.precise ? '[data-judgment-precise="1"]' : ':not([data-judgment-precise="1"])'}::before{background-image:url("${item.url}");width:${item.width.toFixed(4)}em;height:${item.height.toFixed(4)}em}`).join('\n');
      setHaloKeys(new Set(baked.map(item => `${item.judgment}|${item.precise}`)));
    }).catch(() => {});
    return () => {
      cancelled = true;
      const style = document.querySelector('style[data-rhythm-judgment-halo-style]');
      if (style) style.textContent = '';
      if (made) made.forEach(item => URL.revokeObjectURL(item.url));
    };
  }, [settings.effectAmount, settings.lightweightMode, renderQualityStill]);
  const lifeBoxRef = useRef(null),
    lifeDamageRef = useRef(null);
  const stageBaseLevel = rhythmStageLevel(settings);
  const stageLevel = listenMv ? 'SIMPLE' : rhythmFxStageLevel(settings, stageBaseLevel);
  const stageArtRef = useRef(null),
    stagePulseRef = useRef(null);
  const stageGlWanted = useState(() => stageLevel !== 'SIMPLE' && (rhythmStageGlActive(webglWanted) || stageLevel === 'LIVE' && rhythmStageGlPreference() !== 'css' && rhythmWebglGpuUsable()))[0];
  const [stageGlLost, setStageGlLost] = useState(false);
  const stageGl = stageGlWanted && stageLevel !== 'SIMPLE' && !stageGlLost;
  const stageGlRef = useRef(null);
  const roadFxBase = settings.roadFx === true && settings.effectAmount !== 'MINIMAL' && !settings.lightweightMode;
  const roadBeatLineOn = rhythmFxOn(settings, 'beatLine', roadFxBase),
    roadEdgeOn = rhythmFxOn(settings, 'roadEdge', roadFxBase),
    roadFogOn = rhythmFxOn(settings, 'roadFog', roadFxBase);
  const roadFxOn = roadBeatLineOn || roadEdgeOn || roadFogOn;
  const roadFxRef = useRef(null);
  roadFxRef.current = roadFxOn && !tutorial ? rhythmSongBeatGrid(song.songId) : null;
  const roadPartsRef = useRef(null);
  roadPartsRef.current = {
    line: roadBeatLineOn,
    edge: roadEdgeOn,
    fog: roadFogOn
  };
  const roadLinesRef = useRef(null);
  if (!roadLinesRef.current) roadLinesRef.current = new Float32Array(6 * 64);
  const roadGlowRef = useRef(null);
  const climaxFxOn = settings.climaxFx === true && settings.effectAmount !== 'MINIMAL' && !settings.lightweightMode && !tutorial && typeof rhythmSongClimaxAt === 'function';
  const climaxRef = useRef(null);
  const specialFx = (!tutorial || listenMode && !tutorialProp) && typeof rhythmChartSpecialFx === 'function' ? rhythmChartSpecialFx(song.songId, difficulty.id) : null;
  const chargeEdgeLRef = useRef(null),
    chargeEdgeRRef = useRef(null),
    chargeBlastRef = useRef(null),
    chargeHitRef = useRef(null);
  const chargeEdgeClip = useMemo(() => specialFx && typeof rhythmSpanPolygon === 'function' ? {
    l: rhythmSpanPolygon(-.2, .16),
    r: rhythmSpanPolygon(RHYTHM_LANE_COUNT - .16, RHYTHM_LANE_COUNT + .2)
  } : null, [specialFx]);
  chargeHitRef.current = (note, judgment) => {
    const run = runRef.current,
      c = run && run.charge;
    if (!c) return;
    const z = note._mhZone,
      zone = c.zones[z];
    if (!zone) return;
    if (note._mhCharge === 1) {
      if (judgment !== 'MISS') c.hits[z] = (c.hits[z] || 0) + 1;
      return;
    }
    if (c.fin[z]) return;
    c.fin[z] = true;
    const blast = chargeBlastRef.current;
    if (!blast || typeof blast.animate !== 'function') return;
    for (const el of [chargeEdgeLRef.current, chargeEdgeRRef.current]) {
      if (!el || typeof el.animate !== 'function') continue;
      const o0 = Number(el.style.opacity) || 0;
      el.animate(judgment === 'MISS' ? [{
        opacity: o0
      }, {
        opacity: 0
      }] : [{
        opacity: o0,
        transform: 'scaleX(1)'
      }, {
        offset: .75,
        opacity: 1,
        transform: 'scaleX(.06)'
      }, {
        opacity: 0,
        transform: 'scaleX(.02)'
      }], {
        duration: judgment === 'MISS' ? 260 : 200,
        easing: 'ease-in'
      });
    }
    const r = Math.min(1, (c.hits[z] || 0) / Math.max(1, zone.n)),
      s0 = .3 + .9 * r,
      H = blast.parentElement ? blast.parentElement.clientHeight : 0;
    const dy = Math.max(0, (Number.isFinite(run._hitY) ? run._hitY : H * .8) - H * .04),
      tf = (y, sx, sy) => `translate(-50%,-50%) translateY(${y.toFixed(1)}px) scale(${sx.toFixed(3)},${sy.toFixed(3)})`;
    if (judgment === 'MISS') return;
    const big = 1.2 + 2.8 * r;
    try {
      if (typeof RHYTHM_NOTE_SE_RUNTIME.playAccent === 'function') RHYTHM_NOTE_SE_RUNTIME.playAccent(judgment);
    } catch {}
    blast.animate([{
      opacity: 1,
      transform: tf(0, s0, s0)
    }, {
      offset: .36,
      opacity: 1,
      transform: tf(dy, s0 * .8, s0 * 1.7)
    }, {
      offset: .5,
      opacity: .95,
      transform: tf(dy, big * 1.6, big * .5)
    }, {
      opacity: 0,
      transform: tf(dy, big * 2.4, big * .7)
    }], {
      duration: 440,
      delay: 150,
      easing: 'linear',
      fill: 'backwards'
    });
  };
  const climaxCycleMs = (() => {
    const grid = climaxFxOn ? rhythmSongBeatGrid(song.songId) : null;
    return grid ? Math.round(Math.min(1400, Math.max(500, grid.beatMs * 2))) : 900;
  })();
  const stageArtSrc = stageLevel !== 'SIMPLE' && typeof rhythmSongArtSrc === 'function' ? rhythmSongArtSrc(song) : '';
  const stageArtSize = rhythmFxArtSize(settings);
  const hudArtSrc = typeof rhythmSongArtSrc === 'function' ? rhythmSongArtSrc(song) : '';
  useEffect(() => {
    const canvas = stageArtRef.current;
    if (!canvas || !stageArtSrc) return;
    let alive = true;
    const img = new Image();
    img.onload = () => {
      if (!alive) return;
      try {
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.dataset.ready = '1';
      } catch (_) {}
    };
    img.src = stageArtSrc;
    return () => {
      alive = false;
      img.onload = null;
    };
  }, [stageArtSrc, stageGl, stageArtSize]);
  const sideMonsterElements = useMemo(() => {
    if (settings.sideMonsterOpacity === 'OFF') return null;
    const opacity = rhythmSideMonsterOpacityValue(settings.sideMonsterOpacity);
    return React.createElement("div", {
      "data-rhythm-side-monsters": true,
      "aria-hidden": "true",
      className: "pointer-events-none absolute inset-0"
    }, monsters.map((monster, index) => {
      if (!monster || !monster.imageUrl) return null;
      const slot = index + 1;
      return React.createElement("span", {
        key: slot,
        ref: el => {
          sideMonsterRefs.current[index] = el;
        },
        "data-rhythm-side-monster": slot,
        "data-rhythm-side-motion": settings.lightweightMode ? 'NONE' : settings.sideMonsterMotion,
        "data-rhythm-side-active": "0",
        "data-rhythm-side-phase": "intro",
        style: {
          '--rhythm-side-opacity': opacity,
          '--rhythm-side-delay': `${index % 2 === 0 ? 0 : -250}ms`
        }
      }, React.createElement("span", {
        "data-rhythm-side-monster-art": true
      }, sideArtUrls[index] ? React.createElement("img", {
        "data-rhythm-side-monster-baked": true,
        src: sideArtUrls[index],
        alt: "",
        draggable: false,
        className: "h-full w-full object-contain"
      }) : React.createElement(DyedMonsterImage, {
        baseId: monster.baseId,
        src: monster.imageUrl,
        alt: "",
        masuColors: monster.colors,
        draggable: false,
        className: "h-full w-full object-contain"
      })));
    }));
  }, [monsterSignature, settings.sideMonsterOpacity, settings.sideMonsterMotion, settings.lightweightMode, sideArtUrls]);
  const cutInRefs = useRef([]);
  const cutInOn = settings.monsterCutIn !== false && !settings.lightweightMode && settings.effectAmount !== 'MINIMAL';
  const monLayersOn = useState(() => rhythmMonLayersOn())[0];
  const monAbSet = useState(() => {
    try {
      const v = typeof localStorage !== 'undefined' ? localStorage.getItem('mh_rhythm_mon_ab_v1') : null;
      return v === '1' ? ['hop', 'flash', 'ring', ''] : v === '2' ? ['spark', 'se', 'cutin', 'all'] : null;
    } catch {
      return null;
    }
  })[0];
  const cutInElements = useMemo(() => {
    if (!cutInOn) return null;
    return React.createElement("div", {
      "data-rhythm-cutin": true,
      "aria-hidden": "true"
    }, monsters.map((monster, index) => {
      if (!monster || !sideArtUrls[index]) return null;
      return React.createElement("div", {
        key: index + 1,
        ref: el => {
          cutInRefs.current[index] = el;
        },
        "data-rhythm-cutin-slot": index + 1,
        "data-side": index % 2 === 0 ? 'left' : 'right'
      }, React.createElement("i", {
        "data-rhythm-cutin-band": true
      }), React.createElement("img", {
        src: sideArtUrls[index],
        alt: "",
        draggable: false,
        decoding: "async"
      }));
    }));
  }, [cutInOn, monsterSignature, sideArtUrls]);
  const abilityTimerRef = useRef(null),
    abilityRevisionRef = useRef(0),
    abilityBadgeRef = useRef(null),
    abilityFlashRef = useRef(null);
  const setAbilityFlash = text => {
    const el = abilityFlashRef.current;
    if (!el) return;
    if (text) {
      rhythmSetText(el, text);
      if (el.dataset.on !== '1') {
        el.dataset.on = '1';
        el.style.visibility = 'visible';
      }
    } else if (el.dataset.on !== '0') {
      el.dataset.on = '0';
      el.style.visibility = 'hidden';
    }
  };
  const emptyCounts = () => Object.fromEntries(RHYTHM_JUDGMENT_IDS.map(id => [id, 0]));
  const makeRuntimeNotes = (tickRules = false) => {
    const tracking = rhythmSlideTrackingFor(difficulty.id);
    const checkpointIntervalMs = rhythmSlideCheckpointIntervalMs(difficulty.id, typeof rhythmChartJudgeLevel === 'function' ? rhythmChartJudgeLevel(song && song.songId, difficulty.id, chart) : chart?.level);
    const tickGrid = tickRules ? rhythmSongBeatGrid(song.songId) : null;
    const protoOn = RHYTHM_NODE_BAND_PROTO.on(),
      protoChain = note => protoOn && RHYTHM_NODE_BAND_PROTO.wants(note);
    const steepCap = RHYTHM_NODE_BAND_PROTO.steep() ? RHYTHM_CHAIN_SLIDE_MAX_LANE_SPEED[difficulty.id] || 10 : 0,
      slideLanes = chart.notes.filter(n => n.type === 'SLIDE').flatMap(n => (n.slidePoints || []).map(p => Number(p.lane))).filter(Number.isFinite),
      laneLo = slideLanes.length ? Math.min(...slideLanes) : 0,
      laneHi = slideLanes.length ? Math.max(...slideLanes) : RHYTHM_LANE_COUNT - 1;
    return chart.notes.map(note => steepCap && protoChain(note) ? rhythmChainSlideProtoSteep(note, steepCap, laneLo, laneHi) : note).map((note, index) => ({
      ...note,
      index,
      done: false,
      activePointerId: null,
      holdJudgment: null,
      holdDeltaMs: 0,
      _rhythmSlideToleranceBonusLanes: tracking.toleranceBonusLanes,
      _rhythmTrackingGraceMs: tracking.graceMs,
      _rhythmCheckpointIntervalMs: checkpointIntervalMs,
      ...(tickRules && rhythmNoteHasBody(note) ? {
        _rhythmTickRules: true,
        _rhythmComboTicks: rhythmComboTickTimes(note, tickGrid, difficulty.id)
      } : {}),
      ...(tickRules && protoChain(note) ? {
        _rhythmNodeProto: true,
        _rhythmComboTicks: rhythmChainSlideNodeTimes(note, tickGrid)
      } : {}),
      ...(note.type === 'SLIDE' ? {
        _rhythmSlideRenderPoints: rhythmSlidePoints(note),
        _rhythmSlideCheckpoints: rhythmSlideCheckpointTimes(note, checkpointIntervalMs)
      } : {})
    }));
  };
  const initialView = () => ({
    status: lineAdjust && lineAdjust.phase === 'set' ? 'idle' : 'loading',
    score: 0,
    combo: 0,
    maxCombo: 0,
    last: '',
    lastPrecise: false,
    fastSlow: '',
    counts: emptyCounts(),
    fast: 0,
    slow: 0,
    precise: 0,
    life: dungeonStartLife,
    ability: null,
    result: null
  });
  const [view, setView] = useState(initialView);
  const [hudSongDim, setHudSongDim] = useState(false);
  useEffect(() => {
    if (view.status !== 'playing' || settings.hudSongFade === false || listenLook) {
      setHudSongDim(false);
      return undefined;
    }
    const timer = setTimeout(() => setHudSongDim(true), 4000);
    return () => clearTimeout(timer);
  }, [view.status, settings.hudSongFade, listenLook]);
  const [countdownStep, setCountdownStep] = useState(null);
  const countdownTimerRef = useRef(null);
  const countdownResolveRef = useRef(null);
  const [resumeCountdown, setResumeCountdown] = useState(false);
  const [songIntro, setSongIntro] = useState(null);
  const songIntroRef = useRef(null);
  const songIntroKey = songIntro ? songIntro.key : null;
  useEffect(() => {
    if (songIntroKey == null) return;
    let r2 = 0;
    const r1 = requestAnimationFrame(() => {
      r2 = requestAnimationFrame(() => {
        const intro = songIntroRef.current;
        if (!intro || intro.generation !== songIntroKey || !intro.visible || intro.shownAt != null) return;
        intro.shownAt = rhythmSongIntroNow();
        if (intro.skippable) {
          intro.minEnd = Math.max(intro.minEnd, intro.shownAt + intro.minMs);
          intro.maxEnd = Math.max(intro.maxEnd, intro.minEnd);
        }
      });
    });
    return () => {
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
    };
  }, [songIntroKey]);
  const resumingRef = useRef(false);
  const [pausedSongMs, setPausedSongMs] = useState(0);
  const songProgressRef = useRef(null);
  const songTimeRef = useRef(null);
  const paceRef = useRef(null),
    meterTicksRef = useRef([]);
  const luckGaugeRef = useRef(null),
    luckPointsRef = useRef(null),
    luckBannerTimerRef = useRef(null);
  const [luckyRush, setLuckyRush] = useState(false);
  const [luckyBanner, setLuckyBanner] = useState(null);
  const luckOn = settings.luckyRush !== false && !tutorial && !calibrating && !multi;
  const showLuckyBanner = useCallback((text, kind) => {
    if (luckBannerTimerRef.current) clearTimeout(luckBannerTimerRef.current);
    setLuckyBanner({
      text,
      kind,
      id: Date.now()
    });
    luckBannerTimerRef.current = setTimeout(() => {
      luckBannerTimerRef.current = null;
      setLuckyBanner(null);
    }, kind === 'rush' ? 1400 : 800);
  }, []);
  useEffect(() => () => {
    if (luckBannerTimerRef.current) clearTimeout(luckBannerTimerRef.current);
  }, []);
  const timingDisplay = RHYTHM_TIMING_DISPLAYS.includes(settings.timingDisplay) ? settings.timingDisplay : 'STANDARD';
  const [lifeDownCount, setLifeDownCount] = useState(0);
  const [lifeDownSlam, setLifeDownSlam] = useState(false);
  useEffect(() => {
    if (lifeDownCount <= 0) {
      setLifeDownSlam(false);
      return;
    }
    setLifeDownSlam(true);
    const timer = setTimeout(() => setLifeDownSlam(false), 1400);
    return () => clearTimeout(timer);
  }, [lifeDownCount]);
  const [comboMilestone, setComboMilestone] = useState(0);
  const comboMilestoneTier = Math.floor((Number(view.combo) || 0) / RHYTHM_COMBO_MILESTONE_STEP);
  useEffect(() => {
    if (!rhythmFxOn(settings, 'combo100', !settings.lightweightMode && settings.effectAmount !== 'MINIMAL') || comboMilestoneTier <= 0) {
      setComboMilestone(0);
      return;
    }
    setComboMilestone(comboMilestoneTier * RHYTHM_COMBO_MILESTONE_STEP);
    const timer = setTimeout(() => setComboMilestone(0), 1100);
    return () => clearTimeout(timer);
  }, [comboMilestoneTier, settings.lightweightMode, settings.effectAmount, settings.fx]);
  const comboMilestoneStage = Math.min(5, comboMilestoneTier);
  const lifeRatio = rhythmLifeRatio(view.life);
  const lifeState = rhythmLifeState(view.life);
  const comboTier = rhythmComboTier(view.combo);
  const stageTierNow = Math.min(3, Math.floor(comboTier / 2));
  const stageHostRef = useRef(null);
  const [stageImages, setStageImages] = useState(null);
  const stageFxBase = (stageBaseLevel === 'VIVID' || stageBaseLevel === 'LIVE') && settings.effectAmount !== 'MINIMAL';
  const stageBeamOn = rhythmFxOn(settings, 'searchlight', stageFxBase);
  const stageSparksPick = rhythmFxPick(settings, 'sparks'),
    stageSparks = stageSparksPick === 'AUTO' ? stageFxBase ? 'MANY' : 'NONE' : stageSparksPick;
  const stageLaserOn = rhythmFxOn(settings, 'laser', stageFxBase && stageBaseLevel === 'LIVE');
  const stagePensPick = rhythmFxPick(settings, 'penlight'),
    stagePens = stagePensPick === 'AUTO' ? stageFxBase && stageBaseLevel === 'LIVE' ? 'MANY' : 'NONE' : stagePensPick;
  const stageFxOn = stageBeamOn || stageSparks !== 'NONE';
  const stageTimingOn = rhythmFxOn(settings, 'timingLight', stageBaseLevel !== 'SIMPLE');
  useEffect(() => {
    const host = stageHostRef.current;
    if (!host || !stageFxOn || stageGl || typeof window === 'undefined' || typeof document === 'undefined') return undefined;
    let alive = true,
      made = [],
      timer = 0,
      lastKey = '';
    const toUrl = canvas => new Promise(resolve => {
      const done = url => {
        try {
          canvas.width = 0;
          canvas.height = 0;
        } catch (e) {}
        resolve(url);
      };
      try {
        canvas.toBlob(blob => done(blob ? URL.createObjectURL(blob) : null), 'image/png');
      } catch (e) {
        done(null);
      }
    });
    const bake = async () => {
      const w = host.clientWidth,
        h = host.clientHeight;
      if (!(w > 0 && h > 0)) return;
      const cap = renderQualityStill === 'STANDARD' ? 1.25 : rhythmRenderQualityCap(renderQualityStill, 1.5);
      const scale = Math.min(cap, Math.max(1, Number(window.devicePixelRatio) || 1));
      const key = `${w}x${h}@${scale}/${stageBeamOn ? 1 : 0}${stageSparks}`;
      if (key === lastKey) return;
      lastKey = key;
      const canvasOf = (cw, ch) => {
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(cw * scale));
        c.height = Math.max(1, Math.round(ch * scale));
        const g = c.getContext('2d');
        if (g) g.setTransform(scale, 0, 0, scale, 0, 0);
        return [c, g];
      };
      const bw = .38 * w,
        bh = 1.35 * h;
      const beams = stageBeamOn ? await Promise.all(RHYTHM_STAGE_BEAM_COLORS.map(color => {
        const [c, g] = canvasOf(bw, bh);
        if (!g) return null;
        rhythmDrawStageBeam(g, 0, 0, bw, bh, 0, color, 1);
        return toUrl(c);
      })) : [];
      const sparkWant = [stageSparks === 'MANY', stageSparks !== 'NONE'];
      const sparks = await Promise.all(RHYTHM_STAGE_SPARKS.map((layer, i) => {
        if (!sparkWant[i]) return '';
        const [c, g] = canvasOf(w, h * 2);
        if (!g) return null;
        const sprite = rhythmStageSparkSprite(layer, scale),
          size = sprite.width / scale;
        for (const [px, py] of layer.dots) for (const k of [0, 1]) g.drawImage(sprite, px / 100 * w - size / 2, py / 100 * h + k * h - size / 2, size, size);
        return toUrl(c);
      }));
      const urls = [...beams, ...sparks.filter((u, i) => sparkWant[i])];
      if (!alive || urls.some(url => !url)) {
        urls.forEach(url => {
          if (url) URL.revokeObjectURL(url);
        });
        return;
      }
      const old = made;
      made = urls;
      setStageImages({
        beams,
        sparks
      });
      setTimeout(() => old.forEach(url => URL.revokeObjectURL(url)), 1000);
    };
    bake();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(bake, 150);
    }) : null;
    if (observer) observer.observe(host);
    return () => {
      alive = false;
      clearTimeout(timer);
      if (observer) observer.disconnect();
      setStageImages(null);
      made.forEach(url => URL.revokeObjectURL(url));
    };
  }, [stageFxOn, stageGl, renderQualityStill, stageBeamOn, stageSparks]);
  const stageGlLiveRef = useRef(null);
  stageGlLiveRef.current = {
    tier: stageTierNow,
    fx: stageFxOn || stageLaserOn || stagePens !== 'NONE',
    beam: stageBeamOn,
    sparks: stageSparks,
    laser: stageLaserOn,
    pens: stagePens,
    live: stageLevel === 'LIVE' && (stageLaserOn || stagePens !== 'NONE'),
    art: stageLevel === 'CALM' ? .34 : .5,
    grid: stageLevel === 'LIVE' && !tutorial ? rhythmSongBeatGrid(song.songId) : null
  };
  const stageClockRef = useRef(null);
  if (!stageClockRef.current) stageClockRef.current = {
    t: null,
    at: 0
  };
  useEffect(() => {
    const canvas = stageGlRef.current,
      host = stageHostRef.current;
    if (!stageGl || !canvas || !host || typeof window === 'undefined' || typeof document === 'undefined') return undefined;
    const renderer = rhythmCreateStageGL(canvas);
    if (!renderer) {
      setStageGlLost(true);
      return undefined;
    }
    let alive = true,
      frame = 0,
      last = -1e9,
      artAt = -1,
      artSettled = false,
      dirty = true,
      lastTier = -1,
      lastFx = null,
      lastArt = null,
      w = host.clientWidth,
      h = host.clientHeight;
    const start = performance.now();
    const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const cap = renderQualityStill === 'STANDARD' ? 1.25 : rhythmRenderQualityCap(renderQualityStill, 1.5);
    const scale = Math.min(cap, Math.max(1, Number(window.devicePixelRatio) || 1));
    if (stageArtSrc) {
      const img = new Image();
      img.onload = () => {
        if (!alive) return;
        const c = document.createElement('canvas');
        c.width = stageArtSize;
        c.height = stageArtSize;
        const g = c.getContext('2d');
        if (!g) return;
        try {
          g.drawImage(img, 0, 0, stageArtSize, stageArtSize);
        } catch (_) {
          return;
        }
        if (renderer.setArt(c)) {
          artAt = performance.now();
          dirty = true;
        }
      };
      img.src = stageArtSrc;
    }
    const onLost = event => {
      if (event && typeof event.preventDefault === 'function') event.preventDefault();
      setStageGlLost(true);
    };
    canvas.addEventListener('webglcontextlost', onLost);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
      w = host.clientWidth;
      h = host.clientHeight;
      dirty = true;
    }) : null;
    if (observer) observer.observe(host);
    const loop = now => {
      frame = requestAnimationFrame(loop);
      const live = stageGlLiveRef.current || {},
        fx = !!live.fx && !reduce,
        tier = Number(live.tier) || 0;
      const fullArt = Number(live.art) || .5;
      if (tier !== lastTier || fx !== lastFx || fullArt !== lastArt) {
        lastTier = tier;
        lastFx = fx;
        lastArt = fullArt;
        dirty = true;
      }
      const fading = artAt >= 0 && now - artAt < 800;
      if (artAt >= 0 && !fading && !artSettled) {
        artSettled = true;
        dirty = true;
      }
      if (!dirty && !fx && !fading) return;
      if (!dirty && now - last < 28) return;
      if (!(w > 0 && h > 0)) return;
      last = now;
      dirty = false;
      const artA = artAt < 0 ? 0 : fullArt * rhythmStageEaseOut(Math.min(1, (now - artAt) / 800));
      let liveArg = null;
      if (live.live && fx) {
        const clock = stageClockRef.current,
          grid = live.grid,
          songMs = clock && Number.isFinite(clock.t) ? clock.t + Math.min(250, Math.max(0, now - clock.at)) : null;
        if (grid && songMs !== null) {
          const beats = (songMs - rhythmBeatZeroAt(grid, songMs)) / grid.beatMs,
            index = Math.floor(beats),
            since = (beats - index) * grid.beatMs,
            onBar = (index % grid.bar + grid.bar) % grid.bar === 0;
          liveArg = {
            beats,
            bar: grid.bar,
            pulse: beats >= 0 ? Math.exp(-since / (onBar ? 240 : 160)) * (onBar ? 1 : .6) : 0
          };
        } else liveArg = {
          beats: (now - start) / 500,
          bar: 4,
          pulse: 0
        };
      }
      renderer.draw({
        w,
        h,
        scale,
        timeMs: now - start,
        artA,
        fx,
        tier,
        live: liveArg,
        beam: live.beam !== false,
        sparks: live.sparks || 'MANY',
        laser: live.laser !== false,
        pens: live.pens || 'MANY'
      });
    };
    frame = requestAnimationFrame(loop);
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      if (observer) observer.disconnect();
      canvas.removeEventListener('webglcontextlost', onLost);
      renderer.release();
    };
  }, [stageGl, stageArtSrc, renderQualityStill, stageArtSize]);
  const comboPosition = RHYTHM_COMBO_POSITIONS.includes(settings.comboPosition) ? settings.comboPosition : 'CENTER';
  const [isLandscape, setIsLandscape] = useState(() => orientationIsLandscape());
  const [stageHudOn, setStageHudOn] = useState(false);
  const stageHudKey = stageCanvas && !eclipseCam ? JSON.stringify([settings.effectAmount, settings.lightweightMode === true, settings.judgmentFx === true, rhythmFxAttrs(settings), comboPosition, settings.comboSize, settings.comboOpacity, isLandscape, renderQualityStill, !!skyChart]) : '';
  useEffect(() => {
    if (!stageHudKey) return undefined;
    let cancelled = false;
    setStageHudOn(false);
    const text = judgmentTextRef.current,
      area = playAreaRef.current;
    if (!text || !area || !text.parentElement) return undefined;
    const fx = settings,
      light = fx.lightweightMode === true || fx.effectAmount === 'MINIMAL',
      onFast = {
        ...fx,
        fastSlowDisplay: true
      };
    RHYTHM_STAGE_HUD.prepare({
      area,
      display: text.parentElement,
      judgmentClass: text.className,
      smallClassFast: rhythmHudJudgmentFastSlowClass(onFast, 'FAST'),
      smallClassSlow: rhythmHudJudgmentFastSlowClass(onFast, 'SLOW'),
      judgePops: !light || rhythmFxPick(fx, 'judgeFlow') === 'ON',
      comboPops: !light || rhythmFxPick(fx, 'comboBounce') === 'ON',
      combo: {
        pos: comboPosition,
        wide: isLandscape,
        size: rhythmFiniteInRange(fx.comboSize, RHYTHM_COMBO_SIZE_MIN, RHYTHM_COMBO_SIZE_MAX, 100) / 100,
        opacity: rhythmFiniteInRange(fx.comboOpacity, RHYTHM_COMBO_OPACITY_MIN, RHYTHM_COMBO_OPACITY_MAX, 100) / 100,
        scaleOf: rhythmComboTierScale
      },
      dpr: noteCanvasMaxDprRef.current || 2,
      lost: () => {
        if (!cancelled) setStageHudOn(false);
      }
    }).then(ok => {
      if (!cancelled && ok) setStageHudOn(true);
    }).catch(() => {});
    return () => {
      cancelled = true;
      RHYTHM_STAGE_HUD.stop();
    };
  }, [stageHudKey]);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia('(orientation: landscape)');
    const onChange = () => setIsLandscape(orientationIsLandscape());
    onChange();
    const unsubscribeRotation = RHYTHM_VIEW_ROTATION.subscribe(onChange);
    if (mql.addEventListener) mql.addEventListener('change', onChange);else mql.addListener?.(onChange);
    return () => {
      unsubscribeRotation();
      if (mql.removeEventListener) mql.removeEventListener('change', onChange);else mql.removeListener?.(onChange);
    };
  }, []);
  const roadFactor = isLandscape ? RHYTHM_ROAD_WIDTHS[settings.roadWidth] || 1 : 1;
  RHYTHM_ROAD_WIDTH.set(roadFactor);
  React.useLayoutEffect(() => {
    RHYTHM_ROAD_WIDTH.set(roadFactor);
    const area = playAreaRef.current;
    if (area) {
      rhythmLayoutPlayArea(area);
      if (typeof window !== 'undefined' && typeof window.rhythmLaneSvgRefresh === 'function') window.rhythmLaneSvgRefresh();
    }
  }, [roadFactor]);
  useEffect(() => () => {
    RHYTHM_ROAD_WIDTH.reset();
    RHYTHM_PROJECTION_CAMERA.reset();
  }, []);
  const laneCoverStyle = useMemo(() => {
    let percent = rhythmFiniteStep(settings.laneCover, RHYTHM_LANE_COVER_MIN, RHYTHM_LANE_COVER_MAX, RHYTHM_LANE_COVER_STEP, 0);
    if (!(percent > 0)) return null;
    const line = RHYTHM_JUDGMENT_LINE_Y.ratio,
      base = rhythmProjectionScale(line);
    const skyAt = y => {
      if (!skyChart || !(base > 0)) return 0;
      let lo = 0,
        hi = line;
      for (let k = 0; k < 18; k++) {
        const m = (lo + hi) / 2;
        if (m - rhythmSkyLiftRatio(m) < y) lo = m;else hi = m;
      }
      return rhythmProjectionScale(lo);
    };
    if (skyChart) percent = Math.min(percent, Math.max(0, (line - RHYTHM_SKY_LIFT.ratio) * 100 - 8));
    if (!(percent > 0)) return null;
    const steps = 8,
      left = [],
      right = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        y = t * percent / 100,
        half = Math.min(50, 50 * Math.max(rhythmProjectionScale(y), skyAt(y)) + 1);
      left.push(`${(50 - half).toFixed(2)}% ${(t * 100).toFixed(2)}%`);
      right.unshift(`${(50 + half).toFixed(2)}% ${(t * 100).toFixed(2)}%`);
    }
    const clip = `polygon(${left.concat(right).join(',')})`;
    return {
      height: `${percent}%`,
      clipPath: clip,
      WebkitClipPath: clip
    };
  }, [settings.laneCover, roadFactor, skyChart, isLandscape, skyLineTick]);
  const hudLeftRef = useRef(null);
  const RHYTHM_CLOCK_SIDE_MIN_WIDTH = 100;
  const [clockPlace, setClockPlace] = useState(null);
  const clockOnLeft = true;
  useEffect(() => {
    if (!clockOnLeft) {
      setClockPlace(null);
      return;
    }
    let frame = 0;
    const measure = () => {
      const area = playAreaRef.current,
        hud = hudLeftRef.current;
      if (!area || !hud) return;
      const ar = RHYTHM_VIEW_ROTATION.rectOf(area),
        hr = RHYTHM_VIEW_ROTATION.rectOf(hud);
      if (!(ar && hr && ar.width > 0 && ar.height > 0)) return;
      const laneLeftAt = y => ar.width / 2 - ar.width / 2 * rhythmProjectionScale(Math.min(1, Math.max(0, y) / ar.height));
      const sideTop = Math.max(4, Math.round(hr.top - ar.top)),
        sideLeft = Math.round(hr.right - ar.left) + 12;
      const sideWidth = Math.floor(laneLeftAt(sideTop + 48) - 10 - sideLeft);
      if (sideWidth >= RHYTHM_CLOCK_SIDE_MIN_WIDTH) {
        setClockPlace(prev => prev && prev.top === sideTop && prev.left === sideLeft && prev.width === sideWidth ? prev : {
          top: sideTop,
          left: sideLeft,
          width: sideWidth
        });
        return;
      }
      const top = Math.round(hr.bottom - ar.top + 8),
        bottom = top + 44;
      const laneLeft = laneLeftAt(bottom);
      const width = Math.max(60, Math.floor(laneLeft - 12 - 6));
      setClockPlace(prev => prev && prev.top === top && prev.left === 12 && prev.width === width ? prev : {
        top,
        left: 12,
        width
      });
    };
    measure();
    frame = requestAnimationFrame(measure);
    const later = setTimeout(measure, 400);
    window.addEventListener('resize', measure);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(later);
      window.removeEventListener('resize', measure);
    };
  }, [clockOnLeft, song.songId, view.status, roadFactor]);
  useEffect(() => {
    const box = lifeBoxRef.current;
    if (!box) return;
    if (!isLandscape) {
      box.style.removeProperty('--mh-life-track-max');
      return;
    }
    const apply = () => {
      const area = playAreaRef.current;
      const ar = area ? RHYTHM_VIEW_ROTATION.rectOf(area) : null;
      if (!(ar && ar.width > 0)) return;
      box.style.setProperty('--mh-life-track-max', `${Math.max(60, Math.floor(ar.width * 0.38 - 150))}px`);
    };
    apply();
    const later = setTimeout(apply, 400);
    window.addEventListener('resize', apply);
    return () => {
      clearTimeout(later);
      window.removeEventListener('resize', apply);
    };
  }, [isLandscape, view.status]);
  const stopFrame = useCallback(() => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
  }, []);
  const skyJudgmentTimerRef = useRef(null),
    skyJudgmentRevisionRef = useRef(0);
  const clearJudgmentTimer = useCallback(() => {
    if (judgmentTimerRef.current !== null) clearTimeout(judgmentTimerRef.current);
    judgmentTimerRef.current = null;
    ++judgmentRevisionRef.current;
    if (skyJudgmentTimerRef.current !== null) clearTimeout(skyJudgmentTimerRef.current);
    skyJudgmentTimerRef.current = null;
    ++skyJudgmentRevisionRef.current;
  }, []);
  const scheduleJudgmentClear = useCallback((sky = false) => {
    if (sky) {
      if (skyJudgmentTimerRef.current !== null) clearTimeout(skyJudgmentTimerRef.current);
      const revision = ++skyJudgmentRevisionRef.current;
      skyJudgmentTimerRef.current = setTimeout(() => {
        if (revision !== skyJudgmentRevisionRef.current) return;
        skyJudgmentTimerRef.current = null;
        hudRef.current.set({
          skyLast: '',
          skyLastPrecise: false,
          skyFastSlow: ''
        });
      }, RHYTHM_JUDGMENT_DISPLAY_MS);
      return;
    }
    if (judgmentTimerRef.current !== null) clearTimeout(judgmentTimerRef.current);
    const revision = ++judgmentRevisionRef.current;
    judgmentTimerRef.current = setTimeout(() => {
      if (revision !== judgmentRevisionRef.current) return;
      judgmentTimerRef.current = null;
      hudRef.current.set({
        last: '',
        lastPrecise: false,
        fastSlow: ''
      });
    }, RHYTHM_JUDGMENT_DISPLAY_MS);
  }, []);
  const clearAbilityTimer = useCallback(() => {
    if (abilityTimerRef.current !== null) clearTimeout(abilityTimerRef.current);
    abilityTimerRef.current = null;
    ++abilityRevisionRef.current;
    setAbilityFlash('');
  }, []);
  const clearCountdown = useCallback(() => {
    if (countdownTimerRef.current) {
      clearTimeout(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    if (countdownResolveRef.current) {
      const resolve = countdownResolveRef.current;
      countdownResolveRef.current = null;
      resolve(false);
    }
    setCountdownStep(null);
  }, []);
  const scheduleAbilityClear = useCallback(() => {
    if (abilityTimerRef.current !== null) clearTimeout(abilityTimerRef.current);
    const revision = ++abilityRevisionRef.current;
    abilityTimerRef.current = setTimeout(() => {
      if (revision !== abilityRevisionRef.current) return;
      abilityTimerRef.current = null;
      setAbilityFlash('');
    }, RHYTHM_MONSTER_ABILITY_DISPLAY_MS);
  }, []);
  const travelCacheRef = useRef(null);
  const rhythmTravelLooksReady = (areaRect, lineRect) => {
    if (!(areaRect.height > 0 && areaRect.width > 0)) return false;
    const viewportHeight = typeof window !== 'undefined' && window.innerHeight > 0 ? window.innerHeight : 0;
    if (viewportHeight > 0 && areaRect.height > viewportHeight * 1.5) return false;
    if (viewportHeight > 0 && areaRect.height < viewportHeight * 0.25) return false;
    if (!(lineRect.height > 0)) return false;
    const lineCenter = lineRect.top + lineRect.height / 2;
    if (!(lineCenter >= areaRect.top && lineCenter <= areaRect.bottom)) return false;
    if (!(lineCenter > areaRect.top + areaRect.height * 0.45)) return false;
    return true;
  };
  const measureTravel = useCallback(() => {
    const cached = travelCacheRef.current;
    if (cached) return cached;
    const area = playAreaRef.current,
      line = judgmentLineRef.current;
    if (!area || !line) return null;
    RHYTHM_PERF.layoutRead();
    RHYTHM_PERF.layoutRead();
    RHYTHM_PERF.layoutRead();
    const areaRect = RHYTHM_VIEW_ROTATION.rectOf(area),
      lineRect = RHYTHM_VIEW_ROTATION.rectOf(line),
      noteHeight = RHYTHM_VIEW_ROTATION.rectOf(laneRefs.current.find(Boolean))?.height || 20;
    const spawnY = -noteHeight + settings.noteStartPosition / 100 * areaRect.height * .2;
    const judgmentY = lineRect.top - areaRect.top + lineRect.height / 2 - noteHeight / 2;
    const ready = rhythmTravelLooksReady(areaRect, lineRect);
    if (ready) {
      const lineRatio = (lineRect.top - areaRect.top + lineRect.height / 2) / areaRect.height,
        moved = Math.abs(lineRatio - RHYTHM_JUDGMENT_LINE_Y.ratio) > .002;
      RHYTHM_JUDGMENT_LINE_Y.set(lineRatio);
      if (moved) setSkyLineTick(n => n + 1);
    }
    const result = {
      spawnY,
      judgmentY,
      travelPx: judgmentY - spawnY,
      playAreaHeight: areaRect.height,
      rect: areaRect,
      noteHeight,
      ready,
      hitY: lineRect.top + lineRect.height - areaRect.top
    };
    if (ready) travelCacheRef.current = result;
    return result;
  }, [settings.noteStartPosition, settings.judgmentLineHeight]);
  const updateJudgmentBand = useCallback((travel, travelMs) => {
    const el = judgmentBandRef.current;
    if (!el) return;
    const layout = travel && travel.ready ? rhythmJudgmentBandLayout(travel, travelMs) : null;
    if (!layout) {
      if (el._rhythmBandKey !== 'off') {
        el.style.opacity = '0';
        el._rhythmBandKey = 'off';
      }
      return;
    }
    const top = Math.round(layout.top),
      height = Math.round(layout.height);
    const centerPercent = Math.max(4, Math.min(96, layout.centerRatio * 100));
    const key = `${top}/${height}/${centerPercent.toFixed(1)}`;
    if (el._rhythmBandKey === key) return;
    el._rhythmBandKey = key;
    const near = (centerPercent * .55).toFixed(1),
      far = (centerPercent + (100 - centerPercent) * .45).toFixed(1);
    el.style.top = `${top}px`;
    el.style.height = `${height}px`;
    el.style.opacity = '1';
    el.style.background = 'linear-gradient(180deg,rgba(103,232,249,0) 0%,' + `rgba(103,232,249,.10) ${near}%,` + `rgba(217,70,239,.17) ${centerPercent.toFixed(1)}%,` + `rgba(103,232,249,.10) ${far}%,` + 'rgba(103,232,249,0) 100%)';
    const core = el.querySelector('[data-rhythm-judgment-core]');
    if (core) {
      core.style.top = `${Math.round(layout.marvelousTop - layout.top)}px`;
      core.style.height = `${Math.max(2, Math.round(layout.marvelousBottom - layout.marvelousTop))}px`;
    }
  }, []);
  useEffect(() => {
    const area = playAreaRef.current;
    if (!area || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      travelCacheRef.current = null;
    });
    observer.observe(area);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    travelCacheRef.current = null;
    if (typeof window === 'undefined') return;
    const invalidate = () => {
      travelCacheRef.current = null;
    };
    window.addEventListener('resize', invalidate);
    window.addEventListener('orientationchange', invalidate);
    return () => {
      window.removeEventListener('resize', invalidate);
      window.removeEventListener('orientationchange', invalidate);
    };
  }, [settings.noteStartPosition, settings.noteSize, settings.judgmentLineHeight, view.status]);
  const lineAdjustSetting = !!(lineAdjust && lineAdjust.phase === 'set');
  useEffect(() => {
    if (!lineAdjustSetting || typeof requestAnimationFrame === 'undefined') return;
    let alive = true;
    const id = requestAnimationFrame(() => {
      if (!alive) return;
      travelCacheRef.current = null;
      measureTravel();
    });
    return () => {
      alive = false;
      cancelAnimationFrame(id);
    };
  }, [lineAdjustSetting, settings.judgmentLineHeight, measureTravel]);
  const tickScoreOf = run => Math.floor(rhythmCalculateScoreTicks({
    judgments: run.counts,
    maxCombo: run.maxCombo,
    totalNotes: chart.totalNotes,
    maxScore: difficulty.maxScore,
    tickJust: run.tickJust - (Number(run.nodeLoss) || 0),
    tickTotal: run.tickTotal ?? (run.tickTotal = rhythmComboTickTotal(run.notes))
  }) * (assistOn ? RHYTHM_ASSIST_SCORE_RATE : 1));
  const comboTicksRef = useRef(null);
  comboTicksRef.current = (note, judgment = null) => {
    const run = runRef.current,
      ticks = note && note._rhythmComboTicks;
    if (!run || !run.tickRules || !Array.isArray(ticks) || !ticks.length) return 0;
    const okNow = () => Number(note._rhythmComboOk) || 0,
      dropNow = () => Number(note._rhythmComboDrop) || 0;
    if (lineAdjustRef.current && lineAdjustRef.current.listen) {
      const d = dropNow();
      if (d > 0) {
        note._rhythmComboOk = okNow() + d;
        note._rhythmComboDrop = 0;
      }
      if (judgment) judgment = 'MARVELOUS';
    }
    if (judgment) {
      const rest = ticks.length - okNow() - dropNow();
      if (rest > 0) {
        if (judgment === 'BAD' || judgment === 'MISS') note._rhythmComboDrop = dropNow() + rest;else note._rhythmComboOk = okNow() + rest;
        if (rhythmNoteIsNodeBand(note)) for (let i = 0; i < rest; i++) rhythmNodeGradePush(note, judgment === 'BAD' || judgment === 'MISS' ? 'MISS' : judgment);
      }
      note._rhythmComboIdx = ticks.length;
    }
    {
      const grades = note._rhythmNodeGrades;
      let seen = Number(note._rhythmNodeGradesSeen) || 0;
      if (Array.isArray(grades) && seen < grades.length) {
        let shown = null;
        for (; seen < grades.length; seen++) {
          let g = grades[seen];
          if (lineAdjustRef.current && lineAdjustRef.current.listen && g === 'MISS') g = 'MARVELOUS';
          if (g !== 'MISS') {
            const rate = RHYTHM_JUDGMENTS.find(item => item.id === g)?.scoreRate;
            run.nodeLoss = (Number(run.nodeLoss) || 0) + (1 - (Number.isFinite(rate) ? rate : 1));
            if (g !== 'MARVELOUS') {
              run.nodeBelowMarv = (Number(run.nodeBelowMarv) || 0) + 1;
              hudRef.current.set({
                nodeCap: true
              });
            }
            if (g === 'GREAT' || g === 'GOOD') run.nodeBelowExc = (Number(run.nodeBelowExc) || 0) + 1;
          }
          {
            const nc = run.nodeCounts || (run.nodeCounts = Object.fromEntries(RHYTHM_JUDGMENT_IDS.map(id => [id, 0])));
            if (Object.prototype.hasOwnProperty.call(nc, g)) nc[g]++;
          }
          shown = g;
          if (!judgment && g !== 'MISS') try {
            RHYTHM_NOTE_SE_RUNTIME.playClear(g);
          } catch {}
        }
        note._rhythmNodeGradesSeen = seen;
        if (!judgment && shown) {
          hudRef.current.set({
            last: shown,
            lastPrecise: false,
            fastSlow: '',
            lastDeltaMs: null
          });
          scheduleJudgmentClear(false);
          if (RHYTHM_STAGE_HUD.active) RHYTHM_STAGE_HUD.pop(false);else if (judgmentTextRef.current) rhythmRestartAnimations([{
            el: judgmentTextRef.current,
            attr: 'rhythmJudgmentPop'
          }]);
        }
      }
    }
    const ok = okNow() - (Number(note._rhythmComboSeenOk) || 0),
      drop = dropNow() - (Number(note._rhythmComboSeenDrop) || 0);
    if (!(ok > 0) && !(drop > 0)) return 0;
    note._rhythmComboSeenOk = okNow();
    note._rhythmComboSeenDrop = dropNow();
    if (drop > 0) {
      run.tickMiss += drop;
      if (run.tickRules) hudRef.current.set({
        tickBroken: true
      });
      if (!(run.combo > 0 && rhythmItazuraKeepsCombo(run.abilities, 'MISS', run.audio?.songTimeMs?.() ?? 0))) run.combo = 0;
    }
    if (ok > 0) {
      run.tickJust += ok;
      run.combo += ok;
      run.maxCombo = Math.max(run.maxCombo, run.combo);
    }
    if (!judgment) {
      if (!run.lifeDepleted) run.score = tickScoreOf(run) - run.scoreOffset;
      const score = run.lifeDepleted ? run.lockedScore : run.score;
      hudRef.current.set({
        score,
        combo: run.combo
      });
      const coarseKey = `${rhythmComboTier(run.combo)}|${Math.floor(run.combo / RHYTHM_COMBO_MILESTONE_STEP)}|${rhythmLifeState(run.life) === 'down' ? 'down' : 'up'}`;
      if (coarseKey !== run._viewCoarseKey) {
        run._viewCoarseKey = coarseKey;
        setView(v => ({
          ...v,
          score,
          combo: run.combo,
          maxCombo: run.maxCombo
        }));
      }
    }
    return ok;
  };
  const applyJudgment = useCallback((note, judgment, deltaMs) => {
    const _judgeT0 = RHYTHM_PERF.enabled && typeof performance !== 'undefined' ? performance.now() : 0;
    const run = runRef.current;
    if (!run || run.finished || run.paused || note.done) return;
    {
      const dg = dungeonRef.current;
      if (dg && dg.judgeLift > 0 && typeof rhythmDungeonLiftJudgment === 'function') judgment = rhythmDungeonLiftJudgment(judgment, dg.judgeLift);
      if (dg && dg.shield > 0 && judgment === 'MISS' && (run.dgShieldUsed || 0) < dg.shield) {
        run.dgShieldUsed = (run.dgShieldUsed || 0) + 1;
        judgment = 'GOOD';
        if (typeof rhythmDungeonShowPop === 'function') rhythmDungeonShowPop(dungeonPopRef.current, '盾 MISS → GOOD', 'guard');
      }
    }
    if (lineAdjustRef.current && lineAdjustRef.current.listen) {
      deltaMs = 0;
      judgment = 'MARVELOUS';
    }
    comboTicksRef.current(note, judgment);
    if (rhythmHisshiUpgrades(run.abilities, judgment, run.audio?.songTimeMs?.() ?? 0)) judgment = 'MARVELOUS';
    {
      const jd = RHYTHM_PLAY_WATCH.jd;
      if (jd !== null && jd.length < 480) jd.push(note.index, RHYTHM_PLAY_WATCH_CODES[judgment] ?? 5);
    }
    RHYTHM_INPUT_REC.event(judgment === 'MISS' ? 'miss' : 'hit', {
      note: note.index,
      j: judgment,
      dt: typeof deltaMs === 'number' && Number.isFinite(deltaMs) ? Math.round(deltaMs) : null,
      key: note.activePointerId,
      sky: rhythmNoteIsSky(note)
    });
    if (note.activePointerId !== null) {
      if (note.activePointerId !== -1) run.activePointers.delete(note.activePointerId);
      note.activePointerId = null;
    }
    note.releasedAtMs = null;
    rhythmFloatingNoteRemove(note);
    note.done = true;
    note._rhythmFinalJudgment = judgment;
    if (note._mhCharge && chargeHitRef.current) chargeHitRef.current(note, judgment);
    note._rhythmDeltaMs = typeof deltaMs === 'number' && Number.isFinite(deltaMs) ? deltaMs : null;
    const preciseHit = rhythmJudgmentIsPrecise(judgment, deltaMs);
    if (calibrating && judgment !== 'MISS' && typeof deltaMs === 'number' && Number.isFinite(deltaMs)) {
      if (!Array.isArray(run.deltas)) run.deltas = [];
      run.deltas.push(deltaMs);
    }
    if (!calibrating && note && note.type === 'TAP' && judgment !== 'MISS') RHYTHM_TIMING_DIAG.bias(deltaMs);
    const clearedGesture = judgment !== 'MISS' && (note.type === 'HOLD' || rhythmNoteIsSlide(note) || note._rhythmOriginalType === 'FLICK');
    if (clearedGesture) {
      if (note._rhythmOriginalType === 'FLICK' || note.type === 'FLICK' || note.endFlick) RHYTHM_NOTE_SE_RUNTIME.playFlick(judgment);else RHYTHM_NOTE_SE_RUNTIME.playClear(judgment);
      if (!settings.lightweightMode && !rhythmEffectAtMost(settings.effectAmount, 'LIGHT')) note._rhythmClearAt = run.audio?.songTimeMs?.() ?? 0;
    }
    const monsterHit = judgment !== 'MISS' && !!monsterForNote(note);
    const monAb = monsterHit && monAbSet ? monAbSet[(run.monAbCount = (run.monAbCount || 0) + 1) - 1] || '' : '';
    const monAbOff = name => monAb === name || monAb === 'all';
    if (judgment !== 'MISS') {
      if (monsterHit && !monAbOff('se')) {
        RHYTHM_NOTE_SE_RUNTIME.playMonster();
        RHYTHM_FRAME_DIAG.cue('se');
      }
      if (rhythmNoteSkyHeight(note) > 0) RHYTHM_NOTE_SE_RUNTIME.playSky(judgment);
      if (!settings.lightweightMode && settings.effectAmount !== 'MINIMAL') {
        const area = playAreaRef.current;
        const lineY = RHYTHM_JUDGMENT_LINE_Y.ratio;
        const span = rhythmNoteIsSlide(note) ? rhythmProjectSlideSpan(rhythmReleaseLane(note), note, lineY, run.audio?.songTimeMs?.() ?? note.timeMs) : rhythmNoteVisualSpan(note, note.lane, lineY, run.audio?.songTimeMs?.() ?? note.timeMs);
        const restarts = [];
        const monsterEffect = RHYTHM_MONSTER_EFFECT_LEVELS.includes(settings.monsterNoteEffect) ? settings.monsterNoteEffect : DEFAULT_RHYTHM_SETTINGS.monsterNoteEffect;
        const bigMonsterEffect = monsterHit && !rhythmMonsterEffectAtMost(monsterEffect, 'OFF') && !monAbOff('spark');
        const flickHit = rhythmNoteVisualType(note) === 'FLICK' ? rhythmFlickDir(note) || 'up' : note.endFlick ? 'up' : '';
        const hitEffect = rhythmFxOn(settings, 'burst', true) ? rhythmSpawnHitEffect(area, {
          centerRatio: span.center,
          widthRatio: span.width,
          judgment,
          monster: bigMonsterEffect,
          precise: preciseHit,
          defer: true,
          flick: flickHit,
          finish: rhythmNoteHasBody(note),
          sky: rhythmNoteSkyHeight(note) > 0
        }) : null;
        if (hitEffect) restarts.push(hitEffect);
        if (monsterHit && monsterEffect === 'NORMAL' && !monAbOff('spark') && screenFlashRef.current && rhythmFxOn(settings, 'flash', true)) restarts.push({
          el: screenFlashRef.current,
          attr: 'rhythmFlash'
        });
        if (monsterHit && !rhythmMonsterEffectAtMost(monsterEffect, 'NONE') && !monAbOff('hop')) {
          const slot = rhythmNoteMonsterSlot(note),
            el = slot ? sideMonsterRefs.current[slot - 1] : null;
          if (el) {
            if (!rhythmMonsterEffectAtMost(monsterEffect, 'OFF')) restarts.push({
              el,
              attr: 'rhythmSideHit'
            });
            el.dataset.rhythmSidePhase = 'done';
            setTimeout(() => {
              if (el.dataset.rhythmSideHit === '1') el.dataset.rhythmSideHit = '0';
            }, RHYTHM_SIDE_CHEER_MS);
          }
        }
        const skyHit = rhythmNoteIsSky(note);
        const judgmentText = skyHit ? skyJudgmentTextRef.current : judgmentTextRef.current;
        if (RHYTHM_STAGE_HUD.active) RHYTHM_STAGE_HUD.pop(skyHit);else if (judgmentText) restarts.push({
          el: judgmentText,
          attr: 'rhythmJudgmentPop'
        });
        const burst = skyHit ? skyJudgmentBurstRef.current : judgmentBurstRef.current;
        if (burst && settingsLiveRef.current.judgmentFx === true && (judgment === 'GREAT' || judgment === 'EXCELLENT' || judgment === 'MARVELOUS')) {
          burst.dataset.judgment = judgment;
          burst.dataset.judgmentPrecise = preciseHit ? '1' : '';
          restarts.push({
            el: burst,
            attr: 'rhythmBurst'
          });
        }
        const comboText = comboRef.current;
        if (RHYTHM_STAGE_HUD.active) RHYTHM_STAGE_HUD.comboPop();else if (comboText) restarts.push({
          el: comboText,
          attr: 'rhythmComboPop'
        });
        rhythmRestartAnimations(restarts);
      } else {
        const extra = [];
        if (rhythmFxOn(settings, 'burst', rhythmTapLightOnly(settings))) {
          const area = playAreaRef.current,
            lineY = RHYTHM_JUDGMENT_LINE_Y.ratio,
            nowMs = run.audio?.songTimeMs?.() ?? note.timeMs;
          const span = rhythmNoteIsSlide(note) ? rhythmProjectSlideSpan(rhythmReleaseLane(note), note, lineY, nowMs) : rhythmNoteVisualSpan(note, note.lane, lineY, nowMs);
          const flickHit = rhythmNoteVisualType(note) === 'FLICK' ? rhythmFlickDir(note) || 'up' : note.endFlick ? 'up' : '';
          const hitEffect = rhythmSpawnHitEffect(area, {
            centerRatio: span.center,
            widthRatio: span.width,
            judgment,
            monster: false,
            precise: preciseHit,
            defer: true,
            flick: flickHit,
            finish: rhythmNoteHasBody(note),
            sky: rhythmNoteSkyHeight(note) > 0
          });
          if (hitEffect) extra.push(hitEffect);
        }
        if (monsterHit && screenFlashRef.current && rhythmFxPick(settings, 'flash') === 'ON') extra.push({
          el: screenFlashRef.current,
          attr: 'rhythmFlash'
        });
        if (rhythmFxPick(settings, 'judgeFlow') === 'ON') {
          if (RHYTHM_STAGE_HUD.active) RHYTHM_STAGE_HUD.pop(rhythmNoteIsSky(note));else {
            const text = rhythmNoteIsSky(note) ? skyJudgmentTextRef.current : judgmentTextRef.current;
            if (text) extra.push({
              el: text,
              attr: 'rhythmJudgmentPop'
            });
          }
        }
        if (rhythmFxPick(settings, 'comboBounce') === 'ON') {
          if (RHYTHM_STAGE_HUD.active) RHYTHM_STAGE_HUD.comboPop();else if (comboRef.current) extra.push({
            el: comboRef.current,
            attr: 'rhythmComboPop'
          });
        }
        if (extra.length) rhythmRestartAnimations(extra);
      }
    }
    if (settings.vibrationEnabled && judgment !== 'MISS') RHYTHM_HAPTICS.tap(monsterHit ? 26 : 12);
    const nextCombo = rhythmComboAfter(run.combo, judgment);
    let keptCombo = nextCombo;
    if (nextCombo === 0 && run.combo > 0 && rhythmItazuraKeepsCombo(run.abilities, judgment, run.audio?.songTimeMs?.() ?? 0)) keptCombo = run.combo;
    if (assistOn) {
      const guard = run.assistGuard ?? RHYTHM_ASSIST_GUARD_MAX;
      run._assistJudged = (run._assistJudged || 0) + 1;
      if (keptCombo === 0 && nextCombo === 0 && run.combo > 0 && (judgment === 'BAD' || judgment === 'MISS') && guard > 0) {
        run.assistGuard = guard - 1;
        run.assistGuarded = (run.assistGuarded || 0) + 1;
        run._assistLastGuardAt = run._assistJudged;
        run._assistStreak = 0;
        keptCombo = run.combo;
      } else if (nextCombo > 0) {
        run.assistGuard = guard;
        run._assistStreak = (run._assistStreak || 0) + 1;
        const struggling = run._assistLastGuardAt != null && run._assistJudged - run._assistLastGuardAt < 40;
        if (guard < RHYTHM_ASSIST_GUARD_MAX && run._assistStreak >= (struggling ? RHYTHM_ASSIST_GUARD_RECHARGE_STRUGGLING : RHYTHM_ASSIST_GUARD_RECHARGE)) {
          run.assistGuard = guard + 1;
          run._assistStreak = 0;
        }
      } else {
        run.assistGuard = guard;
        run._assistStreak = 0;
      }
    }
    if (luckOn) {
      const luckNow = run.audio?.songTimeMs?.() ?? 0;
      const rushActive = run.luckRushUntil != null && luckNow < run.luckRushUntil;
      run.luckGauge = (run.luckGauge || 0) + (RHYTHM_LUCK_GAIN[judgment] || 0) * (rushActive ? 2 : 1);
      if (run.luckGauge >= RHYTHM_LUCK_GAUGE_MAX) {
        run.luckGauge = 0;
        const draw = rhythmLuckDraw(rushActive, Math.random());
        run.luckPoints = (run.luckPoints || 0) + draw.points;
        run.luckDraws = (run.luckDraws || 0) + 1;
        if (draw.win) {
          run.luckRushUntil = (rushActive ? run.luckRushUntil : luckNow) + draw.rushMs;
          if (!rushActive) run.luckRushCount = (run.luckRushCount || 0) + 1;
          setLuckyRush(true);
          showLuckyBanner(rushActive ? 'RUSH 延長!' : 'LUCKY RUSH!!', 'rush');
        } else showLuckyBanner(`+${draw.points}pt`, 'small');
      }
      const gaugeEl = luckGaugeRef.current;
      if (gaugeEl) {
        const ratio = Math.min(1, run.luckGauge / RHYTHM_LUCK_GAUGE_MAX);
        gaugeEl.style.transform = `scaleX(${ratio.toFixed(3)})`;
      }
      const ptEl = luckPointsRef.current;
      if (ptEl && ptEl._mhLuck !== run.luckPoints) {
        ptEl._mhLuck = run.luckPoints || 0;
        rhythmSetText(ptEl, `${run.luckPoints || 0}pt`);
      }
    }
    if (settingsLiveRef.current.comboMilestoneFx === true && !settings.lightweightMode && settings.effectAmount !== 'MINIMAL' && keptCombo > run.combo && keptCombo >= RHYTHM_COMBO_MILESTONE_STEP && keptCombo % RHYTHM_COMBO_MILESTONE_STEP === 0) {
      const el = comboRingRef.current;
      if (el) rhythmRestartAnimations([{
        el,
        attr: 'rhythmRing'
      }]);
    }
    if (keptCombo > run.combo && (keptCombo === 50 || keptCombo >= RHYTHM_COMBO_MILESTONE_STEP && keptCombo % RHYTHM_COMBO_MILESTONE_STEP === 0) && !settings.lightweightMode && settings.effectAmount !== 'MINIMAL' && canvasNotes) RHYTHM_CANVAS_RENDERER.pushEdgeRun('combo');
    run.combo = keptCombo;
    run.maxCombo = Math.max(run.maxCombo, keptCombo);
    run.counts[judgment]++;
    if (preciseHit) run.precise++;
    const side = judgment === 'MISS' ? null : rhythmFastSlow(deltaMs);
    if (side) run[side.toLowerCase()]++;
    if (side && judgment !== 'MARVELOUS') {
      if (side === 'FAST') run.fastLow = (Number(run.fastLow) || 0) + 1;else run.slowLow = (Number(run.slowLow) || 0) + 1;
    }
    const songTimeMs = run.audio?.songTimeMs?.() ?? 0;
    if (!run.fullComboBandShown && !assistOn && !tutorial && !calibrating && !lineAdjustRef.current && chart.totalNotes > 0 && RHYTHM_JUDGMENT_IDS.reduce((sum, id) => sum + (Number(run.counts[id]) || 0), 0) >= chart.totalNotes) {
      run.fullComboBandShown = true;
      const ach = rhythmResultAchievements(run.counts, chart.totalNotes, run.tickRules ? run.tickMiss : 0, {
        marv: run.nodeBelowMarv,
        exc: run.nodeBelowExc
      });
      const bandMode = rhythmFullComboBandMode(settingsLiveRef.current || settings);
      const bandEl = fullComboBandRef.current;
      if (bandEl && bandMode !== 'off' && (ach.fullCombo || ach.allExcellent || ach.allMarvelous)) {
        const tier = ach.allMarvelous ? 'am' : ach.allExcellent ? 'ae' : 'fc';
        const label = bandEl.querySelector('[data-rhythm-fullcombo-title]');
        if (label) label.textContent = tier === 'am' ? 'ALL MARVELOUS' : tier === 'ae' ? 'ALL EXCELLENT' : 'FULL COMBO';
        bandEl.dataset.tier = tier;
        bandEl.dataset.mode = bandMode;
        bandEl.hidden = false;
        bandEl.dataset.on = '1';
        if (canvasNotes && !settings.lightweightMode) RHYTHM_CANVAS_RENDERER.pushEdgeRun(tier);
      }
    }
    const lifeBefore = run.life;
    run.life = tutorial || calibrating ? RHYTHM_LIFE_MAX : rhythmLifeAfterWithMonsterAbilities(run.life, judgment, run.abilities, songTimeMs);
    if (!tutorial && !calibrating && dungeonRef.current && typeof rhythmDungeonScaleLife === 'function') run.life = rhythmDungeonScaleLife(lifeBefore, run.life, dungeonRef.current.damageScale, dungeonRef.current.noHeal === true);
    if (!tutorial && !calibrating && dungeonRef.current && typeof rhythmDungeonPlayGain === 'function') {
      const dg = dungeonRef.current;
      const chainDone = rhythmNoteIsNodeBand(note) && judgment !== 'MISS' && !(Array.isArray(note._rhythmNodeGrades) && note._rhythmNodeGrades.includes('MISS'));
      const lifeBeforeGain = run.life;
      const g = rhythmDungeonPlayGain(dg, run, judgment, chainDone);
      if (g > 0 && dg.noHeal !== true) run.life = Math.min(RHYTHM_LIFE_MAX, run.life + g);else if (g < 0) run.life = Math.max(0, run.life + g);
      if (g > 0 && typeof rhythmDungeonGainReasons === 'function') {
        const why = rhythmDungeonGainReasons(dg, run, judgment, chainDone);
        const healScale = Number(dg.healScale) > 0 ? Number(dg.healScale) : 1;
        const real = Math.round((run.life - lifeBeforeGain) / healScale);
        if (real > 0) run.dgHealed = (run.dgHealed || 0) + real;
        if (why.length && typeof rhythmDungeonShowPop === 'function') rhythmDungeonShowPop(dungeonPopRef.current, dg.noHeal === true ? `${why[0].label}(呪いで回復なし)` : real > 0 ? `ライフ +${real} ${why.map(w => w.label).join('・')}` : `${why[0].label}(ライフ満タン)`, dg.noHeal === true ? 'none' : 'heal');
      }
    }
    if (!tutorial && !calibrating && dungeonRef.current && dungeonRef.current.quest && typeof beatQuestOnJudge === 'function') {
      const q = dungeonRef.current.quest;
      run.life = beatQuestOnJudge(q.cfg, q.live, note, judgment, Number.isFinite(Number(note.timeMs)) ? Number(note.timeMs) : songTimeMs);
      if (q.turn && typeof beatQuestTurnOnJudge === 'function') beatQuestTurnOnJudge(q, judgment, preciseHit);
    }
    let revived = false,
      abilityFlash = null;
    const stockRevive = rhythmConsumeKonjoStock(run.abilities, run.life);
    if (stockRevive.revived) {
      run.life = stockRevive.life;
      run.abilities = stockRevive.state;
      revived = true;
      abilityFlash = {
        monster: run.konjoOwnerName || '',
        ability: RHYTHM_MONSTER_ABILITIES.KONJO.name
      };
    }
    if (!revived && !tutorial && !calibrating && run.life <= 0 && dungeonRef.current && dungeonRef.current.revive === true && !run.dgRevived) {
      run.dgRevived = true;
      run.life = Math.round(RHYTHM_LIFE_MAX * .3);
      revived = true;
      if (typeof rhythmDungeonShowPop === 'function') rhythmDungeonShowPop(dungeonPopRef.current, '不屈 ライフ3割で立ち上がった', 'heal');
    }
    const monster = monsterForNote(note);
    if (monster) {
      const ci = cutInOn ? cutInRefs.current[rhythmNoteMonsterSlot(note) - 1] : null,
        img = ci && ci.querySelector('img');
      RHYTHM_FRAME_DIAG.mark(songTimeMs, judgment, {
        ly: monLayersOn ? 1 : 0,
        ci: cutInOn ? 1 : 0,
        dec: img ? img.complete && img.naturalWidth > 0 ? 1 : 0 : -1,
        lw: settings.lightweightMode ? 1 : 0,
        fx: String(settings.effectAmount || '').slice(0, 3),
        ...(monAbSet ? {
          ab: monAb || '-'
        } : {})
      });
    }
    if (monster && monster.ability && rhythmMonsterAbilityTriggers(judgment)) {
      const activated = rhythmActivateMonsterAbility({
        ability: monster.ability,
        state: run.abilities,
        life: run.life,
        songTimeMs
      });
      run.abilities = activated.state;
      run.life = activated.life;
      if (activated.revived) revived = true;
      if (monster.ability.id === 'KONJO' && Number(activated.state?.konjoStock) > 0) run.konjoOwnerName = monster.name;
      if (activated.applied) {
        abilityFlash = {
          monster: monster.name,
          ability: monster.ability.name
        };
        const slot = rhythmNoteMonsterSlot(note);
        run.abilityOwners = run.abilityOwners || {};
        if (!monAbOff('ring')) {
          if (monster.ability.id === 'MUTEKI' || monster.ability.id === 'GAMAN' || monster.ability.id === 'HISSHI' || monster.ability.id === 'ITAZURA') run.abilityOwners[monster.ability.id] = slot;
          if (monster.ability.id === 'KONJO' && Number(activated.state?.konjoStock) > 0) run.abilityOwners.KONJO = slot;
        }
        if (!monAbOff('ring')) {
          run.abilityFlashSlot = slot;
          run.abilityFlashUntilMs = songTimeMs + RHYTHM_SIDE_MONSTER_FLASH_MS;
        }
        run.abilityCounts = run.abilityCounts || [];
        if (slot >= 1) run.abilityCounts[slot - 1] = (Number(run.abilityCounts[slot - 1]) || 0) + 1;
        if (cutInOn && !monAbOff('cutin')) {
          const cutIn = cutInRefs.current[slot - 1];
          if (cutIn) {
            RHYTHM_FRAME_DIAG.cue('cutin');
            rhythmRestartAnimations([{
              el: cutIn,
              attr: 'rhythmCutinPlay'
            }]);
          }
        }
      }
    }
    const calculatedScore = run.tickRules ? tickScoreOf(run) : Math.floor(rhythmCalculateScore({
      judgments: run.counts,
      maxCombo: run.maxCombo,
      totalNotes: chart.totalNotes,
      maxScore: difficulty.maxScore
    }) * (assistOn ? RHYTHM_ASSIST_SCORE_RATE : 1));
    if (!run.lifeDepleted) run.score = calculatedScore - run.scoreOffset;
    if (!run.lifeDepleted && run.life === 0) {
      run.lifeDepleted = true;
      run.lockedScore = run.score;
      run.liveLogDownMs = Number(note.timeMs) || 0;
    }
    if (revived && run.lifeDepleted && run.life > 0) {
      run.scoreOffset = rhythmScoreOffsetAfterRevive(calculatedScore, run.lockedScore);
      run.score = run.lockedScore;
      run.lifeDepleted = false;
    }
    const lifeDelta = run.life - lifeBefore;
    if (lifeDelta < 0) {
      const lifeRestarts = [];
      const lifeBox = lifeBoxRef.current;
      if (lifeBox) lifeRestarts.push({
        el: lifeBox,
        attr: 'rhythmLifeHit'
      });
      const lifeDamage = lifeDamageRef.current;
      if (lifeDamage) {
        rhythmSetText(lifeDamage, String(Math.min(-1, Math.round(lifeDelta))));
        lifeRestarts.push({
          el: lifeDamage,
          attr: 'rhythmLifeDamageShow'
        });
      }
      rhythmRestartAnimations(lifeRestarts);
    }
    if (run.life === 0 && lifeBefore > 0) setLifeDownCount(count => count + 1);
    const showAbilityFlash = !!abilityFlash && !rhythmMonsterEffectAtMost(settings.monsterNoteEffect, 'NONE') && !monAbOff('flash');
    const score = run.lifeDepleted ? run.lockedScore : run.score,
      lastDeltaMs = judgment !== 'MISS' && typeof deltaMs === 'number' && Number.isFinite(deltaMs) ? deltaMs : null;
    {
      const jx = RHYTHM_PLAY_WATCH.jx;
      if (jx !== null && jx.length < 480) {
        const mk = (preciseHit ? 1 : 0) + (side === 'SLOW' ? 2 : side === 'FAST' ? 4 : 0);
        if (mk) jx.push(note.index, mk);
      }
    }
    hudRef.current.set(rhythmNoteIsSky(note) ? {
      score,
      combo: run.combo,
      skyLast: judgment,
      skyLastPrecise: preciseHit,
      skyFastSlow: side || '',
      skyDeltaMs: lastDeltaMs,
      counts: {
        ...run.counts
      },
      life: run.life
    } : {
      score,
      combo: run.combo,
      last: judgment,
      lastPrecise: preciseHit,
      fastSlow: side || '',
      lastDeltaMs,
      counts: {
        ...run.counts
      },
      life: run.life
    });
    const coarseKey = `${rhythmComboTier(run.combo)}|${Math.floor(run.combo / RHYTHM_COMBO_MILESTONE_STEP)}|${rhythmLifeState(run.life) === 'down' ? 'down' : 'up'}`;
    if (showAbilityFlash) {
      RHYTHM_FRAME_DIAG.cue('flash');
      setAbilityFlash(`${abilityFlash.ability}！`);
    }
    if (coarseKey !== run._viewCoarseKey) {
      run._viewCoarseKey = coarseKey;
      setView(v => ({
        ...v,
        score,
        combo: run.combo,
        maxCombo: run.maxCombo,
        last: judgment,
        lastPrecise: preciseHit,
        fastSlow: side || '',
        counts: {
          ...run.counts
        },
        fast: run.fast,
        slow: run.slow,
        precise: run.precise,
        life: run.life,
        lastDeltaMs
      }));
    }
    scheduleJudgmentClear(rhythmNoteIsSky(note));
    const paceEl = paceRef.current;
    if (paceEl && settings.paceDisplay !== false && !tutorial && !calibrating && Number(run.startBestScore) > 0 && chart.totalNotes > 0) {
      const judged = RHYTHM_JUDGMENT_IDS.reduce((sum, id) => sum + (Number(run.counts[id]) || 0), 0);
      const diff = Math.round(score - Number(run.startBestScore) * judged / chart.totalNotes);
      paceEl.hidden = false;
      paceEl.dataset.pace = diff >= 0 ? 'up' : 'down';
      rhythmSetText(paceEl, `ベスト比 ${diff >= 0 ? '+' : '−'}${Math.abs(diff).toLocaleString()}`);
    }
    if (settings.judgmentAtTap === true && judgment !== 'MISS' && !calibrating && !(lineAdjustRef.current && lineAdjustRef.current.listen)) {
      const lineY = RHYTHM_JUDGMENT_LINE_Y.ratio,
        nowMs = run.audio?.songTimeMs?.() ?? note.timeMs;
      const span = rhythmNoteIsSlide(note) ? rhythmProjectSlideSpan(rhythmReleaseLane(note), note, lineY, nowMs) : rhythmNoteVisualSpan(note, note.lane, lineY, nowMs);
      rhythmSpawnTapJudgment(playAreaRef.current, {
        centerRatio: span && span.center,
        judgment,
        side: rhythmFastSlow(deltaMs),
        sky: rhythmNoteSkyHeight(note) > 0
      });
    }
    if (settings.timingDisplay === 'METER' && judgment !== 'MISS' && typeof deltaMs === 'number' && Number.isFinite(deltaMs)) {
      const ticks = meterTicksRef.current;
      if (ticks.length) {
        const slot = run._meterSlot = ((run._meterSlot ?? -1) + 1) % ticks.length;
        const range = RHYTHM_JUDGMENTS.find(item => item.id === 'BAD')?.windowMs || 185;
        const tick = ticks[slot];
        if (tick) {
          tick.style.left = `${(50 + Math.max(-1, Math.min(1, deltaMs / range)) * 50).toFixed(2)}%`;
          tick.dataset.judgment = judgment;
        }
        ticks.forEach((el, i) => {
          if (!el) return;
          const age = (slot - i + ticks.length) % ticks.length;
          el.style.opacity = el.dataset.judgment ? String(Math.max(.12, 1 - age / ticks.length).toFixed(2)) : '0';
        });
      }
    }
    if (showAbilityFlash) scheduleAbilityClear();
    if (_judgeT0) RHYTHM_PERF.judge(performance.now() - _judgeT0, !!monster);
  }, [chart.totalNotes, difficulty.maxScore, scheduleAbilityClear, scheduleJudgmentClear, settings.vibrationEnabled, settings.monsterNoteEffect, settings.paceDisplay, settings.timingDisplay, tutorial, calibrating, assistOn, luckOn, showLuckyBanner, cutInOn]);
  const finish = useCallback(() => {
    const run = runRef.current;
    if (!run || run.finished || run.paused) return;
    run.finished = true;
    rhythmSongPlaySignal(false, song.songId);
    stopFrame();
    RHYTHM_NOTE_SE_RUNTIME.holdStopAll();
    RHYTHM_GESTURE_RUNTIME.clear();
    run.activePointers.clear();
    run.activeTouchInputs?.clear();
    run.outsideStartInputs?.clear();
    if (dungeonRef.current && dungeonRef.current.quest && dungeonRef.current.quest.turn && typeof beatQuestCarrySong === 'function' && beatQuestCarrySong(run.audio)) run.audioCarried = true;else run.audio?.stop();
    if (lineAdjustRef.current) {
      lineAdjustRef.current.onLoop?.();
      return;
    }
    const score = run.lifeDepleted ? run.lockedScore : run.score;
    const achievements = rhythmResultAchievements(run.counts, chart.totalNotes, run.tickRules ? run.tickMiss : 0, {
      marv: run.nodeBelowMarv,
      exc: run.nodeBelowExc
    });
    if (assistOn) {
      achievements.fullCombo = false;
      achievements.allExcellent = false;
      achievements.allMarvelous = false;
    }
    const failed = !tutorial && !calibrating && run.lifeDepleted === true;
    const multiScale = multi && Number.isFinite(Number(multiRewardScale)) && Number(multiRewardScale) > 1 ? Number(multiRewardScale) : 1;
    const scaleForMulti = award => award && multiScale > 1 ? {
      ...award,
      multiScale,
      amount: Math.floor(award.amount * multiScale + 1e-9)
    } : award;
    const eventPointAward = !debugPlay && !tutorial && !calibrating && !assistOn && typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS?.rhythmEventPoints === true && typeof rhythmEventPointAwardAt === 'function' ? scaleForMulti(rhythmEventPointAwardAt(Date.now(), song.songId, score, Number(song.playDurationMs) || Number(rawChart && rawChart.durationMs) || 0)) : null;
    const calibration = calibrating ? rhythmCalibrationOffsetFromTaps((Array.isArray(run.deltas) ? run.deltas : []).slice(RHYTHM_CALIBRATION_WARMUP_COUNT)) : null;
    const nodeBandNotes = run.tickRules ? run.notes.filter(rhythmNoteIsNodeBand) : [];
    const nodeTotal = nodeBandNotes.length ? rhythmComboTickTotal(nodeBandNotes) : 0;
    const nodeJudgments = nodeTotal > 0 ? Object.fromEntries(RHYTHM_JUDGMENT_IDS.map(id => [id, Math.max(0, Number(run.nodeCounts?.[id]) || 0)])) : null;
    const result = {
      score,
      judgments: {
        ...run.counts
      },
      ...(dungeonRef.current && dungeonRef.current.quest && dungeonRef.current.quest.turn ? {
        questNotes: run.notes.map(n => ({
          lane: n.lane,
          type: n.type,
          j: n._rhythmFinalJudgment || 'MISS'
        }))
      } : {}),
      ...(nodeJudgments ? {
        nodeJudgments
      } : {}),
      maxCombo: run.maxCombo,
      ...(run.tickRules ? {
        scoreVersion: 2,
        tickTotal: run.tickTotal ?? rhythmComboTickTotal(run.notes),
        tickJust: run.tickJust,
        tickMiss: run.tickMiss
      } : {}),
      fast: run.fast,
      slow: run.slow,
      precise: run.precise,
      cleared: !failed,
      ...(calibration ? {
        calibration
      } : {}),
      ...achievements,
      ...(assistOn ? {
        assist: true
      } : {}),
      ...(dungeonRef.current ? {
        dungeonEndLife: Math.max(0, Number(run.life) || 0),
        ...(run.dgRevived ? {
          dungeonRevived: true
        } : {}),
        ...(run.dgShieldUsed ? {
          dungeonShieldUsed: run.dgShieldUsed
        } : {}),
        ...(dungeonBuddyShareRef.current > 0 ? {
          dungeonBuddyShare: dungeonBuddyShareRef.current
        } : {})
      } : {})
    };
    const noBest = assistOn || !!dungeonRef.current;
    const isNewRecord = !noBest && score > run.startBestScore;
    const merged = noBest ? normalizeRhythmBestRecord(run.startBest) : mergeRhythmBestRecord(run.startBest, result);
    if (!debugPlay && !tutorial && !calibrating && !assistOn) rhythmPlayLogSend({
      song,
      difficulty,
      rawChart,
      notes: run.notes,
      settings,
      mirror: mirrorOn,
      cleared: !failed
    });
    if (!debugPlay && !tutorial && !calibrating && typeof assistantLifeFriendNoteActivity === 'function' && typeof RHYTHM_DEMO_SONG_IDS !== 'undefined' && RHYTHM_DEMO_SONG_IDS.includes(song?.songId)) {
      try {
        void assistantLifeFriendNoteActivity('beat', song?.displayName || '');
      } catch {}
    }
    if (!debugPlay && !tutorial && !calibrating) {
      try {
        RHYTHM_TIMING_DIAG.meta(run.audio?.info?.());
      } catch {}
    }
    if (!rankTrial) try {
      RHYTHM_INPUT_REC.finish({
        cleared: !failed,
        score: Number(run.score) || 0
      });
    } catch {}
    const touchDiag = !debugPlay && !tutorial && !calibrating ? rhythmTouchDiagWithMon(rhythmTouchDiagOf({
      song,
      difficulty,
      notes: run.notes,
      inputTimes: run.inputTimes,
      inputLog: run.inputLog,
      releaseLog: run.releaseLog,
      assist: assistOn,
      mirror: mirrorOn,
      cleared: !failed,
      frame: rhythmFrameDiagOf()
    }), RHYTHM_FRAME_DIAG.monSnapshot()) : null;
    if (touchDiag) rhythmLifeRemember(touchDiag, run, dungeonRef.current);
    if (touchDiag) void rhythmTouchDiagRecord(touchDiag);
    const touchReport = touchDiag && touchDiag.platform !== 'other' ? {
      playId: touchDiag.stats.playId,
      song_id: touchDiag.song_id,
      difficulty: touchDiag.difficulty,
      note_count: touchDiag.note_count,
      platform: touchDiag.platform,
      standalone: touchDiag.standalone
    } : null;
    const liveLogEndMs = Number.isFinite(Number(song.playDurationMs)) ? Number(song.playDurationMs) : chart.durationMs;
    const liveLog = rhythmLiveLogSections(run.notes, liveLogEndMs, RHYTHM_LIVE_LOG_SECTIONS, true);
    const liveLogDownMs = failed && Number.isFinite(run.liveLogDownMs) ? run.liveLogDownMs : null;
    const liveLogPick = rhythmLiveLogPick(run.notes, liveLogEndMs, liveLogDownMs, RHYTHM_LIVE_LOG_SECTIONS, true);
    const celebrateTitle = achievements.allMarvelous ? 'ALL MARVELOUS!!' : achievements.allExcellent ? 'ALL EXCELLENT!!' : achievements.fullCombo ? 'FULL COMBO!' : null;
    const showCelebrate = !!celebrateTitle && !failed && rhythmFxOn(settings, 'fullComboBig', true);
    const previousBestScore = Math.max(0, Math.floor(Number(run.startBestScore) || 0));
    const countAnim = !tutorial && !calibrating && rhythmResultCountAnimOn(settings) ? {
      id: `${Date.now()}-${score}-count`
    } : null;
    const recordSeDelay = rhythmRecordSeDelayOf(isNewRecord, failed, tutorial || calibrating, rhythmCelebrateSeWhen(celebrateTitle, failed, showCelebrate));
    const recordSeAt = recordSeDelay === null ? null : countAnim ? Math.max(recordSeDelay, rhythmResultCrossMs(previousBestScore, score) ?? RHYTHM_RESULT_COUNT.janAt) : recordSeDelay;
    const recordSe = recordSeAt === null ? null : {
      id: `${Date.now()}-${score}-se`,
      delayMs: recordSeAt
    };
    setView(v => ({
      ...v,
      status: showCelebrate ? 'celebrate' : 'result',
      score,
      combo: run.combo,
      maxCombo: run.maxCombo,
      counts: rhythmJudgmentsWithNodes(run.counts, nodeJudgments),
      fast: run.fast,
      slow: run.slow,
      fastLow: Number(run.fastLow) || 0,
      slowLow: Number(run.slowLow) || 0,
      precise: run.precise,
      result: {
        ...result,
        ...(nodeJudgments ? {
          tickShown: rhythmTicksWithoutNodes(result, nodeJudgments, nodeTotal)
        } : {}),
        isNewRecord,
        previousBestScore,
        countAnim,
        recordSe,
        bestScore: merged.bestScore,
        eventPointAward,
        liveLog,
        liveLogEndMs,
        liveLogDownMs,
        liveLogPick,
        assistGuarded: assistOn ? run.assistGuarded || 0 : 0,
        mirror: mirrorOn,
        touchReport
      }
    }));
    if (rhythmCelebrateSeWhen(celebrateTitle, failed, showCelebrate) === 'result') {
      try {
        RHYTHM_NOTE_SE_RUNTIME.playFullCombo(rhythmCelebrateTierOf(achievements) || 'fc');
      } catch {}
    }
    if (eventPointAward && eventPointAward.amount > 0 && typeof addRhythmEventPoints === 'function') void addRhythmEventPoints(eventPointAward.amount);
    setLuckyRush(false);
    if (luckOn && !assistOn && !debugPlay && typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS?.rhythmEventPoints === true && typeof addRhythmEventPoints === 'function') {
      const offEvent = !(typeof rhythmEventPointFullRateAt === 'function' && rhythmEventPointFullRateAt(Date.now()));
      const luckBonus = rhythmLuckBonusPoints(run.luckPoints, offEvent);
      if (luckBonus > 0) {
        run.luckBonus = luckBonus;
        void addRhythmEventPoints(luckBonus);
      }
    }
    if (luckOn) setView(v => v.result ? {
      ...v,
      result: {
        ...v.result,
        luck: {
          points: run.luckPoints || 0,
          draws: run.luckDraws || 0,
          rush: run.luckRushCount || 0,
          bonus: run.luckBonus || 0
        }
      }
    } : v);
    onComplete(result, merged);
  }, [chart.totalNotes, chart.durationMs, difficulty.maxScore, difficulty.id, onComplete, settings.effectAmount, settings.lightweightMode, settings.fx, settings.judgmentTimingOffsetMs, stopFrame, tutorial, calibrating, debugPlay, rankTrial, song.songId, song.playDurationMs, assistOn, mirrorOn, luckOn, multi, multiRewardScale]);
  const celebrateTimerRef = useRef(null);
  const [touchReportSent, setTouchReportSent] = useState(null);
  const resultRootRef = useRef(null);
  const recordSeFireRef = useRef(null);
  const resultCountIdRaw = view.status === 'result' && view.result && view.result.countAnim ? view.result.countAnim.id : null;
  const resultCountId = holdResultCount ? null : resultCountIdRaw;
  const [resultCountDoneId, setResultCountDoneId] = useState(null);
  const resultCountRunning = resultCountIdRaw !== null && resultCountDoneId !== resultCountIdRaw;
  React.useLayoutEffect(() => {
    const root = resultRootRef.current;
    if (!resultCountId || !root) return undefined;
    const T = RHYTHM_RESULT_COUNT;
    const items = [...root.querySelectorAll('[data-count-to]')].map(el => ({
      el,
      to: Number(el.dataset.countTo) || 0,
      at: Number(el.dataset.countAt) || 0,
      ms: Math.max(1, Number(el.dataset.countMs) || 1),
      plain: el.dataset.countPlain === '1',
      ease: el.dataset.countPlain === '1' ? rhythmCountEaseSoft : rhythmCountEase
    }));
    const vs = root.querySelector('[data-rhythm-result-vs-best]'),
      fill = vs && vs.querySelector('[data-rhythm-result-vs-best-fill]'),
      diff = root.querySelector('[data-rhythm-best-diff]');
    const card = root.querySelector('[data-rhythm-result-score-card]');
    const prev = card ? Number(card.dataset.countPrev) || 0 : 0,
      score = card ? Number(card.dataset.countScore) || 0 : 0,
      gaugeMax = vs ? Math.max(1, Number(vs.dataset.max) || 1) : 1;
    const wait = root.querySelector('[data-record-wait]');
    let raf = 0,
      start = 0,
      over = false;
    const valueAt = (item, t) => Math.round(item.to * item.ease(Math.max(0, Math.min(1, (t - item.at) / item.ms))));
    const draw = t => {
      for (const item of items) {
        const v = valueAt(item, t);
        const text = item.plain ? String(v) : v.toLocaleString();
        if (item.el.textContent !== text) item.el.textContent = text;
      }
      {
        const v = Math.round(score * rhythmCountEase(Math.max(0, Math.min(1, (t - T.scoreAt) / T.scoreMs))));
        if (fill) fill.style.transform = `scaleX(${Math.min(1, v / gaugeMax).toFixed(4)})`;
        if (diff && prev > 0) {
          const text = rhythmBestDiffText(v, prev);
          if (diff.textContent !== text) diff.textContent = text;
          diff.dataset.reached = v >= prev ? '1' : '0';
        }
        if (!over && wait && (prev > 0 && v > prev || !(prev > 0) && t >= T.janAt)) {
          over = true;
          wait.removeAttribute('data-record-wait');
        }
      }
    };
    const finish = () => {
      if (raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf);
      raf = 0;
      draw(1e9);
      if (wait) wait.removeAttribute('data-record-wait');
      root.setAttribute('data-rhythm-count-anim', 'done');
      setResultCountDoneId(resultCountId);
      root.removeEventListener('pointerdown', skipCount);
    };
    const skipCount = () => {
      if (root.getAttribute('data-rhythm-count-anim') !== '1') return;
      finish();
      if (recordSeFireRef.current) recordSeFireRef.current();
    };
    if (typeof requestAnimationFrame !== 'function') {
      finish();
      return undefined;
    }
    draw(0);
    const rowItems = items.filter(item => item.el.closest('[data-rhythm-result-judgment-table]')).sort((a, b) => a.at - b.at);
    const firstRecord = !!card && card.dataset.newRecord === '1' && !(prev > 0);
    let rowSe = 0,
      janSe = false;
    const sound = t => {
      let fire = -1;
      while (rowSe < rowItems.length && t >= rowItems[rowSe].at + rowItems[rowSe].ms) {
        fire = rowSe;
        rowSe++;
      }
      if (fire >= 0) try {
        RHYTHM_NOTE_SE_RUNTIME.playResultCount(fire, false);
      } catch {}
      if (!janSe && t >= T.janAt) {
        janSe = true;
        if (!firstRecord) try {
          RHYTHM_NOTE_SE_RUNTIME.playResultCount(0, true);
        } catch {}
      }
    };
    const step = now => {
      if (!start) start = now;
      const t = now - start;
      draw(t);
      sound(t);
      if (t < T.endAt) raf = requestAnimationFrame(step);else finish();
    };
    raf = requestAnimationFrame(step);
    root.addEventListener('pointerdown', skipCount, {
      passive: true
    });
    return () => {
      if (raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf);
      root.removeEventListener('pointerdown', skipCount);
    };
  }, [resultCountId]);
  const recordSeId = view.status === 'result' && view.result && view.result.recordSe ? view.result.recordSe.id : null;
  useEffect(() => {
    if (!recordSeId) return undefined;
    const delay = Math.max(0, Number(view.result.recordSe.delayMs) || 0);
    let done = false;
    const fire = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      recordSeFireRef.current = null;
      try {
        RHYTHM_NOTE_SE_RUNTIME.playNewRecord();
      } catch {}
    };
    const timer = setTimeout(fire, delay);
    recordSeFireRef.current = fire;
    return () => {
      clearTimeout(timer);
      if (recordSeFireRef.current === fire) recordSeFireRef.current = null;
    };
  }, [recordSeId]);
  useEffect(() => {
    if (view.status !== 'celebrate') return;
    RHYTHM_NOTE_SE_RUNTIME.playFullCombo(rhythmCelebrateTierOf(view.result) || 'fc');
    celebrateTimerRef.current = setTimeout(() => {
      setView(v => v.status === 'celebrate' ? {
        ...v,
        status: 'result'
      } : v);
    }, RHYTHM_CELEBRATE_MS);
    return () => {
      if (celebrateTimerRef.current) {
        clearTimeout(celebrateTimerRef.current);
        celebrateTimerRef.current = null;
      }
    };
  }, [view.status]);
  const questTurnExitRef = useRef(false);
  useEffect(() => {
    if (!(dungeon && dungeon.quest && dungeon.quest.turn)) return;
    if ((view.status === 'celebrate' || view.status === 'result') && !questTurnExitRef.current) {
      questTurnExitRef.current = true;
      const t = setTimeout(() => {
        if (typeof onExit === 'function') onExit();
      }, 60);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [view.status]);
  const skipCelebrate = () => {
    if (celebrateTimerRef.current) {
      clearTimeout(celebrateTimerRef.current);
      celebrateTimerRef.current = null;
    }
    setView(v => v.status === 'celebrate' ? {
      ...v,
      status: 'result'
    } : v);
  };
  useEffect(() => {
    if (debugPlay || tutorial || calibrating || typeof window === 'undefined' || typeof document === 'undefined') return;
    return rhythmLifeObserve(() => runRef.current, window, document);
  }, [debugPlay, tutorial, calibrating]);
  const lifeWideRef = useRef(isLandscape);
  useEffect(() => {
    rhythmLifeLayout(runRef.current, lifeWideRef.current, isLandscape);
    lifeWideRef.current = isLandscape;
  }, [isLandscape]);
  const scheduleTick = useCallback(() => {
    stopFrame();
    if (!debugPlay && !tutorial && !calibrating && typeof document !== 'undefined') rhythmLifeBegin(runRef.current, document);
    const powerSave = settings.frameRateMode !== 'DEVICE';
    const stagePulseOn = rhythmFxStageLevel(settings, rhythmStageLevel(settings)) !== 'SIMPLE' && rhythmFxOn(settings, 'timingLight', rhythmStageLevel(settings) !== 'SIMPLE');
    let prevFrameMs = 0,
      avgFrameMs = 1000 / 60,
      lastDrawnMs = 0;
    const tick = frameNowMs => {
      RHYTHM_PERF.frame(frameNowMs);
      RHYTHM_GESTURE_RUNTIME.invalidateAreaRect();
      if (RHYTHM_TOUCH_BRIDGE.hasPending() && touchSweepRef.current) touchSweepRef.current();
      const run = runRef.current;
      if (!run || run.finished || run.paused) return;
      if (run._touchLife) rhythmLifeFrame(run._touchLife, frameNowMs);
      if (canvasNotes) {
        const h = run._heat || (run._heat = {
          last: 0
        });
        const hg = h.last ? frameNowMs - h.last : 0;
        h.last = frameNowMs;
        if (heatCappedRef.current) {
          if (frameNowMs - (h.touch || 0) > 5000) {
            h.touch = frameNowMs;
            rhythmHeatMemory.until = Date.now() + RHYTHM_HEAT_COOL_MS;
          }
        } else if (noteCanvasMaxDprRef.current > RHYTHM_HEAT_DPR_CAP && rhythmHeatStep(h, frameNowMs, hg)) {
          rhythmHeatMemory.capped = true;
          rhythmHeatMemory.until = Date.now() + RHYTHM_HEAT_COOL_MS;
          RHYTHM_PERF.autoStep('熱', String(RHYTHM_HEAT_DPR_CAP), Math.round(h.avg || 0), Math.round((h.base || 0) * 10) / 10);
          setHeatCapped(true);
          if (run._autoQuality) run._autoQuality.settle = 1;
        }
      }
      if (settings.renderQuality === 'AUTO') {
        const aq = run._autoQuality || (run._autoQuality = {
          last: 0,
          start: frameNowMs,
          frames: 0,
          slow: 0,
          minGap: 1e9
        });
        const gap = aq.last ? frameNowMs - aq.last : 0;
        aq.last = frameNowMs;
        if (gap > 0 && gap < 1000) {
          aq.frames++;
          if (gap >= 5 && gap < aq.minGap) aq.minGap = gap;
          if (gap > Math.max(5, aq.minGap) * 1.8 && gap > 20 || gap >= 50) aq.slow++;
        }
        if (frameNowMs - aq.start >= RHYTHM_AUTO_QUALITY_WINDOW_MS) {
          if (aq.settle > 0) aq.settle--;else if (aq.frames >= RHYTHM_AUTO_QUALITY_MIN_FRAMES && aq.slow / aq.frames > RHYTHM_AUTO_QUALITY_SLOW_RATIO && stepAutoQualityRef.current) {
            const qi = RHYTHM_RENDER_QUALITY_STEPS.indexOf(autoQualityLevelRef.current);
            RHYTHM_PERF.autoStep('画質', RHYTHM_RENDER_QUALITY_STEPS[Math.min(RHYTHM_RENDER_QUALITY_STEPS.length - 1, Math.max(0, qi) + 1)], aq.slow, aq.frames);
            stepAutoQualityRef.current();
            aq.settle = 1;
          }
          aq.start = frameNowMs;
          aq.frames = 0;
          aq.slow = 0;
        }
      }
      if (settingsLiveRef.current.autoEffectDown !== false && stepEffectCapRef.current) {
        const ae = run._autoEffect || (run._autoEffect = {
          last: 0,
          start: frameNowMs,
          frames: 0,
          slow: 0,
          minGap: 1e9,
          settle: 0
        });
        const gap = ae.last ? frameNowMs - ae.last : 0;
        ae.last = frameNowMs;
        if (gap > 0 && gap < 1000) {
          ae.frames++;
          if (gap >= 5 && gap < ae.minGap) ae.minGap = gap;
          if (gap > Math.max(5, ae.minGap) * 1.8 && gap > 20 || gap >= 50) ae.slow++;
        }
        if (frameNowMs - ae.start >= RHYTHM_AUTO_QUALITY_WINDOW_MS) {
          const qualityFirst = settings.renderQuality === 'AUTO' && autoQualityLevelRef.current !== RHYTHM_RENDER_QUALITY_STEPS[RHYTHM_RENDER_QUALITY_STEPS.length - 1];
          const lateNow = RHYTHM_TOUCH_BRIDGE.lateCount(),
            lateBurst = rhythmTouchFixOn('lateInputEffectDown') && lateNow - (ae.late || 0) >= RHYTHM_TOUCH_FIX_LATE_BURST;
          ae.late = lateNow;
          if (ae.settle > 0) ae.settle--;else if (!qualityFirst && (ae.frames >= RHYTHM_AUTO_QUALITY_MIN_FRAMES && ae.slow / ae.frames > RHYTHM_AUTO_QUALITY_SLOW_RATIO || lateBurst)) {
            const capped = stepEffectCapRef.current(),
              stopCamera = !capped && !!eclipseCamRef.current;
            if (stopCamera) {
              setEclipseStillByLoad(true);
              setEffectCapNotice(v => v + 1);
            }
            if (capped || stopCamera) {
              ae.settle = 1;
              RHYTHM_PERF.autoStep(lateBurst ? '演出(タッチの遅れ)' : '演出', stopCamera ? '月蝕の傾き' : RHYTHM_AUTO_EFFECT_STEP_LABELS[rhythmAutoEffectMemory.level - 1] || '', ae.slow, ae.frames);
            }
          }
          ae.start = frameNowMs;
          ae.frames = 0;
          ae.slow = 0;
        }
      }
      if (powerSave) {
        const gap = prevFrameMs ? frameNowMs - prevFrameMs : 0;
        prevFrameMs = frameNowMs;
        if (gap > 0 && gap < 50) avgFrameMs = avgFrameMs * .9 + gap * .1;
        if (avgFrameMs < 10 && lastDrawnMs && frameNowMs - lastDrawnMs < 12.5) {
          frameRef.current = requestAnimationFrame(tick);
          return;
        }
        lastDrawnMs = frameNowMs;
      }
      const perfTickStart = typeof performance !== 'undefined' && performance.now ? performance.now() : 0;
      const songTimeMs = run.audio.songTimeMs();
      RHYTHM_PERF.songTime(songTimeMs);
      RHYTHM_TIMING_DIAG.frame(songTimeMs, typeof run.audio.rawSongTimeMs === 'function' ? run.audio.rawSongTimeMs() : null);
      rhythmSmoothClockLiveCheck();
      const RHYTHM_MISS_RECLAIM_MS = rhythmMissReclaimMs();
      const travel = measureTravel(),
        visualTime = RHYTHM_VISUAL_CLOCK.tick(songTimeMs, frameNowMs) - settings.judgmentTimingOffsetMs,
        travelMs = rhythmTravelMsForSpeed(settings.noteSpeed);
      let perfScanned = 0,
        perfDrawn = 0,
        traceGround = 0,
        traceSky = 0;
      updateJudgmentBand(travel, travelMs);
      if (stagePulseOn) {
        const pulseEl = stagePulseRef.current,
          notes = run.notes;
        let index = run._stageNoteIndex || 0,
          count = 0,
          monster = false;
        while (index < notes.length && notes[index].timeMs <= visualTime) {
          count++;
          if (rhythmNoteMonsterSlot(notes[index])) monster = true;
          index++;
        }
        run._stageNoteIndex = index;
        if (count && pulseEl && typeof pulseEl.animate === 'function' && visualTime - (run._stagePulseAt ?? -1e9) >= 110) {
          run._stagePulseAt = visualTime;
          pulseEl.dataset.stagePulseKind = monster ? 'monster' : 'note';
          try {
            pulseEl.animate([{
              opacity: monster ? 1 : count > 1 ? .9 : .62
            }, {
              opacity: 0
            }], {
              duration: monster ? 620 : count > 1 ? 440 : 340,
              easing: 'cubic-bezier(.2,.7,.3,1)'
            });
          } catch (_) {}
        }
      }
      const placeable = !!travel && travel.ready !== false;
      if (placeable && eclipseCamRef.current) eclipseCamRef.current.draw(playAreaRef.current, visualTime, travel.rect);
      const canvasReady = canvasNotes && placeable && RHYTHM_CANVAS_RENDERER.begin(travel.rect, {
        nowMs: frameNowMs,
        effect: settings.effectAmount,
        lightweight: settings.lightweightMode,
        maxDpr: noteCanvasMaxDprRef.current,
        sizeScale: settings.noteSize / 100,
        bloom: settingsLiveRef.current.noteBloom === true,
        motion: settingsLiveRef.current.noteMotionFx === true,
        ...rhythmFxRenderOptions(settings, settingsLiveRef.current)
      });
      if (canvasReady && RHYTHM_STAGE_CANVAS.on) RHYTHM_STAGE_CANVAS.draw(frameNowMs, {
        glow: settings.laneGlow === 'NONE' ? 0 : settings.laneGlow === 'LOW' ? .35 : 1,
        lightweight: settings.lightweightMode === true,
        traceMask: holdTraceRef.current.g
      });
      if (canvasReady && RHYTHM_STAGE_HUD.active) RHYTHM_STAGE_HUD.draw(frameNowMs, 'under', travel.rect);
      const skyCover = canvasReady ? skyCoverRef.current : null,
        skyDefer = skyDeferRef.current;
      skyDefer.length = 0;
      {
        const stageClock = stageClockRef.current;
        stageClock.t = visualTime;
        stageClock.at = frameNowMs;
      }
      const roadGrid = roadFxRef.current;
      if (roadGrid && placeable) {
        const {
            beatMs,
            zeroMs,
            bar
          } = roadGrid,
          phase = (visualTime - rhythmBeatZeroAt(roadGrid, visualTime)) / beatMs,
          beatIndex = Math.floor(phase),
          since = (phase - beatIndex) * beatMs,
          onBar = (beatIndex % bar + bar) % bar === 0;
        if (canvasReady) {
          const lines = roadLinesRef.current,
            areaH = travel.rect.height,
            areaW = travel.rect.width;
          let count = 0;
          const scrollNow = rhythmScrollPos(visualTime),
            beatFrom = rhythmScrollTimeAt(scrollNow - travelMs * .35);
          for (let k = Math.ceil(((Number.isFinite(beatFrom) ? beatFrom : visualTime) - rhythmBeatZeroAt(roadGrid, visualTime)) / beatMs) - 1; count < 64; k++) {
            const t = rhythmBeatLineTime(roadGrid, zeroMs + k * beatMs),
              st = rhythmScrollPos(t);
            if (st < scrollNow - travelMs * .35) continue;
            if (st > scrollNow + travelMs * 1.05) {
              if (!RHYTHM_SCROLL.back || rhythmScrollMinAfter(t) > scrollNow + travelMs * 1.05) break;
              continue;
            }
            if (t < 0) continue;
            const progress = 1 - (rhythmScrollPos(t) - rhythmScrollPos(visualTime)) / travelMs,
              y = travel.spawnY + rhythmProjectTravelProgress(progress) * travel.travelPx + travel.noteHeight / 2;
            if (!(y >= 0 && y <= areaH)) continue;
            const yr = y / areaH,
              o = count * 6;
            lines[o] = y;
            lines[o + 1] = rhythmProjectBoundary(0, yr) * areaW;
            lines[o + 2] = rhythmProjectBoundary(RHYTHM_LANE_COUNT, yr) * areaW;
            lines[o + 3] = (k % bar + bar) % bar === 0 ? 1 : 0;
            lines[o + 4] = rhythmProjectionScale(yr);
            lines[o + 5] = Math.min(1, Math.max(0, progress / .25)) * (progress > 1 ? Math.max(0, 1 - (progress - 1) / .3) : 1);
            count++;
          }
          const parts = roadPartsRef.current || {};
          RHYTHM_CANVAS_RENDERER.drawRoadFx(lines, parts.line === false ? 0 : count, parts.edge !== false && beatIndex >= 0 ? Math.exp(-since / (onBar ? 260 : 170)) * (onBar ? 1 : .55) : 0);
        }
        const glowEl = roadGlowRef.current;
        if (glowEl && onBar && beatIndex >= 0 && run._roadBarAt !== beatIndex && typeof glowEl.animate === 'function') {
          run._roadBarAt = beatIndex;
          try {
            glowEl.animate([{
              opacity: 1
            }, {
              opacity: .5
            }], {
              duration: Math.min(900, beatMs * 2),
              easing: 'cubic-bezier(.2,.7,.3,1)'
            });
          } catch (_) {}
        }
      }
      {
        const climaxEl = climaxRef.current;
        if (climaxEl) {
          const level = settingsLiveRef.current.climaxFx === true ? rhythmSongClimaxAt(song.songId, visualTime) : 0;
          if (run._climaxLevel !== level) {
            run._climaxLevel = level;
            climaxEl.setAttribute('data-on', level > 0 ? '1' : '0');
            climaxEl.style.opacity = level > 0 ? String(level) : '0';
          }
        }
      }
      {
        const el = chargeEdgeLRef.current,
          er = chargeEdgeRRef.current,
          c = run.charge;
        if (el && er && c) {
          run._hitY = travel.hitY;
          let z = -1;
          for (let k = 0; k < c.zones.length; k++) {
            const q = c.zones[k];
            if (visualTime < q.from - 400 && (c.fin[k] || c.hits[k])) {
              c.fin[k] = false;
              c.hits[k] = 0;
            }
            if (!c.fin[k] && visualTime >= q.from - 400 && visualTime <= q.finaleMs + 250) {
              z = k;
              break;
            }
          }
          const r = z >= 0 ? Math.min(1, (c.hits[z] || 0) / Math.max(1, c.zones[z].n)) : 0,
            key = z >= 0 ? `${z}:${c.hits[z] || 0}` : 'off';
          if (c.key !== key) {
            c.key = key;
            const op = z >= 0 ? (.1 + .9 * r).toFixed(3) : '0';
            el.style.opacity = op;
            er.style.opacity = op;
          }
        }
      }
      if (canvasReady) RHYTHM_CANVAS_RENDERER.drawHits(travel.hitY);
      const gpuBandNow = canvasReady && RHYTHM_CANVAS_RENDERER.gpuBand;
      const paintCanvasNote = note => {
        const failedTrail = note.done && note._rhythmFinalJudgment === 'MISS' && rhythmNoteHasBody(note) && songTimeMs < rhythmReleaseTargetMs(note);
        const clearFlash = note.done && Number.isFinite(note._rhythmClearAt) && songTimeMs - note._rhythmClearAt < RHYTHM_CLEAR_FLASH_MS;
        if (note.done && !failedTrail && !clearFlash) {
          note._rhythmCanvasSettled = true;
          return;
        }
        const progress = 1 - (rhythmScrollPos(note.timeMs, note.scrollGroup) - rhythmScrollPos(visualTime, note.scrollGroup)) / travelMs,
          visible = failedTrail || note.activePointerId !== null || progress >= -.1 && progress <= 1.18;
        if (!visible || !travel || !canvasReady) return;
        perfDrawn++;
        let yPx = travel.spawnY + rhythmProjectTravelProgress(progress) * travel.travelPx;
        if (note.type === 'HOLD' && note.activePointerId !== null) yPx = travel.judgmentY;
        if (clearFlash) yPx = travel.judgmentY;
        yPx = Math.round(yPx);
        const releaseTargetMs = rhythmReleaseTargetMs(note),
          releaseProgress = 1 - (rhythmScrollPos(releaseTargetMs, note.scrollGroup) - rhythmScrollPos(visualTime, note.scrollGroup)) / travelMs,
          releaseYpx = Math.round(travel.spawnY + rhythmProjectTravelProgress(releaseProgress) * travel.travelPx),
          bodyPx = Math.max(0, yPx - releaseYpx);
        const hasBody = rhythmNoteHasBody(note);
        const activeSlideLane = RHYTHM_GESTURE_RUNTIME.slideVisualLaneForIndex(note.index),
          visualLane = activeSlideLane === null ? note.lane : activeSlideLane;
        const geo = rhythmNoteCanvasGeometry(note, yPx, visualLane, travel.rect, travel.noteHeight, hasBody ? releaseYpx : null, {
          chartNowMs: songTimeMs - settings.judgmentTimingOffsetMs,
          visualTime,
          travelMs,
          spawnY: travel.spawnY,
          travelPx: travel.travelPx,
          gpu: gpuBandNow
        }, hasBody ? bodyPx : 0);
        const monster = !!monsterForNote(note);
        const depthScale = Math.round((0.56 + geo.scale * .44) * 100) / 100,
          brightness = Math.round((0.72 + geo.scale * .28) * 100) / 100;
        const notePressed = note.type === 'HOLD' && note.activePointerId !== null,
          noteSlideOff = notePressed && RHYTHM_GESTURE_RUNTIME.slideOffForIndex(note.index);
        if (notePressed && !noteSlideOff && !failedTrail && hasBody) {
          const m = rhythmHoldTraceMask(note, visualLane);
          if (rhythmNoteIsSky(note) || typeof rhythmSlideHasSky === 'function' && rhythmSlideHasSky(note)) traceSky |= m;else traceGround |= m;
        }
        RHYTHM_CANVAS_RENDERER.drawNote(note, geo, {
          failed: failedTrail,
          monster,
          wide: rhythmNoteIsWide(note),
          pressed: notePressed,
          slideOff: noteSlideOff,
          heldMs: songTimeMs - note.timeMs,
          alpha: failedTrail ? .34 : 1,
          pop: clearFlash ? Math.min(1, (songTimeMs - note._rhythmClearAt) / RHYTHM_CLEAR_FLASH_MS) : null,
          depthScale,
          brightness
        });
        const monsterSlot = monster ? rhythmNoteMonsterSlot(note) : 0,
          faceBitmap = monsterSlot ? faceBitmapsRef.current[monsterSlot - 1] : null;
        if (faceBitmap) {
          if (clearFlash) {
            const t = Math.min(1, Math.max(0, (songTimeMs - note._rhythmClearAt) / RHYTHM_CLEAR_FLASH_MS)),
              eased = 1 - (1 - t) * (1 - t);
            RHYTHM_CANVAS_RENDERER.drawFace(faceBitmap.plain, geo.head.cx, geo.head.cy, RHYTHM_FACE_BOX * faceBitmap.box * (1 + 1.1 * eased), .95 * (1 - eased));
          } else {
            RHYTHM_CANVAS_RENDERER.drawFace(faceBitmap.glow, geo.head.cx, geo.head.cy, RHYTHM_FACE_BOX * faceBitmap.box * depthScale * RHYTHM_FACE_ZOOM, 1);
          }
        }
      };
      if (tutorial) {
        const step = rhythmTutorialStepAt(songTimeMs, song.tutorialSteps || RHYTHM_TUTORIAL_STEPS);
        if (step !== tutorialStepRef.current) {
          tutorialStepRef.current = step;
          const banner = tutorialBannerRef.current;
          if (banner) {
            const title = banner.querySelector('[data-rhythm-tutorial-title]'),
              body = banner.querySelector('[data-rhythm-tutorial-text]');
            if (title) title.textContent = step.title;
            if (body) body.textContent = step.text;
          }
        }
      }
      if (calibrating) {
        const taps = Array.isArray(run.deltas) ? run.deltas.length : 0;
        if (taps !== calibrationTapsRef.current) {
          calibrationTapsRef.current = taps;
          const banner = calibrationBannerRef.current;
          if (banner) {
            const title = banner.querySelector('[data-rhythm-calibration-title]'),
              body = banner.querySelector('[data-rhythm-calibration-text]');
            const counted = Math.max(0, taps - RHYTHM_CALIBRATION_WARMUP_COUNT);
            const remain = Math.max(0, RHYTHM_CALIBRATION_TAP_COUNT - counted);
            const now = counted > 0 ? rhythmCalibrationOffsetFromTaps(run.deltas.slice(RHYTHM_CALIBRATION_WARMUP_COUNT)) : null;
            if (title) title.textContent = taps < RHYTHM_CALIBRATION_WARMUP_COUNT ? `かまえて（初めの${RHYTHM_CALIBRATION_WARMUP_COUNT}回は数えません）` : remain > 0 ? `あと ${remain} 回` : 'おしまい！';
            if (body) body.textContent = now ? `いまのずれ ${now.rawMeanMs > 0 ? '+' : ''}${now.rawMeanMs}ms（${counted}回ぶん）／ 判定とFAST・SLOWを見ながら、判定ラインに重なった瞬間に叩いてください` : '判定ラインにノーツが重なった瞬間に叩いてください。判定とFAST・SLOWはいつもどおり出ます';
          }
        }
      }
      const visitNote = note => {
        if (note.type === 'HOLD' && note.activePointerId !== null && songTimeMs >= note.endTimeMs + settings.judgmentTimingOffsetMs) {
          const settled = RHYTHM_GESTURE_RUNTIME.settleHeld?.(note, songTimeMs);
          const own = settled === null ? rhythmReleaseFallback(note, songTimeMs, settings.judgmentTimingOffsetMs) : null;
          if (own) {
            if (own.expiredWhileHeld) applyJudgment(note, 'MISS', own.deltaMs);
          } else if (settled !== false && songTimeMs >= note.endTimeMs + settings.judgmentTimingOffsetMs) applyJudgment(note, note.holdJudgment || 'MISS', note.holdDeltaMs || 0);
        }
        if (!note.done && note.activePointerId === null && note.releasedAtMs != null) {
          const holdEndMs = Math.min(Number(note.endTimeMs), rhythmReleaseTargetMs(note)) + settings.judgmentTimingOffsetMs;
          if (songTimeMs >= holdEndMs - RHYTHM_HOLD_RELEASE_GRACE_MS) {
            note.releasedAtMs = null;
            rhythmFloatingNoteRemove(note);
            applyJudgment(note, note.holdJudgment || 'MISS', note.holdDeltaMs || 0);
          } else if (songTimeMs - note.releasedAtMs >= RHYTHM_HOLD_HANDOVER_GRACE_MS) {
            const releasedAt = note.releasedAtMs;
            note.releasedAtMs = null;
            rhythmFloatingNoteRemove(note);
            applyJudgment(note, 'MISS', releasedAt - holdEndMs);
          }
        }
        if (!note.done && note.activePointerId === null && note.releasedAtMs == null && !placeable && songTimeMs - (note.timeMs + settings.judgmentTimingOffsetMs) > RHYTHM_MISS_RECLAIM_MS) {
          note.done = true;
          note._rhythmUnplaceable = true;
          return;
        }
        if (!note.done && note.activePointerId === null && note.releasedAtMs == null && songTimeMs - (note.timeMs + settings.judgmentTimingOffsetMs) > RHYTHM_MISS_RECLAIM_MS) applyJudgment(note, 'MISS', songTimeMs - note.timeMs);
        if (canvasNotes) {
          if (skyCover && rhythmNoteIsSky(note)) {
            skyDefer.push(note);
            return;
          }
          paintCanvasNote(note);
          return;
        }
        const el = laneRefs.current[note.index];
        if (!el) return;
        const failedTrail = note.done && note._rhythmFinalJudgment === 'MISS' && rhythmNoteHasBody(note) && songTimeMs < rhythmReleaseTargetMs(note);
        const clearFlash = note.done && Number.isFinite(note._rhythmClearAt) && songTimeMs - note._rhythmClearAt < RHYTHM_CLEAR_FLASH_MS;
        if (clearFlash) {
          if (el._rhythmClearFlag !== true) {
            el.dataset.rhythmClear = '1';
            el._rhythmClearFlag = true;
          }
        } else if (el._rhythmClearFlag === true) {
          delete el.dataset.rhythmClear;
          el._rhythmClearFlag = false;
        }
        if (note.done && !failedTrail && !clearFlash) {
          if (el._rhythmHidden !== true) {
            el.style.display = 'none';
            el._rhythmHidden = true;
          }
          return;
        }
        if (el._rhythmHidden === true) {
          el.style.display = '';
          el._rhythmHidden = false;
        }
        const failedFlag = failedTrail ? 'true' : 'false';
        if (el._rhythmFailedFlag !== failedFlag) {
          el.dataset.rhythmFailed = failedFlag;
          el._rhythmFailedFlag = failedFlag;
        }
        const progress = 1 - (rhythmScrollPos(note.timeMs, note.scrollGroup) - rhythmScrollPos(visualTime, note.scrollGroup)) / travelMs,
          visible = failedTrail || note.activePointerId !== null || progress >= -.1 && progress <= 1.18;
        const nextOpacity = failedTrail ? '0.34' : visible ? '1' : '0';
        if (el._rhythmOpacity !== nextOpacity) {
          el.style.opacity = nextOpacity;
          el._rhythmOpacity = nextOpacity;
        }
        const nextWillChange = visible ? 'transform, opacity' : '';
        if (el._rhythmWillChange !== nextWillChange) {
          el.style.willChange = nextWillChange;
          el._rhythmWillChange = nextWillChange;
        }
        if (!visible || !travel) return;
        perfDrawn++;
        let yPx = travel.spawnY + rhythmProjectTravelProgress(progress) * travel.travelPx;
        if (note.type === 'HOLD' && note.activePointerId !== null) yPx = travel.judgmentY;
        if (clearFlash) yPx = travel.judgmentY;
        yPx = Math.round(yPx);
        const nextTransform = `translate3d(0,${yPx}px,0)`;
        if (el._rhythmTransform !== nextTransform) {
          el.style.transform = nextTransform;
          el._rhythmTransform = nextTransform;
        }
        const releaseTargetMs = rhythmReleaseTargetMs(note),
          releaseProgress = 1 - (rhythmScrollPos(releaseTargetMs, note.scrollGroup) - rhythmScrollPos(visualTime, note.scrollGroup)) / travelMs,
          releaseYpx = Math.round(travel.spawnY + rhythmProjectTravelProgress(releaseProgress) * travel.travelPx),
          bodyPx = Math.max(0, yPx - releaseYpx);
        if (note.type === 'HOLD') {
          const holdBody = `${Math.round(bodyPx)}px`;
          if (el._rhythmHoldBody !== holdBody) {
            el.style.setProperty('--rhythm-hold-body', holdBody);
            el._rhythmHoldBody = holdBody;
          }
          const holdFilter = note.activePointerId !== null ? 'brightness(1.3)' : '';
          if (el._rhythmHoldFilter !== holdFilter) {
            el.style.filter = holdFilter;
            el._rhythmHoldFilter = holdFilter;
          }
        }
        if (note.type === 'SLIDE' || note._rhythmOriginalType === 'SLIDE') {
          const slideBody = `${Math.round(bodyPx)}px`;
          if (el._rhythmSlideBody !== slideBody) {
            el.style.setProperty('--rhythm-slide-height', slideBody);
            el.style.setProperty('--rhythm-slide-visible-height', slideBody);
            el._rhythmSlideBody = slideBody;
          }
        }
        const activeSlideLane = RHYTHM_GESTURE_RUNTIME.slideVisualLaneForIndex(note.index),
          visualLane = activeSlideLane === null ? note.lane : activeSlideLane;
        rhythmLayoutNoteVisual(el, note, yPx, visualLane, playAreaRef.current, releaseYpx, {
          chartNowMs: songTimeMs - settings.judgmentTimingOffsetMs,
          visualTime,
          travelMs,
          spawnY: travel.spawnY,
          travelPx: travel.travelPx
        }, {
          rect: travel.rect,
          noteHeight: travel.noteHeight,
          bodyHeight: bodyPx
        });
      };
      const notes = run.notes;
      if (run.notesAscending === undefined) run.notesAscending = notes.every((n, i) => i === 0 || n.timeMs >= notes[i - 1].timeMs);
      let scanFrom = run.scanFrom || 0;
      while (scanFrom < notes.length) {
        const head = notes[scanFrom],
          headEl = laneRefs.current[head.index];
        if (!(head.done && (canvasNotes ? head._rhythmCanvasSettled === true : headEl ? headEl._rhythmHidden === true : true))) break;
        scanFrom++;
      }
      run.scanFrom = scanFrom;
      const scanHorizonMs = visualTime + travelMs * 1.2,
        scanHorizonScroll = rhythmScrollNowMax(visualTime) + travelMs * 1.2,
        scrollTable = !!RHYTHM_SCROLL.points;
      const heldNotes = heldNotesRef.current;
      heldNotes.length = 0;
      for (let i = scanFrom; i < notes.length; i++) {
        const note = notes[i];
        if (run.notesReady && run.notesAscending && (scrollTable ? rhythmScrollMinAfter(note.timeMs) > scanHorizonScroll : note.timeMs > scanHorizonMs)) break;
        perfScanned++;
        visitNote(note);
        if (!note.done && note.activePointerId !== null && note.type === 'HOLD' && rhythmNoteHasBody(note) && !RHYTHM_GESTURE_RUNTIME.slideOffForIndex(note.index)) heldNotes.push(note);
      }
      RHYTHM_NOTE_SE_RUNTIME.holdSync(heldNotes);
      if (run.tickRules) for (let i = 0; i < heldNotes.length; i++) comboTicksRef.current(heldNotes[i]);
      for (let i = 0; i < heldNotes.length; i++) {
        const note = heldNotes[i],
          ticks = Number(note._rhythmTicks) || 0;
        if (!(ticks > (Number(note._rhythmTicksSeen) || 0))) continue;
        note._rhythmTicksSeen = ticks;
        const nodeBand = rhythmNoteIsNodeBand(note);
        if (!nodeBand) {
          if (frameNowMs - (Number(note._rhythmTickFxAt) || -1e9) < RHYTHM_HOLD_TICK_FX_GAP_MS) continue;
        }
        note._rhythmTickFxAt = frameNowMs;
        const slide = rhythmNoteIsSlide(note);
        if (!nodeBand) RHYTHM_NOTE_SE_RUNTIME.playTick(slide);
        if (settings.lightweightMode) continue;
        const weak = settings.effectAmount === 'MINIMAL';
        const area = playAreaRef.current;
        if (area && RHYTHM_CANVAS_RENDERER.hitsFor(area)) {
          const at = run.audio?.songTimeMs?.() ?? note.timeMs,
            lineY = RHYTHM_JUDGMENT_LINE_Y.ratio,
            span = slide ? rhythmProjectSlideSpan(rhythmSlideExpectedLane(note, at), note, lineY, at) : rhythmNoteVisualSpan(note, note.lane, lineY, at);
          RHYTHM_CANVAS_RENDERER.pushTick({
            center: span.center,
            width: span.width,
            color: nodeBand ? '#ffffff' : slide ? '#f0abfc' : '#67e8f9',
            sky: rhythmNoteSkyHeight(note) > 0
          });
        }
        const combo = comboRef.current;
        if (RHYTHM_STAGE_HUD.active) RHYTHM_STAGE_HUD.tick(weak);else if (combo && typeof combo.animate === 'function') {
          try {
            combo._rhythmTickAnim?.cancel?.();
            combo._rhythmTickAnim = combo.animate(weak ? [{
              transform: 'scale(1)'
            }, {
              transform: 'scale(1.12)',
              offset: .25
            }, {
              transform: 'scale(1)'
            }] : [{
              transform: 'scale(1)',
              filter: 'brightness(1)'
            }, {
              transform: 'scale(1.28)',
              filter: `brightness(1.9) drop-shadow(0 0 10px ${slide ? '#f0abfc' : '#67e8f9'})`,
              offset: .22
            }, {
              transform: 'scale(1)',
              filter: 'brightness(1)'
            }], {
              duration: weak ? 160 : 240,
              easing: 'ease-out'
            });
          } catch (_) {}
        }
      }
      run.notesReady = true;
      if (skyCover) {
        RHYTHM_CANVAS_RENDERER.drawSkyCover(skyCover);
        for (let i = 0; i < skyDefer.length; i++) paintCanvasNote(skyDefer[i]);
        skyDefer.length = 0;
      }
      if (canvasReady && RHYTHM_STAGE_HUD.active) RHYTHM_STAGE_HUD.draw(frameNowMs, 'over', travel.rect);
      if (canvasNotes) RHYTHM_CANVAS_RENDERER.end();
      RHYTHM_PERF.notes(perfScanned, perfDrawn, scanFrom, run.notesAscending);
      if (settings.holdTrace === false) {
        traceGround = 0;
        traceSky = 0;
      }
      if (traceGround !== holdTraceRef.current.g || traceSky !== holdTraceRef.current.s) {
        const groundChanged = traceGround !== holdTraceRef.current.g;
        holdTraceRef.current = {
          g: traceGround,
          s: traceSky
        };
        if (groundChanged && !RHYTHM_STAGE_CANVAS.on) {
          const area = playAreaRef.current;
          let nodes = glowNodesRef.current;
          if (area && (!nodes || !nodes.length || !nodes[0].isConnected)) nodes = glowNodesRef.current = Array.from(area.querySelectorAll('[data-rhythm-sublane-feedback]'));
          (nodes || []).forEach((el, index) => {
            const off = !!(traceGround >> index & 1);
            if (off === (el.dataset.rhythmTraceOff === 'true')) return;
            if (off) el.dataset.rhythmTraceOff = 'true';else delete el.dataset.rhythmTraceOff;
          });
        }
        setPressedLanes(pressedLanesNow());
      }
      const badge = abilityBadgeRef.current;
      const hasAbilityBadge = badge && (rhythmMonsterAbilityRemainingMs(run.abilities, 'MUTEKI', songTimeMs) > 0 || rhythmMonsterAbilityRemainingMs(run.abilities, 'GAMAN', songTimeMs) > 0 || rhythmMonsterAbilityRemainingMs(run.abilities, 'HISSHI', songTimeMs) > 0 || rhythmMonsterAbilityRemainingMs(run.abilities, 'ITAZURA', songTimeMs) > 0 || Number(run.abilities?.konjoStock) > 0);
      if (badge && !hasAbilityBadge) {
        if (badge._rhythmBadgeText !== '') {
          badge.textContent = '';
          badge._rhythmBadgeText = '';
        }
        if (!badge.hidden) badge.hidden = true;
      }
      if (hasAbilityBadge) {
        const mutekiMs = rhythmMonsterAbilityRemainingMs(run.abilities, 'MUTEKI', songTimeMs),
          gamanMs = rhythmMonsterAbilityRemainingMs(run.abilities, 'GAMAN', songTimeMs),
          hisshiMs = rhythmMonsterAbilityRemainingMs(run.abilities, 'HISSHI', songTimeMs),
          itazuraMs = rhythmMonsterAbilityRemainingMs(run.abilities, 'ITAZURA', songTimeMs);
        const text = [mutekiMs > 0 ? `無敵 ${(mutekiMs / 1000).toFixed(1)}s` : '', gamanMs > 0 ? `我慢 ${(gamanMs / 1000).toFixed(1)}s` : '', hisshiMs > 0 ? `必死 ${(hisshiMs / 1000).toFixed(1)}s` : '', itazuraMs > 0 ? `いたずら ${(itazuraMs / 1000).toFixed(1)}s` : '', Number(run.abilities?.konjoStock) > 0 ? '根性 ストック' : ''].filter(Boolean).join(' / ');
        if (badge._rhythmBadgeText !== text) {
          rhythmSetText(badge, text);
          badge._rhythmBadgeText = text;
        }
        if (badge.hidden !== (text === '')) badge.hidden = text === '';
      }
      if (settings.sideMonsterAbilityHighlight && sideMonsterRefs.current.length) {
        const owners = run.abilityOwners || {};
        const active = new Set();
        if (rhythmMonsterAbilityRemainingMs(run.abilities, 'MUTEKI', songTimeMs) > 0 && owners.MUTEKI) active.add(owners.MUTEKI);
        if (rhythmMonsterAbilityRemainingMs(run.abilities, 'GAMAN', songTimeMs) > 0 && owners.GAMAN) active.add(owners.GAMAN);
        if (rhythmMonsterAbilityRemainingMs(run.abilities, 'HISSHI', songTimeMs) > 0 && owners.HISSHI) active.add(owners.HISSHI);
        if (rhythmMonsterAbilityRemainingMs(run.abilities, 'ITAZURA', songTimeMs) > 0 && owners.ITAZURA) active.add(owners.ITAZURA);
        if (Number(run.abilities?.konjoStock) > 0 && owners.KONJO) active.add(owners.KONJO);
        if (run.abilityFlashSlot && songTimeMs < Number(run.abilityFlashUntilMs)) active.add(run.abilityFlashSlot);
        const signature = [...active].sort().join(',');
        if (run.sideMonsterActiveSignature !== signature) {
          run.sideMonsterActiveSignature = signature;
          RHYTHM_FRAME_DIAG.cue('side');
          sideMonsterRefs.current.forEach((el, index) => {
            if (!el) return;
            const want = active.has(index + 1) ? '1' : '0';
            if (el.dataset.rhythmSideActive !== want) el.dataset.rhythmSideActive = want;
          });
        }
      }
      const playEndTimeMs = Number.isFinite(Number(song.playDurationMs)) ? Number(song.playDurationMs) : chart.durationMs;
      const progressEl = songProgressRef.current;
      if (progressEl) {
        const ratio = playEndTimeMs > 0 ? Math.max(0, Math.min(1, songTimeMs / playEndTimeMs)) : 0;
        if (Math.abs(ratio - (progressEl._mhRatio || 0)) >= .005 || ratio === 1) {
          progressEl._mhRatio = ratio;
          progressEl.style.transform = `scaleX(${ratio.toFixed(4)})`;
        }
      }
      if (run.luckRushUntil != null && songTimeMs >= run.luckRushUntil) {
        run.luckRushUntil = null;
        setLuckyRush(false);
      }
      const timeEl = songTimeRef.current;
      RHYTHM_PLAY_WATCH.timeMs = songTimeMs;
      RHYTHM_PLAY_WATCH.frames++;
      if (timeEl) {
        const shownMs = Math.max(0, Math.min(playEndTimeMs, songTimeMs)),
          second = Math.floor(shownMs / 1000);
        if (timeEl._mhSecond !== second) {
          timeEl._mhSecond = second;
          rhythmSetText(timeEl, `${rhythmClockLabel(shownMs)}/${rhythmClockLabel(playEndTimeMs)}`);
        }
      }
      const audioDurationMs = Number(run.audio.durationMs) || 0;
      if (!run.fadedOut && audioDurationMs > playEndTimeMs + RHYTHM_END_FADE_MARGIN_MS && songTimeMs >= playEndTimeMs - RHYTHM_END_FADE_MS) {
        run.fadedOut = true;
        run.audio.fadeOut?.(RHYTHM_END_FADE_MS);
      }
      if (RHYTHM_PERF.enabled) RHYTHM_PERF.tick(performance.now() - perfTickStart, perfTickStart - frameNowMs);
      RHYTHM_FRAME_DIAG.tick(frameNowMs, perfTickStart ? performance.now() - perfTickStart : NaN, songTimeMs);
      if (songTimeMs >= playEndTimeMs || run.audio.ended()) finish();else frameRef.current = requestAnimationFrame(tick);
    };
    frameRef.current = requestAnimationFrame(tick);
  }, [applyJudgment, chart.durationMs, finish, measureTravel, settings.frameRateMode, settings.stageEffect, settings.lightweightMode, settings.judgmentTimingOffsetMs, settings.noteSpeed, song.playDurationMs, stopFrame, tutorial, updateJudgmentBand]);
  const disposeRun = useCallback(() => {
    rhythmSongPrepSignal(false, song.songId);
    rhythmSongPlaySignal(false, song.songId);
    if (songIntroRef.current && rhythmSongIntroHolds === songIntroRef.current.holds) rhythmSongIntroHolds = null;
    songIntroRef.current = null;
    setSongIntro(null);
    stopFrame();
    RHYTHM_NOTE_SE_RUNTIME.holdStopAll(.03);
    clearJudgmentTimer();
    clearAbilityTimer();
    clearCountdown();
    RHYTHM_GESTURE_RUNTIME.clear();
    rhythmFloatingNotesClear();
    const run = runRef.current;
    if (run) {
      run.finished = true;
      run.paused = true;
      run.activePointers.clear();
      run.standbyPointers?.clear();
      run.activeTouchInputs?.clear();
      run.outsideStartInputs?.clear();
      run.inputFeedbackState?.clear();
      if (!run.audioCarried) run.audio?.stop();
    }
    runRef.current = null;
    setPressedLanes([]);
  }, [clearAbilityTimer, clearCountdown, clearJudgmentTimer, stopFrame]);
  const runCountdown = (generation, steps = RHYTHM_COUNTDOWN_STEPS) => new Promise(resolve => {
    countdownResolveRef.current = resolve;
    const done = value => {
      if (countdownResolveRef.current === resolve) countdownResolveRef.current = null;
      resolve(value);
    };
    let index = 0;
    const step = () => {
      if (!mountedRef.current || generation !== generationRef.current) {
        countdownResolveRef.current = null;
        clearCountdown();
        done(false);
        return;
      }
      if (index >= steps.length) {
        setCountdownStep(null);
        countdownTimerRef.current = null;
        done(true);
        return;
      }
      setCountdownStep(steps[index]);
      if (rhythmCountdownCueOf(steps[index])) try {
        RHYTHM_NOTE_SE_RUNTIME.playCue('count');
      } catch {}
      index++;
      countdownTimerRef.current = setTimeout(step, RHYTHM_COUNTDOWN_STEP_MS);
    };
    step();
  });
  const waitSongIntro = generation => new Promise(resolve => {
    const finish = intro => {
      if (intro && rhythmSongIntroHolds === intro.holds) rhythmSongIntroHolds = null;
      songIntroRef.current = null;
      setSongIntro(null);
      resolve(true);
    };
    const step = () => {
      if (!mountedRef.current || generation !== generationRef.current) {
        resolve(false);
        return;
      }
      const intro = songIntroRef.current,
        now = rhythmSongIntroNow();
      if (!intro || intro.generation !== generation) {
        finish(null);
        return;
      }
      if (intro.closingAt != null) {
        if (now >= intro.closingAt) {
          finish(intro);
          return;
        }
        setTimeout(step, Math.max(16, intro.closingAt - now));
        return;
      }
      const painted = !intro.visible || !intro.skippable || intro.shownAt != null;
      const ready = now >= intro.maxEnd || (intro.skipped || painted && now >= intro.minEnd) && rhythmSongIntroHoldsDone(intro.holds);
      if (ready) {
        if (!intro.visible) {
          finish(intro);
          return;
        }
        intro.closingAt = now + RHYTHM_SONG_INTRO_CLOSE_MS;
        setSongIntro(v => v ? {
          ...v,
          closing: true
        } : v);
        setTimeout(step, RHYTHM_SONG_INTRO_CLOSE_MS);
        return;
      }
      setTimeout(step, Math.max(16, Math.min(50, (intro.skipped ? intro.maxEnd : Math.max(intro.minEnd, now + 50)) - now)));
    };
    step();
  });
  const skipSongIntro = () => {
    const intro = songIntroRef.current;
    if (intro && intro.skippable && !intro.skipped) {
      intro.skipped = true;
      setSongIntro(v => v ? {
        ...v,
        skipped: true
      } : v);
    }
  };
  const waitUntilPlayable = generation => new Promise(resolve => {
    const deadline = (typeof performance !== 'undefined' ? performance.now() : Date.now()) + RHYTHM_LAYOUT_WAIT_MAX_MS;
    const step = () => {
      if (!mountedRef.current || generation !== generationRef.current) {
        resolve(false);
        return;
      }
      const area = playAreaRef.current,
        line = judgmentLineRef.current;
      if (area && line && rhythmTravelLooksReady(RHYTHM_VIEW_ROTATION.rectOf(area), RHYTHM_VIEW_ROTATION.rectOf(line))) {
        travelCacheRef.current = null;
        resolve(true);
        return;
      }
      if ((typeof performance !== 'undefined' ? performance.now() : Date.now()) >= deadline) {
        travelCacheRef.current = null;
        resolve(false);
        return;
      }
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(step);else setTimeout(step, 16);
    };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(step);else setTimeout(step, 16);
  });
  const prepareRun = generation => new Promise(resolve => {
    const t0 = rhythmSongIntroNow();
    const finish = () => {
      const p = prepareRef.current;
      if (p && p.generation === generation) p.ms = Math.round(rhythmSongIntroNow() - t0);
      resolve(true);
    };
    const work = () => {
      try {
        if (!mountedRef.current || generation !== generationRef.current) {
          finish();
          return;
        }
        const travel = measureTravel(),
          run = runRef.current;
        if (canvasNotes && travel && travel.ready !== false && run && Array.isArray(run.notes)) {
          const R = RHYTHM_CANVAS_RENDERER,
            live = settingsLiveRef.current || {};
          const opts = {
            nowMs: rhythmSongIntroNow(),
            effect: settings.effectAmount,
            lightweight: settings.lightweightMode,
            maxDpr: noteCanvasMaxDprRef.current,
            sizeScale: settings.noteSize / 100,
            bloom: live.noteBloom === true,
            motion: live.noteMotionFx === true,
            ...rhythmFxRenderOptions(settings, live)
          };
          if (R.begin(travel.rect, opts)) {
            const travelMs = rhythmTravelMsForSpeed(settings.noteSpeed),
              seen = new Set();
            const yPx = travel.spawnY + rhythmProjectTravelProgress(.6) * travel.travelPx;
            for (const note of run.notes) {
              if (seen.size >= 12) break;
              const monster = typeof monsterForNote === 'function' && !!monsterForNote(note),
                kind = `${rhythmNoteVisualType(note)}|${monster ? 1 : 0}|${rhythmNoteIsWide(note) ? 1 : 0}|${rhythmFlickDir(note) || ''}`;
              if (seen.has(kind)) continue;
              seen.add(kind);
              const t = note.timeMs,
                geo = rhythmNoteCanvasGeometry({
                  ...note,
                  type: rhythmNoteHasBody(note) ? 'TAP' : note.type
                }, yPx, note.lane, travel.rect, travel.noteHeight, null, {
                  chartNowMs: t,
                  visualTime: t,
                  travelMs,
                  spawnY: travel.spawnY,
                  travelPx: travel.travelPx,
                  gpu: false
                }, 0);
              const depthScale = Math.round((0.56 + geo.scale * .44) * 100) / 100,
                brightness = Math.round((0.72 + geo.scale * .28) * 100) / 100;
              R.drawNote(note, geo, {
                failed: false,
                monster,
                wide: rhythmNoteIsWide(note),
                pressed: false,
                heldMs: 0,
                alpha: 1,
                pop: null,
                depthScale,
                brightness
              });
            }
            R.end();
            if (R.begin(travel.rect, opts)) R.end();
          }
        }
        const area = playAreaRef.current,
          display = area && area.querySelector('[data-rhythm-judgment-display]');
        if (area && display) {
          const sandbox = document.createElement('div');
          sandbox.setAttribute('aria-hidden', 'true');
          sandbox.style.cssText = 'position:absolute;inset:0;visibility:hidden;pointer-events:none;contain:strict;overflow:hidden';
          const copy = display.cloneNode(true);
          copy.removeAttribute('data-rhythm-judgment-display');
          sandbox.appendChild(copy);
          area.appendChild(sandbox);
          const text = copy.querySelector('[data-rhythm-judgment-text]'),
            sub = copy.querySelector('small');
          if (text) {
            for (const j of RHYTHM_JUDGMENTS) for (const precise of ['', '1']) {
              text.dataset.judgment = j.id;
              text.dataset.judgmentPrecise = precise;
              text.dataset.halo = '1';
              text.textContent = j.id;
              if (sub) sub.textContent = 'FAST 12ms';
              void text.offsetWidth;
            }
          }
          sandbox.remove();
        }
      } catch (e) {}
      finish();
    };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => work());else setTimeout(work, 16);
  });
  const beginRun = async startBestValue => {
    if (startLockRef.current) return;
    startLockRef.current = true;
    if (typeof MH_SCREEN_TRAIL !== 'undefined') MH_SCREEN_TRAIL.push('play', 'start:' + String(song && song.songId || '').slice(0, 24));
    const generation = ++generationRef.current;
    disposeRun();
    rhythmSongPrepSignal(true, song.songId);
    setLifeDownCount(0);
    setView({
      ...initialView(),
      status: 'loading'
    });
    hudRef.current.set(rhythmHudInitial());
    const normalAudio = async () => {
      const audio = await Audio_.startRhythmTrack(song.bgmTrackId, settings.bgmVolume, {
        autoStart: false,
        chunked: song.chunkAudio === true,
        ...(questAtMs > 0 ? {
          atMs: questAtMs
        } : {}),
        ...(rankTrial ? {
          atMs: rankTrialAtMs,
          skipCrashSong: true
        } : {})
      });
      return audio;
    };
    {
      const introKey = `${song.songId}|${difficulty.id}`;
      const introMs = tutorial || calibrating || dungeon && dungeon.quest && dungeon.quest.turn ? 0 : !multi && rhythmSongIntroLastKey === introKey ? RHYTHM_SONG_INTRO_RETRY_MS : RHYTHM_SONG_INTRO_MS;
      const introShown = introMs > 0 && rhythmSongIntroVisible(settings);
      if (introMs > 0) rhythmSongIntroLastKey = introKey;
      const holds = new Set();
      rhythmSongIntroHolds = holds;
      const introStart = rhythmSongIntroNow();
      const introMinMs = introShown || multi ? introMs : 0;
      songIntroRef.current = {
        generation,
        holds,
        visible: introShown,
        skippable: !multi,
        skipped: false,
        closingAt: null,
        minMs: introMinMs,
        shownAt: null,
        minEnd: introStart + introMinMs,
        maxEnd: introStart + (multi ? introMinMs : Math.max(introMinMs, RHYTHM_SONG_INTRO_MAX_MS))
      };
      setSongIntro(introShown ? {
        key: generation,
        ms: introMs,
        short: introMs < RHYTHM_SONG_INTRO_MS,
        skippable: !multi
      } : null);
    }
    try {
      rhythmTouchFixAutoSet(rhythmTouchFixAutoFrom(await storeGet(RHYTHM_TOUCH_DIAG_KEY, [])));
      RHYTHM_VISUAL_CLOCK.reset();
    } catch {
      rhythmTouchFixAutoSet({});
    }
    const questAtMs = dungeon && dungeon.quest && dungeon.quest.turn && Number(dungeon.quest.atMs) > 0 ? Number(dungeon.quest.atMs) : 0;
    const questAudioCurrent = dungeon?.quest?.turn ? () => mountedRef.current && generation === generationRef.current : null;
    if (questAudioCurrent && !questAudioCurrent()) return;
    const audio = questAudioCurrent ? await Audio_.startRhythmTrack(song.bgmTrackId, settings.bgmVolume, {
      autoStart: false,
      chunked: song.chunkAudio === true,
      atMs: questAtMs,
      questCurrent: questAudioCurrent,
      questStopCarry: () => {
        if (typeof beatQuestCarryStop === 'function') beatQuestCarryStop();
      }
    }) : await normalAudio();
    if (!mountedRef.current || generation !== generationRef.current) {
      audio?.stop();
      return;
    }
    if (!audio) {
      rhythmSongPrepSignal(false, song.songId);
      startLockRef.current = false;
      songIntroRef.current = null;
      setSongIntro(null);
      setView(v => ({
        ...v,
        status: 'error'
      }));
      return;
    }
    const startBest = normalizeRhythmBestRecord(startBestValue);
    try {
      RHYTHM_INPUT_REC.begin(playAreaRef.current, () => Number(audio.songTimeMs()) || 0, {
        songId: song.songId,
        difficultyId: difficulty.id,
        mirror: !!mirrorOn,
        assist: !!assistOn,
        offsetMs: Number(settings.judgmentTimingOffsetMs) || 0,
        debugPlay: !!debugPlay,
        settings: (() => {
          try {
            return JSON.parse(JSON.stringify(settings));
          } catch {
            return null;
          }
        })()
      });
    } catch {}
    RHYTHM_FRAME_DIAG.reset();
    RHYTHM_TIMING_DIAG.reset();
    RHYTHM_TIMING_DIAG.meta(audio.info?.());
    RHYTHM_TOUCH_BRIDGE.reset();
    const tickRules = rhythmTickRulesActive();
    rhythmFloatingNotesClear();
    runRef.current = {
      audio,
      heroSeed: Math.random(),
      tickRules,
      notes: makeRuntimeNotes(tickRules),
      tickJust: 0,
      tickMiss: 0,
      tickTotal: null,
      activePointers: new Map(),
      standbyPointers: new Map(),
      activeTouchInputs: new Set(),
      inputTimes: [],
      combo: 0,
      maxCombo: 0,
      counts: emptyCounts(),
      fast: 0,
      slow: 0,
      precise: 0,
      deltas: [],
      life: dungeonStartLife,
      lifeDepleted: false,
      score: 0,
      lockedScore: 0,
      scoreOffset: 0,
      abilities: createRhythmMonsterAbilityState(),
      konjoOwnerName: '',
      finished: false,
      paused: false,
      generation,
      startBest,
      startBestScore: startBest.bestScore
    };
    if (specialFx && typeof rhythmMarkChargeNotes === 'function') runRef.current.charge = {
      zones: rhythmMarkChargeNotes(runRef.current.notes, specialFx),
      hits: [],
      fin: [],
      key: ''
    };
    laneRefs.current.forEach(el => {
      if (el) {
        el.style.display = 'block';
        el.style.opacity = '0';
        el.style.filter = '';
        el._rhythmHidden = false;
        el._rhythmOpacity = undefined;
        el._rhythmWillChange = undefined;
        el._rhythmFailedFlag = undefined;
        el._rhythmClearFlag = undefined;
        delete el.dataset.rhythmClear;
        el._rhythmHoldBody = undefined;
        el._rhythmHoldFilter = undefined;
        el._rhythmDepthScale = undefined;
        el._rhythmDepthBrightness = undefined;
        el._rhythmTransform = undefined;
        el._rhythmSlideBody = undefined;
      }
    });
    if (canvasNotes) RHYTHM_CANVAS_RENDERER.clear();
    rhythmLayoutPlayArea(playAreaRef.current);
    updateJudgmentBand(measureTravel(), rhythmTravelMsForSpeed(settings.noteSpeed));
    rhythmEnsureHitEffects(playAreaRef.current);
    if (canvasNotes) RHYTHM_CANVAS_RENDERER.warmSprites({
      effect: settings.effectAmount,
      lightweight: settings.lightweightMode,
      tapLight: rhythmTapLightOnly(settings) || !['AUTO', 'NONE'].includes(rhythmFxPick(settings, 'burst')),
      maxDpr: noteCanvasMaxDpr
    });
    if (canvasNotes) faceBitmapsRef.current.forEach(face => {
      if (face) {
        RHYTHM_CANVAS_RENDERER.preloadImage(face.plain);
        RHYTHM_CANVAS_RENDERER.preloadImage(face.glow);
      }
    });
    if (canvasNotes) RHYTHM_CANVAS_RENDERER.warmSlideBands(runRef.current && runRef.current.notes);
    cutInRefs.current.forEach(el => {
      const img = el && el.querySelector('img');
      if (img && typeof img.decode === 'function') img.decode().catch(() => {});
    });
    const sideBeatMs = rhythmSideMonsterBeatMs(song.bgmTrackId);
    sideMonsterRefs.current.forEach(el => {
      if (el) {
        el.style.setProperty('--rhythm-side-beat', `${sideBeatMs}ms`);
        el.dataset.rhythmSideActive = '0';
        el.dataset.rhythmSideHit = '0';
        el.dataset.rhythmSidePhase = 'intro';
      }
    });
    if (judgmentLineRef.current) judgmentLineRef.current.style.setProperty('--rhythm-beat', `${sideBeatMs}ms`);
    if (!questAudioCurrent) startLockRef.current = false;
    setView({
      ...initialView(),
      status: 'playing'
    });
    hudRef.current.set(rhythmHudInitial());
    setLuckyRush(false);
    setLuckyBanner(null);
    if (luckGaugeRef.current) luckGaugeRef.current.style.transform = 'scaleX(0)';
    if (luckPointsRef.current) {
      luckPointsRef.current._mhLuck = 0;
      luckPointsRef.current.textContent = '0pt';
    }
    await waitUntilPlayable(generation);
    if (!mountedRef.current || generation !== generationRef.current) {
      audio.stop();
      return;
    }
    try {
      if (prepareOn) {
        const promise = prepareRun(generation).catch(() => true);
        prepareRef.current = {
          generation,
          promise,
          done: false,
          ms: null,
          waitMs: 0
        };
        promise.then(() => {
          const p = prepareRef.current;
          if (p && p.generation === generation) p.done = true;
        });
        rhythmSongIntroHold(promise);
      } else prepareRef.current = null;
    } catch (e) {
      prepareRef.current = null;
    }
    if (!(await waitSongIntro(generation))) {
      audio.stop();
      return;
    }
    if (!mountedRef.current || generation !== generationRef.current) {
      audio.stop();
      return;
    }
    {
      const prep = prepareRef.current;
      if (prep && prep.generation === generation && !prep.done && !multi) {
        const t0 = rhythmSongIntroNow();
        await Promise.race([prep.promise, new Promise(resolve => setTimeout(resolve, RHYTHM_PREPARE_WAIT_MAX_MS))]);
        prep.waitMs = Math.round(rhythmSongIntroNow() - t0);
        if (!mountedRef.current || generation !== generationRef.current) {
          audio.stop();
          return;
        }
      }
    }
    {
      const gq = dungeonRef.current && dungeonRef.current.quest;
      const gate = gq && gq.turn && typeof beatQuestPlayGate === 'function' ? beatQuestPlayGate(gq) : null;
      if (gate && typeof gate.then === 'function') {
        await gate.catch(() => true);
        if (!mountedRef.current || generation !== generationRef.current) {
          audio.stop();
          return;
        }
      }
    }
    if (!(dungeonRef.current && dungeonRef.current.quest && dungeonRef.current.quest.turn) && !(await runCountdown(generation))) {
      audio.stop();
      return;
    }
    if (!mountedRef.current || generation !== generationRef.current) {
      audio.stop();
      return;
    }
    rhythmSongPrepSignal(false, song.songId);
    if (questAudioCurrent) {
      const ready = audio.canStartQuest ? await audio.canStartQuest() : true;
      if (!questAudioCurrent()) {
        audio.stop();
        return;
      }
      let started = false;
      try {
        started = ready && (!audio.questValid || audio.questValid()) && audio.start() !== false;
      } catch {}
      startLockRef.current = false;
      if (!started) {
        disposeRun();
        setView(v => ({
          ...v,
          status: 'error'
        }));
        return;
      }
      audio.questDidStart?.();
    } else audio.start();
    if (dungeonRef.current && dungeonRef.current.quest && dungeonRef.current.quest.turn) {
      if (typeof beatQuestCarryFade === 'function') beatQuestCarryFade(BEAT_QUEST_CARRY_FADE_MS);else if (typeof beatQuestCarryStop === 'function') beatQuestCarryStop();
    }
    rhythmSongPlaySignal(true, song.songId);
    scheduleTick();
  };
  useEffect(() => {
    let mine = null;
    try {
      if (typeof window !== 'undefined') {
        mine = {
          rhythmPrepare: () => {
            const p = prepareRef.current;
            return {
              on: prepareOn,
              ms: p ? p.ms : null,
              waitMs: p ? p.waitMs : null,
              done: p ? !!p.done : null
            };
          },
          rhythmSongMs: () => {
            const run = runRef.current;
            return run && !run.finished && !run.paused ? Number(run.audio.songTimeMs()) || 0 : null;
          },
          rhythmNoteResults: () => {
            const run = runRef.current;
            return run ? run.notes.map(note => ({
              index: note.index,
              done: !!note.done,
              judgment: note._rhythmFinalJudgment ?? null,
              deltaMs: Number.isFinite(note._rhythmDeltaMs) ? note._rhythmDeltaMs : null,
              holdJudgment: note.holdJudgment ?? null,
              holdDeltaMs: Number.isFinite(note.holdDeltaMs) ? note.holdDeltaMs : null,
              endTimeMs: Number.isFinite(note.endTimeMs) ? note.endTimeMs : null,
              releaseTargetMs: Number.isFinite(note._rhythmReleaseTargetMs) ? note._rhythmReleaseTargetMs : null,
              endFlick: note.endFlick === true,
              releaseDone: note._rhythmReleaseDone === true,
              releaseJudgment: note._rhythmReleaseJudgment ?? null,
              releaseDeltaMs: Number.isFinite(note._rhythmReleaseDeltaMs) ? note._rhythmReleaseDeltaMs : null
            })) : null;
          },
          rhythmTickCounts: () => {
            const run = runRef.current;
            return run ? {
              rules: !!run.tickRules,
              just: run.tickJust || 0,
              miss: run.tickMiss || 0,
              total: run.tickTotal ?? rhythmComboTickTotal(run.notes),
              combo: run.combo,
              maxCombo: run.maxCombo,
              score: run.score
            } : null;
          },
          rhythmNotes: () => {
            const run = runRef.current;
            return run ? run.notes.map(note => ({
              index: note.index,
              type: note.type,
              ticks: Number(note._rhythmTicks) || 0,
              timeMs: note.timeMs,
              skyHeight: rhythmNoteSkyHeight(note),
              endTimeMs: note.endTimeMs,
              lane: note.lane,
              subLane: note.subLane,
              subLaneWidth: note.subLaneWidth,
              slidePoints: Array.isArray(note.slidePoints) ? note.slidePoints.map(pt => ({
                timeMs: pt.timeMs,
                lane: pt.lane
              })) : null,
              done: !!note.done
            })) : null;
          }
        };
        window.__mhTestHooks = {
          ...(window.__mhTestHooks || {}),
          ...mine
        };
      }
    } catch (_) {}
    return () => {
      try {
        const hooks = window.__mhTestHooks;
        if (hooks && mine) for (const key of Object.keys(mine)) if (hooks[key] === mine[key]) delete hooks[key];
      } catch (_) {}
      try {
        if (typeof RHYTHM_TOUCH_SPAN_RUNTIME !== 'undefined' && RHYTHM_TOUCH_SPAN_RUNTIME.releaseScreen) RHYTHM_TOUCH_SPAN_RUNTIME.releaseScreen();
      } catch (_) {}
    };
  }, []);
  useEffect(() => {
    if (!previewHands || typeof window === 'undefined' || typeof rhythmPreviewHandsStart !== 'function') return undefined;
    let stop = null;
    const wait = setInterval(() => {
      if (stop) return;
      const ms = window.__mhTestHooks && window.__mhTestHooks.rhythmSongMs ? window.__mhTestHooks.rhythmSongMs() : null;
      if (ms != null && playAreaRef.current) {
        stop = rhythmPreviewHandsStart(playAreaRef.current, {
          notes: chart && Array.isArray(chart.notes) ? chart.notes : null
        });
        clearInterval(wait);
      }
    }, 100);
    return () => {
      clearInterval(wait);
      if (stop) stop();
    };
  }, [previewHands]);
  const dungeonBuddyLane = dungeon && Number.isInteger(dungeon.buddyLane) && !tutorial && !calibrating ? dungeon.buddyLane : null;
  const dungeonBuddyNotes = useMemo(() => dungeonBuddyLane !== null && typeof rhythmDungeonBuddyNotes === 'function' && chart && Array.isArray(chart.notes) ? rhythmDungeonBuddyNotes(chart.notes, dungeonBuddyLane) : [], [chart, dungeonBuddyLane]);
  const dungeonBuddyShareRef = useRef(0);
  dungeonBuddyShareRef.current = dungeonBuddyNotes.length && chart && chart.totalNotes > 0 ? Math.min(1, dungeonBuddyNotes.length / chart.totalNotes) : 0;
  useEffect(() => {
    if (!dungeonBuddyNotes.length || previewHands || typeof window === 'undefined' || typeof rhythmPreviewHandsStart !== 'function') return undefined;
    let stop = null;
    const wait = setInterval(() => {
      if (stop) return;
      const ms = window.__mhTestHooks && window.__mhTestHooks.rhythmSongMs ? window.__mhTestHooks.rhythmSongMs() : null;
      if (ms != null && playAreaRef.current) {
        stop = rhythmPreviewHandsStart(playAreaRef.current, {
          notes: dungeonBuddyNotes
        });
        clearInterval(wait);
      }
    }, 100);
    return () => {
      clearInterval(wait);
      if (stop) stop();
    };
  }, [dungeonBuddyNotes]);
  useEffect(() => {
    mountedRef.current = true;
    rhythmChartSwitchHold(true);
    if (!(lineAdjust && lineAdjust.phase === 'set')) beginRun(bestRecord);
    return () => {
      mountedRef.current = false;
      rhythmChartSwitchHold(false);
      ++generationRef.current;
      startLockRef.current = false;
      disposeRun();
    };
  }, []);
  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const onVisibility = () => {
      if (!document.hidden) return;
      const run = runRef.current;
      if (!run || run.finished || run.paused) return;
      RHYTHM_TIMING_DIAG.hidden();
      if (rhythmTouchFixOn('autoPauseOnHidden')) pause();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  });
  const listenSeek = async deltaMs => {
    const run = runRef.current;
    if (!listenMode || !run || run.finished || run.paused || !run.audio || typeof run.audio.seek !== 'function') return;
    if (countdownStep !== null || songIntroRef.current) return;
    const nowMs = Number(run.audio.songTimeMs()) || 0;
    const lastNote = run.notes.reduce((m, n) => Math.max(m, Number(n.endTimeMs) || 0, Number(n.timeMs) || 0), 0);
    const limit = Math.max(0, Math.min(Number(run.audio.durationMs) || lastNote + 2000, lastNote + 2000) - 3000);
    const target = Math.max(0, Math.min(limit, nowMs + deltaMs));
    RHYTHM_NOTE_SE_RUNTIME.holdStopAll(.03);
    run.activePointers.clear();
    run.standbyPointers?.clear();
    run.activeTouchInputs?.clear();
    run.outsideStartInputs?.clear();
    run.inputFeedbackState?.clear();
    run.activePointerFeedback?.clear();
    run.activePointerSkyFeedback?.clear();
    liveTouchSkySubLanesRef.current = [];
    setPressedLanes([]);
    const notes = makeRuntimeNotes(run.tickRules);
    notes.forEach(note => {
      if ((Number(note.timeMs) || 0) < target - 30) {
        note.done = true;
        note._rhythmCanvasSettled = true;
      }
    });
    if (run.charge && specialFx && typeof rhythmMarkChargeNotes === 'function') {
      const zones = rhythmMarkChargeNotes(notes, specialFx);
      run.charge.zones = zones;
      run.charge.key = '';
      zones.forEach((q, k) => {
        run.charge.fin[k] = q.finaleMs < target - 30;
        run.charge.hits[k] = run.charge.fin[k] || target < q.from ? 0 : notes.filter(n => n._mhZone === k && n._mhCharge === 1 && n.done).length;
      });
    }
    run.notes = notes;
    run.scanFrom = 0;
    run._stageNoteIndex = notes.findIndex(note => !note.done);
    if (run._stageNoteIndex < 0) run._stageNoteIndex = notes.length;
    laneRefs.current.forEach?.(el => {
      if (el) el._rhythmHidden = false;
    });
    if (canvasNotes) RHYTHM_CANVAS_RENDERER.warmSlideBands(notes);
    await run.audio.seek(target);
  };
  const listenSeekRef = useRef(listenSeek);
  listenSeekRef.current = listenSeek;
  const listenResumeMs = listenMode && Number(lineAdjust.resumeMs) > 0 ? Number(lineAdjust.resumeMs) : 0;
  useEffect(() => {
    if (!listenResumeMs) return;
    let done = false;
    const id = setInterval(() => {
      if (done) return;
      const run = runRef.current;
      const a = run && run.audio;
      if (!a || run.paused || run.finished) return;
      const now = Number(a.songTimeMs && a.songTimeMs()) || 0;
      if (now <= 50) return;
      done = true;
      clearInterval(id);
      void listenSeekRef.current(listenResumeMs - now);
    }, 150);
    return () => {
      done = true;
      clearInterval(id);
    };
  }, [listenResumeMs]);
  const openListenOptions = listenMode && typeof lineAdjust.onViewOptions === 'function' ? () => {
    const run = runRef.current;
    if (countdownStep !== null || songIntroRef.current || !run || run.finished) return;
    const ms = Number(run.audio && run.audio.songTimeMs && run.audio.songTimeMs()) || 0;
    if (!run.paused) pause();
    lineAdjust.onViewOptions(ms);
  } : null;
  const pause = () => {
    const run = runRef.current;
    if (countdownStep !== null) return;
    if (songIntroRef.current) return;
    if (!run || run.finished || run.paused) return;
    RHYTHM_NOTE_SE_RUNTIME.holdStopAll(.03);
    run.activePointers.clear();
    run.standbyPointers?.clear();
    run.activeTouchInputs?.clear();
    run.outsideStartInputs?.clear();
    run.inputFeedbackState?.clear();
    run.activePointerFeedback?.clear();
    run.activePointerSkyFeedback?.clear();
    liveTouchSkySubLanesRef.current = [];
    setPressedLanes([]);
    run.notes.forEach(note => {
      if (note.type === 'HOLD' && note.activePointerId !== null) note.activePointerId = -1;
    });
    setPausedSongMs(Math.max(0, Number(run.audio.songTimeMs()) || 0));
    run.paused = true;
    stopFrame();
    run.audio.pause();
    setView(v => ({
      ...v,
      status: 'paused'
    }));
  };
  const resume = async () => {
    const run = runRef.current;
    if (!run || run.finished || !run.paused || resumingRef.current) return;
    const generation = generationRef.current;
    resumingRef.current = true;
    setResumeCountdown(true);
    const quest = dungeonRef.current?.quest;
    if (quest?.turn && Number(quest.ep) > 0) {
      const current = () => mountedRef.current && generation === generationRef.current && runRef.current === run && !run.finished && run.paused && !document.hidden;
      try {
        if (!(await runCountdown(generation, RHYTHM_RESUME_COUNTDOWN_STEPS)) || !current()) return;
        let resumed = false;
        try {
          resumed = await run.audio.resume(current);
        } catch {}
        if (!current()) return;
        if (!resumed) {
          disposeRun();
          setView(v => ({
            ...v,
            status: 'error'
          }));
          return;
        }
        run.paused = false;
        setView(v => ({
          ...v,
          status: 'playing'
        }));
        scheduleTick();
      } finally {
        resumingRef.current = false;
        if (mountedRef.current && generation === generationRef.current) setResumeCountdown(false);
      }
      return;
    }
    const counted = await runCountdown(generation, RHYTHM_RESUME_COUNTDOWN_STEPS);
    resumingRef.current = false;
    if (!mountedRef.current) return;
    setResumeCountdown(false);
    if (!counted || generation !== generationRef.current || runRef.current !== run || run.finished || !run.paused) return;
    const resumed = await run.audio.resume();
    if (!resumed) return;
    run.paused = false;
    setView(v => ({
      ...v,
      status: 'playing'
    }));
    scheduleTick();
  };
  const restart = () => {
    const startBest = runRef.current?.startBest;
    if (startBest) beginRun(startBest);
  };
  const abort = () => {
    ++generationRef.current;
    startLockRef.current = false;
    disposeRun();
    onExit();
  };
  const inputStarts = (inputs, ageMs = 0) => {
    const run = runRef.current;
    if (!run || run.finished || run.paused) return;
    const now = run.audio.songTimeMs() - (Number(ageMs) > 0 ? Number(ageMs) : 0);
    if (Array.isArray(run.inputTimes) && run.inputTimes.length < 20000 && inputs.some(input => !input?.rejudge)) run.inputTimes.push(now);
    run.inputFeedbackState = run.inputFeedbackState || new Map();
    RHYTHM_GESTURE_RUNTIME.setInputAge?.(ageMs);
    const matchAgeMs = rhythmInputMatchAgeFor(ageMs);
    rhythmSetMatchNow(matchAgeMs > (Number(ageMs) || 0) ? run.audio.songTimeMs() - matchAgeMs : null);
    const matchedInputs = rhythmMatchInputBatch(run.notes, inputs, now, settings.judgmentTimingOffsetMs);
    rhythmSetMatchNow(null);
    RHYTHM_GESTURE_RUNTIME.setInputAge?.(0);
    matchedInputs.forEach(({
      input,
      target,
      deltaMs,
      standby
    }) => {
      if (Array.isArray(run.inputTimes) && !input?.rejudge) {
        const log = run.inputLog || (run.inputLog = []);
        if (log.length < 20000) log.push([now, Number(input.subLaneCoordinate), target ? Number(target.index) : -1, rhythmInputRawExtraFor(ageMs)]);
      }
      run.inputFeedbackState.set(input.inputKey, {
        subLane: Math.max(0, Math.min(RHYTHM_SUB_LANE_COUNT - 1, Math.floor(input.subLaneCoordinate))),
        subLaneCoordinate: Number(input.subLaneCoordinate),
        empty: !target || target.type === 'TAP'
      });
      RHYTHM_TOUCH_SPAN_RUNTIME.recordPhysicalTarget(input.inputKey, target);
      if (!target && standby) RHYTHM_INPUT_REC.event('standby', {
        note: standby.index,
        key: input.inputKey,
        sub: input.subLaneCoordinate,
        sky: input.sky
      });
      if (!target && standby) {
        run.standbyPointers.set(input.inputKey, standby.index);
        if (input.captureTarget && input.pointerId !== undefined) {
          try {
            input.captureTarget.setPointerCapture(input.pointerId);
          } catch {}
        }
        return;
      }
      if (target && standby && target.type === 'TAP') {
        RHYTHM_INPUT_REC.event('standby', {
          note: standby.index,
          key: input.inputKey,
          tap: target.index
        });
        run.standbyPointers.set(input.inputKey, standby.index);
        if (input.captureTarget && input.pointerId !== undefined) {
          try {
            input.captureTarget.setPointerCapture(input.pointerId);
          } catch {}
        }
      }
      if (!target) RHYTHM_INPUT_REC.event('empty', {
        key: input.inputKey,
        sub: input.subLaneCoordinate,
        sky: input.sky,
        rejudge: !!input.rejudge
      });
      if (!target) {
        if (!input.rejudge || !RHYTHM_NOTE_SE_RUNTIME.recentNoteSe?.(150)) {
          RHYTHM_PERF.emptyTap();
          RHYTHM_NOTE_SE_RUNTIME.playEmpty();
        }
        if (input.captureTarget && input.pointerId !== undefined) {
          try {
            input.captureTarget.setPointerCapture(input.pointerId);
          } catch {}
        }
        return;
      }
      const judgment = rhythmJudgeTap(deltaMs);
      if (target.type === 'HOLD') {
        const handover = target.releasedAtMs != null;
        RHYTHM_INPUT_REC.event(handover ? 'handover' : 'hold', {
          note: target.index,
          key: input.inputKey,
          j: judgment,
          dt: Math.round(deltaMs),
          sub: input.subLaneCoordinate,
          sky: input.sky
        });
        target.activePointerId = input.inputKey;
        if (handover) {
          target.releasedAtMs = null;
          rhythmFloatingNoteRemove(target);
        } else {
          target.holdJudgment = judgment;
          target.holdDeltaMs = deltaMs;
        }
        run.activePointers.set(input.inputKey, target.index);
        if (input.captureTarget && input.pointerId !== undefined) {
          try {
            input.captureTarget.setPointerCapture(input.pointerId);
          } catch {}
        }
        const side = rhythmFastSlow(deltaMs);
        hudRef.current.set(rhythmNoteIsSky(target) ? {
          skyLast: 'HOLD',
          skyLastPrecise: false,
          skyFastSlow: side || ''
        } : {
          last: 'HOLD',
          lastPrecise: false,
          fastSlow: side || ''
        });
        scheduleJudgmentClear(rhythmNoteIsSky(target));
        return;
      }
      applyJudgment(target, judgment, deltaMs);
    });
  };
  const takeHeldFlick = (inputKey, subLane, subLaneCoordinate) => {
    const run = runRef.current;
    if (!run || run.finished || run.paused) return;
    const heldIndex = run.activePointers.get(inputKey),
      held = heldIndex === undefined ? null : run.notes[heldIndex];
    if (!held || held.done || held.type !== 'HOLD') return;
    const songNow = run.audio.songTimeMs(),
      offset = settings.judgmentTimingOffsetMs;
    if (songNow < Number(held.endTimeMs) + offset - RHYTHM_RELEASE_MAX_MS) return;
    const flick = run.notes.find(n => n && !n.done && n.type === 'FLICK' && n.activePointerId === null && Math.abs(songNow - (Number(n.timeMs) + offset)) <= RHYTHM_INPUT_MATCH_WINDOW_MS && (() => {
      const span = rhythmProjectSubLaneSpan(n.subLane, n.subLaneWidth, 1),
        tol = span.subLaneWidth <= 1 ? RHYTHM_NARROW_TAP_TOLERANCE_SUB_LANES : RHYTHM_TAP_TOLERANCE_SUB_LANES;
      return subLaneCoordinate >= span.subLane - tol && subLaneCoordinate <= span.subLane + span.subLaneWidth + tol;
    })());
    if (!flick) return;
    RHYTHM_INPUT_REC.event('held-flick', {
      note: held.index,
      flick: flick.index,
      key: inputKey
    });
    inputEnds([{
      inputKey
    }]);
    inputStarts([{
      lane: Math.floor(subLane / 2),
      subLaneCoordinate,
      inputKey,
      rejudge: true,
      flickOnly: true
    }]);
  };
  const inputMoves = (inputKey, subLaneCoordinate) => {
    const run = runRef.current,
      state = run?.inputFeedbackState?.get(inputKey);
    if (!state || !Number.isFinite(subLaneCoordinate)) return;
    if (Math.abs(subLaneCoordinate - state.subLaneCoordinate) >= 3) RHYTHM_PERF.touchJump();
    if (Math.abs(subLaneCoordinate - state.subLaneCoordinate) < RHYTHM_TAP_REJUDGE_MOVE_SUBLANES) return;
    const subLane = Math.max(0, Math.min(RHYTHM_SUB_LANE_COUNT - 1, Math.floor(subLaneCoordinate)));
    if (subLane === state.subLane) return;
    state.subLane = subLane;
    state.subLaneCoordinate = subLaneCoordinate;
    if (state.empty) inputStarts([{
      lane: Math.floor(subLane / 2),
      subLaneCoordinate,
      inputKey,
      rejudge: true
    }]);else if (typeof takeHeldFlick === 'function') takeHeldFlick(inputKey, subLane, subLaneCoordinate);
  };
  const standbyFingerFor = (run, noteIndex, exceptKey) => {
    for (const [key, index] of run.standbyPointers) {
      if (index !== noteIndex || key === exceptKey) continue;
      return key;
    }
    return null;
  };
  const inputEnds = inputs => {
    const run = runRef.current;
    if (!run || run.finished || run.paused) return;
    const now = run.audio.songTimeMs();
    inputs.forEach(input => {
      if (Array.isArray(run.inputTimes) && !RHYTHM_TOUCH_SPAN_RUNTIME.isSyntheticTapKey(input.inputKey)) {
        const st = run.inputFeedbackState?.get(input.inputKey),
          rl = run.releaseLog || (run.releaseLog = []);
        if (st && rl.length < 20000) rl.push([now, Number(st.subLaneCoordinate)]);
      }
      run.inputFeedbackState?.delete(input.inputKey);
      run.standbyPointers.delete(input.inputKey);
      const noteIndex = run.activePointers.get(input.inputKey);
      if (noteIndex === undefined) return;
      run.activePointers.delete(input.inputKey);
      const note = run.notes[noteIndex];
      if (!note || note.done) return;
      note.activePointerId = null;
      const holdEndMs = Math.min(Number(note.endTimeMs), rhythmReleaseTargetMs(note)) + settings.judgmentTimingOffsetMs;
      const takeover = standbyFingerFor(run, noteIndex, input.inputKey);
      if (takeover && !note.done && now < holdEndMs - RHYTHM_HOLD_RELEASE_GRACE_MS) {
        RHYTHM_INPUT_REC.event('handover', {
          note: noteIndex,
          key: takeover,
          from: input.inputKey
        });
        note.activePointerId = takeover;
        note.releasedAtMs = null;
        rhythmFloatingNoteRemove(note);
        run.activePointers.set(takeover, noteIndex);
        run.standbyPointers.delete(takeover);
        RHYTHM_GESTURE_RUNTIME.bind(takeover, note, note._rhythmOriginalType || note.type, now, settings.judgmentTimingOffsetMs);
        if (input.releaseTarget && input.pointerId !== undefined) {
          try {
            if (input.releaseTarget.hasPointerCapture?.(input.pointerId)) input.releaseTarget.releasePointerCapture(input.pointerId);
          } catch {}
        }
        return;
      }
      if (now >= holdEndMs - RHYTHM_HOLD_RELEASE_GRACE_MS) {
        const own = rhythmReleaseFallback(note, now, settings.judgmentTimingOffsetMs);
        if (own) applyJudgment(note, own.judgment, own.deltaMs);else applyJudgment(note, note.holdJudgment || 'MISS', note.holdDeltaMs || 0);
      } else {
        note.releasedAtMs = now;
        rhythmFloatingNoteAdd(note);
      }
      if (!note.done && note.releasedAtMs === now) RHYTHM_INPUT_REC.event('float', {
        note: noteIndex,
        key: input.inputKey
      });
      if (input.releaseTarget && input.pointerId !== undefined) {
        try {
          if (input.releaseTarget.hasPointerCapture?.(input.pointerId)) input.releaseTarget.releasePointerCapture(input.pointerId);
        } catch {}
      }
    });
  };
  const inputAreaRect = area => RHYTHM_GESTURE_RUNTIME.areaRect(area) || RHYTHM_VIEW_ROTATION.rectOf(area);
  const inputPoint = (clientX, clientY) => RHYTHM_VIEW_ROTATION.point(clientX, clientY);
  const pressedLanesNow = () => [...(liveTouchSubLanesRef.current || []), ...(runRef.current?.activePointerFeedback?.values() || [])];
  const pressedSkyLanesNow = () => [...(liveTouchSkySubLanesRef.current || []), ...(runRef.current?.activePointerSkyFeedback?.values() || [])];
  const holdTraceRef = useRef({
    g: 0,
    s: 0
  });
  const setPressedLanes = coordinates => {
    const area = playAreaRef.current;
    if (!area) return;
    const glowOpacity = settings.laneGlow === 'NONE' ? '0' : settings.laneGlow === 'LOW' ? '.35' : '1';
    let mask = 0;
    if (coordinates) {
      for (const value of coordinates) {
        const n = Math.max(0, Math.min(RHYTHM_SUB_LANE_COUNT - 1, Math.floor(Number(value))));
        if (Number.isFinite(n)) mask |= 1 << n;
      }
    }
    let nodes = glowNodesRef.current;
    if (!nodes || !nodes.length || !nodes[0].isConnected) {
      nodes = glowNodesRef.current = Array.from(area.querySelectorAll('[data-rhythm-sublane-feedback]'));
      glowNodesRef.lastKey = null;
    }
    const glowKey = `${mask}|${glowOpacity}`;
    if (glowNodesRef.lastKey !== glowKey) {
      glowNodesRef.lastKey = glowKey;
      for (let index = 0; index < nodes.length; index++) {
        const el = nodes[index];
        el._mhGlowWantPressed = (mask >> index & 1) === 1;
        el._mhGlowWantOpacity = glowOpacity;
        rhythmLaneGlowApply(el);
      }
    }
    if (typeof RHYTHM_CANVAS_RENDERER !== 'undefined' && typeof RHYTHM_CANVAS_RENDERER.setSkyPressed === 'function') {
      {
        const skyMask = settings.holdTrace !== false ? holdTraceRef.current.s : 0;
        RHYTHM_CANVAS_RENDERER.setSkyPressed(skyMask ? pressedSkyLanesNow().filter(v => !(skyMask >> Math.floor(Number(v)) & 1)) : pressedSkyLanesNow(), Number(glowOpacity));
      }
      paintIdleSkyPress();
    }
  };
  const paintIdleSkyPress = () => {
    if (!canvasNotes || frameRef.current !== null) return;
    const run = runRef.current;
    if (run && (run.paused || run.finished)) return;
    const travel = measureTravel();
    if (!travel || !travel.ready) return;
    if (!RHYTHM_CANVAS_RENDERER.begin(travel.rect, {
      nowMs: typeof performance !== 'undefined' ? performance.now() : 0,
      effect: settings.effectAmount,
      lightweight: settings.lightweightMode,
      maxDpr: noteCanvasMaxDprRef.current,
      sizeScale: settings.noteSize / 100,
      ...rhythmFxRenderOptions(settings)
    })) return;
    if (RHYTHM_STAGE_CANVAS.on) RHYTHM_STAGE_CANVAS.draw(typeof performance !== 'undefined' ? performance.now() : 0, {
      glow: settings.laneGlow === 'NONE' ? 0 : settings.laneGlow === 'LOW' ? .35 : 1,
      lightweight: settings.lightweightMode === true,
      traceMask: 0,
      idle: true
    });
    RHYTHM_CANVAS_RENDERER.drawHits(travel.hitY);
    RHYTHM_CANVAS_RENDERER.end();
  };
  stageIdleRef.current = paintIdleSkyPress;
  useEffect(() => {
    if (typeof document === 'undefined' || view.status === 'result' || view.status === 'celebrate') return undefined;
    const playing = () => {
      const run = runRef.current;
      return !!run && !run.finished && !run.paused;
    };
    const blockTouch = e => {
      if (!playing()) return;
      const area = playAreaRef.current,
        target = e.target;
      if (area && target && typeof area.contains === 'function' && area.contains(target)) return;
      if (e.type === 'touchstart') RHYTHM_PERF.touchOutside();
      if (target && typeof target.closest === 'function' && target.closest('button,a,input,select,textarea,label,[role="button"]')) return;
      if (e.cancelable) e.preventDefault();
    };
    const blockGesture = e => {
      if (!playing()) return;
      RHYTHM_PERF.touchGesture();
      if (typeof e.preventDefault === 'function') e.preventDefault();
    };
    const nowMs = () => typeof performance !== 'undefined' ? performance.now() : Date.now();
    const inArea = target => {
      const area = playAreaRef.current;
      return !!(area && target && typeof area.contains === 'function' && area.contains(target));
    };
    const endRecovered = entry => {
      const run = runRef.current;
      if (!run) return;
      if (run.activePointerFeedback) run.activePointerFeedback.delete(entry.id);
      if (run.activePointerSkyFeedback) run.activePointerSkyFeedback.delete(entry.id);
      setPressedLanes(pressedLanesNow());
      inputEnds([{
        inputKey: rhythmInputKey('pointer', entry.id),
        releaseTarget: playAreaRef.current,
        pointerId: entry.id
      }]);
    };
    const startRecovered = entry => {
      const run = runRef.current,
        area = playAreaRef.current;
      if (!run || !area) return;
      const rect = inputAreaRect(area),
        p = inputPoint(entry.x, entry.y),
        lane = rhythmLaneAtPoint(p.x, p.y, rect),
        subLaneCoordinate = rhythmSubLaneCoordinateAtPoint(p.x, p.y, rect);
      if (lane === null || subLaneCoordinate === null) {
        RHYTHM_PERF.touchIgnored();
        return;
      }
      run.activePointerFeedback = run.activePointerFeedback || new Map();
      run.activePointerSkyFeedback = run.activePointerSkyFeedback || new Map();
      rhythmSkyGroundFeedback(p.y, rect) ? (run.activePointerFeedback.set(entry.id, subLaneCoordinate), run.activePointerSkyFeedback.delete(entry.id)) : (run.activePointerFeedback.delete(entry.id), run.activePointerSkyFeedback.set(entry.id, subLaneCoordinate));
      setPressedLanes(pressedLanesNow());
      const rawAge = nowMs() - Number(entry.stamp);
      inputStarts([{
        lane,
        subLaneCoordinate,
        inputKey: rhythmInputKey('pointer', entry.id),
        sky: rhythmSkyTouch(p.y, rect),
        subLaneCoordinateAtLine: rhythmSubLaneCoordinateAtLineIfBelow(p.x, p.y, rect),
        pointerId: entry.id
      }], rawAge > 0 && rawAge < 300 ? rawAge : rhythmInputAgeMs(entry.stamp, nowMs()));
      RHYTHM_TOUCH_BRIDGE.route('rec');
      if (entry.upAt != null) endRecovered(entry);
    };
    const sweepTimers = new Set();
    const sweep = () => {
      if (!playing()) return;
      RHYTHM_TOUCH_BRIDGE.sweep(nowMs()).forEach(startRecovered);
    };
    touchSweepRef.current = sweep;
    const onPointerDown = e => {
      if (e.pointerType !== 'touch' || !playing() || !inArea(e.target)) return;
      RHYTHM_TOUCH_BRIDGE.pointerDown(e.pointerId, e.clientX, e.clientY, e.timeStamp, nowMs());
      const id = setTimeout(() => {
        sweepTimers.delete(id);
        sweep();
      }, RHYTHM_TOUCH_BRIDGE_WAIT_MS + 5);
      sweepTimers.add(id);
    };
    const onPointerUp = e => {
      if (e.pointerType !== 'touch') return;
      const entry = RHYTHM_TOUCH_BRIDGE.pointerUp(e.pointerId, nowMs(), e.timeStamp);
      if (entry) endRecovered(entry);
    };
    const onTouchStart = e => {
      if (!playing()) return;
      const now = nowMs();
      RHYTHM_TOUCH_BRIDGE.liveTouches(e.touches?.length || 0);
      const vw = typeof window !== 'undefined' ? Number(window.innerWidth) || 0 : 0,
        vh = typeof window !== 'undefined' ? Number(window.innerHeight) || 0 : 0,
        live = e.touches?.length || 0;
      Array.from(e.changedTouches || []).forEach(t => {
        if (!inArea(t.target) || RHYTHM_TOUCH_BRIDGE.endedBeforeDelivery(t.identifier, e.timeStamp) || RHYTHM_TOUCH_BRIDGE.lateFollow(t.identifier, e.timeStamp)) return;
        RHYTHM_TOUCH_BRIDGE.touchStart(t.identifier, t.clientX, t.clientY, e.timeStamp, now, now - e.timeStamp, {
          edgePx: vw > 0 && vh > 0 ? Math.max(0, Math.min(t.clientX, vw - t.clientX, t.clientY, vh - t.clientY)) : NaN,
          live
        });
      });
      sweep();
    };
    const onTouchCancel = e => {
      if (playing()) RHYTHM_TOUCH_BRIDGE.touchCancel(e.changedTouches?.length || 0);
    };
    const touchTypes = ['touchstart', 'touchmove'],
      gestureTypes = ['gesturestart', 'gesturechange'];
    touchTypes.forEach(type => document.addEventListener(type, blockTouch, {
      passive: false
    }));
    gestureTypes.forEach(type => document.addEventListener(type, blockGesture, {
      passive: false
    }));
    document.addEventListener('pointerdown', onPointerDown, {
      capture: true,
      passive: true
    });
    document.addEventListener('pointerup', onPointerUp, {
      capture: true,
      passive: true
    });
    document.addEventListener('pointercancel', onPointerUp, {
      capture: true,
      passive: true
    });
    document.addEventListener('touchstart', onTouchStart, {
      capture: true,
      passive: true
    });
    document.addEventListener('touchcancel', onTouchCancel, {
      capture: true,
      passive: true
    });
    return () => {
      touchTypes.forEach(type => document.removeEventListener(type, blockTouch, {
        passive: false
      }));
      gestureTypes.forEach(type => document.removeEventListener(type, blockGesture, {
        passive: false
      }));
      document.removeEventListener('pointerdown', onPointerDown, {
        capture: true,
        passive: true
      });
      document.removeEventListener('pointerup', onPointerUp, {
        capture: true,
        passive: true
      });
      document.removeEventListener('pointercancel', onPointerUp, {
        capture: true,
        passive: true
      });
      document.removeEventListener('touchstart', onTouchStart, {
        capture: true,
        passive: true
      });
      document.removeEventListener('touchcancel', onTouchCancel, {
        capture: true,
        passive: true
      });
      sweepTimers.forEach(clearTimeout);
      sweepTimers.clear();
      if (touchSweepRef.current === sweep) touchSweepRef.current = null;
    };
  }, [view.status]);
  const pointerDown = e => {
    if (e.pointerType === 'touch') return;
    e.preventDefault();
    const area = playAreaRef.current;
    if (!area) return;
    const rect = inputAreaRect(area),
      p = inputPoint(e.clientX, e.clientY),
      lane = rhythmLaneAtPoint(p.x, p.y, rect),
      subLaneCoordinate = rhythmSubLaneCoordinateAtPoint(p.x, p.y, rect);
    if (lane === null || subLaneCoordinate === null) return;
    const run = runRef.current;
    if (run) {
      run.activePointerFeedback = run.activePointerFeedback || new Map();
      run.activePointerSkyFeedback = run.activePointerSkyFeedback || new Map();
      if (rhythmSkyGroundFeedback(p.y, rect)) run.activePointerFeedback.set(e.pointerId, subLaneCoordinate);else run.activePointerSkyFeedback.set(e.pointerId, subLaneCoordinate);
      setPressedLanes(pressedLanesNow());
    }
    const originStamp = Number(e.nativeEvent?.__mhOriginStamp);
    if (e.pointerType === 'pen' && !Number.isFinite(originStamp)) RHYTHM_TIMING_DIAG.pen();
    if (Number.isFinite(originStamp)) RHYTHM_TOUCH_BRIDGE.route('syn');
    const perfNow = typeof performance !== 'undefined' ? performance.now() : NaN;
    inputStarts([{
      lane,
      subLaneCoordinate,
      inputKey: rhythmInputKey('pointer', e.pointerId),
      sky: rhythmSkyTouch(p.y, rect),
      subLaneCoordinateAtLine: rhythmSubLaneCoordinateAtLineIfBelow(p.x, p.y, rect),
      captureTarget: e.currentTarget,
      pointerId: e.pointerId
    }], rhythmInputAgeMs(e.timeStamp, perfNow));
  };
  const pointerMove = e => {
    if (e.pointerType === 'touch' && !RHYTHM_TOUCH_BRIDGE.isRecoveredPointer(e.pointerId)) return;
    const run = runRef.current;
    if (!run?.activePointerFeedback?.has(e.pointerId) && !run?.activePointerSkyFeedback?.has(e.pointerId)) return;
    e.preventDefault();
    const area = playAreaRef.current;
    if (!area) return;
    const mp = inputPoint(e.clientX, e.clientY),
      subLaneCoordinate = rhythmSubLaneCoordinateAtPoint(mp.x, mp.y, inputAreaRect(area));
    if (subLaneCoordinate === null) return;
    if (rhythmSkyGroundFeedback(mp.y, inputAreaRect(area))) {
      run.activePointerFeedback.set(e.pointerId, subLaneCoordinate);
      run.activePointerSkyFeedback?.delete(e.pointerId);
    } else {
      run.activePointerFeedback.delete(e.pointerId);
      (run.activePointerSkyFeedback = run.activePointerSkyFeedback || new Map()).set(e.pointerId, subLaneCoordinate);
    }
    setPressedLanes(pressedLanesNow());
    inputMoves(rhythmInputKey('pointer', e.pointerId), subLaneCoordinate);
  };
  const pointerEnd = e => {
    if (e.pointerType === 'touch') return;
    const run = runRef.current;
    if (run?.activePointerFeedback) {
      run.activePointerFeedback.delete(e.pointerId);
      run.activePointerSkyFeedback?.delete(e.pointerId);
      setPressedLanes(pressedLanesNow());
    } else setPressedLanes(pressedLanesNow());
    inputEnds([{
      inputKey: rhythmInputKey('pointer', e.pointerId),
      releaseTarget: e.currentTarget,
      pointerId: e.pointerId
    }]);
  };
  useEffect(() => {
    const area = playAreaRef.current;
    if (!area || view.status === 'result' || view.status === 'celebrate') return;
    const syncTouches = e => {
      if (e.cancelable) e.preventDefault();
      const current = runRef.current;
      if (!current || current.finished || current.paused) return;
      if (e.type === 'touchcancel') RHYTHM_PERF.touchCancel(e.changedTouches?.length || 0);else if (e.type === 'touchstart') RHYTHM_PERF.touchStart(e.touches?.length || 0);
      current.activeTouchInputs = current.activeTouchInputs || new Set();
      RHYTHM_TIMING_DIAG.liveTouches(e.touches?.length || 0);
      if (e.type === 'touchend' || e.type === 'touchcancel') Array.from(e.changedTouches || []).forEach(t => {
        RHYTHM_TOUCH_BRIDGE.forgetTouch(t.identifier, e.timeStamp);
        const key = rhythmInputKey('touch', t.identifier);
        if (current.activeTouchInputs.has(key)) return;
        if (current.droppedNoEnd?.has(key)) {
          current.droppedNoEnd.delete(key);
          return;
        }
        RHYTHM_TOUCH_BRIDGE.endOnly(e.touches?.length || 0);
        RHYTHM_INPUT_REC.event('endOnly', {
          key
        });
      });
      const rect = inputAreaRect(area),
        live = new Set(),
        liveSubLanes = [],
        liveSkySubLanes = [],
        starts = [],
        movedTouchInputs = e.type === 'touchmove' ? new Set(Array.from(e.changedTouches || []).map(touch => rhythmInputKey('touch', touch.identifier))) : null;
      const contacts = Array.from(e.touches || []);
      const changedStarts = e.type === 'touchstart' ? Array.from(e.changedTouches || []) : null;
      if (changedStarts) for (const t of changedStarts) {
        if (!contacts.some(c => c.identifier === t.identifier) && t.target && area.contains(t.target) && !RHYTHM_TOUCH_BRIDGE.endedBeforeDelivery(t.identifier, e.timeStamp)) contacts.push(t);
      }
      contacts.forEach(touch => {
        const inputKey = rhythmInputKey('touch', touch.identifier);
        live.add(inputKey);
        const tp = inputPoint(touch.clientX, touch.clientY),
          lane = rhythmLaneAtPoint(tp.x, tp.y, rect),
          subLaneCoordinate = rhythmSubLaneCoordinateAtPoint(tp.x, tp.y, rect);
        if (subLaneCoordinate !== null && rhythmSkyGroundFeedback(tp.y, rect)) liveSubLanes.push(subLaneCoordinate);else if (subLaneCoordinate !== null) liveSkySubLanes.push(subLaneCoordinate);
        if (current.activeTouchInputs.has(inputKey)) {
          if (current.outsideStartInputs?.has(inputKey) && movedTouchInputs?.has(inputKey) && lane !== null && subLaneCoordinate !== null && subLaneCoordinate >= RHYTHM_OUTSIDE_SLIDE_IN_SUBLANES && subLaneCoordinate <= RHYTHM_SUB_LANE_COUNT - RHYTHM_OUTSIDE_SLIDE_IN_SUBLANES) {
            current.outsideStartInputs.delete(inputKey);
            starts.push({
              lane,
              subLaneCoordinate,
              inputKey,
              sky: rhythmSkyTouch(tp.y, rect),
              subLaneCoordinateAtLine: rhythmSubLaneCoordinateAtLineIfBelow(tp.x, tp.y, rect)
            });
            return;
          }
          if (movedTouchInputs?.has(inputKey) && subLaneCoordinate !== null) inputMoves(inputKey, subLaneCoordinate);
          return;
        }
        current.activeTouchInputs.add(inputKey);
        const ownStart = e.type === 'touchstart' && changedStarts.some(t => t.identifier === touch.identifier);
        if (!ownStart) {
          const nowPerf = typeof performance !== 'undefined' ? performance.now() : Date.now(),
            droppedAt = current.droppedNoEnd?.get(inputKey),
            back = droppedAt !== undefined && nowPerf - droppedAt <= RHYTHM_TOUCH_BACK_MS,
            guarded = back && rhythmTouchPlatform() === 'ios';
          current.droppedNoEnd?.delete(inputKey);
          RHYTHM_TOUCH_BRIDGE.lateStart({
            id: touch.identifier,
            type: e.type,
            stamp: e.timeStamp,
            back,
            guarded
          });
          if (guarded) {
            RHYTHM_INPUT_REC.event('back', {
              key: inputKey
            });
            return;
          }
          if (!back && (e.type !== 'touchstart' || touch.target && area.contains(touch.target))) RHYTHM_TOUCH_BRIDGE.touchStart(touch.identifier, touch.clientX, touch.clientY, e.timeStamp, nowPerf, null, e.type === 'touchstart' ? {
            revealedByStart: true
          } : null);
        }
        const revealedStart = !ownStart;
        if (lane !== null && subLaneCoordinate !== null && !RHYTHM_TOUCH_BRIDGE.isIgnoredTouch(touch.identifier)) RHYTHM_TOUCH_BRIDGE.route(revealedStart ? 'rev' : 'own');
        if (RHYTHM_TOUCH_BRIDGE.isIgnoredTouch(touch.identifier)) return;
        if (lane !== null && subLaneCoordinate !== null) starts.push({
          lane,
          subLaneCoordinate,
          inputKey,
          sky: rhythmSkyTouch(tp.y, rect),
          subLaneCoordinateAtLine: rhythmSubLaneCoordinateAtLineIfBelow(tp.x, tp.y, rect),
          ...(revealedStart ? {
            revealed: true
          } : {})
        });else {
          RHYTHM_PERF.touchIgnored();
          (current.outsideStartInputs = current.outsideStartInputs || new Set()).add(inputKey);
        }
      });
      liveTouchSubLanesRef.current = liveSubLanes;
      liveTouchSkySubLanesRef.current = liveSkySubLanes;
      setPressedLanes(pressedLanesNow());
      const ageMs = rhythmInputAgeMs(e.timeStamp, typeof performance !== 'undefined' ? performance.now() : NaN);
      const revealedStarts = rhythmTouchFixOn('lateStampTypical') ? starts.filter(s => s.revealed) : [];
      if (!revealedStarts.length) {
        if (starts.length) inputStarts(starts, ageMs);
      } else {
        const ownStarts = starts.filter(s => !s.revealed);
        if (ownStarts.length) inputStarts(ownStarts, ageMs);
        RHYTHM_TIMING_DIAG.revealed(true);
        try {
          inputStarts(revealedStarts, rhythmRevealedAgeMs(ageMs));
        } finally {
          RHYTHM_TIMING_DIAG.revealed(false);
        }
      }
      const ended = [];
      Array.from(current.activeTouchInputs).forEach(inputKey => {
        if (live.has(inputKey)) {
          current.missingHeld?.delete(inputKey);
          return;
        }
        const ownEnd = (e.type === 'touchend' || e.type === 'touchcancel') && Array.from(e.changedTouches || []).some(t => rhythmInputKey('touch', t.identifier) === inputKey);
        const heldIndex = current.activePointers.get(inputKey),
          heldNote = heldIndex === undefined ? null : current.notes[heldIndex];
        if (!ownEnd && heldNote && !heldNote.done && heldNote.type === 'HOLD') {
          current.missingHeld = current.missingHeld || new Map();
          if (!current.missingHeld.has(inputKey)) {
            const since = performance.now();
            current.missingHeld.set(inputKey, since);
            RHYTHM_INPUT_REC.event('missing', {
              note: heldNote.index,
              key: inputKey
            });
            setTimeout(() => {
              const run = runRef.current;
              if (run !== current || run.finished || run.missingHeld?.get(inputKey) !== since) return;
              run.missingHeld.delete(inputKey);
              if (!run.activeTouchInputs.has(inputKey)) return;
              run.activeTouchInputs.delete(inputKey);
              run.outsideStartInputs?.delete(inputKey);
              inputEnds([{
                inputKey
              }]);
            }, RHYTHM_MISSING_TOUCH_CONFIRM_MS);
          }
          return;
        }
        if (!ownEnd) {
          current.droppedNoEnd = current.droppedNoEnd || new Map();
          if (current.droppedNoEnd.size > 32) current.droppedNoEnd.clear();
          current.droppedNoEnd.set(inputKey, performance.now());
        } else current.droppedNoEnd?.delete(inputKey);
        current.missingHeld?.delete(inputKey);
        current.activeTouchInputs.delete(inputKey);
        current.outsideStartInputs?.delete(inputKey);
        ended.push({
          inputKey
        });
      });
      if (ended.length) inputEnds(ended);
    };
    RHYTHM_GESTURE_RUNTIME.invalidateAreaRect();
    area.addEventListener('touchstart', syncTouches, {
      passive: false
    });
    area.addEventListener('touchmove', syncTouches, {
      passive: false
    });
    area.addEventListener('touchend', syncTouches, {
      passive: false
    });
    area.addEventListener('touchcancel', syncTouches, {
      passive: false
    });
    return () => {
      area.removeEventListener('touchstart', syncTouches);
      area.removeEventListener('touchmove', syncTouches);
      area.removeEventListener('touchend', syncTouches);
      area.removeEventListener('touchcancel', syncTouches);
      liveTouchSubLanesRef.current = [];
      setPressedLanes([]);
    };
  }, [view.status]);
  if (calibrating && view.status === 'result') {
    const measured = view.result && view.result.calibration ? view.result.calibration : null;
    const label = measured ? `${measured.offsetMs > 0 ? '+' : ''}${measured.offsetMs}ms` : '';
    return React.createElement("main", {
      "data-rhythm-calibration-result": true,
      className: "flex-1 overflow-y-auto bg-slate-950 p-4 text-white",
      style: {
        paddingTop: 'calc(1rem + var(--mh-sa-top))',
        paddingBottom: 'calc(1rem + var(--mh-sa-bottom))'
      }
    }, React.createElement("p", {
      className: "text-center text-xs text-cyan-300"
    }, "モンヒロビート・オプション"), React.createElement("h2", {
      className: "text-center text-lg font-black"
    }, "🎯 タイミング合わせ"), measured ? React.createElement(React.Fragment, null, React.createElement("div", {
      className: "mx-auto mt-4 max-w-sm rounded-2xl border border-amber-300/50 bg-amber-950/30 p-4 text-center"
    }, React.createElement("small", {
      className: "block text-[11px] font-black tracking-[0.2em] text-amber-200"
    }, "あなたのずれ"), React.createElement("b", {
      "data-rhythm-calibration-offset": true,
      className: "mt-1 block text-4xl font-black tabular-nums text-amber-200"
    }, label), React.createElement("p", {
      className: "mt-2 text-[11px] font-bold leading-relaxed text-slate-200"
    }, "数えた", measured.usedCount, "回の平均は ", measured.rawMeanMs > 0 ? '+' : '', measured.rawMeanMs, "ms（ばらつき ±", measured.spreadMs, "ms", measured.droppedCount > 0 ? `／${measured.droppedCount}回は外れ値として除外` : '', "）でした。"), React.createElement("p", {
      className: "mt-1 text-[11px] font-bold leading-relaxed text-slate-300"
    }, measured.rawMeanMs < 0 ? 'ノーツより少し早く叩くくせがあります。' : measured.rawMeanMs > 0 ? 'ノーツより少し遅れて叩くくせがあります。' : 'ほとんどずれていません。', "この値を入れると、いつもどおり叩いたときにちょうど真ん中で取れるようになります。"), !measured.stable && React.createElement("p", {
      "data-rhythm-calibration-unstable": true,
      className: "mt-2 text-[11px] font-black text-rose-300"
    }, "ばらつきが大きめです。もう1度合わせると、より合った値になります。")), React.createElement("div", {
      className: "mx-auto mt-5 grid max-w-sm grid-cols-1 gap-2"
    }, React.createElement("button", {
      "data-rhythm-calibration-apply": true,
      className: "min-h-[52px] rounded-xl bg-amber-400 text-base font-black text-slate-950",
      onClick: () => onApplyCalibration && onApplyCalibration(measured)
    }, "この値（", label, "）にして戻る"), React.createElement("button", {
      "data-rhythm-calibration-retry": true,
      className: "min-h-[48px] rounded-xl bg-fuchsia-700 font-black",
      disabled: startLockRef.current,
      onClick: () => beginRun(runRef.current?.startBest)
    }, "もう1度合わせる"), React.createElement("button", {
      "data-rhythm-calibration-cancel": true,
      className: "min-h-[48px] rounded-xl border border-white/20 bg-slate-800 font-black",
      onClick: abort
    }, "使わずにオプションへ戻る"))) : React.createElement(React.Fragment, null, React.createElement("p", {
      className: "mx-auto mt-5 max-w-sm rounded-2xl border border-rose-300/40 bg-rose-950/30 p-4 text-center text-[12px] font-bold leading-relaxed text-rose-100"
    }, "うまく測れませんでした。ノーツが判定ラインへ来た瞬間に叩いてください（MISSは数えません）。"), React.createElement("div", {
      className: "mx-auto mt-5 grid max-w-sm grid-cols-1 gap-2"
    }, React.createElement("button", {
      "data-rhythm-calibration-retry": true,
      className: "min-h-[52px] rounded-xl bg-fuchsia-700 text-base font-black",
      disabled: startLockRef.current,
      onClick: () => beginRun(runRef.current?.startBest)
    }, "もう1度合わせる"), React.createElement("button", {
      "data-rhythm-calibration-cancel": true,
      className: "min-h-[48px] rounded-xl border border-white/20 bg-slate-800 font-black",
      onClick: abort
    }, "オプションへ戻る"))));
  }
  if (view.status === 'result') {
    const result = view.result,
      rank = rhythmRankForScore(view.score);
    const index = rhythmResultHeroIndex(sideArtUrls, runRef.current?.abilityCounts, runRef.current?.heroSeed);
    const heroArt = index >= 0 ? sideArtUrls[index] : '';
    const rankTier = result.cleared === false ? 0 : {
      MF: 5,
      M: 5,
      SS: 4,
      S: 3,
      A: 2,
      B: 1,
      C: 1
    }[rank] || 0;
    const countOn = !!result.countAnim && !tutorialProp;
    const prevBest = Math.max(0, Number(result.previousBestScore) || 0);
    const crossMs = countOn && result.isNewRecord ? rhythmResultCrossMs(prevBest, view.score) ?? RHYTHM_RESULT_COUNT.janAt : null;
    const titleTier = rhythmCelebrateTierOf(result);
    const RC = RHYTHM_RESULT_COUNT;
    return React.createElement("main", {
      ref: resultRootRef,
      "data-rhythm-result": true,
      "data-mb-ticket": regularSolo ? 'solo' : undefined,
      "data-rank": rank,
      "data-rank-tier": String(rankTier),
      "data-rhythm-count-anim": countOn ? '1' : undefined,
      "data-rhythm-result-tier": titleTier || undefined,
      "data-rhythm-effect": settings.effectAmount,
      "data-rhythm-lightweight": settings.lightweightMode ? 'true' : 'false',
      className: "relative flex min-h-0 flex-1 flex-col overflow-hidden bg-slate-950 text-white [container-type:inline-size] landscape:pl-[var(--mh-sa-left)] landscape:pr-[var(--mh-sa-right)]",
      style: {
        paddingTop: 'var(--mh-sa-top)',
        ...(crossMs !== null ? {
          '--mh-record-badge-delay': `${crossMs}ms`
        } : {}),
        '--mh-count-score-at': `${RC.scoreAt}ms`,
        '--mh-count-jan': `${RC.janAt}ms`,
        '--mh-count-stamp': `${RC.stampAt}ms`,
        '--mh-count-ribbon': `${RC.ribbonAt}ms`,
        '--mh-count-rest': `${RC.restAt}ms`,
        '--mh-count-combo-pop': `${RC.comboAt + RC.comboMs}ms`,
        '--mh-row-ms': `${RC.rowMs}ms`
      }
    }, regularSolo && React.createElement("style", {
      "data-rhythm-solo-result-skin": true
    }, RHYTHM_SOLO_RESULT_CSS), hudArtSrc && React.createElement("div", {
      "data-rhythm-result-backdrop": true,
      "aria-hidden": "true",
      style: {
        backgroundImage: `url("${hudArtSrc}")`
      }
    }), React.createElement("div", {
      "data-rhythm-result-frame": true,
      className: "relative flex min-h-0 flex-1 flex-col [@container(min-width:680px)]:flex-row"
    }, (() => {
      const art = heroArt;
      const runOk = !!quickRunAward && quickRunAward.loops > 0,
        runFailed = !!quickRunAward && quickRunAward.loops === 0 && quickRunAward.cleared === false;
      const beat = result.eventPointAward && result.eventPointAward.amount > 0 ? result.eventPointAward : null;
      const luck = result.luck && (result.luck.draws > 0 || result.luck.points > 0) ? result.luck : null;
      const gains = runOk || runFailed || !!beat || !!luck;
      if (!art && !hudArtSrc && !gains) return null;
      return React.createElement("aside", {
        "data-rhythm-result-hero": true,
        className: "relative hidden w-[22%] max-w-[220px] shrink-0 flex-col items-center justify-center gap-2 p-2 [@container(min-width:680px)]:flex"
      }, (art || hudArtSrc) && React.createElement("div", {
        "aria-hidden": "true",
        className: "relative flex min-h-0 w-full flex-1 items-center justify-center"
      }, art ? React.createElement("img", {
        "data-rhythm-result-hero-art": true,
        src: art,
        alt: "",
        draggable: false,
        decoding: "async",
        className: "relative max-h-full w-full object-contain"
      }) : React.createElement("img", {
        "data-rhythm-result-hero-jacket": true,
        src: hudArtSrc,
        alt: "",
        draggable: false,
        decoding: "async",
        className: "relative aspect-square w-[82%] rounded-2xl border border-white/20 object-cover"
      })), gains && React.createElement("div", {
        "data-rhythm-result-hero-gains": true,
        className: "relative w-full shrink-0 space-y-1.5 text-left"
      }, runOk && React.createElement("div", {
        "data-rhythm-result-hero-gains-run": true,
        className: "rounded-xl border border-fuchsia-400/40 bg-fuchsia-950/60 px-2 py-1.5"
      }, React.createElement("div", {
        className: "flex items-baseline justify-between gap-1"
      }, React.createElement("span", {
        className: "text-[9px] font-black text-fuchsia-200"
      }, "クイック∞周回"), React.createElement("b", {
        className: "text-[15px] font-black leading-none text-white"
      }, "+", quickRunAward.loops, "周")), quickRunAward.eventBoosted && React.createElement("div", {
        className: "mt-0.5 text-[9px] font-black text-amber-200"
      }, quickRunAward.scale > RHYTHM_PLAY_RUN_LOOP_EVENT_SCALE ? `${rhythmLoopCampaignAt(Date.now())?.banner?.emoji || '🎟️'} キャンペーン中 ×` : '🏆 イベント対象曲 ×', quickRunAward.scale), quickRunAward.multiScale > 1 && React.createElement("div", {
        className: "mt-0.5 text-[9px] font-black text-cyan-200"
      }, "👥 対戦ボーナス ×", quickRunAward.multiScale), React.createElement("div", {
        className: "mt-0.5 text-[9px] font-black text-slate-300"
      }, quickRunAward.fromLoop, "周目 → ", quickRunAward.toLoop, "周目"), React.createElement("div", {
        className: "mt-0.5 flex flex-wrap gap-x-2 text-[9px] font-bold text-slate-300"
      }, React.createElement("span", null, "経験値 ", React.createElement("b", {
        className: "text-cyan-300"
      }, "+", Number(quickRunAward.xp || 0).toLocaleString())), React.createElement("span", null, "ダイヤ ", React.createElement("b", {
        className: "text-amber-300"
      }, "+", Number(quickRunAward.gold || 0).toLocaleString())), quickRunAward.bond > 0 && React.createElement("span", null, "絆 ", React.createElement("b", {
        className: "text-pink-300"
      }, "+", Number(quickRunAward.bond).toLocaleString())), quickRunAward.psyche > 0 && React.createElement("span", null, "🌈 ", React.createElement("b", {
        className: "text-fuchsia-200"
      }, "+", Number(quickRunAward.psyche).toLocaleString())), quickRunAward.shard > 0 && React.createElement("span", null, "🎖️ ", React.createElement("b", {
        className: "text-amber-200"
      }, "+", Number(quickRunAward.shard).toLocaleString())))), runFailed && React.createElement("div", {
        "data-rhythm-result-hero-gains-run-failed": true,
        className: "rounded-xl border border-rose-400/50 bg-rose-950/60 px-2 py-1.5"
      }, React.createElement("div", {
        className: "flex items-baseline justify-between gap-1"
      }, React.createElement("span", {
        className: "text-[9px] font-black text-rose-200"
      }, "クイック∞周回"), React.createElement("b", {
        className: "text-[15px] font-black leading-none text-rose-200"
      }, "+0周")), React.createElement("p", {
        className: "mt-0.5 text-[9px] font-bold leading-snug text-rose-100"
      }, "ライフが0になったので周回クリアになりません（クリアなら +", Number(quickRunAward.baseLoops || 0), "周）")), beat && React.createElement("div", {
        "data-rhythm-result-hero-gains-beat": true,
        className: "flex items-baseline justify-between gap-1 rounded-xl border border-violet-400/50 bg-violet-950/60 px-2 py-1.5"
      }, React.createElement("span", {
        className: "whitespace-nowrap text-[9px] font-black text-violet-200"
      }, "🎟️ ビートP", beat.target ? ' ×1.5' : '', beat.lengthBonusPercent > 0 && React.createElement("span", {
        "data-rhythm-result-hero-gains-beat-length": true,
        className: "block text-sky-200"
      }, "長さ+", beat.lengthBonusPercent, "%"), beat.multiScale > 1 && React.createElement("span", {
        className: "block text-cyan-200"
      }, "👥 対戦 ×", beat.multiScale)), React.createElement("b", {
        className: "text-[15px] font-black leading-none text-white"
      }, "+", beat.amount.toLocaleString(), "P")), luck && React.createElement("div", {
        "data-rhythm-result-hero-gains-luck": true,
        className: "flex items-baseline justify-between gap-1 rounded-xl border border-lime-300/50 bg-lime-950/50 px-2 py-1.5"
      }, React.createElement("span", {
        className: "text-[9px] font-black text-lime-200"
      }, "🍀 ラッキー"), React.createElement("b", {
        className: "text-[13px] font-black leading-none tabular-nums text-white"
      }, Number(luck.points).toLocaleString(), "pt"))));
    })(), React.createElement("div", {
      "data-rhythm-result-body": true,
      className: "relative flex min-h-0 min-w-0 flex-1 flex-col"
    }, React.createElement("div", {
      "data-rhythm-result-scroll": true,
      className: "min-h-0 flex-1 overflow-y-auto px-4 pb-3 pt-3"
    }, React.createElement("div", {
      "data-rhythm-result-summary": true,
      className: "[@container(min-width:680px)]:grid [@container(min-width:680px)]:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)] [@container(min-width:680px)]:items-start [@container(min-width:680px)]:gap-2"
    }, React.createElement("div", {
      "data-rhythm-result-summary-main": true,
      className: "[@container(min-width:680px)]:contents"
    }, React.createElement("section", {
      "data-rhythm-result-song": true,
      className: "flex items-center gap-2.5 rounded-2xl border border-white/15 bg-slate-900/85 p-2.5 [@container(min-width:680px)]:col-span-2"
    }, hudArtSrc && React.createElement("img", {
      "data-rhythm-result-jacket": true,
      src: hudArtSrc,
      alt: "",
      draggable: false,
      decoding: "async",
      className: "h-16 w-16 shrink-0 rounded-xl border border-white/20 object-cover"
    }), React.createElement("div", {
      className: "min-w-0 flex-1"
    }, React.createElement("b", {
      "data-rhythm-result-song-name": true,
      className: "line-clamp-2 block text-base font-black leading-tight [word-break:auto-phrase]"
    }, React.createElement(RhythmSongName, {
      song: song
    })), React.createElement("div", {
      "data-rhythm-result-level-row": true,
      className: "mt-0.5 flex flex-wrap items-baseline gap-x-1.5 text-[11px]"
    }, React.createElement("b", {
      "data-rhythm-difficulty-name": true,
      className: `font-black ${rhythmDifficultyTextColor(difficulty.id)}`
    }, difficulty.id), Number.isFinite(Number(chart.level)) && React.createElement("span", {
      "data-rhythm-result-level": true,
      className: "font-black tabular-nums text-slate-300"
    }, "Lv.", chart.level), Number(difficulty.maxScore) > 0 && React.createElement("span", {
      "data-rhythm-result-achievement": true,
      className: "whitespace-nowrap font-black tabular-nums text-amber-200"
    }, "満点の", Math.min(100, Math.floor(view.score / Number(difficulty.maxScore) * 100)), "%")), !tutorialProp && (() => {
      const max = Number(difficulty.maxScore) > 0 ? Number(difficulty.maxScore) : 1000000;
      const asc = RHYTHM_RANKS.filter(item => item.min > 0 && item.min <= max).slice().reverse();
      const marks = asc.slice(-5);
      if (!marks.length) return null;
      const lowIndex = asc.indexOf(marks[0]) - 1;
      const low = lowIndex >= 0 ? asc[lowIndex].min : 0;
      const span = Math.max(1, max - low);
      const at = value => Math.max(0, Math.min(100, (value - low) / span * 100));
      return React.createElement("div", {
        "data-rhythm-result-gauge": true,
        className: "mt-1.5 pr-1.5"
      }, React.createElement("div", {
        className: "relative h-2 rounded-full bg-slate-800"
      }, React.createElement("i", {
        "data-rhythm-result-gauge-fill": true,
        className: "absolute inset-y-0 left-0 block rounded-full",
        style: {
          width: `${at(view.score).toFixed(1)}%`
        }
      }), marks.map(item => React.createElement("i", {
        key: item.id,
        className: "absolute top-1/2 block h-3 w-px -translate-y-1/2 bg-white/60",
        style: {
          left: `${at(item.min).toFixed(1)}%`
        }
      }))), React.createElement("div", {
        className: "relative mt-0.5 h-3 text-[9px] font-black leading-none"
      }, marks.map(item => {
        const reached = view.score >= item.min;
        return React.createElement("span", {
          key: item.id,
          "data-rhythm-result-gauge-mark": item.id,
          "data-reached": reached ? '1' : '0',
          className: `absolute -translate-x-1/2 ${reached ? RHYTHM_RANK_COLORS[item.id] || 'text-white' : 'text-slate-600'}`,
          style: {
            left: `${at(item.min).toFixed(1)}%`
          }
        }, item.id);
      })));
    })()), !tutorialProp && React.createElement("div", {
      "data-rhythm-result-rank": true,
      "data-rank-tier": String(rankTier),
      className: `relative flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-full border-4 border-current text-[38px] font-black italic ${RHYTHM_RANK_COLORS[rank]}`
    }, rank, countOn && React.createElement("i", {
      "data-rhythm-result-rank-ring": true,
      "aria-hidden": "true"
    }), titleTier && React.createElement("b", {
      "data-rhythm-result-title-ribbon": true,
      "data-tier": titleTier
    }, titleTier === 'am' ? 'ALL MARVELOUS' : titleTier === 'ae' ? 'ALL EXCELLENT' : 'FULL COMBO'))), (result.assist || result.mirror) && React.createElement("div", {
      "data-rhythm-result-play-mode": true,
      className: "mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] font-black [@container(min-width:680px)]:col-start-1 [@container(min-width:680px)]:mt-0"
    }, result.assist && React.createElement("span", {
      className: "rounded-full border border-emerald-300/60 bg-emerald-500/15 px-2 py-0.5 text-emerald-100"
    }, "🛟 アシストモード（スコア8割・記録には残りません", Number(result.assistGuarded) > 0 ? `・ガード${Number(result.assistGuarded)}回` : '', "）"), result.mirror && React.createElement("span", {
      className: "rounded-full border border-sky-300/60 bg-sky-500/15 px-2 py-0.5 text-sky-100"
    }, "↔ ミラー譜面")), React.createElement("section", {
      "data-rhythm-result-score-card": true,
      "data-new-record": result.isNewRecord ? '1' : '0',
      "data-record-wait": crossMs !== null ? '1' : undefined,
      "data-count-prev": countOn ? prevBest : undefined,
      "data-count-score": countOn ? view.score : undefined,
      className: "mt-2 min-w-0 rounded-2xl border border-white/10 bg-slate-900/85 px-3 py-2 [@container(min-width:680px)]:col-start-1 [@container(min-width:680px)]:mt-0"
    }, React.createElement("div", {
      className: "flex items-center gap-2"
    }, heroArt && React.createElement("div", {
      "data-rhythm-result-hero-portrait": true,
      "aria-hidden": "true",
      className: "-my-1 w-[34%] max-w-[150px] shrink-0 [@container(min-width:680px)]:hidden"
    }, React.createElement("img", {
      "data-rhythm-result-hero-art": true,
      src: heroArt,
      alt: "",
      draggable: false,
      decoding: "async",
      className: "max-h-[140px] w-full object-contain"
    })), React.createElement("div", {
      className: "min-w-0 flex-1"
    }, React.createElement("div", {
      className: "flex flex-wrap items-center gap-1.5"
    }, React.createElement("small", {
      className: "text-[11px] font-black italic tracking-[.25em] text-slate-300"
    }, "SCORE"), result.isNewRecord && React.createElement("b", {
      "data-rhythm-new-record": true,
      style: {
        '--mh-record-badge-delay': crossMs !== null ? `${crossMs}ms` : '.15s'
      },
      className: "whitespace-nowrap rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-black leading-none text-slate-950"
    }, "✨ NEW RECORD"), result.isNewRecord && Number(result.previousBestScore) > 0 && view.score > result.previousBestScore && React.createElement("b", {
      "data-rhythm-record-gain": true,
      className: "whitespace-nowrap rounded-full border border-lime-300/70 bg-lime-400/15 px-2 py-0.5 text-[10px] font-black leading-none tabular-nums text-lime-200"
    }, "+", (view.score - result.previousBestScore).toLocaleString())), React.createElement("div", {
      className: "[container-type:inline-size] [--mh-result-score-max:42px] [@container(min-width:680px)]:[--mh-result-score-max:38px]"
    }, React.createElement("div", {
      className: "relative"
    }, countOn && React.createElement("i", {
      "data-rhythm-result-jan": true,
      "aria-hidden": "true"
    }), React.createElement("div", _extends({
      "data-rhythm-result-score": true
    }, countOn ? {
      'data-count-to': view.score,
      'data-count-at': RC.scoreAt,
      'data-count-ms': RC.scoreMs
    } : {}, {
      className: "font-black leading-none tabular-nums",
      style: {
        fontSize: `min(var(--mh-result-score-max), ${rhythmScoreFitSize(Math.max(Number(view.score) || 0, Number(result.score) || 0).toLocaleString(), 42, 22)})`
      }
    }), view.score.toLocaleString()))), result.isNewRecord && Number(result.previousBestScore) > 0 && React.createElement("small", {
      "data-rhythm-record-prev": true,
      className: "mt-0.5 block text-[10px] font-bold tabular-nums text-amber-200/90"
    }, "前回のベスト ", Number(result.previousBestScore).toLocaleString()), tutorialProp && React.createElement("p", {
      "data-rhythm-result-practice": true,
      className: "mt-1.5 rounded-xl border-2 border-cyan-300/50 bg-cyan-950/40 px-2 py-1.5 text-[12px] font-black leading-snug text-cyan-100",
      style: JA_WRAP_STYLE
    }, jaWrap('おつかれさま！本番の曲で遊んでみよう'), React.createElement("small", {
      className: "mt-0.5 block text-[9px] font-bold text-cyan-200/80",
      style: JA_WRAP_STYLE
    }, jaWrap('練習のスコアは記録に残りません'))), !tutorialProp && (() => {
      const failed = result.cleared === false;
      return React.createElement("div", {
        "data-rhythm-result-clear": true,
        "data-cleared": failed ? 'false' : 'true',
        className: "mt-1.5 flex items-center gap-2 rounded-xl border-2 px-2 py-1"
      }, React.createElement("b", {
        className: "shrink-0 text-lg font-black leading-none"
      }, failed ? 'FAILED' : 'CLEAR'), React.createElement("small", {
        className: "min-w-0 break-keep text-[9px] font-black leading-snug"
      }, failed ? React.createElement(React.Fragment, null, "ライフが0に", React.createElement("wbr", null), "なったまま", React.createElement("wbr", null), "曲が", React.createElement("wbr", null), "終わりました", React.createElement("wbr", null), "（DOWN）") : React.createElement(React.Fragment, null, "ライフを", React.createElement("wbr", null), "残して", React.createElement("wbr", null), "最後まで", React.createElement("wbr", null), "演奏しました")));
    })())), !tutorialProp && dungeon && !dungeon.quest && typeof dungeon.resultInfo === 'function' && typeof RhythmDungeonResultScore === 'function' && React.createElement(RhythmDungeonResultScore, {
      info: (() => {
        try {
          return dungeon.resultInfo(result);
        } catch {
          return null;
        }
      })(),
      healedInPlay: runRef.current && runRef.current.dgHealed || 0
    }), !tutorialProp && !(dungeon && !dungeon.quest) && !(result.isNewRecord && Number(result.bestScore) === Number(result.score)) && React.createElement("div", {
      className: "mt-1 flex items-baseline justify-between gap-2 border-t border-white/10 pt-1 text-[11px] font-black"
    }, React.createElement("span", {
      className: "tracking-wider text-slate-400"
    }, "BEST SCORE"), React.createElement("b", {
      "data-rhythm-result-best": true,
      className: "tabular-nums text-slate-100"
    }, result.bestScore.toLocaleString())), !tutorialProp && (() => {
      const nextId = rhythmNextRankId(view.score, difficulty.maxScore);
      const next = nextId ? RHYTHM_RANKS.find(item => item.id === nextId) : null;
      if (!next) return null;
      const need = next.min - view.score;
      if (!(need > 0)) return null;
      return React.createElement("p", {
        "data-rhythm-next-rank": nextId,
        className: "mt-0.5 text-[11px] font-black tabular-nums text-slate-300"
      }, "次のランク ", React.createElement("b", {
        className: RHYTHM_RANK_COLORS[nextId] || 'text-white'
      }, nextId), " まで あと ", need.toLocaleString());
    })(), (() => {
      const prev = prevBest;
      if (!(prev > 0) || result.assist) return null;
      const diff = view.score - prev;
      const max = Math.max(view.score, prev) * 1.004;
      return React.createElement("div", {
        "data-rhythm-result-vs-best": true,
        "data-prev": prev,
        "data-score": view.score,
        "data-max": max,
        className: "mt-1"
      }, React.createElement("div", {
        "data-rhythm-result-vs-best-gauge": true,
        "aria-hidden": "true",
        className: "relative mt-2.5 h-1.5 rounded-full bg-slate-800"
      }, React.createElement("i", {
        "data-rhythm-result-vs-best-fill": true,
        className: "absolute inset-0 block rounded-full",
        style: {
          transform: `scaleX(${Math.min(1, view.score / max).toFixed(4)})`
        }
      }), React.createElement("i", {
        "data-rhythm-result-vs-best-mark": true,
        className: "absolute -top-1 -bottom-1 block w-0.5",
        style: {
          left: `${(prev / max * 100).toFixed(2)}%`
        }
      }, React.createElement("small", {
        className: "absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap text-[8px] font-black not-italic leading-none"
      }, "BEST"))), React.createElement("p", {
        "data-rhythm-best-diff": true,
        "data-reached": diff >= 0 ? '1' : '0',
        className: `mt-1 text-[11px] font-black tabular-nums ${diff > 0 ? 'text-emerald-300' : diff === 0 ? 'text-slate-400' : 'text-rose-300'}`
      }, rhythmBestDiffText(view.score, prev)));
    })())), React.createElement("div", {
      "data-rhythm-result-summary-judgments": true,
      className: "mt-2 min-w-0 [@container(min-width:680px)]:col-start-2 [@container(min-width:680px)]:row-start-2 [@container(min-width:680px)]:row-span-2 [@container(min-width:680px)]:mt-0"
    }, (() => {
      const total = RHYTHM_JUDGMENT_IDS.reduce((sum, id) => sum + (Number(view.counts[id]) || 0), 0);
      if (!(total > 0)) return null;
      return React.createElement("div", {
        "data-rhythm-result-ratio": true,
        "aria-hidden": "true",
        className: "mb-1.5 flex h-2 w-full overflow-hidden rounded-full bg-slate-800"
      }, RHYTHM_JUDGMENT_IDS.map(id => {
        const count = Number(view.counts[id]) || 0;
        return count > 0 ? React.createElement("i", {
          key: id,
          "data-rhythm-result-ratio-part": id,
          className: "block h-full",
          style: {
            width: `${(count / total * 100).toFixed(2)}%`,
            background: rhythmJudgmentColor(id)
          }
        }) : null;
      }));
    })(), React.createElement("section", {
      "data-rhythm-result-judgments": true,
      className: "flex items-stretch gap-2"
    }, React.createElement("dl", {
      "data-rhythm-result-judgment-table": true,
      className: "grid min-w-0 flex-1 grid-cols-[1fr_auto] gap-x-2 gap-y-0.5 rounded-2xl border border-white/10 bg-slate-900/85 px-3 py-2 text-[15px] italic max-[359px]:gap-y-0 max-[359px]:py-1.5 max-[359px]:text-[13px]"
    }, RHYTHM_JUDGMENT_IDS.map(id => React.createElement(React.Fragment, {
      key: id
    }, id === 'MARVELOUS' && React.createElement(React.Fragment, {
      key: "precise"
    }, React.createElement("dt", {
      "data-rhythm-result-precise-label": true,
      "data-rhythm-judgment-row": "JUST",
      style: {
        '--mh-row-d': `${RC.rowAt}ms`
      }
    }, "JUST MARVELOUS"), React.createElement("dd", _extends({
      "data-rhythm-result-precise": true,
      "data-rhythm-judgment-row": "JUST",
      className: "text-right font-mono",
      style: {
        '--mh-row-d': `${RC.rowAt}ms`
      }
    }, countOn ? {
      'data-count-to': Number(view.precise) || 0,
      'data-count-at': RC.rowAt,
      'data-count-ms': RC.rowMs,
      'data-count-plain': '1'
    } : {}), Number(view.precise) || 0)), (() => {
      const at = RC.rowAt + (RHYTHM_JUDGMENT_IDS.indexOf(id) + 1) * RC.rowStep;
      return React.createElement(React.Fragment, null, React.createElement("dt", {
        "data-rhythm-judgment-row": id,
        style: {
          '--mh-row-d': `${at}ms`
        }
      }, id), React.createElement("dd", _extends({
        "data-rhythm-judgment-row": id,
        className: "text-right font-mono",
        style: {
          '--mh-row-d': `${at}ms`
        }
      }, countOn ? {
        'data-count-to': Number(view.counts[id]) || 0,
        'data-count-at': at,
        'data-count-ms': RC.rowMs,
        'data-count-plain': '1'
      } : {}), view.counts[id]));
    })()))), React.createElement("div", {
      "data-rhythm-result-combo": true,
      className: "flex w-[34%] shrink-0 flex-col items-center justify-center rounded-2xl border border-white/10 bg-slate-900/85 px-2 py-2 text-center [@container(min-width:680px)]:w-[31%]"
    }, React.createElement("small", {
      className: `whitespace-nowrap text-[10px] font-black tracking-[.2em] max-[359px]:tracking-[.06em] ${rhythmComboTextColor(view.maxCombo)}`
    }, "MAX COMBO"), React.createElement("b", _extends({
      "data-rhythm-max-combo": true,
      className: `block text-[34px] font-black leading-tight tabular-nums max-[359px]:text-[28px] ${rhythmComboTextColor(view.maxCombo)}`
    }, countOn ? {
      'data-count-to': Number(view.maxCombo) || 0,
      'data-count-at': RC.comboAt,
      'data-count-ms': RC.comboMs,
      'data-count-plain': '1'
    } : {}), view.maxCombo), view.result?.scoreVersion === 2 && (() => {
      const tk = view.result.tickShown || {
        just: view.result.tickJust,
        total: view.result.tickTotal,
        miss: view.result.tickMiss
      };
      return React.createElement("small", {
        "data-rhythm-result-ticks": true,
        className: "mt-0.5 block text-[10px] font-bold leading-tight text-slate-300"
      }, "刻み ", React.createElement("b", {
        className: "tabular-nums text-white"
      }, tk.just), "/", tk.total, tk.miss > 0 ? React.createElement("span", {
        className: "inline-block whitespace-nowrap text-rose-300"
      }, "(MISS ", tk.miss, ")") : null, React.createElement("span", {
        className: "block text-left text-[9px] font-bold text-slate-400",
        style: JA_WRAP_STYLE
      }, jaWrap('ホールド・スライドの刻みもコンボに数えます')));
    })(), React.createElement("div", {
      className: "mt-1.5 grid w-full grid-cols-2 gap-1 text-[10px] font-black"
    }, React.createElement("span", {
      "data-rhythm-result-fast": true,
      className: "rounded-lg bg-cyan-500/15 py-1 text-cyan-200"
    }, "FAST", React.createElement("b", {
      className: "block text-sm tabular-nums text-white"
    }, view.fast)), React.createElement("span", {
      "data-rhythm-result-slow": true,
      className: "rounded-lg bg-fuchsia-500/15 py-1 text-fuchsia-200"
    }, "SLOW", React.createElement("b", {
      className: "block text-sm tabular-nums text-white"
    }, view.slow))))), (() => {
      const fast = Number(view.fastLow) || 0,
        slow = Number(view.slowLow) || 0;
      if (calibrating || fast + slow < 12) return null;
      const early = fast >= slow * 2,
        late = slow >= fast * 2;
      if (!early && !late) return null;
      return React.createElement("p", {
        "data-rhythm-timing-tendency": true,
        className: `mt-2 rounded-xl border px-3 py-2 text-[10px] font-bold leading-relaxed ${early ? 'border-cyan-400/30 bg-cyan-950/30 text-cyan-100' : 'border-fuchsia-400/30 bg-fuchsia-950/30 text-fuchsia-100'}`
      }, React.createElement("span", {
        style: JA_WRAP_STYLE
      }, jaWrap(`${early ? 'FASTが多めでした。少し早く叩くくせがあるようです。' : 'SLOWが多めでした。少し遅れて叩くくせがあるようです。'}気になるときは、オプションの「タイミング調整」→「🎯 実際の画面で合わせる」で合わせられます。`)));
    })())), React.createElement(PlayerRankGain, {
      kind: "beat",
      award: beatRankAward,
      hold: resultCountRunning,
      onFull: onRankBarFull,
      onDone: onRankBarDone,
      onStart: onRankBarStart,
      next: beatRankAward ? `ランク${playerRankInfo(beatRankAward.xp).rank + 1}で ${beatRankRewardText(playerRankInfo(beatRankAward.xp).rank + 1)}` : ''
    }), (result.fullCombo || result.allExcellent || result.allMarvelous) && React.createElement("div", {
      "data-rhythm-result-celebrate": true,
      className: "my-3 text-center"
    }, React.createElement("b", {
      className: "block text-3xl font-black leading-tight"
    }, result.allMarvelous ? 'ALL MARVELOUS!!' : result.allExcellent ? 'ALL EXCELLENT!!' : 'FULL COMBO!'), React.createElement("small", {
      className: "mt-1 block text-[10px] font-black text-amber-200"
    }, result.allMarvelous ? '全てMARVELOUS。文句なしの完璧です' : result.allExcellent ? '全てEXCELLENT以上。ほぼ完璧です' : '1度もコンボを切らずに完走しました')), React.createElement("div", {
      className: "my-3 flex flex-wrap justify-center gap-2 text-xs font-black text-slate-300"
    }, result.fullCombo && React.createElement("span", null, "FULL COMBO"), result.allExcellent && React.createElement("span", null, "ALL EXCELLENT"), result.allMarvelous && React.createElement("span", null, "ALL MARVELOUS")), quickRunAward && quickRunAward.loops === 0 && quickRunAward.cleared === false && React.createElement("div", {
      "data-rhythm-result-quick-run-failed": true,
      className: "my-3 rounded-2xl border border-rose-400/50 bg-rose-950/30 p-3 text-left [@container(min-width:680px)]:hidden"
    }, React.createElement("div", {
      className: "flex items-baseline justify-between gap-2"
    }, React.createElement("span", {
      className: "text-[10px] font-black tracking-wider text-rose-200"
    }, "クイック∞周回"), React.createElement("b", {
      className: "text-lg font-black leading-none text-rose-200"
    }, "+0周")), React.createElement("p", {
      className: "mt-1 text-[10px] font-bold leading-relaxed text-rose-100"
    }, "ライフが0になったので、周回クリアにはなりません（クリアしていれば +", Number(quickRunAward.baseLoops || 0), "周でした）。経験値・ダイヤ・絆・虹のプシュケーも入りません。"), React.createElement("p", {
      className: "mt-1 text-[9px] font-bold leading-relaxed text-slate-400"
    }, "裏の周回は止まっていたぶんを取り戻しながら、そのまま続きます。")), quickRunAward && quickRunAward.loops > 0 && React.createElement("div", {
      "data-rhythm-result-quick-run": true,
      className: "my-3 rounded-2xl border border-fuchsia-400/40 bg-fuchsia-950/30 p-3 text-left [@container(min-width:680px)]:hidden"
    }, React.createElement("div", {
      className: "flex items-baseline justify-between gap-2"
    }, React.createElement("span", {
      className: "text-[10px] font-black tracking-wider text-fuchsia-200"
    }, "クイック∞周回"), React.createElement("b", {
      className: "text-lg font-black leading-none text-white"
    }, "+", quickRunAward.loops, "周")), quickRunAward.eventBoosted && React.createElement("div", {
      "data-rhythm-result-quick-run-event": true,
      className: "mt-1.5 rounded-xl border border-amber-300/50 bg-amber-950/40 px-2 py-1 text-[10px] font-black text-amber-200"
    }, quickRunAward.scale > RHYTHM_PLAY_RUN_LOOP_EVENT_SCALE ? `${rhythmLoopCampaignAt(Date.now())?.banner?.emoji || '🎟️'} キャンペーン中 ×` : '🏆 イベント対象曲 ×', quickRunAward.scale, "（ふだんの曲は ×", RHYTHM_PLAY_RUN_LOOP_SCALE, "）"), quickRunAward.multiScale > 1 && React.createElement("div", {
      "data-rhythm-result-quick-run-multi": true,
      className: "mt-1.5 rounded-xl border border-cyan-300/50 bg-cyan-950/40 px-2 py-1 text-[10px] font-black text-cyan-200"
    }, "👥 みんなで対戦のボーナス(人数・連続) ×", quickRunAward.multiScale), React.createElement("div", {
      className: "mt-1 text-[11px] font-black text-slate-200"
    }, quickRunAward.fromLoop, "周目 ", React.createElement("span", {
      className: "text-slate-500"
    }, "→"), " ", quickRunAward.toLoop, "周目"), React.createElement("div", {
      className: "mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] font-bold text-slate-300"
    }, React.createElement("span", null, "経験値 ", React.createElement("b", {
      className: "text-cyan-300"
    }, "+", Number(quickRunAward.xp || 0).toLocaleString())), React.createElement("span", null, "ダイヤ ", React.createElement("b", {
      className: "text-amber-300"
    }, "+", Number(quickRunAward.gold || 0).toLocaleString())), quickRunAward.bond > 0 && React.createElement("span", null, "絆 ", React.createElement("b", {
      className: "text-pink-300"
    }, "+", Number(quickRunAward.bond).toLocaleString())), quickRunAward.psyche > 0 && React.createElement("span", null, "🌈 ", React.createElement("b", {
      className: "text-fuchsia-200"
    }, "+", Number(quickRunAward.psyche).toLocaleString())), quickRunAward.shard > 0 && React.createElement("span", null, "🎖️ ", React.createElement("b", {
      className: "text-amber-200"
    }, "+", Number(quickRunAward.shard).toLocaleString())))), (() => {
      if (tutorial || calibrating || debugPlay || multi || index < 0 || !monsters[index]) return null;
      if (partnerLineRef.current === null) partnerLineRef.current = typeof rhythmSoloPartnerLine === 'function' ? rhythmSoloPartnerLine({
        masu: monsters[index],
        song,
        diffId: difficulty?.id,
        score: view.score,
        fullCombo: !!result.fullCombo,
        cleared: result.cleared !== false,
        who: breederName
      }) : '';
      const line = partnerLineRef.current;
      if (!line) return null;
      return React.createElement("div", {
        "data-rhythm-result-partner-line": true,
        className: "mx-auto my-2 flex max-w-sm items-center gap-2 rounded-2xl border border-sky-300/40 bg-sky-950/40 px-3 py-2"
      }, heroArt && React.createElement("img", {
        src: heroArt,
        alt: "",
        "aria-hidden": "true",
        className: "h-12 w-12 shrink-0 object-contain"
      }), React.createElement("div", {
        className: "min-w-0 flex-1"
      }, React.createElement("small", {
        className: "block truncate text-[10px] font-black text-sky-200"
      }, monsters[index].name), React.createElement("p", {
        style: JA_WRAP_STYLE,
        className: "text-[12px] font-bold leading-snug text-white"
      }, jaWrap(line))));
    })(), (() => {
      if (tutorial || calibrating || debugPlay || multi || result.assist || result.cleared === false) return null;
      const before = runRef.current?.startBest;
      if (before && before.clear === true) return null;
      const openedIds = RHYTHM_SELECTABLE_DIFFICULTY_IDS.filter(id => rhythmDifficultyUnlockRequirement(id, song.songId) === difficulty.id && rhythmChartPlayable(song, id) && !rhythmBeatRankPassOpens(id));
      if (!openedIds.length) return null;
      const opened = openedIds.join('・');
      return React.createElement("div", {
        "data-rhythm-result-unlock": openedIds.join(','),
        className: "mx-auto my-3 max-w-xs rounded-2xl border-2 border-amber-300/70 bg-amber-500/15 px-3 py-2 text-center"
      }, React.createElement("b", {
        className: "block text-base font-black text-amber-100"
      }, "🔓 ", opened, " が解放されました！"), React.createElement("small", {
        className: "mt-0.5 block text-[10px] font-bold text-amber-200/90"
      }, "この曲の ", openedIds.map(id => `${id}（Lv.${song.difficulties[id].level}）`).join('・'), " を曲選びで選べます"));
    })(), result.luck && (result.luck.draws > 0 || result.luck.points > 0) && React.createElement("div", {
      "data-rhythm-result-luck": true,
      className: "mx-auto my-2 max-w-xs rounded-2xl border border-lime-300/50 bg-lime-950/30 px-3 py-2 text-center [@container(min-width:680px)]:hidden"
    }, React.createElement("small", {
      className: "block text-[10px] font-black tracking-wider text-lime-200"
    }, "🍀 ラッキーラッシュ"), React.createElement("b", {
      className: "mt-0.5 block text-lg font-black tabular-nums text-white"
    }, Number(result.luck.points).toLocaleString(), "pt"), React.createElement("span", {
      className: "mt-0.5 block text-[10px] font-bold text-lime-100"
    }, "抽選 ", result.luck.draws, "回・RUSH ", result.luck.rush, "回", result.luck.bonus > 0 ? `・おまけビートP +${result.luck.bonus}P` : '')), result.eventPointAward && result.eventPointAward.amount > 0 && React.createElement("div", {
      "data-rhythm-result-beat-points": true,
      className: "mx-auto my-3 max-w-xs rounded-2xl border border-violet-400/50 bg-violet-950/35 px-3 py-2 text-center [@container(min-width:680px)]:hidden"
    }, React.createElement("small", {
      className: "block text-[10px] font-black tracking-wider text-violet-200"
    }, "🎟️ ビートP獲得"), React.createElement("b", {
      className: "mt-0.5 block text-2xl font-black text-white"
    }, "+", result.eventPointAward.amount.toLocaleString(), "P"), result.eventPointAward.multiScale > 1 && React.createElement("span", {
      "data-rhythm-result-beat-points-multi": true,
      className: "mt-1 block text-[9px] font-black text-cyan-200"
    }, "👥 みんなで対戦のボーナス(人数・連続) ×", result.eventPointAward.multiScale), result.eventPointAward.target && React.createElement("span", {
      className: "mt-1 block text-[9px] font-black text-amber-200"
    }, "イベント対象曲 ", result.eventPointAward.targetBoost > 0 ? `いつもの${result.eventPointAward.targetBoost}倍` : '1.5倍'), result.eventPointAward.lengthBonusPercent > 0 && React.createElement("span", {
      "data-rhythm-result-beat-points-length": true,
      className: "mt-1 block text-[10px] font-black text-sky-200"
    }, "曲の長さ +", result.eventPointAward.lengthBonusPercent, "%"), result.eventPointAward.campaign && React.createElement("span", {
      "data-rhythm-result-beat-points-campaign": true,
      className: "mt-1 block text-[9px] font-black text-amber-200"
    }, "ビートPアップキャンペーン いつもの", result.eventPointAward.boost, "倍"), result.eventPointAward.offEvent && React.createElement("span", {
      "data-rhythm-result-beat-points-off-event": true,
      className: "mt-1 block text-[9px] font-black text-violet-200"
    }, "イベント開催中はこの5倍もらえます")), (() => {
      const sections = Array.isArray(result.liveLog) ? result.liveLog : [];
      if (!sections.some(section => section.total > 0)) return null;
      const pick = result.liveLogPick && typeof result.liveLogPick === 'object' ? result.liveLogPick : {
        downMs: null,
        early: false,
        worst: sections.reduce((best, section, index) => {
          const n = section.bad + section.miss;
          return n > 0 && (!best || n > best.count) ? {
            index,
            fromMs: section.fromMs,
            toMs: section.toMs,
            count: n
          } : best;
        }, null)
      };
      const downMs = Number.isFinite(pick.downMs) ? pick.downMs : null;
      const endMs = Math.max(1, Number(result.liveLogEndMs) || 0);
      const worstPick = pick.worst && Number.isInteger(pick.worst.index) ? pick.worst : null;
      const worst = worstPick ? sections[worstPick.index] : null;
      const afterDown = section => downMs != null && section.fromMs > downMs;
      const downLabel = downMs != null ? rhythmClockLabel(downMs) : '';
      const message = downMs == null ? worstPick ? `1番崩れたのは ${rhythmClockLabel(worstPick.fromMs)}〜${rhythmClockLabel(worstPick.toMs)} の区間でした（BAD・MISS ${worstPick.count}回）。` : 'どの区間も BAD・MISS なしで通せました。' : !worstPick ? `${downLabel} でDOWN。` : pick.early ? `${downLabel} でDOWN。曲の始め（0:00〜${downLabel}）で崩れました（DOWNまでの BAD・MISS ${worstPick.count}回）。まずはここを通せるように練習してみましょう。` : `${downLabel} でDOWN。DOWNまでで1番崩れたのは ${rhythmClockLabel(worstPick.fromMs)}〜${rhythmClockLabel(worstPick.toMs)} の区間でした（DOWNまでの BAD・MISS ${worstPick.count}回）。`;
      return React.createElement("div", {
        "data-rhythm-live-log": true,
        className: "mb-2 rounded-2xl border border-white/10 bg-slate-900/70 px-3 py-2"
      }, React.createElement("div", {
        className: "flex items-baseline justify-between gap-2"
      }, React.createElement("b", {
        className: "shrink-0 whitespace-nowrap text-[11px] font-black tracking-wider text-cyan-200"
      }, "ライブログ"), React.createElement("small", {
        className: "min-w-0 break-keep text-right text-[9px] font-bold text-slate-400"
      }, React.createElement("span", {
        className: "inline-block whitespace-nowrap"
      }, "棒＝MARVELOUS・EXCELLENTの割合"), " ", React.createElement("span", {
        className: "inline-block whitespace-nowrap"
      }, "/ 数字＝BAD・MISS"))), React.createElement("div", {
        className: "relative mt-2"
      }, React.createElement("div", {
        className: "grid grid-cols-8 items-end gap-1",
        style: {
          height: '44px'
        }
      }, sections.map((section, i) => {
        const rate = section.rate == null ? 0 : section.rate;
        const color = section.total === 0 ? '#334155' : rate >= .9 ? '#fbbf24' : rate >= .7 ? '#e879f9' : rate >= .5 ? '#f87171' : '#60a5fa';
        return React.createElement("i", {
          key: i,
          "data-rhythm-live-log-bar": String(i),
          "data-after-down": afterDown(section) ? '1' : undefined,
          className: "block rounded-t",
          style: {
            height: `${Math.max(6, Math.round(rate * 100))}%`,
            background: color,
            opacity: section.total === 0 ? .4 : afterDown(section) ? .28 : section === worst ? 1 : .85,
            outline: section === worst ? '2px solid rgba(251,113,133,.9)' : 'none'
          }
        });
      })), downMs != null && React.createElement("i", {
        "data-rhythm-live-log-down": true,
        "aria-hidden": "true",
        className: "pointer-events-none absolute -top-1 bottom-0 w-0.5 rounded bg-rose-400",
        style: {
          left: `${Math.min(100, Math.max(0, downMs / endMs * 100))}%`
        }
      })), React.createElement("div", {
        className: "mt-1 grid grid-cols-8 gap-1 text-center text-[9px] font-black tabular-nums"
      }, sections.map((section, i) => React.createElement("span", {
        key: i,
        className: afterDown(section) ? 'text-slate-600' : section.bad + section.miss > 0 ? 'text-rose-300' : 'text-slate-500'
      }, section.total === 0 ? '−' : section.bad + section.miss))), React.createElement("div", {
        className: "mt-0.5 flex justify-between text-[8px] font-bold tabular-nums text-slate-500"
      }, React.createElement("span", null, "0:00"), React.createElement("span", null, rhythmClockLabel(result.liveLogEndMs))), React.createElement("p", {
        "data-rhythm-live-log-worst": true,
        className: "mt-1 text-[10px] font-bold leading-relaxed text-slate-300",
        style: JA_WRAP_STYLE
      }, jaWrap(message)));
    })(), result.touchReport && React.createElement("div", {
      "data-rhythm-touch-report": true,
      className: "mb-2 text-center"
    }, touchReportSent === result.touchReport.playId ? React.createElement("p", {
      "data-rhythm-touch-report-done": true,
      className: "text-[11px] font-bold leading-relaxed text-emerald-200"
    }, "送りました。ありがとうございます！反応しなかった原因を調べるのに使います") : React.createElement(React.Fragment, null, React.createElement("button", {
      "data-rhythm-touch-report-button": true,
      className: "min-h-[44px] rounded-xl border border-white/20 bg-slate-800/80 px-4 text-[12px] font-black text-slate-100",
      onClick: () => {
        const report = result.touchReport;
        setTouchReportSent(report.playId);
        void rhythmTouchDiagReport(report);
      }
    }, "👆 押したのに反応しないことがあった"), React.createElement("small", {
      className: "mt-1 block text-[9px] font-bold text-slate-500"
    }, "押すと、この曲の指の記録に印を付けて送ります（名前は送りません）"))), debugPlay && !tutorial && !calibrating && React.createElement(RhythmChartNotePanel, {
      song: song,
      difficulty: difficulty,
      chart: chart
    })), React.createElement("div", {
      "data-rhythm-result-actions": true,
      className: "relative shrink-0 border-t border-white/10 bg-slate-950/90 px-4 pt-2",
      style: {
        paddingBottom: 'calc(.5rem + var(--mh-sa-bottom))'
      }
    }, React.createElement(RhythmResultMoreHint, {
      label: [result.eventPointAward && result.eventPointAward.amount > 0 ? 'ビートP' : null, Array.isArray(result.liveLog) && result.liveLog.some(section => section.total > 0) ? 'ライブログ' : null].filter(Boolean).join('・') || '続き'
    }), React.createElement("div", {
      className: "flex items-center gap-2"
    }, (multi || dungeon && !dungeon.quest) && React.createElement("div", {
      "data-rhythm-result-orientation": true,
      className: "shrink-0"
    }, React.createElement(RhythmOrientationButton, null)), React.createElement(RhythmResultMoreHint, {
      inline: true,
      label: [result.eventPointAward && result.eventPointAward.amount > 0 ? 'ビートP' : null, Array.isArray(result.liveLog) && result.liveLog.some(section => section.total > 0) ? 'ライブログ' : null].filter(Boolean).join('・') || '続き'
    }), React.createElement("div", {
      className: multi ? "grid min-w-0 flex-1 grid-cols-1 gap-2" : raidPlay || dungeon && !dungeon.quest ? "grid min-w-0 flex-1 grid-cols-1 gap-2" : "grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-2"
    }, !multi && !raidPlay && !(dungeon && !dungeon.quest) && React.createElement("button", {
      "data-rhythm-result-retry": true,
      className: "mhg-plate thin",
      style: {
        minHeight: 48,
        padding: '0 4px'
      },
      disabled: startLockRef.current,
      onClick: () => beginRun(mergeRhythmBestRecord(runRef.current?.startBest, result))
    }, React.createElement("span", null, "もう1度プレイ")), React.createElement("button", {
      "data-rhythm-multi-result-back": multi ? "" : undefined,
      "data-rhythm-raid-result-back": raidPlay ? "" : undefined,
      className: "mhg-plate",
      style: {
        minHeight: 48,
        padding: '0 8px'
      },
      onClick: abort
    }, React.createElement("span", null, multi && 'みんなの結果を見る', !multi && raidPlay && 'レイドの結果を見る', !multi && !raidPlay && React.createElement(React.Fragment, null, dungeon && !dungeon.quest ? dungeon.endless ? '無限回廊へ戻る' : 'ダンジョンへ戻る' : React.createElement(React.Fragment, null, debugPlay ? '音ゲーデバッグへ戻る' : '曲選びへ戻る'))))))))));
  }
  return React.createElement("main", _extends({
    "data-rhythm-tap-test": true,
    className: "relative flex flex-1 min-h-0 flex-col overflow-hidden bg-slate-950 text-white landscape:pl-[var(--mh-sa-left)] landscape:pr-[var(--mh-sa-right)] [container-type:inline-size]",
    "data-rhythm-solo-play": regularSolo ? '1' : undefined,
    "data-rhythm-lightweight": settings.lightweightMode ? 'true' : 'false',
    "data-rhythm-counting": countdownStep !== null ? '1' : undefined,
    "data-rhythm-effect": settings.effectAmount
  }, rhythmFxAttrs(settings), {
    "data-rhythm-listen-mv-on": listenMv ? '1' : undefined,
    "data-rhythm-quest-back": questBack ? '1' : undefined,
    style: listenMv || questBack ? {
      touchAction: 'none',
      isolation: 'isolate'
    } : {
      touchAction: 'none'
    }
  }), listenMv && React.createElement(RhythmListenMvBack, {
    runRef: runRef,
    mv: listenMv,
    bright: rhythmFxPick(settings, 'stageBright')
  }), questBack && React.createElement(BeatQuestPlayBack, {
    quest: dungeon.quest
  }), view.status === 'error' && dungeon?.quest?.turn && React.createElement("div", {
    "data-bq-audio-error": true,
    role: "alert",
    className: "absolute inset-0 z-40 flex flex-col items-center justify-center gap-3 bg-slate-950/95 p-5 text-center"
  }, React.createElement("style", null, 'main[data-rhythm-tap-test]:has(> [data-bq-audio-error]) [data-rhythm-judgment-display] > [data-rhythm-judgment-text]{visibility:hidden}'), React.createElement("p", {
    className: "font-black"
  }, "曲を再生できませんでした"), React.createElement("button", {
    "data-bq-audio-retry": true,
    className: "min-h-[44px] w-full max-w-sm rounded-lg bg-fuchsia-700 font-black",
    onClick: () => beginRun(bestRecord)
  }, "この番をやり直す")), songIntro && (() => {
    const introTitle = rhythmSongFullName(song),
      introTitleFont = (() => {
        const avail = Math.min((typeof window !== 'undefined' ? window.innerWidth : 844) * .72, 560) - 16,
          em = [...String(introTitle)].reduce((n, ch) => n + (/[\x20-\x7e]/.test(ch) ? .6 : 1), 0);
        return Math.max(13, Math.min(20, Math.floor(avail / Math.max(1, em))));
      })(),
      introTitlePortraitFont = (() => {
        const avail = Math.min((typeof window !== 'undefined' ? window.innerWidth : 390) - 40, 400),
          em = [...String(introTitle)].reduce((n, ch) => n + (/[\x20-\x7e]/.test(ch) ? .6 : 1), 0);
        return Math.max(16, Math.min(24, Math.floor(avail * 2 * .9 / Math.max(1, em))));
      })(),
      introHint = songIntro.skipped ? 'まもなく はじまります' : songIntro.skippable && !songIntro.short ? 'タップでとばす' : '',
      introCredit = rhythmSongIntroCredit(song),
      introLevel = Number(chart?.level),
      introColor = RHYTHM_SONG_INTRO_DIFFICULTY_COLORS[difficulty.id] || '#64748b';
    return React.createElement("div", {
      key: songIntro.key,
      "data-rhythm-song-intro": true,
      "data-intro-short": songIntro.short ? '1' : undefined,
      "data-intro-closing": songIntro.closing ? '1' : undefined,
      "data-intro-layout": isLandscape ? 'landscape' : 'portrait',
      role: "status",
      "aria-live": "polite",
      onPointerDown: songIntro.skippable ? event => {
        event.stopPropagation();
        skipSongIntro();
      } : undefined,
      style: {
        position: 'absolute',
        inset: 0,
        zIndex: 45,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: isLandscape ? '10px' : '16px',
        padding: '12px calc(16px + var(--mh-sa-right,0px)) 12px calc(16px + var(--mh-sa-left,0px))',
        pointerEvents: 'auto',
        '--intro-close-ms': `${RHYTHM_SONG_INTRO_CLOSE_MS}ms`
      }
    }, hudArtSrc && React.createElement("div", {
      "data-rhythm-song-intro-art": true,
      style: {
        position: 'relative',
        flex: '0 0 auto',
        height: isLandscape ? 'min(54vh,40vw,320px)' : 'min(68vw,42vh,320px)',
        aspectRatio: '1 / 1',
        borderRadius: '14px',
        overflow: 'hidden'
      }
    }, React.createElement("img", {
      src: hudArtSrc,
      alt: "",
      draggable: false,
      decoding: "async",
      style: {
        display: 'block',
        width: '100%',
        height: '100%',
        objectFit: 'cover'
      }
    }), React.createElement("i", {
      "data-rhythm-song-intro-shine": true,
      "aria-hidden": "true"
    })), React.createElement("div", {
      "data-rhythm-song-intro-text": true,
      style: {
        flex: '0 0 auto',
        minWidth: 0,
        maxWidth: isLandscape ? 'min(72vw,560px)' : '88vw',
        textAlign: 'center'
      }
    }, React.createElement("small", {
      style: {
        display: 'block',
        fontSize: '11px',
        fontWeight: 900,
        letterSpacing: '.32em',
        color: '#a5f3fc',
        textShadow: '0 1px 6px rgba(2,6,23,.95)'
      }
    }, "♪ LIVE START"), React.createElement("b", {
      "data-rhythm-song-intro-title": true,
      style: {
        ...(isLandscape ? {
          display: 'block',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          fontSize: `${introTitleFont}px`
        } : {
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
          overflowWrap: 'anywhere',
          fontSize: `${introTitlePortraitFont}px`
        }),
        padding: '0 8px 3px',
        margin: isLandscape ? '1px -8px 0' : '4px -8px 0',
        fontWeight: 900,
        lineHeight: 1.25,
        color: '#fff',
        textShadow: '0 0 8px rgba(103,232,249,.5),0 2px 4px rgba(2,6,23,.95)'
      }
    }, React.createElement(RhythmSongName, {
      song: song
    })), introCredit && React.createElement("p", {
      "data-rhythm-song-intro-credit": true,
      style: {
        display: '-webkit-box',
        WebkitLineClamp: isLandscape ? 1 : 2,
        WebkitBoxOrient: 'vertical',
        overflow: 'hidden',
        margin: isLandscape ? '1px 0 0' : '3px 0 0',
        fontSize: '12px',
        fontWeight: 700,
        lineHeight: 1.4,
        color: '#cbd5e1'
      }
    }, introCredit), React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
        marginTop: isLandscape ? '5px' : '10px'
      }
    }, React.createElement("span", {
      "data-rhythm-song-intro-difficulty": true,
      style: {
        borderRadius: '999px',
        padding: '3px 12px',
        fontSize: '13px',
        fontWeight: 900,
        letterSpacing: '.08em',
        color: '#fff',
        background: introColor,
        boxShadow: `0 0 12px ${introColor}`
      }
    }, difficulty.id), Number.isFinite(introLevel) && introLevel > 0 && React.createElement("b", {
      "data-rhythm-song-intro-level": true,
      style: {
        fontSize: '16px',
        fontWeight: 900,
        color: '#fff',
        fontVariantNumeric: 'tabular-nums'
      }
    }, "Lv.", introLevel), isLandscape && introHint && React.createElement("small", {
      "data-rhythm-song-intro-wait": songIntro.skipped ? '' : undefined,
      style: {
        marginLeft: '6px',
        fontSize: '10px',
        fontWeight: 700,
        color: songIntro.skipped ? '#a5f3fc' : '#94a3b8'
      }
    }, introHint)), !isLandscape && introHint && React.createElement("small", {
      "data-rhythm-song-intro-wait": songIntro.skipped ? '' : undefined,
      style: {
        display: 'block',
        marginTop: '10px',
        fontSize: '10px',
        fontWeight: 700,
        color: songIntro.skipped ? '#a5f3fc' : '#94a3b8'
      }
    }, introHint)));
  })(), React.createElement("header", {
    "data-rhythm-hud": true,
    className: "pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-2 px-3 pt-1.5",
    style: {
      paddingTop: 'calc(0.375rem + var(--mh-sa-top, 0px))',
      paddingLeft: 'calc(0.75rem + var(--mh-sa-left, 0px))',
      paddingRight: 'calc(0.75rem + var(--mh-sa-right, 0px))'
    },
    "data-eclipse-hud": eclipse ? '1' : undefined
  }, React.createElement("div", {
    ref: hudLeftRef,
    "data-rhythm-hud-left": true,
    className: "min-w-0 max-w-[44cqw] text-left landscape:max-w-[30cqw]",
    style: listenLook ? isLandscape ? {
      maxWidth: '38cqw',
      width: '38cqw'
    } : {
      maxWidth: 'calc(100cqw - 84px)',
      width: 'calc(100cqw - 84px)'
    } : undefined
  }, React.createElement("div", null, React.createElement(RhythmHudScore, {
    hud: hudRef.current,
    maxScore: difficulty.maxScore,
    bestScore: bestRecord?.bestScore,
    rankFx: !settings.lightweightMode && settings.effectAmount !== 'MINIMAL'
  }), !listenLook && React.createElement("div", {
    "data-rhythm-hud-row2": true,
    className: "mt-1.5 flex min-w-0 max-w-[37cqw] flex-nowrap items-center gap-1 landscape:mt-1 landscape:max-w-none"
  }, React.createElement("span", {
    className: `shrink-0 rounded ${difficulty.id === 'HELL' ? 'bg-red-900/90 text-red-200 ring-1 ring-red-500/70' : 'bg-fuchsia-700/85'} px-1.5 py-0.5 text-[10px] font-black leading-none`
  }, difficulty.id), React.createElement("small", {
    "data-rhythm-mode-label": true,
    className: `shrink-0 text-[11px] font-black leading-none tracking-[0.04em] text-cyan-200 ${calibrating ? 'landscape:hidden' : ''}`,
    style: {
      textShadow: '0 1px 0 rgba(2,6,23,.95)'
    }
  }, calibrating ? 'タイミング合わせ' : tutorial ? 'れんしゅう' : debugPlay ? debugChartLabel : `Lv.${chart.level}`), !calibrating && React.createElement("span", {
    "data-rhythm-hud-songline": true,
    "data-rhythm-hud-song": true,
    "data-hud-song-dim": hudSongDim ? '1' : undefined,
    className: "min-w-0 truncate text-[11px] font-black leading-none text-slate-100",
    style: {
      textShadow: '0 1px 0 rgba(2,6,23,.95)'
    }
  }, rhythmSongFullName(song)))), listenLook && React.createElement("div", {
    "data-rhythm-hud-songline": true,
    "data-hud-song-dim": hudSongDim ? '1' : undefined,
    className: "mt-1 flex items-center gap-1.5 landscape:mt-0.5 landscape:min-w-0"
  }, hudArtSrc && React.createElement("img", {
    "data-rhythm-hud-art": true,
    src: hudArtSrc,
    alt: "",
    "aria-hidden": "true",
    decoding: "async",
    draggable: false,
    className: "h-16 w-16 shrink-0 rounded-lg border border-white/30 object-cover landscape:h-14 landscape:w-14",
    style: {
      boxShadow: '0 1px 6px rgba(2,6,23,.8)'
    }
  }), React.createElement(RhythmListenSongTitle, {
    song: song,
    difficulty: difficulty,
    isLandscape: isLandscape,
    mv: listenMv
  }))), React.createElement("div", {
    "data-rhythm-hud-right": true,
    className: "flex w-[33cqw] max-w-[33cqw] flex-col items-end gap-1.5"
  }, React.createElement("div", {
    className: "flex flex-col items-end landscape:flex-row landscape:items-center landscape:gap-2"
  }, React.createElement(RhythmHudLife, {
    hud: hudRef.current,
    settings: settings,
    isLandscape: isLandscape,
    lifeBoxRef: lifeBoxRef,
    lifeDamageRef: lifeDamageRef
  }), React.createElement("button", {
    "data-rhythm-pause": true,
    "aria-label": "ポーズ",
    className: "pointer-events-auto mt-1 flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border border-white/30 bg-slate-900/90 text-2xl font-black text-white shadow-[0_3px_0_rgba(2,6,23,0.95)] landscape:mt-0",
    onClick: pause
  }, "Ⅱ")), React.createElement("b", {
    ref: abilityBadgeRef,
    "data-rhythm-ability-badge": true,
    hidden: true,
    className: "mt-1 block text-right text-[9px] font-black leading-none tracking-[0.06em] text-amber-200 landscape:inline-block landscape:mt-0.5",
    style: {
      textShadow: '0 1px 4px rgba(2,6,23,.92)'
    }
  }))), listenMode && settings && settings.viewSongTitle === false && React.createElement("style", null, '[data-rhythm-hud-songline]{visibility:hidden!important}'), settings && settings.lyricsDisplay === true && lyricLines && React.createElement(RhythmLyrics, {
    runRef: runRef,
    lines: lyricLines,
    isLandscape: isLandscape
  }), listenMode ? listenBarHidden ? React.createElement(RhythmListenReveal, {
    onShow: () => setListenBarHidden(false),
    paused: view.status === 'paused'
  }) : React.createElement(RhythmListenBar, {
    runRef: runRef,
    song: song,
    difficulty: difficulty,
    mv: listenMv,
    onSeek: listenSeek,
    onPause: pause,
    onClose: onExit,
    isLandscape: isLandscape,
    paused: view.status === 'paused',
    judgeOn: listenJudge,
    comboOn: listenCombo,
    onToggleJudge: toggleListenJudge,
    onToggleCombo: toggleListenCombo,
    onHide: () => setListenBarHidden(true),
    onOptions: openListenOptions
  }) : lineAdjust && React.createElement(RhythmLineAdjustPanel, {
    adjust: lineAdjust,
    onBump: () => setSkyLineTick(n => n + 1),
    isLandscape: isLandscape
  }), React.createElement("div", {
    "data-rhythm-song-clock": true,
    "data-clock-wide": isLandscape ? '1' : '',
    "data-clock-side": clockOnLeft ? 'left' : 'right',
    "aria-hidden": "true",
    className: "pointer-events-none absolute z-30 flex flex-col items-start gap-1",
    style: clockOnLeft ? clockPlace ? {
      left: `${clockPlace.left}px`,
      top: `${clockPlace.top}px`,
      width: `${clockPlace.width}px`
    } : {
      left: '12px',
      top: '110px',
      width: '100px',
      visibility: 'hidden'
    } : {
      left: 'calc(64.5% + 4px)',
      top: '46px',
      width: 'max-content'
    }
  }, React.createElement("div", {
    className: "flex w-full min-w-0 items-center gap-1.5"
  }, React.createElement("div", {
    className: "relative h-[5px] w-12 min-w-0 shrink overflow-hidden rounded-full border border-white/25 bg-slate-950/80"
  }, React.createElement("i", {
    ref: songProgressRef,
    className: "absolute inset-y-0 left-0 w-full rounded-full bg-gradient-to-r from-cyan-300 to-fuchsia-400",
    style: {
      transform: 'scaleX(0)',
      transformOrigin: 'left center'
    }
  })), React.createElement("b", {
    ref: songTimeRef,
    "data-rhythm-song-time": true,
    className: "shrink-0 text-[13px] font-black leading-none tabular-nums text-white",
    style: {
      textShadow: '0 2px 0 rgba(2,6,23,.95)'
    }
  }, "0:00")), (assistOn || mirrorOn) && React.createElement("span", {
    "data-rhythm-play-mode": true,
    className: "flex gap-1 text-[9px] font-black leading-none"
  }, assistOn && React.createElement("span", {
    className: "rounded bg-emerald-600/80 px-1 py-0.5 text-white"
  }, "ASSIST"), mirrorOn && React.createElement("span", {
    className: "rounded bg-sky-600/80 px-1 py-0.5 text-white"
  }, "MIRROR")), luckOn && React.createElement("div", {
    "data-rhythm-luck": true,
    "data-rush": luckyRush ? '1' : '0',
    className: "flex items-center gap-1"
  }, React.createElement("span", {
    className: "text-[10px] leading-none"
  }, "🍀"), React.createElement("div", {
    className: "relative h-[4px] w-10 overflow-hidden rounded-full border border-white/20 bg-slate-950/80"
  }, React.createElement("i", {
    ref: luckGaugeRef,
    "data-rhythm-luck-gauge": true,
    className: "absolute inset-y-0 left-0 w-full rounded-full",
    style: {
      transform: 'scaleX(0)',
      transformOrigin: 'left center'
    }
  })), React.createElement("b", {
    ref: luckPointsRef,
    "data-rhythm-luck-points": true,
    className: "text-[11px] font-black leading-none tabular-nums text-lime-200",
    style: {
      textShadow: '0 1px 0 rgba(2,6,23,1)'
    }
  }, "0pt")), React.createElement("b", {
    ref: paceRef,
    "data-rhythm-pace": true,
    hidden: true,
    className: "max-w-full truncate text-[10px] font-black leading-none tabular-nums text-slate-200",
    style: {
      textShadow: '0 1px 3px rgba(2,6,23,1),0 0 6px rgba(2,6,23,.9)'
    }
  })), lifeDownSlam && React.createElement("div", {
    "data-rhythm-life-down-slam": true,
    "aria-hidden": "true",
    className: "pointer-events-none absolute inset-x-0 top-[32%] z-40 text-center"
  }, React.createElement("b", {
    className: "block text-5xl font-black leading-none"
  }, "LIFE 0"), React.createElement("small", {
    className: "mt-1 block text-xs font-black tracking-[0.34em]"
  }, "DOWN")), React.createElement("div", _extends({
    ref: playAreaRef,
    "data-rhythm-play-area": true,
    "data-rhythm-eclipse": eclipse ? '1' : undefined,
    "data-eclipse-move": eclipseCam ? '1' : undefined,
    "data-rhythm-mon-layers": monLayersOn ? '1' : undefined,
    "data-rhythm-judgment-snap": judgmentSnap ? '1' : undefined,
    "data-rhythm-judgment-fx": settings.judgmentFx === true && !settings.lightweightMode && settings.effectAmount !== 'MINIMAL' ? '1' : undefined,
    "data-rhythm-counting": countdownStep !== null ? '1' : undefined,
    "data-rhythm-celebrating": view.status === 'celebrate' ? '1' : undefined,
    "data-rhythm-strip": RHYTHM_STRIP.value || undefined,
    "data-rhythm-lightweight": settings.lightweightMode ? 'true' : 'false',
    "data-rhythm-effect": settings.effectAmount,
    "data-rhythm-tap-light": rhythmTapLightOnly(settings) && rhythmFxPick(settings, 'burst') === 'AUTO' ? '1' : undefined
  }, rhythmFxAttrs(settings), {
    "data-fx-lane-line": ['DARK', 'LIGHT'].includes(rhythmFxPick(settings, 'laneLine')) ? rhythmFxPick(settings, 'laneLine') : undefined,
    onPointerDown: pointerDown,
    onPointerMove: pointerMove,
    onPointerUp: pointerEnd,
    onPointerCancel: pointerEnd,
    className: "relative mx-2 mb-2 flex-1 min-h-0 overflow-hidden border-x border-cyan-400/50",
    style: {
      position: 'relative',
      overflow: 'hidden',
      touchAction: 'none',
      WebkitTouchCallout: 'none',
      WebkitUserSelect: 'none',
      userSelect: 'none',
      '--rhythm-note-size-scale': settings.noteSize / 100,
      '--mh-judgment-line-bottom': `${rhythmFiniteStep(settings.judgmentLineHeight, RHYTHM_JUDGMENT_LINE_HEIGHT_MIN, RHYTHM_JUDGMENT_LINE_HEIGHT_MAX, RHYTHM_JUDGMENT_LINE_HEIGHT_STEP, DEFAULT_RHYTHM_SETTINGS.judgmentLineHeight)}%`,
      filter: settings.effectAmount === 'MINIMAL' ? 'saturate(.78)' : settings.effectAmount === 'LOW' ? 'saturate(.92)' : 'none'
    }
  }), laneElements, moonBackdrop && React.createElement(RhythmMoonBackdrop, null), stageLevel !== 'SIMPLE' && React.createElement("div", {
    ref: stageHostRef,
    "data-rhythm-stage": stageLevel,
    "data-stage-tier": String(stageTierNow),
    "data-stage-gl": stageGl ? '1' : undefined,
    "aria-hidden": "true",
    style: rhythmFxStageStyle(settings)
  }, stageGl && React.createElement("canvas", {
    key: `stage-gl-${renderQualityStill}`,
    ref: stageGlRef,
    "data-rhythm-stage-gl": true
  }), !stageGl && stageArtSrc && React.createElement("canvas", {
    key: `stage-art-${stageArtSize}`,
    ref: stageArtRef,
    "data-rhythm-stage-art": true,
    width: stageArtSize,
    height: stageArtSize
  }), !stageGl && stageFxOn && stageImages && React.createElement(React.Fragment, null, stageBeamOn && React.createElement(React.Fragment, null, React.createElement("img", {
    "data-rhythm-stage-beam": "left",
    src: stageImages.beams[stageTierNow] || stageImages.beams[0],
    alt: "",
    draggable: false
  }), React.createElement("img", {
    "data-rhythm-stage-beam": "right",
    src: stageImages.beams[stageTierNow] || stageImages.beams[0],
    alt: "",
    draggable: false
  })), stageSparks === 'MANY' && React.createElement("img", {
    "data-rhythm-stage-sparks": "far",
    src: stageImages.sparks[0],
    alt: "",
    draggable: false
  }), stageSparks !== 'NONE' && React.createElement("img", {
    "data-rhythm-stage-sparks": "near",
    src: stageImages.sparks[1],
    alt: "",
    draggable: false
  }))), rhythmStageThemeActive(settings) && React.createElement(RhythmGrandStage, {
    settings: settings
  }), roadFogOn && React.createElement(React.Fragment, null, React.createElement("i", {
    "data-rhythm-road-haze": true,
    "aria-hidden": "true"
  }), React.createElement("i", {
    ref: roadGlowRef,
    "data-rhythm-road-glow": true,
    "aria-hidden": "true"
  })), specialFx && React.createElement("i", {
    "data-rhythm-charge-fx": true,
    "aria-hidden": "true"
  }, React.createElement("b", {
    ref: chargeEdgeLRef,
    "data-edge": "l",
    style: chargeEdgeClip ? {
      clipPath: chargeEdgeClip.l
    } : undefined
  }), React.createElement("b", {
    ref: chargeEdgeRRef,
    "data-edge": "r",
    style: chargeEdgeClip ? {
      clipPath: chargeEdgeClip.r
    } : undefined
  }), React.createElement("em", {
    ref: chargeBlastRef
  })), climaxFxOn && React.createElement("i", {
    ref: climaxRef,
    "data-rhythm-climax": true,
    "data-on": "0",
    style: {
      '--climax-cycle': `${climaxCycleMs}ms`
    },
    "aria-hidden": "true"
  }, React.createElement("b", {
    "data-side": "l"
  }), React.createElement("b", {
    "data-side": "r"
  })), stageLevel !== 'SIMPLE' && stageTimingOn && React.createElement("i", {
    ref: stagePulseRef,
    "data-rhythm-stage-pulse": true,
    "data-stage-tier": String(Math.min(3, Math.floor(comboTier / 2))),
    "aria-hidden": "true"
  }), sideMonsterElements, cutInElements, React.createElement("div", {
    ref: screenFlashRef,
    "data-rhythm-screen-flash": true,
    "aria-hidden": "true"
  }), React.createElement(RhythmHudCombo, {
    stageOk: true,
    hud: hudRef.current,
    settings: settings,
    assistOn: assistOn,
    comboPosition: comboPosition,
    isLandscape: isLandscape,
    comboRef: comboRef,
    comboRingRef: comboRingRef
  }), React.createElement("div", {
    ref: judgmentBandRef,
    "data-rhythm-judgment-band": true,
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      left: 0,
      right: 0,
      top: 0,
      height: 0,
      opacity: 0,
      pointerEvents: 'none',
      zIndex: 2,
      transition: settings.lightweightMode ? 'none' : 'opacity 220ms ease-out'
    }
  }, React.createElement("i", {
    "data-rhythm-judgment-core": true,
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      left: 0,
      right: 0,
      top: 0,
      height: 0,
      background: 'linear-gradient(180deg,rgba(250,232,255,0),rgba(250,232,255,.26),rgba(250,232,255,0))'
    }
  }), React.createElement("i", {
    "data-rhythm-judgment-edge": true,
    "data-edge": "top",
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      left: 0,
      right: 0,
      top: 0,
      height: '1px',
      background: 'linear-gradient(90deg,rgba(103,232,249,0),rgba(103,232,249,.55),rgba(103,232,249,0))'
    }
  }), React.createElement("i", {
    "data-rhythm-judgment-edge": true,
    "data-edge": "bottom",
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      height: '1px',
      background: 'linear-gradient(90deg,rgba(103,232,249,0),rgba(103,232,249,.55),rgba(103,232,249,0))'
    }
  })), React.createElement("div", {
    ref: judgmentLineRef,
    "data-rhythm-judgment-line": true,
    style: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 'var(--mh-judgment-line-bottom,12%)',
      height: '3px',
      background: 'linear-gradient(90deg,#f0abfc,#cffafe,#f0abfc)',
      boxShadow: settings.lightweightMode || settings.effectAmount === 'MINIMAL' ? 'none' : settings.effectAmount === 'LOW' ? '0 0 8px #67e8f9' : '0 0 18px #67e8f9,0 0 30px #c084fc'
    }
  }), skyPlane && React.createElement(RhythmSkyStage, {
    plane: skyPlane,
    still: settings.lightweightMode === true || settings.effectAmount === 'MINIMAL'
  }), lifeState === 'down' && React.createElement("div", {
    "data-rhythm-down-vignette": true,
    "aria-hidden": "true",
    className: "pointer-events-none absolute inset-0",
    style: {
      zIndex: canvasNotes ? 4 : 1
    }
  }), React.createElement("div", {
    ref: fullComboBandRef,
    "data-rhythm-fullcombo-band": true,
    hidden: true,
    "aria-hidden": "true"
  }, React.createElement("i", {
    "data-rhythm-fullcombo-sweep": true
  }), React.createElement("b", {
    "data-rhythm-fullcombo-title": true
  }, "FULL COMBO"), React.createElement("span", {
    "data-rhythm-fullcombo-confetti": true
  }, RHYTHM_FULLCOMBO_CONFETTI.map((p, k) => React.createElement("i", {
    key: k,
    style: {
      left: `${p.x}%`,
      '--h': p.h,
      '--d': `${p.d}s`,
      '--s': p.s,
      '--r': p.r
    }
  })))), view.status === 'celebrate' && React.createElement(RhythmCelebrateFx, {
    tier: rhythmCelebrateTierOf(view.result),
    maxCombo: view.maxCombo,
    sparksOn: !['OFF', 'NONE'].includes(rhythmFxPick(settings, 'sparks')),
    onSkip: skipCelebrate
  }), countdownStep !== null && React.createElement("div", {
    "data-rhythm-countdown": true,
    "aria-live": "assertive",
    style: {
      position: 'absolute',
      inset: 0,
      zIndex: 20,
      ...(prepareOn ? {
        contain: 'strict'
      } : {}),
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '8px',
      pointerEvents: 'none',
      background: 'rgba(2,6,23,.35)'
    }
  }, React.createElement("b", {
    "data-rhythm-countdown-step": true,
    style: {
      fontSize: countdownStep === 'READY' ? '44px' : '88px',
      fontWeight: 900,
      lineHeight: 1,
      color: '#fff',
      letterSpacing: countdownStep === 'READY' ? '.12em' : '0',
      textShadow: '0 0 18px rgba(103,232,249,.85),0 2px 10px rgba(2,6,23,.95)'
    }
  }, countdownStep), React.createElement("small", {
    style: {
      fontSize: '12px',
      fontWeight: 900,
      color: '#a5f3fc',
      textShadow: '0 1px 6px rgba(2,6,23,.95)'
    }
  }, resumeCountdown ? 'まもなく 再開します' : 'まもなく はじまります')), React.createElement("div", {
    "data-rhythm-judgment-display": true,
    "data-rhythm-judge-text-pos": !skyChart && judgeTextPos !== 'now' ? judgeTextPos : undefined,
    className: "pointer-events-none absolute left-1/2 z-10 w-[88%] -translate-x-1/2 text-center",
    style: {
      ...rhythmJudgeScaleStyle(settings),
      bottom: !skyChart && (judgeTextPos === 'raise' || judgeTextPos === 'both') ? 'calc(var(--mh-judgment-line-bottom,12%) + 26%)' : !skyChart ? 'calc(var(--mh-judgment-line-bottom,12%) + 18%)' : 'calc(var(--mh-judgment-line-bottom,12%) + 38px)',
      ...(!skyChart && (judgeTextPos === 'fade' || judgeTextPos === 'both') ? {
        opacity: .55
      } : null)
    }
  }, settings.judgmentFx === true && React.createElement("i", {
    ref: judgmentBurstRef,
    "data-rhythm-judgment-burst": true,
    "aria-hidden": "true"
  }), React.createElement(RhythmHudJudgment, {
    stageOk: true,
    hud: hudRef.current,
    settings: settings,
    status: view.status,
    haloKeys: haloKeys,
    timingDisplay: timingDisplay,
    judgmentTextRef: judgmentTextRef
  }), timingDisplay === 'METER' && React.createElement("div", {
    "data-rhythm-timing-meter": true,
    "aria-hidden": "true",
    className: "absolute bottom-full left-1/2 mb-1.5 h-[10px] w-[160px] -translate-x-1/2",
    style: {
      '--meter-mar': `${(55 / 185 * 50).toFixed(2)}%`,
      '--meter-exc': `${(100 / 185 * 50).toFixed(2)}%`,
      '--meter-gre': `${(150 / 185 * 50).toFixed(2)}%`,
      '--meter-goo': `${(170 / 185 * 50).toFixed(2)}%`
    }
  }, React.createElement("i", {
    "data-rhythm-timing-meter-band": true
  }), React.createElement("i", {
    "data-rhythm-timing-meter-center": true
  }), Array.from({
    length: 12
  }, (_, i) => React.createElement("i", {
    key: i,
    ref: el => {
      meterTicksRef.current[i] = el;
    },
    "data-rhythm-timing-meter-tick": true,
    style: {
      opacity: 0
    }
  })))), skyChart && React.createElement("div", {
    "data-rhythm-sky-judgment-display": true,
    className: "pointer-events-none absolute left-1/2 z-10 w-[88%] -translate-x-1/2 text-center",
    style: {
      ...rhythmJudgeScaleStyle(settings),
      bottom: `calc(var(--mh-judgment-line-bottom,12%) + ${(RHYTHM_SKY_LIFT.ratio * 100).toFixed(2)}% ${RHYTHM_HELL_SKY_TEXT.id === 'below' ? '- 64px' : '+ 38px'})`
    }
  }, settings.judgmentFx === true && React.createElement("i", {
    ref: skyJudgmentBurstRef,
    "data-rhythm-judgment-burst": true,
    "aria-hidden": "true"
  }), React.createElement(RhythmHudJudgment, {
    sky: true,
    stageOk: true,
    hud: hudRef.current,
    settings: settings,
    status: "sky",
    haloKeys: haloKeys,
    timingDisplay: timingDisplay,
    judgmentTextRef: skyJudgmentTextRef
  })), luckyRush && React.createElement("div", {
    "data-rhythm-lucky-rush": true,
    "aria-hidden": "true"
  }), effectCapNotice > 0 && !(dungeon && dungeon.quest) && React.createElement("div", {
    key: effectCapNotice,
    "data-rhythm-effect-cap-notice": true,
    role: "status",
    className: "pointer-events-none absolute left-1/2 bottom-[2.5%] z-30 -translate-x-1/2 whitespace-nowrap rounded-full border border-cyan-300/40 bg-slate-950/85 px-3 py-1 text-[11px] font-black text-cyan-100"
  }, "重いので演出を控えめにしました"), luckyBanner && React.createElement("div", {
    key: luckyBanner.id,
    "data-rhythm-lucky-banner": true,
    "data-kind": luckyBanner.kind,
    "aria-hidden": "true"
  }, React.createElement("b", null, luckyBanner.text)), comboMilestone > 0 && React.createElement("div", {
    "data-rhythm-combo-milestone": true,
    "data-milestone-stage": comboMilestoneStage,
    "aria-hidden": "true",
    className: "pointer-events-none absolute left-1/2 top-[38%] z-20 -translate-x-1/2 whitespace-nowrap text-center"
  }, React.createElement("b", {
    className: `block font-black leading-none tabular-nums landscape:text-4xl ${comboMilestoneStage >= 3 ? 'text-6xl' : 'text-5xl'}`
  }, comboMilestone), React.createElement("small", {
    className: "mt-1 block text-sm font-black tracking-[0.3em]"
  }, "COMBO")), monsters.some(m => m && m.ability) && React.createElement("div", {
    "data-rhythm-ability-warm": true,
    "aria-hidden": "true",
    className: "pointer-events-none absolute left-0 top-0 whitespace-nowrap rounded-full border-2 px-4 py-1.5 text-lg font-black",
    style: {
      visibility: 'hidden'
    }
  }, monsters.filter(m => m && m.ability).map(m => m.ability.name).join(''), "！"), monsters.some(m => m && m.ability) && React.createElement("div", {
    ref: abilityFlashRef,
    "data-rhythm-ability-flash": true,
    "data-on": "0",
    className: "pointer-events-none absolute bottom-[calc(12%+78px)] left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-amber-200 bg-slate-950/90 px-4 py-1.5 text-lg font-black text-amber-100 landscape:bottom-[3%]",
    style: {
      visibility: 'hidden',
      textShadow: settings.lightweightMode || settings.effectAmount === 'MINIMAL' ? 'none' : '0 0 10px rgba(251,191,36,.8)'
    }
  }, '\u00a0'), canvasNotes ? React.createElement("canvas", {
    key: webglNotes ? 'webgl' : '2d',
    ref: noteCanvasRef,
    "data-rhythm-note-canvas": true,
    "aria-hidden": "true"
  }) : noteElements, laneCoverStyle && React.createElement("div", {
    "data-rhythm-lane-cover": true,
    "aria-hidden": "true",
    style: laneCoverStyle
  }), dungeon && (Array.isArray(dungeon.fx) && dungeon.fx.length > 0 || dungeonBuddyLane !== null) && typeof RhythmDungeonPlayFx === 'function' && React.createElement(RhythmDungeonPlayFx, {
    fx: Array.isArray(dungeon.fx) ? dungeon.fx : [],
    line: RHYTHM_JUDGMENT_LINE_Y.ratio,
    buddyLane: dungeonBuddyLane,
    buddyFace: dungeon.buddyFace || ''
  }), dungeon && !dungeon.quest && !tutorial && !calibrating && typeof RhythmDungeonLifePop === 'function' && React.createElement(RhythmDungeonLifePop, {
    popRef: dungeonPopRef
  }), dungeon && dungeon.quest && !tutorial && !calibrating && typeof BeatQuestPlayFx === 'function' && React.createElement(BeatQuestPlayFx, {
    quest: dungeon.quest,
    getMs: questMsGetter,
    light: !!settings.lightweightMode
  }), dungeon && dungeon.quest && dungeon.quest.turn && typeof BeatQuestTurnFx === 'function' && React.createElement(BeatQuestTurnFx, {
    quest: dungeon.quest
  }), lineAdjust && lineAdjust.phase === 'set' && React.createElement(RhythmLineAdjustBands, {
    tick: skyLineTick
  }), calibrating && React.createElement("div", {
    ref: calibrationBannerRef,
    "data-rhythm-calibration-banner": true,
    className: "pointer-events-none absolute z-20 rounded-2xl border border-amber-300/60 bg-slate-950/92 text-center shadow-[0_0_18px_rgba(251,191,36,.18)]",
    style: isLandscape ? {
      left: '19%',
      right: '39%',
      top: 'calc(2% + 18px)',
      padding: '4px 10px'
    } : {
      left: '12px',
      right: '12px',
      bottom: '1.5%',
      padding: '8px 12px'
    }
  }, React.createElement("b", {
    "data-rhythm-calibration-title": true,
    className: "block font-black text-amber-200",
    style: {
      fontSize: isLandscape ? '12px' : '14px',
      lineHeight: 1.2
    }
  }, "かまえて（初めの", RHYTHM_CALIBRATION_WARMUP_COUNT, "回は数えません）"), React.createElement("span", {
    "data-rhythm-calibration-text": true,
    className: "mt-1 block font-bold text-slate-200",
    style: {
      fontSize: isLandscape ? '9px' : '11px',
      lineHeight: isLandscape ? 1.3 : 1.6
    }
  }, "判定ラインにノーツが重なった瞬間に叩いてください。判定とFAST・SLOWはいつもどおり出ます")), tutorialProp && React.createElement("div", {
    ref: tutorialBannerRef,
    "data-rhythm-tutorial-banner": true,
    className: "pointer-events-none absolute inset-x-3 top-[14%] z-20 rounded-2xl border border-cyan-300/50 bg-slate-950/92 px-3 py-2.5 text-center shadow-[0_0_18px_rgba(34,211,238,.18)]"
  }, React.createElement("b", {
    "data-rhythm-tutorial-title": true,
    className: "block text-[14px] font-black text-cyan-100"
  }, (song.tutorialSteps || RHYTHM_TUTORIAL_STEPS)[0].title), React.createElement("span", {
    "data-rhythm-tutorial-text": true,
    className: "mt-1 block text-[11px] font-bold leading-relaxed text-slate-200"
  }, helpWrap((song.tutorialSteps || RHYTHM_TUTORIAL_STEPS)[0].text))), view.status === 'paused' && !resumeCountdown && React.createElement("div", {
    "data-rhythm-pause-menu": true,
    "data-rhythm-pause-solo-skin": regularSolo && !multi && !raidPlay && !dungeon && !listenMode && !calibrating && !tutorial && !debugPlay ? true : undefined,
    "data-rhythm-debug-play": debugPlay ? '1' : undefined,
    className: "absolute inset-0 z-40 flex flex-col items-center justify-center gap-3 bg-slate-950/95 p-5"
  }, regularSolo && !multi && !raidPlay && !dungeon && !listenMode && !calibrating && !tutorial && !debugPlay && React.createElement("style", {
    "data-rhythm-solo-pause-theme": true
  }, RHYTHM_SOLO_PAUSE_CSS), React.createElement("h3", {
    className: "text-2xl font-black"
  }, "PAUSE"), (() => {
    const endMs = Number.isFinite(Number(song.playDurationMs)) ? Number(song.playDurationMs) : chart.durationMs;
    const ratio = endMs > 0 ? Math.max(0, Math.min(1, pausedSongMs / endMs)) : 0;
    return React.createElement("div", {
      "data-rhythm-pause-info": true,
      className: "w-full max-w-sm rounded-2xl border border-white/10 bg-slate-900/80 px-3 py-2.5"
    }, React.createElement("b", {
      className: "block truncate text-[12px] font-black text-slate-100"
    }, "♪ ", rhythmSongFullName(song)), React.createElement("div", {
      className: "mt-1 flex items-center gap-1.5 text-[10px] font-black"
    }, React.createElement("span", {
      className: `shrink-0 rounded ${difficulty.id === 'HELL' ? 'bg-red-900/90 text-red-200 ring-1 ring-red-500/70' : 'bg-fuchsia-700/85'} px-1.5 py-0.5 leading-none`
    }, difficulty.id), !calibrating && !tutorial && React.createElement("span", {
      className: "text-cyan-300"
    }, "Lv.", chart.level), !listenMode && React.createElement(React.Fragment, null, React.createElement("span", {
      className: "ml-auto tabular-nums text-slate-300"
    }, "SCORE ", React.createElement("b", {
      className: "text-white"
    }, hudRef.current.get().score.toLocaleString())), React.createElement("span", {
      className: "tabular-nums text-slate-300"
    }, "COMBO ", React.createElement("b", {
      className: "text-white"
    }, hudRef.current.get().combo)))), React.createElement("div", {
      className: "mt-2 flex items-center gap-2"
    }, React.createElement("div", {
      className: "relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/10"
    }, React.createElement("i", {
      className: "absolute inset-y-0 left-0 block rounded-full bg-gradient-to-r from-cyan-300 to-fuchsia-400",
      style: {
        width: `${(ratio * 100).toFixed(1)}%`
      }
    })), React.createElement("small", {
      "data-rhythm-pause-time": true,
      className: "shrink-0 text-[10px] font-black tabular-nums text-slate-300"
    }, rhythmClockLabel(pausedSongMs), " / ", rhythmClockLabel(endMs))));
  })(), React.createElement("p", {
    className: "text-[10px] font-bold text-slate-400"
  }, "「再開」を押すと 3・2・1 と数えてから続きが始まります"), React.createElement("button", {
    "data-rhythm-pause-resume": true,
    className: "min-h-[48px] w-full rounded-xl bg-cyan-700 font-black",
    onClick: resume
  }, "再開"), !multi && !raidPlay && React.createElement("button", {
    "data-rhythm-pause-restart": true,
    className: "min-h-[48px] w-full rounded-xl bg-fuchsia-700 font-black",
    onClick: restart
  }, "リスタート"), React.createElement("button", {
    "data-rhythm-pause-exit": true,
    className: "min-h-[48px] w-full rounded-xl bg-rose-800 font-black",
    onClick: abort
  }, multi && '中断してルームへ戻る', !multi && rankTrial && jaWrap('中断して譜面の比較に戻る'), !multi && !rankTrial && React.createElement(React.Fragment, null, calibrating ? 'やめてオプションへ戻る' : listenMode ? '鑑賞をやめて曲選びへ戻る' : tutorial ? '練習をやめて曲選びへ戻る' : debugPlay ? '中断して音ゲーデバッグへ戻る' : dungeon && dungeon.quest ? '中断してクエストへ戻る' : '中断して曲選びへ戻る')), dungeon && typeof RhythmOrientationButton === 'function' && React.createElement("div", {
    "data-rhythm-pause-orientation": true,
    className: "flex w-full items-center justify-center gap-2 text-[11px] font-bold text-slate-300"
  }, React.createElement("span", null, "画面の向き"), React.createElement(RhythmOrientationButton, null)))));
};
