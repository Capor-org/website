#!/usr/bin/env node
/*
 * Site builder for the Centre for Advanced Chip Packaging & OSAT Research.
 * No dependencies: needs only Node.js 18 or later.
 *
 *   node build.js          -> builds the site into ./dist
 *   node build.js --serve  -> builds, then serves ./dist at http://localhost:8080
 *
 * Content lives in ./content:
 *   content/pages/*.html     page bodies (with a small header block)
 *   content/articles/*.md    research articles in Markdown
 * Site-wide settings (name, domain, emails, form endpoint) are in site.config.json.
 */
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const OUT = path.join(ROOT, 'dist');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.config.json'), 'utf8'));
// Changes on every build so browsers fetch the latest styles and script.
const ASSET_V = require('crypto').createHash('md5').update(fs.readFileSync(path.join(ROOT, 'assets/css/style.css')) + fs.readFileSync(path.join(ROOT, 'assets/js/main.js'))).digest('hex').slice(0, 8);

// ---------- helpers ----------
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slugify = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const fmtDate = d => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

function rmrf(p) { if (fs.existsSync(p)) fs.rmSync(p, { recursive: true, force: true }); }
function copyDir(src, dst) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dst, { recursive: true });
  for (const f of fs.readdirSync(src)) {
    const s = path.join(src, f), d = path.join(dst, f);
    fs.statSync(s).isDirectory() ? copyDir(s, d) : fs.copyFileSync(s, d);
  }
}
function write(rel, html) {
  const p = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, html);
}

