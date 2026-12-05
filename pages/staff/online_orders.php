<?php
$pageTitle = 'Online Orders — Rolando Construction Supply';
$bodyClass = 'bg-background text-on-surface font-body min-h-[1024px] flex';
echo <<<'PAGE'
<!-- Staff Persistent Left Sidebar (Shared Shell) -->
  <!-- RCS:STAFF_SIDEBAR -->

  <!-- Main Content Area -->
  <div class="flex-1 flex flex-col min-w-0">

    <!-- Staff Top Header -->
    <header class="bg-surface border-b border-border px-8 py-4 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="font-headline text-headline-lg text-on-surface" data-design-text-token="headline-lg">Online Orders</h1>
        <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">Pack customer orders for pickup or assign them to a delivery truck</p>
      </div>
      <div class="flex items-center gap-3">
        <a href="/staff/dashboard" data-component-id="button-secondary" data-component-type="button" data-component-variant="secondary" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 bg-surface hover:bg-primary-tint text-primary border border-primary font-label text-label-lg rounded transition-colors duration-state-change whitespace-nowrap">
          <span class="material-symbols-outlined text-title-lg" aria-hidden="true">dashboard</span>
          <span data-design-text-token="label-lg">Shift Summary</span>
        </a>
        <a href="/staff/pos" data-component-id="button-with-icon" data-component-type="button" data-component-variant="with-icon" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded transition-colors duration-state-change whitespace-nowrap">
          <span class="material-symbols-outlined text-title-lg" aria-hidden="true">point_of_sale</span>
          <span data-design-text-token="label-lg">Open POS Register</span>
        </a>
      </div>
    </header>

    <main class="p-8 flex flex-col gap-gutter-lg max-w-7xl w-full">

      <!-- Filter Tabs -->
      <div class="flex flex-wrap items-center gap-2 bg-surface border border-border rounded-md p-2">
        <button type="button" class="min-h-[40px] px-4 py-2 rounded bg-primary text-on-primary font-label text-label-md whitespace-nowrap" data-design-text-token="label-md">All Orders (12)</button>
        <button type="button" class="min-h-[40px] px-4 py-2 rounded text-on-surface hover:bg-primary-tint font-label text-label-md whitespace-nowrap" data-design-text-token="label-md">To Pack (4)</button>
        <button type="button" class="min-h-[40px] px-4 py-2 rounded text-on-surface hover:bg-primary-tint font-label text-label-md whitespace-nowrap" data-design-text-token="label-md">Ready for Pickup (3)</button>
        <button type="button" class="min-h-[40px] px-4 py-2 rounded text-on-surface hover:bg-primary-tint font-label text-label-md whitespace-nowrap" data-design-text-token="label-md">Out for Delivery (5)</button>
      </div>

      <!-- Orders Table -->
      <div data-component-id="table-standard" data-component-type="table" data-component-variant="standard" class="bg-surface border border-border rounded-md overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead class="bg-surface-subtle border-b border-border">
            <tr>
              <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap"><span data-design-text-token="label-md">Order #</span></th>
              <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap"><span data-design-text-token="label-md">Customer</span></th>
              <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap"><span data-design-text-token="label-md">Fulfillment</span></th>
              <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap"><span data-design-text-token="label-md">Total</span></th>
              <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap"><span data-design-text-token="label-md">Status</span></th>
              <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md text-right whitespace-nowrap"><span data-design-text-token="label-md">Action</span></th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            <tr class="hover:bg-primary-tint/50 transition-colors duration-state-change">
              <td class="px-5 py-4 font-mono text-mono-md text-primary whitespace-nowrap"><span data-design-text-token="mono-md">#ORD-4092</span></td>
              <td class="px-5 py-4 font-title text-title-md text-on-surface whitespace-nowrap"><span data-design-text-token="title-md">Mateo Santos</span></td>
              <td class="px-5 py-4 font-body text-body-md text-on-surface-muted whitespace-nowrap"><span data-design-text-token="body-md">Truck Delivery</span></td>
              <td class="px-5 py-4 font-mono text-mono-md text-on-surface tabular-nums whitespace-nowrap"><span data-design-text-token="mono-md">₱14,250.00</span></td>
              <td class="px-5 py-4">
                <span class="inline-flex items-center px-2.5 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm whitespace-nowrap" data-design-text-token="label-sm">To Pack</span>
              </td>
              <td class="px-5 py-4 text-right">
                <button type="button" class="inline-flex items-center min-h-[40px] px-4 py-2 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-md rounded whitespace-nowrap" data-design-text-token="label-md">Mark Packed</button>
              </td>
            </tr>
            <tr class="hover:bg-primary-tint/50 transition-colors duration-state-change">
              <td class="px-5 py-4 font-mono text-mono-md text-primary whitespace-nowrap"><span data-design-text-token="mono-md">#ORD-4091</span></td>
              <td class="px-5 py-4 font-title text-title-md text-on-surface whitespace-nowrap"><span data-design-text-token="title-md">Elena Cruz</span></td>
              <td class="px-5 py-4 font-body text-body-md text-on-surface-muted whitespace-nowrap"><span data-design-text-token="body-md">Truck Delivery</span></td>
              <td class="px-5 py-4 font-mono text-mono-md text-on-surface tabular-nums whitespace-nowrap"><span data-design-text-token="mono-md">₱6,480.00</span></td>
              <td class="px-5 py-4">
                <span class="inline-flex items-center px-2.5 py-1 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm whitespace-nowrap" data-design-text-token="label-sm">Out for Delivery</span>
              </td>
              <td class="px-5 py-4 text-right">
                <button type="button" class="inline-flex items-center min-h-[40px] px-4 py-2 bg-surface hover:bg-primary-tint text-primary border border-primary font-label text-label-md rounded whitespace-nowrap" data-design-text-token="label-md">View Details</button>
              </td>
            </tr>
            <tr class="hover:bg-primary-tint/50 transition-colors duration-state-change">
              <td class="px-5 py-4 font-mono text-mono-md text-primary whitespace-nowrap"><span data-design-text-token="mono-md">#ORD-4087</span></td>
              <td class="px-5 py-4 font-title text-title-md text-on-surface whitespace-nowrap"><span data-design-text-token="title-md">Ramon Bautista</span></td>
              <td class="px-5 py-4 font-body text-body-md text-on-surface-muted whitespace-nowrap"><span data-design-text-token="body-md">Yard Pickup</span></td>
              <td class="px-5 py-4 font-mono text-mono-md text-on-surface tabular-nums whitespace-nowrap"><span data-design-text-token="mono-md">₱4,900.00</span></td>
              <td class="px-5 py-4">
                <span class="inline-flex items-center px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm whitespace-nowrap" data-design-text-token="label-sm">Ready for Pickup</span>
              </td>
              <td class="px-5 py-4 text-right">
                <button type="button" class="inline-flex items-center min-h-[40px] px-4 py-2 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-md rounded whitespace-nowrap" data-design-text-token="label-md">Release Order</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

    </main>
  </div>
PAGE;
