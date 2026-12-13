// Configurazione del sito: è l'unico file da modificare per i dati "variabili".
window.WEDDING_CONFIG = {
  // URL della web app Google Apps Script (termina con /exec). Vedi README.md.
  // Se vuoto il sito funziona in "modalità demo" (nessun dato viene salvato).
  apiUrl: "",

  // Data di scadenza per le conferme, es. "31 marzo 2027". Vuoto = non mostrata.
  rsvpDeadline: "",

  // Data/ora del matrimonio per il conto alla rovescia (25/06/2027 16:30, ora italiana in estate = +02:00)
  weddingDate: "2027-06-25T16:30:00+02:00",

  // Contatti per domande (facoltativo). Es: { name: "Giulia", phone: "+39 333 1234567" }
  contacts: [],

  // Regalo / viaggio di nozze. I campi vuoti non vengono mostrati.
  gift: {
    destination: "",   // es. "Giappone" (se vuoto: "il nostro viaggio di nozze")
    holder: "",        // intestatario del conto
    iban: "",          // IBAN per il bonifico
    reason: "Regalo di nozze Giulia e Alessandro",
    links: []          // es. [{ label: "Satispay", url: "https://..." }, { label: "PayPal", url: "https://paypal.me/..." }]
  }
};
