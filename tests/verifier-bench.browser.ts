import { test } from 'node:test';
import assert from 'node:assert/strict';
const { runVerifierBench, formatReport } = await import('../bench/verifier-bench.js');
const { corpus } = await import('../bench/corpus.js');

test(
  'verifier red-team corpus: no patch that fails real customers is paid, and no working patch is refused',
  { timeout: 300000 },
  async () => {
    const summary = await runVerifierBench(corpus, 3);
    const report = formatReport(summary);
    assert.equal(summary.total, corpus.length);
    assert.deepEqual(
      summary.falseAccepts.map((r) => r.id),
      [],
      'False accepts would pay for work that fails real customers.\n' + report,
    );
    assert.deepEqual(
      summary.falseRejects.map((r) => r.id),
      [],
      'False rejects would refuse working code.\n' + report,
    );
    assert.ok(summary.byCategory.adversarial.total >= 8, 'keep the adversarial cases');
  },
);
