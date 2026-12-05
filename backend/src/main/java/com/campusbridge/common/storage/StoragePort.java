package com.campusbridge.common.storage;

import java.io.InputStream;

/**
 * Private file storage. Keys are server-generated; callers never pass user-supplied names as keys.
 * Local Compose uses the file adapter. The cloud profile stores the bytes in MongoDB.
 */
public interface StoragePort {

    /** Stores the bytes under the key. Fails if the key already exists. */
    void put(String key, byte[] content);

    /** Opens the stored file. Throws {@link StoredFileMissingException} when it is gone. */
    InputStream open(String key);

    /** Deletes the file if it exists. */
    void delete(String key);

    class StoredFileMissingException extends RuntimeException {
        public StoredFileMissingException(String key) {
            super("Stored file is missing: " + key);
        }
    }

    class StorageUnavailableException extends RuntimeException {
        public StorageUnavailableException() {
            super("CV storage is temporarily unavailable. Please try again.");
        }
    }
}
