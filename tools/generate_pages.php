<?php
declare(strict_types=1);

$root = dirname(__DIR__);
$referenceFiles = glob($root . '/UI/*/code.html') ?: [];
if (count($referenceFiles) !== 21) {
    fwrite(STDERR, 'Expected 21 reference screens; found ' . count($referenceFiles) . PHP_EOL);
    exit(1);
}

$pagesDir = $root . '/pages';
if (!is_dir($pagesDir)) {
    mkdir($pagesDir, 0777, true);
}
$partialsDir = $root . '/partials';
if (!is_dir($partialsDir)) mkdir($partialsDir, 0777, true);
$imageMap = [];
$pageList = [];
$pagePaths = [
    'assistant_customers' => 'staff/customers', 'assistant_dashboard' => 'staff/dashboard',
    'assistant_online_orders' => 'staff/online_orders', 'assistant_pos_register' => 'staff/pos_register',
    'assistant_sales_history' => 'staff/sales_history', 'assistant_sale_receipt' => 'staff/sale_receipt',
    'checkout_shop_checkout' => 'shop/checkout', 'forgot_password_forgot_password' => 'auth/forgot_password',
    'login_login' => 'auth/login', 'order_history_shop_orders' => 'shop/orders',
    'order_tracking_shop_track' => 'shop/order_tracking', 'owner_dashboard' => 'owner/dashboard',
    'owner_inventory_dashboard' => 'owner/inventory', 'product_catalog_shop_products' => 'shop/products',
    'product_details_shop_product' => 'shop/product_details', 'reset_password_reset_password' => 'auth/reset_password',
    'shopping_cart_shop_cart' => 'shop/cart', 'shop_homepage_shop' => 'shop/homepage',
];

function extractAside(string $root, string $slug, string $role): string
{
    $source = file_get_contents($root . '/UI/' . $slug . '/code.html');
    preg_match('/<aside\b.*?<\/aside>/is', $source, $match);
    $aside = $match[0] ?? '';
    $aside = str_replace('/assistant/', '/staff/', $aside);
    $aside = str_replace('Assistant', 'Staff', $aside);
    $aside = preg_replace('/https:\/\/lh3\.googleusercontent\.com\/aida\/ALJJyrAna[^" ]+/', '/assets/images/rcs-logo.jpg', $aside) ?? $aside;
    $aside = preg_replace('/\s+aria-current="page"/', '', $aside) ?? $aside;
    $aside = preg_replace('/\s+(?:bg-primary-container|text-on-primary-container)\b/', '', $aside) ?? $aside;
    $aside = preg_replace_callback('/<a\b([^>]*)>/i', static function (array $anchor) use ($role): string {
        $attributes = $anchor[1];
        if (!preg_match('/\bhref="([^"]+)"/', $attributes, $href)) return $anchor[0];
        $path = parse_url($href[1], PHP_URL_PATH) ?: $href[1];
        $attributes = preg_replace('/\s+aria-current="page"/', '', $attributes) ?? $attributes;
        if (preg_match('/\bclass="([^"]*)"/', $attributes, $class)) {
            $attributes = str_replace($class[0], 'class="rcs-nav-link ' . $class[1] . '"', $attributes);
        }
        $active = ' <?= $currentPath === ' . var_export($path, true) . ' ? \'aria-current="page"\' : \'\' ?>';
        return '<a' . $attributes . $active . '>';
    }, $aside) ?? $aside;
    return $aside;
}

