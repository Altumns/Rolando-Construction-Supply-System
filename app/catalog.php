<?php
declare(strict_types=1);

function catalog_categories(string $search = '', bool $includeInactive = true): array
{
    $sql = 'SELECT c.id, c.name, c.slug, c.description, c.is_active, c.created_at, c.updated_at,
                   COUNT(p.id) AS product_count
            FROM categories c
            LEFT JOIN products p ON p.category_id = c.id
            WHERE (:active = 1 OR c.is_active = 1)';
    $params = ['active' => $includeInactive ? 1 : 0];
    if ($search !== '') {
        $sql .= ' AND (c.name LIKE :name_search OR c.description LIKE :description_search)';
        $params['name_search'] = '%' . $search . '%';
        $params['description_search'] = '%' . $search . '%';
    }
    $sql .= ' GROUP BY c.id ORDER BY c.name';
    $statement = db()->prepare($sql);
    $statement->execute($params);
    return $statement->fetchAll();
}

function catalog_category(int $id): ?array
{
    $statement = db()->prepare('SELECT id, name, slug, description, is_active FROM categories WHERE id = :id');
    $statement->execute(['id' => $id]);
    $category = $statement->fetch();
    return $category ?: null;
}

function catalog_save_category(array $input): int
{
    $id = filter_var($input['category_id'] ?? 0, FILTER_VALIDATE_INT, ['options' => ['min_range' => 0]]) ?: 0;
    $name = trim((string) ($input['name'] ?? ''));
    $description = trim((string) ($input['description'] ?? ''));
    if ($name === '' || mb_strlen($name) > 100) {
        throw new InvalidArgumentException('Category name is required and must be 100 characters or fewer.');
    }
    if (mb_strlen($description) > 500) {
        throw new InvalidArgumentException('Category description must be 500 characters or fewer.');
    }

    $duplicate = db()->prepare('SELECT id FROM categories WHERE name = :name AND id <> :id LIMIT 1');
    $duplicate->execute(['name' => $name, 'id' => $id]);
    if ($duplicate->fetchColumn()) {
        throw new DomainException('A category with that name already exists.');
    }

    $slugBase = iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', mb_strtolower($name, 'UTF-8')) ?: $name;
    $slugBase = trim((string) preg_replace('/[^a-z0-9]+/', '-', strtolower($slugBase)), '-');
    if ($slugBase === '') {
        $slugBase = 'category';
    }
    $slug = $slugBase;
    $suffix = 2;
    while (true) {
        $slugCheck = db()->prepare('SELECT id FROM categories WHERE slug = :slug AND id <> :id LIMIT 1');
        $slugCheck->execute(['slug' => $slug, 'id' => $id]);
        if (!$slugCheck->fetchColumn()) {
            break;
        }
        $slug = $slugBase . '-' . $suffix++;
    }

    if ($id > 0) {
        if (catalog_category($id) === null) {
            throw new DomainException('The category could not be found.');
        }
        $statement = db()->prepare('UPDATE categories SET name = :name, slug = :slug, description = :description WHERE id = :id');
        $statement->execute(['name' => $name, 'slug' => $slug, 'description' => $description ?: null, 'id' => $id]);
        return $id;
    }

    $statement = db()->prepare('INSERT INTO categories (name, slug, description) VALUES (:name, :slug, :description)');
    $statement->execute(['name' => $name, 'slug' => $slug, 'description' => $description ?: null]);
    return (int) db()->lastInsertId();
}

function catalog_set_category_active(int $id, bool $active): void
{
    $statement = db()->prepare('UPDATE categories SET is_active = :active WHERE id = :id');
    $statement->execute(['active' => $active ? 1 : 0, 'id' => $id]);
    if ($statement->rowCount() === 0 && catalog_category($id) === null) {
        throw new DomainException('The category could not be found.');
    }
}

function catalog_products(string $search = '', int $categoryId = 0, bool $includeArchived = false): array
{
    $sql = 'SELECT p.id, p.category_id, p.sku, p.barcode, p.name, p.description, p.unit,
                   p.cost_price, p.selling_price, p.reorder_level, p.is_archived,
                   c.name AS category_name, COALESCE(i.quantity, 0) AS quantity
            FROM products p
            INNER JOIN categories c ON c.id = p.category_id
            LEFT JOIN inventory i ON i.product_id = p.id
            WHERE (:include_archived = 1 OR p.is_archived = 0)';
    $params = ['include_archived' => $includeArchived ? 1 : 0];
    if ($search !== '') {
        $sql .= ' AND (p.name LIKE :name_search OR p.sku LIKE :sku_search OR p.barcode LIKE :barcode_search)';
        $params['name_search'] = '%' . $search . '%';
        $params['sku_search'] = '%' . $search . '%';
        $params['barcode_search'] = '%' . $search . '%';
    }
    if ($categoryId > 0) {
        $sql .= ' AND p.category_id = :category_id';
        $params['category_id'] = $categoryId;
    }
    $sql .= ' ORDER BY p.name LIMIT 1000';
    $statement = db()->prepare($sql);
    $statement->execute($params);
    return $statement->fetchAll();
}

