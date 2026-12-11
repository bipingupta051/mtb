ALTER TABLE invoices
  ADD COLUMN invoice_code TEXT;

UPDATE invoices
SET invoice_code = 'INV-' || invoice_number::text;

ALTER TABLE invoices
  ALTER COLUMN invoice_code SET NOT NULL,
  ADD CONSTRAINT invoices_shop_invoice_code_key UNIQUE (shop_id, invoice_code),
  ADD CONSTRAINT invoices_id_shop_key UNIQUE (id, shop_id);

CREATE TABLE invoice_items (
  id UUID PRIMARY KEY,
  invoice_id UUID NOT NULL,
  shop_id UUID NOT NULL,
  sort_order INTEGER NOT NULL CHECK (sort_order >= 0),
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 160),
  quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 100000),
  unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price > 0),
  line_total NUMERIC(14, 2) GENERATED ALWAYS AS (unit_price * quantity) STORED,
  FOREIGN KEY (invoice_id, shop_id)
    REFERENCES invoices (id, shop_id)
    ON DELETE CASCADE
);

CREATE INDEX invoice_items_shop_invoice_idx
  ON invoice_items (shop_id, invoice_id, sort_order);
