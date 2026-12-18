package com.campusbridge.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.flyway.FlywayConnectionDetails;
import org.springframework.boot.autoconfigure.jdbc.JdbcConnectionDetails;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

@Configuration(proxyBeanMethods = false)
@Profile("cloud")
class CloudPostgresConfig {

    @Bean
    JdbcConnectionDetails cloudPostgres(@Value("${POSTGRES_URL}") String url) {
        return connection(url, false);
    }

    @Bean
    FlywayConnectionDetails cloudFlyway(@Value("${POSTGRES_URL}") String url,
                                        @Value("${POSTGRES_DIRECT_URL:}") String directUrl) {
        return new DirectConnection(connection(directUrl.isBlank() ? url : directUrl, true));
    }

    static Connection connection(String url, boolean direct) {
        URI uri;
        try {
            uri = URI.create(url);
        } catch (IllegalArgumentException e) {
            throw invalidUrl();
        }
        if (!("postgresql".equals(uri.getScheme()) || "postgres".equals(uri.getScheme()))
                || uri.getHost() == null || uri.getRawPath().length() < 2 || uri.getRawPath().indexOf('/', 1) >= 0
                || uri.getRawUserInfo() == null || uri.getRawFragment() != null) {
            throw invalidUrl();
        }
        String[] credentials = uri.getRawUserInfo().split(":", 2);
        if (credentials.length != 2 || credentials[0].isEmpty() || credentials[1].isEmpty()) {
            throw invalidUrl();
        }
        String host = uri.getHost().toLowerCase(Locale.ROOT);
        if (direct && host.endsWith(".neon.tech")) {
            host = host.replaceFirst("-pooler\\.", ".");
        }
        String port = uri.getPort() == -1 ? "" : ":" + uri.getPort();
        String jdbcUrl = "jdbc:postgresql://" + host + port + uri.getRawPath()
                + "?sslmode=verify-full&sslfactory=org.postgresql.ssl.DefaultJavaSSLFactory"
                + "&connectTimeout=10" + channelBinding(uri.getRawQuery());
        return new Connection(jdbcUrl, decode(credentials[0]), decode(credentials[1]));
    }

    private static String channelBinding(String query) {
        if (query != null) {
            for (String parameter : query.split("&")) {
                if (parameter.equals("channel_binding=require") || parameter.equals("channelBinding=require")) {
                    return "&channelBinding=require";
                }
            }
        }
        return "";
    }

    private static String decode(String value) {
        return URLDecoder.decode(value.replace("+", "%2B"), StandardCharsets.UTF_8);
    }

    private static IllegalArgumentException invalidUrl() {
        return new IllegalArgumentException("Use a PostgreSQL connection URL with a host, database, user and password");
    }

    record Connection(String getJdbcUrl, String getUsername, String getPassword) implements JdbcConnectionDetails {
        @Override
        public String toString() {
            return "Cloud PostgreSQL connection";
        }
    }

    private record DirectConnection(Connection connection) implements FlywayConnectionDetails {
        @Override
        public String getJdbcUrl() {
            return connection.getJdbcUrl();
        }

        @Override
        public String getUsername() {
            return connection.getUsername();
        }

        @Override
        public String getPassword() {
            return connection.getPassword();
        }
    }
}