function catalog_product(int $id): ?array
{
    $statement = db()->prepare(
        'SELECT p.id, p.category_id, p.sku, p.barcode, p.name, p.description, p.unit,
                p.cost_price, p.selling_price, p.reorder_level, p.is_archived,
                COALESCE(i.quantity, 0) AS quantity
         FROM products p LEFT JOIN inventory i ON i.product_id = p.id WHERE p.id = :id'
    );
    $statement->execute(['id' => $id]);
    $product = $statement->fetch();
    return $product ?: null;
}

function catalog_product_count(string $search = '', int $categoryId = 0, bool $includeArchived = false): int
{
    $sql = 'SELECT COUNT(*) FROM products p WHERE (:include_archived = 1 OR p.is_archived = 0)';
    $params = ['include_archived' => $includeArchived ? 1 : 0];
    if ($search !== '') {
        $sql .= ' AND (p.name LIKE :name_search OR p.sku LIKE :sku_search OR p.barcode LIKE :barcode_search)';
        $params['name_search'] = '%' . $search . '%';
        $params['sku_search'] = '%' . $search . '%';
        $params['barcode_search'] = '%' . $search . '%';
    }
    if ($categoryId > 0) {
        $sql .= ' AND p.category_id = :category_id';
        $params['category_id'] = $categoryId;
    }
    $statement = db()->prepare($sql);
    $statement->execute($params);
    return (int) $statement->fetchColumn();
}

function catalog_normalize_price(mixed $value, string $label): string
{
    $value = trim((string) $value);
    if (!preg_match('/\A\d{1,11}(?:\.\d{1,2})?\z/', $value)) {
        throw new InvalidArgumentException($label . ' must be a nonnegative amount with up to two decimal places.');
    }
    [$whole, $fraction] = array_pad(explode('.', $value, 2), 2, '');
    $whole = ltrim($whole, '0') ?: '0';
    return $whole . '.' . str_pad($fraction, 2, '0');
}

