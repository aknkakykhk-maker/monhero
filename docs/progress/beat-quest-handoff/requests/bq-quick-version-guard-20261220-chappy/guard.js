/* Isolated compatibility proposal. Not game code. No production keys. */
(() => {
  'use strict';
  const NAME = 'fixture-bq-writer-fence-v1';
  const RECORD = 'fixture:bq:write-record-v1';
  const RAW_LEGACY = 'fixture:bq:legacy-wallet';
  const reload = '新しい版に読み込み直してください';
  const parse = () => {
    const r = JSON.parse(localStorage.getItem(RECORD) ?? 'null');
    if (!r || ![1,2].includes(r.gen) || r.min !== r.gen ||
        !Number.isSafeInteger(r.rev) || r.rev < 0 ||
        !Number.isSafeInteger(r.gold) || r.gold < 0 ||
        !Number.isSafeInteger(r.items) || r.items < 0 ||
        typeof r.knownCleanFixture !== 'boolean') throw new Error('invalid authority record');
    return r;
  };
  const reject = code => ({ok:false, code, message:reload});
  const underLock = async fn => {
    if (!navigator.locks?.request) return reject('lock-unavailable');
    try { return await navigator.locks.request(NAME, {mode:'exclusive'}, fn); }
    catch (_) { return reject('authority-unavailable'); }
  };
  function makeWriter(build) {
    return {
      reserve(action) {
        try {
          const r = parse();
          if (r.min !== build) return reject('reload');
          if (!['buy','pickup'].includes(action)) return reject('invalid-action');
          return {ok:true, action, generation:r.gen};
        } catch (_) { return reject('authority-unavailable'); }
      },
      commit(intent) {
        return underLock(() => {
          const r = parse();
          if (!intent?.ok || r.min !== build || r.gen !== intent.generation) return reject('reload');
          if (!['buy','pickup'].includes(intent.action)) return reject('invalid-action');
          if (intent.action==='buy' && r.gold < 4) return reject('insufficient');
          const next = {...r, rev:r.rev+1, gold:r.gold-(intent.action==='buy'?4:0), items:r.items+1};
          if (!Number.isSafeInteger(next.rev) || !Number.isSafeInteger(next.items)) return reject('invalid-result');
          // No await or UI side effect from reread to this single-record commit.
          localStorage.setItem(RECORD,JSON.stringify(next));
          return {ok:true,rev:next.rev};
        });
      },
      availability() {
        try {
          const r=parse();
          if (r.min !== build) return reject('reload');
          return {ok:true,buy:true,pickup:true};
        } catch (_) { return reject('authority-unavailable'); }
      },
    };
  }
  const cutover = () => underLock(() => {
    const r = parse();
    if (r.gen!==1) return reject('already-moved');
    if (!Number.isSafeInteger(r.rev+1)) return reject('invalid-result');
    localStorage.setItem(RECORD,JSON.stringify({...r,min:2,gen:2,rev:r.rev+1}));
    return {ok:true};
  });
  const proofGate = () => underLock(() => {
    const r = parse();
    if (r.gen!==2) return reject('not-moved');
    // Only the runner can seed disposable, known-clean state. An actual update
    // cannot infer that from a lock, storage event, timer, or empty tab registry.
    if (!r.knownCleanFixture || localStorage.getItem(RAW_LEGACY)!==null) return reject('legacy-authority-unproven');
    return {ok:true, productionPayout:false};
  });
  window.fixture = {NAME, RECORD, RAW_LEGACY, makeWriter, cutover, proofGate, parse};
})();
