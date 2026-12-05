<?php
$pageTitle = 'Product — Rolando Construction Supply';
$bodyClass = 'bg-background text-on-surface font-body min-h-[1024px] flex';
echo <<<'PAGE'
<!-- RCS:OWNER_SIDEBAR -->
<div class="flex-1 flex flex-col min-w-0">
  <header class="bg-surface border-b border-border px-8 py-4 flex flex-wrap items-center justify-between gap-4">
    <div>
      <h1 class="font-headline text-headline-lg text-on-surface"><!-- RCS:PRODUCT_FORM_TITLE --></h1>
      <p class="font-body text-body-md text-on-surface-muted">Maintain product details and reorder levels. Stock is changed only through stock movement forms.</p>
    </div>
    <a href="/owner/products" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 bg-surface hover:bg-primary-tint text-primary border border-primary font-label text-label-lg rounded whitespace-nowrap">
      <span class="material-symbols-outlined text-title-lg" aria-hidden="true">arrow_back</span>Back to Products
    </a>
  </header>
  <main class="p-8 max-w-4xl w-full flex flex-col gap-gutter-lg">
    <form action="/owner/products/save" method="post" class="bg-surface border border-border rounded-md p-6 flex flex-col gap-6" data-backend-form>
      <input type="hidden" name="product_id" value="<!-- RCS:PRODUCT_ID -->">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <label class="flex flex-col gap-1.5">
          <span class="font-label text-label-md text-on-surface">Product Name</span>
          <input type="text" name="name" required maxlength="180" value="<!-- RCS:PRODUCT_NAME -->" class="min-h-[44px] w-full px-3.5 py-2.5 bg-surface border border-border-strong rounded text-body-md text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none">
        </label>
        <label class="flex flex-col gap-1.5">
          <span class="font-label text-label-md text-on-surface">SKU</span>
          <input type="text" name="sku" required maxlength="64" value="<!-- RCS:PRODUCT_SKU -->" class="min-h-[44px] w-full px-3.5 py-2.5 bg-surface border border-border-strong rounded font-mono text-mono-md text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none">
        </label>
        <label class="flex flex-col gap-1.5">
          <span class="font-label text-label-md text-on-surface">Category</span>
          <select name="category_id" required class="min-h-[44px] w-full px-3.5 py-2.5 bg-surface border border-border-strong rounded text-body-md text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"><!-- RCS:CATEGORY_OPTIONS --></select>
        </label>
        <label class="flex flex-col gap-1.5">
          <span class="font-label text-label-md text-on-surface">Unit</span>
          <input type="text" name="unit" required maxlength="40" value="<!-- RCS:PRODUCT_UNIT -->" placeholder="e.g. bags, pcs, lengths" class="min-h-[44px] w-full px-3.5 py-2.5 bg-surface border border-border-strong rounded text-body-md text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none">
        </label>
        <label class="flex flex-col gap-1.5">
          <span class="font-label text-label-md text-on-surface">Cost Price (PHP, VAT-exclusive)</span>
          <input type="number" name="cost_price" min="0" max="99999999999.99" step="0.01" required value="<!-- RCS:PRODUCT_COST_PRICE -->" class="min-h-[44px] w-full px-3.5 py-2.5 bg-surface border border-border-strong rounded font-mono text-mono-md text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none">
        </label>
        <label class="flex flex-col gap-1.5">
          <span class="font-label text-label-md text-on-surface">Selling Price (PHP, VAT-exclusive)</span>
          <input type="number" name="selling_price" min="0" max="99999999999.99" step="0.01" required value="<!-- RCS:PRODUCT_SELLING_PRICE -->" class="min-h-[44px] w-full px-3.5 py-2.5 bg-surface border border-border-strong rounded font-mono text-mono-md text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none">
        </label>
        <label class="flex flex-col gap-1.5">
          <span class="font-label text-label-md text-on-surface">Barcode (Optional)</span>
          <input type="text" name="barcode" maxlength="64" value="<!-- RCS:PRODUCT_BARCODE -->" class="min-h-[44px] w-full px-3.5 py-2.5 bg-surface border border-border-strong rounded font-mono text-mono-md text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none">
        </label>
        <label class="flex flex-col gap-1.5">
          <span class="font-label text-label-md text-on-surface">Low-Stock Reorder Point</span>
          <input type="number" name="reorder_level" min="0" max="2147483647" step="1" required value="<!-- RCS:PRODUCT_REORDER_LEVEL -->" class="min-h-[44px] w-full px-3.5 py-2.5 bg-surface border border-border-strong rounded font-mono text-mono-md text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none">
        </label>
        <label class="flex flex-col gap-1.5 md:col-span-2">
          <span class="font-label text-label-md text-on-surface">Description (Optional)</span>
          <textarea name="description" rows="4" maxlength="60000" class="w-full px-3.5 py-2.5 bg-surface border border-border-strong rounded text-body-md text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"><!-- RCS:PRODUCT_DESCRIPTION --></textarea>
        </label>
      </div>
      <div class="p-4 rounded-md bg-primary-tint border border-primary-container flex items-center justify-between gap-4">
        <div>
          <p class="font-label text-label-md text-on-primary-container">Current Stock</p>
          <p class="font-mono text-mono-md text-on-primary-container tabular-nums"><!-- RCS:PRODUCT_CURRENT_STOCK --></p>
        </div>
        <span class="font-body text-body-sm text-on-primary-container">Edit stock from the Stock In / Out screens.</span>
      </div>
      <div class="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border">
        <div class="flex flex-wrap items-center justify-end gap-3">
          <a href="/owner/products" class="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 bg-surface hover:bg-surface-subtle text-on-surface border border-border-strong font-label text-label-lg rounded">Cancel</a>
          <button type="submit" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded">
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">save</span>Save Product
          </button>
        </div>
      </div>
    </form>
    <div><!-- RCS:PRODUCT_ARCHIVE_ACTION --></div>
  </main>
</div>
PAGE;
