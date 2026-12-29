import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { stations, history, education, skills, person } from '../content/cv.js';
import { sculptures } from '../tools/sculptures.mjs';
import { VIEWS } from '../src/scene/views.js';
import { N, HALO } from '../src/scene/volume-format.js';
import { COUNT, BYTES } from '../src/scene/lines-format.js';
import { body } from '../src/page.js';

test('every station has its text, sculpture, thumbnail and pictures', () => {
    assert.equal(new Set(stations.map((s) => s.id)).size, stations.length);
    for (const s of stations) {
        for (const key of ['title', 'years', 'client', 'role', 'lead', 'object']) assert.ok(s[key], `${s.id}: ${key}`);
        assert.ok(s.points.length && s.tags.length, s.id);
        assert.match(s.accent, /^#[0-9a-f]{6}$/);
        assert.ok(sculptures[s.id] && VIEWS[s.id], `${s.id}: sculpture`);
        assert.ok(existsSync(`public/thumbs/${s.id}.webp`), `${s.id}: thumbnail`);
        if (s.image) assert.ok(existsSync(`public/img/${s.image.src}`) && s.image.alt, `${s.id}: image`);
        for (const l of s.links ?? []) assert.match(l.href, /^https:\/\//);
    }
});

test('every sculpture has its figure of light lines', () => {
    for (const id of Object.keys(sculptures)) {
        const raw = gunzipSync(readFileSync(`public/lines/${id}.lin`));
        assert.equal(raw.length, COUNT * BYTES, id);
        let lit = 0;
        for (let i = 0; i < COUNT; i++) if (raw[i * BYTES + 15] > 0) lit++;
        assert.ok(lit > COUNT * 0.5, `${id}: ${lit} lines`);
    }
});

test('baked volumes are complete and hold a closed object', () => {
    for (const id of Object.keys(sculptures)) {
        const raw = gunzipSync(readFileSync(`public/vol/${id}.vol`));
        assert.equal(raw.length, N ** 3 * 2 + HALO ** 3, id);
        let filled = 0;
        for (let i = 1; i < N ** 3; i++) { if (i % N) raw[i] = raw[i] + raw[i - 1]; if (raw[i] < 127) filled++; }
        assert.ok(filled > N ** 3 * 0.005 && filled < N ** 3 * 0.5, `${id}: ${filled}`);
        assert.ok(raw[0] > 127, `${id}: corner is empty`);
    }
});

test('the CV lists are filled and the page carries them without a script', () => {
    assert.ok(history.length > 15 && education.length && skills.length && person.links.length);
    assert.ok(existsSync('public/og.jpg'), 'link preview image');
    const html = body('/bitcraft/dev/');
    for (const s of stations) assert.ok(html.includes(`id="${s.id}"`) && html.includes(`/bitcraft/dev/thumbs/${s.id}.webp`), s.id);
});

test('no private contact data or absolute asset paths in the sources', () => {
    const files = ['content/cv.js', 'index.html', 'README.md', ...readdirSync('src').filter((f) => /\.(js|css)$/.test(f)).map((f) => `src/${f}`)];
    for (const f of files) {
        const s = readFileSync(f, 'utf8');
        assert.doesNotMatch(s, /[\w.]+@(gmail|googlemail)\.com/i, f);
        assert.doesNotMatch(s, /(src|href)="\/(vol|thumbs|img)\//, f);
    }
});
