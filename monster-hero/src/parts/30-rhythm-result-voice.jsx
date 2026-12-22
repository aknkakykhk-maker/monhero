// ==================================================
// モンヒロビートの結果の声(2026-12-22 社長「助手8人分の音声を結果画面に」)
//   フルコンボ(fc)・ALL EXCELLENT(ae)・ALL MARVELOUS(am)の時に、担当の助手の声を2本からランダムで1本。上の段だけ(am の時に fc は鳴らさない)
//   音: audio/voice-result2-<助手>_<段>_<1|2>.mp3(もらった声のアレンジ。社長「いいかんじにまかせた」)。大きさはどれも -18 LUFS・頭の無音は切ってある
//       元の声は tools/art-sources/beat-result-voices/、作り方は tools/audio/rhythm-result-voice-build.py
//   ae・am では、共通の音 voice-fx-<段>.mp3(きらきら・小さい歓声)を声に重ねる。声より先に読めなければ、声だけで進む
//   用意は最後のノーツを取った瞬間(段が決まった時)に、その1本だけ。演奏の中では何も読まない。間に合わなければ鳴らさずに進む
//   鳴らす口はフルコンボの音と同じ RHYTHM_NOTE_SE_RUNTIME。大きさは曲と同じ「BGM音量」に従う(タップ音を切っている人にも届く)。全体の消音・BGM音量0 では鳴らさない
// ==================================================
const RHYTHM_RESULT_VOICE_TAKES = 2;      // 1つの段に2本
const RHYTHM_RESULT_VOICE_WHO = Object.freeze(['mua', 'kiki', 'momosuke', 'dra', 'atsu', 'kyuko', 'sorashido', 'erubin']);
const RHYTHM_RESULT_VOICE_TIERS = Object.freeze(['fc', 'ae', 'am']);
const RHYTHM_RESULT_VOICE_FX = Object.freeze({ ae: 'audio/voice-fx-ae.mp3', am: 'audio/voice-fx-am.mp3' });
const RHYTHM_RESULT_VOICE_AT_MS = Object.freeze({ fc: 300, ae: 400, am: 500 });   // お祝い・結果に入ってから声が出るまで。フルコンボの音のいちばん大きい所(am は 0.3秒の花火)を過ぎてから
const RHYTHM_RESULT_VOICE_LATE_MS = 900;  // ここまでに用意できなければ鳴らさない
const rhythmResultVoiceSrc = (assistantId, tier, index) => `audio/voice-result2-${assistantId}_${tier}_${index + 1}.mp3`;
// だれの声か。マルチで自分が呼んだ助手がいれば、その中から1人(文字の台詞を言うのと同じ相手)。いなければ担当の助手。声の無い助手は null
const rhythmResultVoiceWho = (assistantId, calledIds = [], rand = Math.random) => {
  const called = (Array.isArray(calledIds) ? calledIds : []).filter((id) => RHYTHM_RESULT_VOICE_WHO.includes(id));
  if (called.length) return called[Math.min(called.length - 1, Math.floor(rand() * called.length))];
  return RHYTHM_RESULT_VOICE_WHO.includes(assistantId) ? assistantId : null;
};
// マルチで自分が呼んでいる助手(演奏画面からは助手のセッションを直接呼ばないので、ここで聞く)
const rhythmResultVoiceCalled = (multi) => (multi && typeof rhythmAssistSessionCalledIds === 'function' ? rhythmAssistSessionCalledIds() : []);
const RHYTHM_RESULT_VOICE = (() => {
  let ready = null;   // { tier, who, index, buffer, fx }  いま用意してある1本
  let live = null, turn = 0;
  const load = async (src) => {
    const port = RHYTHM_NOTE_SE_RUNTIME.voicePort(); if (!port) return null;
    const res = await fetch(Audio_.audioUrl(src), { cache: 'force-cache' }); if (!res.ok) return null;
    return port.audio.decodeAudioData(await res.arrayBuffer());
  };
  const prepare = (tier, assistantId, calledIds, rand = Math.random) => {
    if (ready && ready.tier === tier && ready.asked === assistantId) return ready;
    ready = null;
    const who = RHYTHM_RESULT_VOICE_TIERS.includes(tier) ? rhythmResultVoiceWho(assistantId, calledIds, rand) : null;
    const port = RHYTHM_NOTE_SE_RUNTIME.voicePort();
    if (!who || !port || !(port.level > 0)) return null;   // 消音の時は読みもしない
    const index = Math.min(RHYTHM_RESULT_VOICE_TAKES - 1, Math.floor(rand() * RHYTHM_RESULT_VOICE_TAKES)), one = { tier, who, index, asked: assistantId, buffer: null, fx: null };
    one.promise = load(rhythmResultVoiceSrc(who, tier, index)).then((b) => { one.buffer = b; return b; }).catch(() => null);
    if (RHYTHM_RESULT_VOICE_FX[tier]) load(RHYTHM_RESULT_VOICE_FX[tier]).then((b) => { one.fx = b; }).catch(() => {});
    ready = one;
    return one;
  };
  const stop = (sec = 0.12) => {
    turn += 1; ready = null;
    const v = live; live = null;
    if (!v) return;
    try { const t = v.audio.currentTime; v.gain.gain.cancelScheduledValues(t); v.gain.gain.setValueAtTime(v.gain.gain.value, t); v.gain.gain.linearRampToValueAtTime(0, t + sec); v.sources.forEach((n) => n.stop(t + sec + 0.02)); } catch (_) { /* もう終わっている */ }
  };
  const start = (one) => {
    const port = RHYTHM_NOTE_SE_RUNTIME.voicePort();
    if (!port || !(port.level > 0) || !one.buffer) return false;
    const audio = port.audio, gain = audio.createGain(), at = audio.currentTime;
    const sources = [one.buffer, one.fx].filter(Boolean).map((buffer) => { const n = audio.createBufferSource(); n.buffer = buffer; n.connect(gain); return n; }), me = { audio, sources, gain };
    gain.gain.value = port.level; gain.connect(port.out);
    let left = sources.length;
    sources.forEach((n) => { n.onended = () => { left -= 1; try { n.disconnect(); } catch (_) { /* 外れている */ } if (left) return; if (live === me) live = null; try { gain.disconnect(); } catch (_) { /* 外れている */ } }; n.start(at); });
    live = me;
    return true;
  };
  // 1つの結果で1回だけ呼ぶ。返り値は、声の持ち主・段・番号(鳴らさない時は null)
  const play = async (tier, assistantId, calledIds) => {
    const from = Date.now(), one = prepare(tier, assistantId, calledIds);
    if (!one) return null;
    turn += 1; const mine = turn; ready = null;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    await Promise.race([one.promise, wait(RHYTHM_RESULT_VOICE_LATE_MS)]);
    const rest = RHYTHM_RESULT_VOICE_AT_MS[one.tier] - (Date.now() - from); if (rest > 0) await wait(rest);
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
