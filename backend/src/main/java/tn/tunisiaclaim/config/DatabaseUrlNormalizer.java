package tn.tunisiaclaim.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationContextInitializer;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.core.env.MapPropertySource;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Normalise la configuration de base de données AVANT la création du DataSource.
 * Accepte les variables `DB_URL` / `DATABASE_URL` dans les formats Supabase courants :
 *  - URI             : postgresql://user:pass@host:5432/db?sslmode=require
 *  - JDBC            : jdbc:postgresql://host:5432/db (inchangé)
 *  - Hôte seul       : db.xxx.supabase.co:5432/db
 * et les convertit en JDBC + DB_USERNAME/DB_PASSWORD si absents.
 * Les valeurs normalisées sont injectées en tête des sources de propriétés (priorité maximale),
 * sans jamais journaliser de secret (seul le schéma détecté est loggé).
 */
public class DatabaseUrlNormalizer implements ApplicationContextInitializer<ConfigurableApplicationContext> {

    private static final Logger log = LoggerFactory.getLogger(DatabaseUrlNormalizer.class);

    @Override
    public void initialize(ConfigurableApplicationContext context) {
        var env = context.getEnvironment();
        String raw = firstNonBlank(System.getenv("DB_URL"), env.getProperty("DB_URL"),
                System.getenv("DATABASE_URL"), env.getProperty("DATABASE_URL"));
        if (raw == null) {
            log.info("DatabaseUrlNormalizer: aucune DB_URL/DATABASE_URL détectée");
            return;
        }
        Normalized normalized = normalize(raw);
        if (normalized == null) {
            log.warn("DatabaseUrlNormalizer: format DB_URL non reconnu (longueur={}, préfixe={})",
                    raw.trim().length(), schemeOf(raw));
            return;
        }
        Map<String, Object> props = new LinkedHashMap<>();
        props.put("DB_URL", normalized.jdbcUrl());
        if (normalized.username() != null && isBlank(firstNonBlank(
                System.getenv("DB_USERNAME"), env.getProperty("DB_USERNAME")))) {
            props.put("DB_USERNAME", normalized.username());
        }
        if (normalized.password() != null && isBlank(firstNonBlank(
                System.getenv("DB_PASSWORD"), env.getProperty("DB_PASSWORD")))) {
            props.put("DB_PASSWORD", normalized.password());
        }
        env.getPropertySources().addFirst(new MapPropertySource("dbUrlNormalizer", props));
        log.info("Database URL normalisée pour JDBC (hôte {}, schéma d'origine {})",
                normalized.host(), schemeOf(raw));
    }

    record Normalized(String jdbcUrl, String host, String username, String password) {
    }

    static Normalized normalize(String rawValue) {
        String value = rawValue == null ? "" : rawValue.trim();
        if (value.length() >= 2 && ((value.startsWith("\"") && value.endsWith("\""))
                || (value.startsWith("'") && value.endsWith("'")))) {
            value = value.substring(1, value.length() - 1).trim();
        }
        String lower = value.toLowerCase(Locale.ROOT);
        if (lower.startsWith("jdbc:")) {
            return new Normalized("jdbc:" + value.substring(5), hostOfJdbc(value), null, null);
        }
        // Cas général : tout ce qui contient "://" et ressemble à PostgreSQL/Supabase.
        int schemeEnd = value.indexOf("://");
        if (schemeEnd > 0) {
            try {
                URI uri = new URI(value);
                String host = uri.getHost();
                if (host == null) return null;
                // URL de dashboard copiée par erreur : https://supabase.com/dashboard/project/<REF>
                // ou URL projet https://<REF>.supabase.co → host DB db.<REF>.supabase.co
                String path = uri.getPath() == null ? "" : uri.getPath();
                Matcher projectRef = Pattern.compile("/project/([a-z0-9]+)").matcher(path);
                if (host.contains("supabase.com") && projectRef.find()) {
                    String dbHost = "db." + projectRef.group(1) + ".supabase.co";
                    return new Normalized("jdbc:postgresql://" + dbHost + ":5432/postgres", dbHost, null, null);
                }
                if (host.endsWith(".supabase.co") && !host.startsWith("db.")) {
                    String ref = host.substring(0, host.indexOf('.'));
                    String dbHost = "db." + ref + ".supabase.co";
                    return new Normalized("jdbc:postgresql://" + dbHost + ":5432/postgres", dbHost, null, null);
                }
                boolean postgresLike = lower.contains("postgres")
                        || host.contains("supabase.co")
                        || host.contains("pooler");
                if (!postgresLike) return null;
                StringBuilder jdbc = new StringBuilder("jdbc:postgresql://");
                jdbc.append(host);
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
                return new Normalized(jdbc.toString(), host, username, password);
            } catch (Exception e) {
                log.warn("DB_URL illisible en URI : {}", e.getMessage());
                return null;
            }
        }
        // Hôte seul, ex. db.xxx.supabase.co:5432/postgres (éventuellement user:pass@ devant)
        String rest = value;
        int at = rest.lastIndexOf('@');
        String username = null;
        String password = null;
        if (at > 0) {
            String userInfo = rest.substring(0, at);
            int sep = userInfo.indexOf(':');
            if (sep >= 0) {
                username = decode(userInfo.substring(0, sep));
                password = decode(userInfo.substring(sep + 1));
            } else {
                username = decode(userInfo);
            }
            rest = rest.substring(at + 1);
        }
        if (rest.contains(".supabase.co") || rest.contains("pooler") || rest.contains(":")) {
            String host = rest.contains("/") ? rest.substring(0, rest.indexOf('/')) : rest;
            return new Normalized("jdbc:postgresql://" + rest, host, username, password);
        }
        return null;
    }

    private static String schemeOf(String raw) {
        if (raw == null) return "null";
        String v = raw.trim();
        int i = v.indexOf("://");
        if (i > 0) return v.substring(0, Math.min(i, 20)) + "://";
        if (v.length() >= 5) return v.substring(0, 5) + "…";
        return "(court)";
    }

    private static String hostOfJdbc(String jdbcUrl) {
        try {
            int start = jdbcUrl.toLowerCase(Locale.ROOT).indexOf("localhost");
            if (start >= 0) return "…";
            String rest = jdbcUrl.substring(jdbcUrl.indexOf("postgresql://") + "postgresql://".length());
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
