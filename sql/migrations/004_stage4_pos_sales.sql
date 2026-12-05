-- Stage 4: preserve the sold unit and make retried checkouts idempotent.
-- Apply once to an existing RCS database during a maintenance window.
ALTER TABLE sales
  ADD COLUMN idempotency_key CHAR(64) NULL AFTER receipt_number,
  ADD UNIQUE KEY uq_sales_idempotency (idempotency_key),
  ADD COLUMN cash_received DECIMAL(13,2) NULL AFTER total,
  ADD COLUMN change_due DECIMAL(13,2) NULL AFTER cash_received,
  ADD CONSTRAINT chk_sales_cash CHECK (
    (cash_received IS NULL AND change_due IS NULL)
    OR (cash_received >= total AND change_due = cash_received - total)
  );

ALTER TABLE sale_items
  ADD COLUMN unit_snapshot VARCHAR(40) NULL AFTER sku;

UPDATE sale_items AS si
INNER JOIN products AS p ON p.id = si.product_id
SET si.unit_snapshot = p.unit
WHERE si.unit_snapshot IS NULL;

UPDATE sale_items SET unit_snapshot = 'piece' WHERE unit_snapshot IS NULL;

ALTER TABLE sale_items
  MODIFY COLUMN unit_snapshot VARCHAR(40) NOT NULL;