// Front matter: a block between --- lines at the top, with "key: value" lines.
function parseFront(text) {
  const m = text.match(/^---\s*\n([\s\S]*?)\n---\s*\n?/);
  if (!m) return [{}, text];
  const meta = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i < 0) continue;
    const k = line.slice(0, i).trim();
    let v = line.slice(i + 1).trim();
    if (/^\[.*\]$/.test(v)) v = v.slice(1, -1).split(',').map(x => x.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
    else v = v.replace(/^["']|["']$/g, '');
    meta[k] = v;
  }
  return [meta, text.slice(m[0].length)];
}

// ---------- a small Markdown converter ----------
function inline(s) {
  s = esc(s);
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, (m, alt, src, t) =>
    `<figure><img src="${src}" alt="${alt}" loading="lazy">${t || alt ? `<figcaption>${t || alt}</figcaption>` : ''}</figure>`);
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, href) =>
    `<a href="${href}"${/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`);
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  s = s.replace(/\[\^(\d+)\]/g, '<sup class="fn"><a href="#ref-$1">[$1]</a></sup>');
  return s;
}
function markdown(src) {
  const lines = src.replace(/\r/g, '').split('\n');
  const out = []; const toc = [];
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    if (/^```/.test(l)) {
      const buf = []; i++;
      while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
      i++; out.push(`<pre><code>${esc(buf.join('\n'))}</code></pre>`); continue;
    }
    let m;
    if ((m = l.match(/^(#{1,4})\s+(.*)$/))) {
      const lvl = Math.max(2, m[1].length); const id = slugify(m[2]);
      if (lvl === 2) toc.push({ id, t: m[2] });
      out.push(`<h${lvl} id="${id}">${inline(m[2])}</h${lvl}>`); i++; continue;
    }
    if (/^(-{3,}|\*{3,})$/.test(l.trim())) { out.push('<hr>'); i++; continue; }
    if (/^>\s?/.test(l)) {
      const buf = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ''));
      out.push(`<blockquote>${markdown(buf.join('\n')).html}</blockquote>`); continue;
    }
    if (/^\|/.test(l)) {
      const rows = [];
      while (i < lines.length && /^\|/.test(lines[i])) rows.push(lines[i++]);
      const cells = r => r.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      const head = cells(rows[0]); const body = rows.slice(2).map(cells);
      out.push(`<div class="table-wrap"><table><thead><tr>${head.map(h => `<th>${inline(h)}</th>`).join('')}</tr></thead><tbody>${
        body.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      continue;
    }
    if (/^\s*([-*]|\d+\.)\s+/.test(l)) {
      const ordered = /^\s*\d+\./.test(l); const items = [];
      while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i])) {
        let item = lines[i++].replace(/^\s*([-*]|\d+\.)\s+/, '');
        while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*([-*]|\d+\.)\s+/.test(lines[i])) item += ' ' + lines[i++].trim();
        items.push(`<li>${inline(item)}</li>`);
      }
      out.push(ordered ? `<ol>${items.join('')}</ol>` : `<ul>${items.join('')}</ul>`); continue;
    }
    const buf = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|```|>|\||\s*([-*]|\d+\.)\s+)/.test(lines[i])) buf.push(lines[i++].trim());
    out.push(`<p>${inline(buf.join(' '))}</p>`);
  }
  return { html: out.join('\n'), toc };
}

// ---------- layout ----------
const NAV = [
  ['index.html', 'Home'], ['about.html', 'About'], ['facilities.html', 'Planned Lab'],
  ['programmes.html', 'Programmes'], ['research.html', 'Research'], ['people.html', 'People'], ['news.html', 'News'], ['contact.html', 'Contact'],
];
function layout({ title, description, body, current, depth = 0, extraHead = '' }) {
  const up = '../'.repeat(depth);
  const fullTitle = title ? `${title} | ${cfg.shortName}` : `${cfg.name}, ${cfg.place}`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description || cfg.tagline)}">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(description || cfg.tagline)}">
<meta property="og:type" content="website">
<link rel="icon" href="${up}assets/img/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${up}assets/css/style.css?v=${ASSET_V}">
<link rel="alternate" type="application/rss+xml" title="${esc(cfg.shortName)} research articles" href="${up}feed.xml">
${extraHead}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <div class="wrap header-row">
    <a class="brand" href="${up}index.html">
      <img src="${up}assets/img/logo-mark.svg" alt="" width="40" height="40">
      <span><strong>${esc(cfg.shortName)}</strong><small>Centre for Advanced Chip Packaging<br>&amp; OSAT Research, ${esc(cfg.place)}</small></span>
    </a>
    <button class="nav-toggle" aria-expanded="false" aria-controls="site-nav" aria-label="Menu"><span></span><span></span><span></span></button>
    <nav id="site-nav" class="site-nav">
      ${NAV.map(([href, label]) => `<a href="${up}${href}"${current === href ? ' aria-current="page"' : ''}>${label}</a>`).join('\n      ')}
    </nav>
  </div>
</header>
<main id="main">
${body}
</main>
<footer class="site-footer">
  <div class="wrap footer-grid">
    <div>
      <p class="foot-brand"><img src="${up}assets/img/logo-mark.svg" alt="" width="32" height="32"> ${esc(cfg.name)}</p>
      <p class="muted">A shared, open-access facility for chip packaging, test and reliability, founded by the Government of Odisha and Sancode Semi under the O-Chip programme.</p>
    </div>
    <div>
      <h4>Explore</h4>
      ${NAV.slice(1).map(([href, label]) => `<a href="${up}${href}">${label}</a>`).join('\n      ')}
    </div>
    <div>
      <h4>Get in touch</h4>
      <a href="mailto:${esc(cfg.email)}">${esc(cfg.email)}</a>
      <span class="muted">${esc(cfg.address)}</span>
      <a href="${up}feed.xml">Research feed (RSS)</a>
    </div>
  </div>
  <div class="wrap foot-bottom muted">© ${cfg.year} ${esc(cfg.name)}. Articles are published under CC BY 4.0 unless stated otherwise.</div>
</footer>
<script src="${up}assets/js/main.js?v=${ASSET_V}" defer></script>
</body>
</html>`;
}

