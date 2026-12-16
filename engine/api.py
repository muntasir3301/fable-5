"""Zero-dependency local HTTP bridge for the Python MRI physics engine."""

import base64
import json
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

try:
    from .kspace import crop_fov_labels, simulate_kspace
    from .metrics import calculate_metrics
    from .phantom import create_brain_phantom
    from .signal import simulate_signal
    from .tissues import TISSUE_PROPERTIES, get_tissues
except ImportError:
    from kspace import crop_fov_labels, simulate_kspace
    from metrics import calculate_metrics
    from phantom import create_brain_phantom
    from signal import simulate_signal
    from tissues import TISSUE_PROPERTIES, get_tissues


class EngineHandler(BaseHTTPRequestHandler):
    """Handle JSON + binary-base64 requests from the Fable-5 client."""

    def _send_json(self, status: int, data: dict) -> None:
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path == "/api/engine/health":
            self._send_json(200, {"status": "ok", "engine": "fable-5-python"})
            return

        if parsed.path in ("/api/engine/phantom", "/api/engine/simulate"):
            qs = parse_qs(parsed.query)
            try:
                raw_size = int(qs.get("size", ["256"])[0])
            except ValueError:
                raw_size = 256
            size = max(64, min(512, raw_size))
            req_field = qs.get("field", ["3T"])[0]
            field = req_field if req_field in TISSUE_PROPERTIES else "3T"

            labels = create_brain_phantom(size)
            tissues = get_tissues(field)
            payload = {
                "size": size,
                "field": field,
                "tissues": {str(k): v for k, v in tissues.items()},
                "labels": base64.b64encode(labels.tobytes(order="C")).decode("ascii"),
            }

            if parsed.path == "/api/engine/simulate":
                seq = qs.get("sequence", ["SE"])[0]
                if seq not in ("SE", "GRE", "IR"):
                    seq = "SE"
                try:
                    tr = float(qs.get("TR", ["500"])[0])
                except ValueError:
                    tr = 500.0
                try:
                    te = float(qs.get("TE", ["15"])[0])
                except ValueError:
                    te = 15.0
                try:
                    fa = float(qs.get("FA", ["30"])[0])
                except ValueError:
                    fa = 30.0
                try:
                    ti = float(qs.get("TI", ["2550"])[0])
                except ValueError:
                    ti = 2550.0
                try:
                    matrix = int(qs.get("matrix", [str(size)])[0])
                except ValueError:
                    matrix = size
                kfilter = qs.get("kfilter", ["none"])[0]
                if kfilter not in ("none", "hamming"):
                    kfilter = "none"
                kmask = qs.get("kmask", ["full"])[0]
                if kmask not in ("full", "center", "outer"):
                    kmask = "full"
                try:
                    nex = int(qs.get("nex", ["1"])[0])
                except ValueError:
                    nex = 1
                try:
                    noise = float(qs.get("noise", ["0"])[0])
                except ValueError:
                    noise = 0.0
                try:
                    fov = int(qs.get("fov", ["100"])[0])
                except ValueError:
                    fov = 100

                tr = max(10.0, min(12000.0, tr))
                te = max(1.0, min(500.0, te))
                fa = max(1.0, min(180.0, fa))
                ti = max(10.0, min(5000.0, ti))
                matrix = max(32, min(size, matrix))
                nex = max(1, min(8, nex))
                noise = max(0.0, min(30.0, noise))
                fov = max(50, min(100, fov))

                image = simulate_signal(
                    labels, sequence=seq, field=field, TR=tr, TE=te, FA=fa, TI=ti
                )
                recon, k_vis = simulate_kspace(
                    image,
                    matrix_size=matrix,
                    filter_type=kfilter,
                    mask_mode=kmask,
                    noise_level=noise,
                    nex=nex,
                    fov_pct=fov,
                )
                view_labels = crop_fov_labels(labels, fov)
                payload["labels"] = base64.b64encode(
                    view_labels.tobytes(order="C")
                ).decode("ascii")
                payload["sequence"] = seq
                payload["TR"] = tr
                payload["TE"] = te
                payload["FA"] = fa
                payload["TI"] = ti
                payload["matrix"] = matrix
                payload["kfilter"] = kfilter
                payload["kmask"] = kmask
                payload["nex"] = nex
                payload["noise"] = noise
                payload["fov"] = fov
                payload["signal"] = base64.b64encode(
                    recon.astype("<f4").tobytes(order="C")
                ).decode("ascii")
                payload["kspace"] = base64.b64encode(
                    k_vis.astype("<f4").tobytes(order="C")
                ).decode("ascii")
                payload["metrics"] = calculate_metrics(
                    recon, view_labels, tr, phase_encodes=matrix, NEX=nex
                )

            self._send_json(200, payload)
            return

        self._send_json(404, {"error": "Not found"})

    def log_message(self, format: str, *args: object) -> None:
        return


def create_server(host: str = "127.0.0.1", port: int = 8000) -> ThreadingHTTPServer:
    """Create the HTTP server instance (useful for both CLI and tests)."""
    return ThreadingHTTPServer((host, port), EngineHandler)


if __name__ == "__main__":
    port = int(os.environ.get("ENGINE_PORT", "8000"))
    server = create_server("127.0.0.1", port)
    print(f"Fable-5 Python MRI engine running at http://127.0.0.1:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        server.server_close()
