'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../src/core.js');
const O = require('../src/output.js');
const {limits:L} = C;
const local = {kind:'local',width:1920,height:1080,bytes:901234,duration:14000};
const row = (ms,note='',bytes=180) => ({ms,note,asset:{bytes,full:'data:image/jpeg;base64,/9j/AAAA'}});
const project = () => ({format:'frameport',version:1,source:{...local},title:'North · 北',
  playhead:1000,entries:[row(500,'赤い空'),row(12000,'Half light')]});
const state = entries => ({title:'Board',entries});

test('formats millisecond and minute boundaries without rounding', () => {
  assert.equal(C.clock(0),'00:00.000');
  assert.equal(C.clock(59999),'00:59.999');
  assert.equal(C.clock(60000),'01:00.000');
  assert.equal(C.clock(3600001),'01:00:00.001');
  assert.equal(C.clock(L.duration),'12:00:00.000');
});
test('rejects invalid internal clock values', () => {
  for (const n of [-1,NaN,Infinity,1.9,L.duration+1,'10']) assert.throws(() => C.clock(n),/time/);
});
test('round trips timecodes across the entire twelve-hour range', () => {
  for (let i=0;i<=L.duration;i+=9383) assert.equal(C.parseTime(C.clock(i)),i);
});
test('accepts seconds, minute and hour syntax', () => {
  assert.equal(C.parseTime(' 12.4 '),12400);
  assert.equal(C.parseTime('9:02.03'),542030);
  assert.equal(C.parseTime('1:2:3.007'),3723007);
  assert.equal(C.parseTime('43200'),L.duration);
});
test('rejects malformed or ambiguous player positions', () => {
  for (const x of ['','1:60','60:00','00:001','00::10','3e2','5.1234','-1','12:00:00.001','10.',null,{}])
    assert.equal(C.parseTime(x),null,String(x));
});
test('sampling uses interval centers instead of both endpoints', () => {
  assert.deepEqual(C.sampleTimes(0,30000,6),[2500,7500,12500,17500,22500,27500]);
  assert.deepEqual(C.sampleTimes(800,990,1),[895]);
});
test('sampling stays inside a one-millisecond bin', () => {
  assert.deepEqual(C.sampleTimes(180,185,5),[180,181,182,183,184]);
  assert.deepEqual(C.sampleTimes(L.duration-1,L.duration,1),[L.duration-1]);
});
test('all legal batch sizes give unique increasing samples even for uneven bins', () => {
  for(let n=1;n<=L.frames;n++) {
    const times=C.sampleTimes(21,59478,n);
    assert.equal(new Set(times).size,n);
    for(const [i,ms] of times.entries()) {
      assert.ok(ms>=21 && ms<59478);
      assert.ok(Math.abs(ms-(21+(i+.5)*59457/n))<1);
      if (i) assert.ok(ms>times[i-1]);
    }
  }
});
test('invalid spans cannot silently clamp or yield duplicates', () => {
  for(const args of [[0,0,1],[1,0,1],[0,4,5],[-1,10,3],[0,L.duration+1,1],[1.2,10,1]])
    assert.throws(() => C.sampleTimes(...args),/range/);
});
test('rejects count outside budget or nonintegers', () => {
  for(const n of [37,0,NaN,1.5,'4']) assert.throws(() => C.sampleTimes(1,99,n),/count/);
});
test('append checks exact duplicate timestamps, retaining order and notes', () => {
  const first = row(10,'keep');
  assert.deepEqual(C.missing([first],[20,10,20,11]),[20,11]);
  assert.equal(first.note,'keep');
});
test('full board can skip existing times but cannot exceed 36', () => {
  const list=Array.from({length:36},(_,i)=>row(i));
  assert.deepEqual(C.missing(list,[0,35]),[]);
  assert.throws(()=>C.missing(list,[36]),/full/);
  assert.equal(list.length,36);
});
test('image fitting preserves landscape and portrait aspect', () => {
  assert.deepEqual(C.fit(3840,2160,1600,1600),{width:1600,height:900});
  assert.deepEqual(C.fit(1080,1920,440,440),{width:247,height:440});
});
test('source capture never enlarges a small image but sheet composition may', () => {
  assert.deepEqual(C.fit(96,54,960,540),{width:96,height:54});
  assert.deepEqual(C.fit(96,54,960,540,true),{width:960,height:540});
  assert.deepEqual(C.fit(1,8192,440,440),{width:1,height:440});
  assert.throws(()=>C.fit(0,1,2,2));
});
test('sheet defaults reach 3840px while staying bounded', () => {
  const p=O.plan(state(Array(6)),local,3);
  assert.equal(p.columns,3); assert.equal(p.rows,2);
  assert.equal(p.width,3840); assert.ok(p.height>=2000);
});
test('all column counts and extreme source shapes fit sheet budget', () => {
  for(const [w,h] of [[16,9],[9,16],[1,8192],[8192,1],[1,1]]) {
    for(let n=1;n<=L.frames;n++) for(let cols=1;cols<=4;cols++) {
      const p=C.sheetPlan(n,cols,w,h);
      assert.ok(p.width*p.height<=L.sheetPixels && p.width<=3840 && p.height<=L.sheetSide);
      assert.ok(p.rows*p.columns>=n && p.columns<=n);
      assert.ok(p.top+(p.rows-1)*p.stride+p.photo+145 < p.layoutHeight);
    }
  }
});
test('sheet rejects empty board and invalid columns', () => {
  for(const pair of [[0,1],[1,0],[2,1.5],[3,5],[37,4]]) assert.throws(()=>C.sheetPlan(...pair,1,1));
});
test('source validation accepts 8K but rejects oversized decoded frames', () => {
  const uhd={...local,width:7680,height:4320};
  assert.deepEqual(C.validateSource(uhd),uhd);
  for(const bad of [{width:0},{width:8193},{height:0},{width:8000,height:6000}])
    assert.throws(()=>C.validateSource({...local,...bad}),/dimensions/);
});
test('source validation rejects streams, empty and extended duration', () => {
  for(const duration of [0,Infinity,NaN,-1,0.5,L.duration+1])
    assert.throws(()=>C.validateSource({...local,duration}),/dimensions/);
  for(const bytes of [0,-1,3.1,Infinity]) assert.throws(()=>C.validateSource({...local,bytes}));
});
test('built-in sample must have exact dimensions and timebase', () => {
  assert.equal(C.validateSource({...C.film}),C.film);
  assert.throws(()=>C.validateSource({...C.film,width:1}));
  assert.throws(()=>C.validateSource({...C.film,duration:29}));
  assert.throws(()=>C.validateSource({...local,kind:'remote'}));
});
test('reconnect compares only media class, dimensions, duration and byte count', () => {
  assert.equal(C.matches(local,{...local,name:'a.mov'}),true);
  for(const key of ['width','height','bytes','duration','kind']) {
    assert.equal(C.matches(local,{...local,[key]:0}),false);
  }
});
test('progress uses an allowlist at the root, source and entry levels', () => {
  const input=project();
  input.path='C:\\private\\demo.mov';
  input.source.url='blob:private';
  input.entries[0].embedded='data:video/mp4;base64,abc';
  const text=JSON.stringify(C.project(input));
  assert.doesNotMatch(text,/private|blob:|data:|asset|embedded|url|path/);
  assert.deepEqual(C.parseProject(text).entries,[{ms:500,note:'赤い空'},{ms:12000,note:'Half light'}]);
});
test('project text rejects malformed, oversized and unsupported payloads', () => {
  for(const v of ['','[]','null','{}','{','不'.repeat(22000)]) assert.throws(()=>C.parseProject(v));
  for(const partial of [{version:2},{format:'not-frameport'},{entries:[] ,source:null}])
    assert.throws(()=>C.project({...project(),...partial}));
});
test('an empty local board and an end-position playhead are valid', () => {
  const input={...project(),entries:[],playhead:local.duration};
  assert.deepEqual(C.project(input),input);
});
test('invalid playhead or entry times cannot seek out of range', () => {
  for(const n of [-1,local.duration+1,2.1,null]) assert.throws(()=>C.project({...project(),playhead:n}));
  for(const n of [-1,local.duration,0.1,'1']) assert.throws(()=>C.project({...project(),entries:[row(n)]}));
});
test('bad entries and duplicate timing fail the entire import', () => {
  for(const entries of [null,{},[null],[row(4),row(4)],[row(3,4)],Array.from({length:37},(_,i)=>row(i))])
    assert.throws(()=>C.project({...project(),entries}));
});
test('description bounds reject empty titles and oversized annotations', () => {
  for(const title of [' ','a'.repeat(65),42]) assert.throws(()=>C.project({...project(),title}));
  assert.throws(()=>C.project({...project(),entries:[row(2,'a'.repeat(181))]}));
  assert.equal(C.clean('  🌞 中\n文  ',20),'🌞 中\n文');
});
test('common local paths, media URIs and control characters are blocked', () => {
  for(const s of ['D:\\work\\cut.mkv','C:/private/a','\\\\server\\a','file:///home/me','/Users/name/cut','data:video/mp4,abc','blob:test'])
    assert.throws(()=>C.clean(s,180),/private/);
  for(const s of ['\u0000','bad\u202ename','\ud800']) assert.throws(()=>C.clean(s,180));
});
test('moving backwards or forwards is immutable', () => {
  const items=['a','b','c'];
  assert.deepEqual(C.reorder(items,0,2),['b','c','a']);
  assert.deepEqual(C.reorder(items,2,1),['a','c','b']);
  assert.deepEqual(items,['a','b','c']);
  assert.equal(C.reorder(items,1,1),items);
});
test('invalid move indices do not alter the board', () => {
  const items=[row(1)];
  for(const pair of [[0,1],[0,-1],[1,0],[0,.1]]) assert.throws(()=>C.reorder(items,...pair));
  assert.equal(items.length,1);
});
test('undo and redo restore references without copying image strings', () => {
  const original=state([row(1)]), edited=state([row(2)]);
  const h=new C.History(original);
  h.commit(edited); h.undo(); h.undo();
  assert.equal(h.now,original);
  h.redo(); h.redo();
  assert.equal(h.now,edited);
});
test('a divergent edit clears redo only after validation succeeds', () => {
  const h=new C.History(state([]));
  h.commit(state([row(1)])); h.undo();
  assert.throws(()=>h.commit(state([row(2,'',L.boardBytes+1)])),/budget/);
  assert.equal(h.future.length,1); assert.equal(h.now.entries.length,0);
  h.commit(state([row(4)])); h.redo();
  assert.equal(h.now.entries[0].ms,4); assert.equal(h.future.length,0);
});
test('board history deduplicates identical asset objects across notes and order', () => {
  const a=row(3,'',512), b=row(4,'',256);
  assert.equal(C.retained([state([a,b]),state([b,{...a,note:'new'}])]),768);
});
test('history respects a hard count of states and a retained-byte budget', () => {
  const h=new C.History(state([]));
  for(let i=0;i<100;i++) h.commit(state([row(i)]));
  assert.equal(h.past.length,L.steps);
  for(let i=0;i<5;i++)h.commit(state([row(i,'',10*1048576)]));
  assert.ok(C.retained([h.now,...h.past]) <= L.historyBytes);
  assert.equal(h.past.length,2);
});
test('HTML reader escapes titles and notes; active markup is absent', () => {
  const html=O.reader({title:'<a> & "Q"',entries:[row(123,'</p><script>x</script>')]},'en');
  assert.match(html,/&lt;a&gt; &amp; &quot;Q&quot;/);
  assert.match(html,/&lt;script&gt;/);
  assert.doesNotMatch(html,/<script|<video|<iframe|<a\b|href=|javascript:/i);
  assert.match(html,/<time>00:00.123<\/time>/);
  assert.match(html,/default-src 'none'/);
});
test('reader includes print CSS, localized labels, order and JPEG-only sources', () => {
  const html=O.reader(state([row(200,'二'),row(100,'一')]),'zh');
  assert.equal((html.match(/<img src="data:image\/jpeg/g)||[]).length,2);
  assert.ok(html.indexOf('00:00.200') < html.indexOf('00:00.100'));
  assert.match(html,/zh-CN/);assert.match(html,/非逐帧定位/);assert.match(html,/@media print/);
});
test('reader refuses empty boards and non-JPEG sources', () => {
  assert.throws(()=>O.reader(state([]),'en'));
  for(const full of ['file:///a','https://example.test','data:video/mp4,foo','data:image/jpeg;base64,/9j/" onerror=bad']){
    const entry=row(23); entry.asset.full=full;
    assert.throws(()=>O.reader(state([entry]),'en'));
  }
});

test('CSV edit list preserves complete notes and quotes spreadsheet fields', () => {
  const text = O.csv(state([row(200, 'cut, then "hold"'), row(100, '第二行\n保留')]));
  assert.ok(text.startsWith('\uFEFF"frame","milliseconds","timecode","note"\r\n'));
  assert.match(text, /"1","200","00:00\.200","cut, then ""hold"""/);
  assert.match(text, /"2","100","00:00\.100","第二行\n保留"/);
  assert.ok(text.endsWith('\r\n'));
});
test('CSV prefixes formula-like notes before spreadsheet parsing', () => {
  for (const note of ['=1+1', '+1+1', '-1+1', '@SUM(1,1)', '\u200b=1+1']) {
    const text = O.csv(state([row(100, note)]));
    const escaped = "'" + note.replaceAll('"', '""');
    assert.ok(text.includes(`"1","100","00:00.100","${escaped}"`), JSON.stringify(note));
  }
  const ordinary = O.csv(state([row(100, 'cut =1+1')]));
  assert.ok(ordinary.includes('"cut =1+1"'));
});
test('shortening a PNG label does not alter the full HTML reader note', () => {
  const example='一二三四五六七八九';
  assert.deepEqual(C.wrap(example,4,2,x=>x.length),['一二三四','五六七…']);
  assert.ok(O.reader(state([row(5,example)]),'en').includes(example));
});
test('line wrapping respects emoji graphemes and forced newlines', () => {
  assert.deepEqual(C.wrap('🌅🌞\n🐦',2,3,s=>Array.from(s).length),['🌅🌞','🐦']);
});

test('full JPEGs cap decoded pixels independently of compressed size', () => {
  assert.deepEqual(C.captureSize(1600,900),{width:1600,height:900});
  assert.deepEqual(C.captureSize(2160,3840),{width:900,height:1600});
  assert.deepEqual(C.captureSize(4800,4800),{width:1200,height:1200});
  assert.deepEqual(C.captureSize(320,180),{width:320,height:180});
  for(let w=30;w<8192;w+=73) {
    const size=C.captureSize(w,3081);
    assert.ok(size.width*size.height<=L.assetPixels);
    assert.ok(size.width<=L.assetEdge && size.height<=L.assetEdge);
  }
});
