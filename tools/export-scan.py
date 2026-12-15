"""Aggregate the external grade-patch-control predictions for the browser.

Run locally with Python 3.10+ from the portfolio root, e.g.
python3 tools/export-scan.py /path/to/outputs/grade-patch-control > docs/scan-data.js
No external packages. The source folder must stay outside the served directory.
"""

import argparse
import csv
import json
from math import isclose
from pathlib import Path

VIEWS = ("full_mri", "full_mri_patches", "tumor_crop")
SEEDS = (42, 43, 44)


def read_csv(path):
    with path.open(newline="", encoding="utf-8") as stream:
        yield from csv.DictReader(stream)


def aggregate(rows, published, view, seed):
    high = [score for (label, score) in rows.values() if label == "HGG"]
    low = [score for (label, score) in rows.values() if label == "LGG"]
    if len(high) != 100 or len(low) != 99:
        raise ValueError("Unexpected external cohort size")
    # Compare every HGG/LGG pair. Identical scores receive half credit.
    area = sum((a > b) + 0.5 * (a == b) for a in high for b in low) / (
        len(high) * len(low)
    )
    if not isclose(area, float(published[seed][view + "_roc_auc_hgg"]), abs_tol=1e-9):
        raise ValueError("AUROC disagrees with the external evaluation")
    # Each entry is [true positives, false positives] at step / 100.
    counts = [
        [sum(x >= step / 100 for x in group) for group in (high, low)]
        for step in range(101)
    ]
    return {"auc": round(area, 8), "counts": counts}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    folder = parser.parse_args().folder
    runs = {(seed, view): {} for seed in SEEDS for view in VIEWS}
    labels = {}
    for row in read_csv(folder / "per_patient.csv"):
        group = runs[int(row["seed"]), row["view"]]
        key = row["patient_id"]
        label = row["grade"]
        score = float(row["hgg_score"])
        if label not in ("LGG", "HGG") or not 0 <= score <= 1:
            raise ValueError("Invalid prediction")
        if not key or key in group or labels.setdefault(key, label) != label:
            raise ValueError("Duplicate case or inconsistent label")
        group[key] = (label, score)
    if len(labels) != 199 or any(
        group.keys() != labels.keys() for group in runs.values()
    ):
        raise ValueError("External cohort mismatch")
    summary = {int(row["seed"]): row for row in read_csv(folder / "comparison.csv")}
    results = {
        seed: [aggregate(runs[seed, view], summary, view, seed) for view in VIEWS]
        for seed in SEEDS
    }
    # Only numbers and fixed field names leave this script.
    print("// UCSF-PDGM external evaluation of three BraTS-trained input variants.")
    print("// By seed, in order full MRI, patches, tumour crop. Each pair contains")
    print("// [true positives, false positives] at score >= index / 100 across 100")
    print("// grade 4 and 99 grade 2–3 cases. AUROC uses all unrounded scores.")
    print("export const runs={")
    for seed, models in results.items():
        print(f" {seed}:[")
        for model in models:
            print("  " + json.dumps(model, separators=(",", ":")) + ",")
        print(" ],")
    print("}")


if __name__ == "__main__":
    main()