function extractShopHeader(string $root): string
{
    $source = file_get_contents($root . '/UI/shop_homepage_shop/code.html');
    preg_match('/<header class="bg-surface border-b border-border sticky top-0 z-30">.*?<\/header>/is', $source, $match);
    $header = $match[0] ?? '';
    $header = preg_replace('/https:\/\/lh3\.googleusercontent\.com\/aida\/ALJJyrAna[^" ]+/', '/assets/images/rcs-logo.jpg', $header) ?? $header;
    if (preg_match('/(<nav aria-label="Customer Shop Navigation".*?<\/nav>)/is', $header, $navMatch)) {
        $nav = preg_replace('/\s+aria-current="page"/', '', $navMatch[1]) ?? $navMatch[1];
        $nav = preg_replace('/\s+(?:bg-primary-container|text-on-primary-container)\b/', '', $nav) ?? $nav;
        $nav = preg_replace_callback('/<a\b([^>]*)>/i', static function (array $anchor): string {
            $attributes = $anchor[1];
            if (!preg_match('/\bhref="([^"]+)"/', $attributes, $href)) return $anchor[0];
            if (preg_match('/\bclass="([^"]*)"/', $attributes, $class)) {
                $attributes = str_replace($class[0], 'class="rcs-shop-nav-link ' . $class[1] . '"', $attributes);
            }
            $active = ' <?= $currentPath === ' . var_export($href[1], true) . ' ? \'aria-current="page"\' : \'\' ?>';
            return '<a' . $attributes . $active . '>';
        }, $nav) ?? $nav;
        $header = str_replace($navMatch[1], $nav, $header);
    }
    return $header;
}

function extractAuthPartial(string $root, string $pattern): string
{
    $source = file_get_contents($root . '/UI/login_login/code.html');
    if (!preg_match($pattern, $source, $match)) return '';
    return trim($match[0]);
}

file_put_contents($partialsDir . '/owner-sidebar.php', extractAside($root, 'owner_dashboard', 'owner'));
file_put_contents($partialsDir . '/staff-sidebar.php', extractAside($root, 'assistant_dashboard', 'staff'));
file_put_contents($partialsDir . '/shop-header.php', extractShopHeader($root));
file_put_contents($partialsDir . '/auth-topbar.php', extractAuthPartial($root, '/<!-- Top Utility Bar -->.*?(?=<!-- Centered Auth Workspace -->)/is'));
file_put_contents($partialsDir . '/auth-footer.php', extractAuthPartial($root, '/<!-- Shared Auth Footer -->.*?<\/footer>/is'));

