#!/usr/bin/env node
// 事件簿の新しい場面を書いたら必ず通す、機械で拾える点検(2026-12-02 社長「このストーリー手抜きすぎるね。ちゃんと点検しないとだめだ」・ミハリ)。
//   人の目の点検の一覧は docs/progress/xmas-main-story-review/NEW-SCENES-AUDIT.md、手順は HOW-TO-MAIN-STORY.md の「新しい場面の点検」。
//   ここで見るのは、画面に出る文と曲の指定のうち、機械で決められる物だけ:
//     印    … 台本の印((あつ派)(ソラシド派)(帯))が画面の文に残っている
//     一人称 … ソラシドの台詞の一人称が「自分」でなく「わたし/私」
//     最期  … 両方の派で同じ文になる主役の最後の言葉(帯の mono・last)に、あつの口調(俺・ごめんな・じゃん・だろ)
//     曲    … 人が亡くなる場面(倒れる・パネルで亡くなる)か、その直後の場面に、明るい曲(推理の山場・あたたかい・日常)
//     くり返し … 同じ人の同じ台詞(12字以上)が3行以上
//     説明  … 「ここから先は〜の目で読む」のような、作り手の説明が文に出る
//   今ある NG のうち、台本の会話が直している最中の物は xmas-novel-new-scene-allow.json に「種類・行id・理由」で書いて止めない
//   (直ったのに残っている除外は「古い除外」として出すだけ。消してよい)。
//
//   node tools/novel/xmas-novel-new-scene-check.js          NG を出す(除外の外に1件でもあれば終了コード1)
//   node tools/novel/xmas-novel-new-scene-check.js --all    除外した物も出す
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');
const P = (f) => path.join(ROOT, 'monster-hero/src/parts', f);
const ALLOW = path.join(__dirname, 'xmas-novel-new-scene-allow.json');
const showAll = process.argv.includes('--all');

