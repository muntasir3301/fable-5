"""Zero-dependency local HTTP bridge for the Python MRI physics engine."""

import base64
import json
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

try:
    from .protocols import get_protocols
    from .simulator import get_anatomy_slice, simulate
    from .tissues import TISSUE_PROPERTIES, get_tissues
    from .volume3d import get_scout_triad
except ImportError:
    from protocols import get_protocols
    from simulator import get_anatomy_slice, simulate
    from tissues import TISSUE_PROPERTIES, get_tissues
    from volume3d import get_scout_triad


def _parse_int(qs: dict[str, list[str]], key: str, default: int) -> int:
    try:
        return int(qs.get(key, [str(default)])[0])
    except ValueError:
        return default


def _parse_float(qs: dict[str, list[str]], key: str, default: float) -> float:
    try:
        return float(qs.get(key, [str(default)])[0])
    except ValueError:
        return default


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

        if parsed.path == "/api/engine/protocols":
            self._send_json(200, {"protocols": get_protocols()})
            return

        if parsed.path not in ("/api/engine/phantom", "/api/engine/simulate", "/api/engine/scouts"):
            self._send_json(404, {"error": "Not found"})
            return

        qs = parse_qs(parsed.query)
        if parsed.path == "/api/engine/scouts":
            anatomy = qs.get("anatomy", ["brain3d"])[0]
            sc_size = max(64, min(256, _parse_int(qs, "size", 128)))
            triad = get_scout_triad(
                anatomy,
                z=_parse_int(qs, "z", -1),
                y=_parse_int(qs, "y", -1),
                x=_parse_int(qs, "x", -1),
                size=sc_size,
            )
            self._send_json(
                200,
                {
                    "anatomy": triad["anatomy"],
                    "source": triad["source"],
                    "size": triad["size"],
                    "shape": triad["shape"],
                    "coords": triad["coords"],
                    "planes": {
                        plane: {
                            "image": base64.b64encode(
                                info["image"].tobytes(order="C")
                            ).decode("ascii"),
                            "box": info["box"],
                        }
                        for plane, info in triad["planes"].items()
                    },
                },
            )
            return
        size = max(64, min(512, _parse_int(qs, "size", 256)))
        req_field = qs.get("field", ["3T"])[0]
        field = req_field if req_field in TISSUE_PROPERTIES else "3T"
        anatomy = qs.get("anatomy", ["brain3d"])[0]
        pathology = qs.get("pathology", ["none"])[0]
        orientation = qs.get("orientation", ["axial"])[0]
        raw_slice = _parse_int(qs, "slice", -1)
        slice_idx = None if raw_slice < 0 else raw_slice

        if parsed.path == "/api/engine/phantom":
            sl = get_anatomy_slice(anatomy, orientation, slice_idx, size, pathology)
            tissues = get_tissues(field)
            self._send_json(
                200,
                {
                    "size": size,
                    "field": field,
                    "anatomy": sl["anatomy"],
                    "pathology": sl["pathology"],
                    "source": sl["source"],
                    "orientation": sl["orientation"],
                    "slice_idx": sl["slice_idx"],
                    "max_slice": sl["max_slice"],
                    "tissues": {str(k): v for k, v in tissues.items()},
                    "labels": base64.b64encode(
                        sl["labels"].tobytes(order="C")
                    ).decode("ascii"),
                },
            )
            return

        res = simulate(
            {
                "anatomy": anatomy,
                "pathology": pathology,
                "orientation": orientation,
                "slice_idx": slice_idx,
                "size": size,
                "field": field,
                "sequence": qs.get("sequence", ["SE"])[0],
                "TR": _parse_float(qs, "TR", 500.0),
                "TE": _parse_float(qs, "TE", 15.0),
                "FA": _parse_float(qs, "FA", 30.0),
                "TI": _parse_float(qs, "TI", 2550.0),
                "etl": _parse_int(qs, "etl", 16),
                "bval": _parse_float(qs, "bval", 1000.0),
                "dwi_mode": qs.get("dwimode", ["dwi"])[0],
                "dixon_mode": qs.get("dixonmode", ["water"])[0],
                "qmri_mode": qs.get("qmrimode", ["t1_map"])[0],
                "gd_dose": _parse_float(qs, "gd", 0.0),
                "fatsat": qs.get("fatsat", ["off"])[0],
                "matrix": _parse_int(qs, "matrix", size),
                "kfilter": qs.get("kfilter", ["none"])[0],
                "kmask": qs.get("kmask", ["full"])[0],
                "accel": _parse_int(qs, "accel", 1),
                "accel_method": qs.get("accel_method", ["SENSE"])[0],
                "pf": qs.get("pf", ["full"])[0],
                "nex": _parse_int(qs, "nex", 1),
                "noise": _parse_float(qs, "noise", 0.0),
                "fov": _parse_int(qs, "fov", 100),
                "motion": _parse_float(qs, "motion", 0.0),
                "b0": _parse_float(qs, "b0", 0.0),
                "chem": qs.get("chem", ["off"])[0],
                "bw": _parse_float(qs, "bw", 32.0),
            }
        )
        p = res["params"]
        self._send_json(
            200,
            {
                "size": p["size"],
                "field": p["field"],
                "anatomy": res["anatomy"],
                "pathology": res["pathology"],
                "source": res["source"],
                "orientation": res["orientation"],
                "slice_idx": res["slice_idx"],
                "max_slice": res["max_slice"],
                "tissues": {str(k): v for k, v in res["tissues"].items()},
                "labels": base64.b64encode(
                    res["labels"].tobytes(order="C")
                ).decode("ascii"),
                "sequence": p["sequence"],
                "TR": p["TR"],
                "TE": p["TE"],
                "FA": p["FA"],
                "TI": p["TI"],
                "etl": p["etl"],
                "bval": p["bval"],
                "dwi_mode": p["dwi_mode"],
                "dixon_mode": p["dixon_mode"],
                "qmri_mode": p["qmri_mode"],
                "gd_dose": p["gd_dose"],
                "fatsat": p["fatsat"],
                "matrix": p["matrix"],
                "kfilter": p["kfilter"],
                "kmask": p["kmask"],
                "accel": p["accel"],
                "accel_method": p["accel_method"],
                "pf": p["pf"],
                "nex": p["nex"],
                "noise": p["noise"],
                "fov": p["fov"],
                "motion": p["motion"],
                "b0": p["b0"],
                "chem": p["chem"],
                "bw": p["bw"],
                "chem_shift_px": res["chem_shift_px"],
                "signal": base64.b64encode(
                    res["signal"].astype("<f4").tobytes(order="C")
                ).decode("ascii"),
                "kspace": base64.b64encode(
                    res["kspace"].astype("<f4").tobytes(order="C")
                ).decode("ascii"),
                "metrics": res["metrics"],
            },
        )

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
