<?php
declare(strict_types=1);

function render_category_options(array $categories, int $selectedId = 0): string
{
    $html = '<option value="">Choose a category</option>';
    foreach ($categories as $category) {
        if (!(bool) $category['is_active'] && (int) $category['id'] !== $selectedId) continue;
        $selected = (int) $category['id'] === $selectedId ? ' selected' : '';
        $inactive = !(bool) $category['is_active'] ? ' (Inactive)' : '';
        $html .= '<option value="' . (int) $category['id'] . '"' . $selected . '>' . h($category['name'] . $inactive) . '</option>';
    }
    return $html;
}

function render_product_options(array $products, int $selectedId = 0): string
{
    if ($products === []) return '<option value="">No active products available</option>';
    $html = '<option value="">Choose a product</option>';
    foreach ($products as $product) {
        $label = $product['sku'] . ' — ' . $product['name'] . ' — Currently ' . number_format((int) $product['quantity']) . ' ' . $product['unit'];
        $selected = (int) $product['id'] === $selectedId ? ' selected' : '';
        $html .= '<option value="' . (int) $product['id'] . '"' . $selected . '>' . h($label) . '</option>';
    }
    return $html;
}

function render_inventory_rows(array $products, bool $archived = false): string
{
    if ($products === []) {
        return '<tr><td colspan="6" class="px-4 py-8 text-center text-on-surface-muted">No products match these filters.</td></tr>';
    }
    $html = '';
    foreach ($products as $product) {
        $quantity = (int) $product['quantity'];
        if ((bool) $product['is_archived']) {
            $status = '<span class="inline-flex items-center px-2.5 py-1 rounded-full bg-surface-subtle text-on-surface-muted font-label text-label-sm">Archived</span>';
            $numberClass = 'text-on-surface-muted';
        } elseif ($quantity === 0) {
            $status = '<span class="inline-flex items-center px-2.5 py-1 rounded-full bg-error-container text-on-error-container font-label text-label-sm">Out of Stock</span>';
            $numberClass = 'text-error';
        } elseif ($quantity <= (int) $product['reorder_level']) {
            $status = '<span class="inline-flex items-center px-2.5 py-1 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm">Low Stock</span>';
            $numberClass = 'text-on-accent-container';
        } else {
            $status = '<span class="inline-flex items-center px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm">In Stock</span>';
            $numberClass = 'text-on-surface';
        }
        $productId = (int) $product['id'];
        $sku = h($product['sku']);
        $html .= '<tr class="hover:bg-primary-tint/50 transition-colors duration-state-change">'
            . '<td class="px-4 py-4 font-mono text-mono-md text-on-surface-muted whitespace-nowrap">' . $sku . '</td>'
            . '<td class="px-4 py-4 font-title text-title-md text-on-surface whitespace-nowrap"><a class="hover:text-primary" href="/owner/products/edit?id=' . $productId . '">' . h($product['name']) . '</a></td>'
            . '<td class="px-4 py-4 font-body text-body-md text-on-surface-muted whitespace-nowrap">' . h($product['category_name']) . '</td>'
            . '<td class="px-4 py-4 font-mono text-mono-md ' . $numberClass . ' tabular-nums whitespace-nowrap">' . number_format($quantity) . ' ' . h($product['unit']) . '</td>'
            . '<td class="px-4 py-4">' . $status . '</td><td class="px-4 py-4 text-right"><div class="inline-flex items-center gap-2">';
        if (!$archived) {
            $encodedSku = rawurlencode((string) $product['sku']);
            $html .= '<a href="/owner/stock-in?item=' . $encodedSku . '" class="inline-flex items-center min-h-[40px] px-3 py-1.5 bg-surface hover:bg-primary-tint text-primary border border-primary font-label text-label-md rounded whitespace-nowrap">Restock</a>'
                . '<a href="/owner/adjust-stock?item=' . $encodedSku . '" class="inline-flex items-center min-h-[40px] px-3 py-1.5 bg-surface hover:bg-surface-subtle text-on-surface border border-border-strong font-label text-label-md rounded whitespace-nowrap">Adjust</a>';
        }
        $html .= '<a href="/owner/products/edit?id=' . $productId . '" class="inline-flex items-center min-h-[40px] px-3 py-1.5 bg-surface hover:bg-surface-subtle text-on-surface border border-border-strong font-label text-label-md rounded whitespace-nowrap">Edit</a>';
        $html .= '</div></td></tr>';
    }
    return $html;
}