const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(P('79-xmas-novel-engine.jsx'), 'utf8')}\n${fs.readFileSync(P('79-xmas-novel-script.jsx'), 'utf8')}\nthis.S = XMAS_NOVEL_SCRIPT;`, ctx);
const scenes = Object.values(ctx.S.scenes);
const byId = new Map(scenes.map((s) => [s.id, s]));

// 明るい曲(SCRIPT.md「場面の種類と曲」の 推の山場・決・温・日)
const BRIGHT = new Set(['melo_kiss_mystery', 'close_to_your_heart_alt', 'melo_erfolg_piano', 'default', 'kaze_ga_soyogu']);
const condKeys = (c) => (c && Array.isArray(c.any) ? c.any.flatMap((a) => (a.all || []).map((x) => x.k)) : []);
const hasA1 = (r) => condKeys(r.c).includes('f_A1');
const texts = (r) => {
  const out = [];
  if (typeof r.x === 'string' && r.x) out.push({ id: r.id, w: r.w, x: r.x });
  for (const o of r.options || []) if (o.x) out.push({ id: r.id, w: null, x: o.x });
  for (const v of Object.values(r.replies || {})) for (const rr of v || []) if (rr.x) out.push({ id: rr.id || r.id, w: rr.w, x: rr.x });
  return out;
};
const isDeath = (r) => (Array.isArray(r.fx) && r.fx.includes('fallen')) || (r.t === 'panel' && (r.ops || []).some((o) => o.st === 'dead'));
const targets = (s) => {
  const t = [];
  if (s.next) t.push(s.next);
  for (const r of s.rows || []) for (const o of r.options || []) if (o.to) t.push(o.to);
  return t;
};

const found = [];
const add = (kind, id, msg) => found.push({ kind, id, msg });

const deathScenes = new Set(scenes.filter((s) => (s.rows || []).some(isDeath)).map((s) => s.id));
const lineCount = new Map();
for (const s of scenes) {
  for (const r of s.rows || []) {
    for (const t of texts(r)) {
      if (/\((あつ|ソラシド)派\)|\(帯\)/.test(t.x)) add('印', t.id, `台本の印が画面に出る: ${t.x.slice(0, 30)}`);
      if (t.w === 'sorashido' && /わたし|私/.test(t.x)) add('一人称', t.id, `ソラシドの一人称が「自分」でない: ${t.x.slice(0, 30)}`);
      if (/ここから先は.{0,12}(目で|視点)|の目で読む/.test(t.x)) add('説明', t.id, `作り手の説明が文に出る: ${t.x.slice(0, 30)}`);
      if (t.w && t.x.replace(/[(（][^)）]*[)）]/g, '').length >= 12) {
        const key = `${t.w}\u0000${t.x}`;
        if (!lineCount.has(key)) lineCount.set(key, []);
        lineCount.get(key).push(t.id);
      }
    }
    const last = Array.isArray(r.ax) && r.ax.includes('last');
    if (r.t === 'band' && last && !hasA1(r) && /俺|ごめんな(?!さい)|じゃん|だろ/.test(r.x || '')
      && (s.rows || []).some((q) => q.t === 'panel' && hasA1(q))) add('最期', r.id, `両方の派で同じ最後の言葉に、あつの口調: ${(r.x || '').slice(0, 30)}`);
  }
}
// くり返しは「同じ周で続けて読める」場面どうしだけ数える(派・助手ごとの並行の道や、答えごとの返事は片方しか読まないので数えない)
const sceneOfRow = new Map();
for (const s of scenes) for (const r of s.rows || []) {
  sceneOfRow.set(r.id, s.id);
  for (const v of Object.values(r.replies || {})) for (const rr of v || []) if (rr.id) sceneOfRow.set(rr.id, s.id);
}
const order = scenes.map((s) => s.id);
const nextOf = (s) => { const t = targets(s); if (!s.next && !s.ending) { const i = order.indexOf(s.id); if (i >= 0 && order[i + 1]) t.push(order[i + 1]); } return t; };
const reach = (from, to) => {
  const seen = new Set([from]); let q = [from];
  for (let d = 0; d < 6 && q.length; d++) {
    const n = [];
    for (const id of q) for (const t of nextOf(byId.get(id) || {})) { if (t === to) return true; if (!seen.has(t) && byId.has(t)) { seen.add(t); n.push(t); } }
    q = n;
  }
  return false;
};
for (const [key, ids] of lineCount) {
  const sc = [...new Set(ids.map((i) => sceneOfRow.get(i)))];
  if (sc.length < 3) continue;
  const chain = sc.filter((a) => sc.some((b) => b !== a && (reach(a, b) || reach(b, a))));
  if (chain.length >= 3) add('くり返し', ids[0], `同じ周で同じ台詞が${chain.length}場面(${ids.join(' ')}): ${key.split('\u0000')[1].slice(0, 24)}`);
}
for (const s of scenes) {
  if (!BRIGHT.has(s.bgm)) continue;
  if (deathScenes.has(s.id)) add('曲', s.id, `人が亡くなる場面に明るい曲 ${s.bgm}`);
  else {
    const from = scenes.filter((p) => deathScenes.has(p.id) && targets(p).includes(s.id)).map((p) => p.id);
    if (from.length) add('曲', s.id, `亡くなった直後の場面(${from.join(' ')} から)に明るい曲 ${s.bgm}`);
  }
}

let allow = [];
try { allow = JSON.parse(fs.readFileSync(ALLOW, 'utf8')).allow || []; } catch (e) { allow = []; }
const isAllowed = (f) => allow.find((a) => a.kind === f.kind && (a.id === f.id || (a.re && new RegExp(a.re).test(f.id))));
const ng = found.filter((f) => !isAllowed(f));
const skipped = found.filter(isAllowed);
const stale = allow.filter((a) => !found.some((f) => f.kind === a.kind && (f.id === a.id || (a.re && new RegExp(a.re).test(f.id)))));

for (const f of ng) console.log(`NG [${f.kind}] ${f.id}: ${f.msg}`);
if (showAll) for (const f of skipped) console.log(`除外 [${f.kind}] ${f.id}: ${f.msg} … ${isAllowed(f).why}`);
for (const a of stale) console.log(`古い除外(直った・消してよい) [${a.kind}] ${a.id || a.re}`);
const kinds = {};
for (const f of found) kinds[f.kind] = (kinds[f.kind] || 0) + 1;
console.log(`事件簿の新しい場面の点検: 場面 ${scenes.length} → NG ${ng.length} 件・除外 ${skipped.length} 件・古い除外 ${stale.length} 件(種類ごと ${JSON.stringify(kinds)})`);
process.exit(ng.length ? 1 : 0);
