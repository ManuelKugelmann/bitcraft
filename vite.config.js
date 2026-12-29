import { defineConfig } from 'vite';
import { execSync } from 'node:child_process';
import { body } from './src/page.js';

function stamp() {
    try { return execSync('git log -1 --format=%cs,%h', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim().replace(',', ' '); } catch { return ''; }
}

// The deploy sets --base per branch: main -> /bitcraft/, dev -> /bitcraft/dev/ (.github/workflows/deploy.yml).
export default defineConfig(() => {
    let base = './';
    return {
        base: './',
        define: { __BUILD__: JSON.stringify(stamp()) },
        build: { target: 'es2022', chunkSizeWarningLimit: 900 },
        plugins: [{
            name: 'page',
            configResolved(c) { base = c.base; },
            transformIndexHtml: { order: 'pre', handler: (html) => html.replace('<!-- page -->', () => body(base)) }
        }]
    };
});
