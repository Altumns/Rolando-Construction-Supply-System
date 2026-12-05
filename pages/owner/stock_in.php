<?php
$pageTitle = 'Stock In — Rolando Construction Supply';
$bodyClass = 'bg-background text-on-surface font-body min-h-[1024px] flex';
echo <<<'PAGE'
<!-- Owner Persistent Left Sidebar (Shared Shell) -->
  <!-- RCS:OWNER_SIDEBAR -->

  <!-- Main Content Area -->
  <div class="flex-1 flex flex-col min-w-0">

    <!-- Owner Top Header -->
    <header class="bg-surface border-b border-border px-8 py-4 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="font-headline text-headline-lg text-on-surface" data-design-text-token="headline-lg">Record Stock In</h1>
        <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">Add items to your inventory when a supplier delivery arrives</p>
      </div>
      <div class="flex items-center gap-3">
        <a href="/shop" data-component-id="button-secondary" data-component-type="button" data-component-variant="secondary" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 bg-surface hover:bg-primary-tint text-primary border border-primary font-label text-label-lg rounded transition-colors duration-state-change whitespace-nowrap">
          <span class="material-symbols-outlined text-title-lg" aria-hidden="true">storefront</span>
          <span data-design-text-token="label-lg">View Customer Shop</span>
        </a>
        <a href="/owner/inventory" data-component-id="button-with-icon" data-component-type="button" data-component-variant="with-icon" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded transition-colors duration-state-change whitespace-nowrap">
          <span class="material-symbols-outlined text-title-lg" aria-hidden="true">warehouse</span>
          <span data-design-text-token="label-lg">Inventory Dashboard</span>
        </a>
      </div>
    </header>

    <main class="p-8 max-w-4xl w-full flex flex-col gap-gutter-lg">

      <!-- Quick Switcher Tabs: Stock In / Stock Out / Adjust Stock -->
      <div class="flex flex-wrap items-center gap-2 bg-surface border border-border rounded-md p-2">
        <a href="/owner/stock-in" aria-current="page" class="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg whitespace-nowrap">
          <span class="material-symbols-outlined text-title-lg" aria-hidden="true">add_box</span>
          <span data-design-text-token="label-lg">Stock In (Add)</span>
        </a>
        <a href="/owner/stock-out" class="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded text-on-surface hover:bg-primary-tint hover:text-primary font-label text-label-lg transition-colors duration-state-change whitespace-nowrap">
          <span class="material-symbols-outlined text-title-lg" aria-hidden="true">outbox</span>
          <span data-design-text-token="label-lg">Stock Out (Remove)</span>
        </a>
        <a href="/owner/adjust-stock" class="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded text-on-surface hover:bg-primary-tint hover:text-primary font-label text-label-lg transition-colors duration-state-change whitespace-nowrap">
          <span class="material-symbols-outlined text-title-lg" aria-hidden="true">tune</span>
          <span data-design-text-token="label-lg">Adjust Stock (Fix Count)</span>
        </a>
      </div>

      <!-- Stock In Form -->
      <form action="/owner/stock-in" method="post" data-backend-form class="bg-surface border border-border rounded-md p-6 flex flex-col gap-6">
        <div class="flex flex-col gap-1 pb-4 border-b border-border">
          <h2 class="font-headline text-headline-md text-on-surface" data-design-text-token="headline-md">1. Choose Item &amp; Quantity</h2>
          <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">Select the product you received and enter how many arrived.</p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
          <label class="flex flex-col gap-1.5 md:col-span-2">
            <span class="font-label text-label-md text-on-surface" data-design-text-token="label-md">Product</span>
            <select name="product_id" required class="min-h-[44px] w-full px-3.5 py-2.5 bg-surface border border-border-strong rounded text-body-md text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none">
              <!-- RCS:PRODUCT_OPTIONS -->
            </select>
            <!-- RCS:EMPTY_PRODUCT_WARNING -->
          </label>

          <label class="flex flex-col gap-1.5">
            <span class="font-label text-label-md text-on-surface" data-design-text-token="label-md">Quantity Received (whole units)</span>
            <input type="number" name="quantity" min="1" max="2147483647" step="1" required placeholder="Enter quantity" class="min-h-[44px] w-full px-3.5 py-2.5 bg-surface border border-border-strong rounded font-mono text-mono-md text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none tabular-nums">
          </label>

          <label class="flex flex-col gap-1.5">
            <span class="font-label text-label-md text-on-surface" data-design-text-token="label-md">Supplier</span>
            <select name="supplier" class="min-h-[44px] w-full px-3.5 py-2.5 bg-surface border border-border-strong rounded text-body-md text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none">
              <option value="">Choose supplier (optional)</option>
              <option selected>Republic Cement Corp.</option>
              <option>Metro Masonry Supply</option>
              <option>Apex Hardware Distributors</option>
            </select>
          </label>

          <label class="flex flex-col gap-1.5">
            <span class="font-label text-label-md text-on-surface" data-design-text-token="label-md">Delivery Receipt / PO Number (Required)</span>
            <input type="text" name="reference" required maxlength="100" placeholder="e.g. DR-2026-8841" class="min-h-[44px] w-full px-3.5 py-2.5 bg-surface border border-border-strong rounded font-mono text-mono-md text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none">
          </label>

          <label class="flex flex-col gap-1.5">
            <span class="font-label text-label-md text-on-surface" data-design-text-token="label-md">Notes (Optional)</span>
            <input type="text" name="notes" maxlength="400" placeholder="e.g. Stacked in Bay B" class="min-h-[44px] w-full px-3.5 py-2.5 bg-surface border border-border-strong rounded text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none">
          </label>
        </div>

        <!-- Live Stock Preview Banner -->
        <div class="p-4 rounded-md bg-primary-tint border border-primary-container flex flex-wrap items-center justify-between gap-4">
          <div class="flex items-center gap-3">
            <span class="material-symbols-outlined text-title-lg text-primary" aria-hidden="true">calculate</span>
            <div>
              <p class="font-label text-label-md text-on-primary-container" data-design-text-token="label-md">Stock Level After Saving</p>
              <p class="font-body text-body-md text-on-primary-container tabular-nums" data-design-text-token="body-md">Current stock: <!-- RCS:SELECTED_CURRENT_STOCK -->. The final count is calculated when saved.</p>
            </div>
          </div>
          <span class="px-3 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm whitespace-nowrap" data-design-text-token="label-sm">Stock In</span>
        </div>

        <div class="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-border">
          <a href="/owner/inventory" class="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 bg-surface hover:bg-surface-subtle text-on-surface border border-border-strong font-label text-label-lg rounded whitespace-nowrap" data-design-text-token="label-lg">Cancel</a>
          <button data-component-id="button-with-icon" data-component-type="button" data-component-variant="with-icon" type="submit" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded transition-colors duration-state-change whitespace-nowrap">
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">check_circle</span>
            <span data-design-text-token="label-lg">Confirm Stock In</span>
          </button>
        </div>
      </form>

    </main>
  </div>
PAGE;
