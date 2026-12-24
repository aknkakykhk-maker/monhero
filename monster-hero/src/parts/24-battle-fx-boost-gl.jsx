// ==================== モンヒロバトルの技の演出の強化: 共通の部品(台帳 r1222-007) ====================
// 社長 2026-12-22「この質で広げる」。ぽっけの絵の部品を何十枚も重ねて技を作るための、WebGL の一括描画と、その使い回し・手放し。
//   ★見せるだけ。数字・効き目・待ち時間には触れない。描けないときは null / false を返し、呼ぶ側は今までの演出(24-battle-fx・24-battle-fx-renew)のまま進む
//   ★WebGL は戦いの画面に1つだけ。技ごとに作り直さない。戦いを出たら canvas を 1×1 にしてから手放す(#10472 と同じ順番)
//   ★絵は「組」(炎・雷など)ごとに1枚にまとめた物だけを読む。上限(BATTLE_FX_BOOST_TEX_MAX)を超えたら、使っていない古い組から手放す
//   公開の印は 17 の BATTLE_FX_BOOST_PUBLIC_RELEASE。切のあいだは撮る道具だけ window.__mhBattleFxBoostPreview で見られる
const BATTLE_FX_BOOST_TEX_MAX = 32 * 1024 * 1024; // 組の絵の合計(バイト)
const BATTLE_FX_BOOST_TEX_EASY = 8 * 1024 * 1024; // これを超えたら、手札と敵に要らない組から手放す
const BATTLE_FX_BOOST_QUADS = 8000;               // 1コマに置ける四角の数。超えた分は描かない
const BATTLE_FX_BOOST_FLOATS = 11;                // 1頂点 = 場所2・絵の位置2・色の濃さと下を隠す濃さ2・角度で見せる4・色1(4バイト)

// 公開の印が入でも、メモリの少ない端末では切(描く面も絵も用意せず、技も数字も今までの演出のまま進む)。デバッグ画面と撮る道具で選んだ時は、どの端末でも見られる
const battleFxBoostOn = () => (typeof BATTLE_FX_BOOST_PUBLIC_RELEASE !== 'undefined' && BATTLE_FX_BOOST_PUBLIC_RELEASE === true && !(typeof fxLowMemoryDevice === 'function' && fxLowMemoryDevice()))
  || (typeof BATTLE_FX_BOOST_TRIAL !== 'undefined' && BATTLE_FX_BOOST_TRIAL.mode !== '') // デバッグ画面で選んだ端末だけ
  || (typeof window !== 'undefined' && window.__mhBattleFxBoostPreview === true);

// 使い終わった WebGL を手放す。★先に canvas を 1×1 にする(iPhone は loseContext だけだと描き込み先の面が残る)
const battleFxBoostReleaseGL = (gl) => {
  if (!gl) return;
  if (typeof rhythmReleaseGL === 'function') { rhythmReleaseGL(gl); return; } // 演奏と同じ手放し方(手放した数も足あとに残る)
  try { if (!gl.isContextLost()) { gl.canvas.width = 1; gl.canvas.height = 1; } } catch (e) {}
  try { const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext(); } catch (e) {}
};

// 重いときに自動で軽くする見張り。技を描いているコマの間(ms)を渡す。強 → 弱 の1段だけで、下げたら戻さない。
//   ・1コマ 250ms を超える間は、画面を離れた・止めたあとなので数えない
//   ・24コマの平均が 26ms(毎秒38コマ)を超えたら弱へ
const battleFxBoostQuality = () => {
  const N = 24, LIMIT = 26;
  let level = 'full', n = 0, sum = 0;
  return {
    get level() { return level; },
    set(v) { if (v === 'lite') level = 'lite'; },
    frame(dt) {
      if (level !== 'full' || !(dt > 0) || dt > 250) return level;
      sum += dt; n += 1;
      if (n >= N) { if (sum / n > LIMIT) level = 'lite'; n = 0; sum = 0; }
      return level;
    },
    rest() { n = 0; sum = 0; }, // 技と技のあいだはつながない
  };
};

const BATTLE_FX_BOOST_VS = 'attribute vec2 p,u,k,l,r;attribute vec4 c;varying vec2 vu,vk,vl,vr;varying vec4 vc;uniform vec2 s;'
  + 'void main(){vu=u;vk=k;vl=l;vr=r;vc=c;gl_Position=vec4(p.x/s.x*2.-1.,1.-p.y/s.y*2.,0.,1.);}';
