<?php
// Configurazione dell'invio moduli. NON pubblicare password qui: mail() usa il server di posta locale.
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
    // Email di conferma all'utente
    'conferma_utente' => true,
    // Cartella dove salvare una copia JSON di ogni invio (fuori dalla web root). '' per disattivare.
    'archivio' => dirname(__DIR__, 2) . '/moduli-ricevuti',
    // Limite invii per IP
    'max_invii' => 5,
    'finestra_secondi' => 600,
];
