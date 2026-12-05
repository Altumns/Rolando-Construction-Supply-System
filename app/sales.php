<?php
declare(strict_types=1);

function sales_money_to_cents(mixed $value, string $label): int
{
    $value = trim((string) $value);
    if (!preg_match('/\A\d{1,11}(?:\.\d{1,2})?\z/', $value)) {
        throw new InvalidArgumentException($label . ' must be a nonnegative amount with up to two decimal places.');
    }
    [$whole, $fraction] = array_pad(explode('.', $value, 2), 2, '');
    return ((int) $whole * 100) + (int) str_pad($fraction, 2, '0');
}

function sales_cents_to_decimal(int $cents): string
{
    if ($cents < 0) throw new InvalidArgumentException('Money values cannot be negative.');
    return intdiv($cents, 100) . '.' . str_pad((string) ($cents % 100), 2, '0', STR_PAD_LEFT);
}

function sales_format_money(mixed $decimal): string
{
    $cents = sales_money_to_cents($decimal, 'Amount');
    return sales_format_cents($cents);
}

function sales_format_cents(int $cents): string
{
    return '₱' . number_format(intdiv($cents, 100)) . '.' . str_pad((string) ($cents % 100), 2, '0', STR_PAD_LEFT);
}

function sales_find_by_idempotency_key(string $key, int $actorId): ?array
{
    if (!preg_match('/\A[a-f0-9]{64}\z/', $key)) return null;
    $query = db()->prepare('SELECT id, user_id FROM sales WHERE idempotency_key = :key AND user_id = :user');
    $query->execute(['key' => $key, 'user' => $actorId]);
    return $query->fetch() ?: null;
}