// vk = [色の濃さ, 下を隠す濃さ]。通常の重ね = (a, a)・加算 = (a, 0)・通常の上に光を足す = (a×(1+熱), a)。2回塗っていた物が1回で済む
// m = にじみの面へ描くときの倍率(0 以上なら、光っている分 = 色の濃さ - 隠す濃さ だけを描く) / vc = 塗り替える色と割合(影・照り返し) / vl,vr = 角度で少しずつ見せる(風・輪)
// 塗り替えも角度も無い物(ほとんど)は、いちばん軽い計算で描く
const BATTLE_FX_BOOST_FS_FAST = 'precision mediump float;varying vec2 vu,vk;uniform sampler2D t;void main(){gl_FragColor=texture2D(t,vu)*vk.xxxy;}';
const battleFxBoostFS = (reveal) => 'precision mediump float;varying vec2 vu,vk,vl,vr;varying vec4 vc;uniform sampler2D t;uniform float m;void main(){vec4 c=texture2D(t,vu);c.rgb=mix(c.rgb,vc.rgb*c.a,vc.a);'
  + (reveal ? 'if(vr.y<7.){float a=mod(atan(vl.y,vl.x)-vr.x,6.28318);c*=(1.-smoothstep(vr.y-.5,vr.y,a))*smoothstep(0.,.1,a);}' : '')
  + 'gl_FragColor=m<0.?vec4(c.rgb*vk.x,c.a*vk.y):vec4(c.rgb*(vk.x-vk.y)*m,0.);}';

