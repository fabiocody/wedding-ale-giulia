// RSVP: ricerca invitato -> modulo per tutto il nucleo -> conferma.
// Backend: Google Apps Script (vedi apps-script/Code.gs). Senza apiUrl parte in modalità demo.
(() => {
  const cfg = window.WEDDING_CONFIG || {};
  const root = document.getElementById('rsvp-app');
  if (!root) return;

  const CHIPS = ['Vegetariano', 'Vegano', 'Senza glutine', 'Senza lattosio', 'Menu bambino'];
  const MIN_QUERY = 3;

  /* ============ Helpers DOM ============ */
  function h(tag, attrs = {}, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === false || v == null) continue;
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'value') el.value = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    kids.flat().forEach(c => { if (c == null || c === false) return; el.append(c instanceof Node ? c : document.createTextNode(c)); });
    return el;
  }
  const clear = el => { while (el.firstChild) el.removeChild(el.firstChild); };
  const fullName = p => `${p.nome} ${p.cognome}`.trim();
  let uid = 0;

  /* ============ API ============ */
  function remoteApi(url) {
    async function get(params) {
      const u = new URL(url);
      Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, v));
      const r = await fetch(u);
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    }
    return {
      search: q => get({ action: 'search', q }),
      group: id => get({ action: 'group', id }),
      async submit(payload) {
        // text/plain evita la richiesta CORS "preflight", che Apps Script non gestisce
        const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'submit', ...payload }) });
        if (!r.ok) throw new Error('http ' + r.status);
        return r.json();
      }
    };
  }

  function demoApi() {
    // Lista di prova: stessa del file apps-script/lista-invitati-esempio.csv (colonne: id,nome,cognome,gruppo,accompagnatore)
    const loaded = fetch('apps-script/lista-invitati-esempio.csv').then(r => {
      if (!r.ok) throw new Error('csv');
      return r.text();
    }).then(txt => txt.trim().split(/\r?\n/).slice(1).map((line, i) => {
      const [, nome, cognome, gruppo, plus] = line.split(',');
      return { id: 'd' + (i + 1), nome: nome.trim(), cognome: cognome.trim(), gruppo: (gruppo || '').trim(), plusOne: (plus || '').trim().toUpperCase() === 'SI' };
    }));
    const KEY = 'wedding-demo-answers';
    const store = () => JSON.parse(localStorage.getItem(KEY) || '{}');
    const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const groupOf = (guests, g) => guests.filter(x => (g.gruppo ? x.gruppo === g.gruppo : x.id === g.id));
    return {
      demo: true,
      reset() { localStorage.removeItem(KEY); },
      async search(q) {
        const guests = await loaded; await wait(150);
        const toks = norm(q).split(/\s+/).filter(Boolean);
        if (toks.join('').length < MIN_QUERY) return { ok: true, results: [] };
        const results = guests.filter(g => toks.every(t => norm(g.nome + ' ' + g.cognome).includes(t))).slice(0, 8);
        return { ok: true, results };
      },
      async group(id) {
        const guests = await loaded; await wait(150);
        const g = guests.find(x => x.id === id);
        if (!g) return { ok: false };
        const s = store();
        const members = groupOf(guests, g).map(m => ({ ...m, answer: s[m.id] || null, plus: s[m.id + '+1'] || null }));
        return { ok: true, members, contact: s.contact || '', note: s.note || '' };
      },
      async submit(p) {
        await wait(400);
        const s = store();
        p.members.forEach(m => { s[m.id] = { attending: m.attending, dietary: m.dietary }; if (m.plus) s[m.id + '+1'] = m.plus; else delete s[m.id + '+1']; });
        s.contact = p.contact; s.note = p.note;
        localStorage.setItem(KEY, JSON.stringify(s));
        return { ok: true };
      }
    };
  }

  const api = cfg.apiUrl ? remoteApi(cfg.apiUrl) : demoApi();

  /* ============ Dietary: chips + testo libero <-> stringa ============ */
  function parseDietary(str) {
    let rest = str || ''; const chips = new Set();
    CHIPS.forEach(c => { const re = new RegExp(c, 'i'); if (re.test(rest)) { chips.add(c); rest = rest.replace(re, ''); } });
    return { chips, text: rest.replace(/^[\s,;]+|[\s,;]+$/g, '').replace(/^[,;\s]+/, '') };
  }
  const joinDietary = d => [...d.chips].join(', ') + (d.text.trim() ? (d.chips.size ? '; ' : '') + d.text.trim() : '');

  /* ============ Viste ============ */
  function banner() {
    return api.demo ? h('div', { class: 'demo-banner' },
      'Modalità demo: i dati non vengono inviati a nessun server. Prova a cercare “Rossi” (famiglia), “Verdi” (con +1), “Bianchi” (coppia), “Nicolò”.',
      ' ', h('button', { type: 'button', class: 'linklike', onclick: () => { api.reset(); viewSearch(); } }, 'Cancella le risposte di prova')) : document.createDocumentFragment();
  }

  function viewSearch() {
    clear(root);
    let timer, seq = 0;
    const status = h('p', { class: 'status', role: 'status' });
    const list = h('ul', { class: 'results' });
    const input = h('input', {
      type: 'search', id: 'rsvp-q', autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false',
      placeholder: 'Es. Mario o Rossi', 'aria-describedby': 'rsvp-hint'
    });

    async function run() {
      const q = input.value.trim();
      const mine = ++seq;
      clear(list);
      if (q.replace(/\s/g, '').length < MIN_QUERY) { status.className = 'status'; status.textContent = ''; return; }
      status.className = 'status'; status.textContent = 'Cerco…';
      try {
        const res = await api.search(q);
        if (mine !== seq) return;
        if (!res.ok) throw new Error('api');
        if (!res.results.length) {
          status.textContent = 'Nessun invitato trovato. Prova solo con il cognome o controlla l’ortografia; se non funziona, scrivici.';
          return;
        }
        status.textContent = res.results.length === 1 ? 'Ho trovato questo nome:' : 'Seleziona il tuo nome:';
        res.results.forEach(r => list.append(h('li', {}, h('button', { type: 'button', onclick: () => openGroup(r.id) }, h('span', {}, fullName(r)), r.gruppo ? h('small', {}, r.gruppo) : null))));
      } catch (e) {
        if (mine !== seq) return;
        status.className = 'status error'; status.textContent = 'Non riesco a contattare il server. Riprova tra poco.';
      }
    }
    input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 280); });

    root.append(
      banner(),
      h('h3', {}, 'Ci sarai?'),
      h('p', { class: 'hint', id: 'rsvp-hint' }, 'Cerca il tuo nome o cognome: se siete una famiglia o una coppia potrai rispondere per tutti insieme.'),
      h('ol', { class: 'steps', 'aria-label': 'Come fare' },
        h('li', {}, h('b', {}, 'Scrivi il tuo cognome'), h('small', {}, 'Basta il cognome, anche solo le prime lettere.')),
        h('li', {}, h('b', {}, 'Tocca il tuo nome'), h('small', {}, 'Lo trovi nell’elenco che appare qui sotto.')),
        h('li', {}, h('b', {}, 'Rispondi per tutti'), h('small', {}, 'Segna chi ci sarà tra le persone che vedi, poi premi “Invia conferma”.'))),
      h('label', { class: 'field', for: 'rsvp-q' }, h('span', {}, 'Il tuo cognome (o nome)'), input),
      status, list
    );
  }

  async function openGroup(id) {
    clear(root);
    root.append(banner(), h('p', { class: 'status' }, 'Carico…'));
    try {
      const res = await api.group(id);
      if (!res.ok) throw new Error('api');
      viewForm(id, res);
    } catch (e) {
      clear(root);
      root.append(h('p', { class: 'status error' }, 'Qualcosa non ha funzionato. Riprova.'), h('div', { class: 'actions' }, h('button', { class: 'btn btn--small', type: 'button', onclick: viewSearch }, 'Torna alla ricerca')));
    }
  }

  function chipsEl(state, name) {
    return h('div', { class: 'chips', role: 'group', 'aria-label': 'Restrizioni alimentari' },
      CHIPS.map(c => {
        const id = `c${++uid}`;
        return h('label', { for: id },
          h('input', { type: 'checkbox', id, checked: state.chips.has(c), onchange: e => e.target.checked ? state.chips.add(c) : state.chips.delete(c) }),
          h('span', {}, c));
      }));
  }

  function dietaryBlock(state, who) {
    return h('div', { class: 'details' },
      h('span', { class: 'label' }, 'Restrizioni alimentari'),
      chipsEl(state),
      h('input', { type: 'text', maxlength: 150, value: state.text, placeholder: 'Allergie, intolleranze o altre esigenze (facoltativo)', 'aria-label': `Altre esigenze alimentari di ${who}`, oninput: e => (state.text = e.target.value) })
    );
  }

  function viewForm(gid, data) {
    clear(root);
    const people = data.members.map(m => {
      const d = parseDietary(m.answer && m.answer.dietary);
      const pd = parseDietary(m.plus && m.plus.dietary);
      return {
        id: m.id, nome: m.nome, cognome: m.cognome, canPlus: !!m.plusOne,
        attending: m.answer ? m.answer.attending : null,
        chips: d.chips, text: d.text,
        plus: { enabled: !!m.plus, name: (m.plus && m.plus.name) || '', chips: pd.chips, text: pd.text }
      };
    });
    const state = { contact: data.contact || '', note: data.note || '' };
    const status = h('p', { class: 'status', role: 'status' });
    const hp = h('input', { type: 'text', name: 'website', tabindex: '-1', autocomplete: 'off' });
    const submitBtn = h('button', { class: 'btn', type: 'submit' }, 'Invia conferma');
    const holder = h('div');

    function renderPeople() {
      clear(holder);
      if (people.length > 1) {
        holder.append(h('button', { type: 'button', class: 'linklike all-yes', onclick: () => { people.forEach(p => (p.attending = 'SI')); renderPeople(); } }, 'Ci saremo tutti'));
      }
      people.forEach(p => {
        const name = `att-${p.id}`;
        const radio = (val, label) => {
          const id = `r${++uid}`;
          return h('label', { for: id, class: val === 'NO' ? 'no' : '' }, h('input', { type: 'radio', name, id, value: val, checked: p.attending === val, onchange: () => { p.attending = val; renderPeople(); } }), h('span', {}, label));
        };
        const card = h('fieldset', { class: 'person', style: 'margin-inline:0;min-width:0' },
          h('legend', { class: 'person__name' }, fullName(p)),
          h('div', { class: 'choice' }, radio('SI', 'Ci sarò'), radio('NO', 'Non ci sarò'))
        );
        if (p.attending === 'SI') {
          card.append(dietaryBlock(p, fullName(p)));
          if (p.canPlus) {
            const t = h('label', { class: 'plus-toggle' },
              h('input', { type: 'checkbox', checked: p.plus.enabled, onchange: e => { p.plus.enabled = e.target.checked; renderPeople(); } }),
              h('span', {}, 'Vengo con un accompagnatore'));
            card.append(t);
          }
        }
        holder.append(card);
        if (p.attending === 'SI' && p.canPlus && p.plus.enabled) {
          holder.append(h('div', { class: 'person person--plus' },
            h('label', { class: 'field' }, h('span', {}, `Accompagnatore di ${p.nome}`),
              h('input', { type: 'text', maxlength: 80, value: p.plus.name, placeholder: 'Nome e cognome', autocomplete: 'off', oninput: e => (p.plus.name = e.target.value) })),
            dietaryBlock(p.plus, 'accompagnatore')));
        }
      });
    }
    renderPeople();

    const form = h('form', { novalidate: true, onsubmit: onSubmit },
      holder,
      h('label', { class: 'field' }, h('span', {}, 'Telefono o email (facoltativo)'),
        h('input', { type: 'text', maxlength: 100, value: state.contact, autocomplete: 'off', placeholder: 'Per eventuali comunicazioni', oninput: e => (state.contact = e.target.value) })),
      h('label', { class: 'field' }, h('span', {}, 'Un messaggio per noi (facoltativo)'),
        h('textarea', { maxlength: 500, oninput: e => (state.note = e.target.value) }, state.note)),
      h('div', { class: 'hp', 'aria-hidden': 'true' }, hp),
      status,
      h('div', { class: 'actions' }, submitBtn, h('button', { type: 'button', class: 'linklike', onclick: viewSearch }, 'Non sei tu? Cerca un altro nome'))
    );

    const first = people[0];
    const greeting = people.length === 1 ? `Ciao ${first.nome}!` : `Ciao ${people.map(p => p.nome).join(', ').replace(/, ([^,]*)$/, ' e $1')}!`;
    root.append(banner(), h('h3', {}, greeting),
      h('p', { class: 'hint' }, people.length > 1 ? 'Puoi rispondere tu per tutti: indica per ciascuno se ci sarà.' : 'Facci sapere se ci sarai.'),
      form);

    async function onSubmit(ev) {
      ev.preventDefault();
      status.className = 'status error';
      const missing = people.find(p => !p.attending);
      if (missing) { status.textContent = `Indica se ${missing.nome} ci sarà oppure no.`; return; }
      const noName = people.find(p => p.attending === 'SI' && p.canPlus && p.plus.enabled && !p.plus.name.trim());
      if (noName) { status.textContent = `Scrivi il nome dell’accompagnatore di ${noName.nome} (o togli la spunta).`; return; }

      const payload = {
        id: gid, hp: hp.value,
        contact: state.contact.trim(), note: state.note.trim(),
        members: people.map(p => ({
          id: p.id, attending: p.attending,
          dietary: p.attending === 'SI' ? joinDietary(p) : '',
          plus: p.attending === 'SI' && p.canPlus && p.plus.enabled ? { name: p.plus.name.trim(), dietary: joinDietary(p.plus) } : null
        }))
      };
      submitBtn.disabled = true; submitBtn.textContent = 'Invio in corso…';
      status.className = 'status'; status.textContent = '';
      try {
        const res = await api.submit(payload);
        if (!res.ok) throw new Error(res.error || 'api');
        viewDone(gid, payload, people);
      } catch (e) {
        submitBtn.disabled = false; submitBtn.textContent = 'Invia conferma';
        status.className = 'status error';
        status.textContent = 'Non è stato possibile inviare la risposta. Controlla la connessione e riprova; se il problema persiste, contattaci.';
      }
    }
  }

  function viewDone(gid, payload, people) {
    clear(root);
    const anyYes = payload.members.some(m => m.attending === 'SI');
    const lines = [];
    people.forEach(p => {
      const m = payload.members.find(x => x.id === p.id);
      const diet = d => (d ? h('small', {}, `Esigenze alimentari: ${d}`) : null);
      lines.push(h('li', {}, `${fullName(p)} — ${m.attending === 'SI' ? 'ci sarà' : 'non ci sarà'}`, diet(m.dietary)));
      if (m.plus) lines.push(h('li', {}, `${m.plus.name} (accompagnatore) — ci sarà`, diet(m.plus.dietary)));
    });
    root.append(banner(), h('div', { class: 'done' },
      h('h3', {}, anyYes ? 'Grazie, ci vediamo il 25 giugno!' : 'Grazie per averci risposto'),
      h('p', {}, anyYes ? 'Abbiamo registrato la vostra risposta.' : 'Ci dispiace che non possiate esserci: vi penseremo con affetto.'),
      h('ul', {}, lines),
      h('div', { class: 'actions' },
        h('button', { class: 'btn btn--small btn--ghost', type: 'button', onclick: () => openGroup(gid) }, 'Modifica la risposta'),
        h('button', { class: 'linklike', type: 'button', onclick: viewSearch }, 'Rispondi per un’altra persona'))
    ));
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  viewSearch();
})();