// ---------- articles ----------
function loadArticles() {
  const dir = path.join(ROOT, 'content/articles');
  return fs.readdirSync(dir).filter(f => f.endsWith('.md') && !f.startsWith('_')).map(f => {
    const [meta, body] = parseFront(fs.readFileSync(path.join(dir, f), 'utf8'));
    if (meta.status === 'draft') return null;
    const words = body.split(/\s+/).filter(Boolean).length;
    const tags = Array.isArray(meta.tags) ? meta.tags : (meta.tags ? [meta.tags] : []);
    return { ...meta, tags, slug: meta.slug || f.replace(/\.md$/, ''), body, minutes: Math.max(1, Math.round(words / 220)) };
  }).filter(Boolean).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

function articleCard(a, up = '') {
  return `<article class="card article-card" data-tags="${esc(a.tags.join('|'))}" data-search="${esc((a.title + ' ' + a.summary + ' ' + a.author + ' ' + a.tags.join(' ')).toLowerCase())}">
  <p class="eyebrow">${esc(a.type || 'Article')} · ${fmtDate(a.date)}</p>
  <h3><a href="${up}articles/${a.slug}.html">${esc(a.title)}</a></h3>
  <p>${esc(a.summary)}</p>
  <p class="byline">${esc(a.author)}${a.affiliation ? `, <span class="muted">${esc(a.affiliation)}</span>` : ''}</p>
  <p class="tags">${a.tags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</p>
</article>`;
}

function articlePage(a, all) {
  const { html, toc } = markdown(a.body);
  const related = all.filter(o => o.slug !== a.slug && o.tags.some(t => a.tags.includes(t))).slice(0, 2);
  const cite = `${a.author} (${(a.date || '').slice(0, 4)}). ${a.title}. ${cfg.name}. ${cfg.baseUrl}/articles/${a.slug}.html`;
  const body = `
<section class="article-hero">
  <div class="wrap narrow">
    <p class="eyebrow"><a href="../research.html">Research</a> · ${esc(a.type || 'Article')}</p>
    <h1>${esc(a.title)}</h1>
    <p class="lede">${esc(a.summary)}</p>
    <p class="byline"><strong>${esc(a.author)}</strong>${a.affiliation ? ` · ${esc(a.affiliation)}` : ''}<br>
    <span class="muted">${fmtDate(a.date)} · ${a.minutes} min read${a.reviewed === 'yes' ? ' · Peer reviewed' : ''}</span></p>
    <p class="tags">${a.tags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</p>
  </div>
</section>
<div class="wrap article-layout">
  ${toc.length > 2 ? `<aside class="toc"><p class="eyebrow">On this page</p>${toc.map(t => `<a href="#${t.id}">${esc(t.t)}</a>`).join('')}</aside>` : '<aside></aside>'}
  <article class="prose">
    ${html}
    <div class="cite-box">
      <p class="eyebrow">Cite this article</p>
      <p id="cite-text">${esc(cite)}</p>
      <button class="btn small ghost" data-copy="#cite-text">Copy citation</button>
    </div>
    ${related.length ? `<h2>Related reading</h2><div class="grid two">${related.map(r => articleCard(r, '../')).join('')}</div>` : ''}
    <div class="callout"><strong>Have research to share?</strong> Students, faculty and industry engineers can write for us. <a href="../research.html#contribute">See how to contribute →</a></div>
  </article>
</div>`;
  return layout({ title: a.title, description: a.summary, body, current: 'research.html', depth: 1,
    extraHead: `<meta name="author" content="${esc(a.author)}"><meta name="citation_title" content="${esc(a.title)}"><meta name="citation_author" content="${esc(a.author)}"><meta name="citation_publication_date" content="${esc((a.date || '').replace(/-/g, '/'))}">` });
}

function researchPage(arts, contributeSection = '') {
  const tags = [...new Set(arts.flatMap(a => a.tags))].sort();
  return `
<section class="page-hero">
  <div class="wrap">
    <p class="eyebrow">Research &amp; articles</p>
    <h1>Ideas from the lab, the line and the classroom</h1>
    <p class="lede">Explainers, research notes and case studies on chip packaging, test and reliability, written by students, faculty and engineers. Have research to share? <a href="#contribute">Write for us</a>.</p>
  </div>
</section>
<section class="section">
  <div class="wrap">
    <div class="filter-bar">
      <input type="search" id="article-search" placeholder="Search articles…" aria-label="Search articles">
      <div class="chips" role="group" aria-label="Filter by topic">
        <button class="chip active" data-tag="">All topics</button>
        ${tags.map(t => `<button class="chip" data-tag="${esc(t)}">${esc(t)}</button>`).join('')}
      </div>
    </div>
    <div class="grid three" id="article-list">
      ${arts.map(a => articleCard(a)).join('\n')}
    </div>
    <p class="empty muted" id="no-results" hidden>No articles match your search yet.</p>
    <p style="margin-top:1.5rem"><a class="btn" href="#contribute">Write for us</a></p>
  </div>
</section>
${contributeSection}`;
}


// ---------- news ----------
// content/news/*.md: coverage elsewhere (with url + source) or the Centre's own announcements (no url: gets its own page).
function loadNews() {
  const dir = path.join(ROOT, 'content/news');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => f.endsWith('.md') && !f.startsWith('_')).map(f => {
    const [meta, body] = parseFront(fs.readFileSync(path.join(dir, f), 'utf8'));
    if (meta.status === 'draft') return null;
    return { ...meta, slug: meta.slug || f.replace(/\.md$/, ''), body };
  }).filter(Boolean).sort((a, b) => (b.date || '').localeCompare(a.date || '') || (!!a.url - !!b.url));
}
function newsHref(n, up = '') { return n.url ? n.url : `${up}news/${n.slug}.html`; }
function newsCard(n, up = '') {
  const ext = !!n.url;
  return `<article class="card news-card">
  <p class="eyebrow">${esc(n.category || (ext ? 'In the news' : 'Announcement'))} · ${esc(n.dateLabel || fmtDate(n.date))}</p>
  <h3><a href="${esc(newsHref(n, up))}"${ext ? ' target="_blank" rel="noopener"' : ''}>${esc(n.title)}</a></h3>
  ${n.summary ? `<p>${esc(n.summary)}</p>` : ''}
  <p class="source">${ext ? `${esc(n.source)} <span aria-hidden="true">↗</span>` : esc(cfg.shortName)}</p>
</article>`;
}
function newsPage(items) {
  const body = `
<section class="page-hero">
  <div class="wrap">
    <p class="eyebrow">News</p>
    <h1>News and announcements</h1>
    <p class="lede">Announcements from the Centre and coverage of its work in the press. Links to other sites open in a new tab.</p>
  </div>
</section>
<section class="section">
  <div class="wrap">
    ${items.length ? `<div class="grid three">${items.map(n => newsCard(n)).join('\n')}</div>` : '<p class="muted">News will appear here soon.</p>'}
    <div class="callout"><strong>Media enquiries.</strong> Write to <a href="mailto:${esc(cfg.email)}">${esc(cfg.email)}</a>.</div>
  </div>
</section>`;
  return layout({ title: 'News', description: 'News and announcements from the Centre for Advanced Chip Packaging & OSAT Research.', body, current: 'news.html' });
}
function newsItemPage(n) {
  const { html } = markdown(n.body);
  const body = `
<section class="article-hero"><div class="wrap narrow">
  <p class="eyebrow"><a href="../news.html">News</a> · ${esc(n.category || 'Announcement')}</p>
  <h1>${esc(n.title)}</h1>
  ${n.summary ? `<p class="lede">${esc(n.summary)}</p>` : ''}
  <p class="muted">${esc(n.dateLabel || fmtDate(n.date))}</p>
</div></section>
<div class="wrap narrow" style="padding:2.5rem 0 4rem"><article class="prose">${html}</article></div>`;
  return layout({ title: n.title, description: n.summary, body, current: 'news.html', depth: 1 });
}


