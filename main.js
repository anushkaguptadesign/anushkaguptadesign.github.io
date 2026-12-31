/* Anushka Gupta, portfolio. Movement and small helpers. Every page still reads without this file. */
{
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const clamp = (n) => Math.min(1, Math.max(0, n));

  /* ---------- how fast is the visitor? More than two screens a second counts as quick ---------- */
  let quick = false;
  let was = { y: scrollY, t: 0 };
  addEventListener('scroll', () => {
    const t = performance.now();
    if (t - was.t < 80) return;
    quick = t - was.t < 400 && Math.abs(scrollY - was.y) / (t - was.t) > innerHeight * 0.002;
    was = { y: scrollY, t };
  }, { passive: true });

  /* ---------- arrivals: [data-in] gets .in once it is on screen; neighbours follow one after another.
     For a quick visitor they arrive at once and faster (.quick), so nobody scrolls past an empty spot ---------- */
  const arrivals = $$('[data-in]');
  if (calm || !('IntersectionObserver' in window)) arrivals.forEach((el) => el.classList.add('in'));
  else {
    const seen = new IntersectionObserver((list) => {
      let n = 0;
      list.forEach((e) => {
        if (!e.isIntersecting) return;
        if (!e.target.style.getPropertyValue('--i')) e.target.style.setProperty('--i', n++);
        e.target.classList.toggle('quick', quick);
        e.target.classList.add('in');
        seen.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    arrivals.forEach((el) => seen.observe(el));
  }

  /* ---------- scenes: [data-scene="pass"] counts 0 to 1 while an element crosses the screen,
     [data-scene="pin"] counts 0 to 1 while its sticky stage is held. The number is eased, so motion stays smooth.
     A held scene is complete a little before the stage lets go (HOLD), so there is a moment to look at it.
     A scene also carries the class .on while it is near the screen: moving pieces get their own layer only then.
     A scene marked data-quiet does not use --p: its track (sideways run) or its drifting .p pieces are moved directly,
     which is much lighter on phones when nothing else inside needs the number. ---------- */
  const HOLD = 0.92;
  const scenes = calm ? [] : $$('[data-scene]').map((el) => ({
    el, pin: el.dataset.scene === 'pin', now: null, last: '', on: false,
    run: el.classList.contains('run'), track: 'quiet' in el.dataset ? el.querySelector('.run__track') : null,
    pieces: 'quiet' in el.dataset && !el.classList.contains('run')
      ? $$('.p', el).map((p) => ({ p, f: Number(p.style.getPropertyValue('--f')) })).filter((d) => d.f) : null,
  }));
  const bar = document.querySelector('.bar');
  const runs = $$('.run');
  const measure = () => runs.forEach((run) => {
    const live = !calm && innerWidth > 760 && innerHeight > 480;
    run.classList.toggle('live', live);
    if (!live) run.querySelector('.run__track').style.transform = '';
    if (!live) return;
    run.len = Math.max(0, run.querySelector('.run__track').scrollWidth - root.clientWidth);
    run.style.setProperty('--len', `${run.len}px`);
  });
  let tape = scrollY;
  let going = false;
  let before = 0;
  const frame = (t) => {
    const ms = before ? Math.min(64, t - before) : 16.7;      // same speed on every screen, whatever its refresh rate
    const ease = 1 - Math.exp(-ms * 0.0083);
    before = t;
    let busy = false;
    const vh = innerHeight;
    const reads = scenes.map((s) => s.el.getBoundingClientRect());
    scenes.forEach((s, i) => {
      const r = reads[i];
      const near = r.bottom > -vh * 0.25 && r.top < vh * 1.25;
      if (near !== s.on) { s.on = near; s.el.classList.toggle('on', near); }
      if (r.bottom < -90 || r.top > vh + 90) { s.now = null; return; }
      if (s.run && !s.el.classList.contains('live')) return;
      const goal = clamp(s.pin ? -(r.top - 58) / Math.max(1, r.height - vh) / HOLD : (vh - r.top) / (vh + r.height));
      s.now = s.now === null ? goal : s.now + (goal - s.now) * ease;
      if (Math.abs(goal - s.now) > 0.0004) busy = true; else s.now = goal;
      const text = s.now.toFixed(4);
      if (text === s.last) return;
      s.last = text;
      if (s.track) s.track.style.transform = `translateX(${(-s.now * s.el.len).toFixed(1)}px)`;
      else if (s.pieces) {
        const top = r.top + scrollY;
        const rest = top < vh ? clamp((vh - top) / (vh + r.height)) : 0.5;   // a scene on the first screen starts exactly in place
        s.pieces.forEach((d) => { d.p.style.transform = `translateY(calc(${((rest - s.now) * d.f).toFixed(3)} * var(--u)))`; });
      }
      else s.el.style.setProperty('--p', text);
    });
    tape += (scrollY - tape) * ease;
    if (Math.abs(scrollY - tape) > 0.4) busy = true;
    if (bar && !calm) bar.style.backgroundPositionX = `${(tape * -0.55).toFixed(1)}px`;
    going = busy;
    if (busy) requestAnimationFrame(frame);
  };
  const wake = () => { if (!going) { going = true; before = 0; requestAnimationFrame(frame); } };
  measure();
  wake();
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', () => { measure(); wake(); });
  addEventListener('load', () => { measure(); wake(); });
  // keyboard: bring a box in a sideways run into view when it receives focus
  runs.forEach((run) => run.addEventListener('focusin', (e) => {
    if (!run.classList.contains('live') || !e.target.matches(':focus-visible')) return;
    const track = run.querySelector('.run__track');
    const x = e.target.getBoundingClientRect().left - track.getBoundingClientRect().left - innerWidth * 0.2;
    scrollTo({ top: run.offsetTop - 58 + clamp(x / Math.max(1, track.scrollWidth - innerWidth)) * (run.offsetHeight - innerHeight) * HOLD, behavior: 'auto' });
  }));

  /* pictures that wait at the side of a sideways scene are fetched as soon as the scene comes near, so nothing slides in empty */
  if ('IntersectionObserver' in window) {
    const soon = new IntersectionObserver((list) => list.forEach((e) => {
      if (!e.isIntersecting) return;
      soon.unobserve(e.target);
      if (!e.target.matches('.run:not(.live)')) $$('img[loading="lazy"]', e.target).forEach((img) => { img.loading = 'eager'; });
    }), { rootMargin: '150% 0px' });
    $$('.run, .walk, .rail').forEach((el) => soon.observe(el));
  }

  /* once the first screen is there, all other pictures are fetched too, nearest first and six at a time, so they are
     ready before the visitor gets to them. Not for visitors whose browser is set to save data. */
  if (!navigator.connection?.saveData) addEventListener('load', () => setTimeout(() => {
    const wait = $$('img[loading="lazy"]').map((img) => ({ img, far: Math.abs(img.getBoundingClientRect().top) })).sort((a, b) => a.far - b.far).map((d) => d.img);
    const next = () => {
      const img = wait.shift();
      if (!img) return;
      if (img.complete && img.naturalWidth) { next(); return; }
      img.addEventListener('load', next, { once: true });
      img.addEventListener('error', next, { once: true });
      img.loading = 'eager';
    };
    for (let i = 0; i < 6; i++) next();
  }, 150));

  /* pointing at a box, or pausing on it on a phone, already fetches the cover of its page */
  const cover = (box) => {
    const sizes = box.dataset.cover;
    if (!sizes || navigator.connection?.saveData) return;
    delete box.dataset.cover;
    box.querySelectorAll('.fig').forEach((f) => { const img = new Image(); img.sizes = sizes; img.srcset = f.srcset; });
  };
  $$('.box').forEach((box) => box.addEventListener('focus', () => cover(box)));

  /* ---------- pieces on a [data-table] can be picked up and moved ---------- */
  if (mouse) {
    let top = 10;
    $$('[data-table]').forEach((table) => {
      table.addEventListener('dragstart', (e) => e.preventDefault());
      table.addEventListener('pointerdown', (e) => {
        const el = e.target.closest('.p');
        if (!el || e.button || !table.contains(el)) return;
        const from = { x: e.clientX - (Number(el.dataset.dx) || 0), y: e.clientY - (Number(el.dataset.dy) || 0) };
        let moved = false;
        const move = (m) => {
          const dx = m.clientX - from.x;
          const dy = m.clientY - from.y;
          if (!moved && Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) < 5) return;
          if (!moved) { moved = true; el.classList.add('held'); el.setPointerCapture(e.pointerId); }
          el.dataset.dx = dx; el.dataset.dy = dy;
          el.style.translate = `${dx}px ${dy}px`;
        };
        const end = () => {
          removeEventListener('pointermove', move);
          removeEventListener('pointerup', end);
          removeEventListener('pointercancel', end);
          if (!moved) return;
          el.classList.remove('held');
          el.style.zIndex = ++top;
          el.addEventListener('click', (c) => { c.preventDefault(); c.stopPropagation(); }, { capture: true, once: true });
          setTimeout(() => el.dispatchEvent(new Event('settled')), 0);
        };
        addEventListener('pointermove', move);
        addEventListener('pointerup', end);
        addEventListener('pointercancel', end);
      });
    });
    /* a rail that is wider than the window can be pulled sideways */
    $$('.rail').forEach((rail) => rail.addEventListener('pointerdown', (e) => {
      if (e.button || rail.scrollWidth <= rail.clientWidth || e.clientY > rail.getBoundingClientRect().top + rail.clientHeight) return;
      e.preventDefault();
      const grip = e.clientX + rail.scrollLeft;
      const pull = (m) => { rail.scrollLeft = grip - m.clientX; };
      const drop = () => { removeEventListener('pointermove', pull); removeEventListener('pointerup', drop); removeEventListener('pointercancel', drop); };
      addEventListener('pointermove', pull);
      addEventListener('pointerup', drop);
      addEventListener('pointercancel', drop);
    }));
    /* matchboxes tilt towards the pointer */
    $$('.box').forEach((box) => {
      box.addEventListener('pointerenter', () => cover(box));
      box.addEventListener('pointermove', (e) => {
        const r = box.getBoundingClientRect();
        box.style.setProperty('--tx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
        box.style.setProperty('--ty', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
      });
      box.addEventListener('pointerleave', () => { box.style.setProperty('--tx', 0); box.style.setProperty('--ty', 0); });
    });
  } else if ('IntersectionObserver' in window) {
    /* no hover on touch screens: a box opens and lights as it reaches the middle of the screen */
    const middle = new IntersectionObserver((list) => list.forEach(({ target: box, isIntersecting: here }) => {
      box.classList.toggle('lit', here);
      if (here) setTimeout(() => box.classList.contains('lit') && cover(box), 1000);
    }), { rootMargin: '-40% 0px -40% 0px' });
    $$('.box').forEach((b) => middle.observe(b));
  }

  /* ---------- previous and next for sideways strips ---------- */
  $$('[data-strip]').forEach((btn) => btn.addEventListener('click', () => {
    const strip = document.getElementById(btn.dataset.strip);
    strip.scrollBy({ left: strip.clientWidth * 0.8 * Number(btn.dataset.dir), behavior: calm ? 'auto' : 'smooth' });
  }));

  /* ---------- copy an address ---------- */
  $$('[data-copy]').forEach((btn) => {
    const label = btn.textContent;
    btn.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(btn.dataset.copy); btn.textContent = 'Copied'; } catch { btn.textContent = 'Select the address to copy it'; }
      setTimeout(() => { btn.textContent = label; }, 2200);
    });
  });

  /* ---------- viewer for <a data-view="group" href="large.webp" data-caption="..."> ---------- */
  const links = $$('a[data-view]');
  if (links.length && 'HTMLDialogElement' in window) {
    const icon = (d) => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${d}"/></svg>`;
    const dlg = document.createElement('dialog');
    dlg.className = 'viewer';
    dlg.setAttribute('aria-label', 'Picture viewer');
    dlg.innerHTML = `<img alt=""><p aria-live="polite"></p>
      <button class="round prev" type="button" aria-label="Previous picture">${icon('M12 4 6 10l6 6')}</button>
      <button class="round next" type="button" aria-label="Next picture">${icon('m8 4 6 6-6 6')}</button>
      <button class="round x" type="button" aria-label="Close">${icon('M5 5l10 10M15 5 5 15')}</button>`;
    document.body.append(dlg);
    const img = dlg.querySelector('img');
    const cap = dlg.querySelector('p');
    let group = [];
    let at = 0;
    const show = (i) => {
      at = (i + group.length) % group.length;
      const a = group[at];
      const text = a.dataset.caption || a.querySelector('img')?.alt || '';
      const next = img.cloneNode();
      const small = a.querySelector('img');                       // the picture on the page stands in until the large one is here
      if (small) {
        next.className = 'lq';
        next.style.setProperty('--lq', small.naturalWidth ? `url("${small.currentSrc}")` : small.style.getPropertyValue('--lq'));
      }
      next.src = a.href;
      next.alt = text;
      dlg.querySelector('img').replaceWith(next);
      cap.textContent = text;
    };
    links.forEach((a) => a.addEventListener('click', (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return;
      e.preventDefault();
      group = links.filter((l) => l.dataset.view === a.dataset.view);
      dlg.querySelector('.prev').hidden = dlg.querySelector('.next').hidden = group.length < 2;
      show(group.indexOf(a));
      dlg.showModal();
    }));
    dlg.querySelector('.prev').addEventListener('click', () => show(at - 1));
    dlg.querySelector('.next').addEventListener('click', () => show(at + 1));
    dlg.querySelector('.x').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.tagName === 'IMG') dlg.close(); });
    dlg.addEventListener('keydown', (e) => {
      if (group.length < 2) return;
      if (e.key === 'ArrowLeft') show(at - 1);
      if (e.key === 'ArrowRight') show(at + 1);
    });
    dlg.addEventListener('close', () => group[at]?.focus({ preventScroll: true }));
  }
}
