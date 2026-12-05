<?php
$pageTitle = 'Forgot Password — Rolando Construction Supply';
$bodyClass = 'bg-background text-on-surface font-body min-h-[1024px] flex flex-col';
echo <<<'PAGE'
<!-- RCS:AUTH_TOPBAR --><!-- Centered Auth Workspace -->
  <main class="flex-1 flex flex-col items-center justify-center px-6 py-12">
    <div class="w-full max-w-md flex flex-col gap-6">

      <!-- Forgot Password Card -->
      <section aria-labelledby="forgot-heading" class="bg-surface border border-border rounded-md p-8 flex flex-col gap-6">
        <header class="flex flex-col items-center text-center gap-3 pb-5 border-b border-border">
          <a href="/shop" class="flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded">
            <img src="/assets/images/rcs-logo.jpg" alt="Rolando Construction Supply Logo" class="w-12 h-12 object-contain rounded border border-border bg-surface p-0.5">
            <div class="flex flex-col text-left">
              <span class="font-headline text-title-lg text-primary" data-design-text-token="title-lg">ROLANDO</span>
              <span class="font-label text-label-sm text-on-surface-muted" data-design-text-token="label-sm">CONSTRUCTION SUPPLY</span>
            </div>
          </a>
          <div class="flex flex-col gap-1 pt-2">
            <h1 id="forgot-heading" class="font-headline text-headline-lg text-on-surface" data-design-text-token="headline-lg">Forgot Your Password?</h1>
            <p class="font-body text-body-md text-on-surface-muted text-pretty" data-design-text-token="body-md">
              Password recovery is not enabled yet. Contact the Store Owner for help.
            </p>
          </div>
        </header>

        <form action="/forgot-password" method="post" class="flex flex-col gap-5">
          <label data-component-id="input-field-text" data-component-type="input-field" data-component-variant="text" class="flex flex-col gap-1.5 w-full">
            <span class="font-label text-label-md text-on-surface" data-design-text-token="label-md">Email Address</span>
            <input type="email" name="email" autocomplete="email" placeholder="e.g. rolando@rolandosupply.ph" class="min-h-[44px] w-full px-3.5 py-2.5 bg-surface border border-border-strong rounded text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none">
            <span class="font-body text-label-md text-on-surface-muted" data-design-text-token="label-md">Use the email registered with your store account.</span>
          </label>

          <button data-component-id="button-with-icon" data-component-type="button" data-component-variant="with-icon" type="submit" class="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 whitespace-nowrap">
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">mail</span>
            <span data-design-text-token="label-lg">Send Password Reset Link</span>
          </button>
        </form>

        <div class="p-4 rounded bg-primary-tint border border-primary-container flex items-start gap-3">
          <span class="material-symbols-outlined text-title-lg text-primary shrink-0" aria-hidden="true">info</span>
          <p class="font-body text-body-md text-on-primary-container" data-design-text-token="body-md">
            Staff password changes are not available yet. Contact the Store Owner for assistance.
          </p>
        </div>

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
PAGE;
