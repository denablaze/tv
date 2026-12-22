# TV home screen

A simple start page for a TV browser, moved with the remote's arrows and OK.

- `services.js` holds the tiles. Raise `TV_VERSION` after any change.
- `index.html` is the home screen. When it changes, set `PAGE_VERSION` to the same number.
- `play.html` plays the tiles that have a `film` (MP4) or `live` (HLS) link.
- `hls.min.js` is [hls.js](https://github.com/video-dev/hls.js) 1.7.5, licensed under `hls.LICENSE.txt`.
- `test.html` shows what the TV's browser supports.

This repository and the page are public. Keep passwords and private links out of it.
