# Exploring the room

[Open the room](https://soyelshyngys.github.io/) and drag to look around.
With the scene focused, the arrow keys move the camera, `+` and `-` zoom,
and `0` resets the view. Use the mouse wheel to zoom or press Escape to
leave a section. On a portrait phone, swipe between **Desk** and **Training**.

[Quick view](https://soyelshyngys.github.io/#reader) has the same work history,
project results, links and CV. It opens automatically if WebGL 2 is unavailable.
The text is part of the HTML, so you can read it with JavaScript disabled.

## The desk

The [notebook](https://soyelshyngys.github.io/#notebook) opens at the index.
Choose a numbered line for the entry. On small screens the camera frames
one page at a time. **Back to work** returns to the index. The coffee mug
opens [contact details](https://soyelshyngys.github.io/#contact).

In [Projects](https://soyelshyngys.github.io/#projects), select a label or
press `1` through `5` to load a disk. Tap the monitor to open its experiment.
Escape ejects the disk, then leaves the desk. Switching disks updates the
address, so you can copy a link without filling your browser history.

Open [soyelOS](https://soyelshyngys.github.io/#desktop) from the monitor.
In Terminal, try `ls`, `cat snowfall`, `open framebench`, `try matcher` or
`notes 3`. Type `help` for the full list or `run` for a lap along the Ishim.
Terminal recognises a fixed set of commands. Its history stays in the page,
and it has no access to a system shell.

## Playing along

The [headphones](https://soyelshyngys.github.io/#headphones) and Tape deck
control *River Lights*, a 32-bar instrumental in A flat at 98 BPM. Browsers
may wait for a tap before playing it. The music gets quieter while the
trainer spins. You can mute it and still play the [keyboard](https://soyelshyngys.github.io/#keyboard).

Try `A S D F G H J K` for an octave. All 84 keycaps respond to clicks and
touch. Slide across a row or choose one from the row selector for larger
targets. The three dials play A♭, D♭ and E♭ major chords. Use the on-screen
keys for notes mapped to browser shortcuts. Tab and Escape keep their usual
navigation roles.

## Astana outside the window

The clock lets you preview [day](https://soyelshyngys.github.io/?sky=day),
[dusk](https://soyelshyngys.github.io/?sky=dusk), [night](https://soyelshyngys.github.io/?sky=night),
[rain](https://soyelshyngys.github.io/?sky=rain) or [snow](https://soyelshyngys.github.io/?sky=snow).
The address records the choice. **Live** restores current conditions.
The lamp works independently, and **Astana now** keeps showing the city’s
local time and weather during previews.

The skyline depicts winter all year. Daylight follows the device clock and
[NOAA solar calculations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF).
The room adapts weather codes, cloud cover and wind speed from
[Open-Meteo](https://open-meteo.com/en/docs) under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

While the room is visible, the browser checks conditions about every
15 minutes at a fixed point in Astana (51.13° N, 71.43° E). The service sees
the visitor’s IP address. The site never requests their location. Opening
Quick view directly skips the weather request. The room caches the latest
estimate in session storage and stops using it after 30 minutes. When the
reading expires, precipitation stops and the clock keeps running.

The [window](https://soyelshyngys.github.io/#window) also opens a
[historical snowfall experiment](experiments.md#astana-snowfall). When you
replay a forecast, the window follows the airport report for that date.

## Training

Drag either [pedal](https://soyelshyngys.github.io/#triathlon) in a circle.
A tap or **Spin pedals** runs the trainer at 73 RPM. With the scene focused,
Space toggles pedalling. Drag outside a pedal to change the angle.
**Chain view** moves the camera closer and **Chain on** controls drivetrain
audio separately from the music. The browser remembers both sound settings.

The **Handlebar computer** shows simulated cadence and distance driven by
the cranks. The split and elevation profile come from the bike leg in Egypt.
The [sports watch](https://soyelshyngys.github.io/#watch) runs a separate
stopwatch. Tap its face to start or pause it. **Lap** records a split.
The latest eight laps survive navigation until you reload the page.

## Race replays

Turn over the [medal](https://soyelshyngys.github.io/#race) or choose
**Replay race** to follow [IRONMAN 70.3 Egypt](https://soyelshyngys.github.io/#replay).
My GPS recorded 7:30:59 from the start of the swim to the end of the run.
The replay estimates both transitions from the gaps between recordings.
These times may differ from official results. Dashed lines mark gaps longer than 15 seconds.
Pace disappears when its measurement window crosses a gap.

The [running shoes](https://soyelshyngys.github.io/#running) open the
[100 km ultramarathon](https://soyelshyngys.github.io/#ultra). The recording
has elevation but no timestamps, so the replay advances by distance.
Seventeen GPS jumps over 50 m divide the track into 18 sections covering
about 99.22 km. Each section has its own local origin. Playback speed
controls how fast the line draws.

Drag either route to rotate or tilt it. **Top view** points north. The map
exaggerates elevation to make small changes visible. Select a stage or
drag the elevation strip to seek. With the slider focused, press Space to
play or pause. Left and right step by 30 seconds in Egypt or 100 m on the
run. Hold Shift for five minutes or 1 km.

### Rebuilding the routes

Each replay loads its own simplified recording when opened. The public
files keep rounded local offsets, elapsed time or distance, and elevation
where available. Route shapes remain recognisable. The exports omit
latitude, longitude, absolute timestamps, device identifiers, heart rate
and cadence.

Keep the original GPX files outside the repository. From the repository
root, use Python 3.11 or later for the relevant export. The last Node
script draws the small route print from the simplified run.

```sh
python3 tools/race.py /path/to/swim.gpx /path/to/bike.gpx /path/to/run.gpx
python3 tools/ultra.py /path/to/ultra.gpx
node tools/keepsake.mjs
npm run refresh
npm test
```

[Back to the project](../README.md)
