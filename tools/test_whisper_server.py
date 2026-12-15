"""Exercise the loopback endpoint without loading models or opening a mic."""

from http.client import HTTPConnection
from threading import Thread
from unittest import TestCase

from whisper_pair import MAX_SECONDS, SAMPLE_RATE, decode_pcm, valid_pcm_size
from whisper_server import server


class Recording(TestCase):
    def test_pcm_size_accepts_only_complete_samples_in_the_recording_window(self):
        minimum = SAMPLE_RATE
        maximum = 2 * SAMPLE_RATE * MAX_SECONDS
        self.assertTrue(valid_pcm_size(minimum))
        self.assertTrue(valid_pcm_size(maximum))
        for size in [minimum - 2, minimum + 1, maximum - 1, maximum + 2]:
            with self.subTest(size=size):
                self.assertFalse(valid_pcm_size(size))
                with self.assertRaises(ValueError):
                    decode_pcm(bytes(size))


class Probe:
    def __init__(self):
        self.calls = 0

    def compare(self, raw):
        self.calls += 1
        return {"length": len(decode_pcm(raw))}


class Endpoint(TestCase):
    def setUp(self):
        self.pair = Probe()
        self.app = server(0, lambda: self.pair)
        self.origin = f"http://127.0.0.1:{self.app.server_port}"
        Thread(target=self.app.serve_forever, daemon=True).start()

    def tearDown(self):
        self.app.shutdown()
        self.app.server_close()

    def send(
        self, raw, origin=None, content="application/octet-stream", headers_only=False
    ):
        connection = HTTPConnection("127.0.0.1", self.app.server_port, timeout=4)
        # Send only headers when the server is expected to reject the request
        # before reading it. Avoid racing a deliberate early socket close.
        try:
            connection.request(
                "POST",
                "/api/whisper",
                None if headers_only else raw,
                headers={
                    "Origin": origin or self.origin,
                    "Content-Type": content,
                    "Content-Length": str(len(raw)),
                },
            )
            result = connection.getresponse()
            result.read()
            return result
        finally:
            connection.close()

    def test_unload_after_idle_and_reload(self):
        self.app.used -= self.app.idle_seconds + 1
        with self.app.lock:
            self.app.service_actions()
            self.assertIs(self.app.pair, self.pair)
        self.app.service_actions()
        self.assertIsNone(self.app.pair)
        self.assertEqual(self.send(bytes([0, 16]) * 12000).status, 200)
        self.assertEqual(self.pair.calls, 1)
        self.assertIs(self.app.pair, self.pair)

    def test_limits(self):
        data = bytes([0, 16]) * 12000
        self.assertEqual(
            self.send(data, "https://unrelated.example", headers_only=True).status, 403
        )
        self.assertEqual(
            self.send(data, content="text/plain", headers_only=True).status, 415
        )
        self.assertEqual(self.send(b"tiny", headers_only=True).status, 400)
        self.assertEqual(self.send(bytes(320002), headers_only=True).status, 400)
        self.assertEqual(self.pair.calls, 0)
        self.assertEqual(self.send(bytes(24000)).status, 400)
        self.app.lock.acquire()
        try:
            self.assertEqual(self.send(data, headers_only=True).status, 409)
        finally:
            self.app.lock.release()
        response = self.send(data)
        self.assertEqual(response.status, 200)
        self.assertEqual(response.headers["Cache-Control"], "no-store")
        self.assertEqual(self.pair.calls, 2)
