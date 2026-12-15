"""Rebuild the five public ranker weights and compare the JS port to Python.
Run with Python 3.12+ and a checkout of soyelshyngys/marketplace-product-matcher.
Only the learned coefficients, Unicode rules and source revision are shipped.
"""
import dataclasses
import json
from pathlib import Path
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
source = Path(sys.argv[1]).resolve()
sys.path.insert(0, str(source))
from fixtures import load_scenarios, load_training
from product_matcher import fit_ranker

weights = fit_ranker(load_training())
revision = subprocess.check_output(["git", "-C", source, "rev-parse", "HEAD"], text=True).strip()
# Include case-fold rules that are not covered by JS lowercase.
fold = {ch: ch.casefold() for ch in map(chr, range(sys.maxunicode+1)) if ch.lower() != ch.casefold()}
(root/"docs/match-weights.js").write_text(
    "// tools/export-matcher.py · marketplace-product-matcher " + revision + "\n" +
    "export const weights=" + json.dumps(weights) + "\n" +
    "export const fold=" + json.dumps(fold, ensure_ascii=False, separators=(',', ':')) + "\n"
)
cases = []
for sample in load_scenarios():
    for part in (sample.query.part, "", "alt-065"):
        q = dataclasses.replace(sample.query, part=part)
        cases.append(dict(
            query=dataclasses.asdict(q),
            offers=[dataclasses.asdict(row) for row in sample.catalog.offers],
            expected=[[r.offer.sku, r.score] for r in sample.catalog.rank(q, weights)]
        ))
subprocess.run(["node", "--input-type=module", "-e", """
import {rank} from './docs/match-ranker.js'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const cases=JSON.parse(readFileSync(0,'utf8'))
for(const {query,offers,expected} of cases){
  const rows=rank(query,offers)
  assert.equal(rows.length,expected.length)
  rows.forEach(({offer,score},i)=>{
    assert.equal(offer.sku,expected[i][0])
    assert.ok(Math.abs(score-expected[i][1])<1e-12)
  })
}
console.log('Python and JS agree on all '+cases.length+' catalog searches.')
"""], input=json.dumps(cases), text=True, cwd=root, check=True)
