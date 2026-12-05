<?php
declare(strict_types=1);

function cli_ask(string $prompt): string
{
    fwrite(STDOUT, $prompt);
    return trim((string) fgets(STDIN));
}

function cli_ask_secret(string $prompt): string
{
    if (PHP_OS_FAMILY === 'Windows') {
        $safePrompt = str_replace('"', '', $prompt);
        $script = '$secret = Read-Host -Prompt "' . $safePrompt . '" -AsSecureString; '
            . '$pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret); '
            . 'try { [Console]::WriteLine([Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)) } '
            . 'finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }';
        $pipes = [];
        $process = proc_open(
            ['powershell.exe', '-NoProfile', '-Command', $script],
            [0 => STDIN, 1 => ['pipe', 'w'], 2 => STDERR],
            $pipes,
            dirname(__DIR__)
        );
        if (!is_resource($process)) {
            throw new RuntimeException('Could not start the hidden password prompt.');
        }
        $secret = trim((string) stream_get_contents($pipes[1]));
        fclose($pipes[1]);
        if (proc_close($process) !== 0) {
            throw new RuntimeException('The password prompt was canceled or failed.');
        }
        return $secret;
    }

    fwrite(STDOUT, $prompt);
    shell_exec('stty -echo 2>/dev/null');
    $secret = rtrim((string) fgets(STDIN), "\r\n");
    shell_exec('stty echo 2>/dev/null');
    fwrite(STDOUT, PHP_EOL);
    return $secret;
}

function validate_cli_user(string $fullName, string $username, string $email, string $password, string $confirm): void
{
    if ($fullName === '' || mb_strlen($fullName) > 120) {
        throw new RuntimeException('Full name is required and must be 120 characters or fewer.');
    }
    if (!preg_match('/\A[a-zA-Z0-9._-]{3,50}\z/', $username)) {
        throw new RuntimeException('Username must be 3–50 characters using letters, numbers, dot, underscore, or hyphen.');
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254) {
        throw new RuntimeException('Enter a valid email address.');
    }
    if (strlen($password) < 8 || strlen($password) > 4096) {
        throw new RuntimeException('Password must be at least 8 characters.');
    }
    if (!hash_equals($password, $confirm)) {
        throw new RuntimeException('The passwords did not match.');
    }
}
