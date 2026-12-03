<?php
/**
 * Area riservata: tutte le richieste a /portfolio/ passano da qui (vedi portfolio/.htaccess).
 * Con accesso valido serve la pagina statica; altrimenti rimanda alla registrazione.
 */
declare(strict_types=1);
require __DIR__ . '/lib.php';

$path = rawurldecode((string)parse_url((string)($_SERVER['REQUEST_URI'] ?? '/portfolio/'), PHP_URL_PATH));
if (!ssf_ha_accesso()) {
    header('Location: /accesso/?next=' . rawurlencode(ssf_next($path)), true, 302);
    header('Cache-Control: no-store');
    exit;
}
$root = realpath(__DIR__ . '/../portfolio');
$rel = substr($path, strlen('/portfolio'));
$file = $root !== false ? realpath($root . '/' . ltrim($rel, '/')) : false;
if ($file !== false && is_dir($file)) $file = realpath($file . '/index.html');
if ($root === false || $file === false || !str_starts_with($file, $root . DIRECTORY_SEPARATOR) || !is_file($file) || pathinfo($file, PATHINFO_EXTENSION) !== 'html') {
    http_response_code(404);
    header('Content-Type: text/html; charset=utf-8');
    @readfile(__DIR__ . '/../404.html');
    exit;
}
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: private, no-store');
header('X-Robots-Tag: noindex, nofollow');
readfile($file);
