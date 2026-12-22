# TV home screen

A full-screen channel browser and player for an old TV browser, moved with the remote's arrows, OK and number keys.

- `services.js` is the channel database: channels, films and websites, with their logos. Raise `TV_VERSION` after any change.
- `index.html` and `app.js` are the screens. When they or `player.js` change, set `PAGE_VERSION` in `app.js` and the `?v=` numbers in `index.html` to the same number as `TV_VERSION`.
- `player.js` plays films and live channels, and tries several ways to play a live channel.
- `font-500.woff2` and `font-700.woff2` are Barlow Semi Condensed, licensed under `font.LICENSE.txt`.
- `hls.min.js` is [hls.js](https://github.com/video-dev/hls.js) 1.7.5, licensed under `hls.LICENSE.txt`.

This repository and the page are public. Keep passwords and private links out of it.
