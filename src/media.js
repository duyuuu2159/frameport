/* Media stays local. The only reference to the original file is the temporary
 * video element's object URL. A staged source is disposable until committed. */
(function (scope, C, Film) {
  'use strict';
  const {check, limits, clamp, fit} = C;

  function pulse() { return new Promise(resolve => setTimeout(resolve, 0)); }
  function active(signal) { check(!signal?.aborted, 'cancelled'); }

  function ready(video, event, done, signal) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => finish('timeout'), 14000);
      const abort = () => finish('cancelled');
      const fail = () => finish('decode');
      function test() {
        if (signal?.aborted) abort();
        else if (video.error) fail();
        else if (done()) finish();
      }
      function finish(error) {
        clearTimeout(timer);
        video.removeEventListener(event, test);
        video.removeEventListener('loadeddata', test);
        video.removeEventListener('error', fail);
        signal?.removeEventListener('abort', abort);
        if (error) reject(new Error(error));
        else resolve();
      }
      video.addEventListener(event, test);
      video.addEventListener('loadeddata', test);
      video.addEventListener('error', fail);
      signal?.addEventListener('abort', abort, {once:true});
      test();
    });
  }

  function canvas(width, height) {
    const node = document.createElement('canvas');
    node.width = width;
    node.height = height;
    return node;
  }

  function film() {
    const element = canvas(Film.width, Film.height);
    let last = -1;
    function show(ms) {
      if (ms === last) return;
      Film.draw(element, ms);
      last = ms;
    }
    return { info:C.film, element, show,
      async seek(ms, signal) { active(signal); show(ms); await pulse(); active(signal); },
      dispose() { element.width = element.height = 1; }
    };
  }

  async function local(file, signal) {
    active(signal);
    check(file && file.size && (file.type.startsWith('video/') ||
      /\.(?:webm|mp4|m4v|mov|ogv|mkv)$/i.test(file.name)), 'decode');
    const element = document.createElement('video');
    const url = URL.createObjectURL(file);
    element.preload = 'auto';
    element.playsInline = true;
    element.muted = true;
    function dispose() {
      element.pause();
      element.onerror = null;
      element.removeAttribute('src');
      element.load();
      URL.revokeObjectURL(url);
    }
    try {
      element.src = url;
      await ready(element, 'loadedmetadata', () => element.readyState >= 1, signal);
      const info = C.validateSource({kind:'local', width:element.videoWidth,
        height:element.videoHeight, duration:Math.floor(element.duration*1000), bytes:file.size});
      await ready(element, 'canplay', () => element.readyState >= 2, signal);
      function show(ms) {
        const seconds = clamp(ms, 0, info.duration-1) / 1000;
        if (Math.abs(element.currentTime-seconds) > 0.0001) element.currentTime = seconds;
      }
      async function seek(ms, signal) {
        active(signal);
        element.pause();
        show(ms);
        await ready(element, 'seeked', () => !element.seeking && element.readyState >= 2, signal);
        active(signal);
      }
      return { info, element, show, seek, dispose };
    } catch (error) {
      dispose();
      throw error;
    }
  }

  function jpeg(input, info, edge, quality) {
    const {width,height} = edge === limits.assetEdge
      ? C.captureSize(info.width,info.height)
      : fit(info.width,info.height,edge,edge);
    const out = canvas(width,height);
    try {
      const ctx = out.getContext('2d', {alpha:false});
      check(ctx, 'budget');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(input, 0, 0, width, height);
      const data = out.toDataURL('image/jpeg', quality);
      check(data.startsWith('data:image/jpeg;base64,'), 'budget');
      return data;
    } finally { out.width = out.height = 1; }
  }

  async function collect(source, items, used, signal, progress) {
    const result = [];
    for (const {ms,note} of items) {
      active(signal);
      await source.seek(ms, signal);
      const full = jpeg(source.element, source.info, limits.assetEdge, 0.91);
      const thumb = jpeg(source.element, source.info, limits.thumbEdge, 0.86);
      const asset = {full, thumb, bytes:full.length + thumb.length};
      used += asset.bytes;
      check(used <= limits.boardBytes, 'budget');
      result.push({ ms, note, asset });
      progress(result.length, items.length);
      await pulse();
    }
    active(signal);
    return result;
  }

  scope.FramePortMedia = { pulse, active, film, local, collect, canvas };
})(globalThis, FramePort, FramePortFilm);
