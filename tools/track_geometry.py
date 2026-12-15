"""Short-distance geometry shared by the triathlon and ultramarathon exports."""

from math import cos, hypot, radians

METRES_PER_DEGREE = 111_195


def local_metres(point, origin):
    """Project a GPX point onto a local east/north grid at the start latitude."""
    lat, lon = point[:2]
    start_lat, start_lon = origin[:2]
    east = (lon - start_lon) * METRES_PER_DEGREE * cos(radians(start_lat))
    north = (lat - start_lat) * METRES_PER_DEGREE
    return east, north


def distance(a, b):
    """Measure a single step using the midpoint latitude for longitude scaling."""
    lat1, lon1 = a[:2]
    lat2, lon2 = b[:2]
    scale = cos(radians((lat1 + lat2) / 2))
    return METRES_PER_DEGREE * hypot(lat2 - lat1, (lon2 - lon1) * scale)
