<?php
$pageTitle = 'Stock Movement History — Rolando Construction Supply';
$bodyClass = 'bg-background text-on-surface font-body min-h-[1024px] flex';
echo <<<'PAGE'
<!-- RCS:OWNER_SIDEBAR -->
<div class="flex-1 flex flex-col min-w-0">
  <header class="bg-surface border-b border-border px-8 py-4 flex flex-wrap items-center justify-between gap-4">
    <div>
      <h1 class="font-headline text-headline-lg text-on-surface">Stock Movement History</h1>
      <p class="font-body text-body-md text-on-surface-muted">Every stock movement, including its before and after count and the staff member who recorded it.</p>
    </div>
    <a href="/owner/inventory" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 bg-surface hover:bg-primary-tint text-primary border border-primary font-label text-label-lg rounded whitespace-nowrap">
      <span class="material-symbols-outlined text-title-lg" aria-hidden="true">warehouse</span>Inventory Dashboard
    </a>
  </header>
  <main class="p-8 max-w-7xl w-full flex flex-col gap-gutter-lg">
    <form action="/owner/stock-movements" method="get" data-filter-form class="bg-surface border border-border rounded-md p-4 flex flex-wrap items-center gap-3">
      <label class="relative flex items-center flex-1 min-w-[240px]">
        <span class="material-symbols-outlined text-title-lg text-on-surface-muted absolute left-3 pointer-events-none" aria-hidden="true">search</span>
        <input type="search" name="q" value="<!-- RCS:HISTORY_SEARCH -->" placeholder="Search SKU, product, or notes..." class="min-h-[44px] w-full pl-10 pr-3 py-2 bg-background border border-border-strong rounded text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none">
      </label>
      <button type="submit" class="inline-flex items-center justify-center min-h-[44px] px-4 py-2 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-md rounded">Search</button>
    </form>
    <div data-component-id="table-standard" data-component-type="table" data-component-variant="standard" class="bg-surface border border-border rounded-md overflow-x-auto">
      <table class="w-full text-left border-collapse">
        <thead class="bg-surface-subtle border-b border-border">
          <tr>
            <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap">Date</th>
            <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md">SKU</th>
            <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md">Product</th>
            <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md">Movement</th>
            <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md">Change</th>
            <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md">Recorded By</th>
            <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md">Reference / Notes</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-border"><!-- RCS:HISTORY_ROWS --></tbody>
      </table>
    </div>
  </main>
</div>
PAGE;
