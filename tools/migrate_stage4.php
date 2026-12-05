<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require_once dirname(__DIR__) . '/app/db.php';

$pdo = db();
$database = (string) $pdo->query('SELECT DATABASE()')->fetchColumn();
$columnCheck = $pdo->prepare(
    'SELECT COUNT(*) FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = :database AND
       ((TABLE_NAME = "sales" AND COLUMN_NAME IN ("idempotency_key", "cash_received", "change_due"))
        OR (TABLE_NAME = "sale_items" AND COLUMN_NAME = "unit_snapshot"))'
);
$columnCheck->execute(['database' => $database]);
$columnCount = (int) $columnCheck->fetchColumn();
$indexCheck = $pdo->prepare(
    'SELECT COUNT(*) FROM information_schema.STATISTICS
     WHERE TABLE_SCHEMA = :database AND TABLE_NAME = "sales" AND INDEX_NAME = "uq_sales_idempotency"'
);
$indexCheck->execute(['database' => $database]);
$hasIndex = (int) $indexCheck->fetchColumn() === 1;
$checkCheck = $pdo->prepare(
    'SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
     WHERE CONSTRAINT_SCHEMA = :database AND TABLE_NAME = "sales" AND CONSTRAINT_NAME = "chk_sales_cash"'
);
$checkCheck->execute(['database' => $database]);
$hasCashCheck = (int) $checkCheck->fetchColumn() === 1;

if ($columnCount === 4 && $hasIndex && $hasCashCheck) {
    echo "Stage 4 migration is already applied. No changes made.\n";
    exit(0);
}
if ($columnCount !== 0 || $hasIndex || $hasCashCheck) {
    fwrite(STDERR, "Stage 4 migration is partially applied. No changes made; inspect the schema before continuing.\n");
    exit(1);
}

$migration = file_get_contents(dirname(__DIR__) . '/sql/migrations/004_stage4_pos_sales.sql');
if ($migration === false) throw new RuntimeException('Could not read Stage 4 migration.');
$migration = preg_replace('/^\s*--.*(?:\R|$)/m', '', $migration) ?? $migration;
foreach (preg_split('/;\s*(?:\R|$)/', trim($migration)) ?: [] as $statement) {
    if (trim($statement) !== '') $pdo->exec($statement);
}
echo "Stage 4 migration applied. Sales remain intact; legacy tender fields remain NULL.\n";