function sales_cart_products(array $cart): array
{
    $rows = [];
    foreach ($cart as $productId => $quantity) {
        $id = filter_var($productId, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        if (!$id) continue;
        $product = catalog_product((int) $id);
        if ($product !== null) $rows[(int) $id] = $product;
    }
    return $rows;
}

function sales_render_product_tiles(array $products): string
{
    if ($products === []) return '<p class="bg-surface border border-border rounded-md p-6 text-body-md text-on-surface-muted">No in-stock products match this search.</p>';
    $html = '';
    foreach ($products as $product) {
        $id = (int) $product['id'];
        $priceCents = sales_money_to_cents($product['selling_price'], 'Product price');
        $stock = (int) $product['quantity'];
        $html .= '<button type="button" data-add-product data-id="' . $id . '" data-name="' . h($product['name'])
            . '" data-sku="' . h($product['sku']) . '" data-unit="' . h($product['unit']) . '" data-price-cents="' . $priceCents
            . '" data-stock="' . $stock . '" class="pos-product bg-surface border border-border hover:border-primary hover:bg-primary-tint rounded-md p-4 flex items-center gap-4 text-left transition-colors duration-state-change">'
            . '<div class="w-16 h-16 rounded border border-border shrink-0 product-art"><span class="material-symbols-outlined" aria-hidden="true">inventory_2</span></div>'
            . '<span class="flex-1 min-w-0"><span class="block font-title text-title-md text-on-surface">' . h($product['name']) . '</span>'
            . '<span class="block font-mono text-mono-md text-primary tabular-nums">' . h(sales_format_cents($priceCents)) . ' / ' . h($product['unit']) . '</span>'
            . '<span class="block font-body text-label-sm text-on-surface-muted">SKU ' . h($product['sku']) . ' · ' . number_format($stock) . ' ' . h($product['unit']) . ' available</span></span>'
            . '<span class="inline-flex items-center justify-center w-10 h-10 rounded bg-primary text-on-primary font-headline text-title-lg shrink-0" aria-hidden="true">+</span></button>';
    }
    return $html;
}

function sales_render_cart(array $cart, array $products): string
{
    $html = '';
    foreach ($cart as $productId => $quantity) {
        $id = (int) $productId;
        if (!isset($products[$id]) || !is_numeric($quantity) || (int) $quantity < 1) continue;
        $product = $products[$id];
        $quantity = (int) $quantity;
        $priceCents = sales_money_to_cents($product['selling_price'], 'Product price');
        $html .= '<div class="pos-cart-row py-3 flex items-center justify-between gap-2" data-cart-row data-id="' . $id
            . '" data-price-cents="' . $priceCents . '" data-stock="' . (int) $product['quantity'] . '">'
            . '<div class="min-w-0 flex-1"><p class="font-title text-title-md text-on-surface">' . h($product['name']) . '</p>'
            . '<p class="font-body text-label-md text-on-surface-muted">' . h(sales_format_cents($priceCents)) . ' × <span data-quantity-label>' . $quantity . '</span> ' . h($product['unit']) . '</p>'
            . '<input type="hidden" name="items[' . $id . ']" value="' . $quantity . '" data-cart-quantity></div>'
            . '<div class="flex items-center gap-1.5 shrink-0"><button type="button" data-cart-step="-1" aria-label="Decrease ' . h($product['name']) . ' quantity" class="w-9 h-9 rounded border border-border-strong hover:bg-surface-subtle">−</button>'
            . '<span class="font-mono text-mono-md tabular-nums w-20 text-right" data-line-total>' . h(sales_format_cents($priceCents * $quantity)) . '</span>'
            . '<button type="button" data-cart-step="1" aria-label="Increase ' . h($product['name']) . ' quantity" class="w-9 h-9 rounded border border-border-strong hover:bg-surface-subtle">+</button>'
            . '<button type="button" data-cart-remove aria-label="Remove ' . h($product['name']) . ' from cart" class="w-9 h-9 rounded text-error hover:bg-error-container">×</button></div></div>';
    }
    if ($html === '') return '<p class="py-5 text-body-md text-on-surface-muted" data-cart-empty>Your cart is empty. Select products to begin.</p>';
    return $html;
}

function sales_active_products(string $search = '', int $categoryId = 0): array
{
    $sql = 'SELECT p.id, p.category_id, p.sku, p.name, p.unit, p.selling_price,
                   c.name AS category_name, i.quantity
            FROM products p
            INNER JOIN categories c ON c.id = p.category_id
            INNER JOIN inventory i ON i.product_id = p.id
            WHERE p.is_archived = 0 AND i.quantity > 0';
    $params = [];
    if ($search !== '') {
        $sql .= ' AND (p.name LIKE :name OR p.sku LIKE :sku)';
        $params['name'] = '%' . $search . '%';
        $params['sku'] = '%' . $search . '%';
    }
    if ($categoryId > 0) {
        $sql .= ' AND p.category_id = :category_id';
        $params['category_id'] = $categoryId;
    }
    $sql .= ' ORDER BY p.name LIMIT 300';
    $statement = db()->prepare($sql);
    $statement->execute($params);
    return $statement->fetchAll();
}

function sales_categories(): array
{
    return db()->query('SELECT id, name FROM categories WHERE is_active = 1 ORDER BY name')->fetchAll();
}

function sales_create_cash_sale(array $cartInput, mixed $cashInput, int $actorId, string $idempotencyKey): array
{
    if ($actorId < 1 || !preg_match('/\A[a-f0-9]{64}\z/', $idempotencyKey)) {
        throw new InvalidArgumentException('The checkout session is invalid. Refresh the register and try again.');
    }
    $cart = [];
    if (!is_array($cartInput) || count($cartInput) > 100) {
        throw new InvalidArgumentException('Choose up to 100 different products per sale.');
    }
    foreach ($cartInput as $productId => $quantity) {
        if (!preg_match('/\A[1-9]\d{0,18}\z/', (string) $productId)
            || !preg_match('/\A[1-9]\d{0,9}\z/', (string) $quantity)
            || (int) $quantity > 2147483647) {
            throw new InvalidArgumentException('Each cart item needs a valid product and positive whole-number quantity.');
        }
        $cart[(int) $productId] = (int) $quantity;
    }
    if ($cart === []) throw new InvalidArgumentException('Add at least one product before checkout.');
    ksort($cart, SORT_NUMERIC);
    $cashCents = sales_money_to_cents($cashInput, 'Cash received');

    $pdo = db();
    try {
        $pdo->beginTransaction();
        $cashier = $pdo->prepare("SELECT role, is_active FROM users WHERE id = :id");
        $cashier->execute(['id' => $actorId]);
        $cashierRecord = $cashier->fetch();
        if (!$cashierRecord || !(bool) $cashierRecord['is_active'] || !in_array($cashierRecord['role'], ['owner', 'staff'], true)) {
            throw new DomainException('An active Owner or Staff account is required to complete a sale.');
        }
        $existing = $pdo->prepare('SELECT id, user_id FROM sales WHERE idempotency_key = :key FOR UPDATE');
        $existing->execute(['key' => $idempotencyKey]);
        $alreadySaved = $existing->fetch();
        if ($alreadySaved) {
            if ((int) $alreadySaved['user_id'] !== $actorId) {
                throw new DomainException('This checkout key belongs to another cashier.');
            }
            $pdo->commit();
            return ['sale_id' => (int) $alreadySaved['id'], 'duplicate' => true];
        }

        $lines = [];
        $subtotalCents = 0;
        $lock = $pdo->prepare(
            'SELECT p.id, p.sku, p.name, p.unit, p.selling_price, i.quantity
             FROM products p INNER JOIN inventory i ON i.product_id = p.id
             WHERE p.id = :id AND p.is_archived = 0 FOR UPDATE'
        );
        foreach ($cart as $productId => $quantity) {
            $lock->execute(['id' => $productId]);
            $product = $lock->fetch();
            if (!$product) throw new DomainException('A cart product is unavailable. Refresh the register and try again.');
            $stock = (int) $product['quantity'];
            if ($quantity > $stock) throw new DomainException($product['name'] . ' has only ' . number_format($stock) . ' available.');
            $unitCents = sales_money_to_cents($product['selling_price'], 'Product price');
            if ($unitCents > intdiv(9999999999999, $quantity)) throw new DomainException('The sale total exceeds the supported amount.');
            $lineCents = $unitCents * $quantity;
            if ($lineCents > 9999999999999 - $subtotalCents) throw new DomainException('The sale total exceeds the supported amount.');
            $subtotalCents += $lineCents;
            $lines[] = [
                'product_id' => $productId,
                'sku' => (string) $product['sku'],
                'name' => (string) $product['name'],
                'unit' => (string) $product['unit'],
                'quantity' => $quantity,
                'stock' => $stock,
                'unit_cents' => $unitCents,
                'line_cents' => $lineCents,
            ];
        }

        $vatCents = intdiv($subtotalCents * 12 + 50, 100);
        $totalCents = $subtotalCents + $vatCents;
        if ($cashCents < $totalCents) throw new DomainException('Cash received is less than the total due.');

        $placeholder = 'POS-TMP-' . strtoupper(bin2hex(random_bytes(12)));
        $sale = $pdo->prepare(
            "INSERT INTO sales (receipt_number, idempotency_key, user_id, customer_name, status, subtotal, vat_rate, vat_amount, total, cash_received, change_due)
             VALUES (:receipt, :idempotency, :user, 'Walk-in Customer', 'completed', :subtotal, 12.00, :vat, :total, :cash, :change)"
        );
        $sale->execute([
            'receipt' => $placeholder,
            'idempotency' => $idempotencyKey,
            'user' => $actorId,
            'subtotal' => sales_cents_to_decimal($subtotalCents),
            'vat' => sales_cents_to_decimal($vatCents),
            'total' => sales_cents_to_decimal($totalCents),
            'cash' => sales_cents_to_decimal($cashCents),
            'change' => sales_cents_to_decimal($cashCents - $totalCents),
        ]);
        $saleId = (int) $pdo->lastInsertId();
        $receiptNumber = 'POS-' . str_pad((string) $saleId, 6, '0', STR_PAD_LEFT);
        $updateReceipt = $pdo->prepare('UPDATE sales SET receipt_number = :receipt WHERE id = :id');
        $updateReceipt->execute(['receipt' => $receiptNumber, 'id' => $saleId]);

        $insertItem = $pdo->prepare(
            'INSERT INTO sale_items
              (sale_id, product_id, product_name, sku, unit_snapshot, quantity, unit_price, line_subtotal, vat_amount, line_total)
             VALUES (:sale, :product, :name, :sku, :unit, :quantity, :price, :subtotal, :vat, :total)'
        );
        $updateInventory = $pdo->prepare('UPDATE inventory SET quantity = :after WHERE product_id = :product AND quantity = :before');
        $insertHistory = $pdo->prepare(
            "INSERT INTO inventory_history
              (product_id, user_id, movement_type, quantity_delta, quantity_before, quantity_after, reference_type, reference_id, notes)
             VALUES (:product, :user, 'sale', :delta, :before, :after, 'sale', :sale, :notes)"
        );
        foreach ($lines as $line) {
            $lineVat = intdiv($line['line_cents'] * 12 + 50, 100);
            $insertItem->execute([
                'sale' => $saleId,
                'product' => $line['product_id'],
                'name' => $line['name'],
                'sku' => $line['sku'],
                'unit' => $line['unit'],
                'quantity' => $line['quantity'],
                'price' => sales_cents_to_decimal($line['unit_cents']),
                'subtotal' => sales_cents_to_decimal($line['line_cents']),
                'vat' => sales_cents_to_decimal($lineVat),
                'total' => sales_cents_to_decimal($line['line_cents'] + $lineVat),
            ]);
            $after = $line['stock'] - $line['quantity'];
            $updateInventory->execute(['after' => $after, 'product' => $line['product_id'], 'before' => $line['stock']]);
            if ($updateInventory->rowCount() !== 1) throw new RuntimeException('Inventory changed while checkout was saving.');
            $insertHistory->execute([
                'product' => $line['product_id'],
                'user' => $actorId,
                'delta' => -$line['quantity'],
                'before' => $line['stock'],
                'after' => $after,
                'sale' => $saleId,
                'notes' => $receiptNumber . ' cash sale',
            ]);
        }
        $pdo->commit();
        return ['sale_id' => $saleId, 'duplicate' => false];
    } catch (PDOException $error) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        // A simultaneous replay can race through the initial lookup; the unique key still makes it one sale.
        $lookup = $pdo->prepare('SELECT id, user_id FROM sales WHERE idempotency_key = :key');
        $lookup->execute(['key' => $idempotencyKey]);
        $existing = $lookup->fetch();
        if ($existing && (int) $existing['user_id'] === $actorId) {
            return ['sale_id' => (int) $existing['id'], 'duplicate' => true];
        }
        throw $error;
    } catch (Throwable $error) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $error;
    }
}

