"""Rebuild the public ranker and compare its browser and Python scores.

Use Python 3.12+ and a checkout of soyelshyngys/marketplace-product-matcher.
Only the learned coefficients, Unicode rules and source revision are shipped.
"""

import argparse
import json
import subprocess
import sys
from dataclasses import asdict, replace
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

# Run the same JavaScript module used by the live demo. The examples stay in
# memory and only the coefficients and Unicode lookup table reach the site.
CHECK_SCORES = """
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { rank } from './docs/match-ranker.js'

const cases = JSON.parse(readFileSync(0, 'utf8'))
for (const { query, offers, expected } of cases) {
  const rows = rank(query, offers)
  assert.equal(rows.length, expected.length)
  rows.forEach(({ offer, score }, index) => {
    const [sku, expectedScore] = expected[index]
    assert.equal(offer.sku, sku)
    assert.ok(Math.abs(score - expectedScore) < 1e-12)
  })
}
console.log('Python and JS agree on all ' + cases.length + ' catalog searches.')
"""


def test_queries(samples, weights):
    """Exercise the part number as supplied, missing and conflicting."""
    for sample in samples:
        offers = [asdict(row) for row in sample.catalog.offers]
        for part in (sample.query.part, "", "alt-065"):
            query = replace(sample.query, part=part)
            ranking = sample.catalog.rank(query, weights)
            yield {
                "query": asdict(query),
                "offers": offers,
                "expected": [[row.offer.sku, row.score] for row in ranking],
            }


def write_weights(weights, revision):
    # JS lowercase misses a few Unicode case folds, including the German ß.
    fold = {
        char: char.casefold()
        for char in map(chr, range(sys.maxunicode + 1))
        if char.lower() != char.casefold()
    }
    rules = json.dumps(fold, ensure_ascii=False, separators=(",", ":"))
    (ROOT / "docs/match-weights.js").write_text(
        f"// tools/export-matcher.py · marketplace-product-matcher {revision}\n"
        f"export const weights={json.dumps(weights)}\n"
        f"export const fold={rules}\n",
        encoding="utf-8",
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("checkout", type=Path)
    source = parser.parse_args().checkout.resolve()
    revision = subprocess.check_output(
        ["git", "-C", source, "rev-parse", "HEAD"], text=True
    ).strip()
    sys.path.insert(0, str(source))
    from fixtures import load_scenarios, load_training
    from product_matcher import fit_ranker

    weights = fit_ranker(load_training())
    write_weights(weights, revision)
    cases = list(test_queries(load_scenarios(), weights))
    subprocess.run(
        ["node", "--input-type=module", "-e", CHECK_SCORES],
        input=json.dumps(cases),
        text=True,
        cwd=ROOT,
        check=True,
    )


if __name__ == "__main__":
    main()
