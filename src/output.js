/* A reader is plain, script-free HTML; it contains the captured JPEGs, never
 * video, application code, resource links, source metadata or project state. */
(function (scope, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./core.js'));
  else scope.FramePortOutput = factory(scope.FramePort);
})(globalThis, function (C) {
  'use strict';
  const {escape, pad, clock, check} = C;

  function reader(state, lang) {
    const zh = lang === 'zh', title = escape(C.clean(state.title, C.limits.title, false));
    const count = state.entries.length;
    check(count > 0 && count <= C.limits.frames, 'count');
    const frames = state.entries.map(({ms,note,asset}, i) => {
      const stamp = clock(ms), src = asset.full;
      check(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(src));
      const caption = escape(C.clean(note, C.limits.note));
      return `<figure>
<img src="${src}" alt="${pad(i+1)} · ${stamp}">
<figcaption><b>${pad(i+1)}</b> <time>${stamp}</time><p>${caption}</p></figcaption>
</figure>`;
    }).join('\n');
    return `<!doctype html>
<html lang="${zh ? 'zh-CN' : 'en'}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} — FramePort</title>
<style>
*{box-sizing:border-box}
body{font:16px/1.45 system-ui,sans-serif;color:#20262b;background:#fff;margin:0 auto;padding:4vw;max-width:1500px}
header{display:flex;align-items:center;gap:1em;justify-content:space-between;border-bottom:2px solid;padding-bottom:1em;margin-bottom:2em}
h1{font-size:clamp(22px,3vw,44px);letter-spacing:-.03em;line-height:1.13;overflow-wrap:anywhere;margin:0}
header span{font:700 14px monospace;color:#a0391d;white-space:nowrap}
small{display:block;margin-top:.7em;color:#535c64}
main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2em}
figure{margin:0;break-inside:avoid}
img{display:block;width:100%;height:auto;max-height:70vh;object-fit:contain;background:#f1f2f3}
figcaption{padding:.9em 0;overflow-wrap:anywhere}
time,b{font:600 15px monospace;letter-spacing:.03em}
b{color:#a0391d;padding-right:1em;border-right:1px solid #aeb3b8;margin-right:.8em}
p{white-space:pre-wrap;margin:.45em 0 0}
@media (max-width:680px){main{grid-template-columns:minmax(0,1fr)}header{align-items:flex-start;flex-direction:column}}
@page{size:A4 portrait;margin:13mm}
@media print{
 body{padding:0;font-size:10pt}
 header{display:block;margin-bottom:7mm;padding-bottom:3mm;break-after:avoid}
 h1{font-size:16pt}small,header span{font-size:9pt}
 main{display:block;columns:auto}
 figure{display:inline-block;vertical-align:top;width:48%;margin-right:1%;margin-bottom:4mm}
 img{height:52mm;max-height:none}
 figcaption{padding:2mm 0}time,b{font-size:9pt}p{font-size:9pt;white-space:normal}
}
</style>
</head>
<body>
<header><div><h1>${title}</h1>
<small>${zh ? '时间码为近似播放位置，非逐帧定位。' : 'Approximate playback timestamps, not frame-accurate.'}</small></div>
<span>FramePort / ${pad(count)} ${zh ? '画格' : 'STILLS'}</span></header>
<main>
${frames}
</main>
</body></html>`;
  }

  function plan(state, source, columns) {
    return C.sheetPlan(state.entries.length, columns, source.width, source.height);
  }

  // A spreadsheet-friendly edit list. Keep this independent from the reader
  // export so notes remain complete instead of being shortened for a canvas.
  function csv(state) {
    const count = state.entries.length;
    check(count > 0 && count <= C.limits.frames, 'count');
    // CSV quotes protect delimiters, not spreadsheet formulas. Prefix risky cells
    // (including those hidden behind leading whitespace or zero-width marks) with
    // an apostrophe to reduce formula evaluation risk in spreadsheets.
    const formulaLike = /^[\s\u200b-\u200f\u2060]*[=+\-@]/u;
    const quote = value => {
      const text = String(value);
      const safe = formulaLike.test(text) ? "'" + text : text;
      return '"' + safe.replaceAll('"', '""') + '"';
    };
    const rows = [['frame', 'milliseconds', 'timecode', 'note']];
    for (const [index, entry] of state.entries.entries()) {
      rows.push([index + 1, entry.ms, clock(entry.ms), C.clean(entry.note, C.limits.note)]);
    }
    // UTF-8 BOM keeps Chinese notes legible when the CSV is opened in Excel.
    return '\uFEFF' + rows.map(row => row.map(quote).join(',')).join('\r\n') + '\r\n';
  }

  async function paint(canvas, state, source, columns, lang, preview, signal, progress) {
    const g = plan(state, source, columns);
    const size = preview ? C.fit(g.width,g.height,840,860) : g;
    canvas.width = size.width;
    canvas.height = size.height;
    const c = canvas.getContext('2d', {alpha:false});
    check(c, 'budget');
    c.scale(canvas.width/g.layoutWidth, canvas.height/g.layoutHeight);
    c.fillStyle = '#faf9f6';
    c.fillRect(0,0,g.layoutWidth,g.layoutHeight);
    const font = 'system-ui, "Microsoft YaHei", sans-serif';
    const mono = 'Consolas, monospace';
    c.fillStyle = '#16232b';
    c.font = '700 60px ' + font;
    const title = C.clean(state.title, C.limits.title, false);
    c.fillText(C.wrap(title, g.layoutWidth-2*g.pad, 1, s => c.measureText(s).width)[0], g.pad,90);
    c.font = '500 27px ' + mono;
    const zh = lang === 'zh';
    c.fillText('FramePort   /   ' + pad(state.entries.length) + (zh ? ' 画格   ·   近似时间码' :
      ' STILLS   ·   APPROXIMATE TIMESTAMPS'), g.pad, 143, g.layoutWidth-2*g.pad);
    c.fillStyle = '#dc5a37';
    c.fillRect(g.pad,165,100,7);
    c.fillStyle = '#36424a';
    c.fillRect(g.pad+100,165,g.layoutWidth-2*g.pad-100,7);
    for (const [i, entry] of state.entries.entries()) {
      check(!signal?.aborted, 'cancelled');
      const x = g.pad+(i%g.columns)*(g.cell+g.gap);
      const y = g.top+Math.floor(i/g.columns)*g.stride;
      const img = new Image();
      img.src = preview ? entry.asset.thumb : entry.asset.full;
      try {
        await img.decode();
        check(!signal?.aborted, 'cancelled');
        const dim = C.fit(img.naturalWidth,img.naturalHeight,g.cell,g.photo,true);
        c.fillStyle = '#152128';
        c.fillRect(x,y,g.cell,g.photo);
        c.drawImage(img, x+(g.cell-dim.width)/2,y+(g.photo-dim.height)/2,dim.width,dim.height);
      } finally { img.removeAttribute('src'); }
      c.font = '700 32px ' + mono;
      c.fillStyle = '#bd4624';
      c.fillText(pad(i+1),x,y+g.photo+49);
      c.fillStyle = '#31404b';
      c.fillText(clock(entry.ms),x+84,y+g.photo+49);
      c.font = '500 32px ' + font;
      const note = C.clean(entry.note, C.limits.note).replace(/\s+/g, ' ');
      C.wrap(note,g.cell,2,s => c.measureText(s).width).forEach((line, j) =>
        c.fillText(line,x,y+g.photo+95+j*39));
      progress?.(i+1,state.entries.length);
    }
  }
  return { reader, plan, paint, csv };
});
