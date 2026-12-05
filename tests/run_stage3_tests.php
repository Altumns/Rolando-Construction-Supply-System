<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require_once dirname(__DIR__) . '/app/db.php';
require_once dirname(__DIR__) . '/app/catalog.php';
require_once dirname(__DIR__) . '/app/inventory.php';

$pdo = db();
$root = dirname(__DIR__);
$suffix = bin2hex(random_bytes(5));
$categoryName = 'Stage 3 Test ' . $suffix;
$editedCategoryName = 'Stage 3 Edited ' . $suffix;
$sku = 'STG3-' . strtoupper($suffix);
$actorUsername = 'stage3_owner_' . $suffix;
$actorId = 0;
$categoryId = 0;
$productId = 0;
$server = null;
$passed = 0;
$portSocket = stream_socket_server('tcp://127.0.0.1:0', $errno, $errorMessage);
if ($portSocket === false) throw new RuntimeException('Could not reserve a test port: ' . $errorMessage);
$address = stream_socket_get_name($portSocket, false);
$port = (int) substr((string) strrchr((string) $address, ':'), 1);
fclose($portSocket);
$cookieJar = tempnam(sys_get_temp_dir(), 'rcs-stage3-cookie-');
$anonymousCookieJar = tempnam(sys_get_temp_dir(), 'rcs-stage3-anon-');
$serverLog = tempnam(sys_get_temp_dir(), 'rcs-stage3-server-');
ob_start();

function check(bool $condition, string $message): void
{
    global $passed;
    if (!$condition) throw new RuntimeException('FAIL: ' . $message);
    $passed++;
    echo 'PASS: ' . $message . PHP_EOL;
}

function expect_failure(callable $operation, string $message, array $types = [Throwable::class]): void
{
    try {
        $operation();
    } catch (Throwable $error) {
        foreach ($types as $type) {
            if ($error instanceof $type) {
                check(true, $message);
                return;
            }
        }
        throw new RuntimeException('Unexpected exception for ' . $message . ': ' . get_class($error) . ' ' . $error->getMessage());
    }
    check(false, $message);
}

function web_request(string $path, string $jar, string $method = 'GET', array $data = []): array
{
    global $port;
    $curl = curl_init('http://127.0.0.1:' . $port . $path);
    curl_setopt_array($curl, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HEADER => true,
        CURLOPT_COOKIEFILE => $jar,
        CURLOPT_COOKIEJAR => $jar,
        CURLOPT_CONNECTTIMEOUT => 3,
        CURLOPT_TIMEOUT => 7,
        CURLOPT_CUSTOMREQUEST => $method,
    ]);
    if ($method === 'POST') curl_setopt($curl, CURLOPT_POSTFIELDS, http_build_query($data));
    $result = curl_exec($curl);
    if ($result === false) {
        $error = curl_error($curl);
        curl_close($curl);
        throw new RuntimeException('Web request failed: ' . $error);
    }
    $status = (int) curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
    $headerSize = (int) curl_getinfo($curl, CURLINFO_HEADER_SIZE);
    curl_close($curl);
    $headers = substr($result, 0, $headerSize);
    preg_match('/^Location:\s*(.+)$/mi', $headers, $location);
    return [
        'status' => $status,
        'location' => trim($location[1] ?? ''),
        'body' => substr($result, $headerSize),
    ];
}

function form_token(string $html): string
{
    if (!preg_match('/name="csrf_token" value="([a-f0-9]{64})"/', $html, $match)) {
        throw new RuntimeException('Form is missing its CSRF token.');
    }
    return $match[1];
}

