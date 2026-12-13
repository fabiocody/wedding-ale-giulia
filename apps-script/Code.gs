/**
 * Backend RSVP - Google Apps Script collegato a un Google Sheet.
 *
 * Fogli:
 *  - "Invitati"  (li compili tu): id | nome | cognome | gruppo | accompagnatore | risposta (formula automatica)
 *  - "Risposte"  (scritto dal sito): una riga per persona, sempre aggiornata all'ultima risposta
 *  - "Riepilogo" (formule): totali a colpo d'occhio
 *
 * Il sito chiama questo script come web app (vedi README.md). Gli ospiti NON vedono mai il foglio:
 * possono solo cercare un nome (min. 3 lettere, max 8 risultati) e rispondere per il proprio nucleo.
 */

const SHEET_GUESTS = 'Invitati';
const SHEET_RESP = 'Risposte';
const SHEET_SUMMARY = 'Riepilogo';
const MIN_QUERY = 3;
const MAX_RESULTS = 8;
const TZ = 'Europe/Rome';

const RESP_HEADERS = ['id', 'nome', 'cognome', 'tipo', 'gruppo', 'partecipa', 'restrizioni alimentari', 'accompagna', 'contatto', 'messaggio', 'aggiornato il'];

/* ============ Setup (da eseguire una volta) ============ */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Matrimonio').addItem('Prepara i fogli (prima volta)', 'setup').addToUi();
}

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // crea prima tutti i fogli, cosi le formule possono riferirsi agli altri
  const g = ss.getSheetByName(SHEET_GUESTS) || ss.insertSheet(SHEET_GUESTS);
  const r = ss.getSheetByName(SHEET_RESP) || ss.insertSheet(SHEET_RESP);
  const s = ss.getSheetByName(SHEET_SUMMARY) || ss.insertSheet(SHEET_SUMMARY);
  const first = ss.getSheetByName('Foglio1') || ss.getSheetByName('Foglio 1') || ss.getSheetByName('Sheet1');
  if (first && ss.getSheets().length > 1) ss.deleteSheet(first);

  g.getRange('A1:E1').setValues([['id', 'nome', 'cognome', 'gruppo', 'accompagnatore']]);
  setFormula_(g.getRange('F1'), '=ARRAYFORMULA({"risposta"; IF(A2:A="",,IFERROR(VLOOKUP(A2:A,' + SHEET_RESP + '!A:F,6,FALSE),"In attesa"))})');
  g.getRange('A1:F1').setFontWeight('bold').setBackground('#f7e5dd');
  g.setFrozenRows(1);
  g.getRange('H1').setValue('Come compilare: una riga per persona. "gruppo" = stessa parola per chi risponde insieme (es. Famiglia Rossi); lascialo vuoto se \u00e8 solo. "accompagnatore" = scrivi SI se ha diritto a un +1. L\'id si compila da solo.')
    .setFontStyle('italic').setWrap(false);
  g.setColumnWidths(1, 1, 90); g.setColumnWidths(2, 3, 150); g.setColumnWidth(5, 120); g.setColumnWidth(6, 110);
  // menu a tendina SI/NO sulla colonna "accompagnatore" (vuoto = nessun +1)
  g.getRange('E2:E1000').setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInList(['SI', 'NO'], true).setAllowInvalid(false)
    .setHelpText('SI = ha diritto a un accompagnatore. Lascia vuoto o NO altrimenti.').build());

  r.getRange(1, 1, 1, RESP_HEADERS.length).setValues([RESP_HEADERS]).setFontWeight('bold').setBackground('#f7e5dd');
  r.setFrozenRows(1);
  r.setColumnWidths(1, 1, 90); r.setColumnWidths(2, 3, 130); r.setColumnWidth(7, 240); r.setColumnWidth(8, 140); r.setColumnWidth(9, 160); r.setColumnWidth(10, 280); r.setColumnWidth(11, 130);
  const rng = r.getRange('F2:F');
  r.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('SI').setBackground('#d9ead3').setRanges([rng]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('NO').setBackground('#f4cccc').setRanges([rng]).build()
  ]);

  s.clear();
  const rows = [
    ['Persone in lista', '=COUNTA(' + SHEET_GUESTS + '!B2:B)'],
    ['Hanno risposto SI (accompagnatori inclusi)', '=COUNTIF(' + SHEET_RESP + '!F2:F,"SI")'],
    ['  di cui accompagnatori', '=COUNTIFS(' + SHEET_RESP + '!D2:D,"Accompagnatore",' + SHEET_RESP + '!F2:F,"SI")'],
    ['Hanno risposto NO', '=COUNTIF(' + SHEET_RESP + '!F2:F,"NO")'],
    ['Invitati ancora in attesa', '=COUNTIF(' + SHEET_GUESTS + '!F2:F,"In attesa")'],
    ['Presenti con restrizioni alimentari', '=COUNTIFS(' + SHEET_RESP + '!F2:F,"SI",' + SHEET_RESP + '!G2:G,"<>")']
  ];
  rows.forEach((row, i) => { s.getRange(i + 1, 1).setValue(row[0]); setFormula_(s.getRange(i + 1, 2), row[1]); });
  s.getRange('A1:A6').setFontWeight('bold'); s.setColumnWidth(1, 330);

  ensureIds_();
  SpreadsheetApp.getUi().alert('Fogli pronti! Ora compila "Invitati" e pubblica la web app (vedi README).');
}

