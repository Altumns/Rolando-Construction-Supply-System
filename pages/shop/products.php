<?php
$pageTitle = 'All Products — Rolando Construction Supply';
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

    <!-- Page Title & Sort Bar -->
    <div class="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-border">
      <div>
        <h1 class="font-headline text-headline-lg text-on-surface" data-design-text-token="headline-lg">All Construction Supplies</h1>
        <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">Showing 6 of 248 items ready for pickup or delivery</p>
      </div>
      <div class="flex items-center gap-3">
        <label for="sort-select" class="font-label text-label-md text-on-surface whitespace-nowrap" data-design-text-token="label-md">Sort by:</label>
        <select id="sort-select" class="min-h-[44px] px-3.5 py-2 bg-surface border border-border-strong rounded text-body-md text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none">
          <option>Most Popular</option>
          <option>Price: Low to High</option>
          <option>Price: High to Low</option>
          <option>Name: A to Z</option>
        </select>
      </div>
    </div>

    <!-- Filter Sidebar + Product Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">

      <!-- Simple Checkbox Filter Panel -->
      <aside aria-label="Filter Products" class="lg:col-span-3 bg-surface border border-border rounded-md p-5 flex flex-col gap-6">
        <div class="flex items-center justify-between gap-2 pb-3 border-b border-border">
          <h2 class="font-headline text-title-lg text-on-surface" data-design-text-token="title-lg">Filter Supplies</h2>
          <a href="/shop/products" class="font-label text-label-md text-primary hover:underline" data-design-text-token="label-md">Reset</a>
        </div>

        <fieldset class="flex flex-col gap-2.5">
          <legend class="font-label text-label-md text-on-surface mb-1" data-design-text-token="label-md">Category</legend>
          <label class="flex items-center gap-3 min-h-[36px] cursor-pointer">
            <input type="checkbox" checked class="w-5 h-5 rounded border-border-strong text-primary focus:ring-primary">
            <span class="font-body text-body-md text-on-surface" data-design-text-token="body-md">Hollow Blocks &amp; Masonry</span>
          </label>
          <label class="flex items-center gap-3 min-h-[36px] cursor-pointer">
            <input type="checkbox" checked class="w-5 h-5 rounded border-border-strong text-primary focus:ring-primary">
            <span class="font-body text-body-md text-on-surface" data-design-text-token="body-md">Cement, Sand &amp; Gravel</span>
          </label>
          <label class="flex items-center gap-3 min-h-[36px] cursor-pointer">
            <input type="checkbox" checked class="w-5 h-5 rounded border-border-strong text-primary focus:ring-primary">
            <span class="font-body text-body-md text-on-surface" data-design-text-token="body-md">Power &amp; Hand Tools</span>
          </label>
          <label class="flex items-center gap-3 min-h-[36px] cursor-pointer">
            <input type="checkbox" checked class="w-5 h-5 rounded border-border-strong text-primary focus:ring-primary">
            <span class="font-body text-body-md text-on-surface" data-design-text-token="body-md">Steel Bars &amp; Rebar</span>
          </label>
          <label class="flex items-center gap-3 min-h-[36px] cursor-pointer">
            <input type="checkbox" checked class="w-5 h-5 rounded border-border-strong text-primary focus:ring-primary">
            <span class="font-body text-body-md text-on-surface" data-design-text-token="body-md">Plumbing &amp; PVC Pipes</span>
          </label>
        </fieldset>

        <fieldset class="flex flex-col gap-2.5 pt-4 border-t border-border">
          <legend class="font-label text-label-md text-on-surface mb-1" data-design-text-token="label-md">Availability</legend>
          <label class="flex items-center gap-3 min-h-[36px] cursor-pointer">
            <input type="checkbox" checked class="w-5 h-5 rounded border-border-strong text-primary focus:ring-primary">
            <span class="font-body text-body-md text-on-surface" data-design-text-token="body-md">In Stock Ready Today</span>
          </label>
          <label class="flex items-center gap-3 min-h-[36px] cursor-pointer">
            <input type="checkbox" class="w-5 h-5 rounded border-border-strong text-primary focus:ring-primary">
            <span class="font-body text-body-md text-on-surface" data-design-text-token="body-md">Truck Delivery Eligible</span>
          </label>
        </fieldset>
      </aside>

      <!-- Product Grid -->
      <div class="lg:col-span-9 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-md items-stretch">
        <!-- Product 1 -->
        <article data-component-id="card-action" data-component-type="card" data-component-variant="action" class="bg-surface border border-border rounded-md p-5 flex flex-col justify-between gap-4 h-full">
          <div class="flex flex-col gap-3">
            <a href="/shop/product?id=CHB-04" class="block bg-surface-subtle rounded overflow-hidden border border-border">
              <div class="w-full h-44 object-cover product-art product-art--blocks" role="img" aria-label="4 inch Concrete Hollow Block"><span class="material-symbols-outlined" aria-hidden="true">view_module</span></div>
            </a>
            <header class="flex flex-col gap-1">
              <span class="font-label text-label-sm text-primary" data-design-text-token="label-sm">MASONRY</span>
              <a href="/shop/product?id=CHB-04" class="hover:text-primary">
                <h2 class="font-headline text-title-lg text-on-surface" data-design-text-token="title-lg">4&#34; Concrete Hollow Block</h2>
              </a>
              <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">Standard 4x8x16 • Per piece</p>
            </header>
          </div>
          <div class="flex flex-col gap-3">
            <div class="flex items-baseline justify-between gap-2">
              <p class="font-headline text-headline-md text-on-surface tabular-nums" data-design-text-token="headline-md">₱18.50</p>
              <span class="font-label text-label-sm text-on-success-container bg-success-container px-2.5 py-1 rounded-full whitespace-nowrap" data-design-text-token="label-sm">2,450 pcs</span>
            </div>
            <footer class="pt-3 border-t border-border">
              <button data-component-id="button-with-icon" data-component-type="button" data-component-variant="with-icon" type="button" class="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded transition-colors duration-state-change whitespace-nowrap">
                <span class="material-symbols-outlined text-title-lg" aria-hidden="true">add_shopping_cart</span>
                <span data-design-text-token="label-lg">Add to Cart</span>
              </button>
            </footer>
          </div>
        </article>

        <!-- Product 2 -->
        <article data-component-id="card-action" data-component-type="card" data-component-variant="action" class="bg-surface border border-border rounded-md p-5 flex flex-col justify-between gap-4 h-full">
          <div class="flex flex-col gap-3">
            <a href="/shop/product?id=CEM-40" class="block bg-surface-subtle rounded overflow-hidden border border-border">
              <div class="w-full h-44 object-cover product-art product-art--cement" role="img" aria-label="40kg Portland Cement Bag"><span class="material-symbols-outlined" aria-hidden="true">inventory_2</span></div>
            </a>
            <header class="flex flex-col gap-1">
              <span class="font-label text-label-sm text-primary" data-design-text-token="label-sm">CEMENT</span>
              <a href="/shop/product?id=CEM-40" class="hover:text-primary">
                <h2 class="font-headline text-title-lg text-on-surface" data-design-text-token="title-lg">Portland Cement (40kg)</h2>
              </a>
              <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">Structural Type-1 • Per bag</p>
            </header>
          </div>
          <div class="flex flex-col gap-3">
            <div class="flex items-baseline justify-between gap-2">
              <p class="font-headline text-headline-md text-on-surface tabular-nums" data-design-text-token="headline-md">₱245.00</p>
              <span class="font-label text-label-sm text-on-success-container bg-success-container px-2.5 py-1 rounded-full whitespace-nowrap" data-design-text-token="label-sm">185 bags</span>
            </div>
            <footer class="pt-3 border-t border-border">
              <button data-component-id="button-with-icon" data-component-type="button" data-component-variant="with-icon" type="button" class="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded transition-colors duration-state-change whitespace-nowrap">
                <span class="material-symbols-outlined text-title-lg" aria-hidden="true">add_shopping_cart</span>
                <span data-design-text-token="label-lg">Add to Cart</span>
              </button>
            </footer>
          </div>
        </article>

        <!-- Product 3 -->
        <article data-component-id="card-action" data-component-type="card" data-component-variant="action" class="bg-surface border border-border rounded-md p-5 flex flex-col justify-between gap-4 h-full">
          <div class="flex flex-col gap-3">
            <a href="/shop/product?id=DRL-18V" class="block bg-surface-subtle rounded overflow-hidden border border-border">
              <div class="w-full h-44 object-cover product-art product-art--drill" role="img" aria-label="18V Cordless Hammer Drill Kit"><span class="material-symbols-outlined" aria-hidden="true">build</span></div>
            </a>
            <header class="flex flex-col gap-1">
              <span class="font-label text-label-sm text-primary" data-design-text-token="label-sm">POWER TOOLS</span>
              <a href="/shop/product?id=DRL-18V" class="hover:text-primary">
                <h2 class="font-headline text-title-lg text-on-surface" data-design-text-token="title-lg">18V Hammer Drill Kit</h2>
              </a>
              <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">2 batteries &amp; case • Per set</p>
            </header>
          </div>
          <div class="flex flex-col gap-3">
            <div class="flex items-baseline justify-between gap-2">
              <p class="font-headline text-headline-md text-on-surface tabular-nums" data-design-text-token="headline-md">₱4,850.00</p>
              <span class="font-label text-label-sm text-on-accent-container bg-accent-container px-2.5 py-1 rounded-full whitespace-nowrap" data-design-text-token="label-sm">Only 6 left</span>
            </div>
            <footer class="pt-3 border-t border-border">
              <button data-component-id="button-with-icon" data-component-type="button" data-component-variant="with-icon" type="button" class="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded transition-colors duration-state-change whitespace-nowrap">
                <span class="material-symbols-outlined text-title-lg" aria-hidden="true">add_shopping_cart</span>
                <span data-design-text-token="label-lg">Add to Cart</span>
              </button>
            </footer>
          </div>
        </article>

        <!-- Product 4 -->
        <article data-component-id="card-action" data-component-type="card" data-component-variant="action" class="bg-surface border border-border rounded-md p-5 flex flex-col justify-between gap-4 h-full">
          <div class="flex flex-col gap-3">
            <a href="/shop/product?id=REB-12" class="block bg-surface-subtle rounded overflow-hidden border border-border">
              <div class="w-full h-44 object-cover product-art product-art--rebar" role="img" aria-label="12mm Deformed Steel Bar"><span class="material-symbols-outlined" aria-hidden="true">view_stream</span></div>
            </a>
            <header class="flex flex-col gap-1">
              <span class="font-label text-label-sm text-primary" data-design-text-token="label-sm">STEEL &amp; REBAR</span>
              <a href="/shop/product?id=REB-12" class="hover:text-primary">
                <h2 class="font-headline text-title-lg text-on-surface" data-design-text-token="title-lg">12mm Steel Rebar (6m)</h2>
              </a>
              <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">Grade 40 bar • Per length</p>
            </header>
          </div>
          <div class="flex flex-col gap-3">
            <div class="flex items-baseline justify-between gap-2">
              <p class="font-headline text-headline-md text-on-surface tabular-nums" data-design-text-token="headline-md">₱265.00</p>
              <span class="font-label text-label-sm text-on-success-container bg-success-container px-2.5 py-1 rounded-full whitespace-nowrap" data-design-text-token="label-sm">340 lengths</span>
            </div>
            <footer class="pt-3 border-t border-border">
              <button data-component-id="button-with-icon" data-component-type="button" data-component-variant="with-icon" type="button" class="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded transition-colors duration-state-change whitespace-nowrap">
                <span class="material-symbols-outlined text-title-lg" aria-hidden="true">add_shopping_cart</span>
                <span data-design-text-token="label-lg">Add to Cart</span>
              </button>
            </footer>
          </div>
        </article>

        <!-- Product 5 -->
        <article data-component-id="card-action" data-component-type="card" data-component-variant="action" class="bg-surface border border-border rounded-md p-5 flex flex-col justify-between gap-4 h-full">
          <div class="flex flex-col gap-3">
            <a href="/shop/product?id=HAM-16" class="block bg-surface-subtle rounded overflow-hidden border border-border">
              <div class="w-full h-44 object-cover product-art product-art--rebar" role="img" aria-label="16oz Forged Steel Claw Hammer"><span class="material-symbols-outlined" aria-hidden="true">view_stream</span></div>
            </a>
            <header class="flex flex-col gap-1">
              <span class="font-label text-label-sm text-primary" data-design-text-token="label-sm">HAND TOOLS</span>
              <a href="/shop/product?id=HAM-16" class="hover:text-primary">
                <h2 class="font-headline text-title-lg text-on-surface" data-design-text-token="title-lg">16oz Steel Claw Hammer</h2>
              </a>
              <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">Non-slip blue grip • Per piece</p>
            </header>
          </div>
          <div class="flex flex-col gap-3">
            <div class="flex items-baseline justify-between gap-2">
              <p class="font-headline text-headline-md text-on-surface tabular-nums" data-design-text-token="headline-md">₱320.00</p>
              <span class="font-label text-label-sm text-on-success-container bg-success-container px-2.5 py-1 rounded-full whitespace-nowrap" data-design-text-token="label-sm">48 pcs</span>
            </div>
            <footer class="pt-3 border-t border-border">
              <button data-component-id="button-with-icon" data-component-type="button" data-component-variant="with-icon" type="button" class="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded transition-colors duration-state-change whitespace-nowrap">
                <span class="material-symbols-outlined text-title-lg" aria-hidden="true">add_shopping_cart</span>
                <span data-design-text-token="label-lg">Add to Cart</span>
              </button>
            </footer>
          </div>
        </article>

        <!-- Product 6 -->
        <article data-component-id="card-action" data-component-type="card" data-component-variant="action" class="bg-surface border border-border rounded-md p-5 flex flex-col justify-between gap-4 h-full">
          <div class="flex flex-col gap-3">
            <a href="/shop/product?id=PVC-2IN" class="block bg-surface-subtle rounded overflow-hidden border border-border">
              <div class="w-full h-44 object-cover product-art product-art--pipe" role="img" aria-label="2 inch Schedule 40 PVC Pipe"><span class="material-symbols-outlined" aria-hidden="true">plumbing</span></div>
            </a>
            <header class="flex flex-col gap-1">
              <span class="font-label text-label-sm text-primary" data-design-text-token="label-sm">PLUMBING</span>
              <a href="/shop/product?id=PVC-2IN" class="hover:text-primary">
                <h2 class="font-headline text-title-lg text-on-surface" data-design-text-token="title-lg">2&#34; PVC Pipe (3m)</h2>
              </a>
              <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">Schedule 40 • Per length</p>
            </header>
          </div>
          <div class="flex flex-col gap-3">
            <div class="flex items-baseline justify-between gap-2">
              <p class="font-headline text-headline-md text-on-surface tabular-nums" data-design-text-token="headline-md">₱290.00</p>
              <span class="font-label text-label-sm text-on-success-container bg-success-container px-2.5 py-1 rounded-full whitespace-nowrap" data-design-text-token="label-sm">95 lengths</span>
            </div>
            <footer class="pt-3 border-t border-border">
              <button data-component-id="button-with-icon" data-component-type="button" data-component-variant="with-icon" type="button" class="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded transition-colors duration-state-change whitespace-nowrap">
                <span class="material-symbols-outlined text-title-lg" aria-hidden="true">add_shopping_cart</span>
                <span data-design-text-token="label-lg">Add to Cart</span>
              </button>
            </footer>
          </div>
        </article>
      </div>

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
