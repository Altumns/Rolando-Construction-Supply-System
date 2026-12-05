<?php
$pageTitle = 'Track Order — Rolando Construction Supply';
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

  <main class="flex-1 max-w-5xl w-full mx-auto px-6 py-8 flex flex-col gap-gutter-lg">

    <!-- Order Lookup Box -->
    <section class="bg-surface border border-border rounded-md p-6 flex flex-col gap-4">
      <h1 class="font-headline text-headline-lg text-on-surface" data-design-text-token="headline-lg">Track Your Order</h1>
      <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">Enter your order number (for example #ORD-4091) to see live delivery progress.</p>
      <form action="/shop/track" method="get" class="flex flex-wrap items-center gap-3 max-w-lg">
        <label for="order-lookup" class="sr-only">Order Number</label>
        <input id="order-lookup" type="text" value="ORD-4091" class="min-h-[44px] flex-1 px-4 py-2.5 bg-background border border-border-strong rounded font-mono text-mono-md text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none">
        <button type="submit" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded transition-colors duration-state-change whitespace-nowrap">
          <span data-design-text-token="label-lg">Check Status</span>
        </button>
      </form>
    </section>

    <!-- Live 4-Step Delivery Progress -->
    <section class="bg-surface border border-border rounded-md p-6 flex flex-col gap-6">
      <div class="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <span class="font-mono text-mono-md text-primary" data-design-text-token="mono-md">ORDER #ORD-4091</span>
          <h2 class="font-headline text-headline-md text-on-surface mt-1" data-design-text-token="headline-md">Your delivery truck is on the way</h2>
        </div>
        <span class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-md whitespace-nowrap" data-design-text-token="label-md">
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">local_shipping</span>
          Out for Delivery
        </span>
      </div>

      <!-- 4 Clear Steps -->
      <div class="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div class="p-4 rounded-md bg-primary-tint border border-primary-container flex flex-col gap-2">
          <span class="inline-flex items-center justify-center w-9 h-9 rounded-full bg-primary text-on-primary font-label text-label-lg" data-design-text-token="label-lg">1</span>
          <p class="font-headline text-title-md text-on-primary-container" data-design-text-token="title-md">Order Received</p>
          <p class="font-body text-label-md text-on-primary-container" data-design-text-token="label-md">10:15 AM • Confirmed</p>
        </div>
        <div class="p-4 rounded-md bg-primary-tint border border-primary-container flex flex-col gap-2">
          <span class="inline-flex items-center justify-center w-9 h-9 rounded-full bg-primary text-on-primary font-label text-label-lg" data-design-text-token="label-lg">2</span>
          <p class="font-headline text-title-md text-on-primary-container" data-design-text-token="title-md">Packed at Yard</p>
          <p class="font-body text-label-md text-on-primary-container" data-design-text-token="label-md">11:30 AM • Loaded</p>
        </div>
        <div class="p-4 rounded-md bg-primary text-on-primary flex flex-col gap-2">
          <span class="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface text-primary font-label text-label-lg" data-design-text-token="label-lg">3</span>
          <p class="font-headline text-title-md text-on-primary" data-design-text-token="title-md">Out for Delivery</p>
          <p class="font-body text-label-md text-primary-container" data-design-text-token="label-md">Driver: Danilo Reyes</p>
        </div>
        <div class="p-4 rounded-md bg-surface-subtle border border-border flex flex-col gap-2">
          <span class="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface border border-border-strong text-on-surface font-label text-label-lg" data-design-text-token="label-lg">4</span>
          <p class="font-headline text-title-md text-on-surface" data-design-text-token="title-md">Delivered</p>
          <p class="font-body text-label-md text-on-surface" data-design-text-token="label-md">Est. 2:30 PM – 3:30 PM</p>
        </div>
      </div>

      <!-- Driver & Delivery Details -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
        <div class="p-4 rounded-md bg-background border border-border flex items-start gap-3">
          <span class="material-symbols-outlined text-title-lg text-primary shrink-0" aria-hidden="true">person</span>
          <div>
            <p class="font-label text-label-md text-on-surface" data-design-text-token="label-md">Driver: Danilo Reyes (Truck #2)</p>
            <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">Need to update gate instructions? Call (02) 8452-9100.</p>
          </div>
        </div>
        <div class="p-4 rounded-md bg-background border border-border flex items-start gap-3">
          <span class="material-symbols-outlined text-title-lg text-primary shrink-0" aria-hidden="true">location_on</span>
          <div>
            <p class="font-label text-label-md text-on-surface" data-design-text-token="label-md">Delivering to: Elena Cruz</p>
            <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">24 Mabini St., Brgy. San Roque • Cash on Delivery (₱6,480.00)</p>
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
