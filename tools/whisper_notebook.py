"""Build the Colab comparison from the same code used by the local server."""
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
cells = []


def cell(kind, body):
    item = {"cell_type": kind, "id": f"qazaq-{len(cells)+1}",
            "metadata": {}, "source": body.strip().splitlines(keepends=True)}
    if kind == "code":
        item.update(execution_count=None, outputs=[])
    cells.append(item)


cell("markdown", """# One voice, two transcripts
**Shyngys Baizhan** · [Back to the portfolio](https://soyelshyngys.github.io/#try-whisper)

Compare the same short Kazakh recording with [Whisper large-v3-turbo](https://huggingface.co/openai/whisper-large-v3-turbo) and [Qazaq Whisper](https://huggingface.co/InternationalQazaqLanguageSociety/Qazaq-Whisper-ASR). The International Qazaq Language Society published the fine-tuned model under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). This educational comparison uses the released weights unchanged.

1. Record half a second to ten seconds of Kazakh in the portfolio and select **Save WAV**.
2. In Colab, use **Runtime → Run all**. The first run downloads about 4.9 GB of public weights into your session. CPU works. A GPU can speed up inference.
3. Choose the recording when prompted. Both models get identical audio and greedy decoding settings.

**Privacy** · Only select audio you are comfortable sending to your Google runtime. Close and delete your runtime to remove session files afterward. Notebook output can include personal speech, so clear it before sharing a copy.""")
cell("code", """%pip -q install "transformers>=5.4,<6" safetensors""")
cell("markdown", "## Load the two checkpoints\nThe exact revisions are pinned to the models used in the portfolio.")
cell("code", (root / "tools/whisper_pair.py").read_text() + "\n\npair = WhisperPair()")
cell("markdown", "## Choose a recording\nRun just this cell again to try a different clip. The player lets you listen back before reading the transcripts.")
cell("code", '''import io
import wave
from google.colab import files
from IPython.display import Audio, display


def transcribe_wav(wav_bytes):
    with wave.open(io.BytesIO(wav_bytes), "rb") as clip:
        if (clip.getnchannels(), clip.getframerate(), clip.getsampwidth()) != (1, SAMPLE_RATE, 2):
            raise ValueError("Use the mono 16 kHz WAV from the portfolio.")
        raw = clip.readframes(SAMPLE_RATE * MAX_SECONDS + 1)
    decode_pcm(raw)
    display(Audio(wav_bytes))
    transcripts = pair.compare(raw)
    print("Whisper large-v3-turbo")
    print(transcripts["base"] or "(empty transcript)")
    print()
    print("Qazaq Whisper")
    print(transcripts["qazaq"] or "(empty transcript)")


uploads = files.upload()
if len(uploads) == 1:
    transcribe_wav(next(iter(uploads.values())))
else:
    print("Select a single WAV file and rerun this cell.")''')
cell("markdown", """## Listen for the differences
Which endings, names and Kazakh letters did each model get right? A hand-checked reference is needed to score errors. A single clip cannot establish the overall error rate.""")
book = {"nbformat": 4, "nbformat_minor": 5, "metadata": {
    "kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"},
    "language_info": {"name": "python"}}, "cells": cells}
target = root / "notebooks/qazaq-whisper.ipynb"
target.parent.mkdir(exist_ok=True)
target.write_text(json.dumps(book, indent=1, ensure_ascii=False) + "\n")
