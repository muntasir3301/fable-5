"""Predefined clinical MRI exam protocols for the Fable-5 Protocol Planner."""

from typing import Any

PROTOCOLS: dict[str, dict[str, Any]] = {
    "brain_routine": {
        "label": "Brain — Routine",
        "anatomy": "brain3d",
        "sequences": [
            {"label": "T1 Sagittal", "sequence": "SE", "orientation": "sagittal", "TR": 500, "TE": 15, "matrix": 256, "fov": 100},
            {"label": "T2 Axial", "sequence": "FSE", "orientation": "axial", "TR": 4000, "TE": 100, "etl": 16, "matrix": 256, "fov": 100},
            {"label": "FLAIR Axial", "sequence": "IR", "orientation": "axial", "TR": 9000, "TE": 100, "TI": 2550, "matrix": 256, "fov": 100},
            {"label": "DWI Axial", "sequence": "DWI", "orientation": "axial", "TR": 6000, "TE": 80, "bval": 1000, "dwimode": "dwi", "matrix": 128, "fov": 100},
        ],
    },
    "spine_lumbar": {
        "label": "Lumbar Spine — Routine",
        "anatomy": "spine3d",
        "sequences": [
            {"label": "T1 Sagittal", "sequence": "SE", "orientation": "sagittal", "TR": 550, "TE": 14, "matrix": 256, "fov": 100},
            {"label": "T2 Sagittal", "sequence": "FSE", "orientation": "sagittal", "TR": 3500, "TE": 100, "etl": 16, "matrix": 256, "fov": 100},
            {"label": "STIR Sagittal", "sequence": "IR", "orientation": "sagittal", "TR": 4000, "TE": 40, "TI": 255, "matrix": 256, "fov": 100},
            {"label": "T2 Axial", "sequence": "FSE", "orientation": "axial", "TR": 3500, "TE": 100, "etl": 16, "matrix": 256, "fov": 90},
        ],
    },
    "knee_routine": {
        "label": "Knee — Routine",
        "anatomy": "knee3d",
        "sequences": [
            {"label": "PD Sagittal", "sequence": "FSE", "orientation": "sagittal", "TR": 3000, "TE": 30, "etl": 8, "matrix": 256, "fov": 100},
            {"label": "PD FatSat Sagittal", "sequence": "FSE", "orientation": "sagittal", "TR": 3000, "TE": 30, "etl": 8, "fatsat": "on", "matrix": 256, "fov": 100},
            {"label": "T1 Coronal", "sequence": "SE", "orientation": "coronal", "TR": 550, "TE": 14, "matrix": 256, "fov": 100},
            {"label": "STIR Coronal", "sequence": "IR", "orientation": "coronal", "TR": 4000, "TE": 40, "TI": 255, "matrix": 256, "fov": 100},
        ],
    },
    "abdomen_routine": {
        "label": "Abdomen — Routine",
        "anatomy": "abdomen3d",
        "sequences": [
            {"label": "T1 In-Phase Axial", "sequence": "DIXON", "orientation": "axial", "TR": 100, "TE": 5, "FA": 30, "dixonmode": "in_phase", "matrix": 256, "fov": 100},
            {"label": "T1 Opposed-Phase Axial", "sequence": "DIXON", "orientation": "axial", "TR": 100, "TE": 5, "FA": 30, "dixonmode": "opposed_phase", "matrix": 256, "fov": 100},
            {"label": "Dixon Water Axial", "sequence": "DIXON", "orientation": "axial", "TR": 100, "TE": 5, "FA": 30, "dixonmode": "water", "matrix": 256, "fov": 100},
            {"label": "T2 FSE Axial", "sequence": "FSE", "orientation": "axial", "TR": 3500, "TE": 90, "etl": 16, "fatsat": "on", "matrix": 256, "fov": 100},
        ],
    },
}


def get_protocols() -> dict[str, dict[str, Any]]:
    """Return all predefined exam protocols."""
    return PROTOCOLS


if __name__ == "__main__":
    valid_anatomies = {"brain3d", "spine3d", "knee3d", "abdomen3d"}
    for key, proto in get_protocols().items():
        assert proto["anatomy"] in valid_anatomies
        assert len(proto["sequences"]) > 0
        print(f"{key}: {proto['label']} ({len(proto['sequences'])} sequences)")
