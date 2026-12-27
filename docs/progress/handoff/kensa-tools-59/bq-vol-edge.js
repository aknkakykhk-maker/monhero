// bq-vol-edge.js(59): ビートクエスト専用の音量(#11236)の端の値。写しの tools/mode/ に置いて回す。--bgm <専用の曲> --game <ゲームの曲>
//   曲の目盛りが 0 と 0 以外をまたいで、戦い → 演奏 → 戦い と移る時に、演奏の間に戦いの曲が重ならないか・戻った後に決めどおりか
require('./lib/zz-lib')(async ({ page, must, ev, fresh, until, coach, argOf }) => {
  const W = (ms) => page.waitForTimeout(ms), own = Number(argOf('--bgm', '0')), game = Number(argOf('--game', '38')), eco = argOf('--eco', '');
  await ev(([own, game]) => { BEAT_QUEST_VOLUME.set({ v: 1, own: true, bgm: own, beat: 80, se: 34, amb: 34 }); window.__calls = []; for (const k of ['playBGM', 'startRhythmTrack', 'stopBGM', 'fadeToBGM', 'fadeOutBGM']) { const f = Audio_[k]; Audio_[k] = (...a) => { window.__calls.push(k + ':' + String(a[0]).slice(0, 24)); return f(...a); }; } }, [own, game]);
  await ev((g) => { Audio_.setBgmVolume(g); }, game); await fresh(5); await W(2500);
  // 鳴っている曲の線を、口につながっている音源の数で数える
  const state = () => ev(() => { const o = Audio_.novelOutLevels(); return { key: Audio_.currentBgmKey(), bgm: +o.node.bgm.toFixed(4), pct: JSON.stringify(o.gamePct), se: +o.node.se.toFixed(4), play: !!document.querySelector('[data-rhythm-play-area]') }; });
  console.log('戦い', JSON.stringify(await state()));
  await until('ally'); await W(600); await ev(() => { window.__calls.length = 0; window.__src = []; const f = AudioBufferSourceNode.prototype.start; if (!window.__wrap) { window.__wrap = 1; AudioBufferSourceNode.prototype.start = function (...a) { if (this.buffer && this.buffer.duration > 8) window.__src.push([Math.round(performance.now()), +this.buffer.duration.toFixed(1), !!document.querySelector('[data-rhythm-play-area]')]); return f.apply(this, a); }; } });
  for (let i = 0; i < 80 && !(await ev(() => !!document.querySelector('[data-rhythm-play-area]'))); i++) { await coach(); await ev(() => (document.querySelector('[data-beat-quest-attack]:not([disabled])'))?.click()); await W(120); }
  const seen = []; for (let i = 0; i < 24; i++) { await ev(() => document.querySelector('[data-beat-quest-play-gate-next]')?.click()); const s = await state(); if (s.play) seen.push(s); await W(200); }
  console.log('演奏', JSON.stringify(seen.filter((x, i) => !i || JSON.stringify(x) !== JSON.stringify(seen[i - 1])))); console.log('呼び出し', JSON.stringify(await ev(() => [window.__calls, window.__src])));
  must(seen.length && seen.every((x) => !x.key), '演奏の間、戦いの曲の名前が残らない');
  for (let i = 0; i < 200 && await ev(() => !!document.querySelector('[data-rhythm-play-area]')); i++) { await ev(() => document.querySelector('[data-beat-quest-play-gate-next]')?.click()); await W(150); } await W(3500); console.log('戻った後', JSON.stringify(await state()));
  await ev(() => BEAT_QUEST_STORE.update(() => ({ battle: null }))); await W(1500); console.log('地図', JSON.stringify(await state()));
});
