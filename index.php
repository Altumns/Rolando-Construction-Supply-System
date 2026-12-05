<?php
declare(strict_types=1);

require_once __DIR__ . '/app/bootstrap.php';

ini_set('display_errors', '0');
set_exception_handler(static function (Throwable $error): void {
    error_log('RCS unhandled application error: ' . $error->getMessage());
    response_page(500, 'Something went wrong', 'The request could not be completed. Please check the server error log.');
});

header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
header('X-Frame-Options: SAMEORIGIN');
header('Cache-Control: no-store, private');

$screens = [
    'login_login', 'forgot_password_forgot_password', 'reset_password_reset_password',
    'owner_dashboard', 'owner_inventory_dashboard', 'owner_products', 'owner_stock_in', 'owner_stock_out',
    'owner_adjust_stock', 'owner_low_stock', 'owner_stock_counts',
    'owner_categories', 'owner_product_form', 'owner_stock_history',
    'owner_sales_history', 'assistant_sales_history', 'assistant_sale_receipt',
    'assistant_dashboard', 'assistant_pos_register', 'assistant_online_orders', 'assistant_customers',
    'shop_homepage_shop', 'product_catalog_shop_products', 'product_details_shop_product',
    'shopping_cart_shop_cart', 'checkout_shop_checkout', 'order_tracking_shop_track', 'order_history_shop_orders',
];

$pageFiles = [
    'login_login' => 'auth/login', 'forgot_password_forgot_password' => 'auth/forgot_password',
    'reset_password_reset_password' => 'auth/reset_password',
    'owner_dashboard' => 'owner/dashboard', 'owner_inventory_dashboard' => 'owner/inventory',
    'owner_products' => 'owner/products', 'owner_categories' => 'owner/categories',
    'owner_product_form' => 'owner/product_form', 'owner_stock_in' => 'owner/stock_in',
    'owner_stock_out' => 'owner/stock_out', 'owner_adjust_stock' => 'owner/adjust_stock',
    'owner_low_stock' => 'owner/low_stock', 'owner_stock_counts' => 'owner/stock_counts',
    'owner_stock_history' => 'owner/stock_history', 'owner_sales_history' => 'owner/sales_history',
    'assistant_dashboard' => 'staff/dashboard', 'assistant_pos_register' => 'staff/pos_register',
    'assistant_sales_history' => 'staff/sales_history', 'assistant_sale_receipt' => 'staff/sale_receipt',
    'assistant_customers' => 'staff/customers', 'assistant_online_orders' => 'staff/online_orders',
    'shop_homepage_shop' => 'shop/homepage', 'product_catalog_shop_products' => 'shop/products',
    'product_details_shop_product' => 'shop/product_details', 'shopping_cart_shop_cart' => 'shop/cart',
    'checkout_shop_checkout' => 'shop/checkout', 'order_history_shop_orders' => 'shop/orders',
    'order_tracking_shop_track' => 'shop/order_tracking',
];

$routes = [
    '/' => 'login_login', '/login' => 'login_login', '/logout' => 'login_login',
    '/forgot-password' => 'forgot_password_forgot_password', '/reset-password' => 'reset_password_reset_password',
    '/owner/dashboard' => 'owner_dashboard', '/owner/inventory' => 'owner_inventory_dashboard',
    '/owner/products' => 'owner_products', '/owner/products/new' => 'owner_product_form',
    '/owner/products/edit' => 'owner_product_form', '/owner/products/save' => 'owner_product_form',
    '/owner/products/archive' => 'owner_inventory_dashboard', '/owner/products/restore' => 'owner_inventory_dashboard',
    '/owner/categories' => 'owner_categories', '/owner/stock-movements' => 'owner_stock_history',
    '/owner/sales' => 'owner_sales_history', '/staff/sales' => 'assistant_sales_history',
    '/sales/receipt' => 'assistant_sale_receipt',
    '/owner/stock-in' => 'owner_stock_in',
    '/owner/stock-out' => 'owner_stock_out', '/owner/adjust-stock' => 'owner_adjust_stock',
    '/owner/low-stock' => 'owner_low_stock', '/owner/stock-counts' => 'owner_stock_counts',
    '/staff/dashboard' => 'assistant_dashboard', '/staff/pos' => 'assistant_pos_register',
    '/staff/orders' => 'assistant_online_orders', '/staff/customers' => 'assistant_customers',
    '/shop' => 'shop_homepage_shop', '/shop/products' => 'product_catalog_shop_products',
    '/shop/product' => 'product_details_shop_product', '/shop/cart' => 'shopping_cart_shop_cart',
    '/shop/checkout' => 'checkout_shop_checkout', '/shop/track' => 'order_tracking_shop_track',
    '/shop/orders' => 'order_history_shop_orders',
];

