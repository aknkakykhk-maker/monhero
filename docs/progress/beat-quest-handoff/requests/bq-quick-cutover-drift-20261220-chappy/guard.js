/* Loopback-only test candidate; no production flag, import or payout path. */
(() => {
  'use strict';
  if (location.hostname !== '127.0.0.1' || !window.isSecureContext) throw new Error('loopback fixture only');
  const PREFIX = 'fixture:bq:cutover-drift:v1:';
  const AUTHORITY = PREFIX + 'authority';
  const LOCK = PREFIX + 'lock';
  const RELOAD = '新しい版に読み込み直してください';
  const PRODUCTION_PAYOUT = false;
  const DOMAINS = Object.freeze(['gold','inventory','gear','training','mission','gifts','bond','breeder','diary','rewards','renews','frames','counts','flags']);
  const rawKey = domain => {
    if (!DOMAINS.includes(domain)) throw new RangeError('unknown fixture domain');
    return PREFIX + 'legacy:' + domain;
  };
  const deny = (code, extra = {}) => ({ok:false,code,productionPayout:PRODUCTION_PAYOUT,...extra});
  const allow = extra => ({ok:true,productionPayout:PRODUCTION_PAYOUT,...extra});
  const isNat = n => Number.isSafeInteger(n) && n >= 0;
  const sameDomainSet = obj => obj && typeof obj === 'object' && !Array.isArray(obj) &&
    Object.keys(obj).length === DOMAINS.length && DOMAINS.every(k => Object.hasOwn(obj,k));
  const rawSnapshot = () => Object.fromEntries(DOMAINS.map(d => [d, localStorage.getItem(rawKey(d))]));
  const rawValueOK = v => v === null || typeof v === 'string';
  function validate(r) {
    if (!r || r.schema !== 'fixture-only-v1' || r.generation !== 2 || !isNat(r.transaction) ||
        !sameDomainSet(r.baseline) || !DOMAINS.every(k => rawValueOK(r.baseline[k])) ||
        !sameDomainSet(r.domainRecord) || !DOMAINS.every(k => isNat(r.domainRecord[k]))) {
      throw new Error('invalid authority');
    }
    if (r.incident !== null) {
      const e = r.incident;
      if (!e || !sameDomainSet(e.firstRaw) || !DOMAINS.every(k => rawValueOK(e.firstRaw[k])) ||
          !Array.isArray(e.firstChanged) || e.firstChanged.length === 0 ||
          JSON.stringify(DOMAINS.filter(k => e.firstRaw[k] !== r.baseline[k])) !== JSON.stringify(e.firstChanged) ||
          !isNat(e.atTransaction) || e.atTransaction !== r.transaction) throw new Error('invalid incident');
    }
    return r;
  }
  const readAuthority = () => {
    const raw = localStorage.getItem(AUTHORITY);
    return raw === null ? null : validate(JSON.parse(raw));
  };
  const writeAuthority = r => localStorage.setItem(AUTHORITY, JSON.stringify(validate(r)));
  const readLocks = () => {
    try {
      const l = navigator.locks;
      return typeof l?.request === 'function' ? l : null;
    } catch (_) { return null; }
  };
  async function withLock(locks, run) {
    if (!locks) return deny('lock-unavailable');
    try { return await locks.request(LOCK, {mode:'exclusive'}, run); }
    catch (_) { return deny('authority-unavailable'); }
  }
  function scan(r) {
    const observed = rawSnapshot();
    const changed = DOMAINS.filter(domain => observed[domain] !== r.baseline[domain]);
    let incident = r.incident;
    let recorded = Boolean(incident);
    if (changed.length && !incident) {
      incident = {firstRaw:observed,firstChanged:changed,atTransaction:r.transaction};
      try { writeAuthority({...r,incident}); recorded = true; }
      catch (_) { /* keep the result blocked even if the permanent warning could not be recorded */ }
    }
    return incident ? deny('legacy-drift', {message:RELOAD,changed,firstChanged:incident.firstChanged,recorded}) : null;
  }
  // This represents the old operation unchanged and is supplied independently by the runner.
  // Absence of Web Locks never makes it go through the authority or through a partial mirror.
  function createClient({build, legacyPlay}) {
    if (![1,2].includes(build) || typeof legacyPlay !== 'function') throw new TypeError('fixture client');
    return Object.freeze({
      async play(action) {
        if (!['buy','pickup'].includes(action)) return deny('unknown-action');
        const locks = readLocks();
        if (!locks) return allow({mode:'legacy',result:await legacyPlay(action)});
        return withLock(locks, () => {
          const r = readAuthority();
          if (!r) return Promise.resolve(legacyPlay(action)).then(result => allow({mode:'legacy',result}));
          if (build !== r.generation) return deny('reload',{message:RELOAD});
          const drift = scan(r);
          if (drift) return drift;
          const old = r.domainRecord;
          if (action === 'buy' && old.gold < 4) return deny('insufficient');
          const domainRecord = {...old,gold:old.gold-(action==='buy'?4:0),inventory:old.inventory+1};
          const next = {...r,transaction:r.transaction+1,domainRecord};
          writeAuthority(next);
          return allow({mode:'isolated',result:{gold:domainRecord.gold,items:domainRecord.inventory},transaction:next.transaction});
        });
      },
      async inspect() {
        const locks = readLocks();
        if (!locks) return allow({mode:'legacy',cutover:false});
        return withLock(locks, () => {
          const r = readAuthority();
          if (!r) return allow({mode:'legacy',cutover:false});
          if (build !== r.generation) return deny('reload',{message:RELOAD});
          return scan(r) || allow({mode:'isolated',cutover:true,transaction:r.transaction});
        });
      }
    });
  }
  async function moveFixture(initial) {
    const locks = readLocks();
    if (!locks) return deny('lock-unavailable',{cutover:false});
    return withLock(locks, () => {
      if (readAuthority()) return deny('already-cut-over');
      // Synthetic initial authority is pre-seeded by the test runner. No legacy import code.
      const domainRecord = Object.fromEntries(DOMAINS.map(d => [d,initial[d]]));
      writeAuthority({schema:'fixture-only-v1',generation:2,transaction:0,baseline:rawSnapshot(),domainRecord,incident:null});
      return allow({cutover:true});
    });
  }
  // There is intentionally no run-time setter, query-string toggle, flag, or alternative writer.
  const settle = () => deny('production-off');
  window.cutoverFixture = Object.freeze({AUTHORITY,LOCK,DOMAINS,rawKey,createClient,moveFixture,settle,PRODUCTION_PAYOUT});
})();
