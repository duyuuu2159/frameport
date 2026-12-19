/* Pure timing, validation, composition geometry and bounded editing history.
 * Integers are milliseconds, except pixel sizes, counts and byte lengths. */
(function (scope, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else scope.FramePort = factory();
})(globalThis, function () {
  'use strict';

  const limits = Object.freeze({
    frames: 36, duration: 43200000, pixels: 33554432, side: 8192,
    assetEdge: 1600, assetPixels: 1440000, thumbEdge: 440, projectBytes: 65536,
    boardBytes: 24 * 1048576, historyBytes: 32 * 1048576, steps: 24,
    sheetPixels: 12582912, sheetSide: 8192, title: 64, note: 180
  });
  const film = Object.freeze({ kind: 'film', duration: 30000, width: 1600, height: 900 });
  const isInt = (v, min, max) => Number.isSafeInteger(v) && v >= min && v <= max;
  const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pad = n => String(n).padStart(2, '0');
  function check(ok, code = 'invalid') {
    if (!ok) throw new Error(code);
  }

  function clock(ms) {
    check(isInt(ms, 0, limits.duration), 'time');
    const s = Math.floor(ms / 1000), h = Math.floor(s / 3600);
    return (h ? pad(h) + ':' : '') + pad(Math.floor(s / 60) % 60) + ':' +
      pad(s % 60) + '.' + String(ms % 1000).padStart(3, '0');
  }

  function parseTime(text) {
    if (typeof text !== 'string') return null;
    const parts = text.trim().split(':');
    if (parts.length > 3) return null;
    const final = parts.pop();
    if (!/^\d{1,5}(?:\.\d{1,3})?$/.test(final)) return null;
    if (parts.length && (+final >= 60 || final.split('.')[0].length > 2)) return null;
    if (!parts.every(p => /^\d{1,2}$/.test(p))) return null;
    const minutes = Number(parts.pop() || 0), hours = Number(parts.pop() || 0);
    if (minutes > 59) return null;
    const value = Math.round(((hours*60+minutes)*60 + Number(final)) * 1000);
    return isInt(value, 0, limits.duration) ? value : null;
  }

  function sampleTimes(start, end, count) {
    check(isInt(start, 0, limits.duration) && isInt(end, start+1, limits.duration), 'range');
    check(isInt(count, 1, limits.frames), 'count');
    check(end - start >= count, 'range');
    // Bin centers; no duplicate end point or seek at the exact duration.
    return Array.from({length: count}, (_, i) =>
      start + Math.floor((i + 0.5) * (end-start) / count));
  }

  function missing(entries, times) {
    const seen = new Set(entries.map(e => e.ms)), added = [];
    for (const ms of times) {
      if (!seen.has(ms)) added.push(ms);
      seen.add(ms);
    }
    check(seen.size <= limits.frames, 'full');
    return added;
  }

  function fit(width, height, maxWidth, maxHeight, enlarge = false) {
    check([width, height, maxWidth, maxHeight].every(v => Number.isFinite(v) && v >= 1));
    const scale = Math.min(maxWidth/width, maxHeight/height, enlarge ? Infinity : 1);
    return { width: Math.max(1, Math.floor(width * scale)),
      height: Math.max(1, Math.floor(height * scale)) };
  }

  function captureSize(width, height) {
    const fitted = fit(width, height, limits.assetEdge, limits.assetEdge);
    const pixels = fitted.width * fitted.height;
    if (pixels <= limits.assetPixels) return fitted;
    const scale = Math.sqrt(limits.assetPixels / pixels);
    return {width:Math.floor(fitted.width*scale),height:Math.floor(fitted.height*scale)};
  }

  function sheetPlan(count, columns, width, height) {
    check(isInt(count, 1, limits.frames) && isInt(columns, 1, 4), 'count');
    check(isInt(width, 1, limits.side) && isInt(height, 1, limits.side));
    columns = Math.min(count, columns);
    const rows = Math.ceil(count / columns), cell = 1000, gap = 38, pad = 62;
    const photo = Math.round(cell / clamp(width / height, 0.8, 2.25));
    const stride = photo + 185, top = 198;
    const layoutWidth = pad*2 + columns*cell + (columns-1)*gap;
    const layoutHeight = top + rows*stride + 47;
    const scale = Math.min(3840 / layoutWidth, limits.sheetSide / layoutHeight,
      Math.sqrt(limits.sheetPixels / (layoutWidth*layoutHeight)));
    return { columns, rows, cell, gap, pad, photo, stride, top, layoutWidth, layoutHeight,
      width: Math.floor(layoutWidth*scale), height: Math.floor(layoutHeight*scale) };
  }

  function validateSource(data) {
    check(object(data) && ['local','film'].includes(data.kind));
    const {kind, width, height, duration, bytes} = data;
    check(isInt(width, 1, limits.side) && isInt(height, 1, limits.side) &&
      width*height <= limits.pixels && isInt(duration, 1, limits.duration), 'dimensions');
    if (kind === 'film') {
      check(width === film.width && height === film.height && duration === film.duration);
      return film;
    }
    check(isInt(bytes, 1, Number.MAX_SAFE_INTEGER));
    return {kind, width, height, duration, bytes};
  }

  function matches(a, b) {
    return a.kind === b.kind && a.width === b.width && a.height === b.height &&
      a.duration === b.duration && a.bytes === b.bytes;
  }

  function clean(text, max, allowEmpty = true) {
    check(typeof text === 'string' && text.length <= max && (allowEmpty || text.trim().length));
    check(!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069\uD800-\uDFFF]/u.test(text));
    // Reject path-like annotations; file names are never copied from File objects.
    check(!/(?:file\s*:|[a-z]:[\\/]|\\\\|(?:^|[\s"'(])\/(?:[^/\s]+\/)+|data\s*:\s*video\/|blob:)/i.test(text),'private');
    return text.trim();
  }

  function project(input) {
    check(object(input) && input.format === 'frameport' && input.version === 1);
    const source = validateSource(input.source);
    const title = clean(input.title, limits.title, false);
    const playhead = input.playhead;
    check(isInt(playhead, 0, source.duration));
    check(Array.isArray(input.entries) && input.entries.length <= limits.frames);
    const seen = new Set();
    const entries = input.entries.map(e => {
      check(object(e) && isInt(e.ms, 0, source.duration-1) && !seen.has(e.ms));
      seen.add(e.ms);
      return { ms: e.ms, note: clean(e.note, limits.note) };
    });
    // Whitelist keys at every level. Captures, URLs and media bytes stay in memory.
    return { format: 'frameport', version: 1, title, source, playhead, entries };
  }

  function parseProject(text) {
    check(typeof text === 'string' && new TextEncoder().encode(text).length <= limits.projectBytes);
    let data;
    try { data = JSON.parse(text); } catch { throw new Error('invalid'); }
    return project(data);
  }

  function reorder(list, from, to) {
    check([from,to].every(i => isInt(i, 0, list.length-1)));
    if (from === to) return list;
    const result = list.slice();
    result.splice(to, 0, result.splice(from, 1)[0]);
    return result;
  }

  function retained(states) {
    const assets = new Set();
    let total = 0;
    for (const state of states) {
      for (const entry of state.entries) {
        const asset = entry.asset;
        if (!asset || assets.has(asset)) continue;
        assets.add(asset);
        total += asset.bytes;
      }
    }
    return total;
  }

  class History {
    constructor(state) {
      this.now = state;
      this.past = [];
      this.future = [];
    }
    commit(next) {
      if (next === this.now) return;
      check(next.entries.length <= limits.frames, 'full');
      check(retained([next]) <= limits.boardBytes, 'budget');
      this.future.length = 0;
      this.past.push(this.now);
      this.now = next;
      while (this.past.length > limits.steps ||
        (this.past.length && retained([next, ...this.past]) > limits.historyBytes)) {
        this.past.shift();
      }
    }
    undo() {
      if (this.past.length) {
        this.future.push(this.now);
        this.now = this.past.pop();
      }
    }
    redo() {
      if (this.future.length) {
        this.past.push(this.now);
        this.now = this.future.pop();
      }
    }
  }

  function escape(text) {
    return String(text).replace(/[&<>"']/g,
      c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
  }

  // Canvas has no native wrapping. Preserve graphemes when Intl.Segmenter exists.
  function wrap(text, width, lines, measure) {
    const glyphs = typeof Intl.Segmenter === 'function'
      ? Array.from(new Intl.Segmenter(undefined, {granularity:'grapheme'}).segment(text), s => s.segment)
      : Array.from(text);
    const out = [];
    let line = '';
    for (const ch of glyphs) {
      if (ch === '\n' || measure(line+ch) > width) {
        if (out.length === lines-1) {
          while (line && measure(line+'…') > width) line = Array.from(line).slice(0,-1).join('');
          out.push(line+'…');
          return out;
        }
        out.push(line);
        line = ch === '\n' ? '' : ch;
      } else line += ch;
    }
    out.push(line);
    return out;
  }

  return Object.freeze({ limits, film, check, clamp, pad, clock, parseTime, sampleTimes,
    missing, fit, captureSize, sheetPlan, validateSource, matches, clean, project, parseProject, reorder,
    retained, History, escape, wrap });
});
