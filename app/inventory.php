<?php
declare(strict_types=1);

function inventory_move(int $productId, string $movementType, mixed $amount, int $actorId, array $context = []): array
{
    if (!in_array($movementType, ['stock_in', 'stock_out', 'adjustment'], true)) {
        throw new InvalidArgumentException('Unsupported inventory movement.');
    }
    if ($productId < 1 || $actorId < 1 || !preg_match('/\A\d{1,10}\z/', (string) $amount)) {
        throw new InvalidArgumentException('Choose a product and enter a whole-number quantity.');
    }
    $amount = (int) $amount;
    if (($movementType !== 'adjustment' && $amount < 1) || $amount > 2147483647) {
        throw new InvalidArgumentException('Quantity must be a positive whole number within the supported range.');
    }
    if ($movementType === 'adjustment' && $amount < 0) {
        throw new InvalidArgumentException('The adjusted stock count cannot be negative.');
    }

    $reference = trim((string) ($context['reference'] ?? ''));
    $reason = trim((string) ($context['reason'] ?? ''));
    $supplier = trim((string) ($context['supplier'] ?? ''));
    $notes = trim((string) ($context['notes'] ?? ''));
    if (mb_strlen($reference) > 100 || mb_strlen($reason) > 120 || mb_strlen($supplier) > 120 || mb_strlen($notes) > 400) {
        throw new InvalidArgumentException('Reference, reason, supplier, or notes exceed the allowed length.');
    }
    if ($movementType === 'stock_in' && $reference === '') {
        throw new InvalidArgumentException('Enter the delivery receipt or purchase order reference.');
    }
    if (in_array($movementType, ['stock_out', 'adjustment'], true) && $reason === '') {
        throw new InvalidArgumentException('Select a reason for this stock movement.');
    }

    $pdo = db();
    $pdo->beginTransaction();
    try {
        $productLock = $pdo->prepare('SELECT id FROM products WHERE id = :id AND is_archived = 0 FOR UPDATE');
        $productLock->execute(['id' => $productId]);
        if (!$productLock->fetchColumn()) {
            throw new DomainException('The product is unavailable or archived.');
        }

        // The parent product lock serializes first-time inventory row creation and every movement for it.
        $ensureInventory = $pdo->prepare('INSERT IGNORE INTO inventory (product_id, quantity) VALUES (:id, 0)');
        $ensureInventory->execute(['id' => $productId]);
        $quantityLock = $pdo->prepare('SELECT quantity FROM inventory WHERE product_id = :id FOR UPDATE');
        $quantityLock->execute(['id' => $productId]);
        $before = (int) $quantityLock->fetchColumn();

        if ($movementType === 'stock_in') {
            if ($before > 2147483647 - $amount) {
                throw new DomainException('This movement would exceed the maximum stock quantity.');
            }
            $after = $before + $amount;
        } elseif ($movementType === 'stock_out') {
            if ($amount > $before) {
                throw new DomainException('There is not enough stock to remove that quantity.');
            }
            $after = $before - $amount;
        } else {
            $after = $amount;
            if ($after === $before) {
                throw new DomainException('The new count matches the current quantity; no movement was recorded.');
            }
        }

        $delta = $after - $before;
        $update = $pdo->prepare('UPDATE inventory SET quantity = :after WHERE product_id = :id AND quantity = :before');
        $update->execute(['after' => $after, 'id' => $productId, 'before' => $before]);
        if ($update->rowCount() !== 1) {
            throw new RuntimeException('Inventory changed while this movement was being saved. Try again.');
        }

        $parts = [];
        if ($reference !== '') $parts[] = 'Reference: ' . $reference;
        if ($supplier !== '') $parts[] = 'Supplier: ' . $supplier;
        if ($reason !== '') $parts[] = 'Reason: ' . $reason;
        if ($notes !== '') $parts[] = $notes;
        $historyNotes = implode(' | ', $parts);
        $insertHistory = $pdo->prepare(
            'INSERT INTO inventory_history
                (product_id, user_id, movement_type, quantity_delta, quantity_before, quantity_after, reference_type, notes)
             VALUES (:product_id, :user_id, :movement_type, :quantity_delta, :quantity_before, :quantity_after, :reference_type, :notes)'
        );
        $insertHistory->execute([
            'product_id' => $productId,
            'user_id' => $actorId,
            'movement_type' => $movementType,
            'quantity_delta' => $delta,
            'quantity_before' => $before,
            'quantity_after' => $after,
            'reference_type' => $movementType,
            'notes' => $historyNotes !== '' ? $historyNotes : null,
        ]);

        $pdo->commit();
        return ['before' => $before, 'after' => $after, 'delta' => $delta];
    } catch (Throwable $error) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $error;
    }
}
