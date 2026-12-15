# The five experiments

The site loads each demo when its disk opens. Product Matcher and
FrameBench can rank new inputs in the browser. The MRI, snow and speech
demos use saved predictions. [Local speech comparison](#compare-your-own-recording)
also accepts a new recording.

All five demos work with the data in this repository. The commands below
are for rebuilding an individual export. Run them from the repository root
with Python 3.12 or later and Node.js. Keep private evaluation files and
model weights outside the repository. After a change, run `npm run refresh`
and `npm test`.

## MRI tumour grading

[Compare classifiers](https://soyelshyngys.github.io/#try-tumour) · [Read the study](https://huggingface.co/soyelshyngys7/brats-small-tumor-segmentation/blob/main/paper/manuscript.pdf)

How much detail survives when a brain scan has to fit a fixed-size input?
The study compared a full scan, small patches and a crop around a predicted
tumour. Each approach used three training seeds and the same 199 external
UCSF-PDGM cases.

Moving the cutoff changes missed cases and false alarms. AUROC stays fixed
because it measures the ordering across all scores. The chart shows counts
at intervals of 0.01. The exporter calculates AUROC from the unrounded scores
and checks it against the study for all nine classifiers.

The export requires private `per_patient.csv` and `comparison.csv` files.
Only aggregate counts and AUROCs go into the site. Write to a temporary file
first so a failed check leaves the published data intact.

```sh
out=$(mktemp)
python3 tools/export-scan.py /path/to/outputs/grade-patch-control > "$out" &&
  cp "$out" docs/scan-data.js
```

## Astana snowfall

[Try the forecast](https://soyelshyngys.github.io/#try-snowfall) · [Forecast archive](https://github.com/soyelshyngys/astana-snowfall-nowcast) · [Airport reports](https://mesonet.agron.iastate.edu/request/download.phtml?network=KZ__ASOS)

The quiz starts with six reports from Astana Airport. For each report, the
question is whether snow will start in the next half hour. The full archive
covers 5,145 forecasts from winter 2025–26, including 165 snow onsets.
A report with no snow can still include rain.

Choose a model and adjust the alert threshold to count hits, misses and
false alarms. Reset restores its saved decisions. The five models share a
timeline in Astana local time. Gaps on the chart mark dates without scored
forecasts.

The exporter checks the published file’s SHA-256 digest, the order of the
half-hour slots and the original alerts before writing the browser data.

```sh
python3 tools/export-snow.py /path/to/astana_winter/results/test_predictions.csv.gz
```

## Qazaq Whisper

[Listen to the clips](https://soyelshyngys.github.io/#try-whisper) · [Model revisions](../tools/whisper_pair.py) · [Qazaq Whisper ASR](https://huggingface.co/InternationalQazaqLanguageSociety/Qazaq-Whisper-ASR)

Whisper large-v3-turbo and Qazaq Whisper received the same Kazakh audio
and decoding settings. Select a word error count to see substitutions,
insertions and omissions against the human transcript. Scoring ignores case
and punctuation. Turn off highlighting to read the raw text.

On *Flights*, the reference says **фирмаларда**. The original model got it
right. The fine-tuned model wrote **фермаларда**. The published error rates
of 35.5% and 6.8% come from a separate 30-hour test.

The three clips come from the Kazakh test split of
[Google FLEURS](https://huggingface.co/datasets/google/fleurs/tree/main/data/kk_kz)
(Conneau et al., 2022), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
The MP3s have silence trimmed at the ends. The [export script](../tools/voice-export.py)
lists the original filenames and trim points. The International Qazaq Language
Society released Qazaq Whisper under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/).

### Compare your own recording

On the public site, open **Try your voice**, record 0.5 to 10 seconds of
Kazakh and choose **Save WAV**. Recording and playback stay on your device.
If you choose the file in the [Colab notebook](https://colab.research.google.com/github/soyelshyngys/soyelshyngys.github.io/blob/main/notebooks/qazaq-whisper.ipynb),
Colab sends that file to your Google runtime.

To run both models on your own machine, start the optional local server.

```sh
python3 -m venv .venv/speech
. .venv/speech/bin/activate
python3 -m pip install "transformers>=5.4,<6" torch numpy safetensors
npm run whisper
```

Open [the local demo on port 8440](http://127.0.0.1:8440/#try-whisper).
Record a clip and select **Compare models**. The local server keeps audio
in memory. It releases the models after five idle minutes and reloads them
on the next comparison.

The first run normally downloads about 4.9 GB of weights. For offline use, put the
two snapshots in `~/.cache/soyelshyngys/whisper/base/` and
`~/.cache/soyelshyngys/whisper/qazaq/`. To point to another directory
containing `base/` and `qazaq/`, use
`npm run whisper -- --models /path/to/checkpoints`.

### Rebuild the transcripts and notebook

With FFmpeg installed and the speech environment active, run the exporter
against the two snapshots. It checks the weight hashes and decodes each MP3
once. The published run used float32 on Apple Silicon. Use `--device cpu`
or `--device cuda` on other hardware. Small numerical differences can
change a transcript.

```sh
python3 tools/voice-export.py --base /path/to/base --qazaq /path/to/qazaq --device mps
python3 tools/whisper_notebook.py
python3 -m unittest discover -s tools -p test_whisper_server.py
```

## Product Matcher

[Rank offers](https://soyelshyngys.github.io/#try-matcher) · [Public ranker](https://github.com/soyelshyngys/marketplace-product-matcher) · [Original study](https://github.com/soyelshyngys/marketplace-product-matcher/blob/main/docs/evaluation.md#original-research)

[Sony](https://electronics.sony.com/audio/headphones/headband/p/wh1000xm6-b)
writes `WH-1000XM6/B`. [B&H](https://www.bhphotovideo.com/c/buy/sony-wireless-bluetooth-headphones/ci/5985)
drops the hyphen. In the public ranker, that difference turns an exact model
match into a part-number conflict. Select an offer to inspect all five score
contributions. The display titles are shortened. Edits stay in the browser.

The public ranker learned from fictional listings. **Original study** shows
aggregate results from a separate 17-feature model. It ranked the right item
first on 96 of 100 searches with a known match. The purchase audit used a
different sample to check what a buyer would actually receive.

The export needs a Git checkout of the public ranker. It fits the weights,
records the source revision and compares browser scores against Python on
27 searches.

```sh
python3 tools/export-matcher.py /path/to/marketplace-product-matcher
```

## FrameBench

[Rank video generators](https://soyelshyngys.github.io/#try-framebench) · [Study report](https://soyelshyngys.github.io/FrameBench/) · [Data sources and credits](../docs/frame-sources.txt)

The historical TF-IDF router ranks 12 generators locally. A score averages
the estimated chance of winning a decisive comparison against each of the
other 11 generators. For the 47 validation prompts you can reveal recorded
human scores. A tie gives half credit. Custom prompts have no recorded votes.

**Saved MiniLM** replays one canoe prompt with 14 model estimates. The
journal covers a separate evaluation on 45 prompts. The site ships the
historical model, selected text and aggregate scores. The contemporary
weights and the original videos stay outside the repository.

The historical model and adapted software use the [Apache 2.0 license](../docs/frame-license.txt).
The [validation tests](../tools/frame-lab.test.mjs) compare the computed
rankings and recorded scores against a fingerprint of the public release.

[Back to the project](../README.md)
