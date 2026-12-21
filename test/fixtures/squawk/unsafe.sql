CREATE INDEX orders_user_idx ON orders (user_id);
ALTER TABLE users RENAME COLUMN email TO login;
ALTER TABLE orders ADD COLUMN status text NOT NULL;
ALTER TABLE orders ALTER COLUMN total TYPE bigint;
