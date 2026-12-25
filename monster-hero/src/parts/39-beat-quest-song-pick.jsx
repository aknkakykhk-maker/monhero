// ==================== ビートクエストの演奏の曲のくじと先読み(r1223-853・856) ====================
// ・攻撃も防御も、演奏のたびに曲・流れる所・譜面の並びを引き直す。直前と同じ曲は続けない・1つの戦いで使った曲は後回し
// ・ボス戦の最初の演奏だけは、そのボスの曲(b.songId)。2回目からはくじ
// ・くじは保存しない(閉じて開き直したら引き直す。むずかしさは曲で変わらないので、得も損もない)
// ・音は「使う所」(約9秒)だけを取り寄せる(14-audio.jsx の prepareQuestClip)。技を選ぶ画面にいる間に次の1つを読み、演奏の始まりを待たせない。
//   次がまだ読めていない・読めなかった時は、もう読めている所をもう一度使う(譜面の並びは変わる)。持つのは多くて2つ
// ・1曲を通す遊び(ビートラッシュ)は、ここを通らない
const BEAT_QUEST_SONG_OFF = Object.freeze(['4u_hitasura', 'bq_battle']); // 音の出だしが拍に合う所が少ない曲(合う割合 0.75 未満)。くじに入れない
const BEAT_QUEST_SONG_POOL = Object.freeze(Object.keys(BEAT_QUEST_SONG_BEATS).filter((id) => !BEAT_QUEST_SONG_OFF.includes(id)));

const BEAT_QUEST_DRAW = { key: '', used: [], last: '', lastAt: '', next: null, spare: null };
const beatQuestDrawKey = (b) => (b ? `${b.bossId}|${b.songId}|${b.run ? `${b.run.seed}|${b.run.step}` : ''}` : '');
// 演奏をした記録があるか(ガッツをためる・何もしない・EX は演奏なし。「何もしない」の番の敵の攻撃は、すぐ前に idle が残る)
const beatQuestPlayedYet = (b) => (b && Array.isArray(b.log) ? b.log : []).some((l, i, a) => l && (l.k === 'ally' || l.k === 'heal' || (l.k === 'foe' && !(a[i - 1] && a[i - 1].k === 'idle'))));
const beatQuestDraw = (b, rnd = Math.random) => {
  const S = BEAT_QUEST_DRAW, key = beatQuestDrawKey(b); if (S.key !== key) { S.key = key; S.used = []; }
  // 置き場が「途中だけ」を返してくれない端末では、丸ごと届いた1曲の中で、流れる所だけを変える
  const whole = typeof Audio_ === 'object' && Audio_ && typeof Audio_.questWholeSong === 'function' ? BEAT_QUEST_SONG_POOL.find((id) => beatQuestSongFile(id) === Audio_.questWholeSong()) : null;
  const boss = b && b.foe && b.foe.kind === 'boss' && !S.used.length && !beatQuestPlayedYet(b) && BEAT_QUEST_SONG_POOL.includes(b.songId) ? b.songId : null;
  let songId = boss || whole;
  if (!songId) {
    let list = BEAT_QUEST_SONG_POOL.filter((id) => id !== S.last && !S.used.includes(id));
    if (!list.length) { S.used = []; list = BEAT_QUEST_SONG_POOL.filter((id) => id !== S.last); }
    songId = list[Math.floor(rnd() * list.length)];
  }
  // 難しい段は叩く数が多いので、2か所引いて出だしの多い方
  const secs = beatQuestSongSecs(songId), one = () => Math.floor(rnd() * secs.length), rich = (k) => Array.from(secs[k][5]).filter((c) => BEAT_QUEST_STEP_CH.indexOf(c) >= 8).length;
  let k = one(); if (`${songId}#${k}` === S.lastAt) k = (k + 1) % secs.length; if (b && b.tier >= 4) { const z = one(); if (`${songId}#${z}` !== S.lastAt && rich(z) > rich(k)) k = z; }
  return { key, songId, k, seed: Math.floor(rnd() * 4294967296) >>> 0 };
};
const beatQuestSongTrack = (songId) => {
  const rs = typeof RHYTHM_SONGS !== 'undefined' ? RHYTHM_SONGS.find((s) => s.songId === songId) : null, g = BEAT_QUEST_SONG_GRID[songId];
  return rs || (g && g.bgm ? { bgmTrackId: g.bgm, artwork: '' } : null);
};
const beatQuestSongFile = (songId) => { const s = beatQuestSongTrack(songId), t = s && typeof BGM_TRACK_BY_ID !== 'undefined' ? BGM_TRACK_BY_ID[s.bgmTrackId] : null; return t ? t.src : ''; };
// 音の部品へ渡す「使う所」の書き方
const beatQuestClipOf = (songId, k) => {
  const r = typeof BEAT_QUEST_SONG_BEATS !== 'undefined' ? BEAT_QUEST_SONG_BEATS[songId] : null, q = r && r.s[k], url = beatQuestSongFile(songId);
  return q && url ? { id: `${songId}#${k}`, url, from: q[2], to: q[3], frame: q[4], frameSec: r.spf / r.sr, dur: r.dur / 1000, head: r.head || null } : null;
};

