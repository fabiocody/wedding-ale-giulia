// Comportamenti generali: navigazione, conto alla rovescia, regalo, contatti, animazioni.
(() => {
  const cfg = window.WEDDING_CONFIG || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---- Scroll morbido verso le sezioni (partenza e arrivo graduali) ---- */
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let scrollAnim = 0;
  const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  function smoothScrollTo(y) {
    cancelAnimationFrame(scrollAnim);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const target = Math.max(0, Math.min(y, max));
    const start = window.scrollY, dist = target - start;
    if (Math.abs(dist) < 2) return;
    if (reduceMotion.matches) { window.scrollTo(0, target); return; }
    const dur = Math.min(1800, Math.max(800, Math.abs(dist) * 0.5));
    const t0 = performance.now();
    const step = now => {
      const p = Math.min(1, (now - t0) / dur);
      window.scrollTo(0, start + dist * easeInOut(p));
      if (p < 1) scrollAnim = requestAnimationFrame(step);
    };
    scrollAnim = requestAnimationFrame(step);
  }
  // se l'utente scorre da solo durante l'animazione, la interrompiamo
  ['wheel', 'touchstart', 'keydown'].forEach(ev => window.addEventListener(ev, () => cancelAnimationFrame(scrollAnim), { passive: true }));
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const id = decodeURIComponent(a.getAttribute('href').slice(1));
    const el = id ? document.getElementById(id) : document.body;
    if (!el) return;
    e.preventDefault();
    const offset = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    smoothScrollTo(id ? el.getBoundingClientRect().top + window.scrollY - offset : 0);
    history.replaceState(null, '', id ? '#' + id : location.pathname + location.search);
  });

  /* ---- Voce di menu attiva in base alla sezione visibile ---- */
  const links = new Map($$('[data-link]').map(a => [a.dataset.link, a]));
  const sections = ['home', 'programma', 'regalo', 'rsvp'].map(id => document.getElementById(id));
  function updateActive() {
    const y = window.scrollY + window.innerHeight * 0.35;
    let current = 'home';
    sections.forEach(s => { if (s && s.offsetTop <= y) current = s.id; });
    links.forEach((a, id) => a.classList.toggle('is-active', id === current));
  }
  window.addEventListener('scroll', updateActive, { passive: true });
  window.addEventListener('resize', updateActive);
  updateActive();

  /* ---- Conto alla rovescia ---- */
  const cd = $('#countdown');
  const target = new Date(cfg.weddingDate || '2027-06-25T16:30:00+02:00').getTime();
  function tick() {
    const diff = target - Date.now();
    if (diff <= 0) {
      cd.classList.add('is-done');
      cd.textContent = 'Oggi è il grande giorno!';
      clearInterval(timer);
      return;
    }
    const s = Math.floor(diff / 1000);
    const vals = { d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 };
    Object.entries(vals).forEach(([k, v]) => { const el = $(`[data-unit="${k}"]`, cd); if (el) el.textContent = String(v).padStart(2, '0'); });
  }
  const timer = setInterval(tick, 1000);
  tick();

  /* ---- Contatti ---- */
  const contacts = (cfg.contacts || []).filter(c => c && c.name);
  if (contacts.length) {
    const el = $('#contacts');
    el.hidden = false;
    el.textContent = 'Per qualsiasi domanda: ';
    contacts.forEach((c, i) => {
      if (i) el.append(' · ');
      if (c.phone) {
        const a = document.createElement('a');
        a.href = 'tel:' + c.phone.replace(/[^\d+]/g, '');
        a.textContent = `${c.name} ${c.phone}`;
        el.append(a);
      } else el.append(c.name);
    });
  }

  /* ---- Scadenza RSVP ---- */
  if (cfg.rsvpDeadline) {
    const el = $('#rsvp-deadline');
    el.hidden = false;
    el.textContent = `La conferma va inviata entro e non oltre ${cfg.rsvpDeadline}.`;
  }

  /* ---- Regalo ---- */
  const g = cfg.gift || {};
  const box = $('#gift-box');
  const addActions = (cls, links, extra) => {
    const actions = document.createElement('div');
    actions.className = 'gift__actions';
    if (extra) actions.append(extra);
    (links || []).forEach(l => {
      const a = document.createElement('a');
      a.className = cls; a.href = l.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = l.label;
      actions.append(a);
    });
    if (actions.childNodes.length) box.append(actions);
  };

  if (g.iban || g.holder) {
    const rows = [['Intestato a', g.holder], ['IBAN', g.iban], ['Causale', g.iban && g.reason]].filter(r => r[1]);
    const dl = document.createElement('dl');
    dl.style.margin = '0';
    rows.forEach(([k, v]) => {
      const row = document.createElement('div');
      row.className = 'gift__row';
      row.innerHTML = '<dt></dt><dd></dd>';
      row.firstChild.textContent = k;
      row.lastChild.textContent = v;
      dl.append(row);
    });
    box.append(dl);
    if (g.iban) {
      const copy = document.createElement('button');
      copy.type = 'button'; copy.className = 'btn btn--small'; copy.textContent = 'Copia IBAN';
      copy.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(g.iban.replace(/\s+/g, '')); copy.textContent = 'Copiato ✓'; }
        catch { copy.textContent = 'Copia a mano ↑'; }
        setTimeout(() => (copy.textContent = 'Copia IBAN'), 2500);
      });
      addActions('btn btn--small btn--ghost', g.links, copy);
    } else {
      const p = document.createElement('p');
      p.className = 'gift__soon';
      p.textContent = 'L’IBAN arriverà presto.';
      box.append(p);
      addActions('btn btn--small', g.links);
    }
  } else if ((g.links || []).length) {
    addActions('btn btn--small', g.links);
  } else {
    const p = document.createElement('p');
    p.className = 'gift__soon';
    p.textContent = 'I dettagli per contribuire arriveranno presto.';
    box.append(p);
  }

  /* ---- Animazioni di ingresso ---- */
  const items = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    items.forEach(el => io.observe(el));
  } else items.forEach(el => el.classList.add('in'));
})();
