"""Run both released checkpoints against exactly the same mono 16 kHz audio."""
from pathlib import Path

MODELS = {
    "base": ("openai/whisper-large-v3-turbo", "41f01f3fe87f28c78e2fbf8b568835947dd65ed9"),
    "qazaq": ("InternationalQazaqLanguageSociety/Qazaq-Whisper-ASR",
              "b01b869396cc08fc6060fb621440a181be0f2ed0"),
}
SAMPLE_RATE = 16_000
MAX_SECONDS = 10


def decode_pcm(raw):
    import numpy as np
    if len(raw) % 2 or not SAMPLE_RATE <= len(raw) <= 2 * SAMPLE_RATE * MAX_SECONDS:
        raise ValueError("Speak for at least half a second and up to ten seconds.")
    audio = np.frombuffer(raw, dtype="<i2").astype("float32") / 32768.
    if np.max(np.abs(audio)) < .002:
        raise ValueError("This clip is silent. Check your microphone and try again.")
    return audio


class WhisperPair:
    def __init__(self, directory=None, device=None):
        import torch
        from transformers import WhisperProcessor, WhisperForConditionalGeneration

        self.device = device or ("cuda" if torch.cuda.is_available() else
                                 "mps" if torch.backends.mps.is_available() else "cpu")
        self.dtype = torch.float16 if self.device == "cuda" else torch.float32
        self.engines = {}
        for name, (model_id, revision) in MODELS.items():
            if directory is not None:
                source, options = str(Path(directory) / name), {"local_files_only": True}
            else:
                source, options = model_id, {"revision": revision, "token": False}
            print("Loading", model_id, "on", self.device, flush=True)
            processor = WhisperProcessor.from_pretrained(source, **options)
            model = WhisperForConditionalGeneration.from_pretrained(
                source, dtype=self.dtype, use_safetensors=True, **options
            ).to(self.device).eval()
            self.engines[name] = processor, model

    def compare(self, raw):
        import torch
        audio = decode_pcm(raw)
        outputs = {}
        with torch.inference_mode():
            for key, (processor, model) in self.engines.items():
                inputs = processor(audio, sampling_rate=SAMPLE_RATE, return_tensors="pt",
                                   return_attention_mask=True)
                ids = model.generate(
                    inputs.input_features.to(self.device, dtype=self.dtype),
                    attention_mask=inputs.attention_mask.to(self.device),
                    language="kk", task="transcribe", num_beams=1, do_sample=False,
                    return_timestamps=False, max_new_tokens=128,
                )
                outputs[key] = processor.batch_decode(ids, skip_special_tokens=True)[0].strip()
        return outputs
