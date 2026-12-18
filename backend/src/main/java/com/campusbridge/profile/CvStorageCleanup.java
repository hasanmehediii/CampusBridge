package com.campusbridge.profile;

import com.campusbridge.common.storage.StoragePort;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionTemplate;

@Service
class CvStorageCleanup {
    private static final Logger log = LoggerFactory.getLogger(CvStorageCleanup.class);
    private final JdbcTemplate jdbc;
    private final StoragePort storage;
    private final TransactionTemplate cleanupTransaction;

    CvStorageCleanup(JdbcTemplate jdbc, StoragePort storage, PlatformTransactionManager transactions) {
        this.jdbc = jdbc;
        this.storage = storage;
        cleanupTransaction = new TransactionTemplate(transactions);
        cleanupTransaction.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    void enqueue(String key) {
        jdbc.update("INSERT INTO pending_cv_storage_deletions (storage_key) VALUES (?)", key);
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                deleteIfPending(key);
            }
        });
    }

    @Scheduled(initialDelay = 60000, fixedDelay = 60000)
    void retryPending() {
        jdbc.queryForList("""
                SELECT storage_key FROM pending_cv_storage_deletions ORDER BY queued_at LIMIT 10
                """, String.class).forEach(this::deleteIfPending);
    }

    private void deleteIfPending(String key) {
        try {
            cleanupTransaction.executeWithoutResult(status -> {
                int claimed = jdbc.update("DELETE FROM pending_cv_storage_deletions WHERE storage_key = ?", key);
                if (claimed == 1) {
                    storage.delete(key);
                }
            });
        } catch (RuntimeException e) {
            log.warn("CV storage cleanup will retry ({})", e.getClass().getSimpleName());
        }
    }
}