function sales_void(int $saleId, int $actorId): void
{
    if ($saleId < 1 || $actorId < 1) throw new InvalidArgumentException('Choose a valid sale to void.');
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $owner = $pdo->prepare("SELECT role, is_active FROM users WHERE id = :id");
        $owner->execute(['id' => $actorId]);
        $ownerRecord = $owner->fetch();
        if (!$ownerRecord || !(bool) $ownerRecord['is_active'] || $ownerRecord['role'] !== 'owner') {
            throw new DomainException('An active Owner account is required to void a sale.');
        }
        $saleLock = $pdo->prepare('SELECT id, receipt_number, status FROM sales WHERE id = :id FOR UPDATE');
        $saleLock->execute(['id' => $saleId]);
        $sale = $saleLock->fetch();
        if (!$sale) throw new DomainException('The sale could not be found.');
        if ($sale['status'] !== 'completed') throw new DomainException('Only completed sales can be voided, and a sale can only be voided once.');

        $itemQuery = $pdo->prepare('SELECT product_id, quantity FROM sale_items WHERE sale_id = :sale ORDER BY product_id');
        $itemQuery->execute(['sale' => $saleId]);
        $items = $itemQuery->fetchAll();
        if ($items === []) throw new DomainException('This sale has no items to restore.');

        $stockLock = $pdo->prepare('SELECT quantity FROM inventory WHERE product_id = :id FOR UPDATE');
        $restore = $pdo->prepare('UPDATE inventory SET quantity = :after WHERE product_id = :id AND quantity = :before');
        $history = $pdo->prepare(
            "INSERT INTO inventory_history
              (product_id, user_id, movement_type, quantity_delta, quantity_before, quantity_after, reference_type, reference_id, notes)
             VALUES (:product, :user, 'return', :delta, :before, :after, 'sale_void', :sale, :notes)"
        );
        foreach ($items as $item) {
            $productId = (int) $item['product_id'];
            $quantity = (int) $item['quantity'];
            $stockLock->execute(['id' => $productId]);
            $before = $stockLock->fetchColumn();
            if ($before === false) throw new RuntimeException('Inventory row is missing for a sold product.');
            $before = (int) $before;
            if ($before > 2147483647 - $quantity) throw new DomainException('Restoring this sale would exceed the supported stock limit.');
            $after = $before + $quantity;
            $restore->execute(['after' => $after, 'id' => $productId, 'before' => $before]);
            if ($restore->rowCount() !== 1) throw new RuntimeException('Inventory changed while the sale was being voided.');
            $history->execute([
                'product' => $productId,
                'user' => $actorId,
                'delta' => $quantity,
                'before' => $before,
                'after' => $after,
                'sale' => $saleId,
                'notes' => $sale['receipt_number'] . ' sale void; restored by Owner',
            ]);
        }
        $mark = $pdo->prepare("UPDATE sales SET status = 'voided' WHERE id = :id AND status = 'completed'");
        $mark->execute(['id' => $saleId]);
        if ($mark->rowCount() !== 1) throw new DomainException('This sale was already voided.');
        $pdo->commit();
    } catch (Throwable $error) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $error;
    }
}

