# soyelshyngys

[![Shyngys Baizhan · ML engineer and triathlete in Astana](docs/assets/soyelshyngys.png)](https://soyelshyngys.github.io/)

[Visit the room](https://soyelshyngys.github.io/) · [soyelOS](https://soyelshyngys.github.io/#desktop) · [Projects](https://soyelshyngys.github.io/#projects) · [Notebook](https://soyelshyngys.github.io/#notebook) · [Quick view](https://soyelshyngys.github.io/#reader)

I’m Shyngys Baizhan, a machine learning engineer and triathlete based in Astana. This is my interactive portfolio. Load one of five project disks, read my work notebook or turn the pedals on my indoor trainer.

## Run

Use `npm start` with Python 3 and open [the room](http://127.0.0.1:8439/). Any HTTP server that can serve ES modules from `docs/` works. All code, fonts and 3D assets are bundled. The room runs without package installation, API keys or a backend. An optional weather request updates the view outside.

## Explore

Drag across the room or use the arrow keys with the canvas focused. The mouse wheel or plus and minus keys adjust zoom. Press 0 to reset, and Escape to exit a section. The monitor opens soyelOS, the notebook holds experience and the downloadable CV, and the window leads to the snowfall benchmark. The bike and medal tell the endurance story. The headphones toggle the music and the lamp changes the lighting. The mug opens professional contacts.

In portrait orientation, swipe between **Desk** and **Training** or use the buttons above the clock. For the trainer’s cadence and distance, choose **Handlebar computer**. Its Sharm split and elevation come from my recorded bike leg. Pedaling drives the live numbers in the simulation.

### Inside the disks

Choose an experiment on a loaded disk or tap the monitor. Each one has an engineering journal with a sketch, results and a next experiment. The project rows in the notebook open the same notes. The links here and in [Quick view](https://soyelshyngys.github.io/#reader) work without WebGL.

- [MRI](https://soyelshyngys.github.io/#try-tumour) lets you scrub through an illustrated volume, toggle a synthetic mask and explore cropping. The study metrics come from the external evaluation.
- [Snowfall](https://soyelshyngys.github.io/#try-snowfall) replays six selected historical forecasts using [the saved test predictions](https://github.com/soyelshyngys/astana-snowfall-nowcast) and [archived airport observations](https://mesonet.agron.iastate.edu/request/download.phtml?network=KZ__ASOS). When opened from the disk, the room window follows the recorded conditions.
- [Qazaq Whisper](https://soyelshyngys.github.io/#try-whisper) uses three original sentences synthesized with [Piper Iseke](https://huggingface.co/rhasspy/piper-voices/blob/main/kk/kk_KZ/iseke/x_low/MODEL_CARD), based on [IS2AI KazakhTTS](https://github.com/IS2AI/Kazakh_TTS) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). I wrote the substitutions for the exercise. The published test error rates are separate.
- [Product Matcher](https://soyelshyngys.github.io/#try-matcher) compares your picks to saved scores from four [fictional retail cases](https://github.com/soyelshyngys/marketplace-product-matcher). These cases illustrate the difference between catalog identity and purchasing the same bundle.
- [FrameBench](https://soyelshyngys.github.io/#try-framebench) pairs original motion studies with two historical comparisons and a local TF-IDF prompt experiment. The illustrations are independent of the [archived judgments](https://soyelshyngys.github.io/FrameBench/sources.txt). The journal covers the later MiniLM validation.

Terminal also understands `try matcher` and `notes framebench`. Votes and quiz answers stay in the open page.

### Race replays

- Turn the [medal](https://soyelshyngys.github.io/#race) over or choose **Replay race** for [IRONMAN 70.3 Egypt](https://soyelshyngys.github.io/#replay). The winged front and orange ribbon follow two reference photos. The reverse is a custom engraving for the room. The clock covers 7:30:59 from the first swim point to the last run point. T1 and T2 measure gaps between recordings. These are GPS estimates and may differ from official results. Dashed lines bridge sample gaps longer than 15 seconds. Pace is suppressed when the measurement window includes a gap.
- Choose the [running shoes](https://soyelshyngys.github.io/#running) for my [100 km ultramarathon](https://soyelshyngys.github.io/#ultra). The export includes elevation and omits timestamps, so playback advances by distance. The speed selector controls how fast the route draws. Seventeen jumps larger than 50 m split the track into 18 sections. The recorded sections total approximately 99.22 km. Each starts in its own coordinate frame.
- In soyelOS, choose **Race replay** or type `race` or `ultra` in Terminal. Drag the route to rotate and tilt it. **Top view** points north. Vertical relief is exaggerated for clarity. Select a stage or drag the elevation strip to seek. With the slider focused, the arrow keys step through the recording, Shift increases the step, and Space toggles playback.

The browser loads only the selected recording when its replay opens. The exports use rounded local offsets, relative time or distance, and elevation where available. They omit latitude, longitude, absolute timestamps, device identifiers and sensor readings such as heart rate and cadence. Route shapes remain recognizable.

To regenerate from the original private files, run the commands below from the repository root with Python 3.11 or newer. Keep the originals outside the served directory.

```sh
python3 tools/race.py /path/to/swim.gpx /path/to/bike.gpx /path/to/run.gpx
python3 tools/ultra.py /path/to/ultra.gpx
node tools/keepsake.mjs
npm run refresh
npm test
```

### On the desk

- Open [soyelOS](https://soyelshyngys.github.io/#desktop) and choose a file to feed its floppy into the computer. Drag the window by its title bar on larger screens. Escape closes the window, then returns to the room. The desktop fills the viewport on a phone.
- In Terminal, try `ls`, `cat snowfall`, `open framebench` or `help`. Type `run` for a lap along the river. The command list in `docs/shell.js` uses the same project records as the notebook. Terminal history stays in page memory and the commands have no access to a system shell.
- Open Tape deck to play **River Lights** and inspect the [headphones](https://soyelshyngys.github.io/#headphones). On the [keyboard](https://soyelshyngys.github.io/#keyboard), tap any of the 84 keys or slide across a row. The three dials play A♭, D♭ and E♭ major chords. The row selector gives you larger buttons for the same notes. Try A S D F G H J K for an octave. Muting the backing track leaves the keys playable.
- You can also play with your own keyboard. Letters, numbers, punctuation and arrows play notes in this view. Tab moves focus, Escape returns to the room and browser shortcuts stay available. Use the on-screen keys to play these reserved controls.
- Open the [watch](https://soyelshyngys.github.io/#watch) for Astana time. Tap its face to start or pause the stopwatch. **Lap** records a split and **Reset** clears a paused session. Time and the latest eight laps survive room navigation until the page reloads. They are independent of any fitness account.

`docs/computer.js` projects the desktop onto the monitor. `docs/keys.js` matches each keycap to a note, and `docs/watch.js` draws the dial. The sports watch uses a separate compressed Blender mesh from `tools/watch.py`. A simpler case keeps the controls available if that mesh fails to load.

## Edit

- `docs/main.js` handles navigation, project links and controls. `docs/profile.js` holds contact and training details.
- `docs/scene.js` sets the camera, interactive objects and responsive views. `docs/atmosphere.js` and `docs/window.js` handle lighting, reflections and weather.
- `docs/apartment.js`, `desk.js`, `bike.js`, `props.js` and `materials.js` build the geometry and surfaces locally. Dimensions use meters in world space.
- `docs/site.css` and `index.html` define the navigation and reading panels.
- `docs/shyngys-baizhan-cv.pdf` is a separate copy with the phone, email and older portfolio URL removed. The original PDF was left intact.
- `docs/lib` contains Three.js r180 and helpers under the included MIT license.

The initial camera uses small versions of the room textures. Closer views request the relevant full-resolution maps unless the browser signals data saving. The detailed watch loads on inspection. To regenerate the previews after changing textures, install the libwebp command-line tools, then run `node tools/previews.mjs`, `npm run refresh` and `npm test`.

The interior uses WebGL 2. Devices without it get Quick view. Product shapes, the medal and decor are artistic approximations. The training stories and project measurements are static. The window uses current Astana weather when available.

## Astana light and weather

Open the clock in the lower left to choose [Day](https://soyelshyngys.github.io/?sky=day), [Dusk](https://soyelshyngys.github.io/?sky=dusk), [Night](https://soyelshyngys.github.io/?sky=night), [Rain](https://soyelshyngys.github.io/?sky=rain) or [Snow](https://soyelshyngys.github.io/?sky=snow). Select **Live** to follow the city again. A preview changes the room and the link. The clock and the reading under **Astana now** continue to show local conditions. The physical lamp works independently in every mode.

- `docs/climate.js` uses [NOAA solar calculations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF) and the visitor’s device clock for daylight. This works offline. The skyline is an illustration of winter in Astana throughout the year.
- While the room is visible, the browser requests current conditions at fixed coordinates 51.13° N, 71.43° E from [Open-Meteo](https://open-meteo.com/en/docs) about every 15 minutes. The service receives a normal network request with the visitor’s IP address. The site never asks for their location. The text-only route skips the request.
- The panel shows the model estimate and its time in Astana. Weather codes, cloud cover and wind speed are adapted into sky colour, precipitation and movement under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The latest estimate is cached in session storage. Readings expire after 30 minutes. If none is available, the clock continues and precipitation stops. The snowfall project in the window remains a separate historical benchmark.
- The lighting uses two static shadow maps. The window, lamp and display illuminate the desk separately. Day and dusk panoramas load on demand. Reduced motion skips transitions and freezes rain, snow and traffic.

## Exterior art

The skyline at [docs/assets/astana.webp](docs/assets/astana.webp) is a panoramic backdrop made with built-in ImageGen, encoded to WebP. Snow particles are rendered in 3D. The generation prompt follows.

Photoreal exterior cityscape photograph, wide horizontal full-bleed 16:9, 2560 x 1440. Astana Kazakhstan on a clear deep winter blue-hour evening, seen from the open air several stories above the quiet snow-covered park on Nurzhol Boulevard. The one central landmark is the unmistakable beautiful Baiterek Tower: a slim lit white lattice tree with graceful spires around a glowing reflective golden glass sphere. Photographically accurate proportions. Composition matters: the vertical axis of Baiterek stands just RIGHT of center at 55 percent of the image width. Its top is one quarter down from the top of the frame and its base about 60 percent down. The tower is prominent, fully visible against the smooth deep midnight blue sky. Wide panoramic Astana city skyline around it, modern Kazakh apartment towers reaching up on either side, distant high-rises studded with little warm gold lit windows, blue haze at the horizon. Far below, snow-covered small pines in the park and amber streetlights, patches of snow accumulating on roofs and ground. A single graceful diagonal road traces the lower quarter of the composition with glowing red and warm white trails of moving traffic. Cinematic clean winter blues and warm golds, gently luminous and beautifully realistic architectural night photography, slight atmospheric depth, fine resolved detail, straight verticals. Entire image open outdoor view from edge to edge. No framing, interior, balcony, glass reflections, foreground objects blocking the vista, falling snow or airborne snowflakes, words, signage, logos, watermark, graphics or people.

### Day and dusk artwork

The built-in ImageGen tool edited the original skyline for [daylight](docs/assets/astana-day.webp) and [dusk](docs/assets/astana-dusk.webp). Both use the original frame and were encoded as WebP. The prompts follow.

**Daylight**

Use case lighting-weather. Edit the attached Astana panorama for a seamless day and night transition. Change ONLY the time of day to photoreal crisp winter daylight. Rich arctic blue sky with delicate wispy high clouds, warm low winter sun from off camera illuminating the reflective gold sphere and façades, white snow with soft blue shadows. Switch off artificial lighting and remove traffic light trails. Preserve exact framing, perspective, all buildings, the diagonal road, pines and every landmark. Keep Baiterek exactly registered with the original, its sphere centered at 62.16% of frame width and 23.1% of height, its base at 64.4% of height. Same 16:9 composition, edge to edge. No additional objects, no text, no watermark.

**Dusk**

Use case lighting-weather. Edit the attached Astana panorama for a seamless time-of-day transition. Change ONLY the lighting and sky to photoreal cinematic winter twilight just after sunset. The high sky is deep violet, with delicate textured wispy clouds crossing the central sky in streaky coral, pink and amber ribbons catching golden light from off frame. Peach low horizon. Reflective gold sphere, city lamps switched on, deep lavender shadows over the snow. Natural contrast and atmospheric depth, like a carefully exposed photograph. Keep the framing, perspective, all buildings, road, traffic trails, pines and every landmark unchanged. Keep Baiterek exactly registered with the original, its sphere centered at 62.16% of frame width and 23.1% of height, its base at 64.4% of height. Same 16:9 composition, edge to edge. No sun disk, no additional objects or buildings, no text, no watermark.

## Version 1.1 • Desktop

Open Projects and select a project, or tap the loaded monitor again to cycle through the measured results. The monitor texture and the text view share the data in `docs/projects.js`. The WH-1000XM6 control drives the waveform with the actual mix when audio is enabled. Audio stays local and uses no microphone. Reduced motion disables steam, snow and continuous waveform movement.

The new material, steam particles and desktop lighting live in `docs/surface.js`. The packaged maps require no generation or build step at runtime.

- After moving a tabletop object, run `node tools/bake-desk.mjs` with Node 22.2 or newer and `cwebp` installed. The resulting RGBA image stores ambient, ring lamp, monitor and window visibility separately. The shader applies them to each light on the wood.
- To regenerate the procedural walnut textures, run `node tools/walnut.mjs` with `cwebp` installed.
- Run `node --test tools/desk.test.mjs` to check project data, geometry and shader integration.

## Version 1.2 · Work notebook

Use the Notebook control, select the book on the desk or open [the notebook directly](https://soyelshyngys.github.io/#notebook). Each numbered line selects an illustrated note. Small screens frame one page at a time. Back to work returns to the index, and Put it down returns to the room. Keyboard users can use Tab, Enter and Escape. The text view includes the same experience, education and CV.

- Edit the roles, dates and notes in `docs/journal.js`. The project entries use the same names and links as the monitor.
- `docs/ink.js` draws paper, ruling, pen shadows and handwriting onto the curved page meshes. The drawings are original canvas paths in `docs/sketch.js`. `docs/notebook.js` places accessible controls at the projected locations of the ink.
- The embedded Latin Caveat variable font comes from [Fontsource 5.3.1](https://www.npmjs.com/package/@fontsource-variable/caveat/v/5.3.1). Copyright 2014 The Caveat Project Authors. Its SIL Open Font License 1.1 is included in [docs/assets/Caveat-OFL.txt](docs/assets/Caveat-OFL.txt).
- Run `node --test tools/*.test.mjs` to check the notebook and desk.

## Version 1.3 · Training studio

Open [Triathlon](https://soyelshyngys.github.io/#triathlon) or [Running](https://soyelshyngys.github.io/#running) to inspect the equipment. Bike, Run and Race day move the room camera between the trainer, shoes and medal. The sports equipment is a styling choice for the room. The models do not identify Shyngys’s personal gear.

- [Custom Full Carbon Fibre Road Bike](https://sketchfab.com/3d-models/custom-full-carbon-fibre-road-bike-9a2a8748b33e48b884437906482f1e90) by rhcreations came via [Objaverse](https://huggingface.co/datasets/allenai/objaverse). The mesh was optimized, the rear wheel and fixed drivetrain removed and the frame and front wheel refinished. The direct-drive trainer, bottle and cage were modeled for this room.
- The road bike uses [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credits are also in the text view. The HDR studio light, oak and plaster textures come from [Poly Haven](https://polyhaven.com/) under CC0.
- `docs/bike.js` loads the racing shoe texture and a gzip-compressed GLB chassis, unpacked using DecompressionStream. `docs/finishes.js` controls the paint and tyre finishes. `docs/details.js` builds the race memorabilia, books and plant.
- `docs/medal.js` builds the pierced metal outline, sculpted feathers and moving ribbon. `docs/enamel.js` draws the lettering and symbols shared by the metal face and the woven print in `docs/ribbon.js`. The site renders all three in the browser without loading either photo.
- Rebuild the floor and mat shadows with `node tools/bake-ground.mjs` after moving the equipment. Run `node --test tools/*.test.mjs` to check the equipment fit, notebook and desk.

## Version 1.4 · Project disks

Choose [Projects](https://soyelshyngys.github.io/#projects), tap the floppy drive or select a physical floppy. Hover raises a disk, and clicking its label or its matching menu item loads it. The keys 1–5 select a project while browsing disks. Eject or Escape returns the disk. Press Escape again to leave the desk. The sound toggle also enables a brief drive click. Reduced motion skips the camera and disk movement.

The five direct links are [MRI tumour grading](https://soyelshyngys.github.io/#tumour), [Astana snowfall](https://soyelshyngys.github.io/#snowfall), [Qazaq Whisper](https://soyelshyngys.github.io/#whisper), [Product Matcher](https://soyelshyngys.github.io/#matcher) and [FrameBench](https://soyelshyngys.github.io/#framebench).

- Edit results, links and stories in `docs/projects.js`. The illustrated notebook in `docs/journal.js` uses the same project IDs. The FrameBench card covers the 45-prompt validation comparison in the [v0.3.0 report](https://soyelshyngys.github.io/FrameBench/). Its playground is a separate historical demo.
- `docs/monitor.js` paints the in-world screen with an original skyline from `docs/skyline.js` and five illustrative sprites from `docs/disk-art.js`. The MRI sprite is an illustration.
- `docs/disk-models.js` builds the disk shells, shutters, stickers and computer. `docs/disks.js` handles insertion, ejection and contact shadows. Keep moving disks out of the static desk bake. Regenerate the desk map after moving the drive or mug.
- The room uses Latin webfonts from Fontsource 5.3.1 under the SIL Open Font License. The files include the licenses for [VT323](docs/assets/vt323-OFL.txt), [Archivo](docs/assets/archivo-OFL.txt), [Courier Prime](docs/assets/courier-prime-OFL.txt) and [Caveat](docs/assets/Caveat-OFL.txt).
- Run `node --test tools/*.test.mjs` for checks covering monitor artwork, chart data, the insertion path, disk exchanges, reduced motion, the notebook, desktop and sports equipment.

## Version 1.5 · Winter miles

Select [Triathlon](https://soyelshyngys.github.io/#triathlon), then drag either pedal in a circle. A tap or **Spin pedals** runs the trainer at 73 RPM. **Chain view** brings the camera closer. Drag outside a pedal to change the viewing angle. Space toggles pedaling with the scene focused. Reduced motion removes drag inertia and the animated cue.

- `docs/transmission.js` computes a closed 112-link path over the 48-tooth chainring, two jockey wheels and a 17-tooth sprocket. `docs/crank.js` renders the links, cranks and pedals. `docs/trainer.js` projects each pedal’s drag plane and updates the cadence display.
- `docs/sound.js` synthesizes roller, ratchet and flywheel sounds from their speeds. **Chain on** controls these separately from the headphones. The room attempts playback on load and retries at the first gesture. Each choice is saved in the browser.
- `docs/groove.js` plays “River Lights”, an original 32-bar instrumental at 98 BPM. All instrument voices are generated locally with Web Audio. The mix lowers the music while the trainer spins.
- `docs/racer.js` builds the [running shoes](https://soyelshyngys.github.io/#running) from a side profile and texture supplied by Shyngys in `docs/assets/racer-side.webp`. Top, inner and sole surfaces are interpretations of that single ASICS reference. The pair shares geometry, knit textures and laces.
- `docs/assets/stride.svg` is the original endurance and neural network mark for navigation, loading, text view and the site icon.
- Run `node --test tools/*.test.mjs` to check the equipment and chain movement, including reverse rotation, coasting and cadence at different frame rates.

## Version 1.6 · Portfolio release

- The [text portfolio](https://soyelshyngys.github.io/#reader) opens without loading the 3D scene. The first HTML response contains the work history, project results and links. If the 3D context fails, the text view opens and offers a manual retry. The same information stays available without JavaScript.
- A section visit creates one browser history entry. Changing disks or training tabs updates that entry. The [contact panel](https://soyelshyngys.github.io/#contact), [race medal](https://soyelshyngys.github.io/#race) and [window](https://soyelshyngys.github.io/#window) have direct links. The CV is one click from the main navigation, notebook, text view or contact panel.
- `tools/reading.mjs` builds the accessible text view and social metadata from the same project, notebook and profile modules as the room. Set the production origin in `tools/version.mjs` when moving to a new domain. The sharing image lives at [docs/assets/soyelshyngys.png](docs/assets/soyelshyngys.png). Optional regeneration instructions are at the top of `tools/share-card.mjs`.
- The room uses lossless WebP light maps. `tools/lightmap.mjs` preserves the four independent light channels when baking them. Both bake scripts require `cwebp`. Recheck the mobile notebook, the monitor and the trainer whenever adjusting resolution limits.
- `npm run refresh` updates embedded content and asset versions. `npm test` verifies the generated output, references, share card, privacy of texture metadata, project metrics and interactions. Only `docs/` is served.
- GitHub Pages serves the public copy of the portfolio. The canonical URL, project share links and social preview image use `https://soyelshyngys.github.io/`.

## Blender studio

The room loads a sculpted brass lamp, pleated curtains, fluted walnut drawers and a patterned wool rug from `docs/assets/studio.bin`. Blender Cycles bakes diffuse light into the mesh vertices. Three.js supplies the live lamp, reflections, fabric detail and interactive objects. If the model cannot download, the original lamp and controls remain available. The text view skips the model entirely.

The assets are included. To rebuild them, use a separate Python 3.11 environment with Blender as a Python module. Run the scripts from the repository root in a terminal. The Blender script initializes an empty scene, so use a standalone Python process.

```sh
python3.11 -m venv .venv
.venv/bin/python -m pip install bpy==4.5.3 numpy==1.26.4 Pillow==13.0.0
.venv/bin/python tools/kilim.py
.venv/bin/python tools/studio.py
.venv/bin/python tools/watch.py
node tools/bake-desk.mjs
node tools/bake-ground.mjs
npm run refresh
npm test
```

The last two bakes use Node 22.2 or newer and `cwebp`. After changing just the rug pattern, rerun the kilim script, refresh and test. Keep the rug out of the ground bake because it receives the same contact shadows as the floor.

To generate an editable copy, run `.venv/bin/python tools/studio.py --blend Studio.blend`. It contains the new furniture and lamp in separate pieces, packed rug and wood textures, area lights and a hidden collection of simplified surfaces for the bake. The Python scripts are the source for the web export. The remaining room and interactions live in JavaScript.

### Publishing changes

GitHub Pages serves the `docs/` directory on `main`. Push a tested commit to update [soyelshyngys.github.io](https://soyelshyngys.github.io/).

After editing the application or baking the desktop light map, run `node tools/version.mjs` to refresh the content hashes on the HTML, stylesheet and JavaScript imports. Run `node tools/version.mjs --check` to verify them. The hashes let returning visitors load one consistent set of files after a release.
