-- squawk-ignore require-lock-timeout, require-statement-timeout -- set on the connection
CREATE INDEX CONCURRENTLY IF NOT EXISTS orders_user_idx ON orders (user_id);