// 一括描画。canvas 2D に近い書き方(save / translate / draw …)で受け取り、同じ組の絵が続くあいだは1回の描画命令で送る。
//   加算(add = 1)と通常の重ねは同じ描画の中で混ぜられる。にじみ(bloom)は、加算の物だけを小さな面へ描いて引き伸ばす
//   作れなければ null。soft: GPU の無い機械でも作る(撮る道具・検査だけ)
const battleFxBoostRenderer = (canvas, { onLost = null, soft = false } = {}) => {
  let gl = null;
  try {
    gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false,
      preserveDrawingBuffer: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !soft });
  } catch (e) { gl = null; }
  if (!gl) return null;

  const F = BATTLE_FX_BOOST_FLOATS;
  const buf = new ArrayBuffer(BATTLE_FX_BOOST_QUADS * 4 * F * 4), f32 = new Float32Array(buf), u32 = new Uint32Array(buf);
  const sets = new Map();   // 組の名前 → { tex, w, h, bytes, sprites, used }
  const actors = new Map(); // 敵など、その場で写した絵
  let dead = false, W = 1, H = 1, density = 1;
  let gx0 = 0, gy0 = 0, gx1 = 0, gy1 = 0; // 光る物がある範囲(にじみはここだけに貼る)
  let quads = 0, runs = 0, glows = 0, useReveal = false, tick = 0;
  const runTex = [], runAt = [], runRev = [], glowTex = [], glowAt = [], glowEnd = [], softTex = [], softAt = []; // 同じ絵が続く区切り(毎コマ使い回す)
  let softs = 0, mark = -1; // 小さな面だけに描く大きな光 / にじみを差し込む所(敵の後ろ)
  const M = [1, 0, 0, 1, 0, 0], stack = [];
  let depth = 0;

  const shader = (type, src) => {
    const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(`battle-fx-boost shader: ${gl.getShaderInfoLog(o)}`);
    return o;
  };
  const program = (fs) => {
    const pr = gl.createProgram(), v = shader(gl.VERTEX_SHADER, BATTLE_FX_BOOST_VS), f = shader(gl.FRAGMENT_SHADER, fs);
    gl.attachShader(pr, v); gl.attachShader(pr, f);
    ['p', 'u', 'k', 'l', 'r', 'c'].forEach((name, i) => gl.bindAttribLocation(pr, i, name));
    gl.linkProgram(pr); gl.deleteShader(v); gl.deleteShader(f);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('battle-fx-boost link');
    return { pr, s: gl.getUniformLocation(pr, 's'), m: gl.getUniformLocation(pr, 'm') };
  };
  const texture = (src, w, h) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
    return t;
  };
  const small = [null, null]; // にじみの面(1/4 と 1/16)
  const dropSmall = () => small.forEach((b, i) => { if (b) { gl.deleteTexture(b.t); gl.deleteFramebuffer(b.f); small[i] = null; } });
  const makeSmall = (w, h) => {
    const t = texture(null, w, h), f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f, w, h };
  };

  let plain = null, reveal = null, fast = null;
  try {
    plain = program(battleFxBoostFS(false)); reveal = program(battleFxBoostFS(true)); fast = program(BATTLE_FX_BOOST_FS_FAST);
    const idx = new Uint16Array(BATTLE_FX_BOOST_QUADS * 6);
    for (let i = 0, v = 0; i < idx.length; i += 6, v += 4) { idx[i] = v; idx[i + 1] = v + 1; idx[i + 2] = v + 2; idx[i + 3] = v; idx[i + 4] = v + 2; idx[i + 5] = v + 3; }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    for (let i = 0; i < 6; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, i < 5 ? 2 : 4, i < 5 ? gl.FLOAT : gl.UNSIGNED_BYTE, i === 5, F * 4, i * 8); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
  } catch (e) { battleFxBoostReleaseGL(gl); return null; }

  const lost = (e) => { if (dead) return; if (e && e.preventDefault) e.preventDefault(); dead = true; if (onLost) onLost(); };
  canvas.addEventListener('webglcontextlost', lost);

  // 四角を1つ積む。a0/a1 = 上の2つの角と下の2つの角の濃さ(下から当たる光に使う)
  const quad = (tex, x0, y0, x1, y1, x2, y2, x3, y3, u0, v0, u1, v1, a0, a1, lx0, ly0, lx1, ly1, rs, rw) => {
    if (quads >= BATTLE_FX_BOOST_QUADS) return;
    const rev = rw < 7 ? reveal : api.tint ? plain : fast, soft = api.soft;
    if (soft) { softTex[softs] = tex; softAt[softs] = quads; softs += 1; }
    if (!runs || runTex[runs - 1] !== (soft ? null : tex) || runRev[runs - 1] !== rev || quads === mark) { runTex[runs] = soft ? null : tex; runRev[runs] = rev; runAt[runs] = quads; runs += 1; } // null = 画面へは描かない
    const e = api.add ? 1 : api.hot > 0 ? 1 + api.hot : 1, hide = api.add ? 0 : 1;
    if (api.add || api.hot > 0) {
      if (soft || Math.abs((x1 - x0) * (y3 - y0) - (y1 - y0) * (x3 - x0)) > 900) { // 細かい粒のにじみは見えないので、範囲に数えない
        gx0 = Math.min(gx0, x0, x1, x2, x3); gx1 = Math.max(gx1, x0, x1, x2, x3); gy0 = Math.min(gy0, y0, y1, y2, y3); gy1 = Math.max(gy1, y0, y1, y2, y3);
      }
      if (soft) { /* 小さな面へは flush がまとめて描く */ } else if (glows && glowTex[glows - 1] === tex && glowEnd[glows - 1] === quads) glowEnd[glows - 1] = quads + 1;
      else { glowTex[glows] = tex; glowAt[glows] = quads; glowEnd[glows] = quads + 1; glows += 1; }
    }
    if (!soft) api.painted += Math.abs((x1 - x0) * (y3 - y0) - (y1 - y0) * (x3 - x0)) / (W * H);
    let n = quads * 4 * F;
    for (let i = 0; i < 4; i++) {
      const right = i === 1 || i === 2, low = i > 1;
      f32[n] = i === 0 ? x0 : i === 1 ? x1 : i === 2 ? x2 : x3; f32[n + 1] = i === 0 ? y0 : i === 1 ? y1 : i === 2 ? y2 : y3;
      f32[n + 2] = right ? u1 : u0; f32[n + 3] = low ? v1 : v0;
      f32[n + 4] = (low ? a1 : a0) * e; f32[n + 5] = (low ? a1 : a0) * hide;
      f32[n + 6] = right ? lx1 : lx0; f32[n + 7] = low ? ly1 : ly0;
      f32[n + 8] = rs; f32[n + 9] = rw; u32[n + 10] = api.tint;
      n += F;
    }
    quads += 1;
  };

  const api = {
    painted: 0, // 塗った画素の合計(画面の何枚分か)。重さを測る道具が読む
    lite: false, mirror: false, // 組み立ての側の印(粒と煙を減らす・左右を返して描いている)
    alpha: 1, add: 0,
    hot: 0,        // 通常の重ねに、同じ絵の光を足す割合(加算でもう1回描くのと同じ見た目)
    soft: false,   // 大きなぼんやりした光。1/4 の面だけに描いて、敵の後ろへ広げる
    gain: 1,       // 置く物すべての濃さに掛ける(消えぎわ)
    tint: 0,       // 塗り替える色(battleFxBoostTint)。0 = そのまま
    reveal: null,  // [中心x, 中心y, 始まりの角度, 見せる幅] … 絵の画素で。角度の順に少しずつ見せる
    get dead() { return dead; }, get width() { return W; }, get height() { return H; }, get density() { return density; },
    // 描く広さ(CSS の px)と細かさ
    resize(w, h, d = 1) {
      if (dead) return;
      const pw = Math.max(1, Math.round(w * d)), ph = Math.max(1, Math.round(h * d));
      if (W === w && H === h && canvas.width === pw && canvas.height === ph && small[0]) return;
      W = w; H = h; density = d; canvas.width = pw; canvas.height = ph;
      dropSmall();
      small[0] = makeSmall(Math.max(1, Math.round(w / 4)), Math.max(1, Math.round(h / 4)));
      small[1] = makeSmall(Math.max(1, Math.round(w / 16)), Math.max(1, Math.round(h / 16)));
    },
    begin() { quads = 0; runs = 0; glows = 0; depth = 0; useReveal = false; M[0] = 1; M[1] = 0; M[2] = 0; M[3] = 1; M[4] = 0; M[5] = 0; api.alpha = 1; api.gain = 1; api.add = 0; api.tint = 0; api.reveal = null; tick += 1; api.hot = 0; api.soft = false; softs = 0; mark = -1; gx0 = gy0 = 1e6; gx1 = gy1 = -1e6; },
    save() { const s = stack[depth] || (stack[depth] = new Float64Array(7)); for (let i = 0; i < 6; i++) s[i] = M[i]; s[6] = api.alpha; depth += 1; },
    restore() { if (!depth) return; depth -= 1; const s = stack[depth]; for (let i = 0; i < 6; i++) M[i] = s[i]; api.alpha = s[6]; },
    translate(x, y) { M[4] += M[0] * x + M[2] * y; M[5] += M[1] * x + M[3] * y; },
    rotate(r) { const C = Math.cos(r), S = Math.sin(r), a = M[0], b = M[1], c = M[2], d = M[3]; M[0] = a * C + c * S; M[1] = b * C + d * S; M[2] = c * C - a * S; M[3] = d * C - b * S; },
    scale(x, y) { M[0] *= x; M[1] *= x; M[2] *= y; M[3] *= y; },
    matrix(p, q, u, v) { const a = M[0], b = M[1], c = M[2], d = M[3]; M[0] = a * p + c * q; M[1] = b * p + d * q; M[2] = a * u + c * v; M[3] = b * u + d * v; }, // CSS の matrix(p,q,u,v) と同じ変形
    // 絵を1枚置く。sp = sprite() か actor() の返し。sx〜sh を渡すと絵の一部だけ。fade = 上のふちの濃さの割合(下から当たる光)
    draw(sp, x, y, w, h, sx = 0, sy = 0, sw = sp ? sp.w : 0, sh = sp ? sp.h : 0, fade = 1) {
      const al = Math.min(1, api.alpha) * api.gain;
      if (!sp || !sp.set.tex || al <= 0.003) return;
      if (Math.max(Math.abs(M[0]), Math.abs(M[1])) * Math.abs(w) < 0.4) return;
      if (sp.pad > 1) { const ex = w * (sp.pad - 1), ey = h * (sp.pad - 1); x -= ex / 2; y -= ey / 2; w += ex; h += ey; } // 四角からはみ出す絵(battleFxBoostBake)。体の大きさと場所はそのまま、はみ出した分だけ外へ広げて置く
      const T = sp.set, a = al, rv = api.reveal;
      T.used = tick;
      if (rv) useReveal = true;
      if (sp.mesh && fade === 1) { // 透明な所を貼らない
        // flat = 端から端までで2画素に満たない傾きは、真っすぐとみなす。ごくわずかに傾くと、四角の継ぎ目に計算の丸めですき間が横に長く並び、1コマだけ細い線に見える(2026-12-23 花の横線)
        const kx = w / sw, ky = h / sh, m = sp.mesh, a0 = M[0], flat = Math.max(Math.abs(M[1] * w), Math.abs(M[2] * h)) * density < 2, b0 = flat ? 0 : M[1], c0 = flat ? 0 : M[2], d0 = M[3], e0 = M[4], f0 = M[5];
        for (let i = 0; i < m.length; i += 4) {
          const u0 = Math.max(sx, m[i]), v0 = Math.max(sy, m[i + 1]), u1 = Math.min(sx + sw, m[i] + m[i + 2]), v1 = Math.min(sy + sh, m[i + 1] + m[i + 3]); if (u1 <= u0 || v1 <= v0) continue;
          const xa = x + (u0 - sx) * kx, ya = y + (v0 - sy) * ky, xb = x + (u1 - sx) * kx, yb = y + (v1 - sy) * ky;
          quad(T.tex, a0 * xa + c0 * ya + e0, b0 * xa + d0 * ya + f0, a0 * xb + c0 * ya + e0, b0 * xb + d0 * ya + f0, a0 * xb + c0 * yb + e0, b0 * xb + d0 * yb + f0, a0 * xa + c0 * yb + e0, b0 * xa + d0 * yb + f0,
            (sp.x + u0) / T.w, (sp.y + v0) / T.h, (sp.x + u1) / T.w, (sp.y + v1) / T.h, a, a, rv ? u0 - rv[0] : 0, rv ? v0 - rv[1] : 0, rv ? u1 - rv[0] : 0, rv ? v1 - rv[1] : 0, rv ? rv[2] : 0, rv ? rv[3] : 9);
        }
        return;
      }
      const X = x + w, Y = y + h, ax = M[0], ay = M[1], bx = M[2], by = M[3], ox = M[4], oy = M[5];
      quad(T.tex, ax * x + bx * y + ox, ay * x + by * y + oy, ax * X + bx * y + ox, ay * X + by * y + oy, ax * X + bx * Y + ox, ay * X + by * Y + oy, ax * x + bx * Y + ox, ay * x + by * Y + oy,
        (sp.x + sx + 0.5) / T.w, (sp.y + sy + 0.5) / T.h, (sp.x + sx + sw - 0.5) / T.w, (sp.y + sy + sh - 0.5) / T.h, a * fade, a,
        rv ? sx - rv[0] : 0, rv ? sy - rv[1] : 0, rv ? sx + sw - rv[0] : 0, rv ? sy + sh - rv[1] : 0, rv ? rv[2] : 0, rv ? rv[3] : 9);
    },
    // 折れ線を1本の帯として描く(稲妻)。pts = [[x,y],…]・w0→w1 = 太さ・sp = 断面の絵
    strip(sp, pts, w0, w1, a) {
      if (!sp || !sp.set.tex || pts.length < 2) return;
      const T = sp.set, v = (sp.y + sp.h / 2) / T.h, u0 = (sp.x + 0.5) / T.w, u1 = (sp.x + sp.w - 0.5) / T.w, n = pts.length;
      T.used = tick;
      const m0 = M[0], m1 = M[1], m2 = M[2], m3 = M[3], m4 = M[4], m5 = M[5], al = Math.min(1, a) * api.gain;
      let lx = 0, ly = 0, rx = 0, ry = 0;
      for (let i = 0; i < n; i++) {
        const p = pts[Math.max(0, i - 1)], q = pts[Math.min(n - 1, i + 1)], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, w = (w0 + (w1 - w0) * i / (n - 1)) / 2;
        const nx = -(q[1] - p[1]) / L * w, ny = (q[0] - p[0]) / L * w, x = pts[i][0], y = pts[i][1];
        const ax = m0 * (x + nx) + m2 * (y + ny) + m4, ay = m1 * (x + nx) + m3 * (y + ny) + m5, bx = m0 * (x - nx) + m2 * (y - ny) + m4, by = m1 * (x - nx) + m3 * (y - ny) + m5;
        if (i) quad(T.tex, lx, ly, rx, ry, bx, by, ax, ay, u0, v, u1, v, al, al, 0, 0, 0, 0, 0, 9);
        lx = ax; ly = ay; rx = bx; ry = by;
      }
    },
    // 積んだ物を画面へ出す
    // ここまでに置いた物の上・このあとに置く物の下に、にじみと大きな光を差し込む
    behind() { mark = quads; },
    flush(bloom = 0) {
      if (dead || !small[0]) return false;
      const last = quads, keep = runs, lights = glows, spots = softs;
      if (quads > BATTLE_FX_BOOST_QUADS - 3) return false;
      const x0 = Math.max(0, gx0 - 24), y0 = Math.max(0, gy0 - 24), x1 = Math.min(W, gx1 + 24), y1 = Math.min(H, gy1 + 24), glow = ((bloom > 0.003 && lights > 0) || spots > 0) && x1 > x0 && y1 > y0;
      if (glow) { // にじみを貼る四角3つ: 1/4 の面 → 1/16 の面 → 1/4 の面へ戻す → 画面(光る物のある範囲だけ・1回)
        api.add = 1; api.tint = 0; api.hot = 0; api.soft = false; api.gain = 1;
        const full = (tex, a, l, t, r, b) => quad(tex, l, t, r, t, r, b, l, b, l / W, 1 - t / H, r / W, 1 - b / H, a, a, 0, 0, 0, 0, 0, 9);
        full(small[0].t, 1, 0, 0, W, H); full(small[1].t, 1.8, 0, 0, W, H); api.painted -= 2; full(small[0].t, 1, x0, y0, x1, y1);
      }
      gl.bufferData(gl.ARRAY_BUFFER, f32.subarray(0, quads * 4 * F), gl.DYNAMIC_DRAW);
      let used = null, level = 0; // 角度で少しずつ見せる物だけ、重いほうの計算を使う
      const use = (P, m) => { if (used === P && level === m) return; if (used !== P) { gl.useProgram(P.pr); gl.uniform2f(P.s, W, H); used = P; } if (P.m) gl.uniform1f(P.m, m); level = m; };
      const put = (tex, at, n) => { if (n <= 0) return; gl.bindTexture(gl.TEXTURE_2D, tex); gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_SHORT, at * 12); };
      const into = (b, wipe = true) => { gl.bindFramebuffer(gl.FRAMEBUFFER, b ? b.f : null); gl.viewport(0, 0, b ? b.w : canvas.width, b ? b.h : canvas.height); if (wipe) gl.clear(gl.COLOR_BUFFER_BIT); };
      if (glow) {
        into(small[0]); use(useReveal ? reveal : plain, bloom * 0.55); for (let i = 0; i < lights; i++) put(glowTex[i], glowAt[i], glowEnd[i] - glowAt[i]);
        use(plain, 1); into(small[1]); put(small[0].t, last, 1); into(small[0], false); put(small[1].t, last + 1, 1);
        for (let i = 0; i < spots; i++) put(softTex[i], softAt[i], 1);
      }
      into(null);
      const over = () => { if (glow) { use(fast, -1); put(small[0].t, last + 2, 1); } };
      let done = mark < 0;
      for (let i = 0; i < keep; i++) { if (!done && runAt[i] >= mark) { over(); done = true; } if (runTex[i]) { use(runRev[i], -1); put(runTex[i], runAt[i], (i + 1 < keep ? runAt[i + 1] : last) - runAt[i]); } }
      if (mark < 0 || !done) over();
      quads = 0; runs = 0; glows = 0; api.add = 0;
      return true;
    },
    clear() { if (dead) return; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clear(gl.COLOR_BUFFER_BIT); },
    // 組の絵を渡す。sprites = { 名前: [x, y, 幅, 高さ, 基準x, 基準y, …] }
    // size = 縮める前の [幅, 高さ]。絵の場所は割合で引くので、縮めた絵でもそのまま合う
    addSet(name, image, sprites, mesh = null, size = null) {
      if (dead || !image) return false;
      api.dropSet(name);
      const w = image.naturalWidth || image.width, h = image.naturalHeight || image.height;
      if (!w || !h || Math.max(w, h) > gl.getParameter(gl.MAX_TEXTURE_SIZE)) return false;
      const set = { tex: null, w: size ? size[0] : w, h: size ? size[1] : h, bytes: w * h * 4, used: tick, sprites: new Map() };
      let total = set.bytes; for (const s of sets.values()) total += s.bytes;
      for (const [k, s] of [...sets].sort((a, b) => a[1].used - b[1].used)) { if (total <= BATTLE_FX_BOOST_TEX_MAX) break; if (s.used === tick && tick) continue; total -= s.bytes; api.dropSet(k); }
      try { set.tex = texture(image); } catch (e) { return false; }
      for (const k of Object.keys(sprites)) { const r = sprites[k]; set.sprites.set(k, { set, x: r[0], y: r[1], w: r[2], h: r[3], px: r[4] == null ? r[2] / 2 : r[4], py: r[5] == null ? r[3] / 2 : r[5], more: r.slice(6), mesh: (mesh && mesh[k]) || null }); }
      sets.set(name, set);
      return true;
    },
    hasSet: (name) => sets.has(name),
    sprite: (set, name) => { const s = sets.get(set); return (s && s.sprites.get(name)) || null; },
    dropSet(name) { const s = sets.get(name); if (!s) return; sets.delete(name); if (!dead) gl.deleteTexture(s.tex); s.tex = null; },
    // 画面にある絵(敵など)を写す。同じ絵なら写し直さない。写せない絵は null
    actor(key, image, max = 512) {
      if (dead || !image) return null;
      const w0 = image.naturalWidth || image.width, h0 = image.naturalHeight || image.height, id = image.currentSrc || image.src || image;
      const old = actors.get(key);
      if (old && old.id === id) return old.sp;
      if (!w0 || !h0) return null;
      const z = Math.min(1, max / Math.max(w0, h0)), w = Math.max(1, Math.round(w0 * z)), h = Math.max(1, Math.round(h0 * z));
      const k = document.createElement('canvas'); k.width = w; k.height = h;
      let tex = null;
      try { const x = k.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(image, 0, 0, w, h); tex = texture(k); } catch (e) { tex = null; }
      k.width = 1; k.height = 1;
      if (!tex) return null;
      api.dropActor(key);
      const sp = { set: { tex, w, h, used: tick }, x: 0, y: 0, w, h, px: w / 2, py: h / 2, more: [] };
      actors.set(key, { id, sp, bytes: w * h * 4 });
      return sp;
    },
    actorOf: (key) => { const a = actors.get(key); return a ? a.sp : null; },
    dropActor(key) { const a = actors.get(key); if (!a) return; actors.delete(key); if (!dead) gl.deleteTexture(a.sp.set.tex); a.sp.set.tex = null; },
    dropFoes() { for (const k of [...actors.keys()]) if (k === 'enemy' || k.startsWith('boss:')) api.dropActor(k); },
    warmed: new Set(), // 1回使って慣らし終えた組(面を使い回すあいだは、もうやらない)
    // 握っているバイト数の目安(24-crash-watch の足あと用)
    // いまの手札と敵に要らない組を、合計が limit を超えている間だけ、古い順に手放す
    trim(keep, limit) { let total = 0; for (const s of sets.values()) total += s.bytes; for (const [k, s] of [...sets].sort((a, b) => a[1].used - b[1].used)) { if (total <= limit) break; if (keep.has(k)) continue; total -= s.bytes; api.dropSet(k); } },
    bytes() { if (dead) return 0; let n = canvas.width * canvas.height * 8; for (const s of sets.values()) n += s.bytes; for (const a of actors.values()) n += a.bytes; return n; },
    dispose() {
      canvas.removeEventListener('webglcontextlost', lost);
      if (!dead) { for (const k of [...sets.keys()]) api.dropSet(k); for (const k of [...actors.keys()]) api.dropActor(k); dropSmall(); }
      sets.clear(); actors.clear(); dead = true;
      battleFxBoostReleaseGL(gl);
      try { canvas.width = 1; canvas.height = 1; } catch (e) {}
    },
  };
  return api;
};
// 塗り替える色。'#rrggbb' と割合(0〜1)→ 頂点に積む形(4バイト)
const battleFxBoostTint = (hex, mix = 1) => {
  const n = parseInt(String(hex).slice(1), 16) || 0, a = Math.round(Math.max(0, Math.min(1, mix)) * 255);
  return ((a << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16 & 255)) >>> 0;
};

