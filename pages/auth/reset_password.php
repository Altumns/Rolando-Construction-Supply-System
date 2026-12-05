<?php
$pageTitle = 'Reset Password — Rolando Construction Supply';
$bodyClass = 'bg-background text-on-surface font-body min-h-[1024px] flex flex-col';
echo <<<'PAGE'
<!-- RCS:AUTH_TOPBAR --><!-- Centered Auth Workspace -->
  <main class="flex-1 flex flex-col items-center justify-center px-6 py-12">
    <div class="w-full max-w-md flex flex-col gap-6">

      <!-- Reset Password Card -->
      <section aria-labelledby="reset-heading" class="bg-surface border border-border rounded-md p-8 flex flex-col gap-6">
        <header class="flex flex-col items-center text-center gap-3 pb-5 border-b border-border">
          <a href="/shop" class="flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded">
            <img src="/assets/images/rcs-logo.jpg" alt="Rolando Construction Supply Logo" class="w-12 h-12 object-contain rounded border border-border bg-surface p-0.5">
            <div class="flex flex-col text-left">
              <span class="font-headline text-title-lg text-primary" data-design-text-token="title-lg">ROLANDO</span>
              <span class="font-label text-label-sm text-on-surface-muted" data-design-text-token="label-sm">CONSTRUCTION SUPPLY</span>
            </div>
          </a>
          <div class="flex flex-col gap-1 pt-2">
            <h1 id="reset-heading" class="font-headline text-headline-lg text-on-surface" data-design-text-token="headline-lg">Create a New Password</h1>
            <p class="font-body text-body-md text-on-surface-muted text-pretty" data-design-text-token="body-md">
              Password reset links are not active yet. Contact the Store Owner for help.
            </p>
          </div>
        </header>

        <form action="/reset-password" method="post" class="flex flex-col gap-5">
          <div class="flex flex-col gap-1.5 w-full">
            <label for="new-password" class="font-label text-label-md text-on-surface" data-design-text-token="label-md">New Password</label>
            <div class="relative flex items-center">
              <input id="new-password" type="password" name="new_password" autocomplete="new-password" placeholder="At least 8 characters" class="min-h-[44px] w-full pl-3.5 pr-20 py-2.5 bg-surface border border-border-strong rounded text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none">
              <button type="button" id="toggle-new-password" aria-label="Show new password" class="absolute right-2 inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded text-primary hover:bg-primary-tint font-label text-label-md transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                <span class="material-symbols-outlined text-title-md" aria-hidden="true">visibility</span>
                <span data-design-text-token="label-md">Show</span>
              </button>
            </div>
          </div>

          <label data-component-id="input-field-text" data-component-type="input-field" data-component-variant="text" class="flex flex-col gap-1.5 w-full">
            <span class="font-label text-label-md text-on-surface" data-design-text-token="label-md">Confirm New Password</span>
            <input type="password" name="confirm_password" autocomplete="new-password" placeholder="Re-enter your new password" class="min-h-[44px] w-full px-3.5 py-2.5 bg-surface border border-border-strong rounded text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none">
          </label>

          <!-- Plain-Language Password Checklist -->
          <div class="p-4 rounded bg-surface-subtle border border-border flex flex-col gap-2">
            <span class="font-label text-label-md text-on-surface" data-design-text-token="label-md">Password Requirements</span>
            <ul class="flex flex-col gap-1.5">
              <li class="flex items-center gap-2 font-body text-body-md text-on-surface">
                <span class="material-symbols-outlined text-title-md text-success" aria-hidden="true">check_circle</span>
                <span data-design-text-token="body-md">At least 8 characters long</span>
              </li>
              <li class="flex items-center gap-2 font-body text-body-md text-on-surface">
                <span class="material-symbols-outlined text-title-md text-success" aria-hidden="true">check_circle</span>
                <span data-design-text-token="body-md">Includes at least one number</span>
              </li>
            </ul>
          </div>

          <button data-component-id="button-with-icon" data-component-type="button" data-component-variant="with-icon" type="submit" class="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 whitespace-nowrap">
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">lock_reset</span>
            <span data-design-text-token="label-lg">Save New Password</span>
          </button>
        </form>

        <footer class="pt-4 border-t border-border flex items-center justify-center">
          <a href="/login" class="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 font-label text-label-lg text-primary hover:underline">
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">arrow_back</span>
            <span data-design-text-token="label-lg">Back to Sign In</span>
          </a>
        </footer>
      </section>

    </div>
  </main>

  <!-- RCS:AUTH_FOOTER -->

  <script>
    (function () {
      var btn = document.getElementById('toggle-new-password');
      var input = document.getElementById('new-password');
      if (!btn || !input) return;
      btn.addEventListener('click', function () {
        var isHidden = input.type === 'password';
        input.type = isHidden ? 'text' : 'password';
        btn.setAttribute('aria-label', isHidden ? 'Hide new password' : 'Show new password');
        var spans = btn.querySelectorAll('span');
        if (spans[0]) spans[0].textContent = isHidden ? 'visibility_off' : 'visibility';
        if (spans[1]) spans[1].textContent = isHidden ? 'Hide' : 'Show';
      });
    })();
  </script>
PAGE;
