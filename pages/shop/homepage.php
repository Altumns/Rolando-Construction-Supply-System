<?php
$pageTitle = 'Rolando Construction Supply — Shop Homepage';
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

  <main class="flex-1 max-w-7xl w-full mx-auto px-6 py-8 flex flex-col gap-section">

    <!-- Hero Section -->
    <section class="bg-surface border border-border rounded-md overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
      <div class="lg:col-span-7 p-8 lg:p-10 flex flex-col justify-center gap-5">
        <p class="font-label text-label-md text-primary tracking-wide uppercase" data-design-text-token="label-md">
          Same-Day Yard Pickup &amp; Truck Delivery • Mon–Sat 7 AM – 6 PM
        </p>
        <h1 class="font-display text-display-lg text-on-surface text-balance" data-design-text-token="display-lg">
          Building Materials, Steel &amp; Hardware Ready for Your Site
        </h1>
        <p class="font-body text-body-lg text-on-surface-muted max-w-prose text-pretty" data-design-text-token="body-lg">
          Order concrete hollow blocks, cement, steel rebar, and tools online. Pick up at our National Highway yard or book a delivery truck straight to your job site.
        </p>
        <div class="flex flex-wrap items-center gap-3 pt-1">
          <a href="/shop/products" data-component-id="button-with-icon" data-component-type="button" data-component-variant="with-icon" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded transition-colors duration-state-change ease-state-change whitespace-nowrap">
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">storefront</span>
            <span data-design-text-token="label-lg">Browse All Supplies</span>
          </a>
          <a href="/shop/track" data-component-id="button-secondary" data-component-type="button" data-component-variant="secondary" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-surface hover:bg-primary-tint text-primary border border-primary font-label text-label-lg rounded transition-colors duration-state-change ease-state-change whitespace-nowrap">
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">local_shipping</span>
            <span data-design-text-token="label-lg">Track My Delivery</span>
          </a>
        </div>
      </div>
      <div class="lg:col-span-5 min-h-[280px] bg-surface-subtle border-t lg:border-t-0 lg:border-l border-border">
        <div class="w-full h-full object-cover product-art product-art--warehouse" role="img" aria-label="Rolando Construction Supply warehouse stocked with hollow blocks, cement bags, and tools"><span class="material-symbols-outlined" aria-hidden="true">store</span></div>
      </div>
    </section>

    <!-- Department Directory Strip -->
    <section aria-label="Shop by Department" class="flex flex-col gap-4">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <h2 class="font-headline text-headline-md text-on-surface" data-design-text-token="headline-md">Shop by Department</h2>
        <a href="/shop/products" class="inline-flex items-center gap-1 font-label text-label-md text-primary hover:underline">
          <span data-design-text-token="label-md">View All 248 Items</span>
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">arrow_forward</span>
        </a>
      </div>

      <div class="bg-surface border border-border rounded-md grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 divide-y md:divide-y-0 md:divide-x divide-border overflow-hidden">
        <a href="/shop/products?cat=masonry" class="p-4 flex flex-col gap-1 hover:bg-primary-tint transition-colors duration-state-change">
          <span class="material-symbols-outlined text-title-lg text-primary" aria-hidden="true">grid_view</span>
          <span class="font-title text-title-md text-on-surface" data-design-text-token="title-md">Hollow Blocks</span>
          <span class="font-body text-label-md text-on-surface-muted whitespace-nowrap" data-design-text-token="label-md">4&#34;, 5&#34;, 6&#34; CHB</span>
        </a>
        <a href="/shop/products?cat=cement" class="p-4 flex flex-col gap-1 hover:bg-primary-tint transition-colors duration-state-change">
          <span class="material-symbols-outlined text-title-lg text-primary" aria-hidden="true">layers</span>
          <span class="font-title text-title-md text-on-surface" data-design-text-token="title-md">Cement &amp; Sand</span>
          <span class="font-body text-label-md text-on-surface-muted whitespace-nowrap" data-design-text-token="label-md">40kg bags, sand</span>
        </a>
        <a href="/shop/products?cat=tools" class="p-4 flex flex-col gap-1 hover:bg-primary-tint transition-colors duration-state-change">
          <span class="material-symbols-outlined text-title-lg text-primary" aria-hidden="true">construction</span>
          <span class="font-title text-title-md text-on-surface" data-design-text-token="title-md">Power &amp; Hand Tools</span>
          <span class="font-body text-label-md text-on-surface-muted whitespace-nowrap" data-design-text-token="label-md">Drills &amp; hammers</span>
        </a>
        <a href="/shop/products?cat=steel" class="p-4 flex flex-col gap-1 hover:bg-primary-tint transition-colors duration-state-change">
          <span class="material-symbols-outlined text-title-lg text-primary" aria-hidden="true">straighten</span>
          <span class="font-title text-title-md text-on-surface" data-design-text-token="title-md">Steel &amp; Rebar</span>
          <span class="font-body text-label-md text-on-surface-muted whitespace-nowrap" data-design-text-token="label-md">10–16mm bars</span>
        </a>
        <a href="/shop/products?cat=plumbing" class="p-4 flex flex-col gap-1 hover:bg-primary-tint transition-colors duration-state-change">
          <span class="material-symbols-outlined text-title-lg text-primary" aria-hidden="true">plumbing</span>
          <span class="font-title text-title-md text-on-surface" data-design-text-token="title-md">Plumbing &amp; PVC</span>
          <span class="font-body text-label-md text-on-surface-muted whitespace-nowrap" data-design-text-token="label-md">Pipes &amp; valves</span>
        </a>
        <a href="/shop/products?cat=electrical" class="p-4 flex flex-col gap-1 hover:bg-primary-tint transition-colors duration-state-change">
          <span class="material-symbols-outlined text-title-lg text-primary" aria-hidden="true">bolt</span>
          <span class="font-title text-title-md text-on-surface" data-design-text-token="title-md">Electrical</span>
          <span class="font-body text-label-md text-on-surface-muted whitespace-nowrap" data-design-text-token="label-md">Wires &amp; lighting</span>
        </a>
      </div>
    </section>

    <!-- Popular Construction Supplies -->
    <section class="flex flex-col gap-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 class="font-headline text-headline-lg text-on-surface" data-design-text-token="headline-lg">Popular Supplies in Stock</h2>
          <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">Ready for immediate pickup or same-day delivery.</p>
        </div>
        <a href="/shop/products" data-component-id="button-secondary" data-component-type="button" data-component-variant="secondary" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-surface hover:bg-primary-tint text-primary border border-primary font-label text-label-lg rounded transition-colors duration-state-change whitespace-nowrap">
          <span data-design-text-token="label-lg">View Full Catalog</span>
        </a>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
        <!-- Product 1 -->
        <article data-component-id="card-action" data-component-type="card" data-component-variant="action" class="bg-surface border border-border rounded-md p-5 flex flex-col justify-between gap-4 h-full">
          <div class="flex flex-col gap-3">
            <a href="/shop/product?id=CHB-04" class="block bg-surface-subtle rounded overflow-hidden border border-border">
              <div class="w-full h-48 object-cover product-art product-art--blocks" role="img" aria-label="4 inch Concrete Hollow Block"><span class="material-symbols-outlined" aria-hidden="true">view_module</span></div>
            </a>
            <header class="flex flex-col gap-1">
              <span class="font-label text-label-sm text-primary" data-design-text-token="label-sm">MASONRY &amp; BLOCKS</span>
              <a href="/shop/product?id=CHB-04" class="hover:text-primary">
                <h3 class="font-headline text-title-lg text-on-surface" data-design-text-token="title-lg">4&#34; Concrete Hollow Block (CHB)</h3>
              </a>
              <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">Standard 4x8x16 • Sold per piece</p>
            </header>
          </div>
          <div class="flex flex-col gap-3">
            <div class="flex items-baseline justify-between gap-2">
              <p class="font-headline text-headline-md text-on-surface tabular-nums" data-design-text-token="headline-md">₱18.50 <span class="font-body text-body-md text-on-surface-muted">/ pc</span></p>
              <span class="font-label text-label-sm text-on-success-container bg-success-container px-2.5 py-1 rounded-full whitespace-nowrap" data-design-text-token="label-sm">2,450 pcs ready</span>
            </div>
            <footer class="pt-3 border-t border-border flex items-center gap-2">
              <button data-component-id="button-with-icon" data-component-type="button" data-component-variant="with-icon" type="button" class="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded transition-colors duration-state-change whitespace-nowrap">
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
              <div class="w-full h-48 object-cover product-art product-art--cement" role="img" aria-label="40kg Portland Cement Bag"><span class="material-symbols-outlined" aria-hidden="true">inventory_2</span></div>
            </a>
            <header class="flex flex-col gap-1">
              <span class="font-label text-label-sm text-primary" data-design-text-token="label-sm">CEMENT &amp; AGGREGATES</span>
              <a href="/shop/product?id=CEM-40" class="hover:text-primary">
                <h3 class="font-headline text-title-lg text-on-surface" data-design-text-token="title-lg">Portland Type-1 Cement (40kg)</h3>
              </a>
              <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">Heavy-duty structural mix • Per bag</p>
            </header>
          </div>
          <div class="flex flex-col gap-3">
            <div class="flex items-baseline justify-between gap-2">
              <p class="font-headline text-headline-md text-on-surface tabular-nums" data-design-text-token="headline-md">₱245.00 <span class="font-body text-body-md text-on-surface-muted">/ bag</span></p>
              <span class="font-label text-label-sm text-on-success-container bg-success-container px-2.5 py-1 rounded-full whitespace-nowrap" data-design-text-token="label-sm">185 bags ready</span>
            </div>
            <footer class="pt-3 border-t border-border flex items-center gap-2">
              <button data-component-id="button-with-icon" data-component-type="button" data-component-variant="with-icon" type="button" class="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded transition-colors duration-state-change whitespace-nowrap">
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
              <div class="w-full h-48 object-cover product-art product-art--drill" role="img" aria-label="18V Cordless Hammer Drill Kit"><span class="material-symbols-outlined" aria-hidden="true">build</span></div>
            </a>
            <header class="flex flex-col gap-1">
              <span class="font-label text-label-sm text-primary" data-design-text-token="label-sm">POWER TOOLS</span>
              <a href="/shop/product?id=DRL-18V" class="hover:text-primary">
                <h3 class="font-headline text-title-lg text-on-surface" data-design-text-token="title-lg">18V Cordless Hammer Drill Kit</h3>
              </a>
              <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">Includes 2 batteries &amp; carry case</p>
            </header>
          </div>
          <div class="flex flex-col gap-3">
            <div class="flex items-baseline justify-between gap-2">
              <p class="font-headline text-headline-md text-on-surface tabular-nums" data-design-text-token="headline-md">₱4,850.00 <span class="font-body text-body-md text-on-surface-muted">/ set</span></p>
              <span class="font-label text-label-sm text-on-accent-container bg-accent-container px-2.5 py-1 rounded-full whitespace-nowrap" data-design-text-token="label-sm">Only 6 left</span>
            </div>
            <footer class="pt-3 border-t border-border flex items-center gap-2">
              <button data-component-id="button-with-icon" data-component-type="button" data-component-variant="with-icon" type="button" class="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded transition-colors duration-state-change whitespace-nowrap">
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
              <div class="w-full h-48 object-cover product-art product-art--rebar" role="img" aria-label="12mm Deformed Steel Rebar"><span class="material-symbols-outlined" aria-hidden="true">view_stream</span></div>
            </a>
            <header class="flex flex-col gap-1">
              <span class="font-label text-label-sm text-primary" data-design-text-token="label-sm">STEEL &amp; REBAR</span>
              <a href="/shop/product?id=REB-12" class="hover:text-primary">
                <h3 class="font-headline text-title-lg text-on-surface" data-design-text-token="title-lg">12mm Deformed Steel Bar (6m)</h3>
              </a>
              <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">Grade 40 structural rebar • Per length</p>
            </header>
          </div>
          <div class="flex flex-col gap-3">
            <div class="flex items-baseline justify-between gap-2">
              <p class="font-headline text-headline-md text-on-surface tabular-nums" data-design-text-token="headline-md">₱265.00 <span class="font-body text-body-md text-on-surface-muted">/ length</span></p>
              <span class="font-label text-label-sm text-on-success-container bg-success-container px-2.5 py-1 rounded-full whitespace-nowrap" data-design-text-token="label-sm">340 lengths ready</span>
            </div>
            <footer class="pt-3 border-t border-border flex items-center gap-2">
              <button data-component-id="button-with-icon" data-component-type="button" data-component-variant="with-icon" type="button" class="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded transition-colors duration-state-change whitespace-nowrap">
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
              <div class="w-full h-48 object-cover product-art product-art--hammer" role="img" aria-label="16oz Forged Claw Hammer"><span class="material-symbols-outlined" aria-hidden="true">handyman</span></div>
            </a>
            <header class="flex flex-col gap-1">
              <span class="font-label text-label-sm text-primary" data-design-text-token="label-sm">HAND TOOLS</span>
              <a href="/shop/product?id=HAM-16" class="hover:text-primary">
                <h3 class="font-headline text-title-lg text-on-surface" data-design-text-token="title-lg">16oz Forged Steel Claw Hammer</h3>
              </a>
              <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">Non-slip blue grip • Per piece</p>
            </header>
          </div>
          <div class="flex flex-col gap-3">
            <div class="flex items-baseline justify-between gap-2">
              <p class="font-headline text-headline-md text-on-surface tabular-nums" data-design-text-token="headline-md">₱320.00 <span class="font-body text-body-md text-on-surface-muted">/ pc</span></p>
              <span class="font-label text-label-sm text-on-success-container bg-success-container px-2.5 py-1 rounded-full whitespace-nowrap" data-design-text-token="label-sm">48 pcs ready</span>
            </div>
            <footer class="pt-3 border-t border-border flex items-center gap-2">
              <button data-component-id="button-with-icon" data-component-type="button" data-component-variant="with-icon" type="button" class="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded transition-colors duration-state-change whitespace-nowrap">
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
              <div class="w-full h-48 object-cover product-art product-art--pipe" role="img" aria-label="2 inch Schedule 40 PVC Pipe"><span class="material-symbols-outlined" aria-hidden="true">plumbing</span></div>
            </a>
            <header class="flex flex-col gap-1">
              <span class="font-label text-label-sm text-primary" data-design-text-token="label-sm">PLUMBING</span>
              <a href="/shop/product?id=PVC-2IN" class="hover:text-primary">
                <h3 class="font-headline text-title-lg text-on-surface" data-design-text-token="title-lg">2&#34; Schedule 40 PVC Pipe (3m)</h3>
              </a>
              <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">Heavy-duty water &amp; drain pipe • Per length</p>
            </header>
          </div>
          <div class="flex flex-col gap-3">
            <div class="flex items-baseline justify-between gap-2">
              <p class="font-headline text-headline-md text-on-surface tabular-nums" data-design-text-token="headline-md">₱290.00 <span class="font-body text-body-md text-on-surface-muted">/ length</span></p>
              <span class="font-label text-label-sm text-on-success-container bg-success-container px-2.5 py-1 rounded-full whitespace-nowrap" data-design-text-token="label-sm">95 lengths ready</span>
            </div>
            <footer class="pt-3 border-t border-border flex items-center gap-2">
              <button data-component-id="button-with-icon" data-component-type="button" data-component-variant="with-icon" type="button" class="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded transition-colors duration-state-change whitespace-nowrap">
                <span class="material-symbols-outlined text-title-lg" aria-hidden="true">add_shopping_cart</span>
                <span data-design-text-token="label-lg">Add to Cart</span>
              </button>
            </footer>
          </div>
        </article>
      </div>
    </section>

    <!-- Yard Pickup, Delivery & Counter Support Info Bar -->
    <section aria-label="Store Service Information" class="bg-surface border border-border rounded-md grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-border">
      <div class="p-6 flex items-start gap-4">
        <span class="material-symbols-outlined text-headline-md text-primary shrink-0" aria-hidden="true">storefront</span>
        <div>
          <h3 class="font-headline text-title-lg text-on-surface" data-design-text-token="title-lg">Yard Counter Pickup</h3>
          <p class="font-body text-body-md text-on-surface-muted mt-1" data-design-text-token="body-md">418 National Highway • Order online and pick up in 30 minutes.</p>
        </div>
      </div>
      <div class="p-6 flex items-start gap-4">
        <span class="material-symbols-outlined text-headline-md text-primary shrink-0" aria-hidden="true">local_shipping</span>
        <div>
          <h3 class="font-headline text-title-lg text-on-surface" data-design-text-token="title-lg">Same-Day Truck Delivery</h3>
          <p class="font-body text-body-md text-on-surface-muted mt-1" data-design-text-token="body-md">Order before 2:00 PM for same-day site delivery, Mon–Sat.</p>
        </div>
      </div>
      <div class="p-6 flex items-start gap-4">
        <span class="material-symbols-outlined text-headline-md text-primary shrink-0" aria-hidden="true">support_agent</span>
        <div>
          <h3 class="font-headline text-title-lg text-on-surface" data-design-text-token="title-lg">Counter &amp; Bulk Quotes</h3>
          <p class="font-body text-body-md text-on-surface-muted mt-1" data-design-text-token="body-md">Call (02) 8452-9100 • Cash, GCash &amp; Bank Transfer accepted.</p>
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
