<header class="bg-surface border-b border-border sticky top-0 z-30">
    <div class="max-w-7xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4">
      <!-- Brand Logo -->
      <a href="/shop" class="flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded">
        <img src="/assets/images/rcs-logo-no-text.jpg" alt="Rolando Construction Supply Logo" class="w-12 h-12 object-contain rounded border border-border bg-surface p-0.5">
        <div class="flex flex-col">
          <span class="font-headline text-title-lg text-primary" data-design-text-token="title-lg">ROLANDO</span>
          <span class="font-label text-label-sm text-on-surface-muted" data-design-text-token="label-sm">CONSTRUCTION SUPPLY</span>
        </div>
      </a>

      <!-- Large Easy-to-Use Search Bar -->
      <form action="/shop/products" method="get" class="flex-1 max-w-xl flex items-center gap-2">
        <label for="shop-search" class="sr-only">Search supplies</label>
        <div class="relative flex-1 flex items-center">
          <span class="material-symbols-outlined text-title-lg text-on-surface-muted absolute left-3.5 pointer-events-none" aria-hidden="true">search</span>
          <input id="shop-search" type="search" placeholder="Search hollow blocks, cement, hammer, pipes..." class="min-h-[44px] w-full pl-11 pr-4 py-2.5 bg-background border border-border-strong rounded text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none">
        </div>
        <button data-component-id="button-primary" data-component-type="button" data-component-variant="primary" type="submit" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded transition-colors duration-state-change ease-state-change whitespace-nowrap">
          <span data-design-text-token="label-lg">Search</span>
        </button>
      </form>

      <!-- Cart & Orders Actions -->
      <div class="flex items-center gap-3">
        <a href="/shop/orders" data-component-id="button-secondary" data-component-type="button" data-component-variant="secondary" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-surface hover:bg-primary-tint text-primary border border-primary font-label text-label-lg rounded transition-colors duration-state-change ease-state-change whitespace-nowrap">
          <span class="material-symbols-outlined text-title-lg" aria-hidden="true">receipt_long</span>
          <span data-design-text-token="label-lg">My Orders</span>
        </a>
        <a href="/shop/cart" data-component-id="button-with-icon" data-component-type="button" data-component-variant="with-icon" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded transition-colors duration-state-change ease-state-change whitespace-nowrap">
          <span class="material-symbols-outlined text-title-lg" aria-hidden="true">shopping_cart</span>
          <span data-design-text-token="label-lg">Cart (3)</span>
        </a>
      </div>
    </div>

    <!-- Plain-Language Primary Navigation Bar -->
    <nav aria-label="Customer Shop Navigation" class="bg-surface-subtle border-t border-border">
      <div class="max-w-7xl mx-auto px-6 flex flex-wrap items-center gap-2 py-2">
        <a href="/shop" class="rcs-shop-nav-link inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded font-label text-label-lg whitespace-nowrap" <?= $currentPath === '/shop' ? 'aria-current="page"' : '' ?>>
          <span class="material-symbols-outlined text-title-lg" aria-hidden="true">home</span>
          <span data-design-text-token="label-lg">Home</span>
        </a>
        <a href="/shop/products" class="rcs-shop-nav-link inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded text-on-surface hover:bg-surface hover:text-primary font-label text-label-lg transition-colors duration-state-change whitespace-nowrap" <?= $currentPath === '/shop/products' ? 'aria-current="page"' : '' ?>>
          <span class="material-symbols-outlined text-title-lg" aria-hidden="true">inventory_2</span>
          <span data-design-text-token="label-lg">All Products</span>
        </a>
        <a href="/shop/track" class="rcs-shop-nav-link inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded text-on-surface hover:bg-surface hover:text-primary font-label text-label-lg transition-colors duration-state-change whitespace-nowrap" <?= $currentPath === '/shop/track' ? 'aria-current="page"' : '' ?>>
          <span class="material-symbols-outlined text-title-lg" aria-hidden="true">local_shipping</span>
          <span data-design-text-token="label-lg">Track Order</span>
        </a>
        <a href="/shop/orders" class="rcs-shop-nav-link inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded text-on-surface hover:bg-surface hover:text-primary font-label text-label-lg transition-colors duration-state-change whitespace-nowrap" <?= $currentPath === '/shop/orders' ? 'aria-current="page"' : '' ?>>
          <span class="material-symbols-outlined text-title-lg" aria-hidden="true">history</span>
          <span data-design-text-token="label-lg">Order History</span>
        </a>
      </div>
    </nav>
  </header>