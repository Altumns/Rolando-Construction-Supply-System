<?php
$pageTitle = 'Stock Counts — Rolando Construction Supply';
$bodyClass = 'bg-background text-on-surface font-body min-h-[1024px] flex';
echo <<<'PAGE'
<!-- Owner Persistent Left Sidebar (Shared Shell) -->
  <!-- RCS:OWNER_SIDEBAR -->

  <!-- Main Content Area -->
  <div class="flex-1 flex flex-col min-w-0">

    <!-- Owner Top Header -->
    <header class="bg-surface border-b border-border px-8 py-4 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="font-headline text-headline-lg text-on-surface" data-design-text-token="headline-lg">Stock Counts</h1>
        <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">Count physical items on shelves and review count reports</p>
      </div>
      <div class="flex items-center gap-3">
        <a href="/owner/inventory" data-component-id="button-secondary" data-component-type="button" data-component-variant="secondary" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 bg-surface hover:bg-primary-tint text-primary border border-primary font-label text-label-lg rounded transition-colors duration-state-change whitespace-nowrap">
          <span class="material-symbols-outlined text-title-lg" aria-hidden="true">warehouse</span>
          <span data-design-text-token="label-lg">Inventory Dashboard</span>
        </a>
        <a href="/owner/stock-counts/create" data-component-id="button-with-icon" data-component-type="button" data-component-variant="with-icon" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded transition-colors duration-state-change whitespace-nowrap">
          <span class="material-symbols-outlined text-title-lg" aria-hidden="true">add_circle</span>
          <span data-design-text-token="label-lg">New Stock Count</span>
        </a>
      </div>
    </header>

    <main class="p-8 max-w-7xl w-full flex flex-col gap-gutter-lg">

      <div data-component-id="table-standard" data-component-type="table" data-component-variant="standard" class="bg-surface border border-border rounded-md overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead class="bg-surface-subtle border-b border-border">
            <tr>
              <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap"><span data-design-text-token="label-md">Count #</span></th>
              <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap"><span data-design-text-token="label-md">Area / Category</span></th>
              <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap"><span data-design-text-token="label-md">Date</span></th>
              <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap"><span data-design-text-token="label-md">Progress</span></th>
              <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap"><span data-design-text-token="label-md">Status</span></th>
              <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md text-right whitespace-nowrap"><span data-design-text-token="label-md">Action</span></th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            <tr class="hover:bg-primary-tint/50 transition-colors duration-state-change">
              <td class="px-5 py-4 font-mono text-mono-md text-primary whitespace-nowrap"><span data-design-text-token="mono-md">#CNT-2026-12</span></td>
              <td class="px-5 py-4 font-title text-title-md text-on-surface whitespace-nowrap"><span data-design-text-token="title-md">Masonry &amp; Cement Yard</span></td>
              <td class="px-5 py-4 font-body text-body-md text-on-surface-muted whitespace-nowrap"><span data-design-text-token="body-md">Dec 2, 2026</span></td>
              <td class="px-5 py-4 font-mono text-mono-md text-on-surface tabular-nums whitespace-nowrap"><span data-design-text-token="mono-md">18 / 24 items</span></td>
              <td class="px-5 py-4">
                <span class="inline-flex items-center px-2.5 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm whitespace-nowrap" data-design-text-token="label-sm">In Progress</span>
              </td>
              <td class="px-5 py-4 text-right">
                <a href="/owner/stock-counts/perform" class="inline-flex items-center min-h-[40px] px-4 py-2 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-md rounded whitespace-nowrap" data-design-text-token="label-md">Continue Count</a>
              </td>
            </tr>
            <tr class="hover:bg-primary-tint/50 transition-colors duration-state-change">
              <td class="px-5 py-4 font-mono text-mono-md text-primary whitespace-nowrap"><span data-design-text-token="mono-md">#CNT-2026-11</span></td>
              <td class="px-5 py-4 font-title text-title-md text-on-surface whitespace-nowrap"><span data-design-text-token="title-md">Power &amp; Hand Tools Aisle</span></td>
              <td class="px-5 py-4 font-body text-body-md text-on-surface-muted whitespace-nowrap"><span data-design-text-token="body-md">Nov 28, 2026</span></td>
              <td class="px-5 py-4 font-mono text-mono-md text-on-surface tabular-nums whitespace-nowrap"><span data-design-text-token="mono-md">42 / 42 items</span></td>
              <td class="px-5 py-4">
                <span class="inline-flex items-center px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm whitespace-nowrap" data-design-text-token="label-sm">Completed</span>
              </td>
              <td class="px-5 py-4 text-right">
                <a href="/owner/stock-counts/report" class="inline-flex items-center min-h-[40px] px-4 py-2 bg-surface hover:bg-primary-tint text-primary border border-primary font-label text-label-md rounded whitespace-nowrap" data-design-text-token="label-md">View Report</a>
              </td>
            </tr>
            <tr class="hover:bg-primary-tint/50 transition-colors duration-state-change">
              <td class="px-5 py-4 font-mono text-mono-md text-primary whitespace-nowrap"><span data-design-text-token="mono-md">#CNT-2026-10</span></td>
              <td class="px-5 py-4 font-title text-title-md text-on-surface whitespace-nowrap"><span data-design-text-token="title-md">Steel &amp; Plumbing Rack</span></td>
              <td class="px-5 py-4 font-body text-body-md text-on-surface-muted whitespace-nowrap"><span data-design-text-token="body-md">Nov 15, 2026</span></td>
              <td class="px-5 py-4 font-mono text-mono-md text-on-surface tabular-nums whitespace-nowrap"><span data-design-text-token="mono-md">36 / 36 items</span></td>
              <td class="px-5 py-4">
                <span class="inline-flex items-center px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm whitespace-nowrap" data-design-text-token="label-sm">Completed</span>
              </td>
              <td class="px-5 py-4 text-right">
                <a href="/owner/stock-counts/report" class="inline-flex items-center min-h-[40px] px-4 py-2 bg-surface hover:bg-primary-tint text-primary border border-primary font-label text-label-md rounded whitespace-nowrap" data-design-text-token="label-md">View Report</a>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

    </main>
  </div>
PAGE;
