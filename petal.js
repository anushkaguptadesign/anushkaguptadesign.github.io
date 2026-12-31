/* Petal Mist: sketches coming out of the pocket, paper dolls stepping forward. The page reads without this file. */
{
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 36 sketches are dealt onto the table while the scene is held ---------- */
  const deal = document.querySelector('.deal');
  const stage = deal.querySelector('.deal__stage');
  const cards = [...deal.querySelectorAll('.card')];
  const count = deal.querySelector('[data-count]');
  const rnd = (i, k) => { const x = Math.sin((i + 1) * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  const at = (i) => (i - 4) / 36;                                  // how far the scene has to be for card i
  const lay = () => {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    // a table of cells with a hole in the middle for the pocket: always 36 cells left
    const [cols, rows, hc, hr] = w > h ? [10, 4, 2, 2] : w > 560 ? [6, 7, 2, 3] : [5, 9, 3, 3];
    const cells = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      if (x >= (cols - hc) / 2 && x < (cols + hc) / 2 && y >= (rows - hr) / 2 && y < (rows + hr) / 2) continue;
      cells.push([(x + .5) / cols * 100, (y + .5) / rows * 100]);
    }
    const cw = Math.sqrt(1.34 * w * h / 36 / 1.136);
    stage.style.setProperty('--cw', `${cw.toFixed(1)}px`);
    stage.style.setProperty('--pw', `${Math.min(w * hc / cols * 1.06, h * hr / rows * .84 * 1.06).toFixed(1)}px`);
    cards.forEach((c, i) => {
      const [x0, y0] = cells[(i * 11 + 3) % 36];
      const x = x0 + (rnd(i, 1) - .5) * 26 / cols;
      const y = y0 + (rnd(i, 2) - .5) * 26 / rows;
      const s = c.style;
      s.setProperty('--k', i + 1);
      s.setProperty('--x', x.toFixed(2));
      s.setProperty('--y', y.toFixed(2));
      s.setProperty('--r', `${((rnd(i, 3) - .5) * 20).toFixed(1)}deg`);
      s.setProperty('--dx', `${((50 - x) / 100 * w).toFixed(0)}px`);
      s.setProperty('--dy', `${((50 - y) / 100 * h).toFixed(0)}px`);
      // held up, a sketch stays inside the table
      const keep = (c0, half, max) => Math.min(max - half, Math.max(half, c0)) - c0;
      s.setProperty('--hx', `${keep(x / 100 * w, cw * .8, w).toFixed(0)}px`);
      s.setProperty('--hy', `${keep(y / 100 * h, cw * .91, h).toFixed(0)}px`);
      s.setProperty('--dr', `${((rnd(i, 4) - .5) * 260).toFixed(0)}deg`);
    });
  };
  if (!calm && innerHeight > 440) {
    deal.classList.add('live');
    lay();
    addEventListener('resize', lay);
    const pocket = deal.querySelector('.num');
    let shown = null;
    const turn = () => {
      const p = Number(deal.style.getPropertyValue('--p') || 0) / .9;
      let n = 0;
      cards.forEach((c, i) => { const on = p >= at(i); if (on) n++; c.classList.toggle('dealt', on); });
      if (n === shown) return;
      if (shown !== null && n > shown) pocket.animate([{ scale: 1 }, { scale: 1.06 }, { scale: 1 }], { duration: 240, easing: 'ease-out' });
      shown = n;
      count.textContent = n;
    };
    new MutationObserver(turn).observe(deal, { attributes: true, attributeFilter: ['style'] });
    turn();
    // keyboard: a sketch that is still in the pocket comes out when it receives focus
    deal.addEventListener('focusin', (e) => {
      const i = cards.indexOf(e.target);
      if (i < 0 || e.target.classList.contains('dealt') || !e.target.matches(':focus-visible')) return;
      scrollTo({ top: deal.offsetTop - 58 + Math.max(0, at(i + 1)) * .9 * (deal.offsetHeight - innerHeight + 58) + 4, behavior: 'smooth' });
    });
  }

  /* ---------- the last two words of the line: solid at first, then the mist takes them ---------- */
  const line = document.querySelector('.line');
  if (!calm) {
    const thin = () => line.classList.toggle('solid', Number(line.style.getPropertyValue('--p') || 0) < .4);
    new MutationObserver(thin).observe(line, { attributes: true, attributeFilter: ['style'] });
    thin();
  }
  line.querySelectorAll('.matches li').forEach((m) => m.addEventListener('click', () => m.classList.toggle('lit')));   // a tap strikes a match

  /* ---------- seven paper dolls: the one pointed at, tapped or focused steps forward ---------- */
  const looks = document.querySelector('.looks');
  const dolls = [...looks.querySelectorAll('.doll')];
  const pick = (n) => dolls.forEach((d, i) => {
    d.classList.toggle('on', i === n);
    d.setAttribute('aria-pressed', String(i === n));
    d.style.setProperty('--away', Math.sign(i - n));
  });
  looks.classList.add('live');
  pick(3);
  // on a phone the row is a strip: it opens on look 4, and whichever doll is in the middle steps forward
  const row = looks.querySelector('.dolls');
  const slides = () => getComputedStyle(row).overflowX !== 'visible' && row.scrollWidth > row.clientWidth + 4;
  const middle = (d) => d.offsetLeft + d.offsetWidth / 2 - row.clientWidth / 2;
  const homes = dolls.map((d) => d.parentElement);
  const open4 = () => { if (slides()) row.scrollLeft = middle(homes[3]); };
  open4();
  addEventListener('load', open4, { once: true });
  let tick = 0;
  row.addEventListener('scroll', () => {
    if (tick || !slides()) return;
    tick = requestAnimationFrame(() => {
      tick = 0;
      const gaps = homes.map((h) => Math.abs(middle(h) - row.scrollLeft));
      pick(gaps.indexOf(Math.min(...gaps)));
    });
  }, { passive: true });
  dolls.forEach((d, i) => {
    d.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pick(i); });
    const go = () => { if (slides()) row.scrollTo({ left: middle(homes[i]), behavior: calm ? 'auto' : 'smooth' }); else pick(i); };
    d.addEventListener('focus', go);
    d.addEventListener('click', go);
  });
}
