package com.campusbridge.common.storage;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.file.FileAlreadyExistsException;
import java.nio.file.Files;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.regex.Pattern;

/** Stores files in a private directory (a Docker volume in Compose). Never served directly by the gateway. */
@Component
@Profile("!cloud")
public class LocalFileStorage implements StoragePort {

    private static final Pattern SAFE_KEY = Pattern.compile("[a-z0-9][a-z0-9-]{0,80}\\.[a-z]{1,5}");

    private final Path root;

    public LocalFileStorage(@Value("${campusbridge.storage.cv-path}") String rootPath) {
        this.root = Path.of(rootPath).toAbsolutePath().normalize();
        try {
            Files.createDirectories(root);
        } catch (IOException e) {
            throw new UncheckedIOException("Cannot create storage directory", e);
        }
    }

    @Override
    public void put(String key, byte[] content) {
        Path target = resolve(key);
        Path temp = null;
        try {
            temp = Files.createTempFile(root, ".upload-", ".tmp");
            Files.write(temp, content);
            if (Files.exists(target)) {
                throw new FileAlreadyExistsException(key);
            }
            Files.move(temp, target, StandardCopyOption.ATOMIC_MOVE);
            temp = null;
        } catch (IOException e) {
            throw new UncheckedIOException("Cannot store file", e);
        } finally {
            if (temp != null) {
                try {
                    Files.deleteIfExists(temp);
                } catch (IOException ignored) {
                    // best effort cleanup of the temporary file
                }
            }
        }
    }

    @Override
    public InputStream open(String key) {
        try {
            return Files.newInputStream(resolve(key));
        } catch (NoSuchFileException e) {
            throw new StoredFileMissingException(key);
        } catch (IOException e) {
            throw new UncheckedIOException("Cannot read file", e);
        }
    }

    @Override
    public void delete(String key) {
        try {
            Files.deleteIfExists(resolve(key));
        } catch (IOException e) {
            throw new UncheckedIOException("Cannot delete file", e);
        }
    }

    private Path resolve(String key) {
        if (key == null || !SAFE_KEY.matcher(key).matches()) {
            throw new IllegalArgumentException("Invalid storage key");
        }
        Path path = root.resolve(key).normalize();
        if (!path.getParent().equals(root)) {
            throw new IllegalArgumentException("Invalid storage key");
        }
        return path;
    }
}
