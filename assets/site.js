// The website's few moving parts: things that come in as they are reached,
// the header's edge, the language menu, and the plant you can water.
{
  const root = document.documentElement;
  root.classList.remove('no-js');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Things come in as they are reached.
  const reveal = document.querySelectorAll('.reveal');
  if (still || !('IntersectionObserver' in window)) {
    reveal.forEach((el) => el.classList.add('in'));
  } else {
    const seen = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
      }
    }, { rootMargin: '0px 0px -8% 0px' });
    reveal.forEach((el) => seen.observe(el));
  }

  // The header gets an edge once the page moves under it.
  const top = document.querySelector('.top');
  if (top) {
    const edge = () => top.classList.toggle('scrolled', scrollY > 8);
    addEventListener('scroll', edge, { passive: true });
    edge();
  }

  // The language menu closes on a click elsewhere or on Escape.
  for (const menu of document.querySelectorAll('details.lang')) {
    document.addEventListener('click', (e) => { if (!menu.contains(e.target)) menu.open = false; });
    menu.addEventListener('keydown', (e) => { if (e.key === 'Escape') { menu.open = false; menu.querySelector('summary').focus(); } });
  }

  // The plant: the room is laid out as the app lays it out (lib/ui/companion/companion_ui.dart).
  const demo = document.querySelector('.plant-demo');
  if (demo) {
    const A = 1.35;                       // the room's width over its height
    const STAND = 516 / 520;              // where a pot or a thing stands in its square
    const PLANT_ASPECT = 600 / 720, PLANT_FOOT = 714 / 720;
    const POT_TOP = { clay: .129, stripe: .131, round: .231, tall: .123, dotted: .115, stone: .210 };
    const POT_WIDTH = { clay: .91, stripe: .91, round: 1, tall: .87, dotted: .91, stone: 1 };
    const art = demo.dataset.art;
    const stages = JSON.parse(demo.dataset.stages);
    const room = demo.querySelector('.room');
    const part = (name) => room.querySelector('.' + name);
    const pct = (v) => (v * 100).toFixed(3) + '%';
    const place = (el, left, topY, width, height) => {
      el.style.left = pct(left); el.style.top = pct(topY); el.style.width = pct(width); el.style.height = pct(height);
    };
    const state = { stage: Number(demo.dataset.stage) || 0, pot: room.dataset.pot, view: room.dataset.view, shelf: room.dataset.shelf };

    const layout = () => {
      const frame = .018, win = { l: .075, t: .11, w: .36, h: .47 };
      place(part('frame'), win.l, win.t, win.w, win.h);
      const inner = [win.l + frame, win.t + frame * A, win.w - 2 * frame, win.h - 2 * frame * A];
      place(part('view'), ...inner);
      place(part('bars'), ...inner);
      place(part('sill'), win.l - .022, win.t + win.h - .004, win.w + .044, .034);
      place(part('board'), .725, .385, .225, .022);
      const thing = .27;
      place(part('thing'), .8375 - thing / A / 2, .385 - thing * STAND, thing / A, thing);
      const pot = .27, footX = .56, footY = .86;
      const potTop = footY - pot * STAND;
      place(part('pot'), footX - pot / A / 2, potTop, pot / A, pot);
      const plant = .62, plantW = plant * PLANT_ASPECT / A;
      const soil = potTop + pot * ((POT_TOP[state.pot] ?? .13) + .04);
      place(part('sprout'), footX - plantW / 2, soil - plant * PLANT_FOOT, plantW, plant);
      const shade = pot * (POT_WIDTH[state.pot] ?? .9) * 1.08 / A;
      place(part('shadow'), footX - shade / 2, footY - .024, shade, .04);
    };

    const show = (grew) => {
      const sprout = part('sprout');
      sprout.src = `${art}plant_${state.stage}.webp`;
      part('pot').src = `${art}pot_${state.pot}.webp`;
      part('view').src = `${art}view_${state.view}.webp`;
      const thing = part('thing');
      thing.hidden = state.shelf === 'none';
      if (state.shelf !== 'none') thing.src = `${art}shelf_${state.shelf}.webp`;
      layout();
      if (grew && !still) { sprout.classList.remove('grow'); void sprout.offsetWidth; sprout.classList.add('grow'); }
      demo.querySelector('.stage-name').textContent = stages[state.stage];
      demo.querySelector('.count').textContent = `${state.stage + 1} / ${stages.length}`;
      demo.querySelectorAll('.steps i').forEach((i, n) => i.classList.toggle('on', n <= state.stage));
      const water = demo.querySelector('.water');
      const last = state.stage === stages.length - 1;
      water.querySelector('span').textContent = last ? water.dataset.again : water.dataset.water;
      for (const chip of demo.querySelectorAll('.chip')) {
        chip.setAttribute('aria-pressed', String(state[chip.dataset.place] === chip.dataset.item));
      }
    };

    // Pictures are fetched ahead, so that growing never waits.
    const ahead = () => {
      for (let n = 0; n < stages.length; n++) new Image().src = `${art}plant_${n}.webp`;
    };
    ('requestIdleCallback' in window ? requestIdleCallback : setTimeout)(ahead);

    demo.querySelector('.water').addEventListener('click', () => {
      if (state.stage === stages.length - 1) { state.stage = 0; show(true); return; }
      if (still) { state.stage++; show(true); return; }
      const drop = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      drop.setAttribute('viewBox', '0 0 24 24');
      drop.setAttribute('class', 'drop');
      drop.innerHTML = '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>';
      const pot = part('pot');
      drop.style.left = `calc(${pot.style.left} + ${pot.style.width} / 2 - 9px)`;
      drop.style.top = `calc(${pot.style.top} - 4%)`;
      room.append(drop);
      setTimeout(() => { drop.remove(); state.stage++; show(true); }, 620);
    });
    for (const chip of demo.querySelectorAll('.chip')) {
      chip.addEventListener('click', () => { state[chip.dataset.place] = chip.dataset.item; show(false); });
    }
    addEventListener('resize', layout, { passive: true });
    show(false);
  }
}
