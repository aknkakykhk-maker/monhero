// ==================================================
// モンヒロビートの結果の声(2026-12-22 社長「助手8人分の音声を結果画面に」)
//   フルコンボ(fc)・ALL EXCELLENT(ae)・ALL MARVELOUS(am)の時に、担当の助手の声を2本からランダムで1本。上の段だけ(am の時に fc は鳴らさない)
//   音: audio/voice-result-<助手>_<段>_<1|2>.mp3(もらった物のまま。元は tools/art-sources/beat-result-voices/)
//   用意は最後のノーツを取った瞬間(段が決まった時)に、その1本だけ。演奏の中では何も読まない。間に合わなければ鳴らさずに進む
//   鳴らす口・音量・消音は、フルコンボの音と同じ RHYTHM_NOTE_SE_RUNTIME(ノーツの効果音の音量・ON/OFF・全体の消音)
// ==================================================
// [頭の無音を飛ばすミリ秒, そろえる dB(どの声も -18 LUFS)]。音のファイルを差し替えたら測り直す(検査: tools/audio/rhythm-result-voice-check.js)
const RHYTHM_RESULT_VOICES = Object.freeze({
  mua: { fc: [[0, -2.4], [0, -1.7]], ae: [[0, -1.1], [0, -1.7]], am: [[0, -2.1], [0, -1.8]] },
  kiki: { fc: [[250, -1.4], [205, -1.8]], ae: [[275, -1.5], [250, -1.6]], am: [[275, -2.8], [245, -1.7]] },
  momosuke: { fc: [[230, -2.0], [10, -2.2]], ae: [[200, -1.8], [0, -2.0]], am: [[85, -1.9], [215, -2.4]] },
  dra: { fc: [[0, -0.5], [0, -0.8]], ae: [[0, -0.2], [0, -0.5]], am: [[0, -0.6], [0, -0.5]] },
  atsu: { fc: [[10, -1.0], [25, -1.7]], ae: [[5, -1.4], [0, -1.3]], am: [[5, -2.5], [0, -1.6]] },
  kyuko: { fc: [[200, -1.7], [170, -1.5]], ae: [[215, -1.1], [220, -1.3]], am: [[160, -2.0], [230, -1.9]] },
  sorashido: { fc: [[140, -1.6], [85, -2.5]], ae: [[180, -1.4], [10, -1.9]], am: [[0, -1.9], [90, -1.8]] },
  erubin: { fc: [[190, -1.4], [125, -0.6]], ae: [[175, -1.2], [110, -1.4]], am: [[170, -1.0], [165, -1.5]] },
});
const RHYTHM_RESULT_VOICE_AT_MS = 300;    // お祝い・結果に入ってから声が出るまで(フルコンボの音の上がる所のすぐ後)
const RHYTHM_RESULT_VOICE_LATE_MS = 900;  // ここまでに用意できなければ鳴らさない
const rhythmResultVoiceSrc = (assistantId, tier, index) => `audio/voice-result-${assistantId}_${tier}_${index + 1}.mp3`;
// だれの声か。マルチで自分が呼んだ助手がいれば、その中から1人(文字の台詞を言うのと同じ相手)。いなければ担当の助手。声の無い助手は null
const rhythmResultVoiceWho = (assistantId, calledIds = [], rand = Math.random) => {
  const called = (Array.isArray(calledIds) ? calledIds : []).filter((id) => RHYTHM_RESULT_VOICES[id]);
  if (called.length) return called[Math.min(called.length - 1, Math.floor(rand() * called.length))];
  return RHYTHM_RESULT_VOICES[assistantId] ? assistantId : null;
};
const RHYTHM_RESULT_VOICE = (() => {
  let ready = null;   // { tier, who, at:[飛ばす, dB], buffer }  いま用意してある1本
  let live = null, turn = 0;
  const load = async (src) => {
    const port = RHYTHM_NOTE_SE_RUNTIME.voicePort(); if (!port) return null;
    const res = await fetch(Audio_.audioUrl(src), { cache: 'force-cache' }); if (!res.ok) return null;
    return port.audio.decodeAudioData(await res.arrayBuffer());
  };
  const prepare = (tier, assistantId, calledIds, rand = Math.random) => {
    if (ready && ready.tier === tier) return ready;
    ready = null;
    const who = rhythmResultVoiceWho(assistantId, calledIds, rand), list = who && RHYTHM_RESULT_VOICES[who][tier];
    const port = RHYTHM_NOTE_SE_RUNTIME.voicePort();
    if (!list || !port || !(port.level > 0)) return null;   // 消音の時は読みもしない
    const index = Math.min(list.length - 1, Math.floor(rand() * list.length)), one = { tier, who, index, at: list[index], buffer: null };
    one.promise = load(rhythmResultVoiceSrc(who, tier, index)).then((b) => { one.buffer = b; return b; }).catch(() => null);
    ready = one;
    return one;
  };
  const stop = (sec = 0.12) => {
    turn += 1; ready = null;
    const v = live; live = null;
    if (!v) return;
    try { const t = v.audio.currentTime; v.gain.gain.cancelScheduledValues(t); v.gain.gain.setValueAtTime(v.gain.gain.value, t); v.gain.gain.linearRampToValueAtTime(0, t + sec); v.source.stop(t + sec + 0.02); } catch (_) { /* もう終わっている */ }
  };
  const start = (one) => {
    const port = RHYTHM_NOTE_SE_RUNTIME.voicePort();
    if (!port || !(port.level > 0) || !one.buffer) return false;
    const audio = port.audio, source = audio.createBufferSource(), gain = audio.createGain(), me = { audio, source, gain };
    source.buffer = one.buffer; gain.gain.value = port.level * Math.pow(10, one.at[1] / 20);
    source.connect(gain); gain.connect(port.out);
    source.onended = () => { if (live === me) live = null; try { source.disconnect(); gain.disconnect(); } catch (_) { /* 外れている */ } };
    live = me; source.start(audio.currentTime, Math.min(one.at[0] / 1000, one.buffer.duration));
    return true;
  };
  // 1つの結果で1回だけ呼ぶ。返り値は、声の持ち主・段・番号(鳴らさない時は null)
  const play = async (tier, assistantId, calledIds) => {
    const from = Date.now(), one = prepare(tier, assistantId, calledIds);
    if (!one) return null;
    turn += 1; const mine = turn; ready = null;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    await Promise.race([one.promise, wait(RHYTHM_RESULT_VOICE_LATE_MS)]);
    const rest = RHYTHM_RESULT_VOICE_AT_MS - (Date.now() - from); if (rest > 0) await wait(rest);
    if (mine !== turn || !one.buffer || (typeof document !== 'undefined' && document.hidden)) return null;
    return start(one) ? { who: one.who, tier: one.tier, index: one.index } : null;
  };
  // お祝いの画面を押して飛ばしたら止める(押さずに結果へ進んだ時は、声の終わりまで鳴らす)。返り値は後片付け
  const stopOnSkip = () => {
    const onClick = (e) => { if (e.target && e.target.closest && e.target.closest('[data-rhythm-celebrate]')) stop(); };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  };
  return { prepare, play, stop, stopOnSkip, _state: () => ({ ready: ready ? { tier: ready.tier, who: ready.who } : null, live: !!live }) };
})();
