# Giulia & Alessandro — sito del matrimonio

Sito a pagina singola (Home · Programma e informazioni · Regalo · RSVP). **Costo: 0 €** (più l'eventuale dominio).

- **Frontend**: HTML + CSS + JavaScript puro, nessuna build. Pubblicato con **GitHub Pages**.
- **RSVP**: un **Google Sheet** + **Google Apps Script** (gratis). Solo tu vedi le risposte, aprendo il foglio.
- Font self-hosted (nessuna chiamata a Google Fonts), fiori e illustrazione sono SVG nel repo.

```
index.html            struttura e testi
css/style.css         stile
js/config.js          ⭐ impostazioni (URL backend, IBAN, contatti, scadenza RSVP)
js/main.js            menu, conto alla rovescia, regalo
js/rsvp.js            modulo RSVP
apps-script/Code.gs   backend da incollare in Google Sheets
assets/img/           foto degli sposi, illustrazione, fiori
tools/                script per rigenerare fiori e font (facoltativi)
```

## Provarlo in locale

```bash
python3 -m http.server 8000
# poi apri http://localhost:8000
```

Con `apiUrl` vuoto in `js/config.js` l'RSVP funziona in **modalità demo** (invitati finti, dati salvati solo nel browser).

## 1. Configurare l'RSVP (una volta, ~10 minuti)

1. Crea un nuovo **Google Sheet** (es. "Matrimonio RSVP").
2. Menu **Estensioni → Apps Script**. Cancella il contenuto e incolla [apps-script/Code.gs](apps-script/Code.gs). Salva.
3. Seleziona la funzione `setup` e premi **Esegui**; autorizza l'accesso quando richiesto (è il tuo script che accede al tuo foglio). Vengono creati i fogli **Invitati**, **Risposte**, **Riepilogo**.
4. Compila **Invitati** (vedi sotto). Puoi incollare un CSV: esempio in [apps-script/lista-invitati-esempio.csv](apps-script/lista-invitati-esempio.csv).
5. **Distribuisci → Nuova distribuzione → Tipo: App web**
   - *Esegui come*: **Me**
   - *Chi può accedere*: **Chiunque**
   Copia l'URL che termina con `/exec`.
6. Incollalo in `js/config.js` → `apiUrl`, poi committa e pubblica.

> Se modifichi `Code.gs` in seguito: **Distribuisci → Gestisci distribuzioni → ✏️ → Nuova versione**, altrimenti il sito usa ancora il codice vecchio. L'URL resta lo stesso.

### Come compilare "Invitati"

| colonna | cosa scrivere |
|---|---|
| `id` | **lascia vuoto**, si compila da solo |
| `nome` | nome e cognome insieme (es. `Mario Rossi`), una riga per persona (anche bambini) |
| `gruppo` | stessa etichetta per chi risponde insieme (es. `Famiglia Rossi`). Vuoto = persona singola. **Viene mostrata nei risultati di ricerca** per distinguere omonimi, quindi usa etichette neutre |
| `accompagnatore` | menu a tendina: `SI` se quella persona ha diritto a un +1, altrimenti vuoto o `NO` |

### Come gestire i +1

Scelta consigliata: **nessun +1 "libero"**, ma decidi tu chi ne ha diritto mettendo `SI` nella colonna `accompagnatore`.
- Chi ha il +1 vede la casella "Vengo con un accompagnatore" e inserisce nome e restrizioni alimentari dell'accompagnatore.
- Se conosci già il nome del partner, **aggiungilo come invitato** nello stesso `gruppo`: risponde lui/lei o chi vuole per entrambi.
- Bambini: aggiungili come righe nello stesso `gruppo` (c'è anche la scelta "Menu bambino").

### Dove vedi le risposte

- **Risposte**: una riga per persona (accompagnatori inclusi), sempre aggiornata all'ultima risposta, con restrizioni alimentari, contatto e messaggio. Colonna `partecipa` colorata SI/NO. Puoi usare filtri o scaricare in Excel (File → Scarica → .xlsx).
- **Invitati**: l'ultima colonna `risposta` mostra SI / NO / *In attesa* per ciascun invitato: utile per i solleciti.
- **Riepilogo**: totali (presenti, assenti, in attesa, restrizioni alimentari).

Gli ospiti non vedono mai il foglio: possono solo cercare un nome (almeno 3 lettere, max 8 risultati) e rispondere per il proprio gruppo.

## 2. Pubblicare su GitHub Pages

1. Crea un repository su GitHub (deve essere **pubblico** per usare Pages con un account gratuito) e fai push:
   ```bash
   git remote add origin git@github.com:<utente>/wedding-ale-giulia.git
   git push -u origin main
   ```
2. **Settings → Pages → Source: Deploy from a branch → `main` / `(root)`**.
3. Dopo un minuto il sito è su `https://<utente>.github.io/wedding-ale-giulia/`.

⚠️ La lista reale degli invitati sta **solo nel Google Sheet**, mai nel repository (il `.gitignore` blocca i CSV).

### Usare il tuo dominio

GitHub Pages supporta domini personalizzati gratuitamente, con HTTPS automatico.

1. Nel pannello DNS del dominio:
   - **Sottodominio** (es. `www.tuodominio.it`): record `CNAME` → `<utente>.github.io`
   - **Dominio principale** (`tuodominio.it`): quattro record `A` → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` (opzionale: anche gli `AAAA` indicati nella documentazione GitHub)
2. **Settings → Pages → Custom domain**: inserisci il dominio e salva (GitHub crea il file `CNAME` nel repo).
3. Quando il controllo DNS è verde, spunta **Enforce HTTPS** (può richiedere da pochi minuti ad alcune ore).

Il sito funziona sia sul dominio sia su `github.io`: tutti i percorsi sono relativi. In alternativa, Cloudflare Pages o Netlify offrono hosting gratuito anche da repository privati.

## Cosa personalizzare

- **Orari del programma, dress code, come arrivare, alloggi**: in `index.html` (sezione `#programma`). Quelli presenti sono segnaposto da verificare.
- **IBAN, link Satispay/PayPal, contatti, scadenza RSVP** (l'intestatario è già impostato): `js/config.js`.
- **Altre foto**: copia il file in `assets/img/` e aggiungi un `<figure>` nella galleria in `index.html`. Ridimensiona a ~1600 px di larghezza (JPEG qualità ~80).
- **Colori**: variabili CSS in cima a `css/style.css`.

## Note

- Il sito ha `noindex`: non compare nei motori di ricerca, ma chiunque abbia il link può aprirlo.
- Antispam: campo nascosto (honeypot), limiti di lunghezza e rifiuto di formule nei campi di testo.
- Se un ospite non si trova in lista, i messaggi lo invitano a contattarvi (imposta `contacts` in `config.js`).
