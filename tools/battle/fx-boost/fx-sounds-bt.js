// ふだんの技の音の表(se-bt2-◯ 51本・社長「この音で入れる」12/22)。技の型(recipeOf・foeDef の名前)→ どの音を、いつ鳴らすか。音を替える時は R の表だけを直す
//   FXBt.list(act, { rk 型, el 属性, unique 必殺か, crit 会心か, res 結果 }) = [[始まりからの ms, 音のファイル, 大きさ], …]
//     act = 技の組み立て({ I 当たり, hits 2発目からの遅れ, se もとの音の時刻 })。el は 10属性(strike slash fire water bolt ice plant holy dark magic)か、敵の表の1字(f w b y d m)
(() => {
  // 型: [体の音 p-◯(無ければ '')、鳴らす所(hit = 当たるたび / go = 出す時)、属性が無い技の当たりの音]
  const R = {
    punch: ['punch', 'hit', 'strike'], onetwo: ['jab', 'hit', 'strike'], dempsey: ['jab', 'hit', 'strike'], flurry: ['jab', 'hit', 'strike'], kick: ['kick', 'hit', 'strike'],
    charge: ['tackle', 'hit', 'strike'], tumble: ['tackle', 'hit', 'strike'], spinner: ['tackle', 'hit', 'strike'], tail: ['kick', 'hit', 'strike'], wobble: ['tackle', 'hit', 'strike'],
    squash: ['stomp', 'hit', 'strike'], topple: ['stomp', 'hit', 'strike'], airroll: ['stomp', 'hit', 'strike'], dive: ['tackle', 'hit', 'slash'], tremor: ['stomp', 'go', 'strike'], stomp: ['stomp', 'hit', ''], rock: ['stomp', 'hit', 'strike'],
    judo: ['throw', 'go', 'strike'], skydrop: ['throw', 'go', 'strike'], card: ['throw', 'go', 'slash'], root: ['stomp', 'go', 'plant'],
    lick: ['lick', 'hit', ''], kiss: ['kiss', 'go', 'magic'], bite: ['bite', 'hit', 'slash'], claw: ['claw', 'hit', 'slash'], bclaw: ['claw', 'hit', 'slash'],
    slash: ['slash', 'hit', 'slash'], square: ['slash', 'hit', 'slash'], blink: ['slash', 'hit', 'dark'], lance: ['slash', 'hit', 'slash'], slash2: ['slash', 'hit', 'slash'], bshadow: ['slash', 'hit', 'dark'],
    cannon: ['shoot', 'go', 'strike'], needle: ['shoot', 'go', 'slash'], fart: ['shoot', 'go', 'strike'], ray: ['beam', 'go', 'magic'], glare: ['beam', 'go', 'magic'], bbeam: ['beam', 'go', 'dark'], light2: ['beam', 'go', 'holy'],
    sing: ['sing', 'go', 'magic'], boo: ['', 'hit', 'magic'], psyche: ['', 'hit', 'magic'], mist: ['', 'hit', 'dark'], breath: ['', 'hit', 'fire'], bubble: ['', 'hit', 'water'], storm: ['', 'hit', 'plant'], rain: ['', 'hit', 'strike'], zap: ['', 'hit', 'bolt'],
    fire2: ['', 'hit', 'fire'], water2: ['', 'hit', 'water'], ice2: ['', 'hit', 'ice'], leaf2: ['', 'hit', 'plant'], dark2: ['', 'hit', 'dark'], magic2: ['', 'hit', 'magic'], strike2: ['punch', 'hit', 'strike'], nova: ['', 'hit', 'magic'],
    bfist: ['punch', 'hit', 'strike'], brush: ['punch', 'hit', 'strike'], party: ['', 'hit', 'strike'],
    // 相手に当てない物: 音を1つだけ
    power: ['=buff'], cover: ['=guard'], roar: ['=enemy-big'], gather: ['=c-dark'], lock: ['=c-dark'], heal: ['=heal'],
    // 自分の音を持つ物(映像の音・fx-sounds.js)。ここでは鳴らさない
    bbreath: null, bruin: null,
  };
  const EL = { f: 'fire', w: 'water', b: 'bolt', y: 'holy', d: 'dark', k: 'dark', m: 'magic', i: 'ice', p: 'plant', h: 'holy' }, ALL = ['strike', 'slash', 'fire', 'water', 'bolt', 'ice', 'plant', 'holy', 'dark', 'magic'], F = (n) => `audio/se-bt2-${n}.mp3`;
  const list = (act, { rk, el, unique, crit, res = 'hit' } = {}) => { const r = R[rk]; if (r === null) return []; if (!r) return [[act.I, F('h-strike'), .9]]; if (r[0][0] === '=') return [[Math.min(act.I || 0, 120), F(r[0].slice(1)), .9]];
    const [p, at, base] = r, e = ALL.includes(el) ? el : EL[el] || base, hits = act.hits && act.hits.length ? act.hits : [0], last = Math.max(...hits), go = ((act.se || []).map((x) => x[0]).filter((t) => t > 120 && t < act.I - 40).pop()) || Math.max(0, act.I - 180), o = [];
    if (unique && e) o.push([0, F(`c-${e}`), .8]);
    if (p && at === 'go') o.push([go, F(`p-${p}`), .8]);
    if (res === 'evade') return o; if (res === 'guard' || res === 'reflect') { o.push([act.I + last, F('guard'), 1]); return o; } if (res === 'absorb') { o.push([act.I + last, F('heal'), .8]); return o; }
    if (p && at === 'hit') { let t0 = -999; for (const h of hits.slice().sort((a, b) => a - b)) if (h - t0 >= 90) { o.push([act.I + h, F(`p-${p}`), unique ? .7 : .85]); t0 = h; } } // 90ms より細かい連打は、間引く
    if (e) o.push([act.I + (unique ? last : hits[0]), F(`${unique ? 'b' : 'h'}-${e}`), p && at === 'hit' && !unique ? .6 : 1]); if (crit) o.push([act.I + last, F('crit'), .9]); return o; };
  const T = { R, list }; if (typeof module !== 'undefined' && module.exports) module.exports = T; else window.FXBt = T;
})();
