// The README pins every install to the current release. `pnpm release:version` runs this after `changeset version`,
// so the release pull request moves each pin to the new version along with package.json and the changelog.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const VERSION = String.raw`\d+\.\d+\.\d+(?:-[\w.]+)?`;

/** Each place the README pins a release, as text before and after the version. Other mentions of a version stay. */
export const README_PINS: readonly RegExp[] = [
    new RegExp(String.raw`(pins the current one, \`v)${VERSION}(\`)`, 'g'),
    new RegExp(String.raw`(github:casguz4/kings-ds#v)${VERSION}()`, 'g'),
    new RegExp(String.raw`(--branch v)${VERSION}( )`, 'g'),
    new RegExp(String.raw`(tag = 'v)${VERSION}(')`, 'g'),
];

/** The roadmap line for work that has not shipped yet. */
const NEXT_RELEASE = '(next release)';

/** The README with every pin moved to `version`, and roadmap items marked for the next release given that version. */
export function pinReadme(readme: string, version: string): string {
    const pinned = README_PINS.reduce(
        (text, pattern) =>
            text.replace(pattern, (_match, before: string, after: string) => `${before}${version}${after}`),
        readme,
    );
    return pinned.replaceAll(NEXT_RELEASE, `(v${version})`);
}

/** The version each README pin names. */
export function readmePins(readme: string): string[] {
    return README_PINS.flatMap((pattern) =>
        [...readme.matchAll(pattern)].map(([match]) => (/\d+\.\d+\.\d+(?:-[\w.]+)?/.exec(match) ?? [''])[0]),
    );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const root = new URL('..', import.meta.url);
    const { version } = JSON.parse(readFileSync(new URL('package.json', root), 'utf8')) as { version: string };
    const readmeUrl = new URL('README.md', root);
    writeFileSync(readmeUrl, pinReadme(readFileSync(readmeUrl, 'utf8'), version));
}
