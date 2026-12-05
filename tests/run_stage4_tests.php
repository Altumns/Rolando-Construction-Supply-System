<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require_once dirname(__DIR__) . '/app/db.php';
require_once dirname(__DIR__) . '/app/catalog.php';
require_once dirname(__DIR__) . '/app/inventory.php';
require_once dirname(__DIR__) . '/app/sales.php';

$root = dirname(__DIR__);
$pdo = db();
$tag = strtoupper(bin2hex(random_bytes(5)));
$ownerName = 's4_owner_' . strtolower($tag);
$staffName = 's4_staff_' . strtolower($tag);
$categoryId = 0;
$ownerId = 0;
$staffId = 0;
$productIds = [];
$saleIds = [];
$idempotencyKeys = [];
$server = null;
$cookieOwner = tempnam(sys_get_temp_dir(), 'rcs-s4-owner-');
$cookieStaff = tempnam(sys_get_temp_dir(), 'rcs-s4-staff-');
$cookieAnonymous = tempnam(sys_get_temp_dir(), 'rcs-s4-anon-');
$serverLog = tempnam(sys_get_temp_dir(), 'rcs-s4-server-');
$passed = 0;
ob_start();

function s4_check(bool $condition, string $message): void
{
    global $passed;
    if (!$condition) throw new RuntimeException('FAIL: ' . $message);
    $passed++;
    echo 'PASS: ' . $message . PHP_EOL;
}

function s4_expect_failure(callable $call, string $message, array $allowed = [Throwable::class]): Throwable
{
    try { $call(); } catch (Throwable $error) {
        foreach ($allowed as $type) if ($error instanceof $type) { s4_check(true, $message); return $error; }
        throw new RuntimeException('Unexpected exception in ' . $message . ': ' . get_class($error) . ' ' . $error->getMessage());
    }
    s4_check(false, $message);
    throw new RuntimeException('Expected failure: ' . $message);
}

function s4_request(string $path, string $jar, string $method = 'GET', array $data = []): array
{
    global $port;
    $curl = curl_init('http://127.0.0.1:' . $port . $path);
    curl_setopt_array($curl, [CURLOPT_RETURNTRANSFER => true, CURLOPT_HEADER => true, CURLOPT_COOKIEFILE => $jar, CURLOPT_COOKIEJAR => $jar, CURLOPT_CONNECTTIMEOUT => 3, CURLOPT_TIMEOUT => 10, CURLOPT_CUSTOMREQUEST => $method]);
    if ($method === 'POST') curl_setopt($curl, CURLOPT_POSTFIELDS, http_build_query($data));
    $raw = curl_exec($curl);
    if ($raw === false) { $message = curl_error($curl); curl_close($curl); throw new RuntimeException('HTTP test request failed: ' . $message); }
    $status = (int) curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
    $headerSize = (int) curl_getinfo($curl, CURLINFO_HEADER_SIZE);
    curl_close($curl);
    $headers = substr($raw, 0, $headerSize);
    preg_match('/^Location:\s*(.+)$/mi', $headers, $match);
    return ['status' => $status, 'location' => trim($match[1] ?? ''), 'body' => substr($raw, $headerSize)];
}

function s4_token(string $html): string
{
    if (!preg_match('/name="csrf_token" value="([a-f0-9]{64})"/', $html, $m)) throw new RuntimeException('CSRF field missing on protected form.');
    return $m[1];
}

