import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { stations, core, side, history, education, skills, person } from '../content/cv.js';
import { VIEWS } from '../src/scene/views.js';
import { COUNT, BYTES, EYE, DEPTH, GRID } from '../src/scene/lines-format.js';
import { body } from '../src/page.js';

test('every station has its text, figure, thumbnail, skills and picture', () => {
    assert.equal(new Set(stations.map((s) => s.id)).size, stations.length);
    for (const s of stations) {
        for (const key of ['title', 'years', 'client', 'lead', 'object']) assert.ok(s[key], `${s.id}: ${key}`);
        assert.ok(s.points.length >= 2 && s.tags.length, s.id);
        assert.ok(s.skills.length && s.skills.every((k) => core.includes(k)), `${s.id}: skills`);
        assert.match(s.accent, /^#[0-9a-f]{6}$/);
        assert.ok(VIEWS[s.id], `${s.id}: view`);
        assert.ok(existsSync(`public/thumbs/${s.id}.webp`), `${s.id}: thumbnail`);
        // A picture is shown with its credit and a link to where it comes from.
        if (s.image) assert.ok(existsSync(`public/img/${s.image.src}`) && s.image.alt && s.image.credit && /^https:\/\//.test(s.image.source), `${s.id}: image`);
        // It comes up as points in space, so its depth belongs to it.
        if (s.image) assert.ok(existsSync(`public/img/${s.image.src.replace(/\.\w+$/, '-depth.png')}`), `${s.id}: depth of the picture`);
        for (const l of s.links ?? []) assert.match(l.href, /^https:\/\//);
    }
    for (const k of core) assert.ok(stations.some((s) => s.skills.includes(k)), `${k}: no station`);
});

test('every stop of the reel has its figure of light lines', () => {
    for (const id of ['bits', ...stations.map((s) => s.id)]) {
        const raw = gunzipSync(readFileSync(`public/lines/${id}.lin`));
        assert.equal(raw.length, COUNT * BYTES, id);
        let lit = 0;
        for (let i = 0; i < COUNT; i++) if (raw[i * BYTES + 15] > 0) lit++;
        assert.ok(lit > 300, `${id}: ${lit} lit pieces`);
    }
    // Nothing is published that the reel does not use.
    const used = new Set(['bits', ...stations.map((s) => s.id)]);
    for (const f of readdirSync('public/lines')) assert.ok(used.has(f.replace('.lin', '')), `public/lines/${f} is unused`);
    const shown = new Set(stations.filter((s) => s.image).flatMap((s) => [s.image.src, s.image.src.replace(/\.\w+$/, '-depth.png')]));
    for (const f of readdirSync('public/img')) assert.ok(shown.has(f), `public/img/${f} is unused`);
});

test('a figure rebuilt from a picture is laid out with the extent of its trace', () => {
    for (const file of readdirSync('traces')) {
        const id = file.replace('.json', '');
        const { extent } = JSON.parse(readFileSync(`traces/${file}`, 'utf8'));
        assert.ok(VIEWS[id], `${id} has a trace but no view`);
        extent.forEach((v, k) => assert.ok(Math.abs(v - VIEWS[id].extent[k]) < 0.025, `${id}: view ${VIEWS[id].extent} but trace ${extent}`));
    }
});

test('the tracer and the reel agree on the eye a figure is built for and on how depth is stored', () => {
    const py = readFileSync('tools/trace.py', 'utf8');
    for (const [name, value] of Object.entries({ EYE, DEPTH, GRID })) assert.equal(Number(py.match(new RegExp(`\\b${name} = ([\\d.]+)`))?.[1]), value, name);
});

test('the CV lists are filled and the page carries them without a script', () => {
    assert.ok(history.length > 15 && education.length && skills.length && person.links.length && side.length);
    assert.ok(existsSync('public/og.jpg'), 'link preview image');
    const html = body('/bitcraft/dev/');
    for (const s of stations) assert.ok(html.includes(`id="${s.id}"`) && html.includes(`/bitcraft/dev/thumbs/${s.id}.webp`), s.id);
    for (const s of side) assert.ok(html.includes(s.what), s.what);
    for (const k of core) assert.ok(html.includes(`>${k}<`), k);
});

test('no private contact data or absolute asset paths in the sources', () => {
    const files = ['content/cv.js', 'index.html', 'README.md', ...readdirSync('src').filter((f) => /\.(js|css)$/.test(f)).map((f) => `src/${f}`)];
    for (const f of files) {
        const s = readFileSync(f, 'utf8');
        assert.doesNotMatch(s, /[\w.]+@(gmail|googlemail)\.com/i, f);
        assert.doesNotMatch(s, /(src|href)="\/(lines|thumbs|img)\//, f);
    }
});
