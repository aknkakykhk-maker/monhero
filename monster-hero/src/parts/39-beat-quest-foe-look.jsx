// ビートクエストの山場の敵の「見せ方」(社長 r1223-371・372「絵はそのまま、見せ方で強く」)。戦いの画面 39-beat-quest-battle.jsx の戦場から呼ぶ。見た目だけで、計算・保存には触れない。
// 絵は1枚に焼いてある(逆光・ふちの光・ひび。作り直しは docs/progress/beat-quest-foe-look-2026-12-22/boss/)。画面で動かすのは transform と opacity だけ。filter は使わない(毎コマ描き直しになる)。
// 演奏の画面では .bqp-field ごと外れるので、ここの絵と動きも一緒に無くなる。
// s: 一辺(戦場の高さに対する%)・x: 中心(戦場の幅に対する%)・foot: 足もとの高さ。sS・xS は低い画面、sW・xW は横画面。kind: 気配の種類
const BEAT_QUEST_FOE_STAGE = Object.freeze({
  BqStory1: Object.freeze({ no: 1, s: 80, x: 57, foot: 84, sS: 87, xS: 71, sW: 89, xW: 76, kind: 'crumb', hot: Object.freeze([1, .62, .20]) }),
  BqStory10: Object.freeze({ no: 10, s: 77, x: 55, foot: 84, sS: 82, xS: 73, sW: 82, xW: 76, kind: 'rock', hot: Object.freeze([1, .50, .12]) }),
});
const beatQuestFoeStageOf = (foe) => {
  const key = foe && foe.look, z = key && Object.prototype.hasOwnProperty.call(BEAT_QUEST_FOE_STAGE, key) ? BEAT_QUEST_FOE_STAGE[key] : null;
  const art = z && typeof BEAT_QUEST_STORY_BOSS_ART === 'object' && BEAT_QUEST_STORY_BOSS_ART ? BEAT_QUEST_STORY_BOSS_ART[z.no] : null;
  return art ? { ...z, art } : null;
};
// ── 絵を部品ごとに動かす面 ── 1枚の絵を細かい網に載せ、耳・頭・腕・腹を別々の拍で動かす。ひびと目の光・火の粉・砂も同じ1枚の面に描くので、重ね絵が増えない。
// 座標は絵の1000四方。使えない端末(メモリの少ない端末・動きを減らす設定・WebGL が無い)では、今までの重ね絵のまま動かす
const beatQuestFoeEase = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const BEAT_QUEST_FOE_RIG = (() => {
  const E = beatQuestFoeEase, turn = (o, px, py, a, w) => { if (!w) return; const c = Math.cos(a * w), n = Math.sin(a * w), x = o[0] - px, y = o[1] - py; o[0] = px + x * c - y * n; o[1] = py + x * n + y * c; };
  const puff = (o, x, y, cx, cy, r, k) => { const d = ((x - cx) ** 2 + (y - cy) ** 2) / (r * r); if (d >= 1 || !k) return; const w = (1 - d) * (1 - d) * k; o[0] += (x - cx) * w; o[1] += (y - cy) * w; };
  const S = Math.sin, TAU = Math.PI * 2;
  return {
    // ペザンテ: 拍は「ドン、ドドン」。腕を持ち上げて、落とす。頭は遅れてついてくる
    rock: {
      period: 5.6, beats: [0, .8, 1.05, 2.8, 3.6, 3.85],
      pose(t, m) { const c = t % 5.6, up = E(1.5, 2.55, c) * (1 - E(2.76, 2.9, c)), up2 = E(4.3, 5.35, c) * (1 - E(5.5, 5.6, c)) * .55, jolt = E(2.86, 2.92, c) * Math.exp(-Math.max(0, c - 2.92) * 5), br = S(t * TAU / 2.8);
        const k = m.charge; return { l: .085 * up + .02 * br + .10 * k, r: -.085 * up2 - .02 * S(t * TAU / 2.8 + .7) - .10 * k, head: .022 * S(t * TAU / 5.6 - .8) + .03 * jolt, nod: 5 * jolt - 5 * k + 2 * br, body: .012 * br + .016 * k - .012 * jolt, lean: m.weak * .028 * S(t * TAU / 2.3) }; },
      move(o, x, y, p) { const ex = y < 600 ? 292 : 292 - (y - 600) * .22, dn = E(270, 400, y);
        if (y < 262 && x > 385 && x < 600) { turn(o, 492, 250, p.head, 1 - E(205, 255, y)); o[1] += p.nod * (1 - E(205, 255, y)); }
        turn(o, 215, 330, p.l, dn * (1 - E(ex - 40, ex, x))); turn(o, 785, 330, p.r, dn * E(1000 - ex, 1000 - ex + 40, x));
        const f = 1 - E(520, 900, y); o[1] += (y - 955) * p.body; o[0] += (x - 500) * p.body * .5 * f; turn(o, 500, 955, p.lean, 1); },
      emit(c, add, m) { const k = m.rage ? 2 : 1; for (let i = 0; i < k; i++) add(0, 330 + Math.random() * 340, 300 + Math.random() * 380, (Math.random() - .5) * 40, -70 - Math.random() * 90, 5 + Math.random() * 7, 1.5 + Math.random()); if (c > 1.6 && c < 2.9) { add(2, 190 + Math.random() * 90, 440 + Math.random() * 160, (Math.random() - .5) * 16, 60, 9 + Math.random() * 9, 1); if (Math.random() < .35) add(1, 200 + Math.random() * 90, 420 + Math.random() * 40, (Math.random() - .5) * 60, 20, 9 + Math.random() * 9, 1.2); } },
    },
    // ハム: 音符を口もとへ寄せて、もぐもぐ。耳は根もとから遅れて揺れる
    crumb: {
      period: 3.6, beats: [.5, .9, 1.3, 1.7, 2.1],
      pose(t, m) { const c = t % 3.6, bite = E(0, .4, c) * (1 - E(.62, 1.1, c)), chew = E(.5, .7, c) * (1 - E(2.2, 2.5, c)), w = S((c - .5) * TAU / .4), br = S(t * TAU / 3.6), k = m.charge, f = 1 + m.rage * .8;
        return { arm: -.15 * bite - .02 * br - .16 * k, armL: .035 * S(t * TAU / 3.6 - .9) * f + .12 * k, head: .045 * bite + .012 * w * chew + .015 * br, nod: 7 * bite + 3.5 * w * chew * (1 - k), cheek: chew * (.20 + .13 * w), el: (.045 * S(t * TAU / 3.6 - 1.2) - .05 * bite) * f - .10 * k + .012 * w * chew, er: (.05 * S(t * TAU / 3.6 - 1.7) - .07 * bite) * f + .10 * k + .012 * w * chew, belly: .035 * br + .02 * w * chew + .05 * k, body: .010 * br + .014 * k, lean: m.weak * .034 * S(t * TAU / 2.1) }; },
      move(o, x, y, p) {
        if (y < 390) { const u = 1 - E(235, 385, y); if (x < 450) turn(o, 385, 345, p.el * (1 + .7 * u), u); else turn(o, 518, 345, p.er * (1 + .7 * u), u); }
        puff(o, x, y, 338, 462, 74, p.cheek); puff(o, x, y, 566, 462, 74, p.cheek);
        if (y < 545) { const u = 1 - E(478, 540, y); turn(o, 450, 520, p.head, u); o[1] += p.nod * u; }
        puff(o, x, y, 445, 640, 190, p.belly);
        const e = 604 + 86 * E(630, 710, y); turn(o, 588, 566, p.arm, E(e, e + 62, x) * E(420, 470, y + (x > 690 ? 200 : 0)));
        if (y > 500 && y < 725) turn(o, 318, 566, p.armL, (1 - E(232, 306, x)) * (1 - E(672, 722, y)));
        o[1] += (y - 955) * p.body; o[0] += (x - 455) * p.body * .6 * (1 - E(700, 900, y)); turn(o, 455, 955, p.lean, 1); },
      emit(c, add) { if (c > .55 && c < 2.3 && Math.random() < .5) add(3, 440 + Math.random() * 40, 486, (Math.random() - .5) * 130, -60 - Math.random() * 70, 13 + Math.random() * 13, 1.3); },
    },
  };
})();
const BEAT_QUEST_FOE_GL = (() => {
  const M = .12, W = 1 + M * 2, G = 40; // 絵のまわりに取る余白(部品が動いてはみ出す分)と、網の目の数
  const VS = 'attribute vec2 p;attribute vec2 q;varying vec2 v;void main(){v=q;gl_Position=vec4(p,0.,1.);}';
  const FS = `precision mediump float;varying vec2 v;uniform sampler2D a,g,r;uniform float gi,ri,ch,cy;uniform vec3 hot;
void main(){vec4 c=texture2D(a,v),l=texture2D(g,v),k=texture2D(r,v)*ri;float e=gi+ch*.55;
c.rgb*=mix(vec3(1.),vec3(1.13,.88,.80),ri*.6);
c.rgb=c.rgb*(1.-l.a*min(e,1.))+l.rgb*min(e,1.)+l.rgb*max(e-1.,0.)*.8;c.rgb=c.rgb*(1.-k.a)+k.rgb*min(e+.15,1.25);
float n=0.;n+=texture2D(a,v+vec2(-.005,-.007)).a+texture2D(a,v+vec2(-.010,-.013)).a+texture2D(a,v+vec2(-.017,-.021)).a+texture2D(a,v+vec2(.008,-.011)).a+texture2D(a,v+vec2(.015,-.019)).a;n*=.2;
float b=exp(-pow((v.y-cy)*8.,2.))*ch,s=exp(-pow((v.y-cy-.22)*15.,2.))*ch,w=1.-.65*dot(c.rgb,vec3(.333));
c.rgb+=hot*c.a*w*(b*.34+s*.20+(1.-n)*ch*.62);c.a=max(c.a,0.);gl_FragColor=c;}`;
  const PV = 'attribute vec4 p;attribute vec2 k;varying vec2 z;void main(){gl_Position=vec4(p.xy,0.,1.);gl_PointSize=p.z;z=vec2(k.x,p.w);}';
  const PF = `precision mediump float;varying vec2 z;uniform vec3 hot;
void main(){vec2 d=gl_PointCoord*2.-1.;float r=length(d),k=z.x;
if(k<.5){float f=exp(-r*r*3.2)*z.y;gl_FragColor=vec4(mix(hot,vec3(1.,.95,.7),exp(-r*r*14.))*f,0.);return;}
if(k<2.5&&k>1.5){float f=max(0.,1.-r);f*=f*z.y*.5;gl_FragColor=vec4(vec3(.86,.77,.60)*f,f);return;}
vec2 e=vec2(d.x*.8+d.y*.6,d.y*.8-d.x*.6);float q=max(abs(e.x)*1.15,abs(e.y)*1.5+e.x*.25),m=1.-smoothstep(.72,.86,q),o=1.-smoothstep(.52,.62,q);
vec3 b=k<1.5?vec3(.60,.54,.44):vec3(.98,.70,.22);b*=.72+.5*step(e.y,e.x*.6-.05)+.35*exp(-dot(e+.25,e+.25)*9.);b=mix(k<1.5?vec3(.16,.12,.10):vec3(.29,.15,.05),b,o);float f=m*z.y;gl_FragColor=vec4(b*f,f);}`;
  const make = (cv, img, rig, hot) => {
    const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); if (!gl) return null;
    const prog = (v, f) => { const P = gl.createProgram(); for (const [t, x] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, x); gl.compileShader(h); gl.attachShader(P, h); } gl.linkProgram(P); return gl.getProgramParameter(P, gl.LINK_STATUS) ? P : null; };
    const A = prog(VS, FS), B = prog(PV, PF); if (!A || !B) { battleFxBoostReleaseGL(gl); return null; }
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    const tex = (i, u) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); if (i) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); };
    img.forEach(tex);
    const n = (G + 1) * (G + 1), P = new Float32Array(n * 2), Q = new Float32Array(n * 2), I = new Uint16Array(G * G * 6); let j = 0;
    for (let y = 0; y <= G; y++) for (let x = 0; x <= G; x++) { const i = y * (G + 1) + x; Q[i * 2] = x / G; Q[i * 2 + 1] = y / G; if (x < G && y < G) { I.set([i, i + 1, i + G + 1, i + 1, i + G + 2, i + G + 1], j); j += 6; } }
    const buf = (t, d, u) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, u); return b; }, bp = buf(gl.ARRAY_BUFFER, P, gl.DYNAMIC_DRAW), bq = buf(gl.ARRAY_BUFFER, Q, gl.STATIC_DRAW); buf(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW);
    const MAX = 90, D = new Float32Array(MAX * 6), bd = buf(gl.ARRAY_BUFFER, D, gl.DYNAMIC_DRAW), bits = [], U = {}; for (const k of ['a', 'g', 'r', 'gi', 'ri', 'ch', 'cy', 'hot']) U[k] = gl.getUniformLocation(A, k); const hotB = gl.getUniformLocation(B, 'hot');
    const a0 = gl.getAttribLocation(A, 'p'), a1 = gl.getAttribLocation(A, 'q'), b0 = gl.getAttribLocation(B, 'p'), b1 = gl.getAttribLocation(B, 'k'); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
    const cx = (x) => (x / 1000 + M) / W * 2 - 1, cy = (y) => 1 - (y / 1000 + M) / W * 2, add = (k, x, y, vx, vy, s, life) => { if (bits.length < MAX) bits.push({ k, x, y, vx, vy, s, life, t: 0 }); }, o = [0, 0]; let owe = 0;
    return {
      draw(t, dt, m) {
        if (gl.isContextLost()) return false; const z = rig.pose(t, m), c = t % rig.period, px = cv.width / W / 1000;
        for (let i = 0; i < n; i++) { const x = Q[i * 2] * 1000, y = Q[i * 2 + 1] * 1000; o[0] = x; o[1] = y; rig.move(o, x, y, z); P[i * 2] = cx(o[0]); P[i * 2 + 1] = cy(o[1]); }
        let hit = 0; for (const b of rig.beats) { const d = c - b; if (d >= 0) hit = Math.max(hit, Math.exp(-d * 3.4)); }
        gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(A);
        gl.uniform1i(U.a, 0); gl.uniform1i(U.g, 1); gl.uniform1i(U.r, 2); gl.uniform1f(U.gi, (img[2] ? .84 + .42 * hit : .82 + .18 * Math.sin(t * 1.75)) + .15 * m.rage); gl.uniform1f(U.ri, m.rage); gl.uniform1f(U.ch, m.charge); gl.uniform1f(U.cy, 1.15 - (t * .62 % 1) * 1.45); gl.uniform3fv(U.hot, hot);
        gl.bindBuffer(gl.ARRAY_BUFFER, bp); gl.bufferSubData(gl.ARRAY_BUFFER, 0, P); gl.enableVertexAttribArray(a0); gl.vertexAttribPointer(a0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, bq); gl.enableVertexAttribArray(a1); gl.vertexAttribPointer(a1, 2, gl.FLOAT, false, 0, 0); gl.drawElements(gl.TRIANGLES, I.length, gl.UNSIGNED_SHORT, 0);
        owe += dt; while (owe > .1) { owe -= .1; rig.emit(c, add, m); if (m.charge > .3) { const q = Math.random() * 6.283, d = 300 + Math.random() * 170; add(0, 480 + Math.cos(q) * d, 520 + Math.sin(q) * d, -Math.cos(q) * d * 1.1, -Math.sin(q) * d * 1.1, 9 + Math.random() * 9, .8); } }
        let k = 0; for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; if (b.t >= b.life) { bits.splice(i, 1); continue; } if (b.k === 1 || b.k === 3) b.vy += 620 * dt; else if (b.k === 2) b.vy += 130 * dt; b.x += b.vx * dt; b.y += b.vy * dt; const f = b.t / b.life; D.set([cx(b.x), cy(b.y), b.s * px * 2 * (b.k === 2 ? 1 + f * 1.6 : 1), Math.min(1, f * 9) * (b.k === 0 ? 1 - f : Math.min(1, (1 - f) * 4)), b.k, 0], k++ * 6); }
        if (k) { gl.useProgram(B); gl.uniform3fv(hotB, hot); gl.bindBuffer(gl.ARRAY_BUFFER, bd); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D.subarray(0, k * 6)); gl.enableVertexAttribArray(b0); gl.vertexAttribPointer(b0, 4, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(b1); gl.vertexAttribPointer(b1, 2, gl.FLOAT, false, 24, 16); gl.drawArrays(gl.POINTS, 0, k); }
        return true;
      },
      free() { battleFxBoostReleaseGL(gl); },
    };
  };
  return { make, usable: () => typeof BATTLE_FX_BOOST !== 'undefined' && BATTLE_FX_BOOST.usable() };
})();
const BeatQuestFoePuppet = ({ art, kind, hot, mode, onReady }) => {
  const ref = React.useRef(null), now = React.useRef(mode); now.current = mode;
  React.useEffect(() => {
    const cv = ref.current; let dead = false, K = null, raf = 0, last = 0, t = 0, c = 0, rg = now.current.rage, wk = now.current.weak; if (!cv) return undefined;
    const load = (u) => new Promise((ok, ng) => { if (!u) { ok(null); return; } const i = new Image(); i.onload = () => ok(i); i.onerror = ng; i.src = u; });
    const stop = () => { cancelAnimationFrame(raf); if (K) { K.free(); K = null; } };
    const tick = (at) => { if (dead) return; raf = requestAnimationFrame(tick); const d = at - last; if (d < 30) return; last = at; // 1秒に30コマまで
      const root = cv.closest('[data-beat-quest-battle]'); if (document.hidden || root && root.hasAttribute('data-bq-scene-wait')) return; // 技の場面で隠れている間は描かない
      const s = Math.min(.05, d / 1000), m = now.current, go = (a, b, r) => a + Math.max(-s * r, Math.min(s * r, b - a)); t += s * (1 + .45 * rg); c = go(c, m.charge, 1.6); rg = go(rg, m.rage, 1.2); wk = go(wk, m.weak, 1);
      if (!K.draw(t, s, { charge: c, rage: rg, weak: wk })) { dead = true; stop(); onReady(false); } };
    Promise.all([art.body, art.glow, art.rage].map(load)).then((L) => { if (dead) return; const px = Math.min(900, Math.round(cv.clientWidth * Math.min(2, window.devicePixelRatio || 1))); if (!px) return; cv.width = cv.height = px; try { K = BEAT_QUEST_FOE_GL.make(cv, L, BEAT_QUEST_FOE_RIG[kind], hot); } catch (e) { K = null; } if (!K) return; K.draw(0, 0, { charge: 0, rage: rg, weak: wk }); onReady(true); raf = requestAnimationFrame(tick); }).catch(() => {});
    return () => { dead = true; stop(); };
  }, [art, kind]);
  return <canvas ref={ref} className="puppet" aria-hidden="true" />;
};
const BeatQuestFoeStage = ({ foe, stage, down, turn }) => {
  const [bad, setBad] = React.useState(false), [live, setLive] = React.useState(false), can = React.useRef(BEAT_QUEST_FOE_GL.usable()).current;
  const r = foe.hp / Math.max(1, foe.hpMax), mood = down ? 'down' : r <= .25 ? 'rage weak' : r <= .5 ? 'rage' : '';
  const v = { '--s': stage.s, '--x': stage.x, '--ft': stage.foot, '--sS': stage.sS, '--xS': stage.xS, '--sW': stage.sW, '--xW': stage.xW, '--shade': `url('${stage.art.shade}')` };
  return (<>
    <i className="bqfl-sun" aria-hidden="true" />
    <div className={`bqp-foe-art bqfl ${stage.kind} ${mood}${live && !down ? ' live' : ''}`} data-beat-quest-foe-stage={stage.no} style={v}>
      <i className="shade" />
      {!down ? <><i className="dust d1" /><i className="dust d2" /><i className="dust d3" /></> : null}
      <div className="body">
        <img className={`art${down ? ' down' : ''}`} src={bad ? beatQuestMonImg(foe.look) : stage.art.body} onError={() => setBad(true)} alt="" draggable={false} />
        {!down && !bad ? <><img className="glow" src={stage.art.glow} alt="" draggable={false} />{stage.art.rage ? <img className="ragecrack" src={stage.art.rage} alt="" draggable={false} /> : null}</> : null}
      </div>
      {can && !down && !bad ? <BeatQuestFoePuppet art={stage.art} kind={stage.kind} hot={stage.hot} mode={{ charge: turn ? 1 : 0, rage: r <= .5 ? 1 : 0, weak: r <= .25 ? 1 : 0 }} onReady={setLive} /> : null}
    </div>
  </>);
};
// ボスの登場: 影が立つ → 足音が2つ(近づくたびに大きく・地面が沈んで、ちりが上がる) → 光が当たって名前と一緒に大きく出る。
// 初めて会った時は約2.9秒、この画面を開いている間の2回目からは約1.3秒。技の演出の段が「短く」なら短い方、「なし」なら出さない。押すと飛ばせる
const BEAT_QUEST_FOE_MET = new Set();
const beatQuestFoeFxMode = () => (typeof beatQuestFxMode === 'function' ? beatQuestFxMode() : 'full');
const BeatQuestFoeEntrance = ({ b, stage, onDone }) => {
  const long = React.useRef(!BEAT_QUEST_FOE_MET.has(b.foe.look) && beatQuestFoeFxMode() === 'full').current, hit = long ? 1500 : 240;
  React.useEffect(() => { BEAT_QUEST_FOE_MET.add(b.foe.look); const dB = BEAT_QUEST_SE.master, on = typeof Audio_ === 'object' && Audio_ && typeof Audio_.fgPlaySeFile === 'function', T = [];
    if (on) for (const [at, key, db] of long ? [[0, 'boss-rise', -9], [490, 'k-quake-2', -7], [1040, 'k-quake-1', -3], [hit, 'boss-slam', 0], [hit + 20, 'low-3', -3]] : [[0, 'foe-wave', -6], [hit, 'boss-slam', -1]]) T.push(setTimeout(() => Audio_.fgPlaySeFile(beatQuestSeFile(key), { db: dB + db, now: true }), at));
    T.push(setTimeout(onDone, long ? 2900 : 1300)); return () => T.forEach(clearTimeout); }, []);
  return (
    <div className={`bqfi${long ? ' long' : ''}`} data-beat-quest-boss-intro={long ? 'long' : 'short'} onClick={onDone}>
      <div className="ground"><i className="sky" /><i className="sun" />
        <div className="art"><i className="pit" /><img className="dark" src={stage.art.body} alt="" draggable={false} /><img className="lit" src={stage.art.body} alt="" draggable={false} /><img className="eyes" src={stage.art.glow} alt="" draggable={false} /></div>
        {long ? ['s1', 's2', 's3'].map((k) => <i key={k} className={`step ${k}`}><i /><i /><i /></i>) : <i className="step s3"><i /><i /><i /></i>}
      </div>
      <p><small>ボス</small><b>{beatQuestFoeNameWrap(b.foe.name)}</b></p>
    </div>
  );
};
const BEAT_QUEST_FOE_STAGE_CSS = `
.bqfl-sun{position:absolute;inset:0;pointer-events:none;background:radial-gradient(46% 40% at 57% 34%,#fff1b87a,#ffd98a30 55%,transparent 78%),linear-gradient(#2b1a3a70,#2b1a3a24 34%,transparent 52%),radial-gradient(90% 80% at 56% 46%,transparent 52%,#160c1c8c)}
.bqp-foe-art.bqfl{--z:min(calc(var(--s)*1cqh),97cqw);width:var(--z);height:var(--z);right:auto;left:calc(var(--x)*1cqw - var(--z)/2);top:calc(var(--ft)*1cqh - var(--z)*.957);transform-origin:50% 96%;pointer-events:none}
.bqp-foe-art.bqfl img{filter:none;animation:none}
.bqp-field.foeturn .bqp-foe-art.bqfl{transform:scale(1.06)}
.bqp-foe-art.bqfl::before{left:8%;right:8%;bottom:-1.5%;height:12%;background:radial-gradient(50% 50%,#0f0806d9,#0f08067a 56%,transparent)}
.bqfl .body{position:absolute;inset:0;transform-origin:50% 96%;animation:bqflBreath 3.6s ease-in-out infinite;will-change:transform}
.bqfl .shade{position:absolute;left:0;right:0;top:93%;height:44%;background:var(--shade) center/100% 100% no-repeat;opacity:.5;transform:skewX(-9deg);transform-origin:50% 0}
.bqfl .puppet{position:absolute;left:-12%;top:-12%;width:124%;height:124%;opacity:0}
.bqfl.live .puppet{opacity:1}.bqfl.live .body{visibility:hidden}.bqfl.live :is(.body,img){animation:none!important}
.bqfl img.glow{animation:bqflGlow 3.6s ease-in-out infinite!important}
.bqfl.rock img.glow{animation:bqflDrum 2.8s ease-out infinite!important}
.bqfl img.ragecrack{opacity:0;transition:opacity .8s}
.bqfl.rage img.ragecrack{opacity:1}
.bqfl.rage .body{animation-duration:1.9s}
.bqfl.rage.weak .body{animation:bqflSway 2.6s ease-in-out infinite}
.bqfl .dust{position:absolute;left:var(--dx);top:88%;width:38%;height:15%;border-radius:50%;background:radial-gradient(50% 50%,#ead9b5c4,#d9c39a66 48%,transparent);opacity:.5}
.bqfl .d1{--dx:2%;--go:-16%}.bqfl .d2{--dx:60%;--go:16%}.bqfl .d3{--dx:31%;--go:0%}
.bqfl.rock .dust{animation:bqflDust 2.8s ease-out infinite}
.bqfl.crumb .dust{animation:bqflDust 3.6s ease-out infinite}
@keyframes bqflBreath{50%{transform:scale(1.014,1.03)}}
@keyframes bqflSway{0%,100%{transform:rotate(-1.6deg)}30%{transform:rotate(1.1deg) scale(1.01,.985)}62%{transform:rotate(1.8deg)}80%{transform:rotate(-.4deg) scale(1.008,.99)}}
@keyframes bqflGlow{0%,100%{opacity:.72}50%{opacity:1}}
@keyframes bqflDrum{0%{opacity:.62}5%{opacity:1}28%{opacity:.68}38%{opacity:.95}44%{opacity:.8}50%{opacity:1}84%,100%{opacity:.62}}
@keyframes bqflDust{0%{opacity:.2;transform:scale(.72,.6)}12%{opacity:.85}60%,100%{opacity:.12;transform:translate(var(--go),-22%) scale(1.24,1.1)}}
.bqp-main:not(.bqp-wide) .bqp-sub{flex-flow:row wrap;align-items:center;max-width:36cqw}
@container bqcamp (max-height:655px){.bqp-main:not(.bqp-wide) .bqp-sub{max-width:none;flex-flow:column;align-items:flex-start}.bqp-foe-art.bqfl{--z:calc(var(--sS)*1cqh);left:calc(var(--xS)*1cqw - var(--z)/2);top:calc(99cqh - var(--z)*.957)}}
.bqp-wide .bqp-foe-art.bqfl{--z:calc(var(--sW)*1cqh);width:var(--z);height:var(--z);right:auto;left:calc(var(--xW)*1cqw - var(--z)/2);top:calc(98cqh - var(--z)*.957)}
.bqv-camp .bqp-wide .bqp-sub>.steps+.tag,.bqv-camp .bqp-wide .bqp-sub>.tag:first-of-type{position:static} /* 横は、苦手の札をダメージの数字に重ねない */
@media(prefers-reduced-motion:reduce){.bqfl .body,.bqfl .dust{animation:none!important}}
.bqfi{position:absolute;inset:0;z-index:8;overflow:hidden;container:bqfi / size;background:#0b0710;animation:bqfiOut var(--d) linear both}
.bqfi .ground{position:absolute;inset:0;animation:bqfiQuake var(--hit) linear both,bqfiLand .5s var(--hit) ease-out}
.bqfi .sky{position:absolute;inset:-3%;background:linear-gradient(#0b0710d9,#1c0f1a66 45%,#0b0710e6),var(--bq-ch2-battle-bg,url('images/ui/beat-quest-battle/battle-bg.png')) center 62%/cover no-repeat}
.bqfi .sun{position:absolute;left:50%;top:38%;width:150cqmax;height:150cqmax;margin:-75cqmax 0 0 -75cqmax;background:repeating-conic-gradient(from 5deg,#ffcf6a30 0 6deg,transparent 6deg 18deg);-webkit-mask-image:radial-gradient(closest-side,#000 6%,#0007 36%,transparent 66%);mask-image:radial-gradient(closest-side,#000 6%,#0007 36%,transparent 66%);opacity:0;animation:bqfiSun .6s var(--hit) ease-out both}
.bqfi .art{position:absolute;left:-9%;right:-9%;top:4%;height:71%;transform-origin:50% 100%;animation:bqfiWalk var(--hit) linear both}
.bqfi .art img{position:absolute!important;inset:0;width:100%!important;height:100%!important;max-width:none;object-fit:contain;object-position:center bottom}
.bqfi .art .pit{position:absolute;left:20%;right:20%;bottom:-3%;height:12%;border-radius:50%;background:radial-gradient(50% 50%,#050304e0,#05030480 55%,transparent)}
.bqfi .art .dark{filter:brightness(0);animation:bqfiHide .16s var(--hit) linear both}
.bqfi .art .lit{opacity:0;animation:bqfiShow .12s var(--hit) linear both}
.bqfi .art .eyes{animation:bqfiEyes var(--d) linear both}
.bqfi .step{position:absolute;left:50%;bottom:25%;width:0;height:0;--at:.49s;--k:.6}.bqfi .step.s2{--at:1.04s;--k:.85}.bqfi .step.s3{--at:var(--hit);--k:1.25}
.bqfi .step i{position:absolute;width:calc(58cqmin*var(--k));height:calc(22cqmin*var(--k));margin:calc(-11cqmin*var(--k)) 0 0 calc(-29cqmin*var(--k));border-radius:50%;background:radial-gradient(50% 50%,#d9c39ad0,#a98f6680 45%,transparent);opacity:0;animation:bqfiDust .75s var(--at) cubic-bezier(.12,.7,.3,1) both}
.bqfi .step i:nth-child(1){--go:-62%}.bqfi .step i:nth-child(2){--go:62%}.bqfi .step i:nth-child(3){--go:0%}
.bqfi p{position:absolute;left:0;right:0;top:70%;margin:0;padding:12px 10px 15px;text-align:center;color:#fff3d6;border:0 solid transparent;border-image:url('images/ui/beat-quest-battle/battle-threat.png') 24 fill / 14px / 0 stretch;animation:bqfiName .28s calc(var(--hit) + .04s) cubic-bezier(.15,.9,.3,1) both}
.bqfi small{display:block;font:900 14px/1.3 var(--bq-serif);color:#ffd58a;letter-spacing:.2em}.bqfi b{display:block;font:900 min(12cqw,50px)/1.15 var(--bq-serif);word-break:keep-all;overflow-wrap:anywhere;text-wrap:balance}
.bqfi:not(.long){--d:1.3s;--hit:.24s}.bqfi.long{--d:2.9s;--hit:1.5s}.bqp-wide .bqfi .art{height:76%;top:0}.bqp-wide .bqfi p{top:66%;padding:6px 10px 8px}
@keyframes bqfiOut{0%,88%{opacity:1}100%{opacity:0;visibility:hidden}}
@keyframes bqfiSun{from{opacity:0;transform:scale(.7)}to{opacity:1;transform:rotate(5deg)}}
@keyframes bqfiWalk{0%{transform:scale(.52) translateY(-6%);opacity:0}14%{opacity:1}30%{transform:scale(.56) translateY(-7%)}34%{transform:scale(.67,.62) translateY(-2%)}39%{transform:scale(.66) translateY(-4%)}66%{transform:scale(.7) translateY(-5%)}70%{transform:scale(.86,.79) translateY(0)}75%,92%{transform:scale(.84) translateY(-2%)}100%{transform:none}}
.bqfi:not(.long) .art{animation-name:bqfiJump}.bqfi:not(.long) .ground{animation-name:none,bqfiLand}@keyframes bqfiJump{from{transform:scale(.8) translateY(-3%)}}
@keyframes bqfiQuake{0%,32%{transform:none}35%{transform:translateY(1.1%)}40%,68%{transform:none}71%{transform:translateY(1.9%)}77%,100%{transform:none}}
@keyframes bqfiLand{0%{transform:none}16%{transform:translateY(2.8%)}40%{transform:translateY(-.7%)}100%{transform:none}}
@keyframes bqfiDust{0%{opacity:0;transform:scale(.3,.3)}18%{opacity:.95}100%{opacity:0;transform:translate(var(--go),-34%) scale(1.5,1.25)}}
@keyframes bqfiHide{to{opacity:0}}@keyframes bqfiShow{to{opacity:1}}@keyframes bqfiEyes{0%,18%{opacity:0}26%,100%{opacity:1}}
@keyframes bqfiName{from{transform:translateX(-110%)}}
@media(prefers-reduced-motion:reduce){.bqfi *{animation-duration:.01s!important;animation-delay:0s!important}.bqfi :is(.sun,.step){display:none}}
`;
