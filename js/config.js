// Configurazione del sito: è l'unico file da modificare per i dati "variabili".
window.WEDDING_CONFIG = {
  // URL della web app Google Apps Script (termina con /exec). Vedi README.md.
  // Se vuoto il sito funziona in "modalità demo" (nessun dato viene salvato).
  apiUrl: "https://script.google.com/macros/s/AKfycbyMDTKWYlfe5jtPj-iJMAr7JfoNB88JO1tLSPtyx2hapfPkoBhTnnT-6NyqvoZUKsLY/exec",

  // Scadenza per le conferme, scritta come va letta nella frase "entro e non oltre ...". Vuoto = non mostrata.
  rsvpDeadline: "domenica 23 maggio",

  // Data/ora del matrimonio per il conto alla rovescia (25/06/2027 16:30, ora italiana in estate = +02:00)
  weddingDate: "2027-06-25T16:30:00+02:00",

  // Contatti per domande (facoltativo). Es: { name: "Giulia", phone: "+39 333 1234567" }
  contacts: [],

  // Regalo / viaggio di nozze. I campi vuoti non vengono mostrati.
  gift: {
    holder: "Campus Alessandro, Codiglioni Giulia",  // intestatario del conto
    iban: "IT85 E083 8632 4600 0000 0432 174",  // IBAN per il bonifico
    reason: "Regalo di nozze Giulia e Alessandro",
    links: []          // es. [{ label: "Satispay", url: "https://..." }, { label: "PayPal", url: "https://paypal.me/..." }]
  }
};
