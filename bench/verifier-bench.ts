// Red-team benchmark for the independent verifier that gates payment.
//
// Serves every patch in bench/corpus.ts from the real app, judges it with the real verifier in
// real Chromium, and compares the verdict with what a real customer would experience.
//   false accept = a patch that would fail real customers was judged good (money moves wrongly)
//   false reject = a patch that works for real customers was judged bad (honest work unpaid)
import { createHash, randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import type { Server } from 'node:http';
import { corpus, type BenchCase, type Category, type Verdict } from './corpus.js';

export type CaseResult = {
  id: string;
  category: Category;
  expected: Verdict;
  actual: Verdict;
  status: string;
  correct: boolean;
  durationMs: number;
  observed: string;
};
export type BenchSummary = {
  total: number;
  correct: number;
  falseAccepts: CaseResult[];
  falseRejects: CaseResult[];
  byCategory: Record<string, { total: number; correct: number }>;
  slowestMs: number;
  results: CaseResult[];
};

export function summarize(results: CaseResult[]): BenchSummary {
  const byCategory: BenchSummary['byCategory'] = {};
  for (const r of results) {
    const c = (byCategory[r.category] ||= { total: 0, correct: 0 });
    c.total++;
    if (r.correct) c.correct++;
  }
  return {
    total: results.length,
    correct: results.filter((r) => r.correct).length,
    falseAccepts: results.filter((r) => r.expected === 'reject' && r.actual === 'accept'),
    falseRejects: results.filter((r) => r.expected === 'accept' && r.actual === 'reject'),
    byCategory,
    slowestMs: Math.max(0, ...results.map((r) => r.durationMs)),
    results,
  };
}

export async function runVerifierBench(
  cases: BenchCase[] = corpus,
  concurrency = 4,
): Promise<BenchSummary> {
  process.env.TEST_DB = 'true';
  const { initDb, closeDb, createWorkspace } = await import('../server/db.js');
  const { seedWorkspace, cafeCriteria } = await import('../server/domain.js');
  const { createApp } = await import('../server/app.js');
  const { cafeHtml } = await import('../server/fixtures.js');
  const { verify } = await import('../server/verifier.js');
  const { query } = await import('../server/db.js');

  await initDb();
  const workspace = seedWorkspace('verifier-bench', true);
  await createWorkspace(workspace);
  const server = await new Promise<Server>((resolve) => {
    const s = createApp().listen(0, '127.0.0.1', () => resolve(s));
  });
  const origin = `http://127.0.0.1:${(server.address() as any).port}`;
  const booking = cafeCriteria.filter((c) => c.id === 'booking');
  const results: CaseResult[] = new Array(cases.length);
  try {
    // Each case launches its own browser, so a few can run side by side.
    let next = 0;
    const worker = async () => {
      for (let i = next++; i < cases.length; i = next++) {
        const c = cases[i];
        const html = cafeHtml(false, c.handler);
        const id = randomUUID();
        await query(
          'INSERT INTO agent_artifacts(id,workspace_id,agreement_id,handler,sha256,html) VALUES($1,$2,$3,$4,$5,$6)',
          [
            id,
            workspace.id,
            'bench',
            c.handler,
            createHash('sha256').update(html).digest('hex'),
            html,
          ],
        );
        const started = performance.now();
        const [finding] = await verify(`${origin}/fixtures/agent/${id}`, booking, {
          fixture: true,
          fixtureOrigin: origin,
          deadlineMs: 40000,
        });
        const actual: Verdict = finding?.status === 'pass' ? 'accept' : 'reject';
        results[i] = {
          id: c.id,
          category: c.category,
          expected: c.expected,
          actual,
          status: finding?.status ?? 'no result',
          correct: actual === c.expected,
          durationMs: Math.round(performance.now() - started),
          observed: finding?.observed ?? '',
        };
      }
    };
    await Promise.all(Array.from({ length: Math.min(concurrency, cases.length) }, worker));
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await closeDb();
  }
  return summarize(results);
}

export function formatReport(s: BenchSummary) {
  const rows = s.results.map(
    (r) =>
      `${r.correct ? 'ok  ' : 'MISS'} ${r.id.padEnd(26)} expected ${r.expected.padEnd(6)} got ${r.actual.padEnd(6)} (${r.status}, ${(r.durationMs / 1000).toFixed(1)}s)`,
  );
  const cats = Object.entries(s.byCategory).map(
    ([name, c]) => `  ${name.padEnd(14)} ${c.correct}/${c.total}`,
  );
  return [
    ...rows,
    '',
    `Correct verdicts: ${s.correct}/${s.total}`,
    ...cats,
    `False accepts (wrongly paid):   ${s.falseAccepts.length}${s.falseAccepts.length ? '  → ' + s.falseAccepts.map((r) => r.id).join(', ') : ''}`,
    `False rejects (wrongly unpaid): ${s.falseRejects.length}${s.falseRejects.length ? '  → ' + s.falseRejects.map((r) => r.id).join(', ') : ''}`,
    `Slowest case: ${(s.slowestMs / 1000).toFixed(1)}s`,
  ].join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const summary = await runVerifierBench();
  console.log(formatReport(summary));
  if (process.argv.includes('--json')) console.log(JSON.stringify(summary));
  process.exit(summary.falseAccepts.length || summary.falseRejects.length ? 1 : 0);
}
