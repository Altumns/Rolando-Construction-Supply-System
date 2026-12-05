<?php
declare(strict_types=1);

return [
    'database' => [
        'host' => getenv('RCS_DB_HOST') ?: '127.0.0.1',
        'port' => (int) (getenv('RCS_DB_PORT') ?: 3306),
        'name' => getenv('RCS_DB_NAME') ?: 'rcs_system',
        'user' => getenv('RCS_DB_USER') ?: 'root',
        'password' => getenv('RCS_DB_PASSWORD') ?: '',
        'charset' => 'utf8mb4',
    ],
    'session' => [
        'name' => 'RCSSESSID',
        'idle_timeout' => max(60, (int) (getenv('RCS_SESSION_IDLE_TIMEOUT') ?: 1800)),
    ],
];
