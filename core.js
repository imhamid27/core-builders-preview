/* The Core — Specials engine. A story is data (stories/<slug>.json): {meta, blocks[]}.
   Writers pick blocks and fill fields; no page is ever hand-built. No libraries. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* safe inline markup: **bold**, *italic*, [text](https://url) */
const md = s => esc(s).replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>');
const paras = a => (a || []).map(t => `<p>${md(t)}</p>`).join('');
const img = (src, alt = '', extra = '') => `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" ${extra}>`;
const cap = t => t ? `<figcaption>${esc(t)}</figcaption>` : '';
const h2 = t => t ? `<h2 class="h">${esc(t)}</h2>` : '';
const COLORS = ['biz', 'fin', 'tech'];
const color = c => COLORS.includes(c) ? c : 'biz';

const BLOCKS = {
  hero: (b, s) => {
    const title = esc(b.title).replace(esc(b.accentWord || '\u0000'), w => `<em>${w}</em>`), m = s.meta;
    return `<div class="slab"></div>
      <div class="props" aria-hidden="true">${(b.props || []).slice(0, 4).map((p, i) => `<img class="prop p${i}" src="${esc(p)}" alt="" data-depth="${[.12, .26, .18, .32][i]}">`).join('')}</div>
      <div class="wrap"><div class="copy">
        <p class="kicker">${esc(b.eyebrow)}</p><h1>${title}</h1><p class="dek">${md(b.dek)}</p>
        <p class="meta"><span>${esc(m.byline)}</span><span>${esc(m.readMinutes)} min read</span><span>${esc(m.date)}</span></p>
      </div></div>`;
  },
  chapter: b => `<div class="wrap"><span class="num" aria-hidden="true">${b._n}</span><p class="kicker">Chapter ${b._n}</p><h2>${esc(b.title)}</h2></div>`,
  text: b => `<div class="col">${h2(b.heading)}${paras(b.paragraphs)}</div>`,
  split: b => `<div class="wrap two ${b.side === 'right' ? 'flip' : ''}">
      <figure class="reveal">${img(b.image, b.alt)}${cap(b.caption)}</figure><div class="copy">${h2(b.heading)}${paras(b.paragraphs)}</div></div>`,
  image: b => `<figure class="bleed">${img(b.image, b.alt)}${cap(b.caption)}</figure>`,
  collage: b => `<div class="wrap"><div class="pile n${Math.min(b.images.length, 5)}">${b.images.slice(0, 5).map(i => `<figure class="reveal">${img(i.image, i.caption)}${cap(i.caption)}</figure>`).join('')}</div>${b.note ? `<p class="note">${esc(b.note)}</p>` : ''}</div>`,
  quote: b => `<blockquote class="wrap reveal"><p>“${esc(b.quote)}”</p><cite>${esc(b.cite)}</cite></blockquote>`,
  stats: b => `<div class="wrap grid">${b.items.map(i => `<div class="stat reveal"><b data-count="${esc(i.value)}" ${+i.value > 1900 && +i.value < 2100 ? 'data-year' : ''}>${esc(i.value)}</b><span>${esc(i.label)}</span></div>`).join('')}</div>`,
  columns: b => `<div class="wrap">${h2(b.title)}<div class="grid">${b.items.map(i => `<article class="card reveal">${i.label ? `<p class="kicker">${esc(i.label)}</p>` : ''}<h3>${esc(i.heading)}</h3><p>${md(i.text)}</p></article>`).join('')}</div></div>`,
  stage: b => `<div class="wrap">${h2(b.heading)}<div class="stage"><div class="screen">${b.steps.map((s, i) => `<div class="shot${i ? '' : ' on'}">${s.image ? img(s.image, s.alt) : `<b>${esc(s.big)}</b><span>${esc(s.label)}</span>`}</div>`).join('')}</div>
      <ol>${b.steps.map(s => `<li><div class="card">${s.heading ? `<h3>${esc(s.heading)}</h3>` : ''}<p>${md(s.text)}</p>${s.quote ? `<blockquote>“${esc(s.quote.text)}”<cite>${esc(s.quote.cite)}</cite></blockquote>` : ''}</div></li>`).join('')}</ol></div></div>`,
  dots: b => `<div class="col dotbox reveal"><b class="big">${esc(b.big)}</b><h3>${esc(b.title)}</h3>
      <div class="dots" role="img" aria-label="${esc(b.lit)} of ${esc(b.total)} highlighted">${Array.from({ length: Math.min(b.total, 200) }, (_, i) => `<i class="${i < b.lit ? 'lit' : ''}${i < b.first ? ' first' : ''}" style="--i:${i}"></i>`).join('')}</div><p class="note">${esc(b.note)}</p></div>`,
  chart: b => {
    let body;
    if (b.kind === 'share') body = `<div class="share">${b.items.map(i => `<i style="--v:${+i.value}"></i>`).join('')}</div><ul class="legend">${b.items.map(i => `<li><b>${+i.value}%</b> ${esc(i.label)}</li>`).join('')}</ul>`;
    else { /* kind "columns": one or more stacked series per label */
      const max = b.max || Math.max(...b.labels.map((_, i) => b.series.reduce((a, s) => a + s.values[i], 0)));
      body = `<div class="cols">${b.labels.map((l, i) => `<div><div class="bar" title="${b.series.map(s => esc(s.name) + ': ' + s.values[i]).join(', ')}">${b.series.map((s, k) => `<i class="s${k % 4}" style="--v:${s.values[i] / max}"></i>`).join('')}</div><span>${esc(l)}</span></div>`).join('')}</div>
        <ul class="legend">${b.series.map((s, k) => `<li><i class="s${k % 4}"></i>${esc(s.name)}</li>`).join('')}</ul>`;
    }
    return `<figure class="col chart reveal"><h3>${esc(b.title)}</h3>${body}${cap(b.note)}</figure>`;
  },
  timeline: b => `<div class="pin"><div class="wrap">${h2(b.title)}</div><ol class="track">${b.events.map(e => `<li class="${color(e.accent)}"><b>${esc(e.year)}</b><h3>${esc(e.title)}</h3><p>${md(e.text)}</p></li>`).join('')}</ol></div>`,
  video: b => `<figure class="wrap video">${b.src ? `<video src="${esc(b.src)}" poster="${esc(b.poster || '')}" controls playsinline preload="none" ${b.loop ? 'muted loop data-auto' : ''}></video>` : `<div class="novideo">${b.poster ? img(b.poster) : ''}<span>Video goes here (MP4)</span></div>`}${cap(b.caption)}</figure>`,
  credits: b => `<div class="col"><dl>${b.people.map(p => `<div><dt>${esc(p.role)}</dt><dd>${esc(p.name)}</dd></div>`).join('')}</dl><a class="back" href="builders.html">More Builders stories →</a></div>`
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
  let n = 0, tone = 'biz';
  $('main').innerHTML = s.blocks.filter(b => BLOCKS[b.type]).map(b => {
    if (b.type === 'chapter') { b._n = String(++n).padStart(2, '0'); tone = color(b.color); }
    const id = b.type === 'chapter' ? `id="ch${n}" data-title="${esc(b.short || b.title)}"` : '';
    return `<section class="b b-${b.type} ${tone}" ${id}>${BLOCKS[b.type](b, s)}</section>`;
  }).join('');
  chapters();
}

