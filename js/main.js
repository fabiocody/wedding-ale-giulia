// Comportamenti generali: navigazione, conto alla rovescia, regalo, contatti, animazioni.
(() => {
  const cfg = window.WEDDING_CONFIG || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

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
    el.textContent = `Vi chiediamo di rispondere entro il ${cfg.rsvpDeadline}.`;
  }

  /* ---- Regalo ---- */
  const g = cfg.gift || {};
  if (g.destination) {
    $('#gift-text').textContent = `Se desiderate farci un dono, ci aiuterete a realizzare il nostro viaggio di nozze in ${g.destination}: ogni contributo diventerà un ricordo che porteremo per sempre con noi.`;
  }
  const box = $('#gift-box');
  const rows = [['Intestatario', g.holder], ['IBAN', g.iban], ['Causale', g.reason]].filter(r => r[1]);
  if (g.iban) {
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
    const actions = document.createElement('div');
    actions.className = 'gift__actions';
    const copy = document.createElement('button');
    copy.type = 'button'; copy.className = 'btn btn--small'; copy.textContent = 'Copia IBAN';
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(g.iban.replace(/\s+/g, '')); copy.textContent = 'Copiato ✓'; }
      catch { copy.textContent = 'Copia a mano ↑'; }
      setTimeout(() => (copy.textContent = 'Copia IBAN'), 2500);
    });
    actions.append(copy);
    (g.links || []).forEach(l => {
      const a = document.createElement('a');
      a.className = 'btn btn--small btn--ghost'; a.href = l.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = l.label;
      actions.append(a);
    });
    box.append(actions);
  } else if ((g.links || []).length) {
    const actions = document.createElement('div');
    actions.className = 'gift__actions';
    g.links.forEach(l => {
      const a = document.createElement('a');
      a.className = 'btn btn--small'; a.href = l.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = l.label;
      actions.append(a);
    });
    box.append(actions);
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
