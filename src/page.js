// Builds the page as plain markup, so it reads, prints and is indexed without any script.
import { person, stations, history, education, skills } from '../content/cv.js';

const esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const link = ({ label, href }) => `<a href="${esc(href)}" rel="noopener">${esc(label)}</a>`;

const next = (i) => (stations[i + 1] ? { id: stations[i + 1].id, title: stations[i + 1].short || stations[i + 1].title } : { id: 'cv', title: 'CV' });

const station = (s, i, base) => `
<section class="station ${i % 2 ? 'right' : 'left'}" id="${s.id}" style="--accent:${s.accent}" data-stop="${i + 1}">
  <article class="panel">
    <img class="thumb" src="${base}thumbs/${s.id}.webp" alt="${esc(s.object)}" width="512" height="512" loading="lazy">
    <p class="meta lod" style="--at:.12"><span>${esc(s.years)}</span> ${esc(s.client)}</p>
    <h2 class="lod" style="--at:.05">${esc(s.title)}</h2>
    <p class="lead lod" style="--at:.3">${esc(s.lead)}</p>
    <ul class="points">${s.points.map((p, j) => `<li class="lod" style="--at:${(0.46 + j * 0.09).toFixed(2)}">${esc(p)}</li>`).join('')}</ul>
    ${s.image ? `<figure class="lod" style="--at:.62"><img src="${base}img/${s.image.src}" alt="${esc(s.image.alt)}" loading="lazy">${s.image.credit ? `<figcaption><a href="${s.image.source}" rel="noopener">${esc(s.image.credit)}</a></figcaption>` : ''}</figure>` : ''}
    <p class="tags lod" style="--at:.74">${s.tags.map((t) => `<span>${esc(t)}</span>`).join('')}</p>
    ${s.links ? `<p class="links lod" style="--at:.8">${s.links.map(link).join('')}</p>` : ''}
    <p class="next lod" style="--at:.86">Next <a href="#${next(i).id}">${esc(next(i).title)}</a></p>
  </article>
</section>`;

const row = ({ when, what, who, how }) => `<li><time>${esc(when)}</time><div><strong>${esc(what)}</strong>${who ? `<span>${esc(who)}</span>` : ''}${how ? `<em>${esc(how)}</em>` : ''}</div></li>`;

export function body(base) {
    return `
<canvas id="scene" aria-hidden="true"></canvas>
<header class="bar">
  <a class="mark" href="#top">Manuel Kugelmann</a>
  <nav><a href="#cornell">Projects</a><a href="#cv">CV</a><button id="mode" type="button" hidden>Flat view</button></nav>
</header>
<nav class="rail" aria-label="Projects by year">${stations.map((s) => `<a href="#${s.id}" style="--accent:${s.accent}"><i></i><span>${esc(s.years.slice(0, 4))} ${esc(s.title)}</span></a>`).join('')}</nav>
<main>
  <section class="opening" id="top">
    <div class="intro">
      <h1>Manuel<br>Kugelmann</h1>
      <p class="claim">${esc(person.claim)}</p>
      <p class="who">${esc(person.role)}, ${esc(person.company)}<br>${esc(person.place)}</p>
      <p class="dive"><a href="#cornell">Scroll to fly through the projects</a></p>
    </div>
  </section>
  <div class="flight">${stations.map((s, i) => station(s, i, base)).join('')}</div>
  <section class="cv" id="cv">
    <div class="sheet">
      <header><h2>Manuel Kugelmann</h2><p>${esc(person.role)}, ${esc(person.company)}, ${esc(person.place)}</p>
        <p class="intro-text">${esc(person.intro)}</p>
        <p class="links">${person.links.map(link).join('')}<button id="print" type="button" hidden>Print or save as PDF</button></p></header>
      <h3>Skills</h3><dl class="skills">${skills.map((s) => `<div><dt>${esc(s.area)}</dt><dd>${esc(s.items)}</dd></div>`).join('')}</dl>
      <h3>Projects and clients</h3><ol class="rows">${history.map(row).join('')}</ol>
      <h3>Education and early work</h3><ol class="rows">${education.map(row).join('')}</ol>
      <footer><a href="${esc(person.imprint)}">Imprint</a><span id="build"></span></footer>
    </div>
  </section>
</main>`;
}