async function home() {
  const { builders, more = [] } = await get('stories/index.json');
  const list = (await Promise.allSettled(builders.map(async slug => ({ slug, ...await get(`stories/${slug}.json`) })))).filter(r => r.status === 'fulfilled').map(r => r.value);
  $('#list').innerHTML = list.map(({ slug, meta, blocks }) => {
    const c = meta.card || {}, hero = blocks.find(b => b.type === 'hero') || {};
    return `<a class="story ${color(c.color)} reveal" data-kind="Long read" href="index.html?story=${encodeURIComponent(slug)}">
      <div class="art">${(c.props || []).slice(0, 3).map((p, k) => `<img class="prop p${k}" src="${esc(p)}" alt="">`).join('')}</div>
      <div class="info"><p class="kicker">Long read · ${esc(c.company)}</p><h2>${esc(meta.title)}</h2><p>${esc(hero.dek)}</p><p class="meta"><span>${esc(c.founder)}</span><span>${esc(meta.readMinutes)} min read</span><span>${esc(meta.date)}</span></p><span class="go">Read the story →</span></div></a>`;
  }).join('');
  $('#more').innerHTML = more.map((m, i) => `<a class="tile ${COLORS[i % 3]} reveal" data-kind="${esc(m.kind)}" href="${esc(m.url)}" target="_blank" rel="noopener">
      <div class="shot-img">${img(m.image)}</div>
      <div class="info"><p class="kicker">${esc(m.kind)} · ${esc(m.company || m.person)}</p><h3>${esc(m.title)}</h3><p>${esc(m.dek)}</p><p class="meta"><span>${esc(m.person)}</span><span>${esc(m.date)}</span></p></div></a>`).join('');
  $('#archive').hidden = !more.length;
  const kinds = ['All', ...new Set($$('[data-kind]').map(e => e.dataset.kind))];
  const bar = $('#filters');
  bar.innerHTML = kinds.map((k, i) => `<button type="button" aria-pressed="${!i}" data-f="${esc(k)}">${esc(k)}</button>`).join('');
  bar.onclick = e => {
    const f = e.target.dataset.f; if (!f) return;
    $$('button', bar).forEach(b => b.setAttribute('aria-pressed', b === e.target));
    $$('[data-kind]').forEach(c => { c.hidden = f !== 'All' && c.dataset.kind !== f; c.classList.add('in'); });
    $('#archive').hidden = !$$('#more .tile').some(t => !t.hidden);
  };
}

