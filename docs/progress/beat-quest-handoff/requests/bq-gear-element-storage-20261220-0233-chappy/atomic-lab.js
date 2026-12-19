// Isolated snapshot adapter. Never opens or writes Monster Hero production storage.
(() => {
  'use strict';
  const STORE = 'fixtures';
  const handles = new WeakSet();
  const VERSION = 1;
  const LIMIT = 2_000_000;
  const text = x => typeof x === 'string' && /^[a-zA-Z0-9_-]{1,96}$/.test(x);
  const object = x => x !== null && typeof x === 'object' && !Array.isArray(x) && Object.getPrototypeOf(x) === Object.prototype;
  const json = x => {
    const s = JSON.stringify(x);
    if (typeof s !== 'string' || s.length > LIMIT) throw Error('invalid snapshot size');
    return s;
  };
  const clone = x => JSON.parse(json(x));
  const freeze = x => {
    if (x && typeof x === 'object') { Object.values(x).forEach(freeze); Object.freeze(x); }
    return x;
  };
  const attempt = (db, key, mode, act) => new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    let result, problem;
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(problem || tx.error || Error('fixture transaction aborted'));
    const store = tx.objectStore(STORE);
    const read = store.get(key);
    read.onsuccess = () => {
      try { result = act(read.result, store); }
      catch (e) { problem = e; tx.abort(); }
    };
  });
  const open = name => new Promise((resolve, reject) => {
    if (!/^bq-element-lab-[a-z0-9-]{1,48}$/.test(name) || !['127.0.0.1','localhost'].includes(location.hostname)) {
      reject(Error('fixture cannot open outside a loopback origin')); return;
    }
    const q = indexedDB.open(name, VERSION);
    let blocked = false;
    q.onupgradeneeded = () => q.result.createObjectStore(STORE);
    q.onblocked = () => { blocked = true; reject(Error('fixture database blocked')); };
    q.onerror = () => reject(q.error);
    q.onsuccess = () => {
      const db = q.result;
      if (blocked) { db.close(); return; }
      db.onversionchange = () => db.close();
      handles.add(db); resolve(db);
    };
  });
  function fixture(db, owner, lineage, validate) {
    if (!handles.has(db)) throw Error('not a fixture database');
    if (!text(owner) || !text(lineage) || typeof validate !== 'function') throw Error('missing fixture identity');
    const key = JSON.stringify([owner,lineage]);
    const check = r => {
      if (!object(r) || r.v !== VERSION || r.owner !== owner || r.lineage !== lineage ||
          !text(r.id) || !Number.isSafeInteger(r.rev) || r.rev < 0 ||
          (r.rev === 0 ? r.parent !== null : !text(r.parent) || r.parent === r.id) ||
          !object(r.state) || validate(r.state) !== true) throw Error('unreadable or mismatched fixture');
      json(r); // enforce the advertised limit for the whole record, not just its state
      return r;
    };
    const make = (old, state) => check({v:VERSION,owner,lineage,id:crypto.randomUUID(),parent:old?.id ?? null,rev:old ? old.rev+1 : 0,state:clone(state)});
    const current = raw => raw === undefined ? null : check(raw);
    return {
      read: () => attempt(db,key,'readonly',current),
      seed: state => attempt(db,key,'readwrite',(raw,store) => {
        const old = current(raw);
        if (old) return old;
        const r = make(null,state); store.add(r,key); return r;
      }),
      change(expected, mutate, {abortAfterWrite=false}={}) {
        return attempt(db,key,'readwrite',(raw,store) => {
          const old = current(raw);
          if (!old || expected !== old.id) return {status:'conflict',record:old};
          const next = mutate(freeze(clone(old.state)));
          if (next === null) return {status:'rejected',record:old};
          const r = make(old,next);
          const written = store.put(r,key);
          if (abortAfterWrite) written.onsuccess = () => written.transaction.abort();
          return {status:'saved',record:r};
        });
      },
      async pack() {
        const r = await attempt(db,key,'readonly',current);
        if (!r) throw Error('no fixture to export');
        // Whole snapshot, not an overlay. No production save or account payload.
        return json(r);
      },
      restore(payload, expected) {
        if (typeof payload !== 'string' || payload.length > LIMIT) return Promise.reject(Error('unreadable fixture transfer'));
        let next;
        try { next = check(JSON.parse(payload)); }
        catch(e) { return Promise.reject(e); }
        return attempt(db,key,'readwrite',(raw,store) => {
          const old = current(raw);
          if ((old?.id ?? null) !== expected) return {status:'conflict',record:old};
          if (old && next.id === old.id) {
            return {status:json(next) === json(old) ? 'identical' : 'conflict',record:old};
          }
          // With an existing destination: only the exact direct successor, no stale or diverged merges.
          if (old && (next.rev !== old.rev+1 || next.parent !== old.id)) return {status:'conflict',record:old};
          store.put(next,key); return {status:'restored',record:next};
        });
      }
    };
  }
  function gamePort(fx, empty, prune, recordOk, seed) {
    let current = null, queue = Promise.resolve();
    const subs = new Set(), emit = () => subs.forEach(fn => {try {fn(current?.state);} catch (_) {}});
    const set = r => { const changed = current?.id !== r?.id; current = r ? freeze(r) : null; if (changed) emit(); };
    const then = fn => {const p = queue.then(fn).catch(e => {set(null); throw e;}); queue = p.catch(() => {}); return p;};
    return {
      get: () => current?.state,
      load: () => then(async () => {
        const r = await fx.read();
        if (r) set(r);
        else {
          const s = {...seed,elementMarks:seed.elementMarks ?? empty()};
          const m = prune(s);
          if (!m) throw Error('invalid fixture seed');
          set(await fx.seed({...s,elementMarks:m}));
        }
      }),
      subscribe(fn) {subs.add(fn); return () => subs.delete(fn);},
      update(fn, options) {
        return then(async () => {
          if (!current) return false;
          const out = await fx.change(current.id,s => {
            const p = fn(s);
            if (p === null) return null;
            if (!object(p) || (Object.hasOwn(p,'elementMarks') &&
                (!recordOk(p.elementMarks) || p.elementMarks.rev !== s.elementMarks.rev+1))) return null;
            const next = {...s,...p}; const m = prune(next);
            return m ? {...next,elementMarks:m} : null;
          },options);
          set(out.record);
          return out.status === 'saved';
        }).catch(() => false);
      }
    };
  }
  window.BQElementAtomicLab = Object.freeze({open,fixture,gamePort});
})();
