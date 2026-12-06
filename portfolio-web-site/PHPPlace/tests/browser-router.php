<?php
// For the isolated browser fixture only: php -S ... -t dist/.../browser PHPPlace/tests/browser-router.php
if (PHP_SAPI !== 'cli-server' || !getenv('CV_DEV_PRIVATE')) { http_response_code(403); exit; }
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if ($path === '/api/index.php') { require __DIR__.'/../api/index.php'; return; }
if (in_array($path,['/about','/education','/projects'],true)) {
    readfile($_SERVER['DOCUMENT_ROOT'].'/index.html'); return;
}
return false;