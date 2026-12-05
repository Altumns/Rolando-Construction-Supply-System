<?php
$pageTitle = 'Order History — Rolando Construction Supply';
$bodyClass = 'bg-background text-on-surface font-body min-h-[1024px] flex flex-col';
echo <<<'PAGE'
<!-- Top Utility Bar -->
  <div class="bg-primary text-on-primary border-b border-primary-hover">
    <div class="max-w-7xl mx-auto px-6 py-2 flex flex-wrap items-center justify-between gap-4">
      <div class="flex items-center gap-2">
        <span class="material-symbols-outlined text-title-md" aria-hidden="true">call</span>
        <span class="font-body text-label-md" data-design-text-token="label-md">Need help ordering? Call our counter: (02) 8452-9100</span>
      </div>
      <div class="flex items-center gap-6">
        <span class="font-body text-label-md" data-design-text-token="label-md">Open Mon–Sat, 7:00 AM – 6:00 PM</span>
        <a href="/login" class="font-label text-label-md underline hover:text-primary-container transition-colors duration-state-change">
          <span data-design-text-token="label-md">Staff &amp; Customer Sign In</span>
        </a>
      </div>
    </div>
  </div>

  <!-- Main Customer Shop Header -->
  <!-- RCS:SHOP_HEADER -->

  <main class="flex-1 max-w-7xl w-full mx-auto px-6 py-8 flex flex-col gap-gutter-lg">

    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="font-headline text-headline-lg text-on-surface" data-design-text-token="headline-lg">Your Order History</h1>
        <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">Track active deliveries or reorder past construction supplies.</p>
      </div>
      <a href="/shop/products" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded transition-colors duration-state-change whitespace-nowrap">
        <span class="material-symbols-outlined text-title-lg" aria-hidden="true">add_shopping_cart</span>
        <span data-design-text-token="label-lg">Start New Order</span>
      </a>
    </div>

    <div data-component-id="table-standard" data-component-type="table" data-component-variant="standard" class="bg-surface border border-border rounded-md overflow-x-auto">
      <table class="w-full text-left border-collapse">
        <thead class="bg-surface-subtle border-b border-border">
          <tr>
            <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap">
              <span data-design-text-token="label-md">Order #</span>
            </th>
            <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap">
              <span data-design-text-token="label-md">Date</span>
            </th>
            <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap">
              <span data-design-text-token="label-md">Items</span>
            </th>
            <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap">
              <span data-design-text-token="label-md">Total</span>
            </th>
            <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap">
              <span data-design-text-token="label-md">Status</span>
            </th>
            <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md text-right whitespace-nowrap">
              <span data-design-text-token="label-md">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-border">
          <tr class="hover:bg-primary-tint/50 transition-colors duration-state-change">
            <td class="px-5 py-4 font-mono text-mono-md text-primary whitespace-nowrap"><span data-design-text-token="mono-md">#ORD-4091</span></td>
            <td class="px-5 py-4 font-body text-body-md text-on-surface-muted whitespace-nowrap"><span data-design-text-token="body-md">Dec 2, 2026</span></td>
            <td class="px-5 py-4 font-body text-body-md text-on-surface"><span data-design-text-token="body-md">200x 4&#34; Hollow Block, 10x Cement</span></td>
            <td class="px-5 py-4 font-mono text-mono-md text-on-surface tabular-nums whitespace-nowrap"><span data-design-text-token="mono-md">₱6,480.00</span></td>
            <td class="px-5 py-4">
              <span class="inline-flex items-center px-2.5 py-1 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm whitespace-nowrap" data-design-text-token="label-sm">Out for Delivery</span>
            </td>
            <td class="px-5 py-4 text-right">
              <a href="/shop/track?id=ORD-4091" class="inline-flex items-center min-h-[40px] px-4 py-2 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-md rounded whitespace-nowrap" data-design-text-token="label-md">Track Order</a>
            </td>
          </tr>
          <tr class="hover:bg-primary-tint/50 transition-colors duration-state-change">
            <td class="px-5 py-4 font-mono text-mono-md text-primary whitespace-nowrap"><span data-design-text-token="mono-md">#ORD-4075</span></td>
            <td class="px-5 py-4 font-body text-body-md text-on-surface-muted whitespace-nowrap"><span data-design-text-token="body-md">Nov 24, 2026</span></td>
            <td class="px-5 py-4 font-body text-body-md text-on-surface"><span data-design-text-token="body-md">15x 12mm Steel Rebar, 2x PVC Pipe</span></td>
            <td class="px-5 py-4 font-mono text-mono-md text-on-surface tabular-nums whitespace-nowrap"><span data-design-text-token="mono-md">₱4,555.00</span></td>
            <td class="px-5 py-4">
              <span class="inline-flex items-center px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm whitespace-nowrap" data-design-text-token="label-sm">Delivered</span>
            </td>
            <td class="px-5 py-4 text-right">
              <a href="/shop/cart" class="inline-flex items-center min-h-[40px] px-4 py-2 bg-surface hover:bg-primary-tint text-primary border border-primary font-label text-label-md rounded whitespace-nowrap" data-design-text-token="label-md">Order Again</a>
            </td>
          </tr>
          <tr class="hover:bg-primary-tint/50 transition-colors duration-state-change">
            <td class="px-5 py-4 font-mono text-mono-md text-primary whitespace-nowrap"><span data-design-text-token="mono-md">#ORD-4048</span></td>
            <td class="px-5 py-4 font-body text-body-md text-on-surface-muted whitespace-nowrap"><span data-design-text-token="body-md">Nov 11, 2026</span></td>
            <td class="px-5 py-4 font-body text-body-md text-on-surface"><span data-design-text-token="body-md">1x 18V Hammer Drill Kit, 1x Hammer</span></td>
            <td class="px-5 py-4 font-mono text-mono-md text-on-surface tabular-nums whitespace-nowrap"><span data-design-text-token="mono-md">₱5,170.00</span></td>
            <td class="px-5 py-4">
              <span class="inline-flex items-center px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm whitespace-nowrap" data-design-text-token="label-sm">Picked Up</span>
            </td>
            <td class="px-5 py-4 text-right">
              <a href="/shop/cart" class="inline-flex items-center min-h-[40px] px-4 py-2 bg-surface hover:bg-primary-tint text-primary border border-primary font-label text-label-md rounded whitespace-nowrap" data-design-text-token="label-md">Order Again</a>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

  </main>

  <!-- Customer Shop Footer -->
  <footer class="bg-surface border-t border-border mt-auto">
    <div class="max-w-7xl mx-auto px-6 py-8 flex flex-wrap items-center justify-between gap-6">
      <div class="flex items-center gap-3">
        <img src="/assets/images/rcs-logo.jpg" alt="Rolando Construction Supply" class="w-10 h-10 object-contain rounded border border-border">
        <div>
          <p class="font-headline text-title-md text-on-surface" data-design-text-token="title-md">Rolando Construction Supply</p>
          <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">418 National Highway • Open Mon–Sat 7:00 AM – 6:00 PM</p>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-6">
        <a href="/shop/products" class="font-label text-label-md text-primary hover:underline" data-design-text-token="label-md">All Products</a>
        <a href="/shop/track" class="font-label text-label-md text-primary hover:underline" data-design-text-token="label-md">Track Order</a>
        <a href="/shop/orders" class="font-label text-label-md text-primary hover:underline" data-design-text-token="label-md">Order History</a>
        <a href="/login" class="font-label text-label-md text-on-surface-muted hover:text-primary" data-design-text-token="label-md">Staff Portal</a>
      </div>
    </div>
  </footer>
PAGE;
