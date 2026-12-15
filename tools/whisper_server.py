"""Loopback-only portfolio with a live microphone comparison. No audio files or logs."""

import argparse
import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Lock
from time import monotonic

from whisper_pair import MAX_SECONDS, SAMPLE_RATE, WhisperPair, valid_pcm_size

# Optional local snapshot pair for an offline room. Never serve these files.
CACHE = Path.home() / ".cache" / "soyelshyngys" / "whisper"


class LocalServer(ThreadingHTTPServer):
    """Release the two large models after five minutes without a comparison."""

    idle_seconds = 300

    def __init__(self, port, handler, factory):
        self.lock = Lock()
        self.factory = factory
        self.pair = factory()
        self.used = monotonic()
        super().__init__(("127.0.0.1", port), handler)

    def compare(self, raw):
        # The POST handler holds the lock while reading and comparing.
        try:
            if self.pair is None:
                self.pair = self.factory()
            return self.pair.compare(raw)
        finally:
            self.used = monotonic()

    def service_actions(self):
        if self.pair is None or monotonic() - self.used < self.idle_seconds:
            return
        if not self.lock.acquire(blocking=False):
            return
        try:
            if monotonic() - self.used < self.idle_seconds:
                return
            import gc

            device = getattr(self.pair, "device", None)
            self.pair = None
            gc.collect()
            if device in ("mps", "cuda"):
                import torch

                getattr(torch, device).empty_cache()
        finally:
            self.lock.release()


class Portfolio(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def end_headers(self):
        self.send_header("X-Soyel-Whisper", "dual-16k")
        super().end_headers()

    def answer(self, status, body):
        data = json.dumps(body, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def valid_host(self):
        return self.headers.get("Host") == f"127.0.0.1:{self.server.server_port}"

    def do_GET(self):
        if not self.valid_host():
            return self.send_error(403)
        if self.path == "/api/whisper":
            return self.answer(200, {"sampleRate": SAMPLE_RATE, "seconds": MAX_SECONDS})
        super().do_GET()

    def do_POST(self):
        if self.path != "/api/whisper":
            return self.send_error(404)
        if (
            not self.valid_host()
            or self.headers.get("Origin") != "http://" + self.headers["Host"]
        ):
            return self.send_error(403)
        if self.headers.get("Content-Type") != "application/octet-stream":
            return self.send_error(415)
        try:
            size = int(self.headers.get("Content-Length", ""))
        except ValueError:
            return self.send_error(400)
        if not valid_pcm_size(size):
            return self.answer(
                400, {"error": "Record between half a second and ten seconds."}
            )
        if not self.server.lock.acquire(blocking=False):
            return self.answer(
                409,
                {"error": "Another recording is being compared. Try again shortly."},
            )
        try:
            self.connection.settimeout(15)
            audio = self.rfile.read(size)
            if len(audio) != size:
                return self.send_error(400)
            try:
                result = self.server.compare(audio)
            except ValueError as error:
                return self.answer(400, {"error": str(error)})
            # Keep exception details (which may include audio) out of the logs.
            except Exception as error:  # noqa: BLE001
                print("Inference failed", type(error).__name__, flush=True)
                return self.answer(
                    500, {"error": "Inference failed. Check the local model runtime."}
                )
            return self.answer(200, result)
        finally:
            self.server.lock.release()


def server(port, factory):
    docs = Path(__file__).resolve().parents[1] / "docs"
    handler = partial(Portfolio, directory=str(docs))
    return LocalServer(port, handler, factory)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--models",
        type=Path,
        default=CACHE if CACHE.is_dir() else None,
        help="Folder with base/ and qazaq/ checkpoints",
    )
    parser.add_argument("--port", type=int, default=8440)
    parser.add_argument("--device", choices=["cpu", "cuda", "mps"])
    args = parser.parse_args()
    with server(args.port, partial(WhisperPair, args.models, args.device)) as app:
        print(f"Open http://127.0.0.1:{app.server_port}/#try-whisper", flush=True)
        try:
            app.serve_forever()
        except KeyboardInterrupt:
            pass
