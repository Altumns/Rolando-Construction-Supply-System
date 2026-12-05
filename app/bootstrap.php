<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/security.php';
require_once __DIR__ . '/auth.php';
require_once __DIR__ . '/catalog.php';
require_once __DIR__ . '/inventory.php';
require_once __DIR__ . '/sales.php';
require_once __DIR__ . '/views.php';

start_secure_session();