// 次の1つを読み始める(戦いの画面から呼ぶ。何度呼んでもよい)。quiet … 技の場面の間。取り寄せだけして、広げるのは後にする
const beatQuestSongWarm = (b, quiet = false) => {
  if (!b || b.over || typeof Audio_ !== 'object' || !Audio_ || typeof Audio_.prepareQuestClip !== 'function') return;
  const S = BEAT_QUEST_DRAW, key = beatQuestDrawKey(b);
  if (!S.next || S.next.key !== key || S.next.state === 'bad') {
    const tries = S.next && S.next.key === key ? S.next.tries + 1 : 0; if (tries > 2) return; // 電波が無い時に、取りに行き続けない
    const t = beatQuestDraw(b); S.next = { ...t, tries, state: 'wait', clip: beatQuestClipOf(t.songId, t.k) };
  }
  const n = S.next; if (n.state === 'ok' || (quiet && n.asked) || !n.clip) return;
  n.asked = true;
  Audio_.prepareQuestClip(n.clip, { fetchOnly: quiet }).then((ok) => {
    if (S.next !== n) return;
    if (!ok) { n.state = 'bad'; setTimeout(() => { if (S.next === n && typeof BEAT_QUEST_STORE !== 'undefined') beatQuestSongWarm(BEAT_QUEST_STORE.get().battle); }, 1500 * (n.tries + 1)); return; }
    if (quiet) return;
    n.state = 'ok'; if (S.spare) S.spare = null; Audio_.keepQuestClips([n.clip.id]); // 次が読めたら、前の音は捨てる
  });
};
// 演奏へ持っていく1つ。読めていれば次の1つ、まだなら前に読めた所(並びは変える)、どちらも無ければ次の1つを読み終わるまで待つ(演奏の部品が待つ)
const beatQuestSongTake = (b) => {
  const S = BEAT_QUEST_DRAW, key = beatQuestDrawKey(b), has = (t) => !!(t && t.clip && typeof Audio_ === 'object' && Audio_ && typeof Audio_.hasQuestClip === 'function' && Audio_.hasQuestClip(t.clip.id));
  let t = S.next && S.next.key === key ? S.next : null;
  if (!has(t) && has(S.spare)) t = { ...S.spare, key, seed: Math.floor(Math.random() * 4294967296) >>> 0 }; // 次の1つ(S.next)は、読み込みを続けたまま残す
  else { if (!t) { const d = beatQuestDraw(b); t = { ...d, clip: beatQuestClipOf(d.songId, d.k) }; } S.next = null; }
  S.spare = t; S.last = t.songId; S.lastAt = `${t.songId}#${t.k}`; if (S.key !== key) { S.key = key; S.used = []; } if (!S.used.includes(t.songId)) S.used.push(t.songId);
  return t;
};
// 戦いを離れた: 持っている音を捨てる
const beatQuestSongLeave = () => { Object.assign(BEAT_QUEST_DRAW, { key: '', used: [], next: null, spare: null }); if (typeof Audio_ === 'object' && Audio_ && typeof Audio_.keepQuestClips === 'function') Audio_.keepQuestClips([]); };

// 演奏画面へ渡す「曲」(その技の短い譜面だけを持つ)。atMs から鳴らし、playDurationMs で終わる
// short … 削られた敵の技(②)。頭から6割の長さ / plain … 物語・修行の戦い(技ランク1を素直な流れにする)。今週のボスは偽
// take … くじの1つ(beatQuestSongTake)。無ければ boss.songId の曲で、いつも同じ所・同じ並び(検査と撮る道具)
const beatQuestTechSong = (tech, boss, tier, foe, diffId, short = false, plain = false, take = null) => {
  const songId = take ? take.songId : boss.songId, song = beatQuestSongTrack(songId);
  const chart = beatQuestWithFx(beatQuestTechChart(tech, songId, tier, foe, plain, take || short ? { k: take ? take.k : beatQuestHash(`${tech.chartId || tech.id}|${songId}`), seed: take ? take.seed : 0, len: short ? 0.6 : 1 } : null));
  if (!song || !chart) return null;
  // 演奏は最後のノーツのすぐあとで終える(r1211-036・間を空けずに戦いの画面へ戻る)
  return {
    // clip … 音は使う所だけを取り寄せて鳴らす。chunkAudio … clip が読めない時の道(曲を丸ごと取り、約20秒ずつ区切って鳴らす)
    song: Object.freeze({ songId: `beat_quest_${songId}`, displayName: tech.name, bgmTrackId: song.bgmTrackId, artwork: song.artwork, chunkAudio: true, clip: beatQuestClipOf(songId, chart.section.k), playDurationMs: Math.min(chart.section.endMs + 300, Math.max(0, ...chart.notes.map((n) => Number(n.endTimeMs) || n.timeMs)) + 260), difficulties: Object.freeze({ [diffId]: Object.freeze(chart) }) }),
    atMs: Math.max(0, Math.round(chart.section.startMs - 400)),
    chart,
  };
};
