CREATE TABLE shops (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE shopkeepers (
  id UUID PRIMARY KEY,
  shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL CHECK (length(trim(full_name)) BETWEEN 1 AND 120),
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'SHOPKEEPER' CHECK (role = 'SHOPKEEPER'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX shopkeepers_email_lower_idx ON shopkeepers (lower(email));
CREATE INDEX shopkeepers_shop_id_idx ON shopkeepers (shop_id);

CREATE TABLE products (
  id UUID PRIMARY KEY,
  shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 160),
  category TEXT NOT NULL CHECK (length(trim(category)) BETWEEN 1 AND 80),
  sku TEXT NOT NULL CHECK (length(trim(sku)) BETWEEN 1 AND 64),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  price NUMERIC(12, 2) NOT NULL CHECK (price > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (shop_id, sku)
);

CREATE TABLE customers (
  id UUID PRIMARY KEY,
  shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 160),
  name_key TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (shop_id, name_key)
);

CREATE TABLE invoices (
  id UUID PRIMARY KEY,
  invoice_number BIGINT GENERATED ALWAYS AS IDENTITY UNIQUE,
  shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  customer_name TEXT NOT NULL,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  payment_method TEXT NOT NULL DEFAULT 'UPI'
    CHECK (payment_method IN ('UPI', 'CARD', 'CASH', 'BANK')),
  status TEXT NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PAID', 'PENDING', 'OVERDUE')),
  created_by UUID NOT NULL REFERENCES shopkeepers(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX invoices_shop_created_idx ON invoices (shop_id, created_at DESC);
CREATE INDEX invoices_shop_status_idx ON invoices (shop_id, status);
