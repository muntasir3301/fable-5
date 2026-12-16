"""Tissue label names and relaxation properties at 1.5T and 3T."""

TISSUE_NAMES: dict[int, str] = {
    0: "Background",
    1: "CSF",
    2: "Gray Matter",
    3: "White Matter",
    4: "Fat / Scalp",
}

TISSUE_PROPERTIES: dict[str, dict[int, dict[str, float]]] = {
    "1.5T": {
        0: {"T1": 1.0, "T2": 1.0, "T2_star": 1.0, "PD": 0.0},
        1: {"T1": 4000.0, "T2": 2000.0, "T2_star": 1500.0, "PD": 1.0},
        2: {"T1": 1000.0, "T2": 95.0, "T2_star": 65.0, "PD": 0.80},
        3: {"T1": 650.0, "T2": 75.0, "T2_star": 55.0, "PD": 0.65},
        4: {"T1": 290.0, "T2": 60.0, "T2_star": 40.0, "PD": 0.95},
    },
    "3T": {
        0: {"T1": 1.0, "T2": 1.0, "T2_star": 1.0, "PD": 0.0},
        1: {"T1": 4500.0, "T2": 2200.0, "T2_star": 1500.0, "PD": 1.0},
        2: {"T1": 1330.0, "T2": 100.0, "T2_star": 50.0, "PD": 0.80},
        3: {"T1": 830.0, "T2": 80.0, "T2_star": 45.0, "PD": 0.65},
        4: {"T1": 370.0, "T2": 60.0, "T2_star": 35.0, "PD": 0.95},
    },
}


def get_tissues(field: str = "3T") -> dict[int, dict[str, float | str]]:
    """Return tissue properties combined with names for the requested field strength."""
    props = TISSUE_PROPERTIES.get(field, TISSUE_PROPERTIES["3T"])
    return {
        label: {"name": TISSUE_NAMES[label], **vals}
        for label, vals in props.items()
    }
