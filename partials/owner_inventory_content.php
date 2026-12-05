<?php
$pageTitle = 'Inventory — Rolando Construction Supply';
$bodyClass = 'bg-background text-on-surface font-body min-h-[1024px] flex';
echo <<<'PAGE'
<!-- RCS:OWNER_SIDEBAR -->
<div class="flex-1 flex flex-col min-w-0">
  <header class="bg-surface border-b border-border px-8 py-4 flex flex-wrap items-center justify-between gap-4">
    <div>
      <h1 class="font-headline text-headline-lg text-on-surface"><!-- RCS:INVENTORY_PAGE_TITLE --></h1>
      <p class="font-body text-body-md text-on-surface-muted">Check current stock levels, record deliveries, and start stock counts</p>
    </div>
    <div class="flex items-center gap-3">
      <a href="/shop" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 bg-surface hover:bg-primary-tint text-primary border border-primary font-label text-label-lg rounded whitespace-nowrap">
        <span class="material-symbols-outlined text-title-lg" aria-hidden="true">storefront</span>View Customer Shop
      </a>
      <a href="/owner/stock-in" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded whitespace-nowrap">
        <span class="material-symbols-outlined text-title-lg" aria-hidden="true">add_box</span>Record Stock In
      </a>
    </div>
  </header>

  <main class="p-8 flex flex-col gap-gutter-lg max-w-7xl w-full">
    <section aria-label="Inventory Summary" class="bg-surface border border-border rounded-md grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-border">
      <div class="p-5 flex flex-col gap-1"><span class="font-label text-label-md text-on-surface-muted">TOTAL ITEMS TRACKED</span><p class="font-headline text-headline-lg text-primary tabular-nums"><!-- RCS:STOCK_TOTAL --></p><span class="font-body text-body-md text-on-surface-muted">Across <!-- RCS:STOCK_CATEGORY_TOTAL --> active categories</span></div>
      <div class="p-5 flex flex-col gap-1"><span class="font-label text-label-md text-on-surface-muted">IN HEALTHY STOCK</span><p class="font-headline text-headline-lg text-on-success-container tabular-nums"><!-- RCS:STOCK_HEALTHY --></p><span class="font-body text-body-md text-on-surface-muted">Above reorder level</span></div>
      <div class="p-5 flex flex-col gap-1"><span class="font-label text-label-md text-on-surface-muted">LOW STOCK</span><p class="font-headline text-headline-lg text-on-accent-container tabular-nums"><!-- RCS:STOCK_LOW --></p><span class="font-body text-body-md text-on-surface-muted">Order from supplier soon</span></div>
      <div class="p-5 flex flex-col gap-1"><span class="font-label text-label-md text-on-surface-muted">OUT OF STOCK</span><p class="font-headline text-headline-lg text-error tabular-nums"><!-- RCS:STOCK_OUT --></p><span class="font-body text-body-md text-on-surface-muted">Unavailable in shop</span></div>
    </section>

    <section aria-label="Stock Operations" class="flex flex-wrap items-center justify-between gap-3 bg-surface border border-border rounded-md p-3">
      <div class="flex flex-wrap items-center gap-2">
        <a href="/owner/stock-in" class="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded bg-primary-tint hover:bg-primary-container text-on-primary-container font-label text-label-md whitespace-nowrap"><span class="material-symbols-outlined text-title-lg" aria-hidden="true">add_box</span>Stock In (Delivery)</a>
        <a href="/owner/stock-out" class="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded hover:bg-surface-subtle text-on-surface border border-border font-label text-label-md whitespace-nowrap"><span class="material-symbols-outlined text-title-lg text-primary" aria-hidden="true">outbox</span>Stock Out (Damaged)</a>
        <a href="/owner/adjust-stock" class="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded hover:bg-surface-subtle text-on-surface border border-border font-label text-label-md whitespace-nowrap"><span class="material-symbols-outlined text-title-lg text-primary" aria-hidden="true">tune</span>Adjust Stock</a>
        <a href="/owner/stock-counts" class="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded hover:bg-surface-subtle text-on-surface border border-border font-label text-label-md whitespace-nowrap"><span class="material-symbols-outlined text-title-lg text-primary" aria-hidden="true">fact_check</span>Stock Counts · Preview</a>
        <a href="/owner/products/new" class="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded hover:bg-surface-subtle text-on-surface border border-border font-label text-label-md whitespace-nowrap"><span class="material-symbols-outlined text-title-lg text-primary" aria-hidden="true">add</span>Add Product</a>
      </div>
    </section>

    <section class="flex flex-col gap-4">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <h2 class="font-headline text-headline-md text-on-surface">Current Stock Levels</h2>
        <div class="flex items-center gap-4"><a href="/owner/stock-movements" class="font-label text-label-md text-primary hover:underline">View Stock Movement History</a><a href="<!-- RCS:ARCHIVE_LINK -->" class="font-label text-label-md text-primary hover:underline"><!-- RCS:ARCHIVE_LABEL --></a></div>
      </div>
      <div data-component-id="table-interactive" data-component-type="table" data-component-variant="interactive" class="bg-surface border border-border rounded-md overflow-hidden">
        <form action="/owner/inventory" method="get" data-filter-form class="p-4 border-b border-border flex flex-wrap items-center justify-between gap-4">
          <div class="flex flex-wrap items-center gap-3 flex-1">
            <label class="relative flex items-center w-full max-w-sm">
              <span class="material-symbols-outlined text-title-lg text-on-surface-muted absolute left-3 pointer-events-none" aria-hidden="true">search</span>
              <input type="search" name="q" value="<!-- RCS:INVENTORY_SEARCH -->" placeholder="Search item name or SKU..." class="min-h-[44px] w-full pl-10 pr-3 py-2 bg-background border border-border-strong rounded text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none">
            </label>
            <select name="category_id" aria-label="Filter by category" class="min-h-[44px] px-3.5 py-2 bg-background border border-border-strong rounded text-body-md text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"><!-- RCS:INVENTORY_CATEGORY_OPTIONS --></select>
            <!-- RCS:ARCHIVED_FILTER -->
          </div>
          <span class="font-body text-label-md text-on-surface-muted">Showing <!-- RCS:INVENTORY_RESULT_COUNT --> of <!-- RCS:INVENTORY_FILTER_TOTAL --> products</span>
        </form>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead class="bg-surface-subtle border-b border-border"><tr>
              <th scope="col" class="px-4 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap">SKU</th>
              <th scope="col" class="px-4 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap">Product Name</th>
              <th scope="col" class="px-4 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap">Category</th>
              <th scope="col" class="px-4 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap">On Hand</th>
              <th scope="col" class="px-4 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap">Status</th>
              <th scope="col" class="px-4 py-3.5 text-on-surface font-label text-label-md text-right whitespace-nowrap">Actions</th>
            </tr></thead>
            <tbody class="divide-y divide-border"><!-- RCS:INVENTORY_ROWS --></tbody>
          </table>
        </div>
      </div>
    </section>
  </main>
</div>
PAGE;
