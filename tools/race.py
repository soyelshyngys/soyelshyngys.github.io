"""Reduce three private Garmin tracks to a local, position-relative replay.

Usage: python3 tools/race.py <swim.gpx> <bike.gpx> <run.gpx>
The recordings may be passed in any order. Keep originals outside docs.
"""

import sys
import xml.etree.ElementTree as ET
from bisect import bisect_right
from datetime import datetime
from json import dumps
from math import isfinite
from pathlib import Path

from track_geometry import distance, local_metres

# Track type, grid in metres, time step in seconds and distance precision.
LEGS = {
    "open_water_swimming": ("swim", 3, 8, 5),
    "cycling": ("bike", 20, 12, 10),
    "running": ("run", 8, 10, 10),
}
GAP = 15


def read(file):
    root = ET.parse(file).getroot()
    tracks = root.findall("{*}trk")
    if len(tracks) != 1:
        raise ValueError("Expected one activity per file")
    trk = tracks[0]
    leg, grid, step, precision = LEGS[trk.findtext("{*}type")]
    points = trk.findall("{*}trkseg/{*}trkpt")
    if len(points) < 2:
        raise ValueError("Incomplete track")
    # Drop all device metadata and extensions. Use one local tangent plane
    # per discipline. No geographic origin or absolute timestamps are saved.
    origin = (float(points[0].attrib["lat"]), float(points[0].attrib["lon"]))
    previous = origin
    start = datetime.fromisoformat(points[0].findtext("{*}time"))
    rows, elapsed, stops = [], [], {0}
    metres = 0
    for p in points:
        time = datetime.fromisoformat(p.findtext("{*}time"))
        second = round((time - start).total_seconds())
        position = (float(p.attrib["lat"]), float(p.attrib["lon"]))
        x, y = local_metres(position, origin)
        elevation = None if leg == "swim" else float(p.findtext("{*}ele"))
        if not all(isfinite(v) for v in [x, y, elevation or 0]):
            raise ValueError("Bad coordinate")
        if elapsed:
            if second <= elapsed[-1]:
                raise ValueError("Non-increasing time")
            if second - elapsed[-1] > GAP:
                stops.update([second, elapsed[-1]])
            metres += distance(previous, position)
        previous = position
        rows.append((x, y, metres, elevation))
        elapsed.append(second)
    stops.add(elapsed[-1])
    samples = resample(rows, elapsed, stops, grid, step, precision)
    return start, {"id": leg, "points": samples}


def resample(rows, elapsed, stops, grid, step, precision):
    """Preserve both ends of each dropout. The viewer dashes the gap between them."""
    samples = []
    for second in sorted(set(range(0, elapsed[-1], step)) | stops):
        left = bisect_right(elapsed, second) - 1
        right = min(left + 1, len(rows) - 1)
        span = elapsed[right] - elapsed[left]
        if second != elapsed[left] and span > GAP:
            continue
        fraction = (second - elapsed[left]) / span if span else 0
        a, b = rows[left], rows[right]
        x, y, metres = [u + fraction * (v - u) for u, v in zip(a[:3], b[:3])]
        height = None if a[3] is None else round(a[3] + fraction * (b[3] - a[3]))
        samples.append(
            [
                second,
                round(x / grid) * grid,
                round(y / grid) * grid,
                round(metres / precision) * precision,
                height,
            ]
        )
    return samples


def bundle(paths):
    legs = sorted((read(path) for path in paths), key=lambda pair: pair[0])
    if [item["id"] for _, item in legs] != ["swim", "bike", "run"]:
        raise ValueError("Expected swim, bike and run in order")
    end = -1
    for start, leg in legs:
        seconds = round((start - legs[0][0]).total_seconds())
        if seconds <= end or seconds - end > 3600:
            raise ValueError("Unexpected overlap or gap between legs")
        leg["offset"] = seconds
        end = seconds + leg["points"][-1][0]
    return [item for _, item in legs]


if __name__ == "__main__":
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    output = Path(__file__).resolve().parents[1] / "docs" / "egypt.js"
    legs = bundle(sys.argv[1:])
    data = dumps(legs, separators=(",", ":"), allow_nan=False).replace("],[", "],\n[")
    output.write_text(
        "// Generated with tools/race.py. Seconds, east, north, GPS metres, elevation.\n"
        "export const tracks=" + data + "\n"
    )
    for leg in legs:
        print(leg["id"], len(leg["points"]), "samples", leg["points"][-1][0], "seconds")
    print(output.stat().st_size, "bytes")
