// 事件簿の「場面が変わったのに前の音が残る・鳴りっぱなし・二重に鳴る」の見張り(r1130 社長「柱時計が1回なるとかなのになり続けてる」
//   「時計音が二重に聞こえるとこがある」「いびきみたいな音がいつまでもちょこちょこ鳴ってるとこがある」)。
//   node tools/novel/xmas-novel-sound-leftover-check.js
// 見るもの(ソースを読むだけ。ブラウザは使わない。合成の音は形だけの WebAudio の代わりで鳴らして長さを読む):
//   ① 素材庫の合成の音(MH_SE_SYNTH)は、台本・帯の音の表の回数で鳴らしても 15 秒以内に終わる。続く音(dur が Infinity)は止める口を持つ
//   ② 画面が鳴らす合成の音には、必ず止める口が付く(xmasNovelLibPlay が音ごとの口を作って止められるようにする)
//   ③ 場面が変わったら素材庫の音を静かに抜く・閉じる/既読飛ばしでも止める
//   ④ 環境音(14-audio.jsx の nvAmbient)の繰り返しは、全部 timers に入って止められ、替わった後の古い層は鳴らさない(nvAmb !== me で抜ける)
//   ⑤ 時計は一度に1つ: 選ぶのを待つ間は環境音の時計の層を抜く / 〔音:時計〕の行は、環境音の時計の層がある所では帯の時計を鳴らさない /
//      振り子の録音と下の胴鳴りは同じ瞬間に打つ
//   ⑥ 環境音の屋根のきしみが、人の声(いびき)の高さ(80〜260Hz)ののこぎり波でない
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
let ng = 0;
const check = (name, ok, extra) => { if (!ok || process.env.VERBOSE) console.log(`${ok ? 'OK' : 'NG'}: ${name}${extra !== undefined ? ` — ${extra}` : ''}`); if (!ok) ng += 1; };
const between = (src, a, b) => { const i = src.indexOf(a); const j = i >= 0 ? src.indexOf(b, i + a.length) : -1; return i >= 0 && j > i ? src.slice(i, j) : ''; };

// ---- 形だけの WebAudio(長さを読むだけ) ----
const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
const node = () => ({ connect(x) { return x || node(); }, disconnect() {}, start() {}, stop() {}, gain: param(), frequency: param(), detune: param(), Q: param(), playbackRate: param(), delayTime: param(), buffer: null, type: '', loop: false });
const fakeCtx = () => ({
  currentTime: 0, sampleRate: 8000, destination: node(),
  createGain: node, createOscillator: node, createBiquadFilter: node, createBufferSource: node, createConvolver: node, createDelay: node,
  createBuffer: (ch, n) => ({ getChannelData: () => new Float32Array(n) }),
});
const synthSrc = read('tools/art-sources/se-library/se-synth.js');
const box = { window: {}, setInterval: () => 1, clearInterval() {}, setTimeout: () => 1, clearTimeout() {} }; box.globalThis = box.window;
vm.runInNewContext(synthSrc, box);
const LIB = box.window.MH_SE_SYNTH;
const seSrc = read('monster-hero/src/parts/79-xmas-novel-se.jsx');
const optsSrc = between(seSrc, 'const XMAS_NOVEL_LIB_SYNTH = Object.freeze(', '\n});').replace('const XMAS_NOVEL_LIB_SYNTH = Object.freeze(', '');
const ob = {}; try { vm.runInNewContext(`this.O = (${optsSrc}\n});`, ob); } catch (e) { /* 下で止まる */ }
const OPTS = ob.O || {};
check('合成の音の表(XMAS_NOVEL_LIB_SYNTH)が読める', Object.keys(OPTS).length > 5);

// ① 長さ
const long = [];
const loops = [];
LIB.list.forEach(({ id }) => {
  [0, 1, 2, 3].forEach((n) => { // 台本の回数は3まで(鐘の打つ回数は帯の表が1打ずつ鳴らす)
    const o = { ...(OPTS[id] ? OPTS[id](n) : {}) };
    let h;
    try { h = LIB.play(id, fakeCtx(), null, o); } catch (e) { long.push(`${id}(${n}) 鳴らせない: ${e.message}`); return; }
    const d = h && h.dur;
    if (d === Infinity) { if (!(h && typeof h.stop === 'function')) loops.push(`${id}(${n})`); return; }
    if (!(Number.isFinite(d) && d <= 15)) long.push(`${id}(${n}) ${d}秒`);
  });
});
check('① 素材庫の合成の音は 15 秒以内に終わる(台本・帯の回数で)', !long.length, long.join(' / ') || `${LIB.list.length}音`);
check('① 続く音は止める口を持つ', !loops.length, loops.join(' '));
const chime = LIB.play('clockChime', fakeCtx(), null, {});
check('① 柱時計の鐘の1打は 7 秒以内で、止める口を持つ', chime && chime.dur <= 7 && typeof chime.stop === 'function', chime && `${chime.dur}秒`);

