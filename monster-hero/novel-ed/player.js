/* モンヒロ事件簿「十三番目の鐘」真エンド用。ホストからは分岐・曲のURLだけを受け取る。 */
(function (root) {
  'use strict';

  const scriptDir = new URL('.', document.currentScript.src);
  const active = new WeakMap();

  function mount(host, options = {}) {
    // 他の結末や通常の会話では、DOMも通信も音源も作らない。
    if (options.ending !== 'END-G' || options.after !== 'G-21') return null;
    if (active.has(host)) return active.get(host);
    const lead = options.flags?.f_A1 === 2 ? 'sorashido' : 'atsu';
    const directory = options.baseURL ? new URL(options.baseURL, document.baseURI) : scriptDir;
    // version … 素材の版。中身を直した時に、端末の控えの古い物を混ぜない
    const file = relative => new URL(relative, directory).href + (options.version ? '?v=' + options.version : '');
    const element = document.createElement('div');
    element.style.cssText = 'position:absolute;inset:0;overflow:hidden;background:#020616;isolation:isolate';
    const ui = element.attachShadow({ mode: 'open' });
    ui.innerHTML = `
      <link rel="stylesheet">
      <section class="theater" aria-label="真エンド　Kanon" tabindex="-1">
        <video muted playsinline aria-hidden="true" disablepictureinpicture></video>
        <canvas aria-label="事件簿　エンドロール"></canvas>
        <div class="veil" role="group" aria-label="再生メニュー">
          <p class="eyebrow">十三番目の鐘</p>
          <h1 lang="en">Kanon</h1>
          <span class="glint" aria-hidden="true"></span>
          <p class="notice" role="status">読み込み中…</p>
          <button class="action" type="button" hidden></button>
        </div>
        <div class="controls">
          <button type="button" class="pause" aria-label="一時停止" hidden>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>
          </button>
          <button type="button" class="skip">飛ばす
            <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="m5 5 9 7-9 7M18 5v14"/></svg>
          </button>
        </div>
      </section>`;
    const find = selector => ui.querySelector(selector);
    // 見た目の決まりが届くまで、素の文字を見せない(届かなくても見せる)
    const sheet = find('link');
    element.style.visibility = 'hidden';
    sheet.onload = sheet.onerror = () => { element.style.visibility = ''; };
    sheet.href = file('player.css');
    const stage = find('.theater');
    const canvas = find('canvas');
    const cover = find('.veil');
    const action = find('.action');
    const pauseButton = find('.pause');
    const skipButton = find('.skip');
    const notice = find('.notice');
    const controls = find('.controls');
    // 曲。openSong があれば、ゲームの曲の道で鳴らす物(<audio> と同じ名前の口を持つ)を使う。
    // iPhone は <audio> の音量を変えられないため。無ければ audioSrc を <audio> で鳴らす
    const audio = options.openSong ? options.openSong() : document.createElement('audio');
    audio.preload = 'auto';
    const movie = find('video');
    movie.muted = movie.defaultMuted = true;
    movie.playsInline = true;
    host.appendChild(element);

    const controller = new AbortController();
    const signal = controller.signal;
    const watch = (target, event, fn) => target.addEventListener(event, fn, {signal});
    const faces = [];
    const images = new Map();
    const pending = new Map();
    let film, data, observer, raf, hideTimer, waitTimer;
    let closed = false, running = false, started = false, waiting = false, waitingAt = 0;
    let buffering = false, moviePromise = null, seekVideo = false;
    let lastMovieFrame = -Infinity, jumpTime = -Infinity, rateTime = -Infinity;
    let still = null, stillTime = -1;
    let lastFrame = -1, lastLoad = -1, wanted = new Set(), playAttempt = 0;
    let densityLimit = 2, slowFrames = 0;
    let ready = false, loading = false;
    let command = null;

    function reveal() {
      clearTimeout(hideTimer);
      controls.classList.remove('quiet');
      if (running) hideTimer = setTimeout(() => controls.classList.add('quiet'), 2800);
    }

    function menu(message, label, handler) {
      canvas.setAttribute('aria-hidden', 'true');
      pauseButton.hidden = true;
      cover.hidden = false;
      notice.textContent = message;
      notice.hidden = !message;
      action.textContent = label || '';
      action.hidden = !label;
      command = handler;
      reveal();
    }

    function stop() {
      playAttempt++;
      running = false;
      buffering = false;
      waiting = false;
      clearTimeout(waitTimer);
      cancelAnimationFrame(raf);
      audio.pause();
      movie.pause();
    }

    function pause() {
      if (closed || !running) return;
      stop();
      menu('', '続きから再生', play);
    }

    function retry(message, fn) {
      if (closed) return;
      stop();
      menu(message, 'もう一度試す', fn);
    }

    function finish(reason) {
      if (closed) return;
      closed = true;
      stop();
      clearTimeout(hideTimer);
      observer?.disconnect();
      controller.abort();
      for (const media of [movie, audio]) {
        media.removeAttribute('src');
        media.load();
      }
      audio.release?.();
      for (const image of images.values()) image.close?.();
      images.clear();
      for (const face of faces) document.fonts.delete(face);
      film?.release();
      film = null;
      if (still) still.width = still.height = 1;
      still = null;
      canvas.width = canvas.height = 1;
      element.remove();
      active.delete(host);
      if (reason) options.onFinish?.({reason, next: 'OUT-G-1'});
    }

    // 縦横を切り替えても時刻、音源、分岐には触らない。
    function fit() {
      if (closed || !film) return;
      const {clientWidth: width, clientHeight: height} = stage;
      if (!width || !height) return;
      const [w,h] = data.base[height > width ? 'portrait' : 'landscape'];
      const fitScale = Math.min(width/w, height/h);
      const density = Math.min(densityLimit, Math.max(1, fitScale * (root.devicePixelRatio || 1)));
      canvas.style.width = w*fitScale + 'px';
      canvas.style.height = h*fitScale + 'px';
      const dw = Math.round(w*density), dh = Math.round(h*density);
      if (canvas.width === dw && canvas.height === dh) return;
      canvas.width = dw;
      canvas.height = dh;
      film.setCanvas(canvas);
      lastFrame = lastLoad = -1;
      if (ready) draw(true);
    }

    async function readImage(key) {
      const entry = data.art[key];
      const src = file(entry.file);
      let result;
      if (root.createImageBitmap && directory.protocol !== 'file:') {
        // ブラウザーに圧縮データからの展開と縮小をまとめて任せる。
        // 大きな立ち絵が来たときに、表示中のロールを長く待たせない。
        const response = await fetch(src, {signal});
        if (!response.ok) throw Error(entry.file);
        const blob = await response.blob();
        if (closed || !wanted.has(key)) return;
        const sky = key === 'night' || key === 'amber';
        const limit = sky ? Math.ceil(1070*film.sx) : film.sx > 1.4 ? 2030 : 1430;
        const shrink = entry.height > limit && (sky || entry.height > 2200);
        try {
          result = await createImageBitmap(blob, shrink ? {
            resizeWidth: Math.round(entry.width*limit/entry.height),
            resizeHeight: limit, resizeQuality: 'medium'
          } : {});
        } catch { /* 未対応の環境では下の Image を使う。 */ }
      }
      if (!result) {
        if (closed || !wanted.has(key)) return;
        result = new Image();
        result.decoding = 'async';
        result.src = src;
        await result.decode();
      }
      if (!closed && wanted.has(key)) images.set(key, result);
      else result.close?.();
    }

    function preload(t) {
      lastLoad = t;
      wanted = film.required(t, 7, 1.4);
      if (t + 7 >= data.title.start) {
        // 題字の途中で端末を回しても、もう一方を待たずに切り替える。
        wanted.add(data.title.landscape);
        wanted.add(data.title.portrait);
      }
      for (const [key, image] of images) {
        if (wanted.has(key)) continue;
        images.delete(key);
        image.close?.();
      }
      for (const key of wanted) {
        if (images.has(key) || pending.has(key)) continue;
        const job = readImage(key).then(() => {
          if (closed || !wanted.has(key)) return;
          lastFrame = -1;
          if (buffering || !running || waiting) draw(true);
        }).catch(() => {
          if (!closed && !loading && wanted.has(key)) retry('映像を読み込めませんでした', reload);
        }).finally(() => pending.delete(key));
        pending.set(key, job);
      }
      const cut = data.climax;
      if (t >= cut.start-19 && t < cut.end && !movie.src) {
        movie.preload = 'auto';
        movie.src = file(cut.file);
        movie.load();
      }
    }

    function startVideo() {
      if (!movie.paused || movie.ended || moviePromise || seekVideo || !movie.src) return;
      moviePromise = movie.play().catch(e => {
        // ミュート再生が許可されない環境は、音を基準に直接コマを送る。
        if (!closed && e.name === 'NotAllowedError') {
          seekVideo = true;
          if (movie.readyState === 1) movie.currentTime = .001;
          // 省通信設定で先読みまで禁止された端末では、手動で送る最初の絵も来ない。
          // 曲をその場で止め、次のタップの中で直接動画を開始できるようにする。
          if (running && movie.readyState < 2 && !still) pause();
        }
      }).finally(() => {moviePromise = null});
    }

    function manualFrame(time) {
      // シークで動画の描画面が空になっても、直前の絵に現在の雪と歌詞を重ねられる。
      if (!movie.seeking && movie.readyState >= 2) {
        if (!still) {
          still = document.createElement('canvas');
          still.width = movie.videoWidth;
          still.height = movie.videoHeight;
        }
        if (stillTime !== movie.currentTime) {
          still.getContext('2d').drawImage(movie, 0, 0);
          stillTime = movie.currentTime;
        }
        if (Math.abs(time-stillTime) > .039) movie.currentTime = time;
      }
      return still;
    }

    function syncVideo(t) {
      const cut = data.climax;
      if (t < cut.start || t >= cut.end) {
        if (!movie.paused) movie.pause();
        lastMovieFrame = -Infinity;
        still = null;
        stillTime = -1;
        return null;
      }
      const time = Math.max(0, Math.min(t-cut.start, cut.end-cut.start-1/data.fps));
      if (seekVideo) return manualFrame(time);
      const moving = running && !waiting && !buffering && !audio.paused && !audio.seeking;
      // 省通信モードで preload が効かない場合も最初のコマを取りに行く。
      if (movie.readyState < 2) {
        if (moving && !movie.seeking) startVideo();
        return null;
      }
      const delta = time-movie.currentTime;
      const now = performance.now();
      if (!movie.seeking) {
        // 小さな差は無音動画の速度で吸収する。毎コマのシークで音楽を止めない。
        if (!moving && Math.abs(delta) > .039) {
          movie.currentTime = time;
        } else if (moving && Math.abs(delta) > .48 && now-jumpTime > 1100) {
          jumpTime = now;
          movie.currentTime = time;
        } else if (moving && now-rateTime > 925 && movie.readyState >= 3) {
          // 次のコマを取得できてから補正する。頻繁な速度変更で動画の復号をやり直す端末がある。
          rateTime = now;
          const correction = Math.abs(delta) < .035 ? 0 : Math.max(-.13, Math.min(.13, delta*.85));
          if (Math.abs(1+correction-movie.playbackRate) > .025) movie.playbackRate = 1 + correction;
        }
      }
      if (moving) startVideo();
      else if (!movie.paused) movie.pause();
      lastMovieFrame = now;
      return movie;
    }

    function time() {
      return started ? Math.min(audio.currentTime, data.duration) : 6.5;
    }

    function draw(force = false) {
      if (closed || !ready) return;
      const t = time();
      const frame = Math.floor(t*data.fps + .00001);
      const stillFrom = data.title.start + data.title.fadeIn;
      const titleHeld = frame/data.fps >= stillFrom && t < data.title.end-data.title.fadeOut;
      if (titleHeld && densityLimit < 2) {
        // 動きが止まったら、確認済みの題字を端末の最大密度で表示する。
        densityLimit = 2;
        fit();
      }
      if (titleHeld && !force && lastFrame/data.fps >= stillFrom && lastFrame/data.fps < data.title.end-data.title.fadeOut) return;
      if (lastLoad < 0 || Math.abs(t-lastLoad) >= .24) preload(t);
      if (frame === lastFrame && !force) return;
      const video = syncVideo(t);
      const needsVideo = t >= data.climax.start && t < data.climax.end;
      // 一時的に次のコマが未到着でも直前の画を残す。長い通信待ちだけ全体を止める。
      if (needsVideo && !video && performance.now()-lastMovieFrame < 800) return;
      // 先読みが間に合わないときは音も待たせる。再開時に同じコマから描く。
      const missing = (needsVideo && !video) || [...film.required(t)].some(key => !images.has(key));
      if (missing) {
        if (running && !waiting && !buffering) {
          buffering = true;
          audio.pause();
          movie.pause();
          clearTimeout(waitTimer);
          waitTimer = setTimeout(() => {
            if (running && buffering) menu('映像を読み込み中…');
          }, 600);
        }
        return;
      }
      const startedAt = performance.now();
      const gap = lastFrame === -1 ? 1 : frame-lastFrame;
      lastFrame = frame;
      film.render(frame/data.fps, video);
      // 高密度画面で描画の遅れが続いた場合だけ、表示寸法を保って内部解像度を下げる。
      // 基準の844×390（縦は逆）より下げず、原画・文字の大きさ・曲の速度は変えない。
      if (!force && running && !buffering && film.sx > 1.04 && t < data.title.start) {
        const ms = performance.now()-startedAt;
        const late = ms > 1000/data.fps || (gap > 1 && gap < 20);
        slowFrames = Math.max(0, slowFrames + (late ? 1 : -1));
        if (slowFrames >= 5) {
          slowFrames = 0;
          densityLimit = Math.max(1, Math.floor(film.sx*(ms > 75 ? .5 : .76)*4)/4);
          fit();
        }
      }
      if (buffering && running) {
        clearTimeout(waitTimer);
        buffering = false;
        running = false;
        play(true);
      }
    }

    function loop() {
      if (closed || !running || waiting || buffering) return;
      draw();
      raf = requestAnimationFrame(loop);
    }

    function playing() {
      if (closed || !running || buffering) return;
      // 実際に進み始めた後で、古い play() の中断通知が届いても再び止めない。
      playAttempt++;
      waiting = false;
      clearTimeout(waitTimer);
      if (!started) {
        started = true;
        options.onStart?.();
      }
      cover.hidden = true;
      canvas.removeAttribute('aria-hidden');
      pauseButton.hidden = false;
      if (ui.activeElement !== stage) {
        stage.focus({preventScroll:true});
        reveal();
      }
      lastFrame = lastLoad = -1;
      cancelAnimationFrame(raf);
      loop();
    }

    function play(resuming = false) {
      if (closed || !ready || running) return;
      if (document.hidden) {
        menu('', started ? '続きから再生' : '音ありで再生', play);
        return;
      }
      const attempt = ++playAttempt;
      running = true;
      waiting = true;
      waitingAt = audio.currentTime;
      if (!resuming && seekVideo && audio.currentTime >= data.climax.start && audio.currentTime < data.climax.end) {
        seekVideo = false;
        startVideo();
      }
      if (!resuming) menu('再生準備中…');
      audio.play().catch(error => {
        if (closed || attempt !== playAttempt) return;
        if (error.name === 'NotAllowedError' || error.name === 'AbortError') {
          stop();
          menu('', started ? '続きから再生' : '音ありで再生', play);
        } else retry('曲を再生できませんでした', reload);
      });
    }

    function reload() {
      if (closed || loading) return;
      if (!ready) return init();
      const t = time();
      if (movie.error) {
        movie.removeAttribute('src');
        movie.load();
      }
      if (audio.error) {
        const position = audio.currentTime;
        audio.load();
        if (position) audio.currentTime = position;
      }
      preload(t);
      play();
    }

    async function init() {
      if (loading || closed) return;
      loading = true;
      menu('読み込み中…');
      try {
        // 単体試写でファイルを直接開いた場合だけ、同じ進行表の埋め込み分を読む。
        const local = directory.protocol === 'file:';
        if (local && options.fileTimeline) data = options.fileTimeline;
        else {
          const response = await fetch(file('timeline.json'), {signal});
          if (!response.ok) throw Error('timeline.json');
          data = await response.json();
        }
        if (closed) return;
        if (data.entry.ending !== options.ending || data.entry.after !== options.after) throw Error('entry');
        if (!options.openSong) audio.src = options.audioSrc
          ? new URL(options.audioSrc, document.baseURI).href
          : file(data.previewTrack);
        const fonts = local ? [] : await Promise.all([['KanonR',data.fonts.regular,'400'],['KanonB',data.fonts.bold,'700']].map(
          ([family,src,weight]) => new FontFace(family, 'url("' + file(src) + '")', {weight}).load()
        ));
        if (closed) return;
        for (const face of fonts) {
          document.fonts.add(face);
          faces.push(face);
        }
        film = new root.KanonPicture(canvas, data, {lead,images});
        fit();
        preload(0);
        await Promise.all(pending.values());
        if (closed) return;
        if (![...film.required(0, 1)].every(k=>images.has(k))) throw Error('art');
        ready = true;
        draw(true);
        if (audio.error) return retry('曲を読み込めませんでした', reload);
        if (options.autoPlay === false) menu('', '音ありで再生', play);
        else play();
      } catch {
        if (!closed) retry('上映の準備ができませんでした', reload);
      } finally {
        loading = false;
      }
    }

    // 背後の事件簿にタップが届いて、次の行まで送られるのを防ぐ。
    for (const event of ['click','pointerdown','pointerup','touchstart','touchend','keyup']) {
      watch(stage, event, e => e.stopPropagation());
    }
    // ボタンが消えている時の1回目のタップは、出すだけ。指を置いた瞬間にボタンが戻るので、
    // 見ないと、同じタップがそのまま「飛ばす」「一時停止」を押したことになる。
    let waking = false;
    const woke = () => { const only = waking; waking = false; return only; };
    watch(action, 'click', () => command?.());
    watch(skipButton, 'click', e => {
      e.stopPropagation();
      if (!woke()) finish('skip');
    });
    watch(pauseButton, 'click', () => { if (!woke()) pause(); });
    watch(stage, 'pointerdown', () => {
      waking = controls.classList.contains('quiet');
      reveal();
    });
    watch(stage, 'pointermove', e => { if (e.pointerType === 'mouse') reveal(); });
    watch(stage, 'keydown', e => {
      e.stopPropagation();
      if (e.key === 'Escape' && !e.repeat) {
        e.preventDefault();
        finish('skip');
      }
      if (e.key === ' ' && e.target === stage && !e.repeat) {
        e.preventDefault();
        if (running) pause();
        else command?.();
      }
    });
    watch(document, 'visibilitychange', () => {
      if (document.hidden && running) pause();
    });
    watch(root, 'pagehide', pause);
    watch(audio, 'playing', playing);
    watch(audio, 'ended', () => finish('ended'));
    watch(audio, 'pause', () => {
      if (running && audio.paused && !audio.ended && !buffering) pause();
    });
    watch(audio, 'waiting', () => {
      if (!running || buffering) return;
      waiting = true;
      waitingAt = audio.currentTime;
      movie.pause();
      clearTimeout(waitTimer);
      waitTimer = setTimeout(() => {
        if (running && waiting) menu('曲を読み込み中…');
      }, 900);
    });
    // WebKitでは再読込から復帰しても playing が再通知されず、曲だけ進む場合がある。
    // 最低1コマぶん音が進んだことを確認して、同じ再生処理へ戻す。
    watch(audio, 'timeupdate', () => {
      if (waiting && !audio.paused && !audio.seeking && audio.readyState >= 2 &&
          audio.currentTime-waitingAt >= 1/data.fps) playing();
    });
    watch(audio, 'seeked', () => { lastLoad = -1; draw(true) });
    watch(audio, 'error', () => {
      // 初回の音と絵は init でまとめて確認する。再試行がまだできない間はボタンを出さない。
      if (!loading) retry('曲を読み込めませんでした', reload);
    });
    watch(movie, 'error', () => retry('映像を読み込めませんでした', reload));
    watch(movie, 'loadeddata', () => draw(true));
    watch(movie, 'canplay', () => { if (buffering) draw(true) });
    watch(movie, 'seeked', () => {
      if (!running || buffering || seekVideo) draw(true);
    });
    if (root.ResizeObserver) {
      observer = new ResizeObserver(fit);
      observer.observe(stage);
    }
    watch(root, 'resize', fit);

    const api = {
      play, pause, skip: () => finish('skip'), destroy: () => finish(),
      get currentTime() { return audio.currentTime }
    };
    active.set(host, api);
    init();
    return api;
  }
  root.KanonED = {mount};
})(globalThis);
