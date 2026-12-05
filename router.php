<?php
declare(strict_types=1);

$requestedPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$blockedRoots = ['app', 'config', 'sql', 'tests', 'tools', 'outputs'];
foreach ($blockedRoots as $blockedRoot) {
    if (preg_match('~^/' . preg_quote($blockedRoot, '~') . '(?:/|$)~', $requestedPath)) {
        http_response_code(404);
        exit('Not Found');
    }
}
$localFile = __DIR__ . $requestedPath;
if ($requestedPath !== '/' && is_file($localFile)) {
    return false;
}
require __DIR__ . '/index.php';
