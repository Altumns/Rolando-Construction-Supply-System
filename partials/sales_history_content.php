<?php
$salesResult = $viewData['sales'];
$filterQuery = http_build_query(array_filter([
    'q' => $viewData['search'], 'from' => $viewData['from'], 'to' => $viewData['to'],
], static fn(string $value): bool => $value !== ''));
?>
<div class="flex-1 flex flex-col min-w-0">
  <header class="bg-surface border-b border-border px-8 py-4 flex flex-wrap items-center justify-between gap-4">
    <div><h1 class="font-headline text-headline-lg text-on-surface">Sales History</h1><p class="font-body text-body-md text-on-surface-muted">Completed and voided counter sales</p></div>
    <a href="/staff/pos" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 bg-primary hover:bg-primary-hover text-on-primary font-label text-label-lg rounded"><span class="material-symbols-outlined" aria-hidden="true">point_of_sale</span>Open POS</a>
  </header>
  <main class="p-6 flex-1 flex flex-col gap-5">
    <form action="<?= current_user()['role'] === 'owner' ? '/owner/sales' : '/staff/sales' ?>" method="get" class="bg-surface border border-border rounded-md p-4 flex flex-wrap items-end gap-3">
      <label class="flex flex-col gap-1 flex-1 min-w-[220px]"><span class="font-label text-label-md">Invoice number</span><input name="q" type="search" value="<?= h($viewData['search']) ?>" placeholder="Search POS invoice" class="min-h-[44px] px-3 py-2 bg-background border border-border-strong rounded"></label>
      <label class="flex flex-col gap-1"><span class="font-label text-label-md">From</span><input name="from" type="date" value="<?= h($viewData['from']) ?>" class="min-h-[44px] px-3 py-2 bg-background border border-border-strong rounded"></label>
      <label class="flex flex-col gap-1"><span class="font-label text-label-md">To</span><input name="to" type="date" value="<?= h($viewData['to']) ?>" class="min-h-[44px] px-3 py-2 bg-background border border-border-strong rounded"></label>
      <button type="submit" class="min-h-[44px] px-5 bg-primary hover:bg-primary-hover text-on-primary rounded font-label text-label-md">Filter</button>
      <a href="<?= current_user()['role'] === 'owner' ? '/owner/sales' : '/staff/sales' ?>" class="min-h-[44px] px-4 py-3 text-primary font-label text-label-md">Reset</a>
    </form>
    <section class="bg-surface border border-border rounded-md overflow-hidden">
      <div class="px-6 py-4 border-b border-border flex items-center justify-between"><h2 class="font-headline text-headline-md">Sales</h2><span class="font-mono text-mono-md text-on-surface-muted"><?= number_format($salesResult['total']) ?> records</span></div>
      <div class="overflow-x-auto"><table class="w-full text-left"><thead class="bg-surface-subtle"><tr class="font-label text-label-sm text-on-surface-muted"><th class="px-6 py-3">Invoice</th><th class="px-6 py-3">Date / time</th><th class="px-6 py-3">Cashier</th><th class="px-6 py-3">Total</th><th class="px-6 py-3">Status</th><th class="px-6 py-3">Actions</th></tr></thead><tbody><!-- RCS:SALES_ROWS --></tbody></table></div>
      <div class="px-6 py-4 border-t border-border flex justify-between items-center"><span class="text-label-sm text-on-surface-muted">Page <?= $salesResult['page'] ?> of <?= $salesResult['pages'] ?></span><div class="flex gap-2">
        <?php if ($salesResult['page'] > 1): ?><a href="?<?= h($filterQuery) ?><?= $filterQuery !== '' ? '&amp;' : '' ?>page=<?= $salesResult['page'] - 1 ?>" class="px-3 py-2 border border-border rounded text-primary">Previous</a><?php endif; ?>
        <?php if ($salesResult['page'] < $salesResult['pages']): ?><a href="?<?= h($filterQuery) ?><?= $filterQuery !== '' ? '&amp;' : '' ?>page=<?= $salesResult['page'] + 1 ?>" class="px-3 py-2 border border-border rounded text-primary">Next</a><?php endif; ?>
      </div></div>
    </section>
  </main>
</div>
