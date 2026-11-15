import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// The preview page. `pnpm dev` serves it; `pnpm build:preview` writes one self-contained HTML file.
export default defineConfig({
    root: 'preview',
    plugins: [viteSingleFile()],
    build: { outDir: '../dist/preview', emptyOutDir: true },
});
