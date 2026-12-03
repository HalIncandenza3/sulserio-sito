// Impostazioni generali del sito. Modificare qui contatti, sedi e numeri chiave.
export const PREVIEW = process.env.PREVIEW === '1';

export const SITE = {
  nome: 'SulSerio Farm',
  ragioneSociale: 'SulSerio Farm S.r.l.',
  piva: '04643840160',
  rea: 'BG-478458',
  email: 'info@sulseriofarm.it',
  telefono: '', // opzionale
  linkedin: 'https://www.linkedin.com/company/sulserio-farm/',
  url: 'https://sulseriofarm.it',
  descrizione:
    "Incubatore certificato MIMIT e laboratorio d'impresa con sede a Seriate (BG). Fundraising, equity e finanza agevolata per startup innovative e PMI del Nord Italia.",
  // Endpoint dei moduli (prevalutazione, contatti, investitori). Vedi public/api/invia.php
  formEndpoint: '/api/invia.php',
  accessoEndpoint: '/api/accesso.php', // link di accesso al portfolio per chi è già registrato
};

export const SEDI = [
  { citta: 'Seriate', prov: 'BG', indirizzo: 'Via Libertà 29', principale: true },
  { citta: 'Albiate', prov: 'MB', indirizzo: 'Via Isonzo 15' },
  { citta: 'Milano', prov: 'MI', indirizzo: 'Via Eritrea 21' },
];

// Numeri chiave mostrati in home. Aggiornare quando cambiano.
export const NUMERI = [
  { valore: '1.500+', etichetta: 'imprese nella rete Circuito Linx' },
  { valore: '22', etichetta: 'startup selezionate per MondoInnovazione 2026' },
  { valore: '17', etichetta: 'investitori in sala all’ultima edizione' },
  { valore: '2025', etichetta: 'anno della certificazione MIMIT' },
];

export const NAV = [
  { label: 'Incubatore', href: '/incubatore/' },
  {
    label: 'Servizi', href: '/startup/', children: [
      { label: 'Startup innovative', href: '/startup/', desc: 'Dalla validazione al round' },
      { label: 'PMI in transizione', href: '/pmi/', desc: 'Cessione, passaggio generazionale, partner' },
      { label: 'Rete e finanza alternativa', href: '/finanza/', desc: 'Circuito Linx, equity crowdfunding, agevolata' },
      { label: 'Launching kit', href: '/launching-kit/', desc: 'Sito e scheda investitori in una settimana' },
    ],
  },
  { label: 'Portfolio', href: '/portfolio/' },
  { label: 'Investitori', href: '/investitori/' },
  { label: 'Media', href: '/media/' },
  { label: 'Eventi', href: '/eventi/' },
];

export const STATI: Record<string, string> = {
  'in-raccolta': 'In raccolta',
  'incubata': 'In incubazione',
  'round-chiuso': 'Round chiuso',
  'alumni': 'Alumni',
};

// Risultati verificabili mostrati in home e nel portfolio
export const RISULTATI = [
  { v: '100k + 400k €', d: 'Due aumenti di capitale firmati nello stesso giorno, per il 26,5%.' },
  { v: '1 M€', d: 'Valutazione post-money raggiunta da una startup a sei mesi dalla prima edizione di MondoInnovazione.' },
  { v: '11', d: 'Startup ospitate al momento della certificazione MIMIT, nel 2025.' },
];
