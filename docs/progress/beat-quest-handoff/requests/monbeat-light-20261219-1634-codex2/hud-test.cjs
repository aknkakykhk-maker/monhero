// リポジトリ直下で node <このファイルへのパス>。配信 JS は読み取りのみ。
// React の呼び出し順、座標、段の算出を模擬。ブラウザの Layout や処理時間は測らない。
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const variant = require('./test-variant.cjs');
const src = fs.readFileSync('monster-hero/game-system.compiled.js', 'utf8');

function run(js) {
  new vm.Script(js);
  function part(start, end) {
    const a = js.indexOf(start), b = js.indexOf(end, a);
    assert.ok(a >= 0 && b > a, '配信 JS の対象範囲を確認 ' + start);
    return js.slice(a, b);
  }
  const combo = part('combo(el, value, tier) {\n      const C = st.combo;', '    comboPop()');
  const hooks = part('  const numRef = useRef(null)', '  if (settings.comboDisplay === false || !comboOn)');
  const gate = part('if (dirty || rect !== lastRect)', '      const ctx = stage.ctx,');
  let value = 0, update, rect = {width:390}, calls = 0;
  const effects = [], rows = [];
  const env = {
    st: {combo:{el:null,value:0,digits:0,tier:0,anchor:null}}, window:{},
    stageOk:true, comboRef:{current:null}, nowMs:()=>1,
    useRef:current=>({current}), useCallback:fn=>fn,
    React:{useLayoutEffect:fn=>effects.push(fn)},
    rhythmComboTier:n=>Math.floor(n/10), rhythmHudSetText:()=>{},
    hud:{get:()=>({combo:value}),subscribe:fn=>{update=fn;}},
    measured:()=>{calls++;},
  };
  const api = vm.runInNewContext(`(()=>{
    let dirty=true, lastRect=null;
    function measure(rect) {
      measured();
      st.combo.anchor=st.combo.value && st.combo.el ? {} : null;
      lastRect=rect; dirty=false;
    }
    const RHYTHM_STAGE_HUD={active:true,dirty(){dirty=true;},${combo}};
    ${hooks}
    return {setNumRef, invalidate:RHYTHM_STAGE_HUD.dirty, draw(rect){${gate}}};
  })()`,env);
  assert.equal(effects.length,2);
  effects[0]();
  const commit=effects[1], el={setAttribute(){}};
  function draw(label) {
    const before=calls;
    api.draw(rect);
    const c=env.st.combo;
    assert.equal(Boolean(c.anchor),Boolean(c.el && c.value),label);
    assert.equal(c.el,env.comboRef.current,label);
    rows.push({label,reads:calls-before,value:c.value,tier:c.tier,digits:c.digits,
      mounted:!!c.el,visible:!!c.anchor});
  }
  function show(n,label) {value=n; api.setNumRef(el); commit(); draw(label);}
  function change(n,label) {value=n; update(); draw(label);}
  function detach(label) {api.setNumRef(null); commit(); draw(label);}
  show(9,'初回表示');
  change(10,'桁と段の変更');
  change(0,'消失');
  detach('非表示を計測した後の参照解除');
  commit(); draw('次の独立した再描画');
  show(1,'再表示1');
  value=0; update(); detach('消失と同時に参照解除');
  show(3,'再表示2');
  detach('表示設定をオフ');
  show(2,'再表示3');
  change(0,'消失2');
  api.invalidate(); detach('別の再計測通知と重なった参照解除');
  show(2,'再表示4');
  change(0,'消失3');
  rect={width:408}; detach('幅変更と重なった参照解除');
  return rows;
}
const base = run(src), trial = run(variant(src,'hud'));
assert.equal(base.length,15);
for (const [i,row] of base.entries()) {
  assert.equal(row.reads,1,row.label);
  assert.deepEqual(trial[i],{...row,reads:i===3?0:1},row.label);
}
console.log('HUD 模擬 15/15 合格。再計測 15 → 14（省略は「'+base[3].label+'」のみ）。');
