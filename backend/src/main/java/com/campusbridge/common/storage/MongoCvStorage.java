package com.campusbridge.common.storage;

import com.mongodb.ConnectionString;
import com.mongodb.MongoClientSettings;
import com.mongodb.MongoException;
import com.mongodb.client.MongoClient;
import com.mongodb.client.MongoClients;
import com.mongodb.client.MongoCollection;
import com.mongodb.client.MongoDatabase;
import jakarta.annotation.PreDestroy;
import org.bson.Document;
import org.bson.types.Binary;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.actuate.health.Health;
import org.springframework.boot.actuate.health.HealthIndicator;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.util.concurrent.TimeUnit;

import static com.mongodb.client.model.Filters.eq;

/** A CV fits in a single BSON document, so each private write is atomic. */
@Component("cvStorageHealthIndicator")
@Profile("cloud")
class MongoCvStorage implements StoragePort, HealthIndicator {
    private static final Logger log = LoggerFactory.getLogger(MongoCvStorage.class);
    private static final int MAX_CV_BYTES = 5 * 1024 * 1024;
    private final MongoClient client;
    private final MongoDatabase database;
    private final MongoCollection<Document> files;

    MongoCvStorage(@Value("${campusbridge.storage.mongo-uri}") String uri,
                   @Value("${campusbridge.storage.mongo-database}") String databaseName) {
        if (!databaseName.matches("[a-zA-Z0-9_-]{1,63}")) {
            throw new IllegalArgumentException("CV_MONGODB_DATABASE must be a valid application database name");
        }
        MongoClientSettings settings;
        try {
            settings = MongoClientSettings.builder()
                    .applyConnectionString(new ConnectionString(uri))
                    .applyToSslSettings(ssl -> ssl.enabled(true).invalidHostNameAllowed(false))
                    .applyToClusterSettings(cluster -> cluster.serverSelectionTimeout(5, TimeUnit.SECONDS))
                    .applyToConnectionPoolSettings(pool -> pool.maxSize(5))
                    .applyToSocketSettings(socket -> socket.readTimeout(20, TimeUnit.SECONDS))
                    .build();
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("MONGODB_URL must be a valid MongoDB connection URI");
        }
        client = MongoClients.create(settings);
        database = client.getDatabase(databaseName);
        files = database.getCollection("cv_files");
    }

    @Override
    public void put(String key, byte[] content) {
        if (content.length > MAX_CV_BYTES) {
            throw new IllegalArgumentException("CV exceeds the cloud storage size limit");
        }
        try {
            files.insertOne(new Document("_id", key).append("content", new Binary(content)));
        } catch (MongoException e) {
            throw unavailable("store", e);
        }
    }

    @Override
    public InputStream open(String key) {
        try {
            Document file = files.find(eq("_id", key)).first();
            if (file == null) {
                throw new StoredFileMissingException(key);
            }
            return new ByteArrayInputStream(file.get("content", Binary.class).getData());
        } catch (MongoException e) {
            throw unavailable("read", e);
        }
    }

    @Override
    public void delete(String key) {
        try {
            files.deleteOne(eq("_id", key));
        } catch (MongoException e) {
            throw unavailable("delete", e);
        }
    }

    @Override
    public Health health() {
        try {
            database.runCommand(new Document("ping", 1));
            return Health.up().build();
        } catch (MongoException e) {
            return Health.down().withDetail("databaseError", e.getClass().getSimpleName()).build();
        }
    }

    @PreDestroy
    void close() {
        client.close();
    }

    private static StorageUnavailableException unavailable(String operation, MongoException e) {
        log.warn("Cloud CV storage could not {} a file ({})", operation, e.getClass().getSimpleName());
        return new StorageUnavailableException();
    }
}
