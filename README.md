# soyelshyngys

I’m Shyngys Baizhan, a machine learning engineer and triathlete in Astana.
My portfolio is a room you can explore. The floppy disks hold my projects,
the notebook holds my work history, and the medal opens a replay of my race in Egypt.

[![Shyngys Baizhan, ML engineer and triathlete](docs/assets/soyelshyngys.png)](https://soyelshyngys.github.io/)

[Enter the room](https://soyelshyngys.github.io/) · [Read the notebook](https://soyelshyngys.github.io/#notebook) · [Replay the race](https://soyelshyngys.github.io/#replay) · [Quick view](https://soyelshyngys.github.io/#reader)

## Project disks

Pick a disk and click the monitor, or open a demo directly. Each one has a
journal entry with the experiment, the result and what I’d try next.

| Demo | Try it |
| --- | --- |
| [MRI tumour grading](https://soyelshyngys.github.io/#try-tumour) | Change the cutoff and compare nine classifiers on the same 199 cases. |
| [Astana snowfall](https://soyelshyngys.github.io/#try-snowfall) | Predict the next airport report, then explore 5,145 forecasts from one winter. |
| [Qazaq Whisper](https://soyelshyngys.github.io/#try-whisper) | Listen for a word the fine-tuned model gets wrong on the second clip. |
| [Product Matcher](https://soyelshyngys.github.io/#try-matcher) | Remove one hyphen from a part number and see why the score changes. |
| [FrameBench](https://soyelshyngys.github.io/#try-framebench) | Rank 12 video generators for your prompt or compare the router with human votes. |

## Run locally

With Node.js, npm and Python 3 installed, run this from the repository root.

```sh
npm start
```

Open [127.0.0.1:8439](http://127.0.0.1:8439/). The site runs directly from
[`docs/`](docs/) with the assets and Three.js included. The room uses WebGL 2.
[Quick view](http://127.0.0.1:8439/#reader) skips the 3D scene.

After editing the site, run `npm run refresh` and `npm test`. GitHub Pages
serves `docs/` on `main`.

## Guides

- [Room controls and race replays](guides/room.md) covers the desk, trainer, weather and GPS data.
- [Experiments](guides/experiments.md) explains which models run in the browser, how to compare your own recording and how to reproduce the saved results.
- [Development and credits](guides/development.md) maps the source files, asset tools, tests and licenses.
