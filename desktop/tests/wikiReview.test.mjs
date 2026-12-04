import test from 'node:test';
import assert from 'node:assert/strict';
import inputs from '../../scripts/game-data-baseline.json' with { type: 'json' };
import reviews from '../guides/wikiReviewed.json' with { type: 'json' };
import { assessWikiReview } from '../guides/wikiReview.mjs';

test('the accepted installed game input digest does not certify unreviewed drop formulas', () => {
  assert.deepEqual(assessWikiReview(inputs.inputDigest, inputs, reviews), {
    inputsAccepted: true,
    verified: false,
  });
  assert.deepEqual(assessWikiReview('a'.repeat(64), inputs, reviews), {
    inputsAccepted: false,
    verified: false,
  });
  assert.equal(assessWikiReview(undefined, {}, {}).verified, false);
});
