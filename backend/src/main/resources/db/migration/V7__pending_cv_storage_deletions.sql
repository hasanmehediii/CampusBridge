CREATE TABLE pending_cv_storage_deletions (
    storage_key VARCHAR(100) PRIMARY KEY,
    queued_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
