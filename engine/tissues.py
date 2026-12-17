"""Tissue label names and relaxation properties at 1.5T and 3T."""

TISSUE_NAMES: dict[int, str] = {
    0: "Background",
    1: "CSF",
    2: "Gray Matter",
    3: "White Matter",
    4: "Fat / Scalp",
    5: "Bone (Skull)",
    6: "Muscle",
    11: "Blood",
    14: "Bone Marrow",
    15: "Dura / Fibrous",
    23: "MS Lesion",
    24: "Acute Infarct",
    25: "Microhaemorrhage",
    26: "Enhancing Tumour",
}

TISSUE_PROPERTIES: dict[str, dict[int, dict[str, float]]] = {
    "1.5T": {
        0: {"T1": 1.0, "T2": 1.0, "T2_star": 1.0, "PD": 0.0},
        1: {"T1": 4000.0, "T2": 2000.0, "T2_star": 1500.0, "PD": 1.0},
        2: {"T1": 1000.0, "T2": 95.0, "T2_star": 65.0, "PD": 0.80},
        3: {"T1": 650.0, "T2": 75.0, "T2_star": 55.0, "PD": 0.65},
        4: {"T1": 290.0, "T2": 60.0, "T2_star": 40.0, "PD": 0.95},
        5: {"T1": 220.0, "T2": 4.0, "T2_star": 3.0, "PD": 0.10},
        6: {"T1": 870.0, "T2": 47.0, "T2_star": 39.0, "PD": 0.75},
        11: {"T1": 1441.0, "T2": 290.0, "T2_star": 211.0, "PD": 0.95},
        14: {"T1": 288.0, "T2": 62.0, "T2_star": 51.0, "PD": 0.92},
        15: {"T1": 1024.0, "T2": 30.0, "T2_star": 26.0, "PD": 0.72},
        23: {"T1": 1100.0, "T2": 150.0, "T2_star": 110.0, "PD": 0.82},
        24: {"T1": 1100.0, "T2": 95.0, "T2_star": 70.0, "PD": 0.80},
        25: {"T1": 900.0, "T2": 46.0, "T2_star": 12.0, "PD": 0.70},
        26: {"T1": 1300.0, "T2": 100.0, "T2_star": 80.0, "PD": 0.85},
    },
    "3T": {
        0: {"T1": 1.0, "T2": 1.0, "T2_star": 1.0, "PD": 0.0},
        1: {"T1": 4500.0, "T2": 2200.0, "T2_star": 1500.0, "PD": 1.0},
        2: {"T1": 1330.0, "T2": 100.0, "T2_star": 50.0, "PD": 0.80},
        3: {"T1": 830.0, "T2": 80.0, "T2_star": 45.0, "PD": 0.65},
        4: {"T1": 370.0, "T2": 60.0, "T2_star": 35.0, "PD": 0.95},
        5: {"T1": 250.0, "T2": 3.0, "T2_star": 2.0, "PD": 0.10},
        6: {"T1": 898.0, "T2": 29.0, "T2_star": 24.0, "PD": 0.75},
        11: {"T1": 1900.0, "T2": 275.0, "T2_star": 200.0, "PD": 0.95},
        14: {"T1": 586.0, "T2": 49.0, "T2_star": 40.0, "PD": 0.92},
        15: {"T1": 1100.0, "T2": 28.0, "T2_star": 24.0, "PD": 0.72},
        23: {"T1": 1350.0, "T2": 180.0, "T2_star": 120.0, "PD": 0.82},
        24: {"T1": 1300.0, "T2": 110.0, "T2_star": 80.0, "PD": 0.80},
        25: {"T1": 1000.0, "T2": 40.0, "T2_star": 8.0, "PD": 0.70},
        26: {"T1": 1600.0, "T2": 120.0, "T2_star": 90.0, "PD": 0.85},
    },
}


TISSUE_ADC: dict[int, float] = {
    0: 0.0,
    1: 3.0,
    2: 0.8,
    3: 0.7,
    4: 0.05,
    5: 0.0,
    6: 1.0,
    11: 3.0,
    14: 0.4,
    15: 1.6,
    23: 0.95,
    24: 0.25,
    25: 0.60,
    26: 1.25,
}


def get_tissues(field: str = "3T") -> dict[int, dict[str, float | str]]:
    """Return tissue properties combined with names and ADC for the requested field."""
    props = TISSUE_PROPERTIES.get(field, TISSUE_PROPERTIES["3T"])
    return {
        label: {
            "name": TISSUE_NAMES[label],
            "ADC": TISSUE_ADC.get(label, 0.0),
            **vals,
        }
        for label, vals in props.items()
    }