// 戦いの画面に1つだけの入れ物。画面の部品が open(canvas) で作り、画面を出るときに close() で手放す
const BATTLE_FX_BOOST = (() => {
  let r = null, broken = false, run = 0, canvas = null, parked = 0, dropNow = null;
  const quality = battleFxBoostQuality(); // 弱へ下げたら、アプリを開いているあいだは弱のまま(保存はしない)
  const loading = new Map();
  const reduced = () => { try { return !!window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const api = {
    quality,
    shown: false, // 戦いの画面が canvas を置いているか(BattleFxBoostStage)
    get renderer() { return r && !r.dead ? r : null; },
    // 強化した演出を出してよいか。load = 画面の軽さ。「軽め」「最軽量」・省エネ・動きを減らす設定では今までの演出のまま
    usable: ({ load = 'RICH', eco = false } = {}) => battleFxBoostOn() && !broken && !eco && load !== 'LIGHT' && load !== 'MINIMAL' && !reduced(),
    open(canvas) {
      api.close(); broken = false;
      if (!canvas || !battleFxBoostOn()) return null;
      run += 1;
      const soft = typeof window !== 'undefined' && window.__mhBattleFxBoostSoft === true;
      // 途中で失われたら、この戦いのあいだは今までの演出に戻す(次の戦いで作り直す)
      r = battleFxBoostRenderer(canvas, { soft, onLost: () => { broken = true; } });
      if (!r) broken = true;
      return r;
    },
    // 戦いの画面へ入る: canvas を host の before の手前に置いて返す。預かっている面があれば、作り直さずに使う
    enter(host, before) {
      clearTimeout(parked); parked = 0; dropNow = null;
      if (!api.renderer || !canvas || !battleFxBoostOn()) {
        canvas = document.createElement('canvas'); canvas.className = 'absolute left-0 top-0 h-full w-full'; canvas.style.visibility = 'hidden'; canvas.style.display = 'none';
        if (!api.open(canvas)) { canvas = null; return null; }
      }
      host.insertBefore(canvas, before);
      return canvas;
    },
    // 戦いの画面を出る: WAVE の替わり目はすぐ戻ってくるので、12秒だけ預かる(毎回 捨てて作り直すと、替わり目のたびに 0.1秒以上止まる)。戻らなければ手放す
    //   敵の絵は次の WAVE で変わるので、ここで手放す(預かるたびに増えないように)
    leave(drop, atOnce = false) { // atOnce = 待たずに手放す(ビートクエスト。演奏へ面を持ち越さない)
      if (canvas) canvas.remove();
      if (r && !r.dead) r.dropFoes();
      clearTimeout(parked); dropNow = () => { dropNow = null; if (drop) drop(); api.close(); }; if (atOnce) dropNow(); else parked = setTimeout(dropNow, 12000);
    },
    // 映像を流す間は、当たりに使わない組の絵を手放す(手札が配られた時に読み直す)
    slimmed: false, // 手放した後、まだ読み直していない
    slim(keep) { if (api.renderer) { api.renderer.trim(new Set(keep), 0); api.slimmed = true; } },
    close() { clearTimeout(parked); parked = 0; dropNow = null; run += 1; loading.clear(); if (r) { r.dispose(); r = null; } },
    // 組の絵を読む。読めたら true。戦いを出たあとに届いた絵は捨てる
    load(name, src, sprites, mesh = null, size = null) {
      if (!api.renderer) return Promise.resolve(false);
      if (r.hasSet(name)) return Promise.resolve(true);
      if (loading.has(name)) return loading.get(name);
      const mine = run;
      const job = new Promise((resolve) => {
        const end = (ok) => { if (mine === run) loading.delete(name); resolve(ok); };
        const byImage = () => {
          const im = new Image(), done = (ok) => { im.onload = im.onerror = null; im.src = ''; end(ok); };
          im.onload = () => { const go = () => done(mine === run && !!api.renderer && r.addSet(name, im, sprites, mesh)); if (im.decode) im.decode().then(go, go); else go(); };
          im.onerror = () => done(false);
          im.src = src;
        };
        // 広げた絵は、送ったらすぐ閉じて手放す(<img> で読むと、ブラウザが広げたままの絵をしばらく持ち続ける)。使えない端末は <img> で
        if (typeof window.createImageBitmap !== 'function' || typeof fetch !== 'function') { byImage(); return; }
        fetch(src).then((q) => (q.ok ? q.blob() : Promise.reject(new Error('fx')))).then((b) => window.createImageBitmap(b, { premultiplyAlpha: 'premultiply' })).then((bm) => { const ok = mine === run && !!api.renderer && r.addSet(name, bm, sprites, mesh, size); bm.close(); end(ok); }, byImage);
      });
      loading.set(name, job);
      return job;
    },
  };
  // モンヒロビートへ移った時は、12秒待たずに手放す(周回を回したままでも、戦いの画面へ戻った時に作り直す)。演奏の面と重ねて持たないため(2026-12-24 iPhone で落ちる)
  try { MEM_HELD.add('技の演出の絵', () => (r ? r.bytes() : 0), { on: '*', release: (screen) => { if (dropNow && /^RHYTHM/.test(screen)) dropNow(); } }); } catch (e) { /* 数えられなくても遊べる */ }
  return api;
})();