try {
    $userInsert = $pdo->prepare(
        "INSERT INTO users (username, email, full_name, password_hash, role)
         VALUES (:username, :email, :name, :hash, 'owner')"
    );
    $userInsert->execute([
        'username' => $actorUsername,
        'email' => $actorUsername . '@example.test',
        'name' => 'Stage 3 Test Owner',
        'hash' => password_hash('Stage3TestPassword!2026', PASSWORD_DEFAULT),
    ]);
    $actorId = (int) $pdo->lastInsertId();

    $categoryId = catalog_save_category(['name' => $categoryName, 'description' => 'Test category description']);
    check((int) catalog_category($categoryId)['is_active'] === 1, 'category creation');
    check(count(catalog_categories($suffix)) === 1, 'category search');
    catalog_save_category(['category_id' => $categoryId, 'name' => $editedCategoryName, 'description' => 'Edited description']);
    check(catalog_category($categoryId)['name'] === $editedCategoryName, 'category editing');
    expect_failure(
        fn() => catalog_save_category(['name' => $editedCategoryName]),
        'duplicate category names are rejected',
        [DomainException::class]
    );

    $productId = catalog_save_product([
        'category_id' => $categoryId,
        'sku' => $sku,
        'name' => 'Stage 3 Test Product ' . $suffix,
        'unit' => 'pcs',
        'cost_price' => '10.25',
        'selling_price' => '15.50',
        'reorder_level' => '25',
    ]);
    check((int) catalog_product($productId)['quantity'] === 0, 'product creation initializes inventory at zero');
    check(count(catalog_products($sku)) === 1, 'product listing and SKU search');
    expect_failure(
        fn() => catalog_save_product([
            'category_id' => $categoryId,
            'sku' => $sku,
            'name' => 'Duplicate SKU Product',
            'unit' => 'pcs',
            'cost_price' => '1',
            'selling_price' => '2',
            'reorder_level' => '0',
        ]),
        'duplicate SKUs are rejected',
        [DomainException::class]
    );
    expect_failure(
        fn() => catalog_save_product([
            'category_id' => $categoryId,
            'sku' => 'NEG-' . $suffix,
            'name' => 'Negative Price Product',
            'unit' => 'pcs',
            'cost_price' => '0',
            'selling_price' => '-1',
            'reorder_level' => '0',
        ]),
        'negative prices are rejected',
        [InvalidArgumentException::class]
    );

    expect_failure(
        fn() => $pdo->prepare('DELETE FROM categories WHERE id = ?')->execute([$categoryId]),
        'category deletion is blocked while products reference it',
        [PDOException::class]
    );
    catalog_set_category_active($categoryId, false);
    check((int) catalog_category($categoryId)['is_active'] === 0, 'category deactivation preserves referenced category');
    catalog_set_category_active($categoryId, true);

    inventory_move($productId, 'stock_in', '20', $actorId, ['reference' => 'TEST-DELIVERY-1']);
    check((int) catalog_product($productId)['quantity'] === 20, 'Stock In applies a positive whole-number quantity');
    $lowStock = catalog_low_stock_products();
    check(in_array($productId, array_map(static fn(array $row): int => (int) $row['id'], $lowStock), true), 'low-stock status uses the product reorder threshold');
    $firstMovement = $pdo->prepare('SELECT user_id, quantity_before, quantity_after FROM inventory_history WHERE product_id = :id ORDER BY id DESC LIMIT 1');
    $firstMovement->execute(['id' => $productId]);
    $history = $firstMovement->fetch();
    check((int) $history['user_id'] === $actorId && (int) $history['quantity_before'] === 0 && (int) $history['quantity_after'] === 20, 'movement history records the authenticated actor and stock snapshots');

    catalog_save_product([
        'product_id' => $productId,
        'category_id' => $categoryId,
        'sku' => $sku,
        'name' => 'Stage 3 Edited Product ' . $suffix,
        'unit' => 'pcs',
        'cost_price' => '11.00',
        'selling_price' => '16.00',
        'reorder_level' => '5',
    ]);
    $editedProduct = catalog_product($productId);
    check($editedProduct['name'] === 'Stage 3 Edited Product ' . $suffix && (int) $editedProduct['quantity'] === 20, 'product editing changes details without changing stock');
    check(!in_array($productId, array_map(static fn(array $row): int => (int) $row['id'], catalog_low_stock_products()), true), 'healthy product leaves the low-stock list');

    inventory_move($productId, 'stock_out', '7', $actorId, ['reason' => 'Damaged during test']);
    check((int) catalog_product($productId)['quantity'] === 13, 'Stock Out applies the requested quantity');
    inventory_move($productId, 'adjustment', '10', $actorId, ['reason' => 'Test count reconciliation']);
    check((int) catalog_product($productId)['quantity'] === 10, 'stock adjustment records the new physical count');

    foreach ([['stock_in', '0'], ['stock_in', '-1'], ['stock_out', '1.5']] as [$type, $amount]) {
        expect_failure(
            fn() => inventory_move($productId, $type, $amount, $actorId, ['reference' => 'TEST-INVALID', 'reason' => 'Test']),
            'invalid quantity is rejected: ' . $type . ' ' . $amount,
            [InvalidArgumentException::class]
        );
    }
    expect_failure(
        fn() => inventory_move($productId, 'stock_out', '11', $actorId, ['reason' => 'Excess test removal']),
        'Stock Out rejects insufficient stock',
        [DomainException::class]
    );
    check((int) catalog_product($productId)['quantity'] === 10, 'rejected stock movement leaves quantity unchanged');

    $historyCount = (int) $pdo->query('SELECT COUNT(*) FROM inventory_history WHERE product_id = ' . (int) $productId)->fetchColumn();
    expect_failure(
        fn() => inventory_move($productId, 'stock_in', '2', PHP_INT_MAX, ['reference' => 'TEST-ROLLBACK']),
        'history insert failure is raised for transaction rollback'
    );
    check((int) catalog_product($productId)['quantity'] === 10, 'failed history insert rolls the stock update back');
    check((int) $pdo->query('SELECT COUNT(*) FROM inventory_history WHERE product_id = ' . (int) $productId)->fetchColumn() === $historyCount, 'failed movement writes no partial history row');

    catalog_set_product_archived($productId, true);
    check(catalog_products($sku) === [], 'archived products are hidden from active listing');
    check(count(catalog_products($sku, 0, true)) === 1, 'archived products remain available in the archived listing');
    catalog_set_product_archived($productId, false);

    $command = [PHP_BINARY, '-S', '127.0.0.1:' . $port, 'router.php'];
    $server = proc_open($command, [0 => ['pipe', 'r'], 1 => ['file', $serverLog, 'a'], 2 => ['file', $serverLog, 'a']], $pipes, $root);
    if (!is_resource($server)) throw new RuntimeException('Could not start the temporary web server.');
    fclose($pipes[0]);
    $ready = false;
    for ($attempt = 0; $attempt < 50; $attempt++) {
        $socket = @fsockopen('127.0.0.1', $port, $errno, $errorMessage, 0.1);
        if ($socket !== false) { fclose($socket); $ready = true; break; }
        usleep(100000);
    }
    if (!$ready) throw new RuntimeException('Temporary web server did not start.');

    $anonymous = web_request('/owner/products', $anonymousCookieJar);
    check($anonymous['status'] === 303 && parse_url($anonymous['location'], PHP_URL_PATH) === '/login', 'unauthorized Owner product access is rejected');
    $login = web_request('/login', $cookieJar);
    $loginResponse = web_request('/login', $cookieJar, 'POST', [
        'csrf_token' => form_token($login['body']),
        'username' => $actorUsername,
        'password' => 'Stage3TestPassword!2026',
    ]);
    check($loginResponse['status'] === 303 && parse_url($loginResponse['location'], PHP_URL_PATH) === '/owner/dashboard', 'temporary Owner can authenticate for route checks');

    $categoryPage = web_request('/owner/categories?q=' . rawurlencode($suffix), $cookieJar);
    check($categoryPage['status'] === 200 && str_contains($categoryPage['body'], $editedCategoryName), 'category list and search route render database records');
    $categoryEditPage = web_request('/owner/categories?edit=' . $categoryId, $cookieJar);
    $categoryPost = web_request('/owner/categories', $cookieJar, 'POST', [
        'csrf_token' => form_token($categoryEditPage['body']),
        'action' => 'save_category',
        'category_id' => (string) $categoryId,
        'name' => $categoryName,
        'description' => 'Edited through the Owner form',
    ]);
    check($categoryPost['status'] === 303 && catalog_category($categoryId)['description'] === 'Edited through the Owner form', 'category form submits with CSRF protection');

    $productEditPage = web_request('/owner/products/edit?id=' . $productId, $cookieJar);
    $productPost = web_request('/owner/products/save', $cookieJar, 'POST', [
        'csrf_token' => form_token($productEditPage['body']),
        'product_id' => (string) $productId,
        'category_id' => (string) $categoryId,
        'sku' => $sku,
        'name' => 'Stage 3 Web Edited ' . $suffix,
        'unit' => 'pcs',
        'cost_price' => '12.00',
        'selling_price' => '17.00',
        'reorder_level' => '5',
    ]);
    check($productPost['status'] === 303 && catalog_product($productId)['name'] === 'Stage 3 Web Edited ' . $suffix, 'product form edits the database record');
    check((int) catalog_product($productId)['quantity'] === 10, 'product form does not modify inventory');

    $stockInPage = web_request('/owner/stock-in?item=' . rawurlencode($sku), $cookieJar);
    $stockInPost = web_request('/owner/stock-in', $cookieJar, 'POST', [
        'csrf_token' => form_token($stockInPage['body']),
        'product_id' => (string) $productId,
        'quantity' => '1',
        'reference' => 'TEST-WEB-RECEIPT',
        'supplier' => '',
        'notes' => 'Web form movement test',
    ]);
    check($stockInPost['status'] === 303 && (int) catalog_product($productId)['quantity'] === 11, 'stock form updates inventory through the authenticated route');
    $historyPage = web_request('/owner/stock-movements?q=' . rawurlencode($sku), $cookieJar);
    check($historyPage['status'] === 200 && str_contains($historyPage['body'], 'Web form movement test'), 'movement history page shows the saved reference and notes');

    echo 'Completed ' . $passed . ' Stage 3 checks.' . PHP_EOL;
    ob_end_flush();
} finally {
    if (is_resource($server)) { proc_terminate($server); proc_close($server); }
    if ($productId > 0) {
        $deleteHistory = $pdo->prepare('DELETE FROM inventory_history WHERE product_id = ?');
        $deleteHistory->execute([$productId]);
        $deleteInventory = $pdo->prepare('DELETE FROM inventory WHERE product_id = ?');
        $deleteInventory->execute([$productId]);
        $deleteProduct = $pdo->prepare('DELETE FROM products WHERE id = ?');
        $deleteProduct->execute([$productId]);
    }
    if ($categoryId > 0) {
        $deleteCategory = $pdo->prepare('DELETE FROM categories WHERE id = ?');
        $deleteCategory->execute([$categoryId]);
    }
    if ($actorId > 0) {
        $deleteActor = $pdo->prepare('DELETE FROM users WHERE id = ?');
        $deleteActor->execute([$actorId]);
    }
    foreach ([$cookieJar, $anonymousCookieJar, $serverLog] as $file) {
        if (is_string($file) && is_file($file)) unlink($file);
    }
    if (ob_get_level() > 0) ob_end_flush();
}
