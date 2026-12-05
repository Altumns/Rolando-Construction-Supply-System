<?php
$pageTitle = '4" Concrete Hollow Block — Rolando Construction Supply';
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

    <!-- Simple Back Link / Breadcrumb -->
    <div>
      <a href="/shop/products" class="inline-flex items-center gap-2 font-label text-label-lg text-primary hover:underline">
        <span class="material-symbols-outlined text-title-lg" aria-hidden="true">arrow_back</span>
        <span data-design-text-token="label-lg">Back to All Products</span>
      </a>
    </div>

    <!-- Product Detail Card -->
    <section class="bg-surface border border-border rounded-lg p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
      <div class="lg:col-span-6 bg-surface-subtle border border-border rounded-md overflow-hidden">
        <div class="w-full h-96 object-cover product-art product-art--blocks" role="img" aria-label="4 inch Concrete Hollow Block"><span class="material-symbols-outlined" aria-hidden="true">view_module</span></div>
      </div>

      <div class="lg:col-span-6 flex flex-col gap-6">
        <div class="flex flex-col gap-2">
          <span class="font-label text-label-md text-primary" data-design-text-token="label-md">MASONRY &amp; BLOCKS • SKU: CHB-04</span>
          <h1 class="font-headline text-headline-lg text-on-surface text-balance" data-design-text-token="headline-lg">4&#34; Concrete Hollow Block (CHB)</h1>
          <div class="flex items-center gap-3 pt-1">
            <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-md whitespace-nowrap" data-design-text-token="label-md">
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">check_circle</span>
              In Stock (2,450 pcs ready)
            </span>
          </div>
        </div>

        <div class="p-4 rounded-md bg-primary-tint border border-primary-container flex items-baseline justify-between gap-4">
          <div>
            <span class="font-label text-label-md text-on-primary-container" data-design-text-token="label-md">Unit Price</span>
            <p class="font-display text-display-lg text-primary tabular-nums" data-design-text-token="display-lg">₱18.50 <span class="font-body text-title-md text-on-primary-container">/ piece</span></p>
          </div>
          <span class="font-body text-body-md text-on-primary-container" data-design-text-token="body-md">Bulk discount available at counter</span>
        </div>

        <p class="font-body text-body-lg text-on-surface text-pretty" data-design-text-token="body-lg">
          Standard 4-inch concrete hollow blocks (4&#34; x 8&#34; x 16&#34;) ideal for interior partitions, perimeter walls, and residential construction. Cured for consistent strength and clean edges.
        </p>

        <!-- Large Quantity Stepper + Add to Cart -->
        <div class="flex flex-col gap-3 pt-2">
          <label for="qty-input" class="font-label text-label-lg text-on-surface" data-design-text-token="label-lg">How many pieces do you need?</label>
          <div class="flex flex-wrap items-center gap-4">
            <div class="inline-flex items-center border border-border-strong rounded bg-surface">
              <button type="button" aria-label="Decrease quantity" class="w-12 h-12 inline-flex items-center justify-center text-on-surface hover:bg-surface-subtle font-headline text-headline-md">-</button>
              <input id="qty-input" type="number" value="100" min="1" class="w-24 h-12 text-center font-mono text-title-lg text-on-surface border-x border-border focus:outline-none focus-visible:ring-2 focus-visible:ring-primary tabular-nums">
              <button type="button" aria-label="Increase quantity" class="w-12 h-12 inline-flex items-center justify-center text-on-surface hover:bg-surface-subtle font-headline text-headline-md">+</button>
            </div>
            <button data-component-id="button-with-icon" data-component-type="button" data-component-variant="with-icon" type="button" class="flex-1 min-w-[220px] inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded transition-colors duration-state-change whitespace-nowrap">
              <span class="material-symbols-outlined text-title-lg" aria-hidden="true">add_shopping_cart</span>
              <span data-design-text-token="label-lg">Add 100 pcs to Cart (₱1,850.00)</span>
            </button>
          </div>
        </div>

        <!-- Plain-Language Specifications & Delivery Info -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-border">
          <div class="flex items-start gap-3">
            <span class="material-symbols-outlined text-title-lg text-primary shrink-0" aria-hidden="true">local_shipping</span>
            <div>
              <p class="font-label text-label-md text-on-surface" data-design-text-token="label-md">Flat-Bed Truck Delivery</p>
              <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">Same-day delivery for orders before 2:00 PM.</p>
            </div>
          </div>
          <div class="flex items-start gap-3">
            <span class="material-symbols-outlined text-title-lg text-primary shrink-0" aria-hidden="true">store</span>
            <div>
              <p class="font-label text-label-md text-on-surface" data-design-text-token="label-md">Free Yard Pickup</p>
              <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">Our yard team helps load your vehicle.</p>
            </div>
          </div>
        </div>
      </div>
    </section>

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
