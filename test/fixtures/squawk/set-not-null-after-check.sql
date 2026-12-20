SET lock_timeout = '2s';
SET statement_timeout = '60s';
-- squawk-ignore adding-not-nullable-field -- orders_status_not_null is validated, so no scan
ALTER TABLE orders ALTER COLUMN status SET NOT NULL;
-- squawk-ignore ban-drop-constraint -- NOT NULL now carries the same guarantee
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_not_null;