/* chapter marker (corner button + list) and the dash progress in the top bar */
function chapters() {
  const ch = $$('.b-chapter'), nav = $('#chapters');
  if (!ch.length) return;
  $('#segments').innerHTML = ch.map(() => '<i></i>').join('');
  $('ol', nav).innerHTML = ch.map(c => `<li><a href="#${c.id}">${esc(c.dataset.title)}</a></li>`).join('');
  const btn = $('#marker'), set = open => { nav.hidden = !open; btn.setAttribute('aria-expanded', open); };
  btn.onclick = () => set(nav.hidden);
  nav.onclick = e => e.target.closest('a') && set(false);
  addEventListener('keydown', e => e.key === 'Escape' && set(false));
}

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
function motion() {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in'); io.unobserve(e.target);
    $$('[data-count]:not([data-year])', e.target).forEach(el => {
      const end = +el.dataset.count; if (calm || !end) return;
      const t0 = performance.now(), f = t => { const p = Math.min(1, (t - t0) / 1100); el.textContent = Math.round(end * (1 - (1 - p) ** 3)).toLocaleString('en-IN'); p < 1 && requestAnimationFrame(f); };
      requestAnimationFrame(f);
    });
  }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach(e => io.observe(e));
  $$('video[data-auto]').forEach(v => new IntersectionObserver(([e]) => e.isIntersecting && !calm ? v.play().catch(() => {}) : v.pause()).observe(v));

  const wide = matchMedia('(min-width: 900px) and (min-height: 600px)');
  const size = () => $$('.b-timeline').forEach(s => {
    const t = $('.track', s), on = wide.matches && !calm;
    s.classList.toggle('pinned', on);
    s.style.height = on ? `${innerHeight + Math.max(0, t.scrollWidth - innerWidth)}px` : '';
    if (!on) t.style.transform = '';
  });
  let queued = false;
  const frame = () => {
    queued = false;
    const vh = innerHeight, y = scrollY;
    if (!calm) $$('.prop[data-depth]').forEach(p => p.style.translate = `0 ${-y * p.dataset.depth}px`);
    $$('.stage').forEach(st => {
      const line = vh * (innerWidth < 900 ? .75 : .55);
      let k = 0; $$('li', st).forEach((li, i) => { if (li.getBoundingClientRect().top < line) k = i; });
      $$('.shot', st).forEach((s, i) => s.classList.toggle('on', i === k));
    });
    $$('.b-timeline.pinned').forEach(s => {
      const t = $('.track', s), r = s.getBoundingClientRect(), span = r.height - vh;
      if (span > 0) t.style.transform = `translateX(${-Math.min(1, Math.max(0, -r.top / span)) * (t.scrollWidth - innerWidth)}px)`;
    });
    const ch = $$('.b-chapter'), marker = $('#marker');
    if (marker && ch.length) {
      const total = document.documentElement.scrollHeight - vh;
      let cur = -1; ch.forEach((c, i) => { if (c.getBoundingClientRect().top < vh * .5) cur = i; });
      marker.classList.toggle('show', cur >= 0);
      marker.style.setProperty('--p', total ? y / total : 0);
      $('b', marker).textContent = String(Math.max(cur, 0) + 1).padStart(2, '0');
      $$('#segments i').forEach((s, i) => {
        const a = ch[i].offsetTop, z = ch[i + 1]?.offsetTop ?? total + vh * .5;
        s.style.setProperty('--f', Math.min(1, Math.max(0, (y + vh * .5 - a) / (z - a))));
      });
    }
  };
  const tick = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', tick, { passive: true });
  addEventListener('resize', () => { size(); tick(); });
  document.fonts.ready.then(() => { size(); tick(); });
  size(); frame();
}

(document.body.dataset.page === 'home' ? home() : story()).then(motion)
  .catch(() => { ($('#list') || $('main')).innerHTML = '<p class="col" style="padding:8rem 0">This page could not be loaded. Please refresh.</p>'; });
