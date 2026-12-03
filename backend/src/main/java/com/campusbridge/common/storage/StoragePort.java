package com.campusbridge.common.storage;

import java.io.InputStream;

/**
 * Private file storage. Keys are server-generated; callers never pass user-supplied names as keys.
 * The local adapter is the default; a private remote adapter can replace it later.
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
}
