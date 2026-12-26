> **Development has moved.** [Open the maintained project](https://github.com/duyuuu2159/duyu-offline/tree/main/apps/frameport). This repository preserves the original versions and history.

# FramePort

[简体中文](README.zh-CN.md) · [Example storyboard](examples/crossing-reader.html) · [Progress format](docs/progress.md) · [MIT](LICENSE)

**Pick moments, arrange a sequence, share the stills. Keep the video on your computer.**

FramePort is a local storyboard desk for a browser. Scrub a clip, capture individual moments or sample a range, annotate the thumbnails, and export a contact sheet or a printable reader. No account, server, uploads, web fonts, background services or runtime dependencies.

![FramePort desktop with the six original Last Train West illustrations](docs/desktop-en.jpg)

**Language links.** Open `frameport.html?lang=zh-CN` or append `?lang=en` to the editor URL to choose the initial UI language. Without a recognised value the usual default applies. The language switch stays available.

## Try it offline

Download and extract the source tree. Double-click **index.html**, leaving the `src/` directory beside it. Or open the portable **frameport.html** by itself. Use a modern desktop Chromium browser with Canvas, dialog and popover support. The language button switches between English and Simplified Chinese.

1. The original animated short *Last Train West* starts paused on the viaduct. Press play, then **C** to add a still. Click its caption to add a note.
2. Drag a thumbnail onto another, or use its **⋯** menu to move it by position. Click any thumbnail to seek to that point. The clock-sort button restores chronological order. Undo reverses the entire last edit or sampling batch.
3. Choose **Export → Contact sheet** to preview the PNG. For unabridged notes, export **Offline reader** or the spreadsheet-friendly **Edit list CSV**.
4. To try a real video, choose **Project → Open progress** and select [crossing.json](examples/crossing.json), then reconnect [crossing.webm](examples/crossing.webm). You should see six bilingual captions and a playhead at `00:06.250`. The [demo manifest](examples/last-train-west.json) needs no media file.

[Touch layout](docs/mobile-zh.jpg) · [Export window](docs/export.jpg) · [Original animation source](src/film.js)

## Your own footage

- **Open a local video** with the folder button or drop one file. The old board is replaced only after a successful open. Playback starts muted. Supported containers and codecs depend on your OS and browser; try a playable MP4 or WebM. No remote URLs or transcoding.
- **Seek** with the scrubber or click the current time and enter seconds, `mm:ss.sss` or `hh:mm:ss.sss`. The start/end buttons copy the playhead into the sampling fields. Adjust speed from 0.25× to 2×. Arrow buttons nudge by 100 ms, not one frame.
- **Capture or sample.** Sampling appends one midpoint per equal interval of the range. For example, 3 stills from 0 to 12 seconds target 2, 6 and 10 seconds. Exact duplicate timestamps are skipped. Sampling pauses playback and restores your position. Cancel discards the pending batch.
- **Keep progress.** Rename using the pencil. Save JSON before leaving or switching sources. There is no autosave, project database or recovery after losing the tab. The app cannot verify whether a download was actually saved, so it may still warn about edits.
- **Resume.** Open the JSON, then explicitly choose the same video. FramePort checks displayed dimensions, duration in milliseconds and file size; these are consistency checks, not proof of identity. A mismatch does not discard the open board. The images are regenerated from the source, not recovered from the JSON.

**Timestamps are approximate.** FramePort seeks through the browser player, not a frame-indexed decoder. Browser precision, codecs and variable frame rates can change which picture you get. Adjacent times can produce the same image. It does not find codec keyframes, edit video, or provide frame-accurate timecode.

| Output | What travels with it |
| --- | --- |
| PNG sheet | Numbered stills, timestamps, title and abbreviated notes. Choose 1–4 columns. Up to 3840 px wide, reduced for tall sheets. |
| Reader HTML | Standalone script-free page with embedded JPEG stills and complete text, in board order. Open locally; no original file needed. |
| Print / PDF | Uses the browser print dialog and the reader’s two-column A4 layout. Choose portrait, 100%, headers/footers **off** to avoid browser-added local URLs. If blocked, print the downloaded reader. |
| Edit list CSV | UTF-8 CSV with frame number, milliseconds, timecode and complete notes. Formula-like notes are apostrophe-prefixed to reduce spreadsheet formula execution risk. The file contains no video. |
| Progress JSON | Editable title, notes, timestamps, order, playhead and source checks. No video, filename, original path, captured images, undo history or playback settings. |
| Single JPEG | **⋯ → Save still** exports the captured JPEG, without timestamps or captions burned in. |

**Keys** outside text fields: Space to play/pause when a button is not focused, ← / → to nudge, C to capture, Ctrl/⌘ S to save progress, Ctrl/⌘ Z to undo, Ctrl/⌘ Shift Z to redo. Enter applies a single-line change; Ctrl/⌘ Enter applies a note.

## Limits and privacy

- One finite video at a time, at most 12 hours, 8192 px per side and 33,554,432 decoded pixels. Keep large files local and split long or unsupported videos before loading.
- 36 stills per board. Each JPEG fits 1600 px on its longest edge and 1.44 MP without enlargement; thumbnails fit 440 px. The combined encoded strings are capped at 24 MiB; undo keeps up to 24 edits within 32 MiB of unique retained images. The PNG canvas caps at 12,582,912 pixels and 8192 px per side. These are work limits, **not** a cap on browser, decoder or print memory. Use fewer frames on constrained devices.
- File handles, source names and disk paths are not written into the outputs. Common path-like text is rejected, but user-provided text and anything visible in a still are shareable. Check them before sending. No encryption or redaction. Only open HTML files you trust.
- The built-in 30-second film is drawn procedurally using Canvas. The optional 15-second silent VP8 WebM in `examples/` is a faster rendition of the same original six shots, not a required app resource. Both are included under the project license.

## Develop

Node 20+ for tests and building. No install required for either:

```sh
npm test
node tools/inline.cjs dist/frameport.html
npm pack --ignore-scripts
```

The builder includes the MIT license, creates parent directories and **refuses to overwrite** an existing file. Pick a new name on repeat runs.

Optional browser QA uses `playwright-core` and a local Chromium executable. Install the driver separately or make it available via `NODE_PATH`. Set `BROWSER_EXE` to the executable path:

```sh
node tests/browser.cjs
STUDIO_PATH=dist/frameport.html QA_OUT=dist/portable-qa node tests/browser.cjs
```

See [verification and design notes](docs/design.md) and the [CI workflow](.github/workflows/test.yml) for the test matrix. Browser QA generates actual downloads and screenshots under `QA_OUT` (default `dist/qa`). The browser context is offline; installing optional QA tooling is separate. No remote publishing is configured.
