-- Removes only records created by the reserved synthetic Staging pilot ID prefix.
-- The pilot item is never a commercial catalogue record and must not persist.
DELETE FROM observations
WHERE item_id IN (
  SELECT id FROM items WHERE id LIKE 'item_test_staging_%'
);

DELETE FROM verification_requests
WHERE item_id IN (
  SELECT id FROM items WHERE id LIKE 'item_test_staging_%'
);

DELETE FROM items
WHERE id LIKE 'item_test_staging_%';
