'use strict';

// Prototype only: no browser state, reward, or savedata access.
function makeQuickDrain({ timeoutMs = 3500, setTimer = setTimeout, clearTimer = clearTimeout } = {}) {
  const active = new Set();
  let held = false, quarantine = false, failed = false, notifyIdle = null;
  function add(task, { accepted = () => true } = {}, parent = null) {
    if (parent ? !active.has(parent) : held || quarantine) return { started: false };
    const token = {};
    active.add(token); // Register synchronously, before job or callbacks can run.
    let result;
    try {
      result = task((child, options) => add(child, options, token));
    } catch (error) {
      result = Promise.reject(error);
    }
    const done = Promise.resolve(result)
      .then(value => {
        if (!accepted(value)) throw new Error('Quick work not confirmed');
        return { ok: true, value };
      }).catch(error => {
        failed = quarantine = true;
        return { ok: false, error };
      }).finally(() => {
        active.delete(token);
        if (!active.size && notifyIdle) notifyIdle();
      });
    return { started: true, done };
  }
  async function beforeEntry(commit, stillCurrent = () => true) {
    if (held) return { ok: false, reason: 'busy' };
    held = true;
    let timer;
    try {
      if (failed) return { ok: false, reason: 'prior-failure' };
      if (active.size) {
        const idle = new Promise(resolve => { notifyIdle = () => resolve(true); });
        const deadline = new Promise(resolve => { timer = setTimer(() => resolve(false), timeoutMs); });
        if (!await Promise.race([idle, deadline])) {
          quarantine = true;
          return { ok: false, reason: 'timeout' };
        }
      }
      if (failed) return { ok: false, reason: 'prior-failure' };
      if (!stillCurrent()) return { ok: false, reason: 'stale' };
      const value = await commit();
      return value === false ? { ok: false, reason: 'commit-rejected' } : { ok: true, value };
    } finally {
      notifyIdle = null;
      if (timer !== undefined) clearTimer(timer);
      held = false;
    }
  }
  return { start: add, beforeEntry, status: () => ({ active: active.size, held, quarantine, failed }) };
}

module.exports = { makeQuickDrain };