function catalog_save_product(array $input): int
{
    $id = filter_var($input['product_id'] ?? 0, FILTER_VALIDATE_INT, ['options' => ['min_range' => 0]]) ?: 0;
    $categoryId = filter_var($input['category_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]) ?: 0;
    $sku = trim((string) ($input['sku'] ?? ''));
    $barcode = trim((string) ($input['barcode'] ?? ''));
    $name = trim((string) ($input['name'] ?? ''));
    $description = trim((string) ($input['description'] ?? ''));
    $unit = trim((string) ($input['unit'] ?? ''));
    $reorderRaw = (string) ($input['reorder_level'] ?? '');

    if ($sku === '' || strlen($sku) > 64) {
        throw new InvalidArgumentException('SKU is required and must be 64 characters or fewer.');
    }
    if ($name === '' || mb_strlen($name) > 180) {
        throw new InvalidArgumentException('Product name is required and must be 180 characters or fewer.');
    }
    if ($unit === '' || mb_strlen($unit) > 40) {
        throw new InvalidArgumentException('Unit is required and must be 40 characters or fewer.');
    }
    if (strlen($barcode) > 64 || mb_strlen($description) > 60000) {
        throw new InvalidArgumentException('Barcode or product description is too long.');
    }
    if (!preg_match('/\A\d{1,10}\z/', $reorderRaw) || (int) $reorderRaw > 2147483647) {
        throw new InvalidArgumentException('Reorder level must be a whole number of 0 or more.');
    }
    $costPrice = catalog_normalize_price($input['cost_price'] ?? '', 'Cost price');
    $sellingPrice = catalog_normalize_price($input['selling_price'] ?? '', 'Selling price');

    $current = $id > 0 ? catalog_product($id) : null;
    if ($id > 0 && $current === null) {
        throw new DomainException('The product could not be found.');
    }

    $category = db()->prepare('SELECT is_active FROM categories WHERE id = :id');
    $category->execute(['id' => $categoryId]);
    $categoryState = $category->fetchColumn();
    if ($categoryState === false || (!(bool) $categoryState && (int) ($current['category_id'] ?? 0) !== $categoryId)) {
        throw new InvalidArgumentException('Choose an active product category.');
    }

    $skuCheck = db()->prepare('SELECT id FROM products WHERE sku = :sku AND id <> :id LIMIT 1');
    $skuCheck->execute(['sku' => $sku, 'id' => $id]);
    if ($skuCheck->fetchColumn()) {
        throw new DomainException('That SKU is already assigned to another product.');
    }
    if ($barcode !== '') {
        $barcodeCheck = db()->prepare('SELECT id FROM products WHERE barcode = :barcode AND id <> :id LIMIT 1');
        $barcodeCheck->execute(['barcode' => $barcode, 'id' => $id]);
        if ($barcodeCheck->fetchColumn()) {
            throw new DomainException('That barcode is already assigned to another product.');
        }
    }

    $params = [
        'category_id' => $categoryId,
        'sku' => $sku,
        'barcode' => $barcode !== '' ? $barcode : null,
        'name' => $name,
        'description' => $description !== '' ? $description : null,
        'unit' => $unit,
        'cost_price' => $costPrice,
        'selling_price' => $sellingPrice,
        'reorder_level' => (int) $reorderRaw,
    ];

    if ($id > 0) {
        $statement = db()->prepare(
            'UPDATE products SET category_id = :category_id, sku = :sku, barcode = :barcode,
             name = :name, description = :description, unit = :unit, cost_price = :cost_price,
             selling_price = :selling_price, reorder_level = :reorder_level WHERE id = :id'
        );
        $statement->execute($params + ['id' => $id]);
        return $id;
    }

    $pdo = db();
    $pdo->beginTransaction();
    try {
        $statement = $pdo->prepare(
            'INSERT INTO products (category_id, sku, barcode, name, description, unit, cost_price, selling_price, reorder_level)
             VALUES (:category_id, :sku, :barcode, :name, :description, :unit, :cost_price, :selling_price, :reorder_level)'
        );
        $statement->execute($params);
        $productId = (int) $pdo->lastInsertId();
        $inventory = $pdo->prepare('INSERT INTO inventory (product_id, quantity) VALUES (:product_id, 0)');
        $inventory->execute(['product_id' => $productId]);
        $pdo->commit();
        return $productId;
    } catch (Throwable $error) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $error;
    }
}

function catalog_set_product_archived(int $id, bool $archived): void
{
    $statement = db()->prepare('UPDATE products SET is_archived = :archived WHERE id = :id');
    $statement->execute(['archived' => $archived ? 1 : 0, 'id' => $id]);
    if ($statement->rowCount() === 0 && catalog_product($id) === null) {
        throw new DomainException('The product could not be found.');
    }
}

function catalog_low_stock_products(): array
{
    $statement = db()->query(
        'SELECT p.id, p.sku, p.name, p.unit, p.reorder_level, c.name AS category_name,
                COALESCE(i.quantity, 0) AS quantity
         FROM products p INNER JOIN categories c ON c.id = p.category_id
         LEFT JOIN inventory i ON i.product_id = p.id
         WHERE p.is_archived = 0 AND COALESCE(i.quantity, 0) <= p.reorder_level
         ORDER BY COALESCE(i.quantity, 0), p.name LIMIT 1000'
    );
    return $statement->fetchAll();
}

function catalog_stock_summary(): array
{
    $row = db()->query(
        'SELECT COUNT(*) AS total,
                SUM(CASE WHEN COALESCE(i.quantity, 0) > p.reorder_level THEN 1 ELSE 0 END) AS healthy,
                SUM(CASE WHEN COALESCE(i.quantity, 0) > 0 AND COALESCE(i.quantity, 0) <= p.reorder_level THEN 1 ELSE 0 END) AS low,
                SUM(CASE WHEN COALESCE(i.quantity, 0) = 0 THEN 1 ELSE 0 END) AS out_of_stock
         FROM products p LEFT JOIN inventory i ON i.product_id = p.id WHERE p.is_archived = 0'
    )->fetch();
    return array_map('intval', $row ?: ['total' => 0, 'healthy' => 0, 'low' => 0, 'out_of_stock' => 0]);
}

function catalog_inventory_history(string $search = ''): array
{
    $sql = 'SELECT h.id, h.movement_type, h.quantity_delta, h.quantity_before, h.quantity_after,
                   h.reference_type, h.reference_id, h.notes, h.created_at,
                   p.sku, p.name AS product_name, p.unit, u.full_name AS actor_name
            FROM inventory_history h
            INNER JOIN products p ON p.id = h.product_id
            LEFT JOIN users u ON u.id = h.user_id';
    $params = [];
    if ($search !== '') {
        $sql .= ' WHERE (p.sku LIKE :sku OR p.name LIKE :name OR h.notes LIKE :notes)';
        $params = ['sku' => '%' . $search . '%', 'name' => '%' . $search . '%', 'notes' => '%' . $search . '%'];
    }
    $sql .= ' ORDER BY h.id DESC LIMIT 500';
    $statement = db()->prepare($sql);
    $statement->execute($params);
    return $statement->fetchAll();
}
