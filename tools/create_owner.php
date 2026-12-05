<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require_once dirname(__DIR__) . '/app/db.php';
require_once __DIR__ . '/cli_helpers.php';

$exitCode = 0;
try {
    $pdo = db();
    $lock = $pdo->query("SELECT GET_LOCK('rcs_initial_owner_setup', 10)")->fetchColumn();
    if ((string) $lock !== '1') {
        throw new RuntimeException('Could not acquire the initial Owner setup lock. Try again.');
    }

    $ownerCount = (int) $pdo->query("SELECT COUNT(*) FROM users WHERE role = 'owner'")->fetchColumn();
    if ($ownerCount > 0) {
        throw new RuntimeException('An Owner account already exists. Initial setup is permanently closed.');
    }

    $fullName = cli_ask('Owner full name: ');
    $username = cli_ask('Owner username: ');
    $email = strtolower(cli_ask('Owner email: '));
    $password = cli_ask_secret('Owner password (8+ characters): ');
    $confirm = cli_ask_secret('Confirm password: ');
    validate_cli_user($fullName, $username, $email, $password, $confirm);

    $insert = $pdo->prepare(
        "INSERT INTO users (username, email, full_name, password_hash, role)
         VALUES (:username, :email, :full_name, :password_hash, 'owner')"
    );
    $insert->execute([
        'username' => $username,
        'email' => $email,
        'full_name' => $fullName,
        'password_hash' => password_hash($password, PASSWORD_DEFAULT),
    ]);
    fwrite(STDOUT, 'Owner account created. Sign in at /login.' . PHP_EOL);
} catch (Throwable $error) {
    fwrite(STDERR, 'Owner setup failed: ' . $error->getMessage() . PHP_EOL);
    $exitCode = 1;
} finally {
    if (isset($pdo) && $pdo instanceof PDO) {
        $pdo->query("SELECT RELEASE_LOCK('rcs_initial_owner_setup')");
    }
}
exit($exitCode);
