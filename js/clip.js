// s9 Dela hoppet: spelar in hoppen till en liten film och sparar det bästa i loppet.
// Inspelningen går bara medan tomten är i luften (start vid hoppkanten, stopp 0,9 s efter landningen) och ritas in i en
// liten duk (360 px bred) med spelets namn, så att filmen blir lätt att dela. Ingen inspelning om webbläsaren saknar
// MediaRecorder eller captureStream – då visas ingen dela-knapp.
const MIMES = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
const MAX_MS = 6500;                                     // ett hopp spelas in högst så här länge

export function makeClip(src) {
  const can = typeof MediaRecorder !== 'undefined' && typeof HTMLCanvasElement !== 'undefined' && !!HTMLCanvasElement.prototype.captureStream;
  const mime = can ? MIMES.find((m) => { try { return MediaRecorder.isTypeSupported(m); } catch { return false; } }) || null : null;
  let cv = null, ctx = null, rec = null, cur = null, stopAt = 0, t0 = 0, font = 'sans-serif';
  const S = { on: !!mime, best: null, mime };

  function ensure() {
    const w = 360, h = Math.max(2, Math.round((w * src.height) / Math.max(1, src.width) / 2) * 2);
    if (!cv) { cv = document.createElement('canvas'); ctx = cv.getContext('2d'); font = getComputedStyle(document.documentElement).getPropertyValue('--disp').trim() || 'sans-serif'; }
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  }
  function finish(keep) {
    const r = rec, c = cur, ps = r?.parts; rec = null; stopAt = 0; cur = null;   // varje inspelning har sina egna bitar (mp4 kommer först vid stopp)
    if (!r) return;
    r.onstop = () => {
      try { r.stream?.getTracks?.().forEach((tr) => tr.stop()); } catch { /* ok */ }
      if (!keep || !c || c.score <= 0) return;
      const blob = new Blob(ps, { type: mime.split(';')[0] });
      if (blob.size > 4000 && (!S.best || c.score >= S.best.score)) S.best = { blob, score: c.score, label: c.label, flips: c.flips, mime: mime.split(';')[0] };
    };
    try { r.state !== 'inactive' ? r.stop() : r.onstop(); } catch { /* ok */ }
  }

  // tomten lämnar marken
  S.start = () => {
    if (!S.on || rec) return;
    try {
      ensure(); cur = { score: 0, label: '', flips: 0 }; t0 = performance.now(); stopAt = 0;
      const stream = cv.captureStream(30);
      rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 1.6e6 });
      const parts = (rec.parts = []); rec.ondataavailable = (e) => { if (e.data && e.data.size) parts.push(e.data); };
      rec.start(250);
    } catch { S.on = false; rec = null; }
  };
  // en bildruta: anropas direkt efter renderer.render (WebGL-duken töms när bilden visats)
  S.frame = () => {
    if (!rec) return;
    ensure();
    ctx.drawImage(src, 0, 0, cv.width, cv.height);
    ctx.save(); ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    ctx.font = `22px ${font}`; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(18,48,110,.9)'; ctx.fillStyle = '#fff';
    ctx.strokeText('🎅 Santa Surfer', cv.width / 2, cv.height - 22); ctx.fillText('🎅 Santa Surfer', cv.width / 2, cv.height - 22);
    if (cur?.label) { ctx.font = `26px ${font}`; ctx.fillStyle = '#ffd34a'; ctx.strokeText(cur.label, cv.width / 2, 64); ctx.fillText(cur.label, cv.width / 2, 64); }
    ctx.restore();
  };
  // landningen: hoppets poäng och text (volt + skruv …); filmen fortsätter 0,9 s till
  S.land = (score = 0, label = '', flips = 0) => { if (!rec || !cur) return; cur.score = score; cur.label = label; cur.flips = flips; stopAt = performance.now() + 900; };
  S.crash = () => finish(false);
  S.tick = () => { if (!rec) return; const now = performance.now(); if ((stopAt && now > stopAt) || now - t0 > MAX_MS) finish(!!stopAt); };
  S.reset = () => { finish(false); S.best = null; };
  return S;
}
