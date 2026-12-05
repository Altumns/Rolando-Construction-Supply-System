<?php
$pageTitle = 'Owner Dashboard — Rolando Construction Supply';
$bodyClass = 'bg-background text-on-surface font-body min-h-[1024px] flex';
echo <<<'PAGE'
<!-- Owner Persistent Left Sidebar -->
  <!-- RCS:OWNER_SIDEBAR -->

  <!-- Main Content Area -->
  <div class="flex-1 flex flex-col min-w-0">

    <!-- Owner Top Header -->
    <header class="bg-surface border-b border-border px-8 py-4 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="font-headline text-headline-lg text-on-surface" data-design-text-token="headline-lg">Owner Dashboard</h1>
        <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">Wednesday, December 2, 2026 • Daily store summary</p>
      </div>
      <div class="flex items-center gap-3">
        <a href="/shop" data-component-id="button-secondary" data-component-type="button" data-component-variant="secondary" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 bg-surface hover:bg-primary-tint text-primary border border-primary font-label text-label-lg rounded transition-colors duration-state-change whitespace-nowrap">
          <span class="material-symbols-outlined text-title-lg" aria-hidden="true">storefront</span>
          <span data-design-text-token="label-lg">View Customer Shop</span>
        </a>
        <a href="/owner/stock-in" data-component-id="button-with-icon" data-component-type="button" data-component-variant="with-icon" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded transition-colors duration-state-change whitespace-nowrap">
          <span class="material-symbols-outlined text-title-lg" aria-hidden="true">add_box</span>
          <span data-design-text-token="label-lg">Record Stock In</span>
        </a>
      </div>
    </header>

    <!-- Dashboard Body -->
    <main class="p-8 flex flex-col gap-gutter-lg max-w-7xl w-full">

      <!-- Unified Store Summary Strip -->
      <section aria-label="Key Store Metrics" class="bg-surface border border-border rounded-md grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-border">
        <div class="p-5 flex flex-col gap-1">
          <span class="font-label text-label-md text-on-surface-muted" data-design-text-token="label-md">TODAY&#39;S SALES</span>
          <p class="font-headline text-headline-md text-primary tabular-nums" data-design-text-token="headline-md">₱64,850.00</p>
          <span class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">19 completed orders</span>
        </div>
        <div class="p-5 flex flex-col gap-1">
          <span class="font-label text-label-md text-on-surface-muted" data-design-text-token="label-md">ORDERS TO PACK</span>
          <p class="font-headline text-headline-md text-on-surface tabular-nums" data-design-text-token="headline-md">7 Orders</p>
          <span class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">3 pickup • 4 delivery</span>
        </div>
        <div class="p-5 flex flex-col gap-1">
          <span class="font-label text-label-md text-on-surface-muted" data-design-text-token="label-md">LOW STOCK ALERTS</span>
          <p class="font-headline text-headline-md text-on-accent-container tabular-nums" data-design-text-token="headline-md">5 Items</p>
          <span class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">Needs reorder soon</span>
        </div>
        <div class="p-5 flex flex-col gap-1">
          <span class="font-label text-label-md text-on-surface-muted" data-design-text-token="label-md">DELIVERIES</span>
          <p class="font-headline text-headline-md text-on-surface tabular-nums" data-design-text-token="headline-md">4 Trucks Out</p>
          <span class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">2 drivers on route</span>
        </div>
      </section>

      <!-- Main Split: Recent Online Orders & Low Stock Alerts -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">

        <!-- Recent Online Orders -->
        <section class="lg:col-span-7 flex flex-col gap-4">
          <div class="flex items-center justify-between gap-2">
            <h2 class="font-headline text-headline-md text-on-surface" data-design-text-token="headline-md">Recent Online Orders</h2>
            <a href="/owner/orders" class="font-label text-label-md text-primary hover:underline" data-design-text-token="label-md">View All Orders</a>
          </div>
          <div data-component-id="table-standard" data-component-type="table" data-component-variant="standard" class="bg-surface border border-border rounded-md overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead class="bg-surface-subtle border-b border-border">
                <tr>
                  <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md">
                    <span data-design-text-token="label-md">Order #</span>
                  </th>
                  <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md">
                    <span data-design-text-token="label-md">Customer</span>
                  </th>
                  <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md">
                    <span data-design-text-token="label-md">Total</span>
                  </th>
                  <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md">
                    <span data-design-text-token="label-md">Status</span>
                  </th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border">
                <tr class="hover:bg-primary-tint/50 transition-colors duration-state-change">
                  <td class="px-5 py-4 font-mono text-mono-md text-primary whitespace-nowrap">
                    <span data-design-text-token="mono-md">#ORD-4092</span>
                  </td>
                  <td class="px-5 py-4 font-body text-body-md text-on-surface">
                    <span data-design-text-token="body-md">Mateo Santos</span>
                  </td>
                  <td class="px-5 py-4 font-mono text-mono-md text-on-surface tabular-nums whitespace-nowrap">
                    <span data-design-text-token="mono-md">₱14,250.00</span>
                  </td>
                  <td class="px-5 py-4">
                    <span class="inline-flex items-center px-2.5 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm whitespace-nowrap" data-design-text-token="label-sm">To Pack</span>
                  </td>
                </tr>
                <tr class="hover:bg-primary-tint/50 transition-colors duration-state-change">
                  <td class="px-5 py-4 font-mono text-mono-md text-primary whitespace-nowrap">
                    <span data-design-text-token="mono-md">#ORD-4091</span>
                  </td>
                  <td class="px-5 py-4 font-body text-body-md text-on-surface">
                    <span data-design-text-token="body-md">Elena Cruz</span>
                  </td>
                  <td class="px-5 py-4 font-mono text-mono-md text-on-surface tabular-nums whitespace-nowrap">
                    <span data-design-text-token="mono-md">₱6,480.00</span>
                  </td>
                  <td class="px-5 py-4">
                    <span class="inline-flex items-center px-2.5 py-1 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm whitespace-nowrap" data-design-text-token="label-sm">Out for Delivery</span>
                  </td>
                </tr>
                <tr class="hover:bg-primary-tint/50 transition-colors duration-state-change">
                  <td class="px-5 py-4 font-mono text-mono-md text-primary whitespace-nowrap">
                    <span data-design-text-token="mono-md">#ORD-4090</span>
                  </td>
                  <td class="px-5 py-4 font-body text-body-md text-on-surface">
                    <span data-design-text-token="body-md">Bayanihan Builders</span>
                  </td>
                  <td class="px-5 py-4 font-mono text-mono-md text-on-surface tabular-nums whitespace-nowrap">
                    <span data-design-text-token="mono-md">₱28,900.00</span>
                  </td>
                  <td class="px-5 py-4">
                    <span class="inline-flex items-center px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm whitespace-nowrap" data-design-text-token="label-sm">Delivered</span>
                  </td>
                </tr>
                <tr class="hover:bg-primary-tint/50 transition-colors duration-state-change">
                  <td class="px-5 py-4 font-mono text-mono-md text-primary whitespace-nowrap">
                    <span data-design-text-token="mono-md">#ORD-4089</span>
                  </td>
                  <td class="px-5 py-4 font-body text-body-md text-on-surface">
                    <span data-design-text-token="body-md">Roberto Villanueva</span>
                  </td>
                  <td class="px-5 py-4 font-mono text-mono-md text-on-surface tabular-nums whitespace-nowrap">
                    <span data-design-text-token="mono-md">₱3,120.00</span>
                  </td>
                  <td class="px-5 py-4">
                    <span class="inline-flex items-center px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm whitespace-nowrap" data-design-text-token="label-sm">Picked Up</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- Low Stock Items Needing Reorder -->
        <section class="lg:col-span-5 flex flex-col gap-4">
          <div class="flex items-center justify-between gap-2">
            <h2 class="font-headline text-headline-md text-on-surface" data-design-text-token="headline-md">Low Stock Alerts</h2>
            <a href="/owner/low-stock" class="font-label text-label-md text-primary hover:underline" data-design-text-token="label-md">See All 5</a>
          </div>
          <div class="bg-surface border border-border rounded-md divide-y divide-border">
            <div class="p-4 flex items-center justify-between gap-3">
              <div>
                <p class="font-title text-title-md text-on-surface" data-design-text-token="title-md">Portland Cement (40kg)</p>
                <p class="font-body text-body-md text-on-surface-muted tabular-nums" data-design-text-token="body-md">14 bags left • Reorder at 30</p>
              </div>
              <a href="/owner/stock-in?item=CEM-40" class="inline-flex items-center justify-center min-h-[40px] px-3.5 py-2 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-md rounded transition-colors duration-state-change whitespace-nowrap">
                <span data-design-text-token="label-md">Restock</span>
              </a>
            </div>
            <div class="p-4 flex items-center justify-between gap-3">
              <div>
                <p class="font-title text-title-md text-on-surface" data-design-text-token="title-md">18V Cordless Hammer Drill</p>
                <p class="font-body text-body-md text-on-surface-muted tabular-nums" data-design-text-token="body-md">6 sets left • Reorder at 10</p>
              </div>
              <a href="/owner/stock-in?item=DRL-18V" class="inline-flex items-center justify-center min-h-[40px] px-3.5 py-2 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-md rounded transition-colors duration-state-change whitespace-nowrap">
                <span data-design-text-token="label-md">Restock</span>
              </a>
            </div>
            <div class="p-4 flex items-center justify-between gap-3">
              <div>
                <p class="font-title text-title-md text-on-surface" data-design-text-token="title-md">6&#34; Concrete Hollow Block</p>
                <p class="font-body text-body-md text-on-surface-muted tabular-nums" data-design-text-token="body-md">85 pcs left • Reorder at 250</p>
              </div>
              <a href="/owner/stock-in?item=CHB-06" class="inline-flex items-center justify-center min-h-[40px] px-3.5 py-2 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-md rounded transition-colors duration-state-change whitespace-nowrap">
                <span data-design-text-token="label-md">Restock</span>
              </a>
            </div>
            <div class="p-4 flex items-center justify-between gap-3">
              <div>
                <p class="font-title text-title-md text-on-surface" data-design-text-token="title-md">GI Tie Wire #16 (Roll)</p>
                <p class="font-body text-body-md text-on-surface-muted tabular-nums" data-design-text-token="body-md">0 rolls left • Out of Stock</p>
              </div>
              <a href="/owner/purchase-orders/create?item=WIR-16" class="inline-flex items-center justify-center min-h-[40px] px-3.5 py-2 bg-error text-on-error font-label text-label-md rounded transition-colors duration-state-change whitespace-nowrap">
                <span data-design-text-token="label-md">Order Now</span>
              </a>
            </div>
          </div>
        </section>

      </div>

    </main>
  </div>
PAGE;
