"""Unified MRI simulation orchestrator tying anatomy, signal, k-space, and artifacts together."""

from typing import Any

import numpy as np

try:
    from .artifacts import add_chemical_shift_artifact, chemical_shift_pixels
    from .b0 import apply_bssfp_banding, apply_susceptibility_dropout, generate_b0_map
    from .contrast import apply_fat_sat, apply_gadolinium, paint_pathology_2d, paint_pathology_3d
    from .dixon import DIXON_MODES, simulate_dixon
    from .kspace import PF_FRACTIONS, accel_g_factor, crop_fov_labels, simulate_kspace
    from .metrics import calculate_metrics
    from .phantom import create_brain_phantom
    from .qmri import QMRI_MODES, simulate_qmri
    from .signal import simulate_signal
    from .tissues import TISSUE_PROPERTIES, get_tissues
    from .volume3d import get_slice, load_region_volume
except ImportError:
    from artifacts import add_chemical_shift_artifact, chemical_shift_pixels
    from b0 import apply_bssfp_banding, apply_susceptibility_dropout, generate_b0_map
    from contrast import apply_fat_sat, apply_gadolinium, paint_pathology_2d, paint_pathology_3d
    from dixon import DIXON_MODES, simulate_dixon
    from kspace import PF_FRACTIONS, accel_g_factor, crop_fov_labels, simulate_kspace
    from metrics import calculate_metrics
    from phantom import create_brain_phantom
    from qmri import QMRI_MODES, simulate_qmri
    from signal import simulate_signal
    from tissues import TISSUE_PROPERTIES, get_tissues
    from volume3d import get_slice, load_region_volume

VALID_ANATOMIES = ("brain3d", "spine3d", "knee3d", "abdomen3d", "phantom2d")
_PATHOLOGY_CACHE: dict[str, np.ndarray] = {}

DEFAULT_PARAMS: dict[str, Any] = {
    "anatomy": "brain3d",
    "pathology": "none",
    "orientation": "axial",
    "slice_idx": None,
    "size": 256,
    "field": "3T",
    "sequence": "SE",
    "TR": 500.0,
    "TE": 15.0,
    "FA": 30.0,
    "TI": 2550.0,
    "etl": 16,
    "bval": 1000.0,
    "dwi_mode": "dwi",
    "dixon_mode": "water",
    "qmri_mode": "t1_map",
    "gd_dose": 0.0,
    "fatsat": "off",
    "matrix": 256,
    "kfilter": "none",
    "kmask": "full",
    "accel": 1,
    "accel_method": "SENSE",
    "pf": "full",
    "nex": 1,
    "noise": 0.0,
    "fov": 100,
    "motion": 0.0,
    "b0": 0.0,
    "chem": "off",
    "bw": 32.0,
    "seed": None,
}


def normalize_params(params: dict[str, Any] | None = None) -> dict[str, Any]:
    """Merge user overrides with defaults and clamp all values to safe physical bounds."""
    p = dict(DEFAULT_PARAMS)
    if params:
        p.update(params)

    size = max(64, min(512, int(p["size"])))
    raw_slice = p["slice_idx"]
    slice_idx = None if raw_slice is None or int(raw_slice) < 0 else int(raw_slice)

    anatomy = p["anatomy"] if p["anatomy"] in VALID_ANATOMIES else "brain3d"
    pathology = p["pathology"] if p["pathology"] in ("none", "ms", "stroke", "tumor", "hemorrhage") else "none"
    if anatomy not in ("brain3d", "phantom2d"):
        pathology = "none"

    return {
        "anatomy": anatomy,
        "pathology": pathology,
        "orientation": p["orientation"] if p["orientation"] in ("axial", "coronal", "sagittal") else "axial",
        "slice_idx": slice_idx,
        "size": size,
        "field": p["field"] if p["field"] in TISSUE_PROPERTIES else "3T",
        "sequence": p["sequence"] if p["sequence"] in ("SE", "GRE", "IR", "FSE", "BSSFP", "DWI", "DIXON", "QMRI") else "SE",
        "TR": max(4.0, min(12000.0, float(p["TR"]))),
        "TE": max(1.0, min(500.0, float(p["TE"]))),
        "FA": max(1.0, min(180.0, float(p["FA"]))),
        "TI": max(10.0, min(5000.0, float(p["TI"]))),
        "etl": max(1, min(32, int(p["etl"]))),
        "bval": max(0.0, min(2000.0, float(p["bval"]))),
        "dwi_mode": p["dwi_mode"] if p["dwi_mode"] in ("dwi", "adc") else "dwi",
        "dixon_mode": p["dixon_mode"] if p["dixon_mode"] in DIXON_MODES else "water",
        "qmri_mode": p["qmri_mode"] if p["qmri_mode"] in QMRI_MODES else "t1_map",
        "gd_dose": max(0.0, min(0.3, float(p["gd_dose"]))),
        "fatsat": p["fatsat"] if p["fatsat"] in ("on", "off") else "off",
        "matrix": max(32, min(size, int(p["matrix"]))),
        "kfilter": p["kfilter"] if p["kfilter"] in ("none", "hamming") else "none",
        "kmask": p["kmask"] if p["kmask"] in ("full", "center", "outer") else "full",
        "accel": max(1, min(4, int(p["accel"]))),
        "accel_method": p["accel_method"] if p["accel_method"] in ("SENSE", "GRAPPA") else "SENSE",
        "pf": p["pf"] if p["pf"] in PF_FRACTIONS else "full",
        "nex": max(1, min(8, int(p["nex"]))),
        "noise": max(0.0, min(30.0, float(p["noise"]))),
        "fov": max(50, min(100, int(p["fov"]))),
        "motion": max(0.0, min(5.0, float(p["motion"]))),
        "b0": max(0.0, min(3.0, float(p["b0"]))),
        "chem": p["chem"] if p["chem"] in ("on", "off") else "off",
        "bw": max(8.0, min(125.0, float(p["bw"]))),
        "seed": None if p["seed"] is None else int(p["seed"]),
    }