// Scrive una formula (scritta con le virgole, stile inglese). Se il foglio e in una lingua che usa il
// punto e virgola come separatore (es. italiano) e la formula va in errore, la riscrive con ";".
function setFormula_(range, formula) {
  range.setFormula(formula);
  SpreadsheetApp.flush();
  if (/^#(ERROR|ERRORE)/i.test(String(range.getDisplayValue()))) {
    let out = '', quoted = false;
    for (const ch of formula) {
      if (ch === '"') quoted = !quoted;
      out += (ch === ',' && !quoted) ? ';' : ch;
    }
    range.setFormula(out);
    SpreadsheetApp.flush();
  }
}

/* ============ Endpoint ============ */

function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    if (p.action === 'search') return json_(search_(String(p.q || '')));
    if (p.action === 'group') return json_(group_(String(p.id || '')));
    return json_({ ok: false, error: 'bad_request' });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server' });
  }
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    if (body.action === 'submit') return json_(submit_(body));
    return json_({ ok: false, error: 'bad_request' });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server' });
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ============ Dati ============ */

function norm_(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
}

// Neutralizza formule e limita la lunghezza di cio che arriva dal sito
function clean_(v, max) {
  let s = String(v == null ? '' : v).replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function ensureIds_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_GUESTS);
  const last = sh.getLastRow();
  if (last < 2) return;
  const data = sh.getRange(2, 1, last - 1, 3).getValues();
  const used = {};
  data.forEach(r => { if (r[0]) used[String(r[0])] = true; });
  let changed = false;
  data.forEach(r => {
    if (!r[0] && (r[1] || r[2])) {
      let id;
      do { id = Utilities.getUuid().replace(/-/g, '').slice(0, 8); } while (used[id]);
      used[id] = true; r[0] = id; changed = true;
    }
  });
  if (changed) sh.getRange(2, 1, data.length, 1).setValues(data.map(r => [r[0]]));
}

function readGuests_() {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { ensureIds_(); } finally { lock.releaseLock(); }
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_GUESTS);
  const last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 5).getValues()
    .filter(r => r[0] && (r[1] || r[2]))
    .map(r => ({
      id: String(r[0]), nome: String(r[1]).trim(), cognome: String(r[2]).trim(), gruppo: String(r[3] || '').trim(),
      plusOne: norm_(r[4]) === 'si'
    }));
}

function groupKey_(g) { return g.gruppo ? 'g:' + norm_(g.gruppo) : 'i:' + g.id; }

function readResponses_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_RESP);
  const last = sh.getLastRow();
  const map = {};
  if (last < 2) return map;
  sh.getRange(2, 1, last - 1, RESP_HEADERS.length).getValues().forEach((r, i) => { if (r[0]) map[String(r[0])] = { row: i + 2, vals: r }; });
  return map;
}

