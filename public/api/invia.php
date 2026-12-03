<?php
/**
 * SulSerio Farm — ricezione moduli del sito.
 * Riceve JSON in POST, valida, invia email formattata a SulSerio e (opzionale) conferma all'utente.
 */
declare(strict_types=1);
require __DIR__ . '/lib.php';
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

function rispondi(int $code, array $body): void { http_response_code($code); echo json_encode($body, JSON_UNESCAPED_UNICODE); exit; }
function pulisci($v, int $max = 2000): string {
    if (is_array($v)) $v = implode(', ', array_map('strval', $v));
    $v = trim(strip_tags((string)$v));
    $v = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F]/u', '', $v) ?? '';
    return mb_substr($v, 0, $max);
}
function riga_header(string $v): string { return trim(preg_replace('/[\r\n]+/', ' ', $v) ?? ''); }
function h(string $v): string { return htmlspecialchars($v, ENT_QUOTES, 'UTF-8'); }

if ($_SERVER['REQUEST_METHOD'] !== 'POST') rispondi(405, ['ok' => false, 'error' => 'Metodo non consentito.']);

// Stessa origine
if (!ssf_stessa_origine()) rispondi(403, ['ok' => false, 'error' => 'Origine non consentita.']);

$cfg = ssf_cfg();
$raw = file_get_contents('php://input', false, null, 0, 65536) ?: '';
$d = json_decode($raw, true);
if (!is_array($d)) rispondi(400, ['ok' => false, 'error' => 'Richiesta non valida.']);

// Honeypot: i bot compilano il campo nascosto. Rispondiamo ok senza inviare.
if (!empty($d['sito_web'])) rispondi(200, ['ok' => true]);

// Limite invii per IP
if (!ssf_limite('invia')) rispondi(429, ['ok' => false, 'error' => 'Troppi invii ravvicinati. Riprova tra qualche minuto.']);

$modulo = pulisci($d['modulo'] ?? '', 40);
if (!isset($cfg['destinatari'][$modulo])) rispondi(400, ['ok' => false, 'error' => 'Modulo sconosciuto.']);
$email = filter_var(pulisci($d['email'] ?? '', 200), FILTER_VALIDATE_EMAIL);
$nome = pulisci($d['nome'] ?? '', 120);
if (!$email || $nome === '') rispondi(422, ['ok' => false, 'error' => 'Nome ed email sono obbligatori.']);
if (($d['privacy'] ?? '') !== 'si') rispondi(422, ['ok' => false, 'error' => 'Serve il consenso privacy.']);
if ($modulo === 'investitore' && !preg_match('/^[0-9 +().\-]{8,}$/', pulisci($d['telefono'] ?? '', 40))) {
    rispondi(422, ['ok' => false, 'error' => 'Inserisci un numero di cellulare valido.']);
}

// Corpo email
$titoli = [
    'prevalutazione-startup' => 'Prevalutazione startup',
    'prevalutazione-pmi' => 'Prevalutazione PMI',
    'investitore' => 'Registrazione investitore',
    'contatto' => 'Messaggio dal sito',
];
$titolo = $titoli[$modulo];
$sezioni = [];
if (!empty($d['scheda']) && is_array($d['scheda'])) {
    foreach ($d['scheda'] as $s) {
        $campi = [];
        foreach (($s['campi'] ?? []) as $c) $campi[] = [pulisci($c['label'] ?? '', 200), pulisci($c['valore'] ?? '', 2000)];
        $sezioni[] = [pulisci($s['sezione'] ?? '', 100), $campi];
    }
} else {
    $escludi = ['modulo', 'pagina', 'inviato_il', 'privacy', 'sito_web'];
    $campi = [];
    foreach ($d as $k => $v) { if (!in_array($k, $escludi, true)) $campi[] = [ucfirst(str_replace('_', ' ', (string)$k)), pulisci($v)]; }
    $sezioni[] = ['Dati inviati', $campi];
}
$priorita = pulisci($d['priorita'] ?? '', 2);
$punteggio = pulisci($d['punteggio'] ?? '', 10);
$note = array_map(fn($n) => pulisci($n, 300), (array)($d['note_interne'] ?? []));
$oggetto_rif = pulisci($d['progetto'] ?? ($d['azienda'] ?? ($d['motivo'] ?? '')), 120);

