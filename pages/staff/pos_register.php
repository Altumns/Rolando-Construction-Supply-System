<?php
$pageTitle = 'POS Register — Rolando Construction Supply';
$bodyClass = 'bg-background text-on-surface font-body min-h-[1024px] flex';
echo <<<'PAGE'
<!-- Staff Persistent Left Sidebar (Shared Shell) -->
  <!-- RCS:STAFF_SIDEBAR -->
  <div class="flex-1 flex flex-col min-w-0">
    <header class="bg-surface border-b border-border px-8 py-4 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="font-headline text-headline-lg text-on-surface">Point of Sale (POS Register)</h1>
        <p class="font-body text-body-md text-on-surface-muted">Tap items on the left to add them to the customer's counter bill</p>
      </div>
      <div class="flex items-center gap-3">
        <a href="/staff/sales" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 bg-surface hover:bg-primary-tint text-primary border border-primary font-label text-label-lg rounded whitespace-nowrap"><span class="material-symbols-outlined" aria-hidden="true">receipt_long</span>Sales History</a>
        <a href="/staff/orders" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 bg-surface hover:bg-primary-tint text-primary border border-primary font-label text-label-lg rounded whitespace-nowrap"><span class="material-symbols-outlined" aria-hidden="true">shopping_bag</span>Online Orders · Preview</a>
      </div>
    </header>

    <main class="p-6 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
      <section aria-label="Select Products" class="lg:col-span-7 flex flex-col gap-4">
        <form action="/staff/pos" method="get" data-filter-form class="bg-surface border border-border rounded-md p-4 flex flex-col gap-3">
          <label class="relative flex items-center">
            <span class="material-symbols-outlined text-title-lg text-on-surface-muted absolute left-3.5 pointer-events-none" aria-hidden="true">search</span>
            <input type="search" name="q" value="<!-- RCS:POS_SEARCH -->" placeholder="Search item name or scan SKU..." class="min-h-[44px] w-full pl-11 pr-4 py-2.5 bg-background border border-border-strong rounded text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none">
          </label>
          <label class="flex items-center gap-3 font-label text-label-md text-on-surface">Category
            <select name="category_id" class="min-h-[40px] px-3 py-2 bg-background border border-border-strong rounded text-body-md text-on-surface">
              <!-- RCS:POS_CATEGORY_OPTIONS -->
            </select>
          </label>
        </form>
        <div class="grid grid-cols-1 gap-3" aria-label="Available products">
          <!-- RCS:POS_PRODUCT_TILES -->
        </div>
      </section>

      <aside aria-label="Current Counter Bill" class="lg:col-span-5 bg-surface border border-border rounded-md p-5 flex flex-col gap-5">
        <form action="/staff/checkout" method="post" data-backend-form id="pos-checkout" class="flex flex-col gap-5">
          <input type="hidden" name="idempotency_key" value="<!-- RCS:POS_IDEMPOTENCY -->">
          <div class="flex items-center justify-between gap-2 pb-3 border-b border-border">
            <div class="flex items-center gap-2.5 min-w-0"><h2 class="font-headline text-headline-md text-on-surface whitespace-nowrap">Current Bill</h2><span class="font-mono text-mono-md text-on-surface-muted">Cash sale</span></div>
            <button type="button" data-pos-clear class="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 bg-surface hover:bg-surface-subtle text-on-surface border border-border-strong font-label text-label-md rounded whitespace-nowrap"><span class="material-symbols-outlined" aria-hidden="true">restart_alt</span>Clear Bill</button>
          </div>
          <div class="flex flex-col gap-2">
            <div class="flex items-center justify-between"><span class="font-label text-label-md text-on-surface">Walk-in Customer</span><span class="text-label-sm text-on-surface-muted">Cash payment</span></div>
          </div>
          <div class="divide-y divide-border border-y border-border" data-pos-cart>
            <!-- RCS:POS_CART -->
          </div>
          <div class="flex flex-col gap-3">
            <div class="flex items-baseline justify-between gap-2"><span class="font-label text-label-md text-on-surface">Subtotal (VAT exclusive)</span><span class="font-mono text-mono-md tabular-nums" data-pos-subtotal>₱0.00</span></div>
            <div class="flex items-baseline justify-between gap-2"><span class="font-label text-label-md text-on-surface">VAT (12%)</span><span class="font-mono text-mono-md tabular-nums" data-pos-vat>₱0.00</span></div>
            <div class="flex items-baseline justify-between gap-2"><span class="font-headline text-title-lg text-on-surface">Total Due</span><span class="font-headline text-headline-lg text-primary tabular-nums" data-pos-total>₱0.00</span></div>
            <div class="grid grid-cols-2 gap-3">
              <label class="flex flex-col gap-1"><span class="font-label text-label-md text-on-surface">Cash Received</span><input type="number" name="cash_received" min="0" step="0.01" value="<!-- RCS:POS_CASH -->" required class="min-h-[44px] w-full px-3 py-2 bg-background border border-border-strong rounded font-mono text-mono-md tabular-nums focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"></label>
              <div class="p-2.5 rounded bg-primary-tint border border-primary-container flex flex-col justify-center"><span class="font-label text-label-sm text-on-primary-container">Change to Give</span><span class="font-headline text-title-lg text-primary tabular-nums" data-pos-change>₱0.00</span></div>
            </div>
          </div>
          <button data-pos-submit data-component-id="button-with-icon" type="submit" class="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded transition-colors duration-state-change whitespace-nowrap"><span class="material-symbols-outlined" aria-hidden="true">print</span>Complete Sale &amp; Print Receipt</button>
        </form>
      </aside>
    </main>
  </div>
PAGE;
