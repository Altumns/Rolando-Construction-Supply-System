<?php
$pageTitle = 'Customers — Rolando Construction Supply';
$bodyClass = 'bg-background text-on-surface font-body min-h-[1024px] flex';
echo <<<'PAGE'
<!-- Staff Persistent Left Sidebar (Shared Shell) -->
  <!-- RCS:STAFF_SIDEBAR -->

  <!-- Main Content Area -->
  <div class="flex-1 flex flex-col min-w-0">

    <!-- Staff Top Header -->
    <header class="bg-surface border-b border-border px-8 py-4 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="font-headline text-headline-lg text-on-surface" data-design-text-token="headline-lg">Customers</h1>
        <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">Look up regular shoppers and contractors for counter sales or delivery</p>
      </div>
      <div class="flex items-center gap-3">
        <a href="/staff/orders" data-component-id="button-secondary" data-component-type="button" data-component-variant="secondary" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 bg-surface hover:bg-primary-tint text-primary border border-primary font-label text-label-lg rounded transition-colors duration-state-change whitespace-nowrap">
          <span class="material-symbols-outlined text-title-lg" aria-hidden="true">shopping_bag</span>
          <span data-design-text-token="label-lg">Online Orders (4)</span>
        </a>
        <a href="/staff/pos" data-component-id="button-with-icon" data-component-type="button" data-component-variant="with-icon" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded transition-colors duration-state-change whitespace-nowrap">
          <span class="material-symbols-outlined text-title-lg" aria-hidden="true">point_of_sale</span>
          <span data-design-text-token="label-lg">Open POS Register</span>
        </a>
      </div>
    </header>

    <main class="p-8 flex flex-col gap-gutter-lg max-w-7xl w-full">

      <div data-component-id="table-interactive" data-component-type="table" data-component-variant="interactive" class="bg-surface border border-border rounded-md overflow-hidden">
        <div class="p-4 border-b border-border flex flex-wrap items-center justify-between gap-4">
          <div class="relative flex items-center w-full max-w-sm">
            <span class="material-symbols-outlined text-title-lg text-on-surface-muted absolute left-3 pointer-events-none" aria-hidden="true">search</span>
            <input type="search" placeholder="Search customer name or phone..." class="min-h-[44px] w-full pl-10 pr-3 py-2 bg-background border border-border-strong rounded text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none">
          </div>
          <span class="font-body text-label-md text-on-surface-muted" data-design-text-token="label-md">Showing 4 customers</span>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead class="bg-surface-subtle border-b border-border">
              <tr>
                <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap"><span data-design-text-token="label-md">Customer Name</span></th>
                <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap"><span data-design-text-token="label-md">Phone</span></th>
                <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap"><span data-design-text-token="label-md">Orders</span></th>
                <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap"><span data-design-text-token="label-md">Last Visit</span></th>
                <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md text-right whitespace-nowrap"><span data-design-text-token="label-md">Action</span></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border">
              <tr class="hover:bg-primary-tint/50 transition-colors duration-state-change">
                <td class="px-5 py-4 font-title text-title-md text-on-surface whitespace-nowrap"><span data-design-text-token="title-md">Mateo Santos</span></td>
                <td class="px-5 py-4 font-mono text-mono-md text-on-surface-muted tabular-nums whitespace-nowrap"><span data-design-text-token="mono-md">0917-555-0148</span></td>
                <td class="px-5 py-4 font-mono text-mono-md text-on-surface tabular-nums whitespace-nowrap"><span data-design-text-token="mono-md">8 orders</span></td>
                <td class="px-5 py-4 font-body text-body-md text-on-surface-muted whitespace-nowrap"><span data-design-text-token="body-md">Dec 2, 2026</span></td>
                <td class="px-5 py-4 text-right">
                  <a href="/staff/pos" class="inline-flex items-center min-h-[40px] px-4 py-2 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-md rounded whitespace-nowrap" data-design-text-token="label-md">Start POS Sale</a>
                </td>
              </tr>
              <tr class="hover:bg-primary-tint/50 transition-colors duration-state-change">
                <td class="px-5 py-4 font-title text-title-md text-on-surface whitespace-nowrap"><span data-design-text-token="title-md">Elena Cruz</span></td>
                <td class="px-5 py-4 font-mono text-mono-md text-on-surface-muted tabular-nums whitespace-nowrap"><span data-design-text-token="mono-md">0918-555-0192</span></td>
                <td class="px-5 py-4 font-mono text-mono-md text-on-surface tabular-nums whitespace-nowrap"><span data-design-text-token="mono-md">5 orders</span></td>
                <td class="px-5 py-4 font-body text-body-md text-on-surface-muted whitespace-nowrap"><span data-design-text-token="body-md">Dec 2, 2026</span></td>
                <td class="px-5 py-4 text-right">
                  <a href="/staff/pos" class="inline-flex items-center min-h-[40px] px-4 py-2 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-md rounded whitespace-nowrap" data-design-text-token="label-md">Start POS Sale</a>
                </td>
              </tr>
              <tr class="hover:bg-primary-tint/50 transition-colors duration-state-change">
                <td class="px-5 py-4 font-title text-title-md text-on-surface whitespace-nowrap"><span data-design-text-token="title-md">Bayanihan Builders</span></td>
                <td class="px-5 py-4 font-mono text-mono-md text-on-surface-muted tabular-nums whitespace-nowrap"><span data-design-text-token="mono-md">(02) 8442-1109</span></td>
                <td class="px-5 py-4 font-mono text-mono-md text-on-surface tabular-nums whitespace-nowrap"><span data-design-text-token="mono-md">24 orders</span></td>
                <td class="px-5 py-4 font-body text-body-md text-on-surface-muted whitespace-nowrap"><span data-design-text-token="body-md">Nov 30, 2026</span></td>
                <td class="px-5 py-4 text-right">
                  <a href="/staff/pos" class="inline-flex items-center min-h-[40px] px-4 py-2 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-md rounded whitespace-nowrap" data-design-text-token="label-md">Start POS Sale</a>
                </td>
              </tr>
              <tr class="hover:bg-primary-tint/50 transition-colors duration-state-change">
                <td class="px-5 py-4 font-title text-title-md text-on-surface whitespace-nowrap"><span data-design-text-token="title-md">Roberto Villanueva</span></td>
                <td class="px-5 py-4 font-mono text-mono-md text-on-surface-muted tabular-nums whitespace-nowrap"><span data-design-text-token="mono-md">0920-555-0133</span></td>
                <td class="px-5 py-4 font-mono text-mono-md text-on-surface tabular-nums whitespace-nowrap"><span data-design-text-token="mono-md">3 orders</span></td>
                <td class="px-5 py-4 font-body text-body-md text-on-surface-muted whitespace-nowrap"><span data-design-text-token="body-md">Nov 26, 2026</span></td>
                <td class="px-5 py-4 text-right">
                  <a href="/staff/pos" class="inline-flex items-center min-h-[40px] px-4 py-2 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-md rounded whitespace-nowrap" data-design-text-token="label-md">Start POS Sale</a>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

    </main>
  </div>
PAGE;
