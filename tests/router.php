<?php
// Solo per test in locale: php -S localhost:8080 -t dist tests/router.php
// Emula portfolio/.htaccess (il server PHP integrato non legge .htaccess).
$p = (string)parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if (preg_match('#^/portfolio(/|$)#', $p)) { require __DIR__ . '/../dist/api/gate.php'; return true; }
if (preg_match('#^/api/(config|lib)\.php$#', $p)) { http_response_code(403); return true; }
return false;
