-- Bind an idempotency key to the request that claimed it.
--
-- The key alone said only that some change had landed. A second request reusing that key with a
-- different body was treated as the same change or allowed to race the mutation before the key was
-- recorded. The fingerprint is the SHA-256 of the canonical operation and payload; a replay must
-- match it. Existing rows predate the column and remain readable, but a new write always fills it.
ALTER TABLE applied_writes ADD COLUMN fingerprint TEXT;

INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (63, 'idempotency_fingerprint');
