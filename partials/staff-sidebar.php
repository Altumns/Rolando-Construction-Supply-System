<?php $sidebarUser = current_user() ?? []; ?>
<aside class="rcs-sidebar-shell w-64 shrink-0 bg-surface border-r border-border flex flex-col">
    <div class="rcs-sidebar-main flex flex-col">
      <div class="shrink-0 p-5 border-b border-border flex items-center gap-3">
        <img src="/assets/images/rcs-logo-no-text.jpg" alt="Rolando Construction Supply" class="w-10 h-10 object-contain rounded border border-border bg-surface p-0.5">
        <div class="flex flex-col">
          <span class="font-headline text-title-md text-primary" data-design-text-token="title-md">RCS</span>
          <span class="font-label text-label-sm text-on-surface-muted" data-design-text-token="label-sm">Staff Portal</span>
        </div>
      </div>

      <nav aria-label="Staff Navigation" class="rcs-sidebar-nav p-4 flex flex-col gap-6">
        <div class="flex flex-col gap-1">
          <span class="px-3 font-label text-label-sm text-on-surface-muted" data-design-text-token="label-sm">COUNTER</span>
          <a href="/staff/dashboard" class="rcs-nav-link flex items-center gap-3 min-h-[44px] px-3 py-2.5 rounded font-label text-label-lg whitespace-nowrap" <?= $currentPath === '/staff/dashboard' ? 'aria-current="page"' : '' ?>>
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">dashboard</span>
            <span data-design-text-token="label-lg">Staff Dashboard</span>
          </a>
          <a href="/staff/pos" class="rcs-nav-link flex items-center gap-3 min-h-[44px] px-3 py-2.5 rounded text-on-surface hover:bg-primary-tint hover:text-primary font-label text-label-lg transition-colors duration-state-change whitespace-nowrap" <?= $currentPath === '/staff/pos' ? 'aria-current="page"' : '' ?>>
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">point_of_sale</span>
            <span data-design-text-token="label-lg">POS Register</span>
          </a>
          <a href="/staff/sales" class="rcs-nav-link flex items-center gap-3 min-h-[44px] px-3 py-2.5 rounded text-on-surface hover:bg-primary-tint hover:text-primary font-label text-label-lg transition-colors duration-state-change whitespace-nowrap" <?= $currentPath === '/staff/sales' ? 'aria-current="page"' : '' ?>>
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">receipt_long</span>
            <span data-design-text-token="label-lg">Sales History</span>
          </a>
          <a href="/staff/orders" class="rcs-nav-link flex items-center justify-between min-h-[44px] px-3 py-2.5 rounded text-on-surface hover:bg-primary-tint hover:text-primary font-label text-label-lg transition-colors duration-state-change whitespace-nowrap" <?= $currentPath === '/staff/orders' ? 'aria-current="page"' : '' ?>>
            <span class="flex items-center gap-3">
              <span class="material-symbols-outlined text-title-lg" aria-hidden="true">shopping_bag</span>
              <span data-design-text-token="label-lg">Online Orders</span>
            </span>
            <span class="px-2 py-0.5 rounded-full font-label text-label-sm tabular-nums" data-design-text-token="label-sm">4</span>
          </a>
          <a href="/staff/customers" class="rcs-nav-link flex items-center gap-3 min-h-[44px] px-3 py-2.5 rounded text-on-surface hover:bg-primary-tint hover:text-primary font-label text-label-lg transition-colors duration-state-change whitespace-nowrap" <?= $currentPath === '/staff/customers' ? 'aria-current="page"' : '' ?>>
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">group</span>
            <span data-design-text-token="label-lg">Customers</span>
          </a>
        </div>

        <div class="flex flex-col gap-1">
          <span class="px-3 font-label text-label-sm text-on-surface-muted" data-design-text-token="label-sm">STOCK &amp; YARD</span>
          <a href="/staff/inventory" class="rcs-nav-link flex items-center gap-3 min-h-[44px] px-3 py-2.5 rounded text-on-surface hover:bg-primary-tint hover:text-primary font-label text-label-lg transition-colors duration-state-change whitespace-nowrap" <?= $currentPath === '/staff/inventory' ? 'aria-current="page"' : '' ?>>
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">warehouse</span>
            <span data-design-text-token="label-lg">Inventory</span>
          </a>
          <a href="/staff/stock-in" class="rcs-nav-link flex items-center gap-3 min-h-[44px] px-3 py-2.5 rounded text-on-surface hover:bg-primary-tint hover:text-primary font-label text-label-lg transition-colors duration-state-change whitespace-nowrap" <?= $currentPath === '/staff/stock-in' ? 'aria-current="page"' : '' ?>>
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">add_box</span>
            <span data-design-text-token="label-lg">Stock In / Out</span>
          </a>
          <a href="/staff/stock-counts" class="rcs-nav-link flex items-center gap-3 min-h-[44px] px-3 py-2.5 rounded text-on-surface hover:bg-primary-tint hover:text-primary font-label text-label-lg transition-colors duration-state-change whitespace-nowrap" <?= $currentPath === '/staff/stock-counts' ? 'aria-current="page"' : '' ?>>
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">fact_check</span>
            <span data-design-text-token="label-lg">Stock Counts</span>
          </a>
        </div>

        <div class="flex flex-col gap-1">
          <span class="px-3 font-label text-label-sm text-on-surface-muted" data-design-text-token="label-sm">PURCHASING</span>
          <a href="/staff/suppliers" class="rcs-nav-link flex items-center gap-3 min-h-[44px] px-3 py-2.5 rounded text-on-surface hover:bg-primary-tint hover:text-primary font-label text-label-lg transition-colors duration-state-change whitespace-nowrap" <?= $currentPath === '/staff/suppliers' ? 'aria-current="page"' : '' ?>>
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">local_shipping</span>
            <span data-design-text-token="label-lg">Suppliers</span>
          </a>
          <a href="/staff/purchase-orders" class="rcs-nav-link flex items-center gap-3 min-h-[44px] px-3 py-2.5 rounded text-on-surface hover:bg-primary-tint hover:text-primary font-label text-label-lg transition-colors duration-state-change whitespace-nowrap" <?= $currentPath === '/staff/purchase-orders' ? 'aria-current="page"' : '' ?>>
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">receipt_long</span>
            <span data-design-text-token="label-lg">Purchase Orders</span>
          </a>
          <a href="/staff/reports" class="rcs-nav-link flex items-center gap-3 min-h-[44px] px-3 py-2.5 rounded text-on-surface hover:bg-primary-tint hover:text-primary font-label text-label-lg transition-colors duration-state-change whitespace-nowrap" <?= $currentPath === '/staff/reports' ? 'aria-current="page"' : '' ?>>
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">bar_chart</span>
            <span data-design-text-token="label-lg">Shift Reports</span>
          </a>
        </div>
      </nav>
    </div>

    <div class="rcs-sidebar-footer shrink-0 p-4 border-t border-border">
      <a href="/staff/profile" class="rcs-nav-link flex items-center gap-3 p-2 rounded hover:bg-surface-subtle transition-colors duration-state-change" <?= $currentPath === '/staff/profile' ? 'aria-current="page"' : '' ?>>
        <span class="inline-flex items-center justify-center w-10 h-10 rounded-full bg-primary text-on-primary font-label text-label-lg shrink-0" data-design-text-token="label-lg"><?= h(user_initials($sidebarUser)) ?></span>
        <div class="flex flex-col">
          <span class="font-label text-label-md text-on-surface" data-design-text-token="label-md"><?= h($sidebarUser['full_name'] ?? 'Staff') ?></span>
          <span class="font-body text-label-sm text-on-surface-muted" data-design-text-token="label-sm">Counter Staff</span>
        </div>
      </a>
      <form action="/logout" method="post" class="mt-2" data-auth-form>
        <input type="hidden" name="csrf_token" value="<?= h(csrf_token()) ?>">
        <button type="submit" class="w-full px-2 py-2 text-left font-label text-label-md text-on-surface-muted hover:text-primary">Sign out</button>
      </form>
    </div>
  </aside>