foreach ($referenceFiles as $file) {
    $slug = basename(dirname($file));
    $html = file_get_contents($file);
    if (!preg_match('/<title>(.*?)<\/title>/is', $html, $titleMatch)
        || !preg_match('/<body\b([^>]*)>(.*?)<\/body>/is', $html, $bodyMatch)) {
        fwrite(STDERR, 'Could not parse ' . $file . PHP_EOL);
        exit(1);
    }

    $title = html_entity_decode(trim(strip_tags($titleMatch[1])), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $bodyAttributes = $bodyMatch[1];
    preg_match('/\bclass="([^"]*)"/', $bodyAttributes, $bodyClassMatch);
    $bodyClass = $bodyClassMatch[1] ?? 'bg-background text-on-surface font-body min-h-[1024px] flex';
    $body = trim($bodyMatch[2]);

    $body = preg_replace_callback('/<img\b[^>]*\bsrc="(https?:\/\/[^"#]+)"[^>]*>/i', function (array $match): string {
        $url = html_entity_decode($match[1], ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $tag = $match[0];
        preg_match('/\balt="([^"]*)"/i', $tag, $altMatch);
        preg_match('/\bclass="([^"]*)"/i', $tag, $classMatch);
        $alt = html_entity_decode($altMatch[1] ?? 'Construction supply item', ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $class = $classMatch[1] ?? '';
        if (stripos($tag, 'ALJJyrAna1tc1noyvJ-LdcE3fHFHe2pL4vEnVm_o8') !== false
            || preg_match('/alt="[^"]*Logo[^"]*"/i', $tag)) {
            return str_replace($match[1], '/assets/images/rcs-logo.jpg', $tag);
        }
        $type = 'construction';
        $icon = 'construction';
        foreach ([
            'warehouse' => ['warehouse', 'store'], 'hollow block' => ['blocks', 'view_module'],
            'cement' => ['cement', 'inventory_2'], 'drill' => ['drill', 'build'],
            'rebar' => ['rebar', 'view_stream'], 'steel' => ['rebar', 'view_stream'],
            'hammer' => ['hammer', 'handyman'], 'pvc' => ['pipe', 'plumbing'], 'pipe' => ['pipe', 'plumbing'],
        ] as $needle => [$kind, $symbol]) {
            if (stripos($alt, $needle) !== false) { $type = $kind; $icon = $symbol; break; }
        }
        return '<div class="' . htmlspecialchars($class . ' product-art product-art--' . $type, ENT_QUOTES, 'UTF-8')
            . '" role="img" aria-label="' . htmlspecialchars($alt, ENT_QUOTES, 'UTF-8') . '"><span class="material-symbols-outlined" aria-hidden="true">'
            . $icon . '</span></div>';
    }, $body) ?? $body;

    $body = str_replace('/assistant/', '/staff/', $body);
    $body = str_replace('Assistant', 'Staff', $body);
    $body = str_replace('Sign In — Rolando Construction Supply', 'Sign In — Rolando Construction Supply', $body);

    if (str_starts_with($slug, 'owner_')) {
        $body = preg_replace('/<aside\b.*?<\/aside>/is', '<!-- RCS:OWNER_SIDEBAR -->', $body, 1) ?? $body;
    } elseif (str_starts_with($slug, 'assistant_')) {
        $body = preg_replace('/<aside\b.*?<\/aside>/is', '<!-- RCS:STAFF_SIDEBAR -->', $body, 1) ?? $body;
    } elseif (in_array($slug, ['shop_homepage_shop', 'product_catalog_shop_products', 'product_details_shop_product', 'shopping_cart_shop_cart', 'checkout_shop_checkout', 'order_tracking_shop_track', 'order_history_shop_orders'], true)) {
        $body = preg_replace('/<header class="bg-surface border-b border-border sticky top-0 z-30">.*?<\/header>/is', '<!-- RCS:SHOP_HEADER -->', $body, 1) ?? $body;
    }
    if (in_array($slug, ['login_login', 'forgot_password_forgot_password', 'reset_password_reset_password'], true)) {
        $body = preg_replace('/<!-- Top Utility Bar -->.*?(?=<!-- Centered Auth Workspace -->)/is', '<!-- RCS:AUTH_TOPBAR -->', $body, 1) ?? $body;
        $body = preg_replace('/<!-- Shared Auth Footer -->.*?<\/footer>/is', '<!-- RCS:AUTH_FOOTER -->', $body, 1) ?? $body;
    }

    $page = "<?php\n";
    $page .= '$pageTitle = ' . var_export($title, true) . ";\n";
    $page .= '$bodyClass = ' . var_export($bodyClass, true) . ";\n";
    $page .= "echo <<<'PAGE'\n" . $body . "\nPAGE;\n";
    $pagePath = $pagePaths[$slug] ?? null;
    if ($pagePath === null) {
        fwrite(STDERR, 'No output page path configured for ' . $slug . PHP_EOL);
        exit(1);
    }
    $destination = $pagesDir . '/' . $pagePath . '.php';
    if (!is_dir(dirname($destination))) mkdir(dirname($destination), 0777, true);
    file_put_contents($destination, $page);
    $pageList[] = ['slug' => $slug, 'title' => $title, 'page' => 'pages/' . $pagePath . '.php', 'source' => 'UI/' . $slug . '/code.html'];
}

file_put_contents($root . '/tools/image-manifest.json', json_encode($imageMap, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
file_put_contents($root . '/tools/page-manifest.json', json_encode($pageList, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
fwrite(STDOUT, 'Generated ' . count($pageList) . ' pages; ' . count($imageMap) . ' remote image assets need local copies.' . PHP_EOL);
