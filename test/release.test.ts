// The release pull request moves every README pin to the new version. The README must always pin the version in
// package.json, so an install copied from it gets the release the README describes.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { README_PINS, pinReadme, readmePins } from '../scripts/pin-release.ts';

const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as {
    version: string;
};

describe('README pins', () => {
    it('finds every kind of pin in the README', () => {
        for (const pattern of README_PINS) expect(readme, pattern.source).toMatch(new RegExp(pattern.source));
    });

    it('pins the version in package.json', () => {
        expect(readmePins(readme)).toEqual(README_PINS.map(() => version));
    });

    it('moves every pin to a new version', () => {
        const next = pinReadme(readme, '9.8.7');
        expect(readmePins(next)).toEqual(README_PINS.map(() => '9.8.7'));
        expect(next).toContain('pnpm add github:casguz4/kings-ds#v9.8.7\n');
        expect(next).toContain("tag = 'v9.8.7',");
    });

    it('leaves other mentions of a version alone', () => {
        const text = 'v0.2.0 is the first release with the file attached.\n6. Stylus UserCSS for GitHub (v0.2.0)\n';
        expect(pinReadme(text, '9.8.7')).toBe(text);
    });

    it('marks roadmap items for the next release with the new version', () => {
        expect(pinReadme('7. Starship configs (next release)\n', '0.4.0')).toBe('7. Starship configs (v0.4.0)\n');
    });

    it('changes nothing when the pins already match', () => {
        expect(pinReadme(readme, version)).toBe(readme.replaceAll('(next release)', `(v${version})`));
    });
});
