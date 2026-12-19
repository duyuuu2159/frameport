/* Optional driver, not a product dependency. Exercises the actual file:// app
 * and a real local VP8 WebM with all HTTP(S) traffic forbidden and recorded. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
const root = path.resolve(__dirname,'..');
const app = path.resolve(process.env.STUDIO_PATH || path.join(root,'index.html'));
const out = path.resolve(process.env.QA_OUT || path.join(root,'dist','qa'));
const output = name => path.join(out,name);
const fixture = path.join(root,'examples','crossing.webm');
const widths = [320,360,375,390,415,416,480,525,526,560,610,611,640,699,750,751,820,
  900,960,961,1024,1100,1160,1161,1280,1440,1680,1920];
const desktop = {width:1440,height:940};
const phone = {width:390,height:844};
const records = {widths, requests:[], errors:[], warnings:[], checks:[]};
const check = line => { records.checks.push(line); console.log('OK: '+line); };
fs.mkdirSync(out,{recursive:true});

async function ready(p) {
  await p.waitForFunction(() => !document.querySelector('#task').open && !!document.querySelector('#screen > *'));
}
async function total(p,n) {
  await p.waitForFunction(n => !document.querySelector('#task').open &&
    document.querySelectorAll('.frame').length===n,n);
}
async function save(p,selector,file) {
  const [download] = await Promise.all([p.waitForEvent('download'),p.click(selector)]);
  await download.saveAs(output(file));
  assert.equal(await download.failure(),null);
  return fs.readFileSync(output(file));
}
async function action(p,key) { await p.click('#menu [data-action="'+key+'"]'); }
async function submit(p) { await p.click('#actions .primary'); }
async function text(p,selector) { return (await p.locator(selector).innerText()).trim(); }
async function screenshot(p,name,fullPage=false) {
  await p.mouse.move(0,0);
  await p.screenshot({path:output(name+'.jpg'),quality:94,fullPage,animations:'disabled'});
}
async function choose(p,selector,file) {
  const [chooser] = await Promise.all([p.waitForEvent('filechooser'),p.click(selector)]);
  await chooser.setFiles(file);
}
async function layout(p,lang) {
  for (const width of widths) {
    await p.setViewportSize({width,height:844});
    const defects = await p.evaluate(async () => {
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const issues=[];
      if (document.documentElement.scrollWidth>innerWidth) issues.push('page');
      for (const node of document.querySelectorAll('.bar,.controls,.sample-fields,.board-header,.sampling,.input,.timer,.caption,.help-row,footer')) {
        if (node.scrollWidth>node.clientWidth+1) issues.push([node.className,node.scrollWidth,node.clientWidth]);
      }
      for (const el of document.querySelectorAll('button,select')) {
        const box=el.getBoundingClientRect();
        if (!box.width) continue;
        if (box.left < -1 || box.right>innerWidth+1 || box.width<20 || box.height<23)
          issues.push([el.id||el.className,box.left,box.right,box.width,box.height]);
        if (!el.getAttribute('aria-label') && !el.textContent.trim()) issues.push('missing name: '+el.id);
      }
      const frame=document.querySelector('.frame img');
      if (frame && !frame.naturalWidth) issues.push('empty still');
      return issues;
    });
    assert.deepEqual(defects,[],lang+' @ '+width+' px '+JSON.stringify(defects.slice(0,5)));
  }
  await p.setViewportSize(desktop);
  check(lang+' layout: '+widths.length+' viewport widths');
}
function privacy(payload) {
  const text=payload.toString('utf8');
  assert.doesNotMatch(text,/crossing\.webm|frameport-secret|file:\/\/|[a-z]:\\\\|blob:|data:video|<video\b|<script\b|<iframe\b|<object\b/i);
  assert.ok(!payload.includes(fs.readFileSync(fixture).subarray(0,80)));
}
async function reader(context,file,count,title,pdfName) {
  const page=await context.newPage();
  await page.goto(pathToFileURL(output(file)).href);
  assert.equal(await text(page,'h1'),title);
  assert.equal(await page.locator('img').count(),count);
  assert.equal(await page.locator('script,video,iframe,object,a').count(),0);
  assert.ok(await page.evaluate(() => [...document.images].every(img=>img.naturalWidth && img.src.startsWith('data:image/jpeg;base64,'))));
  await page.setViewportSize(phone);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.setViewportSize(desktop);
  const pdf=await page.pdf({path:output(pdfName),format:'A4',displayHeaderFooter:false,printBackground:true});
  assert.match(pdf.toString('ascii',0,5),/^%PDF-/);
  assert.ok(pdf.length>15000);
  await page.close();
}
async function run() {
  const browser=await chromium.launch({executablePath:process.env.BROWSER_EXE,headless:true,
    args:['--disable-background-networking','--disable-component-update']});
  records.browser=browser.version();
  let current;
  try {
    async function context(options={}) {
      const ctx=await browser.newContext({viewport:desktop,locale:'en-US',offline:true,
        acceptDownloads:true,serviceWorkers:'block',...options});
      ctx.setDefaultTimeout(15000);
      ctx.on('request',r=>{if(/^https?:/i.test(r.url()))records.requests.push(r.url());});
      ctx.on('page',p=>{
        p.on('pageerror',error=>records.errors.push(error.message));
        p.on('console',msg=>{
          // Edge opens an internal downloads hub; record only the workbench and its readers.
          if (/^(edge|chrome):/.test(p.url()) || /^The resource edge:\/\/downloads-hub\//.test(msg.text())) return;
          if (['warning','error'].includes(msg.type())) records.warnings.push(msg.text().slice(0,300));
        });
      });
      await ctx.addInitScript(()=>{
        Object.defineProperty(window,'localStorage',{get(){ throw new Error('Storage prohibited by QA'); }});
        // Record the print button invocation; exercise the real print engine via page.pdf below.
        window.print=()=>document.documentElement.setAttribute('data-printed','yes');
      });
      return ctx;
    }
    async function visit(ctx) {
      current=await ctx.newPage();
      await current.goto(pathToFileURL(app).href);
      await total(current,6);
      return current;
    }
    const ctx=await context();
    const p=await visit(ctx);
    assert.equal(await p.evaluate(()=>navigator.onLine),false);
    assert.equal(await text(p,'#clock'),'00:12.400');
    await screenshot(p,'desktop-en');
    await layout(p,'en');
    await p.click('#lang');
    assert.equal(await text(p,'.frame:first-child .note'),'破晓的山谷');
    await screenshot(p,'desktop-zh');
    await layout(p,'zh');
    await p.click('#lang');
    await p.click('#export');
    await p.waitForFunction(()=>document.querySelector('#paper')?.width>400);
    await p.waitForTimeout(150);
    await screenshot(p,'export');
    const png=await save(p,'#png','last-train-west.png');
    assert.equal(png.readUInt32BE(0),0x89504e47);
    assert.equal(png.readUInt32BE(16),3840);
    assert.ok(png.readUInt32BE(20)>2000);
    await p.click('#export');
    privacy(await save(p,'#html','last-train-west.html'));
    await reader(ctx,'last-train-west.html',6,'Last Train West','last-train-west.pdf');
    await p.click('#export');
    await p.click('#pdf');
    await p.frameLocator('iframe.print').locator('html[data-printed=yes]').waitFor({state:'attached'});
    await p.frameLocator('iframe.print').locator('html').evaluate(node=>node.ownerDocument.defaultView.dispatchEvent(new Event('afterprint')));
    const progress=await save(p,'#save','last-train-west.json');
    privacy(progress);
    assert.equal(JSON.parse(progress).entries.length,6);
    check('3840px PNG, script-free HTML reader, print dispatch, Chromium PDF, JSON');
    await p.click('#play');
    await p.waitForFunction(()=>Number(document.querySelector('#seek').value)>12550);
    await p.click('#play');
    await p.click('#back');
    await p.click('#clock');
    await p.fill('#value','12.5');
    await submit(p);
    assert.equal(await text(p,'#clock'),'00:12.500');
    await p.click('#capture');
    await total(p,7);
    await p.click('#capture');
    assert.match(await text(p,'#toast'),/already/);
    await p.click('#undo'); await total(p,6);
    await p.click('#redo'); await total(p,7);
    await p.click('#undo');
    const first=p.locator('.photo').first(), second=p.locator('.photo').nth(1);
    await first.dragTo(second);
    assert.equal(await text(p,'.frame:first-child time'),'00:07.050');
    await p.click('#sort');
    assert.equal(await text(p,'.frame:first-child time'),'00:02.100');
    await p.fill('#count','26');
    await p.click('#sample');
    await p.click('#cancel');
    await total(p,6);
    assert.match(await text(p,'#toast'),/Cancelled/);
    await p.fill('#count','36');
    await p.click('#sample');
    assert.match(await text(p,'#toast'),/36-frame/);
    await total(p,6);
    await p.fill('#start','abc');
    await p.click('#sample');
    assert.match(await text(p,'#toast'),/range/);
    await p.click('#resetRange');
    await p.click('#clear');
    await submit(p);
    await total(p,0);
    assert.equal(await p.isDisabled('#export'),true);
    await p.click('#undo');
    await total(p,6);
    check('demo playback, manual seek, duplicate suppression, drag, sort, undo/redo, cancellation, limits, clear');
    await p.setInputFiles('#videoFile',{name:'broken.webm',mimeType:'video/webm',buffer:Buffer.from('not a movie')});
    await p.waitForFunction(()=>document.querySelector('#toast').textContent.includes('decode'));
    await total(p,6);
    await p.setInputFiles('#projectFile',{name:'bad.json',mimeType:'application/json',buffer:Buffer.from('bogus')});
    await p.waitForFunction(()=>document.querySelector('#toast').textContent.includes('Invalid'));
    await total(p,6);
    check('malformed media and project leave the previous storyboard intact');
    await choose(p,'#openVideo',fixture);
    await total(p,0);
    assert.equal(await text(p,'#meta'),'640 × 360');
    assert.equal(await text(p,'#end'),'00:15.000');
    await layout(p,'local');
    await p.selectOption('#rate','1.5');
    await p.click('#play');
    await p.waitForFunction(()=>document.querySelector('video').currentTime>.12);
    assert.equal(await p.locator('video').evaluate(el=>el.playbackRate),1.5);
    await p.click('#play');
    await p.selectOption('#rate','1');
    await p.click('#play');
    await p.waitForFunction(()=>document.querySelector('video').currentTime>.15);
    await p.click('#play');
    await p.click('#mute');
    assert.equal(await p.locator('video').evaluate(el=>el.muted),false);
    await p.click('#clock'); await p.fill('#value','16');await submit(p);
    assert.match(await text(p,'#alert'),/within/);
    await p.fill('#value','3.2');await submit(p);
    await p.keyboard.press('ArrowRight');
    assert.equal(await text(p,'#clock'),'00:03.300');
    await p.click('#capture');await total(p,1);
    await p.click('#markIn');
    assert.equal(await p.inputValue('#start'),'00:03.300');
    await p.click('#next'); await p.click('#markOut');
    assert.equal(await p.inputValue('#finish'),'00:03.400');
    await p.click('#back');
    await p.click('#resetRange');
    await p.fill('#count','6');await p.click('#sample');await total(p,7);
    const order=await p.locator('.photo time').allTextContents();
    assert.deepEqual(order,['00:03.300','00:01.250','00:03.750','00:06.250','00:08.750','00:11.250','00:13.750']);
    const different=await p.evaluate(()=>new Set([...document.querySelectorAll('.photo img')].map(e=>e.src)).size);
    assert.equal(different,7);
    await p.click('#sort');
    await p.click('.frame:first-child .note');
    await p.fill('#value','D:\\frameport-secret\\source.mp4');
    await submit(p);
    assert.match(await text(p,'#alert'),/paths/);
    const note='Cut <b>north</b> & listen · 分镜';
    await p.fill('#value',note); await submit(p);
    await p.click('#title');await p.fill('#value','Crossing / 01');await submit(p);
    await p.click('.frame:first-child .caption .icon');
    const jpg=await save(p,'#menu [data-action="still"]','still.jpg');
    assert.equal(jpg.readUInt16BE(0),0xffd8);
    await p.click('#export');
    await p.selectOption('#columns','2');
    await save(p,'#png','crossing.png');
    await p.click('#export');
    const html=await save(p,'#html','crossing.html');
    privacy(html);
    assert.match(html.toString(),/Cut &lt;b&gt;north&lt;\/b&gt; &amp; listen/);
    await reader(ctx,'crossing.html',7,'Crossing / 01','crossing.pdf');
    const json=await save(p,'#save','crossing.json');
    privacy(json);
    assert.ok(json.length<2500);
    const data=JSON.parse(json);
    assert.equal(data.source.bytes,fs.statSync(fixture).size);
    assert.equal(data.entries[0].note,note);
    check('real WebM plays, mute, nudging, seven distinct captures, note escaping and source-free exports');
    await p.setInputFiles('#projectFile',output('last-train-west.json'));
    await p.waitForSelector('#actions .primary');await submit(p);await total(p,6);
    assert.equal(await p.locator('#screen canvas').count(),1);
    const modified={...data,source:{...data.source,bytes:data.source.bytes+1}};
    await p.setInputFiles('#projectFile',{name:'wrong.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(modified))});
    await choose(p,'#actions .primary',fixture);
    await p.waitForSelector('#alert:not([hidden])');
    assert.match(await text(p,'#alert'),/does not match/);
    await p.click('#close');
    await total(p,6);
    await p.click('#project');
    await choose(p,'#menu [data-action="openProgress"]',output('crossing.json'));
    await choose(p,'#actions .primary',fixture);
    await total(p,7);
    assert.equal(await text(p,'#clock'),'00:03.300');
    assert.equal(await text(p,'.frame:first-child .note'),note);
    const restored=await save(p,'#save','restored.json');
    assert.deepEqual(JSON.parse(restored),data);
    check('sample restore, mismatched-source rejection, correct rebind and lossless progress round trip');
    await p.click('#clear'); await submit(p);
    await p.fill('#count','36'); await p.click('#sample'); await total(p,36);
    await p.click('#capture'); assert.match(await text(p,'#toast'),/36-frame/);
    await p.click('#undo'); await total(p,0);
    await p.click('#undo'); await total(p,7);
    check('36-still batch from real video, full-board handling and whole-batch undo');
    const mobileCtx=await context({viewport:phone,hasTouch:true,isMobile:true,locale:'zh-CN'});
    const mobile=await visit(mobileCtx);
    await screenshot(mobile,'mobile-zh',true);
    await mobile.tap('.frame:first-child .caption .icon');
    await mobile.tap('[data-action=later]');
    assert.equal(await text(mobile,'.frame:first-child time'),'00:07.050');
    await mobile.tap('.frame:first-child .caption .icon');
    await mobile.tap('[data-action=move]'); await mobile.fill('#value','6');await submit(mobile);
    assert.equal(await text(mobile,'.frame:last-child time'),'00:07.050');
    await mobile.tap('.frame:first-child .caption .icon');
    await mobile.tap('[data-action=delete]');
    await total(mobile,5);await mobile.tap('#undo');await total(mobile,6);
    await mobile.tap('#lang');
    await mobile.tap('#export');
    assert.ok(await mobile.locator('#dialog').evaluate(n=>n.scrollWidth<=n.clientWidth));
    await mobile.tap('#close');
    await mobile.tap('#undo'); await mobile.tap('#undo');
    await mobile.setInputFiles('#videoFile',fixture);
    await total(mobile,0);
    await mobile.tap('#capture'); await total(mobile,1);
    await mobile.tap('#next'); await mobile.tap('#capture'); await total(mobile,2);
    await mobile.tap('#export'); await mobile.tap('#close');
    check('touch menus, direct positioning, delete, undo and mobile export sheet');
    assert.deepEqual(records.errors,[]);
    assert.deepEqual(records.requests,[]);
    assert.deepEqual(records.warnings,[]);
    console.log('PASS: offline, no HTTP, page errors or warnings');
  } catch(error) {
    if(current && !current.isClosed()){
      await screenshot(current,'failure',true).catch(()=>{});
      console.error((await current.locator('body').innerText().catch(()=>'' )).slice(-1000));
    }
    console.error(records.errors,records.warnings);
    throw error;
  } finally {
    fs.writeFileSync(output('browser.json'),JSON.stringify(records,null,2)+'\n');
    await browser.close();
  }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
