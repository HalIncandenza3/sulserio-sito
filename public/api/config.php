<?php
// Configurazione dei moduli e dell'area riservata. Nessuna password qui: mail() usa il server di posta locale.
$dati = dirname(__DIR__, 2) . '/sulserio-dati'; // fuori dalla web root
return [
    // Destinatari per tipo di modulo
    'destinatari' => [
        'prevalutazione-startup' => 'info@sulseriofarm.it',
        'prevalutazione-pmi'     => 'info@sulseriofarm.it',
        'investitore'            => 'info@sulseriofarm.it',
        'contatto'               => 'info@sulseriofarm.it',
    ],
    // Mittente tecnico (deve appartenere al dominio del sito per non finire in spam)
    'mittente' => 'SulSerio Farm <noreply@sulseriofarm.it>',
    // Indirizzo pubblico del sito, usato nei link inviati via email (mai l'host della richiesta)
    'url_sito' => 'https://sulseriofarm.it',
    // Email di conferma all'utente
    'conferma_utente' => true,
    // Cartella dati: copie JSON dei moduli, elenco registrati, chiave segreta (creata in automatico)
    'dati' => $dati,
    'archivio' => $dati . '/moduli',
    // Durata dell'accesso al portfolio dopo la registrazione (giorni) e del link inviato via email (ore)
    'accesso_giorni' => 365,
    'link_ore' => 48,
    // Limite invii per IP
    'max_invii' => 5,
    'finestra_secondi' => 600,
];
