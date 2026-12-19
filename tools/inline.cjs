#!/usr/bin/env node
/* One HTML file, no bundler. Create exclusively; never replace an existing file. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'..');
const read = file => fs.readFileSync(path.join(root,file),'utf8');

function inline() {
  const license = read('LICENSE').trim();
  const scripts = ['core','film','media','output','ui','app'];
  let html = read('index.html');
  function replace(tag, contents) {
    if (html.split(tag).length !== 2) throw new Error('Expected one ' + tag);
    html = html.replace(tag, () => contents);
  }
  replace('<!doctype html>', '<!doctype html>\n<!--\n'+license+'\n-->');
  replace('<link rel="stylesheet" href="src/style.css">','<style>\n'+read('src/style.css')+'</style>');
  for (const name of scripts) {
    const file = 'src/'+name+'.js';
    const js = read(file);
    if (/<\/script/i.test(js)) throw new Error('Unsafe closing tag in '+file);
    replace('<script src="'+file+'"></script>','<script>\n'+js+'</script>');
  }
  if (/<(?:script|link)\b[^>]*(?:src|href)=/i.test(html)) throw new Error('Resource left behind');
  return html;
}

if (require.main === module) {
  try {
    const args = process.argv.slice(2);
    if (args.length !== 1 || !/\.html$/i.test(args[0])) throw new Error('Usage: node tools/inline.cjs <new-file.html>');
    const out = path.resolve(args[0]);
    const html = inline();
    fs.mkdirSync(path.dirname(out), {recursive:true});
    fs.writeFileSync(out,html,{flag:'wx'});
    if (fs.readFileSync(out,'utf8') !== html) throw new Error('Verification failed');
    console.log(out+' ('+Buffer.byteLength(html)+' bytes)');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
module.exports = {inline};
