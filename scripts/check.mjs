// node scripts/check.mjs — resolve every theme and report contrast failures. Exits 1 on any failure.
import { loadTheme, THEMES } from './lib/tokens.mjs';
import { runChecks } from './lib/checks.mjs';

let failed = 0;
for (const theme of THEMES) {
    const { tokens } = loadTheme(theme);
    const results = runChecks(tokens);
    const bad = results.filter((r) => !r.pass);
    failed += bad.length;
    console.log(`${theme}: ${results.length - bad.length}/${results.length} contrast checks pass`);
    for (const r of bad) console.log(`  FAIL ${r.fg} on ${r.bg}: ${r.ratio.toFixed(2)} < ${r.min} (${r.why})`);
}
process.exit(failed ? 1 : 0);