function sales_get_receipt(int $saleId): ?array
{
    $saleQuery = db()->prepare(
        'SELECT s.*, u.full_name AS cashier_name FROM sales s LEFT JOIN users u ON u.id = s.user_id WHERE s.id = :id'
    );
    $saleQuery->execute(['id' => $saleId]);
    $sale = $saleQuery->fetch();
    if (!$sale) return null;
    $items = db()->prepare(
        'SELECT product_name, sku, unit_snapshot AS unit, quantity, unit_price, line_subtotal
         FROM sale_items WHERE sale_id = :sale ORDER BY id'
    );
    $items->execute(['sale' => $saleId]);
    $sale['items'] = $items->fetchAll();
    $sale['void_audit'] = null;
    if ($sale['status'] === 'voided') {
        $void = db()->prepare(
            "SELECT h.created_at, u.full_name AS voided_by
             FROM inventory_history h LEFT JOIN users u ON u.id = h.user_id
             WHERE h.reference_type = 'sale_void' AND h.reference_id = :sale
             ORDER BY h.id DESC LIMIT 1"
        );
        $void->execute(['sale' => $saleId]);
        $sale['void_audit'] = $void->fetch() ?: null;
    }
    $sale['settings'] = [];
    foreach (db()->query('SELECT setting_key, setting_value FROM settings')->fetchAll() as $setting) {
        $sale['settings'][$setting['setting_key']] = $setting['setting_value'];
    }
    return $sale;
}

