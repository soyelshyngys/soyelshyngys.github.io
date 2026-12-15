// This copy ships in the first HTML response. It stays readable without
// JavaScript, WebGL or an audio device, and shares the room's project data.
import { siteName, person, contact, training } from '../docs/profile.js'
import { projects, projectText, measures } from '../docs/projects.js'
import { history, cv } from '../docs/journal.js'
import { tracks } from '../docs/egypt.js'
import { split, timeSections } from '../docs/race-data.js'

function escape(text) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function link(name, url) {
  return `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(name)}</a>`
}

function projectCard(project, index) {
  const number = String(index + 1).padStart(2, '0')
  return `<section class="study" style="--accent:${project.accent}">
  <span class="meta"><i aria-hidden="true"></i>${number} / ${escape(project.topic)}</span>
  <h3>${escape(project.name)}</h3>
  <p>${escape(projectText(project))}</p>
  <p class="metric">${escape(measures(project))}</p>
  <div class="try-links">
    <a href="#try-${project.id}">${escape(project.cta)}</a>
    <a href="#notes-${project.id}">Journal</a>
  </div>
  ${link(project.source, project.url)}
</section>`
}

function role(entry) {
  const description = [...entry.lines, ...entry.more].join(' ')
  const source = entry.url ? '\n    ' + link(entry.link, entry.url) : ''
  return `<section class="role">
  <div>
    <span class="meta">${escape(entry.dates)}</span>
    <h3>${escape(entry.title || entry.label)}</h3>
    <p class="org">${escape(entry.org || entry.where)}</p>
  </div>
  <div>
    <p>${escape(description)}</p>${source}
  </div>
</section>`
}

const profileLinks = person.profiles.map(([name, url]) => link(name, url)).join(' ')
const splits = timeSections(tracks)
  .filter((stage) => stage.points)
  .map((stage) => `<div>${stage.name} <b>${split(stage.duration)}</b></div>`)
  .join('\n  ')

export const reading = `<header>
  <button data-action="home"><img class="stride" src="./assets/stride.svg" alt="">3D room</button>
  <span class="unavailable" hidden>Text view</span>
  <a class="read-cv" href="${cv.url}" download="${cv.file}">Download CV · PDF</a>
</header>
<h1 id="reader-title">${escape(person.name)}</h1>
<span class="meta">${escape(person.title)} / ${escape(person.location)}</span>
<p class="lead">I’ve worked with satellite telemetry, radio signals, brain scans and spoken Kazakh. Outside work, I train for triathlons and run ultramarathons.</p>
<div class="profiles">${profileLinks}</div>
<div class="jump-list try-links-reader">
  <button data-scroll="read-projects">Projects ↓</button>
  <button data-scroll="read-work">Experience ↓</button>
  <button data-scroll="read-sport">Racing ↓</button>
</div>
<h2 id="read-projects" tabindex="-1">Selected projects</h2>
${projects.map(projectCard).join('\n')}
<h2 id="read-work" tabindex="-1">Work &amp; education</h2>
${history.map(role).join('\n')}
<h2 id="read-sport" tabindex="-1">After hours</h2>
<p>${escape(training.bike[2] + ' ' + training.run[2])}</p>
<div class="record-strip">
  <span>Egypt 70.3 · GPS splits</span>
  ${splits}
</div>
<h2>Get in touch</h2>
<p>${escape(contact)}</p>
<div class="profiles">${profileLinks}</div>`

export function meta(url) {
  const image = url + 'assets/soyelshyngys.png'
  const description =
    'Explore Shyngys Baizhan’s 3D workspace in Astana. Load five machine learning projects, open the work notebook or spin the pedals on his triathlon bike.'
  const title = siteName + ' · ' + person.name
  const data = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url,
    name: siteName,
    mainEntity: {
      '@type': 'Person',
      name: person.name,
      alternateName: siteName,
      jobTitle: person.title,
      url,
      homeLocation: { '@type': 'City', name: person.location },
      sameAs: person.profiles.map(([, url]) => url),
    },
  }
  return [
    '<title>' + title + '</title>',
    '<meta name="author" content="' + person.name + '">',
    '<meta name="description" content="' + description + '">',
    '<link rel="canonical" href="' + url + '">',
    ...Object.entries({
      'og:type': 'website',
      'og:site_name': siteName,
      'og:title': title,
      'og:url': url,
      'og:description': description,
      'og:image': image,
      'og:image:width': 1200,
      'og:image:height': 630,
      'og:image:type': 'image/png',
      'og:image:alt':
        'Shyngys Baizhan, ML engineer and triathlete, above the Astana skyline at dusk.',
    }).map(([k, v]) => '<meta property="' + k + '" content="' + v + '">'),
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="twitter:image" content="' + image + '">',
    '<script type="application/ld+json">' + JSON.stringify(data) + '</script>',
  ].join('\n')
}
