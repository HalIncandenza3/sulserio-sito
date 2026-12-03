import { defineCollection, z } from 'astro:content';
import { glob, file } from 'astro/loaders';

/**
 * STARTUP — una scheda per file in src/content/startup/*.md
 * stato:
 *   "in-raccolta"  → compare nell'Investment Book (round aperto)
 *   "incubata"     → in percorso di incubazione
 *   "round-chiuso" → round completato, torna nel track record
 *   "alumni"       → percorso concluso
 */
const startup = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/startup' }),
  schema: z.object({
    nome: z.string(),
    settore: z.string(),
    anno: z.number().optional(), // anno di ingresso in SulSerio
    stato: z.enum(['in-raccolta', 'incubata', 'round-chiuso', 'alumni']),
    sintesi: z.string(),
    sede: z.string().optional(),
    sito: z.string().url().optional(),
    registro: z.string().url().optional(), // link alla scheda nel registro speciale startup innovative
    riconoscimenti: z.array(z.string()).default([]),
    team: z.array(z.object({ nome: z.string(), ruolo: z.string() })).default([]),
    stadio: z.string().optional(),
    cercano: z.string().optional(), // cosa cercano (importo, tipo di investitore, partner)
    campagna: z.object({ piattaforma: z.string(), url: z.string().url(), stato: z.string() }).optional(),
    round: z.object({ importo: z.string(), quota: z.string().optional(), data: z.string().optional() }).optional(),
    ordine: z.number().default(100),
    bozza: z.boolean().default(false),
  }),
});

/** EVENTI — una pagina per evento in src/content/eventi/*.md */
const eventi = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/eventi' }),
  schema: z.object({
    titolo: z.string(),
    sottotitolo: z.string().optional(),
    data: z.coerce.date().optional(),
    periodo: z.string(), // testo mostrato, es. "Maggio 2026"
    luogo: z.string(),
    stato: z.enum(['in-programma', 'concluso']),
    numeri: z.array(z.object({ valore: z.string(), etichetta: z.string() })).default([]),
    podio: z.array(z.object({ posizione: z.number(), nome: z.string(), nota: z.string() })).default([]),
    partecipanti: z.array(z.string()).default([]),
    cta: z.object({ label: z.string(), href: z.string() }).optional(),
  }),
});

/** MEDIA — rassegna stampa, contributi, eventi, fiere: src/content/media.json */
const media = defineCollection({
  loader: file('./src/content/media.json'),
  schema: z.object({
    titolo: z.string(),
    testata: z.string(),
    data: z.coerce.date(),
    tipo: z.enum(['stampa', 'contributo', 'evento', 'fiera']),
    url: z.string().url(),
    estratto: z.string().optional(),
  }),
});

/** PERSONE — soci, consulenti, mentor: src/content/team.json */
const team = defineCollection({
  loader: file('./src/content/team.json'),
  schema: z.object({
    nome: z.string(),
    ruolo: z.string(),
    gruppo: z.enum(['soci', 'consulenti', 'mentor']),
    bio: z.string().optional(),
    foto: z.string().optional(), // percorso in /public/img/team/
    linkedin: z.string().url().optional(),
    ordine: z.number().default(100),
  }),
});

/** RETE — partner ed ecosistema: src/content/partner.json */
const partner = defineCollection({
  loader: file('./src/content/partner.json'),
  schema: z.object({
    nome: z.string(),
    ruolo: z.string(),
    url: z.string().optional(), // sito aziendale (https://…) oppure pagina interna (/eventi/…)
    logo: z.string().optional(), // es. /img/partner/linking.svg — se assente si mostra il nome
    ordine: z.number().default(100),
  }),
});

export const collections = { startup, eventi, media, team, partner };
