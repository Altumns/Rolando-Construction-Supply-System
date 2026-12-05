<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require_once dirname(__DIR__) . '/app/db.php';
require_once __DIR__ . '/cli_helpers.php';

try {
    $pdo = db();
    $ownerCount = (int) $pdo->query("SELECT COUNT(*) FROM users WHERE role = 'owner'")->fetchColumn();
    if ($ownerCount === 0) {
        throw new RuntimeException('Create the initial Owner before adding Staff accounts.');
    }

    $fullName = cli_ask('Staff full name: ');
    $username = cli_ask('Staff username: ');
    $email = strtolower(cli_ask('Staff email: '));
    $password = cli_ask_secret('Staff password (8+ characters): ');
    $confirm = cli_ask_secret('Confirm password: ');
    validate_cli_user($fullName, $username, $email, $password, $confirm);

    $insert = $pdo->prepare(
        "INSERT INTO users (username, email, full_name, password_hash, role)
         VALUES (:username, :email, :full_name, :password_hash, 'staff')"
    );
    $insert->execute([
        'username' => $username,
        'email' => $email,
        'full_name' => $fullName,
        'password_hash' => password_hash($password, PASSWORD_DEFAULT),
    ]);
    fwrite(STDOUT, 'Staff account created. They can now sign in at /login.' . PHP_EOL);
} catch (Throwable $error) {
    fwrite(STDERR, 'Staff setup failed: ' . $error->getMessage() . PHP_EOL);
    exit(1);
}
