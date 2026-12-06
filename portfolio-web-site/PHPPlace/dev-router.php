<?php
// Run only with the PHP development server bound to loopback.
if (parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) === '/api/index.php') {
    require __DIR__.'/api/index.php';
} else { http_response_code(404); }