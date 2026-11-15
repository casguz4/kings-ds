import { defineConfig } from 'tsdown';

export default defineConfig({
    entry: ['src/index.ts'],
    outDir: 'dist/js',
    format: 'esm',
    platform: 'neutral',
    tsconfig: 'tsconfig.build.json',
    dts: true,
    clean: true,
});