function render_low_stock_rows(array $products): string
{
    if ($products === []) {
        return '<tr><td colspan="6" class="px-5 py-8 text-center text-on-surface-muted">No products are at or below their reorder point.</td></tr>';
    }
    $html = '';
    foreach ($products as $product) {
        $quantity = (int) $product['quantity'];
        $out = $quantity === 0;
        $status = $out
            ? '<span class="inline-flex items-center px-2.5 py-1 rounded-full bg-error-container text-on-error-container font-label text-label-sm whitespace-nowrap">Out of Stock</span>'
            : '<span class="inline-flex items-center px-2.5 py-1 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm whitespace-nowrap">Low Stock</span>';
        $html .= '<tr class="hover:bg-primary-tint/50 transition-colors duration-state-change">'
            . '<td class="px-5 py-4 font-title text-title-md text-on-surface whitespace-nowrap">' . h($product['name']) . '<span class="block font-mono text-mono-sm text-on-surface-muted">' . h($product['sku']) . '</span></td>'
            . '<td class="px-5 py-4 font-mono text-mono-md ' . ($out ? 'text-error' : 'text-on-accent-container') . ' tabular-nums whitespace-nowrap">' . number_format($quantity) . ' ' . h($product['unit']) . '</td>'
            . '<td class="px-5 py-4 font-mono text-mono-md text-on-surface-muted tabular-nums whitespace-nowrap">' . number_format((int) $product['reorder_level']) . ' ' . h($product['unit']) . '</td>'
            . '<td class="px-5 py-4 font-body text-body-md text-on-surface whitespace-nowrap">' . h($product['category_name']) . '</td>'
            . '<td class="px-5 py-4">' . $status . '</td>'
            . '<td class="px-5 py-4 text-right"><a href="/owner/stock-in?item=' . rawurlencode((string) $product['sku']) . '" class="inline-flex items-center min-h-[40px] px-4 py-2 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-md rounded whitespace-nowrap">Restock</a></td>'
            . '</tr>';
    }
    return $html;
}

function render_category_rows(array $categories): string
{
    if ($categories === []) return '<tr><td colspan="5" class="px-5 py-8 text-center text-on-surface-muted">No categories found.</td></tr>';
    $html = '';
    foreach ($categories as $category) {
        $active = (bool) $category['is_active'];
        $id = (int) $category['id'];
        $status = $active
            ? '<span class="inline-flex items-center px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm">Active</span>'
            : '<span class="inline-flex items-center px-2.5 py-1 rounded-full bg-surface-subtle text-on-surface-muted font-label text-label-sm">Inactive</span>';
        $html .= '<tr class="hover:bg-primary-tint/50 transition-colors duration-state-change">'
            . '<td class="px-5 py-4 font-label text-label-md text-on-surface">' . h($category['name']) . '</td>'
            . '<td class="px-5 py-4 font-body text-body-md text-on-surface-muted">' . h($category['description'] ?? '—') . '</td>'
            . '<td class="px-5 py-4 font-mono text-mono-md tabular-nums">' . number_format((int) $category['product_count']) . '</td>'
            . '<td class="px-5 py-4">' . $status . '</td>'
            . '<td class="px-5 py-4 text-right"><div class="inline-flex items-center gap-2">'
            . '<a href="/owner/categories?edit=' . $id . '" class="inline-flex items-center min-h-[40px] px-3 py-1.5 bg-surface hover:bg-primary-tint text-primary border border-primary font-label text-label-md rounded">Edit</a>'
            . '<form action="/owner/categories" method="post"><input type="hidden" name="action" value="toggle_category"><input type="hidden" name="category_id" value="' . $id . '"><input type="hidden" name="active" value="' . ($active ? '0' : '1') . '">'
            . '<button type="submit" class="inline-flex items-center min-h-[40px] px-3 py-1.5 bg-surface hover:bg-surface-subtle text-on-surface border border-border-strong font-label text-label-md rounded">' . ($active ? 'Deactivate' : 'Activate') . '</button></form>'
            . '</div></td></tr>';
    }
    return $html;
}

function render_history_rows(array $rows): string
{
    if ($rows === []) return '<tr><td colspan="7" class="px-5 py-8 text-center text-on-surface-muted">No stock movements recorded yet.</td></tr>';
    $html = '';
    foreach ($rows as $row) {
        $delta = (int) $row['quantity_delta'];
        $deltaText = ($delta > 0 ? '+' : '') . number_format($delta) . ' ' . $row['unit'];
        $html .= '<tr class="hover:bg-primary-tint/50 transition-colors duration-state-change">'
            . '<td class="px-5 py-4 font-body text-body-md whitespace-nowrap">' . h(date('M j, Y g:i a', strtotime((string) $row['created_at']))) . '</td>'
            . '<td class="px-5 py-4 font-mono text-mono-md text-on-surface-muted whitespace-nowrap">' . h($row['sku']) . '</td>'
            . '<td class="px-5 py-4 font-title text-title-md">' . h($row['product_name']) . '</td>'
            . '<td class="px-5 py-4 font-label text-label-md capitalize">' . h(str_replace('_', ' ', (string) $row['movement_type'])) . '</td>'
            . '<td class="px-5 py-4 font-mono text-mono-md tabular-nums whitespace-nowrap">' . h($deltaText) . '</td>'
            . '<td class="px-5 py-4 font-body text-body-md">' . h($row['actor_name'] ?? 'Former user') . '</td>'
            . '<td class="px-5 py-4 font-body text-body-md text-on-surface-muted">' . h($row['notes'] ?? '—') . '</td></tr>';
    }
    return $html;
}
