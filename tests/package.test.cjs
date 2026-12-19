'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {spawnSync} = require('node:child_process');
const {inline} = require('../tools/inline.cjs');
const root = path.resolve(__dirname,'..');

test('package exposes its pure helper library without runtime dependency installation', () => {
  const pkg=require('../package.json');
  assert.equal(pkg.name,'frameport');
  assert.equal(pkg.license,'MIT');
  assert.deepEqual(Object.keys(pkg.dependencies || {}),[]);
  assert.equal(require('../').clock(1234),'00:01.234');
});
test('standalone HTML is deterministic and retains the entire license', () => {
  const html=inline();
  assert.equal(inline(),html);
  assert.ok(html.includes(fs.readFileSync(path.join(root,'LICENSE'),'utf8').trim()));
  assert.match(html,/<style>/);assert.match(html,/FramePortFilm/);
  assert.equal((html.match(/<script>/g)||[]).length,6);
  assert.doesNotMatch(html,/<(?:script|link)\s[^>]*(src|href)=|https?:\/\//i);
});
test('inline builder creates parents and refuses to overwrite any file', () => {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'frameport-test-'));
  const out=path.join(dir,'离线','portable.html');
  const build=(...args)=>spawnSync(process.execPath,[path.join(root,'tools','inline.cjs'),...args],{cwd:dir,encoding:'utf8'});
  try {
    assert.equal(build().status,1);
    assert.equal(build('oops.txt').status,1);
    assert.equal(build(out).status,0);
    assert.equal(fs.readFileSync(out,'utf8'),inline());
    fs.writeFileSync(out,'unchanged');
    const collision=build(out);
    assert.equal(collision.status,1);
    assert.match(collision.stderr,/EEXIST/);
    assert.equal(fs.readFileSync(out,'utf8'),'unchanged');
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
});
test('the workspace entry and portable build keep networking disabled', () => {
  for(const html of [fs.readFileSync(path.join(root,'index.html'),'utf8'),inline()]){
    assert.match(html,/connect-src 'none'/);assert.match(html,/media-src blob:/);
    assert.match(html,/base-uri 'none'/);assert.match(html,/form-action 'none'/);
    assert.doesNotMatch(html,/\bfetch\(|XMLHttpRequest|\.sendBeacon\(/);
  }
});
test('example is local WebM with an actual EBML header', () => {
  const fixture=fs.readFileSync(path.join(root,'examples','crossing.webm'));
  assert.equal(fixture.readUInt32BE(0),0x1a45dfa3);
  assert.ok(fixture.includes(Buffer.from('V_VP8')));
});

test('the bundled annotated project matches the local movie and static reader', () => {
  const C=require('../src/core.js');
  const data=C.parseProject(fs.readFileSync(path.join(root,'examples','crossing.json'),'utf8'));
  assert.equal(data.source.bytes,fs.statSync(path.join(root,'examples','crossing.webm')).size);
  assert.equal(data.source.duration,15000);
  const reader=fs.readFileSync(path.join(root,'examples','crossing-reader.html'),'utf8');
  assert.ok(reader.includes(C.escape(data.title)));
  assert.equal((reader.match(/<figure>/g)||[]).length,data.entries.length);
  for(const entry of data.entries) {
    assert.ok(reader.includes(C.escape(entry.note)));
    assert.ok(reader.includes(C.clock(entry.ms)));
  }
  assert.doesNotMatch(reader,/<script|<video|data:video|file:\/\/|blob:|crossing\.webm/i);
});
test('the built-in film manifest needs no file, paths or images', () => {
  const C=require('../src/core.js');
  const text=fs.readFileSync(path.join(root,'examples','last-train-west.json'),'utf8');
  const data=C.parseProject(text);
  assert.equal(data.source,C.film);
  assert.equal(data.entries.length,6);
  assert.ok(data.entries.some(e=>e.ms===data.playhead));
  assert.doesNotMatch(text,/file:|blob:|data:|\.webm|\.mp4/i);
});