function sales_list(string $search = '', string $from = '', string $to = '', int $page = 1, int $perPage = 30): array
{
    $where = [];
    $params = [];
    if ($search !== '') {
        $where[] = 's.receipt_number LIKE :receipt';
        $params['receipt'] = '%' . $search . '%';
    }
    if ($from !== '' && preg_match('/\A\d{4}-\d{2}-\d{2}\z/', $from)) {
        $where[] = 's.sold_at >= :from_date';
        $params['from_date'] = $from . ' 00:00:00';
    }
    if ($to !== '' && preg_match('/\A\d{4}-\d{2}-\d{2}\z/', $to)) {
        $where[] = 's.sold_at < DATE_ADD(:to_date, INTERVAL 1 DAY)';
        $params['to_date'] = $to . ' 00:00:00';
    }
    $clause = $where ? ' WHERE ' . implode(' AND ', $where) : '';
    $count = db()->prepare('SELECT COUNT(*) FROM sales s' . $clause);
    $count->execute($params);
    $total = (int) $count->fetchColumn();
    $pages = max(1, (int) ceil($total / $perPage));
    $page = min(max(1, $page), $pages);
    $offset = ($page - 1) * $perPage;
    $query = db()->prepare(
        'SELECT s.id, s.receipt_number, s.status, s.total, s.sold_at, u.full_name AS cashier_name
         FROM sales s LEFT JOIN users u ON u.id = s.user_id' . $clause .
         ' ORDER BY s.id DESC LIMIT ' . $perPage . ' OFFSET ' . $offset
    );
    $query->execute($params);
    return ['rows' => $query->fetchAll(), 'total' => $total, 'page' => $page, 'pages' => $pages];
}

function sales_render_history_rows(array $rows, bool $canVoid): string
{
    if ($rows === []) return '<tr><td colspan="6" class="px-6 py-10 text-center text-body-md text-on-surface-muted">No sales match this search.</td></tr>';
    $html = '';
    foreach ($rows as $sale) {
        $voided = $sale['status'] === 'voided';
        $statusClass = $voided ? 'bg-error-container text-on-error-container'
            : ($sale['status'] === 'completed' ? 'bg-success-container text-on-success-container' : 'bg-warning-container text-on-warning-container');
        $html .= '<tr class="border-b border-border"><td class="px-6 py-4 font-mono text-mono-md">' . h($sale['receipt_number']) . '</td>'
            . '<td class="px-6 py-4">' . h(date('M j, Y g:i A', strtotime((string) $sale['sold_at']))) . '</td>'
            . '<td class="px-6 py-4">' . h($sale['cashier_name'] ?? 'Former account') . '</td>'
            . '<td class="px-6 py-4 font-mono text-mono-md">' . h(sales_format_money($sale['total'])) . '</td>'
            . '<td class="px-6 py-4"><span class="px-2.5 py-1 rounded-full text-label-sm ' . $statusClass . '">' . h(ucfirst((string) $sale['status'])) . '</span></td>'
            . '<td class="px-6 py-4"><div class="flex items-center gap-2"><a href="/sales/receipt?id=' . (int) $sale['id'] . '" class="font-label text-label-md text-primary hover:text-primary-hover">Receipt</a>';
        if ($canVoid && !$voided) {
            $html .= '<form action="/owner/sales/void" method="post" data-backend-form data-confirm="Void this sale and restore its stock?">'
                . '<input type="hidden" name="sale_id" value="' . (int) $sale['id'] . '">'
                . '<button type="submit" class="font-label text-label-md text-error hover:underline">Void</button></form>';
        }
        $html .= '</div></td></tr>';
    }
    return $html;
}
