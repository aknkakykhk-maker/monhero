const msxStoryMusic = (aid, ep, index = 0) => {
  if (ep === 4) return index === 0 ? 'storyPause' : 'storyPiano';
  if (aid === 'mua') {
    if (ep === 2) return index === 0 ? 'storyProfile' : index < 3 ? 'storyPause' : 'storyPiano';
    if (ep === 3 && index >= 2) return 'storyPiano';
    if (ep === 'special' && index >= 3) return 'storyPiano';
  }
  if (aid === 'atsu') {
    if (ep === 2 && index < 2) return 'storyPause';
    if (ep === 3 && index >= 3 || ep === 'special') return 'storyPiano';
  }
  if (aid === 'kiki') {
    if (ep === 1 && index < 2) return 'storyPause';
    if (ep === 2) return index < 2 ? 'storyPause' : 'storyPiano';
    if (ep === 3) return index < 1 ? 'storyPause' : 'storyPiano';
    if (ep === 'special') return index < 3 ? 'storyPause' : 'storyPiano';
  }
  return 'storyProfile';
};
const SuccessSound = (() => {
  let active = false;
  let epoch = 0;
  let beforeKey = null;
  let beforeQuiet = false;
  let curBgm = null;
  let onceKey = null;
  let onceAt = 0;
  let laterTimer = null;
  const audio = () => typeof Audio_ !== 'undefined' ? Audio_ : null;
  const knownTrack = id => !!(id && typeof BGM_TRACK_BY_ID !== 'undefined' && BGM_TRACK_BY_ID[id]);
  const tableOk = () => typeof successSoundBgm === 'function' && typeof successSoundSe === 'function';
  const sceneOf = id => typeof successSoundScene === 'function' ? successSoundScene(id) : null;
  const enter = () => {
    const a = audio();
    if (!a) return;
    if (active) return;
    active = true;
    epoch += 1;
    curBgm = null;
    try {
      beforeKey = a.currentBgmKey ? a.currentBgmKey() : null;
    } catch (e) {
      beforeKey = null;
    }
    try {
      beforeQuiet = a.isBackgroundSeQuiet ? !!a.isBackgroundSeQuiet() : false;
      if (a.setBackgroundSeQuiet) a.setBackgroundSeQuiet(true);
    } catch (e) {}
  };
  const leave = () => {
    const a = audio();
    if (!active) return;
    active = false;
    epoch += 1;
    clearLater();
    onceKey = null;
    if (!a) {
      curBgm = null;
      return;
    }
    try {
      if (a.setBackgroundSeQuiet) a.setBackgroundSeQuiet(beforeQuiet);
    } catch (e) {}
    const wasMine = curBgm !== null;
    curBgm = null;
    if (wasMine) {
      try {
        if (beforeKey && knownTrack(beforeKey)) a.playBGM(beforeKey);else a.stopBGM();
      } catch (e) {}
    }
    beforeKey = null;
  };
  const bgm = (sceneId, season) => {
    const a = audio();
    if (!a || !active || !tableOk()) return null;
    if (sceneOf(sceneId)?.silence) {
      clearLater();
      onceKey = null;
      try {
        if (curBgm !== '' || a.currentBgmKey?.()) a.stopBGM();
      } catch (e) {}
      curBgm = '';
      return null;
    }
    const key = successSoundBgm(sceneId, season);
    if (!key || !knownTrack(key)) return null;
    let now = key;
    try {
      now = a.currentBgmKey ? a.currentBgmKey() : key;
    } catch (e) {}
    if (key === curBgm && now === key) return key;
    curBgm = key;
    clearLater();
    const t = typeof BGM_TRACK_BY_ID !== 'undefined' ? BGM_TRACK_BY_ID[key] : null;
    if (t && t.loop === false) {
      onceKey = key;
      onceAt = Date.now();
    } else {
      onceKey = null;
    }
    try {
      a.playBGM(key);
    } catch (e) {}
    return key;
  };
  const clearLater = () => {
    if (laterTimer) {
      clearTimeout(laterTimer);
      laterTimer = null;
    }
  };
  const keep = (sceneId, season) => {
    const a = audio();
    if (!a || !active || !tableOk()) return null;
    const key = successSoundBgm(sceneId, season);
    if (!key || !knownTrack(key)) return null;
    let now = null;
    try {
      now = a.currentBgmKey ? a.currentBgmKey() : null;
    } catch (e) {}
    curBgm = key;
    if (now !== key) {
      try {
        a.playBGM(key);
      } catch (e) {}
      return key;
    }
    try {
      if (a.ensurePlaying) a.ensurePlaying(key);
    } catch (e) {}
    return key;
  };
  const fireSe = (name, delayMs, needActive) => {
    const a = audio();
    if (!a) return null;
    if (needActive && !active) return null;
    if (!name || !a.fgSe || typeof a.fgSe[name] !== 'function') return null;
    const my = epoch;
    const wasActive = active;
    const fire = () => {
      if ((wasActive || needActive) && (!active || my !== epoch)) return;
      try {
        a.fgSe[name]();
      } catch (e) {}
    };
    const wait = Number(delayMs);
    if (Number.isFinite(wait) && wait > 0) {
      setTimeout(fire, Math.min(wait, 10000));
    } else {
      fire();
    }
    return name;
  };
  const se = (sceneId, delayMs = 0) => {
    if (!tableOk()) return null;
    return fireSe(successSoundSe(sceneId), delayMs, true);
  };
  const sfx = (meaning, delayMs = 0) => {
    if (typeof successSfxSe !== 'function') return null;
    return fireSe(successSfxSe(meaning), delayMs, false);
  };
  const ONCE_MS = 7200;
  const sceneAfterOnce = (sceneId, opts = null) => {
    if (!active) enter();
    clearLater();
    const a = audio();
    let now = null;
    try {
      now = a && a.currentBgmKey ? a.currentBgmKey() : null;
    } catch (e) {}
    const rest = onceKey && now === onceKey ? onceAt + ONCE_MS - Date.now() : 0;
    if (!(rest > 0)) {
      playScene(sceneId, opts, true);
      return () => {};
    }
    const my = epoch;
    const timer = setTimeout(() => {
      if (laterTimer === timer) laterTimer = null;
      if (active && my === epoch) playScene(sceneId, opts, false);
    }, Math.min(rest, ONCE_MS));
    laterTimer = timer;
    return () => {
      if (laterTimer === timer) {
        clearTimeout(timer);
        laterTimer = null;
      }
    };
  };
  const scene = (sceneId, opts = null) => {
    const sc = sceneOf(sceneId);
    if (sc && sc.afterJingle) {
      sceneAfterOnce(sceneId, opts);
      return;
    }
    playScene(sceneId, opts, true);
  };
  const playScene = (sceneId, opts, withSe) => {
    if (!active) enter();
    clearLater();
    const season = opts && opts.season;
    bgm(sceneId, season);
    if (withSe) se(sceneId, opts && opts.delayMs);
  };
  const seFile = src => {
    try {
      if (src && typeof Audio_ !== 'undefined' && Audio_ && typeof Audio_.fgPlaySeFile === 'function') Audio_.fgPlaySeFile(src);
    } catch (_) {
      return;
    }
  };
  const seFileHandle = (src, opts) => {
    try {
      if (src && typeof Audio_ !== 'undefined' && Audio_ && typeof Audio_.fgPlaySeFile === 'function') return Promise.resolve(Audio_.fgPlaySeFile(src, opts));
    } catch (_) {
      return Promise.resolve(null);
    }
    return Promise.resolve(null);
  };
  const synthOut = () => {
    try {
      if (typeof Audio_ !== 'undefined' && Audio_ && typeof Audio_.nvSynthOut === 'function') return Promise.resolve(Audio_.nvSynthOut('se'));
    } catch (_) {
      return Promise.resolve(null);
    }
    return Promise.resolve(null);
  };
  const preloadFiles = srcs => {
    try {
      if (typeof Audio_ !== 'undefined' && Audio_ && typeof Audio_.preloadSE === 'function' && Audio_.isEnabled && Audio_.isEnabled()) {
        srcs.forEach(f => Audio_.preloadSE(f));
        return true;
      }
    } catch (_) {
      return false;
    }
    return false;
  };
  return {
    enter,
    leave,
    scene,
    sceneAfterOnce,
    bgm,
    keep,
    se,
    sfx,
    seFile,
    seFileHandle,
    synthOut,
    preloadFiles,
    isActive: () => active
  };
})();
const useSuccessScene = (sceneId, opts = null) => {
  const season = opts && opts.season;
  const delayMs = opts && opts.delayMs;
  useEffect(() => {
    if (!sceneId) return undefined;
    SuccessSound.scene(sceneId, {
      season,
      delayMs
    });
    return undefined;
  }, [sceneId, season]);
};
const useSuccessSceneAfterOnce = (sceneId, opts = null) => {
  const season = opts && opts.season;
  useEffect(() => {
    if (!sceneId) return undefined;
    return SuccessSound.sceneAfterOnce(sceneId, {
      season
    });
  }, [sceneId, season]);
};
const useSuccessSound = (sceneId, opts = null) => {
  const on = !opts || opts.on !== false;
  const season = opts && opts.season;
  const delayMs = opts && opts.delayMs;
  useEffect(() => {
    if (!on || !sceneId) return undefined;
    SuccessSound.scene(sceneId, {
      season,
      delayMs
    });
    return undefined;
  }, [on, sceneId, season]);
  useEffect(() => {
    if (!on) return undefined;
    return () => {
      SuccessSound.leave();
    };
  }, [on]);
};
