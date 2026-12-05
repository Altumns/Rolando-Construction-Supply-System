<?php $sidebarUser = current_user() ?? []; ?>
<aside class="rcs-sidebar-shell w-64 shrink-0 bg-surface border-r border-border flex flex-col">
    <div class="rcs-sidebar-main flex flex-col">
      <!-- Brand Header -->
      <div class="shrink-0 p-5 border-b border-border flex items-center gap-3">
        <img src="/assets/images/rcs-logo-no-text.jpg" alt="Rolando Construction Supply" class="w-10 h-10 object-contain rounded border border-border bg-surface p-0.5">
        <div class="flex flex-col">
          <span class="font-headline text-title-md text-primary" data-design-text-token="title-md">RCS</span>
          <span class="font-label text-label-sm text-on-surface-muted" data-design-text-token="label-sm">Owner Portal</span>
        </div>
      </div>

      <!-- Plain-Language Grouped Navigation -->
      <nav aria-label="Owner Navigation" class="rcs-sidebar-nav p-4 flex flex-col gap-6">
        <div class="flex flex-col gap-1">
          <span class="px-3 font-label text-label-sm text-on-surface-muted" data-design-text-token="label-sm">OVERVIEW</span>
          <a href="/owner/dashboard" class="rcs-nav-link flex items-center gap-3 min-h-[44px] px-3 py-2.5 rounded font-label text-label-lg whitespace-nowrap" <?= $currentPath === '/owner/dashboard' ? 'aria-current="page"' : '' ?>>
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">dashboard</span>
            <span data-design-text-token="label-lg">Owner Dashboard</span>
          </a>
          <a href="/owner/sales" class="rcs-nav-link flex items-center gap-3 min-h-[44px] px-3 py-2.5 rounded text-on-surface hover:bg-primary-tint hover:text-primary font-label text-label-lg transition-colors duration-state-change whitespace-nowrap" <?= $currentPath === '/owner/sales' ? 'aria-current="page"' : '' ?>>
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">receipt_long</span>
            <span data-design-text-token="label-lg">Sales History</span>
          </a>
        </div>

        <div class="flex flex-col gap-1">
          <span class="px-3 font-label text-label-sm text-on-surface-muted" data-design-text-token="label-sm">CATALOG</span>
          <a href="/owner/products" class="rcs-nav-link flex items-center gap-3 min-h-[44px] px-3 py-2.5 rounded text-on-surface hover:bg-primary-tint hover:text-primary font-label text-label-lg transition-colors duration-state-change whitespace-nowrap" <?= $currentPath === '/owner/products' ? 'aria-current="page"' : '' ?>>
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">inventory_2</span>
            <span data-design-text-token="label-lg">Products</span>
          </a>
          <a href="/owner/categories" class="rcs-nav-link flex items-center gap-3 min-h-[44px] px-3 py-2.5 rounded text-on-surface hover:bg-primary-tint hover:text-primary font-label text-label-lg transition-colors duration-state-change whitespace-nowrap" <?= $currentPath === '/owner/categories' ? 'aria-current="page"' : '' ?>>
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">category</span>
            <span data-design-text-token="label-lg">Categories</span>
          </a>
          <a href="/owner/units" class="rcs-nav-link flex items-center gap-3 min-h-[44px] px-3 py-2.5 rounded text-on-surface hover:bg-primary-tint hover:text-primary font-label text-label-lg transition-colors duration-state-change whitespace-nowrap" <?= $currentPath === '/owner/units' ? 'aria-current="page"' : '' ?>>
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">straighten</span>
            <span data-design-text-token="label-lg">Units of Measure</span>
          </a>
        </div>

        <div class="flex flex-col gap-1">
          <span class="px-3 font-label text-label-sm text-on-surface-muted" data-design-text-token="label-sm">INVENTORY &amp; STOCK</span>
          <a href="/owner/inventory" class="rcs-nav-link flex items-center gap-3 min-h-[44px] px-3 py-2.5 rounded text-on-surface hover:bg-primary-tint hover:text-primary font-label text-label-lg transition-colors duration-state-change whitespace-nowrap" <?= $currentPath === '/owner/inventory' ? 'aria-current="page"' : '' ?>>
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">warehouse</span>
            <span data-design-text-token="label-lg">Inventory Dashboard</span>
          </a>
          <a href="/owner/stock-in" class="rcs-nav-link flex items-center gap-3 min-h-[44px] px-3 py-2.5 rounded text-on-surface hover:bg-primary-tint hover:text-primary font-label text-label-lg transition-colors duration-state-change whitespace-nowrap" <?= $currentPath === '/owner/stock-in' ? 'aria-current="page"' : '' ?>>
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">add_box</span>
            <span data-design-text-token="label-lg">Stock In / Out</span>
          </a>
          <a href="/owner/low-stock" class="rcs-nav-link flex items-center justify-between min-h-[44px] px-3 py-2.5 rounded text-on-surface hover:bg-primary-tint hover:text-primary font-label text-label-lg transition-colors duration-state-change whitespace-nowrap" <?= $currentPath === '/owner/low-stock' ? 'aria-current="page"' : '' ?>>
            <span class="flex items-center gap-3">
              <span class="material-symbols-outlined text-title-lg" aria-hidden="true">warning</span>
              <span data-design-text-token="label-lg">Low Stock</span>
            </span>
            <span class="px-2 py-0.5 rounded-full bg-accent-container text-on-accent-container font-label text-label-sm tabular-nums" data-design-text-token="label-sm"><?= (int) ($lowStockCount ?? 0) ?></span>
          </a>
          <a href="/owner/stock-counts" class="rcs-nav-link flex items-center gap-3 min-h-[44px] px-3 py-2.5 rounded text-on-surface hover:bg-primary-tint hover:text-primary font-label text-label-lg transition-colors duration-state-change whitespace-nowrap" <?= $currentPath === '/owner/stock-counts' ? 'aria-current="page"' : '' ?>>
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">fact_check</span>
            <span data-design-text-token="label-lg">Stock Counts</span>
          </a>
        </div>

        <div class="flex flex-col gap-1">
          <span class="px-3 font-label text-label-sm text-on-surface-muted" data-design-text-token="label-sm">ORDERS &amp; SUPPLIERS</span>
          <a href="/owner/orders" class="rcs-nav-link flex items-center gap-3 min-h-[44px] px-3 py-2.5 rounded text-on-surface hover:bg-primary-tint hover:text-primary font-label text-label-lg transition-colors duration-state-change whitespace-nowrap" <?= $currentPath === '/owner/orders' ? 'aria-current="page"' : '' ?>>
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">shopping_bag</span>
            <span data-design-text-token="label-lg">Online Orders</span>
          </a>
          <a href="/owner/suppliers" class="rcs-nav-link flex items-center gap-3 min-h-[44px] px-3 py-2.5 rounded text-on-surface hover:bg-primary-tint hover:text-primary font-label text-label-lg transition-colors duration-state-change whitespace-nowrap" <?= $currentPath === '/owner/suppliers' ? 'aria-current="page"' : '' ?>>
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">local_shipping</span>
            <span data-design-text-token="label-lg">Suppliers &amp; POs</span>
          </a>
        </div>

        <div class="flex flex-col gap-1">
          <span class="px-3 font-label text-label-sm text-on-surface-muted" data-design-text-token="label-sm">OPERATIONS</span>
          <a href="/owner/deliveries" class="rcs-nav-link flex items-center gap-3 min-h-[44px] px-3 py-2.5 rounded text-on-surface hover:bg-primary-tint hover:text-primary font-label text-label-lg transition-colors duration-state-change whitespace-nowrap" <?= $currentPath === '/owner/deliveries' ? 'aria-current="page"' : '' ?>>
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">route</span>
            <span data-design-text-token="label-lg">Deliveries</span>
          </a>
          <a href="/owner/reports" class="rcs-nav-link flex items-center gap-3 min-h-[44px] px-3 py-2.5 rounded text-on-surface hover:bg-primary-tint hover:text-primary font-label text-label-lg transition-colors duration-state-change whitespace-nowrap" <?= $currentPath === '/owner/reports' ? 'aria-current="page"' : '' ?>>
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">bar_chart</span>
            <span data-design-text-token="label-lg">Reports</span>
          </a>
          <a href="/owner/users" class="rcs-nav-link flex items-center gap-3 min-h-[44px] px-3 py-2.5 rounded text-on-surface hover:bg-primary-tint hover:text-primary font-label text-label-lg transition-colors duration-state-change whitespace-nowrap" <?= $currentPath === '/owner/users' ? 'aria-current="page"' : '' ?>>
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">group</span>
            <span data-design-text-token="label-lg">Staff &amp; Users</span>
          </a>
          <a href="/owner/settings" class="rcs-nav-link flex items-center gap-3 min-h-[44px] px-3 py-2.5 rounded text-on-surface hover:bg-primary-tint hover:text-primary font-label text-label-lg transition-colors duration-state-change whitespace-nowrap" <?= $currentPath === '/owner/settings' ? 'aria-current="page"' : '' ?>>
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">settings</span>
            <span data-design-text-token="label-lg">Store Settings</span>
          </a>
        </div>
      </nav>
    </div>

    <!-- Owner Profile Footer -->
    <div class="rcs-sidebar-footer shrink-0 p-4 border-t border-border">
      <a href="/owner/profile" class="rcs-nav-link flex items-center gap-3 p-2 rounded hover:bg-surface-subtle transition-colors duration-state-change" <?= $currentPath === '/owner/profile' ? 'aria-current="page"' : '' ?>>
        <span class="inline-flex items-center justify-center w-10 h-10 rounded-full bg-primary text-on-primary font-label text-label-lg shrink-0" data-design-text-token="label-lg"><?= h(user_initials($sidebarUser)) ?></span>
        <div class="flex flex-col">
          <span class="font-label text-label-md text-on-surface" data-design-text-token="label-md"><?= h($sidebarUser['full_name'] ?? 'Owner') ?></span>
          <span class="font-body text-label-sm text-on-surface-muted" data-design-text-token="label-sm">Store Owner</span>
        </div>
      </a>
      <form action="/logout" method="post" class="mt-2" data-auth-form>
        <input type="hidden" name="csrf_token" value="<?= h(csrf_token()) ?>">
        <button type="submit" class="w-full px-2 py-2 text-left font-label text-label-md text-on-surface-muted hover:text-primary">Sign out</button>
      </form>
    </div>
  </aside>
