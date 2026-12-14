/* The Core — story components. Behaviour only: it works on whatever HTML is on the page.
   Every component is optional and can be used any number of times. No libraries.
   Static pages: it starts by itself. Pages that build their HTML first (core.js): load with
   data-manual and call CoreStory() once the HTML is in place. */
window.CoreStory = () => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = v => Math.min(1, Math.max(0, v));

  /* chapters: numbers, top-bar dashes and the navigator list */
  const chapters = $$('.b-chapter');
  chapters.forEach((c, i) => {
    const n = String(i + 1).padStart(2, '0');
    c.id ||= `ch${i + 1}`;
    $('.num', c).textContent = n;
    $('.kicker', c).textContent = `Chapter ${n}`;
  });
  const segments = $('#segments'), marker = $('#marker'), nav = $('#chapters');
  if (segments) segments.innerHTML = '<i></i>'.repeat(chapters.length);
  if (marker && nav) {
    chapters.forEach(c => {
      const a = document.createElement('a'), li = document.createElement('li');
      a.href = `#${c.id}`; a.textContent = c.dataset.title || $('h2', c).textContent;
      li.append(a); $('ol', nav).append(li);
    });
    const open = v => { nav.hidden = !v; marker.setAttribute('aria-expanded', v); };
    marker.addEventListener('click', () => open(nav.hidden));
    nav.addEventListener('click', e => e.target.closest('a') && open(false));
    addEventListener('keydown', e => e.key === 'Escape' && open(false));
  }

  /* dot grid */
  $$('.dots[data-total]').forEach(d => {
    const { total, lit } = d.dataset;
    d.innerHTML = Array.from({ length: Math.min(+total, 200) }, (_, i) => `<i class="${i < +lit ? 'lit' : ''}" style="--i:${i}"></i>`).join('');
  });

  /* line chart */
  $$('.line[data-values]').forEach(f => {
    const v = f.dataset.values.split(',').map(Number), labels = (f.dataset.labels || '').split(',');
    const max = Math.max(...v) || 1;
    const pts = v.map((n, i) => [30 + i * (540 / Math.max(1, v.length - 1)), 190 - (n / max) * 160]);
    $('svg', f).innerHTML = `<polyline pathLength="1" points="${pts.join(' ')}"/>` + pts.map(([x, y], i) =>
      `<circle cx="${x}" cy="${y}" r="6"/><text x="${x}" y="${y - 14}">${v[i]}</text><text x="${x}" y="225"></text>`).join('');
    $$('text:nth-of-type(even)', $('svg', f)).forEach((t, i) => t.textContent = labels[i] || '');
  });

  /* appear on scroll, count up */
  const seen = new IntersectionObserver(es => es.forEach(({ isIntersecting, target }) => {
    if (!isIntersecting) return;
    target.classList.add('in'); seen.unobserve(target);
    $$('[data-count]:not([data-year])', target).forEach(el => {
      const end = +el.dataset.count; if (calm || !end) return;
      const t0 = performance.now();
      const step = t => {
        const p = clamp((t - t0) / 1100);
        el.textContent = Math.round(end * (1 - (1 - p) ** 3)).toLocaleString('en-IN');
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach(e => seen.observe(e));

  /* silent clips play only while on screen */
  $$('video[data-auto]').forEach(v => new IntersectionObserver(([e]) =>
    e.isIntersecting && !calm ? v.play().catch(() => {}) : v.pause()).observe(v));

  /* gallery */
  $$('[data-gallery]').forEach(g => {
    const track = $('.track-x', g), items = $$('figure', track), prev = $('[data-prev]', g), next = $('[data-next]', g);
    let at = 0;
    const show = i => {
      at = Math.min(items.length - 1, Math.max(0, i));
      $('[data-count-label]', g).textContent = `${at + 1} / ${items.length}`;
      prev.disabled = at === 0; next.disabled = at === items.length - 1;
    };
    const go = i => {
      show(i);
      const f = items[at];
      track.scrollTo({ left: f.offsetLeft - track.offsetLeft - (track.clientWidth - f.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
    };
    prev.addEventListener('click', () => go(at - 1));
    next.addEventListener('click', () => go(at + 1));
    /* keep the counter right when the reader swipes */
    const io = new IntersectionObserver(es => es.forEach(e => e.intersectionRatio > .9 && show(items.indexOf(e.target))), { root: track, threshold: .9 });
    items.forEach(f => io.observe(f));
    show(0);
  });

  /* before / after */
  $$('.ba input').forEach(r => r.addEventListener('input', () => r.parentElement.style.setProperty('--pos', `${r.value}%`)));

  /* hotspots: one open at a time */
  const closeSpots = except => $$('.spot button').forEach(b => {
    if (b === except) return;
    b.setAttribute('aria-expanded', 'false'); b.nextElementSibling.hidden = true;
  });
  $$('.spot button').forEach(b => b.addEventListener('click', e => {
    e.stopPropagation(); closeSpots(b);
    const tip = b.nextElementSibling;
    tip.hidden = !tip.hidden; b.setAttribute('aria-expanded', !tip.hidden);
  }));
  addEventListener('click', () => closeSpots());
  addEventListener('keydown', e => e.key === 'Escape' && closeSpots());

  /* embed: load the third-party player only on click */
  $$('.embed[data-embed]').forEach(box => $('button', box).addEventListener('click', e => {
    const url = box.dataset.embed;
    if (!url.startsWith('https://')) { e.target.textContent = 'No video added yet'; return; }
    const f = document.createElement('iframe');
    f.src = url; f.title = box.dataset.embedTitle || 'Embedded content';
    f.allow = 'autoplay; fullscreen; picture-in-picture'; f.allowFullscreen = true;
    box.replaceChildren(f);
  }));

  /* tabs */
  $$('[data-tabs]').forEach((box, n) => {
    const tabs = $$('[role=tab]', box), panels = $$('[role=tabpanel]', box);
    const pick = i => tabs.forEach((t, k) => {
      t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; panels[k].hidden = k !== i;
    });
    tabs.forEach((t, i) => {
      t.id = `tab${n}-${i}`; panels[i].id = `panel${n}-${i}`;
      t.setAttribute('aria-controls', panels[i].id); panels[i].setAttribute('aria-labelledby', t.id);
      t.addEventListener('click', () => pick(i));
      t.addEventListener('keydown', e => {
        const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return;
        const k = (i + d + tabs.length) % tabs.length; pick(k); tabs[k].focus();
      });
    });
    pick(0);
  });

  /* sortable table */
  $$('table[data-sortable]').forEach(table => $$('th', table).forEach((th, col) => th.addEventListener('click', () => {
    const up = th.getAttribute('aria-sort') !== 'ascending';
    $$('th', table).forEach(h => h.removeAttribute('aria-sort'));
    th.setAttribute('aria-sort', up ? 'ascending' : 'descending');
    const body = $('tbody', table), val = tr => tr.cells[col].textContent.trim();
    $$('tr', body).sort((a, b) => val(a).localeCompare(val(b), 'en', { numeric: true }) * (up ? 1 : -1)).forEach(tr => body.append(tr));
  })));

  /* share and copy link */
  const copy = async btn => {
    const label = btn.textContent;
    try { await navigator.clipboard.writeText(location.href); btn.textContent = 'Link copied'; }
    catch { btn.textContent = 'Copy from the address bar'; }
    setTimeout(() => btn.textContent = label, 2000);
  };
  $$('[data-copy]').forEach(b => b.addEventListener('click', () => copy(b)));
  $$('[data-share]').forEach(b => b.addEventListener('click', () =>
    navigator.share ? navigator.share({ title: document.title, url: location.href }).catch(() => {}) : copy(b)));

  /* scroll-linked: progress, parallax, stage, steps, timeline, chapter marker */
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
    const vh = innerHeight, y = scrollY, total = document.documentElement.scrollHeight - vh;
    const bar = $('#progress');
    if (bar) bar.style.transform = `scaleX(${clamp(y / (total || 1))})`;
    if (!calm) $$('.prop[data-depth]').forEach(p => p.style.translate = `0 ${-y * p.dataset.depth}px`);
    $$('.stage').forEach(st => {
      const line = vh * (innerWidth < 900 ? .75 : .55);
      let k = 0; $$('li', st).forEach((li, i) => { if (($('.card', li) || li).getBoundingClientRect().top < line) k = i; });
      $$('.shot', st).forEach((s, i) => s.classList.toggle('on', i === k));
    });
    $$('.steps').forEach(s => {
      const r = s.getBoundingClientRect();
      s.style.setProperty('--fill', calm ? 1 : clamp((vh * .7 - r.top) / r.height));
    });
    $$('.b-timeline.pinned').forEach(s => {
      const t = $('.track', s), r = s.getBoundingClientRect(), span = r.height - vh;
      if (span > 0) t.style.transform = `translateX(${-clamp(-r.top / span) * (t.scrollWidth - innerWidth)}px)`;
    });
    if (!chapters.length) return;
    let cur = -1; chapters.forEach((c, i) => { if (c.getBoundingClientRect().top < vh * .5) cur = i; });
    if (marker) {
      marker.classList.toggle('show', cur >= 0);
      marker.style.setProperty('--p', y / (total || 1));
      $('b', marker).textContent = String(Math.max(cur, 0) + 1).padStart(2, '0');
    }
    if (segments) $$('i', segments).forEach((s, i) => {
      const top = el => el.getBoundingClientRect().top + y;
      const a = top(chapters[i]), z = chapters[i + 1] ? top(chapters[i + 1]) : total + vh * .5;
      s.style.setProperty('--f', clamp((y + vh * .5 - a) / (z - a)));
    });
  };
  const tick = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', tick, { passive: true });
  addEventListener('resize', () => { size(); tick(); });
  addEventListener('load', () => { size(); tick(); });
  document.fonts.ready.then(() => { size(); tick(); });
  size(); frame();
};
if (!document.currentScript.hasAttribute('data-manual')) CoreStory();
