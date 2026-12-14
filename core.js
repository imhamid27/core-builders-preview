/* The Core — Specials renderer. A story is data (stories/<slug>.json): {meta, blocks[]}.
   Writers pick blocks and fill fields; no page is ever hand-built. This file turns the data into
   the component markup of kit/story.html; kit/story.js (loaded first) adds the behaviour. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* links from data: web addresses only */
const url = u => { try { return ['http:', 'https:'].includes(new URL(u || '#', location.href).protocol) ? esc(u || '#') : '#'; } catch { return '#'; } };
/* safe inline markup: **bold**, *italic*, [text](https://url), [[term|what it means]] */
const md = s => esc(s).replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>')
  .replace(/\[\[([^\]|]+)\|([^\]<"]+)\]\]/g, '<button type="button" class="term" data-tip="$2">$1</button>');
const list = (a, f) => (a || []).map(f).join('');
const paras = a => list(a, t => `<p>${md(t)}</p>`);
const img = (src, alt = '', extra = '') => `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" ${extra}>`;
const cap = t => t ? `<figcaption>${esc(t)}</figcaption>` : '';
const h2 = t => t ? `<h2 class="h">${esc(t)}</h2>` : '';
const kicker = t => t ? `<p class="kicker">${esc(t)}</p>` : '';
const col = html => `<div class="col">${html}</div>`;
const COLORS = ['biz', 'fin', 'tech'];
const color = c => COLORS.includes(c) ? c : 'biz';
const figure = (b, body) => `<figure class="col chart reveal"><h3>${esc(b.title)}</h3>${body}${cap(b.note)}</figure>`;

const BLOCKS = {
  hero: (b, s) => {
    const title = esc(b.title).replace(esc(b.accentWord || '\u0000'), w => `<em>${w}</em>`), m = s.meta;
    return `<div class="slab"></div>
      <div class="props" aria-hidden="true">${list((b.props || []).slice(0, 4), (p, i) => `<img class="prop p${i}" src="${esc(p)}" alt="" data-depth="${[.12, .26, .18, .32][i]}">`)}</div>
      <div class="wrap"><div class="copy">
        ${kicker(b.eyebrow)}<h1>${title}</h1><p class="dek">${md(b.dek)}</p>
        <p class="meta"><span>${esc(m.byline)}</span><span>${esc(m.readMinutes)} min read</span><span>${esc(m.date)}</span></p>
      </div></div>`;
  },

  /* text */
  chapter: b => `<div class="wrap"><span class="num" aria-hidden="true"></span><p class="kicker"></p><h2>${esc(b.title)}</h2></div>`,
  takeaways: b => col(`<div class="takeaways reveal">${kicker(b.title || 'In short')}<ul>${list(b.points, p => `<li>${md(p)}</li>`)}</ul></div>`),
  text: b => col(h2(b.heading) + paras(b.paragraphs)),
  quote: b => `<blockquote class="wrap reveal"><p>“${esc(b.quote)}”</p><cite>${esc(b.cite)}</cite></blockquote>`,
  callout: b => col(`<aside class="callout reveal">${kicker(b.label || 'Explainer')}<h3>${esc(b.title)}</h3>${paras(b.paragraphs)}</aside>`),
  list: b => col(`${h2(b.title)}<ol class="numbered">${list(b.items, i => `<li><strong>${esc(i.title)}</strong> ${md(i.text)}</li>`)}</ol>`),
  qa: b => col(`${h2(b.title)}<dl class="qa">${list(b.items, i => `<dt>${esc(i.q)}</dt><dd>${md(i.a)}</dd>`)}</dl>`),
  faq: b => col(h2(b.title) + list(b.items, i => `<details><summary>${esc(i.q)}</summary><p>${md(i.a)}</p></details>`)),
  tabs: b => `<div class="col" data-tabs>${h2(b.title)}<div role="tablist">${list(b.items, i => `<button type="button" role="tab">${esc(i.label)}</button>`)}</div>${list(b.items, i => `<div role="tabpanel">${paras(i.paragraphs)}</div>`)}</div>`,
  profile: b => `<div class="wrap"><div class="profile reveal">${img(b.image, b.alt || b.name)}<div>${kicker(b.label)}<h3>${esc(b.name)}</h3><p>${md(b.bio)}</p><dl>${list(b.facts, f => `<dt>${esc(f.label)}</dt><dd>${esc(f.value)}</dd>`)}</dl></div></div></div>`,

  /* pictures and media */
  split: b => `<div class="wrap two ${b.side === 'right' ? 'flip' : ''}">
      <figure class="reveal">${img(b.image, b.alt)}${cap(b.caption)}</figure><div class="copy">${h2(b.heading)}${paras(b.paragraphs)}</div></div>`,
  image: b => `<figure class="bleed">${img(b.image, b.alt)}${cap(b.caption)}</figure>`,
  gallery: b => `<div data-gallery><div class="track-x" tabindex="0" aria-label="Photo gallery">${list(b.images, i => `<figure>${img(i.image, i.alt || i.caption)}${cap(i.caption)}</figure>`)}</div>
      <div class="g-nav"><button type="button" data-prev aria-label="Previous picture">←</button><span data-count-label aria-live="polite"></span><button type="button" data-next aria-label="Next picture">→</button></div></div>`,
  collage: b => `<div class="wrap"><div class="pile n${Math.min(b.images.length, 5)}">${list(b.images.slice(0, 5), i => `<figure class="reveal">${img(i.image, i.caption)}${cap(i.caption)}</figure>`)}</div>${b.note ? `<p class="note">${esc(b.note)}</p>` : ''}</div>`,
  compare: b => `<figure class="col"><div class="ba">${img(b.before, b.beforeAlt || 'Before')}${img(b.after, b.afterAlt || 'After')}<input type="range" min="0" max="100" value="50" aria-label="Drag to compare before and after"></div>${cap(b.caption)}</figure>`,
  hotspots: b => `<figure class="col"><div class="spots">${img(b.image, b.alt)}${list(b.points, (p, i) => `<div class="spot" style="--x:${+p.x}%;--y:${+p.y}%"><button type="button" aria-expanded="false">${i + 1}</button><p hidden>${esc(p.text)}</p></div>`)}</div>${cap(b.caption)}</figure>`,
  video: b => `<figure class="wrap video">${b.src ? `<video src="${esc(b.src)}" poster="${esc(b.poster || '')}" controls playsinline preload="none" ${b.loop ? 'muted loop data-auto' : ''}></video>` : `<div class="novideo">${b.poster ? img(b.poster) : ''}<span>Video goes here (MP4)</span></div>`}${cap(b.caption)}</figure>`,
  audio: b => col(`<div class="audio">${kicker(b.label || 'Listen')}<h3>${esc(b.title)}</h3><audio controls preload="none" ${b.src ? `src="${esc(b.src)}"` : ''}></audio></div>`),
  embed: b => `<figure class="wrap video"><div class="embed" data-embed="${esc(b.url)}" data-embed-title="${esc(b.title)}"><button type="button" class="btn">Load video</button></div>${cap(b.caption)}</figure>`,

  /* data */
  stats: b => `<div class="wrap grid">${list(b.items, i => `<div class="stat reveal"><b data-count="${esc(i.value)}" ${+i.value > 1900 && +i.value < 2100 ? 'data-year' : ''}>${esc(i.value)}</b><span>${esc(i.label)}</span></div>`)}</div>`,
  columns: b => `<div class="wrap">${h2(b.title)}<div class="grid ${b.items.some(i => i.points) ? 'compare' : ''}">${list(b.items, i => `<article class="card reveal">${kicker(i.label)}<h3>${esc(i.heading)}</h3>${i.text ? `<p>${md(i.text)}</p>` : ''}${i.points ? `<ul>${list(i.points, p => `<li>${md(p)}</li>`)}</ul>` : ''}</article>`)}</div></div>`,
  dots: b => `<div class="col dotbox reveal"><b class="big">${esc(b.big)}</b><h3>${esc(b.title)}</h3>
      <div class="dots" role="img" aria-label="${esc(b.lit)} of ${esc(b.total)} highlighted">${Array.from({ length: Math.min(b.total, 200) }, (_, i) => `<i class="${i < b.lit ? 'lit' : ''}${i < b.first ? ' first' : ''}" style="--i:${i}"></i>`).join('')}</div><p class="note">${esc(b.note)}</p></div>`,
  chart: b => {
    if (b.kind === 'share') return figure(b, `<div class="share">${list(b.items, i => `<i style="--v:${+i.value}"></i>`)}</div><ul class="legend">${list(b.items, i => `<li><b>${+i.value}%</b> ${esc(i.label)}</li>`)}</ul>`);
    if (b.kind === 'bars') { /* rankings: the longest bar is the largest value */
      const max = b.max || Math.max(...b.items.map(i => +i.value)) || 1;
      return figure(b, `<ul class="hbars">${list(b.items, i => `<li><span>${esc(i.label)}</span><i style="--v:${i.value / max * 100}"></i><b>${esc(i.display ?? i.value)}</b></li>`)}</ul>`);
    }
    if (b.kind === 'line') return `<figure class="col chart reveal line" data-values="${list(b.values, (v, i) => (i ? ',' : '') + +v)}" data-labels="${esc(b.labels.map(l => String(l).replace(/,/g, ' ')).join(','))}"><h3>${esc(b.title)}</h3><svg viewBox="0 0 600 240" role="img" aria-label="${esc(b.alt || b.title)}"></svg>${cap(b.note)}</figure>`;
    /* kind "columns": one or more stacked series per label */
    const max = b.max || Math.max(...b.labels.map((_, i) => b.series.reduce((a, s) => a + s.values[i], 0)));
    return figure(b, `<div class="cols">${list(b.labels, (l, i) => `<div><div class="bar" title="${b.series.map(s => esc(s.name) + ': ' + esc(s.values[i])).join(', ')}">${list(b.series, (s, k) => `<i class="s${k % 4}" style="--v:${s.values[i] / max}"></i>`)}</div><span>${esc(l)}</span></div>`)}</div>
      <ul class="legend">${list(b.series, (s, k) => `<li><i class="s${k % 4}"></i>${esc(s.name)}</li>`)}</ul>`);
  },
  table: b => `<figure class="col chart"><h3>${esc(b.title)}</h3><div class="table-scroll"><table data-sortable><thead><tr>${list(b.headings, h => `<th><button type="button">${esc(h)}</button></th>`)}</tr></thead><tbody>${list(b.rows, r => `<tr>${list(r, c => `<td>${esc(c)}</td>`)}</tr>`)}</tbody></table></div>${cap(b.note)}</figure>`,

  /* storytelling */
  stage: b => `<div class="wrap">${h2(b.heading)}<div class="stage"><div class="screen">${list(b.steps, (s, i) => `<div class="shot${i ? '' : ' on'}">${s.image ? img(s.image, s.alt) : `<b>${esc(s.big)}</b><span>${esc(s.label)}</span>`}</div>`)}</div>
      <ol>${list(b.steps, s => `<li><div class="card">${s.heading ? `<h3>${esc(s.heading)}</h3>` : ''}<p>${md(s.text)}</p>${s.quote ? `<blockquote>“${esc(s.quote.text)}”<cite>${esc(s.quote.cite)}</cite></blockquote>` : ''}</div></li>`)}</ol></div></div>`,
  steps: b => col(`${h2(b.title)}<ol class="steps">${list(b.items, i => `<li><h3>${esc(i.title)}</h3><p>${md(i.text)}</p></li>`)}</ol>`),
  timeline: b => `<div class="pin"><div class="wrap">${h2(b.title)}</div><ol class="track">${list(b.events, e => `<li class="${color(e.accent)}"><b>${esc(e.year)}</b><h3>${esc(e.title)}</h3><p>${md(e.text)}</p></li>`)}</ol></div>`,

  /* end of story */
  share: () => `<div class="col share-row"><button type="button" class="btn" data-share>Share this story</button><button type="button" class="btn" data-copy>Copy link</button></div>`,
  newsletter: b => col(`<div class="newsletter"><h2>${esc(b.title)}</h2><form action="${url(b.action)}" method="post"><input type="email" name="email" required placeholder="Your email" aria-label="Your email"><button type="submit" class="btn">${esc(b.button || 'Subscribe')}</button></form></div>`),
  related: b => `<div class="wrap">${h2(b.title || 'Read next')}<div class="related">${list(b.items, i => `<a class="reveal" href="${url(i.url)}">${img(i.image)}<div>${kicker(i.kind)}<h3>${esc(i.title)}</h3></div></a>`)}</div></div>`,
  credits: (b, s) => {
    const sec = s.meta.section;
    return col(`<dl>${list(b.people, p => `<div><dt>${esc(p.role)}</dt><dd>${esc(p.name)}</dd></div>`)}</dl>${sec?.url ? `<a class="back" href="${url(sec.url)}">More ${esc(sec.name)} stories →</a>` : ''}`);
  }
};

const get = async u => { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw new Error(u); return r.json(); };

async function story() {
  const inline = $('#story-data'); /* a CMS can print the story JSON into the page */
  let s;
  if (inline) s = JSON.parse(inline.textContent);
  else {
    const slug = new URLSearchParams(location.search).get('story') || document.body.dataset.story;
    if (!/^[\w-]+$/.test(slug)) throw new Error('bad slug');
    s = await get(`stories/${slug}.json`);
  }
  document.title = s.meta.title + ' — The Core';

  /* the section (Builders, Markets, …) comes from the story */
  const sec = s.meta.section, label = $('.top .section');
  if (label && sec?.name) { label.textContent = sec.name; label.href = sec.url || '#'; label.hidden = false; }

  let n = 0, tone = color(s.meta.color);
  $('main').innerHTML = s.blocks.filter(b => BLOCKS[b.type]).map(b => {
    if (b.type === 'chapter') { n++; tone = color(b.color); }
    const id = b.type === 'chapter' ? `id="ch${n}" data-title="${esc(b.short || b.title)}"` : '';
    return `<section class="b b-${b.type} ${tone}" ${id}>${BLOCKS[b.type](b, s)}</section>`;
  }).join('');
}

async function home() {
  const data = await get('stories/index.json'), { more = [] } = data, slugs = data.stories || data.builders;
  const found = (await Promise.allSettled(slugs.map(async slug => ({ slug, ...await get(`stories/${slug}.json`) })))).filter(r => r.status === 'fulfilled').map(r => r.value);
  $('#list').innerHTML = found.map(({ slug, meta, blocks }) => {
    const c = meta.card || {}, hero = blocks.find(b => b.type === 'hero') || {};
    return `<a class="story ${color(c.color)} reveal" data-kind="Long read" href="index.html?story=${encodeURIComponent(slug)}">
      <div class="art">${list((c.props || []).slice(0, 3), (p, k) => `<img class="prop p${k}" src="${esc(p)}" alt="">`)}</div>
      <div class="info"><p class="kicker">Long read · ${esc(c.company)}</p><h2>${esc(meta.title)}</h2><p>${esc(hero.dek)}</p><p class="meta"><span>${esc(c.founder)}</span><span>${esc(meta.readMinutes)} min read</span><span>${esc(meta.date)}</span></p><span class="go">Read the story →</span></div></a>`;
  }).join('');
  $('#more').innerHTML = list(more, (m, i) => `<a class="tile ${COLORS[i % 3]} reveal" data-kind="${esc(m.kind)}" href="${url(m.url)}" target="_blank" rel="noopener">
      <div class="shot-img">${img(m.image)}</div>
      <div class="info"><p class="kicker">${esc(m.kind)} · ${esc(m.company || m.person)}</p><h3>${esc(m.title)}</h3><p>${esc(m.dek)}</p><p class="meta"><span>${esc(m.person)}</span><span>${esc(m.date)}</span></p></div></a>`);
  $('#archive').hidden = !more.length;
  const kinds = ['All', ...new Set($$('[data-kind]').map(e => e.dataset.kind))];
  const bar = $('#filters');
  bar.innerHTML = list(kinds, (k, i) => `<button type="button" aria-pressed="${!i}" data-f="${esc(k)}">${esc(k)}</button>`);
  bar.onclick = e => {
    const f = e.target.dataset.f; if (!f) return;
    $$('button', bar).forEach(b => b.setAttribute('aria-pressed', b === e.target));
    $$('[data-kind]').forEach(c => { c.hidden = f !== 'All' && c.dataset.kind !== f; c.classList.add('in'); });
    $('#archive').hidden = !$$('#more .tile').some(t => !t.hidden);
  };
}

(document.body.dataset.page === 'home' ? home() : story()).then(() => CoreStory())
  .catch(() => { ($('#list') || $('main')).innerHTML = '<p class="col" style="padding:8rem 0">This page could not be loaded. Please refresh.</p>'; });