/* ============ Azioni ============ */

function search_(q) {
  const toks = norm_(q).split(' ').filter(Boolean);
  if (toks.join('').length < MIN_QUERY) return { ok: true, results: [] };
  const res = readGuests_()
    .map(g => ({ g, hay: norm_(g.nome + ' ' + g.cognome) }))
    .filter(x => toks.every(t => x.hay.indexOf(t) !== -1))
    .map(x => ({ g: x.g, score: x.hay.split(' ').some(w => w.indexOf(toks[0]) === 0) ? 0 : 1 }))
    .sort((a, b) => a.score - b.score || a.g.cognome.localeCompare(b.g.cognome))
    .slice(0, MAX_RESULTS)
    .map(x => ({ id: x.g.id, nome: x.g.nome, cognome: x.g.cognome, gruppo: x.g.gruppo }));
  return { ok: true, results: res };
}

function group_(id) {
  const guests = readGuests_();
  const me = guests.find(g => g.id === id);
  if (!me) return { ok: false, error: 'not_found' };
  const key = groupKey_(me);
  const resp = readResponses_();
  let contact = '', note = '';
  const members = guests.filter(g => groupKey_(g) === key).map(g => {
    const a = resp[g.id], p = resp[g.id + '+1'];
    if (a && !contact) { contact = String(a.vals[8] || ''); note = String(a.vals[9] || ''); }
    return {
      id: g.id, nome: g.nome, cognome: g.cognome, plusOne: g.plusOne,
      answer: a ? { attending: String(a.vals[5]), dietary: String(a.vals[6] || '') } : null,
      plus: p && String(p.vals[5]) === 'SI' ? { name: String(p.vals[1]), dietary: String(p.vals[6] || '') } : null
    };
  });
  return { ok: true, members, contact, note };
}

function submit_(b) {
  if (b.hp) return { ok: true }; // honeypot: i bot riempiono il campo nascosto, fingiamo successo
  const guests = readGuests_();
  const me = guests.find(g => g.id === String(b.id));
  if (!me) return { ok: false, error: 'not_found' };
  const key = groupKey_(me);
  const allowed = {};
  guests.filter(g => groupKey_(g) === key).forEach(g => (allowed[g.id] = g));
  if (!Array.isArray(b.members) || !b.members.length || b.members.length > 20) return { ok: false, error: 'bad_request' };

  const contact = clean_(b.contact, 100), note = clean_(b.note, 500);
  const now = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm');
  const rows = []; // [id, valori...]
  const removePlus = [];

  b.members.forEach(m => {
    const g = allowed[String(m.id)];
    if (!g) return;
    const att = m.attending === 'SI' ? 'SI' : 'NO';
    rows.push([g.id, g.nome, g.cognome, 'Invitato', g.gruppo, att, att === 'SI' ? clean_(m.dietary, 200) : '', '', contact, note, now]);
    if (att === 'SI' && g.plusOne && m.plus && clean_(m.plus.name, 80)) {
      rows.push([g.id + '+1', clean_(m.plus.name, 80), '', 'Accompagnatore', g.gruppo, 'SI', clean_(m.plus.dietary, 200), g.nome + ' ' + g.cognome, contact, note, now]);
    } else {
      removePlus.push(g.id + '+1');
    }
  });
  if (!rows.length) return { ok: false, error: 'bad_request' };

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_RESP);
    const existing = readResponses_();
    const appends = [];
    rows.forEach(r => {
      const ex = existing[r[0]];
      if (ex) sh.getRange(ex.row, 1, 1, RESP_HEADERS.length).setValues([r]); else appends.push(r);
    });
    if (appends.length) sh.getRange(sh.getLastRow() + 1, 1, appends.length, RESP_HEADERS.length).setValues(appends);
    // accompagnatori tolti dopo una risposta precedente: elimina le righe (dal basso per non sfalsare gli indici)
    removePlus.map(id => existing[id] && existing[id].row).filter(Boolean).sort((a, b) => b - a).forEach(row => sh.deleteRow(row));
  } finally {
    lock.releaseLock();
  }
  return { ok: true };
}
