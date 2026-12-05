<?php
declare(strict_types=1);

if ($_SERVER['REQUEST_METHOD'] !== 'POST' || ($_GET['key'] ?? '') !== 'rcs-stage-1-local-export') {
    http_response_code(404);
    exit;
}
$encoded = file_get_contents('php://input');
$css = base64_decode($encoded, true);
if ($css === false || strlen($css) < 1000) {
    http_response_code(400);
    exit('Invalid CSS payload');
}
$palette = [
    '29 91 184' => 'primary', '255 255 255' => 'on-primary', '0 67 149' => 'primary-hover',
    '216 226 255' => 'primary-container', '0 26 66' => 'on-primary-container', '237 240 255' => 'primary-tint',
    '234 88 12' => 'orange', '255 237 231' => 'accent-container', '127 43 0' => 'on-accent-container',
    '248 250 252' => 'background', '241 245 249' => 'surface-subtle', '15 23 42' => 'text',
    '100 116 139' => 'text-muted', '226 232 240' => 'border', '203 213 225' => 'border-strong',
    '22 163 74' => 'success', '220 252 231' => 'success-container', '0 57 20' => 'on-success-container',
    '217 119 6' => 'warning', '254 243 199' => 'warning-container', '77 38 0' => 'on-warning-container',
    '220 38 38' => 'error', '254 226 226' => 'error-container', '105 0 5' => 'on-error-container',
];
foreach ($palette as $channels => $token) {
    $css = preg_replace_callback('/rgb\(' . str_replace(' ', '\\s+', $channels) . '\s*\/\s*(var\(--tw-[^)]+\))\)/', static function (array $match) use ($token): string {
        return 'rgb(var(--rcs-' . $token . '-rgb) / ' . $match[1] . ')';
    }, $css) ?? $css;
}
$css = str_replace('rgb(255, 255, 255)', 'var(--rcs-surface)', $css);
$css = str_replace('rgb(107, 114, 128)', 'var(--rcs-text-muted)', $css);
$css = str_replace('rgb(229, 231, 235)', 'var(--rcs-border)', $css);
$css = str_replace('rgb(156, 163, 175)', 'var(--rcs-border-strong)', $css);
$css = str_replace('rgb(37, 99, 235)', 'var(--rcs-primary)', $css);
$css = str_replace('#2563eb', 'var(--rcs-primary)', $css);
$css = str_replace('#fff', 'var(--rcs-surface)', $css);
$css = str_replace('rgb(59 130 246 / 0.5)', 'rgb(var(--rcs-primary-rgb) / 0.5)', $css);
$css = str_replace('rgba(237, 240, 255, 0.5)', 'rgb(var(--rcs-primary-tint-rgb) / 0.5)', $css);
file_put_contents(dirname(__DIR__) . '/assets/css/utilities.css', $css);
echo 'Saved ' . strlen($css) . ' CSS bytes';
