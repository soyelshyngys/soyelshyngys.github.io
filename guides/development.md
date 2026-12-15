# Working on the site

GitHub Pages serves [`docs/`](../docs/) from `main`. That directory contains
the HTML, styles, browser modules and assets. The scripts in [`tools/`](../tools/)
run locally. The published room has no application server.

## Edit and test

Run `npm start` from the repository root and open
[the local site](http://127.0.0.1:8439/). The preview uses Python 3’s HTTP
server. The site, refresh script and tests run without installing packages.

| Change | Start here |
| --- | --- |
| Contact details and training history | [profile.js](../docs/profile.js) |
| Work, education and CV links | [journal.js](../docs/journal.js) |
| Project names, results and source links | [projects.js](../docs/projects.js) |
| Engineering journals and demos | [field-notes.js](../docs/field-notes.js), [lab.js](../docs/lab.js) and the disk’s `*-lab.js` |
| Routes, controls and panels | [navigation.js](../docs/navigation.js), [main.js](../docs/main.js) and [panels.js](../docs/panels.js) |
| Camera, touch targets and small screens | [scene.js](../docs/scene.js) and [site.css](../docs/site.css) |
| Room layout and materials | [apartment.js](../docs/apartment.js), [desk.js](../docs/desk.js) and [materials.js](../docs/materials.js) |
| Model textures and resolution changes | [texture-loader.js](../docs/texture-loader.js) and [previews.mjs](../tools/previews.mjs) |
| Desk objects | [keyboard-model.js](../docs/keyboard-model.js), [headphones.js](../docs/headphones.js) and [coffee.js](../docs/coffee.js) |

The monitor, notebook and Quick view share project IDs. For example,
`#snowfall` loads a disk, `#try-snowfall` opens the demo and
`#notes-snowfall` opens its journal. Keep existing IDs stable so shared
links continue to work.

[reading.mjs](../tools/reading.mjs) builds the text portfolio and social
metadata from the same records as the room. Edit those records directly.
[version.mjs](../tools/version.mjs) updates the generated sections of
`index.html` and the asset versions. Import browser modules with plain
relative paths such as `./projects.js`. The generated import map adds a
content hash to each request. Run both commands before publishing.

```sh
npm run refresh
npm test
```

The test command checks for stale generated files first. To run one suite
while editing, try `node --test tools/notebook.test.mjs`.
The [experiments guide](experiments.md) covers the separate Python tests
for the optional speech server.

For formatting, install the development dependencies once with `npm ci`.
Use `npm run format` to apply Prettier and refresh the site, or
`npm run format:check` to check formatting without writing files. Formatting
covers the browser JavaScript, CSS and Node scripts. The library code and
numeric data exports keep their original formats.

For Python, use Ruff 0.17.7. Run `ruff format --isolated tools/*.py` and
`ruff check --isolated tools/*.py`. If you edit `whisper_pair.py`, regenerate
the [comparison notebook](experiments.md#rebuild-the-transcripts-and-notebook).

## How the room fits together

### Desk and monitor

[desk-surface.js](../docs/desk-surface.js) builds the desktop and its shadows.
[computer.js](../docs/computer.js) projects soyelOS onto the monitor.
[computer.css](../docs/computer.css) styles its windows and tape player.
[monitor.js](../docs/monitor.js) draws the project screen using
[skyline.js](../docs/skyline.js) and [disk-art.js](../docs/disk-art.js).
The small MRI icon is an illustration. [disk-models.js](../docs/disk-models.js)
builds the floppies and drive. [disks.js](../docs/disks.js) handles their
motion and contact shadows.

### Notebook

[notebook-model.js](../docs/notebook-model.js) builds the curved
pages. [ink.js](../docs/ink.js) draws the ruling, handwriting and
[sketches](../docs/sketch.js). [notebook.js](../docs/notebook.js) positions
a focusable control over each entry. Check that each control still lines up
with the ink after changing page size or camera framing.

### Bike trainer

World distances are in metres. [transmission.js](../docs/transmission.js)
fits a 112-link chain around a 48-tooth ring, two jockey wheels and a
17-tooth sprocket. One turn of the crank advances 48 links. [crank.js](../docs/crank.js)
draws the moving parts and [trainer.js](../docs/trainer.js) translates
pointer input into crank angle and cadence. [sound.js](../docs/sound.js)
uses the resulting speeds for the roller, ratchet and flywheel.

### Medal and watch

[medal.js](../docs/medal.js) builds the outline and feathers.
[enamel.js](../docs/enamel.js) supplies lettering for the metal face and
[ribbon](../docs/ribbon.js). The two reference photos stay outside the
site. [watch.js](../docs/watch.js) loads a detailed mesh on inspection and
keeps a simpler case available if the download fails.

### Light and weather

[climate.js](../docs/climate.js) computes the sun position.
[atmosphere.js](../docs/atmosphere.js) and [window.js](../docs/window.js)
handle the room light, reflections and weather. The window, lamp and
display light the desk separately. The [day](../docs/assets/astana-day.webp),
[dusk](../docs/assets/astana-dusk.webp) and [night](../docs/assets/astana.webp)
panoramas share the same framing so Baiterek stays put during transitions.

## Rebuild an asset

All assets needed for a normal visit are checked in. Use Node.js 22.2 or
newer and the libwebp tools `cwebp` and `dwebp` for the texture scripts.
Run only the commands relevant to your change.

| Change | Command |
| --- | --- |
| Move a fixed desk object such as the drive or mug | `node tools/bake-desk.mjs` |
| Move the trainer or other equipment on the floor | `node tools/bake-ground.mjs` |
| Change the walnut pattern | `node tools/walnut.mjs` |
| Replace textures, light maps or the environment map | `node tools/previews.mjs` |

Each light map stores four independent visibility values in a lossless
WebP. On the desk those values correspond to ambient light, the lamp, the
monitor and the window. [lightmap.mjs](../tools/lightmap.mjs) preserves
colour channels even where alpha is zero. Leave moving disks out of the
desk bake. The rug receives the floor’s shadows, so it also stays out of
the ground bake.

Run the preview script after a texture change, including a new bake. The
initial camera uses small maps. Closer views request the full textures
unless the browser signals data saving. Finish with `npm run refresh` and
`npm test`.

### Blender exports

Use a separate Python 3.11 environment for Blender. The scripts initialise
an empty scene, so run them in their own process from the repository root.

```sh
python3.11 -m venv .venv/blender
.venv/blender/bin/python -m pip install bpy==4.5.3 numpy==1.26.4 Pillow==13.0.0
.venv/blender/bin/python tools/kilim.py
.venv/blender/bin/python tools/studio.py
.venv/blender/bin/python tools/watch.py
```

The first script draws the rug. The second exports the brass lamp, curtains,
drawers and rug to `docs/assets/studio.bin`. Cycles bakes diffuse light into
the vertices. Three.js adds reflections and the switchable lamp. The last
script exports the watch. After geometry changes, regenerate the affected
light maps and previews.

For an editable copy, run
`.venv/blender/bin/python tools/studio.py --blend Studio.blend`.
The file contains furniture, lamp parts, textures, area lights and a hidden
collection of simplified surfaces used in the bake. Edit the Python scripts to keep changes
across exports.

### Social preview

The [sharing image](../docs/assets/soyelshyngys.png) doubles as the README
banner. [share-card.mjs](../tools/share-card.mjs) lists the commands for
rendering it with temporary dependencies. If the site moves, update the
production origin in [version.mjs](../tools/version.mjs) and check the
canonical URL, social metadata and notebook links.

## Before publishing

Check a disk and its journal in both the room and Quick view. Try the
notebook, the trainer and the monitor on a narrow screen. With reduced
motion enabled, navigation should work without camera flights and the
weather should stop moving.

Review the diff, including generated files, before pushing to `main`.
The [public CV](../docs/shyngys-baizhan-cv.pdf) omits personal phone and
email details. Keep private originals, raw GPS tracks and evaluation data
out of the repository. Only the [simplified routes](room.md#rebuilding-the-routes)
and [published demo data](experiments.md) belong on the site.

## Credits

- [Three.js r180](../docs/lib/) and its bundled helpers use the [MIT license](../docs/lib/three-LICENSE.txt).
- [Custom Full Carbon Fibre Road Bike](https://sketchfab.com/3d-models/custom-full-carbon-fibre-road-bike-9a2a8748b33e48b884437906482f1e90)
  by [rhcreations](https://sketchfab.com/rhcreations) came through [Objaverse](https://huggingface.co/datasets/allenai/objaverse)
  under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The room uses a
  simplified frame and front wheel with new finishes. A working drivetrain
  and direct-drive trainer replace the fixed drivetrain and rear wheel.
- [Poly Haven](https://polyhaven.com/) supplied the studio HDR lighting, oak
  and plaster textures under CC0.
- The shoes use a [side view](../docs/assets/racer-side.webp) of an ASICS
  running shoe. [racer.js](../docs/racer.js) builds the upper, inside and
  sole around that profile. The equipment and medal are visual approximations.
- The Latin webfonts come from [Fontsource 5.3.1](https://www.npmjs.com/package/@fontsource-variable/caveat/v/5.3.1).
  The SIL Open Font License accompanies each family — [Caveat](../docs/assets/Caveat-OFL.txt),
  [Archivo](../docs/assets/archivo-OFL.txt), [VT323](../docs/assets/vt323-OFL.txt)
  and [Courier Prime](../docs/assets/courier-prime-OFL.txt).
- [Weather sources](room.md#astana-outside-the-window) and [experiment credits](experiments.md)
  accompany the features that use them.

[Back to the project](../README.md)
