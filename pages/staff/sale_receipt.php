<?php
$sale = $viewData['sale'];
$pageTitle = 'Receipt ' . $sale['receipt_number'] . ' — Rolando Construction Supply';
$bodyClass = 'receipt-page bg-background text-on-surface font-body min-h-[1024px] flex';
$historyPath = current_user()['role'] === 'owner' ? '/owner/sales' : '/staff/sales';
?>
<!-- RCS:<?= current_user()['role'] === 'owner' ? 'OWNER' : 'STAFF' ?>_SIDEBAR -->
<div class="flex-1 flex flex-col min-w-0">
  <header class="bg-surface border-b border-border px-8 py-4 flex items-center justify-between gap-4 no-print">
    <div class="flex items-center gap-4">
      <a href="<?= h($historyPath) ?>" class="min-h-[44px] px-4 py-3 border border-border rounded text-primary font-label hover:bg-surface-subtle">← Back to Sales History</a>
      <div><h1 class="font-headline text-headline-lg">Sale Receipt</h1><p class="text-body-md text-on-surface-muted">Historical transaction details</p></div>
    </div>
    <div class="flex gap-3"><button type="button" onclick="window.print()" class="min-h-[44px] px-5 bg-primary hover:bg-primary-hover text-on-primary rounded font-label">Print Receipt</button></div>
  </header>
  <main class="receipt-printable w-full max-w-[760px] mx-auto my-8 p-8 bg-surface border border-border rounded-md shadow-sm" style="max-height: 100%;">
  <?php if ($sale['status'] === 'voided'): ?><div class="mb-5 p-3 text-center border-2 border-error text-error font-headline text-title-lg">VOIDED SALE<?php if ($sale['void_audit'] !== null): ?><span class="block mt-1 font-body text-label-md">Voided by <?= h($sale['void_audit']['voided_by'] ?? 'Former account') ?> · <?= h(date('M j, Y g:i:s A', strtotime((string) $sale['void_audit']['created_at']))) ?></span><?php endif; ?></div><?php endif; ?>
  <div class="text-center border-b border-border pb-5 mb-5"><h1 class="font-headline text-headline-md"><?= h($sale['settings']['store_name'] ?? 'Rolando Construction Supply') ?></h1>
    <?php foreach (['store_address' => 'address', 'store_phone' => 'phone'] as $key => $label): if (!empty($sale['settings'][$key])): ?><p class="text-body-md text-on-surface-muted"><?= h($sale['settings'][$key]) ?></p><?php endif; endforeach; ?>
    <p class="mt-3 font-headline text-title-lg">Sales Receipt</p><p class="font-mono text-mono-md"><?= h($sale['receipt_number']) ?></p>
  </div>
  <dl class="grid grid-cols-2 gap-y-2 text-body-md mb-5"><dt class="text-on-surface-muted">Date / time</dt><dd class="text-right"><?= h(date('M j, Y g:i:s A', strtotime((string) $sale['sold_at']))) ?></dd><dt class="text-on-surface-muted">Cashier</dt><dd class="text-right"><?= h($sale['cashier_name'] ?? 'Former account') ?></dd><dt class="text-on-surface-muted">Customer</dt><dd class="text-right"><?= h($sale['customer_name'] ?: 'Walk-in Customer') ?></dd></dl>
  <table class="w-full text-left border-y border-border"><thead><tr class="font-label text-label-sm"><th class="py-2">Item</th><th class="py-2 text-right">Qty</th><th class="py-2 text-right">Unit price</th><th class="py-2 text-right">Line total</th></tr></thead><tbody>
    <?php foreach ($sale['items'] as $item): ?><tr class="border-t border-border"><td class="py-3"><span class="block font-label text-label-md"><?= h($item['product_name']) ?></span><span class="text-label-sm text-on-surface-muted"><?= h($item['sku']) ?> · <?= h($item['unit']) ?></span></td><td class="py-3 text-right font-mono"><?= number_format((int) $item['quantity']) ?></td><td class="py-3 text-right font-mono"><?= h(sales_format_money($item['unit_price'])) ?></td><td class="py-3 text-right font-mono"><?= h(sales_format_money($item['line_subtotal'])) ?></td></tr><?php endforeach; ?>
  </tbody></table>
  <div class="mt-5 flex justify-end">
    <dl class="max-w-sm flex flex-col gap-2"><div class="flex justify-between"><dt>Subtotal</dt><dd class="font-mono"><?= h(sales_format_money($sale['subtotal'])) ?></dd></div><div class="flex justify-between"><dt>VAT (<?= h(number_format((float) $sale['vat_rate'], 0)) ?>%)</dt><dd class="font-mono"><?= h(sales_format_money($sale['vat_amount'])) ?></dd></div><div class="flex justify-between border-t border-border pt-3 font-headline text-title-lg"><dt>Total</dt><dd class="font-mono"><?= h(sales_format_money($sale['total'])) ?></dd></div>
    <div class="flex justify-between gap-5 mt-4"><dt>Cash received</dt><dd class="font-mono"><?= $sale['cash_received'] === null ? 'Not recorded' : h(sales_format_money($sale['cash_received'])) ?></dd></div><div class="flex justify-between gap-4"><dt>Change</dt><dd class="font-mono"><?= $sale['change_due'] === null ? 'Not recorded' : h(sales_format_money($sale['change_due'])) ?></dd></div></dl>
  </div>
  <p class="mt-8 border-t border-border pt-4 text-center font-label text-label-md">Thank you for your purchase.</p>
  <p class="mt-5 text-center font-label text-label-md">Project Prototype — Not BIR Compliant</p>
</main>
</div>
