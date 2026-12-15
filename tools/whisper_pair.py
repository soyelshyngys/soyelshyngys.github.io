"""Shared Whisper checkpoints and decoding for the archive, local server and Colab."""

from pathlib import Path

MODELS = {
    "base": {
        "repo": "openai/whisper-large-v3-turbo",
        "revision": "41f01f3fe87f28c78e2fbf8b568835947dd65ed9",
        "sha256": "542566a422ae4f3fd23f1ba11add198fca01bbf82e66e6a2857b3f608b1eb9d1",
    },
    "qazaq": {
        "repo": "InternationalQazaqLanguageSociety/Qazaq-Whisper-ASR",
        "revision": "b01b869396cc08fc6060fb621440a181be0f2ed0",
        "sha256": "757f0c76729babbe1317192661c7cbf46f229901f59176e212dc52aa831da1df",
    },
}
SETTINGS = {
    "language": "kk",
    "task": "transcribe",
    "do_sample": False,
    "num_beams": 1,
    "return_timestamps": False,
    "max_new_tokens": 128,
}
SAMPLE_RATE = 16_000
MAX_SECONDS = 10


def valid_pcm_size(size):
    """A microphone clip contains 0.5 to 10 seconds of 16-bit mono samples."""
    return size % 2 == 0 and SAMPLE_RATE <= size <= 2 * SAMPLE_RATE * MAX_SECONDS


def decode_pcm(raw):
    import numpy as np

    if not valid_pcm_size(len(raw)):
        raise ValueError("Speak for at least half a second and up to ten seconds.")
    audio = np.frombuffer(raw, dtype="<i2").astype("float32") / 32768.0
    if np.max(np.abs(audio)) < 0.002:
        raise ValueError("This clip is silent. Check your microphone and try again.")
    return audio


class WhisperModel:
    """Load a pinned release or an offline copy of its snapshot."""

    def __init__(self, name, device, dtype, path=None):
        from transformers import WhisperForConditionalGeneration, WhisperProcessor

        spec = MODELS[name]
        if path is None:
            source = spec["repo"]
            options = {"revision": spec["revision"], "token": False}
        else:
            source = str(path)
            options = {"local_files_only": True}

        self.device = device
        self.dtype = dtype
        self.processor = WhisperProcessor.from_pretrained(source, **options)
        model = WhisperForConditionalGeneration.from_pretrained(
            source, dtype=dtype, use_safetensors=True, **options
        )
        self.model = model.to(device).eval()

    def transcribe(self, audio):
        import torch

        with torch.inference_mode():
            inputs = self.processor(
                audio,
                sampling_rate=SAMPLE_RATE,
                return_tensors="pt",
                return_attention_mask=True,
            )
            ids = self.model.generate(
                input_features=inputs.input_features.to(self.device, dtype=self.dtype),
                attention_mask=inputs.attention_mask.to(self.device),
                **SETTINGS,
            )
            lines = self.processor.batch_decode(ids.cpu(), skip_special_tokens=True)
            return lines[0].strip()


def default_device():
    import torch

    if torch.cuda.is_available():
        return "cuda"
    if torch.backends.mps.is_available():
        return "mps"
    return "cpu"


class WhisperPair:
    """Keep both models warm and feed them the same decoded recording."""

    def __init__(self, directory=None, device=None):
        import torch

        self.device = device or default_device()
        dtype = torch.float16 if self.device == "cuda" else torch.float32
        self.engines = {}
        for name, spec in MODELS.items():
            path = Path(directory) / name if directory is not None else None
            print("Loading", spec["repo"], "on", self.device, flush=True)
            self.engines[name] = WhisperModel(name, self.device, dtype, path)

    def compare(self, raw):
        audio = decode_pcm(raw)
        return {key: engine.transcribe(audio) for key, engine in self.engines.items()}
