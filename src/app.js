/* FramePort session controller. A single writer owns the media clock while
 * capturing. New sources and batches are staged before the history changes. */
(function (C, Film, Media, Output, UI) {
  'use strict';
  const {$, t, labelButton, toast, report, button, dialog, close, menu, glyph} = UI;
  const {pad, clock, clamp, check, limits, escape} = C;
  let source, history, baseline = '', position = 0, playing = false;
  let request = 0, wallStart = 0, mediaStart = 0, generation = 0;
  let job = null, dragIndex = -1, previewJob = null, columns = 3;
  const isLocal = () => source.info.kind === 'local';
  const state = () => history.now;
  const frames = () => state().entries;
  const duration = () => source.info.duration;
  const rows = () => frames().map(({ms,note}) => ({ms,note}));
  const snapshot = () => JSON.stringify([state().title, rows()]);
  const dirty = () => !!history && snapshot() !== baseline;

  function language(next) {
    UI.translate(next);
    if (history) {
      // Translate only untouched example notes; never rewrite an edited board.
      if (history.demoText && !isLocal() && !dirty() && !history.past.length && !history.future.length &&
        frames().length === Film.shots.length && frames().every((e,i) =>
          e.ms === Film.shots[i][0] && Film.shots[i].slice(1).includes(e.note))) {
        const entries = frames().map((e,i) => ({...e,note:Film.shots[i][UI.lang==='zh'?2:1]}));
        history = new C.History({...state(), entries});
        history.demoText = true;
        baseline = snapshot();
      }
      render();
    }
  }

  function tickUI(value) {
    position = clamp(Math.round(value), 0, duration());
    $('seek').value = String(position);
    $('seek').setAttribute('aria-valuetext', clock(position));
    $('clock').textContent = clock(position);
    $('played').style.width = (position*100/duration()) + '%';
    const selected = Math.min(position, duration()-1);
    const old = $('board').querySelector('.selected');
    const next = $('board').querySelector('[data-ms="'+selected+'"]');
    if (next !== old) {
      old?.classList.remove('selected');
      old?.firstElementChild.removeAttribute('aria-current');
      next?.classList.add('selected');
      next?.firstElementChild.setAttribute('aria-current', 'true');
    }
  }
  function pause() {
    generation++;
    cancelAnimationFrame(request);
    if (source && isLocal()) {
      source.element.pause();
      if (playing) tickUI(source.element.currentTime * 1000);
    }
    playing = false;
    labelButton('play','play');
  }
  function seek(ms) {
    pause();
    tickUI(ms);
    source.show(position);
  }
  function animate(now) {
    if (!playing) return;
    if (isLocal()) {
      tickUI(source.element.currentTime * 1000);
      if (source.element.ended || source.element.paused) return pause();
    } else {
      const ms = mediaStart + (now - wallStart) * Number($('rate').value);
      if (ms-position >= 33 || ms >= duration()) {
        tickUI(ms);
        source.show(position);
      }
      if (position === duration()) return pause();
    }
    request = requestAnimationFrame(animate);
  }
  async function toggle() {
    if (!source || job) return;
    if (playing) return pause();
    if (position >= duration()-1) seek(0);
    const token = ++generation;
    playing = true;
    labelButton('play','pause');
    if (isLocal()) {
      source.element.playbackRate = Number($('rate').value);
      try { await source.element.play(); }
      catch {
        if (token === generation) { pause(); report(new Error('decode')); }
        return;
      }
    }
    if (token !== generation) return;
    mediaStart = position;
    wallStart = performance.now();
    request = requestAnimationFrame(animate);
  }
  function fullRange() {
    $('start').value = clock(0);
    $('finish').value = clock(duration());
  }
  function showSource() {
    $('screen').replaceChildren(source.element);
    $('screen').onclick = toggle;
    $('screen').style.cursor = 'pointer';
    $('demo').hidden = isLocal();
    $('mute').hidden = !isLocal();
    labelButton('mute','unmute','mute');
    $('seek').max = String(duration());
    $('end').textContent = clock(duration());
    $('rate').value = '1';
    fullRange();
    $('meta').textContent = source.info.width + ' × ' + source.info.height;
    $('player').classList.toggle('long', duration() >= 3600000);
    $('start').classList.toggle('long', duration() >= 3600000);
    $('finish').classList.toggle('long', duration() >= 3600000);
    if (isLocal()) {
      source.element.onerror = () => { pause(); report(new Error('decode')); };
    }
  }

  function guide() {
    const touch = matchMedia('(pointer: coarse)').matches || innerWidth <= 750;
    document.querySelector('footer > span').textContent = t(touch ? 'touch' : 'organize');
  }
  window.addEventListener('resize',guide);

  function render() {
    $('screen').setAttribute('aria-label',t('preview'));
    $('title').firstElementChild.textContent = state().title;
    $('total').textContent = frames().length;
    $('empty').hidden = !!frames().length;
    $('undo').disabled = !history.past.length;
    $('redo').disabled = !history.future.length;
    $('sort').disabled = frames().length < 2;
    $('clear').disabled = !frames().length;
    $('export').disabled = !frames().length;
    guide();
    const grid = document.createDocumentFragment(), markers = document.createDocumentFragment();
    for (const [index,entry] of frames().entries()) {
      const stamp = clock(entry.ms), num = pad(index+1);
      const pin = document.createElement('span');
      pin.style.left = (entry.ms*100/duration()) + '%';
      markers.append(pin);
      const row = document.createElement('div');
      row.className = 'frame';
      row.dataset.ms = String(entry.ms);
      const photo = button('', () => seek(entry.ms), 'photo');
      photo.draggable = true;
      photo.setAttribute('aria-label', t('jump') + ' ' + stamp);
      photo.innerHTML = `<img alt="" draggable="false"><b>${num}</b><time>${stamp}</time>`;
      photo.firstChild.src = entry.asset.thumb;
      photo.ondragstart = e => {
        dragIndex = index;
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', num);
      };
      photo.ondragend = clearDrag;
      row.ondragover = e => {
        if (dragIndex < 0) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        row.classList.add('target');
      };
      row.ondragleave = () => row.classList.remove('target');
      row.ondrop = e => {
        if (dragIndex < 0) return;
        e.preventDefault();
        move(dragIndex,index);
        clearDrag();
      };
      const caption = document.createElement('div');
      caption.className = 'caption';
      const note = button('', () => editNote(index), entry.note ? 'bare note' : 'bare note blank');
      const span = document.createElement('span');
      span.dir = 'auto';
      span.textContent = entry.note || t('addNote');
      note.append(span);
      note.title = entry.note || t('addNote');
      note.setAttribute('aria-label', t('note') + ' ' + num + ': ' + entry.note);
      const more = button('', () => frameMenu(index,more), 'bare icon', 'dots');
      more.setAttribute('aria-label', t('frameActions') + ' ' + num);
      more.title = t('frameActions');
      more.setAttribute('aria-haspopup','true');
      caption.append(note, more);
      row.append(photo,caption);
      grid.append(row);
    }
    $('board').replaceChildren(grid);
    $('pins').replaceChildren(markers);
    tickUI(position);
  }
  function clearDrag() {
    document.querySelectorAll('.target').forEach(n => n.classList.remove('target'));
    dragIndex = -1;
  }
  function commit(entries, title = state().title) {
    history.commit({title, entries});
    render();
  }
  function move(from,to) {
    if (from !== to) {
      commit(C.reorder(frames(),from,to));
      $('board').children[to].querySelector('.photo').focus({preventScroll:true});
      $('board').children[to].scrollIntoView({block:'nearest'});
    }
  }
  function frameMenu(i,anchor) {
    const entry = frames()[i];
    menu(anchor, [
      ['note','pen',() => editNote(i)],
      ['still','photo',() => download(entry.asset.full,'frameport-'+pad(i+1)+'-'+entry.ms+'.jpg')],
      null,
      ['earlier','left',() => move(i,i-1),i===0],
      ['later','right',() => move(i,i+1),i===frames().length-1],
      ['move','sort',() => ask('move','position',String(i+1),2,value => {
        check(/^\d+$/.test(value) && +value>=1 && +value<=frames().length,'positionError');
        move(i,+value-1);
      })],
      null,
      ['delete','trash',() => {
        commit(frames().filter((_,index) => i !== index));
        toast(t('removed'));
      }]
    ]);
  }
  function ask(key, label, value, length, handler, entry = null) {
    pause();
    const field = entry
      ? `<img class="still" alt=""><label class="label" for="value">${t(label)} · ${length}</label>
          <textarea class="edit" id="value" dir="auto" maxlength="${length}"></textarea>`
      : `<label class="label" for="value">${t(label)}</label>
          <input class="edit" id="value" dir="auto" maxlength="${length}" autocomplete="off">`;
    function apply() {
      try { handler($('value').value); close(); }
      catch(error) { report(error); }
    }
    const heading = entry ? t(key) + '  /  ' + clock(entry.ms) : t(key);
    const info = entry || key === 'rename' ? '<p class="quiet">'+t('privacyTip')+'</p>' : '';
    dialog(heading,field+info,[button(t('cancel'),close,'bare'),button(t('apply'),apply,'primary')]);
    if (entry) document.querySelector('.still').src = entry.asset.full;
    const input = $('value');
    if (key === 'move') input.inputMode = 'numeric';
    input.value = value;
    input.onkeydown = event => {
      if (event.isComposing || event.key !== 'Enter' || (entry && !(event.metaKey || event.ctrlKey))) return;
      event.preventDefault();
      apply();
    };
    input.focus();
    input.select();
  }
  function editNote(index) {
    const entry = frames()[index];
    ask('note','note',entry.note,limits.note, value => {
      const note = C.clean(value,limits.note);
      if (entry.note !== note) commit(frames().map(e => e===entry ? {...e,note} : e));
    },entry);
  }
  function confirmChange(run, clear = false) {
    pause();
    if (!clear && !dirty()) return run();
    dialog(t(clear?'clear':'replace'),'<p>'+t(clear?'clearBody':'replaceBody')+'</p>',[
      button(t('cancel'),close,'bare'),
      button(t(clear?'clear':'proceed'),() => { close(); run(); },'primary')
    ]);
  }

  function progress(done,total) {
    $('progress').max = total;
    $('progress').value = done;
  }
  async function run(key, fn, message) {
    if (job) return;
    pause();
    const controller = job = new AbortController();
    $('taskTitle').textContent = t(key);
    $('progress').removeAttribute('value');
    $('toast').hidden = true;
    $('task').showModal();
    let failure;
    try {
      await Media.pulse();
      Media.active(controller.signal);
      await fn(controller.signal);
    } catch (error) { failure = error; }
    finally { job = null; $('task').close(); }
    if (failure) report(failure);
    else if (message) toast(message);
  }
  function stop(event) { event.preventDefault(); job?.abort(); }
  $('task').oncancel = stop;
  $('cancel').onclick = stop;

  async function stage(file, project, signal) {
    const successor = file ? await Media.local(file,signal) : Media.film();
    try {
      if (project) check(C.matches(project.source,successor.info),'mismatch');
      const items = project?.entries || [];
      const entries = await Media.collect(successor,items,0,signal,progress);
      const start = project?.playhead || 0;
      await successor.seek(start,signal);
      Media.active(signal);
      const old = source;
      source = successor;
      history = new C.History({title:project?.title || t('untitled'), entries});
      history.demoText = !!project?.demoText;
      position = start;
      baseline = snapshot();
      if (old) { old.element.onerror = null; old.dispose(); }
      if ($('dialog').open) close();
      showSource();
      render();
      document.querySelector('.scroll').scrollTop = 0;
    } catch (error) {
      if (source !== successor) successor.dispose();
      throw error;
    }
  }
  function demo() {
    const project = {demoText:true, title:'Last Train West', source:C.film, playhead:Film.shots[2][0],
      entries:Film.shots.map(shot => ({ms:shot[0],note:shot[UI.lang==='zh'?2:1]}))};
    return run('restoring',signal => stage(null,project,signal));
  }
  function openVideo(file) {
    if (file) confirmChange(() => run('reading', signal => stage(file,null,signal), t('loaded')));
  }
  function reconnect(project) {
    const info = project.source;
    const pick = $('rebindFile');
    pick.onchange = () => {
      const file = pick.files[0];
      pick.value = '';
      if (file) run('restoring',signal => stage(file,project,signal),t('restored'));
    };
    dialog(t('rebind'),`<p><strong>${escape(project.title)}</strong></p>
      <p>${info.width} × ${info.height} · ${clock(info.duration)} · ${info.bytes} B</p>
      <p class="quiet">${t('rebindDetail')}</p>`,[
      button(t('cancel'),close,'bare'),button(t('choose'),() => pick.click(),'primary','folder')
    ]);
  }
  async function openProgress(file) {
    if (!file || job) return;
    try {
      check(file.size <= limits.projectBytes);
      const project = C.parseProject(await file.text());
      if (job || $('dialog').open) return;
      confirmChange(() => {
        if (project.source.kind === 'film') {
          run('restoring', signal => stage(null,project,signal), t('restored'));
        } else reconnect(project);
      });
    } catch (error) { report(error); }
  }
  function collect(times) {
    pause();
    try {
      const fresh = C.missing(frames(),times);
      if (!fresh.length) { toast(t('duplicate')); return; }
      const items = fresh.map(ms => ({ms, note:''}));
      run('sampling',async signal => {
        const prev = position;
        let entries;
        try {
          entries = await Media.collect(source,items,C.retained([state()]),signal,progress);
        } finally { source.show(prev); }
        Media.active(signal);
        commit(frames().concat(entries));
        const scroll = document.querySelector('.scroll');
        scroll.scrollTop = scroll.scrollHeight;
      },t('added') + fresh.length);
    } catch (error) { report(error); }
  }
  function sample() {
    try {
      const start = C.parseTime($('start').value), end = C.parseTime($('finish').value);
      check(start !== null && end !== null && end <= duration(),'range');
      collect(C.sampleTimes(start,end,Number($('count').value)));
    } catch (error) { report(error); }
  }
  function capture() {
    pause();
    collect([Math.min(position,duration()-1)]);
  }

  function download(payload, filename) {
    const url = typeof payload === 'string' ? payload : URL.createObjectURL(payload);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    if (url.startsWith('blob:')) setTimeout(() => URL.revokeObjectURL(url), 15000);
  }
  function save() {
    try {
      const project = C.project({format:'frameport',version:1,title:state().title,
        source:source.info,playhead:position,entries:rows()});
      const blob = new Blob([JSON.stringify(project,null,2)+'\n'], {type:'application/json'});
      check(blob.size <= limits.projectBytes);
      download(blob,'frameport-progress.json');
      toast(t('started'));
    } catch (error) { report(error); }
  }
  function print(html) {
    const frame = document.createElement('iframe');
    let removed = false;
    function release() {
      if (removed) return;
      removed = true;
      frame.remove();
    }
    frame.className = 'print';
    frame.title = t('pdf');
    frame.srcdoc = html;
    frame.onload = async () => {
      try {
        const view = frame.contentWindow;
        const images = [...view.document.images];
        check(images.length > 0,'retryPrint');
        await Promise.all(images.map(img => img.decode()));
        view.addEventListener('afterprint', () => setTimeout(release,200), {once:true});
        view.print();
      } catch { release(); report(new Error('retryPrint')); }
    };
    document.body.append(frame);
    setTimeout(release,120000);
  }
  async function png(signal) {
    const canvas = Media.canvas(1,1);
    try {
      await Output.paint(canvas,state(),source.info,columns,UI.lang,false,signal,progress);
      Media.active(signal);
      const blob = await new Promise(resolve => canvas.toBlob(resolve,'image/png'));
      check(blob,'budget');
      Media.active(signal);
      download(blob,'frameport-sheet.png');
    } finally { canvas.width = canvas.height = 1; }
  }
  function exportFile(type) {
    previewJob?.abort();
    close();
    if (type === 'png') run('rendering',png,t('download'));
    else if (type === 'json') save();
    else if (type === 'csv') {
      try {
        download(new Blob([Output.csv(state())],{type:'text/csv;charset=utf-8'}),'frameport-timeline.csv');
        toast(t('download'));
      } catch (error) { report(error); }
    }
    else {
      try {
        const html = Output.reader(state(),UI.lang);
        if (type==='pdf') print(html);
        else {
          download(new Blob([html],{type:'text/html;charset=utf-8'}),'frameport-reader.html');
          toast(t('download'));
        }
      } catch (error) { report(error); }
    }
  }
  async function preview() {
    previewJob?.abort();
    const controller = previewJob = new AbortController();
    const canvas = $('paper');
    columns = +$('columns').value;
    const plan = Output.plan(state(),source.info,columns);
    $('size').textContent = plan.width + ' × ' + plan.height;
    try {
      await Output.paint(canvas,state(),source.info,columns,UI.lang,true,controller.signal);
    } catch (error) { if (!controller.signal.aborted) report(error); }
  }
  function exportMenu() {
    pause();
    const actions = [['png','photo'],['html','code'],['pdf','print'],['csv','code'],['json','save']];
    const choices = [1,2,3,4].filter(n => n <= frames().length);
    const options = choices.map(n => `<option value="${n}">${n}</option>`).join('');
    dialog(t('export'),`<div class="export-grid">
      <div><div class="paper"><canvas id="paper"></canvas></div>
        <div class="columns"><label for="columns">${t('columns')}</label>
          <select id="columns">${options}</select><span id="size"></span></div></div>
      <div><div class="export-buttons"></div>
        <p class="quiet">${t('privacy')}</p><p class="quiet">${t('printTip')}</p></div>
      </div>`,[],true);
    for (const [key,symbol] of actions) {
      const b = button(t(key),() => exportFile(key),key==='png'?'primary':'',symbol);
      b.id = key;
      document.querySelector('.export-buttons').append(b);
    }
    $('columns').value = String(Math.min(columns,frames().length));
    $('columns').onchange = preview;
    preview();
  }
  $('dialog').addEventListener('close',() => {
    if (!$('dialog').open) previewJob?.abort();
  });

  function help() {
    pause();
    const keys = [['transport',t('space')],['nudge','← / →'],['capture','C'],
      ['save','Ctrl / ⌘ S'],['undo','Ctrl / ⌘ Z'],['redo','Ctrl / ⌘ Shift Z']];
    dialog(t('help'),'<dl>'+keys.map(([key, shortcut]) =>
      `<dt>${t(key).split(' (')[0].split('（')[0]}</dt><dd><kbd>${shortcut}</kbd></dd>`).join('')+
      '</dl><p>'+t('persist')+'</p><p class="quiet">'+t('specs')+'</p><p class="quiet">'+
      t('privacyTip')+'</p>', [button(t('done'),close,'primary')]);
  }
  $('lang').onclick = () => language(UI.lang==='zh'?'en':'zh');
  $('title').onclick = () => ask('rename','rename',state().title,limits.title,value => {
    const title = C.clean(value,limits.title,false);
    if (title !== state().title) commit(frames(),title);
  });
  $('openVideo').onclick = () => $('videoFile').click();
  $('videoFile').onchange = () => {
    const file = $('videoFile').files[0];
    $('videoFile').value = '';
    openVideo(file);
  };
  $('projectFile').onchange = () => {
    const file = $('projectFile').files[0];
    $('projectFile').value = '';
    openProgress(file);
  };
  $('project').onclick = () => menu($('project'), [
    ['save','save',save],
    ['openProgress','folder',() => $('projectFile').click()],
    null,
    ['demo','film',() => confirmChange(demo)],
    ['help','keyboard',help]
  ]);
  $('save').onclick = save;
  $('help').onclick = help;
  $('export').onclick = exportMenu;
  $('play').onclick = toggle;
  $('back').onclick = () => seek(position-100);
  $('next').onclick = () => seek(position+100);
  $('seek').oninput = event => seek(+event.target.value);
  $('seek').onpointermove = event => {
    if (event.pointerType==='touch') return;
    const bounds = $('seek').getBoundingClientRect();
    const ratio = clamp((event.clientX-bounds.left-7)/(bounds.width-14),0,1);
    const note = $('hoverTime');
    note.textContent = clock(Math.round(duration()*ratio));
    note.style.left = clamp(ratio*bounds.width,53,bounds.width-53)+'px';
    note.hidden = false;
  };
  $('seek').onpointerleave = () => $('hoverTime').hidden = true;
  $('clock').onclick = () => ask('jump','timing',clock(position),12,value => {
    const ms = C.parseTime(value);
    check(ms !== null && ms<=duration(),'time');
    seek(ms);
  });
  $('rate').onchange = () => {
    mediaStart = position;
    wallStart = performance.now();
    if (isLocal()) source.element.playbackRate = Number($('rate').value);
  };
  $('mute').onclick = () => {
    const video = source.element;
    video.muted = !video.muted;
    labelButton('mute',video.muted?'unmute':'mute',video.muted?'mute':'volume');
  };
  $('expand').hidden = !document.fullscreenEnabled;
  $('expand').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await $('player').requestFullscreen();
    } catch (error) { report(error); }
  };
  document.onfullscreenchange = () => labelButton('expand',document.fullscreenElement?'exit':'expand');
  $('capture').onclick = capture;
  $('sample').onclick = sample;
  $('resetRange').onclick = fullRange;
  $('markIn').onclick = () => $('start').value = clock(position);
  $('markOut').onclick = () => $('finish').value = clock(position);
  for (const [id,step] of [['plus',1],['minus',-1]]) {
    $(id).onclick = () => $('count').value = clamp(Math.round(+$('count').value)+step,1,limits.frames);
  }
  $('undo').onclick = () => { history.undo(); render(); };
  $('redo').onclick = () => { history.redo(); render(); };
  $('sort').onclick = () => {
    const ordered = frames().slice().sort((a,b) => a.ms-b.ms);
    if (ordered.every((e,i) => e===frames()[i])) return toast(t('unchanged'));
    commit(ordered);
  };
  $('clear').onclick = () => confirmChange(() => commit([]),true);

  window.addEventListener('keydown', event => {
    if (event.isComposing || event.altKey || job || !source || $('dialog').open) return;
    if ($('menu').matches(':popover-open')) return;
    if (event.target.matches('input:not([type=range]), select, textarea')) return;
    const key = event.key.toLowerCase();
    const mod = event.metaKey || event.ctrlKey;
    if (mod && key==='s') save();
    else if (mod && key==='z') $(event.shiftKey?'redo':'undo').click();
    else if (mod) return;
    else if (key==='c' && !event.repeat) capture();
    else if (key===' ' && !event.repeat && !event.target.matches('button')) toggle();
    else if (key==='arrowleft' || key==='arrowright') seek(position+(key==='arrowleft'?-100:100));
    else return;
    event.preventDefault();
  });
  window.addEventListener('dragover', event => {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    if (!job && !$('dialog').open) $('drop').hidden = false;
  });
  window.addEventListener('dragleave', event => {
    if (!event.relatedTarget) $('drop').hidden = true;
  });
  window.addEventListener('drop', event => {
    event.preventDefault();
    $('drop').hidden = true;
    if (job || $('dialog').open || !event.dataTransfer.files.length) return;
    if (event.dataTransfer.files.length !== 1) return report(new Error('drop'));
    const file = event.dataTransfer.files[0];
    if (/\.json$/i.test(file.name)) openProgress(file);
    else openVideo(file);
  });
  window.addEventListener('beforeunload', event => {
    if (dirty()) { event.preventDefault(); event.returnValue = true; }
  });
  language();
  demo();
})(FramePort, FramePortFilm, FramePortMedia, FramePortOutput, FramePortUI);
