"""Prepare the distance-only run. Usage: python3 tools/ultra.py <private.gpx>"""
from pathlib import Path
from math import cos, radians, hypot, isfinite
from json import dumps
import sys
import xml.etree.ElementTree as ET

# The two adjacent spacings around this cutoff are 46 m and 94 m. Do not
# draw a bridge through missing track or charge a distance for these gaps.
MAX_STEP = 50
SPACING = 30
GRID = 10


def section(points, offset):
    start = points[0]
    out = []
    def add(point, metres):
        lat,lon,h = point
        east = (lon-start[1])*111195*cos(radians(start[0]))
        north = (lat-start[0])*111195
        row = [round(metres), round(east/GRID)*GRID, round(north/GRID)*GRID, round(h)]
        if out and out[-1][0] == row[0]:
            out[-1] = row
        else:
            out.append(row)
    add(start, 0)
    next_mark = SPACING
    length = 0
    for a,b in zip(points,points[1:]):
        step = distance(a,b)
        while next_mark <= length+step and step > 0:
            fraction = (next_mark-length)/step
            add([u+(v-u)*fraction for u,v in zip(a,b)], next_mark)
            next_mark += SPACING
        length += step
    add(points[-1],length)
    # Accumulate distances before rounding. The endpoint of a section
    # and the next section's origin represent the same cumulative metre.
    out[-1][0] = round(offset+length)-round(offset)
    if len(out)>2 and out[-2][0] >= out[-1][0]:
        out.pop(-2)
    if len(out)<2 or out[-1][0] <= 0:
        raise ValueError('Section too short')
    return out, length


def distance(a,b):
    return 111195*hypot(b[0]-a[0],(b[1]-a[1])*cos(radians((a[0]+b[0])/2)))


def extract(path):
    root = ET.parse(path).getroot()
    sections = []
    total = 0
    for segment in root.findall('{*}trk/{*}trkseg'):
        track = []
        for p in segment.findall('{*}trkpt'):
            here = (float(p.get('lat')),float(p.get('lon')),float(p.findtext('{*}ele')))
            if not all(isfinite(f) for f in here):
                raise ValueError('Bad coordinate')
            if track and distance(track[-1],here)>MAX_STEP:
                data,length = section(track,total)
                sections.append(data)
                total += length
                track = []
            track.append(here)
        data,length = section(track,total)
        sections.append(data)
        total += length
    if not sections:
        raise ValueError('Missing track')
    return sections


if __name__=='__main__':
    if len(sys.argv)!=2:
        sys.exit(__doc__)
    sections = extract(sys.argv[1])
    dest = Path(__file__).resolve().parents[1]/'docs'/'ultra-track.js'
    body = dumps(sections, separators=(',',':'), allow_nan=False).replace('],[','],\n[')
    dest.write_text('// Generated with tools/ultra.py. Local metres along section, east, north, elevation.\n'
                    'export const paths='+body+'\n')
    print(len(sections),'sections',sum(s[-1][0] for s in sections),'metres',dest.stat().st_size,'bytes')
