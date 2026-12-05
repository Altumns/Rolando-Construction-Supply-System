<?php
$pageTitle = 'Sign In — Rolando Construction Supply';
$bodyClass = 'bg-background text-on-surface font-body min-h-[1024px] flex flex-col';
echo <<<'PAGE'
<!-- RCS:AUTH_TOPBAR --><!-- Centered Auth Workspace -->
  <main class="flex-1 flex flex-col items-center justify-center px-6 py-12">
    <div class="w-full max-w-md flex flex-col gap-6">

      <!-- Auth Card -->
      <section aria-labelledby="login-heading" class="bg-surface border border-border rounded-md p-8 flex flex-col gap-6">
        <header class="flex flex-col items-center text-center gap-3 pb-5 border-b border-border">
          <a href="/shop" class="flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded">
            <img src="/assets/images/rcs-logo.jpg" alt="Rolando Construction Supply Logo" class="w-12 h-12 object-contain rounded border border-border bg-surface p-0.5">
            <div class="flex flex-col text-left">
              <span class="font-headline text-title-lg text-primary" data-design-text-token="title-lg">ROLANDO</span>
              <span class="font-label text-label-sm text-on-surface-muted" data-design-text-token="label-sm">CONSTRUCTION SUPPLY</span>
            </div>
          </a>
          <div class="flex flex-col gap-1 pt-2">
            <h1 id="login-heading" class="font-headline text-headline-lg text-on-surface" data-design-text-token="headline-lg">Sign In to Your Account</h1>
            <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">For store staff and registered customers.</p>
          </div>
        </header>

        <div id="login-error-slot"><!-- RCS:LOGIN_ERROR --></div>
        <form action="/login" method="post" class="flex flex-col gap-5" data-auth-form>
          <!-- RCS:LOGIN_CSRF -->
          <label data-component-id="input-field-text" data-component-type="input-field" data-component-variant="text" class="flex flex-col gap-1.5 w-full">
            <span class="font-label text-label-md text-on-surface" data-design-text-token="label-md">Email Address or Username</span>
            <input type="text" name="username" autocomplete="username" placeholder="e.g. rolando@rolandosupply.ph" class="min-h-[44px] w-full px-3.5 py-2.5 bg-surface border border-border-strong rounded text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none">
          </label>

          <div class="flex flex-col gap-1.5 w-full">
            <div class="flex items-center justify-between gap-2">
              <label for="login-password" class="font-label text-label-md text-on-surface" data-design-text-token="label-md">Password</label>
              <a href="/forgot-password" class="font-label text-label-md text-primary hover:underline" data-design-text-token="label-md">Forgot Password?</a>
            </div>
            <div class="relative flex items-center">
              <input id="login-password" type="password" name="password" autocomplete="current-password" placeholder="Enter your password" class="min-h-[44px] w-full pl-3.5 pr-20 py-2.5 bg-surface border border-border-strong rounded text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none">
              <button type="button" id="toggle-password" aria-label="Show password" class="absolute right-2 inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded text-primary hover:bg-primary-tint font-label text-label-md transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                <span class="material-symbols-outlined text-title-md" aria-hidden="true">visibility</span>
                <span data-design-text-token="label-md">Show</span>
              </button>
            </div>
          </div>

          <label class="flex items-center gap-3 min-h-[36px] cursor-pointer">
            <input type="checkbox" checked class="w-5 h-5 rounded border-border-strong text-primary focus:ring-primary">
            <span class="font-body text-body-md text-on-surface" data-design-text-token="body-md">Keep me signed in on this computer</span>
          </label>

          <button data-component-id="button-with-icon" data-component-type="button" data-component-variant="with-icon" type="submit" class="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 whitespace-nowrap">
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">login</span>
            <span data-design-text-token="label-lg">Sign In</span>
          </button>
        </form>

        <footer class="pt-5 border-t border-border flex flex-col gap-3 text-center">
          <p class="font-body text-body-md text-on-surface-muted" data-design-text-token="body-md">
            Just checking a delivery? No account needed.
          </p>
          <a href="/shop/track" data-component-id="button-secondary" data-component-type="button" data-component-variant="secondary" class="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-surface hover:bg-primary-tint text-primary border border-primary font-label text-label-lg rounded transition-colors duration-state-change ease-state-change whitespace-nowrap">
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">local_shipping</span>
            <span data-design-text-token="label-lg">Track Order Status</span>
          </a>
        </footer>
      </section>

    </div>
  </main>

  <!-- RCS:AUTH_FOOTER -->

  <script>
    (function () {
      var btn = document.getElementById('toggle-password');
      var input = document.getElementById('login-password');
      if (!btn || !input) return;
      btn.addEventListener('click', function () {
        var isHidden = input.type === 'password';
        input.type = isHidden ? 'text' : 'password';
        btn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
        var spans = btn.querySelectorAll('span');
        if (spans[0]) spans[0].textContent = isHidden ? 'visibility_off' : 'visibility';
        if (spans[1]) spans[1].textContent = isHidden ? 'Hide' : 'Show';
      });
    })();
  </script>
PAGE;
