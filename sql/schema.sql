-- RCS database foundation for MySQL 8. This script is additive and does not drop data.
CREATE DATABASE IF NOT EXISTS rcs_system
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE rcs_system;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  username VARCHAR(50) NOT NULL,
  email VARCHAR(254) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('owner', 'staff', 'customer') NOT NULL DEFAULT 'staff',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  last_login_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_username (username),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_role_active (role, is_active),
  CONSTRAINT chk_users_active CHECK (is_active IN (0, 1))
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS categories (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(120) NOT NULL,
  description VARCHAR(500) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_categories_name (name),
  UNIQUE KEY uq_categories_slug (slug),
  KEY idx_categories_active_name (is_active, name),
  CONSTRAINT chk_categories_active CHECK (is_active IN (0, 1))
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS products (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  category_id BIGINT UNSIGNED NOT NULL,
  sku VARCHAR(64) NOT NULL,
  barcode VARCHAR(64) NULL,
  name VARCHAR(180) NOT NULL,
  description TEXT NULL,
  unit VARCHAR(40) NOT NULL DEFAULT 'piece',
  cost_price DECIMAL(13,2) NOT NULL DEFAULT 0.00 COMMENT 'VAT-exclusive cost in Philippine Peso.',
  selling_price DECIMAL(13,2) NOT NULL COMMENT 'VAT-exclusive selling price in Philippine Peso.',
  reorder_level INT NOT NULL DEFAULT 0,
  is_archived TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_products_sku (sku),
  UNIQUE KEY uq_products_barcode (barcode),
  KEY idx_products_category_active (category_id, is_archived),
  KEY idx_products_name (name),
  CONSTRAINT fk_products_category FOREIGN KEY (category_id)
    REFERENCES categories (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_products_cost CHECK (cost_price >= 0),
  CONSTRAINT chk_products_price CHECK (selling_price >= 0),
  CONSTRAINT chk_products_reorder_level CHECK (reorder_level >= 0),
  CONSTRAINT chk_products_archived CHECK (is_archived IN (0, 1))
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS inventory (
  product_id BIGINT UNSIGNED NOT NULL,
  quantity INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (product_id),
  KEY idx_inventory_quantity (quantity),
  CONSTRAINT fk_inventory_product FOREIGN KEY (product_id)
    REFERENCES products (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_inventory_quantity CHECK (quantity >= 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS inventory_history (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  product_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NULL,
  movement_type ENUM('stock_in', 'stock_out', 'adjustment', 'sale', 'return') NOT NULL,
  quantity_delta INT NOT NULL,
  quantity_before INT NOT NULL,
  quantity_after INT NOT NULL,
  reference_type VARCHAR(40) NULL,
  reference_id BIGINT UNSIGNED NULL,
  notes VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_inventory_history_product_date (product_id, created_at),
  KEY idx_inventory_history_user_date (user_id, created_at),
  KEY idx_inventory_history_reference (reference_type, reference_id),
  CONSTRAINT fk_inventory_history_product FOREIGN KEY (product_id)
    REFERENCES products (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_inventory_history_user FOREIGN KEY (user_id)
    REFERENCES users (id) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT chk_inventory_history_delta CHECK (quantity_delta <> 0),
  CONSTRAINT chk_inventory_history_before CHECK (quantity_before >= 0),
  CONSTRAINT chk_inventory_history_after CHECK (quantity_after >= 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sales (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  receipt_number VARCHAR(40) NOT NULL,
  idempotency_key CHAR(64) NULL,
  user_id BIGINT UNSIGNED NULL,
  customer_name VARCHAR(120) NULL,
  customer_phone VARCHAR(32) NULL,
  status ENUM('completed', 'voided', 'refunded') NOT NULL DEFAULT 'completed',
  subtotal DECIMAL(13,2) NOT NULL COMMENT 'VAT-exclusive subtotal in Philippine Peso.',
  vat_rate DECIMAL(5,2) NOT NULL DEFAULT 12.00,
  vat_amount DECIMAL(13,2) NOT NULL COMMENT '12 percent VAT amount in Philippine Peso.',
  total DECIMAL(13,2) NOT NULL COMMENT 'VAT-inclusive total in Philippine Peso.',
  cash_received DECIMAL(13,2) NULL COMMENT 'Cash tendered at checkout; NULL for legacy sales.',
  change_due DECIMAL(13,2) NULL COMMENT 'Change returned; NULL for legacy sales.',
  notes VARCHAR(500) NULL,
  sold_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_sales_receipt (receipt_number),
  UNIQUE KEY uq_sales_idempotency (idempotency_key),
  KEY idx_sales_user_date (user_id, sold_at),
  KEY idx_sales_status_date (status, sold_at),
  CONSTRAINT fk_sales_user FOREIGN KEY (user_id)
    REFERENCES users (id) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT chk_sales_vat_rate CHECK (vat_rate = 12.00),
  CONSTRAINT chk_sales_vat_amount CHECK (vat_amount = ROUND(subtotal * 12.00 / 100, 2)),
  CONSTRAINT chk_sales_total CHECK (total = subtotal + vat_amount),
  CONSTRAINT chk_sales_amounts CHECK (subtotal >= 0 AND vat_amount >= 0 AND total >= 0),
  CONSTRAINT chk_sales_cash CHECK (
    (cash_received IS NULL AND change_due IS NULL)
    OR (cash_received >= total AND change_due = cash_received - total)
  )
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sale_items (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  sale_id BIGINT UNSIGNED NOT NULL,
  product_id BIGINT UNSIGNED NOT NULL,
  product_name VARCHAR(180) NOT NULL,
  sku VARCHAR(64) NOT NULL,
  unit_snapshot VARCHAR(40) NOT NULL,
  quantity INT NOT NULL,
  unit_price DECIMAL(13,2) NOT NULL,
  line_subtotal DECIMAL(13,2) NOT NULL,
  vat_amount DECIMAL(13,2) NOT NULL,
  line_total DECIMAL(13,2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_sale_items_sale (sale_id),
  KEY idx_sale_items_product (product_id),
  CONSTRAINT fk_sale_items_sale FOREIGN KEY (sale_id)
    REFERENCES sales (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_sale_items_product FOREIGN KEY (product_id)
    REFERENCES products (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_sale_items_quantity CHECK (quantity > 0),
  CONSTRAINT chk_sale_items_subtotal CHECK (line_subtotal = quantity * unit_price),
  CONSTRAINT chk_sale_items_vat CHECK (vat_amount = ROUND(line_subtotal * 12.00 / 100, 2)),
  CONSTRAINT chk_sale_items_total CHECK (line_total = line_subtotal + vat_amount),
  CONSTRAINT chk_sale_items_amounts CHECK (
    unit_price >= 0 AND line_subtotal >= 0 AND vat_amount >= 0 AND line_total >= 0
  )
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS settings (
  setting_key VARCHAR(100) NOT NULL,
  setting_value TEXT NOT NULL,
  description VARCHAR(300) NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (setting_key)
) ENGINE=InnoDB;
