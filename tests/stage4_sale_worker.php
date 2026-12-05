<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') exit(1);
require_once dirname(__DIR__) . '/app/bootstrap.php';
$productId = (int) ($argv[1] ?? 0);
$actorId = (int) ($argv[2] ?? 0);
$key = (string) ($argv[3] ?? '');
usleep(150000);
try {
    $result = sales_create_cash_sale([$productId => 1], '100.00', $actorId, $key);
    echo 'SOLD:' . $result['sale_id'] . PHP_EOL;
} catch (Throwable $error) {
    echo 'REJECTED:' . get_class($error) . PHP_EOL;
}
