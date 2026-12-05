<?php
$pageTitle = 'Checkout — Rolando Construction Supply';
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

  <!-- Focused Checkout Header -->
  <!-- RCS:SHOP_HEADER -->

  <main class="flex-1 max-w-7xl w-full mx-auto px-6 py-8 flex flex-col gap-gutter-lg">

    <div>
      <h1 class="font-headline text-headline-lg text-on-surface" data-design-text-token="headline-lg">Complete Your Order</h1>
      <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">Fill in the 3 simple steps below. Need help? Call (02) 8452-9100.</p>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">

      <!-- 3-Step Checkout Form -->
      <form action="/shop/track" method="get" class="lg:col-span-8 flex flex-col gap-gutter-lg">

        <!-- Step 1: Contact Details -->
        <section class="bg-surface border border-border rounded-md p-6 flex flex-col gap-5">
          <div class="flex items-center gap-3 pb-3 border-b border-border">
            <span class="inline-flex items-center justify-center w-9 h-9 rounded-full bg-primary text-on-primary font-headline text-title-md shrink-0" data-design-text-token="title-md">1</span>
            <h2 class="font-headline text-headline-md text-on-surface" data-design-text-token="headline-md">Your Contact Details</h2>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label data-component-id="input-field-text" data-component-type="input-field" data-component-variant="text" class="flex flex-col gap-1.5">
              <span class="font-label text-label-md text-on-surface" data-design-text-token="label-md">Full Name</span>
              <input type="text" value="Mateo Santos" class="min-h-[44px] w-full px-3.5 py-2.5 bg-surface border border-border-strong rounded text-body-md text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none">
            </label>
            <label data-component-id="input-field-text" data-component-type="input-field" data-component-variant="text" class="flex flex-col gap-1.5">
              <span class="font-label text-label-md text-on-surface" data-design-text-token="label-md">Mobile Phone Number</span>
              <input type="tel" value="0917-555-0148" inputmode="numeric" class="min-h-[44px] w-full px-3.5 py-2.5 bg-surface border border-border-strong rounded text-body-md text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none">
            </label>
          </div>
        </section>

        <!-- Step 2: Pickup or Delivery -->
        <section class="bg-surface border border-border rounded-md p-6 flex flex-col gap-5">
          <div class="flex items-center gap-3 pb-3 border-b border-border">
            <span class="inline-flex items-center justify-center w-9 h-9 rounded-full bg-primary text-on-primary font-headline text-title-md shrink-0" data-design-text-token="title-md">2</span>
            <h2 class="font-headline text-headline-md text-on-surface" data-design-text-token="headline-md">How Should We Get This to You?</h2>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label class="p-4 rounded-md border-2 border-primary bg-primary-tint flex items-center gap-3 cursor-pointer">
              <input type="radio" name="fulfillment" value="delivery" checked class="w-5 h-5 text-primary focus:ring-primary shrink-0">
              <div>
                <p class="font-headline text-title-md text-on-primary-container" data-design-text-token="title-md">Truck Delivery (₱335.00)</p>
                <p class="font-body text-body-md text-on-surface" data-design-text-token="body-md">Delivered straight to your home or job site.</p>
              </div>
            </label>
            <label class="p-4 rounded-md border border-border hover:border-primary bg-surface flex items-center gap-3 cursor-pointer">
              <input type="radio" name="fulfillment" value="pickup" class="w-5 h-5 text-primary focus:ring-primary shrink-0">
              <div>
                <p class="font-headline text-title-md text-on-surface" data-design-text-token="title-md">Yard Pickup (Free)</p>
                <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">Pick up at 418 National Highway.</p>
              </div>
            </label>
          </div>
          <label data-component-id="input-field-text" data-component-type="input-field" data-component-variant="text" class="flex flex-col gap-1.5">
            <span class="font-label text-label-md text-on-surface" data-design-text-token="label-md">Delivery Street Address &amp; Landmark</span>
            <input type="text" value="24 Mabini St., Brgy. San Roque (near Blue Gate)" class="min-h-[44px] w-full px-3.5 py-2.5 bg-surface border border-border-strong rounded text-body-md text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none">
          </label>
        </section>

        <!-- Step 3: Payment Method -->
        <section class="bg-surface border border-border rounded-md p-6 flex flex-col gap-5">
          <div class="flex items-center gap-3 pb-3 border-b border-border">
            <span class="inline-flex items-center justify-center w-9 h-9 rounded-full bg-primary text-on-primary font-headline text-title-md shrink-0" data-design-text-token="title-md">3</span>
            <h2 class="font-headline text-headline-md text-on-surface" data-design-text-token="headline-md">Payment Method</h2>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label class="p-4 rounded-md border-2 border-primary bg-primary-tint flex items-center gap-3 cursor-pointer">
              <input type="radio" name="payment" value="cod" checked class="w-5 h-5 text-primary focus:ring-primary">
              <span class="font-label text-label-lg text-on-primary-container" data-design-text-token="label-lg">Cash on Delivery</span>
            </label>
            <label class="p-4 rounded-md border border-border hover:border-primary bg-surface flex items-center gap-3 cursor-pointer">
              <input type="radio" name="payment" value="gcash" class="w-5 h-5 text-primary focus:ring-primary">
              <span class="font-label text-label-lg text-on-surface" data-design-text-token="label-lg">GCash</span>
            </label>
            <label class="p-4 rounded-md border border-border hover:border-primary bg-surface flex items-center gap-3 cursor-pointer">
              <input type="radio" name="payment" value="bank" class="w-5 h-5 text-primary focus:ring-primary">
              <span class="font-label text-label-lg text-on-surface" data-design-text-token="label-lg">Bank Transfer</span>
            </label>
          </div>
        </section>

      </form>

      <!-- Order Summary & Place Order -->
      <aside aria-label="Order Summary" class="lg:col-span-4 bg-surface border border-border rounded-md p-6 flex flex-col gap-5">
        <h2 class="font-headline text-headline-md text-on-surface" data-design-text-token="headline-md">Order Summary</h2>
        <ul class="flex flex-col gap-3 pb-4 border-b border-border">
          <li class="flex items-center justify-between gap-2">
            <span class="font-body text-body-md text-on-surface" data-design-text-token="body-md">200x 4&#34; Hollow Block</span>
            <span class="font-mono text-mono-md text-on-surface tabular-nums" data-design-text-token="mono-md">₱3,700.00</span>
          </li>
          <li class="flex items-center justify-between gap-2">
            <span class="font-body text-body-md text-on-surface" data-design-text-token="body-md">20x Portland Cement</span>
            <span class="font-mono text-mono-md text-on-surface tabular-nums" data-design-text-token="mono-md">₱4,900.00</span>
          </li>
          <li class="flex items-center justify-between gap-2">
            <span class="font-body text-body-md text-on-surface" data-design-text-token="body-md">1x 16oz Claw Hammer</span>
            <span class="font-mono text-mono-md text-on-surface tabular-nums" data-design-text-token="mono-md">₱320.00</span>
          </li>
          <li class="flex items-center justify-between gap-2 pt-2 border-t border-border">
            <span class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">Truck Delivery</span>
            <span class="font-mono text-mono-md text-on-surface tabular-nums" data-design-text-token="mono-md">₱335.00</span>
          </li>
        </ul>
        <div class="flex items-baseline justify-between gap-2">
          <span class="font-headline text-title-lg text-on-surface" data-design-text-token="title-lg">Total to Pay</span>
          <span class="font-headline text-headline-lg text-primary tabular-nums" data-design-text-token="headline-lg">₱9,255.00</span>
        </div>
        <a href="/shop/track" data-component-id="button-with-icon" data-component-type="button" data-component-variant="with-icon" class="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded transition-colors duration-state-change whitespace-nowrap">
          <span class="material-symbols-outlined text-title-lg" aria-hidden="true">check_circle</span>
          <span data-design-text-token="label-lg">Place Order (₱9,255.00)</span>
        </a>
        <div class="flex items-center justify-center gap-2 text-on-surface-muted">
          <span class="material-symbols-outlined text-title-md text-success" aria-hidden="true">verified_user</span>
          <span class="font-body text-label-md" data-design-text-token="label-md">Official store receipt included with delivery</span>
        </div>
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