$html = '<div style="font-family:Roboto,Arial,sans-serif;color:#0f1f3a;max-width:680px">';
$html .= '<div style="background:#164282;color:#fff;padding:18px 22px;border-bottom:6px solid #EF781A"><b style="font-size:20px">' . h($titolo) . '</b><br><span style="opacity:.8">' . h($oggetto_rif) . '</span></div>';
if ($priorita !== '') {
    $html .= '<p style="padding:12px 22px;background:#f2f6fb;margin:0"><b>Classificazione interna:</b> priorità ' . h($priorita) . ' · punteggio ' . h($punteggio);
    if ($note) $html .= '<br>' . implode('<br>', array_map('h', $note));
    $html .= '</p>';
}
foreach ($sezioni as [$tit, $campi]) {
    $html .= '<h3 style="color:#164282;margin:22px 22px 8px">' . h($tit) . '</h3><table style="border-collapse:collapse;width:100%;font-size:14px">';
    foreach ($campi as [$l, $v]) $html .= '<tr><td style="padding:7px 22px;color:#4b5b76;width:38%;border-top:1px solid #d8e0ec;vertical-align:top">' . h($l) . '</td><td style="padding:7px 22px 7px 0;border-top:1px solid #d8e0ec">' . nl2br(h($v)) . '</td></tr>';
    $html .= '</table>';
}
$html .= '<p style="padding:18px 22px;color:#4b5b76;font-size:12px">Inviato dal sito il ' . h(date('d/m/Y H:i')) . ' · pagina ' . h(pulisci($d['pagina'] ?? '', 200)) . '</p></div>';

$subject = '[' . $titolo . ($priorita !== '' ? ' · ' . $priorita : '') . '] ' . ($oggetto_rif !== '' ? $oggetto_rif . ' — ' : '') . $nome;
$headers = [
    'MIME-Version: 1.0',
    'Content-Type: text/html; charset=UTF-8',
    'From: ' . riga_header($cfg['mittente']),
    'Reply-To: ' . riga_header($nome) . ' <' . $email . '>',
];
$sent = @mail($cfg['destinatari'][$modulo], '=?UTF-8?B?' . base64_encode(riga_header($subject)) . '?=', $html, implode("\r\n", $headers));

// Archivio JSON (fuori dalla web root)
if (!empty($cfg['archivio'])) {
    if (!is_dir($cfg['archivio'])) @mkdir($cfg['archivio'], 0750, true);
    @file_put_contents($cfg['archivio'] . '/' . date('Ymd-His') . '-' . $modulo . '-' . bin2hex(random_bytes(3)) . '.json', json_encode($d, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
}

if (!$sent) rispondi(500, ['ok' => false, 'error' => 'Invio non riuscito. Scrivi a info@sulseriofarm.it.']);

// Registrazione: accesso immediato al portfolio
$accesso = false;
if ($modulo === 'investitore') {
    if (!ssf_registrato($email)) {
        ssf_registra(['email' => $email, 'nome' => $nome, 'telefono' => pulisci($d['telefono'] ?? '', 40), 'profilo' => pulisci($d['profilo'] ?? '', 60), 'ticket' => pulisci($d['ticket'] ?? '', 60)]);
    }
    ssf_concedi_accesso($email);
    $accesso = true;
}

// Conferma all'utente (senza classificazione interna)
if (!empty($cfg['conferma_utente'])) {
    $c = '<div style="font-family:Roboto,Arial,sans-serif;color:#0f1f3a;max-width:600px"><div style="background:#164282;color:#fff;padding:18px 22px;border-bottom:6px solid #EF781A"><b style="font-size:20px">SulSerio Farm</b></div>'
       . '<p style="padding:0 22px;margin-top:20px">Ciao ' . h($nome) . ',<br>' . ($modulo === 'investitore'
            ? 'la registrazione è completata: puoi consultare il portfolio di SulSerio su <a href="' . h(rtrim((string)$cfg['url_sito'], '/')) . '/portfolio/">' . h(preg_replace('#^https?://#', '', rtrim((string)$cfg['url_sito'], '/'))) . '/portfolio</a>. Ti scriveremo quando si apre un nuovo round.'
            : 'abbiamo ricevuto la tua richiesta (' . h($titolo) . '). Un socio di SulSerio la legge e ti risponde entro pochi giorni lavorativi.') . '</p>'
       . '<p style="padding:0 22px;color:#4b5b76;font-size:13px">SulSerio Farm · Incubatore certificato · Via Libertà 29, Seriate (BG)</p></div>';
    @mail($email, '=?UTF-8?B?' . base64_encode('Abbiamo ricevuto la tua richiesta · SulSerio Farm') . '?=', $c, implode("\r\n", [
        'MIME-Version: 1.0', 'Content-Type: text/html; charset=UTF-8', 'From: ' . riga_header($cfg['mittente']),
    ]));
}

rispondi(200, ['ok' => true, 'accesso' => $accesso]);