function s4_cleanup_interrupted_fixtures(PDO $pdo): void
{
    $userIds = array_map('intval', $pdo->query("SELECT id FROM users WHERE username LIKE 's4_owner_%' OR username LIKE 's4_staff_%'")->fetchAll(PDO::FETCH_COLUMN));
    $testSkus = $pdo->query("SELECT sku FROM products WHERE sku REGEXP '^S4[ABC](-EDIT)?-[A-F0-9]{10}$'")->fetchAll(PDO::FETCH_COLUMN);
    $productIds = array_map('intval', $pdo->query("SELECT id FROM products WHERE sku REGEXP '^S4[ABC](-EDIT)?-[A-F0-9]{10}$'")->fetchAll(PDO::FETCH_COLUMN));
    $tags = [];
    foreach ($testSkus as $sku) if (preg_match('/^S4[ABC](?:-EDIT)?-([A-F0-9]{10})$/', (string) $sku, $match)) $tags[] = $match[1];
    $saleIds = [];
    if ($userIds !== []) {
        $saleIds = array_map('intval', $pdo->query('SELECT id FROM sales WHERE user_id IN (' . implode(',', $userIds) . ')')->fetchAll(PDO::FETCH_COLUMN));
    }
    if ($productIds !== []) {
        $sql = 'SELECT DISTINCT sale_id FROM sale_items WHERE product_id IN (' . implode(',', $productIds) . ')';
        $saleIds = array_merge($saleIds, array_map('intval', $pdo->query($sql)->fetchAll(PDO::FETCH_COLUMN)));
    }
    $saleIds = array_values(array_unique($saleIds));
    if ($saleIds !== []) {
        $in = implode(',', $saleIds);
        $pdo->exec("DELETE FROM inventory_history WHERE reference_type IN ('sale','sale_void') AND reference_id IN ($in)");
        $pdo->exec("DELETE FROM sale_items WHERE sale_id IN ($in)");
        $pdo->exec("DELETE FROM sales WHERE id IN ($in)");
    }
    foreach ($productIds as $id) {
        $pdo->prepare('DELETE FROM inventory_history WHERE product_id = ?')->execute([$id]);
        $pdo->prepare('DELETE FROM inventory WHERE product_id = ?')->execute([$id]);
        $pdo->prepare('DELETE FROM products WHERE id = ?')->execute([$id]);
    }
    foreach (array_unique($tags) as $tag) $pdo->prepare('DELETE FROM categories WHERE name = ?')->execute(['Stage 4 ' . $tag]);
    if ($userIds !== []) $pdo->exec('DELETE FROM users WHERE id IN (' . implode(',', $userIds) . ')');
}

