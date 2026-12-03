<?php
/**
 * Accesso al portfolio per chi è già registrato.
 *  POST {email, next}  → se l'email è registrata invia un link di accesso (risposta sempre uguale)
 *  GET  ?t=…&next=…    → verifica il link, attiva l'accesso su questo dispositivo, porta al portfolio
 *  GET  ?esci=1        → chiude l'accesso
 */
declare(strict_types=1);
require __DIR__ . '/lib.php';

function vai(string $url): void { header('Location: ' . $url, true, 302); header('Cache-Control: no-store'); exit; }
function json_out(int $code, array $b): void { http_response_code($code); header('Content-Type: application/json; charset=utf-8'); echo json_encode($b, JSON_UNESCAPED_UNICODE); exit; }

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (isset($_GET['esci'])) { ssf_revoca_accesso(); vai('/'); }
    $email = ssf_verifica((string)($_GET['t'] ?? ''), 'link');
    if ($email === null || !ssf_registrato($email)) vai('/accesso/?errore=link');
    ssf_concedi_accesso($email);
    vai(ssf_next($_GET['next'] ?? null));
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') json_out(405, ['ok' => false]);
if (!ssf_stessa_origine()) json_out(403, ['ok' => false, 'error' => 'Origine non consentita.']);
$d = json_decode(file_get_contents('php://input', false, null, 0, 8192) ?: '', true);
if (!is_array($d)) json_out(400, ['ok' => false, 'error' => 'Richiesta non valida.']);
if (!empty($d['sito_web'])) json_out(200, ['ok' => true]);
if (!ssf_limite('accesso')) json_out(429, ['ok' => false, 'error' => 'Troppe richieste. Riprova tra qualche minuto.']);

$email = filter_var(trim((string)($d['email'] ?? '')), FILTER_VALIDATE_EMAIL);
if (!$email) json_out(422, ['ok' => false, 'error' => 'Inserisci un indirizzo email valido.']);

if (ssf_registrato($email)) {
    $cfg = ssf_cfg();
    $link = rtrim((string)$cfg['url_sito'], '/') . '/api/accesso.php?t=' . rawurlencode(ssf_token($email, (int)$cfg['link_ore'] * 3600, 'link'))
          . '&next=' . rawurlencode(ssf_next($d['next'] ?? null));
    $h = fn($v) => htmlspecialchars($v, ENT_QUOTES, 'UTF-8');
    $body = '<div style="font-family:Roboto,Arial,sans-serif;color:#0f1f3a;max-width:600px"><div style="background:#164282;color:#fff;padding:18px 22px;border-bottom:6px solid #EF781A"><b style="font-size:20px">SulSerio Farm</b></div>'
          . '<p style="padding:0 22px;margin-top:20px">Ecco il link per accedere al portfolio di SulSerio da questo dispositivo. È valido per ' . (int)$cfg['link_ore'] . ' ore.</p>'
          . '<p style="padding:0 22px"><a href="' . $h($link) . '" style="display:inline-block;background:#EF781A;color:#0d2a57;font-weight:600;padding:12px 20px;border-radius:6px;text-decoration:none">Accedi al portfolio</a></p>'
          . '<p style="padding:0 22px;color:#4b5b76;font-size:13px">Se non hai richiesto tu questo link, ignora questa email.</p></div>';
    @mail($email, '=?UTF-8?B?' . base64_encode('Il tuo link di accesso · SulSerio Farm') . '?=', $body, implode("\r\n", [
        'MIME-Version: 1.0', 'Content-Type: text/html; charset=UTF-8', 'From: ' . preg_replace('/[\r\n]+/', ' ', $cfg['mittente']),
    ]));
}
// Stessa risposta in ogni caso, per non rivelare chi è registrato
json_out(200, ['ok' => true]);
