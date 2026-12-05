-- Safe to run more than once. There is intentionally no default Owner account.
USE rcs_system;

INSERT IGNORE INTO categories (name, slug, description) VALUES
  ('Masonry & Blocks', 'masonry-blocks', 'Hollow blocks, cement, and masonry materials.'),
  ('Cement & Sand', 'cement-sand', 'Cement, sand, and aggregate supplies.'),
  ('Power & Hand Tools', 'power-hand-tools', 'Construction tools and accessories.'),
  ('Steel & Rebar', 'steel-rebar', 'Steel bars, wire, and reinforcement products.'),
  ('Plumbing & PVC', 'plumbing-pvc', 'Pipes, fittings, and plumbing supplies.'),
  ('Electrical', 'electrical', 'Electrical supplies and hardware.');

INSERT IGNORE INTO settings (setting_key, setting_value, description) VALUES
  ('currency_code', 'PHP', 'Store currency code.'),
  ('currency_symbol', '₱', 'Store currency symbol.'),
  ('vat_rate', '12.00', 'VAT percentage. Product prices are VAT-exclusive.'),
  ('store_name', 'Rolando Construction Supply', 'Business name shown on receipts.');
