package tn.tunisiaclaim.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationContextInitializer;
import org.springframework.context.ConfigurableApplicationContext;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;

/**
 * Normalise la configuration de base de données AVANT la création du DataSource :
 * accepte le format URI Supabase/PostgreSQL classique
 * (`postgresql://user:password@host:5432/db?sslmode=require`, variable `DB_URL` ou `DATABASE_URL`)
 * et le convertit en JDBC (`jdbc:postgresql://host:5432/db?...`) + propriétés
 * `DB_USERNAME`/`DB_PASSWORD` si elles ne sont pas déjà définies.
 * Les valeurs JDBC correctes restent inchangées.
 */
public class DatabaseUrlNormalizer implements ApplicationContextInitializer<ConfigurableApplicationContext> {

    private static final Logger log = LoggerFactory.getLogger(DatabaseUrlNormalizer.class);

    @Override
    public void initialize(ConfigurableApplicationContext context) {
        String raw = firstNonBlank(System.getenv("DB_URL"), System.getenv("DATABASE_URL"));
        if (raw == null) return;
        Normalized normalized = normalize(raw);
        if (normalized == null) return;

        System.setProperty("DB_URL", normalized.jdbcUrl());
        if (normalized.username() != null && isBlank(System.getenv("DB_USERNAME"))) {
            System.setProperty("DB_USERNAME", normalized.username());
        }
        if (normalized.password() != null && isBlank(System.getenv("DB_PASSWORD"))) {
            System.setProperty("DB_PASSWORD", normalized.password());
        }
        log.info("Database URL normalisée pour JDBC (hôte {})", normalized.host());
    }

    record Normalized(String jdbcUrl, String host, String username, String password) {
    }

    static Normalized normalize(String rawValue) {
        String value = rawValue == null ? "" : rawValue.trim();
        if (value.length() >= 2 && ((value.startsWith("\"") && value.endsWith("\""))
                || (value.startsWith("'") && value.endsWith("'")))) {
            value = value.substring(1, value.length() - 1).trim();
        }
        if (value.startsWith("jdbc:")) {
            return new Normalized(value, hostOfJdbc(value), null, null);
        }
        if (value.startsWith("postgresql://") || value.startsWith("postgres://")) {
            try {
                URI uri = new URI(value);
                StringBuilder jdbc = new StringBuilder("jdbc:postgresql://");
                jdbc.append(uri.getHost());
                jdbc.append(':').append(uri.getPort() > 0 ? uri.getPort() : 5432);
                if (uri.getPath() != null && !uri.getPath().isBlank()) {
                    jdbc.append(uri.getPath());
                }
                if (uri.getRawQuery() != null && !uri.getRawQuery().isBlank()) {
                    jdbc.append('?').append(uri.getRawQuery());
                }
                String username = null;
                String password = null;
                String userInfo = uri.getUserInfo();
                if (userInfo != null && !userInfo.isBlank()) {
                    int sep = userInfo.indexOf(':');
                    if (sep >= 0) {
                        username = decode(userInfo.substring(0, sep));
                        password = decode(userInfo.substring(sep + 1));
                    } else {
                        username = decode(userInfo);
                    }
                }
                return new Normalized(jdbc.toString(), uri.getHost(), username, password);
            } catch (Exception e) {
                log.warn("DB_URL au format URI illisible, laissé tel quel : {}", e.getMessage());
                return null;
            }
        }
        return null;
    }

    private static String hostOfJdbc(String jdbcUrl) {
        try {
            String rest = jdbcUrl.substring("jdbc:postgresql://".length());
            int slash = rest.indexOf('/');
            return slash >= 0 ? rest.substring(0, slash) : rest;
        } catch (RuntimeException e) {
            return "?";
        }
    }

    private static String decode(String value) {
        return URLDecoder.decode(value, StandardCharsets.UTF_8);
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private static String firstNonBlank(String... values) {
        for (String value : values) {
            if (!isBlank(value)) return value;
        }
        return null;
    }
}
