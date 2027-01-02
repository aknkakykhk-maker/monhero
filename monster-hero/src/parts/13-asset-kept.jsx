// ==== 端末に入れた物の控え(MH_KEPT) ====
//
// 曲や画像の置き場(Cache Storage の mh-assets-v1)に「何が入っているか」だけを、別の小さい記録(IndexedDB の mh-asset-kept-v1)に持つ。
// 説明の正本: docs/spec/ASSET_PREFETCH.md「入れた物の控え」(2027-01-02 社長「1MB増えるのに30秒から1分」)
//
// 【なぜ要るか】cache.keys() は、WebKit(iPhone)では入っている中身を全部読む。約1GBで1回6秒・CPUも6秒。控えなら0.02秒。
// 【決めごと】
// ・鍵は「パス?v=印」(パスは元の字のまま)。置き場の名前・中身・鍵は変えない。控えが無くても、前と同じに動く
// ・「無い物を、ある」と言わない方に倒す: 足すのは置き場へ書いた後・消すのは置き場から消す前・読んだ時は抜き取りで置き場を見る(25-asset-cache.jsx)
// ・置き場ごと消えた時(端末が消した・設定で切にした)は、印 kept-mark も一緒に消えるので、控えは使われない
// ・保存データ(mh_*)・ランキングには触れない
// ---- 入れた物の控え(ここから「控えここまで」まで、13-asset-kept.jsx と sw.js で同じ文。tools/boot/asset-kept-check.js が見る) ----
const MH_KEPT = (() => {
  const DB = 'mh-asset-kept-v1', META = 'mh-assets-meta-v1', MARK = 'kept-mark', WAIT = 4000;
  let opening = null, restTill = 0;
  const open = () => opening || (opening = new Promise((ok, ng) => {
    const q = globalThis.indexedDB.open(DB, 1);
    q.onupgradeneeded = () => { q.result.createObjectStore('kept'); q.result.createObjectStore('state'); };
    q.onsuccess = () => { const db = q.result; db.onclose = () => { opening = null; }; db.onversionchange = () => { opening = null; db.close(); }; ok(db); };
    q.onerror = () => ng(q.error);
  }));
  // 裏に回ると切れる端末(iPhone)があるので、1回だけ開き直す。返事をしない端末では、待つ長さを決め、1分は控えを使わない(数えるたびに待たせない)
  const tx = async (mode, fn) => {
    if (Date.now() < restTill) throw new Error('kept: rest');
    for (let again = false; ; again = true) {
      let timer = null;
      try {
        return await Promise.race([new Promise((_, ng) => { timer = setTimeout(() => { restTill = Date.now() + 60000; ng(new Error('kept: late')); }, WAIT); }), open().then((db) => new Promise((ok, ng) => {
          const t = db.transaction(['kept', 'state'], mode), out = {};
          t.oncomplete = () => ok(out); t.onabort = t.onerror = () => ng(t.error || new Error('kept'));
          fn(t.objectStore('kept'), t.objectStore('state'), out);
        }))]);
      } catch (e) { opening = null; if (again || Date.now() < restTill) throw e; } finally { clearTimeout(timer); }
    }
  };
  const ask = (q, fn) => { q.onsuccess = () => fn(q.result); };
  const mark = async () => { if (!(await globalThis.caches.has(META))) return null; const hit = await (await globalThis.caches.open(META)).match(MARK); return hit ? hit.text() : null; };
  // 控えを使えなくする(次に要る時、置き場を数え直して作る)
  const drop = async () => { if (await globalThis.caches.has(META)) await (await globalThis.caches.open(META)).delete(MARK); };
  // { keys, state } か null。null … 控えが無い・置き場ごと消えて印が合わない・読めない
  const all = async () => {
    try {
      const m = await mark(); if (!m) return null;
      const r = await tx('readonly', (kept, state, out) => { ask(state.get('s'), (s) => { out.state = s; }); ask(kept.getAllKeys(), (k) => { out.keys = k; }); });
      return r.state && r.state.mark === m && Array.isArray(r.keys) ? { keys: new Set(r.keys), state: r.state } : null;
    } catch (e) { return null; }
  };
  const has = async (key) => { try { return !!(await tx('readonly', (kept, state, out) => { ask(kept.get(key), (v) => { out.v = v; }); })).v; } catch (e) { return false; } };
  // ★足すのは、置き場へ書き終えてから。書けなくても困らない(「無い」と思うだけで、取り直す前に置き場を見る)
  const add = (keys) => (keys.length ? tx('readwrite', (kept) => { for (const k of keys) kept.put(1, k); }).catch(() => {}) : Promise.resolve());
  // ★消すのは、置き場から消す前。消せなければ、控えごと使えなくする
  const del = (keys) => (keys.length ? tx('readwrite', (kept, state) => { for (const k of keys) kept.delete(k); ask(state.get('s'), (s) => state.put({ ...s, dels: ((s && s.dels) || 0) + 1 }, 's')); }).catch(drop) : Promise.resolve());
  const note = (more) => tx('readwrite', (kept, state) => { ask(state.get('s'), (s) => { if (s) state.put({ ...s, ...more }, 's'); }); }).catch(() => {});
  // list() が置き場を全部数えて返した並びで作り直す。並びはいつも返す。
  // ・控えは、数え始める前に空にする。数えている間に足された物(画面が使った絵など)は、そのまま残る
  // ・数えている間に誰かが消した時は、控えとして使わない
  const rebuild = async (list) => {
    let before = -1;
    try {
      await drop();
      const s = (await tx('readwrite', (kept, state, out) => { kept.clear(); ask(state.get('s'), (v) => { out.s = v; }); })).s; before = (s && s.dels) || 0;
    } catch (e) { /* 控えが使えない端末 */ }
    const keys = await list();
    if (before >= 0) try {
      const m = `${Date.now()}-${Math.random()}`, now = Date.now();
      await (await globalThis.caches.open(META)).put(MARK, new Response(m));
      const r = await tx('readwrite', (kept, state, out) => { ask(state.get('s'), (s) => {
        if (((s && s.dels) || 0) !== before) return;
        for (const k of keys) kept.put(1, k);
        state.put({ dels: before, mark: m, fullAt: now, sweptAt: now, part: 0 }, 's');
        ask(kept.getAllKeys(), (all) => { out.keys = all; });
      }); });
      if (r.keys) return r.keys;
    } catch (e) { /* 次に要る時、また数える */ }
    return keys;
  };
  return { all, has, add, del, note, drop, rebuild };
})();
// ---- 控えここまで ----
