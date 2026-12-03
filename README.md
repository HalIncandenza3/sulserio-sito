# Sito SulSerio Farm

Sito statico (Astro 5) dell'incubatore certificato SulSerio Farm. Risponde alla proposta digitale RiseUp (novembre 2026): portfolio con track record e Investment Book, prevalutazione online, pagina media, launching kit, certificazione MIMIT, persone e rete.

## Comandi

| Comando | Cosa fa |
|---|---|
| `npm install` | installa le dipendenze (Node 22.23 o superiore) |
| `npm run dev` | sito in locale su http://localhost:4321 |
| `npm run build` | genera il sito pubblicabile in `dist/` |
| `npm run build:preview` | genera un'anteprima con link relativi e invii simulati in `dist-preview/` |

## Pubblicazione

1. `npm run build`
2. Caricare **tutto** il contenuto di `dist/` nella web root (Apache con PHP 8): include `.htaccess` e `api/`.
3. Controllare `api/config.php`: destinatari per modulo, mittente `noreply@sulseriofarm.it` (deve esistere sul dominio), indirizzo del sito `url_sito` (usato nei link inviati via email), cartella archivio.
4. Verificare l'invio da `/contatti/` e `/prevalutazione/`.

**Anteprima online:** a ogni modifica salvata su `main`, GitHub Actions (`.github/workflows/pages.yml`) compila `build:preview` e la pubblica su GitHub Pages, con moduli in invio simulato e pagine escluse dai motori di ricerca. Nell'anteprima l'area riservata è solo simulata nel browser: la protezione vera richiede il server PHP.

Il modulo `api/invia.php` riceve i dati, li invia per email a SulSerio (con classificazione interna A/B/C per la prevalutazione), manda una conferma all'utente e salva una copia JSON in `sulserio-dati/moduli/`, fuori dalla web root. Ha honeypot anti-bot, controllo di origine e limite di 5 invii ogni 10 minuti per IP.

## Area riservata: il portfolio

Il portfolio (`/portfolio/` e le schede delle startup) è visibile solo agli utenti registrati.

- **Registrazione** (pagine Investitori e Accesso, cellulare obbligatorio): l'accesso è immediato, con un cookie firmato valido 365 giorni. L'elenco dei registrati è in `sulserio-dati/registrati.jsonl`.
- **Già registrati su un altro dispositivo**: dalla pagina `/accesso/` ricevono via email un link valido 48 ore (`api/accesso.php`).
- **Controllo**: `portfolio/.htaccess` manda ogni richiesta a `api/gate.php`, che serve la pagina solo con accesso valido. Serve Apache con `mod_rewrite`; senza, il portfolio resta bloccato.
- **Uscita**: `/api/accesso.php?esci=1`.
- La chiave che firma gli accessi si crea da sola in `sulserio-dati/.segreto`. Cancellandola si revocano tutti gli accessi.
- Il portfolio è escluso da sitemap e motori di ricerca.

Test in locale con PHP: `npm run build && php -S localhost:8080 -t dist tests/router.php`.

## Il sito come ente vivo: come aggiornarlo

| Succede che… | Si fa così |
|---|---|
| **Nuova startup costituita** | nuovo file in `src/content/startup/nome-startup.md` (copiare `levitology.md`). Compare in portfolio, home e ha la sua scheda. |
| **Round aperto** | nella scheda: `stato: in-raccolta` → entra nell'Investment Book. Facoltativi: `cercano`, `campagna` (piattaforma, link, stato), `team`. |
| **Round chiuso** | `stato: round-chiuso` e il blocco `round` (importo, quota, data) → torna nel track record. |
| **Evento** | nuovo file in `src/content/eventi/` con `stato: in-programma`; a evento concluso: `stato: concluso`, numeri, podio, resoconto. |
| **Articolo, intervista, post LinkedIn** | una voce in `src/content/media.json` (`tipo`: stampa, contributo, evento, fiera). |
| **Nuovo consulente o mentor** | una voce in `src/content/team.json` con `gruppo: consulenti` o `mentor`; foto in `public/img/team/`. |
| **Nuovo partner** | una voce in `src/content/partner.json` con `url` (sito aziendale o pagina interna). Il logo va in `public/img/partner/` e si indica nel campo `logo`; senza logo compare il nome. |
| **Numeri in home, contatti, sedi, P.IVA** | `src/config.ts`. |
| **Domande della prevalutazione** | array `startup`, `pmi` e `CONSULENZE` in `src/pages/prevalutazione.astro`: riepilogo, invio e validazione si adeguano da soli. |

Dopo ogni modifica: `npm run build` e ricaricare `dist/`. Con un repository GitHub e il deploy automatico, basta salvare il file.

Il campo `bozza: true` nelle schede startup segnala dati ancora da validare (visibile solo nell'anteprima).

## Struttura

```
src/
  config.ts            impostazioni, contatti, sedi, numeri chiave, menu
  content.config.ts    schemi dei contenuti (validati in build)
  content/             startup/, eventi/, media.json, team.json, partner.json
  pages/               una pagina per file; portfolio/[slug] ed eventi/[slug] generano le schede
  components/          header, footer, schede, liste
  styles/global.css    design system (colori e font di brand)
public/
  api/                 invio moduli (PHP)
  js/                  forms.js, prevalutazione.js
  fonts/               Roboto e Roboto Condensed ospitati localmente
  img/                 logo vettoriali, favicon, immagine social
```

## Scelte tecniche

- Nessun cookie, nessuno script di terze parti, font ospitati localmente: niente banner cookie necessario.
- SEO: titoli e descrizioni per pagina, dati strutturati (Organization, FAQ, Event), sitemap, Open Graph.
- Accessibilità: contrasti AA, navigazione da tastiera, focus visibile, etichette su tutti i campi.