def get_anatomy_slice(
    anatomy: str = "brain3d",
    orientation: str = "axial",
    slice_idx: int | None = None,
    size: int = 256,
    pathology: str = "none",
) -> dict[str, Any]:
    """Return a 2D integer tissue label slice and its anatomical metadata."""
    size = max(64, min(512, int(size)))
    if anatomy not in VALID_ANATOMIES:
        anatomy = "brain3d"
    if pathology not in ("none", "ms", "stroke", "tumor", "hemorrhage") or anatomy not in ("brain3d", "phantom2d"):
        pathology = "none"

    if anatomy == "phantom2d":
        labels = create_brain_phantom(size)
        if pathology != "none":
            labels = paint_pathology_2d(labels, pathology)
        return {
            "labels": labels,
            "anatomy": "phantom2d",
            "pathology": pathology,
            "source": "2D Synthetic",
            "orientation": "axial",
            "slice_idx": 0,
            "max_slice": 0,
        }

    vol, source = load_region_volume(anatomy)
    if anatomy == "brain3d" and pathology != "none":
        if pathology not in _PATHOLOGY_CACHE:
            _PATHOLOGY_CACHE[pathology] = paint_pathology_3d(vol, pathology)
        vol = _PATHOLOGY_CACHE[pathology]

    if orientation not in ("axial", "coronal", "sagittal"):
        orientation = "axial"
    labels, idx, max_idx = get_slice(vol, orientation, slice_idx, size)
    return {
        "labels": labels,
        "anatomy": anatomy,
        "pathology": pathology,
        "source": source,
        "orientation": orientation,
        "slice_idx": idx,
        "max_slice": max_idx,
    }


