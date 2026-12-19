# FramePort · editing desk

**Concept.** An ink-black cutting table, a bright tangerine index mark, a sunlit blue-green
railway travel print. The image is the interface’s single focus, not a hero graphic over
another app. No cloud account, stock footage, web fonts or remote icons.

| Region | Desktop 1440 × 940 | Touch 390 × 844 |
| --- | --- | --- |
| Bar | Gate mark + FramePort, title and pencil, Open video, Project, language, Export | Compact bar + second title line |
| Left | 16:9 viewfinder, transport and orange Capture, fine scrub track with cut markers | Full-width preview, generous hit targets, no hidden capture action |
| Sampling | Count, start, end and sample, then timing caveat | Two short lines, range and count remain directly accessible |
| Right | Storyboard, count, undo/redo, time sort, clear and two-column notes gallery | Flows below preview, tap-friendly menus replace dragging |
| Details | Note dialog, position controls and saving a still from the frame menu | Modal with constrained height and internal scrolling |
| Export | Print-like sheet preview, column selector, PNG, HTML, print, progress download | Single vertical stack |

System UI, tabular monospaced times. Ink #131517, panel #1b1e21, paper #f6f6f4,
secondary #a5acb2, separators #32373b, accent #ff7952. Controls 36–42 px,
corners 6–10 px; marks, glyphs and scenes drawn here. Use 1.75 px outline glyphs
and solid playback signs. Keep image overlays on thumbnails only. No automatic
playback. The original procedural sample, *Last Train West*, is six moving shots
from alpine sunrise to blue hour.

## Verification notes

The visual target is the desk described above, not a bitmap UI or an external template.
All six shots are native deterministic Canvas compositions in [film.js](../src/film.js).
A seeded paper grain, moving birds, wheels, lamps and layered ridges share the same clock
for playback, sampling and restoring the demo. The optional WebM is generated from that art.

| Check | Observation and correction |
| --- | --- |
| Composition | [1440 × 940 English](desktop-en.jpg) and [Chinese](desktop-zh.jpg): 16:9 preview on the left; six annotated shots visible on the right. The selected thumbnail matches the orange playhead. |
| Art | Inspected ridge silhouettes and the bridge at thumbnail and playback sizes. Reworked the lake’s clipping boundaries to prevent forest fills obscuring the water and moved the close-up to show passenger windows. |
| Hierarchy | The header contains the project controls only. Capture and Export use the same orange fill. No explanatory block obscures the video. The accuracy notice remains beside the sampler rather than over the image. |
| Type and touch | [390 px touch capture](mobile-zh.jpg): two transport rows, reduced timecode size, visible Export text, two-column gallery with a positioning menu. Corrected narrow range controls and overflow at 320 px. |
| Export | [Browser dialog](export.jpg) and actual 3840 × 2089 sample PNG inspected. The reader keeps full captions; the PNG shortens long ones. The six-shot reader fits one A4 sheet at 100% in the tested print engine. |
| Local files | The direct print path uses a local inline child document, not a cross-origin object URL. The generated HTML reader has no scripts, original media or file references. |

## How to reproduce

Run the commands in the [README](../README.md). The optional driver opens the actual
`file://` entry in Playwright with Chromium offline and local storage disabled. It exercises
28 widths between 320 and 1920 pixels for English, Simplified Chinese and local-video
controls. It checks page overflow, names, browser errors, external requests, playback,
selection, dragging, touch menus, cancellation, invalid files, a 36-shot batch,
individual JPEGs, a PNG sheet, static reader, a wrong source and a successful reconnect.
It captures the print action and produces a real A4 PDF from the reader using Chromium's
print engine. It does **not** automate a physical printer or the OS save dialog.

The screenshots here are from Microsoft Edge 158 on Windows, with a touch-emulated
mobile viewport. These are not claims of testing on physical phones, Safari or Firefox.
The desktop studio is the primary target; local file handling varies on mobile.
