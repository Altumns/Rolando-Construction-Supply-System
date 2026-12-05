<?php
declare(strict_types=1);

function current_user(): ?array
{
    return isset($_SESSION['user']) && is_array($_SESSION['user']) ? $_SESSION['user'] : null;
}

function require_role(array $allowedRoles): void
{
    $user = current_user();
    if ($user === null) {
        $_SESSION['_flash_login_error'] ??= 'Please sign in to access that page.';
        redirect('/login');
    }
    if (!in_array($user['role'] ?? '', $allowedRoles, true)) {
        $_SESSION['_flash_login_error'] = 'Your account does not have permission to open that page.';
        $home = ($user['role'] ?? '') === 'owner' ? '/owner/dashboard' : '/staff/dashboard';
        redirect($home);
    }
}

function authenticate(string $identifier, string $password): ?array
{
    $statement = db()->prepare(
        'SELECT id, username, email, full_name, role, password_hash, is_active
         FROM users
         WHERE username = :username OR email = :email
         LIMIT 1'
    );
    $statement->execute(['username' => $identifier, 'email' => $identifier]);
    $record = $statement->fetch();

    if (!$record || !(bool) $record['is_active'] || !password_verify($password, $record['password_hash'])) {
        return null;
    }

    if (password_needs_rehash($record['password_hash'], PASSWORD_DEFAULT)) {
        $update = db()->prepare('UPDATE users SET password_hash = :hash WHERE id = :id');
        $update->execute(['hash' => password_hash($password, PASSWORD_DEFAULT), 'id' => $record['id']]);
    }

    $loginUpdate = db()->prepare('UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = :id');
    $loginUpdate->execute(['id' => $record['id']]);

    unset($record['password_hash'], $record['is_active']);
    return $record;
}

function user_initials(?array $user): string
{
    $name = trim((string) ($user['full_name'] ?? 'RCS User'));
    $parts = preg_split('/\s+/', $name) ?: [];
    $initials = '';
    foreach (array_slice($parts, 0, 2) as $part) {
        $initials .= mb_strtoupper(mb_substr($part, 0, 1, 'UTF-8'), 'UTF-8');
    }
    return $initials !== '' ? $initials : 'U';
}