try {
    s4_cleanup_interrupted_fixtures($pdo);
    $insertUser = $pdo->prepare('INSERT INTO users (username,email,full_name,password_hash,role) VALUES (:u,:e,:n,:p,:r)');
    foreach ([['owner', &$ownerId], ['staff', &$staffId]] as $entry) {
        $role = $entry[0];
        $name = $role === 'owner' ? $ownerName : $staffName;
        $insertUser->execute(['u' => $name, 'e' => $name . '@example.test', 'n' => 'Stage 4 ' . ucfirst($role), 'p' => password_hash('RcsStage4Test!2026', PASSWORD_DEFAULT), 'r' => $role]);
        $entry[1] = (int) $pdo->lastInsertId();
    }
    $categoryId = catalog_save_category(['name' => 'Stage 4 ' . $tag, 'description' => 'Temporary POS test category']);
    $productA = catalog_save_product(['category_id' => $categoryId, 'sku' => 'S4A-' . $tag, 'name' => 'Stage 4 Snapshot Product ' . $tag, 'unit' => 'bag', 'cost_price' => '0.50', 'selling_price' => '1.01', 'reorder_level' => '0']);
    $productB = catalog_save_product(['category_id' => $categoryId, 'sku' => 'S4B-' . $tag, 'name' => 'Stage 4 Second Product ' . $tag, 'unit' => 'box', 'cost_price' => '1.00', 'selling_price' => '2.50', 'reorder_level' => '0']);
    $productC = catalog_save_product(['category_id' => $categoryId, 'sku' => 'S4C-' . $tag, 'name' => 'Stage 4 Concurrent Product ' . $tag, 'unit' => 'piece', 'cost_price' => '1.00', 'selling_price' => '50.00', 'reorder_level' => '0']);
    $productIds = [$productA, $productB, $productC];
    $saleCountBefore = (int) $pdo->query('SELECT COUNT(*) FROM sales')->fetchColumn();
    inventory_move($productA, 'stock_in', '10', $ownerId, ['reference' => 'S4-TEST-OPEN']);
    inventory_move($productB, 'stock_in', '10', $ownerId, ['reference' => 'S4-TEST-OPEN']);
    inventory_move($productC, 'stock_in', '1', $ownerId, ['reference' => 'S4-TEST-OPEN']);

    s4_check(count(sales_active_products($tag)) === 3, 'in-stock POS product search returns active fixture products');
    s4_check(count(sales_active_products('snapshot')) === 1, 'POS product search matches product name');
    s4_check(count(sales_active_products('', $categoryId)) === 3, 'POS category filter returns matching products');
    s4_expect_failure(fn() => sales_create_cash_sale([], '10.00', $staffId, bin2hex(random_bytes(32))), 'empty cart is rejected', [InvalidArgumentException::class]);
    s4_expect_failure(fn() => sales_create_cash_sale([$productA => 1], '10.00', PHP_INT_MAX, bin2hex(random_bytes(32))), 'inactive or missing cashier is rejected', [DomainException::class]);
    s4_expect_failure(fn() => sales_create_cash_sale([$productA => '1.5'], '10.00', $staffId, bin2hex(random_bytes(32))), 'fractional cart quantity is rejected', [InvalidArgumentException::class]);
    s4_expect_failure(fn() => sales_create_cash_sale([$productA => 11], '20.00', $staffId, bin2hex(random_bytes(32))), 'quantity above stock is rejected', [DomainException::class]);
    s4_expect_failure(fn() => sales_create_cash_sale([$productA => 2], '2.25', $staffId, bin2hex(random_bytes(32))), 'insufficient cash is rejected', [DomainException::class]);
    s4_check((int) catalog_product($productA)['quantity'] === 10 && (int) $pdo->query('SELECT COUNT(*) FROM sales')->fetchColumn() === $saleCountBefore, 'rejected cash checkout leaves stock and sales unchanged');

    $keyOne = bin2hex(random_bytes(32)); $idempotencyKeys[] = $keyOne;
    $first = sales_create_cash_sale([$productA => 2], '3.00', $staffId, $keyOne);
    $saleOne = $first['sale_id']; $saleIds[] = $saleOne;
    $saleRow = $pdo->query('SELECT receipt_number, subtotal, vat_amount, total, cash_received, change_due, user_id FROM sales WHERE id = ' . $saleOne)->fetch();
    s4_check($saleRow['receipt_number'] === 'POS-' . str_pad((string) $saleOne, 6, '0', STR_PAD_LEFT), 'invoice number follows POS-000001 convention');
    s4_check($saleRow['subtotal'] === '2.02' && $saleRow['vat_amount'] === '0.24' && $saleRow['total'] === '2.26', 'subtotal, 12 percent VAT, and total use centavo arithmetic');
    s4_check($saleRow['cash_received'] === '3.00' && $saleRow['change_due'] === '0.74', 'cash received and change are stored accurately');
    s4_check((int) catalog_product($productA)['quantity'] === 8, 'successful checkout deducts inventory');
    $item = $pdo->query('SELECT product_name,sku,unit_snapshot,quantity,unit_price,line_subtotal FROM sale_items WHERE sale_id=' . $saleOne)->fetch();
    s4_check($item['product_name'] === 'Stage 4 Snapshot Product ' . $tag && $item['sku'] === 'S4A-' . $tag && $item['unit_snapshot'] === 'bag' && (int) $item['quantity'] === 2 && $item['unit_price'] === '1.01', 'sale item preserves product, SKU, unit, quantity, and price snapshots');
    $history = $pdo->query("SELECT user_id,quantity_delta,reference_type,reference_id FROM inventory_history WHERE reference_type='sale' AND reference_id=" . $saleOne)->fetch();
    s4_check((int) $history['user_id'] === $staffId && (int) $history['quantity_delta'] === -2, 'sale movement history records cashier attribution and deduction');
    $retry = sales_create_cash_sale([$productA => 2], '3.00', $staffId, $keyOne);
    s4_check($retry['duplicate'] && $retry['sale_id'] === $saleOne && (int) catalog_product($productA)['quantity'] === 8, 'replayed checkout returns existing sale without duplicate stock deduction');
    catalog_save_product(['product_id' => $productA, 'category_id' => $categoryId, 'sku' => 'S4A-EDIT-' . $tag, 'name' => 'Changed Product Name', 'unit' => 'carton', 'cost_price' => '0.50', 'selling_price' => '9.99', 'reorder_level' => '0']);
    $receipt = sales_get_receipt($saleOne);
    s4_check($receipt['items'][0]['product_name'] === 'Stage 4 Snapshot Product ' . $tag && $receipt['items'][0]['unit'] === 'bag' && $receipt['items'][0]['unit_price'] === '1.01', 'receipt keeps historical item snapshots after product edits');
    s4_check($receipt['cash_received'] === '3.00' && $receipt['change_due'] === '0.74' && $receipt['settings']['store_name'] === 'Rolando Construction Supply', 'receipt preserves tender and reads store settings');
    sales_void($saleOne, $ownerId);
    $voidedReceipt = sales_get_receipt($saleOne);
    s4_check((int) catalog_product($productA)['quantity'] === 10 && $voidedReceipt['status'] === 'voided' && $voidedReceipt['void_audit']['voided_by'] === 'Stage 4 Owner', 'Owner void restores stock and retains its actor and timestamp on the receipt');
    $voidHistory = $pdo->query("SELECT user_id,created_at,reference_type,movement_type FROM inventory_history WHERE reference_type='sale_void' AND reference_id=" . $saleOne)->fetch();
    s4_check((int) $voidHistory['user_id'] === $ownerId && $voidHistory['movement_type'] === 'return' && $voidHistory['created_at'] !== null, 'void audit records Owner and timestamp in return history');
    s4_expect_failure(fn() => sales_void($saleOne, $ownerId), 'second void attempt is rejected', [DomainException::class]);
    s4_expect_failure(fn() => sales_void($saleOne, $staffId), 'Staff is rejected by the void service', [DomainException::class]);

    $keyTwo = bin2hex(random_bytes(32)); $idempotencyKeys[] = $keyTwo;
    $twoProduct = sales_create_cash_sale([$productA => 1, $productB => 1], '20.00', $staffId, $keyTwo);
    $saleTwo = $twoProduct['sale_id']; $saleIds[] = $saleTwo;
    $beforeA = (int) catalog_product($productA)['quantity'];
    $pdo->prepare('UPDATE inventory SET quantity = 2147483647 WHERE product_id = ?')->execute([$productB]);
    s4_expect_failure(fn() => sales_void($saleTwo, $ownerId), 'void failure at stock limit is rejected', [DomainException::class]);
    s4_check((int) catalog_product($productA)['quantity'] === $beforeA && sales_get_receipt($saleTwo)['status'] === 'completed', 'failed multi-item void rolls back earlier inventory restoration and status change');
    $pdo->prepare('UPDATE inventory SET quantity = 9 WHERE product_id = ?')->execute([$productB]);
    $pdo->prepare("DELETE FROM inventory_history WHERE reference_type='sale_void' AND reference_id=?")->execute([$saleTwo]);
    sales_void($saleTwo, $ownerId);
    s4_check((int) catalog_product($productA)['quantity'] === $beforeA + 1 && (int) catalog_product($productB)['quantity'] === 10, 'successful multi-item void restores each quantity exactly once');

    // Two independent PHP processes race to sell the final unit; only one may commit.
    $workers = [];
    foreach ([bin2hex(random_bytes(32)), bin2hex(random_bytes(32))] as $workerKey) {
        $idempotencyKeys[] = $workerKey;
        $workers[] = proc_open([PHP_BINARY, $root . '/tests/stage4_sale_worker.php', (string) $productC, (string) $staffId, $workerKey], [0 => ['pipe','r'],1 => ['pipe','w'],2 => ['pipe','w']], $workerPipes, $root);
        fclose($workerPipes[0]);
        $workerPipesHolder[] = $workerPipes;
    }
    $workerOutput = [];
    foreach ($workers as $index => $worker) {
        $stdout = stream_get_contents($workerPipesHolder[$index][1]);
        $stderr = stream_get_contents($workerPipesHolder[$index][2]);
        fclose($workerPipesHolder[$index][1]); fclose($workerPipesHolder[$index][2]);
        $exit = proc_close($worker);
        if ($exit !== 0 && $stderr !== '') throw new RuntimeException('Concurrent sale worker failed: ' . $stderr);
        $workerOutput[] = trim($stdout);
        if (preg_match('/SOLD:(\d+)/', $stdout, $m)) $saleIds[] = (int) $m[1];
    }
    s4_check(count(array_filter($workerOutput, static fn(string $line): bool => str_starts_with($line, 'SOLD:'))) === 1 && (int) catalog_product($productC)['quantity'] === 0, 'concurrent sales cannot oversell the final stock unit');

    $portSocket = stream_socket_server('tcp://127.0.0.1:0', $errno, $error);
    if ($portSocket === false) throw new RuntimeException('Could not reserve a test port.');
    $address = stream_socket_get_name($portSocket, false); $port = (int) substr((string) strrchr((string) $address, ':'), 1); fclose($portSocket);
    $server = proc_open([PHP_BINARY, '-S', '127.0.0.1:' . $port, 'router.php'], [0 => ['pipe','r'],1 => ['file',$serverLog,'a'],2 => ['file',$serverLog,'a']], $serverPipes, $root);
    fclose($serverPipes[0]);
    for ($i = 0; $i < 50; $i++) { $socket = @fsockopen('127.0.0.1', $port, $errno, $error, 0.1); if ($socket) { fclose($socket); break; } usleep(100000); }

    $guestPos = s4_request('/staff/pos', $cookieAnonymous);
    s4_check($guestPos['status'] === 303, 'guest cannot access the POS (HTTP ' . $guestPos['status'] . ', redirect ' . $guestPos['location'] . ', body ' . substr(strip_tags($guestPos['body']), 0, 80) . ')');
    $ownerLogin = s4_request('/login', $cookieOwner);
    $ownerSigned = s4_request('/login', $cookieOwner, 'POST', ['csrf_token' => s4_token($ownerLogin['body']), 'username' => $ownerName, 'password' => 'RcsStage4Test!2026']);
    s4_check($ownerSigned['status'] === 303 && s4_request('/owner/sales', $cookieOwner)['status'] === 200 && s4_request('/staff/pos', $cookieOwner)['status'] === 200, 'Owner can access sales history and the POS');
    $staffLogin = s4_request('/login', $cookieStaff);
    $staffSigned = s4_request('/login', $cookieStaff, 'POST', ['csrf_token' => s4_token($staffLogin['body']), 'username' => $staffName, 'password' => 'RcsStage4Test!2026']);
    s4_check($staffSigned['status'] === 303, 'Staff can sign in for POS route checks');
    $pos = s4_request('/staff/pos?q=' . rawurlencode('Second Product'), $cookieStaff);
    s4_check($pos['status'] === 200 && str_contains($pos['body'], 'data-add-product') && str_contains($pos['body'], 'data-category-options') === false, 'staff POS renders searchable product tiles');
    $posAll = s4_request('/staff/pos', $cookieStaff);
    preg_match('/name="idempotency_key" value="([a-f0-9]{64})"/', $posAll['body'], $nonceMatch);
    if (empty($nonceMatch[1])) throw new RuntimeException('POS idempotency key missing from form.');
    $stockBeforeCheckout = (int) catalog_product($productB)['quantity'];
    $cashRejected = s4_request('/staff/checkout', $cookieStaff, 'POST', ['csrf_token' => s4_token($posAll['body']), 'idempotency_key' => $nonceMatch[1], 'cash_received' => '0.50', 'items' => [$productB => '1']]);
    s4_check($cashRejected['status'] === 303 && (int) catalog_product($productB)['quantity'] === $stockBeforeCheckout, 'server rejects insufficient cash without deducting inventory');
    $posAll = s4_request('/staff/pos', $cookieStaff);
    preg_match('/name="idempotency_key" value="([a-f0-9]{64})"/', $posAll['body'], $nonceMatch);
    $checkout = s4_request('/staff/checkout', $cookieStaff, 'POST', ['csrf_token' => s4_token($posAll['body']), 'idempotency_key' => $nonceMatch[1], 'cash_received' => '5.00', 'items' => [$productB => '1']]);
    s4_check($checkout['status'] === 303 && str_contains($checkout['location'], '/sales/receipt?id='), 'cashier checkout redirects to the generated receipt');
    preg_match('/id=(\d+)/', $checkout['location'], $receiptIdMatch); $httpSaleId = (int) ($receiptIdMatch[1] ?? 0); if ($httpSaleId > 0) $saleIds[] = $httpSaleId;
    $httpStockAfterSale = (int) catalog_product($productB)['quantity'];
    $httpRetry = s4_request('/staff/checkout', $cookieStaff, 'POST', ['csrf_token' => s4_token($posAll['body']), 'idempotency_key' => $nonceMatch[1], 'cash_received' => '5.00', 'items' => [$productB => '1']]);
    s4_check($httpRetry['status'] === 303 && $httpRetry['location'] === $checkout['location'] && (int) catalog_product($productB)['quantity'] === $httpStockAfterSale, 'repeated HTTP checkout reopens the existing receipt without a second sale');
    $receiptHttp = s4_request($checkout['location'], $cookieStaff);
    s4_check($receiptHttp['status'] === 200 && str_contains($receiptHttp['body'], 'Project Prototype — Not BIR Compliant') && str_contains($receiptHttp['body'], 'Cash received'), 'receipt route renders required disclaimer and tender details');
    $staffSales = s4_request('/staff/sales?q=POS-', $cookieStaff);
    s4_check($staffSales['status'] === 200 && str_contains($staffSales['body'], $saleRow['receipt_number']), 'Staff can search sales history by invoice');
    $posNew = s4_request('/staff/pos', $cookieStaff);
    preg_match('/name="idempotency_key" value="([a-f0-9]{64})"/', $posNew['body'], $nonce2);
    $beforeStaffVoid = (int) catalog_product($productB)['quantity'];
    $staffVoid = s4_request('/owner/sales/void', $cookieStaff, 'POST', ['csrf_token' => s4_token($staffSales['body']), 'sale_id' => (string) $httpSaleId]);
    s4_check($staffVoid['status'] === 303 && str_contains($staffVoid['location'], '/staff/dashboard') && sales_get_receipt($httpSaleId)['status'] === 'completed' && (int) catalog_product($productB)['quantity'] === $beforeStaffVoid, 'Staff cannot void sales or restore stock');
    $ownerSales = s4_request('/owner/sales', $cookieOwner);
    $ownerVoid = s4_request('/owner/sales/void', $cookieOwner, 'POST', ['csrf_token' => s4_token($ownerSales['body']), 'sale_id' => (string) $httpSaleId]);
    $voidReceiptHttp = s4_request($checkout['location'], $cookieOwner);
    s4_check($ownerVoid['status'] === 303 && sales_get_receipt($httpSaleId)['status'] === 'voided' && str_contains($voidReceiptHttp['body'], 'Voided by Stage 4 Owner'), 'Owner can void a sale through the CSRF-protected route and receipt audit');

    putenv('RCS_STAGE4_BASE_URL=http://127.0.0.1:' . $port);
    putenv('RCS_STAGE4_STAFF=' . $staffName);
    putenv('RCS_STAGE4_PASSWORD=RcsStage4Test!2026');
    putenv('RCS_STAGE4_PRODUCT=Stage 4 Second Product ' . $tag);
    putenv('RCS_STAGE4_CATEGORY=' . $categoryId);
    $browser = proc_open(['rtk', 'npx', 'playwright', 'test', 'tests/stage4_browser.spec.js', '--reporter=line'], [0 => ['pipe','r'],1 => ['pipe','w'],2 => ['pipe','w']], $browserPipes, $root);
    if (!is_resource($browser)) throw new RuntimeException('Could not start the existing Playwright browser suite.');
    fclose($browserPipes[0]);
    $browserStdout = stream_get_contents($browserPipes[1]);
    $browserStderr = stream_get_contents($browserPipes[2]);
    fclose($browserPipes[1]); fclose($browserPipes[2]);
    $browserExit = proc_close($browser);
    echo $browserStdout;
    if ($browserExit !== 0) throw new RuntimeException('Stage 4 Playwright tests failed: ' . $browserStderr);
    s4_check(is_file($root . '/outputs/stage4/screenshots/1920x1080/pos.png')
        && is_file($root . '/outputs/stage4/screenshots/1440x900/sales-history.png')
        && is_file($root . '/outputs/stage4/screenshots/1280x800/receipt-print.pdf'), 'Playwright captured POS, sales history, and printed receipt at desktop sizes');

    echo 'Completed ' . $passed . ' Stage 4 integration checks.' . PHP_EOL;
    ob_end_flush();
} finally {
    if (is_resource($server)) { proc_terminate($server); proc_close($server); }
    if ($saleIds !== []) {
        if ($staffId > 0) {
            $browserSales = $pdo->prepare('SELECT id FROM sales WHERE user_id = ?');
            $browserSales->execute([$staffId]);
            $saleIds = array_merge($saleIds, array_map('intval', $browserSales->fetchAll(PDO::FETCH_COLUMN)));
        }
    } elseif ($staffId > 0) {
        $browserSales = $pdo->prepare('SELECT id FROM sales WHERE user_id = ?');
        $browserSales->execute([$staffId]);
        $saleIds = array_map('intval', $browserSales->fetchAll(PDO::FETCH_COLUMN));
    }
    if ($saleIds !== []) {
        $marks = implode(',', array_fill(0, count(array_unique($saleIds)), '?'));
        $ids = array_values(array_unique($saleIds));
        $pdo->prepare('DELETE FROM inventory_history WHERE reference_id IN (' . $marks . ') AND reference_type IN ("sale","sale_void")')->execute($ids);
        $pdo->prepare('DELETE FROM sale_items WHERE sale_id IN (' . $marks . ')')->execute($ids);
        $pdo->prepare('DELETE FROM sales WHERE id IN (' . $marks . ')')->execute($ids);
    }
    foreach ($productIds as $id) {
        $pdo->prepare('DELETE FROM inventory_history WHERE product_id = ?')->execute([$id]);
        $pdo->prepare('DELETE FROM inventory WHERE product_id = ?')->execute([$id]);
        $pdo->prepare('DELETE FROM products WHERE id = ?')->execute([$id]);
    }
    if ($categoryId > 0) $pdo->prepare('DELETE FROM categories WHERE id = ?')->execute([$categoryId]);
    foreach ([$staffId, $ownerId] as $id) if ($id > 0) $pdo->prepare('DELETE FROM users WHERE id = ?')->execute([$id]);
    foreach ([$cookieOwner, $cookieStaff, $cookieAnonymous, $serverLog] as $file) if (is_string($file) && is_file($file)) unlink($file);
    if (ob_get_level() > 0) ob_end_flush();
}
