/* Hand-drawn 24-unit transport glyphs, shared copy and text-only UI helpers. */
(function (scope) {
  'use strict';
  const glyphs = {
    pen:'M15 5l4 4M4 20l5-1L21 7q1-1 0-2l-2-2q-1-1-2 0L5 15z',
    folder:'M3 8V6q0-2 2-2h5l2 3h7q2 0 2 2v2M3 8v10q0 2 2 2h14l3-10H6L3 19',
    file:'M5 4q0-2 2-2h7l5 5v13q0 2-2 2H7q-2 0-2-2zM14 2v6h5M9 12h6M9 16h4',
    down:'M5 9l7 7 7-7',
    globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2q-8 10 0 20 8-10 0-20',
    out:'M4 14v5q0 2 2 2h12q2 0 2-2v-5M12 15V3m-5 5 5-5 5 5',
    play:'M7 4.5v15l12-7.5z',
    pause:'M6 5h3v14H6zM15 5h3v14h-3z',
    back:'M5 5v14M19 5 9 12l10 7z',
    next:'M19 5v14M5 5l10 7-10 7z',
    mute:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
    volume:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q6 7 0 14',
    expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
    exit:'M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4',
    capture:'M3 9V5q0-2 2-2h4m6 0h4q2 0 2 2v4m0 6v4q0 2-2 2h-4m-6 0H5q-2 0-2-2v-4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    stack:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
    minus:'M5 12h14',
    plus:'M5 12h14M12 5v14',
    in:'M4 4v16M8 12h13M11 8l-4 4 4 4',
    stop:'M20 4v16M16 12H3M13 8l4 4-4 4',
    sample:'M3 4v16M21 4v16M7.5 6h9v12h-9zM10.5 12h3M12 10.5v3',
    info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v5m0-9v.5',
    keyboard:'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2M6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15h8',
    undo:'M4 10h10a6 6 0 0 1 0 12h-3M9 5l-5 5 5 5',
    redo:'M20 10H10a6 6 0 0 0 0 12h3M15 5l5 5-5 5',
    sort:'M5 3v17m-3-3 3 3 3-3M22 13a6 6 0 1 1-12 0 6 6 0 0 1 12 0m-6-3v3l2 1',
    trash:'M3 6h18M5 6l1 13q0 2 2 2h8q2 0 2-2l1-13M9 6V3h6v3M10 10v7M14 10v7',
    save:'M3 5q0-2 2-2h11l5 5v11q0 2-2 2H5q-2 0-2-2zM7 3v6h9V3M7 21v-7h10v7',
    close:'M5 5l14 14M19 5 5 19',
    dots:'M5 12h.2M12 12h.2M19 12h.2',
    left:'M20 12H4m7-7-7 7 7 7',
    right:'M4 12h16m-7-7 7 7-7 7',
    photo:'M3 6q0-2 2-2h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2zM3 16l5-5 6 6 3-3 4 4M16 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
    print:'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zM17 12h.1',
    film:'M3 4h18v16H3zM7 4v16M17 4v16M3 9h4m10 0h4M3 15h4m10 0h4',
    code:'M7 6l-5 6 5 6m10-12 5 6-5 6M14 3l-4 18'
  };
  const words = {
    preview:['Preview','视频预览'],
    sampleFilm:['Demo','样片'],
    rename:['Rename storyboard','重命名分镜板'],
    untitled:['Untitled board','未命名分镜'],
    openVideo:['Open video','打开视频'],
    project:['Project','项目'],
    switchLang:['Switch to Chinese','切换到英文'],
    export:['Export','导出'],
    seek:['Seek to a playback position','跳转播放位置'],
    back:['Back 0.1 seconds (←)','后退 0.1 秒（←）'],
    next:['Forward 0.1 seconds (→)','前进 0.1 秒（→）'],
    play:['Play (Space)','播放（空格）'],
    pause:['Pause (Space)','暂停（空格）'],
    jump:['Go to time','跳转到时间'],
    speed:['Playback speed','播放速度'],
    mute:['Mute','静音'],
    unmute:['Unmute','开启声音'],
    expand:['Full screen','全屏预览'],
    exit:['Exit full screen','退出全屏'],
    capture:['Capture','取帧'],
    captureKey:['Capture at playhead (C)','在播放位置取帧（C）'],
    even:['Even sampling','均匀取样'],
    resetRange:['Full range','全部时长'],
    count:['Frames','画格数'],
    less:['Fewer frames','减少画格数'],
    more:['More frames','增加画格数'],
    from:['From','起点'],
    to:['To','终点'],
    markIn:['Set start to playhead','将播放位置设为起点'],
    markOut:['Set end to playhead','将播放位置设为终点'],
    sample:['Sample','批量取样'],
    centers:['Append one frame from the middle of each equal interval','将各等分区间的中点画格追加到分镜板'],
    approximate:['Playback timestamps are approximate, not frame-accurate.','按播放器时间近似取帧，不保证逐帧精度。'],
    help:['Shortcuts & limits','快捷键与使用说明'],
    shortcuts:['Shortcuts','快捷键'],
    board:['Storyboard','分镜板'],
    undo:['Undo (Ctrl / ⌘ Z)','撤销（Ctrl / ⌘ Z）'],
    redo:['Redo (Ctrl / ⌘ Shift Z)','重做（Ctrl / ⌘ Shift Z）'],
    sort:['Sort by time','按时间排序'],
    clear:['Clear storyboard','清空分镜板'],
    empty:['No frames yet','尚无画格'],
    emptyDetail:['Pause and capture a moment, or sample a range below the player.','暂停后手动取帧，或在预览区下方选择时间范围批量取样。'],
    organize:['Drag to reorder · Click a caption to edit','拖动可排序 · 点击批注可编辑'],
    touch:['Reorder with the ⋯ menu','通过 ⋯ 菜单调整顺序'],
    save:['Save progress','保存进度'],
    saveKey:['Save progress as JSON (Ctrl / ⌘ S)','将进度另存为 JSON（Ctrl / ⌘ S）'],
    drop:['Drop one video or progress file','拖入一个视频或进度文件'],
    close:['Close','关闭'],
    cancel:['Cancel','取消'],
    done:['Done','完成'],
    apply:['Apply','应用'],
    openProgress:['Open progress…','打开进度…'],
    demo:['Restore demo','重置样片'],
    addNote:['Add a note','添加批注'],
    note:['Edit note','编辑批注'],
    earlier:['Move earlier','向前移动'],
    later:['Move later','向后移动'],
    move:['Move to position…','移至指定位置…'],
    position:['Position','序号'],
    still:['Save still · JPEG','保存单帧 · JPEG'],
    delete:['Remove frame','移除画格'],
    frameActions:['Frame actions','画格选项'],
    replace:['Replace storyboard?','替换当前分镜板？'],
    replaceBody:['Unsaved edits will be lost. Save progress first to keep a copy.','未保存的修改将丢失。若需保留，请先保存进度。'],
    proceed:['Replace','替换'],
    clearBody:['Remove all frames and notes? The video will stay open.','移除所有画格与批注？视频将保持打开。'],
    removed:['Frame removed · Undo to restore','画格已移除，可撤销恢复'],
    added:['Frames added: ','已添加画格：'],
    duplicate:['This timestamp is already on the board.','分镜板已有此时间的画格。'],
    unchanged:['The board is already in time order.','分镜已按时间顺序排列。'],
    timing:['Seconds or hh:mm:ss.sss','输入秒数或 hh:mm:ss.sss'],
    rebind:['Reconnect the original video','重新绑定原视频'],
    rebindDetail:['Select the same video. Dimensions, duration and byte count must match. These checks do not prove identity.','请选择同一视频。尺寸、时长与字节数必须匹配；这些检查不能证明文件完全相同。'],
    choose:['Choose original','选择原视频'],
    reading:['Opening video…','正在打开视频…'],
    restoring:['Restoring storyboard…','正在恢复分镜…'],
    sampling:['Capturing…','正在取帧…'],
    rendering:['Rendering…','正在生成…'],
    restored:['Storyboard restored','已恢复分镜板'],
    loaded:['Video ready · Capture or sample to start','视频已就绪，可手动取帧或批量取样'],
    started:['Download requested · Keep the file to resume','已请求下载，请保留文件以便继续编辑'],
    download:['Download requested','已请求下载'],
    png:['Contact sheet · PNG','高清分镜图 · PNG'],
    html:['Offline reader · HTML','离线阅读版 · HTML'],
    pdf:['Print / Save as PDF','打印 / 另存为 PDF'],
    csv:['Edit list · CSV','剪辑清单 · CSV'],
    json:['Progress · JSON','进度清单 · JSON'],
    columns:['PNG columns','分镜图列数'],
    privacy:['Only captured stills and your text appear in visual exports. Progress needs the original video.','图文导出仅含取出的画面与标注。恢复进度时需重新选择原视频。'],
    printTip:['PNG shortens long text. For PDF choose A4 and turn off browser headers and footers to hide local URLs.','PNG 会截短长文本。另存 PDF 时请选择 A4，并关闭页眉和页脚，避免显示本地地址。'],
    retryPrint:['Open the HTML reader and print from your browser instead.','请打开 HTML 阅读版，使用浏览器打印功能。'],
    persist:['Edits stay in this tab only. Save progress before closing or switching video. No media is uploaded.','修改只保存在本标签页。关闭页面或切换视频前请保存进度。媒体不会上传。'],
    specs:['Up to 36 stills, each up to 1600 px and 1.44 MP. Encoded budget: 24 MiB. Undo history is limited. Sampling takes the midpoint of each equal interval. Exact duplicate times are skipped.','最多 36 张，每张不超过 144 万像素，长边不超过 1600 像素，编码后合计上限 24 MiB。撤销历史有限。均匀取样选取各等分区间中点，跳过时间完全相同的画格。'],
    space:['Space','空格'],
    transport:['Play / pause','播放 / 暂停'],
    nudge:['Nudge 0.1 s','移动 0.1 秒'],
    privacyTip:['Avoid sensitive text. Common local file paths are blocked.','请勿填写敏感信息。常见本地文件路径会被拦截。'],
    invalid:['Invalid FramePort progress or text. Check its format and limits.','进度文件或输入内容无效，请检查格式和长度。'],
    private:['Remove local paths and media URLs from the text.','请移除文本中的本地路径与媒体地址。'],
    time:['Enter a time within the video (seconds or hh:mm:ss.sss).','请输入视频范围内的时间（秒或 hh:mm:ss.sss）。'],
    range:['Check the time range. Allow at least 1 ms per frame.','请检查时间范围，每个画格至少需要 1 毫秒。'],
    countError:['Enter a whole number from 1 to 36.','请输入 1 至 36 之间的整数。'],
    positionError:['Choose a position within the board.','请输入分镜板中的有效序号。'],
    full:['36-frame limit. Remove frames or request fewer samples.','最多 36 张，请移除部分画格或减少取样数量。'],
    budget:['Image budget reached. Try fewer frames or a smaller source.','图像预算不足。请减少画格数量或使用较小的视频。'],
    dimensions:['Requires finite video up to 12 h, 8192 px per side and 33.55 MP.','需时长明确的视频，最长 12 小时，单边不超过 8192 像素，总像素不超过 3355 万。'],
    decode:['Cannot decode this video. Try a playable local MP4 or WebM file.','无法解码此视频。请尝试浏览器支持的本地 MP4 或 WebM 文件。'],
    mismatch:['Video does not match this progress file. Choose the original.','视频与进度文件不匹配。请选择原视频。'],
    timeout:['The player timed out. Retry or choose a compatible video.','播放器超时，请重试或选择兼容的视频。'],
    cancelled:['Cancelled · No changes made','已取消，未更改分镜板'],
    failed:['Operation failed. Retry with a smaller file or fewer frames.','操作未完成。请重试或减少文件大小与画格数。']
  };
  const linkedLocale = new URLSearchParams(location.search).get('lang')?.toLowerCase();
  const linkedLanguage = ['zh', 'zh-cn', 'zh-hans'].includes(linkedLocale) ? 'zh'
    : linkedLocale === 'en' ? 'en' : null;
  let lang = linkedLanguage ?? (navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en');
  const $ = id => document.getElementById(id);
  const t = key => words[key]?.[lang === 'zh' ? 1 : 0] || key;
  function icon(key) {
    const solid = ['play','pause'].includes(key);
    return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="${solid?'currentColor':'none'}"
      stroke="currentColor" stroke-width="${key==='dots'?3.4:1.75}" stroke-linecap="round"
      stroke-linejoin="round"><path d="${glyphs[key]}"/></svg>`;
  }
  function glyph(key) { return `<i data-icon="${key}">${icon(key)}</i>`; }
  function hint(node, key) {
    node.dataset.hint = key;
    node.setAttribute('aria-label', t(key));
    node.title = t(key);
  }
  function labelButton(id, key, glyph = key) {
    const node = $(id);
    hint(node, key);
    node.firstElementChild.dataset.icon = glyph;
    node.firstElementChild.innerHTML = icon(glyph);
  }
  function translate(next) {
    lang = next || lang;
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    $('lang').lang = lang === 'zh' ? 'en' : 'zh-CN';
    $('lang').lastElementChild.textContent = lang === 'zh' ? 'EN' : '中文';
    document.querySelectorAll('[data-text]').forEach(node => node.textContent = t(node.dataset.text));
    document.querySelectorAll('[data-hint]').forEach(node => hint(node, node.dataset.hint));
    document.querySelectorAll('[data-icon]').forEach(node => node.innerHTML = icon(node.dataset.icon));
  }

  let toastTimer;
  function toast(message, error = false) {
    clearTimeout(toastTimer);
    $('toast').className = error ? 'error' : '';
    $('toast').textContent = message;
    $('toast').hidden = false;
    toastTimer = setTimeout(() => $('toast').hidden = true, error ? 6500 : 3500);
  }
  function report(error) {
    const key = error.message === 'count' ? 'countError' : error.message;
    const message = words[key] ? t(key) : t('failed');
    if ($('dialog').open) {
      $('alert').hidden = false;
      $('alert').textContent = message;
    } else toast(message, error.message !== 'cancelled');
  }
  function button(title, fn, css = '', symbol) {
    const node = document.createElement('button');
    node.type = 'button';
    node.className = css;
    if (symbol) node.innerHTML = glyph(symbol);
    node.append(title);
    node.onclick = fn;
    return node;
  }
  function menu(anchor, choices) {
    const el = $('menu');
    el.replaceChildren();
    for (const choice of choices) {
      if (!choice) { el.append(document.createElement('hr')); continue; }
      const [key, symbol, fn, disabled] = choice;
      const action = button(t(key), () => {
        el.hidePopover();
        fn();
      }, key==='delete' ? 'bare danger' : 'bare', symbol);
      action.disabled = !!disabled;
      action.dataset.action = key;
      el.append(action);
    }
    el.showPopover();
    const a = anchor.getBoundingClientRect(), b = el.getBoundingClientRect();
    el.style.left = Math.max(6, Math.min(innerWidth-b.width-6, a.right-b.width))+'px';
    el.style.top = Math.max(6, a.bottom+6+b.height < innerHeight ? a.bottom+6 : a.top-b.height-6)+'px';
    el.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
  }
  function close() { $('dialog').close(); }
  function dialog(title, html, actions = [], wide = false) {
    $('dialog').className = wide ? 'wide' : '';
    $('dialogTitle').textContent = title;
    $('body').innerHTML = html;
    $('alert').hidden = true;
    $('actions').replaceChildren(...actions);
    $('dialog').showModal();
  }

  $('close').onclick = close;
  $('dialog').addEventListener('close', () => {
    if (!$('dialog').open) {
      $('body').replaceChildren();
      $('actions').replaceChildren();
    }
  });
  window.addEventListener('resize', () => $('menu').hidePopover());
  scope.FramePortUI = { $, t, get lang() { return lang; },
    hint, glyph, labelButton, translate, toast, report, button, menu, dialog, close };
})(globalThis);