$basePath = app_base_path();
$route = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
if ($basePath !== '' && str_starts_with($route, $basePath . '/')) {
    $route = substr($route, strlen($basePath));
}
$route = rtrim($route, '/') ?: '/';
$fallback = str_starts_with($route, '/owner/') ? 'owner_dashboard'
    : (str_starts_with($route, '/staff/') ? 'assistant_dashboard'
    : (str_starts_with($route, '/shop/') ? 'shop_homepage_shop' : 'login_login'));
$requestedScreen = $_GET['screen'] ?? $_GET['page'] ?? ($routes[$route] ?? $fallback);
$screen = is_string($requestedScreen) ? $requestedScreen : '';
$screenExists = in_array($screen, $screens, true);
if (!$screenExists) {
    http_response_code(404);
    $screen = 'login_login';
}
$currentPath = in_array($route, ['/owner/stock-out', '/owner/adjust-stock'], true) ? '/owner/stock-in' : $route;
if (str_starts_with($route, '/owner/products/')) $currentPath = '/owner/products';

function response_page(int $status, string $heading, string $message): void
{
    http_response_code($status);
    $base = app_base_path();
    echo '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
        . '<title>' . h($heading) . ' · Rolando Construction Supply</title>'
        . '<link rel="stylesheet" href="' . h($base) . '/assets/css/app.css">'
        . '</head><body><main style="max-width:640px;margin:10vh auto;padding:24px;background:var(--rcs-surface);border:1px solid var(--rcs-border);border-radius:8px">'
        . '<h1 style="font-family:var(--font-heading);font-size:24px">' . h($heading) . '</h1>'
        . '<p>' . h($message) . '</p><a href="' . h($base) . '/login">Return to sign in</a></main></body></html>';
    exit;
}

function login_redirect_error(string $message): void
{
    $_SESSION['_flash_login_error'] = $message;
    redirect('/login');
}

function set_notice(string $type, string $message): void
{
    $_SESSION['_flash_notice'] = ['type' => $type, 'message' => $message];
}

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
if ($route === '/logout' && $method !== 'POST') {
    response_page(405, 'Sign out', 'Use the sign-out button in the portal to end your session.');
}

if ($method === 'POST' && !csrf_is_valid($_POST['csrf_token'] ?? null)) {
    response_page(403, 'Request expired', 'This form could not be verified. Return to the page and try again.');
}

if ($route === '/login' && $method === 'POST') {
    $identifier = trim((string) ($_POST['username'] ?? ''));
    $password = (string) ($_POST['password'] ?? '');
    if ($identifier === '' || $password === '' || mb_strlen($identifier) > 254 || strlen($password) > 4096) {
        login_redirect_error('Enter your email address or username and password.');
    }
    try {
        $user = authenticate($identifier, $password);
    } catch (Throwable $error) {
        error_log('RCS login database error: ' . $error->getMessage());
        login_redirect_error('Sign in is temporarily unavailable. Check the database setup and try again.');
    }
    if ($user === null) {
        login_redirect_error('The email/username or password is incorrect, or the account is inactive.');
    }
    if (!in_array($user['role'], ['owner', 'staff'], true)) {
        login_redirect_error('Customer account access is not available yet.');
    }

    session_regenerate_id(true);
    $_SESSION['user'] = $user;
    $_SESSION['_created'] = time();
    $_SESSION['_last_activity'] = time();
    $_SESSION['_csrf_token'] = bin2hex(random_bytes(32));
    redirect($user['role'] === 'owner' ? '/owner/dashboard' : '/staff/dashboard');
}

if ($route === '/logout' && $method === 'POST') {
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', [
            'expires' => time() - 42000,
            'path' => $params['path'],
            'domain' => $params['domain'],
            'secure' => $params['secure'],
            'httponly' => $params['httponly'],
            'samesite' => $params['samesite'] ?? 'Lax',
        ]);
    }
    session_destroy();
    redirect('/login');
}