// ---------- people ----------
// content/people/*.md: one person each. "status: draft" keeps a profile off the site until it is approved.
let vars_people = [];
const PEOPLE_GROUPS = ['Technical Committee', 'Leadership', 'Faculty & Fellows', 'Visiting Experts'];
function loadPeople() {
  const dir = path.join(ROOT, 'content/people');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => f.endsWith('.md') && !f.startsWith('_')).map(f => {
    const [meta, body] = parseFront(fs.readFileSync(path.join(dir, f), 'utf8'));
    if (meta.status === 'draft') return null;
    const expertise = Array.isArray(meta.expertise) ? meta.expertise : (meta.expertise ? [meta.expertise] : []);
    return { ...meta, expertise, slug: meta.slug || f.replace(/\.md$/, ''), body, order: Number(meta.order || 99) };
  }).filter(Boolean).sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
}
const initials = n => n.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
function avatar(p, up = '', size = 96) {
  return p.photo
    ? `<img class="avatar" src="${up}${esc(p.photo)}" alt="${esc(p.name)}" width="${size}" height="${size}">`
    : `<span class="avatar avatar-initials" style="width:${size}px;height:${size}px;font-size:${Math.round(size / 2.6)}px" aria-hidden="true">${esc(initials(p.name))}</span>`;
}
const fullName = p => `${p.honorific ? p.honorific + ' ' : ''}${p.name}`;
function personCard(p, up = '') {
  return `<article class="card person-card">
  ${avatar(p, up)}
  <p class="eyebrow">${esc(p.role || '')}</p>
  <h3><a href="${up}people/${p.slug}.html">${esc(fullName(p))}</a></h3>
  <p class="person-title">${esc([p.title, p.organisation].filter(Boolean).join(', '))}</p>
  <p class="tags">${p.expertise.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</p>
</article>`;
}
function peoplePage(people) {
  const groups = PEOPLE_GROUPS.map(g => [g, people.filter(p => (p.group || PEOPLE_GROUPS[0]) === g)]).filter(([, l]) => l.length);
  const body = `
<section class="page-hero">
  <div class="wrap">
    <p class="eyebrow">People</p>
    <h1>The experts behind the Centre</h1>
    <p class="lede">Engineers and industry leaders with decades of experience across semiconductor design, packaging, test and manufacturing guide the Centre's research and programmes.</p>
  </div>
</section>
${groups.map(([g, list], i) => `<section class="section${i % 2 ? ' alt' : ''}">
  <div class="wrap">
    <div class="section-head"><p class="eyebrow">${esc(g)}</p>${g === 'Technical Committee' ? '<h2>Technical Committee</h2><p class="lede">The Committee guides the Centre\'s research roadmap, programmes and lab plans.</p>' : `<h2>${esc(g)}</h2>`}</div>
    <div class="grid three">${list.map(p => personCard(p)).join('\n')}</div>
  </div>
</section>`).join('\n')}
<section class="section${groups.length % 2 ? ' alt' : ''}">
  <div class="wrap"><div class="callout"><strong>Work with us.</strong> Experts who would like to advise, teach or collaborate can write to <a href="mailto:${esc(cfg.email)}">${esc(cfg.email)}</a>.</div></div>
</section>`;
  return layout({ title: 'People', description: 'The Technical Committee and experts of the Centre for Advanced Chip Packaging & OSAT Research.', body, current: 'people.html' });
}
function personPage(p) {
  const { html } = markdown(p.body);
  const body = `
<section class="article-hero"><div class="wrap narrow person-hero">
  ${avatar(p, '../', 132)}
  <div>
    <p class="eyebrow"><a href="../people.html">${esc(p.group || PEOPLE_GROUPS[0])}</a> · ${esc(p.role || '')}</p>
    <h1>${esc(fullName(p))}</h1>
    <p class="lede">${esc([p.title, p.organisation].filter(Boolean).join(', '))}</p>
    ${p.capacity ? `<p class="muted">${esc(p.capacity)}</p>` : ''}
    <p class="tags">${p.expertise.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</p>
    ${p.linkedin ? `<p><a class="btn small ghost" href="${esc(p.linkedin)}" target="_blank" rel="noopener">LinkedIn profile ↗</a></p>` : ''}
  </div>
</div></section>
<div class="wrap narrow" style="padding:2.5rem 0 4rem"><article class="prose">${html}</article></div>`;
  return layout({ title: fullName(p), description: `${fullName(p)}, ${p.role} of the ${p.group || PEOPLE_GROUPS[0]}.`, body, current: 'people.html', depth: 1 });
}

