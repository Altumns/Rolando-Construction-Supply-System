<?php
declare(strict_types=1);

function start_secure_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }

    $settings = (require dirname(__DIR__) . '/config/app.php')['session'];
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    ini_set('session.cookie_httponly', '1');
    ini_set('session.cookie_samesite', 'Lax');
    session_name($settings['name']);
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();

    $timeout = (int) $settings['idle_timeout'];
    $lastActivity = (int) ($_SESSION['_last_activity'] ?? time());
    if (isset($_SESSION['user']) && time() - $lastActivity > $timeout) {
        $_SESSION = [];
        session_regenerate_id(true);
        $_SESSION['_flash_login_error'] = 'Your session expired. Please sign in again.';
    }
    $_SESSION['_last_activity'] = time();

    if (isset($_SESSION['user']) && time() - (int) ($_SESSION['_created'] ?? time()) > 900) {
        session_regenerate_id(true);
        $_SESSION['_created'] = time();
    }
}

function csrf_token(): string
{
    if (empty($_SESSION['_csrf_token'])) {
        $_SESSION['_csrf_token'] = bin2hex(random_bytes(32));
    }
    return (string) $_SESSION['_csrf_token'];
}

function csrf_is_valid(mixed $token): bool
{
    return is_string($token)
        && isset($_SESSION['_csrf_token'])
        && hash_equals((string) $_SESSION['_csrf_token'], $token);
}

function h(mixed $value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function redirect(string $path, int $status = 303): void
{
    $basePath = app_base_path();
    header('Location: ' . $basePath . $path, true, $status);
    exit;
}

function app_base_path(): string
{
    $path = str_replace('\\', '/', rtrim(dirname($_SERVER['SCRIPT_NAME'] ?? '/'), '/\\'));
    return ($path === '.' || $path === '/') ? '' : $path;
}

function take_flash(string $key): ?string
{
    $sessionKey = '_flash_' . $key;
    if (!isset($_SESSION[$sessionKey])) {
        return null;
    }
    $message = (string) $_SESSION[$sessionKey];
    unset($_SESSION[$sessionKey]);
    return $message;
}