$ownerScreens = [
    'owner_dashboard', 'owner_inventory_dashboard', 'owner_products', 'owner_stock_in', 'owner_stock_out',
    'owner_adjust_stock', 'owner_low_stock', 'owner_stock_counts', 'owner_categories',
    'owner_product_form', 'owner_stock_history', 'owner_sales_history',
];
$staffScreens = ['assistant_dashboard', 'assistant_pos_register', 'assistant_online_orders', 'assistant_customers', 'assistant_sales_history', 'assistant_sale_receipt'];
if (str_starts_with($route, '/owner/') || in_array($screen, $ownerScreens, true)) {
    require_role(['owner']);
} elseif (str_starts_with($route, '/staff/') || in_array($screen, $staffScreens, true)) {
    require_role(['owner', 'staff']);
}

if ($method === 'POST' && str_starts_with($route, '/owner/')) {
    try {
        if ($route === '/owner/sales/void') {
            $saleId = filter_var($_POST['sale_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
            if (!$saleId) throw new InvalidArgumentException('Choose a valid sale.');
            sales_void((int) $saleId, (int) current_user()['id']);
            set_notice('success', 'Sale voided. Its stock was restored and the receipt history was retained.');
            redirect('/owner/sales');
        }
        if ($route === '/owner/categories') {
            $action = (string) ($_POST['action'] ?? '');
            if ($action === 'save_category') {
                catalog_save_category($_POST);
                set_notice('success', 'Category saved.');
            } elseif ($action === 'toggle_category') {
                $categoryId = filter_var($_POST['category_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
                if (!$categoryId) throw new InvalidArgumentException('Choose a valid category.');
                catalog_set_category_active((int) $categoryId, ($_POST['active'] ?? '') === '1');
                set_notice('success', 'Category status updated.');
            } else {
                throw new InvalidArgumentException('Choose a valid category action.');
            }
            redirect('/owner/categories');
        }

        if ($route === '/owner/products/save') {
            catalog_save_product($_POST);
            set_notice('success', 'Product details saved. Stock quantities were not changed.');
            redirect('/owner/products');
        }

        if ($route === '/owner/products/archive' || $route === '/owner/products/restore') {
            $productId = filter_var($_POST['product_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
            if (!$productId) throw new InvalidArgumentException('Choose a valid product.');
            catalog_set_product_archived((int) $productId, $route === '/owner/products/archive');
            set_notice('success', $route === '/owner/products/archive' ? 'Product archived. Its history remains intact.' : 'Product restored.');
            redirect($route === '/owner/products/archive' ? '/owner/products?archived=1' : '/owner/products');
        }

        $movementType = match ($route) {
            '/owner/stock-in' => 'stock_in',
            '/owner/stock-out' => 'stock_out',
            '/owner/adjust-stock' => 'adjustment',
            default => null,
        };
        if ($movementType !== null) {
            $productId = filter_var($_POST['product_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
            if (!$productId) throw new InvalidArgumentException('Choose a valid product.');
            $quantity = $_POST[$movementType === 'adjustment' ? 'actual_count' : 'quantity'] ?? null;
            $result = inventory_move((int) $productId, $movementType, $quantity, (int) current_user()['id'], [
                'reference' => $_POST['reference'] ?? '',
                'supplier' => $_POST['supplier'] ?? '',
                'reason' => $_POST['reason'] ?? '',
                'notes' => $_POST['notes'] ?? '',
            ]);
            set_notice('success', sprintf('Stock updated from %s to %s.', number_format($result['before']), number_format($result['after'])));
            redirect('/owner/inventory');
        }
        response_page(404, 'Unknown action', 'That Owner action is not available.');
    } catch (InvalidArgumentException|DomainException $error) {
        set_notice('error', $error->getMessage());
    } catch (PDOException $error) {
        error_log('RCS catalog/inventory database error: ' . $error->getMessage());
        $message = $error->getCode() === '23000'
            ? 'A duplicate value or related record prevents this change.'
            : 'The change could not be saved. Check the database and try again.';
        set_notice('error', $message);
    } catch (Throwable $error) {
        error_log('RCS catalog/inventory error: ' . $error->getMessage());
        set_notice('error', 'The change could not be saved. Please try again.');
    }

    if ($route === '/owner/categories') {
        $categoryId = (int) ($_POST['category_id'] ?? 0);
        redirect('/owner/categories' . ($categoryId > 0 ? '?edit=' . $categoryId : ''));
    }
    if (in_array($route, ['/owner/products/save', '/owner/products/archive', '/owner/products/restore'], true)) {
        $productId = (int) ($_POST['product_id'] ?? 0);
        redirect($productId > 0 ? '/owner/products/edit?id=' . $productId : '/owner/products/new');
    }
    if ($route === '/owner/sales/void') redirect('/owner/sales');
    redirect(in_array($route, ['/owner/stock-in', '/owner/stock-out', '/owner/adjust-stock'], true) ? $route : '/owner/inventory');
}

if ($method === 'POST' && $route === '/staff/checkout') {
    try {
        $nonce = (string) ($_POST['idempotency_key'] ?? '');
        $isRetry = preg_match('/\A[a-f0-9]{64}\z/', $nonce)
            && sales_find_by_idempotency_key($nonce, (int) current_user()['id']) !== null;
        $issuedKeys = is_array($_SESSION['pos_idempotency_keys'] ?? null) ? $_SESSION['pos_idempotency_keys'] : [];
        if (!$isRetry && empty($issuedKeys[$nonce])) {
            throw new DomainException('This checkout form has expired. Refresh the register and try again.');
        }
        $result = sales_create_cash_sale(
            $_POST['items'] ?? [],
            $_POST['cash_received'] ?? '',
            (int) current_user()['id'],
            $nonce
        );
        unset($_SESSION['pos_cart'], $_SESSION['pos_idempotency_keys'][$nonce]);
        unset($_SESSION['pos_cash_received']);
        redirect('/sales/receipt?id=' . $result['sale_id']);
    } catch (InvalidArgumentException|DomainException $error) {
        $_SESSION['pos_cart'] = is_array($_POST['items'] ?? null) ? $_POST['items'] : [];
        $_SESSION['pos_cash_received'] = (string) ($_POST['cash_received'] ?? '');
        set_notice('error', $error->getMessage());
        redirect('/staff/pos');
    } catch (Throwable $error) {
        error_log('RCS checkout error: ' . $error->getMessage());
        $_SESSION['pos_cart'] = is_array($_POST['items'] ?? null) ? $_POST['items'] : [];
        $_SESSION['pos_cash_received'] = (string) ($_POST['cash_received'] ?? '');
        set_notice('error', 'The sale could not be completed. No partial changes were kept.');
        redirect('/staff/pos');
    }
}

if ($method === 'POST') {
    response_page(501, 'Preview only', 'This screen is not connected to a data operation in Stage 2.');
}

$user = current_user();
if ($screen === 'login_login' && $user !== null && in_array($user['role'] ?? '', ['owner', 'staff'], true)) {
    redirect(($user['role'] ?? '') === 'owner' ? '/owner/dashboard' : '/staff/dashboard');
}

$viewData = [];
if ($screen === 'assistant_pos_register') {
    $viewData['search'] = mb_substr(trim((string) ($_GET['q'] ?? '')), 0, 120);
    $viewData['category_id'] = filter_var($_GET['category_id'] ?? 0, FILTER_VALIDATE_INT, ['options' => ['min_range' => 0]]) ?: 0;
    $viewData['products'] = sales_active_products($viewData['search'], $viewData['category_id']);
    $viewData['categories'] = sales_categories();
    $viewData['cart'] = is_array($_SESSION['pos_cart'] ?? null) ? $_SESSION['pos_cart'] : [];
    $viewData['cart_products'] = sales_cart_products($viewData['cart']);
    $viewData['idempotency_key'] = bin2hex(random_bytes(32));
    $issuedKeys = is_array($_SESSION['pos_idempotency_keys'] ?? null) ? $_SESSION['pos_idempotency_keys'] : [];
    $issuedKeys[$viewData['idempotency_key']] = true;
    if (count($issuedKeys) > 10) $issuedKeys = array_slice($issuedKeys, -10, null, true);
    $_SESSION['pos_idempotency_keys'] = $issuedKeys;
}
if (in_array($screen, ['owner_sales_history', 'assistant_sales_history'], true)) {
    $viewData['search'] = mb_substr(trim((string) ($_GET['q'] ?? '')), 0, 80);
    $viewData['from'] = trim((string) ($_GET['from'] ?? ''));
    $viewData['to'] = trim((string) ($_GET['to'] ?? ''));
    $viewData['sales'] = sales_list($viewData['search'], $viewData['from'], $viewData['to'], (int) ($_GET['page'] ?? 1));
}
if ($screen === 'assistant_sale_receipt') {
    $saleId = filter_var($_GET['id'] ?? 0, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]) ?: 0;
    $viewData['sale'] = $saleId > 0 ? sales_get_receipt($saleId) : null;
    if ($viewData['sale'] === null) response_page(404, 'Receipt not found', 'The requested sale receipt does not exist.');
}
if (in_array($screen, ['owner_inventory_dashboard', 'owner_products', 'owner_categories', 'owner_product_form', 'owner_stock_in', 'owner_stock_out', 'owner_adjust_stock', 'owner_low_stock', 'owner_stock_history'], true)) {
    try {
        if (in_array($screen, ['owner_inventory_dashboard', 'owner_products'], true)) {
            $viewData['search'] = mb_substr(trim((string) ($_GET['q'] ?? '')), 0, 120);
            $viewData['category_id'] = filter_var($_GET['category_id'] ?? 0, FILTER_VALIDATE_INT, ['options' => ['min_range' => 0]]) ?: 0;
            $viewData['archived'] = ($_GET['archived'] ?? '') === '1';
            $viewData['products'] = catalog_products($viewData['search'], $viewData['category_id'], $viewData['archived']);
            $viewData['product_count'] = catalog_product_count($viewData['search'], $viewData['category_id'], $viewData['archived']);
            $viewData['categories'] = catalog_categories('', true);
            $viewData['summary'] = catalog_stock_summary();
        } elseif ($screen === 'owner_categories') {
            $viewData['search'] = mb_substr(trim((string) ($_GET['q'] ?? '')), 0, 120);
            $viewData['categories'] = catalog_categories($viewData['search'], true);
            $editId = filter_var($_GET['edit'] ?? 0, FILTER_VALIDATE_INT, ['options' => ['min_range' => 0]]) ?: 0;
            $viewData['category'] = $editId > 0 ? catalog_category($editId) : null;
            if ($editId > 0 && $viewData['category'] === null) {
                response_page(404, 'Category not found', 'The requested category does not exist.');
            }
        } elseif ($screen === 'owner_product_form') {
            $editId = $route === '/owner/products/edit' ? (filter_var($_GET['id'] ?? 0, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]) ?: 0) : 0;
            $viewData['product'] = $editId > 0 ? catalog_product($editId) : null;
            if ($editId > 0 && $viewData['product'] === null) {
                response_page(404, 'Product not found', 'The requested product does not exist.');
            }
            $viewData['categories'] = catalog_categories('', true);
        } elseif (in_array($screen, ['owner_stock_in', 'owner_stock_out', 'owner_adjust_stock'], true)) {
            $viewData['products'] = catalog_products('', 0, false);
            $requestedId = filter_var($_GET['product_id'] ?? 0, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]) ?: 0;
            $requestedSku = trim((string) ($_GET['item'] ?? ''));
            $viewData['selected_product'] = null;
            foreach ($viewData['products'] as $candidate) {
                if (($requestedId > 0 && (int) $candidate['id'] === $requestedId)
                    || ($requestedSku !== '' && hash_equals((string) $candidate['sku'], $requestedSku))) {
                    $viewData['selected_product'] = $candidate;
                    break;
                }
            }
            if ($viewData['selected_product'] === null) {
                $viewData['selected_product'] = $viewData['products'][0] ?? null;
            }
        } elseif ($screen === 'owner_low_stock') {
            $viewData['products'] = catalog_low_stock_products();
        } elseif ($screen === 'owner_stock_history') {
            $viewData['search'] = mb_substr(trim((string) ($_GET['q'] ?? '')), 0, 120);
            $viewData['history'] = catalog_inventory_history($viewData['search']);
        }
        $viewData['low_stock_count'] = $screen === 'owner_low_stock'
            ? count($viewData['products'])
            : count(catalog_low_stock_products());
    } catch (Throwable $error) {
        error_log('RCS Owner catalog read error: ' . $error->getMessage());
        response_page(500, 'Data unavailable', 'The Owner data could not be loaded. Check the database connection and try again.');
    }
}

$pageTitle = 'Rolando Construction Supply';
$bodyClass = 'bg-background text-on-surface font-body min-h-[1024px] flex flex-col';
$lowStockCount = (int) ($viewData['low_stock_count'] ?? 0);
ob_start();
    require __DIR__ . '/pages/' . $pageFiles[$screen] . '.php';
$pageMarkup = ob_get_clean();

foreach ([
    '<!-- RCS:OWNER_SIDEBAR -->' => __DIR__ . '/partials/owner-sidebar.php',
    '<!-- RCS:STAFF_SIDEBAR -->' => __DIR__ . '/partials/staff-sidebar.php',
    '<!-- RCS:SHOP_HEADER -->' => __DIR__ . '/partials/shop-header.php',
    '<!-- RCS:AUTH_TOPBAR -->' => __DIR__ . '/partials/auth-topbar.php',
    '<!-- RCS:AUTH_FOOTER -->' => __DIR__ . '/partials/auth-footer.php',
    '<!-- RCS:SALES_HISTORY -->' => __DIR__ . '/partials/sales_history_content.php',
] as $marker => $partial) {
    if (str_contains($pageMarkup, $marker)) {
        ob_start();
        require $partial;
        $pageMarkup = str_replace($marker, ob_get_clean(), $pageMarkup);
    }
}

$categoryForForm = $viewData['category'] ?? null;
$productForForm = $viewData['product'] ?? null;
$productSelected = $viewData['selected_product'] ?? null;
$categoryFilterOptions = '<option value="">All Categories</option>';
foreach ($viewData['categories'] ?? [] as $filterCategory) {
    $selected = (int) ($viewData['category_id'] ?? 0) === (int) $filterCategory['id'] ? ' selected' : '';
    $inactive = !(bool) $filterCategory['is_active'] ? ' (Inactive)' : '';
    $categoryFilterOptions .= '<option value="' . (int) $filterCategory['id'] . '"' . $selected . '>' . h($filterCategory['name'] . $inactive) . '</option>';
}
$productOptions = render_product_options($viewData['products'] ?? [], (int) ($productSelected['id'] ?? 0));
$emptyProductWarning = empty($viewData['products'])
    ? '<p class="font-body text-body-md text-on-accent-container">No active products are available. Add a product before recording stock.</p>'
    : '';
$archiveActions = '';
if ($productForForm !== null) {
    $restore = (bool) $productForForm['is_archived'];
    $archiveActions = '<form action="/owner/products/' . ($restore ? 'restore' : 'archive') . '" method="post" data-backend-form>'
        . '<input type="hidden" name="product_id" value="' . (int) $productForForm['id'] . '">'
        . '<button type="submit" class="inline-flex items-center min-h-[44px] px-5 py-2.5 bg-surface hover:bg-surface-subtle text-on-surface border border-border-strong font-label text-label-lg rounded">'
        . ($restore ? 'Restore Product' : 'Archive Product') . '</button></form>';
}

$pageReplacements = [
    '<!-- RCS:INVENTORY_ROWS -->' => render_inventory_rows($viewData['products'] ?? [], (bool) ($viewData['archived'] ?? false)),
    '<!-- RCS:LOW_STOCK_ROWS -->' => render_low_stock_rows($viewData['products'] ?? []),
    '<!-- RCS:CATEGORY_ROWS -->' => render_category_rows($viewData['categories'] ?? []),
    '<!-- RCS:HISTORY_ROWS -->' => render_history_rows($viewData['history'] ?? []),
    '<!-- RCS:CATEGORY_OPTIONS -->' => render_category_options($viewData['categories'] ?? [], (int) ($productForForm['category_id'] ?? 0)),
    '<!-- RCS:PRODUCT_OPTIONS -->' => $productOptions,
    '<!-- RCS:EMPTY_PRODUCT_WARNING -->' => $emptyProductWarning,
    '<!-- RCS:INVENTORY_CATEGORY_OPTIONS -->' => $categoryFilterOptions,
    '<!-- RCS:STOCK_TOTAL -->' => (string) ($viewData['summary']['total'] ?? 0),
    '<!-- RCS:STOCK_HEALTHY -->' => (string) ($viewData['summary']['healthy'] ?? 0),
    '<!-- RCS:STOCK_LOW -->' => (string) ($viewData['summary']['low'] ?? 0),
    '<!-- RCS:STOCK_OUT -->' => (string) ($viewData['summary']['out_of_stock'] ?? 0),
    '<!-- RCS:STOCK_CATEGORY_TOTAL -->' => (string) count(array_filter($viewData['categories'] ?? [], static fn(array $category): bool => (bool) $category['is_active'])),
    '<!-- RCS:INVENTORY_RESULT_COUNT -->' => (string) count($viewData['products'] ?? []),
    '<!-- RCS:INVENTORY_FILTER_TOTAL -->' => (string) ($viewData['product_count'] ?? 0),
    '<!-- RCS:INVENTORY_PAGE_TITLE -->' => !empty($viewData['archived']) ? 'Archived Products' : ($route === '/owner/products' ? 'Products' : 'Inventory Dashboard'),
    '<!-- RCS:ARCHIVE_LINK -->' => !empty($viewData['archived']) ? '/owner/products' : '/owner/products?archived=1',
    '<!-- RCS:ARCHIVE_LABEL -->' => !empty($viewData['archived']) ? 'Show active products' : 'View archived products',
    '<!-- RCS:ARCHIVED_FILTER -->' => !empty($viewData['archived']) ? '<input type="hidden" name="archived" value="1">' : '',
    '<!-- RCS:LOW_STOCK_COUNT -->' => (string) count($viewData['products'] ?? []),
    '<!-- RCS:CATEGORY_SEARCH -->' => h($viewData['search'] ?? ''),
    '<!-- RCS:INVENTORY_SEARCH -->' => h($viewData['search'] ?? ''),
    '<!-- RCS:HISTORY_SEARCH -->' => h($viewData['search'] ?? ''),
    '<!-- RCS:CATEGORY_ID -->' => (string) (int) ($categoryForForm['id'] ?? 0),
    '<!-- RCS:CATEGORY_NAME -->' => h($categoryForForm['name'] ?? ''),
    '<!-- RCS:CATEGORY_DESCRIPTION -->' => h($categoryForForm['description'] ?? ''),
    '<!-- RCS:CATEGORY_FORM_TITLE -->' => $categoryForForm === null ? 'Add Category' : 'Edit Category',
    '<!-- RCS:CATEGORY_SUBMIT_LABEL -->' => $categoryForForm === null ? 'Save Category' : 'Save Changes',
    '<!-- RCS:PRODUCT_FORM_TITLE -->' => $productForForm === null ? 'Add Product' : 'Edit Product',
    '<!-- RCS:PRODUCT_ID -->' => (string) (int) ($productForForm['id'] ?? 0),
    '<!-- RCS:PRODUCT_SKU -->' => h($productForForm['sku'] ?? ''),
    '<!-- RCS:PRODUCT_BARCODE -->' => h($productForForm['barcode'] ?? ''),
    '<!-- RCS:PRODUCT_NAME -->' => h($productForForm['name'] ?? ''),
    '<!-- RCS:PRODUCT_DESCRIPTION -->' => h($productForForm['description'] ?? ''),
    '<!-- RCS:PRODUCT_UNIT -->' => h($productForForm['unit'] ?? 'piece'),
    '<!-- RCS:PRODUCT_COST_PRICE -->' => h($productForForm['cost_price'] ?? '0.00'),
    '<!-- RCS:PRODUCT_SELLING_PRICE -->' => h($productForForm['selling_price'] ?? ''),
    '<!-- RCS:PRODUCT_REORDER_LEVEL -->' => h($productForForm['reorder_level'] ?? '0'),
    '<!-- RCS:PRODUCT_CURRENT_STOCK -->' => $productForForm === null ? '0' : number_format((int) $productForForm['quantity']) . ' ' . h($productForForm['unit']),
    '<!-- RCS:PRODUCT_ARCHIVE_ACTION -->' => $archiveActions,
    '<!-- RCS:SELECTED_CURRENT_STOCK -->' => $productSelected === null ? '—' : number_format((int) $productSelected['quantity']) . ' ' . h($productSelected['unit']),
    '<!-- RCS:POS_SEARCH -->' => h($viewData['search'] ?? ''),
    '<!-- RCS:POS_CATEGORY_OPTIONS -->' => '<option value="0">All Items</option>' . implode('', array_map(
        static fn(array $category): string => '<option value="' . (int) $category['id'] . '"' . ((int) ($viewData['category_id'] ?? 0) === (int) $category['id'] ? ' selected' : '') . '>' . h($category['name']) . '</option>',
        $viewData['categories'] ?? []
    )),
    '<!-- RCS:POS_PRODUCT_TILES -->' => $screen === 'assistant_pos_register'
        ? sales_render_product_tiles($viewData['products'] ?? [])
        : '',
    '<!-- RCS:POS_CART -->' => sales_render_cart($viewData['cart'] ?? [], $viewData['cart_products'] ?? []),
    '<!-- RCS:POS_IDEMPOTENCY -->' => h($viewData['idempotency_key'] ?? ''),
    '<!-- RCS:POS_CASH -->' => h($_SESSION['pos_cash_received'] ?? ''),
    '<!-- RCS:SALES_ROWS -->' => sales_render_history_rows($viewData['sales']['rows'] ?? [], ($user['role'] ?? '') === 'owner'),
];
$pageMarkup = str_replace(array_keys($pageReplacements), array_values($pageReplacements), $pageMarkup);

$notice = $_SESSION['_flash_notice'] ?? null;
unset($_SESSION['_flash_notice']);
if (is_array($notice) && isset($notice['message'])) {
    $noticeType = ($notice['type'] ?? '') === 'error' ? 'error' : 'success';
    $role = $noticeType === 'error' ? 'alert' : 'status';
    $noticeMarkup = '<div class="backend-notice backend-notice--' . $noticeType . '" role="' . $role . '">' . h($notice['message']) . '</div>';
    $pageMarkup = preg_replace('~</header>~i', '</header>' . $noticeMarkup, $pageMarkup, 1) ?? $pageMarkup;
}

if ($screen === 'login_login') {
    $errorMessage = take_flash('login_error');
    $errorMarkup = $errorMessage === null ? '' : '<div class="auth-feedback auth-feedback--error" role="alert">' . h($errorMessage) . '</div>';
    $pageMarkup = str_replace('<!-- RCS:LOGIN_ERROR -->', $errorMarkup, $pageMarkup);
    $csrfMarkup = '<input type="hidden" name="csrf_token" value="' . h(csrf_token()) . '">';
    $pageMarkup = str_replace('<!-- RCS:LOGIN_CSRF -->', $csrfMarkup, $pageMarkup);
}

// Add CSRF fields to the visual-only preview forms too; the server rejects unverified POSTs.
$pageMarkup = preg_replace_callback(
    '~<form\b(?![^>]*\bdata-auth-form\b)([^>]*)>~i',
    static fn(array $matches): string => '<form' . $matches[1] . '><input type="hidden" name="csrf_token" value="' . h(csrf_token()) . '">',
    $pageMarkup
) ?? $pageMarkup;

if ($basePath !== '') {
    $pageMarkup = str_replace(
        ['href="/', 'src="/', 'action="/'],
        ['href="' . $basePath . '/', 'src="' . $basePath . '/', 'action="' . $basePath . '/'],
        $pageMarkup
    );
}

$backendScreens = [
    'owner_inventory_dashboard', 'owner_products', 'owner_stock_in', 'owner_stock_out', 'owner_adjust_stock',
    'owner_low_stock', 'owner_categories', 'owner_product_form', 'owner_stock_history',
    'owner_sales_history', 'assistant_pos_register', 'assistant_sales_history', 'assistant_sale_receipt',
];
?><!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#1D5BB8">
  <title><?= h($pageTitle) ?></title>
  <link rel="stylesheet" href="<?= h($basePath) ?>/assets/css/app.css">
  <link rel="stylesheet" href="<?= h($basePath) ?>/assets/css/utilities.css">
  <link rel="stylesheet" href="<?= h($basePath) ?>/assets/css/components.css">
</head>
<body class="<?= h($bodyClass) ?>">
<?= $pageMarkup ?>
<?php if (!in_array($screen, ['login_login', 'forgot_password_forgot_password', 'reset_password_reset_password', ...$backendScreens], true)): ?>
<div class="preview-data-flag" role="note">Sample data · UI preview</div>
<?php endif; ?>
<script src="<?= h($basePath) ?>/assets/js/app.js" defer></script>
</body>
</html>
