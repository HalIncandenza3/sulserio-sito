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
3. Controllare `api/config.php`: destinatari per modulo, mittente `noreply@sulseriofarm.it` (deve esistere sul dominio), cartella archivio.
4. Verificare l'invio da `/contatti/` e `/prevalutazione/`.

**Anteprima online:** a ogni modifica salvata su `main`, GitHub Actions (`.github/workflows/pages.yml`) compila `build:preview` e la pubblica su GitHub Pages, con moduli in invio simulato e pagine escluse dai motori di ricerca.

Il modulo `api/invia.php` riceve i dati, li invia per email a SulSerio (con classificazione interna A/B/C per la prevalutazione), manda una conferma all'utente e salva una copia JSON in `moduli-ricevuti/`, fuori dalla web root. Ha honeypot anti-bot, controllo di origine e limite di 5 invii ogni 10 minuti per IP.

## Il sito come ente vivo: come aggiornarlo

| Succede che… | Si fa così |
|---|---|
| **Nuova startup costituita** | nuovo file in `src/content/startup/nome-startup.md` (copiare `levitology.md`). Compare in portfolio, home e ha la sua scheda. |
| **Round aperto** | nella scheda: `stato: in-raccolta` → entra nell'Investment Book. Facoltativi: `cercano`, `campagna` (piattaforma, link, stato), `team`. |
| **Round chiuso** | `stato: round-chiuso` e il blocco `round` (importo, quota, data) → torna nel track record. |
| **Evento** | nuovo file in `src/content/eventi/` con `stato: in-programma`; a evento concluso: `stato: concluso`, numeri, podio, resoconto. |
| **Articolo, intervista, post LinkedIn** | una voce in `src/content/media.json` (`tipo`: stampa, contributo, evento, fiera). |
| **Nuovo consulente o mentor** | una voce in `src/content/team.json` con `gruppo: consulenti` o `mentor`; foto in `public/img/team/`. |
| **Nuovo partner** | una voce in `src/content/partner.json`; logo facoltativo in `public/img/partner/`. |
| **Numeri in home, contatti, sedi, P.IVA** | `src/config.ts`. |
| **Domande della prevalutazione** | array `startup` e `pmi` in `src/pages/prevalutazione.astro`: riepilogo, invio e validazione si adeguano da soli. |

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