// ② 止める口
const libPlay = between(seSrc, 'const xmasNovelLibPlay = (kind, n, vol, more) => {', '\n};');
check('② 画面が鳴らす合成の音には、音ごとの口と止める口が付く', /const g = o\.ctx\.createGain\(\)/.test(libPlay) && /xmasNovelLibKeep\(\{[\s\S]*stop: \(fade = 0\.25\)/.test(libPlay));
check('② ファイルの音も止める口を残す(xmasNovelLibKeep)', /then\(xmasNovelLibKeep\)/.test(libPlay));

// ③ 場面替わり・閉じる・既読飛ばし
const screen = read('monster-hero/src/parts/79-screen-xmas-novel.jsx');
check('③ 場面が変わったら素材庫の音を静かに抜く', /seSceneRef\.current !== ambSceneId\) xmasNovelLibStopAll\(0\.8\)/.test(screen));
check('③ 閉じる・既読飛ばしでも止める', /alive = false; xmasNovelSeStop\(\); xmasNovelLibStopAll\(\)/.test(screen) && /if \(skip\) \{ xmasNovelSeStop\(\); xmasNovelLibStopAll\(\); \}/.test(screen));
check('③ 事件簿を閉じたら環境音も止める', /xmasNovelSetAmbient\('none'\); \}, \[\]\)/.test(screen));

