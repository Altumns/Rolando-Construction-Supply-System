<?php
$pageTitle = 'Categories — Rolando Construction Supply';
$bodyClass = 'bg-background text-on-surface font-body min-h-[1024px] flex';
echo <<<'PAGE'
<!-- RCS:OWNER_SIDEBAR -->
<div class="flex-1 flex flex-col min-w-0">
  <header class="bg-surface border-b border-border px-8 py-4 flex flex-wrap items-center justify-between gap-4">
    <div>
      <h1 class="font-headline text-headline-lg text-on-surface">Categories</h1>
      <p class="font-body text-body-md text-on-surface-muted">Organize products and control which categories are available.</p>
    </div>
    <a href="/owner/products" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 bg-surface hover:bg-primary-tint text-primary border border-primary font-label text-label-lg rounded whitespace-nowrap">
      <span class="material-symbols-outlined text-title-lg" aria-hidden="true">inventory_2</span>Products
    </a>
  </header>
  <main class="p-8 w-full flex flex-col gap-gutter-lg">
    <div class="category-page-grid gap-gutter-lg items-stretch">
      <section class="bg-surface border border-border rounded-md p-6 flex flex-col gap-5 min-w-0">
        <div class="flex flex-col gap-1 pb-4 border-b border-border">
          <h2 class="font-headline text-headline-md text-on-surface"><!-- RCS:CATEGORY_FORM_TITLE --></h2>
          <p class="font-body text-body-md text-on-surface-muted">Categories with products are retained; deactivate them to hide them from new product forms.</p>
        </div>
        <form action="/owner/categories" method="post" class="flex flex-col gap-5" data-backend-form>
          <input type="hidden" name="action" value="save_category">
          <input type="hidden" name="category_id" value="<!-- RCS:CATEGORY_ID -->">
          <label class="flex flex-col gap-1.5">
            <span class="font-label text-label-md text-on-surface">Category Name</span>
            <input type="text" name="name" required maxlength="100" value="<!-- RCS:CATEGORY_NAME -->" class="min-h-[44px] w-full px-3.5 py-2.5 bg-surface border border-border-strong rounded text-body-md text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none">
          </label>
          <label class="flex flex-col gap-1.5">
            <span class="font-label text-label-md text-on-surface">Description (Optional)</span>
            <textarea name="description" rows="4" maxlength="500" class="w-full px-3.5 py-2.5 bg-surface border border-border-strong rounded text-body-md text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"><!-- RCS:CATEGORY_DESCRIPTION --></textarea>
          </label>
          <div class="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-border">
            <a href="/owner/categories" class="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 bg-surface hover:bg-surface-subtle text-on-surface border border-border-strong font-label text-label-lg rounded">Cancel</a>
            <button type="submit" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded">
              <span class="material-symbols-outlined text-title-lg" aria-hidden="true">save</span><!-- RCS:CATEGORY_SUBMIT_LABEL -->
            </button>
          </div>
        </form>
      </section>

      <section class="flex flex-col gap-4 min-w-0 w-full">
        <form action="/owner/categories" method="get" data-filter-form class="bg-surface border border-border rounded-md p-4 flex flex-wrap items-center gap-3">
          <label class="relative flex items-center flex-1 min-w-[240px]">
            <span class="material-symbols-outlined text-title-lg text-on-surface-muted absolute left-3 pointer-events-none" aria-hidden="true">search</span>
            <input type="search" name="q" value="<!-- RCS:CATEGORY_SEARCH -->" placeholder="Search categories..." class="min-h-[44px] w-full pl-10 pr-3 py-2 bg-background border border-border-strong rounded text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none">
          </label>
          <button type="submit" class="inline-flex items-center justify-center min-h-[44px] px-4 py-2 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-md rounded">Search</button>
        </form>
        <div data-component-id="table-standard" data-component-type="table" data-component-variant="standard" class="bg-surface border border-border rounded-md overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead class="bg-surface-subtle border-b border-border">
              <tr>
                <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md w-48">Category</th>
                <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md min-w-0">Description</th>
                <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap w-28">Products</th>
                <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md whitespace-nowrap w-32">Status</th>
                <th scope="col" class="px-5 py-3.5 text-on-surface font-label text-label-md text-right whitespace-nowrap w-32">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border"><!-- RCS:CATEGORY_ROWS --></tbody>
          </table>
        </div>
      </section>
    </div>
  </main>
</div>
PAGE;
