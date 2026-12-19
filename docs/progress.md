# FramePort progress · v1

A progress file is a UTF-8 JSON **edit list**, not a media archive. The array order is the
storyboard order; it need not match playback order. Timestamps are integers in milliseconds.

```json
{
  "format": "frameport",
  "version": 1,
  "title": "Crossing · 山间列车",
  "source": {
    "kind": "local",
    "width": 640,
    "height": 360,
    "duration": 15000,
    "bytes": 741420
  },
  "playhead": 6250,
  "entries": [
    {"ms": 6250, "note": "Cut on the crossing"},
    {"ms": 1250, "note": "Return to the valley"}
  ]
}
```

This abbreviated example matches [the bundled WebM](../examples/crossing.webm).
The full [annotated example](../examples/crossing.json) and its [static reader](../examples/crossing-reader.html)
have six shots. The file is a 640 × 360 silent VP8 rendition of the 30-second Canvas film,
sampling 180 images and playing them at 12 fps in 15 seconds. The app never needs to
decode this file to run its built-in sample.

## Contract

- `format` and `version` are exact. Total size is limited to 65,536 bytes.
- `title` is required and nonempty after trimming, at most 64 UTF-16 code units.
- `source.kind` is `local` or `film`. For `local`, `width`, `height`, `duration` and `bytes`
  are positive safe integers. Dimensions come from the browser's displayed video, not its
  compressed bitstream. Duration is floored to milliseconds. Only finite video up to
  43,200,000 ms, 8192 px per side and 33,554,432 pixels is accepted.
- For `film` the fixed fields are `width: 1600`, `height: 900` and `duration: 30000`.
  There is no `bytes` field. See the [built-in manifest](../examples/last-train-west.json).
- `playhead` belongs to `[0, duration]`. Up to 36 `entries` each require unique `ms` in
  `[0, duration)` and a `note` string of up to 180 UTF-16 code units, which may be empty.
  The last playback instant is sampled at `duration - 1`, not past the file.
- Unknown fields are discarded during parsing. Only these fields are serialized. Text is
  trimmed, common local paths and active media URI patterns are refused, and markup is
  escaped for the HTML reader. Nothing validates the privacy of visible pixels or the
  meaning of annotations.
- Ordering, captions and the requested playhead are preserved. Selection UI, range settings,
  speed, mute, language, history and rendered images are not stored.

## Restore protocol

1. Parse and validate before replacing the open work. A local project asks for a manual
   file choice. There is no path lookup, directory scan or remote URL fallback.
2. Compare type, displayed dimensions, floored duration and exact byte count. This is
   **not** a fingerprint: two different videos could have matching values. Choose the
   original file. A different decoder reporting a different duration may need the original
   browser to resume.
3. Seek sequentially, wait for a decoded frame and re-encode each requested still at two
   resolutions. The app uses player timestamps, not frame indices. If timing accuracy
   matters, retain the visual export along with the progress file.
4. Only after all stills and the playhead are ready, swap the active source. A mismatch,
   decode error, timeout, cancellation or image budget failure discards staged work. Object
   URLs for discarded or replaced media are revoked. During a swap the previous and staged
   boards can coexist temporarily.