// ---------- build ----------
function build() {
  rmrf(OUT);
  fs.mkdirSync(OUT, { recursive: true });
  copyDir(path.join(ROOT, 'assets'), path.join(OUT, 'assets'));
  copyDir(path.join(ROOT, 'static'), OUT);

  const arts = loadArticles();
  const news = loadNews();
  const people = loadPeople();
  vars_people = people;
  const vars = {
    '{{name}}': esc(cfg.name), '{{shortName}}': esc(cfg.shortName), '{{place}}': esc(cfg.place),
    '{{tagline}}': esc(cfg.tagline), '{{email}}': esc(cfg.email), '{{editorEmail}}': esc(cfg.editorEmail),
    '{{address}}': esc(cfg.address),
    '{{latestArticles}}': arts.slice(0, 3).map(a => articleCard(a)).join('\n'),
    '{{articleCount}}': String(arts.length),
    '{{committee}}': vars_people.filter(p => (p.group || PEOPLE_GROUPS[0]) === 'Technical Committee').slice(0, 4).map(p => personCard(p)).join('\n'),
    '{{latestNews}}': news.length ? news.slice(0, 3).map(n => newsCard(n)).join('\n') : '<p class="muted">News will appear here soon.</p>',
    '{{submissionForm}}': submissionForm(),
  };
  const pagesDir = path.join(ROOT, 'content/pages');
  for (const f of fs.readdirSync(pagesDir).filter(f => f.endsWith('.html'))) {
    let [meta, body] = parseFront(fs.readFileSync(path.join(pagesDir, f), 'utf8'));
    for (const [k, v] of Object.entries(vars)) body = body.split(k).join(v);
    write(f, layout({ title: f === 'index.html' ? '' : meta.title, description: meta.description, body, current: f }));
  }
  let contributeSection = fs.readFileSync(path.join(ROOT, 'content/partials/contribute.html'), 'utf8');
  for (const [k, v] of Object.entries(vars)) contributeSection = contributeSection.split(k).join(v);
  write('research.html', layout({ title: 'Research', description: 'Research articles on chip packaging, test and reliability, and how to write for the Centre.', body: researchPage(arts, contributeSection), current: 'research.html' }));
  // The old Contribute page now lives on the Research page; keep its address working.
  write('contribute.html', `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Research | ${esc(cfg.shortName)}</title><meta http-equiv="refresh" content="0; url=research.html#contribute"><link rel="canonical" href="${cfg.baseUrl}/research.html#contribute"></head><body><p><a href="research.html#contribute">Continue to Research</a></p></body></html>`);
  for (const a of arts) write(`articles/${a.slug}.html`, articlePage(a, arts));
  write('news.html', newsPage(news));
  write('people.html', peoplePage(people));
  for (const p of people) write(`people/${p.slug}.html`, personPage(p));
  for (const n of news.filter(n => !n.url)) write(`news/${n.slug}.html`, newsItemPage(n));

  // RSS feed and sitemap
  const items = arts.map(a => `<item><title>${esc(a.title)}</title><link>${cfg.baseUrl}/articles/${a.slug}.html</link><guid>${cfg.baseUrl}/articles/${a.slug}.html</guid><pubDate>${new Date(a.date + 'T00:00:00Z').toUTCString()}</pubDate><author>${esc(cfg.editorEmail)} (${esc(a.author)})</author><description>${esc(a.summary)}</description></item>`).join('');
  write('feed.xml', `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${esc(cfg.shortName)} research articles</title><link>${cfg.baseUrl}</link><description>${esc(cfg.tagline)}</description>${items}</channel></rss>`);
  const urls = ['', ...NAV.map(n => n[0]).filter(h => h !== 'index.html'), ...arts.map(a => `articles/${a.slug}.html`), ...news.filter(n => !n.url).map(n => `news/${n.slug}.html`), ...people.map(p => `people/${p.slug}.html`)];
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${cfg.baseUrl}/${u}</loc></url>`).join('')}</urlset>`);
  write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${cfg.baseUrl}/sitemap.xml\n`);
  write('404.html', layout({ title: 'Page not found', body: `<section class="page-hero"><div class="wrap"><h1>Page not found</h1><p class="lede">The page you were looking for has moved or does not exist.</p><p><a class="btn" href="/index.html">Go to the home page</a></p></div></section>` }));
  console.log(`Built ${fs.readdirSync(pagesDir).length + 3} pages, ${arts.length} articles, ${news.length} news items and ${people.length} profiles into dist/`);
}

function submissionForm() {
  const fields = `
      <div class="form-grid">
        <label>Full name<input name="name" required autocomplete="name"></label>
        <label>Email<input name="email" type="email" required autocomplete="email"></label>
        <label>Institution or company<input name="affiliation" required></label>
        <label>You are a…
          <select name="role" required>
            <option value="">Choose one</option>
            <option>Undergraduate student</option><option>Postgraduate / PhD student</option>
            <option>Faculty / researcher</option><option>Industry engineer</option><option>Startup founder</option><option>Other</option>
          </select>
        </label>
        <label class="full">Working title<input name="title" required></label>
        <label>Article type
          <select name="type" required>
            <option value="">Choose one</option>
            <option>Explainer</option><option>Research note</option><option>Review</option><option>Case study</option><option>Opinion</option>
          </select>
        </label>
        <label>Main topic
          <select name="topic" required>
            <option value="">Choose one</option>
            <option>Advanced packaging</option><option>Reliability</option><option>Failure analysis</option>
            <option>Test</option><option>Materials &amp; substrates</option><option>Design for packaging</option><option>Skills &amp; industry</option>
          </select>
        </label>
        <label class="full">Abstract (150–250 words)<textarea name="abstract" rows="6" required></textarea></label>
        <label class="full">Link to your draft (Google Drive, OneDrive or similar)<input name="draft_link" type="url" placeholder="https://"></label>
        <label class="check full"><input type="checkbox" name="original" required> This is my original work, I have permission to share any figures or data in it, and my co-authors agree to submission.</label>
        <label class="check full"><input type="checkbox" name="licence" required> If accepted, I agree to publication under the CC BY 4.0 licence.</label>
      </div>`;
  if (cfg.formEndpoint) {
    return `<form class="card form" action="${esc(cfg.formEndpoint)}" method="POST">${fields}
      <button class="btn" type="submit">Submit proposal</button></form>`;
  }
  // No form service set up yet: the form opens the contributor's email app with the details filled in.
  return `<form class="card form" data-mailto="${esc(cfg.editorEmail)}">${fields}
      <button class="btn" type="submit">Send proposal by email</button>
      <p class="muted small">This opens your email app with your proposal filled in. You can also write directly to <a href="mailto:${esc(cfg.editorEmail)}">${esc(cfg.editorEmail)}</a>.</p></form>`;
}

build();

if (process.argv.includes('--serve')) {
  const http = require('http');
  const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.xml': 'application/xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain' };
  http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(OUT, path.normalize(p));
    if (!f.startsWith(OUT) || !fs.existsSync(f)) { res.writeHead(404, { 'Content-Type': types['.html'] }); return res.end(fs.readFileSync(path.join(OUT, '404.html'))); }
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  }).listen(8080, () => console.log('Serving on http://localhost:8080'));
}
