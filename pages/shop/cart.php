<?php
$pageTitle = 'Shopping Cart — Rolando Construction Supply';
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
        <h1 class="font-headline text-headline-lg text-on-surface" data-design-text-token="headline-lg">Your Shopping Cart</h1>
        <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">Review your items and quantities before checking out.</p>
      </div>
      <a href="/shop/products" class="inline-flex items-center gap-2 font-label text-label-lg text-primary hover:underline">
        <span class="material-symbols-outlined text-title-lg" aria-hidden="true">arrow_back</span>
        <span data-design-text-token="label-lg">Continue Shopping</span>
      </a>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">

      <!-- Cart Items List -->
      <section aria-label="Items in Cart" class="lg:col-span-8 bg-surface border border-border rounded-md divide-y divide-border">
        <!-- Item 1 -->
        <div class="p-5 flex flex-wrap items-center justify-between gap-4">
          <div class="flex items-center gap-4 min-w-[240px]">
            <div class="w-20 h-20 object-cover rounded border border-border shrink-0 product-art product-art--blocks" role="img" aria-label="4 inch Concrete Hollow Block"><span class="material-symbols-outlined" aria-hidden="true">view_module</span></div>
            <div>
              <a href="/shop/product?id=CHB-04" class="font-headline text-title-lg text-on-surface hover:text-primary" data-design-text-token="title-lg">4&#34; Concrete Hollow Block (CHB)</a>
              <p class="font-body text-body-md text-on-surface-muted tabular-nums" data-design-text-token="body-md">₱18.50 per piece</p>
            </div>
          </div>
          <div class="flex items-center gap-4">
            <div class="inline-flex items-center border border-border-strong rounded bg-surface">
              <button type="button" aria-label="Decrease hollow blocks" class="w-11 h-11 inline-flex items-center justify-center text-on-surface hover:bg-surface-subtle font-headline text-title-lg">-</button>
              <span class="w-14 text-center font-mono text-mono-md text-on-surface tabular-nums" data-design-text-token="mono-md">200</span>
              <button type="button" aria-label="Increase hollow blocks" class="w-11 h-11 inline-flex items-center justify-center text-on-surface hover:bg-surface-subtle font-headline text-title-lg">+</button>
            </div>
            <p class="font-headline text-title-lg text-on-surface tabular-nums w-28 text-right" data-design-text-token="title-lg">₱3,700.00</p>
            <button type="button" class="inline-flex items-center gap-1 min-h-[44px] px-3 py-2 text-error hover:bg-error-container rounded font-label text-label-md transition-colors duration-state-change">
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">delete</span>
              <span data-design-text-token="label-md">Remove</span>
            </button>
          </div>
        </div>

        <!-- Item 2 -->
        <div class="p-5 flex flex-wrap items-center justify-between gap-4">
          <div class="flex items-center gap-4 min-w-[240px]">
            <div class="w-20 h-20 object-cover rounded border border-border shrink-0 product-art product-art--cement" role="img" aria-label="Portland Type-1 Cement 40kg"><span class="material-symbols-outlined" aria-hidden="true">inventory_2</span></div>
            <div>
              <a href="/shop/product?id=CEM-40" class="font-headline text-title-lg text-on-surface hover:text-primary" data-design-text-token="title-lg">Portland Type-1 Cement (40kg)</a>
              <p class="font-body text-body-md text-on-surface-muted tabular-nums" data-design-text-token="body-md">₱245.00 per bag</p>
            </div>
          </div>
          <div class="flex items-center gap-4">
            <div class="inline-flex items-center border border-border-strong rounded bg-surface">
              <button type="button" aria-label="Decrease cement bags" class="w-11 h-11 inline-flex items-center justify-center text-on-surface hover:bg-surface-subtle font-headline text-title-lg">-</button>
              <span class="w-14 text-center font-mono text-mono-md text-on-surface tabular-nums" data-design-text-token="mono-md">20</span>
              <button type="button" aria-label="Increase cement bags" class="w-11 h-11 inline-flex items-center justify-center text-on-surface hover:bg-surface-subtle font-headline text-title-lg">+</button>
            </div>
            <p class="font-headline text-title-lg text-on-surface tabular-nums w-28 text-right" data-design-text-token="title-lg">₱4,900.00</p>
            <button type="button" class="inline-flex items-center gap-1 min-h-[44px] px-3 py-2 text-error hover:bg-error-container rounded font-label text-label-md transition-colors duration-state-change">
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">delete</span>
              <span data-design-text-token="label-md">Remove</span>
            </button>
          </div>
        </div>

        <!-- Item 3 -->
        <div class="p-5 flex flex-wrap items-center justify-between gap-4">
          <div class="flex items-center gap-4 min-w-[240px]">
            <div class="w-20 h-20 object-cover rounded border border-border shrink-0 product-art product-art--rebar" role="img" aria-label="16oz Forged Steel Claw Hammer"><span class="material-symbols-outlined" aria-hidden="true">view_stream</span></div>
            <div>
              <a href="/shop/product?id=HAM-16" class="font-headline text-title-lg text-on-surface hover:text-primary" data-design-text-token="title-lg">16oz Forged Steel Claw Hammer</a>
              <p class="font-body text-body-md text-on-surface-muted tabular-nums" data-design-text-token="body-md">₱320.00 per piece</p>
            </div>
          </div>
          <div class="flex items-center gap-4">
            <div class="inline-flex items-center border border-border-strong rounded bg-surface">
              <button type="button" aria-label="Decrease hammers" class="w-11 h-11 inline-flex items-center justify-center text-on-surface hover:bg-surface-subtle font-headline text-title-lg">-</button>
              <span class="w-14 text-center font-mono text-mono-md text-on-surface tabular-nums" data-design-text-token="mono-md">1</span>
              <button type="button" aria-label="Increase hammers" class="w-11 h-11 inline-flex items-center justify-center text-on-surface hover:bg-surface-subtle font-headline text-title-lg">+</button>
            </div>
            <p class="font-headline text-title-lg text-on-surface tabular-nums w-28 text-right" data-design-text-token="title-lg">₱320.00</p>
            <button type="button" class="inline-flex items-center gap-1 min-h-[44px] px-3 py-2 text-error hover:bg-error-container rounded font-label text-label-md transition-colors duration-state-change">
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">delete</span>
              <span data-design-text-token="label-md">Remove</span>
            </button>
          </div>
        </div>
      </section>

      <!-- Order Summary Card -->
      <aside aria-label="Order Summary" class="lg:col-span-4 bg-surface border border-border rounded-md p-6 flex flex-col gap-5">
        <h2 class="font-headline text-headline-md text-on-surface" data-design-text-token="headline-md">Order Summary</h2>
        <div class="flex flex-col gap-3 pb-4 border-b border-border">
          <div class="flex items-center justify-between gap-2">
            <span class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">Items Subtotal (3 items)</span>
            <span class="font-mono text-mono-md text-on-surface tabular-nums" data-design-text-token="mono-md">₱8,920.00</span>
          </div>
          <div class="flex items-center justify-between gap-2">
            <span class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">Estimated Delivery</span>
            <span class="font-mono text-mono-md text-on-surface tabular-nums" data-design-text-token="mono-md">₱335.00</span>
          </div>
        </div>
        <div class="flex items-baseline justify-between gap-2">
          <span class="font-headline text-title-lg text-on-surface" data-design-text-token="title-lg">Total</span>
          <span class="font-headline text-headline-lg text-primary tabular-nums" data-design-text-token="headline-lg">₱9,255.00</span>
        </div>
        <a href="/shop/checkout" data-component-id="button-with-icon" data-component-type="button" data-component-variant="with-icon" class="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded transition-colors duration-state-change whitespace-nowrap">
          <span class="material-symbols-outlined text-title-lg" aria-hidden="true">arrow_forward</span>
          <span data-design-text-token="label-lg">Proceed to Checkout</span>
        </a>
        <p class="font-body text-label-md text-on-surface-muted text-center" data-design-text-token="label-md">Free yard pickup is available on the next step.</p>
      </aside>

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
