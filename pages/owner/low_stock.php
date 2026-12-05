<?php
$pageTitle = 'Low Stock — Rolando Construction Supply';
$bodyClass = 'bg-background text-on-surface font-body min-h-[1024px] flex';
echo <<<'PAGE'
<!-- RCS:OWNER_SIDEBAR -->
<div class="flex-1 flex flex-col min-w-0">
  <header class="bg-surface border-b border-border px-8 py-4 flex flex-wrap items-center justify-between gap-4">
    <div>
      <h1 class="font-headline text-headline-lg text-on-surface">Low Stock Items</h1>
      <p class="font-body text-body-md text-on-surface-muted"><!-- RCS:LOW_STOCK_COUNT --> products are at or below their reorder point.</p>
    </div>
    <div class="flex items-center gap-3">
      <a href="/owner/inventory" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 bg-surface hover:bg-primary-tint text-primary border border-primary font-label text-label-lg rounded whitespace-nowrap"><span class="material-symbols-outlined text-title-lg" aria-hidden="true">warehouse</span>All Inventory</a>
      <span aria-disabled="true" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 bg-surface-subtle text-on-surface-muted border border-border font-label text-label-lg rounded whitespace-nowrap"><span class="material-symbols-outlined text-title-lg" aria-hidden="true">receipt_long</span>Purchase Orders · Preview</span>
    </div>
  </header>
  <main class="p-8 max-w-7xl w-full flex flex-col gap-gutter-lg">
    <div data-component-id="table-standard" data-component-type="table" data-component-variant="standard" class="bg-surface border border-border rounded-md overflow-x-auto">
      <table class="w-full text-left border-collapse">
        <thead class="bg-surface-subtle border-b border-border"><tr>
          <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap">Product</th>
          <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap">On Hand</th>
          <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap">Reorder Point</th>
          <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap">Category</th>
          <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap">Status</th>
          <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md text-right whitespace-nowrap">Action</th>
        </tr></thead>
        <tbody class="divide-y divide-border"><!-- RCS:LOW_STOCK_ROWS --></tbody>
      </table>
    </div>
  </main>
</div>
PAGE;
