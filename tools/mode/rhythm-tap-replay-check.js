// node tools/mode/rhythm-tap-replay-check.js
// 実装の照合、capture、演奏面のリスナーを仮想時刻で動かし、判定に渡る入力を調べる。
// 端末の通知順を模す試験。特定の実機でこの順が出たという意味ではない。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.resolve(__dirname, '../../monster-hero', file), 'utf8');
const data = read('data/rhythm-mode.js');
const play = read('src/parts/30-rhythm-play.jsx');
function part(src, from, until) {
  const a = src.indexOf(from), b = src.indexOf(until, a);
  assert(a >= 0 && b > a, '入力処理の位置を確認 ' + from);
  return src.slice(a, b);
}
const script = new vm.Script([
  part(data, 'const RHYTHM_TOUCH_BRIDGE_WAIT_MS=', 'const RHYTHM_TOUCH_BRIDGE='),
  part(data, 'const RHYTHM_TOUCH_BRIDGE=', '\n})();') + '\n})();',
  part(play, 'const nowMs=()=>typeof performance', 'const touchTypes='),
  part(play, 'const syncTouches=e=>', 'RHYTHM_GESTURE_RUNTIME.invalidateAreaRect();'),
  '({onTouchStart, onPointerDown, onPointerUp, syncTouches, sweep, bridge:RHYTHM_TOUCH_BRIDGE})',
].join('\n'));
const noop = () => {};
function scenario() {
  let clock = 1000;
  const area = {contains: t => t === area};
  const current = {activePointers: new Map(), notes: []}, keys = [], batches = [], ended = [];
  const api = script.runInNewContext({
    playing: () => true, area, playAreaRef: {current: area}, runRef: {current}, touchSweepRef: {},
    liveTouchSubLanesRef: {}, liveTouchSkySubLanesRef: {}, performance: {now: () => clock},
    setTimeout: noop, pressedLanesNow: noop, setPressedLanes: noop, inputAreaRect: noop,
    rhythmTouchPlatform: () => 'ios', rhythmTouchFixOn: () => true, rhythmRevealedAgeMs: x => x,
    rhythmInputKey: (type, id) => type + ':' + id, rhythmInputAgeMs: stamp => clock - stamp,
    rhythmLaneAtPoint: () => 1, rhythmSubLaneCoordinateAtPoint: () => 3, inputPoint: (x,y) => ({x,y}),
    rhythmSkyGroundFeedback: () => true, rhythmSkyTouch: () => false, rhythmSubLaneCoordinateAtLineIfBelow: noop,
    RHYTHM_PERF: {touchStart: noop, touchCancel: noop}, RHYTHM_INPUT_REC: {event: noop},
    RHYTHM_TIMING_DIAG: {liveTouches: noop, revealed: noop}, RHYTHM_TOUCH_BACK_MS: 1500,
    RHYTHM_MISSING_TOUCH_CONFIRM_MS: 120, inputMoves: noop,
    inputStarts: list => { batches.push(list.length); for (const s of list) keys.push(s.inputKey); },
    inputEnds: list => { for (const s of list) ended.push(s.inputKey); },
  });
  const finger = (identifier, clientX = 100, target = area) => ({identifier, clientX, clientY: 300, target});
  const touch = (type, timeStamp, changedTouches, touches, arrival = timeStamp) => {
    clock = arrival;
    const event = {type: 'touch' + type, timeStamp, changedTouches, touches};
    if (type === 'start') api.onTouchStart(event);
    api.syncTouches(event);
  };
  function pointer(method, id, stamp, x = 100, arrival = stamp) {
    clock = arrival;
    api[method]({pointerId:id, timeStamp:stamp, pointerType:'touch', clientX:x, clientY:300, target:area});
  }
  return {keys, batches, ended, current, touch, finger, bridge:api.bridge,
    down: (...args) => pointer('onPointerDown', ...args), up: (...args) => pointer('onPointerUp', ...args),
    sweep: t => { clock = t; api.sweep(); }};
}
let count = 0, failed = 0;
function check(title, expected, run) {
  const s = scenario();
  count++;
  try {
    run(s, s.finger(1), s.finger(2), s.finger(3, 240));
    s.sweep(1900);
    assert.deepEqual(s.keys, expected);
    console.log('OK', title, s.keys.join(' '));
  } catch (e) {
    failed++;
    console.error('NG', title, s.keys.join(' '), e.message);
  }
}
for (const end of ['end','cancel']) {
  check(end + ' 後、近くの新しい pointer だけの打鍵を拾う', ['touch:1','pointer:2'], (s,a) => {
    s.touch('start',1000,[a],[a]); s.touch(end,1020,[a],[]);
    s.down(2,1120,115); s.up(2,1140);
  });
}
check('取り戻し待ちの指を離した直後の別の touch', ['touch:2','pointer:1'], (s,a,b) => {
  s.down(1,1000); s.up(1,1010); s.touch('start',1035,[b],[b]); s.touch('end',1050,[b],[]);
});
check('長押し中、追加した指が changedTouches にだけある', ['touch:3','touch:2'], (s,a,b,c) => {
  s.touch('start',1000,[c],[c]);
  s.current.activePointers.set('touch:3',0); s.current.notes.push({type:'HOLD',done:false});
  s.down(2,1020); s.touch('start',1020,[b],[c]); s.up(2,1040); s.touch('end',1040,[b],[c]);
  assert.deepEqual(s.ended,['touch:2']);
  assert(s.current.activeTouchInputs.has('touch:3'));
  assert.deepEqual(Array.from(s.bridge.snapshot().endOnly),[0,0]);
});
check('別の指の開始で見えた指の後続通知を二重にしない', ['touch:1','touch:3'], (s,a,b,c) => {
  s.down(1,1000); s.down(3,1000,240);
  s.touch('start',1000,[a],[a,c]); s.touch('start',1005,[c],[a,c]); s.up(1,1030); s.up(3,1030);
});
check('先に補完し、遅れて届いた指を離した後の番号 0 の再使用', ['pointer:1','touch:0'], s => {
  const f=s.finger(0);
  s.down(1,1000); s.sweep(1050); s.touch('start',1000,[f],[f],1060);
  s.up(1,1070); s.touch('end',1070,[f],[]); s.down(2,1140); s.touch('start',1140,[f],[f]);
});
check('終了後に到着した同じ指の古い pointer は再入力しない', ['touch:1'], (s,a) => {
  s.touch('start',1000,[a],[a]); s.touch('end',1020,[a],[]);
  s.down(1,1000,100,1150); s.up(1,1020,100,1160);
});
check('終了後に到着した同じ指の古い touch は二重にしない', ['touch:1'], (s,a) => {
  s.down(1,1000); s.up(1,1010); s.touch('start',1000,[a],[a],1030);
});
check('8ms 以内のずれは元の組のまま', ['touch:1'], (s,a) => {
  s.touch('start',1000,[a],[a]); s.touch('end',1020,[a],[]); s.down(1,1028,100,1120);
});
check('同時押しはまとめて 1 回ずつ', ['touch:1','touch:3'], (s,a,b,c) => {
  s.down(1,1000); s.down(3,1000,240); s.touch('start',1000,[a,c],[a]); assert.deepEqual(s.batches,[2]);
});
check('離した通知、移動通知の差分、演奏面外からは押下を作らない', [], (s,a,b) => {
  s.touch('end',1000,[a],[]); s.touch('cancel',1010,[b],[]); s.touch('move',1020,[a],[]);
  s.touch('start',1030,[s.finger(4,100,{})],[]);
});
check('離しなしで消えた指の復帰を iPhone で再入力しない', ['touch:1','touch:3'], (s,a,b,c) => {
  s.touch('start',1000,[a],[a]); s.touch('start',1010,[c],[c]); s.touch('move',1030,[c],[a,c]);
});
check('離した指の古い start が遅着しても再度押し続けない', ['touch:3','touch:1','pointer:2'], (s,a,b,c) => {
  s.touch('start',990,[c],[c]); s.down(1,1000); s.touch('move',1002,[c],[a,c]);
  s.up(1,1010); s.touch('end',1010,[a],[c]); s.down(2,1020);
  s.touch('start',1000,[a],[c],1025); s.up(2,1030);
  assert(!s.current.activeTouchInputs.has('touch:1'));
});
check('他指の開始で見えた新しい指を補完済みの旧座標で消さない', ['pointer:1','touch:3','touch:2'], (s,a,b,c) => {
  s.down(1,1000); s.sweep(1050); s.touch('start',1120,[c],[c,b]); s.touch('start',1125,[b],[c,b]);
});
check('2打とも遅れて touch が到着した場合も別々に 1 回ずつ', ['pointer:1','pointer:2'], (s,a,b) => {
  s.down(1,1000); s.up(1,1020); s.down(2,1030); s.sweep(1050); s.up(2,1050);
  s.touch('start',1000,[a],[a],1065); s.sweep(1080); s.touch('end',1020,[a],[],1085);
  s.touch('start',1030,[b],[b],1095); s.touch('end',1050,[b],[],1115);
});
console.log(count-failed + '/' + count);
if (failed) process.exitCode = 1;
