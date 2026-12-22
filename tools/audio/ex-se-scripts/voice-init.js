(() => {
  const dests = new Map(), C = AudioNode.prototype.connect; window.__cap = { start: 0, list: [] };
  AudioNode.prototype.connect = function (to, ...a) { const r = C.call(this, to, ...a);
    if (to instanceof AudioDestinationNode && !(this.context instanceof OfflineAudioContext)) { let d = dests.get(this.context); if (!d) { d = this.context.createMediaStreamDestination(); dests.set(this.context, d); } C.call(this, d); } return r; };
  window.__capStart = () => { for (const [ctx, d] of dests) { const rec = new MediaRecorder(d.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 256000 }), parts = [], one = { t: Date.now(), parts, rec }; rec.ondataavailable = (e) => parts.push(e.data); rec.onstart = () => { one.t = Date.now(); }; rec.start(); __cap.list.push(one); } };
  window.__capStop = async () => { const out = []; for (const o of __cap.list) { await new Promise((r) => { o.rec.onstop = r; o.rec.stop(); }); const b = new Uint8Array(await new Blob(o.parts).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); out.push([o.t, btoa(s)]); } return out; };
})();
