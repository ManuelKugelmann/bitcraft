// Builds the page as plain markup, so it reads, prints and is indexed without any script.
import { person, core, stations, side, history, education, skills } from '../content/cv.js';

const esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const link = ({ label, href }) => `<a href="${esc(href)}" rel="noopener">${esc(label)}</a>`;
const next = (i) => (stations[i + 1] ? { id: stations[i + 1].id, title: stations[i + 1].short || stations[i + 1].title } : { id: 'cv', title: 'CV' });
const fact = (name, value) => (value ? `<div><dt>${name}</dt><dd>${value}</dd></div>` : '');

const station = (s, i, base) => `
<section class="station ${i % 2 ? 'right' : 'left'}" id="${s.id}" style="--accent:${s.accent}" data-stop="${i + 1}">
  <article class="panel">
    <img class="thumb" src="${base}thumbs/${s.id}.webp" alt="${esc(s.object)}, drawn in lines" width="512" height="512" loading="lazy">
    <div class="text">
    <p class="meta lod" style="--at:.12"><span>${esc(s.years)}</span>${esc(s.client)}</p>
    <h2 class="lod" style="--at:.05">${esc(s.title)}</h2>
    <p class="lead lod" style="--at:.3">${esc(s.lead)}</p>
    <ul class="points">${s.points.map((p, j) => `<li class="lod" style="--at:${(0.44 + j * 0.08).toFixed(2)}">${esc(p)}</li>`).join('')}</ul>
    <dl class="facts lod" style="--at:.7">${fact('Role', s.role && esc(s.role))}${fact('Skills', s.skills.map(esc).join(' · '))}${fact('Tools', s.tags.map(esc).join(', '))}</dl>
    ${s.image ? `<figure class="lod" style="--at:.76"><img src="${base}img/${s.image.src}" alt="${esc(s.image.alt)}" loading="lazy"><figcaption><span class="hint">The drawing is rebuilt from a picture: point at it to see the picture. </span><a href="${esc(s.image.source)}" rel="noopener">${esc(s.image.credit)}</a></figcaption></figure>` : ''}
    ${s.links ? `<p class="links lod" style="--at:.8">${s.links.map(link).join('')}</p>` : ''}
    <p class="next lod" style="--at:.86">Next <a href="#${next(i).id}">${esc(next(i).title)}</a></p>
    </div>
  </article>
</section>`;

const row = ({ when, what, who, how, links }) => `<li><time>${esc(when)}</time><div><strong>${esc(what)}</strong>${who ? `<span>${esc(who)}</span>` : ''}${how ? `<em>${esc(how)}</em>` : ''}${links ? `<span class="row-links">${links.map(link).join('')}</span>` : ''}</div></li>`;

/**
 * The six core skills as threads through the stations. A thread runs in the bundle on the left and swings out to its
 * own column wherever a project pulls on it. `small` is the rail beside the reel, without words.
 */
function threads(small) {
    const n = stations.length, rh = small ? 26 : 30, top = small ? 16 : 64, col = small ? 5 : 30, x0 = small ? 15 : 64, gap = small ? 1.2 : 3;
    const x = (k, on) => (on ? x0 + k * col : 3 + k * gap), y = (r) => top + r * rh, h = y(n - 1) + (small ? 16 : 20), w = small ? x0 + 5 * col + 5 : 620;
    const uses = (r, k) => stations[r].skills.includes(core[k]);
    const paths = core.map((name, k) => {
        let d = `M${x(k, false)} ${top - rh * 0.8}`, px = x(k, false), py = top - rh * 0.8;
        for (let r = 0; r < n; r++) {
            const nx = x(k, uses(r, k)), ny = y(r), m = (ny - py) / 2;
            d += nx === px ? `V${ny}` : `C${px} ${py + m} ${nx} ${ny - m} ${nx} ${ny}`;
            px = nx; py = ny;
        }
        return `<path d="${d}V${h}"/>`;
    }).join('');
    const rows = stations.map((s, r) => `<a class="row" href="#${s.id}" style="--accent:${s.accent}"><title>${esc(s.years)} ${esc(s.short || s.title)}</title><rect x="0" y="${y(r) - rh / 2}" width="${w}" height="${rh}"/>${core.map((_, k) => (uses(r, k) ? `<circle cx="${x(k, true)}" cy="${y(r)}" r="${small ? 1.9 : 3.2}"/>` : '')).join('')}${small ? '' : `<text x="${x0 + 6 * col + 6}" y="${y(r) + 4}"><tspan class="when">${esc(s.years)}</tspan><tspan dx="12">${esc(s.short || s.title)}</tspan></text>`}</a>`).join('');
    const heads = small ? '' : core.map((name, k) => `<text class="head" transform="translate(${x(k, true) + 3} ${top - 22}) rotate(-38)">${esc(name)}</text>`).join('');
    return `<svg class="threads" viewBox="0 0 ${w} ${h}" ${small ? 'aria-hidden="true"' : `role="img" aria-label="Which of the six core skills each project draws on"`}><g class="strands">${paths}</g>${heads}${rows}</svg>`;
}

export function body(base) {
    const first = stations[0].id;
    return `
<canvas id="scene" aria-hidden="true"></canvas>
<header class="bar">
  <a class="mark" href="#top">Manuel Kugelmann</a>
  <nav><a class="to-projects" href="#${first}">Projects</a><a href="#cv">CV</a><button id="play" type="button" hidden aria-pressed="true">Pause</button><button id="mode" type="button" hidden>Flat view</button></nav>
</header>
<nav class="rail" aria-label="Projects, and the skills each one draws on">${threads(true)}</nav>
<main>
  <section class="opening" id="top">
    <div class="intro">
      <p class="meta"><span>${esc(person.role)}</span>${esc(person.company)}, ${esc(person.place)}</p>
      <h1>Manuel<br>Kugelmann</h1>
      <p class="claim">${esc(person.claim)}</p>
      <ul class="core">${core.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
      <p class="dive"><a href="#${first}">Projects</a><a href="#cv">CV</a></p>
    </div>
  </section>
  <div class="flight">${stations.map((s, i) => station(s, i, base)).join('')}</div>
  <section class="cv" id="cv">
    <div class="sheet">
      <header><h2>Manuel Kugelmann</h2><p>${esc(person.role)}, ${esc(person.company)}, ${esc(person.place)}</p>
        <p class="intro-text">${esc(person.intro)}</p>
        <p class="links">${person.links.map(link).join('')}<button id="print" type="button" hidden>Print or save as PDF</button></p></header>
      <h3>Skills</h3><dl class="skills">${skills.map((s) => `<div><dt>${esc(s.area)}</dt><dd>${esc(s.items)}</dd></div>`).join('')}</dl>
      <h3>Skills across projects</h3><div class="weave">${threads(false)}</div>
      <h3>Projects and clients</h3><ol class="rows">${history.map(row).join('')}</ol>
      <h3>Education and early work</h3><ol class="rows">${education.map(row).join('')}</ol>
      <h3 class="aside">Side projects</h3><ol class="rows aside">${side.map(row).join('')}</ol>
      <footer><a href="${esc(person.imprint)}">Imprint</a><span id="build"></span></footer>
    </div>
  </section>
</main>`;
}
