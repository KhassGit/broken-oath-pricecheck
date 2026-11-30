"""Exercise the capture handshake without registering shortcuts or touching the game."""

import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scanner"))
import service


class CaptureHandshake(unittest.TestCase):
    def test_waits_for_matching_ack_before_each_capture(self):
        requests = []
        calls = []

        def emit(kind, **fields):
            if kind == "prepare-capture":
                requests.append(fields["id"])
                for event in [
                    ("capture", None),
                    ("command", {"type": "capture-ready", "id": -1}),
                    ("command", {"type": "capture-ready", "id": fields["id"]}),
                ]:
                    service.queue_in.put(event)

        def capture():
            calls.append(len(requests))
            service.queue_in.put(("capture" if len(calls) == 1 else "exit", None))

        service.queue_in.put(("capture", None))
        with (
            patch.object(service.threading.Thread, "start"),
            patch.object(service, "last_check", service.time.monotonic()),
            patch.object(service, "load_catalog"),
            patch.object(service, "emit", emit),
            patch.object(service, "capture", capture),
            patch.object(sys, "argv", ["scanner"]),
        ):
            service.main()
        self.assertEqual(calls, [1, 2])
        self.assertEqual(len(set(requests)), 2)


if __name__ == "__main__":
    unittest.main()
