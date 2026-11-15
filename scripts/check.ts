// tsx scripts/check.ts — resolve every theme and report contrast failures. Exits 1 on any failure.
import { runChecks, type CheckResult } from './lib/checks.ts';
import { loadTheme, THEMES } from './lib/tokens.ts';

let failed = 0;
for (const theme of THEMES) {
    const results: CheckResult[] = runChecks(loadTheme(theme).tokens);
    const bad = results.filter((r) => !r.pass);
    failed += bad.length;
    console.log(`${theme}: ${results.length - bad.length}/${results.length} contrast checks pass`);
    for (const r of bad) console.log(`  FAIL ${r.fg} on ${r.bg}: ${r.ratio.toFixed(2)} < ${r.min} (${r.why})`);
}
process.exit(failed > 0 ? 1 : 0);