def simulate(params: dict[str, Any] | None = None) -> dict[str, Any]:
    """Run the full MRI physics pipeline from anatomy slice to reconstructed image."""
    p = normalize_params(params)
    slice_info = get_anatomy_slice(
        anatomy=p["anatomy"],
        orientation=p["orientation"],
        slice_idx=p["slice_idx"],
        size=p["size"],
        pathology=p["pathology"],
    )
    labels = slice_info["labels"]
    tissues = apply_gadolinium(get_tissues(p["field"]), p["gd_dose"])

    if p["sequence"] == "DIXON":
        image = simulate_dixon(
            labels, tissues, TR=p["TR"], TE=p["TE"], FA=p["FA"], mode=p["dixon_mode"]
        )
    elif p["sequence"] == "QMRI":
        image = simulate_qmri(
            labels, tissues, mode=p["qmri_mode"], noise_level=p["noise"], seed=p["seed"]
        )
    else:
        image = simulate_signal(
            labels,
            sequence=p["sequence"],
            field=p["field"],
            TR=p["TR"],
            TE=p["TE"],
            FA=p["FA"],
            TI=p["TI"],
            etl=p["etl"],
            bval=p["bval"],
            dwi_mode=p["dwi_mode"],
            tissues=tissues,
        )

    is_qmri = p["sequence"] == "QMRI"
    is_dixon = p["sequence"] == "DIXON"
    if (
        p["fatsat"] == "on"
        and not is_qmri
        and not is_dixon
        and not (p["sequence"] == "DWI" and p["dwi_mode"] == "adc")
    ):
        image = apply_fat_sat(image, labels)
    if p["b0"] > 0.0 and p["sequence"] in ("GRE", "BSSFP"):
        b0_hz = generate_b0_map(labels, field=p["field"], strength=p["b0"])
        if p["sequence"] == "GRE":
            image = apply_susceptibility_dropout(image, b0_hz, p["TE"])
        else:
            image = apply_bssfp_banding(image, b0_hz, labels, tissues, p["TR"])
    if p["chem"] == "on" and not is_qmri:
        image = add_chemical_shift_artifact(
            image, labels, field=p["field"], bandwidth_khz=p["bw"]
        )

    fse_blur = (p["etl"] - 1) * 0.035 if p["sequence"] == "FSE" else 0.0
    recon, k_vis = simulate_kspace(
        image,
        matrix_size=p["matrix"],
        filter_type=p["kfilter"],
        mask_mode=p["kmask"],
        noise_level=0.0 if is_qmri else p["noise"],
        nex=p["nex"],
        fov_pct=p["fov"],
        motion=p["motion"],
        fse_blur=fse_blur,
        accel=p["accel"],
        accel_method=p["accel_method"],
        pf=p["pf"],
        seed=p["seed"],
    )
    view_labels = crop_fov_labels(labels, p["fov"])
    eff_etl = p["etl"] if p["sequence"] == "FSE" else 1
    pf_frac = PF_FRACTIONS[p["pf"]]
    g_val = accel_g_factor(p["accel"], p["accel_method"])
    metrics = calculate_metrics(
        recon,
        view_labels,
        p["TR"],
        phase_encodes=p["matrix"],
        NEX=p["nex"],
        etl=eff_etl,
        accel=p["accel"],
        g_factor=g_val,
        pf_frac=pf_frac,
    )
    if is_qmri:
        metrics["rel_snr"] = round(metrics["rel_snr"] / 1000.0, 1)
    chem_shift_px = (
        round(chemical_shift_pixels(p["field"], p["bw"], p["size"]), 1)
        if p["chem"] == "on"
        else 0.0
    )

    return {
        "signal": recon,
        "kspace": k_vis,
        "labels": view_labels,
        "tissues": tissues,
        "metrics": metrics,
        "params": p,
        "anatomy": slice_info["anatomy"],
        "pathology": slice_info["pathology"],
        "source": slice_info["source"],
        "orientation": slice_info["orientation"],
        "slice_idx": slice_info["slice_idx"],
        "max_slice": slice_info["max_slice"],
        "chem_shift_px": chem_shift_px,
    }


if __name__ == "__main__":
    for orient in ("axial", "coronal", "sagittal"):
        res = simulate({"anatomy": "brain3d", "orientation": orient})
        assert res["signal"].shape == (256, 256)
        assert res["kspace"].shape == (256, 256)
        assert not np.isnan(res["signal"]).any()
        print(
            f"brain3d {orient}: slice={res['slice_idx']}/{res['max_slice']}, "
            f"WM={res['metrics']['wm']}, SNR={res['metrics']['rel_snr']}"
        )

    res_2d = simulate({"anatomy": "phantom2d", "sequence": "IR", "TR": 9000, "TE": 100, "TI": 2550})
    assert res_2d["signal"].shape == (256, 256)
    print(f"phantom2d FLAIR: WM={res_2d['metrics']['wm']}, CSF={res_2d['metrics']['csf']}")

    for label, extra in [
        ("FSE", {"sequence": "FSE", "TR": 4000, "TE": 100, "etl": 16}),
        ("BSSFP", {"sequence": "BSSFP", "TR": 10, "TE": 5, "FA": 45}),
        ("DWI", {"sequence": "DWI", "TR": 6000, "TE": 80, "bval": 1000, "dwi_mode": "dwi"}),
        ("ADC", {"sequence": "DWI", "TR": 6000, "TE": 80, "bval": 1000, "dwi_mode": "adc"}),
        ("Tumour+Gd", {"pathology": "tumor", "sequence": "SE", "TR": 500, "TE": 15, "gd_dose": 0.2}),
        ("MS+FLAIR", {"pathology": "ms", "sequence": "IR", "TR": 9000, "TE": 100, "TI": 2550}),
        ("FatSat", {"sequence": "SE", "TR": 500, "TE": 15, "fatsat": "on"}),
        ("Spine", {"anatomy": "spine3d", "orientation": "sagittal", "sequence": "SE", "TR": 4000, "TE": 100}),
        ("Knee", {"anatomy": "knee3d", "orientation": "sagittal", "sequence": "SE", "TR": 3000, "TE": 35}),
        ("Abdomen", {"anatomy": "abdomen3d", "orientation": "axial", "sequence": "SE", "TR": 500, "TE": 15}),
    ]:
        r = simulate(extra)
        assert not np.isnan(r["signal"]).any()
        assert r["metrics"]["rel_snr"] > 0.0
        print(f"{label}: SNR={r['metrics']['rel_snr']}, contrast={r['metrics']['wm_gm_contrast']}, time={r['metrics']['scan_time_sec']}s")
