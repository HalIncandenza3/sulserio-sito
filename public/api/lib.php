<?php
/** Funzioni comuni: configurazione, area riservata (cookie firmato), elenco registrati. */
declare(strict_types=1);

function ssf_cfg(): array { static $c = null; return $c ??= require __DIR__ . '/config.php'; }

function ssf_dir(string $sub = ''): string {
    $d = rtrim(ssf_cfg()['dati'], '/') . ($sub !== '' ? '/' . $sub : '');
    if (!is_dir($d)) @mkdir($d, 0750, true);
    return $d;
}

function ssf_secret(): string {
    $f = ssf_dir() . '/.segreto';
    if (!is_file($f)) { file_put_contents($f, bin2hex(random_bytes(32)), LOCK_EX); @chmod($f, 0600); }
    return trim((string)file_get_contents($f));
}

function ssf_b64(string $s): string { return rtrim(strtr(base64_encode($s), '+/', '-_'), '='); }
function ssf_unb64(string $s): string { return (string)base64_decode(strtr($s, '-_', '+/')); }

/** Token firmato: email.scadenza.firma */
function ssf_token(string $email, int $ttl, string $scopo): string {
    $p = ssf_b64(strtolower(trim($email))) . '.' . (time() + $ttl);
    return $p . '.' . hash_hmac('sha256', $scopo . '|' . $p, ssf_secret());
}
function ssf_verifica(string $t, string $scopo): ?string {
    $parts = explode('.', $t);
    if (count($parts) !== 3) return null;
    [$e, $exp, $sig] = $parts;
    if (!ctype_digit($exp) || (int)$exp < time()) return null;
    if (!hash_equals(hash_hmac('sha256', $scopo . '|' . $e . '.' . $exp, ssf_secret()), $sig)) return null;
    $email = ssf_unb64($e);
    return filter_var($email, FILTER_VALIDATE_EMAIL) ? $email : null;
}

function ssf_https(): bool { return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https'); }

function ssf_concedi_accesso(string $email): void {
    $giorni = (int)ssf_cfg()['accesso_giorni'];
    setcookie('ssf_acc', ssf_token($email, $giorni * 86400, 'accesso'), [
        'expires' => time() + $giorni * 86400, 'path' => '/', 'secure' => ssf_https(), 'httponly' => true, 'samesite' => 'Lax',
    ]);
}
function ssf_revoca_accesso(): void {
    setcookie('ssf_acc', '', ['expires' => time() - 3600, 'path' => '/', 'secure' => ssf_https(), 'httponly' => true, 'samesite' => 'Lax']);
}
function ssf_ha_accesso(): bool {
    return isset($_COOKIE['ssf_acc']) && ssf_verifica((string)$_COOKIE['ssf_acc'], 'accesso') !== null;
}

/** Elenco registrati (una riga JSON per persona) */
function ssf_registra(array $r): void {
    $r['email'] = strtolower(trim($r['email']));
    $r['registrato_il'] = date('c');
    file_put_contents(ssf_dir() . '/registrati.jsonl', json_encode($r, JSON_UNESCAPED_UNICODE) . "\n", FILE_APPEND | LOCK_EX);
}
function ssf_registrato(string $email): bool {
    $f = ssf_dir() . '/registrati.jsonl';
    if (!is_file($f)) return false;
    $email = strtolower(trim($email));
    $h = fopen($f, 'r');
    while (($l = fgets($h)) !== false) { $r = json_decode($l, true); if (($r['email'] ?? '') === $email) { fclose($h); return true; } }
    fclose($h);
    return false;
}

/** Limite di invii per IP e per azione */
function ssf_limite(string $azione): bool {
    $cfg = ssf_cfg();
    $f = sys_get_temp_dir() . '/ssf_rl_' . $azione . '_' . hash('sha256', $_SERVER['REMOTE_ADDR'] ?? '0');
    $now = time();
    $hits = array_values(array_filter(json_decode((string)@file_get_contents($f), true) ?: [], fn($t) => $t > $now - $cfg['finestra_secondi']));
    if (count($hits) >= $cfg['max_invii']) return false;
    $hits[] = $now; @file_put_contents($f, json_encode($hits), LOCK_EX);
    return true;
}

function ssf_stessa_origine(): bool {
    $o = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($o === '') return true;
    $h = (parse_url($o, PHP_URL_HOST) ?? '') . (parse_url($o, PHP_URL_PORT) ? ':' . parse_url($o, PHP_URL_PORT) : '');
    return strcasecmp($h, (string)($_SERVER['HTTP_HOST'] ?? '')) === 0;
}

/** Percorso di ritorno sicuro: solo pagine del portfolio */
function ssf_next(?string $n): string {
    $n = (string)$n;
    return (preg_match('#^/portfolio(/[a-z0-9\-/]*)?$#', $n) && strpos($n, '//') === false) ? $n : '/portfolio/';
}
