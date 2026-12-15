"""Build the Colab notebook from the same inference code as the local server."""

import json
from pathlib import Path

TOOLS = Path(__file__).resolve().parent
NOTEBOOK = TOOLS.parent / "notebooks" / "qazaq-whisper.ipynb"

INTRO = """# One voice, two transcripts
**Shyngys Baizhan** · [Back to the portfolio](https://soyelshyngys.github.io/#try-whisper)

Listen to a short Kazakh recording and compare the words recognized by
[Whisper large-v3-turbo](https://huggingface.co/openai/whisper-large-v3-turbo)
and [Qazaq Whisper](https://huggingface.co/InternationalQazaqLanguageSociety/Qazaq-Whisper-ASR).

1. Record 0.5 to 10 seconds of Kazakh in the portfolio and select **Save WAV**.
2. In Colab, select **Runtime → Run all**. The first run downloads about 4.9 GB
   of weights. You can use a CPU or switch to a GPU for faster inference.
3. Choose the WAV when prompted. Both models receive the same audio and use greedy decoding.

**Privacy** · The selected file goes to your Google runtime. Clear the output
before sharing a notebook and delete the runtime when you finish.

The International Qazaq Language Society released Qazaq Whisper under
[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/).
This notebook uses the published weights unchanged."""

COMPARE = """import io
import wave

from google.colab import files
from IPython.display import Audio, display


def transcribe_wav(wav_bytes):
    with wave.open(io.BytesIO(wav_bytes), "rb") as clip:
        spec = (clip.getnchannels(), clip.getframerate(), clip.getsampwidth())
        if spec != (1, SAMPLE_RATE, 2):
            raise ValueError("Use the mono 16 kHz WAV from the portfolio.")
        # One extra frame lets the length check detect an overlong recording.
        raw = clip.readframes(SAMPLE_RATE * MAX_SECONDS + 1)

    transcripts = pair.compare(raw)
    display(Audio(wav_bytes))
    print("Whisper large-v3-turbo")
    print(transcripts["base"] or "(empty transcript)")
    print()
    print("Qazaq Whisper")
    print(transcripts["qazaq"] or "(empty transcript)")


uploads = files.upload()
if len(uploads) == 1:
    transcribe_wav(next(iter(uploads.values())))
else:
    print("Select a single WAV file and rerun this cell.")"""


def cell(index, kind, body):
    item = {
        "cell_type": kind,
        "id": f"qazaq-{index}",
        "metadata": {},
        "source": body.strip().splitlines(keepends=True),
    }
    if kind == "code":
        item.update(execution_count=None, outputs=[])
    return item


def notebook():
    model_source = (TOOLS / "whisper_pair.py").read_text(encoding="utf-8")
    sections = [
        ("markdown", INTRO),
        ("code", '%pip -q install "transformers>=5.4,<6" safetensors'),
        (
            "markdown",
            "## Load the models\nThese are the same revisions used in the portfolio.",
        ),
        ("code", model_source + "\n\npair = WhisperPair()"),
        (
            "markdown",
            "## Choose a recording\nRun the next cell again to try a different clip.",
        ),
        ("code", COMPARE),
        (
            "markdown",
            (
                "## Listen for the differences\n"
                "Which endings, names and Kazakh letters did each model get right? "
                "Scoring errors requires a checked transcript. One clip cannot establish "
                "an overall error rate."
            ),
        ),
    ]
    return {
        "nbformat": 4,
        "nbformat_minor": 5,
        "metadata": {
            "kernelspec": {
                "display_name": "Python 3",
                "language": "python",
                "name": "python3",
            },
            "language_info": {"name": "python"},
        },
        "cells": [cell(i, kind, body) for i, (kind, body) in enumerate(sections, 1)],
    }


if __name__ == "__main__":
    NOTEBOOK.parent.mkdir(exist_ok=True)
    NOTEBOOK.write_text(
        json.dumps(notebook(), indent=1, ensure_ascii=False) + "\n", encoding="utf-8"
    )