// ④ 環境音の繰り返し
const au = read('monster-hero/src/parts/14-audio.jsx');
const amb = between(au, '  const nvAmbient = async (kindIn) => {', '\n  const nvAmbientResume');
check('④ 環境音の作りが読める', amb.length > 1000);
const rawTimers = (amb.match(/setTimeout\(|setInterval\(/g) || []).length;
const kept = (amb.match(/timers\.push\(set(Timeout|Interval)\(/g) || []).length;
const disposeOnly = (amb.match(/setTimeout\(\(\) => \{ nodes\.forEach/g) || []).length; // 古い層を片づけるだけの1回(鳴らさない)
check('④ 環境音の繰り返しは全部止められる(timers に入る)', kept >= 4 && rawTimers - kept <= disposeOnly, `timers ${kept} / 全部 ${rawTimers}(片づけ ${disposeOnly})`);
check('④ 替わったあとの古い層は鳴らさない(nvAmb !== me で抜ける)', (amb.match(/nvAmb !== me/g) || []).length >= 4);

// ⑤ 時計は一度に1つ
check('⑤ 選ぶのを待つ間は、環境音の時計の層を抜く', /if \(ambWait && Object\.prototype\.hasOwnProperty\.call\(XMAS_NOVEL_AMBIENT_NO_CLOCK, kind\)\)/.test(screen));
check('⑤ 〔音:時計〕の行は、環境音の時計の層がある所では帯の時計を鳴らさない', /if \(kind === 'tick' && xmasNovelAmbHasClock\(xmasNovelSeAmbBase\)\) return;/.test(screen) && /xmasNovelSeAmbBase = mode === 'read'/.test(screen));
const clockPlay = between(seSrc, 'const xmasNovelClockPlay = (ctx, out, tock, vol) => {', '\n};');
check('⑤ 振り子の録音と下の胴鳴りは同じ瞬間に打つ', /src\.start\(t\)/.test(clockPlay) && /'clockHeavy', ctx, g2, \{[^}]*at: t \}/.test(clockPlay));

// r1130(社長「カチカチ音って変えてないんだっけ？二重で鳴るの直ってない気がする」): 時計は録音の振り子1つに
check('⑤ 録音が読めているときは、録音の振り子だけ(下に合成を重ねない)', /if \(!buf && typeof window !== 'undefined' && window\.MH_SE_SYNTH\)/.test(clockPlay) && !/'clockWind'/.test(clockPlay));
check('⑤ 選ぶのを待つ間は、環境音の柱時計の層は打たない', /xmasNovelClockWaiting = true;/.test(screen) && /xmasNovelClockWaiting = false;/.test(screen) && /typeof xmasNovelClockWaiting !== 'undefined' && xmasNovelClockWaiting\) return;/.test(au));
check('⑤ 〔音:時計〕の行は、録音の振り子で鳴らす(前の合成の「コッ……コッ」を鳴らさない)', /if \(kind === 'tick'\) \{ xmasNovelClockTick\(false\);/.test(screen));

// ⑥ いびきに聞こえない
const roof = between(amb, "if (name === 'roof' || name === 'floor') {", "if (name === 'clock')");
const hzM = roof.match(/const hz = roof \? ([\d.]+) \+ Math\.random\(\) \* ([\d.]+)/);
const lo = hzM ? Number(hzM[1]) : NaN, hi = hzM ? Number(hzM[1]) + Number(hzM[2]) : NaN;
check('⑥ 屋根のきしみは、人の声(いびき)の高さ 80〜260Hz ののこぎり波でない', hzM && (hi < 80 || lo > 260), hzM ? `${lo}〜${hi}Hz` : '読めない');
// r1130(社長「黒羽が寝てていびきがどうたら言うシーン」): 床鳴り(floor)・きしみ(creak)も声の高さだった。のこぎり波の層は全部、声の高さを外す
const creakM = between(amb, "if (name === 'creak') {", "if (name === 'drip')").match(/const hz = ([\d.]+) \+ Math\.random\(\) \* ([\d.]+)/);
const cLo = creakM ? Number(creakM[1]) : NaN, cHi = creakM ? cLo + Number(creakM[2]) : NaN;
check('⑥ 夜の部屋・屋根裏のきしみ(creak)は、声(いびき)の高さ 80〜260Hz でない', !!creakM && (cHi < 80 || cLo > 260), creakM ? `${cLo}〜${cHi}Hz` : '読めない');
const floorM = roof.match(/const hz = roof \? [\d.]+ \+ Math\.random\(\) \* [\d.]+ : ([\d.]+) \+ Math\.random\(\) \* ([\d.]+)/);
const fLo = floorM ? Number(floorM[1]) : NaN, fHi = floorM ? fLo + Number(floorM[2]) : NaN;
check('⑥ 廊下の床鳴り(floor)は、声(いびき)の高さ 80〜260Hz でない', !!floorM && (fHi < 80 || fLo > 260), floorM ? `${fLo}〜${fHi}Hz` : '読めない');
// 環境音ののこぎり波の層を全部数える(新しく足した層が声の高さなら止める)
const sawLayers = (amb.match(/type: 'sawtooth'/g) || []).length;
check('⑥ 環境音ののこぎり波の層は、見張っている3つ(creak・roof・floor)だけ', sawLayers === 2, `${sawLayers}か所(creak 1・roof/floor 1)`);

// ⑦ 規則的な上げ下げ(いびきの形)を作らない(r1130: ページ送りの音が 35ms おきに9回上げ下げして、1秒に約28回震えていた)。
//    素材庫の合成で、for の中で大きさ(gain)を一定の間で上げ下げしている所を拾う。わざと震わせる最後の息(lastBreath・喉のごろつき)は LFO で作るので当たらない
const periodic = [];
{ const re = /for \(let (\w+) = 0; \1 < \d+; \1\+\+\) (\w+)\.gain\.(linear|exponential)RampToValueAtTime\([^;]*\1 \* 0?\.\d+/g; let m; while ((m = re.exec(synthSrc))) { const before = synthSrc.lastIndexOf('S.', m.index); periodic.push(synthSrc.slice(before, synthSrc.indexOf(' =', before))); } }
check('⑦ 合成の音に、大きさを一定の間で上げ下げする所(いびきの形)が無い', !periodic.length, periodic.join(' '));
const pageSrc = between(synthSrc, 'S.pageTurn = ', '\n  };');
check('⑦ 台詞送りの音(pageTurn)は、一息にふくらんで消える形', /exponentialRampToValueAtTime\(0\.\d+, t \+ 0\.05\)/.test(pageSrc) && !/for \(let k = 0; k < 9/.test(pageSrc));

console.log(ng ? `${ng}件 NG` : 'すべてOK');
process.exit(ng ? 1 : 0);
